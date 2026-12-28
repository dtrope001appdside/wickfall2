// Small modelling kit: lofts, bevelled boxes, tubes, straps. Everything is merged into one skinned geometry.
import * as THREE from 'three';
import { TILE } from './enemies-tex.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const mat = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(sx, sy, sz));
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1440662683) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295 * 2 - 1; };
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}
export const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// key: [x, y, z, side radius, front radius, back radius, squareness]
export function sampleKeys(keys, t, out = []) {
  const n = keys.length - 1, f = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(f), u = f - i, A = keys[Math.max(0, i - 1)], B = keys[i], C = keys[i + 1], D = keys[Math.min(n, i + 2)];
  for (let k = 0; k < 7; k++) out[k] = cr(A[k] ?? 2, B[k] ?? 2, C[k] ?? 2, D[k] ?? 2, u); return out;
}
const sp = (s, e) => Math.sign(s) * Math.pow(Math.abs(s), e);
// Tube through the keys. theta 0 is the front.
export function loft(keys, nu, nv, { front = [0, 0, -1], disp = null, cap0 = false, cap1 = false, thick = 0 } = {}) {
  const p = [], uv = [], cav = [], idx = [], F = V(...front), rows = [], S = 48; let L = [0], a = sampleKeys(keys, 0);
  for (let i = 1; i <= S; i++) { const b = sampleKeys(keys, i / S); L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + 1e-5); a = b; }
  const at = s => { s *= L[S]; let i = 0; while (i < S - 1 && L[i + 1] < s) i++; return (i + (s - L[i]) / (L[i + 1] - L[i])) / S; };
  let rm = 0; for (const k of keys) rm += (k[3] + (k[4] + k[5]) / 2) / 2; rm /= keys.length;
  const T = V(0, 0, 0), side = V(0, 0, 0), fr = V(0, 0, 0), c = V(0, 0, 0), q = V(0, 0, 0);
  const frame = t => { const k0 = sampleKeys(keys, Math.max(0, t - 0.02)), k1 = sampleKeys(keys, Math.min(1, t + 0.02)); T.set(k1[0] - k0[0], k1[1] - k0[1], k1[2] - k0[2]).normalize(); side.crossVectors(T, F).normalize(); fr.crossVectors(side, T); };
  // point on the finished surface, for seams and patches
  const on = (t, th, off = 0) => { const k = sampleKeys(keys, t); frame(t); const cs = Math.cos(th), sn = Math.sin(th), e = 2 / k[6], d = (disp ? disp(th, t, k) : 0) + off; return c.set(k[0], k[1], k[2]).addScaledVector(side, sp(sn, e) * (k[3] + d)).addScaledVector(fr, sp(cs, e) * ((cs > 0 ? k[4] : k[5]) + d)).toArray(); };
  const row = (t, off, sv) => {
    const k = sampleKeys(keys, t); frame(t); c.set(k[0], k[1], k[2]);
    const st = p.length / 3;
    for (let i = 0; i <= nu; i++) {
      const th = i / nu * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th), e = 2 / k[6], x = sp(sn, e), y = sp(cs, e), d = (disp && i < nu ? disp(th, t, k) : disp ? disp(0, t, k) : 0) + off;
      q.copy(c).addScaledVector(side, x * (k[3] + d)).addScaledVector(fr, y * ((cs > 0 ? k[4] : k[5]) + d)); p.push(q.x, q.y, q.z); uv.push(i / nu * 6.283 * rm, sv * L[S]); cav.push(1 + Math.max(-0.5, Math.min(0.2, (d - off) * 75)));
    }
    return st;
  };
  for (let j = 0; j <= nv; j++) rows.push(row(at(j / nv), 0, j / nv));
  if (thick) { rows.push(row(1, -thick, 1.02)); for (let j = nv; j >= 0; j -= Math.max(1, nv >> 1)) rows.push(row(at(j / nv), -thick, 1.02)); rows.push(rows[0]); }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nu; i++) { const A = rows[j] + i, B = rows[j + 1] + i; idx.push(A, B, A + 1, A + 1, B, B + 1); }
  for (const [on, r, t] of [[cap0, rows[0], 0], [cap1, rows[nv], 1]]) if (on) { const k = sampleKeys(keys, t), m = p.length / 3; p.push(k[0], k[1], k[2]); uv.push(0, 0); cav.push(1); for (let i = 0; i < nu; i++) t ? idx.push(r + i, m, r + i + 1) : idx.push(r + i, r + i + 1, m); }
  return { p, uv, idx, cav, on };
}
// Bevelled box, optionally subdivided, puffed and bent
export function rbox(w, h, d, r = 0.004, { nx = 1, ny = 1, nz = 1, puff = 0, deform = null, plain = false } = {}) {
  const H = [w / 2, h / 2, d / 2], n = [nx, ny, nz], p = [], uv = [], idx = []; r = Math.min(r, H[0] * 0.95, H[1] * 0.95, H[2] * 0.95);
  const lines = H.map((e, a) => { if (plain) return [-e, e]; const l = [-e]; for (let i = 0; i <= n[a]; i++) l.push(-(e - r) + 2 * (e - r) * i / n[a]); l.push(e); return l; });
  const c = [0, 0, 0], q = [0, 0, 0];
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const u = (a + 1) % 3, v = (a + 2) % 3, lu = lines[u], lv = lines[v], st = p.length / 3;
    for (const y of lv) for (const x of lu) {
      c[a] = s * H[a]; c[u] = x; c[v] = y; let l = 0;
      if (!plain) { for (let k = 0; k < 3; k++) { q[k] = Math.max(-(H[k] - r), Math.min(H[k] - r, c[k])); c[k] -= q[k]; l += c[k] * c[k]; } l = r / Math.sqrt(l || 1); for (let k = 0; k < 3; k++) c[k] = q[k] + c[k] * l; }
      if (puff) { const g = (1 - (x / H[u]) ** 2) * (1 - (y / H[v]) ** 2); c[a] += s * puff * g * (a === 1 ? 0.4 : 1); }
      const o = [c[0], c[1], c[2]]; if (deform) deform(o); p.push(o[0], o[1], o[2]);
      if (a === 0) uv.push(y, x); else if (a === 1) uv.push(y, x); else uv.push(x, y);
      if (a === 0) { uv[uv.length - 2] = y; uv[uv.length - 1] = x; } if (a === 1) { uv[uv.length - 2] = y; uv[uv.length - 1] = x; }
    }
    const W = lu.length;
    for (let j = 0; j < lv.length - 1; j++) for (let i = 0; i < W - 1; i++) { const A = st + j * W + i, B = A + W; s > 0 ? idx.push(A, A + 1, B, A + 1, B + 1, B) : idx.push(A, B, A + 1, A + 1, B, B + 1); }
  }
  return { p, uv, idx };
}
// Turned part along -Z. profile: [z, r]...
export function turned(prof, n = 12) {
  const p = [], uv = [], idx = []; let s = 0;
  prof.forEach(([z, r], j) => { if (j) s += Math.hypot(z - prof[j - 1][0], r - prof[j - 1][1]); for (let i = 0; i <= n; i++) { const t = i / n * 6.283185; p.push(Math.cos(t) * r, Math.sin(t) * r, z); uv.push(i / n * 0.12, s); } });
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const A = j * (n + 1) + i, B = A + n + 1; idx.push(A, A + 1, B, A + 1, B + 1, B); }
  return { p, uv, idx };
}
// Round tube with varying radius through points
export function tube(pts, r, nu = 6, nv = 8, caps = true) {
  const R = i => Array.isArray(r) ? r[Math.min(r.length - 1, i)] : r;
  const c = new THREE.CatmullRomCurve3(pts.map(a => V(...a)), false, 'centripetal'), p = [], uv = [], idx = [], T = V(), N = V(), B = V(), q = V(); c.getTangent(0, T); N.set(Math.abs(T.y) > 0.8 ? 1 : 0, Math.abs(T.y) > 0.8 ? 0 : 1, 0); const len = c.getLength(), ext = caps ? 1 : 0;
  for (let j = -ext; j <= nv + ext; j++) {
    const t = Math.min(1, Math.max(0, j / nv)), f = t * (Array.isArray(r) ? r.length - 1 : 0), i0 = Math.floor(f), rr = R(i0) + (R(i0 + 1) - R(i0)) * (f - i0); c.getPoint(t, q); c.getTangent(t, T); N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
    let k = rr; if (j < 0) { q.addScaledVector(T, -rr * 0.7); k = rr * 0.5; } if (j > nv) { q.addScaledVector(T, rr * 0.7); k = rr * 0.5; }
    for (let i = 0; i <= nu; i++) { const a = i / nu * 6.283185; p.push(q.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * k, q.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * k, q.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * k); uv.push(i / nu * 6.28 * k, t * len); }
  }
  const n = nv + 2 * ext, W = nu + 1; for (let j = 0; j < n; j++) for (let i = 0; i < nu; i++) { const A = j * W + i, D = A + W; idx.push(A, A + 1, D, A + 1, D + 1, D); }
  if (caps) for (const j of [0, n]) { const m = p.length / 3, s = j * W; let x = 0, y = 0, z = 0; for (let i = 0; i < nu; i++) { x += p[(s + i) * 3]; y += p[(s + i) * 3 + 1]; z += p[(s + i) * 3 + 2]; } p.push(x / nu, y / nu, z / nu); uv.push(0, 0); for (let i = 0; i < nu; i++) j ? idx.push(s + i, s + i + 1, m) : idx.push(s + i, m, s + i + 1); }
  return { p, uv, idx };
}
// Flat webbing. pts: [x,y,z], nrm(pointIndexFraction, position) -> outward normal
export function strap(pts, nrm, w, t, nv = 10) {
  const c = new THREE.CatmullRomCurve3(pts.map(a => V(...a)), false, 'centripetal'), p = [], uv = [], idx = [], T = V(), N = V(), B = V(), q = V(), len = c.getLength();
  for (let j = 0; j <= nv; j++) { const f = j / nv; c.getPoint(f, q); c.getTangent(f, T); N.set(...nrm(f, q)); N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
    for (const [a, b, u] of [[-1, 1, 0], [1, 1, w], [1, -1, w + t], [-1, -1, 0]]) { p.push(q.x + B.x * a * w / 2 + N.x * b * t / 2, q.y + B.y * a * w / 2 + N.y * b * t / 2, q.z + B.z * a * w / 2 + N.z * b * t / 2); uv.push(f * len, u); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < 4; i++) { const A = j * 4 + i, D = j * 4 + (i + 1) % 4; idx.push(A, A + 4, D, D, A + 4, D + 4); }
  return { p, uv, idx };
}
// Sphere grid shaped by fn(direction, out)
export function ball(nu, nv, fn, v0 = 0, v1 = Math.PI, u0 = 0, u1 = Math.PI * 2) {
  const p = [], uv = [], idx = [], d = V(), o = V();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = u0 + (u1 - u0) * i / nu, b = v0 + (v1 - v0) * j / nv; d.set(Math.sin(a) * Math.sin(b), Math.cos(b), -Math.cos(a) * Math.sin(b)); fn(d, o, a, b); p.push(o.x, o.y, o.z); uv.push(a * 0.11, b * 0.11); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = j * (nu + 1) + i, B = A + nu + 1; idx.push(A, B, A + 1, A + 1, B, B + 1); }
  return { p, uv, idx };
}
export class Mesher {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.mat = []; this.si = []; this.sw = []; this.idx = []; this.parts = []; this.group = 0; this.r = 1; }
  rnd() { this.r = (this.r * 16807) % 2147483647; return this.r / 2147483647; }
  // o: {m, bone | weights(x,y,z)->[[bone,w]...], layer, color:[r,g,b], rough, metal, shade(x,y,z)->[r,g,b]|null, open, vary}
  add(g, o) {
    const P = g.p.slice(), n = P.length / 3, v = V(), idx = g.idx.slice();
    if (o.m) for (let i = 0; i < n; i++) { v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(o.m); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
    // outward winding from the signed volume around the centroid
    let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += P[i * 3]; cy += P[i * 3 + 1]; cz += P[i * 3 + 2]; } cx /= n; cy /= n; cz /= n; if (o.centre) [cx, cy, cz] = o.centre;
    let vol = 0; const N = new Float64Array(n * 3), key = new Map(), rep = new Int32Array(n);
    for (let i = 0; i < n; i++) { const k = Math.round((P[i * 3] + 4) * 8000) * 4294967296 + Math.round((P[i * 3 + 1] + 4) * 8000) * 65536 + Math.round((P[i * 3 + 2] + 4) * 8000); const q = key.get(k); if (q === undefined) { key.set(k, i); rep[i] = i; } else rep[i] = q; }
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, wx = P[c] - ax, wy = P[c + 1] - ay, wz = P[c + 2] - az;
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; vol += nx * (ax - cx) + ny * (ay - cy) + nz * (az - cz);
      for (const i of [idx[t], idx[t + 1], idx[t + 2]]) { const r = rep[i] * 3; N[r] += nx; N[r + 1] += ny; N[r + 2] += nz; }
    }
    const s = vol < 0 ? -1 : 1; if (s < 0) for (let t = 0; t < idx.length; t += 3) { const a = idx[t]; idx[t] = idx[t + 1]; idx[t + 1] = a; }
    const st = this.pos.length / 3, L = o.layer ?? 0, k = 1 / TILE[L], du = this.rnd(), dv = this.rnd(), f = 1 + (this.rnd() - 0.5) * (o.vary ?? 0.14), C = o.color;
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], r = rep[i] * 3, l = s / (Math.hypot(N[r], N[r + 1], N[r + 2]) || 1);
      this.pos.push(x, y, z); this.nor.push(N[r] * l, N[r + 1] * l, N[r + 2] * l); this.uv.push(g.uv[i * 2] * k + (o.fixUv ? 0 : du), g.uv[i * 2 + 1] * k + (o.fixUv ? 0 : dv));
      const c = o.shade && o.shade(x, y, z) || C, f2 = f * (g.cav ? g.cav[i] : 1); this.col.push(c[0] * f2, c[1] * f2, c[2] * f2); this.mat.push(L, o.rough ?? 1, o.metal ?? 0, 1);
      const w = o.weights ? o.weights(x, y, z) : null; for (let j = 0; j < 4; j++) { this.si.push(w ? w[j]?.[0] ?? 0 : j ? 0 : o.bone); this.sw.push(w ? w[j]?.[1] ?? 0 : j ? 0 : 1); }
    }
    for (const i of idx) this.idx.push(st + i);
    this.parts.push([st, st + n, this.idx.length - idx.length, this.idx.length, this.group, o.ao ?? 0.2]);
  }
  // Ambient occlusion from a coarse voxel copy of the soldier in its bind pose
  bakeAO() {
    const S = 0.02, D = []; for (let i = 0; i < 16; i++) { const y = 1 - (i + 0.5) / 8, r = Math.sqrt(1 - y * y), a = i * 2.39996; D.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    const steps = [0.035, 0.055, 0.085, 0.125, 0.18], P = this.pos, wt = [1, 0.85, 0.65, 0.45, 0.28];
    for (const gr of new Set(this.parts.map(p => p[4]))) {
      const W = 110, H = 110, vox = new Uint8Array(W * H * W), oy = 0.1, hx = W * S / 2, at = (x, y, z) => { const i = (x + hx) / S | 0, j = (y + oy + (gr ? 1 : 0)) / S | 0, k = (z + hx) / S | 0; return i < 0 || j < 0 || k < 0 || i >= W || j >= H || k >= W ? -1 : (j * W + k) * W + i; };
      const put = (x, y, z) => { const v = at(x, y, z); if (v >= 0) vox[v] = 1; };
      for (const p of this.parts) if (p[4] === gr) for (let t = p[2]; t < p[3]; t += 3) {
        const a = this.idx[t] * 3, b = this.idx[t + 1] * 3, c = this.idx[t + 2] * 3, n = Math.min(12, Math.ceil(Math.max(Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[a] - P[c], P[a + 1] - P[c + 1], P[a + 2] - P[c + 2]), Math.hypot(P[b] - P[c], P[b + 1] - P[c + 1], P[b + 2] - P[c + 2])) / 0.02));
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; put(P[a] * w + P[b] * u + P[c] * v, P[a + 1] * w + P[b + 1] * u + P[c + 1] * v, P[a + 2] * w + P[b + 2] * u + P[c + 2] * v); }
      }
      for (const p of this.parts) if (p[4] === gr) for (let i = p[0]; i < p[1]; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx = this.nor[i * 3], ny = this.nor[i * 3 + 1], nz = this.nor[i * 3 + 2]; let o = 0, tot = 0;
        for (const d of D) { const c = d[0] * nx + d[1] * ny + d[2] * nz; if (c < 0.2) continue; tot += c; for (let s = 0; s < 5; s++) { const r = steps[s], v = at(x + d[0] * r + nx * 0.012, y + d[1] * r + ny * 0.012, z + d[2] * r + nz * 0.012); if (v >= 0 && vox[v]) { o += c * wt[s]; break; } } }
        this.mat[i * 4 + 3] = Math.max(p[5], 1 - 0.88 * o / (tot || 1));
      }
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n), n = this.pos.length / 3;
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(this.nor.map(v => Math.round(v * 32767))), 3, true)); g.setAttribute('uv', f(this.uv, 2)); g.setAttribute('color', f(this.col, 3)); g.setAttribute('aMat', f(this.mat, 4));
    const w = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < 4; j++) s += this.sw[i * 4 + j]; let r = 255; for (let j = 3; j > 0; j--) { const v = Math.round(this.sw[i * 4 + j] / s * 255); w[i * 4 + j] = v; r -= v; } w[i * 4] = Math.max(0, r); }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.si), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1));
    g.boundingSphere = new THREE.Sphere(V(0, 0, 0), 1e3); return g;
  }
}
