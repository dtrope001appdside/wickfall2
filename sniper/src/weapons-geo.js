// Geometry toolkit for the viewmodels: bevelled primitives, a batching builder with weighted normals,
// box-projected UVs in real units, edge-wear marks, and voxel ambient occlusion baked per vertex.
import * as THREE from 'three';
const UV = 1 / 0.064; // one texture tile covers 64 mm

// ---- raw triangle soup: {pos:number[] (9 per tri), wear:number[] (1 per tri)}
const soup = (g, wearOf) => {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position.array, n = p.length / 9, wear = new Float32Array(n);
  if (wearOf) for (let i = 0; i < n; i++) wear[i] = wearOf(p, i * 9);
  return { pos: p, wear };
};
// polygon with rounded corners: points [x, y, radius?]
export function rpoly(pts, r0 = 0) {
  const s = new THREE.Shape(), n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], r = b[2] ?? r0;
    if (!r) { i ? s.lineTo(b[0], b[1]) : s.moveTo(b[0], b[1]); continue; }
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), ra = Math.min(r, la * 0.49) / la, rc = Math.min(r, lc * 0.49) / lc;
    const x1 = b[0] + (a[0] - b[0]) * ra, y1 = b[1] + (a[1] - b[1]) * ra, x2 = b[0] + (c[0] - b[0]) * rc, y2 = b[1] + (c[1] - b[1]) * rc;
    i ? s.lineTo(x1, y1) : s.moveTo(x1, y1); s.quadraticCurveTo(b[0], b[1], x2, y2);
  }
  s.closePath(); return s;
}
export const rrect = (w, h, r, x = 0, y = 0) => rpoly([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], r);
export const circle = (r, x = 0, y = 0) => { const s = new THREE.Shape(); s.absarc(x, y, r, 0, Math.PI * 2, false); return s; };
// extrusion centred on its own depth; bevel stays inside the outline
function ext(shape, depth, bevel = 0.0008, seg = 2, curve = 5, holes) {
  if (holes) shape.holes.push(...holes);
  const d = Math.max(1e-5, depth - bevel * 2), g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: curve });
  g.translate(0, 0, -d / 2); const e = 1e-6;
  return soup(g, (p, i) => { const z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3; return bevel && Math.abs(z) > d / 2 + e && Math.abs(z) < d / 2 + bevel - e ? 1 : 0; });
}
const M_SIDE = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0));
const M_TOP = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0));
const tf = (s, m) => { const p = new Float32Array(s.pos), v = new THREE.Vector3(); for (let i = 0; i < p.length; i += 3) { v.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(m); p[i] = v.x; p[i + 1] = v.y; p[i + 2] = v.z; } return { pos: p, wear: s.wear }; };
export const side = (shape, w, b, seg, holes, curve) => tf(ext(shape, w, b, seg, curve, holes), M_SIDE); // outline in (z, y), thickness along x
export const top = (shape, h, b, seg, holes, curve) => tf(ext(shape, h, b, seg, curve, holes), M_TOP); // outline in (x, -z), thickness along y
export const front = (shape, z0, z1, b, seg, holes, curve) => tf(ext(shape, Math.abs(z1 - z0), b, seg, curve, holes), new THREE.Matrix4().makeTranslation(0, 0, (z0 + z1) / 2)); // outline in (x, y)
// rounded box
export function rbox(w, h, d, r = 0.001, s = 1) {
  const N = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, N, N, N).toNonIndexed(), p = g.attributes.position.array, H = [w / 2, h / 2, d / 2]; r = Math.min(r, H[0], H[1], H[2]);
  const n = [0, 0, 0], half = 0.5 / N;
  for (let i = 0; i < p.length; i += 3) {
    for (let k = 0; k < 3; k++) n[k] = p[i + k] - Math.sign(p[i + k]) * half;
    // corner lattice: project to the rounded corner
    const q = [0, 1, 2].map(k => Math.abs(n[k]) < 1e-6 ? 0 : n[k]); const l = Math.hypot(...q) || 1;
    for (let k = 0; k < 3; k++) p[i + k] = Math.sign(p[i + k]) * (H[k] - r) + q[k] / l * r;
  }
  return soup(g, (p, i) => { const c = [0, 1, 2].map(k => { const m = (p[i + k] + p[i + 3 + k] + p[i + 6 + k]) / 3; return Math.abs(m) > H[k] - r + 1e-7 ? 1 : 0; }); return c[0] + c[1] + c[2] > 1 ? 1 : 0; });
}
// solid of revolution about z. profile: [[z, r, bevel?], ...] from rear to front, corners bevelled automatically
export function lathe(profile, seg = 24, bevel = 0.0006, a0 = 0, a1 = Math.PI * 2) {
  const P = [], n = profile.length;
  profile.forEach((b, i) => {
    const bv = b[2] ?? bevel, a = profile[i - 1], c = profile[i + 1];
    if (!a || !c || !bv) { P.push([b[0], b[1], 0]); return; }
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), ka = Math.min(bv, la * 0.45) / la, kc = Math.min(bv, lc * 0.45) / lc;
    P.push([b[0] + (a[0] - b[0]) * ka, b[1] + (a[1] - b[1]) * ka, 1], [b[0] + (c[0] - b[0]) * kc, b[1] + (c[1] - b[1]) * kc, 0]);
  });
  const pos = [], wear = [], full = a1 - a0 > 6.28;
  for (let i = 0; i < P.length - 1; i++) {
    const [z0, r0, w] = P[i], [z1, r1] = P[i + 1];
    for (let j = 0; j < seg; j++) {
      const t0 = a0 + (a1 - a0) * j / seg, t1 = full && j === seg - 1 ? a0 : a0 + (a1 - a0) * (j + 1) / seg, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      const A = [r0 * c0, r0 * s0, z0], B = [r0 * c1, r0 * s1, z0], C = [r1 * c1, r1 * s1, z1], D = [r1 * c0, r1 * s0, z1], up = z1 > z0 || (z1 === z0 && r1 < r0) ? 0 : 0;
      if (r0 > 1e-7) { pos.push(...A, ...B, ...C); wear.push(w); }
      if (r1 > 1e-7) { pos.push(...A, ...C, ...D); wear.push(w); }
    }
  }
  return { pos: new Float32Array(pos), wear: new Float32Array(wear) };
}
// solid cylinder along z, z0 < z1
export const cyl = (r, z0, z1, seg = 20, bevel = 0.0006) => lathe([[z0, 0], [z0, r], [z1, r], [z1, 0]], seg, bevel);
export const tube = (ro, ri, z0, z1, seg = 24, bevel = 0.0006) => lathe([[z0, ri, 0], [z0, ro], [z1, ro], [z1, ri], [z0, ri, 0]], seg, bevel);
// button-head screw with a hex socket, axis +z, seated at z=0
export const screw = (r = 0.003, h = 0.0014) => {
  const s = circle(r), hex = new THREE.Path(); for (let i = 0; i < 6; i++) { const a = -i * Math.PI / 3; i ? hex.lineTo(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52) : hex.moveTo(r * 0.52, 0); } hex.closePath(); s.holes.push(hex);
  return tf(ext(s, h * 2, h * 0.45, 2, 5), new THREE.Matrix4());
};
export const join = (...l) => { let n = 0; for (const s of l) n += s.pos.length; const pos = new Float32Array(n), wear = new Float32Array(n / 9); n = 0; for (const s of l) { pos.set(s.pos, n); wear.set(s.wear, n / 9); n += s.pos.length; } return { pos, wear }; };
export const at = (s, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => tf(s, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
// Picatinny-style rail along z on top of y=0
export function rail(z0, z1, w = 0.0212, h = 0.0078) {
  const c = rpoly([[-w * 0.37, 0], [w * 0.37, 0], [w * 0.37, h * 0.42], [w / 2, h * 0.62], [w / 2, h * 0.78], [w * 0.39, h], [-w * 0.39, h], [-w / 2, h * 0.78], [-w / 2, h * 0.62], [-w * 0.37, h * 0.42]]);
  const parts = [at(rbox(w * 0.74, h * 0.62, z1 - z0, 0.0004), 0, h * 0.31, (z0 + z1) / 2)], tooth = front(c, -0.00262, 0.00262, 0.0004, 1);
  for (let z = z0 + 0.0032; z < z1 - 0.0025; z += 0.01001) parts.push(at(tooth, 0, 0, z));
  return join(...parts);
}

// ---- voxel grid for ambient occlusion
export class Vox {
  constructor(min, max, s = 0.003) { this.min = min; this.s = s; this.n = [0, 1, 2].map(k => Math.ceil((max[k] - min[k]) / s)); this.d = new Uint8Array(this.n[0] * this.n[1] * this.n[2]); }
  set(x, y, z) { const m = this.min, s = this.s, i = (x - m[0]) / s | 0, j = (y - m[1]) / s | 0, k = (z - m[2]) / s | 0; if (i >= 0 && j >= 0 && k >= 0 && i < this.n[0] && j < this.n[1] && k < this.n[2]) this.d[(k * this.n[1] + j) * this.n[0] + i] = 1; }
  get(x, y, z) { const m = this.min, s = this.s; if (x < m[0] || y < m[1] || z < m[2]) return 0; const i = (x - m[0]) / s | 0, j = (y - m[1]) / s | 0, k = (z - m[2]) / s | 0; return i < this.n[0] && j < this.n[1] && k < this.n[2] ? this.d[(k * this.n[1] + j) * this.n[0] + i] : 0; }
  tris(p) {
    const st = this.s * 0.8;
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i], ay = p[i + 1], az = p[i + 2], ux = p[i + 3] - ax, uy = p[i + 4] - ay, uz = p[i + 5] - az, vx = p[i + 6] - ax, vy = p[i + 7] - ay, vz = p[i + 8] - az;
      const nu = Math.max(1, Math.ceil(Math.hypot(ux, uy, uz) / st)), nv = Math.max(1, Math.ceil(Math.hypot(vx, vy, vz) / st));
      for (let a = 0; a <= nu; a++) for (let b = 0, e = nv * (1 - a / nu); b <= e; b++) { const s = a / nu, t = b / nv; this.set(ax + ux * s + vx * t, ay + uy * s + vy * t, az + uz * s + vz * t); }
    }
  }
  ao(x, y, z, nx, ny, nz) {
    let occ = 0, tot = 0; const s = this.s; x += nx * s * 1.75; y += ny * s * 1.75; z += nz * s * 1.75;
    for (let i = 0; i < DIRS.length; i += 3) {
      let dx = DIRS[i], dy = DIRS[i + 1], dz = DIRS[i + 2], c = dx * nx + dy * ny + dz * nz; if (c < 0) { dx = -dx; dy = -dy; dz = -dz; c = -c; }
      if (c < 0.12) continue; tot += c;
      for (let k = 0, t = s; k < 6; k++, t *= 1.62) if (this.get(x + dx * t, y + dy * t, z + dz * t)) { occ += c * (1 - k / 7.5); break; }
    }
    return Math.max(0.04, 1 - occ / tot);
  }
}
const DIRS = []; for (let i = 0; i < 13; i++) { const y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996; DIRS.push(Math.cos(a) * r, y, Math.sin(a) * r); }

