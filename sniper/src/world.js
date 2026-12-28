// The compound: layout, lighting, ground masks and scene assembly.
import * as THREE from 'three';
import { createSurfaces, decalAtlas, screenAtlas } from './world-tex.js';
import { Builder, rnd, rr } from './world-build.js';
import { SUN, patchFog, createSky, worldMaterial, groundMaterial, createReflection } from './world-sky.js';
import * as P from './world-props.js';
const { COL } = P, PI = Math.PI, HALF = 48; // the ground maps cover 96 x 96 m
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PLASTER = [0.62, 0.55, 0.43], TRIM = [0.5, 0.47, 0.41];
const ROOMS = [{ x: 0, z: -8, hx: 8.9, hz: 5.9, top: 3.35, ao: 0.62 }, { x: 31, z: -23, hx: 9.95, hz: 10.95, top: 7.2, ao: 0.48 }, { x: -33.5, z: 2, hx: 1.1, hz: 2.9, top: 2.5, ao: 0.4 }];

// ---------------------------------------------------------------- architecture
// Straight wall with openings, along X or Z. Collider and mesh pieces are the same boxes.
function wall(B, axis, fix, a, b, y0, y1, th, open = [], mat = 'concrete', seg = 1.1) {
  const piece = (u0, u1, v0, v1) => { if (u1 - u0 < 0.01 || v1 - v0 < 0.01) return; const c = (u0 + u1) / 2, y = (v0 + v1) / 2, l = u1 - u0, h = v1 - v0; if (axis === 'x') B.solid(c, y, fix, l, h, th, mat, { b: 0, seg }); else B.solid(fix, y, c, th, h, l, mat, { b: 0, seg }); };
  let u = a; for (const o of [...open].sort((p, q) => p.c - q.c)) { piece(u, o.c - o.w / 2, y0, y1); piece(o.c - o.w / 2, o.c + o.w / 2, y0, o.y0); piece(o.c - o.w / 2, o.c + o.w / 2, o.y1, y1); u = o.c + o.w / 2; } piece(u, b, y0, y1);
}
// Opening trim, drawn in a frame whose +Z is outdoors
function frame(B, x, z, ry, o, th, kind) {
  B.at(x, 0, z, ry, () => { const w = o.w, h = o.y1 - o.y0, d = th + 0.1, t = 0.13; B.use('concrete', TRIM);
    for (const s of [-1, 1]) B.box(s * (w / 2 + t / 2 - 0.02), (o.y0 + o.y1) / 2, 0, t, h + (kind === 'door' ? 0 : 0.1), d, { b: 0.018 }); B.box(0, o.y1 + t / 2 - 0.02, 0, w + t * 2, t + 0.04, d + 0.03, { b: 0.018 });
    if (kind !== 'door') { B.box(0, o.y0 - 0.04, 0.03, w + t * 2 + 0.06, 0.1, d + 0.12, { b: 0.02 }); P.decal(B, 'drip', 0, o.y0 - 0.62, th / 2 + 0.006, w + 0.2); }
    B.use('paint', kind === 'lit' ? 0x3a3f3e : 0x4a504a);
    if (kind === 'open') { for (const s of [-1, 1]) B.box(s * (w / 2 - 0.02), (o.y0 + o.y1) / 2, 0, 0.05, h, 0.07, { b: 0.008 }); for (const yy of [o.y0 + 0.02, o.y1 - 0.02]) B.box(0, yy, 0, w, 0.05, 0.07, { b: 0.008 });
      // steel shutters folded back on the outside wall
      for (const s of [-1, 1]) B.at(s * (w / 2 + 0.13), (o.y0 + o.y1) / 2, th / 2 + 0.07, 0, () => { B.use('paint', 0x4d5a4e).box(s * 0.36, 0, 0, 0.7, h + 0.06, 0.04, { b: 0.01 }); for (const q of [-0.33, 0.33]) B.box(s * 0.36, q * h, 0.025, 0.66, 0.05, 0.02, { b: 0.006 }); B.box(s * 0.36, 0, 0.022, 0.05, h, 0.02, { b: 0.006 }); }); }
    if (kind === 'lit' || kind === 'dark') { for (const s of [-1, 0, 1]) B.box(s * (w / 2 - 0.025), (o.y0 + o.y1) / 2, 0, 0.05, h, 0.08, { b: 0.01 }); B.box(0, o.y0 + h * 0.68, 0, w, 0.045, 0.07, { b: 0.01 }); for (const yy of [o.y0 + 0.02, o.y1 - 0.02]) B.box(0, yy, 0, w, 0.05, 0.08, { b: 0.01 });
      if (kind === 'lit') { const k = rr(0.7, 1.3); P.screen(B, 'blind', 0, (o.y0 + o.y1) / 2, 0.0, w - 0.04, h - 0.04, 0, 0, Math.sqrt(k / 4)); } else B.use('glass').box(0, (o.y0 + o.y1) / 2, 0.0, w - 0.04, h - 0.04, 0.01, { b: 0 }); }
    if (kind === 'door') { for (const s of [-1, 1]) B.box(s * (w / 2 - 0.03), h / 2, 0, 0.07, h, 0.12, { b: 0.01 }); B.box(0, o.y1 - 0.03, 0, w, 0.07, 0.12, { b: 0.01 }); B.use('steel:n', 0x777777).box(0, 0.012, 0, w - 0.1, 0.02, th + 0.1, { b: 0.006 }); }
  });
}
const DOOR = (c, w = 2, y1 = 2.45) => ({ c, w, y0: 0, y1, k: 'door' }), WIN = (c, w = 1.6, y0 = 1.05, y1 = 2.25, k = 'open') => ({ c, w, y0, y1, k });

