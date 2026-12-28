// Touch controls: floating stick (left), drag to look (right), buttons, and aim assist.
const S = d => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
const BUTTONS = [
  ['fire', 'Fire', S('<path d="M13 27V13c0-4 1.500-7 3-9 1.500 2 3 5 3 9v14z"/><path d="M12 23h8"/>')], ['fire2', 'Fire', S('<path d="M13 27V13c0-4 1.500-7 3-9 1.500 2 3 5 3 9v14z"/><path d="M12 23h8"/>')],
  ['aim', 'Aim', S('<circle cx="16" cy="16" r="9"/><path d="M16 3v8M16 21v8M3 16h8M21 16h8"/>')], ['reload', 'Reload', S('<path d="M25 16a9 9 0 1 1-3-6.700"/><path d="M23 3v7h-7"/>')],
  ['jump', 'Jump', S('<path d="M7 17l9-9 9 9M7 25l9-9 9 9"/>')], ['crouch', 'Crouch', S('<path d="M7 7l9 9 9-9M7 15l9 9 9-9"/>')],
  ['grenade', 'Grenade', S('<path d="M13 9h6v4h-6zM19 10h5l2 6"/><ellipse cx="16" cy="20" rx="7" ry="8"/>')], ['melee', 'Melee strike', S('<path d="M5 27l5-5M8 20l4 4M11 21L25 5l2 2-14 16z"/>')],
  ['pause', 'Pause', S('<path d="M11 7v18M21 7v18"/>')], ['swap', 'Change weapon', '']
];
export function createTouch(ctx, { pause }) {
  const root = document.getElementById('touch'), I = ctx.input, ptr = new Map();
  root.innerHTML = '<div id="stick"><i></i></div>' + BUTTONS.map(([k, n, s]) => `<button data-b="${k}" aria-label="${n}">${s}</button>`).join('');
  const stick = root.querySelector('#stick'), knob = stick.firstElementChild, btn = k => root.querySelector(`[data-b=${k}]`), R = 52;
  let sx = 0, sy = 0, lx = 0, ly = 0, jump = false, crouch = false, aim = false, fire = 0, wasSlide = false, snap = 0, look = 0, seeT = 0, target = null, autoT = 0, onTarget = false, pulse = 0, shownN = -1;
  const local = e => ctx.toStage(e.clientX, e.clientY);
  const place = (x, y) => { stick.style.left = x + 'px'; stick.style.top = y + 'px'; stick.style.bottom = 'auto'; };
  const home = () => { stick.removeAttribute('style'); stick.classList.remove('on', 'run'); knob.style.transform = ''; I.stick = null; I.keys.delete('ShiftLeft'); };
  const T = {
    reset() { ptr.clear(); home(); jump = crouch = aim = false; fire = 0; lx = ly = snap = 0; root.querySelectorAll('.on').forEach(e => e.classList.remove('on')); },
    release() { ptr.clear(); home(); jump = false; fire = 0; lx = ly = 0; for (const b of root.querySelectorAll('.on')) if (!['aim', 'crouch'].includes(b.dataset.b)) b.classList.remove('on'); I.fire = false; }
  };
  root.addEventListener('pointerdown', e => {
    if (ctx.game.state !== 'play') return; e.preventDefault(); const [x, y] = local(e), b = e.target.closest('button')?.dataset.b, q = { x, y, x0: x, y0: y, b, kind: 'look' };
    if (b) {
      const el = btn(b); el.classList.add('on');
      if (b === 'pause') { el.classList.remove('on'); pause(); return; }
      if (b === 'fire' || b === 'fire2') { fire++; I.firePressed = true; }
      else if (b === 'aim') { aim = !aim; el.classList.toggle('on', aim); if (aim) snap = 0.22; }
      else if (b === 'crouch') { crouch = !crouch; el.classList.toggle('on', crouch); }
      else if (b === 'jump') { jump = true; if (crouch) { crouch = false; btn('crouch').classList.remove('on'); } }
      else if (b === 'reload') I.reloadPressed = true; else if (b === 'grenade') I.grenadePressed = true; else if (b === 'melee') I.meleePressed = true;
      else if (b === 'swap') I.switchTo = 1 - ctx.weapons.state.index;
    } else if (x < ctx.W * 0.42 && ![...ptr.values()].some(p => p.kind === 'stick')) { q.kind = 'stick'; q.x0 = Math.max(R + 14, x); q.y0 = Math.min(ctx.H - R - 14, Math.max(R + 14, y)); place(q.x0, q.y0); stick.classList.add('on'); move(q, x, y); }
    ptr.set(e.pointerId, q);
  });
  function move(q, x, y) {
    let dx = x - q.x0, dy = y - q.y0; const l = Math.hypot(dx, dy); knob.style.transform = `translate(${dx * Math.min(1, R / (l || 1))}px,${dy * Math.min(1, R / (l || 1))}px)`;
    if (l > R * 1.7) { q.x0 += dx * (1 - R * 1.7 / l); q.y0 += dy * (1 - R * 1.7 / l); place(q.x0, q.y0); } // the base follows a thumb that drifts
    const k = Math.max(0, Math.min(1, (l / R - 0.14) / 0.72)) / (l || 1); sx = dx * k; sy = dy * k; I.stick = { x: sx, y: sy };
    const run = l > R * 1.12 && dy < -Math.abs(dx) * 0.9; stick.classList.toggle('run', run); run ? I.keys.add('ShiftLeft') : I.keys.delete('ShiftLeft');
  }
  root.addEventListener('pointermove', e => {
    const q = ptr.get(e.pointerId); if (!q) return; const [x, y] = local(e);
    if (q.kind === 'stick') move(q, x, y); else if (q.b !== 'swap') { lx += x - q.x; ly += y - q.y; } q.x = x; q.y = y;
  });
  const up = e => { const q = ptr.get(e.pointerId); if (!q) return; ptr.delete(e.pointerId); if (q.kind === 'stick') home(); if (!q.b) return; if (q.b === 'fire' || q.b === 'fire2') fire = Math.max(0, fire - 1); if (q.b === 'jump') jump = false; if (q.b !== 'aim' && q.b !== 'crouch') btn(q.b).classList.remove('on'); };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  for (const n of ['touchstart', 'touchmove', 'touchend']) root.addEventListener(n, e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // no emulated mouse clicks, scrolling or zoom
  root.addEventListener('click', e => { if (!e.detail && e.target.closest('[data-b=pause]')) pause(); }); // keyboard and screen readers
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), eye = ctx.player.eye, v = eye.clone(), d = eye.clone();
  function pick() { // visible enemy nearest to the crosshair
    let best = null, ba = 0.3; const p = ctx.player;
    for (const e of ctx.enemies.list) { if (!e.alive) continue; v.copy(e.position); v.y += 1.15; const r = v.distanceTo(eye); if (r > 55 || r < 0.5) continue; const a = Math.hypot(wrap(Math.atan2(-(v.x - eye.x), -(v.z - eye.z)) - p.yaw), Math.asin((v.y - eye.y) / r) - p.pitch); if (a < ba && ctx.physics.lineOfSight(eye, v)) { ba = a; best = e; } }
    return best;
  }
  T.update = dt => {
    const p = ctx.player, w = ctx.weapons.state, K = I.keys;
    if (wasSlide && !p.sliding && crouch) { crouch = false; btn('crouch').classList.remove('on'); } wasSlide = p.sliding;
    crouch ? K.add('KeyC') : K.delete('KeyC'); jump ? K.add('Space') : K.delete('Space');
    let gain = 2.5; const moved = Math.hypot(lx, ly); look = Math.max(0, look - dt); if (moved > 0.3) look = 0.25; gain *= 1 + Math.min(0.7, moved / dt / 2600); // fast swipes turn further
    seeT -= dt; if (seeT <= 0) { seeT = 0.09; target = ctx.assist || ctx.autofire ? pick() : null; }
    snap -= dt;
    if (ctx.assist && target?.alive) {
      v.copy(target.position); v.y += 1.15; const r = v.distanceTo(eye), ey = wrap(Math.atan2(-(v.x - eye.x), -(v.z - eye.z)) - p.yaw), ep = Math.asin((v.y - eye.y) / r) - p.pitch, a = Math.hypot(ey, ep), cone = 0.045 + 0.8 / r;
      if (a < cone) gain *= 0.58;
      const active = snap > 0 || fire || onTarget || look > 0 || I.stick; // it never aims for an idle player
      if (active && a < (snap > 0 ? 0.2 : cone)) { const k = 1 - Math.exp(-(snap > 0 ? 13 : w.ads > 0.5 || fire ? 8 : 3.2) * dt), tall = 0.5 / r; p.yaw += ey * k; if (Math.abs(ep) > tall) p.pitch += (ep - Math.sign(ep) * tall) * k; }
    }
    I.lookX += lx * gain; I.lookY += ly * gain; lx = ly = 0;
    autoT -= dt; if (autoT <= 0) { autoT = 0.06; onTarget = false; if (ctx.autofire && target?.alive && !p.sprinting && w.mag) { d.set(-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch)); const h = ctx.enemies.raycast(eye, d, 50); onTarget = !!h && ctx.physics.lineOfSight(eye, h.point); } }
    if (shownN !== w.grenades) { shownN = w.grenades; btn('grenade').dataset.n = shownN; btn('grenade').classList.toggle('none', !shownN); }
    I.fire = fire > 0 || onTarget; I.ads = aim; pulse -= dt; if (onTarget && pulse <= 0) { pulse = 0.2; I.firePressed = true; }
  };
  return T;
}
