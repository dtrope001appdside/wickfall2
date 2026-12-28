// Gloved hands: a signed-distance hand meshed with surface nets, skinned to 15 finger joints, with a grasp solver
// that closes each finger until it touches the thing being held.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// Right hand, palm down (-y), fingers towards -z, thumb at -x, wrist at the origin. Metres, including the glove.
const F = [ // base, spread, rest flex, lengths, radii
  { b: [-0.0305, 0.002, -0.094], s: 0.07, l: [0.046, 0.029, 0.021], r: [0.0106, 0.0093, 0.0086, 0.0077] },
  { b: [-0.0085, 0.005, -0.099], s: 0.012, l: [0.050, 0.033, 0.022], r: [0.0108, 0.0095, 0.0088, 0.0079] },
  { b: [0.0135, 0.002, -0.095], s: -0.05, l: [0.047, 0.031, 0.022], r: [0.0105, 0.0091, 0.0084, 0.0076] },
  { b: [0.0335, -0.004, -0.086], s: -0.13, l: [0.037, 0.024, 0.020], r: [0.0095, 0.0082, 0.0076, 0.0070] }
];
const REST = [0.3, 0.42, 0.3], TB = [-0.021, -0.010, -0.026], TL = [0.043, 0.035, 0.026], TR = [0.0160, 0.0120, 0.0106, 0.0088], TREST = [-0.42, 0.72, 0, 0.22, 0.22];
export const NB = 16;

function makeSkeleton(sign) { // sign -1 gives the left hand
  const bones = Array.from({ length: NB }, () => new THREE.Bone());
  F.forEach((f, i) => { const k = 1 + i * 3; bones[0].add(bones[k]); bones[k].add(bones[k + 1]); bones[k + 1].add(bones[k + 2]); bones[k].position.set(f.b[0] * sign, f.b[1], f.b[2]); bones[k + 1].position.z = -f.l[0]; bones[k + 2].position.z = -f.l[1]; });
  bones[0].add(bones[13]); bones[13].add(bones[14]); bones[14].add(bones[15]); bones[13].position.set(TB[0] * sign, TB[1], TB[2]); bones[14].position.z = -TL[0]; bones[15].position.z = -TL[1];
  return bones;
}
// pose: 4 fingers x [spread, mcp, pip, dip] + thumb [rx, ry, rz, mcp, ip]
export const restPose = () => { const p = new Float32Array(21); F.forEach((f, i) => { p[i * 4] = 0; p[i * 4 + 1] = REST[0]; p[i * 4 + 2] = REST[1]; p[i * 4 + 3] = REST[2]; }); p.set(TREST, 16); return p; };
export function applyPose(bones, p, sign) {
  for (let i = 0; i < 4; i++) { const k = 1 + i * 3, a = i * 4; bones[k].rotation.set(-p[a + 1], (F[i].s + p[a]) * sign, 0, 'YXZ'); bones[k + 1].rotation.x = -p[a + 2]; bones[k + 2].rotation.x = -p[a + 3]; }
  bones[13].rotation.set(p[16], p[17] * sign, p[18] * sign, 'YXZ'); bones[14].rotation.set(-p[19] * 0.35, -p[19] * sign, 0, 'YXZ'); bones[15].rotation.set(-p[20] * 0.35, -p[20] * sign, 0, 'YXZ');
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function cap(x, y, z, a, b, ra, rb) { // tapered capsule
  const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, px = x - a.x, py = y - a.y, pz = z - a.z, h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  const qx = px - bx * h, qy = py - by * h, qz = pz - bz * h; capH = h; return Math.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * h);
}
let capH = 0;
const TIP = new THREE.Vector3();
const jointsOf = bones => { // world points per chain, plus the finger's "up"
  bones[0].updateMatrixWorld(true); const c = [];
  for (let i = 0; i < 5; i++) { const k = 1 + i * 3, l = i < 4 ? F[i].l : TL, P = [0, 1, 2].map(j => V().setFromMatrixPosition(bones[k + j].matrixWorld)); P.push(TIP.set(0, 0, -l[2] + (i < 4 ? F[i].r[3] : TR[3]) * 0.55).applyMatrix4(bones[k + 2].matrixWorld).clone()); c.push({ P, up: [0, 1, 2].map(j => V(bones[k + j].matrixWorld.elements[4], bones[k + j].matrixWorld.elements[5], bones[k + j].matrixWorld.elements[6])), r: i < 4 ? F[i].r : TR }); }
  return c;
};

