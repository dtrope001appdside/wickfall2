// Upgrades that change how the guns behave: rounds that jump on, set alight, arc or burst. Cards that fit together combine
import * as THREE from 'three';
const V = () => new THREE.Vector3();
export const PAIRS = [['burn', 'burst', 'Firestorm', 'Burning soldiers explode'], ['arc', 'bounce', 'Storm', 'Lightning jumps to four'], ['twin', 'bounce', 'Pinball', 'Every round jumps twice']];
export function createRounds(ctx, mods) {
  const fires = new Map(), a = V(), b = V(), dir = V(), R = {}; let depth = 0;
  const mid = t => t.pos ? a.copy(t.pos) : a.copy(t.rig.j.chest);
  const near = (p, reach, n, not) => { const l = []; for (const t of [...ctx.enemies.list, ...ctx.drones.list]) { if (!t.alive || not.has(t)) continue; const d = mid(t).distanceTo(p); if (d < reach && ctx.physics.lineOfSight(p, a)) l.push([d, t]); } return l.sort((x, y) => x[0] - y[0]).slice(0, n).map(x => x[1]); };
  const hurt = (t, n, from) => { dir.subVectors(mid(t), from).normalize(); if (t.pos) ctx.drones.hurt(t, n * mods.air, dir.clone()); else ctx.enemies.damage(t, n, { part: 'body', dir: dir.clone(), force: 1.4 }); };
  const zap = (from, t, color) => { const to = mid(t).clone(); if (color === 0x8fc4ff) { let q = from.clone(); for (let i = 1; i <= 5; i++) { const n = from.clone().lerp(to, i / 5); if (i < 5) n.add(b.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.9)); for (let k = 0; k < 2; k++) ctx.fx.tracer(q, n, color); ctx.fx.sky(n, 0.9, 0.5, 0.9, 2.2, 0.16); q = n; } ctx.fx.sky(to, 2.2, 0.5, 0.9, 2.4, 0.2); } else ctx.fx.tracer(from, to, color); mid(t); ctx.fx.sparks(a.clone(), 6, 5); };
  // fire spreads to whoever stands close
  const spread = (e, t) => { if (t > 1.2) for (const o of ctx.enemies.list) if (o.alive && !fires.has(o) && o !== e && o.position.distanceTo(e.position) < 3) { fires.set(o, { t: t - 0.4, n: 0.4, f: 0 }); break; } };
  const both = (x, y) => mods[x] && mods[y];
  // a round has struck someone, or a wall, at p
  R.landed = (p, who, dmg) => {
    if (who && mods.burn && !who.pos && who.alive !== false && who.rig) fires.set(who, { t: 3.2, n: 0.4, f: 0 });
    if (mods.bounce) { const not = new Set([who]); let from = p.clone(); for (let i = both('twin', 'bounce') ? 2 : 1; i--;) { const t = near(from, 11, 1, not)[0]; if (!t) break; not.add(t); zap(from, t, 0xffd9a0); const q = mid(t).clone(); hurt(t, dmg * 0.6, from); if (mods.burn && t.rig && t.alive) fires.set(t, { t: 3.2, n: 0.4, f: 0 }); from = q; } }
  };
  ctx.events.on('enemyKilled', e => {
    if (e.by) return; const p = e.position.clone(); p.y += 1.1; const alight = fires.delete(e.enemy);
    if (mods.arc && depth < 2) { depth++; for (const t of near(p, 10, both('arc', 'bounce') ? 4 : 2, new Set([e.enemy]))) { zap(p, t, 0x8fc4ff); hurt(t, 55, p); } depth--; }
    if (mods.burst && !e.blast && (e.part === 'head' || alight && mods.burn)) ctx.war.late(0.07, () => { p.y -= 0.6; ctx.fx.explosion(p); ctx.audio.play('explosion', { position: p, volume: 0.7 }); ctx.blast(p, 5.5, 150); ctx.player.addShake(Math.max(0, 0.6 - p.distanceTo(ctx.player.position) / 30)); });
  });
  ctx.events.on('streak', s => { if (mods.rush && s.n >= 3) { if (!(R.fast > 0)) ctx.events.emit('feed', { text: 'Rapid fire', ally: true }); R.fast = 5; } });
  R.fast = 0; R.reset = () => { fires.clear(); R.fast = 0; };
  R.split = (p, blast) => { if (mods.split) for (let i = 0; i < 4; i++) { const t = i * 1.57 + Math.random(), q = p.clone(); q.x += Math.sin(t) * 3.6; q.z += Math.cos(t) * 3.6; if (ctx.physics.lineOfSight(p, q)) ctx.war.late(0.28 + i * 0.13, () => blast(q, 5, 150)); } };
  R.update = dt => { R.fast -= dt;
    for (const [e, f] of fires) { f.t -= dt; f.n -= dt; f.f -= dt; if (!e.alive || f.t <= 0) { fires.delete(e); continue; } if (f.f <= 0) { f.f = ctx.touch ? 0.2 : 0.12; b.copy(e.rig.j.pelvis); ctx.fx.blaze(b, 0.75, true); } if (f.n <= 0) { f.n = 0.4; spread(e, f.t); hurt(e, 24, b.copy(ctx.player.position)); } } };
  return R;
}
