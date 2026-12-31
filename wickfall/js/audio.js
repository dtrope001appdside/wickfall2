// Music and effects are synthesised live with Web Audio. Only the spoken introduction uses recordings (voice/).
let ctx, master, music, sfx, rev, noiseBuf, on = { sound: true, music: true, haptics: true }, danger = 0, nextBeat = 0, nextNote = 0, chord = 0, mood = 'menu', speech = null, timer, beat = 0, nextTick = 0;
const CH = { menu: [[50, 57, 60, 65], [46, 53, 58, 62], [43, 50, 58, 62], [45, 52, 57, 61]], hunt: [[38, 50, 53, 57], [37, 49, 53, 56], [34, 46, 53, 58], [33, 45, 52, 58]] };
const f = m => 440 * 2 ** ((m - 69) / 12);
export const audio = {
  start() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    master = ctx.createGain(); const comp = ctx.createDynamicsCompressor(); master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 3.2; }
    rev = ctx.createConvolver(); rev.buffer = ir; const rg = ctx.createGain(); rg.gain.value = .5; rev.connect(rg).connect(master);
    music = ctx.createGain(); music.connect(master); music.connect(rev); sfx = ctx.createGain(); sfx.connect(master); sfx.connect(rev);
    this.apply(on); nextNote = ctx.currentTime + .1; clearInterval(timer); timer = setInterval(tick, 90);
  },
  apply(s) { on = { ...on, ...s }; if (!ctx) return; sfx.gain.value = on.sound ? .8 : 0; music.gain.value = on.music ? speech ? .1 : .34 : 0; },
  // spoken lines: heard even with effects off, because the player asked for them. The music drops while one plays.
  async clip(url) { try { const r = await fetch(url); return r.ok && ctx ? await ctx.decodeAudioData(await r.arrayBuffer()) : null; } catch { return null; } },
  say(buf) { return new Promise(done => { const s = ctx.createBufferSource(); s.buffer = buf; s.connect(master); speech = s; this.apply({}); s.onended = () => { if (speech === s) { speech = null; this.apply({}); } done(); }; s.start(); }); },
  hush() { const s = speech; speech = null; this.apply({}); try { s?.stop(); } catch { } },
  mood(m) { mood = m; }, danger(v) { danger = v; },
  sleep(z) { if (ctx) z ? ctx.suspend() : ctx.resume(); },
  buzz(p) { if (on.haptics) try { navigator.vibrate?.(p); } catch { } },
  play(n, vol = 1) { if (ctx && ctx.state === 'running' && on.sound && vol > .02) S[n]?.(ctx.currentTime, vol); },
};
function tone(t, fr, d, v, type = 'sine', to, out = sfx, a = .005) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(fr, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
function hiss(t, d, v, fr, q = 1, to, type = 'bandpass', a = .01, out = sfx) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(fr, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + .02); }
let step = 0;
const S = {
  tap: t => { tone(t, 620, .07, .12, 'triangle', 420); },
  step: (t, v) => { hiss(t, .06, .10 * v, step++ % 2 ? 420 : 520, 2); },
  ember: (t, v) => { const n = [0, 3, 7, 10, 12][step++ % 5]; tone(t, f(74 + n), .5, .13 * v, 'sine'); tone(t + .05, f(81 + n), .6, .07 * v, 'triangle'); },
  spark: t => { [0, 4, 7, 12, 16].forEach((n, i) => tone(t + i * .06, f(69 + n), .7, .12, 'triangle')); hiss(t, .5, .1, 3000, 1, 7000); },
  dash: (t, v) => hiss(t, .26, .3 * v, 500, 1.2, 2200),
  dim: t => tone(t, 420, .25, .1, 'sine', 180), undim: t => tone(t, 180, .25, .1, 'sine', 420),
  draw: (t, v) => { tone(t, 1400, .5, .1 * v, 'sawtooth', 2300); tone(t, 1412, .5, .1 * v, 'square', 2330); tone(t, 90, .6, .3 * v, 'sine', 55); },
  snuff: (t, v) => { hiss(t, .9, .55 * v, 3200, .7, 160); tone(t, 180, .7, .5 * v, 'sine', 38); tone(t + .05, 900, .8, .08 * v, 'triangle', 120); },
  pew: (t, v) => { tone(t, 980 + Math.random() * 120, .13, .2 * v, 'square', 260); hiss(t, .1, .22 * v, 3200, 1, 900); },
  boom: (t, v) => { tone(t, 120, .7, .85 * v, 'sine', 28); hiss(t, .8, .7 * v, 1800, .5, 120, 'lowpass'); },
  hurt: (t, v) => { tone(t, 520, .12, .24 * v, 'triangle', 210); hiss(t, .05, .2 * v, 2400); },
  bounce: (t, v) => tone(t, 1500, .12, .12 * v, 'triangle', 900),
  gear: t => { tone(t, 330, .09, .2, 'square', 440); tone(t + .08, 660, .16, .16, 'square'); hiss(t, .06, .2, 1500); },
  power: t => [0, 7, 12, 19, 24].forEach((n, i) => tone(t + i * .045, f(64 + n), .5, .12, 'triangle')),
  frost: (t, v) => { hiss(t, .9, .4 * v, 6000, 2, 1500); [0, 3, 7, 12].forEach((n, i) => tone(t + i * .03, f(88 - n), .8, .07 * v, 'sine')); },
  shatter: (t, v) => { for (let i = 0; i < 6; i++) tone(t + i * .025, 2200 + Math.random() * 2600, .22, .07 * v, 'triangle'); hiss(t, .2, .3 * v, 6500, 1); },
  streak: t => [0, 4, 7, 12].forEach((n, i) => tone(t + i * .07, f(69 + n), .28, .15, 'sawtooth')),
  miss: (t, v) => { hiss(t, .2, .3 * v, 900, 1, 300); tone(t + .05, 2100, .3, .08 * v, 'square', 1700); },
  throw: (t, v) => { hiss(t, .5, .5 * v, 1200, .7, 5000); tone(t, 300, .4, .2 * v, 'sawtooth', 900); },
  burst: (t, v) => { hiss(t, .5, .45 * v, 2600, .6, 300); tone(t, 700, .3, .15 * v, 'triangle', 200); },
  caught: t => { tone(t, 55, 1.8, .7, 'sine', 32); hiss(t, 1.6, .5, 6000, .5, 400); [0, 7, 12, 16, 19, 24].forEach((n, i) => tone(t + .1 + i * .07, f(57 + n), 1.8, .11, 'triangle')); },
  bell: t => { for (const [m, v] of [[1, .3], [2.01, .2], [2.74, .16], [4.1, .08], [5.4, .05]]) tone(t, 146 * m, 3.4 / m ** .4, v, 'sine'); },
  outage: t => { tone(t, 130, 1.3, .3, 'sawtooth', 34); hiss(t, .15, .3, 4000, 2); hiss(t + .18, .1, .2, 5000, 2); },
  clue: t => { [0, 5, 9, 14].forEach((n, i) => tone(t + i * .11, f(67 + n), .9, .12, 'sine')); },
  stamp: t => { tone(t, 140, .14, .5, 'sine', 60); hiss(t, .06, .25, 900); },
  alarm: t => { [0, .16, .32].forEach(d => { tone(t + d, 587, .13, .14, 'square'); tone(t + d, 830, .13, .1, 'square'); }); },
  shade: (t, v) => hiss(t, 1.1, .3 * v, 260, 2.5, 1300),
  win: t => { [[62, 66, 69], [67, 71, 74], [69, 74, 78, 81]].forEach((c, i) => c.forEach(n => tone(t + i * .24, f(n), i === 2 ? 2.6 : .6, .1, 'triangle'))); },
  lose: t => { [[57, 60, 64], [55, 58, 62], [50, 53, 57]].forEach((c, i) => c.forEach(n => tone(t + i * .34, f(n), i === 2 ? 2.8 : .8, .1, 'triangle'))); },
  coin: t => { tone(t, 1180, .1, .1, 'square'); tone(t + .07, 1760, .3, .09, 'square'); },
};
function tick() {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime;
  if (t > nextNote - .2) { const c = CH[mood === 'menu' ? 'menu' : 'hunt'][chord++ % 4], L = mood === 'menu' ? 5.2 : 6.4; nextNote = Math.max(t, nextNote) + L; if (on.music) { c.forEach((n, i) => { tone(nextNote - L + i * .03, f(n), L * 1.25, .13, i ? 'triangle' : 'sine', 0, music, 1.6); }); const k = mood === 'menu' ? 7 : 3; for (let i = 0; i < k; i++) tone(nextNote - L + (i + Math.random() * .4) * L / k, f(c[1 + Math.floor(Math.random() * 3)] + 24), 2.2, mood === 'menu' ? .07 : .035, 'sine', 0, music); } }
  if (mood !== 'menu') { // driving drums and bass while a round is on
    const len = 60 / (mood === 'blitz' ? 146 : 126) / 2, c = CH.hunt[(chord + 3) % 4]; if (nextTick < t - .3) nextTick = t + .05;
    while (nextTick < t + .22) { const n = beat++ % 16, q = nextTick; if (on.music) { if (n % 4 === 0 || mood === 'blitz' && n === 14) tone(q, 128, .17, 1.0, 'sine', 42, music); if (n % 4 === 2) hiss(q, .05, .28, 7500, 1, 0, 'highpass', .002, music); if (n % 8 === 4) hiss(q, .13, .42, 1900, .8, 900, 'bandpass', .002, music); if ([0, 3, 6, 8, 11, 14].includes(n)) tone(q, f(c[0] + (n === 14 ? 12 : 0)), .2, .42, 'triangle', 0, music); if (mood === 'blitz' && n % 2) tone(q, f(c[1 + (n >> 1) % 3] + 24), .12, .1, 'square', 0, music); } nextTick += len; }
  }
  if (danger > .05 && t > nextBeat) { nextBeat = t + 1.05 - danger * .55; if (on.sound) { tone(t + .02, 62, .16, .75 * danger, 'sine', 40); tone(t + .2, 54, .18, .5 * danger, 'sine', 36); } if (danger > .5) audio.buzz(14); }
}
