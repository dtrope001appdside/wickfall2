// Static world made of boxes (optional yaw). Player and enemies are upright cylinders.
import * as THREE from 'three';
const STEP = 0.42, CELL = 6;
export function createPhysics() {
  const boxes = [], grid = new Map(), big = [];
  const key = (i, j) => i * 4096 + j;
  let stamp = 0;
  function addBox({ center, half, yaw = 0, material = 'concrete' }) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const ex = Math.abs(c) * half.x + Math.abs(s) * half.z, ez = Math.abs(s) * half.x + Math.abs(c) * half.z;
    const b = { x: center.x, y: center.y, z: center.z, hx: half.x, hy: half.y, hz: half.z, c, s, ex, ez, material, stamp: 0 };
    boxes.push(b); file(b); return b;
  }
  // a box that moves is taken out of its old cells first
  function moveBox(b, x, y, z) { for (const l of grid.values()) { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } b.x = x; b.y = y; b.z = z; file(b); }
  function file(b) {
    const { ex, ez } = b;
    if (ex > 25 && ez > 25) { if (!big.includes(b)) big.push(b); return b; }
    for (let i = Math.floor((b.x - ex) / CELL); i <= Math.floor((b.x + ex) / CELL); i++)
      for (let j = Math.floor((b.z - ez) / CELL); j <= Math.floor((b.z + ez) / CELL); j++) {
        const k = key(i + 500, j + 500); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(b);
      }
    return b;
  }
  const near = [];
  function query(x, z, r) {
    near.length = 0; stamp++;
    for (const b of big) near.push(b);
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
        const l = grid.get(key(i + 500, j + 500)); if (!l) continue;
        for (const b of l) if (b.stamp !== stamp) { b.stamp = stamp; near.push(b); }
      }
    return near;
  }
  // Rotation convention matches THREE rotation.y = yaw
  const lx = (b, dx, dz) => b.c * dx - b.s * dz, lz = (b, dx, dz) => b.s * dx + b.c * dz;
  function overlap(b, x, z, r) { // does a circle touch the box footprint?
    const dx = x - b.x, dz = z - b.z, u = lx(b, dx, dz), v = lz(b, dx, dz);
    const qx = Math.max(0, Math.abs(u) - b.hx), qz = Math.max(0, Math.abs(v) - b.hz);
    return qx * qx + qz * qz < r * r;
  }
  function move(pos, vel, dt, radius, height) {
    const n = Math.max(1, Math.ceil(Math.hypot(vel.x, vel.y, vel.z) * dt / (radius * 0.6)));
    const h = dt / n; let grounded = false;
    for (let k = 0; k < n; k++) {
      pos.x += vel.x * h; pos.z += vel.z * h;
      const list = query(pos.x, pos.z, radius + 1);
      for (let it = 0; it < 2; it++) for (const b of list) {
        const top = b.y + b.hy, bot = b.y - b.hy;
        if (top <= pos.y + (vel.y <= 0.5 ? STEP : 0.02) || bot >= pos.y + height) continue;
        const dx = pos.x - b.x, dz = pos.z - b.z, u = lx(b, dx, dz), v = lz(b, dx, dz);
        const cu = Math.max(-b.hx, Math.min(b.hx, u)), cv = Math.max(-b.hz, Math.min(b.hz, v));
        let nu = u - cu, nv = v - cv, d = Math.hypot(nu, nv);
        if (d >= radius) continue;
        let push;
        if (d > 1e-6) { nu /= d; nv /= d; push = radius - d; }
        else {
          const px = b.hx - Math.abs(u), pz = b.hz - Math.abs(v);
          if (px < pz) { nu = Math.sign(u) || 1; nv = 0; push = px + radius; } else { nu = 0; nv = Math.sign(v) || 1; push = pz + radius; }
        }
        const wx = b.c * nu + b.s * nv, wz = -b.s * nu + b.c * nv;
        pos.x += wx * push; pos.z += wz * push;
        const vn = vel.x * wx + vel.z * wz; if (vn < 0) { vel.x -= wx * vn; vel.z -= wz * vn; }
      }
      const oldY = pos.y; pos.y += vel.y * h;
      let floor = 0;
      for (const b of list) {
        if (!overlap(b, pos.x, pos.z, radius * 0.75)) continue;
        const top = b.y + b.hy, bot = b.y - b.hy;
        if (top <= oldY + STEP && top > floor) floor = top;
        else if (vel.y > 0 && bot >= oldY + height - 0.05 && pos.y + height > bot) { pos.y = bot - height; vel.y = 0; }
      }
      if (vel.y <= 0 && pos.y <= floor + (vel.y > -3 ? 0.04 : 0)) { pos.y = floor; vel.y = 0; grounded = true; }
    }
    return { grounded };
  }
  function cast(o, d, max) {
    let best = max, hit = null, ax = 0, sg = 1;
    const t0 = d.y < -1e-6 ? -o.y / d.y : Infinity;
    if (t0 >= 0 && t0 < best) { best = t0; hit = 'ground'; }
    const test = b => {
      if (b.ghost) return; // stops feet, not bullets or eyes
      const dx = o.x - b.x, dz = o.z - b.z;
      const ou = lx(b, dx, dz), ov = lz(b, dx, dz), oy = o.y - b.y, du = lx(b, d.x, d.z), dv = lz(b, d.x, d.z);
      let tn = 0, tf = best, a = -1, sgn = 1, ok = true;
      for (let i = 0; i < 3; i++) {
        const p = i === 0 ? ou : i === 1 ? oy : ov, q = i === 0 ? du : i === 1 ? d.y : dv, e = i === 0 ? b.hx : i === 1 ? b.hy : b.hz;
        if (Math.abs(q) < 1e-9) { if (Math.abs(p) > e) { ok = false; break; } continue; }
        let t1 = (-e - p) / q, t2 = (e - p) / q, s = -1; if (t1 > t2) { const t = t1; t1 = t2; t2 = t; s = 1; }
        if (t1 > tn) { tn = t1; a = i; sgn = s; } if (t2 < tf) tf = t2;
        if (tn > tf) { ok = false; break; }
      }
      if (ok && a >= 0 && tn < best) { best = tn; hit = b; ax = a; sg = sgn; }
    };
    stamp++; for (const b of big) test(b);
    let i = Math.floor(o.x / CELL), j = Math.floor(o.z / CELL), t = 0; const si = d.x > 0 ? 1 : -1, sj = d.z > 0 ? 1 : -1, di = Math.abs(d.x) < 1e-9 ? Infinity : CELL / Math.abs(d.x), dj = Math.abs(d.z) < 1e-9 ? Infinity : CELL / Math.abs(d.z);
    let ti = di === Infinity ? Infinity : ((i + (si > 0 ? 1 : 0)) * CELL - o.x) / d.x, tj = dj === Infinity ? Infinity : ((j + (sj > 0 ? 1 : 0)) * CELL - o.z) / d.z;
    for (let k = 0; k < 90 && t <= best; k++) {
      const l = grid.get(key(i + 500, j + 500)); if (l) for (const b of l) if (b.stamp !== stamp) { b.stamp = stamp; test(b); }
      if (ti < tj) { t = ti; ti += di; i += si; } else { t = tj; tj += dj; j += sj; } if (t === Infinity) break;
    }
    return hit ? { t: best, hit, ax, sg } : null;
  }
  function raycast(o, d, max = 200) {
    const r = cast(o, d, max); if (!r) return null;
    const n = new THREE.Vector3(0, 1, 0), b = r.hit;
    if (b !== 'ground') {
      if (r.ax === 1) n.set(0, r.sg, 0); else { const nu = r.ax === 0 ? r.sg : 0, nv = r.ax === 2 ? r.sg : 0; n.set(b.c * nu + b.s * nv, 0, -b.s * nu + b.c * nv); }
    }
    return { point: new THREE.Vector3().copy(o).addScaledVector(d, r.t), normal: n, distance: r.t, material: b === 'ground' ? 'dirt' : b.material };
  }
  const _d = new THREE.Vector3();
  function lineOfSight(a, b) { _d.subVectors(b, a); const l = _d.length(); if (l < 1e-4) return true; _d.divideScalar(l); return !cast(a, _d, l - 0.05); }
  return { boxes, moveBox, addBox, move, raycast, lineOfSight, overlap, query };
}
