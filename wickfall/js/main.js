// Game loop, input, and screens.
import { clamp, dist, angDiff, rand } from './util.js';
import { MAPS, Grid } from './maps.js';
import { Sim, FLAMES, SHAPES, TOPS, RULES, LEVELS, WEAPONS, POWERS } from './sim.js';
import { View } from './view.js';
import { THEMES, paintFloor } from './world.js';
import { audio } from './audio.js';
import { guide } from './guide.js';
import { $, esc, icon, face, traits, save, store, levelOf, CLOAKS, TRAILS, TASKS } from './ui.js';

const screen = $('#screen'), hud = $('#hud'), tags = $('#tags'), stick = $('#stick'), toastBox = $('#toast');
const ROLE = { fighter: { n: 'Wildfire', c: 'var(--coral)', d: `Every guest for themselves. You can take ${RULES.life} shots, everyone else ${RULES.flames}. First to ${RULES.goal} knockouts wins.` }, wick: { n: 'Wick', c: 'var(--wick)', d: 'Someone here is the Snuffer. Gather embers, read the clues they leave behind, and last until dawn.' }, keeper: { n: 'Keeper', c: 'var(--keeper)', d: 'You hold the only match. Throw it at the Snuffer to win. Hit a friend and you lose it.' }, snuffer: { n: 'Snuffer', c: 'var(--snuffer)', d: 'Put out every light. Strike when no one is watching, and stay clear of the match.' } };
let view, sim, state = 'boot', paused = false, input = { x: 0, z: 0, keys: {}, aim: null, mouse: null }, danger = 0, speed = 1, watch = 0, pays = null, tip = {};
const reduced = matchMedia('(prefers-reduced-motion:reduce)');

let timers = []; const later = (s, f) => timers.push({ s, f });
function toast(t, k = '') { if (state !== 'play' && state !== 'spect' && k !== 'menu') return; const d = document.createElement('div'); d.className = k; d.textContent = t; toastBox.append(d); while (toastBox.children.length > 1) toastBox.firstChild.remove(); setTimeout(() => d.style.opacity = 0, 2300); setTimeout(() => d.remove(), 2700); }
const look = () => ({ ...save.look });
function show(html) { screen.innerHTML = html; }
const purse = () => `<div class="purse">${icon.wax}<span>${save.wax}</span><span style="color:var(--soft);font-weight:700;font-size:16px">Level ${levelOf(save.xp).l}</span></div>`;

