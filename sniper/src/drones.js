// Things in the air and things that blow up: three kinds of drone, a gunship, and fuel drums. All of them are entries in ctx.targets.
import { MAP } from './map.js';
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a), PI = Math.PI, UP = V(0, 1, 0);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// smooth body through super-elliptic sections [z, y, half width, half height, power]; forward is +Z
function loft(B, secs, n = 18) {
  const b = B.b, pt = (s, i) => { const a = i / n * PI * 2, c = Math.cos(a), d = Math.sin(a), k = 2 / (s[4] || 2.4); return [Math.sign(c) * Math.abs(c) ** k * s[2], s[1] + Math.sign(d) * Math.abs(d) ** k * s[3], s[0]]; };
  const P = secs.map(s => Array.from({ length: n + 1 }, (_, i) => pt(s, i))); b.room(secs.length * (n + 1) + 2, secs.length * n * 6); const at = b.n;
  P.forEach((r, j) => r.forEach((p, i) => { const u = P[j][(i + 1) % n], w = P[j][(i + n - 1) % n], f = P[Math.min(P.length - 1, j + 1)][i], g = P[Math.max(0, j - 1)][i], t = [u[0] - w[0], u[1] - w[1], 0], z = [f[0] - g[0], f[1] - g[1], f[2] - g[2]]; let x = t[1] * z[2], y = -t[0] * z[2], q = t[0] * z[1] - t[1] * z[0]; if (!(Math.hypot(x, y, q) > 1e-7)) { x = p[0]; y = p[1] - secs[j][1]; q = j ? 0.5 : -0.5; }
    B.vtx(p[0], p[1], p[2], x, y, q, (i / n * 3 * Math.max(secs[j][2], 0.1)) * B.tile * 2, p[2] * B.tile); }));
  for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) { const q = at + j * (n + 1) + i, r = q + n + 1; B.tri(q, q + 1, r); B.tri(q + 1, r + 1, r); }
  for (const [j, s] of [[0, -1], [P.length - 1, 1]]) { const c = b.n, k = secs[j]; b.room(n + 2, n * 3); B.vtx(0, k[1], k[0], 0, 0, s, 0, 0); for (let i = 0; i <= n; i++) B.vtx(P[j][i][0], P[j][i][1], k[0], 0, 0, s, P[j][i][0], P[j][i][1]); for (let i = 0; i < n; i++) s > 0 ? B.tri(c, c + 1 + i, c + 2 + i) : B.tri(c, c + 2 + i, c + 1 + i); }
}
const ARM = 0.43;
function droneBody(kind) { return B => {
  const c = { gun: [0.06, 0.065, 0.062], ram: [0.20, 0.052, 0.02], bomb: [0.10, 0.11, 0.075] }[kind];
  B.use('coat', c); loft(B, [[-0.27, 0.01, 0.05, 0.03], [-0.22, 0.012, 0.1, 0.055], [-0.05, 0.02, 0.135, 0.078], [0.12, 0.015, 0.125, 0.07], [0.22, 0, 0.085, 0.05], [0.27, -0.005, 0.045, 0.028]], 20);
  B.use('grime', 0x101112).box(0, 0.1, -0.06, 0.13, 0.05, 0.2, { b: 0.012 }); for (const s of [-1, 1]) B.box(s * 0.13, 0.02, -0.05, 0.02, 0.05, 0.16, { b: 0.006 });
  B.use('steel', 0x8a8d90); B.rod(0.05, 0.1, -0.15, 0.075, 0.25, -0.19, 0.0035, 5); B.rod(-0.05, 0.1, -0.15, -0.075, 0.25, -0.19, 0.0035, 5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * ARM, z = sz * ARM * 0.9; B.use('grime', 0x17181a); B.tube([[sx * 0.09, 0.02, sz * 0.09], [x * 0.6, 0.045, z * 0.6], [x, 0.04, z]], 0.02, 8); B.cyl(x, 0.055, z, 0.036, 0.08, 14); B.use('steel', 0xa0a0a0).cyl(x, 0.105, z, 0.014, 0.03, 10);
    B.use('coat', c); const pts = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * PI * 2; pts.push([x + Math.cos(a) * 0.235, 0.09, z + Math.sin(a) * 0.235]); } B.tube(pts, 0.011, 6); B.use('grime', 0x17181a); for (let k = 0; k < 3; k++) { const a = k * PI * 2 / 3 + 0.4; B.rod(x, 0.075, z, x + Math.cos(a) * 0.23, 0.086, z + Math.sin(a) * 0.23, 0.006, 4); } }
  B.use('grime', 0x0d0e0f); B.cyl(0, -0.055, 0.2, 0.055, 0.075, 16, { axis: 'x' }); B.use('glass').cyl(0, -0.055, 0.25, 0.03, 0.02, 14, { axis: 'z' });
  if (kind === 'gun') { B.use('steel', 0x55585a).box(0, -0.125, 0.0, 0.07, 0.07, 0.34, { b: 0.01 }); B.cyl(0, -0.12, 0.31, 0.013, 0.34, 10, { axis: 'z' }); B.cyl(0, -0.12, 0.5, 0.02, 0.07, 10, { axis: 'z' }); B.use('coat', 0x3c4030).box(0.085, -0.13, -0.04, 0.09, 0.12, 0.13, { b: 0.012 }); }
  if (kind === 'ram') { B.use('coat', c); for (const s of [-1, 1]) { B.box(s * 0.34, 0.0, -0.16, 0.62, 0.022, 0.26, { ry: s * 0.45, b: 0.006 }); B.box(s * 0.58, 0.09, -0.3, 0.018, 0.2, 0.17, { b: 0.004 }); } B.use('paint', 0xd8d2c4).box(0, 0.075, 0.16, 0.05, 0.02, 0.2, { b: 0.003 }); B.use('coat', [0.16, 0.17, 0.12]).cyl(0, -0.13, 0.05, 0.062, 0.36, 16, { axis: 'z' }); B.use('steel', 0xb08a3a).cyl(0, -0.13, 0.28, 0.06, 0.12, 16, { axis: 'z', r2: 0.012 }); for (const s of [-1, 1]) B.use('grime', 0xc89b1c).box(s * 0.105, 0.05, 0.08, 0.02, 0.03, 0.1, { b: 0.003 }); }
  if (kind === 'bomb') { B.use('steel', 0x4c4f50).box(0, -0.085, 0, 0.36, 0.02, 0.26, { b: 0.004 }); for (const x of [-0.12, 0, 0.12]) { B.use('coat', 0x4a5238).cyl(x, -0.16, 0, 0.042, 0.13, 12); B.cyl(x, -0.24, 0, 0.042, 0.04, 12, { r2: 0.042, b: 0.015 }); } }
  B.use('grime', 0x17181a); for (const s of [-1, 1]) { B.rod(s * 0.1, -0.02, 0.1, s * 0.2, -0.22, 0.14, 0.007, 5); B.rod(s * 0.1, -0.02, -0.14, s * 0.2, -0.22, -0.18, 0.007, 5); B.rod(s * 0.2, -0.22, -0.24, s * 0.2, -0.22, 0.2, 0.008, 5); }
}; }
function heliBody(B) {
  const c = [0.055, 0.062, 0.05], d = [0.035, 0.038, 0.036];
  B.use('coat', c); loft(B, [[4.75, -0.35, 0.12, 0.12], [4.5, -0.33, 0.36, 0.3], [3.9, -0.2, 0.52, 0.52, 3], [2.8, -0.05, 0.6, 0.72, 3], [1.4, 0.1, 0.72, 0.92, 3.2], [-0.2, 0.15, 0.8, 1.0, 3.2], [-1.6, 0.25, 0.68, 0.82, 3], [-2.8, 0.42, 0.4, 0.5], [-4.5, 0.55, 0.26, 0.33], [-6.9, 0.68, 0.17, 0.22]].reverse(), 26);
  // engine deck, mast, exhausts
  B.use('coat', d); loft(B, [[1.3, 1.02, 0.3, 0.12], [0.9, 1.15, 0.5, 0.34, 3], [-0.6, 1.2, 0.52, 0.38, 3], [-1.8, 1.05, 0.34, 0.26]].reverse(), 20);
  for (const s of [-1, 1]) { B.use('coat', c); loft(B, [[0.9, 0.78, 0.27, 0.27], [0.4, 0.8, 0.33, 0.33], [-0.9, 0.82, 0.31, 0.31], [-1.5, 0.84, 0.22, 0.22]].reverse().map(q => q), 4); B.at(s * 0.86, 0.8, 0, 0, () => { B.use('coat', c).cyl(0, 0, -0.2, 0.33, 2.1, 20, { axis: 'z', b: 0.05 }); B.use('grime', 0x050505).cyl(0, 0, 0.87, 0.24, 0.06, 18, { axis: 'z' }); B.use('steel', 0x6a5a4a).cyl(s * 0.05, 0.03, -1.4, 0.21, 0.5, 16, { axis: 'z', r2: 0.25 }); B.use('grime', 0x050505).cyl(s * 0.05, 0.03, -1.66, 0.17, 0.04, 14, { axis: 'z' }); }); }
  B.use('steel', 0x55585a).cyl(0, 1.75, 0, 0.13, 0.7, 14); B.cyl(0, 2.08, 0, 0.3, 0.16, 18); B.cyl(0, 2.24, 0, 0.12, 0.2, 14);
  // stepped cockpit
  B.use('glass'); loft(B, [[4.0, 0.12, 0.3, 0.12], [3.6, 0.36, 0.42, 0.34, 2.8], [2.9, 0.5, 0.46, 0.42, 2.8], [2.62, 0.5, 0.46, 0.4, 2.8]].reverse(), 20); loft(B, [[2.7, 0.72, 0.4, 0.22], [2.3, 0.92, 0.48, 0.4, 2.8], [1.5, 1.0, 0.5, 0.42, 2.8], [1.1, 1.0, 0.46, 0.34, 2.8]].reverse(), 20);
  B.use('coat', d); for (const z of [3.3, 1.9]) for (const s of [-1, 1]) B.tube([[s * 0.47, z > 3 ? 0.35 : 0.85, z], [s * 0.4, z > 3 ? 0.66 : 1.2, z - 0.02], [0, z > 3 ? 0.85 : 1.38, z - 0.05]], 0.025, 6); B.box(0, 0.62, 2.66, 0.95, 0.5, 0.06, { b: 0.02 });
  // tail
  B.use('coat', c); B.at(0, 0.7, -6.75, PI / 2, () => B.extrude([[-0.55, -0.35], [0.35, -0.2], [1.15, 1.75], [0.62, 1.8]], 0.14, { b: 0.03 })); B.box(0, 0.85, -6.1, 2.5, 0.07, 0.55, { b: 0.03 }); B.use('steel', 0x55585a).cyl(0.18, 1.9, -7.45, 0.08, 0.3, 12, { axis: 'x' });
  // stub wings, rocket pods, missiles
  B.use('coat', c); B.box(0, 0.1, 0.2, 4.5, 0.13, 0.95, { b: 0.04 }); for (const s of [-1, 1]) { B.use('coat', d).box(s * 1.45, -0.12, 0.2, 0.08, 0.36, 0.6, { b: 0.02 }); B.use('coat', [0.09, 0.095, 0.08]).cyl(s * 1.45, -0.45, 0.25, 0.27, 1.6, 20, { axis: 'z', b: 0.04 }); B.use('grime', 0x040404); for (const [a, b] of [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos(i * PI / 3) * 0.16, Math.sin(i * PI / 3) * 0.16])]) B.cyl(s * 1.45 + a, -0.45 + b, 1.055, 0.058, 0.03, 10, { axis: 'z' });
    B.use('coat', d).box(s * 2.15, -0.06, 0.2, 0.08, 0.25, 0.6, { b: 0.02 }); for (const o of [-0.14, 0.14]) { B.use('paint', [0.24, 0.25, 0.22]).cyl(s * 2.15 + o, -0.28, 0.3, 0.085, 1.5, 14, { axis: 'z' }); B.use('glass').cyl(s * 2.15 + o, -0.28, 1.09, 0.085, 0.1, 14, { axis: 'z', r2: 0.03 }); for (const q of [0, PI / 2]) B.use('grime', 0x222422).box(s * 2.15 + o, -0.28, -0.3, 0.34, 0.012, 0.16, { rz: q + 0.7 }); } }
  // undercarriage, chin sensor
  for (const s of [-1, 1]) { B.use('steel', 0x4a4c4c); B.rod(s * 0.5, -0.6, 1.5, s * 0.95, -1.3, 1.3, 0.05, 8); B.use('grime', 0x111111).cyl(s * 1.0, -1.35, 1.3, 0.26, 0.17, 18, { axis: 'x', b: 0.05 }); } B.use('steel', 0x4a4c4c).rod(0, 0.4, -6, 0, -0.35, -6.3, 0.04, 8); B.use('grime', 0x111111).cyl(0, -0.4, -6.3, 0.16, 0.1, 14, { axis: 'x' });
  B.use('grime', 0x0c0d0e).cyl(0, -0.62, 4.15, 0.23, 0.3, 18); B.use('glass').cyl(0.08, -0.62, 4.36, 0.08, 0.05, 14, { axis: 'z' }); for (const s of [-1, 1]) { B.use('coat', [0.5, 0.06, 0.03]).box(s * 0.735, 0.35, -0.9, 0.02, 0.16, 0.5, { b: 0 }); B.box(s * 0.735, 0.35, -0.9, 0.022, 0.5, 0.16, { b: 0, rx: PI / 4 }); }
}
const chin = B => { B.use('grime', 0x141516).cyl(0, 0, 0, 0.2, 0.22, 16); B.use('steel', 0x3c3f41).box(0, -0.14, 0.05, 0.16, 0.16, 0.6, { b: 0.02 }); for (let i = 0; i < 3; i++) B.cyl(Math.cos(i * 2.094) * 0.035, -0.14 + Math.sin(i * 2.094) * 0.035, 0.75, 0.018, 1.0, 8, { axis: 'z' }); B.cyl(0, -0.14, 1.05, 0.065, 0.05, 12, { axis: 'z' }); };
const mainRotor = B => { for (let i = 0; i < 5; i++) B.at(0, 0, 0, i * PI * 2 / 5, () => { B.use('steel', 0x55585a).box(0, 0, 0.45, 0.16, 0.09, 0.8, { b: 0.02 }); B.use('grime', 0x0f1011).box(0, 0.02, 3.4, 0.36, 0.035, 5.2, { b: 0.01, rz: 0.06 }); }); };
const tailRotor = B => { for (let i = 0; i < 4; i++) B.at(0, 0, 0, 0, () => B.use('grime', 0x0f1011).box(0, 0.6, 0, 0.03, 1.1, 0.16, { b: 0.008 }), i * PI / 2); };
const drumBody = B => { const r = 0.29, row = (y, k = r) => [k, y, 1, 0]; for (const [a, b, t] of [[0, 0.3, 0xa81c10], [0.3, 0.58, 0xd8d2c4], [0.58, 0.88, 0xa81c10]]) { B.use('paint', t); B.lathe([[r, a, 1, 0], [r, a + 0.02, 1, 0], [r + 0.012, a + 0.035, 1, 0.3], [r, a + 0.05, 1, 0], [r, b, 1, 0]], 24); } B.use('paint', 0x8c180e).lathe([[r, 0.88, 0.5, 0.8], [r - 0.02, 0.885, 0, 1], [r - 0.022, 0.865, 0, 1], [0, 0.865, 0, 1]], 24); B.use('steel', 0x888888).cyl(0.16, 0.875, 0.08, 0.032, 0.02, 10);
  for (let i = 0; i < 3; i++) B.at(0, 0.44, 0, i * PI * 2 / 3, () => { B.use('grime', 0x111111); B.quad([-0.09, -0.08, r + 0.003], [0.09, -0.08, r + 0.003], [0, 0.09, r + 0.012], [0, 0.09, r + 0.012]); B.use('paint', 0xe0a010); B.quad([-0.055, -0.06, r + 0.008], [0.055, -0.06, r + 0.008], [0, 0.05, r + 0.016], [0, 0.05, r + 0.016]); }); };

