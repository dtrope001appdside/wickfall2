// Reusable props for the compound. Every function draws in the builder's local frame and registers matching colliders.
import { CatmullRomCurve3, Vector3 } from 'three';
import { rnd, rr } from './world-build.js';
import { DECALS as D, SCREENS as SC } from './world-tex.js';
const TAU = Math.PI * 2, PI = Math.PI;
export const COL = { olive: 0x5f6644, olive2: 0x4c543a, tan: 0x9a8560, grey: 0x7d8082, dark: 0x1b1c1e, black: 0x0d0d0f, blue: 0x2b4a63, red: 0x7a2c1f, green: 0x3e5a48, sand: 0xc9b48c, white: 0xb9b8b0, yellow: 0xb88a1c, orange: 0x9c4a1c };

export const decal = (B, name, x, y, z, w, ry = 0, rx = 0, rz = 0, tint = 0xffffff) => { const n = B.name, t = B.t, a = B.ao, u = D[name]; B.use('decal', tint).card(x, y, z, w, w / u[4], u, ry, rx, rz); B.use(n); B.t = t; B.ao = a; };
export const floorDecal = (B, name, x, z, w, rz = 0, y = 0.012) => decal(B, name, x, y, z, w, 0, -PI / 2, rz);
export const screen = (B, name, x, y, z, w, h, ry = 0, rx = 0, k = 1) => { B.use('screen', [k, k, k]).card(x, y, z, w, h, SC[name], ry, rx); };
export const glow = (B, x, y, z, sx, sy, sz, col, k = 1, o) => { B.use('emit', [col[0] * k, col[1] * k, col[2] * k]).box(x, y, z, sx, sy, sz, { b: 0, ...o }); };

export function blastWall(B, x, z, len, ry, h = 4.1) { // runs along local X, centred
  B.at(x, 0, z, ry, () => {
    const n = Math.round(len / 1.5), w = len / n;
    for (let i = 0; i < n; i++) { const px = -len / 2 + (i + 0.5) * w, dh = rr(-0.03, 0.03), g = rr(0.8, 1.06); B.use('concrete', [g, g * rr(0.97, 1), g * rr(0.93, 0.99)]);
      B.at(px, dh, rr(-0.02, 0.02), PI / 2 + rr(-0.006, 0.006), () => B.extrude([[-0.46, -0.05], [0.46, -0.05], [0.46, 0.22], [0.2, 0.55], [0.17, 1.6], [0.13, h], [-0.13, h], [-0.17, 1.6], [-0.2, 0.55], [-0.46, 0.22]], w - 0.035, { b: 0.03 }), 0, rr(-0.004, 0.004));
      B.use('steel:n', 0x8a7a6a); for (const s of [-0.4, 0.4]) B.tube([[px + s - 0.05, h - 0.03, 0], [px + s - 0.05, h + 0.09, 0], [px + s + 0.05, h + 0.09, 0], [px + s + 0.05, h - 0.03, 0]], 0.012, 3); }
    B.col(0, h / 2, 0, len, h, 0.32); B.col(0, 0.18, 0, len, 0.36, 0.9);
  });
}
export function razorWire(B, x, y, z, len, ry, r = 0.36) { // coil along local X
  B.at(x, y, z, ry, () => {
    B.use('wire', 0x9fa3a6); const pitch = 0.32, seg = 10, n = Math.floor(len / pitch) * seg, b = B.b; b.room((n + 1) * 2, n * 6); let s = b.n;
    for (let i = 0; i <= n; i++) { const t = i / seg, a = t * TAU, px = -len / 2 + t * pitch + Math.sin(t * 2.3) * 0.05, rad = r * (1 + 0.06 * Math.sin(t * 1.7)), c = Math.cos(a), q = Math.sin(a); this_vtx(px - 0.011); this_vtx(px + 0.011); function this_vtx(xx) { B.vtx(xx, r * 0.92 + q * rad, c * rad, 0, q, c, 0, 0); } }
    for (let i = 0; i < n; i++) { const q = s + i * 2; B.tri(q, q + 1, q + 2); B.tri(q + 1, q + 3, q + 2); }
    const m = Math.floor(n / 3); b.room(m * 4, m * 6); // barbs
    for (let i = 0; i < m; i++) { const t = (i * 3 + 1) / seg, a = t * TAU, px = -len / 2 + t * pitch + Math.sin(t * 2.3) * 0.05, rad = r * (1 + 0.06 * Math.sin(t * 1.7)), c = Math.cos(a), q = Math.sin(a), cy = r * 0.92 + q * rad, cz = c * rad, k = 0.032, e = b.n; B.vtx(px - k, cy, cz, 0, q, c, 0, 0); B.vtx(px, cy - c * 0.012, cz + q * 0.012, 0, q, c, 0, 0); B.vtx(px + k, cy, cz, 0, q, c, 0, 0); B.vtx(px, cy + c * 0.012, cz - q * 0.012, 0, q, c, 0, 0); B.tri(e, e + 1, e + 2); B.tri(e, e + 2, e + 3); }
    B.use('steel:n', 0x6d6f70); for (const h of [0.1, 0.62]) B.rod(-len / 2, h, h > 0.5 ? 0 : 0.0, len / 2, h, 0, 0.006, 4);
    const p = Math.round(len / 3); for (let i = 0; i <= p; i++) { const px = -len / 2 + i * len / p; for (const d of [-1, 1]) B.box(px, 0.3, d * 0.16, 0.035, 0.68, 0.035, { rx: d * 0.5, b: 0 }); B.box(px, 0, 0, 0.12, 0.05, 0.3, { b: 0 }); }
  });
}
export function jersey(B, x, z, ry, len = 3, tint = 1, stripe = false) { // along local X
  B.at(x, 0, z, ry, () => { const g = tint * rr(0.85, 1.05); B.use('concrete', [g, g * 0.985, g * 0.95]);
    B.at(0, 0, 0, PI / 2, () => { for (const s of [-1, 1]) B.at(0, 0, s * (len / 4), 0, () => B.extrude([[-0.3, 0], [0.3, 0], [0.3, 0.09], [0.17, 0.36], [0.1, 0.92], [0.075, 0.95], [-0.075, 0.95], [-0.1, 0.92], [-0.17, 0.36], [-0.3, 0.09]], len / 2 - 0.012, { b: 0.02 })); });
    B.use('steel:n', 0x6f6a62); for (const s of [-1, 1]) for (const h of [0.3, 0.7]) B.cyl(s * (len / 2 + 0.01), h, 0, 0.045, 0.05, 8);
    if (stripe) for (const s of [-1, 1]) B.at(0, 0.64, s * 0.142, s > 0 ? 0 : PI, () => decal(B, 'hazard', 0, 0, 0, len * 0.7, 0, -0.122));
    B.col(0, 0.475, 0, len, 0.95, 0.22); B.col(0, 0.16, 0, len, 0.32, 0.56); });
}
// Filled sack: a loft along local X. The ends narrow to a flat stitched hem, the belly bulges and sags. near: finer mesh for cover at the player's start
const HULL = [[[1, 0.03, 0.80], [0.90, 0.42, 0.90], [0.62, 0.93, 0.99], [0, 1, 1]], [[1, 0.03, 0.78], [0.945, 0.16, 0.80], [0.86, 0.60, 0.92], [0.55, 0.96, 1], [0, 1, 1]]].map(h => [...h.map(([x, a, b]) => [-x, a, b]), ...h.slice(0, -1).reverse()]);
function bag(B, x, y, z, ry, sx, sy, sz, near) {
  const R = HULL[near ? 1 : 0], m = near ? 14 : 10, n = R.length, sag = rr(-0.012, 0.014), tw = rr(-0.10, 0.10), ph = rr(0, 6), k = rr(0.9, 1.1), e = [rr(-0.022, 0.012), rr(-0.022, 0.012)], sk = [rr(-0.05, 0.05), rr(-0.05, 0.05)], p = (v, q) => Math.sign(v) * Math.pow(Math.abs(v), q), P = [];
  for (const [t, h, w] of R) for (let i = 0; i < m; i++) { const a = i / m * TAU, c = p(Math.cos(a), 0.62), s = p(Math.sin(a), 0.72), E = Math.pow(Math.abs(t), 4), q = t < 0 ? 0 : 1, lump = 0.009 * Math.sin(t * 7 * k + ph + c) * (1 - E);
    P.push([t * sx / 2 * (1 - 0.05 * E * c * c) + E * sk[q] * c * sz * 0.4, (s * h * sy / 2 + lump) + sag * (1 - t * t) + tw * t * c * 0.10 + E * e[q], c * w * sz / 2 + lump]); }
  B.at(x, y, z, ry, () => {
    const b = B.b, T = B.tile, t0 = B.t, ou = rr(0, 5), ov = rr(0, 5); b.room(n * m, (n - 1) * m * 6); const s = b.n;
    for (let j = 0; j < n; j++) { const f = near && (j === 1 || j === n - 2) ? 0.66 : j === 0 || j === n - 1 ? 0.9 : 1; B.t = f < 1 ? t0.map(v => v * Math.sqrt(f)) : t0;
      for (let i = 0; i < m; i++) { const a = P[j * m + (i + 1) % m], c = P[j * m + (i + m - 1) % m], d = P[Math.min(n - 1, j + 1) * m + i], g = P[Math.max(0, j - 1) * m + i], q = P[j * m + i], ux = a[0] - c[0], uy = a[1] - c[1], uz = a[2] - c[2], vx = d[0] - g[0], vy = d[1] - g[1], vz = d[2] - g[2];
        B.vtx(q[0], q[1], q[2], vy * uz - vz * uy, vz * ux - vx * uz, vx * uy - vy * ux, (q[0] + ou) * T, (q[2] + q[1] * (q[2] < 0 ? -1 : 1) + ov) * T); } }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < m; i++) { if (near ? i > 8 && i < 12 : i === 7) continue; /* the underside rests on the row below */ const q = s + j * m + i, r = s + j * m + (i + 1) % m; B.tri(q, q + m, r); B.tri(r, q + m, r + m); }
    B.t = t0; });
}
// Curved or straight sandbag wall following a polyline of local points
export function sandbags(B, x, z, ry, pts, rows = 6, tint = COL.sand, near = false) {
  B.at(x, 0, z, ry, () => {
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const T = L[L.length - 1];
    const P = s => { s = Math.max(0, Math.min(T, s)); let i = 1; while (i < pts.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1]), a = pts[i - 1], b = pts[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(-(b[1] - a[1]), b[0] - a[0])]; };
    const bl = 0.52, bh = 0.155, n = Math.max(1, Math.round(T / bl)), w = T / n;
    for (let r = 0; r < rows; r++) { const odd = r & 1, end = r > rows - 3 ? (r - rows + 3) * 0.5 : 0;
      for (let d = 0; d < (r < 2 ? 2 : 1); d++) for (let i = 0; i < n + (odd ? 1 : 0); i++) { const s = (i + (odd ? 0 : 0.5)) * w; if (s < end || s > T - end) continue; if (r === rows - 1 && rnd() < 0.12) continue;
        const q = P(s), k = r < 2 ? (d ? 0.17 : -0.17) : 0; const c = rr(0.62, 1.12), base = tint; B.use('fabric', base); B.t = B.t.map((v, i) => Math.min(255, v * Math.sqrt(c * (i === 2 ? rr(0.9, 1.05) : 1))));
        bag(B, q[0] + Math.sin(q[2]) * k + rr(-0.015, 0.015), bh * 0.5 + r * bh * 0.94, q[1] + Math.cos(q[2]) * k + rr(-0.02, 0.02), q[2] + rr(-0.07, 0.07), w * 1.03 + 0.02, bh * rr(1.1, 1.24), 0.34 * rr(0.94, 1.06), near); } }
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = L[i] - L[i - 1], yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), h = rows * bh * 0.94; B.col((a[0] + b[0]) / 2, h / 2, (a[1] + b[1]) / 2, l + 0.2, h, 0.34, 'sand', yaw); }
  });
}
export function hesco(B, x, z, ry, n, h = 1.37, tiers = 1) { // n cells along local X; bulging fabric in welded mesh, coil hinges, earth fill
  B.at(x, 0, z, ry, () => { const w = 1.07; for (let t = 0; t < tiers; t++) { const m = n - t; for (let i = 0; i < m; i++) B.at((i - (m - 1) / 2) * w, t * h, rr(-0.03, 0.03), rr(-0.02, 0.02), () => {
    const c = rr(0.8, 1.12), am = [rr(0.05, 0.1), rr(0.05, 0.1), rr(0.04, 0.09), rr(0.04, 0.09)], lean = rr(-0.03, 0.03), sagT = rr(0.0, 0.05), ph = rr(0, 6);
    B.use('hesco', [c, c * 0.97, c * 0.9]); const side = (ax, sg, k) => B.grid(7, 6, (u, v) => { const a = (u - 0.5) * w, e = Math.sin(u * PI), lump = 0.5 + 0.5 * Math.sin(v * 7 + u * 5 + ph), o = (w / 2 + am[k] * Math.pow(e, 0.6) * Math.pow(Math.sin(Math.min(1, v * 1.02 + 0.02) * PI), 0.7) * (0.6 + 0.6 * lump)) * sg + lean * v, y = v * h - (v > 0.9 ? sagT * e : 0); return ax ? [a * sg, y, o] : [o, y, -a * sg]; }, w, h);
    side(1, 1, 0); side(1, -1, 1); if (i === 0) side(0, -1, 2); if (i === m - 1) side(0, 1, 3);
    B.use('gravel', 0xffffff).grid(8, 8, (u, v) => { const e = Math.sin(u * PI) * Math.sin(v * PI); return [(u - 0.5) * w * 1.0, h - 0.07 + 0.13 * Math.pow(e, 0.7) + 0.025 * Math.sin(u * 11 + ph) * Math.sin(v * 9 + ph) * e, -(v - 0.5) * w * 1.02 + lean]; }, w, w);
    B.use('steel:n', 0x8c8a84); for (const sg of [-1, 1]) { B.rod(-w / 2, h - 0.004, sg * w / 2 + lean, w / 2, h - 0.004, sg * w / 2 + lean, 0.006, 4); for (const sx of i === m - 1 ? [-1, 1] : [-1]) { const q = []; for (let k = 0; k <= 15; k++) { const a = k / 15 * TAU * 5; q.push([sx * w / 2 + Math.cos(a) * 0.022, 0.02 + k / 15 * (h - 0.03), sg * (w / 2 + 0.01) + Math.sin(a) * 0.022]); } B.tube(q, 0.004, 3); } }
  }); B.col(0, t * h + h / 2, 0, m * w, h, w + 0.06, 'dirt'); } });
}

