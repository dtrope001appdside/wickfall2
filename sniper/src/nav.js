// 1 m ground grid plus a sparse layer of raised nodes (stairs, roofs) found by walking up from the ground. 8-way A*, string-pulled.
// Queries take an optional y. A goal beside the target (the player) is read as the target's own level, because callers pass ground goals.
import * as THREE from 'three';
import { MAP } from './map.js';
export function createNav(physics, half = 46, target = () => null) {
  const N = half * 2, free = new Uint8Array(N * N), R = 0.48;
  const cx = i => i - half + 0.5, idx = v => Math.max(0, Math.min(N - 1, Math.floor(v + half)));
  function solid(x, z, r) { for (const b of physics.query(x, z, r)) if (b.y + b.hy > 0.45 && b.y - b.hy < 1.8 && physics.overlap(b, x, z, r)) return true; return false; }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) free[j * N + i] = solid(cx(i), cx(j), R) ? 0 : 1;
  // keep only the area connected to the largest region
  const lab = new Int32Array(N * N); let best = 0, bestN = 0, l = 0;
  for (let s = 0; s < N * N; s++) if (free[s] && !lab[s]) {
    l++; let n = 0; const st = [s]; lab[s] = l;
    while (st.length) { const k = st.pop(); n++; const i = k % N, j = (k / N) | 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= N || q >= N) continue; const m = q * N + p; if (free[m] && !lab[m]) { lab[m] = l; st.push(m); } } }
    if (n > bestN) { bestN = n; best = l; }
  }
  for (let s = 0; s < N * N; s++) if (lab[s] !== best) free[s] = 0;
  // ---- raised nodes. walk() moves an upright body in a straight line and returns its height at the end, or NaN when it is blocked or drops
  const NN = N * N, BODY = 0.43, STEP = 0.42, TALL = 1.75, ux = [], uy = [], uz = [], cellUp = new Map(), links = new Map();
  function floorAt(x, z, y) { let f = 0; for (const b of physics.query(x, z, 1)) { const t = b.y + b.hy; if (t <= y + STEP && t > f && physics.overlap(b, x, z, 0.32)) f = t; } return f; }
  function walk(x0, z0, y, x1, z1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.12));
    for (let k = 1; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n;
      for (const b of physics.query(x, z, 1)) if (b.y + b.hy > y + STEP && b.y - b.hy < y + TALL && physics.overlap(b, x, z, BODY)) return NaN;
      const f = floorAt(x, z, y); if (f < y - 0.5) return NaN; y = f; }
    return y;
  }
  const px = k => k < NN ? cx(k % N) : ux[k - NN], pz = k => k < NN ? cx((k / N) | 0) : uz[k - NN], py = k => k < NN ? 0 : uy[k - NN];
  const link = (a, b) => { let l = links.get(a); if (!l) links.set(a, l = []); if (!l.includes(b)) l.push(b); };
  const upAt = (c, y) => { let b = -1, bd = 1.3; for (const k of cellUp.get(c) || []) { const d = Math.abs(py(k) - y); if (d < bd) { bd = d; b = k; } } return b; };
  {
    const OFF = [[0, 0], [0, 0.25], [0, -0.25], [0.25, 0], [-0.25, 0], [0, 0.4], [0, -0.4], [0.4, 0], [-0.4, 0]], todo = [];
    const expand = k => { const x = px(k), z = pz(k), y = py(k), i = idx(x), j = idx(z);
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const a = i + p, c = j + q, m = c * N + a; if (!p && !q || a < 0 || c < 0 || a >= N || c >= N) continue;
        if (free[m]) { if (k >= NN && walk(x, z, y, cx(a), cx(c)) < 0.3) { link(k, m); link(m, k); continue; } if (k < NN) continue; }
        const old = upAt(m, y); if (old >= 0) { if (Math.abs(walk(x, z, y, px(old), pz(old)) - py(old)) < 0.3) link(k, old); continue; }
        for (const [ox, oz] of OFF) { const h = walk(x, z, y, cx(a) + ox, cx(c) + oz); if (!(h > 0.3)) continue; const n = NN + ux.length; ux.push(cx(a) + ox); uz.push(cx(c) + oz); uy.push(h); let l = cellUp.get(m); if (!l) cellUp.set(m, l = []); l.push(n); link(k, n); todo.push(n); break; } } };
    for (let k = 0; k < NN; k++) if (free[k]) { const i = k % N, j = (k / N) | 0; let edge = false; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + p, c = j + q; if (a >= 0 && c >= 0 && a < N && c < N && !free[c * N + a]) edge = true; } if (edge) expand(k); }
    while (todo.length) expand(todo.pop());
  }
  const g = new Float32Array(NN + ux.length), from = new Int32Array(NN + ux.length), mark = new Int32Array(NN + ux.length); let run = 0;
  // Closest node a body at (x, y, z) can reach in a straight line. A node behind a wall is only used when nothing else is near
  const A = new THREE.Vector3(), B = new THREE.Vector3(), sees = (x, y, z, k, h, e) => physics.lineOfSight(A.set(x, y + h, z), B.set(px(k), py(k) + e, pz(k)));
  function nearest(x, z, y = 0) {
    const i = idx(x), j = idx(z), own = j * N + i;
    if (y > 0.6) { const c = upAt(own, y); if (c >= 0 && sees(x, y, z, c, 0.9, 0.9)) return c; } else if (free[own]) return own;
    const near = []; for (let q = -6; q <= 6; q++) for (let p = -6; p <= 6; p++) { const a = i + p, c = j + q; if (a < 0 || c < 0 || a >= N || c >= N) continue; const m = c * N + a; if (free[m]) near.push(m); if (cellUp.has(m)) near.push(...cellUp.get(m)); }
    if (near.length) { const cost = k => Math.hypot(px(k) - x, pz(k) - z) + Math.abs(py(k) - y) * 2, l = near.map(k => [cost(k), k]).sort((a, b) => a[0] - b[0]);
      for (let n = 0; n < l.length && n < 40; n++) if (sees(x, y, z, l[n][1], 0.9, 0.9)) return l[n][1];
      for (let n = 0; n < l.length && n < 60; n++) if (sees(x, y, z, l[n][1], 1.5, 1.5)) return l[n][1];
      return l[0][1]; }
    for (let r = 7; r < 14; r++) for (let q = -r; q <= r; q++) for (let p = -r; p <= r; p++) { const a = i + p, c = j + q; if (Math.max(Math.abs(p), Math.abs(q)) === r && a >= 0 && c >= 0 && a < N && c < N && free[c * N + a]) return c * N + a; }
    return -1;
  }
  const clear = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.3); for (let k = 1; k < n; k++) { const t = k / n; if (!free[idx(a.z + (b.z - a.z) * t) * N + idx(a.x + (b.x - a.x) * t)]) return false; } return true; };
  function findPath(a, b, way = 0) {
    const t = target(), up = t && b.y < 1 && t.y > 1 && Math.hypot(b.x - t.x, b.z - t.z) < 2.6, s = nearest(a.x, a.z, a.y || 0), e = up ? nearest(t.x, t.z, t.y) : nearest(b.x, b.z, b.y || 0); if (s < 0 || e < 0) return [];
    run++; const heap = [], ex = px(e), ez = pz(e);
    const H = k => { const p = Math.abs(px(k) - ex), q = Math.abs(pz(k) - ez); return Math.max(p, q) + 0.414 * Math.min(p, q); };
    const push = (f, k) => { let i = heap.push([f, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const r = heap[0], t = heap.pop(); if (heap.length) { heap[0] = t; let i = 0; for (;;) { let m = i; const q = 2 * i + 1; if (q < heap.length && heap[q][0] < heap[m][0]) m = q; if (q + 1 < heap.length && heap[q + 1][0] < heap[m][0]) m = q + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return r; };
    g[s] = 0; mark[s] = run; from[s] = -1; push(H(s), s); let ok = false;
    while (heap.length) {
      const [f, k] = pop(); if (k === e) { ok = true; break; } if (f > g[k] + H(k) + 1e-3) continue;
      const l = links.get(k); if (l) for (const m of l) { const c = g[k] + Math.hypot(px(m) - px(k), pz(m) - pz(k)) * 1.05 + (way && MAP.ways && py(m) > 0.4 && MAP.ways.some((w, i) => i !== way - 1 && Math.hypot(px(m) - w[0], pz(m) - w[1]) < w[2]) ? 6 : 0); if (mark[m] !== run || c < g[m] - 1e-4) { mark[m] = run; g[m] = c; from[m] = k; push(c + H(m), m); } }
      if (k >= NN) continue; const i = k % N, j = (k / N) | 0;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
        if (!p && !q) continue; const x = i + p, z = j + q; if (x < 0 || z < 0 || x >= N || z >= N) continue; const m = z * N + x;
        if (!free[m] || (p && q && (!free[j * N + x] || !free[z * N + i]))) continue;
        const c = g[k] + (p && q ? 1.414 : 1); if (mark[m] !== run || c < g[m] - 1e-4) { mark[m] = run; g[m] = c; from[m] = k; push(c + H(m), m); }
      }
    }
    if (!ok) return [];
    const pts = []; let raised = false; for (let k = e; k >= 0; k = from[k]) { pts.push(new THREE.Vector3(px(k), py(k), pz(k))); if (k >= NN) raised = true; } pts.reverse();
    const open = (a, b) => a.y < 0.3 && b.y < 0.3 ? clear(a, b) : Math.abs(walk(a.x, a.z, a.y, b.x, b.z) - b.y) < 0.3;
    const out = []; let c = 0; while (c < pts.length - 1) { let n = Math.min(pts.length - 1, c + (raised && (pts[c].y > 0.3 || pts[c + 1].y > 0.3) ? 14 : 30)); while (n > c + 1 && !open(pts[c], pts[n])) n--; out.push(pts[n]); c = n; }
    return out.length ? out : [pts[0]];
  }
  const isFree = (x, z, y = 0) => Math.abs(x) < half && Math.abs(z) < half && (y > 0.6 ? upAt(idx(z) * N + idx(x), y) >= 0 : !!free[idx(z) * N + idx(x)]);
  function randomFree(x, z, r, y = 0) { for (let t = 0; t < 30; t++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r, p = x + Math.cos(a) * d, q = z + Math.sin(a) * d; if (!isFree(p, q, y)) continue; const u = y > 0.6 ? upAt(idx(q) * N + idx(p), y) : -1; return u >= 0 ? new THREE.Vector3(px(u), py(u), pz(u)) : new THREE.Vector3(p, 0, q); } return null; }
  return { findPath, isFree, randomFree, size: N, raised: () => ux.map((x, i) => [x, uy[i], uz[i], (links.get(NN + i) || []).length]) };
}