// ---------- menu
const thumbs = [];
function thumb(i) { if (thumbs[i]) return thumbs[i]; const m = MAPS[i], src = paintFloor(m, new Grid(m)), c = document.createElement('canvas'); c.width = 460; c.height = 190; const x = c.getContext('2d'), k = [[8, 9], [6, 6], [11, 8]][i]; x.drawImage(src, k[0] * 40, k[1] * 40, 26 * 40, 26 * 40 * 190 / 460, 0, 0, 460, 190); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#9a96d0'; x.fillRect(0, 0, 460, 190); x.globalCompositeOperation = 'lighter'; const s = 460 / 26; for (const [lx, lz] of m.lamps) { const a = (lx - k[0]) * s, b = (lz - k[1]) * s, g = x.createRadialGradient(a, b, 0, a, b, 85); g.addColorStop(0, 'rgba(255,200,120,1)'); g.addColorStop(.08, 'rgba(255,170,90,.75)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(a - 85, b - 85, 170, 170); } src.width = 1; return thumbs[i] = c; }
function setScene() { sim = new Sim({ map: MAPS[save.map], look: look(), role: 'wick', emit: () => { } }); const me = sim.me, l = MAPS[save.map].lamps[[12, 16, 1][save.map]]; me.x = l[0] - .95; me.z = l[1] + .8; me.face = .25; sim.all.slice(1).forEach(c => { if (dist(c, me) < 5) { c.x = 3.5; c.z = 5; } }); sim.embers = []; view.mode = 'menu'; view.load(sim); }
function menu(keep) {
  guide.stop(); state = 'menu'; skipping = false; timers = []; release(); paused = false; hud.hidden = true; stick.hidden = true; tags.textContent = ''; audio.mood('menu'); audio.danger(0); view.post.fx.grey.value = 0; view.post.fx.danger.value = 0; view.shot = null; if (!keep) setScene(); view.mode = 'menu';
  show(`<div class="menu"><div class="top"><div><h1>Wickfall</h1>${purse()}</div><div class="icons"><button class="ib" data-a="tasks" aria-label="Tasks">${icon.task}</button><button class="ib" data-a="wardrobe" aria-label="Wardrobe">${icon.hanger}</button><button class="ib" data-a="settings" aria-label="Settings">${icon.gear}</button></div></div>
  <div class="dock"><div class="maps">${MAPS.map((m, i) => `<button class="map" data-a="map" data-v="${i}" aria-pressed="${i === save.map}"><span>${m.name}<small>${m.blurb}</small></span></button>`).join('')}</div>
  <div class="seg" role="group" aria-label="Mode">${[['mystery', 'Mystery'], ['wildfire', 'Wildfire']].map(([v, n]) => `<button data-a="mode" data-v="${v}" aria-pressed="${save.mode === v}">${n}</button>`).join('')}</div>
  <div class="seg role" ${save.mode === 'wildfire' ? 'hidden' : ''} role="group" aria-label="Role">${[['any', 'Surprise'], ['wick', 'Wick'], ['keeper', 'Keeper'], ['snuffer', 'Snuffer']].map(([v, n]) => `<button data-a="role" data-v="${v}" aria-pressed="${save.role === v}">${n}</button>`).join('')}</div>
  <div class="seg" role="group" aria-label="Difficulty">${LEVELS.map((l, i) => `<button data-a="level" data-v="${i}" aria-pressed="${save.level === i}">${l.name}</button>`).join('')}</div>
  <button class="go" data-a="play">Start the night</button></div></div>`);
  screen.querySelectorAll('.map').forEach((b, i) => b.prepend(thumb(i))); const on = $('.map[aria-pressed=true]'); on?.parentElement.scrollTo({ left: on.offsetLeft - 40 });
}
const sheet = (t, b, k = '') => show(`<div class="sheet ${k}"><header><h2>${t}</h2><button class="ib" data-a="back" aria-label="Close">${icon.close}</button></header><div class="scr">${b}</div></div>`);
let wtab = 0;
function wardrobe() {
  const L = save.look, card = (k, v, on, pic, label, price, own) => `<button class="card" data-a="wear" data-k="${k}" data-v="${v}" aria-pressed="${on}">${pic}<span>${label}</span>${own ? '' : `<em>${icon.wax}${price}</em>`}</button>`, dots = c => `<svg viewBox="0 0 48 58" aria-hidden="true">${c ? [[10, 44, 4], [22, 34, 5], [16, 20, 3], [34, 24, 4], [38, 42, 3], [28, 12, 2.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('') : '<path d="M14 40L34 20" stroke="#dcb8c4" stroke-width="3"/>'}</svg>`;
  const body = [
    () => FLAMES.map((f, i) => card('flame', i, L.flame === i, face({ ...L, flame: i }), f.name, 0, 1)), () => SHAPES.map((n, i) => card('shape', i, L.shape === i, face({ ...L, shape: i }), n, 0, 1)), () => TOPS.map((n, i) => card('top', i, L.top === i, face({ ...L, top: i }), n, 0, 1)),
    () => CLOAKS.map(([n, c, p], i) => card('cloak', i, L.cloak === c, face({ ...L, cloak: c }), n, p, save.own.includes('c' + i))), () => TRAILS.map(([n, p], i) => card('trail', i, L.trail === i, dots([0, '#ff9a4a', '#ff9ac0', '#c8b8ff', '#7fdcff'][i]), n, p, save.own.includes('t' + i)))][wtab]();
  sheet('Wardrobe', `${purse()}<div class="seg">${['Flame', 'Lantern', 'Top', 'Cloak', 'Trail'].map((n, i) => `<button data-a="tab" data-v="${i}" aria-pressed="${i === wtab}">${n}</button>`).join('')}</div><div class="cards">${body.join('')}</div>`, 'short');
}
const tasks = () => sheet('Tasks', save.tasks.map((t, i) => { const k = TASKS[t.i], done = t.n >= k.need; return `<div class="task"><span>${k.text}</span>${done ? `<button class="opt" data-a="claim" data-v="${i}" aria-pressed="true">Collect <em>${icon.wax}${k.pay}</em></button>` : `<em>${Math.min(t.n, k.need)} of ${k.need}</em>`}<div class="bar"><i style="width:${Math.min(1, t.n / k.need) * 100}%"></i></div></div>`; }).join(''), 'short');
async function share(b) {
  const url = location.href.split(/[?#]/)[0];
  if (navigator.share) { try { await navigator.share({ title: 'Wickfall', url }); } catch { } return; }
  try { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } catch { prompt('Copy this link', url); }
}
function settings() { const s = save.set, sw = (k, n) => `<div class="set"><span>${n}</span><div class="seg">${[[1, 'On'], [0, 'Off']].map(([v, t]) => `<button data-a="set" data-k="${k}" data-v="${v}" aria-pressed="${+s[k] === v}">${t}</button>`).join('')}</div></div>`; sheet(state === 'play' || state === 'spect' ? 'Paused' : 'Settings', `${sw('sound', 'Sound')}${sw('music', 'Music')}${sw('haptics', 'Vibration')}<div class="set"><span>Graphics</span><div class="seg">${['Low', 'Medium', 'High'].map((t, i) => `<button data-a="set" data-k="q" data-v="${i}" aria-pressed="${s.q === i}">${t}</button>`).join('')}</div></div>${state === 'menu' ? '<button class="go alt sm" data-a="share">Share</button><button class="go alt sm" data-a="help">How to play</button>' : '<div class="two"><button class="go alt sm" data-a="quit">Leave</button><button class="go sm" data-a="back">Resume</button></div>'}`); }
function help() { const f = { shape: 0, top: 0, flame: 0, cloak: 0x7a3048 }; sheet('How to play', `<div class="how"><div>${face(f)}<p><b>Wicks</b>Walk over ${RULES.embersForSpark} embers to make a spark, a single throw of light. Fireworks you find work too. Stand by a fallen guest to read a clue about the Snuffer.</p></div><div>${face({ shape: 1, top: 3, flame: 3, cloak: 0x2f5a4e })}<p><b>Keeper</b>Tap the match to throw the way you face, or drag it to aim. A wrong hit costs you the match, and any Wick can pick it up.</p></div><div>${face({ shape: 2, top: 1, flame: 5, cloak: 0x5a3a6e })}<p><b>Snuffer</b>Your flame turns violet when you strike, so do it unseen. Darts work from a distance. Shade hides you briefly, and Blackout kills the nearest lamps.</p></div></div><h3>Fireworks</h3><p>Sparkler fires three in a row. Cracker is a wide close blast. Rocket explodes. Pinwheel bounces off walls. Dash through any shot to dodge it.</p><h3>Health</h3><p>You can take ${RULES.life} shots before your light goes out. Green healing pods give back ${RULES.heal}, and only you can collect them. The Snuffer's close-up strike still puts you out at once.</p><h3>Powers</h3><div class="plist">${Object.keys(POWERS).map(k => `<p style="--c:#${POWERS[k].hex.toString(16)}">${icon.arms[k]}<span>${POWERS[k].text}</span></p>`).join('')}</div><h3>Wildfire</h3><p>A free-for-all with no roles. Hold the throw button to keep firing, drag it to aim. Embers heal you, and you come back two seconds after a knockout.</p><p>Move with the left thumb, act with the right. On a keyboard: WASD to move, Space to dash, E or click to act, F for the Snuffer\'s dart, Q to dim or go to shade, R for blackout, C for the casebook.</p><p>The Snuffer always matches three clues: lantern shape, warm or cool flame, and top. The casebook rules people out as you learn them.</p>${save.seen ? '' : '<button class="go" data-a="back">Got it</button>'}`); }

// ---------- a night
function start() {
  audio.start(); timers = []; skipping = false; release(); paused = false; state = 'reveal'; tip = {}; pays = null; speed = 1; danger = 0; sim = new Sim({ map: MAPS[save.map], look: look(), role: save.role, mode: save.mode, level: save.level, emit: onEvent }); view.mode = 'reveal'; view.load(sim); view.D = 12; view.P = .7; sim.me.face = view.clearYaw(sim.me) + .15; if (sim.me.role === 'snuffer') sim.me.drawn = 3; const r = ROLE[sim.me.role]; toastBox.textContent = ''; audio.play('bell');
  show(`<div class="reveal" style="--c:${r.c}"><p>${sim.brawl ? 'No secrets tonight' : 'Tonight you are the'}</p><h2>${r.n}</h2><p class="say" aria-live="polite">${r.d}</p><button class="go alt sm" data-a="hear"></button><button class="go" data-a="begin">Begin</button></div>`); hearLabel('Hear how to play');
}
const hearLabel = t => { const b = $('[data-a=hear]'); if (b) b.innerHTML = `${guide.on ? icon.hush : icon.voice}<span>${t}</span>`; };
// spoken instructions, only when the player asks: the game, this role's goal, and the controls
function hear() {
  const box = $('.reveal'), p = $('.reveal .say'), d = ROLE[sim.me.role].d, rest = t => { box.classList.remove('talk'); p.textContent = d; hearLabel(t); };
  if (guide.on) { guide.stop(); rest('Hear how to play'); return; }
  box.classList.add('talk'); guide.play(sim.me.role, t => p.textContent = t, () => rest('Hear it again')); hearLabel('Stop');
}
function begin() { if (state !== 'reveal') return; guide.stop(); show(''); sim.me.drawn = 0; state = 'play'; view.mode = 'play'; audio.mood(sim.brawl ? 'blitz' : 'hunt'); buildHud(); toast({ snuffer: 'Blend in. You can strike in a few seconds.', keeper: 'Keep the match safe and watch everyone.', wick: 'Gather embers, fireworks and powers.', fighter: 'Get ready' }[sim.me.role]); }
function onEvent(t, d) {
  if (state === 'menu' || skipping && t !== 'end') return; view.on(t, d); const me = sim.me, mine = d === me, p = d?.x !== undefined ? d : d?.c?.x !== undefined ? d.c : d?.t || me, v = p ? view.hearing(p) : 1; castDirty = true;
  switch (t) {
    case 'hunt': audio.play('bell'); toast(sim.brawl ? 'Fight!' : me.role === 'snuffer' ? 'The hunt is on' : 'The Snuffer is hunting', 'bad'); break;
    case 'ember': if (d.c === me) { audio.play('ember'); audio.buzz(8); } else audio.play('ember', v * .3); break;
    case 'spark': if (mine) { audio.play('spark'); audio.buzz([20, 30, 20]); toast('You made a spark. One throw, make it count.', 'good'); buildHud(); } break;
    case 'dash': audio.play('dash', v); break; case 'dim': if (mine) audio.play(d.dim ? 'dim' : 'undim'); break;
    case 'draw': audio.play('draw', v); if (d.target === me) audio.buzz([40, 30, 40]); break;
    case 'launch': if (d.k === 'match' || d.k === 'rocket' || d.k === 'dart') audio.play('throw', Math.max(.25, v)); else audio.play('pew', v); if (d.c === me) audio.buzz(12); break;
    case 'bounce': audio.play('bounce', v); break;
    case 'hurt': audio.play('hurt', d.by === me || d.c === me ? 1 : v * .6); if (d.c === me) { audio.buzz(40); view.post.fx.flash.value.set(.9, .15, .1, .28); } else if (d.by === me && !sim.brawl) toast(`Hit! ${d.c.name} is the Snuffer`, 'bad'); break;
    case 'gear': if (d.c === me) { audio.play('gear'); audio.buzz(15); toast(`${WEAPONS[d.k].name}, ${WEAPONS[d.k].ammo} shots`, 'good'); } break;
    case 'power': if (d.c === me) { audio.play(d.k === 'frost' ? 'frost' : 'power'); audio.buzz([15, 20, 15]); toast(POWERS[d.k].text, 'good'); sim.stats.powers = (sim.stats.powers || 0) + 1; } else if (d.k === 'frost') { audio.play('frost', v); if (me.iced > sim.t) toast('You are frozen', 'bad'); } break;
    case 'heal': audio.play('power'); audio.buzz([15, 20, 15]); toast(`Healed ${d.n}`, 'good'); break;
    case 'shatter': audio.play('shatter', Math.max(.2, v)); if (mine) { audio.buzz(60); toast('Your glass bell broke', 'hot'); } break;
    case 'respawn': if (mine) { audio.play('undim'); view.post.fx.grey.value = 0; view.focus.set(me.x, 0, me.z); } break;
    case 'shade': audio.play('shade', v); break; case 'miss': audio.play('miss', v); break; case 'shotEnd': if (d.blast) { audio.play('boom', Math.max(.25, v)); if (v > .4) audio.buzz(35); } else audio.play('burst', d.small ? v * .3 : v); break;
    case 'outage': audio.play('outage'); toast('Lamps are out in the ' + groupName(d)); break;
    case 'blackout': audio.play('outage'); if (d.c !== me && view.hearing(d.c)) toast('Someone blew out the lamps', 'bad'); break;
    case 'snuffed': if (sim.brawl) { knocked(d); break; } audio.play('snuff', d.t === me || d.by === me ? 1 : Math.max(.25, v)); if (d.t === me) { audio.buzz(220); died(d.by); } else if (d.by === me) { audio.buzz(60); const saw = sim.alive.filter(o => o.ai.knows && sim.sees(o, me, 10)).length; toast(saw ? (saw > 1 ? saw + ' guests saw you' : 'Someone saw you') : `${d.t.name} is out. No one saw.`, saw ? 'hot' : 'good'); } else toast(`${d.t.name}'s light has gone out`, 'bad'); break;
    case 'matchDrop': if (me.role !== 'snuffer') toast(me.role === 'wick' && me.alive ? 'The Keeper fell. Find the match!' : 'The match is on the ground', 'hot'); else toast('The Keeper is down', 'good'); break;
    case 'matchTaken': if (mine) { audio.play('spark'); toast('You are the Keeper now', 'good'); buildHud(); } else toast(`${d.name} picked up the match`); break;
    case 'matchLost': if (mine && state === 'play') { toast('Wrong guest. You dropped the match.', 'hot'); buildHud(); } else toast('The Keeper hit an innocent guest'); break;
    case 'dazzled': if (d.by === me && !d.by.role !== 'keeper') { audio.buzz(90); toast(`${d.c.name} is innocent`, 'hot'); } break;
    case 'clue': audio.play('clue'); if (d) toast(clueText(d), 'good'); else toast('Nothing new here'); caseDirty(); break;
    case 'exposed': audio.play('alarm'); audio.buzz([60, 40, 60]); toast(`You saw it! ${d.name} is the Snuffer`, 'bad'); caseDirty(); break;
    case 'told': toast('A witness told the Keeper about you', 'hot'); break;
    case 'caught': audio.play('caught'); audio.buzz([80, 40, 160]); speed = .22; break;
    case 'end': finish(d); break;
  }
}
const STREAK = ['', '', 'Double', 'Triple', 'Blazing', 'Wildfire'];
function knocked({ by, t }) {
  const me = sim.me; audio.play('snuff', t === me || by === me ? .8 : .15); if (t === me) { audio.buzz(160); view.post.fx.grey.value = .6; toast(`${by.name} knocked you out`, 'bad'); }
  else if (by === me) { audio.buzz([30, 20, 50]); if (me.streak > 1) { audio.play('streak'); toast(`${STREAK[Math.min(5, me.streak)]}! ${me.streak} in a row`, 'hot'); } else toast(`You knocked out ${t.name}`, 'good'); } else if (by.kills === RULES.goal - 3) toast(`${by.name} needs 3 more to win`);
}
const ranks = () => sim.all.slice().sort((a, b) => b.kills - a.kills || a.falls - b.falls);
const groupName = g => { const l = sim.map.lamps.find(l => l[2] === g); return sim.grid.roomName(l[0], l[1]); };
const clueText = k => { const s = sim.snuffer; return k === 'shape' ? `The Snuffer has a ${SHAPES[s.shape].toLowerCase()} lantern` : k === 'warm' ? `The Snuffer burns ${FLAMES[s.flame].warm ? 'warm' : 'cool'}` : `The Snuffer wears a ${TOPS[s.top].toLowerCase()} on top`; };
function died(by) { state = 'spect'; release(); view.post.fx.grey.value = .55; input.x = input.z = 0; input.aim = null; stick.hidden = true; if (screen.firstChild) show(''); sim.exposed = by; later(1.5, () => { if (state === 'spect' && sim.phase !== 'end') { view.mode = 'spect'; watch = 0; spect(0); } }); toast(`${by.name} snuffed you out`, 'bad'); hud.innerHTML = ''; }
function spect(d) { const a = sim.alive; if (!a.length) return; watch = (watch + d + a.length) % a.length; view.who = a[watch]; hud.innerHTML = `<div class="spect"><p>Watching ${esc(a[watch].name)}${a[watch].role === 'snuffer' ? ', the Snuffer' : a[watch].role === 'keeper' ? ', the Keeper' : ''}</p><div class="two"><button class="go alt sm" data-a="next">Next guest</button><button class="go sm" data-a="skip">Skip to the end</button></div></div>`; }

function finish(win) {
  const me = sim.me, dead = state === 'spect'; hud.hidden = true; toastBox.textContent = ''; stick.hidden = true; input.aim = null; const st = sim.stats, helped = st.clues > 0 || st.hit || st.marked || st.embers > 3; const mine = me.role === 'snuffer' ? win === 'snuffer' : win !== 'snuffer' && (me.alive || win === 'light' && (st.clues > 0 || st.marked)); state = 'over'; view.mode = 'free'; view.post.fx.grey.value = 0; danger = 0; audio.danger(0); if (screen.firstChild) show(''); tags.textContent = '';
  if (sim.brawl) { endBrawl(); return; }
  const s = sim.stats, wax = Math.round((mine ? helped || me.role === 'snuffer' ? 45 : 15 : 12) + s.embers * 2 + s.clues * 8 + s.snuffs * 10 + (s.hit ? 40 : 0)), xp = Math.round((mine ? 60 : 25) + s.time * .25 + s.embers + s.clues * 8 + s.snuffs * 9 + (s.hit ? 40 : 0)); save.wax += wax; save.xp += xp;
  const add = { embers: s.embers, clues: s.clues, dawn: me.alive ? 1 : 0, snuffs: s.snuffs, catch: s.hit ? 1 : 0, play: 1, spark: s.spark ? 1 : 0, powers: s.powers || 0 }; save.tasks.forEach(t => t.n += add[TASKS[t.i].id] || 0); save.seen = Math.max(1, save.seen); store(); pays = { wax, xp };
  later(reduced.matches ? .2 : 1.3, () => { speed = .5; audio.play(mine ? 'win' : 'lose'); audio.mood('menu'); });
  later(reduced.matches ? .6 : 2.5, () => { if (state === 'over') result(win, mine); });
}
function endBrawl() {
  const me = sim.me, s = sim.stats, R = ranks(), at = R.indexOf(me) + 1; sim.best = R[0]; view.shot = R[0].alive ? R[0] : me; const wax = 8 + me.kills * 4 + (at === 1 ? 40 : at < 4 ? 20 : 0), xp = 20 + me.kills * 6 + (at === 1 ? 50 : at < 4 ? 25 : 0); save.wax += wax; save.xp += xp; const add = { embers: s.embers, snuffs: me.kills, play: 1, powers: s.powers || 0, brawl: at < 4 ? 1 : 0 }; save.tasks.forEach(t => t.n += add[TASKS[t.i].id] || 0); store();
  later(.5, () => { speed = 1; audio.play(at < 4 ? 'win' : 'lose'); audio.mood('menu'); });
  later(1.8, () => { const L = levelOf(save.xp); show(`<div class="res" style="--c:${at < 4 ? 'var(--wick)' : 'var(--snuffer)'}"><h2>${at === 1 ? 'You win' : at === 2 ? 'Second place' : at === 3 ? 'Third place' : `You came ${at}th`}</h2><ol class="rank">${R.slice(0, 5).map((c, i) => `<li class="${c === me ? 'me' : ''}"><b>${i + 1}</b>${face(c)}<span>${esc(c.name)}</span><em>${c.kills}</em></li>`).join('')}</ol><div class="nums"><div><b>${me.kills}</b>knockouts</div><div><b>${me.falls}</b>times out</div><div><b>${s.powers || 0}</b>powers</div><div><b>+${wax}</b>wax</div></div><div class="lvl"><div><span>Level ${L.l}</span><span>${Math.round(L.xp)} of ${L.need}, +${xp}</span></div><div class="bar"><i style="width:${L.k * 100}%"></i></div></div><div class="two"><button class="go alt" data-a="home">Menu</button><button class="go" data-a="play">Again</button></div></div>`); });
}
function result(win, mine) {
  const s = sim.stats, n = sim.snuffer, me = sim.me, L = levelOf(save.xp), isMe = n === me; const h = me.role === 'snuffer' ? (mine ? 'Lights out' : win === 'dawn' ? 'Dawn broke' : 'You were caught') : win === 'light' ? (s.hit ? 'You caught them' : 'Snuffer caught') : win === 'dawn' ? (mine ? 'You saw the dawn' : 'Dawn, without you') : 'Total darkness';
  show(`<div class="res" style="--c:${mine ? 'var(--wick)' : 'var(--snuffer)'}"><h2>${h}</h2><p>${isMe ? `You snuffed ${s.snuffs} of 9 guests.` : `${esc(n.name)} was the Snuffer. ${sim.all.filter(c => c.alive && c !== n).length} of 9 guests are still lit.`}</p><div class="nums"><div><b>${Math.floor(s.time / 60)}:${String(Math.floor(s.time % 60)).padStart(2, '0')}</b>lit</div><div><b>${s.embers}</b>embers</div><div><b>${me.role === 'snuffer' ? s.snuffs : s.clues}</b>${me.role === 'snuffer' ? 'snuffed' : 'clues'}</div><div><b>+${pays.wax}</b>wax</div></div><div class="lvl"><div><span>Level ${L.l}</span><span>${Math.round(L.xp)} of ${L.need}, +${pays.xp}</span></div><div class="bar"><i style="width:${L.k * 100}%"></i></div></div><div class="two"><button class="go alt" data-a="home">Menu</button><button class="go" data-a="play">Again</button></div></div>`);
}

// ---------- HUD
let castDirty = true, H = {}, lastRole;
const hudKey = () => sim.me.role + sim.me.spark + (sim.me.gear?.k || '');
function buildHud() {
  const me = sim.me, r = ROLE[me.role]; lastRole = hudKey(); const arm = sim.arms(me), wi = icon.arms[arm] || icon[arm] || icon.spark, wn = arm ? WEAPONS[arm].name : 'Spark'; hud.hidden = false; const act = (k, c, i, n, x = '') => `<button class="act ${c}" data-act="${k}" aria-label="${n}">${icon[i] || i}<span>${n}</span>${x}</button>`;
  hud.innerHTML = `<div class="bar1"><div class="chip" style="--c:${r.c}">${face(me)}<div class="vit">${sim.brawl ? '' : `<span>${r.n}</span>`}<span class="hp" role="img"><em></em><span>${'<i></i>'.repeat(RULES.life)}</span></span></div></div><div class="clock"><b>2:30</b><small></small></div><button class="ib" data-a="pause" aria-label="Pause">${icon.pause}</button></div>${me.role === 'snuffer' || sim.brawl ? '<div class="cast"></div>' : '<button class="cast" data-a="case" aria-label="Open casebook"></button>'}<p class="obj"></p><div class="scan" hidden><span>Reading the smoke</span><div class="bar"><i></i></div></div>
  <div class="idle"></div><div class="acts" style="--c:${r.c}">${me.role === 'snuffer' ? act('main', 'main', 'snuff', 'Snuff') + act('shade', 'a2', 'shade', 'Shade') + act('black', 'a3', 'black', 'Blackout') + act('gun', 'a4', wi, wn, '<u></u>') : sim.brawl ? act('main', 'main', wi, wn, '<u></u>') + act('dash', 'a2', 'dash', 'Dash') : me.role === 'keeper' ? act('main', 'main', wi, wn, '<u></u>') + act('dash', 'a2', 'dash', 'Dash') + act('dim', 'a3', 'dim', 'Dim') : act('main', 'main no', wi, wn, '<u></u>') + act('dash', 'a2', 'dash', 'Dash') + act('dim', 'a3', 'dim', 'Dim')}</div><div id="edges"></div><div class="pows"></div>`;
  H = { clock: $('.clock b', hud), sub: $('.clock small', hud), ck: $('.clock', hud), cast: $('.cast', hud), obj: $('.obj', hud), scan: $('.scan', hud), scanI: $('.scan i', hud), edges: $('#edges'), acts: {}, n: $('.act.main u', hud) || $('.act.a4 u', hud), hp: $('.hp', hud), pows: $('.pows', hud) }; hud.querySelectorAll('.act').forEach(b => H.acts[b.dataset.act] = b); castDirty = true;
  if (me.role === 'snuffer') { H.dash = null; }
}
const caseDirty = () => { castDirty = true; if ($('.sheet.cb')) casebook(); };
function objective() { const me = sim.me; if (sim.brawl) return sim.phase === 'grace' ? 'Starts in ' + Math.ceil(RULES.grace - sim.t) : !me.alive ? 'Back in ' + Math.max(1, Math.ceil(me.back - sim.t)) : me.hp <= 3 ? 'Find a healing pod' : ''; if (sim.phase === 'grace') return 'Lamps hold for ' + Math.ceil(RULES.grace - sim.t); if (me.hp <= 3) return 'Find a healing pod'; if (me.role === 'snuffer') { const w = sim.alive.filter(o => o !== me && o.ai.knows).length; return sim.snuffer.sus >= 1 && sim.keeper ? 'The Keeper is hunting you' : w ? (w > 1 ? w + ' guests know your face' : '1 guest knows your face') : 'Catch someone alone'; } if (me.role === 'keeper') return sim.exposed ? `Hit ${sim.exposed.name} with the match` : 'Find the Snuffer before you throw'; if (sim.item) return 'Pick up the match'; if (me.spark) return sim.exposed ? `Throw your spark at ${sim.exposed.name}` : 'Your spark is ready'; return ''; }
let hudT = 0, skipping = false; const edgeEls = [];
function hudTick(dt) {
  const me = sim.me; if (hudKey() !== lastRole) buildHud(); const cds = me.role === 'snuffer' ? { main: me.cd / 3.5, shade: me.shadeCd / 12, black: me.blackCd / 20, gun: me.reload / WEAPONS[sim.arms(me)].cd } : { main: sim.arms(me) ? me.reload / WEAPONS[sim.arms(me)].cd : 1 - me.embers / RULES.embersForSpark, dash: me.dashCd / (sim.brawl ? 2 : 2.8), dim: 0 };
  for (const k in H.acts) H.acts[k].style.setProperty('--cd', clamp(cds[k] || 0, 0, 1)); H.acts.dim?.classList.toggle('on', me.dim); if (H.n) { const need = me.role === 'wick' && !me.spark && !me.gear; H.n.hidden = !need && !me.gear; const tx = me.gear ? 'x' + me.gear.ammo : me.embers + '/' + RULES.embersForSpark; if (H.n.textContent !== tx) H.n.textContent = tx; } if (me.role === 'wick') { H.acts.main.classList.toggle('no', !sim.arms(me)); H.acts.main.classList.toggle('hot', !!sim.arms(me)); } if (me.role === 'snuffer') H.acts.main.classList.toggle('hot', !!target);
  H.scan.hidden = !(me.scan > 0); if (me.scan > 0) H.scanI.style.width = me.scan / 1.2 * 100 + '%'; edges(); if ((hudT -= dt) > 0) return; hudT = .15;
  const L = Math.ceil(sim.left); H.clock.textContent = Math.floor(L / 60) + ':' + String(L % 60).padStart(2, '0'); H.sub.textContent = sim.brawl ? `${me.kills} of ${RULES.goal}` : sim.grid.roomName(me.x, me.z); if (H.hp) { const x = Math.max(0, me.alive ? me.hp : 0); if (H.hp.dataset.n !== '' + x) { H.hp.dataset.n = x; H.hp.setAttribute('aria-label', `Health ${x} of ${RULES.life}`); H.hp.classList.toggle('low', x <= 3); H.hp.firstElementChild.textContent = x; [...H.hp.lastElementChild.children].forEach((el, i) => el.classList.toggle('on', i < x)); } }
  const pw = [...Object.keys(me.pow).filter(k => me.pow[k] > 0), ...(me.shield ? ['glass'] : [])], pk = pw.join(); if (H.pows.dataset.k !== pk) { H.pows.dataset.k = pk; H.pows.innerHTML = pw.map(k => `<div style="--c:#${POWERS[k].hex.toString(16)}">${icon.arms[k]}<span>${POWERS[k].name}</span><i></i></div>`).join(''); } [...H.pows.children].forEach((el, i) => el.lastElementChild.style.transform = `scaleX(${POWERS[pw[i]].secs ? me.pow[pw[i]] / POWERS[pw[i]].secs : 1})`); H.ck.classList.toggle('low', L < 20); const ob = objective(); if (H.obj.textContent !== ob) H.obj.textContent = ob;
  if (castDirty && sim.brawl) { castDirty = false; const R = ranks(), top = R.slice(0, 5); if (!top.includes(me)) top[4] = me; H.cast.innerHTML = top.map(c => `<span class="kc ${c === me ? 'me' : ''}">${face(c)}<b>${c.kills}</b></span>`).join(''); }
  if (castDirty) { castDirty = false; H.cast.innerHTML = sim.all.slice(1).map(c => `<span class="${!c.alive ? 'snuffed' : me.role !== 'snuffer' && !sim.suspect(c) ? 'ruled' : ''}">${face(c, { off: !c.alive })}</span>`).join('') + (me.role === 'snuffer' ? '' : `<em>${icon.book}${sim.known.length ? `<u>${sim.known.length}</u>` : ''}</em>`); }
}
function edges() {
  const me = sim.me, list = []; if (me.role !== 'snuffer') { sim.remains.filter(r => !r.read.has(0) && sim.known.length < 3).slice(-2).forEach(r => list.push([r, 'wisp'])); } if (sim.item && me.role === 'wick') list.push([sim.item, 'matchdrop']); if (me.role === 'wick' && !me.spark) { const e = sim.embers.slice().sort((a, b) => dist(a, me) - dist(b, me))[0]; if (e) list.push([e, 'ember']); }
  const g = sim.gear.slice().sort((a, b) => dist(a, me) - dist(b, me)).find(g => POWERS[g.k] || !me.gear); if (g) list.push([g, g.k]);
  if (me.hp <= 7) { const p = sim.pods.slice().sort((a, b) => dist(a, me) - dist(b, me))[0]; if (p) list.unshift([p, 'pod']); }
  while (edgeEls.length < 6) { const d = document.createElement('div'); d.className = 'edge'; edgeEls.push(d); } edgeEls.forEach((el, i) => { if (el.parentElement !== H.edges) H.edges.append(el); const it = list[i]; if (!it) { el.style.opacity = 0; return; } const p = view.project(it[0].x, .5, it[0].z); if (p.on) { el.style.opacity = 0; return; } if (el.dataset.k !== it[1]) { el.dataset.k = it[1]; el.innerHTML = icon.arms[it[1]] || icon[it[1]]; el.classList.toggle('g', !!icon.arms[it[1]]); el.classList.toggle('pod', it[1] === 'pod'); } let { nx, ny } = p; if (p.z > 1) { nx = -nx; ny = -ny; } const m = Math.max(Math.abs(nx) / .88, ny > 0 ? ny / .56 : -ny / .5); nx /= m; ny /= m; el.style.opacity = .95; el.style.transform = `translate(${(nx * .5 + .5) * view.w}px,${(.5 - ny * .5) * view.h}px)`; });
}
const tagEls = {};
function tagTick() {
  if (state !== 'play' && state !== 'spect') return; const me = sim.me, put = []; sim.all.forEach((c, i) => { let el = tagEls[i]; if (!el || !el.isConnected) { el = tagEls[i] = document.createElement('b'); tags.append(el); } const f = view.folk[i]; const on = c.alive && f.vis > .5 && c !== me && (c.shade <= 0); el.style.opacity = on ? 1 : 0; if (!on) return; const p = view.project(c.x, 1.85, c.z); const kn = (sim.exposed === c), key = c.role === 'keeper'; el.className = kn ? 'sus' : key ? 'key' : ''; const n = c.name + (sim.brawl ? ' ' + '●'.repeat(Math.max(0, c.hp)) : '') + (kn ? ', Snuffer' : key ? ', Keeper' : ''); if (el.textContent !== n) el.textContent = n; for (const q of put) if (Math.abs(q.x - p.x) < 62 && Math.abs(q.y - p.y) < 16) p.y = q.y - 16; put.push(p); el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`; });
}
function casebook() {
  const k = sim.known, s = sim.snuffer, v = { shape: SHAPES[s.shape], warm: FLAMES[s.flame].warm ? 'Warm' : 'Cool', top: TOPS[s.top] }, can = sim.me.role === 'wick' && sim.markT <= 0 && sim.keeper?.alive;
  sheet('Casebook', `<div class="clues">${[['shape', 'Lantern'], ['warm', 'Flame'], ['top', 'Top']].map(([i, n]) => `<div>${n}<b>${k.includes(i) ? v[i] : 'Unknown'}</b></div>`).join('')}</div><p>${sim.exposed ? `You saw ${esc(sim.exposed.name)} strike.` : k.length < 3 ? 'Stand beside a fallen guest to learn the next clue.' : 'You have every clue.'}${sim.me.role === 'wick' ? ' Tap a suspect to point the Keeper at them. If you are wrong, the match may be wasted.' : ''}</p><div class="susp">${sim.all.slice(1).map(c => { const ok = sim.suspect(c), st = !c.alive ? 'Snuffed out' : c.role === 'keeper' ? 'Keeper' : c.cleared ? 'Innocent' : sim.exposed === c ? 'The Snuffer' : ok ? traits(c) : 'Ruled out'; return `<button class="${!c.alive ? 'snuffed' : !ok ? 'ruled' : ''} ${sim.mark === c ? 'mk' : ''}" ${ok && can ? `data-a="mark" data-v="${c.id}"` : 'disabled'}>${face(c, { off: !c.alive })}${esc(c.name)}<small>${st}</small></button>`; }).join('')}</div>`, 'cb');
}

// ---------- actions and input
let target = null;
const facing = () => { const me = sim.me; let best = null, bs = 1; for (const c of sim.all) if (c !== me && c.alive && view.folk[c.id].vis > .5) { const d = dist(c, me); if (d > 11 || c.dashT > 0 && d > 5) continue; const a = Math.abs(angDiff(me.face, Math.atan2(c.x - me.x, c.z - me.z))); let s = a / (sim.brawl ? 1.5 : .7) + d * (sim.brawl ? .06 : .02); if (c === sim.exposed) s *= .35; if (s < bs) { bs = s; best = c; } } if (!best) return me.face; const t = dist(best, me) / WEAPONS[sim.arms(me) || 'spark'].v; return Math.atan2(best.x + best.vx * t * .7 - me.x, best.z + best.vz * t * .7 - me.z); };
function act(k) {
  if (state !== 'play' || paused) return; const me = sim.me;
  if (k === 'dash') sim.dash(me); if (k === 'dim') sim.toggleDim(me); if (k === 'shade') { sim.shadeStep(me); } if (k === 'black') sim.blackout(me);
  if (k === 'gun') { if (!sim.throwLight(me, input.aim ?? facing()) && sim.phase === 'grace') toast('Wait for the bell'); }
  if (k === 'main') { if (me.role === 'snuffer') { if (!sim.snuff(me)) { if (sim.phase === 'grace') toast('Wait for the bell'); else if (me.cd <= 0 && !target) toast('Get closer to someone'); } } else if (!sim.throwLight(me, input.aim ?? facing())) { if (sim.phase === 'grace') toast('Wait for the bell'); else if (me.role === 'wick' && !me.spark) toast(`${RULES.embersForSpark - me.embers} more embers make a spark`); } }
}
const pt = {}, aims = k => k === 'gun' || k === 'main' && sim.me.role !== 'snuffer';
addEventListener('pointerdown', e => {
  audio.start(); const b = e.target.closest('[data-act]'); if (b && state === 'play') { e.preventDefault(); b.classList.add('on'); pt[e.pointerId] = { b, k: b.dataset.act, x: e.clientX, y: e.clientY }; if (!aims(b.dataset.act)) act(b.dataset.act); else if (sim.brawl) input.fire = true; return; }
  if (e.target.id !== 'gl' || state !== 'play' || paused) return; if (e.pointerType === 'mouse') { input.mouse = [e.clientX, e.clientY]; if (sim.me.role !== 'snuffer') { const g = view.ground(e.clientX, e.clientY); input.aim = Math.atan2(g.x - sim.me.x, g.z - sim.me.z); if (sim.brawl) { input.fire = true; pt[e.pointerId] = { mouse: true }; } else { act('main'); input.aim = null; } } else if (target) act('main'); else { const g = view.ground(e.clientX, e.clientY); input.aim = Math.atan2(g.x - sim.me.x, g.z - sim.me.z); act('gun'); input.aim = null; } return; }
  if (Object.values(pt).some(p => p.stick)) return; pt[e.pointerId] = { stick: true, x: e.clientX, y: e.clientY }; stick.hidden = false; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.firstElementChild.style.transform = '';
}, { passive: false });
addEventListener('pointermove', e => {
  const p = pt[e.pointerId]; if (!p) return; if (p.mouse) { input.mouse = [e.clientX, e.clientY]; return; } let dx = e.clientX - p.x, dy = e.clientY - p.y, d = Math.hypot(dx, dy);
  if (p.stick) { const m = Math.min(d, 50); if (d > 50) { p.x += dx / d * (d - 50); p.y += dy / d * (d - 50); stick.style.left = p.x + 'px'; stick.style.top = p.y + 'px'; } const k = d > 6 ? Math.min(1, m / 34) : 0; input.x = d ? dx / d * k : 0; input.z = d ? dy / d * k : 0; stick.firstElementChild.style.transform = d ? `translate(${dx / d * m}px,${dy / d * m}px)` : ''; }
  else if (aims(p.k)) { p.drag = d > 16; input.aim = p.drag && (sim.brawl || sim.canThrow(sim.me)) ? Math.atan2(dx, dy) : null; }
});
const up = e => { const p = pt[e.pointerId]; if (!p) return; delete pt[e.pointerId]; input.fire = false; if (p.mouse) input.aim = null; else if (p.stick) { stick.hidden = true; input.x = input.z = 0; } else { p.b.classList.remove('on'); if (aims(p.k) && e.type === 'pointerup' && !sim.brawl) act(p.k); input.aim = null; } };
addEventListener('pointerup', up); addEventListener('pointerup', () => audio.start()); addEventListener('pointercancel', up); addEventListener('contextmenu', e => e.preventDefault());
const release = () => { for (const k in pt) { pt[k].b?.classList.remove('on'); delete pt[k]; } stick.hidden = true; input.x = input.z = 0; input.aim = null; input.fire = false; input.keys = {}; };
addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey) return; const k = e.key.toLowerCase(); input.keys[k] = 1; if (state === 'play') { if (k === 'escape') { screen.firstChild ? back() : pause(); return; } if (k === 'c' && sim.me.role !== 'snuffer' && !sim.brawl) return $('.cb') ? back() : openCase(); if (paused) return; if (k === ' ') { e.preventDefault(); sim.me.role === 'snuffer' ? act('main') : act('dash'); } if (k === 'e' && !sim.brawl) act('main'); if (k === 'f') act('gun'); if (k === 'q') act(sim.me.role === 'snuffer' ? 'shade' : 'dim'); if (k === 'r') act('black'); if (k.startsWith('arrow')) e.preventDefault(); } else if (state === 'reveal' && (k === 'enter' || k === ' ') && !e.target.closest?.('button')) { e.preventDefault(); begin(); } else if (k === 'escape' && state === 'menu') menu(true); });
addEventListener('keyup', e => { input.keys[e.key.toLowerCase()] = 0; }); addEventListener('blur', release);
document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); if (document.hidden && state === 'play' && !paused) pause(); });
function pause() { release(); toastBox.textContent = ''; paused = true; audio.danger(0); settings(); } function openCase() { release(); toastBox.textContent = ''; casebook(); }
function back() { if (state === 'menu') { save.seen = Math.max(save.seen, 1); store(); menu(true); } else { show(''); paused = false; } }
addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; audio.start(); const a = b.dataset.a, v = b.dataset.v; if (a !== 'mark') audio.play('tap');
  if (a === 'play') start(); if (a === 'begin') begin(); if (a === 'hear') hear(); if (a === 'back') back(); if (a === 'wardrobe') wardrobe(); if (a === 'tab') { wtab = +v; wardrobe(); } if (a === 'tasks') tasks(); if (a === 'settings') settings(); if (a === 'help') help(); if (a === 'share') share(b); if (a === 'home') { menu(); } if (a === 'pause') pause(); if (a === 'case') openCase(); if (a === 'quit') menu(); if (a === 'next') spect(1); if (a === 'skip') skip();
  if (a === 'map') { save.map = +v; store(); menu(); } if (a === 'role' || a === 'level') { save[a] = a === 'level' ? +v : v; store(); b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }
  if (a === 'mode') { save.mode = v; store(); b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('.seg.role').hidden = v === 'wildfire'; }
  if (a === 'set') { const k = b.dataset.k; save.set[k] = k === 'q' ? +v : v === '1'; store(); audio.apply(save.set); if (k === 'q') view.quality(+v); settings(); }
  if (a === 'mark') { const c = sim.all[+v]; if (sim.accuse(c)) { audio.play('stamp'); audio.buzz(30); back(); toast(`You pointed the Keeper at ${c.name}`); } }
  if (a === 'claim') { const t = save.tasks[+v]; save.wax += TASKS[t.i].pay; const used = save.tasks.map(q => q.i); do { t.i = save.next++ % TASKS.length; } while (used.includes(t.i)); t.n = 0; store(); audio.play('coin'); tasks(); }
  if (a === 'wear') { const k = b.dataset.k, i = +v, id = k[0] + i; if (k === 'cloak' || k === 'trail') { const own = save.own.includes(id), price = k === 'cloak' ? CLOAKS[i][2] : TRAILS[i][1]; if (!own) { if (save.wax < price) { toast(`You need ${price - save.wax} more wax`, 'menu'); return; } save.wax -= price; save.own.push(id); audio.play('coin'); } save.look[k] = k === 'cloak' ? CLOAKS[i][1] : i; } else save.look[k] = i; store(); view.setLook(look()); wardrobe(); }
});
function skip() { hud.innerHTML = '<div class="spect"><p>Racing to the end of the night</p></div>'; skipping = true; }

// ---------- loop
let last = 0, tested = 0;
function tick(now) {
  if (!window.__manual) requestAnimationFrame(tick); const raw = Math.min(.05, (now - last) / 1000 || .016); last = now; advance(raw);
}
function advance(raw) {
  if (!paused) for (const t of [...timers]) if ((t.s -= raw) <= 0) { const i = timers.indexOf(t); if (i >= 0) { timers.splice(i, 1); t.f(); } }
  if (view.hold > 0) { view.hold -= raw; } const slow = view.hold > 0 ? .25 : 1, dt = raw * speed * slow; if (state === 'over' && speed < 1) speed = Math.min(1, speed + raw * .12);
  if (!paused && state !== 'menu' && state !== 'reveal') {
    const me = sim.me, k = input.keys; if (state === 'play') { const kx = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0), kz = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0); me.mx = kx || input.x; me.mz = kz || input.z; if (screen.firstChild && !(kx || kz)) me.mx = me.mz = 0;
      if (sim.brawl && !me.alive) view.post.fx.grey.value = .6; const m = Object.values(pt).find(p => p.mouse); if (m) { const g = view.ground(...input.mouse); input.aim = Math.atan2(g.x - me.x, g.z - me.z); } if (sim.brawl && (input.fire || k.e) && sim.canThrow(me)) sim.throwLight(me, input.aim ?? facing()); }
    const px = me.x, pz = me.z; if (skipping) { for (let i = 0; i < 160 && sim.phase !== 'end'; i++) sim.step(1 / 30); if (sim.phase === 'end') skipping = false; } else sim.step(dt); if (state === 'play') { footsteps(me, Math.hypot(me.x - px, me.z - pz)); target = me.role === 'snuffer' && sim.phase === 'hunt' && me.cd <= 0 ? sim.snuffTarget(me) : null; }
    let want = 0; const s = sim.snuffer; if (state === 'play' && me !== s && sim.phase === 'hunt' && s.alive) { const d = dist(me, s); if (s.target === me && s.wind > 0) want = 1; else if (s.ai.prey === me && s.cd <= 0) want = clamp(1.1 - d / 7.5, 0, 1) * .75; } if (state === 'play' && me === s && sim.keeper && me.sus >= 1) want = clamp(1.1 - dist(me, sim.keeper) / 9, 0, 1); danger += (want - danger) * Math.min(1, raw * 3); audio.danger(danger); view.post.fx.danger.value = danger; if (state === 'spect' && !view.who.alive && view.mode === 'spect') spect(0);
  }
  view.reduced = reduced.matches; view.frame(paused ? 0.0001 : dt, { target: state === 'play' ? target : null, aim: state === 'play' ? input.aim : null }, raw); if (state === 'play') hudTick(raw); tagTick();
}
let walked = 0; function footsteps(me, d) { walked += d; if (walked > 1.05) { walked = 0; audio.play('step', me.dim ? .3 : 1); } }

const bar = w => { $('#bootbar').style.width = w + '%'; };
async function boot() {
  bar(35); await new Promise(r => setTimeout(r, 30)); try { view = new View($('#gl')); } catch { $('#bootmsg').textContent = 'This device or browser has no WebGL, which the game needs.'; return; }
  bar(60); await new Promise(r => setTimeout(r, 30)); view.onLost = () => { if (state === 'play' && !paused) pause(); }; view.quality(save.set.q); audio.apply(save.set); menu(); bar(85); await new Promise(r => setTimeout(r, 30)); if (!save.seen) help(); view.frame(.016); bar(100); if (!window.__manual) requestAnimationFrame(tick); setTimeout(() => $('#boot').classList.add('go'), 150); setTimeout(() => $('#boot').remove(), 1000);
  window.wickfall = { get sim() { return sim; }, get view() { return view; }, get state() { return state; }, advance, start, begin, input, act, casebook, toast };
}
boot();