export function crate(B, x, y, z, s, ry = 0, tint = [1, 0.95, 0.85], h = s) {
  B.at(x, y, z, ry, () => { B.use('wood', tint).box(0, h / 2, 0, s - 0.05, h - 0.05, s - 0.05, { b: 0 }); const t = 0.085, k = s / 2 - 0.012;
    for (const a of [-1, 1]) { for (const b of [-1, 1]) { B.box(a * k, h / 2, b * (k - 0.03), 0.03, h, t, { b: 0.005 }); B.box(a * (k - 0.03), h / 2, b * k, t, h, 0.03, { b: 0.005 }); }
      for (const yy of [t / 2, h - t / 2]) { B.box(0, yy, a * (k - 0.002), s - 0.19, t, 0.025); B.box(a * (k - 0.002), yy, 0, 0.025, t, s - 0.19); }
      const L = Math.hypot(s - 0.2, h - 0.2), an = Math.atan2(h - 0.2, s - 0.2); B.box(0, h / 2, a * (k - 0.004), L, t, 0.022, { rz: a * an }); B.box(a * (k - 0.004), h / 2, 0, 0.022, t, L, { rx: a * an }); }
    B.col(0, h / 2, 0, s, h, s, 'wood'); });
}
export function pallet(B, x, y, z, ry = 0) { B.at(x, y, z, ry, () => { B.use('wood', [0.95, 0.9, 0.85]); for (let i = 0; i < 7; i++) B.box(0, 0.128, -0.5 + i * 0.167, 1.2, 0.02, 0.11, { b: 0.003 }); for (const k of [-0.55, 0, 0.55]) { B.box(k, 0.07, 0, 0.09, 0.095, 1.0, { b: 0.004 }); B.box(k, 0.011, 0, 0.1, 0.02, 1.0, { b: 0.003 }); } }); }
export function barrel(B, x, z, tint, y = 0, lid = true) {
  B.use('paint', tint); B.at(x, y, z, rnd() * 6, () => { const r = 0.29, h = 0.88, rows = [[0, 0.02, 0, -1], [r - 0.02, 0.02, 0, -1], [r - 0.012, 0, 0.3, -1], [r + 0.008, 0.012, 1, 0], [r, 0.03, 1, 0.3]];
    for (const c of [0.3, 0.58]) rows.push([r, c - 0.03, 1, 0], [r + 0.012, c - 0.01, 1, -0.4], [r + 0.012, c + 0.01, 1, 0.4], [r, c + 0.03, 1, 0]); rows.push([r, h - 0.03, 1, -0.3], [r + 0.008, h - 0.01, 1, 0.2], [r - 0.008, h, 0, 1], [r - 0.02, h - 0.02, -1, 0.2], [r - 0.022, h - 0.022, 0, 1], [0, h - 0.022, 0, 1]); B.lathe(rows, 22);
    B.use('steel:n', 0x888888); B.cyl(0.16, h - 0.012, 0.08, 0.032, 0.02, 10); B.cyl(-0.15, h - 0.014, -0.1, 0.02, 0.016, 8); }); B.col(x, y + 0.44, z, 0.54, 0.88, 0.54, 'metal');
}
export function jerry(B, x, y, z, ry = 0, tint = COL.olive) { B.at(x, y, z, ry, () => { B.use('paint:n', tint).box(0, 0.22, 0, 0.17, 0.44, 0.34, { b: 0.025 }); for (const s of [-0.045, 0, 0.045]) B.tube([[s, 0.43, 0.1], [s, 0.49, 0.07], [s, 0.49, -0.07], [s, 0.43, -0.09]], 0.01, 5); B.cyl(0, 0.45, 0.14, 0.03, 0.05, 8); }); }
export function tyreStack(B, x, z, n) { for (let i = 0; i < n; i++) wheel(B, x + rr(-0.04, 0.04), 0.13 + i * 0.25, z + rr(-0.04, 0.04), 0.48, 0.25, 0, true); B.col(x, n * 0.125, z, 0.86, n * 0.25, 0.86, 'metal'); }

export function wheel(B, x, y, z, r, w, side = 1, flat = false) { // axis along local X (or Y when flat)
  B.at(x, y, z, 0, () => { const k = w / 2, rim = r * 0.56;
    B.use('grime', 0x121213); B.lathe([[rim, -k * 0.8, 0, -1], [r * 0.72, -k * 1.02, -0.2, -1], [r * 0.93, -k * 0.94, 0.6, -0.9], [r * 0.975, -k * 0.78, 1, -0.3], [r * 0.985, 0, 1, 0], [r * 0.975, k * 0.78, 1, 0.3], [r * 0.93, k * 0.94, 0.6, 0.9], [r * 0.72, k * 1.02, -0.2, 1], [rim, k * 0.8, 0, 1]], 24);
    const n = 26; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? 0.5 : 0)) / n * TAU; B.at(Math.cos(a) * r * 0.985, s * k * 0.5, Math.sin(a) * r * 0.985, -a, () => B.box(0, 0, 0, 0.034, k * 0.9, r * 0.13, { b: 0, skip: [1], rx: s * 0.35 })); }
    if (!flat) { B.use('coat', COL.olive2); for (const s of [-1, 1]) B.lathe([[rim, s * k * 0.82, 0, s], [rim * 0.94, s * k * 0.8, -0.8, s * 0.5], [rim * 0.88, s * k * 0.3, -0.8, s * 0.6], [rim * 0.5, s * k * 0.22, 0, s], [rim * 0.42, s * k * 0.62, 0.8, s * 0.5], [rim * 0.36, s * k * 0.7, 0, s], [0, s * k * 0.7, 0, s]][s > 0 ? 'slice' : 'reverse'](), 20);
      B.use('steel:n', 0x777777); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.cyl(Math.cos(a) * rim * 0.68, side * k * 0.27, Math.sin(a) * rim * 0.68, 0.022, 0.05, 6); } }
  }, 0, flat ? 0 : -PI / 2);
}

