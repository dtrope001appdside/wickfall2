// First-person weapons: viewmodels, handling, recoil, reloads, hitscan fire and grenades.
import { createRounds } from './rounds.js';
import * as THREE from 'three';
import { createMaterials } from './weapons-mat.js';
import { Vox } from './weapons-geo.js';
import { buildRifle, buildPistol, buildGrenade, buildSniper, buildShotgun, buildLauncher, buildRocket } from './weapons-models.js';
import { Hand, grasp, wrap, restPose } from './weapons-hands.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); }, damp = (k, dt) => 1 - Math.exp(-k * dt);

// keyframe tracks: [time, v0, v1, ...], eased between keys
function track(keys, t, out) {
  const n = keys.length; let i = 0; while (i < n - 1 && keys[i + 1][0] <= t) i++;
  const a = keys[i], b = keys[Math.min(n - 1, i + 1)], u = b === a ? 0 : ease((t - a[0]) / (b[0] - a[0]));
  for (let k = 0; k < out.length; k++) out[k] = a[k + 1] + (b[k + 1] - a[k + 1]) * u;
  return out;
}
// kind 0 = long gun hold, 1 = handgun hold. rack: seconds of the hand-worked action after a shot
const SPEC = [
  { name: 'DL-4 Carbine', short: 'Carbine', kind: 0, reload: 0, sound: 'rifle', auto: true, rpm: 720, mag: 30, reserve: 180, dmg: 34, head: 2.6, limb: 0.75, fall: [35, 90, 0.55], hip: 0.021, ads: 0.0007, bloom: 0.0036, bloomMax: 0.026, adsFov: 52, vmAds: 38, adsTime: 0.2, flash: 1, shell: 1,
    hipPose: [0.092, -0.120, -0.262, 0.020, 0.060, 0.020], eye: 0.150, kick: { z: 1.05, rx: 1.9, ry: 0.5, rz: 1.5, y: 0.16 } },
  { name: 'DL-50 Longshot', short: 'Sniper', kind: 0, reload: 0, slow: 1.12, sound: 'sniper', auto: false, rpm: 54, mag: 6, reserve: 36, dmg: 165, head: 3, limb: 0.8, fall: [120, 220, 0.9], hip: 0.05, ads: 0.00005, bloom: 0.004, bloomMax: 0.02, adsFov: 15, vmAds: 34, adsTime: 0.26, flash: 1.7, shell: 1.4, scope: true, pierce: 3, rack: 0.95, tracer: 0xbfe0ff,
    hipPose: [0.098, -0.132, -0.250, 0.020, 0.055, 0.020], eye: 0.085, kick: { z: 2.0, rx: 4.6, ry: 0.7, rz: 2.4, y: 0.4 }, pattern: [34, 2], shake: 0.22 },
  { name: 'DL-12 Breacher', short: 'Shotgun', kind: 0, reload: 0, slow: 1.05, sound: 'shotgun', auto: true, rpm: 84, mag: 8, reserve: 48, pellets: 9, dmg: 19, head: 1.5, limb: 0.85, fall: [9, 26, 0.22], hip: 0.050, ads: 0.034, bloom: 0, bloomMax: 0.01, adsFov: 60, vmAds: 40, adsTime: 0.17, flash: 1.9, shell: 1.6, rack: 0.62, force: 5.5,
    hipPose: [0.094, -0.122, -0.262, 0.020, 0.060, 0.020], eye: 0.150, kick: { z: 2.3, rx: 4.2, ry: 0.8, rz: 2.6, y: 0.4 }, pattern: [30, 3], shake: 0.26 },
  { name: 'DL-9 Sidearm', short: 'Sidearm', kind: 1, reload: 1, pattern: [16, 0], sound: 'pistol', auto: false, rpm: 420, mag: 15, reserve: 60, dmg: 40, head: 2.4, limb: 0.75, fall: [22, 60, 0.5], hip: 0.017, ads: 0.0012, bloom: 0.0085, bloomMax: 0.03, adsFov: 60, vmAds: 42, adsTime: 0.16, flash: 0.7, shell: 0.7,
    hipPose: [0.076, -0.108, -0.355, 0.02, 0.055, 0.0], eye: 0.430, kick: { z: 0.85, rx: 5.2, ry: 0.7, rz: 1.8, y: 0.2 } },
  { name: 'DL-84 Hammer', short: 'Rockets', kind: 0, reload: 0, slow: 1.3, sound: 'launcher', auto: false, rpm: 50, mag: 3, reserve: 6, dmg: 340, head: 1, limb: 1, fall: [200, 201, 1], hip: 0.006, ads: 0.001, bloom: 0, bloomMax: 0.01, adsFov: 58, vmAds: 44, adsTime: 0.28, flash: 2.6, shell: 0, rocket: true, found: true,
    hipPose: [0.112, -0.112, -0.235, 0.020, 0.040, 0.030], eye: 0.150, kick: { z: 1.8, rx: 3.0, ry: 0.5, rz: 2.2, y: 0.3 }, pattern: [22, 2], shake: 0.3 }
];
// learnable recoil: [pitch, yaw] in milliradians for each round of a burst
const PATTERN = [[11, 0.5], [10.5, 1], [10, 1.5], [9.5, 2], [9, 1.2], [8, -0.6], [7.5, -2.4], [7, -3.6], [6.5, -4], [6, -3.6], [6, -2.4], [5.6, -0.6], [5.4, 1.6], [5.2, 3.4], [5, 4.4], [5, 4.6], [4.8, 4], [4.8, 2.4], [4.6, 0.2], [4.6, -2], [4.6, -3.4], [4.6, -3.8], [4.6, -3], [4.6, -1.2], [4.6, 1], [4.6, 2.6], [4.6, 3], [4.6, 2], [4.6, 0.4], [4.6, -1]];
// reloads. gun: offset x y z, rot x y z. mag: offset x y z, rot x z. hand: 0 = support position, 1 = on the magazine, 2 = bolt release
const RELOAD = [
  { t: [2.05, 2.5], out: 0.41, in: 1.35, bolt: 1.80, tug: 1.46, swap: [0.80, 0.85],
    // the gun is raised and rolled so that the magazine well faces the eye; dips at 0.44 and 1.50 are the pull on the magazine, the jump at 1.36 is the seating blow
    gun: [[0, 0, 0, 0, 0, 0, 0], [0.32, -0.048, 0.082, -0.036, 0.17, 0.34, -0.80], [0.38, -0.050, 0.085, -0.036, 0.18, 0.35, -0.83], [0.45, -0.060, 0.066, -0.032, 0.13, 0.37, -0.90], [0.58, -0.050, 0.088, -0.040, 0.20, 0.34, -0.84], [0.85, -0.046, 0.084, -0.036, 0.19, 0.32, -0.80], [1.18, -0.050, 0.086, -0.038, 0.19, 0.35, -0.86], [1.30, -0.054, 0.080, -0.036, 0.17, 0.36, -0.88], [1.37, -0.040, 0.106, -0.044, 0.25, 0.32, -0.78], [1.44, -0.048, 0.090, -0.038, 0.19, 0.34, -0.82], [1.51, -0.056, 0.072, -0.032, 0.14, 0.36, -0.86], [1.60, -0.040, 0.074, -0.028, 0.16, 0.26, -0.66], [2.03, 0, 0, 0, 0, 0, 0]],
    gunE: [[1.76, -0.026, 0.0334, 0.0149, 0.13, -0.04, -0.2], [1.95, -0.02, 0.0282, 0.0136, 0.1, -0.03, -0.18], [2.45, 0, 0, 0, 0, 0, 0]],
    mag: [[0, 0, 0, 0, 0, 0], [0.38, 0, 0, 0, 0, 0], [0.44, 0, -0.012, 0, 0, 0], [0.55, 0, -0.085, 0.004, 0.05, 0], [0.68, 0.030, -0.180, 0.030, 0.22, 0.12], [0.80, 0.150, -0.310, 0.075, 0.5, 0.35], [0.85, 0.150, -0.310, 0.075, 0.45, 0.30], [0.99, 0.010, -0.145, 0.014, 0.20, 0.08], [1.18, 0, -0.078, 0.004, 0.08, 0.02], [1.27, 0, -0.046, 0.001, 0.02, 0], [1.31, 0, -0.040, 0, 0, 0], [1.36, 0, 0, 0, 0, 0]],
    hand: [[0, 0], [0.28, 1], [1.52, 1], [1.98, 0]], handE: [[0, 0], [0.28, 1], [1.50, 1], [1.77, 2], [1.90, 2], [2.35, 0]] },
  { t: [1.62, 1.95], out: 0.26, in: 1.02, bolt: 1.38, swap: [0.40, 0.62], drop: true,
    gun: [[0, 0, 0, 0, 0, 0, 0], [0.24, -0.050, 0.092, 0.010, 0.24, 0.34, -0.66], [0.34, -0.054, 0.098, 0.010, 0.30, 0.36, -0.72], [0.88, -0.054, 0.094, 0.010, 0.27, 0.36, -0.74], [0.97, -0.056, 0.088, 0.012, 0.24, 0.36, -0.74], [1.04, -0.046, 0.112, 0.004, 0.34, 0.32, -0.64], [1.18, -0.030, 0.056, 0.016, 0.20, 0.16, -0.38], [1.58, 0, 0, 0, 0, 0, 0]],
    gunE: [[1.20, -0.026, 0.050, 0.018, 0.19, 0.12, -0.32], [1.36, -0.010, 0.026, 0.02, 0.16, 0.02, -0.14], [1.90, 0, 0, 0, 0, 0, 0]],
    mag: [[0, 0, 0, 0, 0, 0], [0.24, 0, 0, 0, 0, 0], [0.50, 0, -0.42, 0, 0, 0], [0.62, -0.10, -0.34, 0.06, 0.2, 0.2], [0.86, -0.004, -0.125, 0.004, 0.02, 0.02], [0.94, 0, -0.080, 0, 0, 0], [1.02, 0, 0, 0, 0, 0]],
    hand: [[0, 0], [0.42, 1], [1.10, 1], [1.52, 0]], handE: [[0, 0], [0.42, 1], [1.10, 1], [1.62, 0]] }
];
RELOAD.forEach(r => { const cut = (a, b) => a.filter(k => k[0] < b[0][0]).concat(b); r.gunE = cut(r.gun, r.gunE); });