function opsBuilding(B) {
  const X0 = -9, X1 = 9, Z0 = -14, Z1 = -2, t = 0.35, H1 = 3.3, S1 = 3.6, H2 = 6.6, R = 6.9;
  const sides = [
    ['x', Z1 - t / 2, X0, X1, 0, [DOOR(0.5), WIN(-6.7), WIN(-3.6), WIN(4.2), WIN(7.1, 1.4)], [-6.7, -3.6, -0.7, 2.2, 5.1, 7.6]],
    ['x', Z0 + t / 2, X0, X1, PI, [DOOR(6.5), WIN(-6.5), WIN(-2.5), WIN(1.2, 1.3)], [-6.7, -3.6, -0.5, 2.6, 6.2]],
    ['z', X0 + t / 2, Z0 + 0.1, Z1 - 0.1, -PI / 2, [DOOR(-8.5), WIN(-11.8, 1.5), WIN(-4.6, 1.5)], [-11.6, -8.0, -4.4]],
    ['z', X1 - t / 2, Z0 + 0.1, Z1 - 0.1, PI / 2, [], []]];
  for (const [ax, fix, a, b, ry, low, up] of sides) {
    const hi = up.map((c, i) => WIN(c, 1.5, 4.55, 5.9, (i * 7 + Math.round(fix)) % 3 === 0 ? 'lit' : 'dark'));
    B.use('plaster', PLASTER); wall(B, ax, fix, a, b, 0, H1 + 0.05, t, low); wall(B, ax, fix, a, b, S1 - 0.05, H2 + 0.05, t, []); // the upper storey is closed, windows are applied on the face
    for (const o of low) ax === 'x' ? frame(B, o.c, fix, ry, o, t, o.k) : frame(B, fix, o.c, ry, o, t, o.k);
    const out = t / 2 + 0.02, dx = Math.sin(ry) * out, dz = Math.cos(ry) * out; for (const o of hi) ax === 'x' ? frame(B, o.c, fix + dz, ry, o, 0.12, o.k) : frame(B, fix + dx, o.c, ry, o, 0.12, o.k);
  }
  // slabs: between storeys and the roof
  B.use('concrete', TRIM); B.solid(0, (H1 + S1) / 2, -8, 18, S1 - H1, 12, 'concrete', { b: 0, seg: 1.2 }); B.solid(0, (H2 + R) / 2, -8, 18, R - H2, 12, 'concrete', { b: 0, seg: 1.5 });
  for (const [x, z, sx, sz] of [[0, Z1 + 0.03, 18.3, 0.12], [0, Z0 - 0.03, 18.3, 0.12], [X0 - 0.03, -8, 0.12, 12.2]]) { B.box(x, 3.45, z, sx, 0.36, sz, { b: 0.03 }); B.box(x, 6.75, z, sx, 0.34, sz, { b: 0.03 }); B.use('concrete', [0.34, 0.31, 0.27]).box(x, 0.28, z, sx, 0.56, sz * 0.7, { b: 0.03 }); B.use('concrete', TRIM); }
  // pilasters
  B.use('plaster', [0.55, 0.485, 0.38]); for (const x of [-8.86, -5.15, -2.05, 2.55, 5.72, 8.86]) B.box(x, 3.4, Z1 + 0.05, 0.34, 6.8, 0.2, { b: 0.025 }); for (const x of [-8.86, -4.5, -0.4, 4.2, 8.86]) B.box(x, 3.4, Z0 - 0.05, 0.34, 6.8, 0.2, { b: 0.025 }); for (const z of [-13.86, -10.2, -6.3, -2.14]) B.box(X0 - 0.05, 3.4, z, 0.2, 6.8, 0.34, { b: 0.025 });
  // parapet with coping; the gap at the north-east corner opens onto the stair
  const par = (x, z, sx, sz) => { B.use('plaster', PLASTER); B.solid(x, R + 0.45, z, sx, 0.9, sz, 'concrete', { b: 0, seg: 1.2 }); B.use('concrete', TRIM).box(x, R + 0.94, z, sx + 0.1, 0.1, sz + 0.1, { b: 0.025 }); };
  par(0, Z1 - 0.14, 18, 0.28); par(0, Z0 + 0.14, 18, 0.28); par(X0 + 0.14, -8, 0.28, 11.44); par(X1 - 0.14, -7.35, 0.28, 10.14);
  B.use('grime', [0.22, 0.205, 0.19]).box(0, R + 0.012, -8, 17.4, 0.03, 11.4, { b: 0, seg: 1.4, skip: [3] });
  // canopy over the south door
  B.use('concrete', TRIM).solid(0.5, 2.86, -1.25, 3.4, 0.16, 1.7, 'concrete', { b: 0.03 }); B.use('steel', 0x6b6f70); for (const s of [-1.45, 1.45]) B.rod(0.5 + s, 2.95, -0.55, 0.5 + s, 4.2, -1.98, 0.022, 6); P.decal(B, 'ops', 0.5, 3.45, -1.905, 2.5, 0, 0, 0, 0xd8cfba); P.decal(B, 'b1', -7.9, 5.2, -1.99, 1.2);
  B.use('steel:n', 0x888888); for (let i = 0; i < 3; i++) { } B.use('concrete', TRIM).solid(0.5, 0.05, -1.4, 3.0, 0.12, 1.6, 'concrete', { b: 0.03 });
  P.decal(B, 'poster', 2.05, 1.65, -1.995, 0.5); P.decal(B, 'board', -1.35, 1.6, -1.995, 0.8);
  // service runs: downpipes, conduits, junction boxes, wall air conditioners
  B.use('paint', 0x6d6656); for (const x of [-5.42, 5.45]) { B.cyl(x, 3.6, -1.86, 0.055, 6.6, 10); for (const y of [0.7, 2.6, 4.6, 6.2]) B.box(x, y, -1.92, 0.16, 0.04, 0.12, { b: 0.006 }); B.box(x, 6.98, -1.86, 0.26, 0.24, 0.22); }
  B.use('steel', 0x8c8e8d); B.tube([[-4.7, 2.9, -1.95], [-1.2, 2.9, -1.95], [-1.2, 2.7, -1.95]], 0.018, 6); B.tube([[1.9, 2.7, -1.95], [1.9, 3.05, -1.95], [5.2, 3.05, -1.95], [5.2, 1.4, -1.95]], 0.018, 6); B.use('paint', COL.grey).box(5.2, 1.3, -1.92, 0.36, 0.5, 0.16, { b: 0.015 }); P.decal(B, 'warn', 5.2, 1.32, -1.835, 0.2);
  for (const [x, y] of [[-2.15 + 0.55, 4.05], [3.55, 4.05]]) { P.acUnit(B, x, y, -1.62, 0, 0.8); B.use('steel:n', 0x55575a); for (const s of [-0.35, 0.35]) B.rod(x + s, y - 0.05, -1.4, x + s, y - 0.4, -1.98, 0.016, 5); B.use('grime:n', 0x222222); B.tube([[x - 0.4, y + 0.3, -1.85], [x - 0.6, y + 0.1, -1.9], [x - 0.6, y - 0.5, -1.93]], 0.02, 5); P.decal(B, 'rustdrip', x, y - 0.62, -1.988, 0.8); }
  P.lamp(B, 0.5, 2.62, -1.99, 0, [9, 5.2, 2.2]); P.lamp(B, -8.3, 2.75, -1.99, 0, [9, 5.2, 2.2]); P.lamp(B, -9.02, 2.8, -7.0, -PI / 2, [9, 5.2, 2.2]); P.lamp(B, 5.2, 2.75, -14.02, PI, [9, 5.2, 2.2]);
  for (const [x, y, z, r] of [[-3, 5.95, -1.985, 0], [6.6, 3.0, -1.985, 0], [-7, 6.0, -1.985, 0], [1, 6.2, -1.985, 0], [4.5, 6.2, -1.985, 0], [-9.015, 6.1, -5, -PI / 2], [-9.015, 6, -10, -PI / 2], [3, 6, -14.02, PI], [-5, 6, -14.02, PI]]) P.decal(B, 'drip', x, y - 0.5, z, 2.4, r);
  for (let i = 0; i < 16; i++) P.decal(B, 'hole', rr(-8.6, 8.6), rr(0.7, 5), -1.982, rr(0.12, 0.3), 0, 0, rr(0, 6)); for (let i = 0; i < 7; i++) P.decal(B, 'hole', -9.012, rr(0.7, 3), rr(-13, -3), rr(0.12, 0.28), -PI / 2);
  P.decal(B, 'soot', -3.6, 2.7, -1.984, 1.9); P.decal(B, 'poster', -5.9, 1.55, -14.02, 0.5, PI);

  // interior
  const pt = 0.2; B.use('plaster', [0.5, 0.53, 0.5]); wall(B, 'z', 3, Z0 + t, Z1 - t, 0.02, H1, pt, [DOOR(-7.5, 1.8, 2.35)]); frame(B, 3, -7.5, PI / 2, DOOR(0, 1.8, 2.35), pt, 'door');
  B.use('concrete', [0.42, 0.43, 0.42]).box(0, 0.0, -8, 17.3, 0.05, 11.3, { b: 0, seg: 1, skip: [3] });
  for (const z of [-5.4, -10.6]) { B.use('concrete', [0.6, 0.58, 0.53]).box(-3, 3.12, z, 11.7, 0.36, 0.34, { b: 0.02 }); } B.use('concrete', [0.6, 0.58, 0.53]); for (const z of [-5.4, -10.6]) B.solid(-3, 1.55, z, 0.38, 3.1, 0.38, 'concrete', { b: 0.03 });
  const tubeLight = (x, z, k, c = [5, 5.6, 5.8]) => { B.use('paint:n', COL.white).box(x, 3.0, z, 1.36, 0.06, 0.24, { b: 0.015 }); for (const s of [-0.06, 0.06]) { B.use('emit', c.map(v => v * k)).cyl(x, 2.95, z + s, 0.018, 1.2, 8, { axis: 'x', b: 0.002 }); } B.use('steel:n', 0x999999); for (const s of [-0.5, 0.5]) B.rod(x + s, 3.02, z, x + s, 3.3, z, 0.006, 4); };
  tubeLight(-6, -8, 1); tubeLight(-1.2, -8, 1); tubeLight(-6, -3.6, 0.8); tubeLight(-6, -12.4, 0.8); tubeLight(0.5, -12.4, 0.8); tubeLight(6, -5.4, 1, [6.5, 5, 3]); tubeLight(6, -11, 1, [6.5, 5, 3]);
  // cable tray
  B.use('steel', 0x7c7f80); for (const s of [-0.15, 0.15]) B.box(-3, 2.82, -9.3 + s, 11.4, 0.06, 0.015, { b: 0 }); for (let i = 0; i < 26; i++) B.box(-8.5 + i * 0.44, 2.8, -9.3, 0.025, 0.015, 0.3, { b: 0 }); B.use('grime:n', 0x1a1c20); for (let i = 0; i < 5; i++) B.tube([[-8.7, 2.83, -9.4 + i * 0.045], [-4, 2.835, -9.38 + i * 0.04], [2.8, 2.83, -9.4 + i * 0.045]], 0.016, 5);
  // planning table with a lit map
  B.use('coat', 0x6d7468).solid(-4.2, 0.46, -8, 2.5, 0.8, 1.35, 'metal', { b: 0.03 }); B.use('wood', [0.4, 0.33, 0.26]).box(-4.2, 0.9, -8, 2.7, 0.06, 1.55, { b: 0.012 }); P.screen(B, 'map', -4.2, 0.935, -8, 1.9, 1.15, 0, -PI / 2, 0.42); P.decal(B, 'mapp', -3.02, 0.937, -7.8, 0.5, 0, -PI / 2, 0.3);
  // desks with monitors along the north and west walls
  const desk = (x, z, ry, n) => B.at(x, 0, z, ry, () => { B.use('wood', [0.55, 0.5, 0.42]).box(0, 0.74, 0, 1.7, 0.04, 0.72, { b: 0.008 }); B.use('paint', 0x4a4d4e); for (const s of [-0.8, 0.8]) B.box(s, 0.37, 0, 0.05, 0.72, 0.66, { b: 0.006 }); B.box(0.5, 0.42, 0.02, 0.42, 0.6, 0.6, { b: 0.01 }); B.box(0, 0.5, -0.32, 1.6, 0.4, 0.02, { b: 0 }); B.col(0, 0.38, 0, 1.7, 0.76, 0.72, 'wood');
    for (let i = 0; i < n; i++) B.at(-0.42 + i * 0.62, 0.76, -0.16, rr(-0.15, 0.15), () => { B.use('grime', 0x141517).box(0, 0.27, 0, 0.56, 0.36, 0.04, { b: 0.01 }); B.cyl(0, 0.05, -0.02, 0.02, 0.12, 8); B.box(0, 0.006, 0, 0.24, 0.012, 0.18); P.screen(B, ['term', 'cam', 'map', 'term'][(rnd() * 4) | 0], 0, 0.27, 0.022, 0.52, 0.32, 0, 0, 0.62); });
    B.use('grime:n', 0x1a1b1d).box(-0.2, 0.775, 0.16, 0.44, 0.025, 0.15, { b: 0.005 }); B.box(0.2, 0.775, 0.16, 0.06, 0.03, 0.1, { b: 0.01 }); B.use('grime:n', 0x8a2f22).cyl(0.62, 0.81, 0.12, 0.04, 0.1, 12);
    B.at(rr(-0.4, 0.3), 0, 0.75, rr(-0.6, 0.6), () => P.chair(B)); });
  desk(-7.9, -13.2, 0, 2); desk(-4.4, -13.2, 0, 2); desk(-0.6, -13.2, 0, 1); desk(-8.2, -5.6 - 0.2, PI / 2, 2);
  // equipment racks against the partition
  for (const z of [-12.4, -11.5]) B.at(2.45, 0, z, -PI / 2, () => { B.use('paint', 0x1d1f21).solid(0, 1.05, 0, 0.75, 2.06, 0.7, 'metal', { b: 0.015 }); for (let i = 0; i < 9; i++) { B.use('grime:n', 0x26292b).box(0, 0.25 + i * 0.2, 0.36, 0.62, 0.17, 0.03, { b: 0.006 }); if (i % 3 !== 1) P.screen(B, 'led', 0, 0.25 + i * 0.2, 0.3765, 0.56, 0.1, 0, 0, 0.6); } });
  P.decal(B, 'mapp', 2.89, 1.75, -4.3, 1.7, -PI / 2); P.decal(B, 'poster', -8.64, 1.7, -10, 0.5, PI / 2); P.decal(B, 'board', 2.89, 1.7, -10, 0.55, -PI / 2);
  P.crate(B, 1.9, 0.02, -3.1, 0.8, 0.1, [0.75, 0.8, 0.6]);
  P.crate(B, -0.95, 0.02, -2.95, 0.7, 0.2);
  // signs of a hurried defence: overturned table, firing position under the windows, spilled files, cable runs
  P.upturnedTable(B, 0.35, -9.9, 0.32); P.upturnedTable(B, -6.9, -10.9, -0.5, 1.5); P.sandbags(B, -5.6, -3.0, 0, [[-1.5, 0], [1.5, 0]], 5); B.at(-1.0, 0.27, -6.3, 0.9, () => P.chair(B), PI / 2 - 0.12); B.at(1.5, 0.27, -10.9, 2.6, () => P.chair(B), PI / 2 - 0.12);
  P.cabinet(B, 2.55, -5.95, -PI / 2, 4, 2); P.cabinet(B, 2.55, -5.43, -PI / 2, 4); P.cabinet(B, 1.5, -5.0, 0.5, 2); P.papers(B, 1.7, -5.9, 12, 0.75); P.papers(B, 0.1, -9.0, 9, 0.9); P.papers(B, -4.6, -12.2, 7, 0.9); P.papers(B, -5.0, -7.7, 4, 0.35, 0.938); P.papers(B, -6.8, -6.2, 6, 0.8); P.floorDecal(B, 'mapp', -1.6, -5.0, 0.8, 0.5, 0.032);
  B.at(-2.0, 0.025, -11.6, 0.15, () => { P.crate(B, 0, 0, 0, 0.8, 0, [0.7, 0.75, 0.55], 0.45); B.use('coat', COL.olive2).box(0, 0.6, 0, 0.5, 0.3, 0.32, { b: 0.02 }); B.use('grime:n', COL.black).box(-0.1, 0.62, 0.163, 0.24, 0.2, 0.006, { b: 0 }); B.use('steel:n', 0xaaaaaa); for (const x of [0.1, 0.18]) for (const y of [0.55, 0.65]) B.cyl(x, y, 0.17, 0.018, 0.03, 8, { axis: 'z' }); B.rod(0.2, 0.75, -0.1, 0.24, 1.7, -0.14, 0.005, 4); });
  B.use('grime:n', 0x17181c); P.lay(B, [[2.1, -11.9], [0.9, -12.1], [-0.6, -11.3], [-2.3, -9.6], [-3.4, -8.8]], 0.018, 0.025); P.lay(B, [[2.1, -11.6], [1.0, -11.5], [-0.4, -10.9], [-2.2, -9.3], [-3.5, -8.8]], 0.013, 0.025); P.lay(B, [[-7.8, -6.4], [-7.0, -7.2], [-6.2, -7.8], [-5.5, -8.0]], 0.014, 0.025); P.lay(B, [[-1.9, -11.9], [-2.6, -12.4], [-3.6, -12.9]], 0.012, 0.025);
  B.use('concrete:n', [0.8, 0.76, 0.68]); for (let i = 0; i < 26; i++) { const s = rr(0.02, 0.06); B.box(rr(-8.3, 2.4), 0.03 + s * 0.2, rnd() < 0.5 ? rr(-2.7, -4.2) : rr(-13.2, -9), s * 1.5, s, s, { ry: rr(0, 6) }); }
  // east room: lockers, benches, stores
  for (let i = 0; i < 6; i++) B.at(8.3, 0, -3.1 - i * 0.62, -PI / 2, () => { B.use('paint', 0x55625c).box(0, 0.98, 0, 0.58, 1.9, 0.5, { b: 0.012 }); B.box(0, 1.0, 0.255, 0.5, 1.76, 0.015, { b: 0.005 }); B.use('grime:n', COL.black); for (let k = 0; k < 4; k++) B.box(0, 1.6 + k * 0.05, 0.265, 0.26, 0.014, 0.005, { b: 0 }); B.use('steel:n', 0x999999).box(0.18, 1.0, 0.272, 0.025, 0.12, 0.02, { b: 0.005 }); }); B.col(8.3, 0.97, -4.65, 0.52, 1.94, 3.72, 'metal');
  B.use('wood', [0.7, 0.6, 0.48]).box(6.6, 0.45, -4.6, 0.36, 0.05, 2.6, { b: 0.01 }); B.use('steel', 0x55585a); for (const s of [-1, 1]) B.box(6.6, 0.22, -4.6 + s, 0.3, 0.42, 0.05); B.col(6.6, 0.235, -4.6, 0.36, 0.47, 2.6, 'wood');
  P.rack(B, 8.05, -10.6, PI / 2, 2.6, 2.1); P.crate(B, 3.75, 0.02, -12.9, 0.9, 0.05, [0.7, 0.75, 0.55]); P.crate(B, 3.75, 0.92, -12.9, 0.6, 0.3, [0.7, 0.75, 0.55], 0.4);

  // exterior stair on the east face
  const rise = R / 30, run = 0.3, sx = 9.85, sw = 1.6; let z = -2.2; const slope = Math.atan(rise / run);
  for (let i = 0; i < 30; i++) { const top = (i + 1) * rise; if (i === 14) z -= 1.2; const zc = z - run / 2 - (i >= 14 ? 0 : 0); const low = i < 14; const hgt = low ? top : 0.34; B.use('concrete', TRIM).box(sx, top - hgt / 2, zc, sw, hgt, run + (low ? 0 : 0.03), { b: 0.012 }); B.col(sx, top - hgt / 2, zc, sw, hgt, run + 0.02); B.use('steel:n', 0x777777).box(sx, top - 0.004, zc + run / 2 - 0.03, sw - 0.1, 0.012, 0.045, { b: 0.003 }); z -= run; }
  const zl = -2.2 - 14 * run - 0.6, yl = 14 * rise; B.use('concrete', TRIM).solid(sx, yl - 0.15, zl, sw, 0.3, 1.22, 'concrete', { b: 0.02 }); const zt = z - 0.75; B.solid(sx, R - 0.15, zt, sw, 0.3, 1.5, 'concrete', { b: 0.02 });
  for (const [a, b] of [[zl, yl], [zt, R]]) { B.use('concrete', TRIM).solid(sx + 0.55, (b - 0.3) / 2, a, 0.28, b - 0.3, 0.28, 'concrete', { b: 0.02 }); }
  const rail = (za, ya, zb, yb) => { const L = Math.hypot(zb - za, yb - ya), th = Math.atan2(yb - ya, za - zb), cx = sx + sw / 2 + 0.02, cz = (za + zb) / 2, cy = (ya + yb) / 2; B.use('sheet', COL.olive2).box(cx, cy + 0.5, cz, 0.03, 0.74, L, { rx: th, b: 0 }); B.use('steel', 0x686b66); for (const h of [0.1, 0.9, 1.02]) B.box(cx, cy + h, cz, 0.05, 0.05, L + 0.04, { rx: th, b: 0.01 }); const n = Math.max(1, Math.round(L / 1.2)); for (let i = 0; i <= n; i++) { const t = i / n; B.box(cx, ya + (yb - ya) * t + 0.45, za + (zb - za) * t, 0.055, 1.15, 0.055, { b: 0.008 }); }
    const m = Math.max(1, Math.round(L / 0.7)); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m; B.col(cx, ya + (yb - ya) * t + 0.5, za + (zb - za) * t, 0.06, 1.05, Math.abs(zb - za) / m + 0.02, 'metal'); } };
  const z1 = -2.2 - 14 * run, z2 = z1 - 1.2, z3 = z2 - 16 * run; rail(-2.2, 0.05, z1, yl + 0.02); rail(z1, yl, z2, yl); rail(z2, yl + 0.02, z3, R); rail(z3, R, z3 - 1.5, R);
  B.use('sheet', COL.olive2).box(sx, R + 0.5, z3 - 1.48, sw, 0.8, 0.03, { b: 0 }); B.use('steel', 0x686b66); for (const h of [0.1, 1.02]) B.box(sx, R + h, z3 - 1.48, sw, 0.05, 0.05); B.col(sx, R + 0.5, z3 - 1.48, sw, 1.05, 0.06, 'metal');

  // roof plant
  B.at(0, R, 0, 0, () => { P.acUnit(B, -6.2, 0.08, -11.6, 0.0, 1.5); P.acUnit(B, -3.9, 0.08, -11.6, 0.0, 1.5);
    B.use('steel', 0x9a9c9b); B.tube([[-5, 0.5, -11.9], [-5, 0.5, -9.2], [-1.4, 0.5, -9.2], [-1.4, 0.05, -9.2]], 0.16, 12); for (const x of [-4, -2.4]) B.box(x, 0.2, -9.2, 0.06, 0.4, 0.4); B.col(-3.2, 0.42, -9.2, 3.9, 0.36, 0.36, 'metal');
    B.use('concrete', TRIM).solid(3.4, 1.1, -10.6, 2.4, 2.2, 2.6, 'concrete', { b: 0.03 }); B.box(3.4, 2.26, -10.6, 2.7, 0.14, 2.9, { b: 0.03 }); B.use('paint', 0x4a5a50).box(3.4, 1.0, -9.28, 0.95, 1.95, 0.06, { b: 0.01 }); B.use('steel:n', 0x999999).box(3.75, 1.0, -9.22, 0.04, 0.16, 0.05); P.decal(B, 'warn', 3.4, 1.5, -9.246, 0.3); P.lamp(B, 3.4, 2.05, -9.26, 0, [9, 5.2, 2.2]);
    B.use('grime', 0x24303a); B.at(6.9, 0.35, -5.2, 0, () => { B.lathe([[0, 0, 0, -1], [0.85, 0, 0, -1], [0.88, 0.04, 1, 0], [0.88, 1.35, 1, 0], [0.8, 1.5, 0.5, 1], [0.2, 1.68, 0.2, 1], [0.2, 1.76, 1, 0], [0, 1.76, 0, 1]], 26); for (const y of [0.35, 0.7, 1.05]) B.cyl(0, y, 0, 0.895, 0.05, 26, { b: 0.015 }); }); B.col(6.9, 1.2, -5.2, 1.5, 1.7, 1.5, 'metal'); B.use('steel', 0x6c6f70); for (const s of [-0.55, 0.55]) for (const q of [-0.55, 0.55]) B.box(6.9 + s, 0.17, -5.2 + q, 0.09, 0.36, 0.09);
    P.sandbags(B, -2.6, -2.75, 0, [[-1.6, -1.6], [-1.6, 0], [1.6, 0], [1.6, -1.6]], 8); P.crate(B, 0.2, 0, -3.3, 0.7, 0.2, [0.7, 0.75, 0.55]);
    P.sandbags(B, 4.4, -2.8, 0, [[-1.3, 0], [1.3, 0]], 8);
    B.use('steel', 0x9a9c9b); for (const [x, z, h] of [[-8.2, -13.2, 4.6], [-7.6, -13.4, 3.4], [8.0, -9.4, 5.2]]) { B.rod(x, 0, z, x, h, z, 0.03, 8); B.rod(x, h, z, x, h + 1.4, z, 0.01, 5); B.box(x, 0.05, z, 0.4, 0.1, 0.4); for (let i = 0; i < 4; i++) B.rod(x - 0.35 + i * 0.05, h - 0.3 - i * 0.24, z, x + 0.35 - i * 0.05, h - 0.3 - i * 0.24, z, 0.008, 4); }
    P.dish(B, 0.6, 1.0, -12.6, 0.9, -2.6, 0.5); B.use('steel', 0x777777).rod(0.6, 0, -12.6, 0.6, 1.0, -12.6, 0.05, 8);
  });
  B.use('grime:n', 0x111111); B.cable([-8.2, 11.2, -13.2], [-24, 7.6, -20], 1.6); B.cable([8.0, 11.8, -9.4], [21, 7.2, -23], 1.4); B.cable([8.0, 11.6, -9.4], [3, 15, -24], 0.8);
}