// ---- builder: collects parts per material and turns each material into one mesh
export class Builder {
  constructor() { this.m = new Map(); }
  // surf: {mat, color:[r,g,b] linear, rough, metal, wear?}
  add(surf, s, x, y, z, rx, ry, rz, sx, sy, sz) {
    if (x !== undefined) s = at(s, x, y, z, rx, ry, rz, sx, sy, sz);
    let l = this.m.get(surf.mat); if (!l) this.m.set(surf.mat, l = []);
    l.push({ surf, s, flip: (sx ?? 1) * (sy ?? sx ?? 1) * (sz ?? sx ?? 1) < 0 }); return this;
  }
  mirror(surf, s, x, y, z, rx = 0, ry = 0, rz = 0) { this.add(surf, s, x, y, z, rx, ry, rz); const q = tf(at(s, x, y, z, rx, ry, rz), new THREE.Matrix4().makeScale(-1, 1, 1)); this.add(surf, q); this.m.get(surf.mat).at(-1).flip = true; return this; }
  bake() { this.out = new Map(); for (const [k, l] of this.m) this.out.set(k, build(l)); return this; }
  voxelise(v) { for (const o of this.out.values()) v.tris(o.pos); }
  geometries(v) {
    const r = {};
    for (const [k, o] of this.out) {
      const n = o.pos.length / 3; if (v) for (let i = 0; i < n; i++) o.surf[i * 4] = v.ao(o.pos[i * 3], o.pos[i * 3 + 1], o.pos[i * 3 + 2], o.nor[i * 3], o.nor[i * 3 + 1], o.nor[i * 3 + 2]);
      const g = r[k] = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(a, s));
      A('position', o.pos, 3); A('normal', o.nor, 3); A('uv', o.uv, 2); A('surf', o.surf, 4); A('color', o.col, 3);
    }
    return r;
  }
}
const LMAX = 0.032;
function build(list) {
  const P = [], W = [], info = [];
  // split long edges so that baked occlusion has somewhere to live
  const split = (ax, ay, az, bx, by, bz, cx, cy, cz, w) => {
    const ab = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2, bc = (bx - cx) ** 2 + (by - cy) ** 2 + (bz - cz) ** 2, ca = (cx - ax) ** 2 + (cy - ay) ** 2 + (cz - az) ** 2, m = Math.max(ab, bc, ca);
    if (m < LMAX * LMAX) { P.push(ax, ay, az, bx, by, bz, cx, cy, cz); W.push(w); return; }
    if (m === ab) { const x = (ax + bx) / 2, y = (ay + by) / 2, z = (az + bz) / 2; split(ax, ay, az, x, y, z, cx, cy, cz, w); split(x, y, z, bx, by, bz, cx, cy, cz, w); }
    else if (m === bc) { const x = (cx + bx) / 2, y = (cy + by) / 2, z = (cz + bz) / 2; split(ax, ay, az, bx, by, bz, x, y, z, w); split(ax, ay, az, x, y, z, cx, cy, cz, w); }
    else { const x = (ax + cx) / 2, y = (ay + cy) / 2, z = (az + cz) / 2; split(ax, ay, az, bx, by, bz, x, y, z, w); split(x, y, z, bx, by, bz, cx, cy, cz, w); }
  };
  for (const { surf, s, flip } of list) {
    const a = P.length / 9, p = s.pos;
    for (let i = 0, t = 0; i < p.length; i += 9, t++) flip ? split(p[i], p[i + 1], p[i + 2], p[i + 6], p[i + 7], p[i + 8], p[i + 3], p[i + 4], p[i + 5], s.wear[t]) : split(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5], p[i + 6], p[i + 7], p[i + 8], s.wear[t]);
    info.push([surf, a, P.length / 9]);
  }
  const nT = P.length / 9, nV = nT * 3, pos = new Float32Array(P), nor = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), sf = new Float32Array(nV * 4), col = new Float32Array(nV * 3), fn = new Float32Array(nT * 3), fa = new Float32Array(nT);
  for (let t = 0; t < nT; t++) {
    const i = t * 9, ux = P[i + 3] - P[i], uy = P[i + 4] - P[i + 1], uz = P[i + 5] - P[i + 2], vx = P[i + 6] - P[i], vy = P[i + 7] - P[i + 1], vz = P[i + 8] - P[i + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1e-12; fn[t * 3] = x / l; fn[t * 3 + 1] = y / l; fn[t * 3 + 2] = z / l; fa[t] = l + 1e-12;
  }
  const next = new Int32Array(nV), Q = 1 / 0.00005;
  for (const [surf, a, b] of info) {
    const head = new Map(), cd = Math.cos(surf.crease ?? 0.72);
    for (let v = a * 3; v < b * 3; v++) { const k = ((Math.round(P[v * 3] * Q) + 32768) * 65536 + Math.round(P[v * 3 + 1] * Q) + 32768) * 65536 + Math.round(P[v * 3 + 2] * Q) + 32768, h = head.get(k); next[v] = h === undefined ? -1 : h; head.set(k, v); fnKey[v] = k; }
    for (let v = a * 3; v < b * 3; v++) {
      const t = v / 3 | 0, X = fn[t * 3], Y = fn[t * 3 + 1], Z = fn[t * 3 + 2]; let x = 0, y = 0, z = 0;
      for (let u = head.get(fnKey[v]); u !== -1; u = next[u]) { const q = u / 3 | 0, c = fn[q * 3] * X + fn[q * 3 + 1] * Y + fn[q * 3 + 2] * Z; if (c > cd) { const w = fa[q]; x += fn[q * 3] * w; y += fn[q * 3 + 1] * w; z += fn[q * 3 + 2] * w; } }
      const l = Math.hypot(x, y, z) || 1; nor[v * 3] = x / l; nor[v * 3 + 1] = y / l; nor[v * 3 + 2] = z / l;
      const ax = Math.abs(X), ay = Math.abs(Y), az = Math.abs(Z), k = UV * (surf.uv ?? 1), px = P[v * 3], py = P[v * 3 + 1], pz = P[v * 3 + 2];
      if (ax >= ay && ax >= az) { uv[v * 2] = pz * k; uv[v * 2 + 1] = py * k; } else if (ay >= az) { uv[v * 2] = pz * k + 0.37; uv[v * 2 + 1] = px * k; } else { uv[v * 2] = px * k + 0.61; uv[v * 2 + 1] = py * k; }
      sf[v * 4] = 1; sf[v * 4 + 1] = W[t] * (surf.wear ?? 1); sf[v * 4 + 2] = surf.rough; sf[v * 4 + 3] = surf.metal; col.set(surf.color, v * 3);
    }
  }
  return { pos, nor, uv, surf: sf, col };
}
const fnKey = new Float64Array(600000);