let proto = null;
function buildProto() {
  const bones = makeSkeleton(1); applyPose(bones, restPose(), 1); const C = jointsOf(bones), W = V(0, 0, 0.0);
  // metacarpals and pads of the palm
  const mc = F.map((f, i) => [V(-0.017 + i * 0.0105, 0.001, -0.012), V(f.b[0], f.b[1] - 0.0012, f.b[2] + 0.002), 0.0165 - i * 0.0006, 0.0132 - i * 0.0004]);
  const then = [V(-0.013, -0.008, -0.016), C[4].P[1], 0.0165, 0.0142], hyp = [V(0.019, -0.008, -0.018), V(0.030, -0.009, -0.066), 0.0142, 0.0125], web = [V(-0.018, -0.004, -0.045), V(-0.030, -0.004, -0.080), 0.0125, 0.0118];
  const pads = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const a = C[i].P[j], b = C[i].P[j + 1], u = C[i].up[j], r = C[i].r[j] * 0.80, p = a.clone().lerp(b, j ? 0.22 : 0.3).addScaledVector(u, r), q = a.clone().lerp(b, j ? 0.70 : 0.74).addScaledVector(u, r * 0.96); if (!j) pads.push([p, q, 0.0042]); }
  const kn = F.map((f, i) => V(f.b[0] * 1.0, f.b[1] + 0.0080 - (i === 3 ? 0.0012 : 0), f.b[2] + 0.004));
  let reg = 0; // 0 back fabric, 1 palm suede, 2 hard pads, 3 cuff strap
  const palmD = (x, y, z) => { let d = 1e9; for (const m of mc) d = smin(d, cap(x, y, z, m[0], m[1], m[2], m[3]), 0.011); d = smin(d, cap(x, y, z, then[0], then[1], then[2], then[3]), 0.013); d = smin(d, cap(x, y, z, hyp[0], hyp[1], hyp[2], hyp[3]), 0.010); return smin(d, cap(x, y, z, web[0], web[1], web[2], web[3]), 0.012); };
  const fingerD = (i, x, y, z) => { const c = C[i], P = c.P, r = c.r; let d = cap(x, y, z, P[0], P[1], r[0], r[1]); d = smin(d, cap(x, y, z, P[1], P[2], r[1] * 1.03, r[2]), 0.007); return smin(d, cap(x, y, z, P[2], P[3], r[2] * 1.02, r[3]), 0.007); };
  const crease = (x, y, z) => { let s = 0; for (let i = 0; i < 5; i++) for (let j = i === 4 ? 1 : 0; j < 3; j++) { const p = C[i].P[j], u = C[i].up[j], dx = x - p.x, dy = y - p.y, dz = z - p.z, q = dx * dx + dy * dy + dz * dz; if (q < 0.00030) { const up = dx * u.x + dy * u.y + dz * u.z; s += Math.exp(-q / 0.00009) * (up < 0 ? 0.0010 : 0.0003) * Math.cos(dz * 1500 + dx * 300); } } return s; };
  const sdf = (x, y, z, full) => {
    let d = palmD(x, y, z), f = 1e9; for (let i = 0; i < 4; i++) { const e = fingerD(i, x, y, z); f = smin(f, e, 0.0022); } f = Math.min(f, 1e9);
    d = smin(d, f, 0.0085); const c = C[4]; let t = cap(x, y, z, c.P[0], c.P[1], c.r[0], c.r[1]); t = smin(t, cap(x, y, z, c.P[1], c.P[2], c.r[1] * 1.04, c.r[2]), 0.004); t = smin(t, cap(x, y, z, c.P[2], c.P[3], c.r[2], c.r[3]), 0.004); d = smin(d, t, 0.011);
    // wrist and cuff
    const cz = Math.max(-0.012 - z, z - 0.036), fl = 1 + Math.max(0, z) * 1.4, e = (Math.hypot(x / (0.0315 * fl), (y + 0.001) / (0.0235 * fl)) - 1) * 0.0235; d = smin(d, Math.max(e, cz), 0.014);
    if (!full || d > 0.0068 || d < -0.0065) return d;
    d += crease(x, y, z) + 0.00045 * Math.sin(x * 260 + Math.sin(z * 130) * 1.6) * Math.sin(z * 210 + x * 90) * (z < 0.004 ? 1 : 2.2);
    reg = y < -0.004 + 0.0016 * Math.sin(z * 40) && z < 0.002 ? 1 : 0;
    { let bi = -1, bd = 0.0145; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const dd = cap(x, y, z, C[i].P[j], C[i].P[j + 1], 0, 0); if (dd < bd && z < -0.05) { bd = dd; bi = 1; const P = C[i].P[j], u = C[i].up[j], q = C[i].P[j + 1]; const mx = P.x + (q.x - P.x) * capH, my = P.y + (q.y - P.y) * capH, mz = P.z + (q.z - P.z) * capH; reg = (x - mx) * u.x + (y - my) * u.y + (z - mz) * u.z < -0.0012 ? 1 : 0; } } }
    let h = 1e9; for (const p of pads) h = Math.min(h, cap(x, y, z, p[0], p[1], p[2], p[2] * 0.9));
    for (let i = 0; i < 4; i++) { const p = kn[i], dx = (x - p.x) / 0.0102, dy = (y - p.y) / 0.0040, dz = (z - p.z) / 0.0125, l = Math.sqrt(dx * dx + dy * dy + dz * dz); h = Math.min(h, (l - 1) * 0.0060); }
    { const p = V0.set(0.0, 0.0115, -0.060), dx = Math.abs(x - p.x) - 0.017, dy = Math.abs(y - p.y - 0.0) - 0.0028, dz = Math.abs(z - p.z) - 0.011; h = Math.min(h, Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - 0.003); }
    if (h < d + 0.0006) { reg = 2; } d = smin(d, h, 0.0012);
    { const s = Math.max(e - 0.0024, Math.abs(z - 0.020) - 0.0105); if (s < d + 0.0004) reg = 3; d = smin(d, s, 0.0012); const s2 = Math.max(e - 0.0042, Math.abs(z - 0.020) - 0.0085, -(y - 0.004), Math.abs(x - 0.010) - 0.013); if (s2 < d + 0.0004) reg = 3; d = smin(d, s2, 0.0010); }
    return d;
  };
  // panel layout of the glove, as distances so that the shader can draw crisp seams and stitches on a coarse mesh:
  // [height above the knit/suede seam, position along it, depth inside a reinforcement panel, position along its edge]
  const webA = V(-0.031, -0.004, -0.046), T2 = C[4].P[1], heA = V(-0.020, -0.022, -0.012), heB = V(-0.036, -0.022, -0.044), out = [0, 0, 0, 0];
  const seams = (x, y, z) => {
    let bi = 0, bj = 0, bd = 1e9, bh = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const dd = cap(x, y, z, C[i].P[j], C[i].P[j + 1], 0, 0); if (dd < bd) { bd = dd; bi = i; bj = j; bh = capH; } }
    const c = C[bi], P = c.P[bj], q = c.P[bj + 1], u = c.up[bj], l = P.distanceTo(q), dx = (q.x - P.x) / l, dy = (q.y - P.y) / l, dz = (q.z - P.z) / l, rx = x - P.x, ry = y - P.y, rz = z - P.z, ahead = rx * dx + ry * dy + rz * dz, L = bi < 4 ? F[bi].l : TL;
    const arc = (bj > 0 ? L[0] : 0) + (bj > 1 ? L[1] : 0) + (bj ? bh * l : ahead), h = (rx - dx * ahead) * u.x + (ry - dy * ahead) * u.y + (rz - dz * ahead) * u.z, sd = (rx - dx * ahead) * (u.y * dz - u.z * dy) + (ry - dy * ahead) * (u.z * dx - u.x * dz) + (rz - dz * ahead) * (u.x * dy - u.y * dx);
    const w = bi < 4 ? sm(-0.002, 0.014, arc) : sm(0.012, 0.036, arc); out[0] = (y + 0.004) * (1 - w) + (h + 0.0012) * w; out[1] = -z * (1 - w) + (arc - c.P[0].z) * w;
    const r = (bi < 4 ? F[bi].r[2] : TR[2]) * Math.atan2(sd, h), tip = arc - L[0] - L[1] - (bi < 4 ? 0.004 : 0.003), web = -cap(x, y, z, webA, T2, 0.0205, 0.0180), wr = Math.min(z + 0.030 - x * x * 7, y + 0.004);
    out[2] = tip; out[3] = r; if (web > out[2]) { out[2] = web; out[3] = capH * 0.045 + 0.02 * Math.atan2(y - webA.y, x - webA.x); } const he = -cap(x, y, z, heA, heB, 0.0155, 0.0135); if (he > out[2]) { out[2] = he; out[3] = capH * 0.036 + 0.014 * Math.atan2(y - heA.y, x - heA.x); } if (wr > out[2]) { out[2] = wr; out[3] = Math.atan2(x, y) * 0.030; }
    return out;
  };
  // sample with block culling
  const s = 0.0021, mn = [-0.098, -0.082, -0.205], n = [76, 56, 124], B = 4, nx = n[0], ny = n[1], nz = n[2], G = new Float32Array(nx * ny * nz).fill(1), bigR = B * s * 0.87 + 0.0055, I = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const d = sdf(mn[0] + (i + 1.5) * s, mn[1] + (j + 1.5) * s, mn[2] + (k + 1.5) * s, false), out = Math.abs(d) > bigR;
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) G[I(a, b, c)] = out ? d : sdf(mn[0] + a * s, mn[1] + b * s, mn[2] + c * s, true);
  }
  // surface nets
  const idx = new Int32Array(nx * ny * nz).fill(-1), P = [], tri = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) if (G[I(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] < 0) m |= 1 << c; if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, q = 0;
    for (let c = 0; c < 8; c++) for (let a = 0; a < 3; a++) { const e = c | 1 << a; if (e === c || (m >> c & 1) === (m >> e & 1)) continue; const g0 = G[I(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))], g1 = G[I(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2))], t = g0 / (g0 - g1); x += (c & 1) + (a === 0 ? t : 0); y += (c >> 1 & 1) + (a === 1 ? t : 0); z += (c >> 2) + (a === 2 ? t : 0); q++; }
    idx[I(i, j, k)] = P.length / 3; P.push(mn[0] + (i + x / q) * s, mn[1] + (j + y / q) * s, mn[2] + (k + z / q) * s);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? tri.push(a, b, c, a, c, d) : tri.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = G[I(i, j, k)] < 0;
    if (o !== G[I(i + 1, j, k)] < 0) quad(idx[I(i, j - 1, k - 1)], idx[I(i, j, k - 1)], idx[I(i, j, k)], idx[I(i, j - 1, k)], o);
    if (o !== G[I(i, j + 1, k)] < 0) quad(idx[I(i - 1, j, k - 1)], idx[I(i - 1, j, k)], idx[I(i, j, k)], idx[I(i, j, k - 1)], o);
    if (o !== G[I(i, j, k + 1)] < 0) quad(idx[I(i - 1, j - 1, k)], idx[I(i, j - 1, k)], idx[I(i, j, k)], idx[I(i - 1, j, k)], o);
  }
  // attributes, then split vertices by projection axis for the texture coordinates
  const nv = P.length / 3, Nn = new Float32Array(nv * 3), Rg = new Uint8Array(nv), Ao = new Float32Array(nv), h = 0.0016;
  const tri3 = (x, y, z) => { x = (x - mn[0]) / s; y = (y - mn[1]) / s; z = (z - mn[2]) / s; const i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, w = z - k, o = I(i, j, k), L = nx * ny, a = G[o] + (G[o + 1] - G[o]) * u, b = G[o + nx] + (G[o + nx + 1] - G[o + nx]) * u, c = G[o + L] + (G[o + L + 1] - G[o + L]) * u, d = G[o + L + nx] + (G[o + L + nx + 1] - G[o + L + nx]) * u, e = a + (b - a) * v; return e + (c + (d - c) * v - e) * w; };
  for (let v = 0; v < nv; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], a = tri3(x + h, y, z) - tri3(x - h, y, z), b = tri3(x, y + h, z) - tri3(x, y - h, z), c = tri3(x, y, z + h) - tri3(x, y, z - h);
    let X = a, Y = b, Z = c; const l = Math.hypot(X, Y, Z) || 1; X /= l; Y /= l; Z /= l; Nn[v * 3] = X; Nn[v * 3 + 1] = Y; Nn[v * 3 + 2] = Z; const d0 = sdf(x - X * 0.0004, y - Y * 0.0004, z - Z * 0.0004, true); Rg[v] = reg;
    const s1 = sdf(x + X * 0.004, y + Y * 0.004, z + Z * 0.004, false), s2 = sdf(x + X * 0.010, y + Y * 0.010, z + Z * 0.010, false); Ao[v] = Math.max(0.25, Math.min(1, 0.45 * Math.min(1, Math.max(0, s1 + 0.0008) / 0.004) + 0.55 * Math.min(1, Math.max(0, s2) / 0.010) + 0.06));
  }
  const key = new Map(), pos = [], nor = [], uv = [], col = [], srf = [], sea = [], si = [], sw = [], index = [], COL = [[0.046, 0.049, 0.043], [0.105, 0.078, 0.052], [0.017, 0.0175, 0.018], [0.024, 0.025, 0.024]], RO = [0.92, 0.84, 0.5, 0.75], UK = 1 / 0.05;
  const skin = (x, y, z) => { // palm, finger chain, thumb
    let b = -1, bd = 1e9; for (let i = 0; i < 4; i++) { const d = fingerD(i, x, y, z); if (d < bd) { bd = d; b = i; } }
    const c = C[4], td = Math.min(cap(x, y, z, c.P[0], c.P[1], c.r[0], c.r[1]), cap(x, y, z, c.P[1], c.P[2], c.r[1], c.r[2]), cap(x, y, z, c.P[2], c.P[3], c.r[2], c.r[3])), pd = Math.min(cap(x, y, z, ...mc[0]), cap(x, y, z, ...mc[1]), bd);
    const th = sm(-0.008, 0.008, pd - td), g = (j, ch, w) => { const p = ch.P[j], q = ch.P[j + 1], o = ch.P[Math.max(0, j - 1)], dx = q.x - o.x, dy = q.y - o.y, dz = q.z - o.z, l = Math.hypot(dx, dy, dz); return sm(-w, w, ((x - p.x) * dx + (y - p.y) * dy + (z - p.z) * dz) / l); };
    // thumb and finger influence cross-fade over the web, so that no vertex jumps from one chain to the other
    const w = [[0, 0]], chain = (ch, k, m, a, e, f) => { if (m <= 0) return; const s0 = m * g(0, ch, a), s1 = g(1, ch, e), s2 = g(2, ch, f); w[0][1] += m - s0; w.push([k, s0 * (1 - s1)], [k + 1, s0 * s1 * (1 - s2)], [k + 2, s0 * s1 * s2]); };
    chain(c, 13, th, 0.016, 0.011, 0.009); chain(C[b], 1 + b * 3, 1 - th, 0.012, 0.0125, 0.0095);
    w.sort((p, q) => q[1] - p[1]); while (w.length < 4) w.push([0, 0]); w.length = 4; const t = w[0][1] + w[1][1] + w[2][1] + w[3][1]; return [w.map(e => e[0]), w.map(e => e[1] / t)];
  };
  const skins = new Array(nv); for (let v = 0; v < nv; v++) skins[v] = skin(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
  for (let t = 0; t < tri.length; t += 3) {
    let X = 0, Y = 0, Z = 0; for (let q = 0; q < 3; q++) { const v = tri[t + q]; X += Nn[v * 3]; Y += Nn[v * 3 + 1]; Z += Nn[v * 3 + 2]; } X = Math.abs(X); Y = Math.abs(Y); Z = Math.abs(Z); const ax = X > Y && X > Z ? 0 : Y > Z ? 1 : 2;
    for (let q = 0; q < 3; q++) {
      const v = tri[t + q], k = v * 3 + ax; let o = key.get(k);
      if (o === undefined) { key.set(k, o = pos.length / 3); const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], r = Rg[v]; pos.push(x, y, z); nor.push(Nn[v * 3], Nn[v * 3 + 1], Nn[v * 3 + 2]); ax === 0 ? uv.push(z * UK, y * UK) : ax === 1 ? uv.push(z * UK, x * UK) : uv.push(x * UK, y * UK); const band = r < 2 || r === 3 ? Math.max(0, Math.min(1, z > 0.002 ? 0.5 + (Math.abs(z - 0.020) - 0.0105) / 0.005 : r < 2 ? 1 : 0)) : 0; /* 1 = panel shading, 0 = strap and pads */ col.push(...COL[band < 1 && r !== 2 ? 3 : r]); srf.push(Ao[v], r === 2 ? 0.55 : 0.12, RO[r], band); sea.push(...seams(x, y, z)); si.push(...skins[v][0]); sw.push(...skins[v][1]); }
      index.push(o);
    }
  }
  return { pos, nor, uv, col, srf, sea, si, sw, index };
}
const V0 = V();

