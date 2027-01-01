// Procedural animation and ragdoll. Bone matrices are written directly in world space.
import * as THREE from 'three';
import { BONES, B, J, LEN, WEAPON, WRIST, SCALE } from './enemies-model.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
export const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V(), _a = V(), _b = V(), _c = V(), _d = V(), _f = V(), _g = V(), _kp = V(), _q = Q(), _q2 = Q(), _q3 = Q();
const euler = (q, y, p, r = 0) => q.setFromEuler(_e.set(p, y, r, 'YXZ'));
// rotation that takes x to the hinge axis and -y to the limb direction
function basis(q, axis, dir) { _y.copy(dir).multiplyScalar(-1).normalize(); _x.copy(axis).addScaledVector(_y, -axis.dot(_y)).normalize(); _z.crossVectors(_x, _y); return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); }
function torsoBasis(q, right, up) { _y.copy(up).normalize(); _x.copy(right).addScaledVector(_y, -right.dot(_y)).normalize(); _z.crossVectors(_x, _y); return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); }
// bind rotations of the limbs, inverted
const BI = {}; {
  const mk = (a, b, axis) => basis(Q(), axis, b.clone().sub(a)).invert();
  for (const s of ['L', 'R']) {
    const ax = V().crossVectors(_a.subVectors(J['el' + s], J['sh' + s]), _b.subVectors(J['wr' + s], J['el' + s])).normalize();
    BI['ua' + s] = mk(J['sh' + s], J['el' + s], ax); BI['fa' + s] = mk(J['el' + s], J['wr' + s], ax);
    const X = new THREE.Vector3(1, 0, 0); BI['th' + s] = mk(J['hip' + s], J['kn' + s], X); BI['sh' + s] = mk(J['kn' + s], J['an' + s], X);
  }
}
const off = (a, b) => J[a].clone().sub(J[b]);
const O = { spine: off('spine', 'pelvis'), chest: off('chest', 'spine'), neck: off('neck', 'chest'), head: off('head', 'neck'), hipL: off('hipL', 'pelvis'), hipR: off('hipR', 'pelvis'), shL: off('shL', 'chest'), shR: off('shR', 'chest'), ballL: off('ballL', 'anL'), ballR: off('ballR', 'anR') };
O.neck.y -= 0.026;
const midHip = J.hipL.clone().add(J.hipR).multiplyScalar(0.5), midSh = J.shL.clone().add(J.shR).multiplyScalar(0.5), OP = J.pelvis.clone().sub(midHip), OC = J.chest.clone().sub(midSh), HEADC = new THREE.Vector3(0, 0.105, -0.005);
const BINDP = { pelvis: J.pelvis, spine: J.spine, chest: J.chest }; for (const s of ['L', 'R']) Object.assign(BINDP, { ['ua' + s]: J['sh' + s], ['fa' + s]: J['el' + s], ['th' + s]: J['hip' + s], ['sh' + s]: J['kn' + s] });
export function makeSkeleton() {
  const bind = { pelvis: J.pelvis, spine: J.spine, chest: J.chest, neck: J.neck, head: J.head }; for (const s of ['L', 'R']) Object.assign(bind, { ['ua' + s]: J['sh' + s], ['fa' + s]: J['el' + s], ['th' + s]: J['hip' + s], ['sh' + s]: J['kn' + s], ['ft' + s]: J['an' + s], ['to' + s]: J['ball' + s] });
  const bones = BONES.map(n => { const b = new THREE.Bone(); b.name = n; b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
  return new THREE.Skeleton(bones, BONES.map(n => { const p = bind[n]; return p ? new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z) : new THREE.Matrix4(); }));
}
const SOLE = [[-0.09, 0.07], [-0.088, -0.2], [0.09, 0.05]], HAND_R = new THREE.Vector3(0.01, -0.06, 0.01), HAND_L = new THREE.Vector3(0, -0.035, 0);
const SIDES = ['L', 'R'];
// Starts of a fall. Speeds in m/s per unit of impulse, legs: seconds before each knee gives way, dir: which way the trunk tips.
const FALL = {
  thrown: { hip: 1.2, chest: 1.65, head: 1, arm: 1, knee: 0.4, kick: 0.35, lift: 0.7, legs: [0.1, 0.2], topple: 9, dir: 1 }, // off the feet, onto the back
  pitch: { hip: 0.8, chest: 1.3, head: 1, arm: 0.8, knee: 0.45, kick: 0.4, lift: 0.4, legs: [0.03, 0.12], topple: 9, dir: 1 }, // face down
  twist: { hip: 0.9, chest: 1.45, head: 1, arm: 1, knee: 0.3, kick: 0.55, lift: 0.5, legs: [0.03, 0.16], topple: 9, dir: 1 }, // a shoulder is whipped round
  side: { hip: 0.9, chest: 1.6, head: 1.1, arm: 1, knee: 0.3, kick: 0.55, lift: 0.4, legs: [0.03, 0.16], topple: 9, dir: 1 },
  fold: { hip: 1.5, chest: 0.5, head: -0.2, arm: 0.2, knee: 0.5, kick: 0, lift: 0.2, legs: [0.08, 0.12], topple: 9, dir: -1 }, // doubles up over the hit
  drop: { hip: 0.3, chest: 0.6, head: 2, arm: 0.2, knee: 0, kick: 0.3, lift: 0, legs: [0, 0.07], topple: 8, dir: 1 },
  soft: { hip: 0.1, chest: 0.3, head: 0.4, arm: 0.1, knee: 0, kick: 0, lift: 0, legs: [0, 0.03], topple: 7, dir: 1 }, // already on the knees: tips over
  blast: { hip: 1, chest: 1, head: 1, arm: 1, knee: 1, kick: 0, lift: 0.4, legs: [0.05, 0.12], topple: 8, dir: 1 }
};
export class Rig {
  constructor() {
    this.skeleton = makeSkeleton(); this.M = this.skeleton.bones.map(b => b.matrixWorld);
    this.j = {}; for (const n of ['pelvis', 'spine', 'chest', 'neck', 'head', 'headC', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'hipL', 'hipR', 'knL', 'knR', 'anL', 'anR', 'baL', 'baR', 'muzzle', 'gun']) this.j[n] = V();
    this.q = {}; for (const n of ['pelvis', 'spine', 'chest', 'neck', 'head', 'gun', 'relL', 'relR', 'uaL', 'uaR', 'faL', 'faR', 'ftL', 'ftR']) this.q[n] = Q();
    this.feet = [0, 1].map(() => ({ p: V(), from: V(), yaw: 0, fromYaw: 0, t: 1, down: true, pitch: 0, lift: 0, y: 0 }));
    this.S = 1; this.in = { position: V(), vel: V(), plant: null }; this.plant = (p, sp) => this.out && this.out.plant && this.out.plant(_g.copy(p).multiplyScalar(this.S), sp * this.S);
  }
  // The motion runs in the common body proportions (world units divided by S). Joints and bone matrices are then scaled to world size.
  input(o) { const n = this.in, p = n.position, v = n.vel; Object.assign(n, o); n.position = p.copy(o.position).divideScalar(this.S); n.vel = v.copy(o.vel).divideScalar(this.S); n.plant = this.plant; this.out = o; return n; }
  toWorld() { const S = this.S; if (S === 1) return; for (const n in this.j) if (!this.dead || n !== 'muzzle') this.j[n].multiplyScalar(S); for (const m of this.M) { const e = m.elements; for (let i = 0; i < 15; i++) if ((i & 3) < 3) e[i] *= S; } }
  reset(type, at, yaw) {
    this.S = SCALE[type]; const pos = V().copy(at).divideScalar(this.S); this.over = this.drop = this.limp = this.kneel = this.hunch = this.clutch = this.sit = 0;
    this.type = type; this.W = WEAPON[type]; this.phase = Math.random(); this.hips = yaw; this.crouch = 0; this.aim = 0; this.sprint = 0; this.move = 0; this.run = 0; this.lean = 0; this.leanR = 0; this.rec = 0; this.recV = 0; this.recY = 0; this.fl = [0, 0, 0, 0, 0, 0]; this.vx = this.vz = 0; this.t = Math.random() * 50; this.dead = null; this.side = 0; this.y = pos.y;
    this.gunYaw = yaw; this.gunPitch = 0; this.bulk = type === 'heavy' ? 1 : 0; this.light = type === 'rusher' ? 1 : 0;
    this.feet.forEach((f, i) => { this.rest(i, pos, yaw, f.p); f.from.copy(f.p); f.yaw = f.fromYaw = yaw; f.t = 1; f.down = true; f.pitch = f.lift = 0; f.y = pos.y; });
  }
  rest(i, pos, yaw, out) { // standing foot position: left foot forward, wider when crouched
    const s = i ? 1 : -1, c = this.crouch, x = s * lerp(0.13 + this.aim * 0.025 + this.bulk * 0.025, 0.15, c), z = i ? lerp(0.13 + this.aim * 0.06, 0.3, c) : lerp(-0.13 - this.aim * 0.05, -0.2, c), cy = Math.cos(yaw), sy = Math.sin(yaw);
    return out.set(pos.x + x * cy + z * sy, pos.y, pos.z - x * sy + z * cy);
  }
  recoil(k) { this.recV += k; this.recY += (Math.random() - 0.5) * k * 0.4; }
  // dir: world direction the hit travels
  flinch(dir, k, yaw, head) { const c = Math.cos(yaw), s = Math.sin(yaw), f = -(dir.x * s + dir.z * c), r = dir.x * c - dir.z * s; this.fl[3] -= f * k * (head ? 1.8 : 1); this.fl[4] -= r * k; this.fl[5] -= (r * 0.8 + (Math.random() - 0.5) * 0.8) * k; }
  /* o: position, vel, yaw, aimYaw, aimPitch, aiming, crouch, sprint, reload (0..1 or -1), look, side(-1..1 peek lean), plant(callback) */
  pose(o, dt) { this.solve(this.input(o), dt); this.toWorld(); }
  solve(o, dt) {
    const j = this.j, q = this.q, vel = o.vel, sp = Math.hypot(vel.x, vel.z); this.t += dt; const T = this.t;
    this.crouch = damp(this.crouch, o.crouch ? 1 : 0, 7.5, dt); this.aim = damp(this.aim, o.aiming ? 1 : 0, 9, dt); this.sprint = damp(this.sprint, o.sprint ? 1 : 0, 7, dt); this.side = damp(this.side, o.side || 0, 7, dt); this.y = damp(this.y, o.position.y, 14, dt);
    this.kneel = damp(this.kneel, o.kneel || 0, 7, dt); this.hunch = damp(this.hunch, o.hunch || 0, 9, dt); this.clutch = damp(this.clutch, o.clutch ? 1 : 0, 8, dt); this.sit = o.sit ? Math.min(1, this.sit + dt / 0.75) : 0; const kn = smooth(this.kneel), hu = this.hunch, si = this.sit * this.sit * (3 - 2 * this.sit), lay = o.lay || 0;
    const run = this.run = damp(this.run, smooth((sp - 2) / 1.8), 8, dt), mv = this.move = damp(this.move, smooth(sp / 0.8), 9, dt), cr = this.crouch;
    // acceleration drives the lean
    const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), vf = -(vel.x * sy + vel.z * cy), vr = vel.x * cy - vel.z * sy, h = Math.max(dt, 1e-3);
    this.lean = damp(this.lean, clamp((vf - this.vz) / h * 0.02, -0.16, 0.2) + vf * 0.022, 6, dt); this.leanR = damp(this.leanR, clamp((vr - this.vx) / h * (0.016 + 0.01 * this.bulk), -0.18, 0.18) + vr * (0.014 + 0.02 * this.bulk), 6, dt); this.vz = damp(this.vz, vf, 14, dt); this.vx = damp(this.vx, vr, 14, dt);
    // hips follow the direction of travel, the chest keeps the aim
    let turn = 0; if (sp > 0.4) { let r = wrap(Math.atan2(-vel.x, -vel.z) - o.yaw); if (Math.abs(r) > 1.85) r = wrap(r + Math.PI); turn = clamp(r, -1.05, 1.05); }
    this.hips = o.yaw + wrap(this.hips - o.yaw); this.hips = damp(this.hips, o.yaw + turn, 8, dt); this.hips = o.yaw + clamp(this.hips - o.yaw, -1.2, 1.2);
    // ---- gait
    // A planted foot that ends up far out to the side, or far behind, speeds the cycle up so that it is lifted early.
    const rx = Math.cos(this.hips), rz = -Math.sin(this.hips), crs = clamp((Math.abs(vel.x * rx + vel.z * rz) - 0.9) / 0.8, 0, 1); /* fast sideways: the feet may cross */ let over = 0;
    for (let i = 0; i < 2; i++) { const F = this.feet[i]; if (!F.down) continue; const dx = F.p.x - o.position.x, dz = F.p.z - o.position.z, lat = Math.abs(dx * rx + dz * rz - (i ? 0.07 : -0.07)) * (1 + 0.25 * crs), lon = Math.abs(dz * rx - dx * rz); over = Math.max(over, clamp((lat - 0.2) / 0.2, 0, 1), clamp((lon - lerp(0.5, 0.68, run)) / 0.25, 0, 1)); }
    this.over = damp(this.over, over, 18, dt);
    const f = this.bulk ? 0.82 + 0.27 * sp : 0.72 + 0.155 * sp, duty = lerp(0.62, 0.34, run), sw = 1 - duty, moving = sp > 0.3, st = duty / f; if (moving) this.phase = (this.phase + dt * f * (1 + 1.7 * this.over) * 1) % 1; // a hurt leg is taken off the ground in a hurry
    for (let i = 0; i < 2; i++) {
      const F = this.feet[i], s = i ? 1 : -1, ph = (this.phase + i * 0.5) % 1;
      if (moving) {
        if (ph < sw) {
          if (F.down) { F.down = false; F.from.copy(F.p); F.fromYaw = F.yaw; F.t = ph / sw; }
          const t = Math.max(F.t, ph / sw); F.t = t; const left = (1 - t) * sw / f + st * 0.47, w = s * lerp(0.1, 0.055, run);
          _a.set(o.position.x + vel.x * left + w * Math.cos(this.hips), 0, o.position.z + vel.z * left - w * Math.sin(this.hips));
          const N = this.feet[1 - i]; if (N.down) { // land beside the other foot, never crossed over or in a split
            const dx = _a.x - N.p.x, dz = _a.z - N.p.z, la = (dx * rx + dz * rz) * s, lo = dz * rx - dx * rz, m = lerp(0.82, 1.4, run), a = clamp(la, lerp(0.09, -0.3, crs), 0.5) * s, c = clamp(lo, -m, m); _a.x = N.p.x + a * rx - c * rz; _a.z = N.p.z + a * rz + c * rx; }
          const e = smooth(t) * 0.75 + t * 0.25; F.p.x = lerp(F.from.x, _a.x, e); F.p.z = lerp(F.from.z, _a.z, e); F.yaw = F.fromYaw + wrap(this.hips - F.fromYaw) * smooth(t * 1.3); F.y = o.position.y;
          F.lift = Math.sin(Math.PI * Math.pow(t, lerp(0.8, 0.72, run))) * lerp(0.075 + 0.05 * cr, 0.34, run) * mv; F.pitch = lerp(lerp(-0.75, -1.15, run), lerp(0.3, 0.12, run), smooth(t * 1.15)) * mv;
        } else {
          if (!F.down) { F.down = true; F.t = 1; if (o.plant) o.plant(F.p, sp); }
          const u = (ph - sw) / duty; F.lift = 0; F.pitch = (u < 0.16 ? lerp(lerp(0.3, 0.1, run), 0, u / 0.16) : u > 0.5 ? -smooth((u - 0.5) / 0.5) * lerp(0.75, 1.15, run) : 0) * mv;
        }
      } else {
        const O2 = this.feet[1 - i]; this.rest(i, o.position, o.yaw + (i ? -0.5 : 0.05), _a);
        const err = Math.hypot(_a.x - F.p.x, _a.z - F.p.z), ty = o.yaw + (i ? -0.55 : 0.08);
        if (F.t >= 1 && !((o.kneel || o.sit) && F.down) && (err > 0.09 || Math.abs(wrap(ty - F.yaw)) > 0.5 || !F.down) && (O2.t >= 1 || !F.down)) { F.t = 0; F.from.copy(F.p); F.fromYaw = F.yaw; F.down = true; F.h = clamp(0.03 + err * 0.12, 0.03, 0.09); if (F.lift > 0.02) F.l0 = F.lift; else F.l0 = 0; }
        if (F.t < 1) { if (!F.down) { F.down = true; F.from.copy(F.p); F.fromYaw = F.yaw; F.l0 = F.lift; F.t = 0; F.h = 0.03; } F.t = Math.min(1, F.t + dt / (0.3 - 0.1 * clamp(((F.h || 0.04) - 0.05) / 0.04, 0, 1))); const t = F.t; F.p.x = lerp(F.from.x, _a.x, smooth(t)); F.p.z = lerp(F.from.z, _a.z, smooth(t)); F.yaw = F.fromYaw + wrap(ty - F.fromYaw) * smooth(t); F.lift = Math.sin(Math.PI * t) * (F.h || 0.04) + (F.l0 || 0) * (1 - smooth(t)); F.y = o.position.y; }
        F.pitch = damp(F.pitch, i ? -0.95 * cr : 0, 12, dt);
      }
    }
    // hard limit on the sideways gap: the foot that is further from the body drags the last few centimetres
    { const [P, N] = this.feet, dx = N.p.x - P.p.x, dz = N.p.z - P.p.z, la = dx * rx + dz * rz, ex = Math.abs(la) - 0.64; if (ex > 0) { const k = Math.sign(la) * Math.min(ex, dt * (this.bulk ? 4 : 7)), far = i => { const F = this.feet[i]; return F.down ? Math.abs((F.p.x - o.position.x) * rx + (F.p.z - o.position.z) * rz) : 9; }, F = far(1) > far(0) ? N : P, q = F === N ? -k : k; F.p.x += rx * q; F.p.z += rz * q; } }
    // ---- pelvis
    const w1 = (this.phase - (sw + duty / 2)) * Math.PI * 4, amp = lerp(0.018, -0.034, run) * mv, tw = Math.cos((this.phase - sw) * Math.PI * 2) * lerp(0.1, 0.2, run) * mv * Math.sign(vf + 0.3 || 1), sway = Math.cos((this.phase - (sw + duty / 2)) * Math.PI * 2) * lerp(0.022, 0.012, run) * mv, br = Math.sin(T * 1.55);
    const hip = lerp(lerp(lerp(0.905 - 0.03 * this.aim, 0.855, run * 0.9), moving ? 0.62 : 0.5, cr), 0.475, kn) * (1 - si) + 0.12 * si - hu * 0.03 * (1 - cr) + Math.cos(w1) * amp + br * 0.002 - this.bulk * 0.012 - this.light * 0.03 * (1 - cr), ch = Math.cos(this.hips), sh = Math.sin(this.hips);
    const fz = lerp(0, 0.06, cr) * (1 - mv) - 0.27 * kn + hu * 0.07 * (1 - si);
    { let want = 0; for (let i = 0; i < 2; i++) { const F = this.feet[i]; if (!F.down) continue; const s = i ? 0.09 : -0.09, d2 = (F.p.x - o.position.x - s * rx) ** 2 + (F.p.z - o.position.z - s * rz) ** 2, l = (LEN.th + LEN.sh) * 0.985; want = Math.max(want, hip - J.anL.y - Math.max(0, -Math.sin(F.pitch)) * 0.11 - Math.sqrt(Math.max(0.3, l * l - d2))); } this.drop = damp(this.drop, clamp(want, 0, 0.17) * (1 - si), 16, dt); }
    j.pelvis.set(o.position.x - sway * ch + fz * sh + this.side * 0.12 * cy, this.y + hip + 0.04 - this.drop - this.limp * (0.035 + 0.075 * mv * Math.max(0, Math.sin(this.phase * Math.PI * 2 + 0.6))), o.position.z + sway * sh + fz * ch - this.side * 0.12 * sy);
    euler(q.pelvis, this.hips - tw, -0.05 - run * 0.09 - cr * 0.18 * (1 - mv * 0.3) - this.lean * 0.4, Math.sin((this.phase - (sw + duty / 2)) * Math.PI * 2) * 0.05 * mv - this.leanR * 0.4 + this.limp * 0.13 * mv * Math.sin(this.phase * Math.PI * 2 + 0.6));
    // ---- springs
    const n = Math.max(1, Math.ceil(dt / 0.012)), d = dt / n; for (let i = 0; i < n; i++) { this.recV += (-this.rec * 420 - this.recV * 26) * d; this.rec += this.recV * d; for (let k = 0; k < 3; k++) { this.fl[k + 3] += (-this.fl[k] * 95 - this.fl[k + 3] * 11) * d; this.fl[k] += this.fl[k + 3] * d; } } this.recY = damp(this.recY, 0, 14, dt);
    const A = smooth(this.aim), S = smooth(this.sprint) * (1 - A), R = o.reload >= 0 ? smooth(Math.min(o.reload, 1 - o.reload) * 8) : 0;
    // ---- chest: bladed when aiming, leans into the gun and the movement
    const aimP = o.aimPitch * lerp(0.25, 0.62, A);
    euler(q.chest, o.yaw - 0.42 * lerp(0.35, 1, A) * (1 - S) + tw * 0.7 + this.fl[2], aimP - 0.2 * A - 0.03 - 0.12 * run - 0.3 * S - cr * 0.12 - this.light * (0.07 + 0.08 * mv) - this.lean - this.drop * 0.5 - this.limp * 0.13 - hu * 0.62 + br * 0.008 + this.rec * 0.35 + this.fl[0] - R * 0.05, -this.leanR - this.side * 0.24 + this.fl[1] + 0.03 * A + this.limp * (0.07 - 0.1 * mv * Math.sin(this.phase * Math.PI * 2 + 0.6)));
    q.spine.copy(q.pelvis).slerp(q.chest, 0.5);
    j.spine.copy(O.spine).applyQuaternion(q.pelvis).add(j.pelvis); j.chest.copy(O.chest).applyQuaternion(q.spine).add(j.spine); j.neck.copy(O.neck).applyQuaternion(q.chest).add(j.chest);
    // ---- head: looks at the target, cheek towards the stock
    const gl = (1 - A) * (1 - o.alert) * Math.sin(T * 0.7) * 0.5; euler(_q, o.look + gl + 0.04 * A + this.fl[2] * -0.6, o.aimPitch * 0.95 - 0.1 * A + this.fl[0] * -0.8 - 0.35 * R - 0.5 * hu, -0.2 * A - this.side * 0.08); q.head.copy(_q);
    euler(_q2, o.yaw, aimP - 0.58 * A - 0.12 - 0.12 * run - 0.1 * cr, -0.16 * A); q.neck.copy(q.chest).slerp(_q2, 0.65).slerp(q.head, 0.2);
    j.head.copy(O.head).applyQuaternion(q.neck).add(j.neck); j.headC.copy(HEADC).applyQuaternion(q.head).add(j.head);
    // ---- shoulders and weapon
    j.shL.copy(O.shL); j.shL.z -= 0.05 * A + 0.02; j.shL.x += 0.02 * A; j.shL.applyQuaternion(q.chest).add(j.chest); j.shR.copy(O.shR); j.shR.y += 0.012 * A; j.shR.applyQuaternion(q.chest).add(j.chest);
    this.gunYaw = o.aimYaw; this.gunPitch = o.aimPitch; const W = this.W, sw1 = Math.sin(T * 1.1) * 0.006 + Math.cos(w1 * 0.5) * 0.012 * mv, sw2 = br * 0.005 + Math.sin(w1) * 0.012 * mv;
    // shouldered
    euler(_q, o.aimYaw + sw1 + this.recY, o.aimPitch + sw2 + this.rec * 0.5, 0); _a.set(0.1 + 0.015 * this.bulk, 0.25, -0.135 - 0.05 * this.bulk).applyQuaternion(q.chest).add(j.chest); _b.set(0, W.bore - 0.02, W.butt).applyQuaternion(_q); _a.sub(_b); _a.addScaledVector(_c.set(0, 0, 1).applyQuaternion(_q), this.rec * 0.22);
    // low ready
    euler(_q2, o.yaw + 0.42 + sw1 * 2, -0.62 + sw2 * 2 + cr * 0.2, 0.12); _b.set(0.115, 0.17, -0.155 - 0.08 * this.bulk).applyQuaternion(q.chest).add(j.chest); _b.sub(_c.set(0, W.bore - 0.03, W.butt).applyQuaternion(_q2));
    // running: held across the chest
    euler(_q3, o.yaw + 1.12 + Math.sin(w1 * 0.5) * 0.12, 0.42 + sw2 * 2, -0.35); _d.set(0.115, 0.0 + Math.cos(w1) * 0.012, -0.29 - 0.07 * this.bulk).applyQuaternion(q.chest).add(j.chest);
    q.gun.copy(_q2).slerp(_q3, S).slerp(_q, A); j.gun.copy(_b).lerp(_d, S).lerp(_a, A);
    if (R) { euler(_q2, o.yaw + 0.3, 0.2, 0.5); q.gun.slerp(_q2, R * 0.8); _a.set(0.1, 0.1, -0.3).applyQuaternion(q.chest).add(j.chest); j.gun.lerp(_a, R * 0.8); }
    // a cheer: the rifle goes up in one hand, the other fist beside it
    const ra = smooth(o.raise || 0), pu = o.pump || 0; if (ra > 0) { euler(_q2, o.yaw - 0.25, 1.12, 0.2); q.gun.slerp(_q2, ra); _a.set(0.25, 0.43 + 0.1 * pu, -0.2).applyQuaternion(q.chest).add(j.chest); j.gun.lerp(_a, ra); }
    j.muzzle.set(0, W.bore, W.muzzle).applyQuaternion(q.gun).add(j.gun);
    this.M[B.wpn].compose(j.gun, q.gun, ONE); this.M[B.haR].copy(this.M[B.wpn]); this.M[B.mag].copy(this.M[B.wpn]);
    j.wrR.copy(WRIST.R).applyQuaternion(q.gun).add(j.gun); j.wrL.copy(WRIST.L); j.wrL.y += W.bore; j.wrL.z += W.support; _f.copy(j.wrL); j.wrL.applyQuaternion(q.gun).add(j.gun);
    // reload: hand to the magazine, down to a pouch, back up, then the charging handle
    q.relL.copy(q.gun);
    if (R) {
      const t = o.reload, magP = _a.set(-0.03, -0.19, -0.06).applyQuaternion(q.gun).add(j.gun), belt = _b.set(-0.17, -0.12, -0.2).applyQuaternion(q.spine).add(j.spine), bolt = _c.set(-0.035, 0.03, 0.05).applyQuaternion(q.gun).add(j.gun), home = _d.copy(j.wrL);
      const seg = (a, b, u0, u1, arc) => { const u = smooth((t - u0) / (u1 - u0)); j.wrL.lerpVectors(a, b, u); j.wrL.addScaledVector(UP, Math.sin(u * Math.PI) * arc); };
      if (t < 0.16) seg(home, magP, 0, 0.16, -0.04); else if (t < 0.4) seg(magP, belt, 0.18, 0.4, 0); else if (t < 0.66) seg(belt, magP, 0.46, 0.66, 0); else if (t < 0.84) seg(magP, bolt, 0.7, 0.82, -0.03); else seg(bolt, home, 0.86, 1, 0.02);
      euler(_q2, o.yaw, -0.5, -1.3); q.relL.slerp(_q2, smooth(Math.min(t / 0.12, (1 - t) / 0.12)) * 0.75);
      if (t > 0.17 && t < 0.68) { _g.set(-0.03, -0.19, -0.06).applyQuaternion(q.gun).negate().add(j.wrL).add(j.gun); this.M[B.mag].compose(_g, q.gun, ONE); if (t > 0.38 && t < 0.46) this.M[B.mag].scale(_g.set(0.001, 0.001, 0.001)); }
      else if (t <= 0.17 || t < 0.7) this.M[B.mag].copy(this.M[B.wpn]);
    }
    // a wounded man lets go with the support hand and presses it on the wound
    const cl = smooth(this.clutch) * (1 - R); if (cl > 0.01) { const w = o.spot || 'belly'; if (w === 'leg') _a.set(-0.07, -0.13, -0.17).applyQuaternion(q.pelvis).add(j.pelvis); else if (w === 'arm') _a.set(0.12, -0.02, -0.2).applyQuaternion(q.chest).add(j.chest); else _a.set(0.01, 0.0, -0.235).applyQuaternion(q.spine).add(j.spine); j.wrL.lerp(_a, cl); euler(_q2, o.yaw - 0.9, -0.15, -0.5); q.relL.slerp(_q2, cl); }
    if (ra > 0) { const k = smooth(clamp(ra * 1.6 - 0.4, 0, 1)); _a.set(-0.25, lerp(0, 0.62, k) + 0.1 * pu, -0.24).applyQuaternion(q.chest).add(j.chest); j.wrL.lerp(_a, k); euler(_q2, o.yaw + 0.2, 1.3, 0); q.relL.slerp(_q2, k); }
    // empty hands that talk: o.free holds a wrist target for each hand, measured from the chest
    if (o.free) { _g.set(0.001, 0.001, 0.001); this.M[B.wpn].scale(_g); this.M[B.mag].scale(_g); euler(_q3, o.yaw, 0); for (const s of SIDES) { const r = s === 'R', w = j['wr' + s], sh = j['sh' + s]; w.copy(o.free[s]).applyQuaternion(_q3).add(j.chest); _a.subVectors(w, sh); const l = _a.length(), mx = (LEN.ua + LEN.fa) * 0.97; if (l > mx) w.copy(sh).addScaledVector(_a, mx / l);
      _a.set(r ? 0.3 : -0.3, -0.6, 0.85).applyQuaternion(_q3); this.ik(sh, w, LEN.ua, LEN.fa, _a, j['el' + s], _f, false); _a.subVectors(w, j['el' + s]).normalize(); _b.set(0, 0, -0.5).applyQuaternion(_q3); euler(_q2, Math.atan2(-_a.x - _b.x, -_a.z - _b.z), Math.asin(clamp(_a.y, -1, 1)), r ? 0.35 : -0.35); if (r) { _c.copy(WRIST.R).applyQuaternion(_q2); this.M[B.haR].compose(_g.subVectors(w, _c), _q2, ONE); } else q.relL.copy(_q2); } _f.copy(WRIST.L); _f.y += W.bore; _f.z += W.support; }
    // keep the support hand within reach by sliding it back along the gun
    { const mx = (LEN.ua + LEN.fa) * 0.985; _a.subVectors(j.wrL, j.shL); const l2 = _a.lengthSq(); if (l2 > mx * mx) { if (R || cl > 0.02 || ra > 0 || o.free) j.wrL.copy(j.shL).addScaledVector(_a, mx / Math.sqrt(l2)); else { _c.set(0, 0, 1).applyQuaternion(q.gun); const wc = _a.dot(_c), ds = wc * wc - l2 + mx * mx; j.wrL.addScaledVector(_c, clamp(-wc - Math.sqrt(Math.max(0, ds)), 0, 0.16)); } } }
    _a.copy(_f).applyQuaternion(q.relL); _b.subVectors(j.wrL, _a); this.M[B.haL].compose(_b, q.relL, ONE);
    // ---- arms
    for (const s of SIDES) {
      const r = s === 'R'; _a.set(r ? lerp(0.75, 0.5, S) : lerp(-0.55, -0.35, A), -1, r ? 0.25 : lerp(0.35, -0.05, A)).applyQuaternion(q.chest); if (o.free) _a.set(r ? 0.3 : -0.3, -0.6, 0.85).applyQuaternion(_q3);
      this.ik(j['sh' + s], j['wr' + s], LEN.ua, LEN.fa, _a, j['el' + s], _f, false); this.limb('ua' + s, j['sh' + s], j['el' + s], _f); this.limb('fa' + s, j['el' + s], j['wr' + s], _f);
    }
    // ---- legs
    for (let i = 0; i < 2; i++) {
      const s = SIDES[i], F0 = this.feet[i], F = si > 0.01 ? { p: _kp.set(o.position.x + (i ? 0.17 : -0.13) * cy - (0.5 + lay * (i ? o.legR : o.legL)) * sy, 0, o.position.z - (i ? 0.17 : -0.13) * sy - (0.5 + lay * (i ? o.legR : o.legL)) * cy).lerp(F0.p, 1 - Math.min(1, si * 1.7)), yaw: F0.yaw, lift: F0.lift, down: F0.down, pitch: F0.pitch * (1 - si) + 0.5 * lay } : kn > 0.01 ? { p: _kp.set(o.position.x + (i ? 0.11 : -0.12) * cy + (i ? 0.2 : 0.13) * sy, 0, o.position.z - (i ? 0.11 : -0.12) * sy + (i ? 0.2 : 0.13) * cy).lerp(F0.p, 1 - kn), yaw: F0.yaw, lift: F0.lift, down: F0.down, pitch: lerp(F0.pitch, -1.2, kn) } : F0; j['hip' + s].copy(O['hip' + s]).applyQuaternion(q.pelvis).add(j.pelvis); euler(q['ft' + s], F.yaw - (i ? 0.1 : -0.1), F.pitch); _q3.setFromAxisAngle(UP, F.yaw - (i ? 0.1 : -0.1));
      const base = this.y + F.lift; // the ball of the foot is the pivot when the heel is up, the heel when the toe is up
      const B2 = O['ball' + s]; if (F.pitch < 0) { _a.copy(B2).applyQuaternion(_q3); _b.copy(B2).applyQuaternion(q['ft' + s]); j['an' + s].set(F.p.x + _a.x - _b.x, base + J.anL.y + _a.y - _b.y, F.p.z + _a.z - _b.z); } else j['an' + s].set(F.p.x, base + J.anL.y + Math.sin(F.pitch) * 0.05, F.p.z);
      const mx = (LEN.th + LEN.sh) * 0.992, l = j['an' + s].distanceTo(j['hip' + s]); if (l > mx) j['an' + s].lerp(j['hip' + s], (l - mx) / l);
      _a.set(i ? 0.14 + cr * 0.12 : -0.14 - cr * 0.12, 0, -1).applyQuaternion(_q3); _b.set(0, 0, -1).applyQuaternion(q.pelvis); _a.lerp(_b, 0.4); if (si > 0) _a.y += 1.6 * si; this.ik(j['hip' + s], j['an' + s], LEN.th, LEN.sh, _a, j['kn' + s], _f, true); this.limb('th' + s, j['hip' + s], j['kn' + s], _f); this.limb('sh' + s, j['kn' + s], j['an' + s], _f);
      this.M[B['ft' + s]].compose(j['an' + s], q['ft' + s], ONE); j['ba' + s].copy(B2).applyQuaternion(q['ft' + s]).add(j['an' + s]);
      if (F.pitch < 0) { euler(_q2, F.yaw - (i ? 0.1 : -0.1), F.pitch * (F.down || !moving ? 0.12 : 0.6)); this.M[B['to' + s]].compose(j['ba' + s], _q2, ONE); } else this.M[B['to' + s]].compose(j['ba' + s], q['ft' + s], ONE);
    }
    this.trunk();
  }
  rest3(n, point, out) { // a world point in the rest pose of one bone
    return out.copy(point).applyMatrix4(_m.copy(this.M[B[n]]).invert()).add(BINDP[n]); }
  trunk() { const j = this.j, q = this.q, M = this.M; for (const n of ['pelvis', 'spine', 'chest', 'neck', 'head']) M[B[n]].compose(j[n], q[n], ONE); }
  limb(n, a, b, axis) { basis(_q, axis, _d.subVectors(b, a)); _q.multiply(BI[n]); if (this.q[n]) this.q[n].copy(_q); this.M[B[n]].compose(a, _q, ONE); }
  ik(a, b, l1, l2, pole, mid, axis, leg) {
    _d.subVectors(b, a); let l = _d.length() || 1e-4; const mx = (l1 + l2) * 0.999; if (l > mx) { b.copy(a).addScaledVector(_d, mx / l); l = mx; } _d.normalize(); if (l < Math.abs(l1 - l2) + 0.02) l = Math.abs(l1 - l2) + 0.02;
    _g.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize(); const c = clamp((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1), s = Math.sqrt(1 - c * c);
    mid.copy(a).addScaledVector(_d, c * l1).addScaledVector(_g, s * l1); leg ? axis.crossVectors(_d, _g) : axis.crossVectors(_g, _d);
  }
  // ---- ragdoll
  die(out, dir, power, part, physics) {
    const o = this.input(out); for (const n in this.j) this.j[n].divideScalar(this.S);
    const j = this.j, names = ['hipL', 'hipR', 'shL', 'shR', 'headC', 'elL', 'wrL', 'elR', 'wrR', 'knL', 'anL', 'baL', 'knR', 'anR', 'baR'], I = Object.fromEntries(names.map((n, i) => [n, i]));
    const P = names.map(n => ({ p: j[n].clone(), o: V(), r: 0.05, gr: false })), hv = this.bulk;
    const G = [[0, 0, 0], [0, this.W.bore, this.W.muzzle], [0, hv ? -0.13 : -0.12, -0.1], [0, 0.02, this.W.butt]].map(a => ({ p: new THREE.Vector3(...a).applyQuaternion(this.q.gun).add(j.gun), o: V(), r: 0.028, gr: false }));
    if (hv) G[2].r = 0.085;
    // The way the round travels relative to the chest picks how the fall starts.
    const push = clamp(power, 0.4, 7), hl = Math.hypot(dir.x, dir.z), tx = hl > 0.05 ? dir.x / hl : 0, tz = hl > 0.05 ? dir.z / hl : 0; _a.set(0, 0, -1).applyQuaternion(this.q.chest).setY(0).normalize(); const fwd = tx * _a.x + tz * _a.z, rgt = tz * _a.x - tx * _a.z, dice = Math.random(), sd = Math.random() < 0.5 ? -1 : 1;
    const kind = out.fall ? out.fall : part === 'head' ? 'drop' : push > 3.2 ? 'blast' : fwd < -0.5 ? dice < 0.5 ? 'thrown' : dice < 0.85 ? 'twist' : 'fold' : fwd > 0.5 ? dice < 0.65 ? 'pitch' : 'twist' : dice < 0.7 ? 'side' : 'twist', F = FALL[kind];
    const spin = kind === 'twist' ? sd * (3.4 + dice * 1.6) : kind === 'side' ? rgt * 1.6 : (Math.random() - 0.5) * 2, gain = kind === 'blast' ? 1 : (0.9 + 0.3 * push) * (hv ? 0.85 : 1), up = part === 'head' ? 0.25 : 0.6, jit = 0.85 + Math.random() * 0.3, near = kind === 'side' ? rgt > 0 : sd > 0, legs = near ? [F.legs[1] * jit, F.legs[0] * jit] : [F.legs[0] * jit, F.legs[1] * jit];
    const yb = o.position.y;
    P.forEach((a, i) => {
      const hgt = clamp((a.p.y - yb) / 1.5, 0, 1.1), k = kind === 'blast' ? (i < 5 ? 0.35 + 0.65 * hgt : hgt * 0.7) * push : gain * (i < 2 ? F.hip : i < 4 ? F.chest : i === 4 ? F.head : i < 9 ? F.arm : i === 9 || i === 12 ? F.knee : 0), rx = a.p.x - o.position.x, rz = a.p.z - o.position.z;
      _a.set(o.vel.x * 0.85 + dir.x * k + rz * spin * hgt, Math.max(0, dir.y) * k * up, o.vel.z * 0.85 + dir.z * k - rx * spin * hgt); if (i >= 5 && i <= 8) _a.y += F.lift; _a.x += (Math.random() - 0.5) * 0.3; _a.z += (Math.random() - 0.5) * 0.3; a.v = _a.clone();
    });
    G.forEach((a, i) => { a.v = new THREE.Vector3(o.vel.x + dir.x * push * 0.4 + (Math.random() - 0.5), 0.5 + (i - 1) * 0.2, o.vel.z + dir.z * push * 0.4 + (Math.random() - 0.5)); });
    const h = 1 / 120; for (const a of [...P, ...G]) a.o.copy(a.p).addScaledVector(a.v, -h);
    const C = [], D = (a, b, lo = 1, hi = lo, k = 1) => { const l = J2(a).distanceTo(J2(b)); C.push([I[a], I[b], l * lo, l * hi, k, 0, 0]); }, R = (a, b, lo, hi, k = 0.6) => C.push([I[a], I[b], lo, hi, k, 0, 0]);
    D('hipL', 'hipR'); D('shL', 'shR'); D('hipL', 'shL', 0.88, 1.02); D('hipR', 'shR', 0.88, 1.02); D('hipL', 'shR', 0.9, 1.02); D('hipR', 'shL', 0.9, 1.02);
    D('shL', 'headC', 0.93, 1.03); D('shR', 'headC', 0.93, 1.03); D('headC', 'hipL', kind === 'soft' ? 0.78 : 0.86, 1.02, 0.7); D('headC', 'hipR', kind === 'soft' ? 0.78 : 0.86, 1.02, 0.7);
    for (const s of SIDES) {
      D('sh' + s, 'el' + s); D('el' + s, 'wr' + s); R('sh' + s, 'wr' + s, 0.2, 0.535); D('hip' + s, 'kn' + s); D('kn' + s, 'an' + s); R('hip' + s, 'an' + s, Math.min(0.36, P[I['hip' + s]].p.distanceTo(P[I['an' + s]].p)), 0.835); D('an' + s, 'ba' + s); R('kn' + s, 'ba' + s, 0.36, 0.52); R('sh' + s, 'kn' + s, Math.min(0.62, P[I['sh' + s]].p.distanceTo(P[I['kn' + s]].p)), 1.2, 0.5); C[C.length - 1][7] = 0.86; R(s === 'L' ? 'shR' : 'shL', 'kn' + s, Math.min(0.62, P[I[s === 'L' ? 'shR' : 'shL']].p.distanceTo(P[I['kn' + s]].p)), 1.2, 0.5); C[C.length - 1][7] = 0.84; R('headC', 'wr' + s, 0.2, 9); R('hip' + s, 'wr' + s, 0.17, 9); R('hip' + s, 'el' + s, 0.18, 9); R(s === 'L' ? 'shR' : 'shL', 'el' + s, 0.24, 9); R(s === 'L' ? 'hipR' : 'hipL', 'kn' + s, 0.3, 0.6);
      const c = C.length; R('hip' + s, 'an' + s, P[I['hip' + s]].p.distanceTo(P[I['an' + s]].p) * 0.985, 9, 0.8); C[c][5] = legs[s === 'L' ? 0 : 1]; C[c][6] = 1;
    }
    // every body comes to rest its own way: a knee drawn up, both bent, an arm over the wound
    { const v = Math.random(), hi = s => { R('hip' + s, 'an' + s, 0.3, 0.44 + Math.random() * 0.16, 0.05); }; if (v < 0.3) hi('L'); else if (v < 0.6) hi('R'); else if (v < 0.75) { hi('L'); hi('R'); } if (kind !== 'blast' && Math.random() < 0.5) R('wrL', 'hipR', 0.17, 0.3, 0.06); if (Math.random() < 0.3) R('wrR', 'shL', 0.2, 0.34, 0.04); }
    R('knL', 'knR', 0.15, 0.62); R('anL', 'anR', 0.13, 0.95); R('elL', 'elR', 0.24, 9); R('baL', 'baR', 0.12, 9); R('wrL', 'wrR', 0.09, 9);
    // the wrists keep hold of the gun for a moment
    const GC = []; for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) GC.push([a, b, G[a].p.distanceTo(G[b].p)]);
    [0.12, 0.12, 0.12, 0.12, 0.125 + hv * 0.02, 0.06, 0.055, 0.06, 0.055, 0.08 + hv * 0.01, 0.075, 0.045, 0.08 + hv * 0.01, 0.075, 0.045].forEach((r, i) => { P[i].r = r; P[i].f = i === 11 || i === 14 ? 0.5 : 1; });
    // hands keep their rotation relative to the forearm, fingers follow the wrist
    for (const s of SIDES) this.q['rel' + s].copy(this.q['fa' + s]).invert().multiply(s === 'L' ? this.q.relL : this.q.gun);
    this.dead = { P, C, G, GC, I, t: 0, acc: 0, still: 0, done: false, physics, tx: tx * F.dir, tz: tz * F.dir, sx: tx, sz: tz, kick: kind === 'blast' ? 0 : gain * F.kick / 0.1, topple: F.topple, kind, hold: 0.12 + Math.random() * 0.25, gq: this.q.gun.clone().invert(), back: this.type === 'rifleman' ? 0.27 : this.type === 'heavy' ? 0.28 : 0.17, front: this.type === 'heavy' ? 0.315 : 0.232, boxes: [], fy: yb / this.S };
    this.dead.gb = this.gunBasis(G, Q()).invert().multiply(this.q.gun);
  }
  gunBasis(G, q) { _a.subVectors(G[3].p, G[1].p); _b.subVectors(G[2].p, G[0].p); _c.crossVectors(_b, _a); return torsoBasis(q, _c, _d.copy(_b).multiplyScalar(-1).addScaledVector(_a, _b.dot(_a) / _a.lengthSq())); }
  ragdoll(dt) { this.simulate(dt); this.toWorld(); }
  simulate(dt) {
    const D = this.dead, { P, C, G, GC, I } = D; if (!D.done) {
      D.t += dt; D.acc = Math.min(0.05, D.acc + dt); const h = 1 / 120, c = P[0].p; let e = 0;
      const S = this.S, near = D.physics.query(c.x * S, c.z * S, 1.6); D.boxes.length = 0; for (const b of near) if (b.y - b.hy < (c.y + 1.4) * S) D.boxes.push(S === 1 ? b : { x: b.x / S, y: b.y / S, z: b.z / S, hx: b.hx / S, hy: b.hy / S, hz: b.hz / S, c: b.c, s: b.s });
      while (D.acc >= h) {
        D.acc -= h; e = 0; const t = D.t;
        for (const L of [P, G]) for (const a of L) { const p = a.p, o = a.o, k = a.gr ? 0.9 : 0.998, vx = clamp((p.x - o.x) * k, -0.09, 0.09), vy = clamp((p.y - o.y) * 0.999, -0.09, 0.07), vz = clamp((p.z - o.z) * k, -0.09, 0.09); o.copy(p); p.x += vx; p.y += vy - 9.81 * h * h; p.z += vz; a.gr = false; e = Math.max(e, vx * vx + vy * vy + vz * vz); }
        // the hit keeps pushing the chest for a tenth of a second, then the loose trunk tips over instead of balancing on the hips
        { const h2 = h * h; if (t < 0.1 && D.kick) for (let i = 2; i < 5; i++) { P[i].p.x += D.sx * D.kick * h2; P[i].p.z += D.sz * D.kick * h2; }
          _c.addVectors(P[2].p, P[3].p).sub(P[0].p).sub(P[1].p).normalize(); const u = clamp((_c.y - 0.3) * 2, 0, 1) * clamp((t - 0.1) * 5, 0, 1); if (t < 1.6 && u > 0) { const a = D.topple * u * clamp((1.05 - P[0].p.y) * 2.2, 0.15, 1) * h2; for (let i = 2; i < 5; i++) { P[i].p.x += D.tx * a; P[i].p.z += D.tz * a; } for (let i = 0; i < 2; i++) { P[i].p.x -= D.tx * a * 0.4; P[i].p.z -= D.tz * a * 0.4; } } }
        // draped over something low: slide off it, away from its middle
        if (t > 0.8 && t < 4.5 && P[0].p.y > D.fy + 0.42) { let bd = 9, bx = 0, bz = 0; for (const b of D.boxes) { const top = b.y + b.hy; if (top < D.fy + 0.3 || top > P[0].p.y + 0.6 || b.hx > 2 && b.hz > 2) continue; const dx = P[0].p.x - b.x, dz = P[0].p.z - b.z, l = Math.hypot(dx, dz); if (l < bd) { bd = l; const u = b.c * dx - b.s * dz, w = b.s * dx + b.c * dz, side = b.hx - Math.abs(u) < b.hz - Math.abs(w); const lx = side ? Math.sign(u) || 1 : 0, lz = side ? 0 : Math.sign(w) || 1; bx = b.c * lx + b.s * lz; bz = -b.s * lx + b.c * lz; } } if (bd < 9) { const f = 7 * h * h; for (const a of P) { a.p.x += bx * f; a.p.z += bz * f; } } }
        // torso radius depends on which side it lies
        _a.subVectors(P[1].p, P[0].p).add(_b.subVectors(P[3].p, P[2].p)); _b.addVectors(P[2].p, P[3].p).sub(P[0].p).sub(P[1].p); _f.crossVectors(_b, _a).normalize(); // forward
        const fy = _f.y, tr = lerp(0.075, fy < 0 ? D.front : D.back, Math.pow(Math.abs(fy), 0.6)); P[0].r = P[1].r = Math.max(0.105, tr - 0.075); P[2].r = P[3].r = tr;
        for (let it = 0; it < 7; it++) {
          for (const c of C) { if (c[6] && t > c[5]) continue; const a = P[c[0]].p, b = P[c[1]].p; _c.subVectors(b, a); const l = _c.length() || 1e-5, lo = c[7] && t > 0.55 ? lerp(c[2], c[7], clamp((t - 0.55) / 0.7, 0, 1)) : c[2], m = l < lo ? lo : l > c[3] ? c[3] : l; if (m === l) continue; _c.multiplyScalar((l - m) / l * 0.5 * c[4]); a.add(_c); b.sub(_c); }
          for (const s of [9, 12]) { // knees only bend forwards
            const hp = P[s === 9 ? 0 : 1].p, k = P[s].p, an = P[s + 1].p; _c.addVectors(hp, an).multiplyScalar(0.5); _d.subVectors(k, _c); const v = _d.dot(_f); if (v < 0.015) { k.addScaledVector(_f, (0.015 - v) * 0.5); an.addScaledVector(_f, -(0.015 - v) * 0.25); hp.addScaledVector(_f, -(0.015 - v) * 0.1); }
            const bl = P[s + 2].p; _c.subVectors(bl, an); const w = _c.dot(_f); if (w < 0.03) bl.addScaledVector(_f, (0.03 - w) * 0.4);
          }
          for (const c of GC) { const a = G[c[0]].p, b = G[c[1]].p; _c.subVectors(b, a); const l = _c.length() || 1e-5; _c.multiplyScalar((l - c[2]) / l * 0.5); a.add(_c); b.sub(_c); }
          if (t < D.hold) { _c.subVectors(G[0].p, P[8].p); const l = _c.length(); if (l > 0.15) { _c.multiplyScalar((l - 0.15) / l * 0.5); G[0].p.sub(_c); P[8].p.add(_c); } }
          for (const L of [P, G]) for (const a of L) this.collide(a, D.boxes);
        }
      }
      if (D.t > 1.2 && e < 1.2e-6) D.still += dt; else D.still = 0; if (D.still > 0.35 || D.t > 6 || D.t > 2.8 && e < 4e-5) D.done = true;
    }
    // ---- write bones
    const j = this.j, q = this.q; _a.subVectors(P[1].p, P[0].p); _b.addVectors(P[2].p, P[3].p).sub(P[0].p).sub(P[1].p); torsoBasis(q.pelvis, _a, _b); _a.subVectors(P[3].p, P[2].p); torsoBasis(q.chest, _a, _b); q.spine.copy(q.pelvis).slerp(q.chest, 0.5);
    j.pelvis.copy(OP).applyQuaternion(q.pelvis).addScaledVector(P[0].p, 0.5).addScaledVector(P[1].p, 0.5); j.chest.copy(OC).applyQuaternion(q.chest).addScaledVector(P[2].p, 0.5).addScaledVector(P[3].p, 0.5);
    j.spine.copy(O.spine).applyQuaternion(q.pelvis).add(j.pelvis); _c.copy(O.chest).applyQuaternion(q.spine).negate().add(j.chest); j.spine.lerp(_c, 0.5); j.neck.copy(O.neck).applyQuaternion(q.chest).add(j.chest);
    _b.subVectors(P[4].p, j.neck); _a.set(1, 0, 0).applyQuaternion(q.chest); torsoBasis(q.neck, _a, _b); if (!D.hq) D.hq = q.chest.clone().invert().multiply(q.head); _q.copy(q.chest).multiply(D.hq); q.head.copy(q.neck).slerp(_q, 0.35); q.neck.slerp(q.chest, 0.4); j.head.copy(O.head).applyQuaternion(q.neck).add(j.neck); j.headC.copy(HEADC).applyQuaternion(q.head).add(j.head);
    for (const n in I) if (n !== 'headC') j[n].copy(P[I[n]].p); this.trunk();
    for (const s of SIDES) {
      _a.subVectors(j['el' + s], j['sh' + s]); _b.subVectors(j['wr' + s], j['el' + s]); _f.crossVectors(_a, _b).multiplyScalar(40); _c.set(1, 0, 0).applyQuaternion(q.chest); _f.addScaledVector(_c, 0.25); this.limb('ua' + s, j['sh' + s], j['el' + s], _f); this.limb('fa' + s, j['el' + s], j['wr' + s], _f);
      const L = s === 'L', w = L ? _g.copy(WRIST.L).add(_c.set(0, this.W.bore, this.W.support)) : _g.copy(WRIST.R); _q2.copy(q['fa' + s]).multiply(q['rel' + s]); w.applyQuaternion(_q2).negate().add(j['wr' + s]); _c.copy(L ? HAND_L : HAND_R); if (L) _c.y += this.W.bore, _c.z += this.W.support; const hy = _c.applyQuaternion(_q2).y + w.y; if (hy < 0.055) w.y += Math.min(0.09, 0.055 - hy); this.M[B['ha' + s]].compose(w, _q2, ONE);
      _a.subVectors(j['kn' + s], j['hip' + s]); _b.subVectors(j['an' + s], j['kn' + s]); _f.crossVectors(_b, _a).multiplyScalar(12); _c.set(1, 0, 0).applyQuaternion(q.pelvis); if (_f.dot(_c) < 0) _f.multiplyScalar(0.1); _f.addScaledVector(_c, 0.5); _x.copy(_f); const ax = D['ax' + s] ||= V(); ax.copy(_f); this.limb('th' + s, j['hip' + s], j['kn' + s], ax); this.limb('sh' + s, j['kn' + s], j['an' + s], ax);
      _b.subVectors(j['kn' + s], j['an' + s]); _a.subVectors(j['ba' + s], j['an' + s]); /* foot: toes along a */ _y.copy(_a).normalize(); _d.crossVectors(ax, _y).normalize(); if (_d.dot(_b) < 0) _d.negate(); torsoBasis(q['ft' + s], ax, _d); _q3.setFromAxisAngle(_c.set(1, 0, 0), 0.48); q['ft' + s].multiply(_q3); let lo = 0; for (const [y, z] of SOLE) lo = Math.min(lo, _c.set(0, y, z).applyQuaternion(q['ft' + s]).y + j['an' + s].y - 0.012); j['an' + s].y -= lo; this.M[B['ft' + s]].compose(j['an' + s], q['ft' + s], ONE); _a.copy(O['ball' + s]).applyQuaternion(q['ft' + s]).add(j['an' + s]); this.M[B['to' + s]].compose(_a, q['ft' + s], ONE);
    }
    this.gunBasis(G, q.gun).multiply(D.gb); this.M[B.wpn].compose(j.gun.copy(G[0].p), q.gun, ONE); this.M[B.mag].copy(this.M[B.wpn]);
  }
  collide(a, boxes) {
    const p = a.p, r = a.r; if (p.y < r) { p.y = r; a.gr = true; }
    for (const b of boxes) {
      const dy = p.y - b.y; if (Math.abs(dy) > b.hy + r) continue; const dx = p.x - b.x, dz = p.z - b.z, u = b.c * dx - b.s * dz, v = b.s * dx + b.c * dz, px = b.hx + r - Math.abs(u), pz = b.hz + r - Math.abs(v), py = b.hy + r - Math.abs(dy); if (px <= 0 || pz <= 0) continue;
      if (dy > 0 && py < px && py < pz || dy > b.hy * 0.7 && py < 0.12) { p.y += py; a.gr = true; } else { let nu = 0, nv = 0; if (px < pz) nu = Math.sign(u) * px; else nv = Math.sign(v) * pz; p.x += b.c * nu + b.s * nv; p.z += -b.s * nu + b.c * nv; }
    }
    if (a.gr) { const k = 0.25; a.o.x += (p.x - a.o.x) * k * 0.35; a.o.z += (p.z - a.o.z) * k * 0.35; if (a.o.y > p.y || p.y - a.o.y > 0) a.o.y = lerp(a.o.y, p.y, 0.6); }
  }
}
const J2 = n => n === 'headC' ? new THREE.Vector3().copy(J.head).add(HEADC).setY(J.head.y + HEADC.y - 0.026) : n.startsWith('ba') ? J['ball' + n[2]] : J[n];
