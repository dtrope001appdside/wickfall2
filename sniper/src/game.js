// Wave director, objectives, field upgrades, enemy grenades, score, and state: 'menu' | 'play' | 'pause' | 'over'
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KINDS = { // every third wave is a holdout, and assaults and armoured pushes fall in between
  normal: { title: w => 'Wave ' + w, count: 1 }, assault: { title: w => 'Wave ' + w + ': Assault', text: 'rushers closing in', count: 1.1, mix: [0.03, 0.8] },
  armour: { title: w => 'Wave ' + w + ': Armoured push', text: 'heavies leading', count: 0.7, mix: [0.42, 0.55] }, hold: { title: w => 'Wave ' + w + ': Hold the point', text: 'stay in the marked area for a bonus', count: 1 }
};
const kindOf = w => w % 3 === 0 ? 'hold' : w % 5 === 0 ? 'armour' : w % 4 === 0 ? 'assault' : 'normal';
const POINTS = [[0, 12], [-25, 9], [24, 9], [-4, -20]], HOLD = 20, HOLD_R = 5.5;
const PERKS = [['armour', 'Armour plates', 'A quarter less damage taken'], ['medic', 'Field dressing', 'Health returns sooner and faster'], ['light', 'Light kit', 'Move 10% faster']];
const CAMP = 8, FUSE = 3.6, BLAST = 6.5;
export function createGame(ctx) {
  const g = { state: 'menu', wave: 0, score: 0, kills: 0, headshots: 0, shots: 0, hits: 0, difficulty: 1, toSpawn: 0, breakT: 0, left: 0, kind: 'normal', hold: null, drop: null, threats: [], camp: 0 };
  let spawnT = 0, crateCd = [], time = 0, nadeCd = 0; const anchor = V(), watch = new Map(), _a = V(), _b = V(), _c = V();
  // ---- meshes, made once and moved out of sight when unused
  const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o }), add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.position.y = -60; m.frustumCulled = false; ctx.scene.add(m); return m; };
  const ring = add(new THREE.RingGeometry(HOLD_R - 0.14, HOLD_R, 72).rotateX(-Math.PI / 2), basic(0xffb35c, { opacity: 0.85 }));
  const kit = add(new THREE.BoxGeometry(0.62, 0.3, 0.42), new THREE.MeshStandardMaterial({ color: 0x5d6a4c, roughness: 0.7, metalness: 0.2 })), strap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.44), new THREE.MeshBasicMaterial({ color: 0xffb35c })); strap.position.y = 0.06; kit.add(strap); kit.castShadow = true;
  const nadeGeo = new THREE.SphereGeometry(0.055, 12, 9).scale(1, 1.25, 1), nadeMat = new THREE.MeshStandardMaterial({ color: 0x2e3329, roughness: 0.6, metalness: 0.4 });
  const nades = [0, 1, 2].map(() => ({ m: add(nadeGeo, nadeMat), v: V(), t: 0, live: false, still: false, snd: 0 })); nades.forEach(n => { n.m.castShadow = true; n.pos = n.m.position; });
  const hide = m => { m.position.y = -60; };

  g.start = () => {
    for (const m of [ring, kit, ...nades.map(n => n.m)]) m.frustumCulled = true; // they were compiled behind the menu
    ctx.enemies.clear(); ctx.fx.clear(); ctx.weapons.reset(); ctx.player.reset(ctx.world.playerSpawn, ctx.world.playerYaw || 0);
    Object.assign(g, { state: 'play', wave: 0, score: 0, kills: 0, headshots: 0, shots: 0, hits: 0, toSpawn: 0, breakT: 3, kind: 'normal', hold: null, drop: null, camp: 0 }); crateCd = ctx.world.ammoCrates.map(() => 0);
    g.threats.length = 0; watch.clear(); anchor.copy(ctx.player.position); nadeCd = 4; for (const n of nades) { n.live = false; hide(n.m); } hide(ring); hide(kit);
    ctx.events.emit('banner', { title: 'Hold the compound', text: 'First wave incoming' });
  };
  const award = n => { g.score += n; ctx.events.emit('points', n); };
  const type = () => { const r = Math.random(), m = KINDS[g.kind].mix; if (m) return r < m[0] ? 'heavy' : r < m[1] ? 'rusher' : 'rifleman'; return g.wave >= 3 && r < 0.08 + g.wave * 0.015 ? 'heavy' : g.wave >= 2 && r < 0.38 ? 'rusher' : 'rifleman'; };
  function spawnPoint() {
    const p = ctx.player.position, eye = ctx.player.eye;
    const s = ctx.world.enemySpawns.map(v => { const d = v.distanceTo(p); return { v, w: (d < 18 ? 100 : 0) + (ctx.physics.lineOfSight(eye, v.clone().setY(1.6)) ? 14 : 0) + Math.random() * 30 + d * 0.15 }; }).sort((a, b) => a.w - b.w)[0].v;
    return ctx.nav.randomFree(s.x, s.z, 2.5) || s;
  }
  function spawn() { ctx.enemies.spawn(type(), spawnPoint(), { hp: 1 + g.wave * 0.04, accuracy: Math.min(0.85, 0.3 + g.wave * 0.045) * Math.sqrt(g.difficulty) }); }

  // ---- waves
  function beginWave() {
    g.wave++; g.kind = kindOf(g.wave); const K = KINDS[g.kind]; g.toSpawn = Math.round((4 + g.wave * 2) * K.count); spawnT = 0.5; g.hold = null; hide(ring);
    if (g.kind === 'hold') { const c = POINTS[(g.wave / 3 - 1) % POINTS.length], q = ctx.nav.isFree(c[0], c[1]) ? V(c[0], 0, c[1]) : ctx.nav.randomFree(c[0], c[1], 4) || V(c[0], 0, c[1]); g.hold = { pos: q, t: 0, need: HOLD, inside: false }; ring.position.set(q.x, 0.05, q.z); ring.material.opacity = 0.85; }
    ctx.audio.play('waveStart'); ctx.events.emit('banner', { title: K.title(g.wave), text: g.toSpawn + ' hostiles' + (K.text ? ', ' + K.text : '') });
  }
  function endWave() {
    g.breakT = 9; const b = 250 * g.wave; g.score += b; ctx.weapons.refill(); ctx.audio.play('waveClear'); if (g.hold) { const h = g.hold, n = h.inside ? 500 : Math.round(500 * h.t / h.need / 50) * 50; if (n) { award(n); ctx.events.emit('feed', 'Point held, ' + n + ' bonus'); } g.hold = null; hide(ring); } // clearing the wave early keeps what was earned
    let text = 'Ammunition resupplied. ' + b + ' bonus'; const next = PERKS.find(p => !ctx.player.perks[p[0]]);
    if (g.wave % 2 === 0 && next && !g.drop) { const p = ctx.player.position; let q = null; for (let i = 0; i < 12 && !q; i++) { const c = ctx.nav.randomFree(p.x, p.z, 14); if (c && Math.hypot(c.x - p.x, c.z - p.z) > 5 && Math.hypot(c.x, c.z) < 44) q = c; } if (q) { g.drop = { pos: q, perk: next }; kit.position.set(q.x, 0.45, q.z); text = 'Ammunition resupplied. Field upgrade dropped: ' + next[1]; } }
    ctx.events.emit('banner', { title: 'Wave ' + g.wave + ' cleared', text });
  }
  function objectives(dt) {
    const p = ctx.player.position, h = g.hold;
    if (h && h.t < h.need) { h.inside = p.y < 1.5 && Math.hypot(p.x - h.pos.x, p.z - h.pos.z) < HOLD_R; if (h.inside) h.t += dt; ring.material.opacity = h.inside ? 0.6 + 0.3 * Math.sin(time * 5) : 0.85;
      if (h.t >= h.need) { award(500); ctx.weapons.refill(); ctx.audio.play('pickup'); ctx.events.emit('feed', 'Point held, 500 bonus'); g.hold = null; hide(ring); } }
    if (g.drop) { const q = g.drop.pos, k = g.drop.perk; kit.rotation.y = time * 1.1; kit.position.y = 0.45 + Math.sin(time * 2.2) * 0.05;
      if (p.y < 1.5 && Math.hypot(p.x - q.x, p.z - q.z) < 1.5) { ctx.player.perks[k[0]] = true; g.drop = null; hide(kit); ctx.audio.play('pickup'); ctx.events.emit('banner', { title: k[1], text: k[2], small: true }); } }
  }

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
    if (d < BLAST && (ctx.physics.lineOfSight(c, pl.eye) || ctx.physics.lineOfSight(c, _a))) pl.damage(95 * (1 - d / BLAST), c); pl.addShake(clamp(1.1 - d / 24, 0, 1));
  }
  function campers(dt) {
    const p = ctx.player.position; nadeCd -= dt; if (_a.copy(p).sub(anchor).setY(0).length() > 3.5 || Math.abs(p.y - anchor.y) > 2) { anchor.copy(p); g.camp = 0; } else g.camp += dt;
    if (g.camp < CAMP || nadeCd > 0 || g.wave < 2) return; nadeCd = 0.6;
    const l = ctx.enemies.list.filter(e => { if (!e.alive || e.type !== 'rifleman' || e.stun > 0 || e.reload >= 0) return false; const d = Math.hypot(e.position.x - p.x, e.position.z - p.z); return d > 8 && d < 32; }).sort(() => Math.random() - 0.5);
    for (const e of l.slice(0, 3)) if (throwAt(e)) { nadeCd = (9 + Math.random() * 4) / Math.sqrt(g.difficulty); break; }
  }

  // ---- watchdog: a hostile that neither sees the player nor gets anywhere is sent in, then moved to a spawn point if that fails too
  function patrol(dt) {
    const p = ctx.player.position, high = p.y > 3;
    for (const e of ctx.enemies.list) {
      if (!e.alive) { watch.delete(e); continue; } let w = watch.get(e); if (!w) watch.set(e, w = { at: e.position.clone(), still: 0, blind: 0, sent: false });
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
      spawnT -= dt; const cap = Math.min(10, 4 + g.wave);
      if (g.toSpawn > 0 && spawnT <= 0 && ctx.enemies.alive < cap) { spawn(); g.toSpawn--; spawnT = 0.7 + Math.random() * 1.1; }
      if (!g.toSpawn && !ctx.enemies.alive) endWave();
    }
    g.left = g.toSpawn + ctx.enemies.alive; objectives(dt); campers(dt); patrol(dt);
    ctx.world.ammoCrates.forEach((c, i) => { crateCd[i] -= dt; const s = ctx.weapons.state;
      if (crateCd[i] <= 0 && ctx.player.position.y < 2 && Math.hypot(c.x - ctx.player.position.x, c.z - ctx.player.position.z) < 2.2 && (s.reserve < s.magSize * 3 || s.grenades < 1)) { crateCd[i] = 25; ctx.weapons.refill(); ctx.audio.play('pickup'); ctx.events.emit('feed', 'Resupplied'); } });
  };
  ctx.events.on('enemyKilled', e => { const hs = e.part === 'head', n = (e.type === 'heavy' ? 250 : 100) + (hs ? 50 : 0); g.kills++; if (hs) g.headshots++; ctx.audio.play('kill'); award(n); ctx.events.emit('feed', { text: e.type[0].toUpperCase() + e.type.slice(1) + ' down', headshot: hs }); });
  ctx.events.on('shot', () => g.shots++); ctx.events.on('hit', e => { if (!e.melee) g.hits++; });
  return g;
}
