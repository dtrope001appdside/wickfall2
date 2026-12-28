import * as THREE from 'three';
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export function createPlayer(ctx) {
  const p = { position: new THREE.Vector3(), velocity: new THREE.Vector3(), eye: new THREE.Vector3(), yaw: 0, pitch: 0, grounded: true, crouching: false, sprinting: false, sliding: false, bob: 0, speed: 0, health: 100, alive: true, melee: 0, perks: {} };
  let eyeH = 1.68, dip = 0, roll = 0, slideT = 0, slideCd = 0, sinceHurt = 99, shake = 0, rp = 0, ry = 0, step = 0, air = 0, vyPrev = 0, coyote = 0, deathT = 0, beat = 0, meleeT = 9, struck = true;
  const slideDir = new THREE.Vector3();
  // ---- rifle-butt strike: 0.5 s, 2 m reach, with a short lunge towards whoever is in front
  const MELEE = 0.5, REACH = 2.1, _o = new THREE.Vector3(), _d = new THREE.Vector3(), _r = new THREE.Vector3();
  const aimed = max => { // nearest enemy in a narrow fan around the view direction
    let best = null; const w = ctx.physics.raycast((_o.copy(p.eye)), look(0, 0), max);
    for (const [a, b] of [[0, 0], [-0.14, 0], [0.14, 0], [-0.3, 0], [0.3, 0], [0, -0.25], [0.16, -0.25], [-0.16, -0.25], [0, -0.5]]) { const h = ctx.enemies.raycast(_o, look(a, b), max); if (h && (!best || h.distance < best.distance) && ctx.physics.lineOfSight(_o, h.point)) { best = h; best.dir = _r.clone(); } }
    return { best, wall: w };
  };
  function look(a, b) { const y = p.yaw + a, x = Math.max(-1.5, Math.min(1.5, p.pitch + b)); return _r.set(-Math.sin(y) * Math.cos(x), Math.sin(x), -Math.cos(y) * Math.cos(x)); }
  function strike() {
    const { best, wall } = aimed(REACH); p.addShake(best ? 0.28 : 0.08);
    if (best) { const killed = ctx.enemies.damage(best.enemy, 125, { part: 'body', dir: best.dir, point: best.point, force: 3 }); ctx.events.emit('hit', { part: 'body', killed, melee: true }); ctx.audio.play('land', { volume: 1, pitch: 1.3 }); }
    else if (wall && wall.distance < 1.5) { ctx.fx.impact(wall.point, wall.normal, wall.material); ctx.audio.play(wall.material === 'metal' ? 'impactMetal' : wall.material === 'wood' ? 'impactWood' : 'impactConcrete', { position: wall.point, volume: 0.8 }); }
  }
  // Called around weapons.update: the weapon is busy during a strike, and its viewmodel swings on top of its own pose
  p.meleeHold = on => { const I = ctx.input; if (on) { if (p.melee <= 0) return; p.held = [I.fire, I.ads]; I.fire = I.ads = I.firePressed = I.grenadePressed = false; } else if (p.held) { [I.fire, I.ads] = p.held; p.held = null; } };
  const KEY = [[0, 0, 0, 0, 0, 0, 0], [0.09, 0.03, -0.01, 0.07, 0.10, -0.25, -0.10], [0.17, -0.10, 0.045, -0.13, 0.12, 1.05, 0.42], [0.24, -0.12, 0.03, -0.12, 0.05, 1.15, 0.45], [0.5, 0, 0, 0, 0, 0, 0]], PIV = new THREE.Vector3(0.09, -0.12, -0.28);
  p.poseMelee = () => {
    const root = ctx.weapons.debug?.root; if (!root) return; if (meleeT >= MELEE) { if (p.posed) { root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); p.posed = false; } return; }
    let i = 0; while (i < KEY.length - 2 && KEY[i + 1][0] < meleeT) i++; const a = KEY[i], b = KEY[i + 1]; let k = Math.min(1, (meleeT - a[0]) / (b[0] - a[0])); k = i === 1 ? k * k : k * k * (3 - 2 * k); const v = j => a[j] + (b[j] - a[j]) * k;
    root.rotation.set(v(4), v(5), v(6), 'YXZ'); _d.copy(PIV).applyEuler(root.rotation); root.position.set(PIV.x - _d.x + v(1), PIV.y - _d.y + v(2), PIV.z - _d.z + v(3)); p.posed = true;
  };
  p.reset = (pos, yaw) => { p.position.copy(pos); p.velocity.set(0, 0, 0); p.yaw = yaw; p.pitch = 0; p.health = 100; p.alive = true; p.perks = {}; p.melee = 0; meleeT = 9; struck = true; p.sliding = p.crouching = p.sprinting = false; eyeH = 1.68; dip = roll = shake = rp = ry = deathT = slideT = 0; };
  p.damage = (n, from) => {
    if (!p.alive || ctx.god || ctx.game.state !== 'play') return;
    n *= p.perks.armour ? 0.75 : 1; p.health -= n * ctx.game.difficulty; sinceHurt = 0; p.addShake(Math.min(0.5, n / 60)); ctx.audio.play('hurt'); ctx.events.emit('playerHurt', { amount: n, from });
    if (p.health <= 0) { p.health = 0; p.alive = false; ctx.events.emit('playerDied', {}); }
  };
  p.addRecoil = (a, b) => { const k = ctx.touch ? 0.65 : 1; rp += a * k; ry += b * k; };
  p.addShake = v => { shake = Math.min(1, shake + v); };
  p.update = dt => {
    const I = ctx.input, K = I.keys, vel = p.velocity;
    if (p.alive) {
      const ads = ctx.weapons.state.ads, s = 0.0021 * ctx.sensitivity * (ctx.camera.fov / 75);
      p.yaw -= I.lookX * s; p.pitch = Math.max(-1.5, Math.min(1.5, p.pitch - I.lookY * s));
      // recoil is applied quickly, and part of it settles back
      const k = 1 - Math.exp(-22 * dt); p.pitch = Math.min(1.5, p.pitch + rp * k); p.yaw += ry * k; rp -= rp * k; ry -= ry * k;
      if (I.meleePressed && meleeT > MELEE + 0.15) {
        meleeT = 0; struck = false; p.sliding = false; ctx.audio.play('grenadeThrow', { volume: 0.9, pitch: 0.8 });
        const t = aimed(3.6).best; if (t && p.grounded) { const gap = Math.max(0, t.distance - 1.1), dx = t.point.x - p.position.x, dz = t.point.z - p.position.z, l = Math.hypot(dx, dz) || 1; vel.x = dx / l * Math.min(11, 2 + gap * 7); vel.z = dz / l * Math.min(11, 2 + gap * 7); }
        else if (p.grounded) { vel.x -= Math.sin(p.yaw) * 2.2; vel.z -= Math.cos(p.yaw) * 2.2; }
      }
      meleeT += dt; p.melee = Math.max(0, MELEE - meleeT); if (!struck && meleeT >= 0.17) { struck = true; strike(); }
      let mx = (K.has('KeyD') ? 1 : 0) - (K.has('KeyA') ? 1 : 0), mz = (K.has('KeyS') ? 1 : 0) - (K.has('KeyW') ? 1 : 0);
      if (I.stick) { mx = I.stick.x; mz = I.stick.y; }
      const l = Math.max(1, Math.hypot(mx, mz)); mx /= l; mz /= l;
      const c = Math.cos(p.yaw), sn = Math.sin(p.yaw), wx = mx * c + mz * sn, wz = -mx * sn + mz * c;
      const wantCrouch = K.has('KeyC'); slideCd -= dt;
      p.sprinting = (K.has('ShiftLeft') || K.has('ShiftRight')) && mz < -0.5 && !p.crouching && !p.sliding && ads < 0.3 && !I.fire && p.melee <= 0;
      if (wantCrouch && !p.crouching && p.sprintT > 0.25 && p.grounded && slideCd <= 0) { p.sliding = true; slideT = 0.75; slideCd = 1.3; slideDir.set(wx, 0, wz); ctx.audio.play('slide'); }
      p.sprintT = p.sprinting ? (p.sprintT || 0) + dt : 0;
      if (p.sliding) { slideT -= dt; if (slideT <= 0 || !wantCrouch) p.sliding = false; }
      const was = p.crouching; p.crouching = wantCrouch;
      if (was && !wantCrouch) { p.eye.set(p.position.x, p.position.y + 0.9, p.position.z); const up = ctx.physics.raycast(p.eye, new THREE.Vector3(0, 1, 0), 1); if (up) p.crouching = true; }
      const top = (p.sprinting ? 7.2 : p.crouching ? 2.4 : 4.7 * (1 - 0.42 * ads)) * (p.perks.light ? 1.1 : 1);
      if (p.sliding) { const v = 4 + 6.5 * (slideT / 0.75); vel.x = slideDir.x * v; vel.z = slideDir.z * v; }
      else { const a = p.grounded ? meleeT < 0.2 ? 3 : 13 : 2.2; vel.x = damp(vel.x, wx * top, a, dt); vel.z = damp(vel.z, wz * top, a, dt); }
      coyote = p.grounded ? 0.1 : coyote - dt;
      if (K.has('Space') && coyote > 0 && !p.jumpHeld) { vel.y = 6.1; coyote = 0; p.sliding = false; ctx.audio.play('jump'); }
      p.jumpHeld = K.has('Space');
      roll = damp(roll, -mx * 0.012 + (p.sliding ? 0.06 : 0), 8, dt);
      sinceHurt += dt; if (sinceHurt > (p.perks.medic ? 3 : 4.5)) p.health = Math.min(100, p.health + (p.perks.medic ? 40 : 28) * dt);
      if (p.health < 35) { beat -= dt; if (beat <= 0) { beat = 0.9; ctx.audio.play('heartbeat'); } }
    } else { vel.x = damp(vel.x, 0, 5, dt); vel.z = damp(vel.z, 0, 5, dt); deathT += dt; meleeT += dt; p.melee = 0; roll = damp(roll, 0.9, 3, dt); }
    vel.y -= 17 * dt; vyPrev = vel.y;
    const wasG = p.grounded; p.grounded = ctx.physics.move(p.position, vel, dt, 0.35, p.crouching ? 1.15 : 1.8).grounded;
    p.position.x = Math.max(-46, Math.min(46, p.position.x)); p.position.z = Math.max(-46, Math.min(46, p.position.z));
    if (!p.grounded) air += dt; else { if (!wasG && air > 0.25) { dip = Math.min(0.28, -vyPrev * 0.022); ctx.audio.play('land'); } air = 0; }
    p.speed = Math.hypot(vel.x, vel.z);
    if (p.grounded && !p.sliding) { p.bob += p.speed * dt * 1.55; step += p.speed * dt; if (step > (p.sprinting ? 2.6 : 2)) { step = 0; ctx.audio.play('footstep', { volume: p.crouching ? 0.3 : p.sprinting ? 1 : 0.6 }); } }
    dip = damp(dip, 0, 9, dt); shake = Math.max(0, shake - 1.6 * dt);
    eyeH = damp(eyeH, !p.alive ? 0.35 : p.sliding ? 0.85 : p.crouching ? 1.02 : 1.68, p.alive ? 13 : 4, dt);
    const amp = Math.min(1, p.speed / 7) * (1 - 0.8 * ctx.weapons.state.ads), t = ctx.time, sh = shake * shake;
    p.eye.set(p.position.x, p.position.y + eyeH - dip + Math.sin(p.bob * 2) * 0.032 * amp, p.position.z);
    const cam = ctx.camera; cam.position.copy(p.eye);
    cam.rotation.set(p.pitch + sh * 0.05 * Math.sin(t * 47), p.yaw + sh * 0.05 * Math.sin(t * 39 + 1), roll + Math.sin(p.bob) * 0.004 * amp + sh * 0.05 * Math.sin(t * 33 + 2), 'YXZ');
  };
  return p;
}
