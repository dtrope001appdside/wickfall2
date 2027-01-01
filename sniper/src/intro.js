// The opening scene: the commander speaks to the team, the team cheers and gets ready, and the last shot ends behind the player's eyes.
// The sound is one recording (voice/intro-*.mp3). Everything on screen follows its clock, so the picture can never run away from the words.
import * as THREE from 'three';
import { MAP, NIGHT } from './map.js';
import { INTRO } from './intro-lines.js';
import { clamp, damp, lerp, wrap } from './enemies-rig.js';
const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const HAND = { // wrist places measured from the chest, right hand [x, y, z]; the left hand mirrors x
  rest: [0.3, -0.27, -0.06], low: [0.25, -0.12, -0.28], tell: [0.27, 0.04, -0.36], open: [0.4, 0.06, -0.28], back: [0.5, 0.24, 0.16], side: [0.62, 0.2, -0.16], point: [0.16, 0.16, -0.55], fist: [0.25, 0.66, -0.16], ear: [0.21, 0.42, 0.02]
};
export function createIntro(ctx, { resize, back }) {
  const D = INTRO[MAP.id], { scene, camera } = ctx, box = $('intro'), say = $('introSay'), dark = $('introDark'), at = {}, to = {};
  for (const [id, a, b] of D.lines) { at[id] = a; to[id] = b; }
  const P = ctx.world.playerSpawn, run = at.m + 0.55, prep = at.m + 2.05, prep2 = prep + 1.95, home = D.end - 1.75, END = D.end, C0 = V(0, 0, 32.4), men = [];
  const torch = camera.children.find(o => o.isSpotLight), glow = torch?.intensity; // the player's lamp is far too bright on a face a metre away
  let clock = null, t = 0, wait = 0, done = null, armed = 0, leaving = 0, cmd = null, shot = null, line = null, beat = 0, sounds = [];
  const cmdR = V(...HAND.rest), cmdL = V(-HAND.rest[0], HAND.rest[1], HAND.rest[2]), from = V(), look = V(), want = V();
  // ---- people
  function man(x, z, yaw, tint, band) {
    const body = ctx.enemies.makeBody(), u = body.mesh.material.userData.u, m = { body, rig: body.rig, position: V(x, 0, z), vel: V(), yaw, n: men.length, r: Math.random(), goal: null, raise: 0 };
    u.uFade.value = 0; if (u.uWound) u.uWound.value = 0; u.uTint.value.setRGB(...tint); u.uBand?.value.setRGB(...band); u.uLift.value = 0.35;
    m.o = { position: V(x, 0, z), vel: m.vel, yaw, aimYaw: yaw, aimPitch: 0, aiming: false, crouch: false, sprint: false, reload: -1, look: yaw, side: 0, alert: 1, raise: 0, pump: 0, plant: p => { if (t > at.L) ctx.audio.play('footstep', { position: p.clone(), volume: 0.9 }); } };
    body.rig.reset('rifleman', m.position, yaw); body.mesh.visible = body.mesh.castShadow = true; men.push(m); return m;
  }
  function cast() {
    const blue = [0.05, 0.42, 1], T = [[-2.75, 36.1], [-1.65, 36.75], [-0.62, 36.2], [0.72, 36.7], [1.72, 36.1], [2.8, 36.6], [-2.2, 37.9], [1.2, 38]].slice(0, ctx.touch ? 6 : 8);
    for (const [x, z] of T) { const k = 0.9 + Math.random() * 0.2; man(x, z, Math.atan2(x - C0.x, z - C0.z), [0.62 * k, 0.86 * k, 0.92 * k], blue); }
    // where each one runs when the talking is over: behind the sandbags, left and right
    const G = [[-5.2, 32.9], [-3.9, 32.3], [-2.9, 30.6], [4.4, 30.5], [5.6, 30.4], [6.8, 31.2], [-7.5, 31], [8.6, 30]]; men.forEach((m, i) => { m.goal = V(G[i][0], 0, G[i][1]); });
    cmd = man(C0.x, C0.z, PI, [0.42, 0.46, 0.5], [1, 0.62, 0.12]); cmd.o.free = { R: cmdR, L: cmdL }; cmd.goal = V(3, 0, 27);
  }
  const level = s => { const q = s * 20 - 0.5, i = Math.floor(q), L = D.level; return lerp(+(L[i] || 0), +(L[i + 1] || 0), q - i) / 9; };
  const inl = (...ids) => ids.some(i => t >= at[i] - 0.15 && t < to[i] + 0.25);
  // ---- what the commander does with the hands
  function gesture() {
    if (t < at.a) return ['rest', 'rest']; if (inl('a')) return ['side', 'rest']; if (inl('b')) return t < at.b + 1.6 ? ['low', 'rest'] : ['tell', 'low'];
    if (inl('c')) return t < at.c + 1.9 ? ['open', 'open'] : t < at.c + 3.2 ? ['tell', 'rest'] : ['low', 'tell']; if (inl('d')) return t < at.d + 2.5 ? ['point', 'rest'] : ['back', 'rest'];
    if (inl('e')) return t < at.e + 1.1 ? ['tell', 'rest'] : ['open', 'open']; if (inl('f')) return ['point', 'low']; if (inl('g')) return ['rest', 'side']; if (inl('h')) return ['side', 'rest']; if (inl('i')) return ['point', 'rest'];
    if (inl('j')) return ['open', 'open']; if (inl('k')) return ['rest', 'ear']; if (t >= at.l - 0.1 && t < to.l - 0.55) return ['tell', 'low']; if (t >= to.l - 0.55 && t < at.m - 0.2) return ['fist', 'rest']; if (t >= at.m - 0.2) return ['side', 'low']; return ['rest', 'rest'];
  }
  function people(dt) {
    const lev = clock || ctx.testIntro ? level(t) : inl('a', 'b', 'c', 'd', 'e', 'f') ? 0.4 : 0; beat = damp(beat, lev, 14, dt);
    for (const m of men) {
      const o = m.o, boss = m === cmd; let vx = 0, vz = 0, yaw = boss ? PI : Math.atan2(m.position.x - cmd.position.x, m.position.z - cmd.position.z), turn = 0, pitch = 0; const late = m.n * 0.09;
      if (boss && t < at.g - 0.3) { // a few slow steps while telling the story
        const x = t < at.b ? 0 : t < at.c ? 0.55 : t < at.d ? -0.5 : t < at.e ? 0.1 : 0.3, dx = x - m.position.x; if (Math.abs(dx) > 0.04) vx = clamp(dx * 1.6, -0.75, 0.75);
      } else if (boss && t < run) { const dz = C0.z + (t > at.f ? 0.9 : 0) - m.position.z, dx = -m.position.x; if (Math.abs(dz) > 0.04) vz = clamp(dz * 1.6, -0.9, 0.9); if (Math.abs(dx) > 0.04) vx = clamp(dx * 1.6, -0.7, 0.7); }
      if (t > run + late && m.goal) { const dx = m.goal.x - m.position.x, dz = m.goal.z - m.position.z, l = Math.hypot(dx, dz); if (l > 0.25) { const v = Math.min(4.6, l * 3.2); vx = dx / l * v; vz = dz / l * v; yaw = Math.atan2(-dx, -dz); } else yaw = 0; }
      const k = 1 - Math.exp(-7 * dt); m.vel.x += (vx - m.vel.x) * k; m.vel.z += (vz - m.vel.z) * k; m.position.x += m.vel.x * dt; m.position.z += m.vel.z * dt; const sp = Math.hypot(m.vel.x, m.vel.z);
      m.yaw += clamp(wrap(yaw - m.yaw), -6 * dt, 6 * dt);
      if (boss) {
        const [r, l] = gesture(), up = beat * 0.07, R = HAND[r], L = HAND[l]; want.set(R[0], R[1] + (r === 'rest' ? 0 : up) + (r === 'fist' ? 0.08 * Math.sin(t * 11) : 0), R[2] - (r === 'tell' || r === 'point' ? beat * 0.06 : 0)); cmdR.lerp(want, 1 - Math.exp(-7.5 * dt)); want.set(-L[0], L[1] + (l === 'rest' || l === 'ear' ? 0 : up), L[2]); cmdL.lerp(want, 1 - Math.exp(-7.5 * dt));
        turn = inl('g') ? 0.5 : inl('h') ? -0.5 : inl('k') ? 0.35 : inl('d') && t > at.d + 2.8 && t < at.d + 4.2 ? -0.95 : Math.sin(t * 0.55) * 0.42 * (t < at.f ? 1 : 0.3); pitch = -beat * 0.13 + 0.03; if (t > run) o.free = null;
      } else {
        turn = t > at.g + 0.35 && t < at.h + 0.25 ? 0.95 - 0.1 * m.r : t > at.h + 0.25 && t < at.i + 0.1 ? -0.95 + 0.1 * m.r : Math.sin(t * 0.4 + m.r * 9) * 0.07; if (t > at.i + 0.9 + m.r * 0.5 && t < at.j) pitch = -0.16 * Math.max(0, Math.sin((t - at.i) * 7)); /* a nod */ if (t > at.J - 0.05 && t < to.J) pitch = 0.2 * Math.sin((t - at.J) * 8);
        const J = t > at.J - 0.05 + m.r * 0.05 && t < to.J ? 0 : t > at.K - 0.08 + m.r * 0.05 && t < to.K ? 0.85 : t > at.L - 0.15 + m.r * 0.25 && t < at.m + 0.1 + m.r * 0.3 ? 1 : 0; m.raise += clamp(J - m.raise, -3.2 * dt, 4.6 * dt); o.raise = m.raise; o.pump = m.raise > 0.6 ? Math.sin(t * (9 + m.r * 2.5) + m.r * 6) : 0;
      }
      const hop = !boss && t > at.L + 0.1 && t < at.m ? Math.abs(Math.sin(t * (4.6 + m.r) + m.r * 6)) * 0.045 * (m.n % 3 !== 1) : 0; o.position.set(m.position.x, hop, m.position.z);
      o.sprint = sp > 2.5; o.yaw = o.aimYaw = m.yaw; o.look = damp(o.look, m.yaw + turn * (sp > 2 ? 0 : 1), 7, dt); o.look = m.yaw + wrap(o.look - m.yaw); o.aimPitch = damp(o.aimPitch, pitch, 12, dt); o.crouch = o.aiming = false; o.reload = -1;
      if (t > run + 1.2 && sp < 1) { o.crouch = true; o.aiming = true; }
      if (t > prep - 0.1 && m === A) { o.crouch = true; o.aiming = t > prep + 2; o.reload = clamp((t - prep + 0.15) / 1.95, 0, 1); if (o.reload >= 1) o.reload = -1; }
      if (t > prep2 - 0.2 && m === B) { o.crouch = false; o.aiming = t > prep2 + 0.35; }
      m.rig.pose(o, dt); const b = m.body.mesh; b.boundingSphere.center.copy(m.rig.j.pelvis); b.boundingSphere.radius = 1.9; const d = camera.position.distanceTo(m.rig.j.pelvis); b.geometry = ctx.enemies.geo.rifleman[d < (ctx.touch ? 5 : 10) ? 0 : 1];
    }
  }
  let A = null, B = null; // the two seen close while they get ready
  // ---- camera: [from second, place, looks at, lens] to [place, looks at, lens]. Shots are cut on the words
  const S = () => [
    [0, [6.4, 4.6, 42.4], [0, 1.2, 33.5], 44, [3.5, 1.95, 39.9], [0, 1.45, 32.6], 38],
    [at.b - 0.25, [-1.35, 1.35, 35.2], [0.35, 1.52, 32.4], 36, [-0.75, 1.42, 34.7], [0.5, 1.56, 32.4], 32],
    [at.c - 0.1, [-3.4, 1.72, 38.4], [0.3, 1.45, 32.8], 30, [-2.2, 1.7, 38.7], [-0.3, 1.45, 32.8], 30],
    [at.c + 2.75, [-2.6, 1.6, 34.5], [-2.3, 1.55, 36.4], 34, [-1.2, 1.6, 34.5], [-0.9, 1.56, 36.4], 34],
    [at.d - 0.2, [2.1, 1.25, 35.1], [-0.35, 1.6, 32.2], 40, [1.75, 1.2, 34.7], [-0.15, 1.75, 31.6], 40],
    [at.e - 0.15, [3.5, 1.5, 34.4], [1.7, 1.52, 36.3], 30, [2.2, 1.5, 34.3], [0.9, 1.53, 36.5], 30],
    [at.f - 0.1, [0.75, 1.5, 35.1], [0.25, 1.6, 32.9], 30, [0.5, 1.52, 34.9], [0.1, 1.63, 33.2], 26],
    [at.g - 0.15, [0.3, 1.72, 33.95], [0.05, 1.42, 36.5], 58, [0.05, 1.7, 34.15], [0.05, 1.44, 36.5], 56],
    [at.i - 0.05, [-0.55, 1.55, 34.9], [0.02, 1.62, 33.3], 34, [-0.35, 1.55, 34.65], [0.02, 1.64, 33.3], 30],
    [at.J - 0.03, [1.9, 1.15, 34.1], [-0.4, 1.5, 36.5], 46, [1.7, 1.15, 34.2], [-0.4, 1.52, 36.5], 44],
    [at.k - 0.08, [0.55, 1.58, 34.75], [-0.02, 1.64, 33.3], 32, [0.5, 1.58, 34.65], [-0.02, 1.64, 33.3], 30],
    [at.K - 0.04, [-1.9, 1.0, 34.2], [0.3, 1.66, 36.5], 50, [-1.6, 0.95, 34.3], [0.3, 1.72, 36.5], 47],
    [at.l - 0.1, [0.5, 1.2, 35], [0, 1.72, 33.3], 42, [0.35, 1.1, 34.75], [0, 1.85, 33.3], 42],
    [at.L + 0.05, [1.2, 1.5, 40.6], [0, 2.05, 33.4], 44, [0.3, 1.35, 40.2], [0, 2.15, 33.4], 42],
    [at.L + 1.7, [-2.9, 0.8, 34.3], [0.5, 1.75, 36.6], 54, [-1.3, 0.75, 33.9], [0.3, 1.8, 36.6], 54],
    [at.m - 0.05, [2.3, 1.6, 35.6], [0, 1.5, 33.3], 42, [2.5, 1.5, 36.2], [0.2, 1.4, 33], 46],
    [run + 0.35, [0.2, 0.55, 30.6], [-0.4, 1.35, 36], 52, [0.1, 0.5, 30.2], [-0.5, 1.2, 35], 52],
    [prep, 'A'], [prep2, 'B'],
    [home, [1.5, 3.2, 42.6], [0, 1.5, 30], 52, [P.x, P.y + 1.62, P.z], [P.x, P.y + 1.62, P.z - 10], ctx.baseFov]
  ];
  const e3 = new THREE.Euler(0, 0, 0, 'YXZ');
  function film(raw) {
    let i = shot.length - 1; while (i > 0 && t < shot[i][0]) i--; const s = shot[i], a = s[0], b = shot[i + 1]?.[0] ?? END, k = clamp((t - a) / (b - a), 0, 1); let fov;
    if (typeof s[1] === 'string') { // close work: from the side, at the height of the hands
      const m = s[1] === 'A' ? A : B, y = m.yaw, f = [-Math.sin(y), -Math.cos(y)], r = [Math.cos(y), -Math.sin(y)], c = m.rig.j.chest, near = s[1] === 'A' ? [1.3, -1.15, 0.14] : [1.0, 0.75, 0.2]; from.set(c.x + f[0] * near[0] + r[0] * near[1], c.y + near[2], c.z + f[1] * near[0] + r[1] * near[1]).lerp(c, 0.1 * k); look.copy(s[1] === 'A' ? c : m.rig.j.headC); look.x += f[0] * 0.15; look.z += f[1] * 0.15; if (s[1] === 'A') look.y += 0.08; fov = 42;
    } else { const q = i === shot.length - 1 ? smooth(k) : i === 0 ? smooth(k * 0.5 + 0.5) * 2 - 1 : k; from.set(...s[1]).lerp(want.set(...s[4]), q); look.set(...s[2]).lerp(want.set(...s[5]), q); fov = lerp(s[3], s[6], q); }
    const sh = (t > at.L && t < at.m ? 0.008 : 0.0028) * (i === shot.length - 1 ? 1 - k : 1), T = t * 1.3; want.subVectors(look, from); const yaw = Math.atan2(-want.x, -want.z) + Math.sin(T * 1.7) * sh + Math.sin(T * 4.1 + 2) * sh * 0.5, pitch = Math.atan2(want.y, Math.hypot(want.x, want.z)) + Math.sin(T * 2.3 + 1) * sh + Math.sin(T * 5.3) * sh * 0.4;
    ctx.setView(from.x, from.y, from.z, yaw, pitch); if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.position.copy(from); camera.quaternion.setFromEuler(e3.set(pitch, yaw, 0)); camera.updateMatrixWorld(true);
  }
  function words() {
    let l = null; for (const q of D.lines) if (q[3] && t >= q[1] - 0.05 && t < q[2] + 0.35) l = q; if (l === line) return; line = l; say.classList.toggle('on', !!l); if (l) { say.textContent = l[3]; say.classList.toggle('team', !l[4]); }
  }
  // ---- run
  function play(then) {
    done = then; t = 0; wait = 0; armed = 0; leaving = 0; clock = null; line = null; ctx.game.state = 'intro'; men.length = 0; cast(); A = men[1]; B = men[3]; shot = S();
    sounds = [[run + 0.1, 'switch'], [prep + 0.05, 'reloadOut'], [prep + 1.0, 'reloadIn'], [prep + 1.5, 'bolt'], [prep2 + 0.3, 'switch'], [prep2 + 1.1, 'boltPull']];
    $('menu').hidden = true; box.hidden = false; dark.style.opacity = 1; say.className = ''; document.activeElement?.blur?.(); ctx.audio.resume(); ctx.audio.setPaused(false); ctx.audio.setVolume(+$('vol').value); ctx.audio.scene?.load(new URL(`../voice/intro-${MAP.id}.mp3`, import.meta.url)); ctx.audio.scene?.decode(); ctx.war.start(); resize(); update(0.016, 0.016);
  }
  function update(raw, dt) {
    if (ctx.game.state !== 'intro') return; armed += raw;
    if (leaving) { leaving += raw; dark.style.opacity = clamp(leaving / 0.22, 0, 1); if (leaving > 0.26) { finish(); return; } }
    const sc = ctx.audio.scene; if (!clock && !wait) { if (sc?.ready) clock = sc.start(0); else if (!sc || sc.failed || armed > 4) wait = 1; } // no sound after four seconds: the scene plays with its words on screen
    const old = t; if (clock) { const c = clock.time; t = c > t ? Math.max(t, c) : t; } else if (wait) t += Math.min(raw, 0.25);
    const d = clamp(t - old, 0, 0.1); if (d > 0 || armed < 0.1) { const n = Math.ceil(Math.max(d, 1e-3) / 0.034); for (let i = 0; i < n; i++) people(Math.max(d, 1e-3) / n); }
    film(raw); words(); if (torch) torch.intensity = glow * (t > home ? smooth((t - home) / 1.5) : 0.2); ctx.war.update(dt); while (sounds.length && t >= sounds[0][0]) ctx.audio.play(sounds.shift()[1]);
    if (!leaving) { dark.style.opacity = t < 1.2 ? 1 - smooth(t / 1.2) : t > END - 0.16 ? clamp((t - END + 0.16) / 0.14, 0, 1) : 0; if (t >= END) finish(); }
  }
  function finish() {
    clock?.stop(); clock = null; ctx.game.state = 'menu'; for (const m of men) { scene.remove(m.body.mesh); m.body.mesh.material.dispose(); m.rig.skeleton.dispose(); } men.length = 0; cmd = A = B = null;
    if (torch) torch.intensity = glow; camera.fov = ctx.baseFov; camera.updateProjectionMatrix(); say.className = ''; const f = done; done = null; f?.(); back();
    dark.style.opacity = 1; box.style.pointerEvents = 'none'; for (const e of box.children) if (e !== dark) e.hidden = true; dark.style.transition = 'opacity .35s'; requestAnimationFrame(() => requestAnimationFrame(() => { dark.style.opacity = 0; })); setTimeout(() => { box.hidden = true; }, 600);
  }
  function skip() { if (ctx.game.state !== 'intro' || leaving || armed < 0.4) return; leaving = 0.001; } // the press on Play must not skip at once
  box.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!ctx.touch && ctx.game.state === 'intro' && armed >= 0.4 && !document.pointerLockElement) { try { $('view').requestPointerLock()?.catch?.(() => {}); } catch {} } skip(); });
  addEventListener('mousedown', () => skip());
  addEventListener('keydown', e => { if (ctx.game.state !== 'intro' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /^(Alt|Control|Meta|Shift|Audio|Volume)/.test(e.key)) return; e.preventDefault(); skip(); });
  return { play, update, skip, preload() { ctx.audio.scene?.load(new URL(`../voice/intro-${MAP.id}.mp3`, import.meta.url)); }, get t() { return t; }, set t(v) { t = v; }, END, at };
}