function hangar(B) {
  const X0 = 21, X1 = 41, Z0 = -34, Z1 = -12, EH = 5.2, RH = 7.5, t = 0.16, C = [0.36, 0.40, 0.37];
  const S = DOOR(31, 9, 4.5), W = DOOR(-28.5, 2, 2.4), N = DOOR(25.5, 2.4, 2.4), hx = [WIN(-17, 3, 3.5, 4.4, 'dark'), WIN(-22.5, 3, 3.5, 4.4, 'dark')];
  B.use('sheet', C); wall(B, 'x', Z1 - t / 2, X0, X1, 0.5, EH, t, [{ ...S, y0: 0.5 }], 'metal', 1.3); wall(B, 'x', Z0 + t / 2, X0, X1, 0.5, EH, t, [{ ...N, y0: 0.5 }], 'metal', 1.3); wall(B, 'z', X0 + t / 2 + 0.004, Z0 + 0.04, Z1 - 0.04, 0.5, EH, t, [{ ...W, y0: 0.5 }, ...hx], 'metal', 1.3); wall(B, 'z', X1 - t / 2 - 0.004, Z0 + 0.04, Z1 - 0.04, 0.5, EH, t, [], 'metal', 1.3);
  B.use('concrete', TRIM); wall(B, 'x', Z1 - t / 2, X0 - 0.06, X1 + 0.06, 0, 0.5, 0.28, [{ ...S, y1: 0.5 }]); wall(B, 'x', Z0 + t / 2, X0 - 0.06, X1 + 0.06, 0, 0.5, 0.28, [{ ...N, y1: 0.5 }]); wall(B, 'z', X0 + t / 2, Z0, Z1, 0, 0.5, 0.28, [{ ...W, y1: 0.5 }]); wall(B, 'z', X1 - t / 2, Z0, Z1, 0, 0.5, 0.28);
  frame(B, X0 + t / 2, -28.5, -PI / 2, DOOR(0, 2, 2.4), t + 0.06, 'door'); frame(B, 25.5, Z0 + t / 2, PI, DOOR(0, 2.4, 2.4), t + 0.06, 'door'); for (const o of hx) frame(B, X0 + t / 2, o.c, -PI / 2, o, t, 'dark');
  // gables and roof
  const mid = 31, hw = 10, ang = Math.atan((RH - EH) / hw), sl = Math.hypot(hw + 0.4, (RH - EH) * 1.04);
  for (const [z, sg] of [[Z1 - t / 2, 1], [Z0 + t / 2, -1]]) for (const s of [1, -1]) { B.use('sheet', C); B.grid(8, 3, (u, v) => { const x = mid - hw + 2 * hw * u, top = EH + (RH - EH) * (1 - Math.abs(x - mid) / hw); return [sg * s > 0 ? x : 2 * mid - x, EH + (top - EH) * v, z + s * t / 2]; }, 20, 2.4); }
  B.col(mid, EH + 0.55, Z1 - t / 2, 14, 1.1, t, 'metal'); B.col(mid, EH + 0.55, Z0 + t / 2, 14, 1.1, t, 'metal');
  for (const s of [-1, 1]) { B.use('sheet', [0.30, 0.33, 0.31]); B.at(mid + s * hw / 2 * 1.02, (EH + RH) / 2 + 0.1, (Z0 + Z1) / 2, PI / 2, () => B.box(0, 0, 0, Z1 - Z0 + 0.8, 0.06, sl, { b: 0, seg: 1.6 }), s * -ang * -1); for (let i = 0; i < 4; i++) { const f = (i + 0.5) / 4; B.col(mid + s * hw * f, RH - (RH - EH) * f + 0.1, -23, hw / 4 + 0.05, 0.62, 22.8, 'metal'); } }
  B.use('steel', 0x7d8080).box(mid, RH + 0.13, -23, 0.7, 0.08, 23, { b: 0.02 }); for (const z of [-29, -23, -17]) { B.lathe([[0.25, RH, 1, 0], [0.25, RH + 0.5, 1, 0], [0.42, RH + 0.62, 0.6, -0.6], [0.42, RH + 0.74, 0.7, 0.7], [0, RH + 0.95, 0.2, 1]], 16, mid, 0, z); }
  B.use('steel', 0x6d5d4e); for (const x of [X0 + 0.24, X1 - 0.24]) B.box(x, EH + 0.02, -23, 0.34, 0.34, 21.8, { b: 0.01 }); for (const x of [X0 + 0.2, X1 - 0.2]) for (const z of [Z0 + 0.2, Z1 - 0.2]) B.box(x, EH / 2, z, 0.2, EH, 0.2, { b: 0.01 });
  B.use('steel', 0x8a8d8d); for (const x of [X0 - 0.12, X1 + 0.12]) { B.box(x, EH + 0.02, -23, 0.2, 0.16, 23, { b: 0.02 }); for (const z of [Z0 + 0.4, Z1 - 0.4]) B.cyl(x, EH / 2, z, 0.05, EH, 10); }
  // portal frames
  B.use('steel', 0x6d5d4e); for (let i = 0; i < 5; i++) { const z = Z0 + 1 + i * (Z1 - Z0 - 2) / 4; for (const s of [-1, 1]) { const x = mid + s * (hw - 0.35); for (const f of [-0.12, 0.12]) B.box(x + f, EH / 2, z, 0.02, EH, 0.22, { b: 0.003 }); B.box(x, EH / 2, z, 0.24, EH, 0.02, { b: 0 }); B.col(x, EH / 2, z, 0.28, EH, 0.24, 'metal'); B.at(mid + s * hw / 2, (EH + RH) / 2 - 0.18, z, 0, () => { for (const f of [-0.13, 0.13]) B.box(0, f, 0, sl - 0.6, 0.02, 0.2, { b: 0.003 }); B.box(0, 0, 0, sl - 0.6, 0.26, 0.02, { b: 0 }); }, 0, -s * ang); } }
  for (const s of [-1, 1]) for (let i = 1; i < 6; i++) B.box(mid + s * hw * i / 6, RH - (RH - EH) * i / 6 - 0.03, -23, 0.07, 0.12, 21.4, { b: 0 });
  // sliding door leaves parked open, rail and header sign
  B.use('steel', 0x6a6d6c).box(mid, 4.72, Z1 + 0.16, 18.6, 0.14, 0.14); for (const s of [-1, 1]) B.at(mid + s * 6.9, 0, Z1 + 0.17, 0, () => { B.use('sheet', [0.33, 0.24, 0.15]).box(0, 2.35, 0, 4.4, 4.5, 0.05, { b: 0, seg: 1.5 }); B.use('steel', 0x6a5a48); for (const y of [0.15, 2.3, 4.55]) B.box(0, y, 0.03, 4.42, 0.12, 0.09); for (const x of [-2.15, 0, 2.15]) B.box(x, 2.35, 0.03, 0.12, 4.5, 0.09); B.col(0, 2.35, 0.02, 4.4, 4.6, 0.14, 'metal'); });
  P.decal(B, 'keep', mid, 5.05, Z1 + 0.02, 3.2); P.decal(B, 'n12', 23.4, 3.6, Z1 + 0.25, 1.4); P.decal(B, 'hazard', 26.42, 1.2, Z1 + 0.02, 1.8, 0, 0, PI / 2); P.decal(B, 'hazard', 35.58, 1.2, Z1 + 0.02, 1.8, 0, 0, PI / 2);
  for (const x of [26.2, 35.8]) { B.use('paint', COL.yellow).cyl(x, 0.55, Z1 + 0.75, 0.1, 1.1, 14, { b: 0.03 }); B.col(x, 0.55, Z1 + 0.75, 0.2, 1.1, 0.2, 'metal'); }
  for (const z of [-15, -20, -25, -30]) { P.decal(B, 'rustdrip', X0 - 0.03, 4.2, z, 2.2, -PI / 2); } for (const x of [22, 24.5, 38, 40]) P.decal(B, 'rustdrip', x, 4.6, Z1 + 0.03, 1.6);
  // high-bay lamps
  for (const [x, z] of [[28, -18], [34, -18], [28, -27], [34, -27]]) { B.use('steel:n', 0x444444).rod(x, 5.1, z, x, 6.5, z, 0.008, 4); B.use('paint', COL.dark); B.lathe([[0.05, 5.12, 1, 0], [0.07, 5.0, 1, 0.3], [0.27, 4.74, 0.8, 0.5], [0.27, 4.72, 0, -1], [0.07, 4.96, 0, -1]], 18, x, 0, z); B.use('emit', [9, 7, 4.4]).cyl(x, 4.82, z, 0.13, 0.05, 14, { b: 0.005 }); }
  // contents
  P.rack(B, 40.1, -30.4, PI / 2, 3.2, 2.4); P.rack(B, 40.1, -26.8, PI / 2, 3.2, 2.4, 0.9); P.rack(B, 40.1, -23.2, PI / 2, 3.2, 2.4, 0.6);
  B.at(40.1, 0, -17.6, -PI / 2, () => { B.use('wood', [0.7, 0.6, 0.45]).box(0, 0.88, 0, 3.4, 0.08, 0.85, { b: 0.012 }); B.use('paint', 0x37454f); for (const s of [-1.5, 0, 1.5]) B.box(s, 0.43, 0, 0.1, 0.84, 0.7); B.box(0, 0.25, 0, 3.2, 0.04, 0.7); B.use('sheet', 0x50606a).box(0, 1.7, -0.38, 3.3, 1.1, 0.04, { b: 0 }); B.use('steel:n', 0xaaaaaa); for (let i = 0; i < 12; i++) B.box(-1.4 + i * 0.25, 1.75 + rr(-0.2, 0.2), -0.34, 0.04, rr(0.2, 0.45), 0.02, { rz: rr(-0.1, 0.1), b: 0.005 }); B.use('paint', COL.red).box(0.9, 1.05, 0, 0.55, 0.26, 0.3, { b: 0.015 }); B.use('steel', 0x55606a).box(-0.9, 1.04, 0.2, 0.18, 0.24, 0.34, { b: 0.02 }); B.col(0, 0.47, 0, 3.4, 0.94, 0.85, 'wood'); });
  P.crate(B, 23.2, 0, -14.4, 1.2, 0.06); P.crate(B, 24.6, 0, -14.2, 0.9, -0.2, [0.75, 0.8, 0.6]); P.crate(B, 23.3, 1.2, -14.4, 0.8, 0.3); P.crate(B, 36.8, 0, -32.6, 1.2, 0.1); P.crate(B, 38.2, 0, -32.5, 1.0, -0.1, [0.75, 0.8, 0.6]); P.crate(B, 28, 0, -30.6, 1.1, 0.4); P.crate(B, 29.3, 0, -31.0, 0.8, 0.1, [0.75, 0.8, 0.6]);
  P.tyreStack(B, 22.3, -24.6, 5); P.tyreStack(B, 22.35, -23.5, 3); for (const [x, z, c] of [[22.2, -31.8, COL.blue], [22.9, -32.4, COL.red], [22.2, -32.6, COL.blue]]) P.barrel(B, x, z, c);
  P.floorDecal(B, 'oil', 31, -21, 2.4); P.floorDecal(B, 'oil', 27, -17, 1.4, 1); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P.floorDecal(B, 'hazard', 31 + s * 4.1, -14 - i * 4.2, 4.1, PI / 2);
  // hero: a stripped light utility on stands, its engine on the hoist, and the work around it
  P.utility(B, 33.4, -23.2, 0.14); P.hoist(B, 33.9, -18.2, PI + 0.1); P.toolCart(B, 35.9, -21.6, -PI / 2 + 0.2); P.toolCart(B, 31.2, -20.4, PI / 2 - 0.35, COL.blue); P.wheel(B, 36.2, 0.1, -24.9, 0.38, 0.2, 1, true); P.wheel(B, 36.15, 0.3, -24.95, 0.38, 0.2, 1, true); B.col(36.2, 0.2, -24.9, 0.7, 0.4, 0.7, 'metal');
  P.floorDecal(B, 'oil', 33.7, -21.7, 1.5, 0.7, 0.014); P.floorDecal(B, 'oil', 33.8, -19.2, 1.0, 2, 0.014); B.use('steel', 0x777a7a).box(33.7, 0.03, -21.7, 0.6, 0.05, 0.42); B.use('grime:n', 0x0a0a0a).box(33.7, 0.058, -21.7, 0.54, 0.004, 0.36);
  B.at(31.9, 0, -24.6, 0.9, () => { B.use('coat', COL.red).box(0, 0.12, 0, 0.26, 0.12, 0.62, { b: 0.02 }); for (const s of [-1, 1]) for (const q of [-0.24, 0.24]) B.cyl(s * 0.15, 0.06, q, 0.06, 0.05, 12, { axis: 'x' }); B.use('steel', 0x9a9c9c).cyl(0, 0.24, 0.16, 0.05, 0.14, 12); B.rod(0, 0.16, -0.26, 0, 0.82, -0.72, 0.016, 7); });
  // mid-floor cover: palletised drums, crates, a parts bench and stacked panels
  P.drumPallet(B, 24.9, -20.2, 0.25); P.crate(B, 26.1, 0, -19.6, 0.9, -0.3, [0.75, 0.8, 0.6]); P.crate(B, 29.9, 0, -27.5, 1.2, 0.12); P.crate(B, 31.2, 0, -27.8, 1.0, -0.2, [0.75, 0.8, 0.6]); P.crate(B, 30.0, 1.2, -27.5, 0.7, 0.5); P.sandbags(B, 37.0, -14.6, 0.1, [[-1.6, 0], [1.6, 0]], 6);
  B.at(34.6, 0, -29.6, 0.06, () => { B.use('wood', [0.66, 0.56, 0.42]).box(0, 0.85, 0, 2.4, 0.07, 0.9, { b: 0.01 }); B.use('steel', 0x5b6063); for (const a of [-1.1, 1.1]) for (const b of [-0.36, 0.36]) B.box(a, 0.41, b, 0.07, 0.82, 0.07); B.box(0, 0.25, 0, 2.2, 0.04, 0.76); B.use('steel', 0x808386).box(-0.6, 0.96, 0.05, 0.42, 0.14, 0.5, { b: 0.03 }); B.cyl(0.1, 0.94, 0.1, 0.13, 0.1, 16); B.cyl(0.42, 0.92, -0.12, 0.09, 0.07, 14); B.use('coat', COL.olive2).box(0.85, 1.02, -0.05, 0.34, 0.26, 0.42, { b: 0.02 }); B.use('grime', 0x1c1d1f).box(-0.5, 0.42, 0, 0.6, 0.3, 0.5, { b: 0.02 }); B.use('wood', [0.9, 0.76, 0.55]).box(0.5, 0.42, 0, 0.55, 0.28, 0.5); B.col(0, 0.45, 0, 2.4, 0.9, 0.9, 'wood'); }); P.papers(B, 34.75, -29.6, 3, 0.3, 0.888);
  B.use('grime:n', 0x15161a); P.lay(B, [[40.4, -19.6], [38.2, -20.4], [36.8, -19.4], [35.4, -18.9], [34.6, -18.6]], 0.016); P.lay(B, [[40.4, -19.4], [38.6, -18.2], [36.6, -21.0], [35.0, -25.6], [34.2, -28.9]], 0.014); B.use('grime:n', 0x6e4a14); P.lay(B, [[22.0, -22.5], [24.0, -22.8], [25.6, -22.2], [27.6, -21.8], [29.6, -22.4], [31.0, -21.2]], 0.017);
  B.use('wood', [1.2, 1.0, 0.72]); B.box(32.0, 0.012, -22.3, 1.3, 0.012, 0.8, { ry: 0.4 }); B.box(26.8, 0.012, -24.9, 0.9, 0.012, 0.6, { ry: -0.5 }); B.use('fabric', [0.42, 0.13, 0.1]); for (const [x, z] of [[35.0, -20.2], [32.6, -19.6], [38.2, -17.0]]) B.grid(6, 5, (u, v) => [x + (u - 0.5) * 0.36, 0.012 + 0.035 * Math.abs(Math.sin(u * 8 + v * 3) * Math.cos(v * 6)), z - (v - 0.5) * 0.3], 0.4, 0.4);
  P.papers(B, 37.6, -17.6, 5, 0.9, 0.016); B.use('steel:n', 0x9a9c9c); for (let i = 0; i < 9; i++) B.box(33.4 + rr(-1.8, 1.8), 0.012, -20.6 + rr(-1.4, 1), 0.02, 0.014, rr(0.1, 0.24), { ry: rr(0, 3) });
}

