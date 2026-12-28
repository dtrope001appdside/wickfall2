// The rules of Wickfall and the bots. Pure logic: it reports what happened through emit(type, data).
import { TAU, clamp, dist, rand, pick, shuffle, angDiff, damp } from './util.js';
import { Grid } from './maps.js';

export const SHAPES = ['Globe', 'Hexagon', 'Bell'], TOPS = ['Ring', 'Chimney', 'Plume', 'Brim'];
export const FLAMES = [
  { id: 'amber', name: 'Amber', hex: 0xffa23e, warm: true }, { id: 'coral', name: 'Coral', hex: 0xff6a4a, warm: true }, { id: 'rose', name: 'Rose', hex: 0xff6fa3, warm: true },
  { id: 'mint', name: 'Mint', hex: 0x5ff0b0, warm: false }, { id: 'azure', name: 'Azure', hex: 0x55b8ff, warm: false }, { id: 'pearl', name: 'Pearl', hex: 0xc9e4ff, warm: false }];
const NAMES = ['Juniper', 'Tallow', 'Bramble', 'Fennimore', 'Odalys', 'Pip', 'Corvin', 'Maribel', 'Thistle', 'Ignatius', 'Wren', 'Lisbet', 'Barnaby', 'Saffron', 'Quill', 'Dov', 'Noor', 'Hester'];
const CLOAKS = [0x7a3048, 0x2f5a4e, 0x3a4a7a, 0x8a5a2a, 0x5a3a6e, 0x33616e, 0x8e4a3a, 0x4d5a34, 0x6e3a5a, 0x3c3f58];
export const RULES = { grace: 5, hunt: 110, embersForSpark: 5, snuffRange: 1.9, sight: 11, brawl: 100, goal: 15, flames: 3, life: 10, heal: 4, pods: 4 }; // flames = hits a bot can take in Wildfire, life = shots the player can take in any mode
// Everything that can be thrown. n = shots at once, burst = shots in a row, blast = explosion radius, bounce = wall bounces.
export const WEAPONS = {
  match: { name: 'Match', cd: 2.6, v: 19, range: 16, dmg: 3 }, spark: { name: 'Spark', cd: .6, v: 19, range: 10, dmg: 3 },
  ember: { name: 'Ember', cd: .4, v: 20, range: 9.5, dmg: 1 }, dart: { name: 'Dart', cd: 7, v: 21, range: 8.5, dmg: 2 },
  sparkler: { name: 'Sparkler', cd: .75, v: 22, range: 11, dmg: 1, burst: 3, ammo: 4 }, cracker: { name: 'Cracker', cd: .85, v: 20, range: 5.6, dmg: 1, n: 6, spread: .62, ammo: 4 },
  rocket: { name: 'Rocket', cd: 1.2, v: 13, range: 14, dmg: 2, blast: 2.2, ammo: 3 }, pinwheel: { name: 'Pinwheel', cd: .9, v: 15, range: 26, dmg: 2, bounce: 4, ammo: 3 } };
// Collectable powers. secs = how long it lasts, 0 = used at once or until spent.
export const POWERS = {
  wind: { name: 'Tailwind', text: 'Tailwind: run much faster', secs: 7, hex: 0x6fe8ff }, glass: { name: 'Glass bell', text: 'Glass bell: blocks the next hit', secs: 0, hex: 0xbfe6ff },
  flurry: { name: 'Flurry', text: 'Flurry: triple throws, quick reload', secs: 8, hex: 0xff6a4a }, sight: { name: 'Moth sight', text: 'Moth sight: see everyone through walls', secs: 7, hex: 0xc79bff },
  frost: { name: 'Deep frost', text: 'Deep frost: everyone near you is frozen', secs: 0, hex: 0x8fd0ff } };
export const POD = { name: 'Healing pod', hex: 0x6dff9a };
export const GEAR = ['sparkler', 'cracker', 'rocket', 'pinwheel'];
export const LEVELS = [{ name: 'Calm', wind: .75, cd: 8.5, slow: 5.6, err: .3, react: .8, aim2: .1 }, { name: 'Tense', wind: .5, cd: 6.5, slow: 4, err: .19, react: 1, aim2: .16 }, { name: 'Dire', wind: .36, cd: 5, slow: 2.8, err: .11, react: 1.25, aim2: .22 }];
const SPEED = 4.7;

