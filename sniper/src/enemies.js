// Hostile soldiers: pool, perception, tactics, shooting, hit volumes. Models, materials and motion live in enemies-*.js.
import * as THREE from 'three';
import { createMaterial } from './enemies-tex.js';
import { buildSoldier, WEAPON, SCALE } from './enemies-model.js';
import { Rig, clamp, damp, lerp, wrap } from './enemies-rig.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a);
const TYPES = {
  rifleman: { hp: 100, walk: 1.75, run: 4.3, crouch: 1.3, dmg: 8, burst: [3, 5], gap: 0.105, rest: [1.0, 2.1], range: [11, 24], spread: 1, radius: 0.36, pitch: 1, turn: 6.5, torso: 0.185 },
  rusher: { hp: 80, walk: 2.6, run: 5.5, crouch: 1.6, dmg: 6, burst: [3, 5], gap: 0.075, rest: [0.5, 1.1], range: [4, 9], spread: 0.85, radius: 0.34, pitch: 1.2, turn: 9, torso: 0.175 },
  heavy: { hp: 430, walk: 1.35, run: 2.5, crouch: 1, dmg: 7, burst: [8, 14], gap: 0.095, rest: [1.5, 2.6], range: [9, 17], spread: 0.72, radius: 0.42, pitch: 0.82, turn: 3.6, torso: 0.24 }
};
const ROLES = {
  shield: { ...TYPES.rifleman, hp: 130, walk: 1.7, run: 2.9, turn: 3, range: [5, 9], burst: [3, 5], rest: [1.3, 2.2], spread: 0.8 },
  sniper: { ...TYPES.rifleman, hp: 70, turn: 7 }
};
const LOD = 10, MAX_RIGS = 28;
export async function createEnemies(ctx) {
  const { scene, physics, nav, fx, audio, player } = ctx, makeMat = createMaterial(ctx), geo = {};
  for (const t in TYPES) { geo[t] = [buildSoldier(t, true), buildSoldier(t, false)]; await new Promise(r => setTimeout(r, 0)); }
  const list = [], pool = [], reserved = new Map(), frame = { path: 0, cover: 0 }; let alive = 0, serial = 0, squadSeen = -99;
  const known = V(); // last place where any soldier saw the player
  const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), eye = V(), chest = V(), UP = V(0, 1, 0);
  function makeRig() { const rig = new Rig(), m = new THREE.SkinnedMesh(geo.rifleman[0], makeMat()); m.bindMode = 'detached'; m.bind(rig.skeleton, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(V(), 1.5); m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; m.visible = false; m.name = 'soldier'; scene.add(m); return { rig, mesh: m }; }
  for (let i = 0; i < 12; i++) pool.push(makeRig());
  // ballistic shields and the snipers' beams
  const shieldPool = Array.from({ length: 4 }, () => { const o = ctx.world.model ? ctx.world.model(B => { const c = [0.075, 0.08, 0.085]; B.use('coat', c); for (const [x, w, r] of [[0, 0.34, 0], [-0.245, 0.17, 0.3], [0.245, 0.17, -0.3]]) B.box(x, 0, x ? 0.026 : 0, w, 1.12, 0.022, { ry: r, b: 0.006 }); B.use('glass').box(0, 0.33, -0.016, 0.27, 0.11, 0.012, { b: 0.004 }); B.use('steel', 0x4a4c4c); for (const y of [0.4, 0.26]) B.box(0, y, -0.016, 0.31, 0.022, 0.02, { b: 0.004 }); B.use('paint', 0xb01c10).box(0, -0.12, -0.0145, 0.3, 0.09, 0.006, { b: 0 }); B.use('grime', 0x141414).box(0, 0, 0.05, 0.05, 0.3, 0.05, { b: 0.01 }); }) : new THREE.Group(); o.visible = false; o.rotation.order = 'YXZ'; o.traverse(m => { m.castShadow = m.isMesh; }); scene.add(o); return o; });
  const beamG = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), beams = [0, 1, 2].map(() => { const m = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.12, 0.05), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; });
  const disarm = e => { if (e.shield) { e.shield.visible = false; shieldPool.push(e.shield); e.shield = null; } if (e.beam) { e.beam.visible = false; beams.push(e.beam); e.beam = null; } };
  function carry(e, dt) { // the shield is held in front, and drops flat when its carrier falls
    const o = e.shield; if (!o) return; if (e.alive && !e.broken) { const c = Math.cos(e.yaw), s = Math.sin(e.yaw), j = e.rig.j.chest; o.position.set(j.x - s * 0.47 - c * 0.05, e.position.y + (e.rig.crouch > 0.5 ? 0.66 : 1.0) + Math.sin(ctx.time * 6 + e.id) * 0.008, j.z - c * 0.47 + s * 0.05); o.rotation.set(-0.05 + (e.jolt = Math.max(0, (e.jolt || 0) - dt * 4)) * 0.2, e.yaw, 0); return; }
    e.sv = (e.sv || 0) + 9 * dt; o.position.y = Math.max((e.floor ??= (physics.raycast(o.position, _a.set(0, -1, 0), 8)?.point.y ?? 0)) + 0.05, o.position.y - e.sv * dt); o.rotation.x = Math.max(-1.55, o.rotation.x - e.sv * dt * 1.2);
  }
  const free = e => { disarm(e); if (e.body) { e.body.mesh.visible = false; pool.push(e.body); e.body = null; } if (e.cover) { reserved.delete(e.cover); e.cover = null; } };
  function spawn(type, pos, { hp = 1, accuracy = 0.4, role = null } = {}) {
    if (role === 'shield' && !shieldPool.length || role === 'sniper' && !beams.length) role = null; if (role) type = 'rifleman'; const T = ROLES[role] || TYPES[type] || TYPES[type = 'rifleman'];
    if (!pool.length) { const old = list.findIndex(e => !e.alive); if (list.length >= MAX_RIGS && old >= 0) { free(list[old]); list.splice(old, 1); } else pool.push(makeRig()); }
    const body = pool.pop(), yaw = Math.atan2(-(player.position.x - pos.x), -(player.position.z - pos.z)), k = 0.86 + Math.random() * 0.26, h = Math.random() - 0.5;
    const e = { id: serial++, type, T, position: V(pos.x, pos.y || 0, pos.z), vel: V(), yaw, aimYaw: yaw, aimPitch: 0, look: yaw, hp: T.hp * hp, maxHp: T.hp * hp, accuracy: clamp(accuracy, 0, 1), alive: true, lastShot: -99, body, rig: body.rig,
      state: 'advance', t: 0, age: 0, path: null, pi: 0, goal: V(), wantPath: false, repath: 0, crouch: false, aiming: false, sprint: false, side: 0, alert: 1, see: false, seeT: 0, losT: Math.random() * 0.2, react: R(0.35, 0.7), clearShot: false,
      suppress: 0, hurt: 0, limp: 0, mark: null, stun: 0, mag: WEAPON[type].mag, reload: -1, token: false, burst: 0, shotT: 0, rest: R(0.2, 1), first: true, cover: null, peek: null, peeks: 0, hideT: 0, flank: 0, strafe: Math.random() < 0.5 ? -1 : 1, strafeT: 0, stuckT: 0, stuck: 0, best: 1e9, wp: V(), dead: 0, lift: 1, liftT: 0, unseen: 0, fallback: 0,
      knee: 0, kneeCd: 0, hits: 0, dying: null, spot: 'belly', place: [0, 0, 0].map(() => R(-1, 1)), plant: null, part: 'body', hitDir: V(0, 0, -1) };
    e.pose = { position: e.position, vel: e.vel, yaw, aimYaw: yaw, aimPitch: 0, aiming: false, crouch: false, sprint: false, reload: -1, look: yaw, side: 0, alert: 1, plant: (p, sp) => { if (p.distanceToSquared(player.position) < 420) audio.play('footstep', { position: p, volume: clamp(sp / 9, 0.12, 0.55) * (type === 'heavy' ? 1.35 : 1), pitch: type === 'heavy' ? 0.8 : R(0.92, 1.08) }); } };
    body.rig.reset(type, e.position, yaw); const u = body.mesh.material.userData.u; u.uFade.value = u.uWound.value = u.uLock.value = 0; for (const h of u.uHits.value) h.set(0, 0, 0, 0); u.uTint.value.setRGB(k * (1 + h * 0.08), k, k * (1 - h * 0.1)); body.mesh.castShadow = true; body.mesh.visible = true; body.mesh.geometry = geo[type][1];
    e.role = role; e.fixed = role === 'sniper'; e.charge = 0; if (role === 'shield') { e.shield = shieldPool.pop(); e.shield.visible = true; e.guard = 480; } if (role === 'sniper') { e.beam = beams.pop(); e.rest = R(1.5, 3); } if (u.uBand) u.uBand.value.setRGB(1, 0.05, 0.02); e.body.rig.pose(e.pose, 1 / 60); place(e); carry(e, 0); lift(e, 0); list.push(e); alive++; if (squadSeen < 0) known.copy(player.position); if (type === 'rusher') flank(e); else go(e, player.position); return e;
  }
  function place(e) { const m = e.body.mesh, j = e.rig.j; m.boundingSphere.center.copy(j.pelvis); m.boundingSphere.radius = 1.7; const d = _a.copy(ctx.camera.position).distanceTo(j.pelvis) * (ctx.camera.fov / 75), hi = m.geometry === geo[e.type][0]; if (hi ? d > LOD + 1.5 : d < LOD) m.geometry = geo[e.type][hi ? 1 : 0]; }

  // How much the distant figure is paled: fully before a background in the shade, barely before a sunlit one.
  const sun = ctx.world.sunDirection ? ctx.world.sunDirection.clone().normalize() : V(0, 1, 0);
  function lift(e, dt) {
    if (dt === 0 || (e.liftT -= dt) <= 0) {
      e.liftT = R(0.2, 0.35); const o = _a.copy(ctx.camera.position), d = _b.copy(e.rig.j.chest).sub(o), l = d.length(); d.divideScalar(l);
      if (l > 5) { const h = physics.raycast(o.addScaledVector(d, l + 0.4), d, 45); let k = 0.35; if (h) { const s = h.normal.dot(sun), lit = s > 0.12 && !physics.raycast(_c.copy(h.point).addScaledVector(h.normal, 0.05), sun, 60); k = lit ? (h.material === 'metal' ? 0.5 : 0.12) : 1; } e.lift = k; }
    }
    const u = e.body.mesh.material.userData.u.uLift; u.value = dt === 0 ? e.lift : damp(u.value, e.lift, 4, dt);
  }
  // ---- movement
  function go(e, p) { e.goal.set(p.x, 0, p.z); e.path = null; e.wantPath = true; e.best = 1e9; e.stuckT = 0; }
  const goalDist = e => Math.hypot(e.goal.x - e.position.x, e.goal.z - e.position.z);
  function follow(e, speed, dt) { // sets the wanted velocity in _d and returns true on arrival
    _d.set(0, 0, 0); e.repath -= dt;
    if (e.wantPath && frame.path < 1 && e.repath <= 0) { frame.path++; e.wantPath = false; e.repath = R(0.5, 0.9); e.path = nav.findPath(e.position, e.goal, e.way ||= 1 + (Math.random() * 3 | 0)); e.pi = 0; e.best = 1e9; if (!e.path.length) { e.path = null; e.fail = (e.fail || 0) + 1; if (e.fail > 3) { e.fail = 0; relocate(e); } } else e.fail = 0; }
    if (!e.path) return goalDist(e) < 0.4 && !e.wantPath;
    let w = e.path[e.pi]; while (w && Math.hypot(w.x - e.position.x, w.z - e.position.z) < (e.pi === e.path.length - 1 ? 0.3 : 0.55)) { e.pi++; e.best = 1e9; w = e.path[e.pi]; }
    if (!w) { e.path = null; return true; }
    const dx = w.x - e.position.x, dz = w.z - e.position.z, l = Math.hypot(dx, dz), s = e.pi === e.path.length - 1 ? Math.min(speed, 0.7 + l * 3) : speed; _d.set(dx / l * s, 0, dz / l * s);
    // progress check
    if (l < e.best - 0.12) { e.best = l; e.stuckT = 0; e.stuck = Math.max(0, e.stuck - dt); } else if ((e.stuckT += dt) > 0.8) {
      e.stuckT = 0; e.best = 1e9; e.stuck++; const a = Math.random() * 6.283; e.nudge = 0.4; e.nx = Math.cos(a); e.nz = Math.sin(a); e.wantPath = true; e.repath = 0.25;
      if (e.stuck > 2 && e.cover) { drop(e); think(e); } if (e.stuck > 5) relocate(e);
    }
    if (e.nudge > 0) { e.nudge -= dt; _d.set(e.nx * speed * 0.7, 0, e.nz * speed * 0.7); }
    return false;
  }
  function relocate(e) { // last resort, never in view
    e.stuck = 0; if (visible(e.position)) { e.unseen = 0; e.nudge = 0.6; return; }
    for (let i = 0; i < 12; i++) { const p = nav.randomFree(e.position.x, e.position.z, 4 + i * 2); if (!p || visible(p) || p.distanceToSquared(player.position) < 200) continue; e.position.copy(p); e.vel.set(0, 0, 0); e.rig.reset(e.type, e.position, e.yaw); drop(e); think(e); ctx.enemies && (stats.teleports++); return; }
  }
  const visible = p => physics.lineOfSight(player.eye, _e.set(p.x, p.y + 1.5, p.z)) || physics.lineOfSight(player.eye, _e.set(p.x, p.y + 0.4, p.z));
  function separate(e) {
    for (const o of list) if (o !== e && o.alive) { const dx = e.position.x - o.position.x, dz = e.position.z - o.position.z, d = Math.hypot(dx, dz), m = 1.15; if (d < m) { const k = (m - d) / m * 3.2 / Math.max(d, 0.05); _d.x += dx * k + dz * k * 0.25; _d.z += dz * k - dx * k * 0.25; } }
    const dx = e.position.x - player.position.x, dz = e.position.z - player.position.z, d = Math.hypot(dx, dz); if (d < 1.1) { const k = (1.1 - d) * 5 / Math.max(d, 0.05); _d.x += dx * k; _d.z += dz * k; }
  }

  // ---- tactics
  function drop(e) { if (e.cover) { reserved.delete(e.cover); e.cover = null; } e.peek = null; }
  function setState(e, s) { e.state = s; e.t = 0; e.peek = null; if (s !== 'cover' && s !== 'peek' && s !== 'toCover') drop(e); }
  const pressure = e => clamp((e.age - 24) / 60, 0, 1); // rises until everybody closes in
  function findCover(e, fall = false) {
    const pp = player.position, pr = pressure(e), lo = lerp(e.T.range[0], 6, pr), hi = lerp(e.T.range[1], 13, pr), my = e.position.distanceTo(pp); let best = null, bs = 1e9; frame.cover++;
    for (const c of ctx.world.coverPoints) {
      if (reserved.has(c) && reserved.get(c) !== e) continue; const d = Math.hypot(c.x - pp.x, c.z - pp.z), m = Math.hypot(c.x - e.position.x, c.z - e.position.z); if (d < 5 || m > (e.bad ? 11 : 34)) continue;
      let s = m * (fall ? 1.3 : 0.8) + (d < lo ? (lo - d) * 3 : d > hi ? (d - hi) * 1.7 : 0) + Math.random() * 5; if (!fall && d > my + 2) s += 9; if (c === e.lastCover) s += 14; if (s >= bs) continue;
      if (c.y > 1 !== pp.y > 2.2 && Math.random() < 0.8) continue; if (physics.lineOfSight(player.eye, _e.set(c.x, c.y + 0.75, c.z))) continue; best = c; bs = s;
    }
    return best;
  }
  function takeCover(e, c) { drop(e); e.cover = c; e.lastCover = c; reserved.set(c, e); setState(e, 'toCover'); go(e, c); e.goal.y = c.y; }
  function think(e) { // choose the next plan
    e.peeks = 0; const p = player.position, d = e.position.distanceTo(p), pr = pressure(e);
    if (e.type === 'rusher') { if (d > 15 && Math.random() < 0.7 - pr * 0.5) return flank(e); setState(e, 'rush'); return go(e, p); }
    if (e.type === 'heavy' || e.role === 'shield') { setState(e, 'advance'); return go(e, p); }
    if (pr >= 1 || Math.random() < pr * 0.5) { setState(e, 'rush'); return go(e, p); }
    if (Math.random() < 0.25 && d > 12) return flank(e);
    const c = frame.cover < 1 ? findCover(e) : null; if (c) return takeCover(e, c);
    setState(e, 'advance'); go(e, p);
  }
  function flank(e) {
    const p = player.position, a0 = Math.atan2(e.position.x - p.x, e.position.z - p.z), r = e.type === 'rusher' ? R(7, 12) : R(11, 17);
    for (let i = 0; i < 5; i++) { const a = a0 + e.strafe * R(0.9, 1.9), q = nav.randomFree(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, 3.5); if (q) { setState(e, 'flank'); go(e, q); return; } e.strafe *= -1; }
    setState(e, 'advance'); go(e, p);
  }
  function peekSpot(e) { // standing up, or a sidestep of up to 1.7 m that opens a line of fire
    const t = _b.set(player.position.x, player.position.y + 1.2, player.position.z), at = (x, z, h) => physics.lineOfSight(_e.set(x, e.position.y + h, z), t);
    if (at(e.cover.x, e.cover.z, 1.5)) return V(e.cover.x, 0, e.cover.z); const yaw = Math.atan2(t.x - e.cover.x, t.z - e.cover.z);
    for (const r of [0.8, 1.3, 1.8]) for (const s of [e.strafe, -e.strafe]) { const x = e.cover.x + Math.cos(yaw) * r * s, z = e.cover.z - Math.sin(yaw) * r * s; if (nav.isFree(x, z, e.position.y) && at(x, z, 1.45)) { const q = V(x, 0, z); q.step = r; q.s = s; return q; } }
    return null;
  }
  function brain(e, dt) {
    const T = e.T, p = player.position, d = Math.hypot(p.x - e.position.x, p.z - e.position.z), hot = e.see && e.seeT > e.react; e.t += dt; e.crouch = false; e.sprint = false; e.side = 0; let speed = 0, fire = false, still = false;
    if (e.fixed) { e.vel.x = e.vel.z = 0; e.vel.y -= 14 * dt; physics.move(e.position, e.vel, dt, T.radius, 1.75); e.stun = Math.max(0, e.stun - dt); return e.see && e.stun <= 0; }
    _d.set(0, 0, 0);
    switch (e.state) {
      case 'advance': {
        const near = lerp(T.range[1] * 0.75, e.type === 'heavy' ? 7 : 5, clamp(pressure(e) + (e.t > 14 ? 0.4 : 0), 0, 1)); fire = hot;
        if (hot && d < near) { still = true; if (e.type !== 'heavy' && !e.role && e.t > 2.5 && frame.cover < 1) think(e); }
        else { const run = !e.see && d > 16; speed = run ? T.run : hot && e.burst > 0 && e.type !== 'heavy' ? T.walk * 0.6 : T.walk; e.sprint = run; if (follow(e, speed, dt) || (e.t % 3 < dt && _a.set(p.x, 0, p.z).distanceTo(e.goal) > 4)) go(e, p); }
        if (e.type === 'rifleman' && !e.role && e.t > 3 && frame.cover < 1 && Math.random() < dt * 0.6) { const c = findCover(e); if (c) takeCover(e, c); }
        if (e.type === 'heavy' && hot && still && e.t > 11) { e.t = 0; e.age += 6; }
        break; }
      case 'toCover': {
        const dg = goalDist(e), run = dg > 2.2 && !(hot && d < 9); speed = run ? T.run : T.walk; e.sprint = run && dg > 3.5; fire = hot && !e.sprint;
        if (follow(e, speed, dt)) { setState(e, 'cover'); e.hideT = R(0.7, 1.9) + e.suppress; }
        else if (e.t > 14) think(e); break; }
      case 'cover': {
        e.crouch = true; still = true; const c = e.cover; if (!c) { think(e); break; }
        const off = Math.hypot(c.x - e.position.x, c.z - e.position.z); if (off > 0.35) { _d.set((c.x - e.position.x) / off, 0, (c.z - e.position.z) / off).multiplyScalar(Math.min(1.5, off * 3)); still = false; if (off > 3 || Math.abs(c.y - e.position.y) > 1) { takeCover(e, c); break; } }
        if (e.see && e.seeT > 0.5 && e.t > 0.5) { fire = hot; if (e.t > 2.5) { think(e); break; } } // outflanked
        if (e.mag < 8 && e.reload < 0) startReload(e);
        if (e.reload < 0 && e.t > e.hideT && !(e.suppress > 0.75 && e.t < e.hideT + 2)) {
          if (e.peeks >= 2 + (e.id % 2) || pressure(e) >= 1) { think(e); break; }
          const q = peekSpot(e); if (q) { setState(e, 'peek'); e.peek = q; e.peeks++; e.shots = 0; e.peekT = R(2.2, 3.8); e.rest = Math.max(e.rest, 0.25); } else if (e.t > e.hideT + 0.8) think(e);
        } break; }
      case 'peek': {
        const q = e.peek; if (!q) { think(e); break; } const dx = q.x - e.position.x, dz = q.z - e.position.z, off = Math.hypot(dx, dz); fire = hot; if (q.step) { const c = Math.cos(e.yaw), s = Math.sin(e.yaw); e.side = clamp((dx * c - dz * s) * 0.6 + q.s * -0.55 * 0, -1, 1); }
        if (off > 0.18) _d.set(dx / off, 0, dz / off).multiplyScalar(Math.min(1.9, off * 4)); else still = true;
        if (e.t > e.peekT && e.burst <= 0 || e.suppress > 0.85 || e.reload >= 0 || (e.shots > 4 && e.burst <= 0)) { e.state = 'cover'; e.t = 0; e.peek = null; e.hideT = R(1, 2.4) + e.suppress * 1.2; }
        else if (e.t > 1.4 && !e.see) { think(e); } break; }
      case 'flank': {
        speed = T.run; const close = hot && d < (e.type === 'rusher' ? 10 : 14); e.sprint = !close; if (close) { speed = T.walk; fire = true; }
        if (follow(e, speed, dt) || e.t > 13 || (close && e.t > 2)) { e.type === 'rusher' ? (setState(e, 'rush'), go(e, p)) : think(e); } break; }
      case 'rush': {
        const stop = e.type === 'rusher' ? 5 + e.id % 3 : 7.5 + (e.id % 5) * 1.4; fire = hot && d < 26;
        if (hot && d < stop + 3) { // circle at close range
          e.strafeT -= dt; if (e.strafeT <= 0) { e.strafeT = R(0.7, 1.7); if (Math.random() < 0.55) e.strafe *= -1; } const nx = (e.position.x - p.x) / d, nz = (e.position.z - p.z) / d, k = clamp((stop - d) * 0.8, -1, 1), s = T.walk; _d.set((nz * e.strafe + nx * k) * s, 0, (-nx * e.strafe + nz * k) * s);
          if (!nav.isFree(e.position.x + _d.x * 0.4, e.position.z + _d.z * 0.4)) { e.strafe *= -1; _d.multiplyScalar(0.2); } if (e.type !== 'rusher' && e.t > 9 && pressure(e) < 1) think(e);
        } else { const run = !e.see || d > 14; speed = run ? T.run : T.walk * 1.25; e.sprint = run; if (follow(e, speed, dt) || (e.repath <= 0 && Math.hypot(p.x - e.goal.x, p.z - e.goal.z) > 2.5)) { e.goal.set(p.x, 0, p.z); e.wantPath = true; } }
        break; }
    }
    if (e.knee > 0) { e.knee -= dt; e.crouch = still = true; e.sprint = fire = false; _d.set(0, 0, 0); if (e.knee <= 0 && e.type === 'rifleman' && !e.role && e.state !== 'cover' && frame.cover < 2) { const c = findCover(e, true); if (c) takeCover(e, c); } }
    if (e.bad && e.state === 'toCover') { e.sprint = false; if (ctx.time < e.badT) fire = false; else if (hot && d < 9) { speed = 0; _d.multiplyScalar(-0.3); if (e.t > 4) { drop(e); e.bad = false; setState(e, 'advance'); go(e, p); } } }
    if (e.stun > 0) { e.stun -= dt; _d.multiplyScalar(0.25); fire = false; }
    if (e.reload >= 0) { fire = false; e.sprint = false; if (e.state !== 'cover' && Math.hypot(_d.x, _d.z) > e.T.walk) _d.multiplyScalar(e.T.walk / Math.hypot(_d.x, _d.z)); if (still) e.crouch = true; }
    const lo = e.type === 'heavy' ? 6 : 5; if (e.type !== 'rusher' && e.role !== 'shield' && d < lo && e.see && e.state !== 'cover' && e.state !== 'peek') { // too close: back off, circling if the way back is blocked
      const nx = (e.position.x - p.x) / Math.max(d, 0.05), nz = (e.position.z - p.z) / Math.max(d, 0.05), k = clamp((lo - d) * 1.2, 0.25, 1), s = T.walk; _d.set((nx * k + nz * e.strafe * 0.35) * s, 0, (nz * k - nx * e.strafe * 0.35) * s); e.sprint = false; still = false;
      if (!nav.isFree(e.position.x + _d.x * 0.5, e.position.z + _d.z * 0.5)) { e.strafe *= -1; _d.set(nz * e.strafe * s, 0, -nx * e.strafe * s); } }
    separate(e); const cr = e.rig.crouch, mx = lerp(6, T.crouch, cr), l = Math.hypot(_d.x, _d.z); if (l > mx) _d.multiplyScalar(mx / l);
    // walking backwards or sideways is slower
    if (e.limp) { _d.multiplyScalar(1 - 0.42 * e.limp); e.rig.limp = damp(e.rig.limp, e.limp, 5, dt); if (e.limp > 0.6) e.sprint = false; } const a = 1 - Math.exp(-(e.rig.run > 0.5 ? 5 : 8) * dt); e.vel.x += (_d.x - e.vel.x) * a; e.vel.z += (_d.z - e.vel.z) * a; e.vel.y -= 14 * dt;
    physics.move(e.position, e.vel, dt, T.radius, e.crouch ? 1.15 : 1.75); e.position.x = clamp(e.position.x, -46, 46); e.position.z = clamp(e.position.z, -46, 46);
    return fire;
  }
  function sense(e, dt) {
    e.losT -= dt; if (e.losT <= 0) {
      e.losT = R(0.12, 0.2); eye.copy(e.rig.j.headC); const dx = player.eye.x - eye.x, dz = player.eye.z - eye.z, d = Math.hypot(dx, dz), front = Math.cos(wrap(Math.atan2(-dx, -dz) - e.yaw));
      const can = (front > 0.1 || d < 6 || e.see) && d < 85, s = can && (physics.lineOfSight(eye, player.eye) || physics.lineOfSight(eye, _e.set(player.position.x, player.position.y + 0.9, player.position.z)));
      if (s && !e.see) { e.seeT = 0; e.first = true; e.react = R(0.35, 0.7) * (e.lastSeen > ctx.time - 3 ? 0.75 : 1); } e.see = s; if (s) { known.copy(player.position); squadSeen = e.lastSeen = ctx.time; }
    }
    if (e.see) e.seeT += dt; else e.seeT = 0; e.suppress = Math.max(0, e.suppress - dt * 0.42); e.hurt = Math.max(0, e.hurt - dt); e.kneeCd -= dt;
  }

  // ---- shooting
  let tokens = 0; const release = e => { if (e.token) { e.token = false; tokens--; } };
  function startReload(e) { e.reload = 0; e.burst = 0; release(e); audio.play('reloadOut', { position: e.position, volume: 0.35 }); }
  const muzzleOut = o => { audio.play('enemyRifle', o); };
  function snipe(e, dt, fire) { // a beam follows the player, stops moving for the last third of a second, then the round comes down it
    const b = e.beam, j = e.rig.j; e.rest -= dt; if (!e.see || e.stun > 0 || e.rest > 0 || !player.alive || e.rig.aim < 0.8) { b.visible = false; e.charge = Math.max(0, e.charge - dt * 2); return; }
    if (!e.charge) { audio.play('beep', { position: j.muzzle.clone(), volume: 1, pitch: 0.7 }); ctx.events.emit('sniperAim', { from: j.muzzle.clone() }); e.at = V(); } e.charge += dt; const lock = e.charge > 1.45; if (!lock) e.at.set(player.position.x, player.position.y + (player.eye.y - player.position.y) * 0.78, player.position.z);
    _a.subVectors(e.at, j.muzzle).normalize(); const w = physics.raycast(j.muzzle, _a, 140), l = w ? w.distance : 140; b.visible = true; b.position.copy(j.muzzle); _b.copy(j.muzzle).add(_a); b.lookAt(_b); const k = lock ? 0.045 : 0.02; b.scale.set(k, k, l); b.material.opacity = lock ? 1 : 0.7 + 0.25 * Math.sin(ctx.time * 20); fx.sky?.(j.muzzle, lock ? 2.2 : 0.7 + e.charge * 0.7, 5, 0.5, 0.3, 0.03);
    if (e.charge < 1.8) return; e.charge = 0; e.rest = R(2.6, 4); b.visible = false; e.lastShot = ctx.time; audio.play('sniper', { position: j.muzzle.clone(), volume: 1 }); fx.muzzleFlash(j.muzzle, _a, 1.6); e.rig.recoil(1.6); _c.copy(j.muzzle).addScaledVector(_a, l); fx.tracer(j.muzzle, _c, 0xff5030); if (w) fx.impact(w.point, w.normal, w.material);
    _d.set(player.position.x, (player.position.y + player.eye.y) / 2, player.position.z).sub(j.muzzle); const t = _d.dot(_a), hy = Math.abs(_d.y - _a.y * t), hx = Math.hypot(_d.x - _a.x * t, _d.z - _a.z * t); if (t > 0 && t < l + 0.4 && hx < 0.42 && hy < (player.eye.y - player.position.y) / 2 + 0.25) player.damage(38, e.position, 'sniper', 'a sniper'); else audio.play('whizz', { position: player.eye.clone(), volume: 1 });
  }
  function shoot(e, dt, fire) {
    if (e.role === 'sniper') return snipe(e, dt, fire);
    if (e.reload >= 0) { const was = e.reload; e.reload += dt / (e.type === 'heavy' ? 4.2 : 2.5); if (was < 0.66 && e.reload >= 0.66) audio.play('reloadIn', { position: e.position, volume: 0.35 }); if (e.reload >= 1) { e.reload = -1; e.mag = WEAPON[e.type].mag; } return; }
    if (e.mag <= 0) return startReload(e);
    e.rest -= dt; e.shotT -= dt; const j = e.rig.j, ready = fire && e.rig.aim > 0.82 && player.alive;
    if (e.burst > 0) { if (!ready) { if (e.shotT < -0.45) { e.burst = 0; release(e); e.rest = R(0.4, 0.9); } return; } } else { if (!ready || e.rest > 0) { release(e); return; } if (!e.token) { if (tokens >= (ctx.game.shooters || 3)) { e.rest = R(0.12, 0.35); return; } e.token = true; tokens++; } e.mark = null; if (ctx.squad?.list.length && Math.random() < 0.38) { const l = ctx.squad.list.filter(s => s.alive && s.position.distanceTo(e.position) < 40 && Math.abs(wrap(Math.atan2(-(s.position.x - e.position.x), -(s.position.z - e.position.z)) - e.yaw)) < 1.1 && physics.lineOfSight(e.rig.j.headC, s.rig.j.chest)); if (l.length) e.mark = l[Math.random() * l.length | 0]; } e.burst = Math.round(R(...e.T.burst)); if (e.suppress > 0.4) e.burst = Math.max(2, e.burst - 2); if (e.bad) e.burst = 2; e.n = 0; e.shotT = 0; }
    if (e.shotT > 0) return;
    // the barrel has to point roughly at the player
    chest.set(player.position.x, player.position.y + (player.eye.y - player.position.y) * 0.72, player.position.z); const mk = e.mark?.alive ? e.mark : null; if (mk) chest.copy(mk.rig.j.chest); _a.subVectors(chest, j.muzzle); const d = _a.length(); _a.divideScalar(d); _b.set(0, 0, -1).applyQuaternion(e.rig.q.gun); if (_a.dot(_b) < 0.965 && d > 2) return;
    e.shotT += e.T.gap * R(0.92, 1.1); if (e.shotT < 0) e.shotT = e.T.gap; e.burst--; e.mag--; e.n++; e.shots = (e.shots || 0) + 1; e.lastShot = ctx.time;
    let p = (0.16 + 0.5 * e.accuracy) * e.T.spread * clamp(1.25 - d / 42, 0.22, 1.1) / (1 + player.speed * 0.13); if (e.first || e.n === 1) p *= e.first ? 0.12 : 0.45; if (player.crouching) p *= 0.82; if (player.sliding) p *= 0.5; if (Math.hypot(e.vel.x, e.vel.z) > 1.2) p *= 0.62; p *= 1 - 0.65 * e.suppress; if (e.bad) p *= 0.6; if (e.n > 5) p *= 0.85; e.first = false;
    const block = physics.raycast(j.muzzle, _a, d - 0.25), hit = !block && Math.random() < p;
    if (hit && mk) { fx.tracer(j.muzzle, chest); fx.hitPuff(chest.clone(), _a.clone()); ctx.squad.damage(mk, e.T.dmg * R(0.7, 1.1), e.position); }
    else if (hit) { _c.copy(chest).addScaledVector(UP, R(-0.15, 0.2)); player.damage(e.T.dmg * R(0.85, 1.15), e.position, 'bullet', 'a ' + (e.role === 'shield' ? 'shield carrier' : e.type)); e.struck = ctx.time; fx.tracer(j.muzzle, _c); stats.hits++; }
    else {
      // miss: an offset around the player, wider with distance, then on to whatever is behind
      const r = R(0.32, 0.65 + d * 0.028) * (1 + e.suppress), an = R(0, 6.283); _c.crossVectors(_a, UP).normalize(); _b.crossVectors(_c, _a); _e.copy(mk ? chest : player.eye).addScaledVector(_c, Math.cos(an) * r).addScaledVector(_b, Math.sin(an) * r * 0.7 + (Math.sin(an) < 0 ? -0.1 : 0.05)).sub(j.muzzle).normalize();
      const h = physics.raycast(j.muzzle, _e, 140); if (h) { _c.copy(h.point); fx.impact(h.point, h.normal, h.material); } else _c.copy(j.muzzle).addScaledVector(_e, 110);
      fx.tracer(j.muzzle, _c); if ((!h || h.distance > d - 1) && r < 1.15 && Math.random() < 0.55) audio.play('whizz', { position: _b.copy(j.muzzle).addScaledVector(_e, d).clone(), volume: 0.7, pitch: R(0.9, 1.15) });
    }
    stats.shots++; _b.set(0, 0, -1).applyQuaternion(e.rig.q.gun); fx.muzzleFlash(j.muzzle, _b, e.type === 'heavy' ? 1.25 : e.type === 'rusher' ? 0.8 : 1); muzzleOut({ position: j.muzzle, volume: 1, pitch: e.T.pitch * R(0.97, 1.03) });
    if (player.position.distanceToSquared(e.position) < 500) { _a.copy(WEAPON[e.type].eject).multiplyScalar(SCALE[e.type]).applyQuaternion(e.rig.q.gun).add(j.gun); _c.set(R(1.6, 2.6), R(1, 1.9), R(0, 0.7)).applyQuaternion(e.rig.q.gun); fx.shell(_a, _c); }
    e.rig.recoil(e.type === 'heavy' ? 1 : e.type === 'rusher' ? 0.75 : 1.15); if (e.burst <= 0) { release(e); e.mark = null; e.rest = R(...e.T.rest) * (1.25 - 0.4 * e.accuracy) + e.suppress; }
  }

  // ---- hits
  const ro = V(), ba = V(), oa = V();
  function capsule(o, d, a, b, r, max) { // distance along the ray, or -1
    ba.subVectors(b, a); oa.subVectors(o, a); const bb = ba.dot(ba), bd = ba.dot(d), bo = ba.dot(oa), dO = d.dot(oa), oo = oa.dot(oa), A = bb - bd * bd; let B2 = bb * dO - bo * bd, C = bb * oo - bo * bo - r * r * bb;
    if (A > 1e-7) { const h = B2 * B2 - A * C; if (h < 0) return -1; const t = (-B2 - Math.sqrt(h)) / A, y = bo + t * bd; if (y > 0 && y < bb) return t > 0 && t < max ? t : -1; oa.subVectors(o, y <= 0 ? a : b); } else oa.subVectors(o, bd > 0 ? a : b);
    const b3 = d.dot(oa), h = b3 * b3 - oa.dot(oa) + r * r; if (h < 0) return -1; const t = -b3 - Math.sqrt(h); return t > 0 && t < max ? t : -1;
  }
  const CAPS = [['shL', 'elL', 0.075], ['shR', 'elR', 0.075], ['elL', 'wrL', 0.06], ['elR', 'wrR', 0.06], ['hipL', 'knL', 0.1], ['hipR', 'knR', 0.1], ['knL', 'anL', 0.078], ['knR', 'anR', 0.078], ['anL', 'baL', 0.055], ['anR', 'baR', 0.055]];
  function raycast(origin, dir, maxDist = 200) {
    let best = maxDist, who = null, part = '', A = null, B3 = null;
    for (const e of list) {
      if (!e.alive) continue; const j = e.rig.j; ro.subVectors(j.pelvis, origin); const t = ro.dot(dir); if (t < -1.5 || t > best + 1.5 || ro.lengthSq() - t * t > 2) continue;
      if (e.shield && !e.broken) { const s = Math.sin(e.yaw), c = Math.cos(e.yaw), q = e.shield.position, dn = -dir.x * s - dir.z * c; if (dn < -0.12) { const h = ((q.x - origin.x) * -s + (q.z - origin.z) * -c) / dn; if (h > 0 && h < best) { const px = origin.x + dir.x * h - q.x, py = origin.y + dir.y * h - q.y, pz = origin.z + dir.z * h - q.z; if (Math.abs(px * c - pz * s) < 0.35 && Math.abs(py) < 0.57) { best = h; who = e; part = 'shield'; } } } }
      const test = (a, b, r, p) => { const h = capsule(origin, dir, a, b, r, best); if (h >= 0) { best = h; who = e; part = p; A = a; B3 = b; } }, S = SCALE[e.type], w = (e.type === 'heavy' ? 1.15 : 1) * S, tr = e.T.torso * S;
      test(j.headC, j.head, 0.125 * w, 'head'); test(j.pelvis, j.chest, tr, 'body'); _a.lerpVectors(j.shL, j.shR, 0.5); test(j.chest, _a.lerp(j.chest, 0.25).clone(), tr, 'body');
      const torso = who === e && part === 'body' ? best : Infinity; for (const c of CAPS) test(j[c[0]], j[c[1]], c[2] * w, 'limb');
      if (who === e && part === 'limb' && torso - best < 0.45) part = 'body'; // the arms are held in front of the chest: the round carries on into it
    }
    if (!who) return null; const point = V().copy(dir).multiplyScalar(best).add(origin); if (part === 'shield') return { enemy: who, part, point, normal: V(-Math.sin(who.yaw), 0, -Math.cos(who.yaw)), distance: best }; ba.subVectors(B3, A); const u = clamp(oa.subVectors(point, A).dot(ba) / (ba.lengthSq() || 1), 0, 1), normal = V().copy(A).addScaledVector(ba, u).sub(point).negate().normalize();
    return { enemy: who, part, point, normal, distance: best };
  }
  function damage(e, amount, info = {}) {
    if (!e || !e.alive) return false; const part = info.part || 'body', dir = info.dir ? _c.copy(info.dir).normalize() : _c.subVectors(e.position, player.position).setY(0).normalize();
    if (part === 'shield') { e.guard -= amount * (amount < 60 ? 0.75 : 1); e.jolt = 1; e.knocks = (e.knocks || 0) + 1; if (e.knocks % 11 === 0) e.stun = Math.max(e.stun, 1.1); // steady fire staggers the carrier
      e.lastSeen = ctx.time; audio.play('impactMetal', { position: e.position.clone(), volume: 1 }); if (amount > 110) e.stun = Math.max(e.stun, 0.9); if (e.guard <= 0) { e.broken = true; e.stun = 1.4; fx.sparks?.(e.shield.position, 24, 8); audio.play('droneHit', { position: e.position.clone(), volume: 1, pitch: 0.6 }); } return false; }
    if (info.point) { fx.hitPuff(info.point, dir); mark(e, info.point, part); } e.hp -= amount; e.boom = !!info.blast; e.part = part; e.hitDir.copy(dir); const k = clamp(amount / 26, 0.35, 2.2) * (e.type === 'heavy' ? 0.45 : 1); e.rig.flinch(dir, k * 3.4, e.yaw, part === 'head');
    if (e.hp <= 0) { e.body.mesh.material.userData.u.uWound.value = 0.8; kill(e, dir, info.force ?? clamp(amount / 22, 0.8, 3), part, info.by); return true; }
    { const w = clamp(1 - e.hp / e.maxHp, 0, 1); e.body.mesh.material.userData.u.uWound.value = 0.25 + 0.75 * w; if (w > 0.4 || part === 'limb' && w > 0.2) e.limp = Math.max(e.limp, clamp(w * 1.15, 0.4, e.type === 'heavy' ? 0.55 : 1)); }
    e.suppress = Math.min(1, e.suppress + (e.type === 'heavy' ? 0.15 : 0.4)); e.stun = Math.max(e.stun, e.type === 'heavy' ? 0.05 : part === 'limb' ? 0.42 : amount > 60 ? 0.7 : 0.26); e.lastSeen = ctx.time; // turns towards the shooter
    // what the hit does to them: knocked back a step, down on a knee, a hand on the wound
    if (e.type !== 'heavy' && !e.fixed) { const s = clamp(amount / 26, 0.4, 1.5); e.vel.x += dir.x * s; e.vel.z += dir.z * s; }
    { const w = 1 - e.hp / e.maxHp, leg = part === 'limb' && e.spot === 'leg'; e.bad = w > 0.5 && e.type !== 'heavy'; e.badT = ctx.time + 1.5; if (e.kneeCd <= 0 && !e.fixed && e.role !== 'shield' && Math.random() < (e.type === 'heavy' ? (w > 0.45 ? 0.3 : 0) : leg ? 0.85 : amount > 45 ? 0.7 : w > 0.3 ? 0.4 : 0.1)) { e.knee = e.type === 'heavy' ? 1.1 : R(1, 1.8); e.kneeCd = e.type === 'heavy' ? 9 : 5; e.burst = 0; release(e); if (e.state === 'peek') { e.state = 'cover'; e.t = 0; e.peek = null; e.hideT = R(1.8, 3); } audio.play('footstep', { position: e.position.clone(), volume: 1, pitch: 0.55 }); } }
    if (e.type === 'rifleman' && !e.role && e.fallback < 2 && e.state !== 'cover' && e.state !== 'toCover' && e.hp < e.maxHp * 0.65 && pressure(e) < 1 && frame.cover < 2) { const c = findCover(e, true); if (c) { e.fallback++; takeCover(e, c); } }
    else if (e.state === 'peek' && Math.random() < 0.6) { e.state = 'cover'; e.t = 0; e.peek = null; e.hideT = R(1.2, 2.6); }
    return false;
  }
  // where the round struck, in the figure's own rest pose, so that the mark sits there on the cloth
  function mark(e, point, part) {
    const r = e.rig, j = r.j; let n = 'chest', bd = 1e9; const seg = (k, a, b) => { ba.subVectors(b, a); const u = clamp(oa.subVectors(point, a).dot(ba) / (ba.lengthSq() || 1), 0, 1), d = oa.addScaledVector(ba, -u).lengthSq(); if (d < bd) { bd = d; n = k; } };
    if (part === 'head') { e.spot = 'belly'; return; } if (part === 'limb') for (const s of ['L', 'R']) { seg('ua' + s, j['sh' + s], j['el' + s]); seg('fa' + s, j['el' + s], j['wr' + s]); seg('th' + s, j['hip' + s], j['kn' + s]); seg('sh' + s, j['kn' + s], j['an' + s]); } else { seg('chest', j.chest, j.neck); seg('spine', j.spine, j.chest); seg('pelvis', j.pelvis, j.spine); }
    e.spot = n[0] === 't' || n.startsWith('sh') ? 'leg' : n[0] === 'u' || n[0] === 'f' || n === 'chest' ? 'arm' : 'belly'; const u = e.body.mesh.material.userData.u.uHits; r.rest3(n, point, _a); u.value[e.hits++ % 4].set(_a.x, _a.y, _a.z, part === 'limb' ? 0.075 : 0.095);
  }
  // how they go down: at once, after a few last steps, on the knees first, or down a wall behind them
  function fall(e, dir, power, part) {
    const p = e.position, l = Math.hypot(dir.x, dir.z), go = (d, k, o) => e.rig.die({ ...o, position: p, vel: e.vel, yaw: e.yaw }, d, k, part, physics); e.fallT = 0.5; if (part === 'head' || e.boom || l < 0.3) return go(dir, power); const hard = power > 3.2; if (hard) power = R(1.7, 3.1); // only an explosion throws a body like one
    const x = dir.x / l, z = dir.z / l, w = physics.raycast(_e.set(p.x, p.y + 1.15, p.z), _b.set(x, 0, z), 1.15), dice = Math.random();
    if (w && Math.abs(w.normal.y) < 0.3 && x * Math.sin(e.yaw) + z * Math.cos(e.yaw) > 0.35 && physics.raycast(_e.set(p.x, p.y + 0.35, p.z), _b, 1.3) && dice < 0.8) { e.dying = { kind: 'wall', t: 0, T: 9, dir, side: Math.random() < 0.5 ? -1 : 1, wall: { x: w.point.x, z: w.point.z, nx: w.normal.x, nz: w.normal.z } }; return; }
    const sp = Math.hypot(e.vel.x, e.vel.z); if (sp > 3 || hard) return go(dir, power);
    const k = e.type === 'heavy' ? 0.42 : part === 'limb' || e.knee > 0 ? 0.36 : 0.15; if (dice < k) e.dying = { kind: 'knees', t: 0, T: R(0.45, 0.72) }; else if (dice < k + 0.27) { e.dying = { kind: 'steps', t: 0, T: R(0.4, 0.65) }; e.vel.x = x * 2.1; e.vel.z = z * 2.1; } else return go(dir, power); e.dying.dir = dir; e.dying.side = Math.random() < 0.5 ? -1 : 1;
  }
  function dying(e, dt) {
    const D = e.dying, o = e.pose, s = D.kind === 'steps', W = D.wall; D.t += dt; if (W && D.t > 3.4) return; if (W) { const g = (e.position.x - W.x) * W.nx + (e.position.z - W.z) * W.nz - 0.4, v = clamp(-g * 9, -2.4, 2.4); e.vel.x = W.nx * v; e.vel.z = W.nz * v; e.yaw += clamp(wrap(Math.atan2(-W.nx, -W.nz) - e.yaw), -5 * dt, 5 * dt); } const k = Math.exp(-(s ? 1.2 : 9) * dt); e.vel.x *= k; e.vel.z *= k; e.vel.y -= 14 * dt; physics.move(e.position, e.vel, dt, e.T.radius, 1.2);
    o.aiming = o.sprint = o.crouch = false; o.reload = -1; o.aimPitch = 0; o.side = 0; o.clutch = true; o.spot = e.spot; o.hunch = s ? 0.75 : 0.45 + D.t * 0.7; o.kneel = s || W ? 0 : 1; o.sit = !!W && D.t > 0.12; if (W) { const u = clamp((D.t - 0.7) / 0.9, 0, 1), v = u * u * (3 - 2 * u); o.hunch = 0.12 + 0.68 * v; o.lay = v; o.legL = D.side > 0 ? 0.33 : 0.02; o.legR = D.side > 0 ? 0.12 : 0.32; o.side = D.side * 0.7 * v; o.clutch = D.t < 1.6; } o.yaw = e.yaw; o.aimYaw = o.look = e.yaw + (s ? 0 : D.side * 0.12); e.rig.pose(o, dt); if (D.t < D.T) return; o.kneel = 0;
    e.dying = null; e.fallT = 0.45; if (s) return e.rig.die(e, D.dir, 1.1, e.part, physics); const a = e.yaw + D.side * R(0.2, 1.5); e.rig.die({ position: e.position, vel: e.vel, yaw: e.yaw, fall: 'soft' }, _c.set(-Math.sin(a), 0, -Math.cos(a)), 1, 'body', physics);
  }
  function kill(e, dir, power, part, by) {
    { const b = e.body.mesh.material.userData.u.uBand; b?.value.setRGB(0.16, 0.03, 0.025); } e.alive = false; e.hp = 0; alive--; release(e); drop(e); e.dead = 0; fall(e, dir.clone(), power, part); if (e.beam) { e.beam.visible = false; } ctx.events.emit('enemyKilled', { enemy: e, type: e.type, role: e.role, blast: !!e.boom && !by, part, by, position: e.position.clone() });
  }
  function damageRadius(pos, radius, maxDamage) {
    let n = 0; _d.copy(pos); _d.y += 0.25; const src = _d.clone();
    for (const e of list.slice()) { if (!e.alive) continue; const j = e.rig.j, d = Math.min(j.chest.distanceTo(src), j.pelvis.distanceTo(src), e.position.distanceTo(src)); if (d > radius) continue; const seen = physics.lineOfSight(src, _a.copy(j.chest)) || physics.lineOfSight(src, _a.copy(j.headC)) || physics.lineOfSight(src, _a.copy(j.pelvis)), f = 1 - (d / radius) ** 1.5; if (!seen && d > 1.2) continue; const dir = V().subVectors(j.chest, src); dir.y = Math.max(dir.y, 0.35); dir.normalize(); if (damage(e, maxDamage * f, { part: 'body', dir, blast: true, force: 2.5 + 4 * f })) n++; }
    return n;
  }
  ctx.events.on('shot', () => { // rounds that pass close put heads down
    ctx.camera.getWorldDirection(_a); for (const e of list) if (e.alive) { _b.subVectors(e.rig.j.chest, ctx.camera.position); const t = _b.dot(_a); if (t < 0) continue; const m = Math.sqrt(Math.max(0, _b.lengthSq() - t * t)); if (m < 1.6 && t < 70) { e.suppress = Math.min(1, e.suppress + 0.13 * (1.6 - m) * (e.type === 'heavy' ? 0.35 : 1)); if (!e.see) known.copy(player.position); } }
  });

  // ---- frame
  const stats = { shots: 0, hits: 0, teleports: 0 };
  function update(dt) {
    frame.path = frame.cover = 0; const first = list.length ? (serial + Math.floor(ctx.time * 60)) % list.length : 0;
    for (let n = 0; n < list.length; n++) {
      const e = list[(n + first) % list.length]; if (!e.body) continue;
      if (e.alive) {
        e.age += dt; sense(e, dt); if (!e.path && !e.wantPath && e.state === 'advance' && e.t === 0) go(e, player.position); const fire = e.poseLock ? false : brain(e, dt); if (!e.alive) continue;
        // face the player when he is in view or expected, else the way ahead
        const j = e.rig.j, tp = e.mark?.alive ? e.mark.position : player.position, dx = tp.x - e.position.x, dz = tp.z - e.position.z, sp = Math.hypot(e.vel.x, e.vel.z), run = e.sprint && sp > 2; let yaw = Math.atan2(-dx, -dz); if ((run || (!e.see && sp > 1 && ctx.time - (e.lastSeen ?? -99) > 1.5)) && sp > 0.5) yaw = Math.atan2(-e.vel.x, -e.vel.z);
        e.yaw = e.yaw + clamp(wrap(yaw - e.yaw), -e.T.turn * dt * 1.4, e.T.turn * dt * 1.4) * Math.min(1, 0.25 + Math.abs(wrap(yaw - e.yaw)));
        e.aiming = !run && !(e.knee > 0) && !(e.bad && ctx.time < e.badT) && e.reload < 0 && (e.see || (e.state === 'peek') || (ctx.time - (e.lastSeen ?? -99) < 2.5 && e.state !== 'cover') || (e.state === 'cover' && e.see));
        if (e.mark?.alive) chest.copy(e.mark.rig.j.chest); else chest.set(player.position.x, lerp(player.position.y, player.eye.y, 0.75), player.position.z); chest.sub(j.gun); const hz = Math.hypot(chest.x, chest.z), wob = (1 - e.accuracy) * 0.012 + e.suppress * 0.03, ay = Math.atan2(-chest.x, -chest.z) + Math.sin(ctx.time * 1.7 + e.id) * wob, ap = Math.atan2(chest.y, hz) + Math.sin(ctx.time * 2.3 + e.id * 2) * wob * 0.7;
        const want = e.aiming ? clamp(wrap(ay - e.yaw), -0.7, 0.7) : 0; e.aimYaw = e.yaw + damp(wrap(e.aimYaw - e.yaw), want, 11, dt); e.aimPitch = damp(e.aimPitch, e.aiming || e.see ? clamp(ap, -0.9, 0.9) : 0, 9, dt); e.look = e.yaw + damp(wrap(e.look - e.yaw), run ? 0 : clamp(wrap(ay - e.yaw), -0.9, 0.9), 7, dt);
        shoot(e, dt, fire); const o = e.pose; if (!e.poseLock) { o.yaw = e.yaw; o.aimYaw = e.aimYaw; o.aimPitch = e.aimPitch; o.look = e.look; o.aiming = e.aiming; o.crouch = e.crouch; o.sprint = run; o.reload = e.reload; o.side = e.side; o.alert = 1; const kn = e.knee > 0; o.clutch = !e.aiming && e.reload < 0 && (kn || e.bad) && e.role !== 'shield'; o.spot = e.spot; o.hunch = kn ? 0.55 : e.stun > 0.1 && e.type !== 'heavy' ? 0.35 : e.bad && !e.aiming ? 0.4 : 0; } e.rig.pose(o, dt); place(e); carry(e, dt); lift(e, dt);
      } else {
        e.dead += dt; if (e.dying) dying(e, dt); else { e.rig.ragdoll(dt); if (e.fallT > 0 && (e.fallT -= dt) <= 0) audio.play('footstep', { position: e.position.clone(), volume: 1.4, pitch: 0.42 }); } carry(e, dt); if (e.dead > 7 && !e.sink) { let k = 0; for (const o of list) if (!o.alive && !o.sink) k++; const q = ctx.camera.position.distanceTo(e.position); if (k > (ctx.touch ? 5 : 8) || q > 26 || e.dead > 28) e.sink = 0.01; } if (e.sink) { e.sink += dt / 1.6; e.body.mesh.position.y = -0.55 * e.sink; } const f = e.sink || 0, m = e.body.mesh; if (f > 0) m.castShadow = false; // bodies stay where they fell; the oldest sink into the ground, never dissolve
        if (f >= 1) { free(e); e.gone = true; } else place(e);
      }
    }
    for (let i = list.length; i-- > 0;) if (list[i].gone) list.splice(i, 1);
  }
  function clear() { for (const e of list) { e.alive = false; free(e); } list.length = 0; reserved.clear(); alive = tokens = 0; squadSeen = -99; }
  // compile the shader and upload geometry before the first wave
  { const c = new THREE.PerspectiveCamera(60, 1, 0.1, 50), sc = ctx.camera, p = player.position; for (let i = 0; i < 6; i++) { const b = pool[i], t = Object.keys(TYPES)[i % 3]; b.rig.reset(t, p, 0); b.rig.pose({ position: p, vel: V(), yaw: 0, aimYaw: 0, aimPitch: 0, look: 0, reload: -1, alert: 1 }, 1 / 60); b.mesh.geometry = geo[t][i > 2 ? 1 : 0]; b.mesh.boundingSphere.center.copy(p); b.mesh.visible = true; }
    c.position.set(p.x, p.y + 1.5, p.z + 5); c.updateMatrixWorld(true); const rt = new THREE.WebGLRenderTarget(16, 16, { type: ctx.quality.post ? THREE.HalfFloatType : THREE.UnsignedByteType }), old = ctx.renderer.getRenderTarget(); ctx.renderer.setRenderTarget(rt); ctx.renderer.render(scene, c); ctx.renderer.setRenderTarget(old); rt.dispose(); for (let i = 0; i < 6; i++) pool[i].mesh.visible = false; }
  return { list, get alive() { return alive; }, spawn, raycast, damage, damageRadius, update, clear, stats, geo, makeBody: makeRig };
}