function perimeter(B) {
  const w = 45.55;
  P.blastWall(B, 0, w, 91.4, PI); P.blastWall(B, -w, 0, 91.4, PI / 2); P.blastWall(B, w, 0, 91.4, -PI / 2);
  P.blastWall(B, -37.85, -w, 15.7, 0); P.blastWall(B, 12.35, -w, 66.7, 0); // gate opening x -30..-21
  P.razorWire(B, 0, 4.1, w, 90, 0); P.razorWire(B, -w, 4.1, 0, 90, PI / 2); P.razorWire(B, w, 4.1, 0, 90, PI / 2); P.razorWire(B, -37.5, 4.1, -w, 15, 0); P.razorWire(B, 12, 4.1, -w, 66, 0);
  // gate: concrete piers, two steel leaves, header light bar
  B.use('concrete', [0.8, 0.78, 0.73]); for (const x of [-29.75, -21.25]) { B.solid(x, 2.5, -w, 0.9, 5, 1.0, 'concrete', { b: 0.05 }); B.box(x, 5.08, -w, 1.1, 0.16, 1.2, { b: 0.03 }); P.decal(B, 'hazard', x, 1.2, -w + 0.51, 0.8); }
  for (const s of [-1, 1]) B.at(-25.5 + s * 1.95, 0, -w, 0, () => { B.use('paint', 0x4a5048); for (const y of [0.25, 2.1, 3.95]) B.box(0, y, 0, 3.8, 0.12, 0.12); for (const x of [-1.86, 1.86]) B.box(x, 2.1, 0, 0.12, 3.8, 0.12); B.box(0, 1.2, 0, 3.7, 1.8, 0.03, { b: 0 }); for (let i = 1; i < 16; i++) B.box(-1.86 + i * 0.2325, 3.05, 0, 0.035, 1.8, 0.035, { b: 0.006 }); B.rod(-1.8, 0.3, 0.05, 1.8, 2.05, 0.05, 0.03, 6); P.decal(B, 'keep', 0, 1.3, 0.024, 2.0); B.col(0, 2.1, 0, 3.8, 4.1, 0.12, 'metal'); });
  B.use('steel', 0x6c6f70).box(-25.5, 5.25, -w, 8.4, 0.14, 0.14); B.use('paint:n', 0x4a5048); for (let i = 0; i < 26; i++) B.at(-29.3 + i * 0.3, 4.25, -w, 0, () => B.cyl(0, 0, 0, 0.02, 0.4, 5, { r2: 0.002, b: 0.001 }));
  P.lamp(B, -29.75, 4.3, -w + 0.52, 0, [9, 5.2, 2.2]); P.lamp(B, -21.25, 4.3, -w + 0.52, 0, [9, 5.2, 2.2]);
  P.decal(B, 'board', -31.6, 2.1, -w + 0.19, 1.3); P.decal(B, 'board', 14, 2.1, -w + 0.19, 1.2); for (const x of [-16, 4, 26, 38]) P.decal(B, 'drip', x, 3.0, -w + 0.17, 2);
  for (let i = 0; i < 18; i++) { P.decal(B, i % 3 ? 'drip' : 'rustdrip', -w + 0.17, 3.1, rr(-42, 42), 2, PI / 2); P.decal(B, i % 3 ? 'drip' : 'rustdrip', w - 0.17, 3.1, rr(-42, 42), 2, -PI / 2); }
  // guard booth and barrier arm
  B.at(-19.4, 0, -40.8, 0, () => { B.use('sheet', [0.5, 0.48, 0.38]); B.solid(0, 0.55, 0, 2.2, 1.1, 2.2, 'metal', { b: 0, seg: 1.1 }); B.use('paint', 0x4a5048); for (const a of [-1, 1]) for (const b of [-1, 1]) B.solid(a * 1.05, 1.75, b * 1.05, 0.12, 1.4, 0.12, 'metal'); B.box(0, 1.13, 0, 2.3, 0.08, 2.3); B.use('glass').box(0, 1.78, 0, 2.02, 1.2, 2.02, { b: 0 }); B.use('sheet', 0x5f625c).solid(0, 2.56, 0, 2.9, 0.18, 2.9, 'metal', { b: 0, seg: 1.4 }); P.decal(B, 'board', -1.11, 0.6, 0, 0.8, -PI / 2); P.glow(B, 0, 2.44, 0, 0.9, 0.03, 0.12, [5, 4.6, 3.8]); });
  B.use('paint', COL.grey).solid(-21.6, 0.55, -37.6, 0.4, 1.1, 0.4, 'metal', { b: 0.03 }); B.at(-21.6, 1.0, -37.38, 0, () => { B.use('paint', COL.white).box(-3.1, 0, 0, 6.2, 0.1, 0.05); B.use('paint', 0x8a1d14); for (let i = 0; i < 5; i++) B.box(-0.9 - i * 1.15, 0, 0, 0.5, 0.106, 0.056, { b: 0 }); }, 0, -1.15);
  // power line and rough ground outside
  B.use('wood', [0.5, 0.42, 0.34]); const pole = (x, z) => { B.cyl(x, 5.5, z, 0.14, 11, 10, { r2: 0.1 }); B.box(x, 10.2, z, 2.4, 0.14, 0.14); B.use('steel:n', 0xaaaaaa); for (const s of [-1.05, 0, 1.05]) B.cyl(x + s, 10.38, z, 0.05, 0.2, 8); B.use('wood', [0.5, 0.42, 0.34]); };
  const pl = [-84, -52, -20, 12, 44, 76]; for (const x of pl) pole(x, -56); B.use('grime:n', 0x0c0c0c); for (let i = 1; i < pl.length; i++) for (const s of [-1.05, 0, 1.05]) B.cable([pl[i - 1] + s, 10.48, -56], [pl[i] + s, 10.48, -56], 0.9, 0.014, 18);
}