export function truck(B, x, z, ry, kind = 'cargo', tint = COL.olive) { // forward = local +Z
  B.at(x, 0, z, ry, () => {
    const paint = o => B.use('coat', tint, o), R = 0.56, ax = [2.45, -1.35, -2.65];
    // frame, axles, drivetrain
    B.use('coat', COL.black); for (const s of [-0.42, 0.42]) B.box(s, 0.92, -0.2, 0.09, 0.2, 7.1, { b: 0.01 }); for (const c of [-3.6, -2, -0.4, 1.2, 3.1]) B.box(0, 0.92, c, 0.8, 0.12, 0.1);
    for (const a of ax) { B.cyl(0, R, a, 0.075, 1.9, 10, { axis: 'x' }); B.at(0, R, a, 0, () => B.lathe([[0, -0.2, 0, -1], [0.12, -0.18, 0.5, -1], [0.2, 0, 1, 0], [0.12, 0.18, 0.5, 1], [0, 0.2, 0, 1]], 14), PI / 2); for (const s of [-0.55, 0.55]) { for (let i = 0; i < 4; i++) B.box(s, 0.72 + i * 0.022, a, 0.08, 0.018, 1.1 - i * 0.2, { b: 0.003 }); } }
    B.rod(0, R + 0.02, 1.6, 0, R, -2.4, 0.045, 8);
    for (const a of ax) for (const s of [-1, 1]) wheel(B, s * 1.02, R, a, R, 0.36, s);
    // cab and bonnet: side profiles extruded across the width
    const prof = (p, w, y = 0) => B.at(0, y, 0, -PI / 2, () => B.extrude(p, w, { b: 0.035 }));
    paint(); prof([[0.12, 1.08], [1.62, 1.08], [1.66, 1.88], [1.34, 2.62], [1.2, 2.7], [0.16, 2.7], [0.1, 2.6]], 2.24);
    prof([[1.6, 1.0], [3.42, 1.0], [3.46, 1.62], [3.3, 1.78], [1.6, 1.9]], 1.42);
    B.box(0, 2.74, 0.68, 1.9, 0.06, 1.0, { b: 0.02 }); for (let i = 0; i < 4; i++) B.box(-0.55 + i * 0.37, 1.845, 2.45, 0.05, 0.02, 1.3, { rx: 0.067, b: 0.008 });
    // wings
    for (const s of [-1, 1]) { const n = 9; for (let i = 0; i < n; i++) { const a = PI * (0.02 + 0.96 * (i + 0.5) / n), rr_ = 0.76; B.at(s * 0.98, R + Math.sin(a) * rr_ * 0.96, 2.45 + Math.cos(a) * rr_, 0, () => B.box(0, 0, 0, 0.56, 0.035, 0.285, { b: 0.008 }), PI / 2 - a); } B.box(s * 0.98, 1.0, 3.33, 0.56, 0.35, 0.05, { b: 0.012 }); B.box(s * 0.73, 1.25, 2.4, 0.03, 0.62, 1.7, { b: 0.008 });
      B.box(s * 1.0, 0.72, 1.05, 0.5, 0.05, 0.8, { b: 0.01 }); B.box(s * 1.0, 0.45, 1.05, 0.46, 0.04, 0.55, { b: 0.01 }); B.box(s * 1.12, 0.6, 1.05, 0.02, 0.32, 0.5);
      // door relief, window frame, handle, hinges
      B.box(s * 1.125, 1.5, 0.9, 0.022, 0.72, 1.12, { b: 0.01 }); B.box(s * 1.13, 2.62, 0.72, 0.03, 0.05, 1.1, { b: 0.01 }); B.box(s * 1.13, 2.24, 0.3, 0.03, 0.72, 0.06, { b: 0.01 }); B.box(s * 1.13, 2.23, 1.38, 0.03, 0.78, 0.055, { b: 0.01, rx: -0.4 });
      B.use('steel:n', 0x3a3b3c); B.box(s * 1.15, 1.66, 0.46, 0.03, 0.03, 0.14); for (const h of [1.3, 1.75]) B.cyl(s * 1.14, h, 1.48, 0.018, 0.12, 6);
      B.use('glass', 0xffffff).box(s * 1.121, 2.22, 0.84, 0.012, 0.66, 0.98, { b: 0.004 });
      // mirror
      B.use('coat:n', COL.black); B.tube([[s * 1.14, 1.95, 1.5], [s * 1.42, 1.98, 1.62], [s * 1.42, 2.5, 1.55], [s * 1.12, 2.55, 1.36]], 0.012, 5); B.box(s * 1.42, 2.25, 1.6, 0.17, 0.34, 0.04, { b: 0.015 }); B.use('glass').box(s * 1.42, 2.25, 1.576, 0.14, 0.3, 0.006, { b: 0 }); paint(); }
    // windscreen, split
    B.at(0, 2.265, 1.525, 0, () => { B.use('glass'); for (const s of [-1, 1]) B.box(s * 0.51, 0, 0, 0.94, 0.62, 0.02, { b: 0.004 }); paint(); B.box(0, 0, 0.006, 0.07, 0.72, 0.045, { b: 0.01 }); B.box(0, 0.355, 0.004, 2.1, 0.06, 0.045, { b: 0.01 }); B.box(0, -0.345, 0.004, 2.1, 0.06, 0.05, { b: 0.01 }); for (const s of [-1.03, 1.03]) B.box(s, 0, 0.004, 0.07, 0.74, 0.045, { b: 0.01 });
      B.use('coat:n', COL.black); for (const s of [-1, 1]) B.box(s * 0.45, -0.17, 0.035, 0.015, 0.4, 0.012, { rz: s * 0.7, b: 0 }); }, -0.405);
    // grille, lamps, bumper, tow gear
    B.use('coat', COL.black).box(0, 1.33, 3.44, 1.1, 0.5, 0.05); paint(); for (let i = 0; i < 9; i++) B.box(-0.48 + i * 0.12, 1.33, 3.475, 0.035, 0.52, 0.04, { b: 0.008 }); B.box(0, 1.62, 3.475, 1.16, 0.06, 0.06); B.box(0, 1.06, 3.475, 1.16, 0.06, 0.06);
    B.use('coat', COL.black).box(0, 0.8, 3.72, 2.36, 0.24, 0.16, { b: 0.03 }); for (const s of [-1, 1]) { B.box(s * 0.42, 0.88, 3.55, 0.09, 0.14, 0.3); B.use('steel:n', 0x4a4038); B.tube([[s * 0.42, 0.74, 3.8], [s * 0.42, 0.74, 3.9], [s * 0.42, 0.88, 3.9], [s * 0.42, 0.88, 3.8]], 0.018, 6);
      paint(); B.at(s * 0.98, 1.2, 3.38, 0, () => { B.cyl(0, 0, 0, 0.13, 0.12, 16, { b: 0.02 }); B.use('steel:n', 0xcccccc).cyl(0, 0.06, 0, 0.105, 0.02, 16); B.use('glass').cyl(0, 0.07, 0, 0.1, 0.012, 16); }, PI / 2); B.use('coat:n', COL.black); for (let i = -1; i < 2; i++) B.rod(s * 0.98 + i * 0.07, 1.06, 3.5, s * 0.98 + i * 0.07, 1.34, 3.5, 0.007, 4); B.rod(s * 0.98 - 0.13, 1.2, 3.5, s * 0.98 + 0.13, 1.2, 3.5, 0.007, 4); B.use('coat:n', 0xb05a10).box(s * 1.17, 1.02, 3.38, 0.09, 0.06, 0.04, { b: 0.01 }); B.use('coat', COL.black); }
    // exhaust, tank, battery box, spare
    B.use('steel', 0x55504a); B.cyl(-1.0, 2.2, -0.05, 0.065, 1.7, 12); B.cyl(-1.0, 1.7, -0.05, 0.11, 0.75, 14); B.at(-1.0, 3.05, -0.05, 0, () => B.cyl(0, 0.04, 0, 0.065, 0.16, 12), -0.6);
    paint(); B.at(0.95, 0.82, -0.25, 0, () => B.cyl(0, 0, 0, 0.27, 0.95, 18, { b: 0.03 }), PI / 2); B.use('steel:n', 0x555555); for (const s of [-0.3, 0.3]) B.at(0.95, 0.82, -0.25 + s, 0, () => B.cyl(0, 0, 0, 0.278, 0.04, 18, { b: 0.002 }), PI / 2); paint(); B.box(-0.95, 0.8, -0.3, 0.5, 0.42, 0.7, { b: 0.02 });
    decal(B, 'n31', 1.139, 1.48, 0.9, 0.5, PI / 2); decal(B, 'n31', -1.139, 1.48, 0.9, 0.5, -PI / 2);
    B.col(0, 1.85, 0.87, 2.24, 1.76, 1.56, 'metal'); B.col(0, 1.35, 2.55, 2.3, 1.02, 1.95, 'metal'); B.col(0, 0.8, 3.72, 2.36, 0.26, 0.2, 'metal'); for (const s of [-1, 1]) { B.col(s * 1.02, R, 2.45, 0.38, R * 2, 1.1, 'metal'); B.col(s * 1.02, R, -2, 0.38, R * 2, 2.35, 'metal'); }
    // body
    const z0 = -3.85, z1 = -0.2, zc = (z0 + z1) / 2, L = z1 - z0; paint();
    if (kind === 'tank') {
      B.at(0, 1.95, zc, 0, () => { B.lathe([[0, -L / 2, 0, -1], [0.55, -L / 2 + 0.03, 0.3, -1], [0.82, -L / 2 + 0.16, 1, -0.5], [0.86, -L / 2 + 0.26, 1, 0], [0.86, 0, 1, 0], [0.86, L / 2 - 0.26, 1, 0], [0.82, L / 2 - 0.16, 1, 0.5], [0.55, L / 2 - 0.03, 0.3, 1], [0, L / 2, 0, 1]], 30); B.use('steel', 0x55564f); for (const k of [-1.2, 0, 1.2]) B.cyl(0, k, 0, 0.873, 0.06, 30, { b: 0.004 }); }, PI / 2);
      paint(); for (const s of [-0.62, 0.62]) B.box(s, 1.18, zc, 0.14, 0.36, L - 0.3); B.box(0, 1.08, zc, 2.2, 0.08, L, { b: 0.015 }); B.cyl(0, 2.88, zc, 0.3, 0.16, 18, { b: 0.02 }); B.use('steel:n', 0x50514c); for (const s of [-0.35, 0.35]) B.box(s, 2.84, zc, 0.24, 0.02, L - 0.6); for (const s of [-1, 1]) B.box(s * 0.98, 1.36, zc, 0.03, 0.05, L - 0.3); B.box(0, 1.3, z0 - 0.05, 1.3, 0.5, 0.3); decal(B, 'warn', 0.0, 2.05, z0 - 0.012, 0.42, PI); decal(B, 'keep', 0.882, 2.0, zc, 1.3, PI / 2); decal(B, 'keep', -0.882, 2.0, zc, 1.3, -PI / 2);
      B.col(0, 1.98, zc, 1.62, 1.75, L, 'metal'); B.col(0, 1.08, zc, 2.2, 0.12, L, 'metal');
    } else {
      B.box(0, 1.22, zc, 2.36, 0.09, L, { b: 0.012 }); B.use('wood', [0.55, 0.52, 0.42]).box(0, 1.28, zc, 2.3, 0.03, L - 0.05, { b: 0 }); paint(); for (let i = 0; i < 7; i++) B.box(0, 1.12, z0 + 0.25 + i * 0.53, 2.3, 0.11, 0.07, { b: 0.008 });
      const wallH = 0.62; for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) B.box(s * 1.17, 1.4 + i * 0.21, zc, 0.035, 0.185, L, { b: 0.01 }); for (let i = 0; i < 7; i++) B.box(s * 1.2, 1.58, z0 + 0.08 + i * (L - 0.16) / 6, 0.05, 0.68, 0.07, { b: 0.01 }); }
      for (const e of [z0, z1]) { for (let i = 0; i < 3; i++) B.box(0, 1.4 + i * 0.21, e, 2.36, 0.185, 0.035, { b: 0.01 }); for (const s of [-0.7, 0, 0.7]) B.box(s, 1.58, e + (e < zc ? -0.03 : 0.03), 0.07, 0.64, 0.04, { b: 0.01 }); }
      B.col(0, 1.58, zc, 2.42, 0.85, L, 'metal');
      if (kind === 'cargo') { B.use('fabric', [0.20, 0.205, 0.125]); const nb = 5; // canvas over bows
        const cov = (u, v) => { const a = (u * 1.0), y0 = 1.66, w = 1.2, H = 1.36, t = a * PI, sx = -Math.cos(t), sy = Math.sin(t), px = Math.sign(sx) * Math.pow(Math.abs(sx), 0.42) * w, py = y0 + Math.pow(sy, 0.5) * H; const bow = Math.abs(Math.sin(v * PI * nb)), sagt = 0.045 * bow * Math.sqrt(sy) + 0.01 * Math.sin(v * 41 + u * 9); return [px * (1 - 0.018 * bow), py - sagt, z1 - 0.02 - v * (L - 0.04)]; };
        B.grid(26, 40, cov, 5, L, true); for (const [zz, fl] of [[z1 - 0.05, false], [z0 + 0.06, true]]) B.grid(12, 6, (u, v) => { const p = cov(0.5 + (u - 0.5) * 1, 0), q = Math.min(1, v); return [p[0] * 0.985, 1.66 + (p[1] - 1.67) * q, zz + 0.02 * Math.sin(u * 24) * (1 - v)]; }, 2.4, 1.4, false, fl);
        B.use('fabric:n', [0.3, 0.27, 0.18]); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) B.rod(s * 1.21, 1.85, z0 + 0.2 + i * 0.3, s * 1.235, 1.5, z0 + 0.32 + i * 0.3, 0.007, 4); B.col(0, 2.35, zc, 2.38, 1.3, L, 'sand'); }
      else { crate(B, -0.5, 1.3, -1.0, 0.95, 0.04); crate(B, 0.52, 1.3, -1.1, 0.8, -0.1, [0.8, 0.85, 0.62], 0.55); crate(B, 0.1, 1.3, -2.6, 0.95, 0.2, [0.75, 0.8, 0.6]); for (let i = 0; i < 4; i++) jerry(B, -0.95 + i * 0.23, 1.3, -3.45, 0); }
    }
    B.use('coat:n', 0x7a1a12); for (const s of [-1, 1]) { B.box(s * 0.95, 1.02, z0 - 0.06, 0.16, 0.09, 0.04, { b: 0.01 }); B.use('grime:n', COL.black).box(s * 1.02, 0.78, z0 + 0.12, 0.42, 0.5, 0.02, { b: 0.004 }); B.use('coat:n', 0x7a1a12); }
  });
}

