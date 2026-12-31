// Small mesh builder: every primitive is written straight into one merged buffer per material.
// Vertex colour = tint (stored as a square root for precision), alpha = ambient occlusion.
import * as THREE from 'three';
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);

// Bevelled box topology: 24 vertices, one ring per face; faces use the face normal, chamfers blend between them.
const FACES = [[0, 1, 2, 1], [0, -1, 2, 1], [1, 1, 0, 2], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 0, 1]]; // axis, sign, u axis, v axis
const cornerId = (f, a, b) => f * 4 + (a > 0 ? 1 : 0) + (b > 0 ? 2 : 0);
const signOf = (f, ax, a, b) => (FACES[f][0] === ax ? FACES[f][1] : FACES[f][2] === ax ? a : b);
const CHAMFER = [];
{
  const at = (f, s) => cornerId(f, s[FACES[f][2]], s[FACES[f][3]]);
  const pos = (f, s) => [0, 1, 2].map(i => s[i] * (FACES[f][0] === i ? 1 : 0.8));
  const tri = (q, out) => { // orient so the normal points along out
    const [a, b, c] = q.map(([f, s]) => pos(f, s)), u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], d = n[0] * out[0] + n[1] * out[1] + n[2] * out[2];
    const ids = q.map(([f, s]) => at(f, s)); if (d < 0) ids.reverse(); CHAMFER.push(...ids);
  };
  const face = (ax, sg) => FACES.findIndex(f => f[0] === ax && f[1] === sg);
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const k = 3 - i - j; for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const s0 = [0, 0, 0], s1 = [0, 0, 0]; s0[i] = s1[i] = a; s0[j] = s1[j] = b; s0[k] = -1; s1[k] = 1; const out = [0, 0, 0]; out[i] = a; out[j] = b;
    const fi = face(i, a), fj = face(j, b); tri([[fi, s0], [fj, s0], [fj, s1]], out); tri([[fi, s0], [fj, s1], [fi, s1]], out); } }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) { const s = [a, b, c]; tri([[face(0, a), s], [face(1, b), s], [face(2, c), s]], s); }
}

class Buf {
  constructor() { this.n = 0; this.k = 0; this.cap = 4096; this.icap = 12288; this.p = new Float32Array(this.cap * 3); this.no = new Float32Array(this.cap * 3); this.uv = new Float32Array(this.cap * 2); this.c = new Uint8Array(this.cap * 4); this.i = new Uint32Array(this.icap); }
  room(v, i) {
    if (this.n + v > this.cap) { while (this.n + v > this.cap) this.cap *= 2; const g = (a, s) => { const b = new a.constructor(this.cap * s); b.set(a); return b; }; this.p = g(this.p, 3); this.no = g(this.no, 3); this.uv = g(this.uv, 2); this.c = g(this.c, 4); }
    if (this.k + i > this.icap) { while (this.k + i > this.icap) this.icap *= 2; const b = new Uint32Array(this.icap); b.set(this.i); this.i = b; }
  }
}
let seed = 20431; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const rr = (a, b) => a + (b - a) * rnd();