function yard(B) { // everything that is not a building
  const v = [];
  // --- south: the player's start
  P.sandbags(B, -5.2, 30.2, 0, [[-2.6, 1.4], [-1.9, 0.1], [0, -0.4], [1.9, 0.1]], 7, COL.sand, true); P.sandbags(B, 7.4, 28.6, 0, [[-2.2, 0.2], [0, -0.3], [2.0, 0.2], [2.7, 1.5]], 6, COL.sand, true);
  P.crate(B, 4.7, 0, 34.0, 1.1, 0.12, [0.72, 0.78, 0.58], 0.62); P.crate(B, 4.62, 0.62, 34.0, 0.8, 0.3, [0.72, 0.78, 0.58], 0.42); P.crate(B, 5.9, 0, 34.6, 0.9, -0.3); B.at(4.62, 1.04, 34.0, 0.3, () => { B.use('paint', COL.olive).box(-0.12, 0.1, 0.05, 0.3, 0.19, 0.16, { b: 0.008 }); B.box(0.2, 0.1, -0.08, 0.3, 0.19, 0.16, { b: 0.008, ry: 0.3 }); P.decal(B, 'amm', -0.12, 0.1, 0.133, 0.26); });
  P.decal(B, 'amm', 4.7 + 0.066, 0.31, 34.0 + 0.553, 0.62, 0.12);
  P.jersey(B, -11.5, 36, 0.3, 3, 1, true); P.jersey(B, -14.7, 35.3, 0.12, 3, 0.95); P.hesco(B, -17.6, 30, 0.0, 5, 1.37, 2); P.mast(B, -10.5, 24.5, 0.4, 8.5, [16, 13.4, 9.6]);
  P.truck(B, 14.6, 26.5, -2.45, 'cargo'); P.jersey(B, 11.4, 35.8, -0.35, 3, 1, true); P.jersey(B, 14.6, 36.9, -0.3, 3, 0.9); P.pallet(B, 8.6, 0, 35.2, 0.2); P.pallet(B, 8.62, 0.145, 35.2, 0.27); P.pallet(B, 8.58, 0.29, 35.22, 0.12); B.col(8.6, 0.22, 35.2, 1.2, 0.44, 1.05, 'wood', 0.2);
  for (const [x, z, c] of [[-7.7, 34.6, COL.blue], [-8.35, 34.9, COL.olive], [-8.0, 35.4, COL.red]]) P.barrel(B, x, z, c); P.spool(B, -13.6, 39.6, 0.5); for (let i = 0; i < 4; i++) P.jerry(B, 6.4 + i * 0.23, 0, 36.2, 0.1);
  // --- centre plaza
  P.jersey(B, -4.6, 19.4, 0.06, 3, 1, true); P.jersey(B, -1.5, 19.7, -0.08, 3, 0.9); P.jersey(B, 5.8, 15.6, 0.1, 3, 0.95, true); P.jersey(B, 8.95, 15.2, 0.14, 3, 1); P.sandbags(B, -3.2, 8.2, 0, [[-2.2, -1.2], [-1.6, 0], [1.6, 0], [2.2, -1.2]], 7); P.sandbags(B, 4.6, 5.0, 0, [[-1.6, 0], [1.6, 0], [2.1, -1.2]], 6);
  P.crate(B, 0.9, 0, 12.2, 1.2, 0.2); P.crate(B, 2.2, 0, 12.5, 0.95, -0.15, [0.75, 0.8, 0.6]); P.crate(B, 1.0, 1.2, 12.2, 0.8, 0.5); P.barrel(B, -9.4, 13.1, COL.olive); P.barrel(B, -8.8, 13.5, COL.olive); P.barrel(B, -9.5, 13.8, COL.orange); P.hesco(B, -10.2, 6.2, PI / 2, 4, 1.37); P.hesco(B, 12.2, 7.8, PI / 2, 3, 1.37); P.jersey(B, -11.4, -0.6, PI / 2, 3, 0.9);
  // --- west: container yard, tower
  P.watchtower(B, -16.8, 4.2, 0.0);
  P.container(B, -33.2, 20, 0.0, { len: 12.19, tint: COL.blue }); P.container(B, -33.2, 17.2, 0.05, { y: 2.59, tint: COL.orange }); P.container(B, -39.2, 10.0, PI / 2 + 0.03, { tint: COL.green }); P.container(B, -33.5, 2, 0, { tint: COL.tan, open: true }); P.container(B, -36.0, -9.5, PI / 2, { len: 12.19, tint: COL.red }); P.container(B, -37.6, -9.4, PI / 2 + 0.07, { y: 2.59, tint: COL.blue }); P.container(B, -33.0, -20.5, 0.06, { tint: COL.olive }); P.container(B, -36.5, -33.5, PI / 2 - 0.12, { tint: COL.grey });
  P.container(B, -20.6, 17.0, 0, { tint: COL.red }); P.container(B, -20.6, 17.1, -0.06, { y: 2.59, tint: COL.tan }); P.container(B, -17.6, -20.5, PI / 2, { len: 12.19, tint: COL.green }); P.container(B, -15.2, -20.4, PI / 2 - 0.05, { y: 2.59, tint: COL.grey });
  P.jersey(B, -27.7, 10.5, 0.1, 3, 1, true); P.jersey(B, -24.6, 1.2, -0.1, 3, 0.95, true); P.jersey(B, -27.6, -14.6, 0.05, 3, 1, true); P.jersey(B, -24.2, -27.6, -0.08, 3, 0.9, true); P.sandbags(B, -26.6, 25.6, 0.0, [[-1.9, -1.2], [-1.4, 0], [1.4, 0], [1.9, -1.2]], 7); P.sandbags(B, -27.6, -34.6, PI, [[-1.9, -1.2], [-1.4, 0], [1.4, 0]], 7);
  P.crate(B, -38.6, 0, 16.5, 1.2, 0.2); P.crate(B, -39.8, 0, 17.3, 1.0, 0.5, [0.75, 0.8, 0.6]); P.crate(B, -38.7, 1.2, 16.5, 0.8, 0.0); P.spool(B, -40.4, 26.0, 1.1, 0.75); P.spool(B, -39.0, 27.6, 0.2, 0.55); P.tyreStack(B, -30.3, 28.2, 4); P.tyreStack(B, -29.4, 28.8, 2); P.barrel(B, -29.8, -3.4, COL.blue); P.barrel(B, -30.4, -3.9, COL.blue); P.barrel(B, -42.8, -2.6, COL.orange); P.crate(B, -41.6, 0, 1.6, 1.2, 0.1); P.mast(B, -30.6, -28.4, 0.7, 8.5, [16, 13.4, 9.6]); P.hesco(B, -12.8, -12.2, PI / 2, 4);
  // --- north yard behind the building
  P.lattice(B, 3.2, -24.0, 17); P.generator(B, 9.6, -20.2, 0.1); P.generator(B, -4.4, -19.4, PI / 2 + 0.1, COL.tan); P.container(B, -3.4, -31.0, PI / 2 + 0.04, { tint: COL.tan }); P.jersey(B, 6.2, -31.4, 0.1, 3, 1, true); P.jersey(B, 9.4, -31.1, 0.05, 3, 0.95); P.sandbags(B, 14.8, -27.0, PI / 2, [[-1.6, 0], [1.6, 0], [2.1, 1.1]], 7); P.crate(B, 14.2, 0, -36.4, 1.2, 0.3); P.crate(B, 15.6, 0, -36.9, 0.9, 0.1, [0.75, 0.8, 0.6]); P.crate(B, -9.8, 0, -37.8, 1.2, 0.1); P.crate(B, -9.9, 0, -36.4, 0.9, 0.4);
  // fuel tank in a bund
  B.at(5.2, 0, -39.6, 0, () => { B.use('concrete', TRIM); for (const s of [-1, 1]) { B.solid(0, 0.35, s * 1.9, 7, 0.7, 0.2, 'concrete', { b: 0.02 }); B.solid(s * 3.4, 0.35, 0, 0.2, 0.7, 3.6, 'concrete', { b: 0.02 }); } for (const s of [-1.6, 1.6]) B.solid(s, 0.5, 0, 0.35, 1.0, 1.7, 'concrete', { b: 0.03 }); B.use('paint', 0xa9a796); B.at(0, 1.75, 0, 0, () => B.lathe([[0, -2.9, 0, -1], [0.7, -2.82, 0.4, -1], [1.02, -2.6, 1, -0.5], [1.08, -2.4, 1, 0], [1.08, 2.4, 1, 0], [1.02, 2.6, 1, 0.5], [0.7, 2.82, 0.4, 1], [0, 2.9, 0, 1]], 32), 0, -PI / 2); B.use('steel', 0x777777); for (const s of [-1.6, 0, 1.6]) B.cyl(s, 1.75, 0, 1.09, 0.05, 32, { axis: 'x', b: 0.004 }); B.tube([[2.3, 0.72, 0.5], [2.3, 0.4, 0.5], [2.3, 0.4, 1.6], [2.3, 0.9, 1.6], [2.3, 0.9, 2.2]], 0.05, 8); P.decal(B, 'keep', -0.2, 1.8, 1.093, 2); P.decal(B, 'warn', -2.0, 1.8, 1.093, 0.5); B.col(0, 1.75, 0, 5.4, 1.9, 1.9, 'metal'); });
  // --- east: motor pool, apron, canopy
  P.truck(B, 24.6, 3.0, 0.18, 'flat', COL.tan); P.truck(B, 34.4, -3.4, PI + 0.12, 'tank', COL.olive); P.mast(B, 18.4, -8.6, -0.5, 8.5, [16, 13.4, 9.6]); P.jersey(B, 17.2, 15.4, PI / 2 + 0.1, 3, 1, true); P.jersey(B, 17.0, 12.1, PI / 2 - 0.05, 3, 0.95); P.hesco(B, 24.0, 15.6, 0, 5); P.hesco(B, 38.6, 14.4, PI / 2, 4, 1.37, 2);
  P.sandbags(B, 30.2, 12.2, 0, [[-1.8, -1.1], [-1.3, 0], [1.3, 0], [1.8, -1.1]], 7); P.container(B, 41.0, 4.0, 0.03, { tint: COL.blue }); P.crate(B, 41.2, 0, -7.0, 1.2, 0.1); P.crate(B, 41.4, 1.2, -7.0, 0.9, 0.4); P.crate(B, 40.0, 0, -7.6, 0.9, -0.2, [0.75, 0.8, 0.6]); for (const [x, z, c] of [[21.6, -9.9, COL.red], [22.3, -10.2, COL.red], [21.9, -10.8, COL.blue]]) P.barrel(B, x, z, c); P.spool(B, 18.6, -24.0, 0.3); P.crate(B, 19.2, 0, -31.6, 1.1, 0.2); P.barrel(B, 19.3, -14.6, COL.olive); P.barrel(B, 19.0, -15.3, COL.olive); P.jersey(B, 24, -39.6, 0.1, 3, 1, true); P.jersey(B, 33.0, -39.2, -0.1, 3, 0.95, true); P.hesco(B, 42.9, -28, PI / 2, 3);
  // camouflage canopy over a supply dump
  B.at(33.5, 0, 26.5, 0.0, () => { const W = 9, L = 7, hgt = (u, v) => { const px = Math.abs(u * 2 - 1), pz = Math.abs(v * 2 - 1); return 3.25 - 0.55 * px * px * px - 0.35 * pz * pz + 0.35 * Math.max(0, 1 - Math.hypot(u - 0.3, v - 0.5) * 4) + 0.35 * Math.max(0, 1 - Math.hypot(u - 0.7, v - 0.5) * 4) - 0.12 * Math.sin(u * 14) * Math.sin(v * 11); };
    B.use('net', [0.20, 0.21, 0.11]).grid(28, 22, (u, v) => [(u - 0.5) * W * 1.12, hgt(u, v) - (Math.abs(u * 2 - 1) > 0.96 || Math.abs(v * 2 - 1) > 0.96 ? 0.5 : 0), -(v - 0.5) * L * 1.12], W, L); B.use('steel', 0x5c5a50); for (const [u, v] of [[0.06, 0.08], [0.94, 0.08], [0.06, 0.92], [0.94, 0.92], [0.3, 0.5], [0.7, 0.5]]) { const x = (u - 0.5) * W * 1.12, z = -(v - 0.5) * L * 1.12, h = hgt(u, v); B.cyl(x, h / 2, z, 0.035, h, 8); B.col(x, h / 2, z, 0.09, h, 0.09, 'metal'); if (u < 0.1 || u > 0.9) { B.use('grime:n', 0x55503c); B.rod(x, h, z, x + Math.sign(x) * 1.2, 0.02, z + Math.sign(z) * 0.7, 0.008, 4); B.use('steel', 0x5c5a50); } }
    B.col(0, 3.1, 0, W, 0.12, L, 'sand'); P.crate(B, -2.6, 0, 1.0, 1.2, 0.1); P.crate(B, -1.3, 0, 1.2, 1.0, -0.2, [0.75, 0.8, 0.6]); P.crate(B, -2.5, 1.2, 1.0, 0.9, 0.3, [0.75, 0.8, 0.6]); P.crate(B, 2.4, 0, -1.6, 1.2, 0.2); P.crate(B, 2.4, 0, -0.2, 1.0, 0, [0.75, 0.8, 0.6]); P.pallet(B, 0.5, 0, 2.2, 0.1); B.use('fabric', COL.sand); for (let i = 0; i < 6; i++) for (let r = 0; r < 3; r++) B.at(0, 0, 0, 0, () => 0); for (let i = 0; i < 5; i++) P.jerry(B, 1.0 + i * 0.24, 0, -1.9, 0); });
  P.jersey(B, 26.5, 35.6, 0.12, 3, 1); P.jersey(B, 30, 35.9, -0.05, 3, 0.95, true); P.barrel(B, 41.8, 33.6, COL.olive); P.barrel(B, 42.4, 34.1, COL.olive); P.spool(B, 40.6, 37.8, 0.8, 0.75); P.crate(B, 20.8, 0, 40.4, 1.2, 0.3);
  P.jersey(B, -24.0, 35.8, 0.1, 3, 1, true); P.crate(B, -34.8, 0, 37.0, 1.2, 0.3); P.crate(B, -36.1, 0, 37.3, 0.9, 0.1, [0.75, 0.8, 0.6]); P.jersey(B, -40.6, 33.4, 0.0, 3, 0.9);
  // overhead cables between masts and buildings
  B.use('grime:n', 0x0b0b0b); B.cable([-10.5, 8.6, 24.5], [-5.4, 7.0, -1.9], 1.5); B.cable([-10.5, 8.7, 24.5], [-15.0, 8.2, 6.0], 0.8); B.cable([18.4, 8.6, -8.6], [9, 7.6, -6], 0.9); B.cable([18.4, 8.6, -8.6], [21, 5.4, -13], 0.4);
  // ground-hugging cables and hoses
  const lay = (pts, r) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], r * 0.8, p[1]))); B.tube(c.getPoints(pts.length * 7).map(p => [p.x, p.y, p.z]), r, 5); }; B.use('grime:n', 0x101010); lay([[9.6, -18.8], [8.6, -17.0], [9.4, -15.6], [7.9, -14.3]], 0.025); lay([[9.8, -18.9], [8.0, -16.6], [8.4, -15.2], [7.7, -14.3]], 0.025); lay([[-10.2, 24.2], [-8.2, 20.4], [-7.4, 12.0], [-6.6, 4.0], [-5.9, -1.8]], 0.022); lay([[3.6, -23.2], [2.0, -19.0], [2.4, -14.4]], 0.02);
  // floor paint and stains
  for (const [x, z, r] of [[14.6, 27.5, 0.4], [24.6, 3, 2], [34.4, -3, 1], [-26, 14, 2.5], [20, -4, 0.8], [-24, -8, 3]]) P.floorDecal(B, 'oil', x, z, rr(1.4, 2.6), r); P.floorDecal(B, 'arrow', -26, 20, 1.2); P.floorDecal(B, 'arrow', -26, -22, 1.2); P.floorDecal(B, 'arrow', 16.6, 6.0, 1.2); P.floorDecal(B, 'keep', 31, -9.6, 4.2); for (let i = 0; i < 3; i++) P.floorDecal(B, 'hazard', 27 + i * 4, -10.9, 4); P.floorDecal(B, 'b1', 0.5, 1.6, 1.8);
  // litter: stones and scraps along the walls
  for (let i = 0; i < 260; i++) { const e = (rnd() * 4) | 0, a = rr(-44, 44), d = 45 - Math.pow(rnd(), 2) * 3.5 - 0.3, x = e === 0 ? a : e === 1 ? a : e === 2 ? d : -d, z = e === 0 ? d : e === 1 ? -d : a, s = rr(0.03, 0.12); B.use('concrete:n', [0.8, 0.74, 0.64]).box(x, s * 0.25, z, s * rr(0.8, 1.8), s, s * rr(0.8, 1.4), { b: s * 0.25, ry: rr(0, 6), rx: rr(-0.5, 0.5) }); }
}