let boxId = 0, shortId = 0, longId = 0;
export function container(B, x, z, ry, o = {}) { // long axis = local Z
  const L = o.len || 6.06, W = 2.44, H = 2.59, y = o.y || 0, tint = o.tint ?? COL.blue, open = o.open, long = L > 10, mark = long ? 'cid' + (7 + longId++ % 3) : 'cid' + shortId++ * 3 % 7, serial = boxId++ % 31 + (long ? 32 : 0);
  B.at(x, y, z, ry, () => { B.ext = { inv: B.m.clone().invert(), id: serial };
    B.use('cont', tint); const p = 0.16, k = W / 2, q = L / 2;
    for (const a of [-1, 1]) for (const b of [-1, 1]) { B.box(a * (k - p / 2), H / 2, b * (q - p / 2), p, H - 0.24, p, { b: 0.012 }); for (const h of [0.06, H - 0.06]) { B.use('steel', 0x57544e).box(a * (k - 0.085), h, b * (q - 0.09), 0.18, 0.12, 0.18, { b: 0.012 }); B.use('grime:n', COL.black).box(a * (k + 0.002), h, b * (q - 0.09), 0.006, 0.05, 0.09, { b: 0 }); B.use('cont', tint); } }
    for (const a of [-1, 1]) { B.box(a * (k - 0.04), 0.09, 0, 0.08, 0.15, L - 0.34, { b: 0.01 }); B.box(a * (k - 0.035), H - 0.05, 0, 0.07, 0.08, L - 0.34, { b: 0.01 }); }
    for (const b of [-1, 1]) { B.box(0, 0.09, b * (q - 0.05), W - 0.34, 0.15, 0.1, { b: 0.01 }); B.box(0, H - 0.06, b * (q - 0.05), W - 0.34, 0.12, 0.1, { b: 0.01 }); }
    const corr = (len, y0, y1, place, two) => { const n = Math.round(len / 0.278), P = len / n, d = 0.036, pr = [[0, 0], [0.26, 0], [0.38, 1], [0.62, 1], [0.74, 0], [1, 0]], b = B.b, T = B.tile, rows = [y0, y0 + 0.55, y1];
      for (const sd of two ? [1, -1] : [1]) for (let i = 0; i < n; i++) for (let j = 1; j < pr.length; j++) { const a0 = pr[j - 1], a1 = pr[j], u0 = -len / 2 + (i + a0[0]) * P, u1 = -len / 2 + (i + a1[0]) * P, w0 = -a0[1] * d, w1 = -a1[1] * d, du = u1 - u0, dw = w1 - w0, l = Math.hypot(du, dw); b.room(6, 12); const s = b.n;
        for (const yy of rows) { place(u0, yy, w0 - (sd < 0 ? 0.004 : 0), -dw / l * sd, du / l * sd, u0 * T, yy * T); place(u1, yy, w1 - (sd < 0 ? 0.004 : 0), -dw / l * sd, du / l * sd, u1 * T, yy * T); }
        for (const e of [s, s + 2]) if (sd > 0) { B.tri(e, e + 1, e + 2); B.tri(e + 1, e + 3, e + 2); } else { B.tri(e, e + 2, e + 1); B.tri(e + 1, e + 2, e + 3); } } };
    // sides: outward = +X then -X
    corr(L - 0.32, 0.16, H - 0.09, (u, yy, w, nu, nw, tu, tv) => B.vtx(k - 0.02 + w, yy, -u, nw, 0, -nu, tu, tv), open);
    corr(L - 0.32, 0.16, H - 0.09, (u, yy, w, nu, nw, tu, tv) => B.vtx(-(k - 0.02 + w), yy, u, -nw, 0, nu, tu, tv), open);
    if (!open) corr(W - 0.32, 0.16, H - 0.12, (u, yy, w, nu, nw, tu, tv) => B.vtx(-u, yy, -(q - 0.03 + w), -nu, 0, -nw, tu, tv));
    B.box(0, H - 0.035, 0, W - 0.12, 0.03, L - 0.2, { b: 0, seg: 1.4 }); for (let i = 0; i < Math.round(L / 0.55); i++) B.box(0, H - 0.014, -L / 2 + 0.35 + i * 0.55, W - 0.3, 0.018, 0.2, { b: 0.008 });
    if (!open) B.use('grime', COL.black).box(0, H / 2 - 0.05, -0.02, W - 0.24, H - 0.04, L - 0.28, { b: 0 });
    const leaf = (cx, w) => { B.use('cont', tint).box(cx, H / 2, 0, w, H - 0.3, 0.05, { b: 0.008 }); for (let i = 0; i < 4; i++) B.box(cx, 0.42 + i * 0.58, 0.03, w - 0.14, 0.34, 0.03, { b: 0.012 }); B.use('steel', 0x8b8d8c); for (const s of [-0.25, 0.25]) { B.cyl(cx + s, H / 2, 0.075, 0.017, H - 0.22, 8); for (const h of [0.2, 0.9, 1.6, H - 0.2]) B.box(cx + s, h, 0.07, 0.08, 0.05, 0.05, { b: 0.006 }); B.box(cx + s * 0.55, 1.12, 0.1, 0.32, 0.03, 0.02, { b: 0.004 }); } };
    if (open) {
      for (const e of [-1, 1]) for (const s of [-1, 1]) B.at(s * (k + 0.03), 0, e * (q - 0.02), s * PI / 2, () => leaf(s * e * 0.58, 1.12));
      for (const e of [-1, 1]) for (const s of [-1, 1]) B.col(s * (k + 0.07), H / 2, e * (q - 0.62), 0.14, H - 0.3, 1.14, 'metal');
      B.use('wood', [0.5, 0.42, 0.34], 0.6).box(0, 0.09, 0, W - 0.16, 0.05, L - 0.1, { b: 0, seg: 1 }); B.col(0, 0.06, 0, W, 0.12, L, 'wood'); for (const s of [-1, 1]) B.col(s * (k - 0.04), H / 2, 0, 0.08, H, L, 'metal'); B.col(0, H - 0.05, 0, W, 0.1, L, 'metal');
    } else { B.at(0, 0, q - 0.03, 0, () => { leaf(-0.56, 1.1); leaf(0.56, 1.1); decal(B, mark, 0.56, 2.08, 0.075, 0.46); decal(B, 'warn', -0.56, 1.7, 0.075, 0.22); }); B.col(0, H / 2, 0, W, H, L, 'metal'); }
    for (const s of [-1, 1]) { decal(B, mark, s * (k + 0.004), 2.12, s * -(q - 1.15), 1.2, s * PI / 2); if (rnd() < 0.25) decal(B, 'rustdrip', s * (k + 0.005), 1.75, rr(-q + 1, q - 1), 1.5, s * PI / 2); }
  });
}