export class Sim {
  constructor({ map, role = 'any', level = 1, look, emit = () => { }, auto = false, mode = 'mystery' }) {
    this.map = map; this.grid = new Grid(map); this.level = LEVELS[level]; this.emit = emit; this.auto = auto;
    this.brawl = mode === 'wildfire'; this.t = this.brawl ? RULES.grace - 3 : 0; this.phase = 'grace'; this.left = this.brawl ? RULES.brawl : RULES.hunt; this.gear = []; this.gearT = 0; this.pods = []; this.podT = 0; this.vol = 0; this.embers = []; this.remains = []; this.shots = []; this.item = null; this.out = new Set(); this.dark = new Map(); this.outages = 0; this.emberT = 0;
    this.clues = shuffle(['shape', 'warm', 'top']); this.known = []; this.exposed = null; this.mark = null; this.markT = 0; this.stats = { embers: 0, clues: 0, snuffs: 0, time: 0, hit: false, spark: false };
    this.cast(look, role); this.me = this.all[0]; for (let i = 0; i < 12; i++) this.dropEmber(); for (let i = 0; i < (this.brawl ? 13 : 9); i++) this.dropGear(); for (let i = 0; i < RULES.pods; i++) this.dropPod();
  }
  cast(look, role) {
    const used = new Set([look.shape + '/' + look.top + '/' + FLAMES[look.flame].warm]), names = shuffle([...NAMES]), cloaks = shuffle([...CLOAKS]);
    const rooms = shuffle(this.grid.byRoom.map((c, i) => i).filter(i => this.grid.byRoom[i].length > 12));
    const G = this.grid; this.open = G.free.filter(i => { for (let j = -2; j < 4; j++) for (let k = -2; k < 3; k++) if (G.solid[i + j * G.W + k] !== 0) return false; return true; }); if (this.open.length < 20) this.open = G.free;
    const mk = (id, tr) => { const p = this.grid.spot(pick(id ? this.grid.byRoom[rooms[id % rooms.length]] : this.open)); return { id, bot: id > 0 || this.auto, name: id ? names[id] : 'You', ...tr, role: 'wick', x: p.x, z: p.z, vx: 0, vz: 0, mx: 0, mz: 0, face: rand(TAU), alive: true, embers: 0, hp: id ? 4 : RULES.life, max: id ? RULES.flames : RULES.life, gear: null, pow: { wind: 0, flurry: 0, sight: 0 }, shield: false, burst: null, kills: 0, falls: 0, streak: 0, lastKill: -9, back: 0, safe: 0, dashT: 0, dashCd: 0, dim: false, dimK: 0, drawn: 0, cd: 0, wind: 0, target: null, shade: 0, shadeCd: 6, blackCd: 8, reload: 0, stun: 0, spark: false, scan: 0, scanId: -1, sus: 0, ai: { path: null, i: 0, goal: null, wait: rand(1.5), think: rand(.3), knows: false, seenT: 0, tell: 0, scared: 0, bold: rand(), stuck: 0 } }; };
    this.all = [mk(0, { ...look })];
    for (let i = 1; i < 10; i++) { let tr; do tr = { shape: Math.floor(rand(3)), top: Math.floor(rand(4)), flame: Math.floor(rand(6)) }; while (used.has(tr.shape + '/' + tr.top + '/' + FLAMES[tr.flame].warm)); used.add(tr.shape + '/' + tr.top + '/' + FLAMES[tr.flame].warm); this.all.push(mk(i, { ...tr, cloak: cloaks[i], trail: 0 })); }
    if (this.brawl) { for (const c of this.all) { c.role = 'fighter'; c.hp = c.max; } this.keeper = null; this.snuffer = { id: -1, x: -99, z: -99, alive: true, drawn: 0, wind: 0, cd: 99, sus: 0, shape: 0, top: 0, flame: 0, ai: {} }; return; }
    let mine = role; if (mine === 'any') { const r = rand(); mine = r < .5 ? 'wick' : r < .75 ? 'keeper' : 'snuffer'; } this.all[0].role = mine; const bots = shuffle(this.all.slice(1)); let k = 0;
    if (mine !== 'snuffer') bots[k++].role = 'snuffer'; if (mine !== 'keeper') bots[k++].role = 'keeper';
    this.snuffer = this.all.find(c => c.role === 'snuffer'); this.keeper = this.all.find(c => c.role === 'keeper'); this.snuffer.cd = 4;
  }
  get alive() { return this.all.filter(c => c.alive); }
  dropEmber() { const f = this.grid.free; for (let k = 0; k < 20; k++) { const p = this.grid.spot(pick(f)); if (this.embers.every(e => dist(e, p) > 3)) { this.embers.push({ ...p, id: this.eid = (this.eid || 0) + 1, born: this.t }); return; } } }
  dropGear() { for (let k = 0; k < 30; k++) { const p = this.grid.spot(); if (this.gear.every(e => dist(e, p) > 4.5)) { this.gear.push({ ...p, id: this.gid = (this.gid || 0) + 1, k: this.gid % 2 ? pick(GEAR) : pick(Object.keys(POWERS)), born: this.t }); return; } } }
  // healing pods are for the player alone
  dropPod() { for (let k = 0; k < 30; k++) { const p = this.grid.spot(); if (dist(p, this.me) > 4 && this.pods.every(e => dist(e, p) > 7) && this.gear.every(e => dist(e, p) > 1.5)) { this.pods.push({ ...p, id: 1000 + (this.pid = (this.pid || 0) + 1), k: 'pod', born: this.t }); return; } } }
  // what this guest would throw right now
  arms(c) { return c.gear ? c.gear.k : c.role === 'fighter' ? 'ember' : c.role === 'snuffer' ? 'dart' : c.role === 'keeper' ? 'match' : c.spark ? 'spark' : null; }
  lampOn(l) { return !this.out.has(l[2]) && !(this.dark.get(l[2]) > this.t); }
  lit(p) { return this.map.lamps.some(l => this.lampOn(l) && Math.hypot(l[0] - p.x, l[1] - p.z) < 4.2); }
  sees(a, b, range = RULES.sight) { if (!b.alive || b.shade > 0 && dist(a, b) > 1.8) return false; if (b.dim && !b.drawn && !this.lit(b)) range = Math.min(range, 3.8); return dist(a, b) < range && this.grid.los(a, b); }
  // --- actions, used by the player and bots alike
  dash(c) { if (!c.alive || c.dashCd > 0 || c.stun > 0) return; c.dashCd = this.brawl ? 2 : 2.8; c.dashT = .22; const m = Math.hypot(c.mx, c.mz); if (m > .1) c.face = Math.atan2(c.mx, c.mz); this.emit('dash', c); }
  toggleDim(c) { if (c.alive) { c.dim = !c.dim; this.emit('dim', c); } }
  snuffTarget(c, r = RULES.snuffRange) { let best = null, bd = r; for (const o of this.all) if (o !== c && o.alive) { const d = dist(c, o); if (d < bd && this.grid.los(c, o)) { bd = d; best = o; } } return best; }
  snuff(c) { if (this.phase !== 'hunt' || c.role !== 'snuffer' || !c.alive || c.cd > 0 || c.wind > 0 || c.stun > 0) return false; const t = this.snuffTarget(c, RULES.snuffRange + .5); if (!t) return false; c.target = t; c.wind = c.bot ? this.level.wind : .28; c.drawn = 3.2; this.emit('draw', c); return true; }
  shadeStep(c) { if (c.role !== 'snuffer' || !c.alive || c.shadeCd > 0 || this.phase !== 'hunt') return; c.shadeCd = 12; c.shade = 3; c.dashCd = 0; this.dash(c); this.emit('shade', c); }
  blackout(c) { if (c.role !== 'snuffer' || !c.alive || c.blackCd > 0 || this.phase !== 'hunt') return; c.blackCd = 20; let g = -1, bd = 1e9; for (const l of this.map.lamps) { const d = Math.hypot(l[0] - c.x, l[1] - c.z); if (d < bd) { bd = d; g = l[2]; } } this.dark.set(g, this.t + 11); this.emit('blackout', { g, c }); }
  canThrow(c) { return c.alive && c.stun <= 0 && this.phase === 'hunt' && c.reload <= 0 && !c.burst && !!this.arms(c); }
  throwLight(c, ang) {
    if (!this.canThrow(c)) return false; const k = this.arms(c), w = WEAPONS[k]; c.reload = w.cd * (c.pow.flurry > 0 ? .5 : 1) * (!c.bot ? 1 : this.brawl ? this.level.slow : c.role === 'keeper' ? 1.4 : 2); c.face = ang; c.safe = 0;
    if (c.gear) { if (--c.gear.ammo <= 0) c.gear = null; } else if (k === 'spark') c.spark = false;
    if (c.role === 'snuffer') c.drawn = Math.max(c.drawn, 2.4);
    if (w.burst) c.burst = { k, n: w.burst, t: 0, off: 0 }; else this.launch(c, k, ang); this.emit('throw', c); return true;
  }
  launch(c, k, ang) { const w = WEAPONS[k], tri = c.pow.flurry > 0 && !w.n, n = tri ? 3 : w.n || 1, spread = tri ? .34 : w.spread, vol = ++this.vol; for (let i = 0; i < n; i++) { const a = ang + (n > 1 ? (i / (n - 1) - .5) * spread : 0), dx = Math.sin(a), dz = Math.cos(a); this.shots.push({ vol, x: c.x + dx * .3, z: c.z + dz * .3, dx, dz, by: c, k, match: k === 'match', dark: c.role === 'snuffer', left: w.range * (n > 1 ? rand(.85, 1.1) : 1), bounce: w.bounce || 0, small: n > 3 || !!w.burst }); } this.emit('launch', { c, k }); }
  accuse(c) { if (this.markT > 0 || !c.alive || !this.me.alive || this.me.role !== 'wick') return false; this.mark = c; this.markT = 10; this.stats.marked ||= c.role === 'snuffer'; if (this.keeper?.alive && this.keeper.bot) c.sus += .55 + this.known.length * .16; // the same for everyone: your evidence is what convinces the Keeper
    this.emit('mark', c); return true; }
  // --- outcomes
  streak(by) { by.streak = this.t - by.lastKill < 6 ? by.streak + 1 : 1; by.lastKill = this.t; by.kills++; }
  // a glass bell takes the blow instead
  guard(t) { if (!t.shield) return false; t.shield = false; t.safe = .5; this.emit('shatter', t); return true; }
  kill(by, t, ranged = false) {
    t.alive = false; t.dim = false; t.burst = null; t.falls++; if (by === this.me) this.stats.snuffs++; this.streak(by);
    if (this.brawl) { t.back = this.t + 2.2; t.streak = 0; if (t.gear) this.gear.push({ x: t.x, z: t.z, k: t.gear.k, id: this.gid++, born: this.t }); t.gear = null; this.emit('snuffed', { by, t }); if (by.kills >= RULES.goal) this.end('brawl'); return; }
    if (!ranged) by.cd = by.bot ? this.level.cd : 3.5;
    this.remains.push({ x: t.x, z: t.z, c: t, read: new Set(), id: t.id }); this.emit('snuffed', { by, t });
    if (t.role === 'keeper') { this.keeper = null; this.item = { x: t.x, z: t.z }; this.emit('matchDrop', this.item); }
    for (const o of this.alive) if (o !== by && o !== this.me && this.sees(o, by, 10)) this.witness(o);
    if (!this.all.some(c => c.alive && c.role !== 'snuffer')) this.end('snuffer');
  }
  witness(o) { if (o.ai.knows) return; o.ai.knows = true; o.ai.tell = rand(9, 18); o.ai.scared = 4; o.ai.forget = this.t + rand(16, 26); this.emit('witness', o); if (o.role === 'keeper') this.snuffer.sus = Math.max(this.snuffer.sus, 1.15); }
  end(win) { if (this.phase === 'end') return; this.phase = 'end'; this.winner = win; for (const c of this.all) { c.mx = c.mz = 0; c.wind = 0; } this.emit('end', win); }
  hit(s, c) {
    const w = WEAPONS[s.k], me = c === this.me; if (!c.alive || c.safe > 0 || this.phase !== 'hunt') return; if (me) { if (c.vol === s.vol) return; c.vol = s.vol; } if (this.guard(c)) return; // several sparks thrown at once count as one shot on the player const d = Math.hypot(c.x - s.x, c.z - s.z) || 1, kx = w.blast ? (c.x - s.x) / d : s.dx, kz = w.blast ? (c.z - s.z) / d : s.dz; c.vx += kx * 7; c.vz += kz * 7;
    const dmg = me ? 1 : w.dmg; if (this.brawl) { c.hp -= dmg; this.emit('hurt', { by: s.by, c }); if (c.hp <= 0) this.kill(s.by, c); return; }
    if (s.dark) { if (me && --c.hp > 0) { this.emit('hurt', { by: s.by, c }); return; } this.kill(s.by, c, true); return; }
    if (c.role === 'snuffer') {
      c.hp -= dmg; if (c.hp > 0) { c.drawn = 3.5; c.stun = .35; c.wind = 0; c.sus = Math.max(c.sus, 1.3); this.emit('hurt', { by: s.by, c }); return; }
      c.alive = false; if (s.by === this.me) { this.stats.hit = true; if (s.k === 'spark') this.stats.spark = true; } this.emit('caught', { by: s.by, c }); this.end('light'); return;
    }
    if (c.stun > 0) return; c.stun = 1.4; this.emit('dazzled', { by: s.by, c }); c.sus = 0; if (this.mark === c) this.mark = null; c.cleared = true;
    if (!s.match) { s.by.gear = null; return; } s.by.cleared = true;
    if (s.by.alive && this.keeper === s.by) { s.by.role = 'wick'; s.by.stun = 1.2; this.keeper = null; this.item = { x: s.by.x, z: s.by.z, ban: s.by, t: this.t + 5 }; this.emit('matchLost', s.by); }
  }
  empower(c, k) {
    if (k === 'glass') c.shield = true; else if (POWERS[k].secs) c.pow[k] = POWERS[k].secs; this.emit('power', { c, k });
    if (k === 'frost') for (const o of this.all) if (o !== c && o.alive && dist(o, c) < 5.5 && this.grid.los(o, c)) { o.stun = Math.max(o.stun, 2); o.iced = this.t + 2; o.wind = 0; }
  }
  respawn(c) { let best = null, bs = -1; for (let k = 0; k < 8; k++) { const p = this.grid.spot(pick(this.open)), d = Math.min(...this.alive.map(o => dist(o, p)), 20); if (d > bs) { bs = d; best = p; } } Object.assign(c, { x: best.x, z: best.z, vx: 0, vz: 0, alive: true, hp: c.max, shield: false, pow: { wind: 0, flurry: 0, sight: 0 }, stun: 0, reload: 0, dashCd: 0, safe: 1.6 }); c.ai.path = null; c.ai.foe = null; this.emit('respawn', c); }
  // --- frame
  step(dt) {
    this.t += dt; if (this.phase === 'grace' && this.t > RULES.grace) { this.phase = 'hunt'; this.emit('hunt'); }
    if (this.phase === 'hunt') {
      this.left -= dt; if (this.me.alive) this.stats.time += dt;
      const due = Math.floor((RULES.hunt - this.left) / 22); if (!this.brawl && due > this.outages && this.outages < 4) { this.outages++; const gs = [...new Set(this.map.lamps.map(l => l[2]))].filter(g => !this.out.has(g)); const g = pick(gs); this.out.add(g); this.emit('outage', g); }
      if (this.left <= 0) { this.left = 0; this.end(this.brawl ? 'brawl' : 'dawn'); }
    }
    for (const c of this.all) if (c.drawn <= 0) c.sus = Math.max(0, c.sus - dt * .03);
    this.idle = this.me.vx ** 2 + this.me.vz ** 2 > .5 ? Math.max(0, (this.idle || 0) - dt * 3) : (this.idle || 0) + dt;
    this.markT = Math.max(0, this.markT - dt); this.emberT += dt; if (this.emberT > 1.6 && this.embers.length < 15) { this.emberT = 0; this.dropEmber(); }
    this.gearT += dt; if (this.gearT > (this.brawl ? 1.6 : 3) && this.gear.length < (this.brawl ? 14 : 10)) { this.gearT = 0; this.dropGear(); }
    if (this.pods.length < RULES.pods && (this.podT += dt) > 5) { this.podT = 0; this.dropPod(); }
    for (const c of this.all) if (c.alive) this.move(c, dt); else if (c.back && this.t > c.back && this.phase === 'hunt') { c.back = 0; this.respawn(c); } this.collisions();
    for (const s of [...this.shots]) this.moveShot(s, dt);
    if (!this.exposed && this.snuffer.drawn > 0 && this.me !== this.snuffer && this.me.alive && this.sees(this.me, this.snuffer)) { this.exposed = this.snuffer; this.emit('exposed', this.snuffer); }
  }
  move(c, dt) {
    for (const k of ['dashCd', 'cd', 'shadeCd', 'blackCd', 'reload', 'stun', 'shade', 'drawn', 'safe']) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt);
    if (c.bot && this.phase !== 'end') this.think(c, dt);
    for (const k in c.pow) if (c.pow[k] > 0) c.pow[k] -= dt;
    if (c.burst) { c.burst.t -= dt; if (c.burst.t <= 0) { c.burst.t = .085; this.launch(c, c.burst.k, c.face + rand(-.05, .05)); if (--c.burst.n <= 0) c.burst = null; } }
    let m = Math.hypot(c.mx, c.mz), ux = 0, uz = 0; if (m > 1) { c.mx /= m; c.mz /= m; m = 1; } if (m > .08) { ux = c.mx; uz = c.mz; }
    let sp = SPEED * (c.bot ? .97 : 1.04) * (c.dim ? .68 : 1); if (c.role === 'snuffer' && (c.drawn > 0 || c.shade > 0)) sp *= 1.1; if (c.pow.wind > 0) sp *= 1.38; if (c.stun > 0) sp = 0;
    if (c.dashT > 0) { c.dashT -= dt; ux = Math.sin(c.face); uz = Math.cos(c.face); sp = 13; c.vx = ux * sp; c.vz = uz * sp; } else { c.vx = damp(c.vx, ux * sp, 13, dt); c.vz = damp(c.vz, uz * sp, 13, dt); }
    c.x += c.vx * dt; c.z += c.vz * dt; this.grid.collide(c);
    if (m > .08 && c.stun <= 0) c.face += angDiff(c.face, Math.atan2(c.mx, c.mz)) * Math.min(1, dt * 12);
    c.dimK = damp(c.dimK, c.dim ? 1 : 0, 6, dt); if (this.phase === 'end') return;
    if (c.wind > 0) { const t = c.target; c.face += angDiff(c.face, Math.atan2(t.x - c.x, t.z - c.z)) * Math.min(1, dt * 14); c.wind -= dt; if (c.wind <= 0) { c.wind = 0; if (t.alive && dist(c, t) < RULES.snuffRange + .25 && this.grid.los(c, t)) { if (this.guard(t)) c.cd = 2; else this.kill(c, t); } else { c.cd = 2.5; this.emit('miss', c); for (const o of this.alive) if (o.bot && o !== c && this.sees(o, c, 9)) this.witness(o); } } }
    for (const e of this.embers) if (Math.hypot(e.x - c.x, e.z - c.z) < .62) { this.embers.splice(this.embers.indexOf(e), 1); c.embers++; if (c === this.me) this.stats.embers++; if (this.brawl && c.hp < c.max) c.hp++; this.emit('ember', { c, e }); break; }
    if (c === this.me && c.hp < c.max) for (const p of this.pods) if (Math.hypot(p.x - c.x, p.z - c.z) < .8) { this.pods.splice(this.pods.indexOf(p), 1); const n = Math.min(RULES.heal, c.max - c.hp); c.hp += n; this.emit('heal', { c, n }); break; }
    for (const g of this.gear) if (Math.hypot(g.x - c.x, g.z - c.z) < .75) { if (POWERS[g.k]) { this.gear.splice(this.gear.indexOf(g), 1); this.empower(c, g.k); break; } if (c.gear && c.gear.k !== g.k && c.gear.ammo >= WEAPONS[c.gear.k].ammo) continue; if (c.bot && !this.brawl && c.role === 'wick' && c.ai.bold < .72) continue; this.gear.splice(this.gear.indexOf(g), 1); c.gear = { k: g.k, ammo: WEAPONS[g.k].ammo }; c.reload = Math.min(c.reload, .15); this.emit('gear', { c, k: g.k }); break; }
    if (c.role === 'wick' && !c.spark && c.embers >= RULES.embersForSpark + (c.bot ? 6 : 0)) { c.embers -= RULES.embersForSpark; c.spark = true; this.emit('spark', c); }
    if (this.item && c.role === 'wick' && !(this.item.ban === c && this.t < this.item.t) && dist(this.item, c) < .8) { c.role = 'keeper'; c.reload = 1; this.keeper = c; this.item = null; this.emit('matchTaken', c); }
    let near = null; if (c.role !== 'snuffer') for (const r of this.remains) if (!r.read.has(c.id) && dist(r, c) < 1.25) near = r;
    if (near) { c.scan = c.scanId === near.id ? c.scan + dt : 0; c.scanId = near.id; if (c.scan > 1.2) { near.read.add(c.id); c.scan = 0; this.read(c); } } else { c.scan = 0; c.scanId = -1; }
  }
  read(c) { if (c === this.me) { this.stats.clues++; const k = this.clues[this.known.length]; if (k) this.known.push(k); this.emit('clue', k || null); } if (c.bot) { c.ai.clues = (c.ai.clues || 0) + 1; this.snuffer.sus += c.role === 'keeper' ? .13 : .02; this.emit('botClue', c); } }
  fits(c) { return this.known.every(k => k === 'warm' ? FLAMES[c.flame].warm === FLAMES[this.snuffer.flame].warm : c[k] === this.snuffer[k]); }
  suspect(c) { return c !== this.me && !c.cleared && c.role !== 'keeper' && c.alive && this.fits(c) && (!this.exposed || this.exposed === c); }
  collisions() { const a = this.all; for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) if (a[i].alive && a[j].alive) { const dx = a[j].x - a[i].x, dz = a[j].z - a[i].z, d = Math.hypot(dx, dz); if (d < .55 && d > .001) { const p = (.55 - d) / 2 / d; a[i].x -= dx * p; a[i].z -= dz * p; a[j].x += dx * p; a[j].z += dz * p; this.grid.collide(a[i]); this.grid.collide(a[j]); } } }
  moveShot(s, dt) {
    const w = WEAPONS[s.k], n = 5, d = w.v * dt / n; for (let k = 0; k < n; k++) {
      const ox = s.x, oz = s.z; s.x += s.dx * d; s.z += s.dz * d; s.left -= d; const c = this.all.find(c => c.alive && c !== s.by && c.dashT <= 0 && !(c.safe > 0) && Math.hypot(c.x - s.x, c.z - s.z) < .52); let wall = this.grid.isOpaque(s.x, s.z);
      if (wall && s.bounce > 0) { s.bounce--; const hx = this.grid.isOpaque(s.x, oz), hz = this.grid.isOpaque(ox, s.z); if (hx || !hz) s.dx *= -1; if (hz || !hx) s.dz *= -1; s.x = ox; s.z = oz; this.emit('bounce', s); wall = false; }
      if (c || wall || s.left <= 0) {
        this.shots.splice(this.shots.indexOf(s), 1); if (wall) { s.x = ox; s.z = oz; } this.emit('shotEnd', { ...s, hit: !!c, blast: w.blast || 0 }); if (this.phase !== 'hunt') return;
        if (w.blast) { for (const o of [...this.all]) if (o.alive && o !== s.by && dist(o, s) < w.blast && this.grid.los(s, o)) this.hit(s, o); } else if (c) this.hit(s, c); return;
      }
    }
  }
  // --- bot minds
  go(c, p, avoid) { const a = c.ai; a.path = this.grid.path(c, p, avoid); a.i = 0; a.goal = p; a.stuck = 0; return !!a.path; }
  follow(c, dt) {
    const a = c.ai; if (!a.path || a.i >= a.path.length) { c.mx = c.mz = 0; a.path = null; return true; }
    const p = a.path[a.i], dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d < .3) { a.i++; return false; } c.mx = dx / d; c.mz = dz / d;
    if (Math.hypot(c.vx, c.vz) < .7) { a.stuck += dt; if (a.stuck > .7) { a.path = null; a.stuck = 0; } } else a.stuck = 0; return false;
  }
  far(c, from) { let best = null, bs = -1e9; for (let k = 0; k < 9; k++) { const p = this.grid.spot(), s = dist(p, from) * 1.3 - dist(p, c) * .6 + (this.grid.los(from, p) ? 0 : 5); if (s > bs) { bs = s; best = p; } } return best; }
  flee(c, from) { const a = c.ai; if (!a.path || !a.fleeing || a.i >= a.path.length) { this.go(c, this.far(c, from), from); a.fleeing = true; } if (dist(c, from) < 3.2 && c.dashCd <= 0 && rand() < .08) this.dash(c); }
  wander(c) {
    const a = c.ai; a.fleeing = false; if (a.path) return; if (a.wait > 0) return;
    const r = rand(); let e = null; if (rand() < .4) { let bd = 13; for (const x of this.gear) { if (!POWERS[x.k] && !this.brawl && c.role === 'wick' && a.bold < .72) continue; const d = dist(x, c); if (d < bd) { bd = d; e = x; } } } if (!e && r < .72) { let bd = 14 + a.bold * 8; for (const x of this.embers) { const d = dist(x, c) + rand(5); if (d < bd) { bd = d; e = x; } } }
    if (!this.go(c, e || this.grid.spot())) a.wait = .3; else a.wait = rand(.1, r > .8 ? 2.6 : .8);
  }
  think(c, dt) {
    const a = c.ai; if (a.wait > 0 && !a.path) a.wait -= dt; a.think -= dt; a.scared = Math.max(0, a.scared - dt);
    if (a.think <= 0) { a.think = rand(.14, .26); if (a.knows && this.t > a.forget) { a.knows = false; a.tell = 0; } if (this.brawl) this.thinkFighter(c); else if (c.role === 'snuffer') this.thinkSnuffer(c); else this.thinkGuest(c); }
    if (a.knows && c.role !== 'keeper' && c.role !== 'snuffer' && a.tell > 0) { a.tell -= dt; if (this.keeper?.alive && (a.tell <= 0 || dist(c, this.keeper) < 6)) { a.tell = 0; this.snuffer.sus += .13; if (this.snuffer === this.me) this.emit('told', c); } }
    if (c.wind > 0) { const t = c.target; c.mx = (t.x - c.x); c.mz = (t.z - c.z); } else if (a.weave && this.t < a.weave.t) { c.mx = a.weave.x; c.mz = a.weave.z; } else this.follow(c, dt);
  }
  thinkGuest(c) {
    const a = c.ai, s = this.snuffer; if (s.drawn > 0 && this.sees(c, s) && rand() < .8) this.witness(c);
    const danger = a.knows && this.sees(c, s, 9), d = dist(c, s);
    if (c.role === 'keeper') {
      let t = null; for (const o of this.all) if (o !== c && o.alive && o.sus >= 1 && this.sees(c, o, 13) && (!t || o.sus > t.sus)) t = o;
      if (t && this.phase === 'hunt') {
        const td = dist(c, t); a.seenT += .2; if (c.reload <= 0 && a.seenT > this.level.react && td < 8) { const lead = td / 17; const ang = Math.atan2(t.x + t.vx * lead * .8 - c.x, t.z + t.vz * lead * .8 - c.z) + (rand() + rand() - 1) * (.05 + this.level.aim2 + td * .045); this.throwLight(c, ang); a.seenT = 0; return; }
        if (c.reload > 0 && t === s && td < 4) return this.flee(c, s); a.fleeing = false; if (td > 4.5) this.go(c, { x: t.x, z: t.z }); else a.path = null; return;
      }
      a.seenT = 0; const m = this.all.find(o => (o.sus >= 1 || this.mark === o && this.markT > 0) && o.alive && o !== c); if (m && !a.path && rand() < .25) { this.go(c, this.grid.spot(pick(this.grid.byRoom[Math.max(0, this.grid.roomAt(m.x, m.z))]))); return; }
    } else {
      if (danger && (d < 7 || a.scared > 0)) { if (this.canThrow(c) && d < 6 && d > 1.4 && rand() < .018) { this.throwLight(c, Math.atan2(s.x - c.x, s.z - c.z) + (rand() - .5) * .8); return; } return this.flee(c, s); }
      if (this.item && a.bold > .35 && !(this.item.ban === c && this.t < this.item.t) && dist(c, this.item) < 14 && a.goal !== this.item) { if (this.go(c, this.item)) return; }
    }
    if (!a.path) { const r = this.remains.find(r => !r.read.has(c.id) && dist(r, c) < 9 && this.grid.los(r, c)); if (r) { if (dist(r, c) > 1) this.go(c, { x: r.x, z: r.z }); else a.wait = .5; return; } }
    if (!this.lit(c) && a.bold < .4 && !a.fleeing) { if (!c.dim && rand() < .03) this.toggleDim(c); } else if (c.dim && rand() < .1) this.toggleDim(c);
    this.wander(c);
  }
  thinkFighter(c) {
    const a = c.ai; if (this.phase !== 'hunt') return this.wander(c); let t = null, bd = 12.5; for (const o of this.all) if (o !== c && o.alive && o.safe <= 0) { const d = dist(o, c) + (o === a.foe ? -2 : 0) + (o === this.me ? 1.5 : 0); if (d < bd && this.sees(c, o, 12)) { bd = d; t = o; } }
    if (t !== a.foe) { a.foe = t; a.seenT = 0; } if (!t) { a.weave = null; return this.wander(c); } a.seenT += .2; const d = dist(c, t), k = this.arms(c), w = WEAPONS[k], ang = Math.atan2(t.x - c.x, t.z - c.z);
    if (c.reload <= 0 && a.seenT > .7 && d < w.range * .95) { const lead = d / w.v; this.throwLight(c, Math.atan2(t.x + t.vx * lead * .8 - c.x, t.z + t.vz * lead * .8 - c.z) + (rand() + rand() - 1) * this.level.err * 1.4); }
    if (c.hp === 1 && rand() < .3) { const e = this.embers.find(e => dist(e, c) < 7); if (e) { a.weave = null; this.go(c, e); return; } }
    const want = k === 'cracker' ? 3 : 5.5, side = a.bold > .5 ? 1 : -1; if (rand() < .08) a.bold = rand(); const v = ang + (d > want + 1 ? .55 : d < want - 1.5 ? 2.5 : 1.5) * side; const x = Math.sin(v), z = Math.cos(v);
    if (this.grid.ray(c.x, c.z, x, z, 1.1, this.grid.solid) < 1) a.bold = 1 - a.bold; a.weave = { x, z, t: this.t + .4 }; a.path = null; if (c.dashCd <= 0 && rand() < .1) { c.mx = x; c.mz = z; this.dash(c); }
  }
  thinkSnuffer(c) {
    const a = c.ai; if (this.phase !== 'hunt') return this.wander(c); const k = this.keeper;
    if (c.sus >= 1 && k?.alive && this.sees(c, k, 9) && c.wind <= 0) { if (dist(c, k) < 3 && c.cd <= 0 && k.reload > 0) this.snuff(c); else { if (c.shadeCd <= 0) this.shadeStep(c); this.flee(c, k); return; } }
    if (c.cd > 0) { a.prey = null; if (c.drawn > 0 && !a.fleeing) { if (rand() < .4) this.shadeStep(c); this.go(c, this.far(c, c)); a.fleeing = true; return; } if (a.fleeing && a.path) return; return this.wander(c); }
    const spent = RULES.hunt - this.left, alive = this.alive.length, allow = spent < 35 ? 0 : spent < 70 ? 1 : 3;
    if (!a.prey?.alive || rand() < .06) { let best = null, bs = 1e9; for (const o of this.all) if (o !== c && o.alive) { const w = this.alive.filter(p => p !== c && p !== o && dist(p, o) < 8 && this.grid.los(p, o)).length; const s = dist(c, o) + Math.max(0, w - allow) * 9 + (o.dim ? 7 : 0) + (o === this.me ? 2.5 - clamp((this.idle - 3) * 1.2, 0, 16) : 0) + (o === k ? (spent > 30 ? -4 : 5) : 0) + (o === a.prey ? -2 : 0); if (s < bs) { bs = s; best = o; } } a.prey = best; }
    const p = a.prey; if (!p) return this.wander(c); const watched = k?.alive && k !== p && (dist(k, c) < 6 || this.sees(k, c, 14)); const d = dist(c, p), w = this.alive.filter(o => o !== c && o !== p && dist(o, p) < 8 && this.grid.los(o, c)).length;
    if (d < RULES.snuffRange && this.grid.los(c, p) && !watched && (w <= allow || alive < 4)) { if (w && c.blackCd <= 0) this.blackout(c); this.snuff(c); return; }
    if (d > 2 && d < 7 && !watched && w <= allow && this.canThrow(c) && this.grid.los(c, p) && rand() < .08) { const q = WEAPONS[this.arms(c)]; this.throwLight(c, Math.atan2(p.x + p.vx * d / q.v * .8 - c.x, p.z + p.vz * d / q.v * .8 - c.z) + (rand() + rand() - 1) * this.level.err * .9); return; }
    a.fleeing = false; if (d < 2.4 && (w > allow || watched)) { if (!a.path) this.wander(c); if (rand() < .05) a.prey = null; return; } this.go(c, { x: p.x, z: p.z }); if (d < 5 && d > 2 && c.dashCd <= 0 && w <= allow && spent > 40 && rand() < .06) this.dash(c);
  }
}