// ---------------------------------------------------------------- ground maps
function groundMaps(phys, lamps) {
  const N = 1024, k = N / (HALF * 2), px = v => (v + HALF) * k, ch = () => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.setTransform(k, 0, 0, k, HALF * k, HALF * k); return g; };
  const soil = ch(), tyre = ch(); const rect = (g, x0, z0, x1, z1, v) => { g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x0, z0, x1 - x0, z1 - z0); };
  rect(soil, -48, -48, 48, 48, 200); rect(soil, -41, -41, 41, 41, 92); for (const r of [[-30.5, -48, -21.5, 34], [-30, 24, 30, 41], [-12, -3, 13.5, 30], [12, -44, 19.5, 41], [-30, -43, 42, -36], [19, -12, 44, 12], [21, -34, 41, -11], [-13, -17, 13, 1]]) rect(soil, ...r, 60); rect(soil, 21, -34, 41, -12, 0);
  for (let i = 0; i < 90; i++) { const x = rr(-46, 46), z = rr(-46, 46), r = rr(1, 4.5), g = soil.createRadialGradient(x, z, 0, x, z, r), v = rnd() < 0.42 ? 190 : 40; g.addColorStop(0, `rgba(${v},${v},${v},.55)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); soil.fillStyle = g; soil.fillRect(x - r, z - r, r * 2, r * 2); }
  const SL = [[20, -34.5, 42, -4], [-12, -16, 12, 0], [-8, 32, 8, 44], [24, 20, 42, 32]], slabD = (x, z) => { let d = -9; for (const r of SL) d = Math.max(d, Math.min(x - r[0], r[2] - x, z - r[1], r[3] - z)); return d; }; // metres inside the nearest slab edge
  const track = (pts, w = 1.95, a = 0.6) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], 0, p[1]))), q = c.getPoints(pts.length * 14); for (const s of [-1, 1]) { tyre.strokeStyle = `rgba(255,255,255,${a * rr(0.7, 1)})`; tyre.lineWidth = 0.3; tyre.lineCap = 'butt'; tyre.setLineDash([rr(3, 9), rr(0.1, 1.4), rr(1, 5), 0.3]); tyre.beginPath(); q.forEach((p, i) => { const b = q[Math.min(q.length - 1, i + 1)], o = q[Math.max(0, i - 1)], l = Math.hypot(b.x - o.x, b.z - o.z) || 1; tyre.lineTo(p.x - (b.z - o.z) / l * s * w / 2, p.z + (b.x - o.x) / l * s * w / 2); }); tyre.stroke(); } tyre.setLineDash([]); };
  track([[-25.5, -45], [-26, -20], [-25.6, 8], [-24, 24], [-14, 32], [4, 31.5], [16, 31], [20, 12], [24.6, 0]]); track([[-24.8, -45], [-25.4, -18], [-26.4, 6], [-25.5, 22], [-18, 33.5], [0, 34], [12, 32], [15.8, 24], [15.6, 0], [15.4, -24], [15, -38], [0, -40], [-24, -40]]); track([[31, -26], [31, -10], [29, 0], [22, 9], [16, 18], [14.6, 27]]); track([[34, -2], [33, -8], [24, -8], [16.2, -14], [16, -30]], 1.95, 0.5); track([[-26, 24], [-14, 26], [0, 25], [10, 24], [14.4, 22]], 1.95, 0.7); track([[3, 30], [2, 22], [-7, 14], [-6.4, 4]], 1.6, 0.35); track([[-36, 33], [-30, 30], [-24, 26]], 1.95, 0.6); track([[3.2, 43], [2.6, 36], [1.2, 30], [-1.6, 24], [-6, 17]], 1.95, 0.75); track([[-6.4, 42], [-5.6, 36], [-7.5, 31], [-13, 27]], 1.95, 0.55);
  const S = soil.getImageData(0, 0, N, N).data, T = tyre.getImageData(0, 0, N, N).data;
  // occlusion: blurred collider footprints
  const M = 1024, q = M / (HALF * 2), occ = new Float32Array(M * M), roof = new Float32Array(M * M);
  for (const b of phys.boxes) { const low = b.y - b.hy < 0.6; const h = b.y + b.hy; if (low && h < 0.4) continue; if (!low && b.y - b.hy > 8) continue; const wgt = low ? Math.min(1, 0.35 + h / 2) : 0, dst = low ? occ : roof, val = low ? wgt : Math.max(0.25, 1 - (b.y - b.hy) / 9) * Math.min(1, Math.min(b.hx, b.hz) / 1.2);
    for (let j = Math.max(0, Math.floor((b.z - b.ez + HALF) * q)); j <= Math.min(M - 1, (b.z + b.ez + HALF) * q); j++) for (let i = Math.max(0, Math.floor((b.x - b.ex + HALF) * q)); i <= Math.min(M - 1, (b.x + b.ex + HALF) * q); i++) { const dx = (i + 0.5) / q - HALF - b.x, dz = (j + 0.5) / q - HALF - b.z; if (Math.abs(b.c * dx - b.s * dz) <= b.hx && Math.abs(b.s * dx + b.c * dz) <= b.hz) { const c = j * M + i; if (val > dst[c]) dst[c] = val; } } }
  const blur = (src, r, n) => { let a = src.slice(), b = new Float32Array(M * M); const w = 1 / (2 * r + 1); for (let p = 0; p < n; p++) for (let dir = 0; dir < 2; dir++) { for (let j = 0; j < M; j++) { let s = 0; for (let i = -r; i <= r; i++) s += a[j * M + Math.max(0, Math.min(M - 1, i))]; for (let i = 0; i < M; i++) { b[i * M + j] = s * w; s += a[j * M + Math.min(M - 1, i + r + 1)] - a[j * M + Math.max(0, i - r)]; } } [a, b] = [b, a]; } return a; };
  const o1 = blur(occ, 2, 2), o2 = blur(occ, 8, 2), o3 = blur(roof, 6, 2), data = new Uint8Array(N * N * 4);
  const inRoom = (x, z) => { for (const r of ROOMS) if (Math.abs(x - r.x) < r.hx && Math.abs(z - r.z) < r.hz) return r.ao; return 1; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const s = (j * N + i) * 4, m = j * M + i, x = i / k - HALF, z = j / k - HALF; const e = Math.max(Math.abs(x), Math.abs(z)); let ao = (1 - 0.5 * o1[m]) * (1 - 0.5 * o2[m]); ao *= Math.min(1 - 0.62 * o3[m], 1); const rm = inRoom(x, z); if (rm < 1) ao = rm * Math.max(0.1, (1 - 0.8 * o1[m]) * (1 - 1.1 * o2[m])); data[s] = ao * 255; data[s + 1] = Math.min(255, S[s] + Math.max(0, e - 41) * 28); data[s + 2] = T[s]; data[s + 3] = Math.max(0, Math.min(255, 127.5 + slabD(x, z) * 85)); }
  const mask = new THREE.DataTexture(data, N, N); mask.generateMipmaps = true; mask.minFilter = THREE.LinearMipmapLinearFilter; mask.magFilter = THREE.LinearFilter; mask.anisotropy = 4; mask.needsUpdate = true;
  // baked pools of light with real occlusion, for lamps that have no realtime light
  const G = 512, lm = new Uint16Array(G * G * 4), acc = new Float32Array(G * G * 3), h = THREE.DataUtils.toHalfFloat, cell = HALF * 2 / G;
  for (const l of lamps) { const near = phys.boxes.filter(b => Math.abs(b.x - l.x) < l.r + b.ex && Math.abs(b.z - l.z) < l.r + b.ez && b.y - b.hy < l.y && !(Math.abs(l.x - b.x) < b.ex && Math.abs(l.z - b.z) < b.ez && Math.abs(l.y - b.y) < b.hy));
    for (let j = Math.max(0, Math.floor((l.z - l.r + HALF) / cell)); j < Math.min(G, (l.z + l.r + HALF) / cell); j++) for (let i = Math.max(0, Math.floor((l.x - l.r + HALF) / cell)); i < Math.min(G, (l.x + l.r + HALF) / cell); i++) { const x = (i + 0.5) * cell - HALF, z = (j + 0.5) * cell - HALF, dx = l.x - x, dz = l.z - z, d2 = dx * dx + dz * dz + l.y * l.y, d = Math.sqrt(d2), f = 1 - Math.sqrt(dx * dx + dz * dz) / l.r; if (f <= 0) continue; let hit = false;
      for (const b of near) { const ox = x - b.x, oz = z - b.z, ou = b.c * ox - b.s * oz, ov = b.s * ox + b.c * oz, oy = 0.02 - b.y, du = b.c * dx - b.s * dz, dv = b.s * dx + b.c * dz; let t0 = 0, t1 = 0.97; for (const [p, v, e] of [[ou, du, b.hx], [oy, l.y, b.hy], [ov, dv, b.hz]]) { if (Math.abs(v) < 1e-9) { if (Math.abs(p) > e) t1 = -1; continue; } let a = (-e - p) / v, c = (e - p) / v; if (a > c) { const t = a; a = c; c = t; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) break; } if (t0 <= t1) { hit = true; break; } }
      if (hit) continue; const e = l.k * l.y / d / d2 * f, s = (j * G + i) * 3; acc[s] += l.c[0] * e; acc[s + 1] += l.c[1] * e; acc[s + 2] += l.c[2] * e; } }
  for (let i = 0; i < G * G; i++) { lm[i * 4] = h(acc[i * 3] / 6); lm[i * 4 + 1] = h(acc[i * 3 + 1] / 6); lm[i * 4 + 2] = h(acc[i * 3 + 2] / 6); lm[i * 4 + 3] = h(1); }
  const light = new THREE.DataTexture(lm, G, G, THREE.RGBAFormat, THREE.HalfFloatType); light.minFilter = light.magFilter = THREE.LinearFilter; light.needsUpdate = true;
  return { mask, light };
}

// ---------------------------------------------------------------- assembly
export async function createWorld(ctx) {
  const { scene, renderer, physics, quality } = ctx, hi = quality.level === 'high', low = quality.level === 'low', t0 = performance.now(), marks = {}; const lap = n => { marks[n] = Math.round(performance.now() - t0); };
  patchFog(); scene.fog = new THREE.FogExp2(0x8a7a80, 0.0030);
  const T = createSurfaces(renderer, low ? 512 : 1024); lap('textures');
  const sky = createSky(T.noise); scene.add(sky.mesh);
  { // image-based light: the same sky without the disc
    const s = new THREE.Scene(), m = createSky(T.noise).mesh; m.material.uniforms.env.value = 1; m.layers.enable(0); s.add(m); const g = new THREE.PMREMGenerator(renderer); const rt = g.fromScene(s, 0, 0.1, 10); scene.environment = rt.texture; scene.environmentIntensity = 1.9; g.dispose(); m.material.dispose(); m.geometry.dispose(); }
  lap('sky');
  const decals = decalAtlas(), screens = screenAtlas(); lap('atlases');

  const tiles = { concrete: 3, plaster: 4, paint: 2.5, coat: 2.5, cont: 2.5, steel: 1.2, wood: 1.2, fabric: 0.8, sheet: 1.2, hesco: 1.07, grime: 1, gravel: 2.4 }; const B = new Builder(physics, tiles);
  perimeter(B); opsBuilding(B); hangar(B); yard(B); lap('geometry');
  B.bakeAO(ROOMS, ['emit', 'screen', 'wire']); lap('ao');

  const mk = (n, o) => worldMaterial(T[n], T.noise, o);
  const mats = {
    concrete: mk('concrete', { streak: 0.7 }), plaster: mk('plaster', { streak: 0.75, dirt: 0.7 }), paint: mk('paint', { streak: 0.35, dirt: 0.5, normal: 1.2 }), coat: mk('coat', { streak: 0.3, dirt: 0.75, normal: 1.2 }), cont: mk('cont', { streak: 0.25, dirt: 0.55, normal: 1.1, wear: true }), steel: mk('steel', { metalness: 0.75, streak: 0.3, dirt: 0.5 }), wood: mk('wood', { streak: 0.3 }), fabric: mk('fabric', { streak: 0.3, side: THREE.FrontSide }), sheet: mk('sheet', { metalness: 0.25, streak: 0.55, sheet: true }), hesco: mk('hesco', { streak: 0.4, dirt: 0.6 }), grime: mk('grime', { streak: 0.3, dirt: 0.6 }), gravel: mk('gravel', { streak: 0.2 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x0b0f12, roughness: 0.06, metalness: 0, envMapIntensity: 1.5 }), emit: new THREE.MeshBasicMaterial({ vertexColors: true }), screen: new THREE.MeshBasicMaterial({ map: screens, vertexColors: true }), wire: new THREE.MeshStandardMaterial({ color: 0xa2a4a6, metalness: 0.8, roughness: 0.42, side: THREE.DoubleSide }),
    decal: new THREE.MeshStandardMaterial({ map: decals, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.8 })
  };
  for (const n of ['emit', 'screen', 'decal']) mats[n].onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', n === 'decal' ? 'diffuseColor.rgb*=vColor.rgb*vColor.rgb*(.35+.65*vColor.a);' : `diffuseColor.rgb*=vColor.rgb*vColor.rgb*${n === 'emit' ? '16.' : '4.'};`); };
  for (const n in mats) if (mats[n].isMeshStandardMaterial) mats[n].shadowSide = THREE.DoubleSide;
  mats.net = camoNet(T); mats.net.shadowSide = THREE.DoubleSide;
  const root = new THREE.Group(); root.name = 'world'; scene.add(root); let tris = 0; const bufs = {};
  for (const name in B.bufs) { if (!B.bufs[name].n) continue; const [base, flag] = name.split(':'), g = B.geometry(name), m = new THREE.Mesh(g, mats[base]); m.name = name; m.matrixAutoUpdate = false; tris += g.index.count / 3; bufs[name] = g.index.count / 3 | 0; const flat = ['emit', 'screen', 'decal', 'wire', 'glass'].includes(base); m.castShadow = !flat && !flag; m.receiveShadow = base !== 'emit' && base !== 'screen'; if (!flag && base !== 'wire') m.layers.enable(1); if (base === 'decal') m.renderOrder = 2; root.add(m); }
  B.bufs = null; lap('meshes');

  // ---- lights
  const sun = new THREE.DirectionalLight(new THREE.Color(1, 0.60, 0.33), 6.2); sun.castShadow = true; sun.layers.enable(1); sun.target.position.set(0, 0, 0); sun.position.copy(SUN).multiplyScalar(110); scene.add(sun, sun.target);
  { // fit the shadow camera to the compound in light space; the box is wide and shallow because the sun is low
    const c = sun.shadow.camera; sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); const l = new THREE.Object3D(); l.position.copy(sun.position); const m = new THREE.Matrix4().lookAt(sun.position, sun.target.position, V(0, 1, 0)).setPosition(sun.position).invert(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const x of [-46, 46]) for (const z of [-46, 46]) for (const y of [0, 5]) { const p = V(x, y, z).applyMatrix4(m); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } const top = V(0, 17, -24).applyMatrix4(m).y;
    c.left = x0; c.right = x1; c.bottom = y0; c.top = Math.max(y1, top); c.near = Math.max(1, -z1 - 20); c.far = -z0 + 2; c.updateProjectionMatrix(); const s = quality.shadowSize || 2048; sun.shadow.mapSize.set(s, s / 2); sun.shadow.bias = quality.phone ? -0.0012 : -0.0006; sun.shadow.normalBias = quality.phone ? 0.07 : 0.035; sun.shadow.radius = 1.6; }
  const bounce = new THREE.HemisphereLight(0xa0b0d4, 0xc08a5c, 1.1); bounce.layers.enable(1); scene.add(bounce);
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  const pt = (x, y, z, col, i, d) => { const l = new THREE.PointLight(col, i, d, 2); l.position.set(x, y, z); l.layers.enable(1); scene.add(l); return l; };
  const neon = pt(-3.6, 1.95, -8.6, 0xdcebff, 42, 13); pt(31, 4.5, -22, 0xffd19a, 72, 22); if (!quality.phone) { pt(6, 2.0, -8, 0xffc98a, 24, 9); pt(-9.6, 8.0, 24.0, 0xffd9a8, 130, 24); pt(18.0, 8.0, -7.6, 0xffd9a8, 120, 22); const l = new THREE.SpotLight(0xffa860, 120, 14, 1.2, 0.9, 2); l.position.set(0.5, 2.6, -1.45); l.target.position.set(0.5, 0, -0.75); l.layers.enable(1); scene.add(l, l.target); }

  // ---- ground
  const W = [1, 0.62, 0.3], C = [1, 0.84, 0.62], lamps = [{ x: -8.3, y: 2.5, z: -1.5, c: W, k: 15, r: 9 }, { x: -9.5, y: 2.6, z: -7, c: W, k: 15, r: 9 }, { x: 5.2, y: 2.6, z: -14.5, c: W, k: 15, r: 9 }, { x: -29.6, y: 8, z: -27.8, c: C, k: 130, r: 22 }, { x: -29.75, y: 4.1, z: -44.6, c: W, k: 30, r: 12 }, { x: -21.25, y: 4.1, z: -44.6, c: W, k: 30, r: 12 }, ...[[28, -18], [34, -18], [28, -27], [34, -27]].map(([x, z]) => ({ x, y: 4.7, z, c: [1, 0.80, 0.54], k: 190, r: 5.6 }))];
  const maps = groundMaps(physics, lamps); lap('ground');
  const refl = createReflection(ctx, low ? 0 : hi ? 0.5 : 0.35), gm = groundMaterial(T, maps.mask, maps.light, refl.U, HALF);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2, 8, 8).rotateX(-PI / 2), gm); ground.receiveShadow = true; ground.name = 'ground'; ground.renderOrder = 1; if (!low) ground.onBeforeRender = refl.before; scene.add(ground);
  const om = worldMaterial(T.gravel, T.noise, { streak: 0, dirt: 0 }), og = new THREE.RingGeometry(46, 850, 48, 10).rotateX(-PI / 2); { const p = og.attributes.position, n = p.count, c = new Uint8Array(n * 4).fill(235); og.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); for (let i = 0; i < n; i++) og.attributes.uv.setXY(i, p.getX(i) / 2.4, p.getZ(i) / 2.4); } const outer = new THREE.Mesh(og, om); outer.position.y = -0.06; outer.layers.enable(1); outer.name = 'outer'; scene.add(outer);
  { // dusty light under the hangar lamps: four soft cones in one additive mesh
    const p = [], c = [], n = 24, top = 4.74, bot = 0.6; for (const [x, z] of [[28, -18], [34, -18], [28, -27], [34, -27]]) for (let i = 0; i < n; i++) { const q = [i, i + 1].map(k => [Math.cos(k / n * PI * 2), Math.sin(k / n * PI * 2)]), v = (k, y, r) => { p.push(x + q[k][0] * r, y, z + q[k][1] * r); c.push(q[k][0], y === top ? 1 : 0, q[k][1]); }; v(0, top, 0.24); v(1, top, 0.24); v(1, bot, 2.5); v(0, top, 0.24); v(1, bot, 2.5); v(0, bot, 2.5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(c, 3));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec3 q; varying vec3 vQ, vP; void main(){ vQ=q; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'varying vec3 vQ, vP; void main(){ vec3 d=cameraPosition-vP; float l=length(d), f=abs(dot(normalize(vec3(vQ.x,.0,vQ.z)),d/l)); float a=f*f*pow(vQ.y,1.9)*smoothstep(.4,2.5,l); gl_FragColor=vec4(vec3(1.,.78,.48)*a*.115,1.); }' })); m.name = 'cones'; m.renderOrder = 6; scene.add(m); }
  lap('total'); ctx.worldInfo = { bufs, marks, tris: Math.round(tris), colliders: physics.boxes.length, meshes: root.children.length };

  const g = (x, z) => V(x, 0, z), S = [[-26, -41.5], [-40.5, -41], [-13, -42], [12.5, -42.5], [22, -42], [42.5, -42], [42.6, -18], [43, 22], [-43, -15], [-43, 22], [39, 41], [-41, 41]].map(p => g(...p));
  const cover = [[-5, 32], [7, 30.4], [-13, 37.2], [13, 38.2], [-17.6, 31.6], [18.2, 29.5], [-3, 21], [7.4, 17], [-3.2, 9.6], [4.4, 6.5], [1.4, 14], [-9, 15], [-8.6, 6], [13.6, 7.8], [-20.6, 21.6], [-22.5, 14], [-31.0, 14], [-36, 21], [-39, 12.4], [-36, 2.5], [-31, 2], [-29, -11.5], [-36, -7.2], [-31, -21], [-35.8, -20], [-26.6, 27], [-24.6, 2.6], [-27.6, -13], [-17.6, -18.3], [-17.6, -22.8], [-14.4, -11.8], [-4.4, -22], [-3.4, -28.8], [7.6, -29.8], [9.6, -18.4], [13.2, -27], [16.6, -9.5], [22, 4], [27.4, 2.6], [31.8, -4], [24, 17.2], [30.2, 13.8], [37.0, 14.4], [38.6, 4], [28.4, 30.8], [28.6, 37.2], [-24, 37.2], [24, -38], [33, -40.8], [22.6, -16], [28.6, -28.8], [-1.4, -4.6], [5, -10.5], [24.5, -21.5], [36.5, -15.5], [31.5, -29.5], [-5.5, -4.5]].map(p => g(...p));
  let time = 0, tick = 0;
  return {
    playerSpawn: g(0, 38), playerYaw: 0, enemySpawns: S, coverPoints: cover, ammoCrates: [g(4.7, 34), g(-0.95, -3.0), g(23.2, -14.4)], sunDirection: SUN.clone(), sun, ground, reflection: refl, menuView: [6, 1.5, 22, 0.76, 0.05],
    update(dt) {
      time += dt; tick++; sky.uniforms.time.value = time; refl.invalidate(); if (quality.phone ? tick % 3 === 0 : !low || tick & 1) renderer.shadowMap.needsUpdate = true;
      const f = Math.sin(time * 1.7) * Math.sin(time * 0.61 + 2); neon.intensity = f > 0.93 ? 42 * (0.6 + 0.4 * Math.sin(time * 71)) : 42;
    }
  };
}
function camoNet(T) { // garnished netting: alpha-tested leaves over a mesh
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.strokeStyle = '#4a4a34'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, S); g.moveTo(0, i * 32); g.lineTo(S, i * 32); g.stroke(); }
  const cs = ['#8c8c5e', '#74764c', '#5c5f3c', '#8a7a52', '#494a30']; for (let i = 0; i < 620; i++) { const x = rnd() * S, y = rnd() * S, r = rr(8, 26); g.fillStyle = cs[(rnd() * 5) | 0]; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -30 || x + ox > S + 30 || y + oy < -30 || y + oy > S + 30) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(i); g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 0.5, r, r * 0.1); g.quadraticCurveTo(0, r * 0.35, -r, 0); g.fill(); g.restore(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.5, 0.5); t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95, vertexColors: false });
}