export function lamp(B, x, y, z, ry, col = [1, 0.62, 0.3], k = 1) { // bulkhead wall lamp facing local +Z
  B.at(x, y, z, ry, () => { B.use('paint', COL.dark); B.box(0, 0.03, 0.02, 0.16, 0.24, 0.04, { b: 0.01 }); B.tube([[0, 0.1, 0.03], [0, 0.17, 0.12], [0, 0.15, 0.24], [0, 0.08, 0.27]], 0.014, 6); B.at(0, 0.02, 0.27, 0, () => B.lathe([[0.03, 0.07, 1, 0.4], [0.06, 0.055, 0.5, 1], [0.15, -0.03, 0.6, 0.8], [0.15, -0.04, 0, -1], [0.05, 0.03, 0, -1]], 16)); B.at(0, 0, 0.27, 0, () => { B.use('emit', col.map(v => v * k)); B.lathe([[0, -0.07, 0, -1], [0.045, -0.05, 1, -0.5], [0.05, 0, 1, 0], [0.03, 0.04, 1, 0]], 10); }); });
}
export function mast(B, x, z, ry, h = 8.5, col = [1, 0.86, 0.66], k = 1) {
  B.at(x, 0, z, ry, () => { B.use('concrete').box(0, 0.3, 0, 0.9, 0.7, 0.9, { b: 0.04 }); B.use('steel', 0x8d9091).cyl(0, h / 2 + 0.3, 0, 0.1, h, 14, { r2: 0.06 }); B.cyl(0, 0.68, 0, 0.2, 0.05, 14); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; B.cyl(Math.cos(a) * 0.15, 0.72, Math.sin(a) * 0.15, 0.018, 0.08, 6); } B.use('paint', COL.grey).box(0, 1.5, 0.15, 0.26, 0.42, 0.14); decal(B, 'warn', 0, 1.52, 0.222, 0.16);
    B.use('steel', 0x8d9091); for (const yy of [h + 0.1, h - 0.45]) { B.box(0, yy, 0.06, 1.5, 0.06, 0.06); }
    for (const [sx, yy] of [[-0.55, h + 0.1], [0, h + 0.1], [0.55, h + 0.1], [-0.4, h - 0.45], [0.4, h - 0.45]]) B.at(sx, yy, 0.2, 0, () => { B.use('paint', COL.dark).box(0, 0, 0, 0.42, 0.3, 0.12, { b: 0.02 }); for (let i = 0; i < 6; i++) B.box(-0.16 + i * 0.064, 0, -0.085, 0.012, 0.26, 0.06, { b: 0 }); B.use('steel:n', 0x999999).box(0, 0, 0.062, 0.4, 0.28, 0.012, { b: 0.004 }); glow(B, 0, 0, 0.07, 0.35, 0.23, 0.006, col, k); }, 0.5);
    B.col(0, 0.325, 0, 0.9, 0.65, 0.9); B.col(0, h / 2, 0, 0.18, h, 0.18, 'metal'); });
}

export function watchtower(B, x, z, ry) {
  B.at(x, 0, z, ry, () => { const P = 5.6, b = 1.75, t = 1.35; B.use('steel', 0x6d6a60);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const n = 5; for (const o of [[0, 0.09, 0.012], [0.09, 0, 0]]) B.tube([[sx * b, 0, sz * b], [sx * t, P, sz * t]], 0.075, 4); B.use('concrete').box(sx * b, 0.12, sz * b, 0.6, 0.3, 0.6, { b: 0.03 }); B.use('steel', 0x6d6a60); for (let i = 0; i < 3; i++) B.col(sx * (b - (b - t) * (i + 0.5) / 3), P * (i + 0.5) / 3, sz * (b - (b - t) * (i + 0.5) / 3), 0.2, P / 3, 0.2, 'metal'); }
    const lv = [0.5, 2.2, 3.9, P - 0.1], at = (yy, s) => s * (b - (b - t) * yy / P);
    for (let i = 0; i < lv.length; i++) for (const s of [-1, 1]) { B.rod(at(lv[i], -1), lv[i], at(lv[i], s), at(lv[i], 1), lv[i], at(lv[i], s), 0.035, 5); B.rod(at(lv[i], s), lv[i], at(lv[i], -1), at(lv[i], s), lv[i], at(lv[i], 1), 0.035, 5); if (i < 3) { const u = lv[i + 1]; for (const c of [-1, 1]) { B.rod(at(lv[i], c), lv[i], at(lv[i], s), at(u, -c), u, at(u, s), 0.022, 5); B.rod(at(lv[i], s), lv[i], at(lv[i], c), at(u, s), u, at(u, -c), 0.022, 5); } } }
    // platform, half walls, posts, roof
    B.use('steel', 0x5d5b53).box(0, P + 0.02, 0, 3.7, 0.12, 3.7); B.use('wood', [0.7, 0.66, 0.58]).box(0, P + 0.11, 0, 3.6, 0.06, 3.6, { b: 0.006 }); B.col(0, P + 0.05, 0, 3.7, 0.18, 3.7, 'wood'); for (let i = -2; i <= 2; i++) B.use('steel', 0x5d5b53).box(i * 0.8, P - 0.1, 0, 0.08, 0.14, 3.6);
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const door = ax === 0 && s < 0, w = door ? 2.4 : 3.6, off = door ? 0.6 : 0; B.use('sheet', COL.olive).box(ax ? s * 1.8 : off, P + 0.7, ax ? 0 : s * 1.8, ax ? 0.05 : w, 1.1, ax ? w : 0.05, { b: 0, seg: 1.2 }); B.use('steel', 0x5d5b53).box(ax ? s * 1.8 : off, P + 1.27, ax ? 0 : s * 1.8, ax ? 0.09 : w, 0.05, ax ? w : 0.09); B.col(ax ? s * 1.8 : off, P + 0.72, ax ? 0 : s * 1.8, ax ? 0.08 : w, 1.14, ax ? w : 0.08, 'metal'); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(sx * 1.78, P + 1.3, sz * 1.78, 0.09, 2.5, 0.09); for (let i = 0; i < 6; i++) { B.use('fabric', [0.34, 0.27, 0.16]); bag(B, -1.4 + i * 0.55, P + 1.38, 1.8, rr(-0.05, 0.05), 0.56, 0.17, 0.32); if (i < 5) bag(B, -1.1 + i * 0.55, P + 1.53, 1.8, rr(-0.05, 0.05), 0.56, 0.17, 0.32); }
    B.use('sheet', 0x5f625c); for (const s of [-1, 1]) B.box(0, P + 2.78, s * 1.07, 4.6, 0.05, 2.34, { rx: s * 0.24, b: 0, seg: 1.5 }); B.col(0, P + 2.7, 0, 4.6, 0.25, 4.4, 'metal'); B.use('steel', 0x5d5b53).box(0, P + 2.54, 0, 3.6, 0.08, 0.08); for (const s of [-1, 1]) B.box(0, P + 2.5, s * 1.78, 3.7, 0.1, 0.08);
    B.use('wood', [0.5, 0.44, 0.34]).box(0, P + 0.39, 0, 1.5, 0.5, 1.5, { b: 0.012 }); B.col(0, P + 0.39, 0, 1.5, 0.5, 1.5, 'wood'); // a stand, so that a marksman up here can see over the bags and be seen
    // ladder with cage, searchlight, aerial
    for (const s of [-0.22, 0.22]) B.rod(-1.2 + s, 0, -1.98, -1.2 + s, P + 1.2, -1.86, 0.024, 6); for (let i = 0; i < 21; i++) B.rod(-1.42, 0.3 + i * 0.29, -1.97 + i * 0.005, -0.98, 0.3 + i * 0.29, -1.97 + i * 0.005, 0.013, 5);
    for (let i = 0; i < 5; i++) { const yy = 2.4 + i * 0.8, q = []; for (let j = 0; j <= 10; j++) { const a = PI + j / 10 * PI; q.push([-1.2 + Math.cos(a) * 0.36, yy, -2.0 + Math.sin(a) * 0.62]); } B.tube(q, 0.014, 4); }
    B.at(0.9, P + 1.65, 2.0, 0.35, () => { B.use('paint', COL.dark); B.cyl(0, 0, 0, 0.24, 0.34, 18, { axis: 'z', r2: 0.27, b: 0.02 }); B.use('steel', 0x777777).tube([[-0.3, 0, 0], [-0.3, -0.3, 0], [0.3, -0.3, 0], [0.3, 0, 0]], 0.02, 6); B.use('emit', [1.7, 1.45, 1.05]).cyl(0, 0, 0.176, 0.21, 0.02, 18, { axis: 'z', b: 0.001 }); }, 0.3);
    B.use('steel:n', 0x444444).rod(1.7, P + 2.4, -1.7, 1.72, P + 5.4, -1.7, 0.014, 5);
  });
}