export class Builder {
  constructor(physics, tiles) { this.ph = physics; this.tiles = tiles; this.bufs = {}; this.m = new THREE.Matrix4(); this.stack = []; this.t = [255, 255, 255]; this.ao = 255; this.use('concrete'); this.colliders = 0; }
  use(name, tint, ao) { this.name = name; this.b = this.bufs[name] ||= new Buf(); this.tile = 1 / (this.tiles[name.split(':')[0]] || 1); if (tint !== undefined) this.tint(tint); this.ao = ao === undefined ? 255 : ao * 255; return this; }
  tint(t) { if (typeof t === 'number') { const c = new THREE.Color(t); t = [c.r, c.g, c.b]; } this.t = t.map(v => Math.min(255, Math.sqrt(Math.max(0, v)) * 255)); return this; }
  at(x, y, z, ry, fn, rx = 0, rz = 0, s = 1) { this.stack.push(this.m.clone()); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(s, s, s)); this.m.multiply(_m); fn(this); this.m.copy(this.stack.pop()); return this; }
  vtx(x, y, z, nx, ny, nz, u, v) {
    const b = this.b, e = this.m.elements, i = b.n++, j = i * 3;
    b.p[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; b.p[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; b.p[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    let a = e[0] * nx + e[4] * ny + e[8] * nz, c = e[1] * nx + e[5] * ny + e[9] * nz, d = e[2] * nx + e[6] * ny + e[10] * nz; const l = 1 / (Math.hypot(a, c, d) || 1);
    b.no[j] = a * l; b.no[j + 1] = c * l; b.no[j + 2] = d * l; b.uv[i * 2] = u; b.uv[i * 2 + 1] = v;
    if (this.name === 'cont') { const q = this.ext, k = _p.set(b.p[j], b.p[j + 1], b.p[j + 2]).applyMatrix4(q.inv); (b.ext ||= []).push(k.x, k.y, k.z, q.id); }
    const t = this.t; b.c[i * 4] = t[0]; b.c[i * 4 + 1] = t[1]; b.c[i * 4 + 2] = t[2]; b.c[i * 4 + 3] = this.ao; return i;
  }
  tri(a, b, c) { const g = this.b; g.i[g.k++] = a; g.i[g.k++] = b; g.i[g.k++] = c; }
  // Centre, full size. o: b bevel, ry rx rz, seg max cell for tessellation, skip 'bottom', fixed uv
  box(x, y, z, sx, sy, sz, o) {
    if (o && (o.ry || o.rx || o.rz)) { const { ry = 0, rx = 0, rz = 0, ...q } = o; return this.at(x, y, z, ry, () => this.box(0, 0, 0, sx, sy, sz, q), rx, rz); }
    const h = [sx / 2, sy / 2, sz / 2], c = [x, y, z], min = Math.min(sx, sy, sz), thin = min < 0.026 && !o?.seg && o?.b !== 0, bv = thin ? 0 : Math.min(o?.b ?? 0.012, min * 0.3) /* a chamfer on sheet-thin parts is never visible */, T = this.tile, seg = o?.seg, b = this.b;
    const ou = o?.fix ? 0 : rnd() * 7, ov = o?.fix ? 0 : rnd() * 7, wood = this.name === 'wood';
    if (!seg && bv > 0) {
      b.room(24, 132); const s = b.n, e = this.m.elements, pull = h.map(v => (v > 0.5 ? Math.min(0.3, v * 0.5) : 0)), far = pull[0] || pull[1] || pull[2];
      for (let f = 0; f < 6; f++) { const [a, sg, ua, va] = FACES[f]; for (let k = 0; k < 4; k++) {
        const p = [0, 0, 0], n = [0, 0, 0], du = k & 1 ? 1 : -1, dv = k & 2 ? 1 : -1; p[a] = sg * h[a]; p[ua] = du * (h[ua] - bv); p[va] = dv * (h[va] - bv); n[a] = sg;
        let uu = (p[ua] + ou) * T, vv = (p[va] + ov + f * 0.37) * T; if (wood && h[va] > h[ua]) { const q = uu; uu = vv; vv = q; }
        const id = this.vtx(p[0] + x, p[1] + y, p[2] + z, n[0], n[1], n[2], uu, vv);
        // long faces have no inner vertices: sample their occlusion away from the ends, or one dark corner blackens the whole face
        if (far) { const a0 = -Math.sign(p[0]) * pull[0] * (a !== 0), a1 = -Math.sign(p[1]) * pull[1] * (a !== 1), a2 = -Math.sign(p[2]) * pull[2] * (a !== 2); (b.pull ||= new Map()).set(id, [e[0] * a0 + e[4] * a1 + e[8] * a2, e[1] * a0 + e[5] * a1 + e[9] * a2, e[2] * a0 + e[6] * a1 + e[10] * a2]); } } }
      for (let f = 0; f < 6; f++) { const q = s + f * 4, flip = (FACES[f][0] === 2 ? 1 : -1) * FACES[f][1] < 0; if (flip) { this.tri(q, q + 2, q + 1); this.tri(q + 1, q + 2, q + 3); } else { this.tri(q, q + 1, q + 2); this.tri(q + 1, q + 3, q + 2); } }
      for (const i of CHAMFER) b.i[b.k++] = s + i; return this;
    }
    for (let f = 0; f < 6; f++) {
      const [a, sg, ua, va] = FACES[f]; if (o?.skip && o.skip.includes(f)) continue;
      const nu = seg ? Math.max(1, Math.ceil(h[ua] * 2 / seg)) : 1, nv = seg ? Math.max(1, Math.ceil(h[va] * 2 / seg)) : 1; b.room((nu + 1) * (nv + 1), nu * nv * 6); const s = b.n;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = sg * h[a]; p[ua] = (i / nu * 2 - 1) * h[ua]; p[va] = (j / nv * 2 - 1) * h[va]; n[a] = sg;
        // world-anchored uv so neighbouring wall pieces line up
        let uu = p[ua] + (thin ? ou : c[ua]), vv = p[va] + (thin ? ov : c[va]); if (thin && wood && h[va] > h[ua]) { const q = uu; uu = vv; vv = q; }
        this.vtx(p[0] + x, p[1] + y, p[2] + z, n[0], n[1], n[2], uu * T, vv * T); }
      const flip = (a === 2 ? 1 : -1) * sg < 0;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = s + j * (nu + 1) + i, r = q + nu + 1; if (flip) { this.tri(q, r, q + 1); this.tri(q + 1, r, r + 1); } else { this.tri(q, q + 1, r); this.tri(q + 1, r + 1, r); } }
    }
    return this;
  }
  // rows: [radius, y, nr, ny]; surface of revolution about local Y
  lathe(rows, seg = 20, ox = 0, oy = 0, oz = 0) {
    const b = this.b, T = this.tile; b.room(rows.length * (seg + 1), (rows.length - 1) * seg * 6); const s = b.n; let len = rnd() * 5, R = Math.max(...rows.map(r => r[0]));
    rows.forEach((r, j) => { if (j) len += Math.hypot(r[0] - rows[j - 1][0], r[1] - rows[j - 1][1]); for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), n = Math.sin(a); this.vtx(ox + c * r[0], oy + r[1], oz + n * r[0], c * r[2], r[3], n * r[2], a * R * T, len * T); } });
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++) { const q = s + j * (seg + 1) + i, t = q + seg + 1; if (rows[j + 1][0] > 1e-5) this.tri(q, t, t + 1); else this.tri(q, t, q + 1); if (rows[j][0] > 1e-5 && rows[j + 1][0] > 1e-5) this.tri(q, t + 1, q + 1); }
    return this;
  }
  cyl(x, y, z, r, h, seg = 16, o) { // centre; axis 'x' | 'y' | 'z'
    const ax = o?.axis; if (ax === 'x') return this.at(x, y, z, 0, () => this.cyl(0, 0, 0, r, h, seg, { ...o, axis: null }), 0, -Math.PI / 2); if (ax === 'z') return this.at(x, y, z, 0, () => this.cyl(0, 0, 0, r, h, seg, { ...o, axis: null }), Math.PI / 2);
    const k = h / 2, r2 = o?.r2 ?? r, b = Math.min(o?.b ?? 0.01, r * 0.4, h * 0.3); if (o?.open) return this.lathe([[r, -k, 1, 0], [r2, k, 1, 0]], seg, x, y, z);
    return this.lathe([[0, -k, 0, -1], [r - b, -k, 0, -1], [r, -k + b, 1, 0], [r2, k - b, 1, 0], [r2 - b, k, 0, 1], [0, k, 0, 1]], seg, x, y, z);
  }
  rod(x0, y0, z0, x1, y1, z1, r, seg = 6) { return this.tube([[x0, y0, z0], [x1, y1, z1]], r, seg); }
  tube(pts, r, seg = 6) {
    const b = this.b, T = this.tile, n = pts.length; b.room(n * (seg + 1), (n - 1) * seg * 6); const s = b.n; let len = 0;
    for (let j = 0; j < n; j++) {
      const p = pts[j], a = pts[Math.max(0, j - 1)], c = pts[Math.min(n - 1, j + 1)]; let tx = c[0] - a[0], ty = c[1] - a[1], tz = c[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let ux, uy, uz; if (Math.abs(ty) < 0.9) { ux = tz; uy = 0; uz = -tx; } else { ux = 0; uy = -tz; uz = ty; } const q = Math.hypot(ux, uy, uz); ux /= q; uy /= q; uz /= q;
      const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux; if (j) len += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
      for (let i = 0; i <= seg; i++) { const g = i / seg * Math.PI * 2, co = Math.cos(g), si = Math.sin(g), nx = ux * co + vx * si, ny = uy * co + vy * si, nz = uz * co + vz * si; this.vtx(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r, nx, ny, nz, i / seg * 6.28 * r * T, len * T); }
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const q = s + j * (seg + 1) + i, t = q + seg + 1; this.tri(q, q + 1, t); this.tri(q + 1, t + 1, t); }
    return this;
  }
  cable(a, b, sag, r = 0.012, n = 14) { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); } return this.tube(p, r, 4); }
  // Parametric surface. fn(u,v) -> [x,y,z]; normals from neighbours. two: adds a flipped copy
  grid(nu, nv, fn, su = 1, sv = 1, two = false, flip = false) {
    const P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(fn(i / nu, j / nv));
    const b = this.b, T = this.tile, w = nu + 1, ou = rnd() * 5, ov = rnd() * 5;
    for (const sg of two ? [1, -1] : [flip ? -1 : 1]) {
      b.room(w * (nv + 1), nu * nv * 6); const s = b.n;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const a = P[j * w + Math.max(0, i - 1)], c = P[j * w + Math.min(nu, i + 1)], d = P[Math.max(0, j - 1) * w + i], e = P[Math.min(nv, j + 1) * w + i], p = P[j * w + i];
        const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = e[0] - d[0], vy = e[1] - d[1], vz = e[2] - d[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) { nx = 0; ny = 1; nz = 0; }
        const k = l < 1e-9 ? 1 : sg / l; this.vtx(p[0] + nx * k * (sg < 0 ? 0.004 : 0), p[1] + ny * k * (sg < 0 ? 0.004 : 0), p[2] + nz * k * (sg < 0 ? 0.004 : 0), nx * k, ny * k, nz * k, (i / nu * su + ou) * T, (j / nv * sv + ov) * T);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = s + j * w + i, r = q + w; if (sg > 0) { this.tri(q, q + 1, r); this.tri(q + 1, r + 1, r); } else { this.tri(q, r, q + 1); this.tri(q + 1, r, r + 1); } }
    }
    return this;
  }
  // Extrude a closed counter-clockwise profile [[x,y],...] along local Z, hard edges, with fan caps (convex profiles)
  extrude(prof, d, o) {
    const b = this.b, T = this.tile, n = prof.length, h = d / 2, bv = o?.b ?? 0.01; let len = 0; const ou = rnd() * 5;
    let cx = 0, cy = 0; for (const p of prof) { cx += p[0] / n; cy += p[1] / n; }
    for (let i = 0; i < n; i++) { const p = prof[i], q = prof[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l; b.room(4, 6); const s = b.n;
      const f = Math.min(bv, l * 0.3) / l, ax = p[0] + dx * f, ay = p[1] + dy * f, bx = q[0] - dx * f, by = q[1] - dy * f;
      // smooth the corner a little by leaning end normals
      this.vtx(ax, ay, -h, nx, ny, 0, (-h + ou) * T, len * T); this.vtx(bx, by, -h, nx, ny, 0, (-h + ou) * T, (len + l) * T); this.vtx(ax, ay, h, nx, ny, 0, (h + ou) * T, len * T); this.vtx(bx, by, h, nx, ny, 0, (h + ou) * T, (len + l) * T);
      this.tri(s, s + 1, s + 2); this.tri(s + 1, s + 3, s + 2); len += l;
      const r = prof[(i + 2) % n], ex = r[0] - q[0], ey = r[1] - q[1], m = Math.hypot(ex, ey), g = Math.min(bv, m * 0.3) / m, mx = ey / m, my = -ex / m; b.room(4, 6); const t = b.n;
      this.vtx(bx, by, -h, nx, ny, 0, (-h + ou) * T, len * T); this.vtx(q[0] + ex * g, q[1] + ey * g, -h, mx, my, 0, (-h + ou) * T, len * T); this.vtx(bx, by, h, nx, ny, 0, (h + ou) * T, len * T); this.vtx(q[0] + ex * g, q[1] + ey * g, h, mx, my, 0, (h + ou) * T, len * T);
      this.tri(t, t + 1, t + 2); this.tri(t + 1, t + 3, t + 2); }
    if (!o?.nocap) for (const sg of [1, -1]) { b.room(n + 1, n * 3); const s = b.n; this.vtx(cx, cy, sg * h, 0, 0, sg, cx * T, cy * T); for (const p of prof) this.vtx(p[0], p[1], sg * h, 0, 0, sg, (p[0] + ou) * T, p[1] * T); for (let i = 0; i < n; i++) { const a = s + 1 + i, c = s + 1 + (i + 1) % n; if (sg > 0) this.tri(s, a, c); else this.tri(s, c, a); } }
    return this;
  }
  quad(a, b, c, d, uv) { // counter-clockwise a b c d; uv [u0,v0,u1,v1]
    const g = this.b; g.room(4, 6); const s = g.n, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const w = Math.hypot(ux, uy, uz) * this.tile, h = Math.hypot(vx, vy, vz) * this.tile, [u0, v0, u1, v1] = uv || [0, 0, w, h];
    this.vtx(...a, nx, ny, nz, u0, v0); this.vtx(...b, nx, ny, nz, u1, v0); this.vtx(...c, nx, ny, nz, u1, v1); this.vtx(...d, nx, ny, nz, u0, v1); this.tri(s, s + 1, s + 2); this.tri(s, s + 2, s + 3); return this;
  }
  // Decal/screen: centre, facing local +Z after ry (and rx = -PI/2 for floors)
  card(x, y, z, w, h, uv, ry = 0, rx = 0, rz = 0) { return this.at(x, y, z, ry, () => this.at(0, 0, 0, 0, () => this.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], uv), 0, rz), rx); }
  // ---- colliders (translation + yaw taken from the current matrix)
  col(x, y, z, sx, sy, sz, material = 'concrete', ry = 0) { const e = this.m.elements, c = new THREE.Vector3(x, y, z).applyMatrix4(this.m); this.colliders++; return this.ph.addBox({ center: c, half: new THREE.Vector3(sx / 2, sy / 2, sz / 2), yaw: Math.atan2(e[8], e[0]) + ry, material }); }
  solid(x, y, z, sx, sy, sz, material, o) { this.box(x, y, z, sx, sy, sz, o); this.col(x, y, z, sx, sy, sz, material, o?.ry || 0); return this; }

  // Distance-field ambient occlusion from the colliders, plus the ground plane and interior volumes.
  bakeAO(rooms, skip) {
    const ph = this.ph;
    const sdf = (x, y, z) => { let d = y; for (const b of ph.query(x, z, 1.3)) { const dx = x - b.x, dz = z - b.z, qx = Math.abs(b.c * dx - b.s * dz) - b.hx, qy = Math.abs(y - b.y) - b.hy, qz = Math.abs(b.s * dx + b.c * dz) - b.hz; const ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0, oz = qz > 0 ? qz : 0, o = Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(0, Math.max(qx, qy, qz)); if (o < d) d = o; } return d; };
    for (const name in this.bufs) {
      if (skip.includes(name)) continue; const b = this.bufs[name], n = b.n; let lx = 1e9, ly = 0, lz = 0, lnx = 0, lny = 0, lnz = 0, last = 1;
      for (let i = 0; i < n; i++) {
        const j = i * 3, pl = b.pull?.get(i), x = b.p[j] + (pl ? pl[0] : 0), y = b.p[j + 1] + (pl ? pl[1] : 0), z = b.p[j + 2] + (pl ? pl[2] : 0), nx = b.no[j], ny = b.no[j + 1], nz = b.no[j + 2]; if (Math.abs(x) > 47 || Math.abs(z) > 47) continue;
        let a; if (Math.abs(x - lx) + Math.abs(y - ly) + Math.abs(z - lz) < 0.03 && nx * lnx + ny * lny + nz * lnz > 0.95) a = last; else {
          a = 1; const s0 = Math.min(0, sdf(x, y, z)); for (const [d, w] of [[0.18, 0.26], [0.55, 0.28], [1.2, 0.26]]) { const s = sdf(x + nx * d, y + ny * d, z + nz * d) - s0; a -= w * Math.min(1, Math.max(0, d - s) / d); }
          const hy = Math.max(0, 1 - y / 1.4); if (ny < 0.5) a *= 1 - 0.3 * hy * hy;
          for (const r of rooms) { const ix = r.hx - Math.abs(x + nx * 0.15 - r.x), iz = r.hz - Math.abs(z + nz * 0.15 - r.z); if (ix > 0 && iz > 0 && y < r.top && y > (r.bot || 0)) { a *= r.ao; break; } }
          a = Math.max(0.06, a); lx = x; ly = y; lz = z; lnx = nx; lny = ny; lnz = nz; last = a; }
        b.c[i * 4 + 3] *= a;
      }
    }
  }
  geometry(name) {
    const b = this.bufs[name], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.p.slice(0, b.n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.no.slice(0, b.n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(b.uv.slice(0, b.n * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(b.c.slice(0, b.n * 4), 4, true)); if (b.ext) g.setAttribute('ext', new THREE.BufferAttribute(new Float32Array(b.ext), 4)); if (b.lit) g.setAttribute('lit', new THREE.BufferAttribute(b.lit, 4, true)); g.setIndex(new THREE.BufferAttribute(b.i.slice(0, b.k), 1)); g.computeBoundingSphere(); return g;
  }
}
