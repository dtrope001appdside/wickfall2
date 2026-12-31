// Soldier and weapon models. The soldier faces -Z in its bind pose. Hands and weapon are authored in weapon space.
import * as THREE from 'three';
import { LAYER as L } from './enemies-tex.js';
import { Mesher, loft, rbox, turned, tube, strap, ball, mat, noise3, sm, sampleKeys } from './enemies-geo.js';
export const BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'toL', 'thR', 'shR', 'ftR', 'toR', 'wpn', 'mag'];
export const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
const v3 = (...a) => new THREE.Vector3(...a);
// ---- bind joints
export const J = { pelvis: v3(0, 0.97, 0), spine: v3(0, 1.06, 0.005), chest: v3(0, 1.24, 0.005), neck: v3(0, 1.5, 0.012), head: v3(0, 1.585, 0) };
for (const [s, k] of [['L', -1], ['R', 1]]) {
  J['sh' + s] = v3(k * 0.182, 1.438, 0.008);
  J['el' + s] = J['sh' + s].clone().addScaledVector(v3(k * 0.42, -0.8, -0.32).normalize(), 0.285);
  J['wr' + s] = J['el' + s].clone().addScaledVector(v3(k * 0.02, -0.62, -0.78).normalize(), 0.262);
  J['hip' + s] = v3(k * 0.092, 0.93, 0); J['kn' + s] = v3(k * 0.098, 0.508, -0.014); J['an' + s] = v3(k * 0.1, 0.092, 0.022); J['ball' + s] = v3(k * 0.106, 0.024, -0.105);
}
export const LEN = { ua: 0.285, fa: 0.262, th: J.hipL.distanceTo(J.knL), sh: J.knL.distanceTo(J.anL) };
// origin: top of the pistol grip
export const WEAPON = {
  rifleman: { muzzle: -0.585, butt: 0.245, support: -0.275, bore: 0.045, sight: 0.105, mag: 30, eject: v3(0.03, 0.045, -0.05) },
  rusher: { muzzle: -0.365, butt: 0.225, support: -0.205, bore: 0.045, sight: 0.1, mag: 30, eject: v3(0.03, 0.045, -0.04) },
  heavy: { muzzle: -0.84, butt: 0.25, support: -0.275, bore: 0.05, sight: 0.115, mag: 100, eject: v3(0.03, 0.04, -0.08) }
};
export const WRIST = { R: v3(0.022, -0.086, 0.118), L: v3(-0.052, -0.068, 0.092) }; // L is relative to the support point on the bore axis
// Uniform body scale: the rig animates in the common proportions and scales the result
export const SCALE = { rifleman: 1, rusher: 0.97, heavy: 1.09 };
const PAL = {
  rifleman: { cloth: [0.168, 0.14, 0.094], pants: [0.155, 0.13, 0.088], gear: [0.072, 0.058, 0.04], gear2: [0.092, 0.074, 0.05], hel: [0.165, 0.14, 0.096], scarf: [0.135, 0.108, 0.07], boot: [0.13, 0.088, 0.052], glove: [0.085, 0.078, 0.066], knit: [0.155, 0.128, 0.09] },
  rusher: { cloth: [0.04, 0.043, 0.052], pants: [0.15, 0.15, 0.152], gear: [0.052, 0.052, 0.052], gear2: [0.075, 0.074, 0.07], hel: [0.034, 0.036, 0.044], scarf: [0.27, 0.06, 0.03], boot: [0.05, 0.047, 0.043], glove: [0.05, 0.05, 0.05], knit: [0.055, 0.057, 0.062] },
  heavy: { cloth: [0.056, 0.064, 0.046], pants: [0.056, 0.064, 0.046], gear: [0.05, 0.056, 0.043], gear2: [0.036, 0.04, 0.032], hel: [0.046, 0.052, 0.04], mark: [0.4, 0.36, 0.27], boot: [0.05, 0.046, 0.04], glove: [0.055, 0.054, 0.05], knit: [0.05, 0.052, 0.045] }
};
const GUN = [0.042, 0.042, 0.044], STEEL = [0.19, 0.185, 0.18], POLY = [0.05, 0.05, 0.05];
export function buildSoldier(type, hi) {
  const M = new Mesher(), C = PAL[type], heavy = type === 'heavy', rush = type === 'rusher', bulk = heavy ? 0.014 : rush ? -0.006 : 0, k = hi ? 1 : 0.55, R = x => Math.max(5, Math.round(x * k)), wp = WEAPON[type];
  const box = (w, h, d, r, x, y, z, o, sub) => M.add(rbox(w, h, d, r, sub || {}), { m: mat(x, y, z, o.rx, o.ry, o.rz), ...o });
  const det = (...a) => { if (hi) box(...a); };
  const cloth = { layer: L.cloth, color: C.cloth }, gear = { layer: L.nylon, color: C.gear }, molle = { layer: L.molle, color: C.gear }, hard = { layer: L.hard, color: POLY };
  const ch = { bone: B.chest }, pe = { bone: B.pelvis };
  // folds pushed into the mesh itself; the normal map carries the fine ones
  const folds = (amp, fx, fy, seed, zone) => (th, t, q) => { const x = Math.cos(th) * fx, z = Math.sin(th) * fx; const n = noise3(x + seed, q[1] * fy + Math.sin(th + seed) * 0.8, z + seed); const r = Math.max(-0.5, 1 - Math.abs(n) * 3.4); return amp * r * (zone ? zone(t) : 1) + amp * 0.5 * noise3(x * 2 + seed, q[1] * fy * 2, z * 2); };

  // Sculpted folds: [angle, angular width, position, slope, half thickness, height]. Each is a ridge with a valley on both sides.
  const sculpt = (list, base) => (th, t, q) => {
    let d = base ? base(th, t, q) : 0;
    for (const [a, w, tc, sl, h, k] of list) { if (Math.abs(t - tc) > Math.abs(sl) * 3.2 + h * 4) continue; let x = th - a; x -= Math.round(x / 6.2832) * 6.2832; const e = Math.exp(-((x / w) ** 2)); if (e < 0.02) continue; const u = (t - tc - sl * x - 0.005 * Math.sin(x * 3 + tc * 90)) / h; d += k * e * (Math.exp(-u * u) - 0.8 * Math.exp(-((u - 1.8) ** 2)) - 0.4 * Math.exp(-((u + 1.8) ** 2))); }
    return d;
  };
  // ---- torso
  const g = heavy ? 0.03 : rush ? -0.009 : 0, tk = [[0, 0.985, 0, 0.158, 0.108, 0.122, 2.4], [0, 1.05, 0.002, 0.148, 0.106, 0.106, 2.4], [0, 1.13, 0.004, 0.148, 0.11, 0.1, 2.4], [0, 1.22, 0.004, 0.158, 0.118, 0.106, 2.5], [0, 1.31, 0.006, 0.17, 0.124, 0.115, 2.5], [0, 1.39, 0.01, 0.176, 0.116, 0.118, 2.5], [0, 1.45, 0.014, 0.168, 0.096, 0.108, 2.2], [0, 1.495, 0.016, 0.128, 0.084, 0.094, 2], [0, 1.535, 0.012, 0.08, 0.074, 0.078, 2]].map(a => { a[3] += g; a[4] += g; a[5] += g; return a; });
  const tw = (x, y) => { const a = sm(1.0, 1.1, y), b = sm(1.12, 1.26, y), n = sm(1.47, 1.54, y); return [[B.pelvis, 1 - a], [B.spine, a * (1 - b)], [B.chest, b * (1 - n)], [B.neck, n]]; };
  M.add(loft(tk, R(36), R(30), { disp: folds(0.01, 2.4, 9, 3) }), { ...cloth, weights: tw });
  // distance from the axis to the torso surface at a height, towards angle th (0 = front, positive = right)
  const surf = (y, th, off = 0) => { let i = 0; while (i < tk.length - 2 && tk[i + 1][1] < y) i++; const q = sampleKeys(tk, (i + (y - tk[i][1]) / (tk[i + 1][1] - tk[i][1])) / (tk.length - 1)), e = 2 / q[6], c = Math.cos(th), s = Math.sin(th); return [Math.sign(s) * Math.abs(s) ** e * (q[3] + off), y, q[2] - Math.sign(c) * Math.abs(c) ** e * ((c > 0 ? q[4] : q[5]) + off)]; };
  // ---- trousers
  M.add(loft([[0, 0.852, 0.004, 0.02, 0.03, 0.035, 2], [0, 0.872, 0.004, 0.07, 0.066, 0.078, 2.2], [0, 0.915, 0.004, 0.13, 0.086, 0.104, 2.3], [0, 0.97, 0.002, 0.16, 0.106, 0.122, 2.4], [0, 1.02, 0.002, 0.16, 0.112, 0.115, 2.4], [0, 1.045, 0.002, 0.152, 0.106, 0.106, 2.4]].map(a => { a[3] += bulk; return a; }), R(32), R(12), { cap0: true, disp: folds(0.006, 2, 12, 9) }), { ...cloth, color: C.pants, weights: (x, y) => { const w = sm(0.97, 0.84, y) * 0.55; return [[B.pelvis, 1 - w], [x < 0 ? B.thL : B.thR, w]]; } });
  for (const [s, S] of [['L', -1], ['R', 1]]) {
    const th = B['th' + s], sh = B['sh' + s], ft = B['ft' + s], to = B['to' + s], b = bulk;
    const lw = (x, y) => { const h = sm(0.99, 0.86, y), n = sm(0.565, 0.45, y), a = sm(0.15, 0.09, y); return [[B.pelvis, 1 - h], [th, h * (1 - n)], [sh, h * n * (1 - a)], [ft, h * n * a]]; };
    const zone = t => t > 0.965 ? 0 : 0.35 + 1.1 * Math.exp(-(((t - 0.56) / 0.12) ** 2)) + 1.3 * Math.exp(-(((t - 0.88) / 0.1) ** 2)) + 0.6 * Math.exp(-(((t - 0.08) / 0.12) ** 2));
    const legFolds = [[Math.PI, 0.95, 0.4, 0.012, 0.0125, 0.0075], [Math.PI, 0.9, 0.438, -0.014, 0.012, 0.0085], [Math.PI, 0.9, 0.474, 0.013, 0.012, 0.0085], [Math.PI, 0.95, 0.512, -0.012, 0.0125, 0.0075], [1.7, 0.6, 0.36, 0.05, 0.014, 0.006], [-1.7, 0.6, 0.37, -0.05, 0.014, 0.006],
      [0.2, 0.8, 0.13, 0.05, 0.015, 0.0075], [-0.5, 0.7, 0.175, -0.05, 0.014, 0.007], [0.4, 0.7, 0.22, 0.045, 0.014, 0.006], [2.6, 0.8, 0.2, 0.04, 0.015, 0.006], [-0.3, 0.8, 0.3, 0.05, 0.014, 0.005], [0, 0.9, 0.57, 0.03, 0.014, 0.006], [2.2, 0.8, 0.61, -0.05, 0.014, 0.006], [-2, 0.8, 0.645, 0.05, 0.014, 0.006], [0.4, 1, 0.68, -0.035, 0.013, 0.007], [-2.8, 1, 0.71, 0.03, 0.013, 0.007], [-0.9, 1, 0.745, 0.03, 0.013, 0.008], [1.8, 1, 0.765, -0.03, 0.012, 0.008], [0, 1.2, 0.79, 0.02, 0.012, 0.007]];
    const leg = loft([[S * 0.078, 1.005, 0.002, 0.082, 0.107, 0.115, 2.3], [S * 0.082, 0.93, 0.002, 0.092 + b, 0.111 + b, 0.13 + b, 2.2], [S * 0.09, 0.83, 0, 0.094 + b, 0.105 + b, 0.115 + b, 2.1], [S * 0.094, 0.69, -0.005, 0.085 + b, 0.091 + b, 0.094 + b, 2.1], [S * 0.097, 0.58, -0.01, 0.076 + b, 0.079, 0.079 + b, 2.2], [S * 0.098, 0.5, -0.012, 0.068 + b, 0.076, 0.068 + b, 2.2], [S * 0.099, 0.42, -0.006, 0.068 + b, 0.07, 0.08 + b, 2.1], [S * 0.1, 0.34, 0, 0.073 + b, 0.07, 0.089 + b, 2.1], [S * 0.1, 0.265, 0.008, 0.072 + b, 0.07, 0.082 + b, 2.1], [S * 0.1, 0.215, 0.013, 0.074 + b, 0.076, 0.079 + b, 2.1], [S * 0.1, 0.192, 0.016, 0.064, 0.066, 0.069, 2.1], [S * 0.1, 0.206, 0.018, 0.036, 0.036, 0.04, 2.1]], R(28), hi ? 84 : 30, { disp: sculpt(legFolds.map(f => [...f.slice(0, 5), f[5] * 1.45]), folds(0.0075, 1.6, 12, S * 5 + 20, zone)) }); M.add(leg, { ...cloth, color: C.pants, weights: lw });
    if (hi) M.add(strap(Array.from({ length: 14 }, (_, i) => leg.on(0.12 + i * 0.05, 1.85 * -S, 0.0006)), (f, q) => [q.x - S * 0.095, 0, q.z], 0.009, 0.0022, 40), { ...cloth, color: C.pants.map(v => v * 0.72), weights: lw }); // outseam
    // cargo pocket
    M.add(rbox(0.03, 0.17, 0.13, 0.01, { ny: 3, nz: 3, puff: 0.012, deform: o => { o[0] += S * -0.9 * o[2] * o[2] * 6; } }), { ...cloth, color: C.pants, m: mat(S * (0.174 + b), 0.7, 0.006, 0, 0, S * 0.05), bone: th });
    M.add(rbox(0.032, 0.045, 0.136, 0.006, { nz: 3, deform: o => { o[0] += S * -0.9 * o[2] * o[2] * 6; } }), { ...cloth, color: C.pants, m: mat(S * (0.181 + b), 0.77, 0.006, 0, 0, S * 0.05), bone: th });
    // knee pad: shell with a raised cap
    const kn = J['kn' + s], kw = () => [[th, 0.35], [sh, 0.65]], kc = heavy || !rush ? [0.05, 0.05, 0.046] : [0.035, 0.036, 0.038];
    M.add(ball(R(14), R(10), (d, o) => o.set(kn.x + d.x * (0.072 + b), kn.y - 0.008 + d.y * 0.098, kn.z - 0.012 + d.z * 0.082), 0.35, 2.75, -1.25, 1.25), { ...gear, color: C.gear2, weights: kw, open: 1, centre: [kn.x, kn.y, kn.z] });
    M.add(ball(R(14), R(10), (d, o) => { const e = 1 - 0.06 * sm(0.5, 0.95, Math.abs(d.y)); o.set(kn.x + d.x * 0.062 * e, kn.y - 0.004 + d.y * 0.078, kn.z - 0.02 + d.z * 0.09 * e + (Math.abs(d.y) < 0.14 ? -0.004 : 0)); }, 0.42, 2.7, -1.15, 1.15), { ...hard, color: kc, rough: 1.05, weights: kw, centre: [kn.x, kn.y, kn.z] });
    for (const y of [0.056, -0.062]) M.add(strap([[-1, 0], [-0.7, 0.7], [0, 1], [0.7, 0.7], [1, 0], [0.8, -0.55]].map(([x, z]) => [kn.x + x * (0.074 + b), kn.y + y, kn.z + 0.004 + z * (0.078 + b)]), (f, q) => [q.x - kn.x, 0, q.z - kn.z], 0.026, 0.004, R(12)), { ...gear, color: C.gear2, weights: lw });
    // boots
    const bt = { layer: L.rubber, color: C.boot }, ax = S * 0.1, fw = (x, y, z) => { const t = sm(-0.07, -0.125, z) * sm(0.13, 0.08, y), a = sm(0.1, 0.16, y); return [[ft, (1 - t) * (1 - a)], [to, t * (1 - a)], [sh, a]]; };
    M.add(loft([[ax, 0.245, 0.018, 0.05, 0.05, 0.056, 2.1], [ax, 0.23, 0.018, 0.053, 0.054, 0.059, 2.1], [ax, 0.18, 0.018, 0.048, 0.05, 0.055, 2.1], [ax, 0.13, 0.02, 0.043, 0.05, 0.052, 2.1], [ax, 0.095, 0.02, 0.041, 0.064, 0.054, 2.2], [ax, 0.06, 0.018, 0.041, 0.076, 0.056, 2.3], [ax, 0.025, 0.018, 0.043, 0.08, 0.06, 2.4]], R(18), R(14), { cap0: true, disp: (t, q, a) => 0.002 * Math.sin(a[1] * 160) * sm(0.2, 0.12, a[1]) }), { ...bt, weights: fw });
    M.add(loft([[ax, 0.055, 0.03, 0.04, 0.05, 0.035, 2.6], [ax + S * 0.001, 0.062, -0.02, 0.041, 0.052, 0.04, 2.6], [ax + S * 0.003, 0.05, -0.065, 0.044, 0.044, 0.036, 2.6], [ax + S * 0.005, 0.041, -0.11, 0.048, 0.034, 0.03, 2.6], [ax + S * 0.003, 0.037, -0.15, 0.044, 0.031, 0.026, 2.4], [ax, 0.034, -0.176, 0.03, 0.022, 0.02, 2.2], [ax, 0.032, -0.186, 0.012, 0.01, 0.01, 2]], R(16), R(16), { front: [0, 1, 0], cap1: true }), { ...bt, weights: fw });
    M.add(rbox(0.092, 0.028, 0.285, 0.006, { nz: 8, nx: 2, deform: o => { const z = o[2] / 0.1425, w = z < -0.45 ? 1.06 * Math.sqrt(Math.max(0.05, 1 - ((-z - 0.45) / 0.58) ** 2)) : z > 0.5 ? 0.88 * Math.sqrt(Math.max(0.1, 1 - ((z - 0.5) / 0.62) ** 2)) : 0.88 + 0.18 * sm(0.5, -0.45, z); o[0] *= w; if (z < -0.5) o[1] += 0.012 * ((-z - 0.5) / 0.5) ** 2; if (z > 0.05 && z < 0.2 && o[1] < 0) o[1] += 0.006; } }), { ...bt, color: [0.022, 0.021, 0.02], m: mat(ax + S * 0.002, 0.0145, -0.053), weights: fw });
    if (hi) { for (let i = 0; i < 6; i++) box(0.05 - i * 0.002, 0.004, 0.005, 0.0015, ax, 0.105 + i * 0.021, -0.031 + (i < 2 ? -0.018 * (1.6 - i) : 0) + i * 0.002, { ...gear, color: [0.05, 0.045, 0.04], rx: i < 2 ? 0.7 : 0.1, bone: i > 1 ? sh : ft }, { plain: true });
      for (let i = 0; i < 7; i++) box(0.082, 0.007, 0.012, 0.002, ax + S * 0.002, 0.0035, 0.06 - i * 0.031, { ...bt, color: [0.02, 0.02, 0.02], weights: fw }, { plain: true }); }
    // ---- sleeve
    const ua = B['ua' + s], fa = B['fa' + s], A = J['sh' + s], E = J['el' + s], W = J['wr' + s], P = (a, c, t) => [a.x + (c.x - a.x) * t, a.y + (c.y - a.y) * t, a.z + (c.z - a.z) * t], aw = (x, y, z) => { const du = (x - A.x) * (E.x - A.x) + (y - A.y) * (E.y - A.y) + (z - A.z) * (E.z - A.z), t = du / 0.0812, f = (x - E.x) * (W.x - E.x) + (y - E.y) * (W.y - E.y) + (z - E.z) * (W.z - E.z), u = f / 0.0686, c = sm(-0.18, 0.22, t), n = sm(-0.16, 0.17, u - (1 - Math.min(1, t)) * 0.3); return [[B.chest, 1 - c], [ua, c * (1 - n)], [fa, c * n]]; };
    const sk = [[S * 0.11, 1.45, 0.012, 0.056, 0.056, 0.058, 2], [S * 0.148, 1.447, 0.01, 0.061, 0.061, 0.063, 2], [...P(A, E, 0.06), 0.058 + b, 0.061 + b, 0.062 + b, 2], [...P(A, E, 0.28), 0.052 + b, 0.056 + b, 0.056 + b, 2], [...P(A, E, 0.6), 0.046 + b, 0.049 + b, 0.05 + b, 2], [...P(A, E, 0.92), 0.0435 + b, 0.045 + b, 0.049 + b, 2], [...P(E, W, 0.12), 0.0445 + b, 0.045 + b, 0.049 + b, 2], [...P(E, W, 0.35), 0.0455 + b, 0.045 + b, 0.046 + b, 2], [...P(E, W, 0.65), 0.041 + b, 0.04 + b, 0.041 + b, 2], [...P(E, W, 0.84), 0.0385 + b * 0.5, 0.037 + b * 0.5, 0.0375 + b * 0.5, 2], [...P(E, W, 0.9), 0.033, 0.031, 0.031, 2]];
    // folds gather inside the elbow, hang from the armpit and stack up behind the cuff
    const armFolds = [[0, 0.95, 0.47, 0.014, 0.0125, 0.0055], [0.1, 0.9, 0.508, -0.016, 0.0115, 0.0068], [-0.1, 0.9, 0.545, 0.014, 0.0115, 0.0068], [0, 0.95, 0.585, -0.014, 0.0125, 0.0055], [2, 0.6, 0.46, 0.06, 0.014, 0.0045], [-2, 0.6, 0.475, -0.06, 0.014, 0.0045], [2.2, 0.6, 0.61, -0.05, 0.014, 0.004], [-2.2, 0.6, 0.625, 0.05, 0.014, 0.004],
      [1.57 * S, 0.8, 0.17, 0.05, 0.016, 0.006], [1.4 * S, 0.7, 0.225, 0.06, 0.015, 0.0055], [1.9 * S, 0.8, 0.275, -0.05, 0.015, 0.005], [-0.9 * S, 0.8, 0.29, 0.055, 0.015, 0.0048], [-2 * S, 0.8, 0.33, -0.05, 0.015, 0.0048], [0.3, 0.8, 0.36, 0.055, 0.014, 0.0048], [-2.6, 0.8, 0.4, 0.05, 0.014, 0.004], [1.2, 0.7, 0.415, -0.05, 0.014, 0.0045],
      [0.6, 0.9, 0.66, 0.045, 0.014, 0.0045], [-2.4, 0.9, 0.7, -0.05, 0.014, 0.0045], [-0.6, 0.9, 0.745, 0.045, 0.013, 0.0045], [1.6, 1, 0.79, -0.04, 0.013, 0.005], [-1.4, 1, 0.82, 0.035, 0.012, 0.0055], [0.5, 1.1, 0.85, -0.03, 0.012, 0.0055], [3, 1.1, 0.875, 0.025, 0.011, 0.005], [0, 99, 0.135, 0, 0.007, -0.0022]];
    const arm = loft(sk, hi ? 42 : 14, hi ? 116 : 26, { front: [0, 0.3, -1], disp: sculpt(armFolds.map(f => f[1] > 9 ? f : [...f.slice(0, 5), f[5] * 1.3]), folds(0.0032, 1.5, 14, S * 3 + 40, t => t > 0.93 ? 0 : 0.6)) }); M.add(arm, { ...cloth, weights: aw });
    if (hi) { // shoulder seam, sleeve seam, elbow patch edge
      const dk = { ...cloth, color: C.cloth.map(v => v * 0.68), weights: aw }, rg = Array.from({ length: 17 }, (_, i) => arm.on(0.142, i / 16 * 6.2832, 0.0008)); M.add(strap(rg, (f, q) => [0, q.y - 1.447, q.z - 0.01], 0.008, 0.0022, 40), dk);
      M.add(strap(Array.from({ length: 15 }, (_, i) => arm.on(0.15 + i * 0.05, 2.5 * S, 0.0007)), (f, q) => { const c = f < 0.46 ? P(A, E, Math.max(0, f / 0.46)) : P(E, W, (f - 0.46) / 0.54); return [q.x - c[0], q.y - c[1], q.z - c[2]]; }, 0.008, 0.0022, 44), dk);
    }
    // cuff with a tab
    M.add(loft([[...P(E, W, 0.785), 0.038, 0.0375, 0.0375, 2], [...P(E, W, 0.795), 0.0425, 0.0415, 0.0415, 2], [...P(E, W, 0.87), 0.0415, 0.04, 0.04, 2], [...P(E, W, 0.88), 0.036, 0.0345, 0.0345, 2]].map(q => { q[3] += b * 0.5; q[4] += b * 0.5; q[5] += b * 0.5; return q; }), hi ? 36 : 11, hi ? 8 : 5, { front: [0, 0.3, -1], cap0: true, cap1: true }), { ...cloth, color: C.cloth.map(v => v * 0.8), bone: fa });
    if (hi) M.add(strap([-0.5, 0, 0.5, 1].map(v => { const q = P(E, W, 0.832), x = Math.sin(v), z = Math.cos(v); return [q[0] + S * x * (0.0435 + b * 0.5), q[1] + z * 0.034, q[2] - z * (0.03 + b * 0.5)]; }), (f, q) => { const c = P(E, W, 0.832); return [q.x - c[0], q.y - c[1], q.z - c[2]]; }, 0.014, 0.003, 8), { ...gear, color: C.gear2, bone: fa });
    // sleeve pocket with a blank loop panel, elbow pad
    if (hi) M.add(rbox(0.016, 0.085, 0.075, 0.006, { nz: 3, ny: 2, puff: 0.004, deform: o => { o[0] -= S * o[2] * o[2] * 9; } }), { ...cloth, m: mat(...P(A, E, 0.36), 0, 0, 0).multiply(mat(S * 0.052, 0.018, -0.008, 0, 0, S * 0.45)), bone: ua });
    if (!rush) { const u = E.clone().sub(A).normalize(), f = W.clone().sub(E).normalize(), zi = f.clone().sub(u), zp = zi.addScaledVector(f, -zi.dot(f)).normalize(), z = zp.clone().multiplyScalar(0.8).addScaledVector(f, 0.6).normalize(), x = new THREE.Vector3().crossVectors(u, f).normalize(), y = new THREE.Vector3().crossVectors(z, x);
      M.add(ball(R(14), R(9), (d, o) => o.set(d.x * (0.05 + b), d.y * 0.068, d.z * (0.059 + b) + (Math.abs(d.x) < 0.3 && Math.abs(d.y) < 0.5 ? -0.004 : 0)), 0.8, 2.6, -1.15, 1.15), { ...hard, color: [0.05, 0.05, 0.046], bone: fa, m: new THREE.Matrix4().makeBasis(x, y, z).setPosition(E.clone().addScaledVector(f, 0.022)), centre: [E.x, E.y, E.z] }); }
    // identification band: rough 3 marks it for the shader, which paints it in the colour of the side
    M.add(loft([[...P(A, E, 0.34), 0.058 + b, 0.062 + b, 0.062 + b, 2], [...P(A, E, 0.36), 0.0625 + b, 0.0665 + b, 0.0665 + b, 2], [...P(A, E, 0.6), 0.059 + b, 0.0625 + b, 0.0635 + b, 2], [...P(A, E, 0.62), 0.054 + b, 0.058 + b, 0.059 + b, 2]], hi ? 24 : 10, hi ? 6 : 3, { front: [0, 0.3, -1], cap0: true, cap1: true }), { ...cloth, rough: 3, bone: ua });
    // glove cuff
    M.add(loft([[...P(E, W, 0.86), 0.034, 0.033, 0.033, 2], [...P(E, W, 0.89), 0.036, 0.0345, 0.0345, 2], [...P(E, W, 0.95), 0.0325, 0.031, 0.031, 2], [...P(E, W, 1.0), 0.0315, 0.029, 0.029, 2], [...P(E, W, 1.08), 0.031, 0.028, 0.028, 2]], hi ? 30 : 10, hi ? 20 : 7, { front: [0, 0.3, -1], cap0: true, cap1: true, disp: (th, t) => 0.0011 * Math.sin(t * 34 + Math.sin(th * 2)) }), { layer: L.glove, color: C.glove, bone: fa });
    if (hi) M.add(loft([[...P(E, W, 0.925), 0.037, 0.0355, 0.0355, 2], [...P(E, W, 0.985), 0.0345, 0.0325, 0.0325, 2]], 16, 1, { front: [0, 0.3, -1], cap0: true, cap1: true }), { ...gear, color: C.gear2, bone: fa });
    if (heavy) { // pauldron and thigh plate
      const arcP = (r, a, h, t, taper = 0) => rbox(2 * a, h, t, 0.008, { nx: 8, ny: 3, deform: q => { const v = q[1] / h, th = q[0] * (1 - taper * (0.5 - v)), rr = r - q[2] + 0.012 * Math.max(0, v); q[0] = Math.sin(th) * rr; q[2] = -Math.cos(th) * rr; } });
      const dn = A.clone().sub(E).normalize(), out = new THREE.Vector3(-S, 0, 0.25), zx = out.addScaledVector(dn, -out.dot(dn)).normalize(), xx = new THREE.Vector3().crossVectors(dn, zx);
      const pm = y => new THREE.Matrix4().makeBasis(xx, dn, zx).setPosition(...P(A, E, y)), pl = { ...molle, color: C.gear.map(v => v * 1.25), bone: ua };
      for (const [r, a, h, y] of [[0.117, 1.35, 0.17, 0.16], [0.106, 1.25, 0.1, 0.55], [0.096, 1.15, 0.07, 0.8]]) { M.add(arcP(r, a, h, 0.026), { ...pl, m: pm(y) }); if (hi) for (const e of [-1, 1]) M.add(arcP(r + 0.0015, a * 1.005, 0.009, 0.029), { ...gear, color: C.gear2, bone: ua, m: pm(y).multiply(mat(0, e * h * 0.46, 0)) }); }
      M.add(arcP(0.1295, 0.62, 0.055, 0.012), { ...hard, color: C.mark, rough: 1.3, bone: ua, m: pm(0.1) }); // pale recognition panel
      M.add(ball(R(16), R(8), (d, o) => o.set(d.x * 0.115, d.y * 0.075, d.z * 0.112), 0, 1.5), { ...pl, m: pm(-0.12) });
      M.add(arcP(0.108, 0.95, 0.24, 0.02, 0.15), { ...hard, color: C.gear.map(v => v * 1.1), rough: 1.25, m: mat(S * 0.1, 0.33, 0.004, 0.03, 0, 0), bone: sh });
      M.add(arcP(0.142, 0.95, 0.27, 0.026, 0.35), { ...molle, m: mat(S * 0.094, 0.72, 0.004, 0.04, S * -0.45, 0), bone: th });
    }
  }
  // ---- belt
  const ring = (y, h, off, o, n = 30) => M.add(loft([0, 0.08, 0.92, 1].map((t, i) => { const q = sampleKeys(tk, Math.min(1, Math.max(0, (y - 0.985) / 0.54))), e = off - (i % 3 ? 0 : 0.004); return [0, y - h / 2 + h * t, q[2], q[3] + e, q[4] + e, q[5] + e, 2.5]; }), R(n), 3, { cap0: true, cap1: true }), o);
  ring(1.012, 0.048, 0.013, { ...molle, color: C.gear2, ...pe }); det(0.05, 0.04, 0.012, 0.004, 0, 1.012, -0.128 - g, { ...hard, ...pe, rough: 0.8 });
  // ---- armour carrier
  const plate = (front) => {
    const s = front ? -1 : 1, w = heavy ? 0.38 : rush ? 0.235 : 0.295, h = heavy ? 0.4 : rush ? 0.17 : 0.335, d = heavy ? 0.066 : rush ? 0.02 : 0.036, y = heavy ? 1.275 : rush ? 1.235 : 1.29;
    M.add(rbox(w, h, d, 0.011, { nx: 7, ny: 7, puff: 0.004, deform: o => { const t = o[1] / h + 0.5; o[0] *= 1 - (rush ? 0.05 : 0.34) * sm(0.66, 1, t) - 0.07 * sm(0.12, 0, t); o[2] -= s * (o[0] * o[0] * 1.55 + (rush ? 0 : 0.028 * sm(0.55, 1.05, t) * (front ? 1 : 0.4))); } }), { ...molle, ...ch, m: mat(0, y, s * ((front ? 0.13 : 0.126) + g + d / 2 - 0.002)) });
    return s * ((front ? 0.13 : 0.126) + g + d);
  };
  const zf = plate(true), zb = plate(false);
  ring(heavy ? 1.17 : 1.185, heavy ? 0.17 : rush ? 0.06 : 0.13, heavy ? 0.034 : rush ? 0.007 : 0.014, { ...molle, weights: tw });
  for (const S of [-1, 1]) { // shoulder straps follow the trapezius
    const x = S * (heavy ? 0.152 : 0.098), w = heavy ? 0.06 : rush ? 0.034 : 0.058;
    const pts = [[x * 0.96, rush ? 1.31 : 1.375, zf + 0.022], [x, 1.45, -0.107 - g], [x * 1.02, 1.497, -0.058], [x * 1.02, 1.513 + g, 0.01], [x, 1.49, 0.082], [x * 0.96, 1.44, 0.125 + g], [x * 0.94, 1.38, zb - 0.01]];
    M.add(strap(pts, (f, q) => [S * 0.12, (q.y - 1.36) * 1, (q.z - 0.012) * 1], w, heavy ? 0.036 : rush ? 0.008 : 0.014, R(14)), { ...gear, ...ch });
    if (hi && !rush && !heavy) M.add(strap(pts.slice(0, 3).map(a => [a[0], a[1] + 0.006, a[2] - 0.011]), (f, q) => [0, (q.y - 1.36), q.z], 0.026, 0.006, 5), { ...gear, color: C.gear2, ...ch });
  }
  if (heavy) { // collar, abdomen flap, upper chest plate
    M.add(loft([[0, 1.475, 0.012, 0.165, 0.14, 0.14, 2.2], [0, 1.535, 0.012, 0.155, 0.142, 0.138, 2.1], [0, 1.6, 0.016, 0.152, 0.15, 0.142, 2.1]], R(26), 5, { thick: 0.024 }), { ...gear, color: C.gear.map(v => v * 1.2), ...ch });
    M.add(rbox(0.25, 0.24, 0.03, 0.008, { nx: 4, ny: 4, deform: o => { o[0] *= 1 - 0.9 * Math.max(0, -o[1]) * 3; o[2] += o[0] * o[0] * 1.6; } }), { ...molle, m: mat(0, 0.925, -0.176, 0.06), ...pe });
  }
  // ---- magazine pouches: open topped with a bungee and a visible magazine
  const pouch = (x, y, z, ry, w, h, d, o, magz = true, bone = ch) => {
    const m = mat(x, y, z, 0, ry), at = (a, b, c, rx = 0) => m.clone().multiply(mat(a, b, c, rx));
    M.add(rbox(w, h, d, 0.007, { nx: hi ? 2 : 1, ny: hi ? 3 : 1, puff: 0.004 }), { ...molle, ...o, ...bone, m });
    if (magz) { M.add(rbox(w * 0.78, 0.06, d * 0.62, 0.004), { ...hard, ...bone, m: at(0, h / 2 + 0.012, 0.001) }); if (hi) { M.add(rbox(w * 0.84, 0.007, d * 0.7, 0.002), { ...hard, ...bone, m: at(0, h / 2 + 0.043, 0.001) }); M.add(rbox(0.02, 0.05, 0.004, 0.0015, { plain: true }), { ...gear, color: C.gear2, ...bone, m: at(0, h / 2 + 0.012, -d * 0.36) }); } }
    else { M.add(rbox(w * 1.04, h * 0.36, d * 1.08, 0.006, { nx: hi ? 2 : 1 }), { ...gear, ...o, ...bone, m: at(0, h * 0.36, -0.001) }); if (hi) M.add(rbox(0.022, h * 0.5, 0.005, 0.0015), { ...gear, color: C.gear2, ...bone, m: at(0, h * 0.16, -d * 0.57) }); }
    if (hi) M.add(rbox(w * 1.015, 0.005, d * 1.02, 0.002, { plain: true }), { ...gear, color: C.gear2, ...bone, m: at(0, h * 0.2, 0) });
  };
  if (!heavy) for (const i of rush ? [-0.5, 0.5] : [-1, 0, 1]) pouch(i * 0.083, 1.185, zf - 0.017 + Math.abs(i) * 0.011, -i * 0.24, 0.076, 0.125, 0.034, {});
  else { for (const i of [-1, 1]) pouch(i * 0.082, 1.17, zf - 0.034, -i * 0.2, 0.14, 0.15, 0.072, {}, false); pouch(0, 1.35, zf - 0.02, 0, 0.17, 0.09, 0.034, {}, false); }
  if (type === 'rifleman') { // admin panel, radio, medical and utility pouches
    pouch(0.045, 1.325, zf - 0.004, -0.1, 0.12, 0.085, 0.022, {}, false); det(0.055, 0.03, 0.006, 0.002, -0.07, 1.34, zf + 0.006, { ...gear, color: C.gear2, ...ch, ry: 0.15 });
  }
  if (!heavy) { const q = surf(1.2, -1.32, 0.036); pouch(q[0], 1.21, q[2], 1.32, 0.062, 0.12, 0.042, {}, false); }
  const rq = surf(1.24, 1.35, 0.04); // radio on the right, with aerial and hand switch lead
  M.add(rbox(0.05, 0.15, 0.036, 0.006), { ...hard, m: mat(rq[0], 1.24, rq[2], 0, -1.35), ...ch }); M.add(rbox(0.058, 0.1, 0.046, 0.006), { ...molle, m: mat(rq[0], 1.215, rq[2], 0, -1.35), ...ch });
  M.add(tube([[rq[0], 1.31, rq[2] + 0.01], [rq[0] + 0.004, 1.42, rq[2] + 0.04], [rq[0] + 0.012, 1.54, rq[2] + 0.075]], [0.0045, 0.003, 0.0025], 5, 6), { ...hard, ...ch });
  if (hi) { M.add(tube([[rq[0], 1.31, rq[2] - 0.01], [rq[0] - 0.02, 1.37, rq[2] - 0.05], [0.13, 1.4, zf + 0.03], [0.1, 1.36, zf + 0.006]], 0.0032, 5, 12), { ...hard, ...ch }); box(0.024, 0.05, 0.018, 0.005, 0.1, 1.35, zf + 0.004, { ...hard, ...ch }); }
  // belt line
  const bp = (th, w, h, d, y, mg) => { const q = surf(1.0, th, 0.018 + d / 2); pouch(q[0], y, q[2], -th, w, h, d, {}, mg, pe); };
  bp(-1.05, 0.06, 0.11, 0.034, 1.0, true); bp(-1.62, 0.12, 0.15, 0.055, 0.965, false); if (!rush) { bp(2.45, 0.15, 0.1, 0.06, 1.0, false); bp(1.95, 0.07, 0.11, 0.045, 0.995, false); } else bp(-2.3, 0.1, 0.1, 0.05, 0.995, false);
  // sidearm on the right thigh
  M.add(rbox(0.036, 0.16, 0.08, 0.008, { nz: 2, ny: 2, deform: o => { o[2] *= 1 + o[1] * 2; } }), { ...hard, m: mat(0.2 + bulk, 0.83, -0.012, 0.12), bone: B.thR }); M.add(rbox(0.026, 0.085, 0.045, 0.007), { ...hard, m: mat(0.202 + bulk, 0.94, 0.02, 0.32), bone: B.thR }); M.add(rbox(0.024, 0.03, 0.09, 0.005), { ...hard, color: GUN, metal: 0.5, m: mat(0.202 + bulk, 0.92, -0.03, 0.12), bone: B.thR });
  M.add(strap([[0.19, 0.78, -0.05], [0.12, 0.775, -0.105], [0.03, 0.77, -0.09], [0, 0.77, 0], [0.04, 0.77, 0.095], [0.13, 0.775, 0.1], [0.19, 0.78, 0.04]], (f, q) => [q.x - 0.092, 0, q.z], 0.034, 0.005, R(16)), { ...gear, color: C.gear2, bone: B.thR });
  // ---- load on the back
  if (type === 'rifleman') {
    const z = zb + 0.07; M.add(rbox(0.265, 0.4, 0.13, 0.035, { nx: 4, ny: 5, nz: 2, puff: 0.02, deform: o => { o[2] *= 1 + 0.18 * sm(0.1, -0.2, o[1]); o[0] *= 1 - 0.1 * sm(0.1, 0.2, o[1]); const n = noise3(o[0] * 14, o[1] * 14, o[2] * 14); o[2] += n * 0.006; } }), { ...gear, ...ch, m: mat(0, 1.27, z, -0.04) });
    M.add(rbox(0.21, 0.19, 0.05, 0.018, { nx: 3, ny: 3, puff: 0.014 }), { ...molle, ...ch, m: mat(0, 1.19, z + 0.095, -0.02) }); M.add(rbox(0.22, 0.05, 0.05, 0.015, { nx: 3, puff: 0.006 }), { ...gear, color: C.gear2, ...ch, m: mat(0, 1.28, z + 0.09, -0.1) });
    for (const S of [-1, 1]) { M.add(strap([[S * 0.095, 1.47, zb + 0.01], [S * 0.1, 1.475, z + 0.05], [S * 0.095, 1.4, z + 0.088], [S * 0.085, 1.3, z + 0.1]], (f, q) => [0, q.y - 1.3, q.z - z + 0.02], 0.022, 0.004, 9), { ...gear, color: C.gear2, ...ch }); M.add(rbox(0.05, 0.2, 0.08, 0.02, { ny: 2, nz: 2, puff: 0.01 }), { ...gear, ...ch, m: mat(S * 0.148, 1.2, z + 0.005) }); }
    M.add(tube([[-0.12, 1.485, z], [0, 1.495, z + 0.01], [0.12, 1.485, z]], 0.042, R(10), 6), { ...cloth, color: C.gear2, ...ch }); // rolled layer on top
  } else if (rush) { M.add(rbox(0.17, 0.22, 0.045, 0.015, { nx: 3, ny: 3, puff: 0.01 }), { ...molle, ...ch, m: mat(0, 1.3, zb + 0.02) }); M.add(tube([[0.05, 1.41, zb + 0.03], [0.09, 1.47, 0.1], [0.115, 1.48, 0], [0.1, 1.4, zf + 0.012]], 0.0055, 6, 10), { ...hard, ...ch }); }
  else { M.add(rbox(0.34, 0.38, 0.13, 0.025, { nx: 2, ny: 2, puff: 0.006 }), { ...hard, color: [0.07, 0.075, 0.055], ...ch, m: mat(0, 1.29, zb + 0.052) }); for (const S of [-1, 1]) { M.add(rbox(0.028, 0.39, 0.142, 0.006), { ...gear, ...ch, m: mat(S * 0.08, 1.29, zb + 0.055) }); } M.add(rbox(0.13, 0.05, 0.07, 0.01), { ...hard, ...ch, m: mat(0, 1.45, zb + 0.05) }); }
  head(M, type, hi, C, R, hard, gear, cloth);
  // ---- hands, weapon
  M.group = 1; hands(M, wp, C, R, hi); weapon(M, type, hi, wp, C, R);
  M.bakeAO(); for (let i = 0; i < M.col.length; i++) if (M.mat[(i / 3 | 0) * 4] !== L.hard) M.col[i] *= 1.4; return M.geometry();
}
function head(M, type, hi, C, R, hard, gear, cloth) {
  const heavy = type === 'heavy', rush = type === 'rusher', hb = { bone: B.head }, cx = 0, cy = 1.685, cz = -0.012, bump = (d, x, y, z, s) => Math.exp(-((d.x - x) ** 2 + (d.y - y) ** 2 + (d.z - z) ** 2) / s);
  const box = (w, h, d, r, x, y, z, o, sub) => M.add(rbox(w, h, d, r, sub || {}), { m: mat(x, y, z, o.rx, o.ry, o.rz), ...hb, ...o });
  // neck, gaiter and shirt collar
  if (!heavy) { // wrapped scarf in three heavy, uneven rolls
    const cw = (x, y) => { const a = sm(1.5, 1.58, y) * 0.6; return [[B.chest, 1 - a], [B.neck, a]]; }, sc = { ...cloth, layer: L.nylon, color: C.scarf, weights: cw };
    for (const [y, r, h, tl, sd] of rush ? [[1.508, 0.088, 0.022, 0.16, 1], [1.545, 0.081, 0.019, -0.1, 4]] : [[1.5, 0.1, 0.024, 0.2, 1], [1.532, 0.094, 0.022, -0.16, 4], [1.566, 0.085, 0.018, 0.1, 7]]) {
      const n = R(44), m = R(12), g = { p: [], uv: [], idx: [], cav: [] };
      for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, dr = (i % n) / n * 6.28318, hh = h * (1 + 0.25 * noise3(Math.cos(dr) * 2 + sd, Math.sin(dr) * 2, sd)), ox = Math.sin(a), oz = -Math.cos(a), yy = y + tl * r * ox * 0.6 - 0.016 * sm(0.3, 1, -oz);
        for (let j = 0; j <= m; j++) { const v = j / m * 6.28318, w = 0.0036 * Math.sin(v * 3 + dr * 2 + sd + noise3(dr * 1.5, sd, 0) * 2) * sm(0, 1, 1 + Math.cos(v) * 0.6), q = r + Math.cos(v) * (0.017 + w); g.p.push(ox * q, yy + Math.sin(v) * (hh + w), 0.012 + oz * q * 0.97); g.uv.push(a * r, v * 0.018); g.cav.push(0.85 + w * 85); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const A = i * (m + 1) + j, D = A + m + 1; g.idx.push(A, A + 1, D, A + 1, D + 1, D); }
      M.add(g, sc);
    }
  }
  M.add(loft([[0, 1.49, 0.012, 0.1, 0.09, 0.092, 2], [0, 1.525, 0.01, 0.084, 0.08, 0.082, 2], [0, 1.565, 0.006, 0.072, 0.072, 0.074, 2], [0, 1.625, 0, 0.066, 0.066, 0.072, 2]], R(20), R(8), { disp: (th, t, q) => 0.004 * Math.sin(q[1] * 150 + Math.sin(th * 2) * 1.4) * (1 - t) }), { layer: L.knit, color: C.knit, weights: (x, y) => { const a = sm(1.48, 1.52, y), b = sm(1.55, 1.61, y); return [[B.chest, 1 - a], [B.neck, a * (1 - b)], [B.head, a * b]]; } });
  // head under a tight face covering: brow, sockets, nose with wings, cheekbones, lips, chin, and the cloth pulled between them
  let fcav = []; const bare = type === 'rifleman', skull = lift => (d, o, a, b) => {
    let edge = 1; if (lift) { const s = Math.abs(a > Math.PI ? a - 6.28318 : a), b0 = 2.33 - 0.62 * sm(0.35, 1.5, s) - 0.35 * sm(1.6, 3, s); edge = sm(0, 0.12, b / Math.PI); b = b0 + (Math.PI - b0) * b / Math.PI; }
    const a2 = a - 0.5 * Math.sin(a), sb = Math.sin(b); d.set(Math.sin(a2) * sb, Math.cos(b), -Math.cos(a2) * sb);
    const jaw = sm(0.1, -0.85, d.y), x = 0.077 * (1 - 0.26 * jaw), y = 0.118, zf = 0.097 * (1 - 0.08 * jaw), zb = 0.1 * (1 - 0.32 * jaw), px = d.x * x, ax = Math.abs(px), py = d.y * y, fr = sm(-0.15, -0.5, d.z);
    const G = (x0, y0, sx, sy) => Math.exp(-(((ax - x0) / sx) ** 2) - ((py - y0) / sy) ** 2);
    const nt = sm(0.024, -0.028, py) * sm(-0.045, -0.034, py), nose = (0.006 * G(0, 0.012, 0.01, 0.02) + 0.023 * nt) * Math.exp(-((ax / (0.0085 + 0.006 * nt)) ** 2)) + 0.007 * G(0.0135, -0.031, 0.007, 0.008);
    const form = nose + 0.008 * G(0.026, 0.034, 0.028, 0.009) - 0.012 * G(0.031, 0.011, 0.017, 0.012) + 0.009 * G(0.045, -0.014, 0.018, 0.013) - 0.007 * G(0.042, -0.05, 0.013, 0.02) + 0.008 * G(0, -0.06, 0.024, 0.013) + 0.013 * G(0, -0.095, 0.021, 0.014) + 0.005 * G(0.043, -0.083, 0.014, 0.016);
    const fine = -0.005 * G(0, -0.0605, 0.025, 0.003) - 0.0045 * G(0, -0.0775, 0.02, 0.005) - 0.004 * G(0.022, -0.043, 0.006, 0.013) + 0.0017 * Math.sin((py + ax * 0.75) * 430) * G(0.042, -0.045, 0.02, 0.03) + 0.0014 * Math.sin((py - ax * 0.4) * 380) * G(0, -0.1, 0.05, 0.012);
    o.set(cx + px, cy + py, cz + d.z * (d.z < 0 ? zf : zb) - (form + fine) * fr + jaw * 0.004);
    if (lift) { const f = lift * edge * (1 + 0.5 * noise3(a * 3, b * 9, 2)); o.x += d.x * f; o.y += d.y * f * 0.4; o.z += d.z * f; }
    fcav.push(1 + fr * Math.max(-0.55, Math.min(0.3, fine * 95 + (form - 0.004) * 11)));
  };
  const face = ball(R(64), R(48), skull(0)); face.cav = fcav;
  if (bare) { // weathered skin between the goggles and a neck gaiter pulled up under the lower lip
    const tone = [0.235, 0.146, 0.1], w3 = (c, d, t) => c.map((v, i) => v + (d[i] - v) * t);
    M.add(face, { layer: L.skin, color: tone, ...hb, ao: 0.62, vary: 0.05, shade: (x, y, z) => { const ax = Math.abs(x), py = y - cy, g = (x0, y0, sx, sy) => Math.exp(-(((ax - x0) / sx) ** 2) - ((py - y0) / sy) ** 2); let c = w3(tone, [0.255, 0.12, 0.08], 0.45 * Math.min(1, g(0, -0.03, 0.017, 0.016) + g(0.044, -0.02, 0.018, 0.016)));
      c = w3(c, [0.1, 0.074, 0.06], 0.62 * sm(-0.036, -0.05, py) * sm(0.075, 0.05, ax + (py + 0.05) * 0.35) * (0.8 + 0.4 * noise3(x * 160, y * 160, z * 160))); return z < -0.05 ? w3(c, [0.2, 0.082, 0.066], 0.9 * Math.min(1, g(0, -0.066, 0.021, 0.0055))) : c; } });
    fcav = []; const wrap = ball(R(56), R(18), skull(0.0055)); wrap.cav = fcav; M.add(wrap, { layer: L.knit, color: C.knit, ...hb, ao: 0.4 });
  } else M.add(face, { layer: L.knit, color: C.knit, ...hb });
  if (!heavy) {
    // eyewear
    const arc = (y, h, r, t, o, a = 1.12, n = 16) => M.add(rbox(2 * a, h, t, Math.min(t, h) * 0.35, { nx: R(n), ny: 2, deform: q => { const th = q[0], rr = r - q[2], ry = q[1], drop = sm(0.28, 0, Math.abs(th)) * sm(0, -h / 2, ry) * h * 0.34; q[0] = Math.sin(th) * rr * 0.86; q[1] = y + ry * (1 - 0.18 * (th / a) ** 2) + drop; q[2] = -0.0 - Math.cos(th) * rr * 1.06; } }), { ...hb, fixUv: true, ...o });
    if (!rush) { arc(1.708, 0.074, 0.104, 0.034, { ...hard, color: [0.105, 0.086, 0.06], rough: 1.2 }); arc(1.709, 0.056, 0.1235, 0.008, { layer: L.hard, color: [0.24, 0.152, 0.078], rough: 0.13, metal: 0.9, vary: 0, ao: 1 }, 0.98, 28); M.add(loft([[0, 1.693, -0.004, 0.107, 0.1, 0.118, 2.1], [0, 1.722, -0.004, 0.11, 0.104, 0.121, 2.1]], R(24), 1, { thick: 0.004 }), { ...gear, color: [0.05, 0.05, 0.045], ...hb }); }
    else { arc(1.706, 0.044, 0.107, 0.006, { layer: L.hard, color: [0.1, 0.13, 0.17], rough: 0.13, metal: 0.85, vary: 0, ao: 1 }, 1.05); arc(1.73, 0.007, 0.109, 0.009, { ...hard }, 1.15); }
  }
  // helmet shell, or a hood on the light type
  const hx = 0.124 + (heavy ? 0.014 : rush ? -0.004 : 0), hy = 0.132 + (heavy ? 0.012 : 0), hz = 0.146 + (heavy ? 0.012 : rush ? -0.004 : 0), hc = 1.712;
  const rim = a => { const f = Math.cos(a), s = Math.abs(Math.sin(a)); return heavy ? (f > 0 ? 1.16 + 0.46 * sm(0.93, 0.995, s) : 1.62 + 0.3 * -f) : f > 0 ? 1.45 + 0.13 * s : rush ? 1.58 + 0.12 * s + 0.24 * -f : 1.58 + 0.26 * s ** 3 + 0.3 * -f; };
  const shell = (off, o, u = 1) => M.add(ball(R(40), R(14), (d, q, a, b) => { const t = b / 1.6 * rim(a) * u, y = Math.cos(t), r = Math.sin(t), wr = (o.wr ?? 0) * (noise3(d.x * 5, t * 6, d.z * 5) + 0.6 * noise3(d.x * 11, t * 11, d.z * 11)), fl = (off + 0.006 * sm(0.86, 1, b / 1.6)) + wr; q.set(Math.sin(a) * r * (hx + fl), hc + y * (hy + fl), 0.006 - Math.cos(a) * r * (hz + fl)); }, 0, 1.6), { ...hb, centre: [0, hc, 0], ...o });
  if (rush) {
    const lip = a => { const s = Math.abs(a > Math.PI ? a - 6.28318 : a); return 1.22 + 1.42 * sm(0.62, 1.02, s); };
    const hood = (off, nv, t0, o) => { const cv = [], g = ball(R(56), R(nv), (d, q, a, b) => { const f = b / 1.6, t = lip(a) * (t0 + (1 - t0) * f), y = Math.cos(t), r = Math.sin(t), fr = Math.max(0, Math.cos(a)), bk = Math.max(0, -Math.cos(a)), fl = sm(1.95, 2.6, t), sd = Math.sin(a);
        const w = noise3(sd * 3, t * 3.2, Math.cos(a) * 3), cr = Math.max(-0.4, 1 - Math.abs(w) * 3.2), e = 0.006 * cr * sm(0.1, 0.9, t) + 0.003 * Math.sin(t * 13 + bk * 5) * bk * sm(1.2, 2, t); cv.push(1 + Math.max(-0.4, Math.min(0.2, e * 60)));
        q.set(sd * (r * (0.108 + off + e) + fl * 0.045), 1.7 + y * (0.128 + off + e) - fl * 0.012, 0.012 - Math.cos(a) * (r * ((fr > 0 ? 0.118 : 0.132) + off + e) + fl * (fr ? 0.02 : 0.03)) - 0.02 * fr * fr * sm(0.7, 1.22, t) + bk * 0.02 * sm(0.9, 1.6, t) * (1 - fl)); }, 0, 1.6); g.cav = cv; return M.add(g, { ...cloth, color: C.hel, ...hb, centre: [0, 1.7, 0.01], weights: (x, y) => { const k = sm(1.6, 1.55, y) * 0.75; return [[B.head, 1 - k], [B.chest, k]]; }, ...o }); };
    hood(0, 34, 0, {});
    { const pts = [], n = R(30); for (let i = 0; i <= n; i++) { const a = (i / n * 2 - 1) * 1.02, t = lip(a), fr = Math.cos(a), r = Math.sin(t); pts.push([Math.sin(a) * (r * 0.11 + sm(1.95, 2.6, t) * 0.045), 1.7 + Math.cos(t) * 0.13 - sm(1.95, 2.6, t) * 0.012, 0.012 - fr * (r * 0.12 + sm(1.95, 2.6, t) * 0.02) - 0.02 * fr * fr * sm(0.7, 1.22, t)]); } M.add(tube(pts, 0.008, 8, n * 2, true), { ...cloth, color: C.hel.map(v => v * 1.35), ...hb }); }
    // half-face respirator
    const rb = { ...hard, color: [0.075, 0.075, 0.08], rough: 1.35, ...hb };
    M.add(ball(R(26), R(18), (d, o) => { const n = 0.012 * Math.exp(-((d.x / 0.35) ** 2)) * sm(-0.5, 0.75, d.y); o.set(d.x * 0.047 * (1 - 0.35 * sm(0.1, 1, d.y)), 1.638 + d.y * 0.046, -0.088 + d.z * 0.046 - (d.z < 0 ? n : 0)); }), rb);
    M.add(turned([[-0.022, 0.001], [-0.022, 0.013], [-0.018, 0.017], [0.012, 0.019]], R(16)), { ...rb, color: [0.035, 0.035, 0.036], m: mat(0, 1.622, -0.128, -0.25) });
    if (hi) for (let i = -1; i < 2; i++) M.add(rbox(0.02, 0.0025, 0.003, 0.001, { plain: true }), { ...rb, color: [0.14, 0.14, 0.14], m: mat(0, 1.622 + i * 0.006, -0.1505, -0.25) });
    for (const S of [-1, 1]) { M.add(turned([[-0.03, 0.001], [-0.03, 0.024], [-0.026, 0.0285], [-0.008, 0.0285], [-0.007, 0.0265], [-0.004, 0.0265], [-0.003, 0.0285], [0.008, 0.026], [0.02, 0.015]], R(20)), { ...rb, color: [0.21, 0.2, 0.17], m: mat(S * 0.057, 1.621, -0.112, -0.2, S * -0.85) }); if (hi) M.add(turned([[-0.0312, 0.001], [-0.0312, 0.017], [-0.029, 0.017]], 16), { ...rb, color: [0.05, 0.05, 0.05], m: mat(S * 0.057, 1.621, -0.112, -0.2, S * -0.85) }); M.add(strap([[S * 0.04, 1.65, -0.115], [S * 0.075, 1.66, -0.06], [S * 0.09, 1.67, -0.005]], (f, q) => [q.x, 0, q.z], 0.014, 0.003, 6), { ...gear, color: C.gear2, ...hb }); }
  } else shell(0, { ...cloth, color: C.hel, wr: 0.0035 });
  if (heavy) for (const S of [-1, 1]) M.add(strap([0.35, 0.6, 0.85, 1.1].map(t => [S * 0.05, hc + Math.cos(t) * (hy + 0.007), 0.006 - Math.sin(t) * (hz + 0.007) * 0.94]), (f, q) => [q.x, q.y - hc, q.z], 0.016, 0.004, 8), { ...hard, color: C.mark, rough: 1.3, ...hb });
  // rolled edge and inner liner
  if (!heavy && !rush) { const pts = [], n = R(36); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, t = rim(a); pts.push([Math.sin(a) * Math.sin(t) * (hx + 0.003), hc + Math.cos(t) * hy, 0.006 - Math.cos(a) * Math.sin(t) * (hz + 0.003)]); } M.add(tube(pts, 0.0055, 5, n, false), { ...hard, color: [0.06, 0.056, 0.045], ...hb }); }
  if (!rush) M.add(ball(R(24), 6, (d, q, a, b) => { const t = b / 1.6 * rim(a); q.set(Math.sin(a) * Math.sin(t) * (hx - 0.007), hc + Math.cos(t) * (hy - 0.012), 0.006 - Math.cos(a) * Math.sin(t) * (hz - 0.007)); }, 1.25, 1.6), { ...gear, color: [0.03, 0.03, 0.03], ...hb, centre: [0, 1.9, 0] });
  // front mount, side rails, rear pouch, blank loop panels
  if (type === 'rifleman') { box(0.044, 0.05, 0.012, 0.004, 0, hc + 0.064, -hz * 0.9 + 0.004, { ...hard, rx: -0.5, color: GUN, metal: 0.4 }); if (hi) { box(0.026, 0.026, 0.016, 0.003, 0, hc + 0.06, -hz * 0.9 - 0.004, { ...hard, rx: -0.5 }); } }
  for (const S of [-1, 1]) if (!heavy) {
    if (!rush) M.add(rbox(0.01, 0.024, 0.13, 0.004, { nz: R(6), deform: o => { o[0] -= S * o[2] * o[2] * 3.4; o[1] += -0.25 * o[2] * o[2] * 10; } }), { ...hard, ...hb, m: mat(S * (hx + 0.006), hc + 0.012, 0.012) });
    // ear defenders
    M.add(ball(R(14), R(8), (d, o) => o.set(S * (rush ? 0.112 : 0.093) + d.x * 0.026, 1.672 + d.y * 0.044, 0.008 + d.z * 0.034)), { ...hard, color: rush ? [0.07, 0.07, 0.062] : [0.075, 0.07, 0.05], ...hb }); M.add(rbox(0.018, 0.066, 0.05, 0.007), { ...hard, color: [0.03, 0.03, 0.03], ...hb, m: mat(S * (rush ? 0.1 : 0.079), 1.67, 0.008) });
    if (hi && !rush) M.add(strap([[S * 0.098, 1.705, -0.05], [S * 0.083, 1.655, -0.052], [S * 0.056, 1.6, -0.07], [0, 1.581, -0.083]], (f, q) => [q.x, -0.02, q.z * 0.4], 0.016, 0.003, 8), { ...gear, color: C.gear2, ...hb });
  }
  if (type === 'rifleman') { M.add(tube([[-0.1, 1.655, -0.01], [-0.097, 1.63, -0.05], [-0.06, 1.622, -0.098], [-0.028, 1.625, -0.116]], 0.0032, 5, 8), { ...hard, ...hb }); box(0.026, 0.014, 0.014, 0.005, -0.024, 1.625, -0.117, { ...hard }); box(0.075, 0.05, 0.03, 0.008, 0, hc + 0.0, hz + 0.018, { ...gear, color: C.gear2, rx: 0.12 }); }
  if (hi && !rush) { M.add(rbox(0.075, 0.075, 0.003, 0.001, { nx: 3, ny: 3, deform: o => { const x = o[0], y = o[1]; o[2] = -Math.sqrt(Math.max(0, 1 - (x / hx) ** 2 - (y / hz) ** 2)) * (hy + 0.0035) + o[2]; } }), { ...gear, color: C.gear2, ...hb, m: mat(0, hc, 0.006, -Math.PI / 2 + 0.55) }); }
  if (heavy) { // sealed face: dark visor with a frame, jaw guard, hinges
    const vis = (y0, y1, r0, r1, t, o, a, n = 18) => M.add(rbox(2 * a, 1, t, t * 0.35, { nx: R(n), ny: 5, deform: q => { const th = q[0], f = q[1] + 0.5, r = r0 + (r1 - r0) * f - q[2]; q[0] = Math.sin(th) * r * 0.92; q[1] = y0 + (y1 - y0) * f - 0.012 * (1 - Math.cos(th)); q[2] = -0.004 - Math.cos(th) * r * 1.06; } }), { ...hb, fixUv: true, ...o });
    vis(1.628, 1.765, 0.139, 0.146, 0.007, { layer: L.hard, color: [0.07, 0.078, 0.09], rough: 0.15, metal: 0.8, vary: 0, ao: 1 }, 1.2);
    vis(1.755, 1.778, 0.148, 0.151, 0.012, { ...hard }, 1.32); vis(1.62, 1.64, 0.144, 0.145, 0.012, { ...hard }, 1.3);
    vis(1.558, 1.632, 0.118, 0.142, 0.018, { ...hard, color: C.hel, rough: 1.1 }, 1.45); if (hi) for (const i of [-2, -1, 0, 1, 2]) { const th = i * 0.17; box(0.012, 0.03, 0.006, 0.002, Math.sin(th) * 0.13, 1.595, -0.004 - Math.cos(th) * 0.147, { ...hard, color: [0.015, 0.015, 0.015], ry: -th }); }
    for (const S of [-1, 1]) { M.add(turned([[-0.016, 0.001], [-0.016, 0.02], [-0.012, 0.024], [0.01, 0.026], [0.01, 0.001]], R(14)), { ...hard, color: GUN, ...hb, m: mat(S * 0.147, 1.735, -0.012, 0, S * -Math.PI / 2) }); M.add(rbox(0.036, 0.15, 0.15, 0.014, { ny: 3, nz: 4, puff: 0.004, deform: o => { o[0] -= S * o[2] * o[2] * 3; } }), { ...hard, color: C.hel, rough: 1.1, ...hb, m: mat(S * 0.121, 1.665, -0.005) }); }
  }
}
// A gloved finger: three straight segments with rounded joints, a crease and a slight swelling at each joint, dark grip leather at the tip
function finger(K, P, D, T, r, nu, nv, f = 0.011) {
  const v = [K, P, D, T].map(a => v3(...a)), pts = [], rs = [], cv = [], add = (q, rad, c) => { pts.push(q.toArray()); rs.push(rad); cv.push(c); }, on = (i, u) => v[i].clone().lerp(v[i + 1], u), l = [0, 1, 2].map(i => v[i].distanceTo(v[i + 1]));
  add(v[0].clone(), r * 1.03, 0.9); add(on(0, 0.3), r, 1); add(on(0, 0.62), r * 0.965, 1);
  for (const i of [1, 2]) { const a = on(i - 1, 1 - f / l[i - 1]), b = on(i, f / l[i]), m = a.clone().add(b).multiplyScalar(0.25).addScaledVector(v[i], 0.5), k = r * (i === 1 ? 0.96 : 0.86); add(a, k * 1.03, 0.86); add(a.clone().lerp(m, 0.55), k * 0.97, 0.62); add(m, k * 1.07, 1.05); add(b.clone().lerp(m, 0.55), k * 0.95, 0.62); add(b, k * 0.97, 0.88); if (i === 1) add(on(1, 0.52), r * 0.9, 1); }
  add(on(2, 0.5), r * 0.835, 0.66); add(on(2, 0.56), r * 0.86, 0.5); add(on(2, 0.86), r * 0.75, 0.52); add(on(2, 1), r * 0.58, 0.52);
  const g = tube(pts, rs, nu, nv), W = nu + 1, n = g.p.length / 3; g.cav = []; for (let i = 0; i < n; i++) { const j = Math.min(nv, Math.max(0, (i / W | 0) - 1)) / nv * (cv.length - 1), a = Math.floor(j); g.cav.push(i >= (nv + 3) * W ? 0.6 : cv[a] + ((cv[a + 1] ?? cv[a]) - cv[a]) * (j - a)); }
  return g;
}
function hands(M, wp, C, R, hi) {
  const gl = { layer: L.glove, color: C.glove }, n = hi ? 14 : 5, s = hi ? 42 : 8, G = hi ? 28 : 9, H = hi ? 20 : 6, heavy = wp.mag > 50, kn = { layer: L.hard, color: [0.05, 0.05, 0.05] };
  // right hand on the grip
  let b = { ...gl, bone: B.haR };
  M.add(loft([[0.022, -0.088, 0.122, 0.028, 0.03, 0.026, 2.2], [0.023, -0.076, 0.1, 0.027, 0.034, 0.03, 2.3], [0.026, -0.062, 0.074, 0.02, 0.043, 0.038, 2.5], [0.03, -0.052, 0.045, 0.0165, 0.045, 0.042, 2.6], [0.031, -0.05, 0.022, 0.014, 0.042, 0.04, 2.6], [0.03, -0.05, 0.01, 0.01, 0.034, 0.034, 2.4]], G, H, { front: [0, 1, 0], cap0: true, cap1: true }), b);
  for (let i = 0; i < 3; i++) { const y = -0.04 - i * 0.021, z = i * 0.005; M.add(finger([0.031, y, 0.03 + z], [0.0325, y - 0.001, -0.021 + z], [-0.013, y - 0.002, -0.0285 + z], [-0.0225, y, 0.004 + z], [0.0108, 0.0105, 0.0095][i], n, s), b); if (hi) { M.add(rbox(0.009, 0.0165, 0.018, 0.0035, { puff: 0.0015 }), { ...kn, bone: B.haR, m: mat(0.0415, y + 0.001, 0.02 + z) }); M.add(rbox(0.005, 0.0125, 0.017, 0.002), { ...kn, bone: B.haR, m: mat(0.0425, y + 0.001, -0.003 + z) }); } }
  M.add(finger([0.03, -0.019, 0.03], [0.0335, -0.012, -0.01], [0.0265, -0.0135, -0.034], [0.009, -0.018, -0.046], 0.0104, n, s, 0.008), b); if (hi) M.add(rbox(0.01, 0.015, 0.02, 0.004), { ...kn, bone: B.haR, m: mat(0.041, -0.017, 0.014) });
  M.add(finger([0.022, -0.045, 0.084], [-0.004, -0.007, 0.06], [-0.0255, -0.004, 0.028], [-0.0255, -0.011, -0.006], 0.0148, n, s), b);
  M.add(ball(hi ? 22 : 7, hi ? 14 : 8, (d, o) => o.set(0.022 + d.x * 0.031, -0.086 + d.y * 0.031, 0.118 + d.z * 0.034)), b);
  // left hand under the forend. Origin on the bore axis.
  b = { ...gl, bone: B.haL, }; const y0 = wp.bore, z0 = wp.support, T = a => a.map(p => [p[0], p[1] + y0, p[2] + z0, ...p.slice(3)]);
  M.add(loft(T([[-0.053, -0.07, 0.096, 0.028, 0.026, 0.028, 2.2], [-0.05, -0.063, 0.078, 0.032, 0.025, 0.027, 2.3], [-0.042, -0.053, 0.05, 0.041, 0.02, 0.022, 2.5], [-0.034, -0.047, 0.022, 0.044, 0.016, 0.018, 2.6], [-0.026, -0.045, -0.006, 0.043, 0.014, 0.015, 2.6], [-0.02, -0.044, -0.022, 0.038, 0.01, 0.011, 2.4]]), G, H, { front: [0.5, 0.85, 0], cap0: true, cap1: true }), b);
  for (let i = 0; i < 4; i++) { const z = 0.028 - i * 0.0215, l = i === 3 || i === 0 ? 0.92 : 1; M.add(finger(...T([[-0.028, -0.048, z], [0.017 * l, heavy ? -0.054 : -0.046, z - 0.006], [heavy ? 0.041 : 0.0365, -0.012 * l, z - 0.01], [heavy ? 0.035 : 0.0315, 0.017 * l, z - 0.009]]), [0.0104, 0.0108, 0.0106, 0.0093][i], n, s), b); if (hi) { M.add(rbox(0.018, 0.009, 0.0165, 0.0035, { puff: 0.0015 }), { ...kn, bone: B.haL, m: mat(-0.018, -0.0595 + y0, z - 0.002 + z0) }); M.add(rbox(0.016, 0.005, 0.0125, 0.002), { ...kn, bone: B.haL, m: mat(0.003, -0.0592 + y0 - (heavy ? 0.003 : 0), z - 0.004 + z0) }); } }
  M.add(finger(...T([[-0.05, -0.054, 0.056], [-0.0475, -0.02, 0.024], [-0.0375, 0.004, 0.002], [-0.031, 0.021, -0.016]]), 0.0145, n, s, 0.009), b);
  M.add(ball(hi ? 22 : 7, hi ? 14 : 8, (d, o) => o.set(WRIST.L.x + d.x * 0.031, WRIST.L.y + y0 + d.y * 0.029, WRIST.L.z + z0 + d.z * 0.034)), b);
}
function weapon(M, type, hi, wp, C, R) {
  const w = { layer: L.hard, color: GUN, metal: 0.55, rough: 0.85, bone: B.wpn, vary: 0.08 }, pl = { ...w, color: type === 'rifleman' ? [0.13, 0.105, 0.072] : POLY, metal: 0, rough: 1.05 }, st = { ...w, color: STEEL, metal: 0.9, rough: 0.75 };
  const box = (a, b, c, r, x, y, z, o = w, sub) => M.add(rbox(a, b, c, r, sub || {}), { m: mat(x, y, z, o.rx, o.ry, o.rz), ...o }), det = (...a) => { if (hi) box(...a); }, turn = (p, n, x, y, o = w) => M.add(turned(p, R(n)), { ...o, m: mat(x, y, 0) });
  const heavy = type === 'heavy', rush = type === 'rusher', by = wp.bore, y1 = by + 0.026;
  // grip and trigger guard
  M.add(rbox(0.029, 0.112, 0.043, 0.01, { ny: 4, nz: 2, deform: o => { o[2] -= o[1] * 0.36; o[2] *= 1 - 0.2 * sm(0.02, 0.05, o[1]); } }), { ...pl, color: POLY, m: mat(0, -0.055, 0.02) });
  M.add(strap([[0, -0.018, 0.0], [0, -0.034, -0.018], [0, -0.036, -0.045], [0, -0.014, -0.066]], (f, q) => [0, q.y - 0.02, 0.001], 0.013, 0.004, 8), w); det(0.006, 0.026, 0.006, 0.002, 0, -0.02, -0.03, { ...w, rx: 0.25 });
  const rail = (z0, z1, y) => { box(0.021, 0.006, z0 - z1, 0.0015, 0, y, (z0 + z1) / 2, w, hi ? {} : { plain: true }); if (hi) for (let z = z0 - 0.006; z > z1; z -= 0.0102) box(0.0212, 0.0045, 0.0052, 0.001, 0, y + 0.005, z, w, { plain: true }); };
  const optic = (z, y) => { box(0.03, 0.02, 0.05, 0.004, 0, y - 0.02, z); M.add(rbox(0.038, 0.042, 0.056, 0.008, { nz: 2 }), { ...w, metal: 0.3, m: mat(0, y + 0.006, z) }); M.add(turned([[z - 0.031, 0.0135], [z - 0.0285, 0.0135], [z - 0.0285, 0.001]], 14), { layer: L.hard, color: [0.05, 0.015, 0.012], metal: 0.8, rough: 0.12, bone: B.wpn, m: mat(0, y + 0.007, 0) }); M.add(turned([[z + 0.0285, 0.001], [z + 0.0285, 0.0135], [z + 0.031, 0.0135]], 14), { layer: L.hard, color: [0.02, 0.02, 0.03], metal: 0.6, rough: 0.12, bone: B.wpn, m: mat(0, y + 0.007, 0) }); if (hi) turn([[z - 0.01, 0.001], [z - 0.01, 0.007], [z + 0.008, 0.007], [z + 0.008, 0.001]], 8, 0.021, y + 0.02); };
  const slots = (z0, z1, r) => { if (hi) for (let z = z0; z > z1; z -= 0.034) for (const S of [-1, 1]) for (const y of [-0.012, 0.011]) box(0.003, 0.007, 0.022, 0.0014, S * r, by + y, z, { ...w, color: [0.008, 0.008, 0.008], metal: 0 }, { plain: true }); };
  const mg = { ...w, bone: B.mag, metal: 0, color: POLY, rough: 0.95 };
  if (!heavy) {
    const f = rush ? -0.115 : -0.158;
    box(0.032, 0.046, 0.043 - f, 0.006, 0, 0.004, (0.043 + f) / 2, w, { nz: 2 }); M.add(rbox(0.034, 0.043, 0.047 - f, 0.009), { ...w, m: mat(0, by + 0.003, (0.047 + f) / 2) });
    box(0.034, 0.05, 0.068, 0.006, 0, -0.012, f + 0.037); det(0.004, 0.017, 0.055, 0.0015, 0.0165, by + 0.001, -0.045, { ...st, rough: 0.6 }); det(0.007, 0.012, 0.014, 0.002, 0.019, by - 0.002, -0.01); det(0.036, 0.007, 0.02, 0.002, 0, by + 0.022, 0.048); det(0.038, 0.008, 0.008, 0.002, 0, 0.0, -0.002, st);
    const h1 = rush ? -0.262 : -0.43, r = 0.0235; M.add(turned([[f - 0.001, 0.02], [f - 0.002, r + 0.001], [f - 0.012, r + 0.001], [f - 0.013, r], [h1 + 0.003, r], [h1, r - 0.002], [h1, 0.012]], R(10)), { ...pl, m: mat(0, by) }); slots(f - 0.035, h1 + 0.015, r);
    rail(0.04, h1 + 0.004, y1); optic(-0.05, by + 0.062);
    turn([[h1 + 0.01, 0.0095], [wp.muzzle + 0.07, 0.0085], [wp.muzzle + 0.05, 0.0085], [wp.muzzle + 0.048, 0.0125], [wp.muzzle + 0.002, 0.0125], [wp.muzzle, 0.011], [wp.muzzle, 0.006], [wp.muzzle + 0.02, 0.005]], 12, 0, by, st);
    if (hi) { for (const S of [-1, 1]) for (const z of [0.012, 0.026]) box(0.004, 0.006, 0.009, 0.001, S * 0.0115, by, wp.muzzle + z, { ...w, color: [0.006, 0.006, 0.006] }, { plain: true }); box(0.012, 0.03, 0.01, 0.002, 0, by + 0.045, h1 + 0.03); box(0.022, 0.028, 0.055, 0.005, 0.0, by + 0.002, h1 + 0.05, { ...w, rx: 0 }); M.add(turned([[h1 - 0.012, 0.001], [h1 - 0.012, 0.0125], [h1 + 0.05, 0.0125], [h1 + 0.05, 0.001]], 10), { ...w, m: mat(0.034, by, 0) }); }
    // stock
    turn([[0.044, 0.0165], [0.19, 0.0155], [0.19, 0.001]], 12, 0, by - 0.006); M.add(rbox(0.034, 0.1, rush ? 0.05 : 0.115, 0.01, { ny: 3, nz: 3, deform: o => { if (o[1] < 0 && o[2] < 0) o[1] *= 1 + o[2] * 7; } }), { ...pl, m: mat(0, by - 0.034, rush ? 0.19 : 0.172) }); box(0.036, 0.12, 0.018, 0.006, 0, by - 0.034, wp.butt - 0.008, { ...pl, color: [0.025, 0.025, 0.025] }, { ny: 2 }); if (rush) for (const S of [-1, 1]) turn([[0.04, 0.004], [0.18, 0.004]], 6, S * 0.017, by - 0.02, st);
    if (!rush) { M.add(rbox(0.024, 0.165, 0.06, 0.006, { ny: 6, deform: o => { const t = (0.0825 - o[1]) / 0.165; o[2] -= t * t * 0.05; o[2] *= 1; } }), { ...mg, m: mat(0, -0.108, -0.115, 0.08) }); for (const S of [-1, 1]) if (hi) for (const z of [-0.014, 0.012]) M.add(rbox(0.003, 0.12, 0.005, 0.001, { ny: 6, deform: o => { const t = (0.075 - o[1]) / 0.165; o[2] -= t * t * 0.05; } }), { ...mg, m: mat(S * 0.0125, -0.115, -0.115 + z, 0.08) }); box(0.028, 0.012, 0.066, 0.003, 0, -0.188, -0.166, { ...mg, rx: 0.52 }); }
    else { box(0.022, 0.19, 0.034, 0.005, 0, -0.11, -0.078, { ...mg, rx: 0.05 }, { ny: 2 }); box(0.026, 0.012, 0.04, 0.003, 0, -0.205, -0.083, { ...mg, rx: 0.05 }); }
  } else {
    box(0.046, 0.074, 0.26, 0.007, 0, 0.022, -0.075, w, { nz: 2 }); box(0.05, 0.03, 0.17, 0.007, 0, by + 0.028, -0.09); det(0.008, 0.02, 0.1, 0.002, 0.026, by, -0.08, { ...st }); det(0.02, 0.012, 0.03, 0.003, 0.034, by - 0.012, -0.02, st);
    turn([[-0.2, 0.02], [-0.202, 0.029], [-0.4, 0.027], [-0.404, 0.014]], 12, 0, by, pl); slots(-0.23, -0.385, 0.0275);
    turn([[-0.4, 0.02], [-0.402, 0.0235], [-0.7, 0.0225], [-0.702, 0.012], [-0.76, 0.0115], [-0.765, 0.0165], [wp.muzzle + 0.002, 0.017], [wp.muzzle, 0.014], [wp.muzzle, 0.006], [wp.muzzle + 0.02, 0.005]], 12, 0, by, st); if (hi) for (let i = 0; i < 5; i++) for (const S of [-1, 1]) box(0.004, 0.012, 0.007, 0.001, S * 0.0155, by, wp.muzzle + 0.012 + i * 0.013, { ...w, color: [0.006, 0.006, 0.006] }, { plain: true });
    turn([[-0.3, 0.009], [-0.52, 0.009], [-0.525, 0.012], [-0.56, 0.012], [-0.56, 0.002]], 10, 0, by - 0.034);
    for (const S of [-1, 1]) { turn([[-0.34, 0.0055], [-0.6, 0.0055]], 6, S * 0.022, by - 0.05, st); box(0.014, 0.012, 0.035, 0.004, S * 0.022, by - 0.05, -0.33); } // folded bipod
    M.add(tube([[0.004, by + 0.02, -0.225], [0.006, by + 0.07, -0.235], [0.006, by + 0.078, -0.29], [0.006, by + 0.078, -0.34]], 0.0095, 8, 8), { ...pl, color: POLY });
    rail(0.03, -0.17, by + 0.046); optic(-0.07, by + 0.08); box(0.006, 0.05, 0.008, 0.002, 0, by + 0.035, -0.69); if (hi) for (let i = 0; i < 9; i++) for (const S of [-1, 1]) for (const y of [-0.011, 0.011]) box(0.003, 0.008, 0.018, 0.0014, S * 0.0205, by + y, -0.425 - i * 0.03, { ...w, color: [0.006, 0.006, 0.006], metal: 0 }, { plain: true });
    M.add(rbox(0.045, 0.12, 0.2, 0.012, { nz: 4, ny: 2, deform: o => { if (o[1] < 0) o[1] *= 1 + (o[2] - 0.1) * 2.2; } }), { ...pl, m: mat(0, by - 0.035, 0.15) }); box(0.046, 0.13, 0.02, 0.006, 0, by - 0.038, wp.butt - 0.004, { ...pl, color: [0.025, 0.025, 0.025] });
    M.add(rbox(0.17, 0.16, 0.12, 0.014, { nx: 2, ny: 2, puff: 0.005 }), { ...mg, layer: L.nylon, color: C.gear, m: mat(-0.05, -0.09, -0.125) }); if (hi) { box(0.172, 0.006, 0.122, 0.002, -0.05, -0.045, -0.125, { ...mg, color: [0.03, 0.03, 0.03] }); for (let i = 0; i < 6; i++) M.add(turned([[-0.03, 0.0015], [-0.012, 0.0055], [0.024, 0.0062], [0.026, 0.001]], 7), { ...st, color: [0.45, 0.3, 0.12], bone: B.mag, m: mat(-0.028 - i * 0.0125, 0.034 - i * i * 0.0025, -0.1) }); }
  }
  // sling hanging from the stock to the forend
  if (hi) M.add(strap([[0, by - 0.05, 0.19], [0.022, by - 0.055, 0.165], [0.034, -0.05, 0.1], [0.045, -0.13, -0.05], [0.036, -0.07, -0.19], [0.026, by - 0.01, wp.support - 0.02]], () => [1, 0, 0.15], 0.024, 0.003, 14), { layer: L.nylon, color: C.gear2, bone: B.wpn });
}
