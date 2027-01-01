import * as THREE from 'three';
import { createPhysics } from './physics.js';
import { createNav } from './nav.js';
import { createPlayer } from './player.js';
import { createGame } from './game.js';
import { createHud } from './hud.js';
import { createSquad } from './squad.js';
import { createUpgrades } from './upgrades.js';
import { createTouch } from './touch.js';
import { createAim } from './aim.js';
import { createIntro } from './intro.js';
import { createContact } from './shadows.js';
import { NIGHT, MAP } from './map.js';
import { updateDetail, lightenWorld, lightenWeapons, lightenEnemies } from './phone.js';
const $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), TEST = Q.has('test');
const store = { get(k, d) { try { return localStorage.getItem('duskline.' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('duskline.' + k, v); } catch {} } };
const TOUCH = Q.has('touch') || matchMedia('(hover: none) and (pointer: coarse)').matches;
if (TOUCH) { document.body.classList.add('touch'); $('quality').value = 'low'; $('sensName').textContent = 'Look speed'; $('keysTouch').hidden = false; $('keysDesk').hidden = true; $('autofireRow').hidden = $('sideRow').hidden = false; }
for (const id of ['difficulty', 'quality', 'sens', 'vol', 'assist', 'autofire', 'side']) { { const was = $(id).value; $(id).value = store.get(id, was); if (!$(id).value) $(id).value = was; } $(id).addEventListener('change', () => store.set(id, $(id).value)); }
if (/^(low|medium|high)$/.test(Q.get('q'))) $('quality').value = Q.get('q');
const LEVELS = { low: { level: 'low', shadowSize: 1024, particles: 0.4, post: false, ratio: 0.8 }, medium: { level: 'medium', shadowSize: 2048, particles: 0.7, post: true, ratio: 1 }, high: { level: 'high', shadowSize: 4096, particles: 1, post: true, ratio: 1.5 } };
const handlers = {};
// anything that can be shot besides soldiers (drones, barrels): each entry has raycast(o, d, max) and blast(p, radius, damage)
const targets = [];
const ctx = window.G = {
  targets, hitTarget(o, d, max) { let best = null; for (const t of targets) { const h = t.raycast(o, d, best ? best.distance : max); if (h) best = h; } return best; },
  blast(p, radius, dmg) { ctx.enemies.damageRadius(p, radius, dmg); for (const t of targets) t.blast(p, radius, dmg); },
  events: { on(n, f) { (handlers[n] ||= []).push(f); }, emit(n, d) { for (const f of handlers[n] || []) f(d); } },
  input: { keys: new Set(), fire: false, firePressed: false, ads: false, reloadPressed: false, switchTo: null, grenadePressed: false, meleePressed: false, lookX: 0, lookY: 0 },
  quality: { ...LEVELS[Q.get('q') || $('quality').value], ...(TOUCH && { phone: true, shadowSize: 2048, ratio: $('quality').value === 'high' ? 1.6 : 1.3 }) }, touch: TOUCH, W: innerWidth, H: innerHeight, time: 0, baseFov: TOUCH ? 60 : 72, sensitivity: +$('sens').value, god: false
};
const BEST = NIGHT ? 'best.night' : 'best'; // each place keeps its own best score
if (MAP.lead) $('lead').textContent = MAP.lead;
for (const b of document.querySelectorAll('#maps button')) { const on = b.dataset.map === MAP.id; b.setAttribute('aria-pressed', on); b.onclick = () => { if (on) return; store.set('map', b.dataset.map); const u = new URL(location.href); u.searchParams.delete('map'); if (u.href === location.href) location.reload(); else location.replace(u); }; }
const progress = t => { $('play').textContent = t; };
async function load() {
  const r = ctx.renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !ctx.quality.post, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1;
  ctx.scene = new THREE.Scene(); ctx.camera = new THREE.PerspectiveCamera(TOUCH ? 60 : 72, 1, 0.03, 900); ctx.camera.rotation.order = 'YXZ'; ctx.scene.add(ctx.camera);
  ctx.physics = createPhysics();
  const only = Q.get('mods')?.split(','), stub = await import('./stubs.js');
  const mod = async n => { progress('Loading ' + n); if (TEST) console.log('T', n, performance.now() | 0); await new Promise(f => setTimeout(f, 20)); const N = 'create' + n[0].toUpperCase() + n.slice(1); return (only && !only.includes(n) ? stub : await import(`./${n}.js`))[N](ctx); };
  ctx.audio = await mod('audio'); ctx.world = await mod('world'); if (TOUCH) lightenWorld(ctx); ctx.nav = createNav(ctx.physics, 46, () => ctx.player?.position);
  if (NIGHT) ctx.world.tuneCover(ctx);
  ctx.game = createGame(ctx); ctx.player = createPlayer(ctx);
  ctx.fx = await mod('fx'); ctx.weapons = await mod('weapons'); if (TOUCH) lightenWeapons(ctx); ctx.enemies = await mod('enemies'); if (TOUCH) lightenEnemies(ctx); ctx.drones = await mod('drones'); ctx.war = await mod('war'); if (NIGHT) ctx.addLoads(ctx.world.model); ctx.squad = createSquad(ctx); ctx.post = await mod('post');
  ctx.upgrades = createUpgrades(ctx, store); ctx.hud = createHud(ctx); ctx.contact = createContact(ctx); if (TOUCH) ctx.touchUi = touch = createTouch(ctx, { pause }); else ctx.aim = createAim(ctx); ctx.player.reset(ctx.world.playerSpawn, ctx.world.playerYaw || 0);
  resize(); addEventListener('resize', resize); ctx.intro = createIntro(ctx, { resize, back: () => { if (!TOUCH && !free && !document.pointerLockElement) pause(); } });
}
let scale = 1, touch = null, turned = false;
// A phone held upright, or with its rotation locked, gets the game drawn sideways instead of a 'please rotate' wall
ctx.toStage = (x, y) => turned ? [y, innerWidth - x] : [x, y];
function resize() {
  turned = TOUCH && innerHeight > innerWidth && !!ctx.game && ctx.game.state !== 'menu'; const st = $('stage').style; ctx.W = turned ? innerHeight : innerWidth; ctx.H = turned ? innerWidth : innerHeight;
  st.width = ctx.W + 'px'; st.height = ctx.H + 'px'; st.transform = turned ? `translateX(${innerWidth}px) rotate(90deg)` : ''; $('stage').classList.toggle('turned', turned);
  const w = ctx.W, h = ctx.H, pr = Math.min(devicePixelRatio, ctx.quality.ratio) * scale;
  ctx.renderer.setPixelRatio(pr); ctx.renderer.setSize(w, h, false); ctx.camera.aspect = w / h; ctx.camera.updateProjectionMatrix(); ctx.post.setSize(w, h, pr);
}
// ---- simulation
let view = null;
ctx.setView = (x, y, z, yaw = 0, pitch = 0) => { view = x === null ? null : [x, y, z, yaw, pitch]; };
function mouseAim(dt) { // running is the normal pace; shooting, aiming or Shift slows it. The sight sticks lightly to enemies
  const I = ctx.input, K = I.keys, s = 0.0021 * ctx.sensitivity * (ctx.camera.fov / 75), k = ctx.aim.step(dt, I.fire && !ctx.weapons.state.aimNade, I.lookX * s, I.lookY * s, K.size > 0); I.lookX *= k; I.lookY *= k; I.run = !K.has('ShiftLeft') && !K.has('ShiftRight');
}
let slowT = 0, slowK = 1; ctx.slowmo = (k, s) => { slowK = k; slowT = s; }; // seconds of real time
function sim(dt) {
  ctx.time += dt; const I = ctx.input, live = ctx.game.state === 'play';
  if (live) {
    if (touch) touch.update(dt); else mouseAim(dt); if (ctx.game.fresh > 0) ctx.game.fresh -= dt; ctx.player.update(dt); ctx.player.meleeHold(true); ctx.weapons.update(dt); ctx.player.meleeHold(false); ctx.player.poseMelee(); ctx.camera.updateMatrixWorld(true); ctx.enemies.update(dt); ctx.squad.update(dt); ctx.drones.update(dt); ctx.war.update(dt); ctx.game.update(dt);
    if (!ctx.player.alive && (dead += dt) > 3.4) over();
  }
  ctx.fx.update(dt); ctx.world.update(dt); ctx.audio.update(dt); ctx.hud.update(dt);
  I.firePressed = I.reloadPressed = I.grenadePressed = I.meleePressed = false; I.switchTo = I.nextSwitch ?? null; I.nextSwitch = null; I.lookX = I.lookY = 0;
}
const viewmodel = on => { for (const o of ctx.camera.children) { let lit = false; o.traverse(c => { lit ||= c.isLight; }); if (!lit) o.visible = on; else for (const c of o.children) if (!c.isLight) c.visible = on; } };
let shown = true;
function draw(dt) {
  ctx.contact?.update(); const on = !view && ctx.game.state !== 'over' && !ctx.player.fallen && ctx.weapons.state.scope !== 2; if (on !== shown) viewmodel(shown = on);
  if (view) { ctx.camera.position.set(view[0], view[1], view[2]); ctx.camera.rotation.set(view[4], view[3], 0, 'YXZ'); ctx.camera.updateMatrixWorld(true); }
  if (TOUCH) updateDetail(ctx); ctx.post.render(dt);
}
let last = 0, slow = 0, fast = 0, menuT = 0, ema = 0.016, cut = 0, holdT = 0;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; const dt = Math.min(0.05, Math.max(0.0005, raw));
  if (ctx.game.state === 'pause') return;
  if (ctx.game.state === 'menu') { menuT += dt; const s = ctx.world.menuView; if (s) ctx.setView(s[0] + Math.sin(menuT * 0.12) * 1.5, s[1], s[2], s[3] + Math.sin(menuT * 0.09) * 0.05, s[4]); }
  if (ctx.game.state === 'intro') ctx.intro.update(raw, dt);
  let ds = dt; if (slowT > 0) { slowT -= dt; ds *= slowT < 0.35 ? 1 - (1 - slowK) * Math.max(0, slowT) / 0.35 : slowK; }
  if (ds > 0.025) { sim(ds / 2); sim(ds / 2); } else sim(ds); draw(dt);
  // resolution follows the frame rate, with hysteresis
  if (ctx.game.state === 'play' && raw < 0.2) { if (raw > 0.021 && ctx.time > holdT) { slow += raw; fast = 0; } else { slow = Math.max(0, slow - raw * 0.5); fast += raw; }
    ema += (raw - ema) * 0.04; // a smaller picture that is no faster is undone: the limit is elsewhere, such as a 30 fps battery saver
    if (slow > 1.5 && scale > 0.55) { slow = 0; if (cut && ema > cut * 0.93) { scale = Math.min(1, scale + 0.12); cut = 0; holdT = ctx.time + 40; } else { cut = ema; scale = Math.max(0.55, scale - 0.12); } resize(); } else if (fast > 25 && scale < 1) { scale = Math.min(1, scale + 0.08); fast = 0; resize(); } }
}
// ---- menu and pointer lock
let dead = 0, everLocked = false, free = false;
const canvas = $('view');
function showMenu(mode) {
  $('menu').hidden = false; $('menu').dataset.mode = mode; $('hud').hidden = true; $('record').hidden = true; $('title').textContent = mode === 'over' ? MAP.lost : mode === 'pause' ? 'Paused' : 'Sniper'; ctx.upgrades.draw(); tab('Rank'); $('restart').hidden = mode !== 'pause';
  $('maps').hidden = mode === 'pause'; $('play').textContent = mode === 'pause' ? 'Resume' : mode === 'over' ? 'Play again' : 'Play';
  const g = ctx.game; $('stats').hidden = mode !== 'over';
  if (mode === 'over') { $('record').hidden = !record; $('lead').textContent = record && record.old ? 'You beat your previous best of ' + record.old.toLocaleString('en') + '.' : 'You held until wave ' + Math.max(1, g.wave) + '.'; const acc = g.shots ? Math.round(Math.min(1, g.hits / g.shots) * 100) + '%' : '0%';
    $('stats').replaceChildren(...[['Wave reached', Math.max(1, g.wave)], ['Score', g.score.toLocaleString('en')], ['Best score', (+store.get(BEST, 0) || 0).toLocaleString('en')], ['Kills', g.kills], ['Headshots', g.headshots], ['Accuracy', acc]].map(([a, b], i) => { const d = document.createElement('div'); if (i < 2) d.className = 'big'; const t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = a; v.textContent = b; d.append(t, v); return d; })); }
  if (mode === 'pause') $('lead').textContent = 'Wave ' + Math.max(1, g.wave) + ', score ' + g.score.toLocaleString('en') + '.';
  const b = +store.get(BEST, 0) || 0; $('best').textContent = b && mode !== 'over' ? 'Best score on this device: ' + b.toLocaleString('en') : '';
}
let record = null, turnT = 0;
function tab(n) { for (const k of ['Rank', 'Set', 'Keys']) { $('tab' + k).setAttribute('aria-expanded', k === n); $('pane' + k).hidden = k !== n; } }
for (const k of ['Rank', 'Set', 'Keys']) $('tab' + k).onclick = () => tab($('pane' + k).hidden || $('menu').dataset.mode !== 'over' ? k : null);
const readout = () => { for (const [id, t] of [['sens', v => v.toFixed(2)], ['vol', v => Math.round(v * 100) + '%']]) { const e = $(id); $(id + 'Out').textContent = t(+e.value); e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%'); } };
for (const id of ['sens', 'vol']) $(id).addEventListener('input', readout); readout();
// everything earned so far is written down, whenever a run ends or is left
function bank() { const old = +store.get(BEST, 0) || 0; if (ctx.game && ctx.game.score > old) { record ||= { old }; store.set(BEST, ctx.game.score); } ctx.upgrades?.bank(); }
addEventListener('pagehide', bank);
function over() { ctx.game.state = 'over'; ctx.drones.quiet(); ctx.war.quiet(); slowT = 0; ctx.audio.play('gameOver'); bank(); const e = ctx.upgrades.end(); clearInput(); if (document.pointerLockElement) document.exitPointerLock(); showMenu('over'); const k = ctx.player.killer; const m = ctx.upgrades.near(); $('lead').textContent = `${k ? k[0].toUpperCase() + k.slice(1) + ' got you in' : 'You held until'} wave ${Math.max(1, ctx.game.wave)}. ` + (e.up ? `Promoted to ${e.up[0]}: ${e.up[2]}.` : `${e.gained} rank points earned.`) + (m ? ' ' + m : ''); tab('Rank'); }
function clearInput() { const I = ctx.input; touch?.release(); I.keys.clear(); I.fire = I.ads = I.grenadeHeld = false; I.grenadeCancel = true; }
function pause() { if (ctx.game.state !== 'play') return; ctx.game.state = 'pause'; bank(); clearInput(); ctx.audio.setPaused(true); showMenu('pause'); }
function enter() { ctx.sensitivity = +$('sens').value; ctx.assist = $('assist').value === 'on'; ctx.autofire = $('autofire').value === 'on'; ctx.lefty = TOUCH && $('side').value === 'left'; document.body.classList.toggle('lefty', ctx.lefty); ctx.game.difficulty = +$('difficulty').value; view = null; $('menu').hidden = true; $('hud').hidden = false; ctx.audio.resume(); ctx.audio.setPaused(false); ctx.audio.setVolume(+$('vol').value); $('play').blur(); $('restart').blur(); if (TOUCH) { resize(); $('turn').hidden = !turned; clearTimeout(turnT); turnT = setTimeout(() => $('turn').hidden = true, 3500); } }
ctx.begin = fresh => { if (fresh || ctx.game.state !== 'pause') { if (ctx.game.score) bank(); record = null; dead = 0; slowT = 0; touch?.reset(); ctx.game.difficulty = +$('difficulty').value; ctx.game.start(); ctx.upgrades.start(); ctx.hud.start(+store.get('taught', 0), () => store.set('taught', 1)); } else ctx.game.state = 'play'; enter(); };
async function go(fresh) {
  if ($('quality').value !== ctx.quality.level) { store.set('quality', $('quality').value); const u = new URL(location.href); if (u.searchParams.has('q')) { u.searchParams.delete('q'); location.replace(u); } else location.reload(); return; }
  ctx.audio.resume(); ctx.audio.play('uiClick');
  if (TOUCH) { // both calls are optional: iPhones and some in-app browsers refuse them
    try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch {}
    if (ctx.game.state === 'menu') ctx.intro.play(() => ctx.begin(fresh)); else ctx.begin(fresh); return;
  }
  try { await canvas.requestPointerLock(); if (document.pointerLockElement === canvas) everLocked = true; }
  catch (e) { if (everLocked) { $('best').textContent = 'The browser needs a second before it can take the mouse again. Press the button once more.'; return; } free = true; }
  if (ctx.game.state === 'menu') ctx.intro.play(() => ctx.begin(fresh)); else ctx.begin(fresh); // the commander speaks once, before the first game
}
$('play').onclick = () => go(false); $('restart').onclick = () => go(true);
$('quality').addEventListener('change', () => { if (ctx.game?.state === 'menu') location.reload(); else $('best').textContent = 'Graphics change on the next start, which begins a new game.'; });
$('vol').oninput = () => ctx.audio?.setVolume(+$('vol').value);
// a phone can stop the sound at any time and only lets a touch start it again
for (const n of ['pointerup', 'touchend', 'keydown']) addEventListener(n, () => { if (ctx.game?.state === 'play' || ctx.game?.state === 'intro') ctx.audio?.resume(); }, { capture: true, passive: true });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { everLocked = true; free = false; } else if (ctx.game?.state === 'intro') ctx.intro.skip(); else pause(); });
addEventListener('blur', () => { if (!TEST) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); ctx.audio?.setPaused(document.hidden || ctx.game?.state === 'pause'); });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); pause(); $('lead').textContent = 'The device ran out of graphics memory. Reload the page, and use Low graphics.'; });
addEventListener('mousemove', e => { if (ctx.game?.state !== 'play' || !(document.pointerLockElement || free)) return; if (Math.abs(e.movementX) > 400) return; ctx.input.lookX += e.movementX; ctx.input.lookY += e.movementY; });
addEventListener('mousedown', e => { if (ctx.game?.state !== 'play') return; if (e.button === 0) ctx.input.fire = ctx.input.firePressed = true; if (e.button === 2) ctx.input.ads = true; });
addEventListener('mouseup', e => { if (e.button === 0) ctx.input.fire = false; if (e.button === 2) ctx.input.ads = false; });
addEventListener('contextmenu', e => e.preventDefault());
// one scroll gesture is one weapon change: a trackpad or a free-spinning wheel sends events for a second or more, so the rest of the gesture is ignored until it has been quiet
const WHEEL_QUIET = 280; let wheelSum = 0, wheelAt = -1e9, wheelDone = false;
addEventListener('wheel', e => {
  if (ctx.game?.state !== 'play') return; const d = (e.deltaY || e.deltaX) * (e.deltaMode ? 16 : 1); if (!d) return; // Shift turns the wheel sideways
  if (e.timeStamp - wheelAt > WHEEL_QUIET) { wheelSum = 0; wheelDone = false; } wheelAt = e.timeStamp; if (wheelDone) return;
  wheelSum += d; if (Math.abs(wheelSum) >= 4) { wheelDone = true; ctx.input.switchTo = ctx.weapons.cycle(wheelSum > 0 ? 1 : -1); } // a slow notch on macOS is only 4 px
}, { passive: true });
const ARROW = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD' };
addEventListener('keydown', e => {
  if (ctx.game?.state !== 'play') return; const I = ctx.input;
  if (e.code === 'Escape' && free) { pause(); return; }
  if (['Space', 'Tab', 'KeyR', 'KeyG', 'KeyV', 'KeyC', 'KeyQ', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !e.metaKey && !e.ctrlKey) e.preventDefault();
  if (!e.repeat) { if (e.code === 'KeyR') I.reloadPressed = true; if (e.code === 'KeyG') I.grenadePressed = I.grenadeHeld = true; if (e.code === 'KeyV') I.meleePressed = true; if (/^Digit[1-5]$/.test(e.code)) { if (ctx.game.breakT > 0 && ctx.upgrades.offer?.[e.code[5] - 1]) ctx.upgrades.take(e.code[5] - 1); else I.switchTo = e.code[5] - 1; } if (e.code === 'KeyQ') I.switchTo = ctx.weapons.cycle(1); }
  I.keys.add(ARROW[e.code] || e.code);
});
addEventListener('keyup', e => { ctx.input.keys.delete(ARROW[e.code] || e.code); if (e.code === 'KeyG') ctx.input.grenadeHeld = false; });
ctx.test = { step(s) { for (let i = Math.round(s * 60); i-- > 0;) sim(1 / 60); }, draw: () => draw(1 / 60) };
load().then(() => {
  $('play').disabled = false; showMenu('menu'); ctx.ready = true;
  if (!TEST || Q.has('menu')) ctx.intro.preload();
  if (TEST) { if (!Q.has('menu')) ctx.begin(true); } else requestAnimationFrame(t => { last = t; frame(t); });
}).catch(e => { console.error(e); ctx.failed = true; $('play').textContent = 'Could not start'; $('lead').textContent = 'This game needs WebGL 2 and hardware graphics acceleration. ' + e.message; });
