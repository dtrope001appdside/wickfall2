// Wave director, objectives, field upgrades, enemy grenades, score, and state: 'menu' | 'play' | 'pause' | 'over'
import * as THREE from 'three';
import { MAP } from './map.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KINDS = {
  normal: { title: w => 'Wave ' + w, count: 1, say: 'contact' }, assault: { title: w => 'Wave ' + w + ': Assault', text: 'they are rushing you', count: 1.15, mix: [0.03, 0.72], say: 'assault' },
  armour: { title: w => 'Wave ' + w + ': Armoured push', text: 'heavies leading', count: 0.7, mix: [0.42, 0.55], say: 'armour' }, hold: { title: w => 'Wave ' + w + ': Hold the point', text: 'stay in the marked area for a bonus', count: 1, say: 'hold' },
  air: { title: w => 'Wave ' + w + ': Drone swarm', text: 'shoot them out of the sky', count: 0.55, say: 'drones' }, gunship: { title: w => 'Wave ' + w + ': Gunship', text: MAP.launcher, count: 0.6, say: 'gunship' }
};
// every fifth wave is a gunship; the four between it come in a new order each run
let plan = []; const kindOf = w => { if (w % 5 === 0) return 'gunship'; if (w < 3) return w === 1 ? 'normal' : 'assault'; const i = Math.floor(w / 5); if (!plan[i]) { const l = i ? ['hold', 'air', 'armour', 'assault'] : ['hold', 'air']; for (let k = l.length; k-- > 1;) { const j = Math.random() * (k + 1) | 0; [l[k], l[j]] = [l[j], l[k]]; } plan[i] = l; } return plan[i][i ? w % 5 - 1 : w - 3]; };
const POINTS = MAP.points, HOLD = 20, HOLD_R = 5.5;
const CAMP = 6, FUSE = 3.6, BLAST = 6.5;
export function createGame(ctx) {
  const g = { state: 'menu', wave: 0, score: 0, kills: 0, headshots: 0, shots: 0, hits: 0, difficulty: 1, toSpawn: 0, tail: 0, breakT: 0, left: 0, kind: 'normal', hold: null, drop: null, threats: [], camp: 0, shooters: 3, streak: 0, launcher: null };
  let droneQ = [], droneT = 0, mortarT = 0, tossT = 0, jetT = 0, streakT = 0, saidHurt = 0, heliDue = 0; let spawnT = 0, crateCd = [], time = 0, nadeCd = 0; const anchor = V(), watch = new Map(), _a = V(), _b = V(), _c = V();
  // ---- meshes, made once and moved out of sight when unused
  const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o }), add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.position.y = -60; m.frustumCulled = false; ctx.scene.add(m); return m; };
  const ring = add(new THREE.RingGeometry(HOLD_R - 0.14, HOLD_R, 72).rotateX(-Math.PI / 2), basic(0xffb35c, { opacity: 0.85 }));
  const kit = add(new THREE.BoxGeometry(0.62, 0.3, 0.42), new THREE.MeshStandardMaterial({ color: 0x5d6a4c, roughness: 0.7, metalness: 0.2 })), strap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.44), new THREE.MeshBasicMaterial({ color: 0xffb35c })); strap.position.y = 0.06; kit.add(strap); kit.castShadow = true;
  const nadeGeo = new THREE.SphereGeometry(0.055, 12, 9).scale(1, 1.25, 1), nadeMat = new THREE.MeshStandardMaterial({ color: 0x2e3329, roughness: 0.6, metalness: 0.4 });
  const nades = [0, 1, 2, 3, 4].map(() => ({ m: add(nadeGeo, nadeMat), v: V(), t: 0, live: false, still: false, snd: 0 })); nades.forEach(n => { n.m.castShadow = true; n.pos = n.m.position; });
  // the launcher waits on its locker upstairs
  const tube = ctx.world.model ? ctx.world.model(B => { B.use('coat', 0x4b5238).cyl(0, 0, 0, 0.075, 1.05, 20, { axis: 'z' }); B.cyl(0, 0, 0.5, 0.095, 0.12, 20, { axis: 'z' }); B.use('grime', 0x0c0c0c).cyl(0, 0, 0.565, 0.07, 0.01, 18, { axis: 'z' }); B.box(0, -0.13, 0.12, 0.05, 0.16, 0.07, { b: 0.01, rx: 0.2 }); B.box(0, -0.12, -0.16, 0.055, 0.13, 0.17, { b: 0.012 }); B.box(0.09, 0.09, 0.1, 0.05, 0.09, 0.15, { b: 0.01 }); B.use('paint', 0xd09a1c).cyl(0, 0, 0.3, 0.0765, 0.05, 20, { axis: 'z' }); B.use('grime', 0x141414).box(0, -0.02, -0.56, 0.12, 0.17, 0.09, { b: 0.02 }); }) : new THREE.Group(); tube.rotation.set(0, 1.25, 0); ctx.scene.add(tube); if (ctx.world.launcherSpot) tube.position.copy(ctx.world.launcherSpot); const tubeY = tube.position.y; g.launcher = { pos: tube.position, on: true };
  const hide = m => { m.position.y = -60; };

  g.start = () => {
    for (const m of [ring, kit, ...nades.map(n => n.m)]) m.frustumCulled = true; // they were compiled behind the menu
    ctx.enemies.clear(); ctx.squad.clear(); ctx.drones.clear(); ctx.fx.clear(); ctx.war.start(); ctx.touchReset?.(); ctx.weapons.reset(); ctx.player.reset(ctx.world.playerSpawn, ctx.world.playerYaw || 0);
    plan = []; Object.assign(g, { state: 'play', holds: 0, wave: 0, score: 0, kills: 0, headshots: 0, shots: 0, hits: 0, toSpawn: 0, breakT: 2.2, fresh: 20, streak: 0, best: 0, shooters: 3, kind: 'normal', hold: null, drop: null, camp: 0 }); crateCd = ctx.world.ammoCrates.map(() => 0);
    g.threats.length = 0; watch.clear(); anchor.copy(ctx.player.position); nadeCd = 4; for (const n of nades) { n.live = false; hide(n.m); } hide(ring); hide(kit);
    g.launcher.on = tube.visible = true; droneQ = ['gun']; droneT = 0.4; mortarT = 45; tossT = 12; jetT = 34; heliDue = 0; streakT = 0; ctx.squad.reinforce(); ctx.war.flyover(3); ctx.audio.say?.('start', 0.6); sites.clear(); told.clear();
    for (const [x, z] of MAP.first) { const q = ctx.nav.randomFree(x, z, 3); if (q) { const e = ctx.enemies.spawn(x === MAP.first[3][0] ? 'rusher' : 'rifleman', q, { hp: z > 20 ? 0.5 : 0.7, accuracy: 0.1 }); if (e) e.lastSeen = ctx.time; } }
    ctx.war.late(1.3, () => { const q = V(MAP.boom[0], 0.4, MAP.boom[1]); ctx.boom(q, { radius: 6, hurt: 0, dmg: 60, reach: 60 }); ctx.war.burn(V(MAP.boom[0], 0, MAP.boom[1]), 1, 40); }); ctx.events.emit('banner', { title: MAP.start[0], text: MAP.start[1] });
  };
  const award = n => { g.score += n; ctx.events.emit('points', n); };
  const type = () => { const r = Math.random(), m = KINDS[g.kind].mix; if (m) return r < m[0] ? 'heavy' : r < m[1] ? 'rusher' : 'rifleman'; return g.wave >= 3 && r < 0.08 + g.wave * 0.015 ? 'heavy' : g.wave >= 2 && r < 0.38 ? 'rusher' : 'rifleman'; };
  function spawnPoint() {
    const p = ctx.player.position, eye = ctx.player.eye;
    const s = ctx.world.enemySpawns.map(v => { const d = v.distanceTo(p); return { v, w: (d < 18 ? 100 : 0) + (g.wave < 3 && d > 48 ? 30 : 0) + (g.hold?.pos.y > 2 ? d * 1.6 : 0) + (ctx.physics.lineOfSight(eye, v.clone().setY(1.6)) ? 14 : 0) + Math.random() * 30 + d * 0.15 }; }).sort((a, b) => a.w - b.w)[0].v;
    return ctx.nav.randomFree(s.x, s.z, 2.5) || s;
  }
  // snipers take the tower and the stacked containers, one place each
  const PERCH = MAP.perch, sites = new Map(), told = new Set();
  const tell = (k, title, text) => { if (told.has(k)) return; told.add(k); ctx.war.late(k === 'sniper' ? 0.1 : 3.4, () => ctx.events.emit('banner', { title, text, small: true })); };
  function sniper() { const p = ctx.player.position; let best = null, bw = 1e9; for (const c of PERCH) { const e = sites.get(c); if (e?.alive) continue; const d = Math.hypot(c[0] - p.x, c[2] - p.z); if (d < 15) continue; const w = d + (ctx.physics.lineOfSight(ctx.player.eye, _a.set(c[0], c[1] + 1.4, c[2])) ? 0 : 40) + Math.random() * 14; if (w < bw) { bw = w; best = c; } } if (!best) return false; const e = ctx.enemies.spawn('rifleman', V(...best), { role: 'sniper' }); sites.set(best, e); return true; }
  let snipers = 0, shields = 0, pack = null, packN = 0;
  function spawn() { const n = ctx.enemies.list.filter(e => e.alive && e.role === 'shield').length; if (snipers > 0 && Math.random() < 0.4) { snipers--; if (sniper()) return; }
    if (packN-- <= 0 || !pack) { pack = spawnPoint(); packN = 1 + Math.random() * 3 | 0; } const at = ctx.nav.randomFree(pack.x, pack.z, 2.6) || pack, role = shields > 0 && n < 2 && Math.random() < 0.3 ? (shields--, tell('shield', 'Shield carriers', 'Flank them, use a grenade, or the sniper rifle'), 'shield') : null;
    ctx.enemies.spawn(role ? 'rifleman' : type(), at, { role, hp: 1 + g.wave * 0.035, accuracy: Math.min(0.8, 0.24 + g.wave * 0.04) * Math.sqrt(g.difficulty) }); }

  // ---- waves
  function beginWave() {
    g.wave++; g.kind = kindOf(g.wave); const K = KINDS[g.kind]; g.toSpawn = Math.round((6 + g.wave * 2.4) * (g.wave === 2 ? Math.min(K.count, 0.9) : K.count)); g.shooters = Math.min(8, 4 + (g.wave * 0.7 | 0)); snipers = g.wave < 4 || g.kind === 'gunship' ? 0 : g.wave < 8 ? 1 : 2; shields = g.wave < 3 ? 0 : Math.min(5, (g.wave >> 1) + (g.kind === 'armour' ? 3 : 0)); pack = null; ctx.upgrades.wave(g.wave); const w = g.wave, nd = g.kind === 'air' ? Math.min(16, 5 + w) : g.kind === 'gunship' ? 1 : Math.min(7, 1 + Math.ceil(w * 0.6)); droneQ = []; for (let i = 0; i < nd; i++) { const q = Math.random(); droneQ.push(w < 2 ? 'gun' : q < 0.48 ? 'gun' : q < (w < 3 ? 1 : 0.8) ? 'ram' : 'bomb'); } droneT = g.kind === 'air' ? 0.5 : 6; mortarT = w < 2 || g.kind === 'gunship' ? 1e9 : 9 + Math.random() * 6; heliDue = g.kind === 'gunship' ? 3 : 0; spawnT = 0.5; g.hold = null; hide(ring);
    if (g.kind === 'hold') { const c = POINTS[g.holds++ % POINTS.length], q = c[2] ? V(c[0], c[2], c[1]) : ctx.nav.isFree(c[0], c[1]) ? V(c[0], 0, c[1]) : ctx.nav.randomFree(c[0], c[1], 4) || V(c[0], 0, c[1]); g.hold = { pos: q, t: 0, need: HOLD, inside: false }; ring.position.set(q.x, q.y + 0.05, q.z); ring.material.opacity = 0.85; }
    ctx.audio.play('waveStart'); ctx.audio.say?.(K.say, 0.5); ctx.events.emit('banner', { title: K.title(g.wave), text: K.text ? K.text[0].toUpperCase() + K.text.slice(1) : g.toSpawn + ' soldiers, ' + nd + (nd > 1 ? ' drones' : ' drone') });
  }
  function endWave() {
    g.breakT = 9; ctx.slowmo?.(0.3, 0.9); ctx.audio.say?.(g.wave % 2 ? 'clear1' : 'clear2', 0.8); ctx.war.late(1.5, () => { ctx.squad.reinforce(); ctx.drones.refillDrums(); }); const b = 250 * g.wave; g.score += b; ctx.weapons.refill(); ctx.audio.play('waveClear'); if (g.hold) { const h = g.hold, n = h.inside ? 500 : Math.round(500 * h.t / h.need / 50) * 50; if (n) { award(n); ctx.events.emit('feed', 'Point held, ' + n + ' bonus'); if (h.inside) ctx.events.emit('held'); } g.hold = null; hide(ring); } // clearing the wave early keeps what was earned
    ctx.upgrades.deal('Wave ' + g.wave + ' cleared. Choose an upgrade'); ctx.events.emit('feed', 'Wave bonus ' + b); } // the next wave starts with whatever was chosen
  function objectives(dt) {
    const p = ctx.player.position, h = g.hold;
    if (h && h.t < h.need) { h.inside = Math.abs(p.y - h.pos.y) < 1.5 && Math.hypot(p.x - h.pos.x, p.z - h.pos.z) < HOLD_R; if (h.inside) h.t += dt; ring.material.opacity = h.inside ? 0.6 + 0.3 * Math.sin(time * 5) : 0.85;
      if (h.t >= h.need) { award(500); ctx.events.emit('held'); ctx.weapons.refill(); ctx.audio.play('pickup'); ctx.events.emit('feed', 'Point held, 500 bonus'); g.hold = null; hide(ring); } }
    // a point upstairs is stormed: they come up both ways
    if (h && h.pos.y > 2 && h.inside && (h.push = (h.push ?? 1) - dt) <= 0) { h.push = 3.5; let n = 6; for (const e of ctx.enemies.list) if (n && e.alive && !e.fixed && !e.role && e.type !== 'heavy' && Math.abs(e.position.y - p.y) > 1.5) { n--; e.state = 'rush'; e.age = Math.max(e.age, 90); e.cover = null; e.goal?.set(p.x, 0, p.z); e.path = null; e.wantPath = true; } }
    if (g.drop) { const q = g.drop.pos, k = g.drop.perk; kit.rotation.y = time * 1.1; kit.position.y = 0.45 + Math.sin(time * 2.2) * 0.05;
      if (p.y < 1.5 && Math.hypot(p.x - q.x, p.z - q.z) < 1.5) { ctx.player.perks[k[0]] = true; g.drop = null; hide(kit); ctx.audio.play('pickup'); ctx.events.emit('banner', { title: k[1], text: k[2], small: true }); } }
  }

  g.dropNade = (pos, vel) => { const n = nades.find(n => !n.live); if (!n) return; n.live = true; n.still = false; n.t = 2.5; n.snd = 0; n.m.position.copy(pos); n.v.copy(vel); g.threats.push(n); ctx.events.emit('grenadeWarning', { from: pos.clone() }); };

  // ---- grenades thrown at a player who holds one spot
  function throwAt(e) {
    const n = nades.find(n => !n.live), p = ctx.player.position; if (!n) return false; const s = _a.copy(e.rig?.j?.headC || e.position); if (!e.rig) s.y += 1.6; s.y += 0.25;
    const aim = _b.set(p.x + (Math.random() - 0.5) * 2.4, p.y + 0.1, p.z + (Math.random() - 0.5) * 2.4), d = Math.hypot(aim.x - s.x, aim.z - s.z);
    for (const T of [clamp(d / 14, 0.9, 1.8), clamp(d / 9, 1.4, 2.4)]) { // a flat throw, then a lob, whichever is clear
      const vx = (aim.x - s.x) / T, vz = (aim.z - s.z) / T, vy = (aim.y - s.y) / T + 5.75 * T; let clear = true; const a = s.clone();
      for (let i = 1; i <= 8 && clear; i++) { const t = T * i / 8 * 0.97; _c.set(s.x + vx * t, s.y + vy * t - 5.75 * t * t, s.z + vz * t); clear = ctx.physics.lineOfSight(a, _c); a.copy(_c); }
      if (!clear) continue;
      n.live = true; n.still = false; n.t = FUSE; n.snd = 0; n.m.position.copy(s); n.v.set(vx, vy, vz); g.threats.push(n); if ('rest' in e) { e.rest = Math.max(e.rest, 1.3); e.burst = 0; }
      ctx.audio.play('grenadeThrow', { position: s.clone(), volume: 1 }); ctx.events.emit('grenadeWarning', { from: s.clone() }); return true;
    }
    return false;
  }
  function stepNade(n, dt) {
    const p = n.m.position; n.t -= dt; n.snd -= dt;
    if (!n.still) { n.v.y -= 11.5 * dt; let left = dt;
      for (let i = 0; i < 3 && left > 1e-5; i++) { const sp = n.v.length(); if (sp < 1e-4) break; _a.copy(n.v).divideScalar(sp); const h = ctx.physics.raycast(p, _a, sp * left + 0.05); if (!h) { p.addScaledVector(n.v, left); break; }
        const go = Math.max(0, h.distance - 0.05); p.addScaledVector(_a, go).addScaledVector(h.normal, 0.002); left -= go / sp; const vn = n.v.dot(h.normal); if (vn < 0) { n.v.addScaledVector(h.normal, -vn).multiplyScalar(0.55); if (-vn > 1.2) n.v.addScaledVector(h.normal, -vn * 0.32); if (-vn > 0.9 && n.snd <= 0) { n.snd = 0.08; ctx.audio.play('grenadeBounce', { position: p, volume: clamp(-vn / 8, 0.2, 1) }); } }
        if (h.normal.y > 0.7 && n.v.lengthSq() < 0.1) { n.still = true; break; } }
      p.y = Math.max(0.06, p.y); n.m.rotation.x += n.v.length() * dt * 3; n.m.rotation.z += n.v.x * dt * 2; }
    if (n.t > 0) return;
    n.live = false; g.threats.splice(g.threats.indexOf(n), 1); const c = p.clone(), pl = ctx.player, d = c.distanceTo(_a.set(pl.position.x, pl.position.y + 0.9, pl.position.z)); c.y += 0.15; hide(n.m); ctx.fx.explosion(c); ctx.audio.play('explosion', { position: c });
    ctx.squad.blast(c, BLAST, 95); for (const t of ctx.targets) t.blast(c, BLAST * 0.7, 80); if (d < BLAST && (ctx.physics.lineOfSight(c, pl.eye) || ctx.physics.lineOfSight(c, _a))) pl.damage(70 * (1 - d / BLAST), c, 'blast', 'a grenade'); pl.addShake(clamp(1.1 - d / 24, 0, 1));
  }
  function campers(dt) {
    const p = ctx.player.position; nadeCd -= dt; if (_a.copy(p).sub(anchor).setY(0).length() > 3.5 || Math.abs(p.y - anchor.y) > 2) { anchor.copy(p); g.camp = 0; } else g.camp += dt;
    tossT -= dt; if (nadeCd > 0 || g.wave < 1 || g.camp < CAMP && tossT > 0) return; nadeCd = 0.6;
    const l = ctx.enemies.list.filter(e => { if (!e.alive || e.type !== 'rifleman' || e.role || e.stun > 0 || e.reload >= 0) return false; const d = Math.hypot(e.position.x - p.x, e.position.z - p.z); return d > 8 && d < 32; }).sort(() => Math.random() - 0.5);
    for (const e of l.slice(0, 3)) if (throwAt(e)) { nadeCd = (6.5 + Math.random() * 4) / Math.sqrt(g.difficulty); tossT = Math.max(7, 17 - g.wave) + Math.random() * 6; if (Math.random() < 0.6) ctx.audio.say?.('grenade', 0.1); break; }
  }

  // ---- watchdog: a hostile that neither sees the player nor gets anywhere is sent in, then moved to a spawn point if that fails too
  function patrol(dt) {
    const p = ctx.player.position, high = p.y > 3; g.tail = g.wave && !g.toSpawn && g.breakT <= 0 && ctx.enemies.list.reduce((n, e) => n + (e.alive ? 1 : 0), 0) <= 3 ? g.tail + dt : 0; // the last few must not hide for long
    for (const e of ctx.enemies.list) {
      if (!e.alive) { watch.delete(e); continue; } let w = watch.get(e); if (!w) watch.set(e, w = { at: e.position.clone(), still: 0, blind: 0, sent: false });
      if (e.fixed) { w.blind = e.see ? 0 : w.blind + dt; if (w.blind > 26 || g.tail > 40) { const q = spawnPoint(); e.fixed = false; e.role = null; if (e.beam) e.beam.visible = false; e.position.copy(q); e.vel.set(0, 0, 0); e.rig.reset(e.type, e.position, e.yaw); w.blind = 0; } continue; } // a sniper nobody can see comes down
      if (ctx.time - e.lastShot < 2) { w.still = w.blind = 0; w.sent = false; w.at.copy(e.position); continue; }
      if (e.see) { w.still = 0; w.at.copy(e.position); continue; } // a glimpse without a shot does not count as engaged
      w.blind += dt; if (w.at.distanceToSquared(e.position) > 2.25) { w.at.copy(e.position); w.still = 0; } else w.still += dt;
      if (high && w.blind > 4) e.age += dt * 3; // nobody waits below while the player is on a roof
      const near = Math.hypot(e.position.x - p.x, e.position.z - p.z) < 5 && Math.abs(e.position.y - p.y) < 2;
      if (!w.sent && (w.blind > 24 || w.still > (e.cover ? 11 : near ? 3 : 6))) { w.sent = true; w.still = 0; e.age = Math.max(e.age, 90); e.t = 99; e.hideT = 0; e.repath = 0; e.goal?.set(p.x, 0, p.z); e.path = null; e.wantPath = true; if (e.state === 'advance' || e.state === 'flank') e.state = 'rush'; }
      else if (w.sent && w.still > 9) { w.still = 0; const eye = ctx.player.eye; if (ctx.physics.lineOfSight(eye, _a.copy(e.position).setY(e.position.y + 1.5)) || ctx.physics.lineOfSight(eye, _a.setY(e.position.y + 0.4))) continue;
        const q = spawnPoint(); if (ctx.physics.lineOfSight(eye, _a.copy(q).setY(1.5))) continue; e.position.copy(q); e.vel?.set(0, 0, 0); e.rig?.reset(e.type, e.position, e.yaw); e.path = null; e.wantPath = true; w.at.copy(q); g.moved = (g.moved || 0) + 1; }
    }
    if (watch.size > 40) for (const e of watch.keys()) if (!ctx.enemies.list.includes(e)) watch.delete(e);
  }

  g.update = dt => {
    if (g.state !== 'play') return; time += dt;
    for (const n of nades) if (n.live) stepNade(n, dt);
    if (!ctx.player.alive) return;
    if (g.breakT > 0) { g.breakT -= dt; if (g.breakT <= 0) beginWave(); }
    else {
      spawnT -= dt; const hel = ctx.drones.heli, cap = g.kind === 'gunship' && (heliDue > 0 || hel.on && hel.alive && !hel.lost) ? 4 : Math.min(ctx.touch ? 11 : 15, 6 + g.wave);
      if (g.toSpawn > 0 && spawnT <= 0 && ctx.enemies.alive < cap) { spawn(); g.toSpawn--; spawnT = packN > 0 ? 0.18 : 1.1 + Math.random() * 1.6; }
      if (heliDue > 0 && (heliDue -= dt) <= 0) ctx.drones.callHeli();
      if ((mortarT -= dt) <= 0) { mortarT = g.wave < 4 ? 40 : Math.max(13, 27 - g.wave) + Math.random() * 9; ctx.war.barrage(Math.min(9, 3 + (g.wave >> 1))); }
      if (!g.toSpawn && !droneQ.length && heliDue <= 0 && !ctx.enemies.alive && !ctx.drones.alive) endWave();
    }
    if (droneQ.length && (droneT -= dt) <= 0 && ctx.drones.list.length < (ctx.touch ? 4 : 5)) { ctx.drones.spawn(droneQ.shift()); if (g.kind === 'air' && droneQ.length > 1 && Math.random() < 0.4) { const a = ctx.drones.list[ctx.drones.list.length - 1]; ctx.drones.spawn(droneQ.shift(), _a.copy(a.pos).add(_b.set(2.6, 0.8, 1.4))); ctx.audio.play('flyby', { position: a.pos.clone(), volume: 0.5, pitch: 1.7 }); } droneT = g.kind === 'air' ? 1.3 + Math.random() * 1.6 : 4 + Math.random() * 5; }
    if ((jetT -= dt) <= 0) { jetT = 34 + Math.random() * 30; ctx.war.flyover(Math.random() < 0.6 ? 3 : 0); } if (streakT > 0 && (streakT -= dt) <= 0) g.streak = 0;
    if (ctx.player.wounded && time - saidHurt > 22) { saidHurt = time; ctx.audio.say?.('hurt', 0.1); }
    if (g.launcher.on) { tube.position.y = tubeY + 0.03 + Math.sin(time * 2) * 0.02; const l = tube.position, p = ctx.player.position; if (Math.abs(p.y - l.y) < 2 && Math.hypot(p.x - l.x, p.z - l.z) < 1.9) { g.launcher.on = tube.visible = false; ctx.weapons.give(4); ctx.audio.play('pickup'); ctx.audio.say?.('launcher', 0.2); ctx.events.emit('banner', { title: 'Hammer launcher', text: 'Rockets bring down the gunship', small: true }); } }
    g.left = g.toSpawn + ctx.enemies.alive + droneQ.length + ctx.drones.alive; objectives(dt); campers(dt); patrol(dt);
    ctx.world.ammoCrates.forEach((c, i) => { crateCd[i] -= dt; const s = ctx.weapons.state;
      if (crateCd[i] <= 0 && Math.abs(ctx.player.position.y - c.y) < 2 && Math.hypot(c.x - ctx.player.position.x, c.z - ctx.player.position.z) < 2.2 && (s.reserve < s.magSize * 3 || s.grenades < 1)) { crateCd[i] = 25; ctx.weapons.refill(); ctx.audio.play('pickup'); ctx.events.emit('feed', 'Resupplied'); } });
  };
  const STREAK = [, , 'Double kill', 'Triple kill', 'Overrun', 'Rampage', 'Unstoppable'];
  function chain() { g.streak++; g.best = Math.max(g.best || 0, g.streak); streakT = 4.2; const s = g.streak; if (s < 2) return 0; const b = 50 * Math.min(8, s - 1); ctx.events.emit('streak', { n: s, text: STREAK[Math.min(6, s)], bonus: b }); if (s === 5) ctx.audio.say?.('streak', 0.4); return b; }
  ctx.events.on('enemyKilled', e => { const N = e.role === 'shield' ? 'shield carrier' : e.role || e.type, T = N[0].toUpperCase() + N.slice(1); if (e.by) { ctx.events.emit('feed', { text: e.by.name + ' got a ' + N, ally: true }); return; } const hs = e.part === 'head', n = (e.type === 'heavy' ? 250 : e.role ? 200 : 100) + (hs ? 100 : 0); g.kills++; if (hs) g.headshots++; ctx.audio.play('kill'); award(n + chain()); ctx.events.emit('feed', { text: T + ' down', headshot: hs }); });
  ctx.events.on('rocketDown', () => { award(75); ctx.events.emit('feed', { text: 'Rocket shot down' }); });
  ctx.events.on('targetDown', e => { if (e.by) { ctx.events.emit('feed', { text: e.by.name + ' got a drone', ally: true }); return; } g.kills++; ctx.audio.play('kill'); award(e.points + chain()); ctx.events.emit('feed', { text: e.name + ' destroyed' }); if (e.kind === 'heli') { ctx.audio.say?.('gunshipDown', 1.2); ctx.events.emit('banner', { title: 'Gunship destroyed', text: '2,500 points' }); } });
  ctx.events.on('sniperAim', () => tell('sniper', 'Sniper', 'Move when the red beam stops, then shoot back')); ctx.events.on('allyDown', e => { ctx.events.emit('feed', { text: e.name + ' is down', bad: true }); ctx.audio.say?.('mandown', 0.2); }); ctx.events.on('droneLock', () => { if (Math.random() < 0.5) ctx.audio.say?.('strike', 0); }); ctx.events.on('playerDied', () => ctx.audio.say?.('lost', 1));
  ctx.events.on('shot', () => g.shots++); ctx.events.on('hit', e => { if (!e.melee) g.hits++; });
  return g;
}
