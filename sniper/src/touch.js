// Touch controls. The left thumb runs, the right thumb looks and shoots; the game does the rest: it finds the enemy, looks down the sight, reloads, climbs over low cover and strikes at arm's length.
import { createAim } from './aim.js';
const S = d => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
const BUTTONS = [
  ['fire', 'Shoot', S('<circle cx="16" cy="16" r="8.500"/><path d="M16 2.500v8M16 21.500v8M2.500 16h8M21.500 16h8"/><circle class="dot" cx="16" cy="16" r="2.300"/>')],
  ['grenade', 'Grenade', S('<path d="M13 9h6v4h-6zM19 10h5l2 6"/><ellipse cx="16" cy="20" rx="7" ry="8"/>')],
  ['pause', 'Pause', S('<path d="M11 7v18M21 7v18"/>')]
];
export function createTouch(ctx, { pause }) {
  const root = document.getElementById('touch'), I = ctx.input, ptr = new Map(), aim = ctx.aim = createAim(ctx), P = ctx.player;
  root.innerHTML = '<div id="stick"><i></i></div>' + BUTTONS.map(([k, n, s]) => `<button data-b="${k}" aria-label="${n}">${s}</button>`).join('') + `<button data-b="weps" aria-label="Next weapon">${S('<path d="M6 12h18l-5-5M26 20H8l5 5"/>')}</button>`;
  const stick = root.querySelector('#stick'), knob = stick.firstElementChild, btn = k => root.querySelector(`[data-b=${k}]`), R = 50;
  let lx = 0, ly = 0, fire = 0, shownN = -1, autoT = 0, onTarget = false, pulse = 0, sight = 0, shotDue = 0, still = 0, said = -9, autoShot = -9, stuckT = 0, hop = 0, idle = 0, locked = null, wasFar = false;
  const local = e => ctx.toStage(e.clientX, e.clientY);
  const place = (x, y) => { stick.style.left = x + 'px'; stick.style.top = y + 'px'; stick.style.bottom = 'auto'; };
  const home = () => { stick.removeAttribute('style'); stick.classList.remove('on', 'run'); knob.style.transform = ''; I.stick = null; I.keys.delete('ShiftLeft'); };
  const T = {
    reset() { T.release(); aim.reset(); }, get fingers() { return ptr.size; },
    release() { ptr.clear(); home(); fire = sight = shotDue = hop = 0; onTarget = false; I.grenadeHeld = I.fire = I.ads = false; lx = ly = 0; I.keys.delete('Space'); root.querySelectorAll('.on').forEach(e => e.classList.remove('on')); }
  };
  root.addEventListener('pointerdown', e => {
    if (ctx.game.state !== 'play') return; e.preventDefault(); const [x, y] = local(e), b = e.target.closest('button')?.dataset.b, q = { x, y, x0: x, y0: y, b, kind: 'look' };
    if (b) {
      const el = btn(b); el.classList.add('on');
      if (b === 'pause') { el.classList.remove('on'); pause(); return; }
      if (b === 'fire') { fire++; if (!ctx.weapons.state.scoped) I.firePressed = true; }
      else if (b === 'grenade') I.grenadePressed = I.grenadeHeld = true;
    } else if ((ctx.lefty ? x > ctx.W * 0.58 : x < ctx.W * 0.42) && ![...ptr.values()].some(p => p.kind === 'stick')) { q.kind = 'stick'; q.x0 = Math.min(ctx.W - R - 14, Math.max(R + 14, x)); q.y0 = Math.min(ctx.H - R - 14, Math.max(R + 14, y)); place(q.x0, q.y0); stick.classList.add('on'); move(q, x, y); }
    ptr.set(e.pointerId, q);
  });
  function move(q, x, y) {
    let dx = x - q.x0, dy = y - q.y0; const l = Math.hypot(dx, dy); knob.style.transform = `translate(${dx * Math.min(1, R / (l || 1))}px,${dy * Math.min(1, R / (l || 1))}px)`;
    if (l > R * 1.5) { q.x0 += dx * (1 - R * 1.5 / l); q.y0 += dy * (1 - R * 1.5 / l); place(q.x0, q.y0); } // the base follows a thumb that drifts
    const k = Math.max(0, Math.min(1, (l / R - 0.12) / 0.6)) / (l || 1); I.stick = { x: dx * k, y: dy * k };
    const run = l > R * 0.8 && dy < -Math.abs(dx) * 0.65; stick.classList.toggle('run', run); run ? I.keys.add('ShiftLeft') : I.keys.delete('ShiftLeft'); // a full push forward runs
  }
  root.addEventListener('pointermove', e => { // a resting thumb trembles: while locked, small moves add up before they count
    const q = ptr.get(e.pointerId); if (!q) return; const [x, y] = local(e);
    if (q.kind === 'stick') move(q, x, y); else if (q.b !== 'weps') { if (aim.on && Math.hypot(x - q.x, y - q.y) < 1.5) return; lx += x - q.x; ly += y - q.y; } q.x = x; q.y = y;
  });
  const up = e => { const q = ptr.get(e.pointerId); if (!q) return; ptr.delete(e.pointerId); if (q.kind === 'stick') home(); if (!q.b) return; if (q.b === 'fire') { fire = Math.max(0, fire - 1); if (!fire && ctx.weapons.state.scoped && e.type === 'pointerup' && ctx.time - autoShot > 0.9) shotDue = 1.5; } if (q.b === 'grenade') I.grenadeHeld = false; if (q.b === 'weps' && e.type === 'pointerup') I.switchTo = ctx.weapons.cycle(q.x - q.x0 < -28 ? -1 : 1); /* a slide to the left goes back one */ btn(q.b).classList.remove('on'); };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  for (const n of ['touchstart', 'touchmove', 'touchend']) root.addEventListener(n, e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // no emulated mouse clicks, scrolling or zoom
  root.addEventListener('click', e => { if (!e.detail && e.target.closest('[data-b=pause]')) pause(); }); // keyboard and screen readers
  T.look = (x, y) => { lx += x; ly += y; }; // a drag that began on an upgrade card
  ctx.events.on('targetDown', e => { if (e.kind === 'heli' && ctx.weapons.state.index === 4) I.switchTo = 0; });
  const v = P.eye.clone(), d = P.eye.clone();
  T.update = dt => {
    const w = ctx.weapons.state, K = I.keys, rifle = w.scoped, rocket = w.index === 4, shotgun = w.index === 2;
    // looking: a fast swipe turns further, a slow one is exact
    for (const q of ptr.values()) if (q.b === 'fire' && !aim.on && Math.abs(q.x - q.x0) > 40 && (q.x > ctx.W - 22 && q.x > q.x0 || q.x < 22 && q.x < q.x0)) lx += Math.sign(q.x - q.x0) * 420 * dt; // a thumb that has reached the edge keeps turning
    const moved = Math.hypot(lx, ly), gain = 2.7 * (1 + Math.min(1.1, moved / dt / 1500)), s = 0.0021 * ctx.sensitivity * (ctx.camera.fov / 75), hold = fire > 0 || shotDue > 0 || onTarget;
    const share = aim.step(dt, hold && !w.aimNade, lx * gain * s, ly * gain * s, !!I.stick); I.hold = hold; I.lookX += lx * gain * share; I.lookY += ly * gain * share * (aim.on ? 0.8 : 1.15); lx = ly = 0;
    // automatic fire, if the player chose it
    autoT -= dt; if (autoT <= 0) { autoT = 0.06; const t = aim.target || aim.near; onTarget = !!(ctx.autofire && t?.alive && w.mag && !w.aimNade && !rocket && aim.err < 0.09 + 0.7 / aim.range && aim.range < (shotgun ? 14 : 48)); }
    // the sight comes up by itself for a far target, and always for the sniper rifle
    const far = aim.target && aim.range > (I.ads ? 8 : 9.5) && !shotgun; if (hold && !w.aimNade && (rifle || far)) sight = rifle ? 0.45 : 0.55; else sight -= dt; I.ads = sight > 0 && !(P.sprinting && !hold);
    if (rifle && hold && fire && aim.target && aim.range < 9 && !(shotDue > 0)) { I.fire = I.ads = false; sight = 0; pulse -= dt; if (pulse <= 0 && aim.err < 0.05) { I.firePressed = true; pulse = 0.2; } } // close up it shoots from the hip
    else if (rifle) { I.fire = false; if (shotDue > 0) { shotDue -= dt; if (w.ads > 0.93 && (!aim.target || aim.err < 0.02 || shotDue < 0.3)) { I.firePressed = true; shotDue = 0; sight = 0.7; } } else if (fire && w.ads > 0.95 && aim.target && aim.err < 0.012) { if ((still += dt) > 0.5) { I.firePressed = true; still = 0; autoShot = ctx.time; } } else if (onTarget && !fire && w.ads > 0.95 && aim.err < 0.012 && (pulse -= dt) <= 0) { I.firePressed = true; pulse = 0.3; } } // hold: it shoots once the sight has settled. Letting go shoots at once
    else if (rocket && aim.target && !aim.target.pos && aim.range < 10) { I.fire = false; const n = [0, 2, 3, 1].find(i => w.owned[i] && ctx.weapons.debug.ammo[i].mag + ctx.weapons.debug.ammo[i].reserve > 0); if (n !== undefined) I.switchTo = n; } // never a rocket at arm's length
    else { const go = hold && !(aim.hidden && !moved) && aim.none < 0.34; I.fire = go; pulse -= dt; if (go && !w.auto && pulse <= 0) { pulse = 0.16; I.firePressed = true; } } // holding is enough for every weapon
    // an empty magazine, or a quiet moment with a used one, reloads by itself; no rounds left means the next weapon
    idle = hold || aim.near ? 0 : idle + dt; if (!w.reloading && w.reserve && (w.mag === 0 || idle > 1.6 && w.mag < w.magSize * 0.6)) { I.reloadPressed = true; idle = 0; } if (!w.mag && !w.reserve && hold && !w.reloading) { const am = ctx.weapons.debug.ammo, n = [0, 2, 3, 1].find(i => w.owned[i] && am[i].mag + am[i].reserve > 0); if (n !== undefined && n !== w.index) { I.switchTo = n; if (ctx.time - said > 2) { said = ctx.time; ctx.events.emit('feed', { text: w.slots[w.index] + ' empty', ally: true }); } } }
    if (hold && aim.target && !aim.target.pos && aim.range < 1.9 && P.melee <= 0) { I.meleePressed = true; }
    // running into something low climbs over it
    hop -= dt; if (I.stick && P.grounded && Math.hypot(I.stick.x, I.stick.y) > 0.6 && P.speed < 1.6) stuckT += dt; else stuckT = 0;
    if (stuckT > 0.12 && hop <= -0.25) { const c = Math.cos(P.yaw), n = Math.sin(P.yaw), x = I.stick.x * c + I.stick.y * n, z = -I.stick.x * n + I.stick.y * c, l = Math.hypot(x, z) || 1; d.set(x / l, 0, z / l); v.copy(P.position); v.y += 0.55; const low = ctx.physics.raycast(v, d, 1); v.y = P.position.y + 1.32; if (low && !ctx.physics.raycast(v, d, 1.3)) hop = 0.12; else stuckT = -0.2; }
    ctx.tooFar = shotgun && aim.far > 1; if (ctx.tooFar !== wasFar) { wasFar = ctx.tooFar; btn('weps').classList.toggle('pulse', wasFar); }
    hop > 0 ? K.add('Space') : K.delete('Space');
    if (shownN !== w.grenades) { shownN = w.grenades; btn('grenade').dataset.n = shownN; btn('grenade').classList.toggle('none', !shownN); }
    if (locked !== aim.on) { locked = aim.on; btn('fire').classList.toggle('lock', locked); }
  };
  return T;
}