export function lattice(B, x, z, h, w = 0.5) { // three-legged comms mast with guys
  B.at(x, 0, z, 0.4, () => { B.use('concrete').box(0, 0.2, 0, 1.6, 0.5, 1.6, { b: 0.05 }); B.col(0, 0.225, 0, 1.6, 0.45, 1.6); B.col(0, h / 2, 0, w * 1.4, h, w * 1.4, 'metal'); B.use('steel', 0x9a6a58); const L = i => [Math.cos(i * TAU / 3) * w * 0.6, Math.sin(i * TAU / 3) * w * 0.6];
    for (let i = 0; i < 3; i++) { const a = L(i), b = L((i + 1) % 3); B.rod(a[0], 0.4, a[1], a[0], h, a[1], 0.025, 5); const n = Math.round(h / 0.7); for (let j = 0; j < n; j++) { const y0 = 0.5 + j * (h - 0.5) / n, y1 = y0 + (h - 0.5) / n; B.use('steel', Math.floor(j / 4) % 2 ? 0xa8a39a : 0x8f4a38); B.rod(a[0], y0, a[1], b[0], y0, b[1], 0.011, 4); if (j & 1) B.rod(a[0], y0, a[1], b[0], y1, b[1], 0.011, 4); else B.rod(b[0], y0, b[1], a[0], y1, a[1], 0.011, 4); } }
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; B.at(Math.cos(a) * 0.55, h - 1.6 - i * 0.2, Math.sin(a) * 0.55, -a + PI / 2, () => { B.use('paint', COL.white).box(0, 0, 0, 0.26, 1.5, 0.12, { b: 0.03 }); B.use('steel:n', 0x777777).box(0, 0.4, -0.18, 0.05, 0.05, 0.3); B.box(0, -0.4, -0.18, 0.05, 0.05, 0.3); }); }
    dish(B, 0.35, h - 4.2, 0, 0.6, 0.9, 0.1); B.use('steel:n', 0x888888).rod(0, h, 0, 0, h + 2.6, 0, 0.015, 5); glow(B, 0, h + 0.1, 0, 0.12, 0.18, 0.12, [6, 0.35, 0.2], 1); });
}
export function dish(B, x, y, z, r, ry, rx = 0.3) { B.at(x, y, z, ry, () => { const p = [], n = 7; for (let i = 0; i <= n; i++) { const q = i / n * r; p.push([q, q * q / (r * 2.4), 0, 0]); } for (let i = 0; i <= n; i++) { const s = 2 * p[i][0] / (r * 2.4), l = Math.hypot(1, s); p[i][2] = -s / l; p[i][3] = 1 / l; } B.at(0, 0, 0, 0, () => { B.use('paint', COL.white); B.lathe(p.map(v => [v[0], v[1], v[2], v[3]]).reverse(), 26); B.lathe(p.map(v => [v[0], v[1] - 0.012, -v[2], -v[3]]), 26); B.use('steel:n', 0x666666); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; B.rod(Math.cos(a) * r * 0.9, r * 0.34, Math.sin(a) * r * 0.9, 0, r * 0.62, 0, 0.01, 4); } B.cyl(0, r * 0.62, 0, 0.05, 0.1, 10); B.cyl(0, -0.1, 0, 0.09, 0.2, 10); }, PI / 2); }, -rx); }

export function acUnit(B, x, y, z, ry, s = 1) { B.at(x, y, z, ry, () => { B.use('coat', 0x8f918c).box(0, 0.4 * s, 0, 1.1 * s, 0.8 * s, 0.55 * s, { b: 0.025 }); B.use('grime:n', COL.black).cyl(0.2 * s, 0.4 * s, 0.278 * s, 0.3 * s, 0.012, 22, { axis: 'z', b: 0.001 }); B.use('steel:n', 0x9a9a96); for (let i = 1; i < 5; i++) { const q = [], r = i * 0.07 * s; for (let j = 0; j <= 16; j++) q.push([0.2 * s + Math.cos(j / 16 * TAU) * r, 0.4 * s + Math.sin(j / 16 * TAU) * r, 0.29 * s]); B.tube(q, 0.004, 4); } for (let i = 0; i < 3; i++) { const a = i * PI / 3; B.rod(0.2 * s + Math.cos(a) * 0.3 * s, 0.4 * s + Math.sin(a) * 0.3 * s, 0.286 * s, 0.2 * s - Math.cos(a) * 0.3 * s, 0.4 * s - Math.sin(a) * 0.3 * s, 0.286 * s, 0.005, 4); } B.use('coat:n', 0x6f716c); for (let i = 0; i < 8; i++) B.box(-0.36 * s, (0.16 + i * 0.066) * s, 0.28 * s, 0.24 * s, 0.02 * s, 0.02, { rx: 0.5, b: 0 }); B.use('steel:n', 0x555555); for (const q of [-0.4, 0.4]) B.box(q * s, -0.02, 0, 0.05, 0.08, 0.6 * s); B.col(0, 0.4 * s, 0, 1.1 * s, 0.8 * s, 0.55 * s, 'metal'); }); }

export function generator(B, x, z, ry, tint = COL.olive) { B.at(x, 0, z, ry, () => { B.use('coat', COL.black).box(0, 0.3, 0, 3.0, 0.16, 1.2); B.use('coat', tint).box(0, 1.02, 0, 2.9, 1.3, 1.15, { b: 0.05 }); B.box(0, 1.69, 0, 2.96, 0.06, 1.2, { b: 0.02 }); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { B.box(-0.92 + j * 0.92, 1.02, s * 0.585, 0.84, 1.1, 0.025, { b: 0.01 }); B.use('grime:n', COL.black).box(-0.92 + j * 0.92, 0.95, s * 0.6, 0.6, 0.6, 0.008, { b: 0 }); B.use('coat:n', tint); for (let i = 0; i < 9; i++) B.box(-0.92 + j * 0.92, 0.68 + i * 0.068, s * 0.612, 0.62, 0.05, 0.012, { rx: s * 0.6, b: 0 }); B.use('steel:n', 0x888888).box(-0.6 + j * 0.92, 1.45, s * 0.607, 0.1, 0.03, 0.025); B.use('coat', tint); }
    B.use('steel', 0x4a4038).cyl(1.1, 1.95, 0.3, 0.06, 0.5, 12); B.at(1.1, 2.2, 0.3, 0.5, () => B.cyl(0, 0.05, 0, 0.06, 0.2, 12), 0.8); decal(B, 'warn', -1.3, 1.42, 0.602, 0.2); for (const s of [-1, 1]) { B.at(-0.7, 0, s * 0.72, PI / 2, () => wheel(B, 0, 0.33, 0, 0.33, 0.2, 1)); B.use('steel', 0x5b5b58); } B.box(1.95, 0.42, 0, 1.0, 0.08, 0.08); B.cyl(2.35, 0.25, 0, 0.035, 0.5, 8); B.col(0, 0.97, 0, 2.96, 1.5, 1.2, 'metal'); }); }

export function spool(B, x, z, ry, r = 0.62) { B.at(x, r, z, ry, () => { B.at(0, 0, 0, 0, () => { B.use('wood', [0.9, 0.85, 0.75]); for (const s of [-1, 1]) B.cyl(0, s * 0.36, 0, r, 0.06, 26, { b: 0.008 }); B.use('grime', 0x17181a); for (let i = 0; i < 7; i++) B.cyl(0, -0.27 + i * 0.09, 0, r * 0.7 + (i & 1) * 0.01, 0.09, 22, { b: 0.035 }); B.use('steel:n', 0x666666); for (const s of [-1, 1]) B.cyl(0, s * 0.395, 0, 0.07, 0.02, 10); }, 0, PI / 2); B.col(0, 0, 0, 0.8, r * 2, r * 1.7, 'wood'); }); }

export function rack(B, x, z, ry, w = 2.6, h = 2.3, fill = 0.75) { B.at(x, 0, z, ry, () => { B.use('paint', 0x38506a); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(sx * w / 2, h / 2, sz * 0.4, 0.06, h, 0.06, { b: 0.006 }); for (const yy of [0.15, 0.95, 1.75]) { B.use('paint', 0x9c4e1c); for (const s of [-1, 1]) B.box(0, yy, s * 0.42, w, 0.1, 0.04, { b: 0.006 }); B.use('wood').box(0, yy + 0.06, 0, w - 0.04, 0.025, 0.82, { b: 0 }); let px = -w / 2 + 0.35; while (px < w / 2 - 0.3) { const s = rr(0.35, 0.6); if (rnd() < fill) { const h_ = rr(0.25, 0.55); if (rnd() < 0.5) B.use('paint', [COL.olive, COL.tan, COL.dark, COL.grey][(rnd() * 4) | 0]).box(px, yy + 0.075 + h_ / 2, rr(-0.08, 0.08), s, h_, rr(0.4, 0.65), { b: 0.02, ry: rr(-0.08, 0.08) }); else B.use('wood', [0.85, 0.72, 0.52]).box(px, yy + 0.075 + h_ / 2, rr(-0.08, 0.08), s, h_, rr(0.4, 0.65), { b: 0.006, ry: rr(-0.08, 0.08) }); } px += s + rr(0.08, 0.25); } } B.col(0, h / 2, 0, w, h, 0.9, 'metal'); }); }