export async function createWeapons(ctx) {
  const mats = createMaterials(ctx), cam = ctx.camera, low = ctx.quality.level === 'low';
  // root carries a depth scale that gives the viewmodel its own, narrower field of view while it stays in the lit scene
  const root = new THREE.Group(), rig = new THREE.Group(); root.name = 'viewmodel'; cam.add(root); root.add(rig);
  const flash = new THREE.PointLight(0xffb066, 0, 9, 1.8); flash.castShadow = false; root.add(flash);

  // ---- assembly
  const basis = (pos, fingers, palm) => { const z = V(...fingers).normalize().negate(), y = V(...palm).negate(); y.addScaledVector(z, -y.dot(z)).normalize(); return { p: V(...pos), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z)) }; };
  const inv = new THREE.Matrix4(), post = (a, b, hx, hz, r = 0.008) => { const A = V(...a), D = V(...b).sub(A), l = -D.y; return p => { const t = (A.y - p.y) / l, c = clamp(t), x = Math.abs(p.x - A.x - D.x * c) - hx + r, z = Math.abs(p.z - A.z - D.z * c) - hz + r, y = Math.max(0, (t < 0 ? -t : t - 1) * l); return Math.hypot(Math.max(x, 0), Math.max(z, 0), t < 0 || t > 1 ? y : 0) + Math.min(Math.max(x, z), 0) - r; }; };
  // true distance to an extruded outline (z, y): used for the grip, so that the fingers close on the shape that is drawn
  const prism = (pts, hx, r = 0.007) => p => {
    let d = 1e9, w = false; for (let i = 0, n = pts.length, j = n - 1; i < n; j = i++) { const [ax, ay] = pts[j], [bx, by] = pts[i], ex = bx - ax, ey = by - ay, qx = p.z - ax, qy = p.y - ay, h = clamp((qx * ex + qy * ey) / (ex * ex + ey * ey)); d = Math.min(d, Math.hypot(qx - ex * h, qy - ey * h)); if ((ay > p.y) !== (by > p.y) && p.z < ex * (p.y - ay) / ey + ax) w = !w; }
    const a = (w ? -d : d) + r, b = Math.abs(p.x) - hx + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
  };
  const inHand = (b, f) => { const m = new THREE.Matrix4().compose(b.p, b.q, V(1, 1, 1)), v = V(); return p => f(v.copy(p).applyMatrix4(m)); };
  const RIGHT = basis([0.0470, -0.0640, 0.1000], [-0.20, -0.20, -1], [-1, 0.02, 0.10]), BOLT = basis([-0.066, -0.072, -0.048], [0.46, 0.50, -1], [1, 0.1, 0.35]), KNOB = basis([0.1010, -0.0400, 0.0300], [-0.55, 0.42, -1], [-0.75, 0.62, 0.10]);
  const HOLD = [
    { model: buildRifle(), right: basis([0.0470, -0.0640, 0.1000], [-0.20, -0.20, -1], [-1, 0.02, 0.10]), left: basis([-0.0570, -0.0600, -0.2700], [0.34, 0.02, -1], [1, 0.30, -0.12]), ls: post([0, 0.0, -0.360], [0, -0.092, -0.360], 0.0145, 0.0215),
      mag: basis([-0.0580, -0.1650, -0.0720], [0.36, 0.06, -1], [1, 0.05, -0.18]), ms: post([0, -0.05, -0.158], [0, -0.21, -0.178], 0.0130, 0.0310), bolt: BOLT },
    { model: buildSniper(), right: RIGHT, left: basis([-0.0540, -0.0560, -0.2800], [0.62, 0.02, -1], [0.75, 0.80, 0.10]), ls: post([0, -0.002, -0.340], [0, -0.050, -0.340], 0.0210, 0.0600),
      mag: basis([-0.0590, -0.1080, -0.0720], [0.36, 0.06, -1], [1, 0.05, -0.18]), ms: post([0, -0.02, -0.158], [0, -0.12, -0.162], 0.0140, 0.0340), bolt: BOLT },
    { model: buildShotgun(), right: RIGHT, left: basis([-0.0580, -0.0640, -0.2650], [0.62, 0.02, -1], [0.75, 0.80, 0.10]), ls: post([0, -0.010, -0.335], [0, -0.056, -0.335], 0.0230, 0.0600),
      mag: basis([-0.0620, -0.1450, -0.0720], [0.36, 0.06, -1], [1, 0.05, -0.18]), ms: post([0, -0.05, -0.158], [0, -0.17, -0.168], 0.0155, 0.0330), bolt: BOLT },
    { model: buildPistol(), right: basis([0.0230, -0.0740, 0.0660], [0.03, 0.17, -1], [-1, 0.10, -0.15]), left: basis([-0.0580, -0.1000, 0.0440], [0.32, 0.13, -1], [1, 0.10, -0.20]), ls: post([0.004, -0.030, -0.0300], [0.004, -0.128, -0.0100], 0.0220, 0.0420, 0.018),
      mag: basis([-0.0620, -0.1700, 0.0600], [0.40, 0.35, -1], [1, 0.30, -0.10]), ms: post([0, -0.09, 0.000], [0, -0.24, 0.030], 0.0150, 0.0270), bolt: null },
    { model: buildLauncher(), right: RIGHT, left: basis([-0.0580, -0.0700, -0.2720], [0.34, 0.02, -1], [1, 0.30, -0.12]), ls: post([0, -0.010, -0.362], [0, -0.100, -0.362], 0.0155, 0.0225),
      mag: basis([-0.0690, -0.1550, -0.0720], [0.36, 0.06, -1], [1, 0.05, -0.18]), ms: post([0, -0.05, -0.158], [0, -0.17, -0.165], 0.0215, 0.0340), bolt: BOLT }
  ];
  const guns = []; for (let at = 0; at < HOLD.length; at++) { const h = HOLD[at], i = SPEC[at].kind; if (at) await new Promise(f => setTimeout(f, 0));
    const m = h.model, g = new THREE.Group(), parts = {}, B = [m.static, ...Object.values(m.parts).map(p => p.b)]; B.forEach(b => b.bake()); rig.add(g);
    const spread = p => { p[8] = 0.08; p[12] = 0.24; return p; }, thumb = (p, t) => { p.set(t, 16); return p; };
    // poses: wrap every finger, then place trigger finger and thumbs
    const R = thumb(wrap(inHand(h.right, prism(m.gripPts, 0.0155)), 1, i ? restPose() : spread(restPose()), [1, 2, 3]), i ? [-0.75, -0.14, -0.73, -0.34, -0.30] : [-0.51, 0.29, 0.80, 0.10, 0.34]); R.set(i ? [-0.50, 0.10, 1.0, 0.35] : [0.10, -0.15, 0.68, 0.42], 0);
    const Lf = thumb(grasp(inHand(h.left, h.ls), -1), i ? [0.17, 0.28, -0.12, 0.16, -0.02] : [0.05, 0.42, 0, 0.20, 0.10]), Lm = thumb(grasp(inHand(h.mag, h.ms), -1), [-0.55, 0.35, 0, 0.25, 0.2]);
    const Lb = restPose(); for (let f = 0; f < 4; f++) { Lb[f * 4 + 1] = 0.16; Lb[f * 4 + 2] = 0.22; Lb[f * 4 + 3] = 0.15; }
    const right = new Hand(mats, 1), left = new Hand(mats, -1); for (const [hd, b, p] of [[right, h.right, R], [left, h.left, Lf]]) { hd.group.position.copy(b.p); hd.group.quaternion.copy(b.q); hd.pose(p); g.add(hd.group); hd.group.updateMatrixWorld(true); }
    // occlusion of gun, hands and moving parts together
    const vox = new Vox([-0.12, -0.26, m.near || -0.68], [0.12, 0.1, 0.24], low ? 0.004 : 0.003); g.updateMatrixWorld(true); const ginv = g.matrixWorld.clone().invert();
    m.static.voxelise(vox); for (const p of Object.values(m.parts)) { const o = new THREE.Matrix4().compose(V(...p.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx || 0, 0, 0)), V(1, 1, 1)); p.m4 = o; for (const u of p.b.out.values()) { const q = new Float32Array(u.pos.length), v = V(); for (let k = 0; k < q.length; k += 3) { v.fromArray(u.pos, k).applyMatrix4(o).toArray(q, k); } vox.tris(q); } }
    const gunOnly = new Uint8Array(vox.d); const hv = [right, left].map(hd => { const q = hd.posed(ginv); for (let k = 0; k < q.p.length; k += 3) vox.set(q.p[k], q.p[k + 1], q.p[k + 2]); return q; });
    const mesh = (b, v, parent) => { for (const [k, geo] of Object.entries(b.geometries(v))) { const o = new THREE.Mesh(geo, mats[k]); o.receiveShadow = true; o.frustumCulled = false; parent.add(o); } };
    mesh(m.static, vox, g);
    const full = vox.d; vox.d = gunOnly; hv.forEach((q, k) => { const a = [right, left][k].geo.attributes.surf.array; for (let v = 0; v < q.p.length / 3; v++) a[v * 4] *= Math.max(0.3, vox.ao(q.p[v * 3], q.p[v * 3 + 1], q.p[v * 3 + 2], q.n[v * 3], q.n[v * 3 + 1], q.n[v * 3 + 2])); }); vox.d = full;
    for (const [n, p] of Object.entries(m.parts)) {
      const o = parts[n] = new THREE.Group(); (p.on ? parts[p.on] : g).add(o); o.position.set(...p.pos); o.rotation.x = p.rx || 0; o.userData.p = o.position.clone(); o.userData.rx = p.rx || 0;
      const own = new Vox([-0.04, -0.24, -0.17], [0.04, 0.12, 0.05], 0.003); p.b.voxelise(own); mesh(p.b, n === 'dots' ? null : own, o); if (n === 'dots') o.children.forEach(c => { c.material = mats.dot; });
    }
    for (const d of m.decals) { const o = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h), mats.decal(d.draw)); o.position.set(...d.pos); o.rotation.set(...d.rot, 'YXZ'); o.receiveShadow = true; (d.on ? parts[d.on] : g).add(o); }
    let reticle = null;
    if (m.lens) {
      const l = m.lens, sh = new THREE.Shape(), w = l.w / 2 - 0.0002, hh = l.h / 2 - 0.0002, r = l.r; sh.moveTo(-w + r, -hh); sh.lineTo(w - r, -hh); sh.quadraticCurveTo(w, -hh, w, -hh + r); sh.lineTo(w, hh - r); sh.quadraticCurveTo(w, hh, w - r, hh); sh.lineTo(-w + r, hh); sh.quadraticCurveTo(-w, hh, -w, hh - r); sh.lineTo(-w, -hh + r); sh.quadraticCurveTo(-w, -hh, -w + r, -hh);
      const lg = new THREE.ShapeGeometry(sh, 6); for (const [z, mt, ord] of [[l.z0, mats.glass, 9000], [l.z1, mats.glass, 9001], [l.z0 + 0.0004, mats.reticle, 9002]]) { const o = new THREE.Mesh(lg, mt); o.position.set(0, l.y, z); if (mt === mats.glass) o.rotation.x = z === l.z0 ? 0.05 : -0.03; o.renderOrder = ord; o.frustumCulled = false; g.add(o); if (mt === mats.reticle) reticle = o; }
    }
    const an = [V(...m.muzzle), V(...m.port)].map(p => { const o = new THREE.Object3D(); o.position.copy(p); g.add(o); return o; });
    g.visible = at === 0;
    const L = [h.left, h.mag, h.bolt].map(b => b && { p: b.p.clone(), q: b.q.clone() }), seat = V(...m.parts.mag.pos);
    guns.push({ g, parts, right, left, R, Rt: new Float32Array(R), poses: [Lf, Lm, Lb], L, seat, muzzle: an[0], port: an[1], reticle, model: m, cur: new Float32Array(21), rp: h.right.p.clone(), rq: h.right.q.clone() });
  }
  // grenade: one in the hand, three in the world
  const nb = buildGrenade().bake(), nv = new Vox([-0.05, -0.05, -0.05], [0.05, 0.07, 0.05], 0.003); nb.voxelise(nv); const ng = nb.geometries(nv);
  const nadeMesh = () => { const o = new THREE.Group(); for (const [k, g] of Object.entries(ng)) o.add(new THREE.Mesh(g, mats[k])); o.visible = false; return o; };
  const heldNade = nadeMesh(), nades = [0, 1, 2].map(() => { const o = nadeMesh(); o.children.forEach(c => { c.castShadow = c.receiveShadow = true; }); ctx.scene.add(o); return { o, v: V(), spin: V(), t: 0, live: false, still: false, snd: 0 }; });
  heldNade.position.set(0.012, -0.045, -0.085); const nadePose = (() => { const p = grasp(q => Math.hypot(q.x - 0.004, q.y + 0.050, q.z + 0.085) - 0.0315, -1); p.set([-0.85, 0.15, 0, 0.35, 0.4], 16); return p; })();

  // ---- state
  const NADES = 4;
  const state = { name: SPEC[0].name, mag: 30, magSize: 30, reserve: 180, reloading: false, reloadProgress: 0, ads: 0, spread: 0.02, grenades: NADES, index: 0, scope: 0, owned: SPEC.map(s => !s.found), slots: SPEC.map(s => s.short), aimNade: false, mods: {} }; const magOf = i => Math.round(SPEC[i].mag * (SPEC[i].rocket ? 1 : state.mods.mag)), resOf = i => Math.round(SPEC[i].reserve * state.mods.mag), plain = () => Object.assign(state.mods, { dmg: 1, head: 1, reload: 1, spread: 1, mag: 1, nade: 1, nadeMax: NADES, air: 1, bounce: 0, burn: 0, arc: 0, burst: 0, split: 0, twin: 0, rush: 0, final: 0 }); plain(); const rounds = createRounds(ctx, state.mods);
  const ammo = SPEC.map(s => ({ mag: s.mag, reserve: s.reserve }));
  let nadeReq = 0, act = null, actT = 0, next = 0, cd = 0, burst = 0, sinceShot = 9, bloom = 0, raise = 0, sprint = 0, buffered = 0, autoRe = 0, bolt = 0, boltT = 9, locked = false, trig = 0, wall = 0, slide = 0, crouch = 0, flashT = 0, equip = 0, recP = 0, recY = 0, thrown = false, stage = 0, fovKick = 0, empty = false, air = 0, moveK = 0, reP = 0, rackT = 9, scoped = false;
  // springs: value and velocity pairs
  const sp = { kz: [0, 0], ky: [0, 0], rx: [0, 0], ry: [0, 0], rz: [0, 0], sx: [0, 0], sy: [0, 0], dip: [0, 0], lx: [0, 0], ly: [0, 0], cx: [0, 0], cz: [0, 0] };
  const spring = (s, target, k, c, dt) => { const n = dt > 0.009 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) { s[1] += ((target - s[0]) * k - s[1] * c) * h; s[0] += s[1] * h; } return s[0]; };
  const sync = () => { const a = ammo[state.index]; state.scoped = !!SPEC[state.index].scope; state.auto = !!SPEC[state.index].auto; state.mag = a.mag; state.reserve = a.reserve; };
  const show = i => { guns.forEach((g, k) => { g.g.visible = k === i; }); state.index = i; state.name = SPEC[i].name; state.magSize = magOf(i); locked = ammo[i].mag === 0; sync(); };
  const play = (n, o) => ctx.audio.play(n, o);
  const setAct = a => { act = a; actT = 0; stage = 0; tugged = false; state.reloading = a === 'reload'; state.reloadProgress = 0; };
  function reload() { const a = ammo[state.index], s = SPEC[state.index]; if (act || a.mag >= magOf(state.index) || a.reserve <= 0) return; empty = a.mag === 0; autoRe = 0; setAct('reload'); ctx.events.emit('reload', { weapon: s.name, empty }); }

  // ---- firing
  const o = V(), d = V(), rt = V(), upv = V(), mz = V(), pt = V(), vel = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), e1 = new THREE.Euler(), Z = V(0, 0, 1), sv = V(), camV = V(), ZERO = V();
  function shoot() {
    const s = SPEC[state.index], a = ammo[state.index], g = guns[state.index]; a.mag--; sync();
    cam.updateMatrixWorld(true); const e = cam.matrixWorld.elements; o.setFromMatrixPosition(cam.matrixWorld); rt.set(e[0], e[1], e[2]).normalize(); upv.set(e[4], e[5], e[6]).normalize(); d.set(-e[8], -e[9], -e[10]).normalize(); camV.copy(d);
    g.muzzle.getWorldPosition(mz); if (state.scope > 0.5) mz.copy(o).addScaledVector(camV, 0.9).addScaledVector(upv, -0.12);
    ctx.events.emit('shot', { weapon: s.name });
    if (s.rocket) launch(d); else {
      const tally = new Map(), base = d.clone(), twin = state.mods.twin && !s.pellets, n = s.pellets || (twin ? 2 : 1), boost = (twin ? 0.85 : 1) * (state.mods.final && a.mag < magOf(state.index) * 0.25 ? 2 : 1); let jumped = false;
      for (let i = 0; i < n; i++) {
        const r = state.spread * (n > 1 ? Math.sqrt((i + Math.random()) / n) : Math.sqrt(Math.random())), t = n > 1 ? i * 2.4 + Math.random() : Math.random() * 6.2832; d.copy(base).addScaledVector(rt, Math.cos(t) * r).addScaledVector(upv, Math.sin(t) * r).normalize();
        const w = ctx.physics.raycast(o, d, 260); let far = w ? w.distance : 260, from = 0, stop = null;
        for (let k = s.pierce || 1; k-- > 0;) { // a heavy round goes on through whoever it drops
          sv.copy(o).addScaledVector(d, from); const en = ctx.enemies.raycast(sv, d, far - from), th = ctx.hitTarget(sv, d, en ? en.distance : far - from);
          if (th) { stop = th.point; ctx.fx.impact(th.point, th.normal || sv.copy(d).negate(), 'metal', true); const T = tally.get(th.key) || { th, dmg: 0 }; T.dmg += s.dmg * boost * state.mods.dmg * state.mods.air; tally.set(th.key, T); break; }
          if (!en) break;
          const D = en.distance + from, f = s.fall, c = D <= f[0] ? 1 : lerp(1, f[2], clamp((D - f[0]) / (f[1] - f[0]))), dmg = s.dmg * boost * state.mods.dmg * c * (en.part === 'head' ? s.head * state.mods.head : en.part === 'limb' ? s.limb : 1);
          const T = tally.get(en.enemy) || { en, dmg: 0, dir: d.clone() }; T.dmg += dmg; if (en.part === 'head') T.en = en; tally.set(en.enemy, T); if (en.part === 'shield') { if (i < 4) ctx.fx.impact(en.point, en.normal, 'metal', true); } else if (i < 4) ctx.fx.hitPuff(en.point, d); stop = en.point.clone(); from = D + 0.35; if (T.dmg < en.enemy.hp) break;
        }
        if (!stop && w) { pt.copy(w.point); if (n === 1 || i % 2 === 0) ctx.fx.impact(w.point, w.normal, w.material); } else if (stop) pt.copy(stop); else pt.copy(o).addScaledVector(d, 260); if (state.mods.bounce && !jumped && !stop && w) { jumped = true; rounds.landed(sv.copy(w.point).addScaledVector(w.normal, 0.15).clone(), null, s.dmg * boost * state.mods.dmg); }
        if (n === 1 || i % 3 === 0) ctx.fx.tracer(mz, pt, s.tracer);
      }
      for (const [who, T] of tally) { const killed = T.th ? !!T.th.hit(T.dmg, base) : !!ctx.enemies.damage(who, T.dmg, { part: T.en.part, dir: T.dir, force: s.force }); ctx.events.emit('hit', { part: T.th ? 'body' : T.en.part, killed }); if (!T.th && T.en.part !== 'shield') { rounds.landed(T.en.point.clone().addScaledVector(T.dir, -0.1), who, T.dmg / (s.pellets ? 3 : 1)); } }
      if (s.scope) ctx.fx.trail?.(mz, pt);
    }
    ctx.fx.muzzleFlash(mz, camV, s.flash * lerp(1, 0.2, state.ads)); rackT = s.rack ? 0 : 9;
    if (s.shell && !(state.scope > 0.5)) { g.port.getWorldPosition(sv); sv.sub(o).multiplyScalar(2.3).add(o); vel.copy(rt).multiplyScalar(2.6 + Math.random() * 0.9).addScaledVector(upv, 1.5 + Math.random() * 0.8).addScaledVector(camV, 0.1 + Math.random() * 0.5).add(ctx.player.velocity); ctx.fx.shell(sv, vel); }
    play(s.sound);
    // viewmodel springs
    const ad = ease(state.ads), k = s.kick, am = lerp(1, 0.42, ad), rn = () => Math.random() - 0.5; const first = burst === 0 ? 1.25 : 1;
    sp.kz[1] += k.z * lerp(1, 0.62, ad) * first; sp.ky[1] += k.y * am * 0.6; sp.rx[1] += k.rx * lerp(1, s.kind ? 0.30 : s.pattern ? 0.22 : 0.07, ad) * first; sp.ry[1] += k.ry * rn() * 2 * lerp(1, 0.08, ad); sp.rz[1] += k.rz * (rn() * 1.6 + 0.35) * lerp(1, 0.55, ad);
    // camera recoil: fixed pattern with slight noise
    const p = s.pattern || PATTERN[Math.min(burst, 29)], c = lerp(1, 0.82, ad) * (ctx.player.crouching ? 0.85 : 1) * 0.001, rp = p[0] * c * (0.92 + Math.random() * 0.16), ry = (p[1] + rn() * 1.1) * c; ctx.player.addRecoil(rp, -ry); recP += rp * 0.55; recY -= ry * 0.45;
    ctx.player.addShake(s.shake || 0.045); fovKick = Math.min(1.2, fovKick + 0.55);
    bloom = Math.min(s.bloomMax, bloom + s.bloom); burst++; sinceShot = 0; boltT = 0; trig = 1; flashT = 0.045; flash.position.copy(g.muzzle.position).add(sv.set(-0.03, 0.10, -0.16)).applyMatrix4(g.g.matrix).applyMatrix4(rig.matrix); flash.intensity = (s.kind ? 0.6 : 0.9) * Math.min(2, s.flash) * (0.8 + Math.random() * 0.4);
    if (!a.mag) locked = true;
  }

  // ---- rockets: fast, smoking, and they go off on anything they touch
  const rb = buildRocket().bake(), rg = rb.geometries(null), rockets = [0, 1, 2].map(() => { const o = new THREE.Group(); for (const [k, g] of Object.entries(rg)) o.add(new THREE.Mesh(g, mats[k])); o.visible = false; ctx.scene.add(o); return { o, v: V(), t: 0, live: false, puff: 0 }; }), NZ = V(0, 0, -1);
  function launch(dir) {
    const r = rockets.find(r => !r.live) || rockets[0], w = ctx.physics.raycast(o, dir, 200), hit = pt.copy(o).addScaledVector(dir, w ? w.distance : 200); r.o.position.copy(o).addScaledVector(dir, 0.7).addScaledVector(rt, 0.06).addScaledVector(upv, -0.06);
    r.v.subVectors(hit, r.o.position).normalize().multiplyScalar(34); r.t = 0; r.puff = 0; r.live = true; r.o.visible = true; r.o.quaternion.setFromUnitVectors(NZ, sv.copy(r.v).normalize()); ctx.fx.backblast?.(sv.copy(o).addScaledVector(dir, -0.7), vel.copy(dir).negate());
  }
  function stepRockets(dt) {
    for (const r of rockets) {
      if (!r.live) continue; r.t += dt; const p = r.o.position, sp = r.v.length(), go = sp * dt; d.copy(r.v).divideScalar(sp);
      const w = ctx.physics.raycast(p, d, go + 0.1), en = ctx.enemies.raycast(p, d, w ? w.distance : go + 0.1), th = ctx.hitTarget(p, d, en ? en.distance : w ? w.distance : go + 0.1), h = th || en || w;
      if (h || r.t > 5) { r.live = false; r.o.visible = false; const c = h ? h.point.clone().addScaledVector(d, -0.15) : p.clone(); if (th) th.hit(500, d.clone()); blast(c, 8.5, 360, 1.5); continue; }
      ctx.fx.rocketTrail?.(p, d, go); p.addScaledVector(r.v, dt); r.o.rotateZ(dt * 9); if (sp < 75) r.v.multiplyScalar(1 + 2.2 * dt);
    }
  }

  // ---- grenades
  let nadeHeld = 0;
  function release() {
    const n = nades.find(n => !n.live) || nades[0], p = ctx.player; cam.updateMatrixWorld(true); const e = cam.matrixWorld.elements;
    d.set(-e[8], -e[9], -e[10]).normalize(); rt.set(e[0], e[1], e[2]).normalize(); o.setFromMatrixPosition(cam.matrixWorld); n.o.position.copy(o).addScaledVector(rt, -0.16).addScaledVector(d, 0.35); n.o.position.y -= 0.02;
    sv.subVectors(n.o.position, o); const l = sv.length(); if (ctx.physics.raycast(o, sv.divideScalar(l), l + 0.05)) n.o.position.copy(o).addScaledVector(d, 0.05);
    n.v.copy(d).multiplyScalar(16.5); n.v.y += 3.1; n.v.addScaledVector(p.velocity, 0.6); n.spin.set(-9 - Math.random() * 5, Math.random() * 4, 6); n.t = 2.6; n.live = true; n.still = false; n.snd = 0; n.o.visible = true; n.o.rotation.set(Math.random(), Math.random(), 0);
    // a tap on a phone throws it at the feet of the enemy the player faces; holding aims by hand
    const t = ctx.touch && nadeHeld < 0.3 && (ctx.aim?.target || ctx.aim?.near); if (t?.alive && !t.pos) { const q = t.position, g = t.vel, u = g ? Math.min(1.6, q.distanceTo(n.o.position) / 15) * 0.8 : 0, x = q.x + (g ? g.x * u : 0) - n.o.position.x, z = q.z + (g ? g.z * u : 0) - n.o.position.z, l = Math.hypot(x, z); if (l > 4.5 && l < 34) { const T = clamp(l / 16, 0.5, 2), k = Math.max(0.6, 1 - 0.7 / l) / T; n.v.set(x * k, (q.y + 0.1 - n.o.position.y) / T + 5.75 * T, z * k); n.t = T + 0.4; } }
    state.grenades--;
  }
  const R0 = 0.032;
  function stepNades(dt) {
    for (const n of nades) {
      if (!n.live) continue; const p = n.o.position; n.t -= dt; n.snd -= dt;
      if (!n.still) {
        n.v.y -= 11.5 * dt; let left = dt;
        for (let i = 0; i < 3 && left > 1e-5; i++) {
          const sp = n.v.length(); if (sp < 1e-4) break; sv.copy(n.v).divideScalar(sp); const h = ctx.physics.raycast(p, sv, sp * left + R0);
          if (!h) { p.addScaledVector(n.v, left); break; }
          const go = Math.max(0, h.distance - R0); p.addScaledVector(sv, go); p.addScaledVector(h.normal, 0.0015); left -= go / sp;
          const vn = n.v.dot(h.normal); if (vn < 0) { n.v.addScaledVector(h.normal, -vn); n.v.multiplyScalar(h.normal.y > 0.7 ? 0.68 : 0.8); const b = -vn * (h.material === 'dirt' || h.material === 'sand' ? 0.28 : 0.42); if (b > 0.55) n.v.addScaledVector(h.normal, b); if (-vn > 0.9 && n.snd <= 0) { n.snd = 0.06; play('grenadeBounce', { position: p, volume: clamp(-vn / 9, 0.15, 1) }); } n.spin.multiplyScalar(0.6); n.spin.x -= n.v.z * 4; n.spin.z += -n.v.x * 4; }
          if (h.normal.y > 0.7 && n.v.lengthSq() < 0.09) { n.still = true; break; }
        }
        if (p.y < R0) p.y = R0; n.o.rotation.x += n.spin.x * dt; n.o.rotation.y += n.spin.y * dt; n.o.rotation.z += n.spin.z * dt;
      }
      if (n.t <= 0) boom(n);
    }
  }
  function boom(n) { n.live = false; n.o.visible = false; const p = n.o.position.clone(); p.y += 0.12; blast(p, 7.5 * state.mods.nade, 260 * state.mods.nade); rounds.split(p, blast); }
  function blast(p, radius, dmg, k = 1) {
    const pl = ctx.player, dist = p.distanceTo(pl.eye); ctx.fx.explosion(p); play('explosion', { position: p }); ctx.blast(p, radius, dmg);
    if (dist < 7.5 && (ctx.physics.lineOfSight(p, pl.eye) || ctx.physics.lineOfSight(p, sv.set(pl.position.x, pl.position.y + 0.8, pl.position.z)))) pl.damage(Math.min(dmg > 300 ? 20 : 70, 70 * Math.pow(1 - dist / 7.5, 1.1)), p, 'blast', dmg > 300 ? 'your own rocket' : 'your own grenade');
    pl.addShake(clamp((1.15 - dist / 26) * k));
  }
  // the path of a throw, drawn while the grenade button is held
  const AN = 26, arcG = new THREE.BufferGeometry(); arcG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(AN * 3), 3)); const arc = new THREE.Points(arcG, new THREE.PointsMaterial({ color: 0xffd08a, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false })); arc.frustumCulled = false; arc.visible = false; ctx.scene.add(arc);
  const land = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); land.visible = false; ctx.scene.add(land);
  function showArc(on) {
    arc.visible = on; state.aimNade = on; if (!on) { land.visible = false; return; }
    const e = cam.matrixWorld.elements, a = arcG.attributes.position; d.set(-e[8], -e[9], -e[10]).normalize(); rt.set(e[0], e[1], e[2]).normalize(); o.setFromMatrixPosition(cam.matrixWorld); pt.copy(o).addScaledVector(rt, -0.16).addScaledVector(d, 0.35); pt.y -= 0.02; vel.copy(d).multiplyScalar(16.5); vel.y += 3.1; vel.addScaledVector(ctx.player.velocity, 0.6); land.visible = false; let n = 0;
    for (; n < AN; n++) { let hit = null; for (let k = 0; k < 2; k++) { const l = vel.length() * 0.034, h = ctx.physics.raycast(pt, sv.copy(vel).normalize(), l); if (h) { hit = h; break; } pt.addScaledVector(vel, 0.034); vel.y -= 11.5 * 0.034; } if (hit) { land.visible = hit.normal.y > 0.6; land.position.copy(hit.point); land.position.y += 0.03; break; } a.setXYZ(n, pt.x, pt.y, pt.z); }
    arcG.setDrawRange(2, Math.max(0, n - 2)); a.needsUpdate = true;
  }

  // ---- per-frame
  const gp = new Float32Array(6), mg = new Float32Array(5), hd = new Float32Array(1), hp = V(), hq = new THREE.Quaternion(), mp = V(), mq = new THREE.Quaternion(), ELB = [[V(0.150, -0.360, 0.060), V(-0.235, -0.400, 0.060)], [V(0.215, -0.440, -0.030), V(-0.240, -0.440, -0.030)]], el = V(), im = new THREE.Matrix4();
  const aim = (hand, elbow) => { // sleeve runs from the wrist towards the elbow (rig space)
    el.copy(elbow).applyMatrix4(im); hand.group.updateMatrix(); m1.copy(hand.group.matrix).invert(); el.applyMatrix4(m1); sv.set(0, -0.001, 0.022); el.sub(sv).normalize(); if (el.z < 0.8) { el.z = 0.8; el.normalize(); } hand.sleeve.position.copy(sv); hand.sleeve.quaternion.setFromUnitVectors(Z, el);
  };
  function update(dt) {
    const I = ctx.input, P = ctx.player, alive = P.alive; let S = SPEC[state.index], a = ammo[state.index]; mats.sync(); const RL = RELOAD[S.reload];
    // ---- requests
    if (alive) {
      if (I.switchTo !== null && I.switchTo !== undefined && state.owned[I.switchTo] && I.switchTo !== (act === 'lower' ? next : state.index) && !(act === 'nade' && thrown)) { next = I.switchTo; if (act !== 'lower') { const t = act === 'raise' ? 0.24 * (1 - clamp(actT / 0.34)) : 0; setAct('lower'); actT = t; play('switch'); } autoRe = 0; }
      else if (act === 'lower' && I.switchTo === state.index) { setAct('raise'); actT = 0.15; }
      else if (act === 'nade' && thrown && I.switchTo !== null && I.switchTo !== undefined && I.switchTo !== state.index) I.nextSwitch = I.switchTo;
      if (I.grenadeCancel) { I.grenadeCancel = false; nadeReq = 0; if (act === 'nade' && !thrown) setAct(null); }
      if (I.reloadPressed) reload();
      if (I.grenadePressed) nadeReq = 0.5; else nadeReq = I.grenadeHeld && nadeReq > 0 ? 0.5 : nadeReq - dt;
      if (nadeReq > 0 && state.grenades > 0 && (!act || act === 'reload')) { nadeReq = 0; setAct('nade'); thrown = false; play('grenadeThrow', { volume: 0.4 }); }
    }
    // ---- timers
    if (act !== 'nade') nadeHeld = 0; else if (I.grenadeHeld) nadeHeld += dt;
    actT += act === 'reload' ? dt / (S.slow || 1) * state.mods.reload : dt; if (act === 'nade' && !thrown && I.grenadeHeld && actT > 0.30) actT = 0.30; rackT += dt; cd -= dt; sinceShot += dt; raise -= dt; buffered -= dt; if (I.firePressed) buffered = 0.22; if (P.sprinting) raise = 0.15; if (sinceShot > 0.16 && !I.fire || sinceShot > 0.3) burst = 0;
    bloom -= bloom * damp(sinceShot > 0.12 ? 9 : 2.2, dt);
    // ---- actions
    let hold = 0;
    if (act === 'reload') {
      const r = RL, T = r.t[empty ? 1 : 0]; state.reloadProgress = clamp(actT / T);
      if (stage === 0 && actT >= r.out) { stage = 1; play('reloadOut'); sp.rx[1] -= 0.6; sp.ky[1] += 0.12; sp.cx[1] -= 0.16; sp.cz[1] += 0.22; }
      if (stage === 1 && actT >= r.in) { stage = 2; play('reloadIn'); const n = Math.min(magOf(state.index) - a.mag, a.reserve); a.mag += n; if (state.index !== 3) a.reserve -= n; /* the sidearm never runs out */ sync(); sp.rx[1] += 1.2; sp.ky[1] += 0.30; sp.rz[1] += 0.8; sp.cx[1] += 0.34; sp.cz[1] -= 0.30; }
      if (stage === 2 && empty && actT >= r.bolt) { stage = 3; play('bolt'); locked = false; sp.rx[1] -= 0.9; sp.kz[1] += 0.25; sp.rz[1] -= 1.2; sp.cx[1] -= 0.12; }
      if (stage === 2 && !empty) locked = false; if (r.tug && !tugged && actT >= r.tug) { tugged = true; sp.cx[1] -= 0.20; sp.cz[1] += 0.14; sp.rx[1] -= 0.5; }
      if (actT >= T || (stage >= (empty ? 3 : 2) && buffered > 0 && actT > T - 0.42)) setAct(null);
    } else if (act === 'lower') { if (actT >= 0.24) { show(next); S = SPEC[next]; a = ammo[next]; rackT = 9; bloom = 0; burst = 0; setAct('raise'); } }
    else if (act === 'raise') { if (actT >= 0.34) setAct(null); }
    else if (act === 'nade') { if (!thrown && actT >= 0.40) { thrown = true; release(); play('grenadeThrow'); } if (actT >= 0.82) setAct(null); }
    // ---- fire control
    if (autoRe > 0 && !act) { autoRe -= dt; if (autoRe <= 0) reload(); }
    const want = S.auto ? I.fire || buffered > 0.12 : buffered > 0;
    if (cd < -dt) cd = Math.min(0, cd + 0) < -0.02 && !want ? 0 : Math.max(cd, -dt);
    if (alive && want && !act && raise <= 0 && !P.sprinting && wall < 0.75 && cd <= 0) {
      if (a.mag > 0) { shoot(); cd += 60 / S.rpm / (rounds.fast > 0 ? 1.5 : 1); buffered = 0; }
      else { play('dryfire'); trig = 1; cd = 0.3; buffered = 0; if (a.reserve > 0) autoRe = 0.16; else if (!ctx.touch) { const k = [0, 2, 1, 3].find(i => state.owned[i] && ammo[i].mag + ammo[i].reserve > 0); if (k !== undefined) I.switchTo = k; } }
    }
    // ---- aiming
    const canAds = alive && I.ads && !act && !P.sprinting && raise < 0.06 && wall < 0.9; state.ads = clamp(state.ads + (canAds ? dt : -dt * 1.1) / S.adsTime); const ad = ease(state.ads);
    const mv = clamp(P.speed / 4.7, 0, 1.6); moveK += (mv - moveK) * damp(9, dt); air += ((P.grounded ? 0 : 1) - air) * damp(12, dt); crouch += ((P.crouching && !P.sliding ? 1 : 0) - crouch) * damp(10, dt);
    const close = ctx.touch && ctx.aim?.on && !S.pellets ? S.scope ? ctx.aim.range < 10 ? 0.15 : 1 : 0.4 : 1; // a locked gun is steadier in the hands
    state.spread = close * lerp((S.hip * (1 - 0.25 * crouch) + 0.013 * moveK + 0.03 * air + bloom) * state.mods.spread, S.ads + 0.0022 * moveK + 0.02 * air + bloom * 0.045, ad);
    // ---- recoil recovery: part of the climb settles once firing stops, less whatever the player already pulled down
    if (I.lookY > 0) recP = Math.max(0, recP - I.lookY * 0.0021 * (ctx.sensitivity || 1) * (cam.fov / 75));
    if (sinceShot > 0.13 && (recP > 1e-5 || Math.abs(recY) > 1e-5)) { const k = damp(7.5, dt), x = recP * k, y = recY * k; P.addRecoil(-x, -y); recP -= x; recY -= y; }
    // ---- field of view. The depth scale keeps the viewmodel at its own field of view
    fovKick -= fovKick * damp(16, dt); sprint += ((P.sprinting && !act ? 1 : 0) - sprint) * damp(P.sprinting ? 9 : 17, dt); slide += ((P.sliding ? 1 : 0) - slide) * damp(10, dt);
    const base = ctx.baseFov || 75, fov = lerp(base + 3 * sprint + 3 * slide, S.adsFov * base / 75, ad) - fovKick * 0.5; if (Math.abs(fov - cam.fov) > 1e-4) { cam.fov = fov; cam.updateProjectionMatrix(); }
    state.scope = S.scope ? clamp((ad - 0.72) / 0.2) : 0; if ((state.scope > 0.6) !== scoped) { scoped = !scoped; rig.visible = !scoped; }
    if (state.scope > 0.5 && alive) { const k = (ctx.touch ? 0.35 : 0.8) * (P.crouching ? 0.3 : 1) * (1 + 1.5 * moveK) * dt * 0.0024; P.yaw += Math.sin(ctx.time * 0.9) * k; P.pitch += Math.cos(ctx.time * 1.3) * k * 0.8; }
    const vm = lerp(56, S.vmAds, ad); root.scale.z = Math.tan(vm * RAD / 2) / Math.tan(cam.fov * RAD / 2);
    // ---- wall proximity
    { const e = cam.matrixWorld.elements; cam.updateMatrixWorld(true); o.setFromMatrixPosition(cam.matrixWorld); d.set(-e[8], -e[9], -e[10]).normalize(); const reach = S.kind ? 0.62 : 0.92, h = ctx.physics.raycast(o, d, reach + 0.15), w = h ? clamp((reach - h.distance) / 0.42) : 0; wall += (w - wall) * damp(13, dt); }
    // ---- viewmodel motion
    const t = ctx.time, amp = lerp(1, 0.10, ad), calm = 1 - ad, lx = clamp(I.lookX, -60, 60), ly = clamp(I.lookY, -60, 60);
    spring(sp.sx, clamp(lx * 0.055 / Math.max(dt * 60, 0.3), -1.5, 1.5), 130, 17, dt); spring(sp.sy, clamp(ly * 0.055 / Math.max(dt * 60, 0.3), -1.5, 1.5), 130, 17, dt);
    const c = Math.cos(P.yaw), s = Math.sin(P.yaw), sideV = P.velocity.x * c - P.velocity.z * s, fwdV = -(P.velocity.x * s + P.velocity.z * c); spring(sp.lx, clamp(sideV / 5, -1.4, 1.4), 90, 15, dt); spring(sp.ly, clamp(fwdV / 6, -1.3, 1.3), 90, 15, dt); spring(sp.dip, clamp(-P.velocity.y * 0.09, -0.5, 0.7) * (P.grounded ? 0 : 1), 170, 14, dt);
    const kz = spring(sp.kz, 0, 420, 30, dt), ky = spring(sp.ky, 0, 260, 20, dt), krx = spring(sp.rx, 0, 330, 24, dt), kry = spring(sp.ry, 0, 260, 21, dt), krz = spring(sp.rz, 0, 240, 17, dt);
    const g = guns[state.index], H0 = S.hipPose, sprinting = ease(sprint), bobA = P.grounded && !P.sliding ? Math.min(1, P.speed / 5) : 0; reP += (bobA - reP) * damp(8, dt);
    const b = P.bob, bx = Math.sin(b) * reP, by = -Math.abs(Math.cos(b)) * reP + reP * 0.5, br = Math.sin(t * 1.15), br2 = Math.sin(t * 0.83 + 1);
    let x = lerp(H0[0], 0, ad), y = lerp(H0[1], -g.model.sightY, ad), z = lerp(H0[2], -S.eye - g.model.sightZ, ad), rx = lerp(H0[3], 0, ad), ry = lerp(H0[4], 0, ad), rz = lerp(H0[5], 0, ad);
    const mid = Math.sin(state.ads * Math.PI) * (act ? 0 : 1); y -= mid * 0.010; rz -= mid * 0.10; rx += mid * 0.015; // small arc while the gun comes up
    // bob, breathing, sway. In ADS only translation is left, so the collimated dot stays on the point of aim
    x += bx * 0.0085 * amp * (1 + sprinting * 1.6) + br2 * 0.0008 * lerp(1, 0.2, ad); y += by * 0.0095 * amp * (1 + sprinting * 1.3) + br * 0.0014 * lerp(1, 0.1, ad); rz += (bx * 0.012 * (1 + sprinting * 2)) * calm; rx += by * 0.010 * calm; ry += bx * 0.008 * calm;
    x += -sp.sx[0] * 0.012 * lerp(1, 0.22, ad) - sp.lx[0] * 0.006 * amp; y += sp.sy[0] * 0.010 * lerp(1, 0.22, ad) + sp.dip[0] * 0.032 * lerp(1, 0.2, ad); z += sp.ly[0] * 0.008 * calm; ry += sp.sx[0] * 0.040 * calm; rx += sp.sy[0] * 0.034 * calm + sp.dip[0] * 0.05 * calm; rz += (-sp.sx[0] * 0.05 - sp.lx[0] * 0.045) * lerp(1, 0.12, ad);
    y -= crouch * 0.006 * calm; x -= crouch * 0.008 * calm; rz += crouch * 0.05 * calm;
    // sprint and slide poses
    const pi = S.kind; if (sprinting > 0.001) { const k = sprinting * calm; x += (pi ? -0.010 : -0.030) * k; y += (pi ? -0.030 : -0.022) * k; z += (pi ? 0.045 : 0.060) * k; rx += (pi ? 0.42 : -0.12) * k; ry += (pi ? 0.16 : 0.72) * k; rz += (pi ? -0.05 : 0.20) * k; }
    if (slide > 0.001) { const k = slide * calm; rz += 0.26 * k; y += 0.012 * k; x -= 0.022 * k; ry += 0.05 * k; }
    if (wall > 0.001) { const k = ease(wall) * (1 - 0.55 * ad); z += 0.10 * k; y -= 0.045 * k; rx += (pi ? 0.55 : 0.62) * k; ry += 0.22 * k; rz += 0.12 * k; }
    // recoil
    z += kz; y += ky * 0.4 + krx * 0.012; rx += krx; ry += kry; rz += krz;
    // actions
    let hand = 0, L = 0, magOn = true; mp.copy(g.seat); mq.setFromAxisAngle(V1, g.parts.mag.userData.rx); mg.fill(0);
    if (act === 'reload') {
      const r = RL; track(empty ? r.gunE : r.gun, actT, gp); x += gp[0]; y += gp[1]; z += gp[2]; rx += gp[3]; ry += gp[4]; rz += gp[5]; track(r.mag, actT, mg); track(empty ? r.handE : r.hand, actT, hd); hand = hd[0]; L = 1;
      if (r.drop && actT < r.swap[1]) { const f = Math.max(0, actT - r.out + 0.02); mg[1] = -Math.min(0.5, 0.6 * f + 9 * f * f); mg[2] = f * 0.06; magOn = actT < r.swap[0] + 0.15 || actT > r.swap[1]; }
    } else if (act === 'lower' || act === 'raise') { const k = act === 'lower' ? ease(actT / 0.24) : 1 - ease(clamp(actT / 0.34) * 1.0); y -= 0.21 * k; rx -= 0.62 * k; rz += 0.22 * k; x += 0.02 * k; z += 0.03 * k; }
    else if (act === 'nade') { const k = Math.min(ease(actT / 0.2), 1 - ease((actT - 0.52) / 0.3)); y -= 0.050 * k; x += 0.035 * k; rx -= 0.10 * k; rz += 0.30 * k; ry -= 0.10 * k; }
    if (equip > 0) { equip = Math.max(0, equip - dt / 0.55); const k = ease(equip); y -= 0.2 * k; rx -= 0.6 * k; }
    if (!alive) { reP = 0; y -= 0.0; downT = Math.min(1, downT + dt * 1.8); } else downT = 0; if (downT) { y -= 0.35 * ease(downT); rx -= 0.7 * ease(downT); }
    // hand-worked action: bolt pull or pump
    let rk = 0, rh = 0; if (S.rack && rackT < S.rack && !act) { const u = rackT / S.rack; rk = u < 0.3 ? 0 : u < 0.5 ? ease((u - 0.3) / 0.2) : u < 0.58 ? 1 : 1 - ease((u - 0.58) / 0.2); rh = Math.min(ease((u - 0.08) / 0.2), 1 - ease((u - 0.80) / 0.2)); if (u - dt / S.rack < 0.32 && u >= 0.32) play(S.pellets ? 'pump' : 'boltPull'); rx += (S.pellets ? 0.05 : 0.09) * rh - rk * 0.03; rz += (S.pellets ? -0.05 : -0.20) * rh; y -= 0.012 * rh; z += rk * 0.012; ry += (S.pellets ? 0 : 0.10) * rh; }
    // rotate about the grip so that the muzzle swings, not the whole gun. ADS uses the eye line itself
    e1.set(rx, ry, rz, 'YXZ'); q1.setFromEuler(e1); const py = lerp(-0.05, g.model.sightY, ad), pz = lerp(-0.02, g.model.sightZ + 0.05, ad); sv.set(0, py, pz); hp.copy(sv).applyQuaternion(q1); g.g.quaternion.copy(q1); g.g.position.set(x + sv.x - hp.x, y + sv.y - hp.y, z + sv.z - hp.z); g.g.updateMatrix(); im.copy(g.g.matrix).invert();
    // magazine, bolt, trigger
    const mag = g.parts.mag; mag.visible = magOn; mag.position.set(mp.x + mg[0], mp.y + mg[1], mp.z + mg[2]); mag.rotation.set(mag.userData.rx + mg[3], 0, mg[4]);
    if (pi && act === 'reload' && mg[1] < 0) { const r = mag.userData.rx; mag.position.set(mp.x + mg[0], mp.y + mg[1] * Math.cos(r), mp.z + mg[2] - mg[1] * -Math.sin(r) * (mg[1] > -0.13 ? 1 : 0.6)); }
    boltT += dt; const cyc = boltT < 0.018 ? boltT / 0.018 : Math.max(0, 1 - (boltT - 0.018) / 0.042); bolt = locked && boltT > 0.018 ? 1 : cyc; if (S.rack) bolt = Math.max(rk, locked && rackT > 9e9 ? 1 : 0); g.parts.bolt.position.z = bolt * (pi ? 0.031 : S.pellets ? 0.045 : S.rack ? 0.078 : 0.036); if (g.parts.pump) g.parts.pump.position.z = g.parts.pump.userData.p.z + rk * 0.082;
    if (S.scope) { g.right.group.position.copy(g.rp); g.right.group.quaternion.copy(g.rq); if (rh > 0) { sv.copy(KNOB.p); sv.z += bolt * 0.078; g.right.group.position.lerp(sv, rh); g.right.group.quaternion.slerp(KNOB.q, rh); } }
    trig = Math.max(I.fire && !act && !P.sprinting ? 1 : 0, trig - dt * 9); g.parts.trigger.rotation.x = -0.24 * trig;
    // ---- hands
    const curl = g.Rt, off = clamp(sprinting + (act ? 0.8 : 0)); for (let i = 0; i < 21; i++) curl[i] = g.R[i]; for (let i = 0; i < 4; i++) curl[i] = lerp(g.R[i] + trig * TRIG[i], REST_INDEX[pi][i], off); g.right.pose(curl);
    const A = g.L[0]; hp.copy(A.p); hq.copy(A.q); let P0 = g.poses[0], P1 = P0, u = 0;
    if (L) {
      const M = g.L[1], k1 = Math.min(1, hand); // hand rides on the magazine
      q2.setFromEuler(e1.set(mg[3], 0, mg[4])); sv.copy(M.p).sub(mp).applyQuaternion(q2).add(mp).add(pt.set(mg[0], mg[1], mg[2])); q2.multiply(M.q);
      if (pi && actT < RL.swap[1]) sv.set(M.p.x - 0.10 * k1, M.p.y - 0.26 * k1, M.p.z + 0.05), q2.copy(M.q);
      if (hand <= 1 || !g.L[2]) { hp.lerp(sv, k1); hp.x -= Math.sin(k1 * Math.PI) * 0.020; hp.y -= Math.sin(k1 * Math.PI) * 0.028; hq.slerp(q2, k1); P1 = g.poses[1]; u = k1; if (k1 > 0 && k1 < 1) openK = Math.sin(k1 * Math.PI); }
      else { const k2 = hand - 1, Bp = g.L[2]; hp.copy(sv).lerp(Bp.p, k2); hp.x -= Math.sin(k2 * Math.PI) * 0.03; hq.copy(q2).slerp(Bp.q, k2); P0 = g.poses[1]; P1 = g.poses[2]; u = k2; if (stage === 2 && actT > 1.72) hp.x += 0.012 * Math.sin(clamp((actT - 1.72) / 0.14) * Math.PI); }
    }
    if (g.parts.pump && !L) hp.z += rk * 0.082;
    heldNade.visible = false;
    if (act === 'nade') { // support hand drops, comes up with the grenade and throws past the left of the view
      track(NADE, actT, nk); el.set(nk[0], nk[1], nk[2]); q2.setFromEuler(e1.set(nk[3], nk[4], nk[5], 'YXZ')); const k = Math.min(ease(actT / 0.14), 1 - ease((actT - 0.60) / 0.2)); sv.copy(el).applyMatrix4(im); hp.lerp(sv, k); mq.setFromRotationMatrix(im).multiply(q2); hq.slerp(mq, k); P1 = nadePose; u = actT < 0.41 ? k : k * 0.35; if (heldNade.parent !== g.left.group) g.left.group.add(heldNade); heldNade.visible = !thrown && actT > 0.10;
    }
    const cur = g.cur; for (let i = 0; i < 21; i++) cur[i] = lerp(P0[i], P1[i], u); if (openK) { for (let f = 0; f < 4; f++) for (let j = 1; j < 4; j++) cur[f * 4 + j] *= 1 - 0.5 * openK; openK = 0; }
    g.left.pose(cur); g.left.group.position.copy(hp); g.left.group.quaternion.copy(hq); aim(g.right, ELB[pi][0]); aim(g.left, ELB[pi][1]);
    // reload swap: hide the instant the hand changes magazines (below the frame)
    // ---- lights and optic
    flashT -= dt; if (flashT <= 0) flash.intensity = 0; else flash.intensity *= Math.exp(-28 * dt);
    if (g.reticle) { root.updateMatrixWorld(true); m1.copy(g.reticle.matrixWorld).invert(); mats.reticle.uniforms.eye.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(m1); }
    rounds.update(dt); stepNades(dt); stepRockets(dt); showArc(alive && act === 'nade' && !thrown && !!I.grenadeHeld);
    // the view takes the pull and the blow of a magazine change. The player module sets the camera afresh every frame, so nothing accumulates
    const cx = spring(sp.cx, 0, 210, 19, dt), cz = spring(sp.cz, 0, 190, 17, dt); if (alive && Math.abs(cx) + Math.abs(cz) > 1e-5) { cam.rotation.x += cx; cam.rotation.z += cz; cam.updateMatrixWorld(true); }
  }
  const TRIG = [0, 0.05, 0.12, 0.08], REST_INDEX = [[0.36, -0.22, 0.08, 0.06], [-0.04, 0.10, 0.20, 0.12]]; // trigger finger: squeeze, and laid along the frame
  const V1 = V(1, 0, 0), nk = new Float32Array(6); let openK = 0, downT = 0, tugged = false;
  const NADE = [[0, -0.16, -0.42, -0.20, 0.2, 0, 0], [0.12, -0.17, -0.34, -0.22, 0.3, -0.1, 0.4], [0.27, -0.175, -0.115, -0.24, 0.9, -0.15, 0.55], [0.34, -0.18, -0.085, -0.21, 1.05, -0.15, 0.5], [0.42, -0.10, -0.060, -0.44, 0.0, -0.25, 0.35], [0.54, -0.05, -0.22, -0.46, -0.9, -0.3, 0.2], [0.70, -0.14, -0.42, -0.28, -0.5, 0, 0], [0.82, -0.14, -0.42, -0.28, 0, 0, 0]];

  function reset() { rounds.reset(); nadeReq = 0; plain();
    ammo.forEach((a, i) => { a.mag = SPEC[i].mag; a.reserve = SPEC[i].reserve; state.owned[i] = !SPEC[i].found; }); rackT = 9; for (const r of rockets) { r.live = false; r.o.visible = false; } state.grenades = NADES; state.ads = 0; setAct(null); show(0); for (const k in sp) sp[k][0] = sp[k][1] = 0;
    cd = burst = bloom = raise = sprint = buffered = autoRe = trig = wall = slide = crouch = flashT = recP = recY = fovKick = air = moveK = reP = downT = 0; boltT = sinceShot = 9; locked = false; equip = 1; flash.intensity = 0; state.spread = SPEC[0].hip; for (const n of nades) { n.live = false; n.o.visible = false; } cam.fov = ctx.baseFov || 75; cam.updateProjectionMatrix();
  }
  function refill() { state.magSize = magOf(state.index); ammo.forEach((a, i) => { a.mag = magOf(i); a.reserve = resOf(i); }); state.grenades = state.mods.nadeMax; autoRe = 0; if (act !== 'reload') locked = false; else empty = empty && stage < 3; sync(); }
  function own(i) { state.owned[i] = true; ctx.events.emit('weapons'); }
  function scavenge() { const a = ammo[state.index]; a.reserve = Math.min(resOf(state.index), a.reserve + Math.ceil(magOf(state.index) * 0.3)); sync(); }
  function give(i) { state.owned[i] = true; ammo[i].mag = SPEC[i].mag; ammo[i].reserve = SPEC[i].reserve; ctx.input.nextSwitch = i; ctx.events.emit('weapons'); }
  const cycle = d => { let i = state.index; do i = (i + d + SPEC.length) % SPEC.length; while (!state.owned[i]); return i; };
  // test hook: where the aiming mark lands on screen
  const debug = { R: guns.map(g => [...g.R].map(v => v.toFixed(2)).join(" ")), root, RELOAD, HOLD, rig, guns, flash, nades, SPEC, ammo, sightNDC() { cam.updateMatrixWorld(true); const g = guns[state.index], v = V(0, g.model.sightY, SPEC[state.index].kind ? -0.1464 : -4000).applyMatrix4(g.g.matrixWorld).project(cam); return { x: v.x, y: v.y }; }, muzzle: () => guns[state.index].muzzle.getWorldPosition(V()).toArray(), info: () => ({ act, actT, stage, locked, wall, sprint }) };
  reset(); return { state, update, reset, refill, own, scavenge, debug, give, cycle, blast };
}