export class Hand {
  constructor(mats, sign) {
    this.sign = sign; proto ||= buildProto(); const p = proto, g = this.geo = new THREE.BufferGeometry(), n = p.pos.length / 3, A = (k, a, s, T = Float32Array) => g.setAttribute(k, new THREE.BufferAttribute(new T(a), s));
    A('position', p.pos, 3); A('normal', p.nor, 3); A('uv', p.uv, 2); A('color', p.col, 3); A('surf', p.srf, 4); A('seam', p.sea, 4); A('skinIndex', p.si, 4, Uint16Array); A('skinWeight', p.sw, 4); const ix = new Uint32Array(p.index);
    if (sign < 0) { for (const k of ['position', 'normal']) { const a = g.attributes[k].array; for (let i = 0; i < n; i++) a[i * 3] *= -1; } for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    this.bones = makeSkeleton(sign); applyPose(this.bones, restPose(), sign); this.bones[0].updateMatrixWorld(true);
    this.mesh = new THREE.SkinnedMesh(g, mats.glove); this.mesh.add(this.bones[0]); this.mesh.bind(new THREE.Skeleton(this.bones), new THREE.Matrix4()); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
    this.group = new THREE.Group(); this.group.add(this.mesh); this.sleeve = new THREE.Mesh(sleeveGeo(), mats.cloth); this.sleeve.frustumCulled = false; this.sleeve.receiveShadow = true; this.group.add(this.sleeve);
  }
  pose(p) { applyPose(this.bones, p, this.sign); }
  // skinned vertices (and normals) in the space of `m`
  posed(m) {
    this.bones[0].updateMatrixWorld(true); const M = this.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, this.mesh.skeleton.boneInverses[i]).premultiply(m).elements);
    const g = this.geo.attributes, P = g.position.array, N = g.normal.array, I = g.skinIndex.array, W = g.skinWeight.array, n = P.length / 3, o = new Float32Array(n * 3), q = new Float32Array(n * 3);
    for (let v = 0; v < n; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], a = N[v * 3], b = N[v * 3 + 1], c = N[v * 3 + 2]; let X = 0, Y = 0, Z = 0, A = 0, B = 0, C = 0; for (let k = 0; k < 4; k++) { const w = W[v * 4 + k]; if (!w) continue; const e = M[I[v * 4 + k]]; X += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); A += w * (e[0] * a + e[4] * b + e[8] * c); B += w * (e[1] * a + e[5] * b + e[9] * c); C += w * (e[2] * a + e[6] * b + e[10] * c); } const l = Math.hypot(A, B, C) || 1; o[v * 3] = X; o[v * 3 + 1] = Y; o[v * 3 + 2] = Z; q[v * 3] = A / l; q[v * 3 + 1] = B / l; q[v * 3 + 2] = C / l; }
    return { p: o, n: q };
  }
}
// Close the fingers round a solid. `solid(v)` is a distance in the hand's own space. free: fingers left alone.
export function grasp(solid, sign, base = restPose(), opt = {}) {
  const p = new Float32Array(base), b = makeSkeleton(sign), a = V(), c = V(), max = opt.max || [1.5, 1.75, 1.15], rate = opt.rate || [1, 1.25, 0.8], sink = opt.sink ?? 0.0012;
  for (let i = 0; i < 4; i++) {
    if (opt.free?.includes(i)) continue; const k = i * 4; p[k + 1] = opt.start ?? 0; p[k + 2] = 0.12; p[k + 3] = 0.1; const stop = [0, 0, 0], r = F[i].r;
    const hit = j => { const bn = b[1 + i * 3 + j]; for (let q = j ? 1 : 3; q <= 5; q++) { a.set(0, 0, -F[i].l[j] * q / 5).applyMatrix4(bn.matrixWorld); if (solid(a) < r[j] + (r[j + 1] - r[j]) * q / 5 - sink) return true; } return false; };
    for (let it = 0; it < 90 && !(stop[0] && stop[1] && stop[2]); it++) {
      for (let j = 0; j < 3; j++) if (!stop[j]) { p[k + 1 + j] = Math.min(max[j], p[k + 1 + j] + 0.025 * rate[j]); if (p[k + 1 + j] >= max[j]) stop[j] = 1; }
      applyPose(b, p, sign); b[0].updateMatrixWorld(true);
      for (let j = 2; j >= 0; j--) if (hit(j)) { for (let q = 0; q <= j; q++) stop[q] = 1; break; }
    }
  }
  return p;
}
// Best-fitting wrap: searches each finger's joint angles for the pose whose three segments all lie on the surface of the solid.
export function wrap(solid, sign, base = restPose(), fingers = [0, 1, 2, 3], sink = 0.0010) {
  const p = new Float32Array(base), b = makeSkeleton(sign), a = V(), lo = [-0.35, 0, 0.05], hi = [1.4, 1.85, 1.15];
  for (const i of fingers) {
    const k = i * 4 + 1, r = F[i].r, cost = t => {
      p[k] = t[0]; p[k + 1] = t[1]; p[k + 2] = t[2]; const c0 = 1 + i * 3; applyPose(b, p, sign); b[0].updateMatrixWorld(true); let c = 0;
      for (let j = 0; j < 3; j++) for (let q = 1; q <= 4; q++) { const u = q / 4 * (j === 2 ? 1 - 0.6 * r[3] / F[i].l[2] : 1), d = (solid(a.set(0, 0, -F[i].l[j] * u).applyMatrix4(b[c0 + j].matrixWorld)) - (r[j] + (r[j + 1] - r[j]) * u) + sink) * 1000; c += d < 0 ? d * d * 9 : d * d * (j + 1); }
      return c + 14 * (t[2] - 0.6 * t[1]) ** 2; };
    let best = [0.4, 0.8, 0.5], bc = 1e9; const n = [9, 9, 5], t = [0, 0, 0];
    for (let x = 0; x <= n[0]; x++) for (let y = 0; y <= n[1]; y++) for (let z = 0; z <= n[2]; z++) { t[0] = lo[0] + (hi[0] - lo[0]) * x / n[0]; t[1] = lo[1] + (hi[1] - lo[1]) * y / n[1]; t[2] = lo[2] + (hi[2] - lo[2]) * z / n[2]; const c = cost(t); if (c < bc) { bc = c; best = t.slice(); } }
    for (let h = 0.1; h > 0.004; h *= 0.6) for (let g = 0, moved = true; moved && g < 8; g++) { moved = false; for (let j = 0; j < 3; j++) for (const e of [-h, h]) { const u = best.slice(); u[j] = Math.max(lo[j], Math.min(hi[j], u[j] + e)); const c = cost(u); if (c < bc) { bc = c; best = u; moved = true; } } }
    p[k] = best[0]; p[k + 1] = best[1]; p[k + 2] = best[2];
  }
  return p;
}
let sg = null;
function sleeveGeo() { // forearm along +z, from the cuff to past the elbow
  if (sg) return sg; const NV = 120, NU = 84, L = 0.34, pos = [], nor = [], uv = [], srf = [], col = [], ix = [];
  const R = (u, v) => {
    const z = v * L, base = 0.0365 + 0.020 * sm(0, 0.8, v) + 0.004 * sm(0.0, 0.05, v), hem = z < 0.024 ? 0.0016 * (1 - Math.abs(z - 0.012) / 0.012) + 0.0006 * Math.sin(z * 1800) : 0;
    const w = u + 1.7 * Math.sin(z * 13 + 1), amp = 0.0050 * sm(0.022, 0.07, z) * (1 - 0.35 * v), a = Math.sin(z * 71 + 2.6 * Math.sin(w + 0.4) + 1.3 * Math.sin(2 * u + z * 27)), b = Math.sin(z * 53 - 2.3 * Math.sin(w * 1 + 2.1) + 1.2), c = Math.sin(3 * u + z * 40) * Math.sin(z * 31 + u);
    return base + hem + amp * (0.62 * (1 - Math.pow(Math.abs(a), 0.7) * 1.4) + 0.5 * b * (0.5 + 0.5 * Math.sin(u + 2)) + 0.55 * c);
  };
  const pt = (u, v, o) => { const r = R(u, v); return o.set(Math.cos(u) * r * 1.06, Math.sin(u) * r * 0.94, v * L); }, a = V(), b = V(), c = V(), d = V();
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const v = Math.pow(j / NV, 1.12), u = i / NU * Math.PI * 2, e = 0.004; pt(u, v, a); pt(u + 0.03, v, b); pt(u - 0.03, v, c); b.sub(c); pt(u, v + e, c); pt(u, Math.max(0, v - e), d); c.sub(d); b.cross(c).normalize();
    pos.push(a.x, a.y, a.z); nor.push(b.x, b.y, b.z); uv.push(u * 0.045 / 0.05, v * L / 0.05); const h = R(u, v) - (0.0365 + 0.020 * sm(0, 0.8, v) + 0.004 * sm(0, 0.05, v)); srf.push(Math.max(0.35, Math.min(1, 0.78 + h * 85)) * (j === 0 ? 0.4 : 1), 0.15, 0.93, 0); const cx = Math.cos(u) * 0.045, cy = Math.sin(u) * 0.045, cz = v * L * 0.55, f = (a, b, c, s) => Math.sin(cx * a + 1.7 * Math.sin(cz * b + s) + s) + Math.sin(cy * c + 1.4 * Math.sin(cx * b + cz * 60 + s * 2)) + Math.sin(cz * a * 1.2 + 1.2 * Math.sin(cy * c + s)); // brush-stroke pattern
    const n1 = f(95, 70, 120, 0.7), n2 = f(130, 90, 80, 3.1), t = sm(0.25, 0.6, n1), t2 = sm(0.85, 1.2, n2), mix = (a, b, c) => (a + (b - a) * t) * (1 - t2) + c * t2; col.push(mix(0.084, 0.042, 0.034), mix(0.086, 0.052, 0.031), mix(0.056, 0.031, 0.024));
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const p = j * (NU + 1) + i, q = p + NU + 1; ix.push(p, p + 1, q + 1, p, q + 1, q); }
  // turned-in hem
  const g = sg = new THREE.BufferGeometry(); g.setIndex(ix); const A = (k, l, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(l, s)); A('position', pos, 3); A('normal', nor, 3); A('uv', uv, 2); A('surf', srf, 4); A('color', col, 3); return g;
}