// ---------------------------------------------------------------- workshop and office pieces
export const lay = (B, pts, r, y = 0) => { const c = new CatmullRomCurve3(pts.map(p => new Vector3(p[0], y + r * 0.8 + (p[2] || 0), p[1]))); B.tube(c.getPoints(pts.length * 6).map(p => [p.x, p.y, p.z]), r, 5); };
export const papers = (B, x, z, n, r, y = 0.03) => { for (let i = 0; i < n; i++) { const a = rr(0, TAU), d = r * Math.sqrt(rnd()); decal(B, 'paper' + (i & 1), x + Math.cos(a) * d, y + i * 0.0006, z + Math.sin(a) * d, 0.21, 0, -PI / 2, rr(0, TAU)); } };
export const chair = B => { B.use('grime', 0x2b2f33).box(0, 0.47, 0, 0.46, 0.07, 0.44, { b: 0.025 }); B.box(0, 0.85, 0.22, 0.42, 0.5, 0.05, { b: 0.022, rx: -0.12 }); B.use('steel:n', 0x777777).cyl(0, 0.26, 0, 0.025, 0.36, 8); for (let i = 0; i < 5; i++) { const a = i * 1.257; B.rod(0, 0.09, 0, Math.cos(a) * 0.28, 0.05, Math.sin(a) * 0.28, 0.016, 5); } };
export function cabinet(B, x, z, ry, n = 4, out = -1) { B.at(x, 0, z, ry, () => { const h = n * 0.33 + 0.06; B.use('paint', 0x6b7468).box(0, h / 2, 0, 0.48, h, 0.6, { b: 0.01 }); for (let i = 0; i < n; i++) { const o = i === out ? 0.32 : 0, y = 0.21 + i * 0.33; B.use('paint', 0x788174).box(0, y, 0.305 + o, 0.44, 0.3, 0.02 + 0.006, { b: 0.006 }); if (o) { for (const s of [-1, 1]) B.box(s * 0.2, y - 0.03, 0.3 + o / 2, 0.012, 0.2, o); B.box(0, y - 0.13, 0.3 + o / 2, 0.4, 0.012, o); B.use('wood:n', [1.5, 1.45, 1.3]); for (let k = 0; k < 6; k++) B.box(0, y - 0.01, 0.34 + k * 0.045, 0.36, 0.22, 0.008, { rx: rr(-0.12, 0.12) }); } B.use('steel:n', 0xaaaaaa).box(0, y + 0.06, 0.33 + o, 0.14, 0.02, 0.03, { b: 0.005 }); } B.col(0, h / 2, 0, 0.48, h, 0.6, 'metal'); }); }
export function toolCart(B, x, z, ry, tint = COL.red) { B.at(x, 0, z, ry, () => { B.use('coat', tint).box(0, 0.53, 0, 0.78, 0.74, 0.46, { b: 0.02 }); for (let i = 0; i < 5; i++) { const o = i === 3 ? 0.16 : 0; B.box(0, 0.25 + i * 0.14, 0.235 + o, 0.72, 0.12, 0.022 + 0.005, { b: 0.006 }); if (o) B.box(0, 0.2 + i * 0.14, 0.235 + o / 2, 0.68, 0.02, o); B.use('steel:n', 0xb0b0b0).box(0, 0.29 + i * 0.14, 0.255 + o, 0.6, 0.014, 0.02); B.use('coat', tint); }
    B.use('grime', 0x17181a).box(0, 0.915, 0, 0.8, 0.03, 0.48, { b: 0.008 }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.cyl(a * 0.32, 0.07, b * 0.17, 0.065, 0.04, 12, { axis: 'x' }); B.use('steel:n', 0x9a9a9a).tube([[0.4, 0.82, -0.16], [0.48, 0.86, -0.16], [0.48, 0.86, 0.16], [0.4, 0.82, 0.16]], 0.013, 6);
    for (let i = 0; i < 7; i++) B.box(-0.3 + i * 0.085, 0.938, rr(-0.06, 0.06), 0.018, 0.012, rr(0.12, 0.26), { ry: rr(-0.3, 0.3) }); B.use('grime:n', 0x9c2a1a).cyl(0.3, 0.97, 0.12, 0.04, 0.09, 12); B.use('fabric:n', [0.4, 0.12, 0.09]).grid(5, 4, (u, v) => [0.14 + u * 0.22, 0.937 + 0.02 * Math.abs(Math.sin(u * 7 + v * 5)), 0.02 - v * 0.2], 0.3, 0.3);
    B.col(0, 0.47, 0, 0.8, 0.94, 0.5, 'metal'); }); }
export function axleStand(B, x, z, h = 0.62) { B.at(x, 0, z, 0.3, () => { B.use('coat', COL.red); for (const a of [-1, 1]) for (const b of [-1, 1]) B.rod(a * 0.15, 0.01, b * 0.15, a * 0.03, h * 0.72, b * 0.03, 0.017, 5); for (const a of [-1, 1]) { B.box(a * 0.15, 0.012, 0, 0.04, 0.024, 0.34); B.box(0, 0.012, a * 0.15, 0.34, 0.024, 0.04); } B.use('steel', 0x8a8c8c).cyl(0, h * 0.72, 0, 0.026, h * 0.52, 8); B.box(0, h - 0.015, 0, 0.12, 0.03, 0.06); }); }
export function engine(B) { // hangs from its local origin
  B.use('steel', 0x6f7274).box(0, -0.42, 0, 0.36, 0.34, 0.58, { b: 0.03 }); B.use('coat', 0x59645c).box(0, -0.2, 0, 0.26, 0.12, 0.56, { b: 0.03 }); B.use('grime', 0x1b1c1e).box(0, -0.65, 0.02, 0.28, 0.14, 0.44, { b: 0.04 }); B.use('steel', 0x8a8580); for (let i = 0; i < 4; i++) { const z = -0.21 + i * 0.14; B.tube([[0.17, -0.3, z], [0.27, -0.31, z], [0.29, -0.4, z * 0.7], [0.29, -0.52, z * 0.4]], 0.026, 7); B.cyl(-0.06, -0.12, z, 0.02, 0.06, 6); } B.rod(0.29, -0.5, 0, 0.29, -0.78, -0.05, 0.035, 8);
  B.cyl(0, -0.5, 0.32, 0.11, 0.045, 18, { axis: 'z' }); B.cyl(-0.13, -0.3, 0.32, 0.06, 0.04, 14, { axis: 'z' }); B.cyl(0, -0.45, -0.36, 0.17, 0.16, 18, { axis: 'z', r2: 0.13 }); B.use('grime:n', 0x111213).tube([[0.09, -0.56, 0.345], [0.1, -0.44, 0.345], [-0.12, -0.24, 0.345], [-0.19, -0.3, 0.345], [-0.09, -0.57, 0.345], [0.09, -0.56, 0.345]], 0.012, 5); B.cyl(-0.23, -0.42, 0.08, 0.055, 0.17, 12); B.use('grime:n', 0x7b2a1c); for (let i = 0; i < 4; i++) B.tube([[-0.06, -0.09, -0.21 + i * 0.14], [-0.16, -0.06, -0.15 + i * 0.1], [-0.22, -0.2, 0.0]], 0.008, 4);
}
export function hoist(B, x, z, ry) { // workshop crane with a pulled engine on the hook; the load hangs at local +Z
  B.at(x, 0, z, ry, () => { B.use('coat', COL.yellow); for (const s of [-1, 1]) { B.box(s * 0.42, 0.13, 0.15, 0.08, 0.09, 1.75, { b: 0.012, ry: s * 0.06 }); B.use('grime', 0x141414); for (const zz of [-0.65, 0.95]) B.cyl(s * (0.42 + zz * 0.05), 0.05, zz, 0.05, 0.05, 12, { axis: 'x' }); B.use('coat', COL.yellow); B.rod(s * 0.36, 0.17, -0.6, 0, 1.15, -0.66, 0.02, 6); }
    B.box(0, 0.15, -0.68, 0.98, 0.1, 0.1, { b: 0.012 }); B.box(0, 0.95, -0.68, 0.11, 1.6, 0.11, { b: 0.012 }); B.box(0, 1.93, 0.02, 0.09, 0.1, 1.62, { b: 0.012, rx: -0.16 }); B.use('steel', 0xa6a8a8).rod(0, 0.75, -0.6, 0, 1.4, -0.3, 0.036, 10); B.use('coat', COL.dark).rod(0, 1.35, -0.32, 0, 1.86, -0.08, 0.026, 8); B.rod(0.02, 0.8, -0.62, 0.3, 1.05, -0.82, 0.014, 6);
    B.use('steel:n', 0x8c8c8c); for (let i = 0; i < 5; i++) B.box(0, 1.98 - i * 0.075, 0.76, i & 1 ? 0.03 : 0.012, 0.07, i & 1 ? 0.012 : 0.03); for (const s of [-1, 1]) B.rod(0, 1.64, 0.76, s * 0.1, 1.42, 0.76 + s * 0.2, 0.01, 5); B.at(0, 1.54, 0.76, 0.25, () => engine(B));
    B.col(0, 0.95, -0.68, 0.3, 1.9, 0.2, 'metal'); B.col(0, 1.08, 0.76, 0.6, 0.85, 0.7, 'metal'); for (const s of [-1, 1]) B.col(s * 0.42, 0.12, 0.15, 0.12, 0.2, 1.75, 'metal'); });
}
export function utility(B, x, z, ry, tint = COL.olive) { // light open 4x4 on axle stands, bonnet up, engine and front wheels out. Forward = local +Z
  B.at(x, 0.16, z, ry, () => { const paint = () => B.use('coat', tint), blk = () => B.use('coat', 0x26282a), R = 0.38;
    blk(); for (const s of [-1, 1]) B.box(s * 0.36, 0.5, 0, 0.08, 0.12, 3.7, { b: 0.01 }); for (const c of [-1.75, -0.7, 0.55, 1.75]) B.box(0, 0.5, c, 0.7, 0.09, 0.08); for (const a of [-1.2, 1.25]) { B.cyl(0, R, a, 0.045, 1.35, 10, { axis: 'x' }); B.at(a > 0 ? 0.2 : 0, R, a, 0, () => B.lathe([[0, -0.15, 0, -1], [0.13, -0.06, 0.8, -0.5], [0.13, 0.06, 0.8, 0.5], [0, 0.15, 0, 1]], 14), PI / 2); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) B.box(s * 0.44, 0.44 + i * 0.02, a, 0.06, 0.016 + 0.012, 0.95 - i * 0.22); }
    B.rod(0, 0.42, 0.4, 0, R, -1.1, 0.03, 8); B.tube([[-0.2, 0.42, 0.9], [-0.22, 0.38, 0.2], [-0.25, 0.4, -1.0], [-0.5, 0.42, -1.8]], 0.03, 7);
    for (const s of [-1, 1]) wheel(B, s * 0.72, R, -1.2, R, 0.2, s); B.use('steel', 0x7a6a5c); for (const s of [-1, 1]) { B.cyl(s * 0.68, R, 1.25, 0.15, 0.09, 18, { axis: 'x' }); B.cyl(s * 0.75, R, 1.25, 0.05, 0.06, 10, { axis: 'x' }); }
    // tub: floor, slab sides with cut-down door openings, tailboard, rear wheel boxes
    paint(); B.box(0, 0.6, -0.55, 1.44, 0.04, 2.7); for (const s of [-1, 1]) { B.box(s * 0.74, 0.86, -1.18, 0.05, 0.54, 1.45, { b: 0.015 }); B.box(s * 0.74, 0.72, 0.03, 0.05, 0.26, 1.0, { b: 0.015 }); B.box(s * 0.74, 0.88, 0.64, 0.05, 0.56, 0.26, { b: 0.015 }); B.tube([[s * 0.74, 1.13, -0.48], [s * 0.74, 1.1, -0.42], [s * 0.74, 0.9, -0.36], [s * 0.74, 0.86, -0.3]], 0.024, 6); B.box(s * 0.6, 0.78, -1.2, 0.24, 0.36, 0.86, { b: 0.02 }); B.use('grime', 0x0e0f10).box(s * 0.772, 0.7, -1.2, 0.016, 0.38, 0.82, { b: 0 }); paint(); }
    B.box(0, 0.86, -1.9, 1.48, 0.54, 0.05, { b: 0.015 }); for (const s of [-1, 1]) B.box(s * 0.45, 0.86, -1.935, 0.06, 0.46, 0.03); B.box(0, 0.92, 0.76, 1.48, 0.66, 0.05, { b: 0.015 });
    // nose: wings, grille with slots and lamps, bumper, empty engine bay
    for (const s of [-1, 1]) { B.box(s * 0.62, 1.05, 1.32, 0.34, 0.035, 1.14, { b: 0.012 }); B.box(s * 0.62, 0.93, 1.94, 0.34, 0.035, 0.28, { b: 0.012, rx: 1.0 }); B.box(s * 0.44, 0.88, 1.3, 0.035, 0.4, 1.1, { b: 0.01 }); }
    B.box(0, 0.86, 1.88, 0.92, 0.52, 0.05, { b: 0.015 }); B.use('grime:n', 0x080808); for (let i = 0; i < 7; i++) B.box(-0.21 + i * 0.07, 0.86, 1.907, 0.032, 0.34, 0.006, { b: 0 }); for (const s of [-1, 1]) { B.use('steel:n', 0xc8c8c8).cyl(s * 0.35, 0.93, 1.915, 0.085, 0.03, 16, { axis: 'z' }); B.use('glass').cyl(s * 0.35, 0.93, 1.93, 0.076, 0.012, 16, { axis: 'z' }); }
    blk(); B.box(0, 0.5, 2.0, 1.5, 0.13, 0.1, { b: 0.02 }); B.use('grime', 0x202224).box(0, 0.62, 1.32, 0.84, 0.03, 1.08); B.use('steel', 0x6a6d6e).box(-0.3, 0.9, 0.86, 0.2, 0.22, 0.14, { b: 0.02 }); B.use('grime', 0x141516).box(0.27, 0.92, 0.88, 0.26, 0.2, 0.17, { b: 0.012 }); B.use('grime:n', 0x111111).tube([[0.3, 1.02, 0.9], [0.1, 1.06, 1.0], [-0.1, 0.9, 1.2], [-0.05, 0.75, 1.35]], 0.012, 5); B.tube([[0.0, 0.95, 1.8], [0.05, 0.9, 1.6], [0.1, 0.72, 1.5]], 0.028, 7);
    paint(); B.at(0, 1.2, 0.8, 0, () => { B.box(0, 0.56, 0, 0.98, 1.12, 0.035, { b: 0.014 }); for (const s of [-1, 1]) B.box(s * 0.3, 0.56, 0.02, 0.05, 1.0, 0.03); B.box(0, 0.9, 0.02, 0.86, 0.05, 0.03); }, -0.24); B.use('steel:n', 0x999999).rod(0.36, 1.05, 1.5, 0.36, 1.78, 0.72, 0.008, 5);
    // folded windscreen frame, dash, wheel, seats, roll bar, spare
    paint(); B.box(0, 1.24, 0.7, 1.46, 0.05, 0.05); for (const s of [-1, 0, 1]) B.box(s * 0.71, 1.5, 0.62, 0.045, 0.56, 0.04, { rx: -0.24 }); B.box(0, 1.77, 0.55, 1.46, 0.045, 0.045); B.use('glass'); for (const s of [-1, 1]) B.box(s * 0.355, 1.5, 0.62, 0.66, 0.5, 0.01, { b: 0, rx: -0.24 });
    B.use('grime', 0x191a1c).box(0, 1.1, 0.66, 1.4, 0.2, 0.14, { b: 0.03 }); B.at(-0.36, 1.12, 0.42, 0, () => { const q = []; for (let i = 0; i <= 18; i++) q.push([Math.cos(i / 18 * TAU) * 0.19, 0, Math.sin(i / 18 * TAU) * 0.19]); B.tube(q, 0.013, 6); B.rod(-0.18, 0, 0, 0.18, 0, 0, 0.01, 5); B.rod(0, 0, 0, 0, -0.3, 0, 0.018, 6); }, -1.05 + PI);
    B.use('fabric', [0.33, 0.31, 0.2]); for (const s of [-1, 1]) { B.box(s * 0.37, 0.86, -0.12, 0.46, 0.13, 0.46, { b: 0.035 }); B.box(s * 0.37, 1.15, -0.4, 0.46, 0.5, 0.11, { b: 0.035, rx: -0.16 }); } B.box(0, 0.84, -1.35, 0.92, 0.12, 0.4, { b: 0.035 }); B.use('grime', 0x26282a); for (const s of [-1, 1]) B.box(s * 0.37, 0.7, -0.12, 0.4, 0.18, 0.4);
    blk(); B.tube([[-0.7, 0.9, -0.62], [-0.7, 1.68, -0.66], [-0.62, 1.78, -0.67], [0.62, 1.78, -0.67], [0.7, 1.68, -0.66], [0.7, 0.9, -0.62]], 0.026, 8); for (const s of [-1, 1]) B.rod(s * 0.62, 1.76, -0.67, s * 0.66, 1.1, -1.8, 0.022, 7); B.at(0.3, 0.92, -2.06, PI / 2, () => wheel(B, 0, 0, 0, R * 0.98, 0.19, 1));
    decal(B, 'n07', 0.767, 0.9, -1.2, 0.4, PI / 2); decal(B, 'n07', -0.767, 0.9, -1.2, 0.4, -PI / 2);
    B.col(0, 0.7, 0, 1.52, 0.95, 3.9, 'metal'); B.col(0, 1.55, 0.72, 1.4, 1.0, 0.25, 'metal'); });
  B.at(x, 0, z, ry, () => { for (const a of [-1.62, 0.72]) for (const s of [-1, 1]) axleStand(B, s * 0.36, a, 0.6); });
}
export function upturnedTable(B, x, z, ry, w = 1.7) { // kicked over for cover: top faces local +Z
  B.at(x, 0, z, ry, () => { B.use('wood', [0.6, 0.54, 0.44]).box(0, 0.4, 0, w, 0.78, 0.045, { b: 0.008, rx: -0.05 }); B.use('steel', 0x6d7072); for (const s of [-1, 1]) for (const y of [0.1, 0.7]) B.box(s * (w / 2 - 0.1), y, -0.38, 0.045, 0.045, 0.7); for (const s of [-1, 1]) B.box(s * (w / 2 - 0.1), 0.4, -0.6, 0.03, 0.6, 0.03); B.box(0, 0.7, -0.06, w - 0.2, 0.06, 0.03); B.col(0, 0.4, 0, w, 0.8, 0.1, 'wood'); });
}
export function drumPallet(B, x, z, ry) { B.at(x, 0, z, ry, () => { pallet(B, 0, 0, 0); for (const [a, b, c] of [[-0.3, -0.27, COL.blue], [0.3, -0.25, COL.blue], [-0.28, 0.29, COL.olive]]) barrel(B, a, b, c, 0.14); B.use('grime', 0x2f3a2c).box(0.32, 0.36, 0.3, 0.34, 0.42, 0.3, { b: 0.03 }); B.col(0, 0.07, 0, 1.2, 0.15, 1.05, 'wood'); }); }