export async function createDrones(ctx) {
  const { scene, physics, targets } = ctx, model = ctx.world.model, pl = () => ctx.player, _a = V(), _b = V(), _c = V(), _d = V(), aim = V();
  const play = (n, position, volume = 1, pitch = 1) => ctx.audio.play(n, { position, volume, pitch });
  // ---- shared explosion: fire, sound, shake, and damage to everybody in sight of it
  ctx.boom = (p, { radius = 5, hurt = 60, dmg = 160, volume = 1, shake = 1, reach = 24, by } = {}) => {
    ctx.fx.explosion(p); play('explosion', p.clone(), volume); ctx.blast(p, radius, dmg); ctx.squad?.blast(p, radius, dmg); const q = pl(), c = _a.set(q.position.x, q.position.y + 0.9, q.position.z), d = c.distanceTo(p); _b.copy(p).y += 0.2;
    if (d < radius && (physics.lineOfSight(_b, q.eye) || physics.lineOfSight(_b, c))) q.damage(hurt * (1 - d / radius) ** 0.8, p.clone(), 'blast', by); q.addShake(clamp(1.1 - d / reach, 0, 1) * shake);
  };
  const sphere = (o, d, c, r, max) => { const x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, b = x * d.x + y * d.y + z * d.z, k = b * b - (x * x + y * y + z * z) + r * r; if (k < 0) return -1; const t = -b - Math.sqrt(k); return t > 0 && t < max ? t : -1; };
  const discTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 6, 64, 64, 63); r.addColorStop(0, '#0000'); r.addColorStop(0.25, '#0a0a0a70'); r.addColorStop(0.9, '#0a0a0a48'); r.addColorStop(0.97, '#30302c80'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const discMat = new THREE.MeshBasicMaterial({ map: discTex, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }), plane = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), dot = new THREE.SphereGeometry(1, 10, 8), join = l => { const p = [], u = [], i = []; let k = 0; for (const g of l) { p.push(...g.attributes.position.array); u.push(...g.attributes.uv.array); for (const v of g.index.array) i.push(v + k); k += g.attributes.position.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); return g; }, corners = f => [-1, 1].flatMap(a => [-1, 1].map(b => f(a * 0.43, b * 0.387))), discs = join(corners((x, z) => plane.clone().scale(0.45, 1, 0.45).translate(x, 0.115, z))), lampsG = join([...corners((x, z) => new THREE.SphereGeometry(0.016, 6, 5).translate(x * 1.5, 0.05, z * 1.5)), new THREE.SphereGeometry(0.014, 6, 5).translate(0, 0.075, -0.235)]);

  // ================================================================ drones
  const KIND = { gun: { hp: 70, speed: 8.5, name: 'Gun drone', pts: 150, r: 0.6, color: 0xff2a10 }, ram: { hp: 38, speed: 10, name: 'Strike drone', pts: 125, r: 0.58, color: 0xff8a10 }, bomb: { hp: 100, speed: 6.5, name: 'Bomber drone', pts: 200, r: 0.76, color: 0xff2a10 } };
  const list = [], pool = { gun: [], ram: [], bomb: [] }, base = {}; for (const k in KIND) { base[k] = model(droneBody(k)); await new Promise(r => setTimeout(r, 0)); }
  function make(kind) {
    const o = base[kind].clone(), eye = new THREE.Mesh(dot, new THREE.MeshBasicMaterial({ color: 0xff2a10 })), rot = []; eye.scale.setScalar(0.034); eye.position.set(0, -0.055, 0.268); o.add(eye); 
    { const m = new THREE.Mesh(discs, discMat); o.add(m); rot.push(m); const l = new THREE.Mesh(lampsG, eye.material); o.add(l); }
    o.traverse(m => { m.castShadow = m.isMesh && m.material !== discMat && m.material !== eye.material; }); o.scale.setScalar(kind === 'bomb' ? 1.75 : 1.5); if (ctx.quality?.phone || ctx.touch) o.traverse(m => { m.castShadow = false; }); o.visible = false; scene.add(o); return { kind, o, eye, rot, pos: o.position, vel: V(), goal: V(), nav: V(), loop: null };
  }
  for (const k in KIND) for (let i = 0; i < 2; i++) pool[k].push(make(k));
  function spawn(kind, from) {
    const K = KIND[kind], d = pool[kind].pop() || make(kind), p = pl().position; if (from) d.pos.copy(from); else { const a = R(0, PI * 2); d.pos.set(clamp(p.x + Math.sin(a) * 58, -62, 62), R(11, 17), clamp(p.z + Math.cos(a) * 58, -62, 62)); }
    Object.assign(d, { K, hp: K.hp * (1 + ctx.game.wave * 0.03), alive: true, t: 0, think: 0, yaw: Math.atan2(p.x - d.pos.x, p.z - d.pos.z), state: 'fly', st: 0, burst: 0, shot: 0, rest: R(0.6, 1.6), blind: 0, smoke: 0, hitT: 0, spin: 0, puff: 0, beep: 0, seed: R(0, 9), sees: false, seeT: 0, lastShot: -9 }); d.vel.set(0, 0, 0); d.goal.copy(d.pos); d.eye.material.color.set(K.color); d.o.visible = true; d.o.rotation.set(0, d.yaw, 0); d.loop = ctx.audio.loop?.('rotor', kind === 'ram' ? 0.5 : 0.42, 5) || null; list.push(d); return d;
  }
  function retire(d) { d.o.visible = false; d.loop?.stop(); d.loop = null; list.splice(list.indexOf(d), 1); pool[d.kind].push(d); }
  function plan(d) { // a place in the open with a clear line to the player, usually in front of them
    const p = pl().position, e = pl().eye; let ok = false;
    if (d.kind === 'bomb') { d.goal.set(p.x, p.y + 7.5, p.z); return; }
    for (let i = 0; i < 9 && !ok; i++) { const a = Math.random() < 0.72 ? pl().yaw + PI + R(-0.95, 0.95) : R(0, PI * 2), r = d.kind === 'ram' ? R(13, 20) : R(8.5, 17); _a.set(p.x + Math.sin(a) * r, e.y + R(1.6, 5.2), p.z + Math.cos(a) * r); if (Math.abs(_a.x) > 45 || Math.abs(_a.z) > 45) continue; ok = physics.lineOfSight(e, _a) && !physics.raycast(_a, UP, 1.2); }
    if (ok) d.goal.copy(_a); else { const a = R(0, PI * 2); d.goal.set(p.x + Math.sin(a) * 13, Math.max(p.y + 5, 9.5), p.z + Math.cos(a) * 13); }
  }
  function steer(d, dt, max) {
    const to = _c.copy(d.goal); if (!d.direct && !physics.lineOfSight(d.pos, d.goal)) { const h = Math.hypot(d.goal.x - d.pos.x, d.goal.z - d.pos.z); if (h > 2.5) { to.y = Math.max(to.y, 9.6); if (d.pos.y < 8.6 && physics.raycast(d.pos, _a.subVectors(to, d.pos).setY(0).normalize(), 3)) to.set(d.pos.x, 10, d.pos.z); } }
    to.sub(d.pos); const l = to.length(), sp = Math.min(max, l * 1.9); if (l > 1e-3) to.multiplyScalar(sp / l); const k = 1 - Math.exp(-(d.direct ? 3.2 : 2.6) * dt); d.vel.lerp(to, k);
    const s = d.vel.length(); if (s > 0.2) { _a.copy(d.vel).divideScalar(s); const w = physics.raycast(d.pos, _a, s * dt + 0.7); if (w) { if (d.direct) return w; const n = d.vel.dot(w.normal); if (n < 0) d.vel.addScaledVector(w.normal, -n * 1.3); d.vel.y += 14 * dt; } }
    d.pos.addScaledVector(d.vel, dt); d.pos.y = Math.max(0.7, d.pos.y); return null;
  }
  function fire(d) {
    const p = pl(), m = _b.set(0, -0.15, 0.68).applyQuaternion(d.o.quaternion).add(d.pos); aim.set(p.position.x, p.position.y + (p.eye.y - p.position.y) * 0.72, p.position.z); const dist = m.distanceTo(aim), dir = _a.subVectors(aim, m).normalize(); let q = 0.34 * clamp(1.3 - dist / 34, 0.25, 1) / (1 + p.speed * 0.14) * Math.sqrt(ctx.game.difficulty); if (p.crouching) q *= 0.8; d.lastShot = ctx.time;
    ctx.fx.muzzleFlash(m, dir, 0.7); play('enemyRifle', m.clone(), 0.6, 1.35);
    if (Math.random() < q && physics.lineOfSight(m, aim)) { p.damage(R(3, 4.5), d.pos.clone(), 'bullet', 'a gun drone'); ctx.fx.tracer(m, aim); return; }
    dir.x += R(-0.05, 0.05); dir.y += R(-0.04, 0.02); dir.z += R(-0.05, 0.05); dir.normalize(); const h = physics.raycast(m, dir, 90); if (h) { ctx.fx.impact(h.point, h.normal, h.material); ctx.fx.tracer(m, h.point); } else ctx.fx.tracer(m, _c.copy(m).addScaledVector(dir, 80)); if (Math.random() < 0.4) play('whizz', p.eye.clone().addScaledVector(dir, 0.6), 0.6);
  }
  function crash(d, big) { const p = d.pos.clone(); const k = d.kind; retire(d); if (p.y < 0.3) p.y = 0.3; ctx.boom(p, k === 'ram' ? { radius: 5.5, hurt: big ? 42 : 26, dmg: 170, by: 'a strike drone' } : { radius: 3.6, hurt: 18, dmg: 90, volume: 0.65, shake: 0.6 }); }
  let credit = null;
  function down(d, dir) {
    d.alive = false; d.st = 0; ctx.events.emit('targetDown', { kind: d.kind, name: d.K.name, points: d.K.pts, by: credit, position: d.pos.clone() }); if (d.kind === 'ram') { crash(d, false); return; }
    play('droneFall', d.pos.clone(), 1); d.loop?.set(d.pos, 0.6, 1.5); d.spin = R(9, 15) * (Math.random() < 0.5 ? -1 : 1); if (dir) d.vel.addScaledVector(dir, 5); d.vel.y += 2; d.tilt = R(-2, 2); ctx.fx.sparks?.(d.pos, 20, 9); d.eye.material.color.set(0x000000);
  }
  function hitDrone(d, dmg, dir) { if (!d.alive) return false; d.hp -= dmg; d.hitT = 0.16; d.vel.addScaledVector(dir, clamp(dmg / 30, 0.4, 3)); play('droneHit', d.pos.clone(), 1); ctx.fx.sparks?.(d.pos, 7, 6); if (d.hp <= 0) { down(d, dir); return true; } if (d.burst && Math.random() < 0.5) { d.burst = 0; d.rest = 0.7; } return false; }
  function updateDrone(d, dt) {
    const p = pl(), K = d.K, slowed = d.hp < K.hp * 0.45; d.t += dt; d.st += dt;
    if (!d.alive) { // out of control: spinning, smoking, then the ground
      d.vel.y -= 13 * dt; d.vel.x *= 1 - 0.5 * dt; d.vel.z *= 1 - 0.5 * dt; const s = d.vel.length(), w = physics.raycast(d.pos, _a.copy(d.vel).divideScalar(s || 1), s * dt + 0.35); d.pos.addScaledVector(d.vel, dt); d.o.rotation.y += d.spin * dt; d.o.rotation.x += d.tilt * dt; d.o.rotation.z += d.tilt * 1.7 * dt; if ((d.puff -= dt) <= 0) { d.puff = 0.035; ctx.fx.smokeTrail?.(d.pos, 0.9, Math.random() < 0.4 ? 1.6 : 0.2); } d.loop?.set(d.pos, 0.7, 1.7); if (w || d.pos.y < 0.3 || d.st > 6) crash(d, false); return;
    }
    if ((d.seeT -= dt) <= 0) { d.seeT = 0.15; d.sees = p.alive && physics.lineOfSight(d.pos, p.eye); } if (d.sees) d.blind = 0; else d.blind += dt;
    const dist = d.pos.distanceTo(p.eye); d.beep -= dt; let blink = Math.sin(ctx.time * 5 + d.seed) > 0.2;
    if (d.state === 'dive') { // the strike drone commits, and can only turn so fast
      d.direct = true; d.goal.set(p.position.x, p.position.y + 0.8, p.position.z); const l = _d.subVectors(d.goal, d.pos).length(); d.goal.copy(d.pos).addScaledVector(_d, 30 / Math.max(l, 0.1)); blink = Math.sin(ctx.time * 60) > 0; if (d.beep <= 0) { d.beep = 0.09; play('beep', d.pos.clone(), 1, 1.5); }
      const w = steer(d, dt, 15 + ctx.game.wave * 0.3); if (w || l < 1.4 || d.st > 5) { crash(d, true); return; }
    } else {
      d.direct = false; if ((d.think -= dt) <= 0) { d.think = d.kind === 'bomb' ? 0.35 : R(1.4, 3); plan(d); }
      steer(d, dt, K.speed * (d.t < 6 && dist > 30 ? 1.7 : 1) * (slowed ? 0.75 : 1)); d.pos.y += Math.sin(ctx.time * 2.1 + d.seed) * 0.12 * dt;
      if (d.kind === 'ram' && d.sees && dist < 27 && p.alive) { d.rest -= dt; if (d.rest <= 0) { if (!d.lock) { d.lock = 1.25; ctx.events.emit('droneLock', { from: d.pos }); } d.lock -= dt; blink = Math.sin(ctx.time * 34) > 0; if (d.beep <= 0) { d.beep = 0.2; play('beep', d.pos.clone(), 1, 1.1); } if (d.lock <= 0) { d.lock = 0; d.state = 'dive'; d.st = 0; play('flyby', d.pos.clone(), 0.35, 1.8); } } } else if (d.lock) { d.lock = 0; d.rest = 0.6; }
      if (d.kind === 'gun') { if (d.burst > 0) { if (!d.sees) d.burst = 0; else if ((d.shot -= dt) <= 0) { d.shot = 0.105; d.burst--; fire(d); if (!d.burst) d.rest = R(1.1, 2.2); } } else if (d.sees && dist < 28) { const was = d.rest; d.rest -= dt; if (d.rest < 0.45) { blink = Math.sin(ctx.time * 40) > 0; if (was >= 0.45) play('beep', d.pos.clone(), 0.8, 0.9); } if (d.rest <= 0) { d.burst = 5 + (Math.random() * 4 | 0); d.shot = 0; } } }
      if (d.kind === 'bomb') { d.rest -= dt; const h = Math.hypot(d.pos.x - p.position.x, d.pos.z - p.position.z); if (d.rest <= 0 && h < 2.6 && d.pos.y - p.position.y < 12 && p.alive && !physics.raycast(_a.copy(p.eye), UP, Math.max(1, d.pos.y - p.eye.y - 0.8))) { d.rest = R(2.6, 4); ctx.game.dropNade?.(_a.copy(d.pos).setY(d.pos.y - 0.35), _b.copy(d.vel).multiplyScalar(0.4)); play('beep', d.pos.clone(), 1, 0.7); } }
      if (d.blind > 38) { d.goal.set(d.pos.x * 3, 30, d.pos.z * 3); d.think = 9; if (d.blind > 44) { retire(d); return; } }
    }
    if (slowed && (d.puff -= dt) <= 0) { d.puff = 0.12; ctx.fx.smokeTrail?.(d.pos, 0.45, 0.1); }
    d.hitT -= dt; d.yaw += clamp(wrap(Math.atan2(p.eye.x - d.pos.x, p.eye.z - d.pos.z) - d.yaw), -4 * dt, 4 * dt); const c = Math.cos(d.yaw), s = Math.sin(d.yaw), f = d.vel.x * s + d.vel.z * c, r = d.vel.x * c - d.vel.z * s, look = d.kind === 'gun' && d.sees ? Math.atan2(d.pos.y - p.eye.y + 0.3, Math.hypot(p.eye.x - d.pos.x, p.eye.z - d.pos.z)) * 0.8 : 0;
    d.o.rotation.order = 'YXZ'; d.o.rotation.set(damp(d.o.rotation.x, clamp(f * 0.045, -0.5, 0.6) + look + (d.state === 'dive' ? 0.5 : 0), 7, dt), d.yaw, damp(d.o.rotation.z, clamp(-r * 0.05, -0.5, 0.5) + (d.hitT > 0 ? Math.sin(d.t * 90) * 0.3 : 0), 7, dt)); d.eye.material.color.set(blink ? K.color : 0x200400); if (blink) d.eye.material.color.multiplyScalar(3); d.loop?.set(d.pos, d.state === 'dive' ? 1.5 : 1, (d.state === 'dive' ? 1.45 : 0.95 + d.vel.length() * 0.018) * (d.kind === 'bomb' ? 0.75 : 1));
  }
  targets.push({
    raycast(o, dir, max) { let best = null, t = max; for (const d of list) { if (!d.alive) continue; const h = sphere(o, dir, d.pos, d.K.r * (ctx.touch ? 1.25 : 1.08), t); if (h >= 0) { t = h; best = d; } } return best && { distance: t, point: V().copy(dir).multiplyScalar(t).add(o), normal: V().copy(dir).negate(), key: best, hit: (n, v) => hitDrone(best, n, v) }; },
    blast(p, radius, dmg) { for (const d of list.slice()) { const l = d.pos.distanceTo(p); if (d.alive && l < radius * 1.15 && physics.lineOfSight(_c.copy(p).setY(p.y + 0.25), d.pos)) hitDrone(d, dmg * (1 - (l / (radius * 1.15)) ** 2), _d.subVectors(d.pos, p).normalize().clone()); } }
  });

  // ================================================================ gunship
  const heli = { on: false, alive: false, hp: 0, max: 1500, pos: null, name: 'Gunship' }, H = model(heliBody), chinG = model(chin), rotM = model(mainRotor), rotT = model(tailRotor); await new Promise(r => setTimeout(r, 0));
  chinG.position.set(0, -0.75, 3.1); rotM.position.set(0, 2.2, 0); rotT.position.set(0.36, 1.9, -7.45); H.add(chinG, rotM, rotT); H.traverse(m => { m.castShadow = m.isMesh; }); { const m = new THREE.Mesh(plane, discMat); m.scale.setScalar(12.2); m.position.set(0, 2.24, 0); H.add(m); } const nav = [[-2.28, 0.1, 0.2, 0xff2010], [2.28, 0.1, 0.2, 0x20ff50], [0, 2.75, -7.9, 0xffffff]].map(([x, y, z, c]) => { const m = new THREE.Mesh(dot, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(4) })); m.scale.setScalar(0.07); m.position.set(x, y, z); H.add(m); return m; });
  H.rotation.order = 'YXZ'; H.visible = false; scene.add(H); heli.pos = H.position; heli.o = H; const hv = V(), beam = V(); let hs = null, HS = {};
  const rk = [0, 1, 2, 3, 4, 5].map(() => { const o = model(B => { B.use('coat', 0x4a5040).cyl(0, 0, 0, 0.06, 0.8, 10, { axis: 'z' }); B.use('grime', 0x111111).cyl(0, 0, 0.46, 0.06, 0.14, 10, { axis: 'z', r2: 0.01 }); }); o.visible = false; scene.add(o); return { o, v: V(), live: false, t: 0 }; });
  const hotM = new THREE.MeshBasicMaterial({ color: 0xffffff }), hot = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(dot, hotM); m.scale.set(0.3, 0.3, 0.5); m.position.set(s * 0.95, 0.84, -1.5); hot.add(m); } hot.visible = false; H.add(hot);
  // the wreck that stays behind: the same hull, burnt black
  const burnt = new THREE.MeshStandardMaterial({ color: 0x332c27, roughness: 0.82, metalness: 0.1 }); burnt.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vB; float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
    .replace('#include <color_fragment>', '#include <color_fragment>\nfloat bn = n3(vB * 2.6) * .5 + n3(vB * 9.) * .3 + n3(vB * 27.) * .2; diffuseColor.rgb *= mix(vec3(.45), vec3(3.4, 2.6, 2.1), smoothstep(.45, .72, bn));')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.7, .30, .025) * pow(smoothstep(.33, .18, bn), 2.);'); };
  const bent = new THREE.Group(); for (const [a, d, l] of [[0.5, 0.42, 4.6], [2.9, 0.55, 3.4], [4.6, 0.3, 2.2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, l).translate(0, 0, l / 2), burnt); b.rotation.set(d, a, 0, 'YXZ'); b.position.y = 2.2; b.castShadow = true; bent.add(b); } bent.visible = false; H.add(bent); const _w = 0, wreck = physics.addBox({ center: V(0, -50, 0), half: V(1.5, 1.1, 1.5), material: 'metal' }); let wreckT = 0;
  function char(on) { bent.visible = rotM.userData.off = on; rotM.visible = rotT.visible = !on; H.traverse(m => { if (m.parent === bent) return; if (!m.isMesh || m.material === discMat || m.material === hotM) { if (m.isMesh) m.visible = !on; return; } m.userData.mat ||= m.material; m.material = on ? burnt : m.userData.mat; }); }
  const ZONES = [[0.95, 0.84, -1.3, 0.62], [-0.95, 0.84, -1.3, 0.62], [0, 0, 2.6, 0.95], [0, 0.25, 0.8, 1.25], [0, 0.3, -0.9, 1.15], [0, 0.45, -2.6, 0.7], [0, 0.55, -4.4, 0.5], [0, 0.8, -6.4, 0.6], [0.2, 1.8, -7.4, 0.75], [1.5, -0.2, 0.2, 0.6], [-1.5, -0.2, 0.2, 0.6]];
  function callHeli() { char(false); wreckT = 0; physics.moveBox(wreck, 0, -50, 0); const p = pl().position, a = pl().yaw + PI + R(-0.5, 0.5); heli.on = heli.alive = true; heli.max = heli.hp = 1500 + ctx.game.wave * 80; H.visible = true; H.position.set(p.x + Math.sin(a) * 150, 30, p.z + Math.cos(a) * 150); hv.set(0, 0, 0); HS = { t: 0, ph: 0, mode: 'arrive', ang: a, dir: Math.random() < 0.5 ? -1 : 1, next: 4, gun: 0, shot: 0, volley: 0, vt: 0, yaw: a + PI, puff: 0, gone: 0, rot: 0, kind: 0 }; hs = ctx.audio.loop?.('heli', 0.95, 24) || null; }
  function hideHeli() { heli.on = heli.alive = false; H.visible = false; hs?.stop(); hs = null; }
  function rocket(from, to, sp = 34) { const r = rk.find(r => !r.live); if (!r) return; r.live = true; r.t = 0; r.o.visible = true; r.o.position.copy(from); r.v.subVectors(to, from).normalize().multiplyScalar(sp); r.o.lookAt(_d.copy(from).add(r.v)); play('launcher', from.clone(), 1, 0.9); play('incoming', to.clone(), 0.8, 1.4); }
  function updateRockets(dt) { for (const r of rk) { if (!r.live) continue; r.t += dt; const s = r.v.length(), d = _a.copy(r.v).divideScalar(s).clone(), w = physics.raycast(r.o.position, d, s * dt + 0.2), q = pl(), near = r.o.position.distanceTo(q.eye) < 1.3; if (w || near || r.t > 5 || r.o.position.y < 0.1) { r.live = false; r.o.visible = false; const p = (w ? w.point : r.o.position).clone(); if (w) p.addScaledVector(w.normal, 0.2); if (r.t < 5) ctx.boom(p, { radius: 5.6, hurt: ctx.game.wave < 6 ? 28 : 42, dmg: 120, by: 'the gunship' }); continue; } ctx.fx.rocketTrail?.(r.o.position, d, s * dt); r.o.position.addScaledVector(r.v, dt); } }
  function hitHeli(dmg, dir, zone = 0) { if (!heli.alive) return false; heli.hp -= dmg * (zone < 2 && heli.hp < heli.max * 0.6 ? 1.6 : zone === 8 ? 1.5 : 1); heli.hitT = 0.1; if (Math.random() < 0.5) play('droneHit', H.position.clone(), 1, 0.6); if (heli.hp > 0) return false;
    heli.alive = false; HS.t = 0; HS.fall = R(2.2, 3) * HS.dir; ctx.fx.explosion(_a.copy(H.position).setY(H.position.y + 1)); play('explosion', H.position.clone(), 1); play('droneFall', H.position.clone(), 1.6, 0.5); ctx.events.emit('targetDown', { kind: 'heli', name: 'Gunship', points: 2500, position: H.position.clone() }); ctx.slowmo?.(0.35, 1.3); return true; }
  function updateHeli(dt) {
    const p = pl(), P = H.position; HS.t += dt; HS.rot += dt * (heli.alive ? 26 : Math.max(6, 26 - HS.t * 5)); rotM.rotation.y = HS.rot; rotT.rotation.x = HS.rot * 2.3; nav[2].visible = (ctx.time * 1.4 % 1) < 0.12;
    if (!heli.alive) { // autorotates into the ground, trailing fire
      hv.y = Math.max(-17, hv.y - 6.5 * dt); hv.x *= 1 - 0.25 * dt; hv.z *= 1 - 0.25 * dt; P.addScaledVector(hv, dt); HS.yaw += HS.fall * dt * Math.min(2.2, 0.6 + HS.t); H.rotation.set(damp(H.rotation.x, 0.35, 1, dt), HS.yaw, damp(H.rotation.z, 0.5 * Math.sign(HS.fall), 0.9, dt)); if ((HS.puff -= dt) <= 0) { HS.puff = 0.05; _a.copy(P).setY(P.y + 1); ctx.fx.blaze?.(_a, 1.3, true); ctx.fx.smokeTrail?.(_a, 2.4, 1); } hs?.set(P, 1.1, 0.8 + Math.sin(HS.t * 9) * 0.1);
      const f = physics.raycast(P, _b.set(0, -1, 0), 1.6 + -hv.y * dt); if (f || P.y < 1.4) { const c = P.clone(); c.y = Math.max(0.4, c.y - 1); const y = Math.max(0, c.y - 0.4); ctx.boom(c.clone(), { radius: 9, hurt: 45, dmg: 320, volume: 1.3, reach: 70, by: 'the falling gunship' }); for (const [x, z, t] of [[3.6, 1.6, 0.45], [-2.6, 3.4, 1.1]]) ctx.war?.late?.(t, () => ctx.boom(V(c.x + x, c.y, c.z + z), { radius: 4, hurt: 15, dmg: 120, volume: 0.6, reach: 40, by: 'the falling gunship' }));
        ctx.war?.burn?.(V(c.x, y + 1.5, c.z), 1.4, 40); ctx.war?.burn?.(V(c.x - Math.sin(HS.yaw) * 3, y, c.z - Math.cos(HS.yaw) * 3), 0.8, 34); heli.on = false; hs?.stop(); hs = null; char(true); P.y = y + 0.95; H.rotation.set(0.1, HS.yaw, 0.34 * Math.sign(HS.fall)); wreckT = 45; if (Math.hypot(pl().position.x - P.x, pl().position.z - P.z) > 2.6) physics.moveBox(wreck, P.x, y + 1.1, P.z); } return;
    }
    const wantA = _a, cx = clamp(p.position.x, -30, 30), cz = clamp(p.position.z, -MAP.heli, 30); if (HS.mode === 'arrive') { wantA.set(cx + Math.sin(HS.ang) * 26, 17, cz + Math.cos(HS.ang) * 26); if (P.distanceTo(wantA) < 14) HS.mode = 'orbit'; } else { HS.ang += HS.dir * dt * (0.16 + (heli.hp < heli.max * 0.4 ? 0.07 : 0)); if (Math.random() < dt * 0.06) HS.dir *= -1; wantA.set(cx + Math.sin(HS.ang) * 21, 13 + Math.sin(HS.t * 0.35) * 3, cz + Math.cos(HS.ang) * 21); }
    const ph = heli.hp < heli.max * 0.25 ? 2 : heli.hp < heli.max * 0.6 ? 1 : 0; if (ph > HS.ph) { HS.ph = ph; HS.next = 0.6; ctx.fx.explosion(_c.set(HS.dir * 0.9, 1, -1).applyMatrix4(H.matrixWorld).clone()); play('explosion', P.clone(), 1); ctx.events.emit('warn', { text: ph > 1 ? 'Finish it' : 'Its engines are burning' }); ctx.weapons.refill(); ctx.events.emit('feed', { text: 'Your squad brought ammunition', ally: true }); } hot.visible = ph > 0; if (ph) hotM.color.setRGB(9, 3.2 + Math.sin(HS.t * 9) * 1.4, 0.7);
    if (HS.t > 80) wantA.y -= 5; // it comes lower the longer the fight lasts
    _b.subVectors(wantA, P); const l = _b.length(); _b.multiplyScalar(Math.min(HS.mode === 'arrive' ? 30 : 11, l * 0.8) / Math.max(l, 0.1)); hv.lerp(_b, 1 - Math.exp(-0.9 * dt)); P.addScaledVector(hv, dt); HS.yaw += clamp(wrap(Math.atan2(p.position.x - P.x, p.position.z - P.z) - HS.yaw), -1.1 * dt, 1.1 * dt); const c = Math.cos(HS.yaw), s = Math.sin(HS.yaw), f = hv.x * s + hv.z * c, r = hv.x * c - hv.z * s; H.rotation.set(damp(H.rotation.x, 0.1 + f * 0.016, 2, dt), HS.yaw, damp(H.rotation.z, -r * 0.03, 2, dt)); H.updateMatrixWorld(true); hs?.set(P, 1, 1); heli.hitT -= dt;
    if (heli.hp < heli.max * 0.45 && (HS.puff -= dt) <= 0) { HS.puff = 0.09; ctx.fx.smokeTrail?.(_c.set(0.8, 0.9, -1.4).applyMatrix4(H.matrixWorld), 1.6, heli.hp < heli.max * 0.2 ? 1.2 : 0.1); }
    const near = P.distanceTo(p.position) < 48; if (!p.alive || !near) return;
    if (HS.gun > 0) { // the burst walks towards the player, so running sideways beats it
      HS.gun -= dt; const sp = 5.4 + ctx.game.wave * 0.12, d = _d.subVectors(p.position, beam); d.y = 0; const q = d.length(); beam.addScaledVector(d, Math.min(1, sp * dt / Math.max(q, 0.01))); beam.y = p.position.y; const m = _c.set(0, -0.9, 4.2).applyMatrix4(H.matrixWorld); chinG.lookAt(beam.x, beam.y, beam.z);
      if ((HS.shot -= dt) <= 0 && HS.gun < 3) { HS.shot = 0.075; const t = _b.set(beam.x + R(-0.8, 0.8), beam.y + (q < 1.2 ? 0.8 : 0), beam.z + R(-0.8, 0.8)), v = _a.subVectors(t, m).normalize().clone(), w = physics.raycast(m, v, 90); ctx.fx.muzzleFlash(m, v, 2); play('enemyRifle', m.clone(), 1.2, 0.62); const e = w ? w.point : t; ctx.fx.tracer(m, e, 0xff6030); if (w) ctx.fx.impact(w.point, w.normal, w.material); if (q < 1.25 && (physics.lineOfSight(m, p.eye) || physics.lineOfSight(m, _c.copy(p.position).setY(p.position.y + 0.8))) && Math.random() < (ctx.game.wave < 6 ? 0.26 : 0.4)) p.damage(HS.t < 14 ? 3 : 5, P.clone(), 'bullet', 'the gunship'); }
      return; }
    if (HS.volley > 0) { if ((HS.vt -= dt) <= 0) { HS.vt = 0.28; HS.volley--; const m = _c.set((HS.volley & 1 ? 1 : -1) * 1.45, -0.45, 1.2).applyMatrix4(H.matrixWorld).clone(), k = Math.min(1.2, m.distanceTo(p.position) / 34); rocket(m, _b.set(p.position.x + p.velocity.x * k * 0.6 + R(-3, 3), p.position.y + 0.3, p.position.z + p.velocity.z * k * 0.6 + R(-3, 3))); } return; }
    if ((HS.next -= dt) <= 0) { HS.next = R(2.4, 3.6); if (HS.kind++ % 2 === 0) { HS.gun = 3.9; const a = R(0, PI * 2); beam.set(p.position.x + Math.sin(a) * 9, 0, p.position.z + Math.cos(a) * 9); play('beep', P.clone(), 1, 0.6); } else { HS.volley = 4; HS.vt = 0.9; ctx.events.emit('warn', { text: 'Rockets incoming' }); for (let i = 0; i < 3; i++) play('beep', P.clone(), 1, 1.2); } }
  }
  targets.push({
    raycast(o, dir, max) { if (!heli.alive) return null; let t = max, z = -1; ZONES.forEach(([x, y, w, r], i) => { const h = sphere(o, dir, _d.set(x, y, w).applyMatrix4(H.matrixWorld), r, t); if (h >= 0) { t = h; z = i; } }); return z < 0 ? null : { distance: t, point: V().copy(dir).multiplyScalar(t).add(o), normal: V().copy(dir).negate(), key: heli, hit: (n, v) => { ctx.fx.sparks?.(_a.copy(dir).multiplyScalar(t).add(o), 5, 6); return hitHeli(Math.min(n * 0.45, heli.max * 0.12), v, z); } }; },
    blast(p, radius, dmg) { if (!heli.alive) return; let l = 99; for (const [x, y, z, r] of ZONES) l = Math.min(l, _d.set(x, y, z).applyMatrix4(H.matrixWorld).distanceTo(p) - r); if (l < radius * 0.6 && dmg > 200) hitHeli(dmg * 1.45 * (1 - Math.max(0, l) / radius), UP); }
  });

  // ================================================================ fuel drums
  const drums = [], dm = model(drumBody), free = (x, z) => { for (const b of physics.query(x, z, 1)) if (b.y + b.hy > 0.1 && b.y - b.hy < 1 && physics.overlap(b, x, z, 0.42)) return false; return true; };
  for (const [x, z] of MAP.drums) {
    let q = null; for (let i = 0; i < 40 && !q; i++) { const a = i * 2.4, r = i * 0.09, u = x + Math.cos(a) * r, w = z + Math.sin(a) * r; if (free(u, w)) q = [u, w]; } if (!q) continue; const o = dm.clone(); o.position.set(q[0], 0, q[1]); o.rotation.y = R(0, 6); o.traverse(m => { m.castShadow = m.isMesh; }); scene.add(o);
    drums.push({ o, pos: o.position, box: physics.addBox({ center: V(q[0], 0.44, q[1]), half: V(0.27, 0.44, 0.27), material: 'metal' }), hp: 45, live: true, lit: 0, puff: 0 }); }
  function light(d, dmg) { if (!d.live) return false; d.hp -= dmg; if (d.hp <= 0 && !d.lit) d.lit = dmg > 120 ? 0.12 : 0.55; return false; }
  function updateDrum(d, dt) { if (!d.live || !d.lit) return; d.lit -= dt; if ((d.puff -= dt) <= 0) { d.puff = 0.05; ctx.fx.blaze?.(_a.copy(d.pos).setY(0.95), 0.5, true); } if (d.lit > 0) return; d.live = false; d.o.visible = false; d.box.y = -50; ctx.boom(d.pos.clone().setY(0.6), { radius: 6.8, hurt: 50, dmg: 260, by: 'an exploding fuel drum' }); ctx.war?.burn?.(d.pos, 0.7, 9); }
  targets.push({
    raycast(o, dir, max) { let t = max, b = null; for (const d of drums) { if (!d.live) continue; for (const y of [0.25, 0.62]) { const h = sphere(o, dir, _d.set(d.pos.x, y, d.pos.z), 0.36, t); if (h >= 0) { t = h; b = d; } } } return b && { distance: t, point: V().copy(dir).multiplyScalar(t).add(o), normal: V().copy(dir).negate(), key: b, hit: n => { ctx.fx.sparks?.(_a.copy(dir).multiplyScalar(t).add(o), 5, 5); return light(b, n); } }; },
    blast(p, radius, dmg) { for (const d of drums) if (d.live && d.pos.distanceTo(p) < radius * 0.8 && physics.lineOfSight(_c.copy(p).setY(p.y + 0.3), _b.set(d.pos.x, 0.95, d.pos.z))) light(d, dmg); }
  });
  const api = {
    get wreckT() { return wreckT; },
    quiet() { for (const d of list) { d.loop?.stop(); d.loop = null; } hs?.stop(); hs = null; },
    list, heli, drums, spawn, callHeli, KIND, hurt: (d, n, dir, by) => { credit = by; d === heli ? hitHeli(n, dir, 3) : hitDrone(d, n, dir); credit = null; }, get alive() { let n = heli.on && heli.alive ? 1 : 0; for (const d of list) if (d.alive) n++; return n; },
    refillDrums() { const p = pl().position; for (const d of drums) if (!d.live && d.pos.distanceTo(p) > 3) { d.live = true; d.hp = 45; d.lit = 0; d.o.visible = true; d.box.y = 0.44; } },
    clear() { for (const d of list.slice()) retire(d); hideHeli(); char(false); wreckT = 0; physics.moveBox(wreck, 0, -50, 0); for (const r of rk) { r.live = false; r.o.visible = false; } for (const d of drums) { d.live = true; d.hp = 45; d.lit = 0; d.o.visible = true; d.box.y = 0.44; } },
    update(dt) { for (const d of list.slice()) updateDrone(d, dt); if (heli.on) updateHeli(dt); else if (wreckT > 0) { wreckT -= dt; if (wreckT < 6) H.position.y -= dt * 0.5; if (wreckT <= 0) { H.visible = false; physics.moveBox(wreck, 0, -50, 0); } } updateRockets(dt); for (const d of drums) updateDrum(d, dt); },
    showAll(on) { for (const k in pool) for (const d of pool[k]) d.o.visible = on; H.visible = on; for (const r of rk) r.o.visible = on; } // for compiling the shaders behind the menu
  };
  return api;
}
