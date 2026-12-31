// Aiming help for thumbs and mice. While the player shoots, the sight goes to the enemy it is nearest to and stays on it; a flick or a steady drag moves it on to the next one.
export function createAim(ctx) {
  const p = ctx.player, eye = p.eye, v = eye.clone(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), T = !!ctx.touch, clamp = (x, m) => Math.max(-m, Math.min(m, x));
  const A = { target: null, near: null, held: 0, range: 99, on: false, far: 0, none: 0 }; let led = null, ly0 = 0, lp0 = 0, seeT = 0, free = 0, flick = false, calm = 0, gone = 0, steady = 0, nearT = 0, wide = false, was = false, sx = 0, sy = 0, old = null, oldT = 0, side = 0, level = 0;
  const part = (t, head) => t.pos ? v.copy(t.pos) : v.copy(t.rig ? head ? t.rig.j.headC : t.rig.j.chest : t.position);
  const off = t => { part(t, t.peek); const r = Math.max(0.3, v.distanceTo(eye)); return { r, y: wrap(Math.atan2(-(v.x - eye.x), -(v.z - eye.z)) - p.yaw), p: Math.asin((v.y - eye.y) / r) - p.pitch }; };
  // the chest when it shows, otherwise the head above the cover
  const seen = t => { part(t, false); if (ctx.physics.lineOfSight(eye, v)) { t.peek = false; return true; } if (t.pos || !t.rig) return false; part(t, true); return t.peek = ctx.physics.lineOfSight(eye, v); };
  function pick(cone, not, dir) { // the visible enemy nearest to the middle of the view; closer enemies count for a little more
    let best = null, bs = 1e9; const look = (t, max, air) => { if (!t.alive || t === not || t.pos === null || t.on === false) return; const o = off(t); if (o.r > max) return;
      const a = Math.hypot(o.y, o.p * (T && air ? 0.5 : 1)), c = !T ? cone : air ? Math.max(cone, 0.7) : o.r < 6 && Math.abs(o.p) < 0.8 ? Math.max(cone, 1.25) : cone, s = a + o.r * 0.0035 + (air && T ? 0.12 : 0) + (dir && o.y * dir < 0 ? 0.5 : 0); if (a < c + 0.6 / o.r && s < bs && seen(t)) { bs = s; best = t; } };
    for (const e of ctx.enemies.list) look(e, 70, false); for (const d of ctx.drones.list) look(d, 75, true); look(ctx.drones.heli, 95, true); return best;
  }
  A.reset = () => { A.target = A.near = old = null; A.held = free = steady = sx = sy = oldT = level = A.far = A.none = 0; };
  // lx, ly: how far the player turned this frame, in radians. Returns the share of that turn to apply
  A.step = (dt, firing, lx, ly, moving) => {
    if (!ctx.assist || !p.alive) { A.target = null; A.on = false; A.none = 0; return 1; }
    const w = ctx.weapons.state, scoped = w.scope > 0.5, turn = Math.hypot(lx, ly); free -= dt; seeT -= dt; oldT -= dt;
    const cone = T ? 0.42 : 0.075, let_go = T ? 0.13 : 0.1;
    if (seeT <= 0) { seeT = 0.08; A.near = oldT > 0 ? pick(T ? 0.9 : cone * 2, old, side) : pick(scoped ? cone * 0.5 : cone); if (T && wide && !A.near && !scoped) A.near = pick(0.95); if (A.target && !seen(A.target)) gone += 0.08; else gone = Math.max(0, gone - 0.04); A.hidden = !!A.target && gone > 0.1; }
    if (firing && !was) { wide = true; if (oldT <= 0) seeT = 0; } was = firing; if (!firing || A.target) wide = false;
    if (!firing || A.target && (!A.target.alive || gone > 0.26)) { if (T && A.target?.pos && !A.target.alive) level = 0.6; A.target = null; }
    if (firing && !A.target && free <= 0 && A.near?.alive) { A.target = A.near; steady = sx = sy = 0; A.held = 0; }
    // one flick moves on once, however long it is; a trembling or slowly drifting thumb does not count, because its moves cancel out or fade
    calm = turn < 0.0025 ? calm + dt : 0; if (calm > 0.07) flick = false;
    if (A.target) {
      const o = off(A.target), to = A.held < 0.3 && o.y * lx <= 0 && Math.abs(o.y) > 0.03;
      if (to || flick) sx = sy = steady = 0; else { const k = Math.exp(-dt / 0.35); sx = sx * k + lx; sy = sy * k + ly; steady = Math.hypot(sx, sy) > let_go * 0.45 ? steady + dt : 0; }
      if (Math.hypot(sx, sy) > let_go || T && steady > 0.8) { old = A.target; oldT = 0.7; side = Math.abs(sx) > Math.abs(sy) * 0.6 ? -Math.sign(sx) : 0; flick = T; free = 0.05; A.target = null; A.near = null; seeT = 0; steady = sx = sy = 0; }
    }
    // someone close and in view matters more than a far target
    if (T && A.target && oldT <= 0 && !flick && !scoped && (nearT -= dt) <= 0) { nearT = 0.25; const r0 = off(A.target).r; let b = null, br = Math.min(8, r0 * 0.5); for (const e of ctx.enemies.list) if (e.alive && e !== A.target) { const o = off(e); if (o.r < br && Math.abs(o.y) < 1 && Math.abs(o.p) < 0.8 && seen(e)) { b = e; br = o.r; } } if (b) { A.target = b; A.held = 0; steady = sx = sy = 0; } }
    if (!A.target) led = null;
    A.none = firing && !A.target ? A.none + dt : 0;
    const t = A.target || (free <= 0 && oldT <= 0 ? A.near : null); A.on = !!A.target;
    if (level > 0) { level -= dt; if (t?.alive || turn > 0.002) level = 0; else p.pitch *= Math.exp(-5 * dt); } // the drone is down: the view comes back to the ground
    if (!t?.alive) { A.range = 99; A.far = 0; return 1; }
    const o = off(t), a = Math.hypot(o.y, o.p), soft = (T ? 0.05 : 0.018) + (T ? 0.9 : 0.5) / o.r; A.range = o.r; A.err = a; A.far = A.target && o.r > 18 ? A.far + dt : 0;
    if (A.target) { // keep pace with a target that crosses, or that the player runs past, instead of trailing behind it
      const by = o.y + p.yaw, bp = o.p + p.pitch; if (led === A.target) { const d = wrap(by - ly0), e = bp - lp0; if (Math.abs(d) < 0.12 && Math.abs(e) < 0.08) { p.yaw += d; p.pitch += e; o.y -= Math.abs(o.y) > Math.abs(d) ? d : 0; } } led = A.target; ly0 = by; lp0 = bp;
      A.held += dt; const k = 1 - Math.exp(-(T ? A.held < 0.35 ? 17 : 12 : A.held < 0.25 ? 9 : 7) * dt), m = (T ? o.r < 6 ? 6 : a > 0.45 ? 2.8 : 4 : 6) * Math.min(1, 0.35 + A.held * 8) * dt; if (A.hidden) return T ? 0.7 : 0.8; p.yaw += clamp(o.y * k, m); p.pitch += clamp(o.p * k, m); return flick ? 0.15 : T ? 0.5 : 0.8; }
    if (a < soft && (turn > 0 || moving || w.ads > 0.5)) { const k = 1 - Math.exp(-(T ? 4.5 : w.ads > 0.5 ? 2.2 : 0.8) * dt); p.yaw += o.y * k; p.pitch += o.p * k * 0.8; return T ? 0.5 : 0.72; }
    return 1;
  };
  return A;
}
