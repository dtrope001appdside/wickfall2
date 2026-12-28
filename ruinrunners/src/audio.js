// Ruinrunners audio. Everything is synthesised: no files, no samples from anywhere, all music original.
// How it works
//  * Instruments, drums, effects and engine loops are computed once in plain JS into small AudioBuffers
//    (in short slices so the main thread keeps breathing), then played back by a sampler: one
//    BufferSource + one Gain per note. That keeps the running node graph tiny on phones.
//  * Themes are written in a small tracker notation (see THEMES) and compiled into bars of events.
//  * A deck schedules a theme ahead on the audio clock. Buses are faded by intensity.
const TAU = Math.PI * 2;
const num = (v, d = 0) => (typeof v === 'number' && isFinite(v) ? v : d);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const rng = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; };

// ------------------------------------------------------------------ DSP canvas
// A stereo (or mono) scratch buffer that layers can be added to.
class Pad {
  constructor(sr, dur, seed = 1) { this.sr = sr; this.n = Math.ceil(sr * dur); this.L = new Float32Array(this.n); this.R = new Float32Array(this.n); this.rnd = rng(seed); }
  // Oscillator layer. f -> f1 glides exponentially over the note, or with time constant c.
  osc(o) {
    const { sr, L, R } = this, t0 = o.t || 0, d = o.d || .3, f0 = o.f, f1 = o.f1 || f0, c = o.c || 0, a = o.a || .002, k = o.k || d / 4, hold = o.h || 0, g = o.g ?? 1, w = o.w || 'sin', p = o.p || 0;
    const gl = g * Math.min(1, 1 - p), gr = g * Math.min(1, 1 + p), fm = o.fm, vib = o.vib, tr = o.tr, dr = o.dr || 0;
    const i0 = Math.floor(t0 * sr), n = Math.min(this.n - i0, Math.floor(d * sr));
    let ph = o.ph || 0, mp = 0; const lr = f0 !== f1 ? Math.log(f1 / f0) : 0, fade = .006;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let f = lr === 0 ? f0 : c ? f1 + (f0 - f1) * Math.exp(-t / c) : f0 * Math.exp(lr * t / d);
      if (vib) f *= 1 + vib[1] * Math.sin(TAU * vib[0] * t);
      let e = t < a ? t / a : t < a + hold ? 1 : Math.exp(-(t - a - hold) / k);
      if (d - t < fade) e *= Math.max(0, (d - t) / fade);
      if (tr) e *= 1 - tr[1] * (.5 + .5 * Math.sin(TAU * tr[0] * t));
      const dt = f / sr; ph += dt; if (ph >= 1) ph -= Math.floor(ph);
      let v;
      if (fm) { mp += dt * fm[0]; if (mp >= 1) mp -= Math.floor(mp); v = Math.sin(TAU * ph + fm[1] * Math.exp(-t / fm[2]) * Math.sin(TAU * mp)); }
      else if (w === 'sin') v = Math.sin(TAU * ph);
      else if (w === 'saw') v = saw(ph, dt);
      else if (w === 'sq') v = saw(ph, dt) - saw(ph >= .5 ? ph - .5 : ph + .5, dt);
      else v = 1 - 4 * Math.abs(ph - .5);
      if (dr) v = Math.tanh(v * dr * (.3 + .7 * e));
      v *= e; L[i0 + i] += v * gl; R[i0 + i] += v * gr;
    }
    return this;
  }
  // Filtered noise layer, filter gliding f -> f1.
  nz(o) {
    const { sr, L, R, rnd } = this, t0 = o.t || 0, d = o.d || .3, f0 = o.f || 1000, f1 = o.f1 || f0, q = o.q || .7, a = o.a || .001, k = o.k || d / 4, hold = o.h || 0, g = o.g ?? 1, ty = o.ty || 'bp', p = o.p || 0, wide = o.wide ?? .6, tr = o.tr, cr = o.cr || 0, dr = o.dr || 0;
    const gl = Math.min(1, 1 - p) * g, gr = Math.min(1, 1 + p) * g, i0 = Math.floor(t0 * sr), n = Math.min(this.n - i0, Math.floor(d * sr)), lr = Math.log(f1 / f0), kq = 1 / q, c = o.c || 0;
    let a1 = 0, a2 = 0, a3 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0, hld = 0; const mono = 1 - wide;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      if ((i & 15) === 0) { const f = Math.min(sr * .45, c ? f1 + (f0 - f1) * Math.exp(-t / c) : f0 * Math.exp(lr * t / d)), G = Math.tan(Math.PI * f / sr); a1 = 1 / (1 + G * (G + kq)); a2 = G * a1; a3 = G * a2; }
      let e = t < a ? t / a : t < a + hold ? 1 : Math.exp(-(t - a - hold) / k);
      if (d - t < .006) e *= Math.max(0, (d - t) / .006);
      if (tr) e *= 1 - tr[1] * (.5 + .5 * Math.sin(TAU * tr[0] * t));
      let nl = rnd() * 2 - 1, nr = rnd() * 2 - 1;
      if (cr) { if (rnd() < cr / sr) hld = 1; hld *= .996; nl *= hld * 3; nr *= hld * 3; }
      const m = nl; nl = m; nr = m * mono + nr * wide;
      let v3 = nl - x2, v1 = a1 * x1 + a2 * v3, v2 = x2 + a2 * x1 + a3 * v3; x1 = 2 * v1 - x1; x2 = 2 * v2 - x2;
      let l = ty === 'lp' ? v2 : ty === 'bp' ? v1 * kq : nl - kq * v1 - v2;
      v3 = nr - y2; v1 = a1 * y1 + a2 * v3; v2 = y2 + a2 * y1 + a3 * v3; y1 = 2 * v1 - y1; y2 = 2 * v2 - y2;
      let r = ty === 'lp' ? v2 : ty === 'bp' ? v1 * kq : nr - kq * v1 - v2;
      if (dr) { l = Math.tanh(l * dr); r = Math.tanh(r * dr); }
      L[i0 + i] += l * e * gl; R[i0 + i] += r * e * gr;
    }
    return this;
  }
  // Inharmonic metal: a cluster of decaying partials.
  metal(o) { const r = [1, 1.483, 1.932, 2.546, 2.63, 3.897, 4.71, 6.12], m = o.n || 6; for (let i = 0; i < m; i++) this.osc({ ...o, f: o.f * r[i], f1: undefined, g: (o.g ?? 1) / (1 + i * .55), k: (o.k || .2) / (1 + i * .35), p: (i % 2 ? 1 : -1) * .35 * (o.wide ?? 1), ph: this.rnd() }); return this; }
  each(fn) { const { L, R, n } = this; for (let i = 0; i < n; i++) { L[i] = fn(L[i]); R[i] = fn(R[i]); } return this; }
  drive(a) { const m = 1 / Math.tanh(a); return this.each(v => Math.tanh(v * a) * m); }
  crush(bits, hold) { const q = Math.pow(2, bits); let a = 0, b = 0; for (let i = 0; i < this.n; i++) { if (i % hold === 0) { a = Math.round(this.L[i] * q) / q; b = Math.round(this.R[i] * q) / q; } this.L[i] = a; this.R[i] = b; } return this; }
  filt(ty, f, q = .7) { for (const b of [this.L, this.R]) svf(b, this.sr, ty, f, q); return this; }
  // Small baked room: cheap comb tail so one-shots have air without a live reverb.
  tail(g = .25, fb = .72, damp = .45) {
    const s = this.sr / 44100;
    [[this.L, [1123, 1361, 1597, 1789]], [this.R, [1187, 1307, 1657, 1831]]].forEach(([b, ds]) => {
      const out = new Float32Array(this.n);
      for (const d0 of ds) { const D = Math.floor(d0 * s), l = new Float32Array(D); let p = 0, z = 0; for (let i = 0; i < this.n; i++) { const y = l[p]; z = y * (1 - damp) + z * damp; l[p] = b[i] + z * fb; out[i] += y; if (++p >= D) p = 0; } }
      for (let i = 0; i < this.n; i++) b[i] += out[i] * g * .4;
    });
    const F = Math.floor(this.sr * .04); for (let i = 0; i < F; i++) { const k = i / F, j = this.n - 1 - i; this.L[j] *= k; this.R[j] *= k; }
    return this;
  }
  // Level to a target loudness: the loudest 60 ms window reaches `rms`, peaks kept under `pk`.
  norm(rms = .25, pk = .95, ear = 0) {
    const { L, R, n } = this; let dl = 0, dr = 0; const c = 1 - TAU * 18 / this.sr; let xl = 0, xr = 0;
    for (let i = 0; i < n; i++) { const l = L[i], r = R[i]; dl = c * dl + l - xl; dr = c * dr + r - xr; xl = l; xr = r; L[i] = dl; R[i] = dr; }
    const W = Math.max(64, Math.floor(this.sr * .06)); let best = 1e-9, peak = 1e-9, wl = 0, wr = 0; const kw = ear ? 1 - Math.exp(-TAU * ear / this.sr) : 0; // `ear`: judge loudness with the lows discounted, as small speakers do
    for (let s = 0; s < n; s += W) { let e = 0; const m = Math.min(n, s + W); for (let i = s; i < m; i++) { const l = L[i], r = R[i]; if (ear) { wl += (l - wl) * kw; wr += (r - wr) * kw; e += (l - wl) ** 2 + (r - wr) ** 2; } else e += l * l + r * r; const p = Math.max(Math.abs(l), Math.abs(r)); if (p > peak) peak = p; } e /= 2 * W; if (e > best) best = e; }
    const g = Math.min(rms / Math.sqrt(best), (ear ? 1.9 : 1.5) * pk / peak);
    for (let i = 0; i < n; i++) { L[i] = soft(L[i] * g, pk); R[i] = soft(R[i] * g, pk); }
    return this;
  }
  buf(ctx, mono) { const b = ctx.createBuffer(mono ? 1 : 2, this.n, this.sr); if (mono) { const m = b.getChannelData(0); for (let i = 0; i < this.n; i++) m[i] = (this.L[i] + this.R[i]) * .5; } else { b.getChannelData(0).set(this.L); b.getChannelData(1).set(this.R); } return b; }
}
const soft = (v, c) => { const k = c * .7, a = Math.abs(v); return a <= k ? v : Math.sign(v) * (k + (c - k) * Math.tanh((a - k) / (c - k))); };
function saw(p, dt) { let v = 2 * p - 1; if (p < dt) { const x = p / dt; v -= x + x - x * x - 1; } else if (p > 1 - dt) { const x = (p - 1) / dt; v -= x * x + x + x + 1; } return v; }
function svf(b, sr, ty, f, q = .7, pass = 1) {
  const G = Math.tan(Math.PI * Math.min(.45, f / sr)), k = 1 / q, a1 = 1 / (1 + G * (G + k)), a2 = G * a1, a3 = G * a2, n = b.length; let x1 = 0, x2 = 0;
  for (let ps = 0; ps < pass; ps++) for (let i = 0; i < n; i++) { const x = b[i], v3 = x - x2, v1 = a1 * x1 + a2 * v3, v2 = x2 + a2 * x1 + a3 * v3; x1 = 2 * v1 - x1; x2 = 2 * v2 - x2; if (ps === pass - 1) b[i] = ty === 'lp' ? v2 : ty === 'bp' ? v1 * k : x - k * v1 - v2; }
  return b;
}
// circular filtered copy, for seamless loops
const ring = (b, sr, ty, f, q) => { const n = b.length, t = new Float32Array(n * 2); t.set(b); t.set(b, n); svf(t, sr, ty, f, q); return t.slice(n); };
// fold the tail over the head so a noise bed loops without a seam
function seam(p, x) { const N = Math.floor(x * p.sr), m = p.n - N; for (const c of ['L', 'R']) { const b = p[c], o = b.slice(0, m); for (let i = 0; i < N; i++) { const k = i / N; o[i] = b[i] * Math.sqrt(k) + b[m + i] * Math.sqrt(1 - k); } p[c] = o; } p.n = m; return p; }

// ------------------------------------------------------------------ pitched instruments
// Subtractive voice: unison oscillators -> resonant filter with envelope -> drive -> amp envelope.
function subNote(sr, p, midi) {
  const dur = p.d || 1, P = new Pad(sr, dur, hash(p.w || 'saw') + midi), { L, R, n, rnd } = P, f0 = hz(midi), U = p.uni || 1, det = p.det || 0, wd = p.wd ?? .8;
  const ph = [], df = [], pl = [], pr = [];
  for (let u = 0; u < U; u++) { const x = U > 1 ? u / (U - 1) * 2 - 1 : 0; ph.push(U > 1 ? rnd() : 0); df.push(Math.pow(2, x * det / 1200)); const pan = x * wd; pl.push(Math.sqrt(.5 - pan * .5) * 1.41 / Math.sqrt(U)); pr.push(Math.sqrt(.5 + pan * .5) * 1.41 / Math.sqrt(U)); }
  const w = p.w || 'saw', pw = p.pw || .5, sub = p.sub || 0, nz = p.nz || 0, a = p.a ?? .004, dc = p.dc || .4, s = p.s ?? .7, vd = p.vib || 0, vf = p.vf || 5.2, dr = p.dr || 0, res = p.q || .8, kq = 1 / res, fA = p.fa || .001, fD = p.fd || .25, bend = p.bend || 0;
  let sp = 0, a1 = 0, a2 = 0, a3 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    if ((i & 15) === 0) { const e = t < fA ? t / fA : Math.exp(-(t - fA) / fD), f = clamp((p.cut || 2000) * Math.pow(f0 / 261, p.kt ?? .5) * Math.pow(2, (p.env || 0) * e), 40, sr * .42), G = Math.tan(Math.PI * f / sr); a1 = 1 / (1 + G * (G + kq)); a2 = G * a1; a3 = G * a2; }
    const m = (1 + vd * Math.min(1, Math.max(0, t - .18) * 4) * Math.sin(TAU * vf * t)) * (bend ? 1 - bend * Math.exp(-t / .03) : 1), base = f0 * m / sr;
    let l = 0, r = 0;
    for (let u = 0; u < U; u++) { const dt = base * df[u]; let q = ph[u] + dt; if (q >= 1) q -= 1; ph[u] = q; let v = w === 'saw' ? saw(q, dt) : w === 'sq' ? saw(q, dt) - saw(q >= pw ? q - pw : q + 1 - pw, dt) : w === 'tri' ? 1 - 4 * Math.abs(q - .5) : Math.sin(TAU * q); l += v * pl[u]; r += v * pr[u]; }
    if (sub) { sp += base * .5; if (sp >= 1) sp -= 1; const v = Math.sin(TAU * sp) * sub; l += v; r += v; }
    if (nz) { l += (rnd() * 2 - 1) * nz; r += (rnd() * 2 - 1) * nz; }
    if (dr) { l = Math.tanh(l * dr); r = Math.tanh(r * dr); }
    let v3 = l - x2, v1 = a1 * x1 + a2 * v3, v2 = x2 + a2 * x1 + a3 * v3; x1 = 2 * v1 - x1; x2 = 2 * v2 - x2; l = v2;
    v3 = r - y2; v1 = a1 * y1 + a2 * v3; v2 = y2 + a2 * y1 + a3 * v3; y1 = 2 * v1 - y1; y2 = 2 * v2 - y2; r = v2;
    const e = t < a ? t / a : s + (1 - s) * Math.exp(-(t - a) / dc);
    L[i] = l * e; R[i] = r * e;
  }
  if (p.form) { const src = [L.slice(), R.slice()]; L.fill(0); R.fill(0); src.forEach((b, c) => { const o = c ? R : L; for (const [f, g, q] of p.form) { const t = svf(b.slice(), sr, 'bp', f, q || 6); for (let i = 0; i < n; i++) o[i] += t[i] * g; } for (let i = 0; i < n; i++) o[i] += b[i] * .12; }); }
  if (p.post) P.drive(p.post);
  if (p.hp) P.filt('hp', p.hp);
  const F = Math.min(n, Math.floor(.03 * sr)); for (let i = 0; i < F; i++) { L[n - 1 - i] *= i / F; R[n - 1 - i] *= i / F; }
  return P.norm(p.rms || .2);
}
// Two-operator FM stack for glass, bells and mallets.
function fmNote(sr, p, midi) {
  const f = hz(midi), P = new Pad(sr, p.d || 1.2, midi);
  for (const [r, g, ratio, idx, itau, k, pan] of p.ops) P.osc({ f: f * r, g, fm: [ratio, idx, itau], k: k * Math.pow(261 / f, .25), a: p.a || .002, d: p.d || 1.2, p: pan || 0, vib: p.vib });
  if (p.click) P.nz({ ty: 'hp', f: 5000, d: .02, k: .004, g: p.click });
  return P.norm(p.rms || .2);
}
// Karplus-Strong plucked string, two slightly detuned courses, wooden body resonances.
function pluckNote(sr, p, midi) {
  const P = new Pad(sr, p.d || 1.2, midi * 7), f = hz(midi);
  [[P.L, 1 - (p.det || .0012)], [P.R, 1 + (p.det || .0012)]].forEach(([b, dt]) => {
    const per = sr / (f * dt) - (p.damp || .4), N = Math.floor(per), fr = per - N, l = new Float32Array(N + 2); let z = 0, z2 = 0; const br = 1 - Math.exp(-TAU * Math.min(9000, f * (p.exc || 10)) / sr);
    for (let i = 0; i < N + 1; i++) { const x = P.rnd() * 2 - 1; z += (x - z) * br; z2 += (z - z2) * br; l[i] = z2; }
    const pk = Math.max(2, Math.floor(N * (p.pos || .17))); for (let i = N; i >= pk; i--) l[i] -= l[i - pk] * .8;
    const g = Math.pow(.001, 1 / (f * (p.t60 || 1.6))), len = N + 1; let i0 = 0, last = 0;
    for (let i = 0; i < b.length; i++) { const x = l[i0], y = l[(i0 + 1) % len], v = x + (y - x) * (1 - fr); const lp = v * (1 - (p.damp || .4)) + last * (p.damp || .4); last = v; l[i0] = lp * g; b[i] = v; i0 = (i0 + 1) % len; }
    const body = svf(b.slice(), sr, 'bp', p.body || 230, 1.5), bd2 = svf(b.slice(), sr, 'bp', 1900, 2); for (let i = 0; i < b.length; i++) b[i] += body[i] * .8 + bd2[i] * .4;
  });
  P.nz({ ty: 'bp', f: p.pick || 2600, q: 1, d: .03, k: .006, g: .5 });
  if (p.buzz) P.drive(p.buzz);
  if (p.fund) { let e = 0; for (let i = 0; i < 4000; i++) e += P.L[i] ** 2; P.osc({ f, g: p.fund * Math.sqrt(e / 4000) * 1.4, a: .004, k: (p.t60 || 1.6) * .22, d: p.d || 1.2 }); }
  const F = Math.floor(.05 * sr); for (let i = 0; i < F; i++) { P.L[P.n - 1 - i] *= i / F; P.R[P.n - 1 - i] *= i / F; }
  return P.norm(p.rms || .2);
}
// Breath + tone reed/flute.
function reedNote(sr, p, midi) {
  const f = hz(midi), d = p.d || 1.4, P = new Pad(sr, d, midi);
  [1, .42, .3, .12, .07, .03].forEach((g, i) => P.osc({ f: f * .985 * (i + 1), f1: f * (i + 1), c: .03, g, a: .035 + i * .008, h: d - .1, k: .05, d, vib: [5.4, .006], p: i % 2 ? .2 : -.2 }));
  P.nz({ ty: 'bp', f: f * 2, q: 3, a: .03, h: d - .12, k: .05, d, g: .22 }).nz({ ty: 'bp', f: 3200, q: 1, a: .005, k: .03, d: .12, g: .25 });
  return P.drive(1.4).norm(p.rms || .2);
}
const VOICES = { sub: subNote, fm: fmNote, pluck: pluckNote, reed: reedNote };

// ------------------------------------------------------------------ drums (all one-shots)
const D = {
  kick: s => new Pad(s, .42).osc({ f: 210, f1: 47, c: .028, h: .05, k: .085, d: .42, dr: 1.6 }).nz({ ty: 'bp', f: 3400, q: .8, k: .005, d: .03, g: .7 }).osc({ f: 900, f1: 120, c: .006, k: .012, d: .05, g: .5 }).drive(1.7),
  kickHard: s => new Pad(s, .4).osc({ f: 320, f1: 50, c: .024, h: .07, k: .08, d: .4, dr: 4 }).nz({ ty: 'bp', f: 2600, q: .7, k: .008, d: .05, g: 1 }).drive(3.2).filt('lp', 7500),
  kickDeep: s => new Pad(s, .8).osc({ f: 130, f1: 38, c: .05, h: .08, k: .2, d: .8 }).nz({ ty: 'lp', f: 900, k: .02, d: .1, g: .5 }).drive(1.6).tail(.12, .7),
  snare: s => new Pad(s, .34).osc({ f: 330, f1: 185, c: .02, k: .06, d: .2, g: .9 }).nz({ ty: 'bp', f: 2300, q: .5, k: .055, d: .3, g: 1.1 }).nz({ ty: 'hp', f: 6200, k: .05, d: .25, g: .5 }).drive(1.8).tail(.12, .5),
  snareBig: s => new Pad(s, .7).osc({ f: 260, f1: 150, c: .03, k: .09, d: .3 }).nz({ ty: 'bp', f: 1700, q: .5, h: .02, k: .09, d: .5, g: 1.3 }).nz({ ty: 'hp', f: 5200, k: .08, d: .4, g: .5 }).nz({ ty: 'bp', f: 1100, q: 1, t: .012, k: .03, d: .1, g: .8 }).drive(2.2).tail(.4, .78),
  rim: s => new Pad(s, .12).osc({ f: 1720, f1: 1400, k: .012, d: .1 }).osc({ f: 620, k: .015, d: .1, g: .8 }).nz({ ty: 'bp', f: 3600, k: .006, d: .04, g: .7 }).drive(2),
  clap: s => { const p = new Pad(s, .4); [0, .011, .021, .034].forEach((t, i) => p.nz({ ty: 'bp', f: 1500, q: 1.1, t, k: i === 3 ? .07 : .006, d: i === 3 ? .3 : .02, g: i === 3 ? 1 : .8 })); return p.nz({ ty: 'hp', f: 5000, t: .034, k: .04, d: .2, g: .25 }).drive(1.5).tail(.2, .6); },
  hat: s => new Pad(s, .09).metal({ f: 3150, k: .018, d: .09, n: 7, w: 'sq', g: .4 }).nz({ ty: 'hp', f: 8200, k: .014, d: .08, g: .9 }).filt('hp', 6200),
  hatO: s => new Pad(s, .34).metal({ f: 3150, k: .1, d: .34, n: 7, w: 'sq', g: .4 }).nz({ ty: 'hp', f: 7600, k: .085, d: .33, g: .9 }).filt('hp', 5800),
  shaker: s => new Pad(s, .13).nz({ ty: 'bp', f: 6800, q: 1.1, a: .022, k: .02, d: .13 }),
  crash: s => new Pad(s, 2.1).metal({ f: 1130, k: .7, d: 2.1, n: 8, w: 'sq', g: .28 }).nz({ ty: 'hp', f: 4200, h: .02, k: .42, d: 2.1, g: 1 }).filt('hp', 1700).tail(.2, .75),
  ride: s => new Pad(s, .7).metal({ f: 2210, k: .22, d: .7, n: 7, g: .4 }).nz({ ty: 'hp', f: 7000, k: .05, d: .3, g: .35 }).filt('hp', 2400),
  tom: s => new Pad(s, .45).osc({ f: 230, f1: 118, c: .05, h: .02, k: .1, d: .45 }).nz({ ty: 'bp', f: 1400, k: .012, d: .06, g: .5 }).drive(1.6).tail(.15, .6),
  taiko: s => new Pad(s, 1.05, 3).osc({ f: 118, f1: 61, c: .045, h: .03, k: .17, d: 1 }).osc({ f: 171, f1: 104, c: .04, k: .09, d: .6, g: .5 }).osc({ f: 262, f1: 188, c: .03, k: .05, d: .4, g: .3 }).nz({ ty: 'lp', f: 1500, k: .022, d: .12, g: 1.1 }).nz({ ty: 'bp', f: 3000, k: .004, d: .03, g: .5 }).drive(1.9).tail(.28, .76),
  taikoHi: s => new Pad(s, .6, 5).osc({ f: 246, f1: 157, c: .03, h: .01, k: .09, d: .55 }).osc({ f: 402, f1: 290, c: .02, k: .04, d: .3, g: .5 }).nz({ ty: 'bp', f: 1900, q: .7, k: .012, d: .08, g: .9 }).drive(1.9).tail(.25, .72),
  taikoRim: s => new Pad(s, .22, 6).osc({ f: 880, f1: 760, k: .02, d: .15 }).osc({ f: 1370, k: .013, d: .1, g: .7 }).nz({ ty: 'bp', f: 2600, k: .008, d: .05, g: .8 }).drive(1.8).tail(.2, .6),
  anvil: s => new Pad(s, .9).metal({ f: 612, k: .22, d: .9, n: 8, g: .6 }).nz({ ty: 'bp', f: 4200, k: .01, d: .05, g: 1 }).drive(2).tail(.2, .7),
  dum: s => new Pad(s, .5, 8).osc({ f: 148, f1: 82, c: .02, h: .03, k: .11, d: .5 }).osc({ f: 236, k: .04, d: .2, g: .35 }).nz({ ty: 'lp', f: 1100, k: .012, d: .07, g: .7 }).drive(1.5).tail(.12, .6),
  tek: s => new Pad(s, .2, 9).osc({ f: 640, f1: 520, k: .022, d: .18, g: .8 }).osc({ f: 1510, k: .012, d: .1, g: .6 }).nz({ ty: 'bp', f: 4300, q: .8, k: .012, d: .08, g: 1 }).drive(1.5).tail(.15, .5),
  ka: s => new Pad(s, .14, 10).osc({ f: 455, k: .018, d: .12, g: .7 }).nz({ ty: 'bp', f: 2500, q: .9, k: .012, d: .07, g: 1 }).tail(.12, .5),
  daf: s => new Pad(s, .55, 11).osc({ f: 128, f1: 96, c: .03, k: .1, d: .5 }).nz({ ty: 'bp', f: 5200, q: .8, a: .006, k: .07, d: .4, g: .7, tr: [38, .6] }).nz({ ty: 'bp', f: 900, k: .015, d: .06, g: .8 }).tail(.2, .65),
  zill: s => new Pad(s, .9).metal({ f: 2480, k: .26, d: .9, n: 4, g: .6 }).filt('hp', 1800),
  iceTick: s => new Pad(s, .16).osc({ f: 4100, f1: 3300, k: .016, d: .14 }).osc({ f: 6700, k: .008, d: .08, g: .6 }).nz({ ty: 'hp', f: 7000, k: .004, d: .02, g: .5 }).tail(.2, .5),
  iceCrack: s => new Pad(s, 1.2, 12).nz({ ty: 'bp', f: 5200, f1: 700, q: 1, k: .06, d: .5, g: 1.2 }).nz({ ty: 'hp', f: 3000, cr: 60, k: .2, d: .9, g: 1 }).osc({ f: 1900, f1: 260, c: .03, k: .08, d: .4, g: .6 }).osc({ f: 88, f1: 42, k: .16, d: .8 }).drive(2).tail(.35, .78),
  boom: s => new Pad(s, 2.4, 13).osc({ f: 92, f1: 31, c: .16, h: .1, k: .55, d: 2.4 }).nz({ ty: 'lp', f: 700, f1: 90, k: .25, d: 1.4, g: 1.2 }).drive(2).tail(.4, .82),
  glitch: s => new Pad(s, .16, 14).osc({ w: 'sq', f: 1800, f1: 240, k: .04, d: .15, tr: [90, 1] }).nz({ ty: 'bp', f: 3500, k: .02, d: .1, g: .5 }).crush(4, 5),
  siren: s => new Pad(s, 1.4).osc({ w: 'sq', f: 440, f1: 880, h: 1, k: .2, d: 1.4, g: .5, p: -.4 }).osc({ w: 'saw', f: 446, f1: 890, h: 1, k: .2, d: 1.4, g: .5, p: .4 }).filt('bp', 1300, 1).drive(2.4).tail(.3, .75),
};
const riser = (s, d) => new Pad(s, d, 21).nz({ ty: 'bp', f: 350, f1: 7500, q: 1.6, a: d * .96, k: 1, d, g: 1 }).osc({ w: 'saw', f: 110, f1: 440, a: d * .97, k: 1, d, g: .22, p: -.4, tr: [11, .5] }).osc({ w: 'saw', f: 110.9, f1: 443, a: d * .97, k: 1, d, g: .22, p: .4, tr: [11, .5] }).filt('hp', 200);

// ------------------------------------------------------------------ the scores
// Notation. '|' splits bars; patterns cycle over the section.
//  dr (drum):   X loud  x normal  o soft  - ghost  . rest            one char = one 16th
//  st (step):   digit/letter = scale steps above the bar's chord root (a=10..), '_' hold, '.' rest
//  ch (chord):  X/x/o hit the bar's chord, '_' hold
//  me (melody): degree/length tokens in scale steps from the track's octave, '.' is a rest
// Tracks: [instrument, bus, level, octave base (midi of degree 0), mode, options]
const PHRYG = [0, 1, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11], CARPATH = [0, 2, 3, 6, 7, 9, 10], JAG = [0, 1, 3, 6, 7, 8, 10], AEOL = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];

export const THEMES = {
  // The Ruin motif (step up, leap a fourth, fall back) is stated here and returns in the major in `results`.
  menu: {
    title: 'What the Mountain Owes', bpm: 78, steps: 16, scale: AEOL, gain: .98, ir: [3, 2600], delay: 6, always: 1,
    ins: {
      choir: ['sub', { uni: 5, det: 22, d: 3.4, a: .5, s: .95, cut: 2600, env: 0, form: [[480, 1, 5], [860, .8, 6], [2500, .35, 7]], half: 1, vib: .003 }],
      str: ['sub', { uni: 4, det: 16, d: 3.4, a: .22, s: .9, cut: 1500, env: .6, fa: .5, fd: 2, half: 1 }],
      cello: ['sub', { uni: 2, det: 8, d: 1.1, a: .02, s: .5, dc: .3, cut: 1300, env: 1.2, fd: .2, sub: .3, q: 1.1 }],
      horn: ['sub', { uni: 3, det: 9, d: 2.8, a: .07, s: .85, cut: 900, env: 1.3, fa: .12, fd: .9, vib: .004, wd: .4 }],
      bass: ['sub', { uni: 2, det: 6, d: 3.2, a: .02, s: .8, cut: 420, env: 1, fd: .5, sub: .5, dr: 1.4, wd: .2, half: 1 }],
      bell: ['fm', { d: 2.6, ops: [[1, 1, 3.51, 1.6, .5, .8, -.2], [2.005, .4, 1.41, 1, .2, .5, .3]] }],
    },
    tr: {
      choir: ['choir', 'harm', .34, 52, 'ch', { v: 3 }], str: ['str', 'harm', .3, 52, 'ch', { v: 3 }], bass: ['bass', 'bass', .5, 28, 'st'],
      cello: ['cello', 'lead', .3, 40, 'st', { w: .2 }], horn: ['horn', 'lead', .56, 52, 'me', { w: .35 }], hi: ['str', 'lead', .3, 64, 'me', { w: .5 }], bell: ['bell', 'lead', .24, 64, 'me', { w: .6, e: .4 }],
      tk: ['taiko', 'drum', .66, 0, 'dr', { w: .35 }], th: ['taikoHi', 'drum', .34, 0, 'dr', { w: .35, p: .3 }], bm: ['boom', 'drum', .62, 0, 'dr', { w: .2 }], cr: ['crash', 'drum', .24, 0, 'dr', { w: .4 }], an: ['anvil', 'perc', .13, 0, 'dr', { w: .6, p: -.4 }], ri: ['riser', 'perc', .2, 0, 'dr'],
    },
    form: [
      { n: 'intro', bars: 4, ch: '0 0 5 5', bass: '0_______________', str: 'o_______________', bell: './8 4/4 3/4 | 1/12 ./4 | ./8 4/4 5/4 | 3/16', bm: 'x...............|................' },
      { n: 'A', bars: 8, ch: '0 5 3 4 0 2 5 6', bass: '0_______________', choir: 'x_______________', horn: '0/6 1/2 4/8 | 3/12 2/2 1/2 | 2/6 1/2 -1/8 | 1/16 | 0/6 1/2 4/8 | 6/10 5/2 4/4 | 5/6 4/2 2/8 | 3/8 1/8', tk: 'X.......o.....o.|X.......o...x.o.', bell: './16 | ./8 4/4 7/4 | ./16 | ./8 6/4 5/4', bm: 'X...............|................|................|................' },
      { n: 'A2', bars: 8, ch: '0 5 3 4 0 2 5 6', bass: '0_____0_0_______', choir: 'x_______________', str: 'x_______________', cello: '0.0747470.074747', horn: '0/6 1/2 4/8 | 3/12 2/2 1/2 | 2/6 1/2 -1/8 | 1/16 | 0/6 1/2 4/8 | 6/10 5/2 4/4 | 7/6 6/2 4/8 | 6/8 8/8', hi: '4/16 | 2/8 3/8 | 5/16 | 4/8 6/8 | 7/16 | 6/8 8/8 | 9/12 8/4 | 8/16', tk: 'X..o..x.X..o..xx', th: '....x.......x.o.|....x...o.x.x.xx', ri: '................|................|................|................|................|................|x...............|................' },
      { n: 'B', bars: 8, ch: '5 6 0 0 5 6 2 4', drop: 1, bass: '0_0___0_0___0___', choir: 'X_______________', str: 'X_______________', cello: '0474047404740747', horn: '4/4 5/4 7/8 | 6/6 5/2 3/8 | 4/4 2/2 3/2 4/8 | 7/12 6/4 | 7/4 8/4 9/8 | 8/6 7/2 6/8 | 6/6 4/2 2/4 4/4 | 6/8 8/8', hi: '9/16 | 8/16 | 7/8 9/8 | 11/16 | 9/8 11/8 | 10/16 | 9/8 8/8 | 8/16', tk: 'X..xo.x.X.x.o.xx', th: '..x.x..x..x.x.xx', an: '............x...', bm: 'X...............|................' },
      { n: 'break', bars: 8, ch: '3 3 0 0 1 1 4 4', bass: '0_______________', str: 'o_______________', bell: '4/4 3/4 1/8 | ./8 2/4 1/4 | 0/16 | ./8 4/4 7/4 | 5/8 4/8 | 3/8 1/8 | 1/16 | ./16', cello: '................|................|................|................|0...0...0.......|0...0...0...0...|0.0.0.0.0.0.0.0.|0000000000000000', bm: 'x...............|................' , ri: '................|................|................|................|................|................|x...............|................' },
      { n: 'C', bars: 8, ch: '0 5 3 6 5 6 0 0', drop: 1, bass: '0_0___0_0___0___', choir: 'X_______________', str: 'X_______________', cello: '0474047404740747', horn: '0/6 1/2 4/8 | 5/12 4/2 3/2 | 5/6 4/2 7/8 | 6/12 8/4 | 9/8 7/8 | 8/8 6/8 | 7/16 | ./16', hi: '7/16 | 9/16 | 10/16 | 10/8 8/8 | 11/16 | 10/16 | 11/16 | 7/16', tk: 'X..xo.x.X.x.o.xx|X..xo.x.X.x.o.xx|X..xo.x.X.x.o.xx|X.xxX.xxX.xxXxxx', th: '..x.x..x..x.x.xx', an: '....x.......x...' },
    ],
  },
  // D phrygian. Taiko gallop, distorted bass, brass that sounds like a warning.
  volcano: {
    title: 'Caldera', bpm: 152, steps: 16, scale: PHRYG, gain: .86, ir: [1.7, 3000], delay: 6,
    ins: {
      bass: ['sub', { uni: 2, det: 10, d: .7, a: .002, s: .6, dc: .16, cut: 760, env: 2, fd: .1, q: 1.4, sub: .7, dr: 2.6, post: 1.8, wd: .25, hp: 34 }],
      chug: ['sub', { uni: 3, det: 13, d: .5, a: .002, s: .3, dc: .1, cut: 1500, env: 1.5, fd: .07, q: 1, dr: 3.4, post: 2, hp: 120 }],
      brass: ['sub', { uni: 5, det: 18, d: 1.7, a: .015, s: .75, dc: .3, cut: 1100, env: 1.7, fa: .04, fd: .3, dr: 1.5, hp: 110 }],
      lead: ['sub', { uni: 3, det: 11, w: 'sq', pw: .36, d: 1.7, a: .006, s: .8, cut: 2300, env: 1.3, fd: .3, q: 1.5, dr: 1.9, vib: .007, bend: .03, wd: .5 }],
      strg: ['sub', { uni: 3, det: 14, d: .4, a: .006, s: .4, dc: .09, cut: 3000, env: 1, fd: .08, hp: 250 }],
      choir: ['sub', { uni: 5, det: 24, d: 1.8, a: .2, s: .95, cut: 2400, form: [[430, 1, 5], [780, .8, 6], [2400, .3, 7]], half: 1 }],
    },
    tr: {
      bass: ['bass', 'bass', .5, 38, 'st'], chug: ['chug', 'harm', .2, 50, 'st', { fifth: 1 }], brass: ['brass', 'harm', .2, 50, 'ch', { v: 3, w: .25 }], choir: ['choir', 'harm', .32, 50, 'ch', { v: 3, w: .5 }],
      lead: ['lead', 'lead', .44, 62, 'me', { w: .22, e: .22 }], cnt: ['brass', 'lead', .27, 50, 'me', { w: .3 }], ost: ['strg', 'hype', .22, 62, 'st', { w: .25 }], dbl: ['lead', 'hype', .17, 74, 'me', { w: .4, e: .3 }],
      k: ['kick', 'drum', .72, 0, 'dr', { pump: 1 }], s: ['snareBig', 'drum', .46, 0, 'dr', { w: .15 }], tk: ['taiko', 'drum', .5, 0, 'dr', { w: .14 }], th: ['taikoHi', 'perc', .36, 0, 'dr', { w: .2, p: .35 }], tr: ['taikoRim', 'perc', .2, 0, 'dr', { w: .2, p: -.4 }], h: ['hat', 'perc', .12, 0, 'dr', { p: .2 }],
      an: ['anvil', 'hype', .15, 0, 'dr', { w: .4, p: -.3 }], cr: ['crash', 'drum', .25, 0, 'dr', { w: .2 }], bm: ['boom', 'drum', .5, 0, 'dr'], ri: ['riser', 'perc', .26, 0, 'dr'],
    },
    fill: { th: 'x.xxx.xxX.xxX.XX', s: '....X.......X.xX', tk: 'X..X..X.X.X.XXXX' }, fill4: { th: '..x.x..x..x.xxXx' },
    sting: { bars: 2, ch: '0 1', brass: 'X__.X__.X_.X__..|X__.X__.X_X_X_X_', bass: '0__.0__.0_.0__..|0__.0__.0_0_0_0_', tk: 'X..xX..xX.xX..xx|X.xxX.xxXxXxXXXX', s: '................|........x.x.xxxX', lead: '0/4 4/4 7/3 8/5 | 7/16', bm: 'X...............|................', ri: 'x...............' },
    form: [
      { n: 'intro', bars: 4, ch: '0', tk: 'X..x..x.X..x..x.|X..x..x.X.xxX.xx', th: '................|......x.......x.|..x...x...x...x.|x.xxx.xxx.xxXxXX', bass: '0_______________|0_______________|0_______0_______|0.0.0.0.00000000', bm: 'X...............|................', lp: [500, 6000], ri: '................|................|x...............|................' },
      { n: 'A', bars: 8, ch: '0 0 1 0 0 5 1 0', drop: 1, bass: '0.000.000.007.40', chug: '0..0..0.0..0..0.', k: 'X.....x.X.....x.|X.....x.X..x..x.', s: '....X.......X...', tk: 'X..x..x...x..x..', tr: '..-...-.x.-...-.', h: 'o-x-o-x-o-x-o-x-', ost: '0747074707470747', lead: '0/3 2/3 1/2 0/2 -1/2 0/4 | ./4 4/3 3/3 1/2 2/4 | 1/3 3/3 5/2 4/2 3/2 1/4 | 0/6 -3/6 ./4 | 0/3 2/3 1/2 0/2 -1/2 0/4 | ./4 4/3 5/3 7/2 6/4 | 5/3 3/3 5/2 4/2 3/2 1/4 | 0/12 ./4' },
      { n: 'A2', bars: 8, ch: '0 0 1 0 0 5 6 1', bass: '0.000.000.007.40|0.000.000.004.30', chug: '0..0..0.0..0..0.', brass: 'X_..............|......x_..x_....', k: 'X.....x.X.....x.|X.....x.X..x..x.', s: '....X.......X...', tk: 'X..x..x...x..x..', th: '......x..x....x.', tr: 'x.-.x.-.x.-.x.-.', h: 'o-x-o-x-o-x-o-x-', ost: '0747074707470747', an: '....x...........', lead: '0/3 2/3 1/2 0/2 -1/2 0/4 | ./4 4/3 3/3 1/2 2/4 | 1/3 3/3 5/2 4/2 3/2 1/4 | 0/6 4/6 ./4 | 7/3 6/3 4/2 5/2 4/2 2/4 | ./4 4/3 5/3 7/2 9/4 | 8/3 6/3 5/2 4/2 3/2 4/4 | 5/8 3/4 1/4', cnt: './16 | 4/8 5/8 | 3/16 | 2/8 0/8 | ./16 | 2/8 5/8 | 6/16 | 5/8 8/8' },
      { n: 'B', bars: 8, ch: '5 6 0 0 5 6 1 1', drop: 1, bass: '0.00.00.0.007.70', brass: 'X_____x_____x___', chug: '0000..0.0000..0.', k: 'X..x..x.X..x..x.', s: '....X.......X...', tk: 'X.....x.X..x..x.', th: '..x..x....x..x.x', h: 'xoxoxoxoxoxoxoxo', an: '........x.......', ost: '0247742002477420', lead: '4/6 5/2 4/4 2/4 | 3/6 4/2 6/4 5/4 | 4/3 3/3 4/4 7/6 | 6/3 5/3 4/10 | 4/6 5/2 7/4 9/4 | 8/6 7/2 6/4 5/4 | 5/3 4/3 3/4 1/6 | 1/8 3/4 5/4', dbl: '4/6 5/2 4/4 2/4 | 3/6 4/2 6/4 5/4 | 4/3 3/3 4/4 7/6 | 6/3 5/3 4/10 | 4/6 5/2 7/4 9/4 | 8/6 7/2 6/4 5/4 | 5/3 4/3 3/4 1/6 | 1/8 3/4 5/4', cnt: '5/16 | 6/16 | 7/8 4/8 | 2/8 4/8 | 7/16 | 6/8 8/8 | 8/16 | 5/16' },
      { n: 'break', bars: 8, ch: '0 1 0 6 5 5 1 1', nofill: 1, choir: 'x_______________', bass: '0_______________|0_______________|0_______________|0_______________|0...0...0...0...|0...0...0...0...|0.0.0.0.0.0.0.0.|0000000000000000', tk: 'X.....x...x.....|X.....x...x.x...|X.....x...x.....|X..x..x...x.x.x.|X..x..x.X..x..x.|X..x..x.X..x..x.|X.x.X.x.X.x.X.x.|XxXxXxXxXXXXXXXX', tr: '..-.-...x...-.-.', s: '................|................|................|................|................|................|x...x...x...x...|x.x.x.x.xxxxxxxx', cnt: '0/8 2/4 1/4 | 1/12 ./4 | 4/8 3/4 2/4 | 1/8 -1/8 | 2/16 | 5/16 | 3/16 | 5/16', bm: 'X...............|................|................|................', ri: '................|................|................|................|................|................|x...............|................', lp: [700, 9000] },
      { n: 'C', bars: 8, ch: '0 0 5 6 0 0 1 6', drop: 1, bass: '0000.000.00.0070', chug: '0.00.00.0.00.00.', brass: 'X_.X_.X_..X_.X_.', k: 'X...X...X...X...', s: '....X.......X..o', tk: 'X..x..x.X..x..xx', th: 'x..x..x...x..x..', tr: '..x...x...x...x.', h: 'xoxoxoxoxoxoxoxo', an: '....x.......x...', ost: '7a7e7a747a7e7a74', lead: '0/2 0/1 ./1 0/2 1/2 ./2 0/2 2/4 | 0/2 0/1 ./1 0/2 3/2 ./2 2/2 1/4 | 2/2 2/1 ./1 2/2 4/2 ./2 5/2 4/4 | 3/3 4/3 6/2 5/4 3/4 | 7/2 7/1 ./1 7/2 8/2 ./2 7/2 9/4 | 7/2 7/1 ./1 7/2 6/2 ./2 5/2 4/4 | 5/3 4/3 3/2 1/4 3/4 | 1/8 3/8', dbl: '0/2 0/1 ./1 0/2 1/2 ./2 0/2 2/4 | 0/2 0/1 ./1 0/2 3/2 ./2 2/2 1/4 | 2/2 2/1 ./1 2/2 4/2 ./2 5/2 4/4 | 3/3 4/3 6/2 5/4 3/4 | ./16 | ./16 | 5/3 4/3 3/2 1/4 3/4 | 1/8 3/8', cnt: '7/16 | 4/8 5/8 | 9/16 | 8/8 6/8 | 7/16 | 4/8 2/8 | 5/16 | 6/8 8/8' },
      { n: 'B2', bars: 8, ch: '5 6 0 0 5 6 1 1', drop: 1, bass: '0.00.00.0.007.70', brass: 'X_____x_____x___', chug: '0000..0.0000..0.', choir: 'x_______________', k: 'X..x..x.X..x..x.', s: '....X.......X...', tk: 'X.....x.X..x..x.', th: 'x.x..x..x.x..x.x', h: 'xoxoxoxoxoxoxoxo', ost: '0247742002477420', lead: '9/6 8/2 7/4 5/4 | 6/6 5/2 6/4 8/4 | 7/3 6/3 4/4 7/6 | 9/3 8/3 7/10 | 9/6 8/2 7/4 9/4 | 10/6 9/2 8/4 6/4 | 8/3 7/3 5/4 3/6 | 1/8 5/4 3/4', cnt: '5/16 | 6/16 | 7/8 4/8 | 2/8 4/8 | 7/16 | 6/8 8/8 | 8/16 | 5/16' },
    ],
  },
  // F# dorian, breakbeats, wide saw stabs, a reese bass and rain-glass arps.
  city: {
    title: 'Forty Storeys of Rain', bpm: 170, steps: 16, scale: DORIAN, gain: .9, ir: [1.4, 5200], delay: 6, swing: .06,
    ins: {
      bass: ['sub', { uni: 4, det: 28, d: 1.2, a: .004, s: .85, cut: 620, env: 1.1, fd: .3, q: 1.3, sub: .9, dr: 1.7, wd: .35, hp: 32 }],
      stab: ['sub', { uni: 7, det: 26, d: .8, a: .003, s: .35, dc: .14, cut: 2600, env: 1.6, fd: .16, q: .9, hp: 180 }],
      padd: ['sub', { uni: 6, det: 30, d: 1.6, a: .18, s: .9, cut: 1900, env: .5, fd: 1, hp: 160, half: 1 }],
      lead: ['sub', { uni: 2, det: 9, w: 'saw', d: 1.3, a: .004, s: .75, cut: 3400, env: 1.2, fd: .22, q: 2, dr: 1.4, vib: .008, bend: .06, wd: .4 }],
      arp: ['sub', { uni: 1, w: 'sq', pw: .25, d: .32, a: .002, s: 0, dc: .07, cut: 3800, env: 1.4, fd: .06, q: 1.4, hp: 300 }],
      bell: ['fm', { d: 1.1, ops: [[1, 1, 2, 2.4, .12, .32, -.3], [2, .35, 7.02, .8, .05, .16, .4]] }],
    },
    tr: {
      bass: ['bass', 'bass', .56, 42, 'st'], stab: ['stab', 'harm', .235, 54, 'ch', { v: 4, w: .2, e: .12 }], padd: ['padd', 'harm', .2, 54, 'ch', { v: 4, w: .4 }],
      lead: ['lead', 'lead', .38, 66, 'me', { w: .2, e: .3 }], cnt: ['bell', 'lead', .25, 66, 'me', { w: .35, e: .35 }], arp: ['arp', 'hype', .24, 66, 'st', { w: .15, e: .3, p: .25 }], dbl: ['stab', 'hype', .24, 66, 'me', { w: .25 }],
      k: ['kick', 'drum', .78, 0, 'dr', { pump: 1 }], s: ['snare', 'drum', .54, 0, 'dr', { w: .08 }], c: ['clap', 'perc', .26, 0, 'dr', { w: .15 }], h: ['hat', 'drum', .16, 0, 'dr', { p: .15 }], o: ['hatO', 'perc', .18, 0, 'dr', { p: -.15 }], rd: ['ride', 'hype', .15, 0, 'dr', { p: .3 }], sh: ['shaker', 'perc', .14, 0, 'dr', { p: -.35 }],
      g: ['glitch', 'hype', .12, 0, 'dr', { p: .5, e: .4 }], cr: ['crash', 'drum', .25, 0, 'dr', { w: .2 }], bm: ['boom', 'drum', .45, 0, 'dr'], ri: ['riser', 'perc', .26, 0, 'dr'],
    },
    fill: { s: '....X..oxxo.XxXX', k: 'X.....X.......X.' }, fill4: { s: '....X..o.o.oX.xx' },
    sting: { bars: 2, ch: '3 4', stab: 'X_.X_.X_.X_.X___|X_.X_.X_X_X_X_X_', bass: '0_.0_.0_.0_.0___|0_.0_.0_0_0_0_0_', k: 'X..X..X..X..X...|X..X..X.X.X.X.X.', s: '................|x.x.x.x.xxxxXXXX', lead: '4/3 5/3 7/3 8/3 10/4 | 11/16', ri: 'x...............', bm: 'X...............|................' },
    form: [
      { n: 'intro', bars: 4, ch: '0 0 3 3', padd: 'x_______________', arp: '0247420724704274', cnt: './2 4/3 6/3 7/2 4/2 5/4 | ./16 | ./2 4/3 6/3 7/2 8/2 9/4 | ./16', h: '..x...x...x...x.', lp: [400, 7000], bass: '................|................|0_______________|0_______________', s: '................|................|................|x...x...x.x.xxxx', ri: '................|................|x...............|................' },
      { n: 'A', bars: 8, ch: '0 0 3 3 6 6 4 4', drop: 1, bass: '0___..0_..0_7_4_|0___..0_..4_..2_', stab: '...X_..X_...X_..|X_...X_...X_....', k: 'X.....o...X.....|X..x......X..x..', s: '....X..o.o..X..o|....X..o.o..X.o.', h: 'x.xox.xox.xox.xo', sh: 'o-o-o-o-o-o-o-o-', arp: '0247420724704274', lead: './2 4/3 6/3 7/2 4/2 5/4 | 4/3 2/3 1/2 2/8 | ./2 4/3 6/3 7/2 8/2 9/4 | 8/3 7/3 5/2 7/8 | ./2 8/3 7/3 6/2 5/2 6/4 | 5/3 3/3 1/2 3/8 | ./2 4/3 5/3 6/2 8/2 6/4 | 4/12 ./4' },
      { n: 'A2', bars: 8, ch: '0 0 3 3 6 6 4 4', bass: '0_0_..0_..0_7_4_|0_0_..0_7_4_..2_', stab: '...X_..X_...X_..|X_...X_...X_..x_', padd: 'x_______________', k: 'X.....o...X.....|X..x......X..x..', s: '....X..o.o..X..o|....X..o.o..X.o.', c: '....X.......X...', h: 'x.xox.xox.xox.xo', o: '..x...x...x...x.', sh: 'o-o-o-o-o-o-o-o-', arp: '0247420724704274', g: '..............x.|................|.........x......|................', lead: './2 4/3 6/3 7/2 4/2 5/4 | 4/3 2/3 1/2 2/8 | ./2 4/3 6/3 7/2 8/2 9/4 | 11/3 10/3 9/2 7/8 | ./2 8/3 10/3 9/2 8/2 6/4 | 8/3 6/3 5/2 6/8 | ./2 4/3 5/3 6/2 8/2 10/4 | 8/12 ./4', cnt: './8 9/2 8/2 7/4 | 6/4 4/4 ./8 | ./8 10/2 9/2 7/4 | 9/8 ./8 | ./8 8/2 6/2 5/4 | 3/8 ./8 | ./8 4/2 6/2 8/4 | 6/4 8/4 11/8' },
      { n: 'B', bars: 8, ch: '2 3 0 0 2 3 4 6', drop: 1, bass: '0_00..0_0_0_7_7_', stab: 'X__X__X___X__X__', padd: 'X_______________', k: 'X..x..o...X..x..', s: '....X..o.o..X..o', c: '....X.......X...', h: 'xoxoxoxoxoxoxoxo', o: '..x...x...x...x.', rd: 'x...x...x...x...', arp: '0479b9740479b974', lead: '6/6 7/2 8/6 9/2 | 7/6 5/2 7/8 | 4/3 6/3 7/4 11/6 | 9/3 8/3 7/10 | 6/6 7/2 8/6 9/2 | 10/6 9/2 7/8 | 8/3 6/3 4/4 5/2 6/4 | 8/8 10/4 8/4', dbl: '6/6 7/2 8/6 9/2 | 7/6 5/2 7/8 | 4/3 6/3 7/4 11/6 | 9/3 8/3 7/10 | 6/6 7/2 8/6 9/2 | 10/6 9/2 7/8 | 8/3 6/3 4/4 5/2 6/4 | 8/8 10/4 8/4', cnt: '9/8 11/8 | 12/8 9/8 | 11/16 | 9/8 7/8 | 9/8 11/8 | 12/8 14/8 | 11/8 8/8 | 10/16' },
      { n: 'break', bars: 8, ch: '5 5 3 3 0 0 4 4', nofill: 1, padd: 'x_______________', bass: '0_______________|................|0_______________|................|0_______________|0_______0_______|0___0___0___0___|0_0_0_0_00000000', cnt: '6/4 4/4 2/8 | ./4 4/4 6/4 8/4 | 7/8 5/8 | ./16 | 7/4 6/4 4/8 | ./4 4/4 7/4 9/4 | 8/16 | 10/16', arp: '................|................|................|................|0247420724704274|0247420724704274|0479b9740479b974|0479b9740479b974', h: '................|................|..x...x...x...x.|..x...x...x...x.', s: '........X.......|........X.......|........X.......|........X.....oo|........X.......|........X.......|x...x...x...x...|x.x.x.x.xxxxxxxx', k: 'X...............|X.........x.....|X...............|X.........x.....|X...............|X.........x.....|X...X...X...X...|X.X.X.X.........', g: '......x.........|.............x..', ri: '................|................|................|................|................|................|x...............|................', lp: [900, 12000] },
      { n: 'C', bars: 8, ch: '0 3 6 4 0 3 5 6', drop: 1, bass: '0_0_7_0_.00_4_7_|0_0_7_0_.00_7_9_', stab: 'X_.X_.X_.X_.X_x_', k: 'X..x..x...X..x..|X..x..x...X.x...', s: '....X..o.o..X.oo', c: '....X.......X...', h: 'xoxoxoxoxoxoxoxo', o: '..x...x...x...x.', rd: 'x.o.x.o.x.o.x.o.', sh: 'o-o-o-o-o-o-o-o-', arp: '0479b9740479b974', g: '..............x.', lead: '7/2 ./1 7/3 6/2 4/2 ./2 7/4 | 5/2 ./1 5/3 7/2 9/2 ./2 7/4 | 6/2 ./1 6/3 8/2 10/2 ./2 8/4 | 6/3 5/3 4/2 1/8 | 7/2 ./1 7/3 8/2 9/2 ./2 11/4 | 9/2 ./1 9/3 7/2 5/2 ./2 7/4 | 9/3 8/3 7/2 9/8 | 10/6 8/6 6/4', cnt: '11/16 | 9/8 12/8 | 10/16 | 8/8 6/8 | 11/8 14/8 | 12/16 | 12/8 11/8 | 10/16' },
      { n: 'B2', bars: 8, ch: '2 3 0 0 2 3 4 6', drop: 1, bass: '0_00..0_0_0_7_7_', stab: 'X__X__X___X__X__', padd: 'X_______________', k: 'X..x..o...X..x..', s: '....X..o.o..X..o', c: '....X.......X...', h: 'xoxoxoxoxoxoxoxo', o: '..x...x...x...x.', arp: '0479b9740479b974', lead: '6/6 7/2 8/6 9/2 | 7/6 5/2 7/8 | 4/3 6/3 7/4 11/6 | 9/3 8/3 7/10 | 6/6 7/2 8/6 9/2 | 10/6 9/2 7/8 | 8/3 6/3 4/4 5/2 6/4 | 7/12 ./4', cnt: '9/8 11/8 | 12/8 9/8 | 11/16 | 9/8 7/8 | 9/8 11/8 | 12/8 14/8 | 11/8 8/8 | 10/16' },
    ],
  },
  // E lydian over C# shadows. FM glass in rolling threes, halftime weight that breaks into a sprint.
  ice: {
    title: 'Thin Ice, Long Drop', bpm: 162, steps: 16, scale: LYDIAN, gain: .98, ir: [2.6, 6500], delay: 6,
    ins: {
      glass: ['fm', { d: .9, ops: [[1, 1, 3, 1.1, .05, .2, -.4], [2, .3, 5.01, .7, .03, .12, .45]], click: .1 }],
      bell: ['fm', { d: 2, ops: [[1, 1, 3.5, 1.8, .3, .6, .2], [3.01, .25, 1.4, .6, .1, .3, -.4]] }],
      bass: ['sub', { uni: 2, det: 12, d: 1.6, a: .004, s: .8, cut: 480, env: 1.7, fd: .2, q: 1.2, sub: .8, dr: 1.6, wd: .2, hp: 32 }],
      padd: ['sub', { uni: 6, det: 20, d: 1.7, a: .25, s: .95, cut: 2100, env: .4, fd: 1, hp: 200, half: 1 }],
      lead: ['sub', { uni: 3, det: 7, w: 'tri', d: 1.8, a: .02, s: .85, cut: 4200, env: .8, fd: .4, vib: .009, nz: .025, dr: 1.8, wd: .5 }],
      pls: ['sub', { uni: 5, det: 18, d: .5, a: .003, s: .2, dc: .12, cut: 2400, env: 1.7, fd: .1, hp: 200 }],
    },
    tr: {
      gl: ['glass', 'harm', .25, 76, 'st', { w: .3, e: .25, p: -.2 }], g2: ['glass', 'hype', .2, 88, 'st', { w: .35, e: .3, p: .35 }], bell: ['bell', 'lead', .26, 64, 'me', { w: .5, e: .4 }], bass: ['bass', 'bass', .6, 40, 'st'], padd: ['padd', 'harm', .27, 52, 'ch', { v: 4, w: .4 }], pls: ['pls', 'harm', .23, 52, 'ch', { v: 3, w: .2 }],
      lead: ['lead', 'lead', .46, 64, 'me', { w: .35, e: .28 }], cnt: ['bell', 'lead', .24, 76, 'me', { w: .5, e: .3 }], dbl: ['pls', 'hype', .22, 76, 'me', { w: .3 }],
      k: ['kick', 'drum', .74, 0, 'dr', { pump: 1 }], kd: ['kickDeep', 'drum', .68, 0, 'dr', { pump: 1, w: .15 }], s: ['snareBig', 'drum', .46, 0, 'dr', { w: .25 }], sn: ['snare', 'drum', .42, 0, 'dr', { w: .12 }], h: ['hat', 'perc', .15, 0, 'dr', { p: .2 }], o: ['hatO', 'perc', .2, 0, 'dr', { p: -.1 }], ti: ['iceTick', 'perc', .13, 0, 'dr', { p: .45, w: .3, e: .2 }], ic: ['iceCrack', 'drum', .3, 0, 'dr', { w: .3 }], tm: ['tom', 'perc', .34, 0, 'dr', { w: .2 }],
      cr: ['crash', 'drum', .23, 0, 'dr', { w: .3 }], bm: ['boom', 'drum', .5, 0, 'dr'], ri: ['riser', 'perc', .26, 0, 'dr'],
    },
    fill: { tm: 'x..x..x.x.x.xxxx', sn: '....X..x..x.XXXX' }, fill4: { sn: '....X.......X.xx' },
    sting: { bars: 2, ch: '1 4', pls: 'X..X..X..X..X...|X..X..X.X.X.X.X.', bass: '0_.0_.0_.0_.0___|0_.0_.0_0_0_0_0_', gl: '02479b9742479bde', k: 'X..X..X..X..X...|X...X...X.X.X.X.', sn: '................|x.x.x.x.xxxxXXXX', lead: '4/3 5/3 7/3 8/3 9/4 | 11/16', ic: 'X...............|................', ri: 'x...............' },
    form: [
      { n: 'intro', bars: 4, ch: '0 0 1 1', gl: '047a47b047a47b04', padd: 'x_______________', ti: 'x..x..x..x..x...', ic: '................|................|................|............x...', ri: '................|................|x...............|................' },
      { n: 'A', bars: 8, ch: '0 1 5 5 0 1 2 4', bass: '0___________0___|0_______0___4___', gl: '0479b47047479b74', padd: 'x_______________', kd: 'X.........x.....|X.....x...x.....', s: '........X.......', h: '..o...o...o...o.', ti: 'x..x..x..x..x.x.', g2: '7...4...9...7...', lead: '4/12 3/4 | 5/8 3/8 | 4/6 6/6 5/4 | 4/12 ./4 | 7/12 6/4 | 5/8 8/8 | 8/6 6/6 4/4 | 3/8 1/8', bell: './16 | ./8 8/4 10/4 | ./16 | ./8 7/4 9/4' },
      { n: 'build', bars: 8, ch: '5 5 1 1 2 2 4 4', nofill: 1, gl: '0479b9740479b974', g2: '0.4.7.9.b.9.7.4.', padd: 'x_______________', bass: '0_______0_______|0_______0_______|0___0___0___0___|0___0___0___0___|0_0_0_0_0_0_0_0_|0_0_0_0_0_0_0_0_|0000000000000000|0000000000000000', kd: 'X.......x.......', k: '................|................|................|................|X...X...X...X...|X...X...X...X...|X.X.X.X.X.X.X.X.|................', s: '........X.......|........X.......|........X.......|........X.......|................', sn: '................|................|................|................|....x.......x...|....x.......x.x.|x.x.x.x.x.x.x.x.|xxxxxxxxxxxxXXXX', ti: 'x..x..x..x..x.x.', lead: '9/8 7/8 | 5/16 | 8/8 7/8 | 5/8 8/8 | 6/8 8/8 | 9/16 | 8/8 10/8 | 11/16', ri: '................|................|................|................|................|................|x...............|................', lp: [900, 14000] },
      { n: 'B', bars: 8, ch: '0 0 1 1 5 5 2 4', drop: 1, bass: '..0_..0_..0_..7_|..0_..0_..0_4_7_', pls: '..X...X...X...X_', gl: '0479b9740479b974', g2: '7.7.9.9.b.b.9.7.', k: 'X...X...X...X...', sn: '....X.......X...', h: 'x-oxx-oxx-oxx-ox', o: '..X...X...X...X.', ti: 'x..x..x..x..x.x.', lead: '7/2 ./1 7/1 8/2 6/2 4/4 3/4 | 4/6 2/6 4/4 | 5/2 ./1 5/1 7/2 8/2 5/4 3/4 | 5/12 ./4 | 9/2 ./1 9/1 8/2 7/2 9/4 11/4 | 12/6 11/6 9/4 | 8/3 6/3 4/4 6/6 | 8/8 7/4 5/4', dbl: '7/2 ./1 7/1 8/2 6/2 4/4 3/4 | 4/6 2/6 4/4 | 5/2 ./1 5/1 7/2 8/2 5/4 3/4 | 5/12 ./4 | 9/2 ./1 9/1 8/2 7/2 9/4 11/4 | 12/6 11/6 9/4 | 8/3 6/3 4/4 6/6 | 8/8 7/4 5/4', cnt: './16 | ./6 9/2 7/2 6/2 4/4 | ./16 | ./6 8/2 7/2 5/2 3/4 | ./16 | ./6 9/2 11/2 9/2 7/4 | 6/16 | 8/8 10/8' },
      { n: 'break', bars: 8, ch: '5 5 2 2 1 1 4 4', nofill: 1, gl: '0...4...7...b...|9...7...4...2...', padd: 'x_______________', bass: '0_______________', kd: 'X...............|................', ic: '................|................|................|........x.......', bell: '9/8 7/8 | 8/16 | 6/8 8/8 | 4/16 | 5/8 7/8 | 8/8 5/8 | 8/16 | 10/16', sn: '................|................|................|................|................|................|x...x...x...x...|x.x.x.x.xxxxXXXX', ti: 'x.....x.....x...', ri: '................|................|................|................|................|................|x...............|................', lp: [1100, 12000] },
      { n: 'C', bars: 8, ch: '0 1 5 2 0 1 4 4', drop: 1, bass: '0_00.0000_00.074', pls: 'X..X..X...X..X..', padd: 'x_______________', gl: '79b7e9b779b7e9b7', g2: '0479b9740479b974', k: 'X...X...X...X...|X...X...X...X.x.', sn: '....X..o....X.o.', h: 'xoxoxoxoxoxoxoxo', o: '..X...X...X...X.', tm: '..............x.|.........x..x.x.', ti: 'x..x..x..x..x.x.', lead: '11/6 9/2 8/4 7/4 | 8/6 10/2 8/8 | 9/6 7/2 5/4 7/4 | 6/6 4/2 6/8 | 11/6 9/2 8/4 7/4 | 8/6 10/2 12/8 | 11/4 10/4 8/8 | 4/8 6/4 8/4', cnt: '4/8 7/8 | 5/8 8/8 | 5/8 9/8 | 6/8 9/8 | 7/8 4/8 | 5/8 3/8 | 4/16 | 6/16' },
      { n: 'B2', bars: 8, ch: '0 0 1 1 5 5 2 4', drop: 1, bass: '..0_..0_..0_..7_|..0_..0_..0_4_7_', pls: '..X...X...X...X_', padd: 'x_______________', gl: '0479b9740479b974', g2: '7.7.9.9.b.b.9.7.', k: 'X...X...X...X...', sn: '....X.......X...', h: 'x-oxx-oxx-oxx-ox', o: '..X...X...X...X.', lead: '7/2 ./1 7/1 8/2 6/2 4/4 3/4 | 4/6 2/6 4/4 | 5/2 ./1 5/1 7/2 8/2 5/4 3/4 | 5/12 ./4 | 9/2 ./1 9/1 8/2 7/2 9/4 11/4 | 12/6 11/6 9/4 | 8/3 6/3 4/4 6/6 | 4/12 ./4', cnt: './16 | ./6 9/2 7/2 6/2 4/4 | ./16 | ./6 8/2 7/2 5/2 3/4 | ./16 | ./6 9/2 11/2 9/2 7/4 | 6/16 | 8/8 10/8' },
    ],
  },
  // A dorian sharp-four in 7/8 (2+2+3), turning to 3+2+2 in the B section. Hand drums, plucked strings, a reed.
  ruins: {
    title: 'The Tide Wants Its Temple', bpm: 140, steps: 14, scale: CARPATH, gain: .96, ir: [2, 3800], delay: 6,
    ins: {
      oud: ['pluck', { d: 1.1, t60: 1.3, exc: 9, fund: .25, damp: .45, body: 210, buzz: 1.4 }],
      san: ['pluck', { d: 1.2, t60: 2, exc: 20, damp: .22, det: .0022, body: 420, pick: 4200, pos: .11 }],
      bass: ['pluck', { d: 1.2, t60: 1.9, exc: 5, fund: 1.1, det: .0004, damp: .5, body: 110, pick: 900, buzz: 2.2 }],
      reed: ['reed', { d: 1.7 }],
      drone: ['sub', { uni: 5, det: 14, d: 1.8, a: .15, s: .95, cut: 900, env: .5, fd: 1, q: 1, half: 1 }],
      brass: ['sub', { uni: 4, det: 15, d: 1.2, a: .02, s: .7, cut: 1000, env: 1.6, fa: .05, fd: .3, dr: 1.5, hp: 110 }],
    },
    tr: {
      oud: ['oud', 'harm', .4, 57, 'st', { w: .15, p: -.25 }], bass: ['bass', 'bass', .72, 33, 'st'], drone: ['drone', 'harm', .2, 45, 'ch', { v: 3, w: .3 }], san: ['san', 'lead', .42, 69, 'me', { w: .25, e: .2 }], sa2: ['san', 'hype', .26, 69, 'st', { w: .3, p: .35 }], reed: ['reed', 'lead', .36, 69, 'me', { w: .4, e: .25 }], brass: ['brass', 'hype', .23, 45, 'ch', { v: 3, w: .3 }], cnt: ['oud', 'lead', .36, 57, 'me', { w: .2, p: -.2 }],
      k: ['kickDeep', 'drum', .6, 0, 'dr', { pump: 1 }], du: ['dum', 'drum', .62, 0, 'dr', { w: .12 }], te: ['tek', 'drum', .32, 0, 'dr', { w: .12, p: .2 }], ka: ['ka', 'perc', .26, 0, 'dr', { w: .12, p: -.25 }], da: ['daf', 'perc', .36, 0, 'dr', { w: .2, p: -.1 }], zi: ['zill', 'perc', .11, 0, 'dr', { w: .4, p: .45 }], c: ['clap', 'perc', .24, 0, 'dr', { w: .2 }], tk: ['taiko', 'drum', .46, 0, 'dr', { w: .2 }], sh: ['shaker', 'perc', .14, 0, 'dr', { p: .3 }],
      cr: ['crash', 'drum', .2, 0, 'dr', { w: .3 }], bm: ['boom', 'drum', .46, 0, 'dr'], ri: ['riser', 'perc', .22, 0, 'dr'],
    },
    fill: { te: 'x.xxx.xxX.XxXX', du: 'X..xX..xX..X.X', tk: 'X...X...X.X.XX' }, fill4: { te: '..x.x.x.xxx.xx' },
    sting: { bars: 2, ch: '0 1', brass: 'X__.X__.X__.X_|X__.X__.X_X_X_', bass: '0...0...0..0..|0...0...0.0.0.', oud: '0.7.0.7.0.7.4.|0.7.0.7.079b79', tk: 'X...X...X..x..|X.x.X.x.X.XXXX', te: '....x...x...xx|x.x.x.x.xxxxXX', san: '0/4 3/4 4/3 7/3 | 8/14', bm: 'X.............|..............', ri: 'x.............' },
    form: [
      { n: 'intro', bars: 4, ch: '0', oud: '0.7.0.4.0.3.4.|0.7.0.4.0.2.1.', drone: 'x_____________', da: 'X.......x.....', zi: 'x.............', te: '..............|..............|..x...x...x.xx|x.x.x.x.xxxxxx', lp: [900, 8000] },
      { n: 'A', bars: 8, ch: '0 0 1 0 0 6 1 0', bass: '0...0...0..0..|0...0...4..2..', oud: '0.70.0.70.7.4.', k: 'X.......X.....', du: 'X...x...X..x..|X...x...X..x.x', te: '..x...x...x.xx', ka: '.-.-.-.-.-.-.-', da: '....X.......x.', san: '4/2 3/2 4/4 7/3 6/3 | 4/2 3/2 2/4 1/3 0/3 | 1/2 2/2 3/4 5/3 4/3 | 3/4 4/10 | 4/2 3/2 4/4 7/3 8/3 | 9/2 8/2 6/4 8/3 6/3 | 5/2 4/2 3/4 2/3 1/3 | 0/11 ./3', sa2: '0.4.7.4.0.4.7.' },
      { n: 'A2', bars: 8, ch: '0 0 1 0 0 6 1 0', bass: '0..00...0..0..|0..00...4..2.1', oud: '0.70.0.70.7.4.', drone: 'x_____________', k: 'X...X...X..x..', du: 'X...x...X..x..|X...x...X..x.x', te: '..x..xx...x.xx', ka: '.-.-.-.-.-.-.-', da: '....X.......x.', c: '....x.......x.', zi: 'x.......x.....', sh: 'x.o.x.o.x.o.o.', tk: 'X.......X.....', sa2: '0.4.7.4.0.4.7.', san: '4/2 3/2 4/4 7/3 6/3 | 4/2 3/2 2/4 1/3 0/3 | 1/2 2/2 3/4 5/3 4/3 | 3/4 4/10 | 4/2 3/2 4/4 7/3 8/3 | 9/2 8/2 6/4 8/3 6/3 | 5/2 4/2 3/4 2/3 1/3 | 0/11 ./3', reed: './14 | ./8 4/3 6/3 | 8/14 | 7/8 ./6 | ./14 | ./8 6/3 8/3 | 8/8 5/6 | 7/14' },
      { n: 'B', bars: 8, ch: '3 3 4 4 3 6 0 0', drop: 1, bass: '0.....0...0...|0.....0.7.0.4.', oud: '0.70.70.7.0.7.', drone: 'X_____________', brass: 'X_____X_______', k: 'X.....X...X...', du: 'X.....X...X..x', te: '...x.x..x...xx', ka: '-.-.-.-.-.-.-.', da: '...X....X...X.', c: '........x...x.', zi: 'x.....x...x...', sh: 'x.ox.ox.o.x.o.', tk: 'X.....x...X.x.', sa2: '0.4.7.9.7.4.2.', reed: '7/6 6/4 5/4 | 7/3 9/3 10/8 | 8/6 7/4 6/4 | 4/14 | 7/6 6/4 9/4 | 10/6 9/4 8/4 | 7/3 6/3 4/4 3/4 | 4/10 ./4', cnt: '3/6 5/4 7/4 | 9/6 7/8 | 4/6 6/4 8/4 | 8/14 | 5/6 7/4 9/4 | 6/6 8/8 | 4/6 2/8 | 0/3 2/3 3/4 4/4' },
      { n: 'break', bars: 8, ch: '0 0 1 1 5 5 4 4', nofill: 1, drone: 'x_____________', oud: '0...7...4.....|0...7...b.....', bass: '0.............|..............|0.............|..............|0...0...0.....|0...0...0.....|0.0.0.0.0.0.0.|00000000000000', da: 'X.......x.....', zi: 'x.............|..............', reed: '4/8 3/6 | 2/4 3/4 0/6 | 1/8 3/6 | 5/14 | 7/8 5/6 | 9/8 8/6 | 8/14 | 6/14', te: '..............|..............|..........x.xx|..........x.xx|..x...x...x.xx|..x...x...x.xx|x.x.x.x.x.x.x.|xxxxxxxxxxXXXX', tk: '..............|..............|..............|..............|X.......X.....|X.......X.....|X...X...X...X.|X.X.X.X.X.XXXX', ri: '..............|..............|..............|..............|..............|..............|x.............|..............', lp: [1000, 12000] },
      { n: 'C', bars: 8, ch: '0 6 1 0 0 6 4 4', drop: 1, bass: '0.0.0.0.0.00.0|0.0.0.0.4.44.2', oud: '0770077007707b', drone: 'X_____________', brass: 'X_..X_..X__X__', k: 'X...X...X..x..', du: 'X.x.X.x.X.xX.x', te: '..x..xx...x.xx', ka: '-.-.-.-.-.-.-.', da: '....X.......X.', c: '....x.......x.', zi: 'x...x...x.....', sh: 'xoxoxoxoxoxoxo', tk: 'X...x...X..x..', sa2: '7b9b7b9b7b9b7b', san: '7/2 6/2 7/2 8/2 7/3 4/3 | 6/2 5/2 6/2 8/2 6/3 4/3 | 5/2 4/2 5/2 7/2 5/3 3/3 | 4/2 3/2 2/4 0/6 | 7/2 6/2 7/2 9/2 11/3 9/3 | 10/2 8/2 6/4 8/6 | 8/2 7/2 6/2 5/2 6/3 4/3 | 3/4 4/10', reed: '11/8 9/6 | 10/14 | 8/8 10/6 | 9/14 | 11/8 12/6 | 13/8 10/6 | 11/14 | 8/14' },
      { n: 'B2', bars: 8, ch: '3 3 4 4 3 6 0 0', drop: 1, bass: '0.....0...0...|0.....0.7.0.4.', oud: '0.70.70.7.0.7.', drone: 'X_____________', brass: 'X_____X___X___', k: 'X.....X...X...', du: 'X.....X...X..x', te: '...x.x..x...xx', ka: '-.-.-.-.-.-.-.', da: '...X....X...X.', c: '........x...x.', sh: 'x.ox.ox.o.x.o.', tk: 'X.....x...X.x.', sa2: '0.4.7.9.7.4.2.', reed: '7/6 6/4 5/4 | 7/3 9/3 10/8 | 8/6 7/4 6/4 | 4/14 | 7/6 6/4 9/4 | 10/6 9/4 8/4 | 7/3 6/3 4/4 3/4 | 0/10 ./4', san: '9/6 7/8 | 5/3 7/3 9/8 | 11/6 10/8 | 8/14 | 9/6 7/8 | 8/6 10/8 | 11/6 9/8 | 7/14' },
    ],
  },
  // C phrygian sharp-four, 178, no mercy. Hook in 3+3+3+3+4.
  battle: {
    title: 'No Exits', bpm: 178, steps: 16, scale: JAG, gain: .84, ir: [1.1, 3600], delay: 6,
    ins: {
      bass: ['sub', { uni: 3, det: 16, d: .5, a: .001, s: .5, dc: .1, cut: 900, env: 2.2, fd: .07, q: 2.4, sub: .8, dr: 3.2, post: 2.4, wd: .25, hp: 36 }],
      saw: ['sub', { uni: 5, det: 30, d: .6, a: .002, s: .4, dc: .12, cut: 2400, env: 1.4, fd: .1, q: 1.2, dr: 2.2, hp: 170 }],
      lead: ['sub', { uni: 3, det: 20, d: 1.2, a: .003, s: .8, cut: 3000, env: 1, fd: .2, q: 2.6, dr: 2.6, post: 1.5, vib: .01, bend: .08, wd: .5, hp: 200 }],
      acid: ['sub', { uni: 1, d: .3, a: .001, s: .3, dc: .08, cut: 700, env: 3, fd: .055, q: 5, dr: 1.6, post: 2.4, hp: 150 }],
      choir: ['sub', { uni: 5, det: 26, d: 1.5, a: .08, s: .95, cut: 2700, form: [[560, 1, 5], [900, .8, 6], [2600, .4, 7]], half: 1 }],
    },
    tr: {
      bass: ['bass', 'bass', .52, 36, 'st'], saw: ['saw', 'harm', .23, 48, 'ch', { v: 3, w: .12 }], acid: ['acid', 'perc', .2, 60, 'st', { w: .1, e: .2, p: .25 }], choir: ['choir', 'harm', .26, 60, 'ch', { v: 3, w: .4 }],
      lead: ['lead', 'lead', .43, 60, 'me', { w: .18, e: .18 }], cnt: ['saw', 'lead', .23, 60, 'me', { w: .3 }], dbl: ['lead', 'hype', .18, 72, 'me', { w: .3 }],
      k: ['kickHard', 'drum', .66, 0, 'dr', { pump: 1 }], s: ['snare', 'drum', .5, 0, 'dr', { w: .1 }], c: ['clap', 'perc', .26, 0, 'dr', { w: .1 }], h: ['hat', 'perc', .15, 0, 'dr', { p: .15 }], o: ['hatO', 'drum', .18, 0, 'dr', { p: -.1 }], an: ['anvil', 'perc', .17, 0, 'dr', { w: .25, p: -.4 }], tm: ['tom', 'perc', .34, 0, 'dr', { p: .3, w: .1 }], g: ['glitch', 'hype', .12, 0, 'dr', { p: .5 }],
      sr: ['siren', 'hype', .15, 0, 'dr', { w: .3 }], cr: ['crash', 'drum', .24, 0, 'dr', { w: .15 }], bm: ['boom', 'drum', .46, 0, 'dr'], ri: ['riser', 'perc', .26, 0, 'dr'],
    },
    fill: { s: 'x..x..x.x.x.XXXX', tm: '..x..x.x.x.x..xx' }, fill4: { s: '....X.......X.xx', tm: '..........x..x..' },
    sting: { bars: 2, ch: '0 3', saw: 'X_.X_.X_.X_.X___|X_.X_.X_X_X_X_X_', bass: '0_.0_.0_.0_.0___|0_.0_.0_0_0_0_0_', k: 'X..X..X..X..X...|X..X..X.X.X.X.X.', s: '................|x.x.x.x.xxxxXXXX', lead: '0/3 3/3 4/3 7/3 8/4 | 7/16', ri: 'x...............', bm: 'X...............|................' },
    form: [
      { n: 'intro', bars: 4, ch: '0', bass: '0.0.0.0.0.0.0.0.|0.0.0.0.0.0.0.0.|0000000000000000|0000000000000000', k: 'X...............|X.......X.......|X...X...X...X...|X.X.X.X.XXXXXXXX', an: '....x.......x...', sr: 'x...............|................', acid: '................|................|0070030040070034|0070030040070034', lp: [500, 9000], ri: '................|................|x...............|................' },
      { n: 'A', bars: 8, ch: '0 0 0 1 0 0 3 1', drop: 1, bass: '.000.000.000.074', saw: 'X..X..X..X..X...', k: 'X...X...X...X...', s: '....X.......X...', c: '....X.......X...', h: 'xoxoxoxoxoxoxoxo', o: '..X...X...X...X.', an: '......x...x.....', acid: '0070030040070034', lead: '0/3 1/3 0/3 3/3 2/4 | 0/3 1/3 0/3 -1/3 -2/4 | 0/3 1/3 3/3 4/3 5/4 | 4/3 3/3 1/3 3/3 1/4 | 0/3 1/3 0/3 3/3 2/4 | 4/3 5/3 4/3 3/3 1/4 | 3/3 4/3 6/3 5/3 3/4 | 1/8 ./8' },
      { n: 'A2', bars: 8, ch: '0 0 0 1 0 0 3 1', bass: '.000.000.000.074', saw: 'X..X..X..X..X...', k: 'X...X...X...X...|X...X...X...X.x.', s: '....X.......X...', c: '....X.......X...', h: 'xoxoxoxoxoxoxoxo', o: '..X...X...X...X.', an: '......x...x.....', tm: '............x.x.', g: '..............x.', acid: '0070030040070034', lead: '7/3 8/3 7/3 10/3 9/4 | 7/3 8/3 7/3 6/3 5/4 | 7/3 8/3 7/3 4/3 5/4 | 4/3 3/3 1/3 3/3 5/4 | 7/3 8/3 7/3 10/3 9/4 | 11/3 10/3 8/3 7/3 6/4 | 7/3 6/3 4/3 3/3 4/4 | 5/8 3/8', cnt: '0/16 | 2/8 -1/8 | 0/16 | 1/8 3/8 | 4/16 | 2/8 4/8 | 3/16 | 5/16' },
      { n: 'B', bars: 8, ch: '5 5 6 6 0 0 3 1', drop: 1, bass: '0.00.00.0.00.070', saw: 'X_____X_____X___', choir: 'X_______________', k: 'X..X..X.X..X..X.', s: '....X.......X..x', h: 'xoxoxoxoxoxoxoxo', o: '..x...x...x...x.', c: '....X.......X...', tm: '..x..x....x..x..', acid: '0470047004700474', lead: '4/6 5/6 7/4 | 9/6 8/6 7/4 | 8/6 6/6 5/4 | 6/12 8/4 | 7/6 4/6 3/4 | 4/6 7/6 9/4 | 10/6 8/6 6/4 | 5/8 3/8', dbl: '4/6 5/6 7/4 | 9/6 8/6 7/4 | 8/6 6/6 5/4 | 6/12 8/4 | 7/6 4/6 3/4 | 4/6 7/6 9/4 | 10/6 8/6 6/4 | 5/8 3/8', cnt: '5/16 | 7/16 | 6/16 | 8/16 | 7/16 | 4/16 | 3/16 | 1/16' },
      { n: 'break', bars: 4, ch: '0 0 1 1', nofill: 1, choir: 'X_______________', bass: '0_______0_______|0_______0_______|0_0_0_0_0_0_0_0_|0000000000000000', k: 'X.......X.......|X.......X.......|X...X...X...X...|X.X.X.X.........', s: '................|................|x...x...x...x...|x.x.x.x.XXXXXXXX', sr: 'x...............|................', an: '..x...x...x.x...', tm: 'x..x..x.x..x..x.', ri: '................|................|x...............|................', acid: '0070030040070034', lp: [800, 12000] },
      { n: 'C', bars: 8, ch: '0 0 1 1 0 0 6 1', drop: 1, bass: '0000000000000000|0000000000000374', saw: 'X.X..X.X..X.X.X.', k: 'X...X...X...X...|X.x.X...X.x.X...', s: '....X..x....X...', c: '....X.......X...', h: 'xxxxxxxxxxxxxxxx', o: '..X...X...X...X.', an: 'x.....x.....x...', acid: '7070a07040703074', lead: '0/1 0/1 ./1 0/2 ./1 3/2 0/1 0/1 ./1 0/2 1/3 | 0/1 0/1 ./1 0/2 ./1 4/2 3/2 1/2 0/4 | 1/1 1/1 ./1 1/2 ./1 5/2 1/1 1/1 ./1 1/2 3/3 | 5/4 4/4 3/4 1/4 | 7/1 7/1 ./1 7/2 ./1 10/2 7/1 7/1 ./1 7/2 8/3 | 7/1 7/1 ./1 7/2 ./1 11/2 10/2 8/2 7/4 | 6/4 8/4 10/4 8/4 | 5/8 8/8', cnt: '7/16 | 7/8 9/8 | 8/16 | 5/8 8/8 | 7/16 | 11/8 9/8 | 10/16 | 8/16' },
      { n: 'B2', bars: 8, ch: '5 5 6 6 0 0 3 1', drop: 1, bass: '0.00.00.0.00.070', saw: 'X_____X_____X___', choir: 'X_______________', k: 'X...X...X...X...', s: '....X.......X..x', h: 'xxxxxxxxxxxxxxxx', o: '..x...x...x...x.', c: '....X.......X...', tm: '..x..x....x..x..', acid: '0470047004700474', lead: '4/6 5/6 7/4 | 9/6 8/6 7/4 | 8/6 6/6 5/4 | 6/12 8/4 | 7/6 4/6 3/4 | 4/6 7/6 9/4 | 10/6 8/6 6/4 | 8/8 5/8', dbl: '4/6 5/6 7/4 | 9/6 8/6 7/4 | 8/6 6/6 5/4 | 6/12 8/4 | 7/6 4/6 3/4 | 4/6 7/6 9/4 | 10/6 8/6 6/4 | 8/8 5/8' },
    ],
  },
  // The Ruin motif again, in D major: you lived.
  results: {
    title: 'Still Standing', bpm: 112, steps: 16, scale: MAJOR, gain: .9, ir: [2.2, 5000], delay: 6, always: 1,
    ins: {
      padd: ['sub', { uni: 6, det: 18, d: 2.3, a: .2, s: .95, cut: 1700, env: .5, fd: 1.5, hp: 140, half: 1 }],
      horn: ['sub', { uni: 3, det: 9, d: 2.2, a: .04, s: .85, cut: 1100, env: 1.4, fa: .08, fd: .7, vib: .005, wd: .5 }],
      pl: ['pluck', { d: 1.3, t60: 2.2, exc: 14, damp: .28, det: .0018, body: 300, pick: 3600 }],
      bass: ['sub', { uni: 2, det: 7, d: 1.6, a: .005, s: .75, cut: 520, env: 1.5, fd: .25, sub: .6, dr: 1.3, wd: .2 }],
      bell: ['fm', { d: 1.7, ops: [[1, 1, 3, 1.2, .2, .5, .2], [2, .3, 5, .6, .06, .25, -.4]] }],
      str: ['sub', { uni: 4, det: 14, d: 2.3, a: .1, s: .9, cut: 2600, env: .4, fd: 1, hp: 200, vib: .004, half: 1 }],
    },
    tr: {
      padd: ['padd', 'harm', .26, 50, 'ch', { v: 3, w: .35 }], bass: ['bass', 'bass', .54, 38, 'st'], pl: ['pl', 'harm', .34, 62, 'st', { w: .25, e: .2, p: -.2 }], horn: ['horn', 'lead', .46, 62, 'me', { w: .3, e: .12 }], hi: ['str', 'lead', .27, 74, 'me', { w: .4 }], bell: ['bell', 'lead', .24, 74, 'me', { w: .4, e: .35 }],
      k: ['kick', 'drum', .66, 0, 'dr', { pump: .6 }], s: ['snareBig', 'drum', .34, 0, 'dr', { w: .25 }], c: ['clap', 'drum', .24, 0, 'dr', { w: .2 }], h: ['hat', 'perc', .13, 0, 'dr', { p: .2 }], sh: ['shaker', 'perc', .16, 0, 'dr', { p: -.3 }], tk: ['taiko', 'drum', .36, 0, 'dr', { w: .25 }], tm: ['tom', 'drum', .3, 0, 'dr', { w: .2 }], cr: ['crash', 'drum', .24, 0, 'dr', { w: .3 }], ri: ['riser', 'perc', .2, 0, 'dr'],
    },
    fill: { tm: '....x...x..x.xxx' },
    form: [
      { n: 'intro', bars: 4, ch: '0 3 0 4', padd: 'x_______________', pl: '0_4_7_4_9_7_4_7_', bell: './8 4/4 3/4 | 1/16 | ./8 4/4 7/4 | 8/16', tk: 'X...............|........x...x...', ri: '................|................|x...............|................' },
      { n: 'A', bars: 8, ch: '0 2 3 4 5 3 1 4', drop: 1, padd: 'x_______________', bass: '0_____0_0___4_7_', pl: '0_4_7_4_9_7_4_7_', horn: '0/6 1/2 4/8 | 3/6 2/2 1/8 | 2/6 3/2 5/8 | 4/16 | 4/6 5/2 7/8 | 6/6 5/2 3/8 | 3/6 4/2 5/8 | 4/12 ./4', k: 'X.....x.X.......', s: '....X.......X...', sh: 'x.o.x.o.x.o.x.o.', h: '..x...x...x...x.' },
      { n: 'A2', bars: 8, ch: '0 2 3 4 5 3 1 4', padd: 'x_______________', bass: '0_____0_0___4_7_', pl: '0_4_7_4_9_7_4_7_', horn: '0/6 1/2 4/8 | 3/6 2/2 1/8 | 2/6 3/2 5/8 | 4/16 | 4/6 5/2 7/8 | 6/6 5/2 3/8 | 3/6 4/2 5/8 | 6/8 8/8', hi: '4/16 | 6/16 | 5/8 7/8 | 6/16 | 7/16 | 5/8 7/8 | 8/16 | 6/8 8/8', k: 'X.....x.X..x....', s: '....X.......X...', c: '....x.......x...', sh: 'x.o.x.o.x.o.x.o.', h: '..x...x...x...x.', tk: 'X...............' },
      { n: 'B', bars: 8, ch: '3 4 5 2 3 4 0 0', drop: 1, padd: 'X_______________', bass: '0_0___0_0_0___7_', pl: '0_4_9_7_4_7_b_9_', horn: '5/4 4/4 7/8 | 6/6 5/2 4/8 | 7/4 8/4 9/8 | 8/6 6/10 | 7/4 5/4 9/8 | 8/6 7/2 6/8 | 7/16 | ./16', hi: '9/16 | 8/16 | 9/8 11/8 | 11/8 8/8 | 10/16 | 11/8 13/8 | 11/16 | 9/8 11/8', k: 'X...X...X...X...', s: '....X.......X...', c: '....X.......X..o', sh: 'xoxoxoxoxoxoxoxo', h: '..x...x...x...x.', tk: 'X.......x.....x.' },
      { n: 'break', bars: 4, ch: '5 3 0 4', nofill: 1, padd: 'x_______________', pl: '0_4_7_4_9_7_4_7_', bell: '9/6 8/2 7/8 | 5/8 7/8 | 4/16 | 6/8 8/8', bass: '0_______________', tk: '................|................|X.......X.......|X...X...X.X.XXXX', ri: '................|................|x...............|................' },
      { n: 'C', bars: 8, ch: '0 4 3 4 5 3 4 0', drop: 1, padd: 'X_______________', bass: '0_0___0_0_0___7_', pl: '0_4_9_7_4_7_b_9_', horn: '7/6 8/2 11/8 | 10/6 9/2 8/8 | 9/6 7/2 5/8 | 6/8 8/8 | 9/6 8/2 7/8 | 7/6 5/2 3/8 | 4/6 5/2 6/8 | 7/16', hi: '4/16 | 6/16 | 7/16 | 8/16 | 7/16 | 9/16 | 8/16 | 11/16', bell: './8 11/2 9/2 7/4 | ./16', k: 'X...X...X...X...', s: '....X.......X...', c: '....X.......X..o', sh: 'xoxoxoxoxoxoxoxo', h: '..x...x...x...x.', tk: 'X.......x.....x.' },
    ],
  },
};

const VEL = { X: 1, x: .76, o: .5, '-': .28 };
const digit = c => (c >= '0' && c <= '9' ? c.charCodeAt(0) - 48 : c >= 'a' && c <= 'n' ? c.charCodeAt(0) - 87 : -1);
// Expand one theme into bars of events. Exported for the test tools.
export function compile(th) {
  const S = th.steps, sc = th.scale, N = sc.length, deg = d => { const o = Math.floor(d / N); return o * 12 + sc[d - o * N]; };
  const split = {}, bars = s => split[s] || (split[s] = s.split('|').map(x => x.trim()));
  const section = sec => {
    const out = [], ch = sec.ch.split(' ').map(Number);
    for (let b = 0; b < sec.bars; b++) {
      const ev = [], root = ch[b % ch.length], last = b === sec.bars - 1 && !sec.nofill, mid = b % 4 === 3 && !last && !sec.nofill;
      const src = { ...sec }; if (th.fill && sec.fills !== 0 && sec.k !== undefined | sec.du !== undefined | sec.tk !== undefined) { if (last) Object.assign(src, th.fill); else if (mid && th.fill4) Object.assign(src, th.fill4); }
      for (const name in src) {
        const tr = th.tr[name]; if (!tr) continue;
        const pats = bars(src[name]), pat = pats[b % pats.length], [inst, bus, vol, base, mode, o = {}] = tr;
        const add = (st, m, v, len) => ev.push({ st, inst, bus, m, v: v * vol, len, o, dr: mode === 'dr' });
        if (mode === 'me') {
          let st = 0;
          for (const tk of pat.split(/\s+/)) { const [d, l] = tk.split('/'), len = +l; if (d !== '.') add(st, base + deg(+d), st % 4 === 0 ? 1 : .9, len); st += len; }
          if (st !== S) throw new Error(`${th.title}/${sec.n}/${name} bar ${b % pats.length}: ${st} steps`);
        } else {
          const p = pat.replace(/ /g, ''); if (p.length !== S) throw new Error(`${th.title}/${sec.n}/${name}: ${p.length} steps`);
          for (let i = 0; i < S; i++) {
            const c = p[i]; if (c === '.' || c === '_') continue;
            if (mode === 'dr') { add(i, 0, VEL[c], 0); continue; }
            let len = 1; while (p[i + len] === '_') len++;
            if (mode === 'st') { const d = digit(c), m = base + deg(root > 4 ? root - N + d : root + d), v = i % 4 === 0 ? 1 : .84; add(i, m, v, len); if (o.fifth) add(i, m + 7, v * .8, len); }
            else for (let k = 0; k < (o.v || 3); k++) { let s = deg(root + k * 2); if (k) s = ((s % 12) + 12) % 12; else s = ((s % 12) + 12) % 12; add(i, base + s, VEL[c], len); }
          }
        }
      }
      if (b === 0 && sec.drop) { if (th.tr.cr) ev.push({ st: 0, inst: 'crash', bus: 'drum', m: 0, v: th.tr.cr[2], len: 0, o: th.tr.cr[5] || {}, dr: true }); if (th.tr.bm) ev.push({ st: 0, inst: 'boom', bus: 'drum', m: 0, v: th.tr.bm[2] * .8, len: 0, o: {}, dr: true }); }
      ev.sort((a, c) => a.st - c.st);
      out.push({ ev, sec: sec.n, lp: sec.lp && b === 0 ? [sec.lp[0], sec.lp[1], sec.bars] : b === 0 ? [18000, 18000, 0] : null });
    }
    return out;
  };
  const list = [], at = {}; for (const s of th.form) { at[s.n] = list.length; list.push(...section(s)); }
  return { list, at, loop: at.A, sting: th.sting ? section({ n: 'sting', nofill: 1, ...th.sting }) : [], final: at.C ?? at.B };
}

// ------------------------------------------------------------------ sound effects
// Each: [play gain, seconds, builder]. Layered as transient, body, tail.
const Z = {
  ui_move: [.24, .09, p => p.osc({ f: 1250, f1: 900, c: .01, k: .014, d: .08 }).osc({ f: 2500, k: .007, d: .04, g: .4 }).nz({ f: 5200, k: .003, d: .02, g: .5 })],
  ui_ok: [.34, .5, p => p.osc({ f: 294, f1: 587, c: .02, k: .06, d: .3, w: 'tri' }).osc({ t: .05, f: 880, k: .1, d: .4, fm: [2, 1.4, .05], g: .7 }).osc({ f: 120, f1: 60, k: .04, d: .15, g: .9 }).nz({ f: 3800, k: .008, d: .05, g: .7 }).tail(.25, .7)],
  ui_back: [.3, .3, p => p.osc({ f: 620, f1: 260, c: .05, k: .06, d: .26, w: 'tri' }).osc({ f: 130, f1: 70, k: .04, d: .15, g: .6 }).nz({ f: 1600, k: .01, d: .05, g: .6 }).tail(.15, .6)],
  countdown: [.6, 1, p => p.osc({ f: 147, f1: 73.4, c: .03, h: .04, k: .16, d: .9, dr: 2 }).osc({ f: 440, h: .06, k: .1, d: .6, fm: [1.41, 2.2, .12], g: .6 }).metal({ f: 587, k: .14, d: .7, g: .35 }).nz({ f: 2400, k: .012, d: .06, g: 1 }).drive(1.6).tail(.35, .78)],
  go: [.8, 1.8, p => { [146.8, 220, 293.7, 440, 587.3].forEach((f, i) => p.osc({ w: 'saw', f: f * .97, f1: f, c: .03, h: .35, k: .3, d: 1.7, g: .32, p: (i % 2 ? 1 : -1) * .5 })); return p.osc({ f: 180, f1: 49, c: .05, h: .1, k: .25, d: 1.2, dr: 2 }).nz({ ty: 'hp', f: 3000, k: .25, d: 1.2, g: .5 }).nz({ f: 1500, k: .02, d: .08, g: 1 }).filt('lp', 7000).drive(2).tail(.4, .8); }],
  hop: [.34, .22, p => p.osc({ f: 170, f1: 420, c: .05, k: .05, d: .2, w: 'tri' }).nz({ f: 900, f1: 2400, k: .03, d: .12, g: .6 }).osc({ f: 95, k: .02, d: .08, g: .8 })],
  drift1: [.42, .5, p => p.nz({ ty: 'hp', f: 4000, cr: 220, k: .09, d: .4, g: .8 }).osc({ w: 'saw', f: 293, f1: 587, c: .035, h: .04, k: .08, d: .45, g: .6, tr: [70, .5] }).osc({ f: 1174, k: .1, d: .4, fm: [2.01, 1.6, .06], g: .5 }).nz({ f: 3200, k: .008, d: .04 }).drive(1.5).tail(.2, .65)],
  drift2: [.54, .7, p => p.nz({ ty: 'hp', f: 3400, cr: 320, k: .13, d: .55, g: .9 }).osc({ w: 'saw', f: 293, f1: 784, c: .035, h: .08, k: .1, d: .6, g: .6, tr: [58, .55], p: -.3 }).osc({ w: 'saw', f: 440, f1: 1175, c: .045, h: .08, k: .1, d: .6, g: .4, p: .3 }).osc({ t: .07, f: 1568, k: .13, d: .5, fm: [2.01, 2, .08], g: .5 }).osc({ f: 190, f1: 70, c: .03, k: .09, d: .35 }).nz({ f: 2600, k: .012, d: .06, g: 1.2 }).drive(2).tail(.28, .7)],
  drift3: [.7, 1.15, p => { [293.7, 440, 587.3, 880].forEach((f, i) => p.osc({ w: 'saw', f: f * .5, f1: f * 2, c: .05, h: .16, k: .17, d: 1.05, g: .38, tr: [46 + i * 7, .5], p: (i % 2 ? 1 : -1) * .55 })); [0, .06, .12].forEach((t, i) => p.osc({ t, f: [1175, 1760, 2349][i], k: .2, d: .8, fm: [2.01, 2.4, .1], g: .4, p: i * .4 - .4 })); return p.nz({ ty: 'hp', f: 2800, cr: 480, k: .22, d: .9 }).osc({ f: 240, f1: 46, c: .045, h: .05, k: .15, d: .7, g: 1.5 }).nz({ f: 2000, k: .02, d: .09, g: 1.6 }).drive(2.6).tail(.35, .77); }],
  turbo: [.62, .95, p => p.nz({ ty: 'bp', f: 700, f1: 3800, q: .8, c: .09, h: .1, k: .16, d: .9, g: 1.2 }).osc({ f: 210, f1: 58, c: .04, h: .03, k: .12, d: .5, g: 1.2 }).osc({ w: 'saw', f: 110, f1: 330, c: .12, h: .1, k: .15, d: .8, g: .45, tr: [44, .6] }).nz({ f: 1800, k: .015, d: .07, g: 1.4 }).drive(2.2).tail(.22, .7)],
  boost: [.78, 1.6, p => p.nz({ ty: 'lp', f: 5200, f1: 700, q: .8, h: .22, k: .32, d: 1.5, g: 1.4, tr: [37, .35] }).osc({ f: 260, f1: 44, c: .06, h: .1, k: .25, d: 1, g: 1.4 }).osc({ w: 'saw', f: 92, f1: 196, c: .2, h: .3, k: .25, d: 1.4, g: .5, tr: [52, .5], p: -.3 }).osc({ w: 'saw', f: 93, f1: 294, c: .2, h: .3, k: .25, d: 1.4, g: .35, p: .3 }).nz({ f: 1500, k: .02, d: .08, g: 1.8 }).nz({ ty: 'hp', f: 5000, k: .3, d: 1.2, g: .3 }).drive(2.6).tail(.25, .74)],
  trick: [.46, .62, p => { [587, 880, 1319].forEach((f, i) => p.osc({ t: i * .055, f, k: .11, d: .4, fm: [2, 1.5, .06], g: .55, p: i * .35 - .35 })); return p.nz({ f: 900, f1: 5200, q: 1.2, a: .06, k: .08, d: .35, g: .9 }).osc({ f: 240, f1: 520, c: .06, k: .06, d: .25, w: 'tri', g: .7 }).tail(.28, .7); }],
  land: [.56, .5, p => p.osc({ f: 150, f1: 48, c: .03, h: .02, k: .09, d: .45 }).nz({ ty: 'lp', f: 1400, f1: 300, k: .05, d: .3, g: 1.2 }).metal({ f: 380, k: .04, d: .2, g: .3 }).nz({ f: 2600, k: .008, d: .04, g: .7 }).drive(1.9).tail(.12, .6)],
  coin: [.4, .42, p => p.nz({ ty: 'hp', f: 4500, cr: 260, k: .05, d: .2, g: .6 }).osc({ f: 740, f1: 988, c: .012, k: .09, d: .38, fm: [3.02, .8, .04] }).osc({ t: .035, f: 1480, k: .07, d: .3, g: .5, fm: [1.5, .6, .04] }).osc({ f: 247, k: .03, d: .1, g: .5 }).tail(.2, .65)],
  itembox: [.5, .95, p => { [1760, 2349, 2960, 3951, 1319].forEach((f, i) => p.osc({ t: i * .022, f, k: .11, d: .6, fm: [1.41, 1, .04], g: .4, p: (i % 2 ? 1 : -1) * .6 })); return p.nz({ ty: 'hp', f: 3000, cr: 180, k: .13, d: .6, g: 1.2 }).nz({ f: 4200, k: .02, d: .1, g: 1.2 }).osc({ f: 180, f1: 70, k: .06, d: .3, g: .9 }).nz({ ty: 'bp', f: 600, f1: 2600, a: .08, k: .12, d: .6, g: .5 }).tail(.35, .77); }],
  roulette: [.22, .07, p => p.osc({ f: 1850, f1: 1500, k: .01, d: .06 }).osc({ f: 740, k: .012, d: .06, g: .7 }).nz({ f: 4600, k: .004, d: .02, g: .8 })],
  item_get: [.48, .85, p => { [[0, 440], [.07, 659], [.14, 988]].forEach(([t, f], i) => p.osc({ t, f, k: i === 2 ? .2 : .07, d: i === 2 ? .65 : .2, w: 'tri', g: .7 }).osc({ t, f: f * 2, k: i === 2 ? .16 : .04, d: .4, fm: [2, 1.2, .05], g: .35, p: i * .3 - .3 })); return p.osc({ f: 110, f1: 220, c: .05, k: .08, d: .3, g: .6 }).nz({ t: .14, f: 3400, k: .02, d: .1, g: .6 }).tail(.3, .74); }],
  throw: [.5, .42, p => p.nz({ f: 600, f1: 3400, q: 1.1, a: .03, k: .07, d: .35, g: 1.3 }).osc({ f: 380, f1: 120, c: .05, k: .07, d: .3, w: 'tri' }).osc({ f: 110, k: .03, d: .12, g: .8 }).nz({ f: 1800, k: .006, d: .03, g: .9 }).drive(1.4).tail(.12, .55)],
  explosion: [.95, 2.4, p => p.nz({ f: 1900, k: .02, d: .1, g: 2.2 }).nz({ ty: 'lp', f: 6500, f1: 160, q: .8, c: .16, h: .05, k: .38, d: 2.3, g: 2.2 }).osc({ f: 190, f1: 44, c: .07, h: .08, k: .26, d: 1.6, g: 1.1 }).nz({ ty: 'bp', f: 480, q: .8, k: .34, d: 1.8, g: 1.9, tr: [23, .5] }).nz({ ty: 'hp', f: 2200, cr: 70, t: .15, k: .5, d: 2, g: .5 }).drive(3).tail(.4, .82)],
  hit: [.82, .8, p => p.nz({ f: 2400, k: .014, d: .07, g: 2 }).osc({ f: 250, f1: 58, c: .035, h: .03, k: .11, d: .6, g: 1.6 }).metal({ f: 310, k: .12, d: .6, n: 7, g: .7 }).nz({ ty: 'lp', f: 3000, f1: 400, k: .08, d: .5, g: 1.4 }).drive(3).tail(.25, .7)],
  spin: [.46, .95, p => p.nz({ f: 1300, f1: 760, q: 6, h: .5, k: .12, d: .9, tr: [9, .8] }).nz({ f: 2300, f1: 1400, q: 7, h: .5, k: .12, d: .9, g: .7, tr: [9, .8], p: .3 }).osc({ f: 700, f1: 200, h: .4, k: .15, d: .9, g: .35, w: 'tri', vib: [9, .2] }).drive(1.4).tail(.12, .6)],
  shield: [.54, 1.3, p => { [220, 330, 440, 660, 990].forEach((f, i) => p.osc({ t: i * .03, f: f * .5, f1: f, c: .07, h: .3, k: .3, d: 1.1, g: .42, vib: [6 + i, .006], p: (i % 2 ? 1 : -1) * .5 })); return p.nz({ f: 800, f1: 6500, q: 1.4, a: .22, k: .2, d: 1, g: .7 }).osc({ f: 90, f1: 55, h: .1, k: .16, d: .7, g: 1 }).nz({ f: 3000, k: .01, d: .05 }).tail(.4, .8); }],
  null: [.68, 1.7, p => p.osc({ w: 'saw', f: 880, f1: 36, h: .7, k: .3, d: 1.6, g: .6, p: -.3 }).osc({ w: 'sq', f: 892, f1: 37, h: .7, k: .3, d: 1.6, g: .4, p: .3 }).nz({ f: 6000, f1: 140, q: 1.4, h: .5, k: .3, d: 1.5, g: 1, tr: [31, .7] }).osc({ f: 120, f1: 34, c: .2, h: .3, k: .35, d: 1.5, g: 1.2 }).nz({ f: 2500, k: .012, d: .06, g: 1.6 }).drive(2.2).crush(7, 2).tail(.35, .8)],
  meteor_warn: [.6, 1.5, p => { [0, .24, .48].forEach((t, i) => p.osc({ t, w: 'sq', f: 622, f1: 440, h: .11, k: .04, d: .24, g: .55, p: -.35 }).osc({ t, w: 'saw', f: 311, f1: 220, h: .11, k: .04, d: .24, g: .5, p: .35 })); return p.nz({ f: 300, f1: 2400, q: 1.5, a: 1.2, k: .1, d: 1.45, g: 1.1 }).osc({ f: 58, h: 1, k: .2, d: 1.4, g: .7, tr: [8, .7] }).filt('lp', 4200).drive(1.9).tail(.3, .76); }],
  meteor: [1, 3.2, p => p.nz({ f: 4200, f1: 420, q: 1.2, a: .26, k: .05, d: .36, g: 1.2 }).nz({ t: .3, f: 1600, k: .025, d: .12, g: 3 }).nz({ t: .3, ty: 'lp', f: 7000, f1: 110, c: .2, h: .1, k: .55, d: 2.8, g: 2.4 }).osc({ t: .3, f: 180, f1: 41, c: .1, h: .15, k: .42, d: 2.4, g: 1.15 }).nz({ t: .3, ty: 'bp', f: 420, q: .8, k: .5, d: 2.4, g: 1.9, tr: [17, .5] }).nz({ t: .45, ty: 'bp', f: 900, cr: 55, k: .8, d: 2.5, g: 2 }).drive(3.4).tail(.45, .84)],
  mine: [.62, 1.1, p => p.osc({ f: 1400, f1: 90, c: .09, h: .1, k: .2, d: 1, fm: [1.73, 6, .3], g: 1 }).osc({ f: 190, f1: 48, c: .05, h: .06, k: .17, d: .8, g: 1.4 }).nz({ f: 2800, f1: 500, q: 1, k: .12, d: .7, g: 1.1 }).nz({ f: 1900, k: .012, d: .05, g: 1.6 }).drive(2.3).tail(.35, .77)],
  splash: [.6, 1.3, p => p.nz({ ty: 'lp', f: 5200, f1: 900, q: .7, a: .01, h: .04, k: .2, d: 1.2, g: 1.3 }).nz({ ty: 'hp', f: 2600, a: .05, k: .26, d: 1.2, g: .6 }).osc({ f: 180, f1: 62, k: .08, d: .4, g: 1 }).osc({ t: .16, f: 420, f1: 980, k: .04, d: .14, g: .3, p: -.5 }).osc({ t: .27, f: 520, f1: 1250, k: .04, d: .12, g: .25, p: .5 }).tail(.25, .72)],
  fall: [.55, 1.7, p => p.osc({ f: 760, f1: 95, h: 1, k: .3, d: 1.6, w: 'tri', g: .7, vib: [7, .02] }).nz({ f: 2600, f1: 260, q: 1.1, a: .15, h: .8, k: .3, d: 1.6, g: 1.1 }).osc({ f: 90, f1: 38, h: .8, k: .3, d: 1.6, g: .6 }).tail(.35, .8)],
  respawn: [.5, 1.3, p => { [220, 330, 440, 660, 880, 1320].forEach((f, i) => p.osc({ t: .08 * i, f, a: .03, k: .2, d: .8, g: .45, fm: [2, .8, .15], p: (i % 2 ? 1 : -1) * .5 })); return p.nz({ f: 400, f1: 6000, q: 1.6, a: .55, k: .1, d: .9, g: .8 }).osc({ t: .5, f: 160, f1: 60, k: .1, d: .5, g: 1 }).tail(.38, .79); }],
  lap: [.58, 1.3, p => { [[0, 587], [.1, 880], [.2, 784], [.3, 1175]].forEach(([t, f], i) => p.osc({ t, w: 'saw', f, h: i === 3 ? .25 : .05, k: i === 3 ? .2 : .04, d: i === 3 ? .95 : .15, g: .4, p: -.25 }).osc({ t, w: 'saw', f: f * .5025, h: i === 3 ? .25 : .05, k: i === 3 ? .2 : .04, d: i === 3 ? .95 : .15, g: .4, p: .25 })); return p.osc({ f: 180, f1: 60, k: .08, d: .3, g: .9 }).filt('lp', 5200).nz({ t: .3, ty: 'hp', f: 5000, k: .2, d: .9, g: .35 }).drive(1.5).tail(.35, .77); }],
  final: [.78, 2.4, p => { [[0, 294], [.17, 294], [.34, 311], [.51, 440]].forEach(([t, f], i) => [1, 1.5, 2].forEach((m, j) => p.osc({ t, w: 'saw', f: f * m * .97, f1: f * m, c: .02, h: i === 3 ? .7 : .09, k: i === 3 ? .4 : .04, d: i === 3 ? 1.8 : .17, g: .34, p: j * .5 - .5 }))); [0, .17, .34, .51].forEach((t, i) => p.osc({ t, f: 170, f1: 48, c: .04, k: i === 3 ? .35 : .08, d: i === 3 ? 1.4 : .17, g: 1.3 }).nz({ t, f: 2000, k: .015, d: .07, g: 1.1 })); return p.filt('lp', 6500).nz({ t: .51, ty: 'hp', f: 3600, k: .5, d: 1.8, g: .5 }).drive(2.1).tail(.4, .8); }],
  // the Ruin motif in the major: up a step, leap, resolve
  finish_win: [.78, 3.4, p => { [[0, 293.7, .22], [.24, 329.6, .1], [.36, 440, .4], [.8, 392, .16], [.98, 370, .16], [1.16, 587.3, 1.1]].forEach(([t, f, h], i) => { [1, 1.26, 1.5, 2].forEach((m, j) => p.osc({ t, w: 'saw', f: f * m * .98, f1: f * m, c: .02, h, k: i === 5 ? .45 : .05, d: h + (i === 5 ? 1.1 : .1), g: .26, p: j * .4 - .6 })); p.osc({ t, f: f / 4, h, k: .1, d: h + .3, g: .7 }); }); p.osc({ t: 1.16, f: 150, f1: 45, c: .06, h: .1, k: .4, d: 1.8, g: 1.4 }); p.osc({ f: 150, f1: 55, c: .05, k: .15, d: .7, g: 1.2 }); [1175, 1480, 1760, 2349].forEach((f, i) => p.osc({ t: 1.2 + i * .07, f, k: .4, d: 1.6, fm: [2, 1, .1], g: .2, p: i * .4 - .6 })); return p.filt('lp', 7500).nz({ t: 1.16, ty: 'hp', f: 4200, k: .5, d: 2, g: .55 }).drive(1.7).tail(.4, .81); }],
  finish_lose: [.62, 2.8, p => { [[0, 293.7, .3], [.36, 277.2, .3], [.72, 233.1, .3], [1.08, 146.8, 1]].forEach(([t, f, h], i) => [1, 1.19, 1.5].forEach((m, j) => p.osc({ t, w: 'saw', f: f * m, h, k: i === 3 ? .4 : .06, d: h + (i === 3 ? .7 : .1), a: .02, g: .3, vib: [4.6, .008], p: j * .5 - .5 }))); return p.osc({ t: 1.08, f: 98, f1: 36, c: .1, h: .1, k: .5, d: 1.7, g: 1.4 }).filt('lp', 2600).drive(1.5).tail(.42, .82); }],
  warn: [.52, .5, p => { [0, .16].forEach(t => p.osc({ t, w: 'sq', f: 932, h: .07, k: .02, d: .13, g: .5 }).osc({ t, w: 'sq', f: 659, h: .07, k: .02, d: .13, g: .5 }).osc({ t, f: 165, k: .03, d: .12, g: .8 })); return p.filt('lp', 4500).drive(1.5).tail(.15, .6); }],
  thunder: [.9, 4, p => p.nz({ ty: 'hp', f: 1800, cr: 420, k: .09, d: .5, g: 2.4 }).nz({ f: 1400, k: .05, d: .3, g: 1.6 }).nz({ t: .05, ty: 'lp', f: 900, f1: 90, q: .9, h: .2, k: .8, d: 3.9, g: 3, tr: [5.3, .6] }).osc({ t: .05, f: 88, f1: 42, h: .25, k: .6, d: 3.4, g: .6, tr: [3.7, .5] }).nz({ t: .6, ty: 'lp', f: 420, f1: 80, a: .3, k: .7, d: 3.2, g: 2.6 }).drive(2.4).tail(.5, .86)],
  crumble: [.68, 2.1, p => { const r = p.rnd; for (let i = 0; i < 26; i++) { const t = Math.pow(r(), 1.5) * 1.5, f = 90 + r() * 420; p.osc({ t, f, f1: f * .6, k: .03 + r() * .04, d: .2, g: .5 + r() * .7, p: r() * 1.4 - .7 }).nz({ t, f: 700 + r() * 2600, q: 1, k: .012 + r() * .03, d: .12, g: .5 + r() * .8, p: r() * 1.4 - .7 }); } return p.nz({ ty: 'lp', f: 600, f1: 140, h: .5, k: .4, d: 2, g: 1.1 }).osc({ f: 66, f1: 38, h: .5, k: .35, d: 1.9, g: .8, tr: [13, .7] }).drive(2).tail(.3, .77); }],
  overdrive: [.8, 2, p => { [73.4, 110, 146.8, 220, 293.7].forEach((f, i) => p.osc({ w: 'saw', f: f * .5, f1: f * 2, c: .28, h: .7, k: .3, d: 1.9, g: .4, tr: [28 + i * 5, .4], p: (i % 2 ? 1 : -1) * .5 })); return p.nz({ f: 500, f1: 7000, q: .9, a: .4, h: .3, k: .3, d: 1.8, g: 1.1 }).osc({ f: 240, f1: 42, c: .07, h: .15, k: .3, d: 1.3, g: 1.6 }).nz({ f: 1700, k: .02, d: .09, g: 2 }).filt('lp', 9000).drive(2.8).tail(.35, .79); }],
  nearmiss: [.46, .55, p => p.nz({ f: 3600, f1: 700, q: 1.8, a: .09, k: .09, d: .5, g: 1.3, p: -.5 }).nz({ t: .03, f: 3000, f1: 520, q: 1.8, a: .1, k: .09, d: .5, g: 1.3, p: .5 }).osc({ f: 420, f1: 170, a: .08, k: .09, d: .45, g: .5, w: 'tri' }).tail(.15, .6)],
  bump: [.58, .36, p => p.osc({ f: 200, f1: 82, c: .02, k: .06, d: .3, g: 1.2 }).metal({ f: 460, k: .05, d: .28, g: .5 }).nz({ f: 1700, k: .014, d: .08, g: 1.4 }).drive(2.2).tail(.14, .58)],
  rail: [.5, 1.1, p => p.metal({ f: 890, h: .45, k: .35, d: 1.05, n: 7, g: .4, tr: [33, .35] }).nz({ f: 3600, q: 3, h: .5, k: .2, d: 1, g: 1.1, tr: [27, .5] }).nz({ ty: 'hp', f: 5200, cr: 300, h: .5, k: .2, d: 1, g: .9 }).osc({ f: 220, f1: 330, k: .1, d: .3, w: 'tri', g: .5 }).nz({ f: 2100, k: .012, d: .05, g: 1.3 }).drive(1.6).tail(.2, .68)],
  glide: [.5, 1.2, p => p.nz({ f: 350, f1: 1700, q: .9, a: .12, h: .2, k: .28, d: 1.15, g: 1.2 }).nz({ ty: 'lp', f: 900, k: .03, d: .15, g: 1.6 }).nz({ t: .07, ty: 'lp', f: 1200, k: .035, d: .15, g: 1.1 }).osc({ f: 147, f1: 294, a: .1, h: .2, k: .25, d: 1.1, w: 'tri', g: .5 }).osc({ f: 220, f1: 440, a: .12, h: .2, k: .25, d: 1.1, w: 'tri', g: .4 }).tail(.3, .74)],
  knocked: [.82, 1.5, p => p.nz({ f: 2100, k: .02, d: .08, g: 2 }).osc({ f: 300, f1: 40, c: .06, h: .08, k: .22, d: 1.2, g: 1.6 }).osc({ w: 'saw', f: 466, f1: 98, h: .35, k: .25, d: 1.3, g: .45, p: -.3 }).osc({ w: 'saw', f: 330, f1: 69, h: .35, k: .25, d: 1.3, g: .45, p: .3 }).nz({ ty: 'lp', f: 4000, f1: 200, k: .22, d: 1.2, g: 1.4 }).filt('lp', 5500).drive(2.6).tail(.35, .79)],
  horn: [.52, .62, p => { [[311, -.3], [392, .3], [156, 0]].forEach(([f, pn]) => p.osc({ w: 'sq', f: f * .96, f1: f, c: .02, a: .012, h: .36, k: .05, d: .58, g: .5, p: pn })); return p.filt('bp', 850, .8).drive(2).tail(.2, .65); }],
  core: [.72, 1.3, p => { [523, 740, 1109, 1480].forEach((f, i) => p.osc({ t: i * .03, f: f * 1.5, f1: f * .5, c: .22, k: .2, d: .9, fm: [1.41, 2.6, .2], g: .45, p: (i % 2 ? 1 : -1) * .5 })); return p.osc({ f: 210, f1: 45, c: .05, h: .06, k: .2, d: .9, g: 1.5 }).nz({ ty: 'hp', f: 2600, cr: 240, k: .15, d: .8, g: 1.4 }).nz({ f: 2200, k: .018, d: .08, g: 1.8 }).drive(2.3).tail(.38, .78); }],
};
const DUCK = { explosion: .5, meteor: .38, hit: .6, knocked: .5, null: .55, thunder: .7, final: .42, go: .65, finish_win: .3, finish_lose: .3, overdrive: .6, core: .6 };
const GAP = { coin: .045, roulette: .03, ui_move: .03, bump: .09, crumble: .25, explosion: .06, rail: .3, nearmiss: .15, warn: .2, hit: .08, land: .08, thunder: .3 };
const PRIO = { explosion: 3, meteor: 4, hit: 3, knocked: 4, go: 4, countdown: 4, final: 4, finish_win: 5, finish_lose: 5, drift1: 2, drift2: 2, drift3: 3, boost: 2, coin: 0, roulette: 0, bump: 1, crumble: 1 };
export const SFX_NAMES = Object.keys(Z);
const buildSfx = (sr, name) => { const [, d, f] = Z[name]; const p = new Pad(sr, d, hash(name)); f(p); return p.filt('hp', 42).norm(.24, .92, 170); };

// ------------------------------------------------------------------ engines
// lo/hi = firing frequency (Hz) at idle and redline. un = uneven firing pattern (timing), am = per-cylinder loudness.
const ENG = {
  kart:    { lo: 46, hi: 235, un: [0, .06, -.05, .03], am: [1, .72, .9, .66], body: [140, 420, 1150], grit: .5 },
  formula: { lo: 70, hi: 390, un: [0, .02, -.02, .015, -.01], am: [1, .9, .95, .88, .93], body: [230, 760, 2100], grit: .7 },
  bike:    { lo: 58, hi: 320, un: [0, .16], am: [1, .8], body: [190, 610, 1800], grit: .6 },
  truck:   { lo: 30, hi: 135, un: [0, .14, -.08, .1, -.02, .16, -.1, .04], am: [1, .7, .9, .6, 1, .75, .85, .65], body: [85, 260, 820], grit: .55 },
  buggy:   { lo: 40, hi: 205, un: [0, .2, 0, .2], am: [1, .6, .92, .7], body: [120, 350, 1350], grit: .65 },
  hover:   { lo: 52, hi: 190, un: [0, 0, 0], am: [1, .94, 1], body: [310, 940, 2700], grit: .3, jet: 1 },
};
for (const [a, b] of [['mauler', 'kart'], ['needle', 'formula'], ['hornet', 'bike'], ['bulwark', 'truck'], ['scarab', 'buggy'], ['phantom', 'hover']]) ENG[a] = ENG[b];
// One seamless loop of combustion: irregular pressure pulses ringing an exhaust pipe, then saturation.
function engineLoop(sr, E, base, load, seed) {
  const cyl = E.un.length, cycles = Math.max(3, Math.round(base * 1.15 / cyl)), fires = cyl * cycles, n = Math.round(fires * sr / base), per = n / fires, x = new Float32Array(n), env = new Float32Array(n), r = rng(seed);
  for (let i = 0; i < fires; i++) {
    const c = i % cyl, at = (i + E.un[c] + (r() - .5) * (load ? .035 : .07)) * per, A = E.am[c] * (1 + (r() - .5) * (load ? .22 : .5)), w = per * (load ? .16 : .24), len = Math.min(n - 1, Math.floor(per * 1.4));
    for (let j = 0; j < len; j++) { const u = j / w, v = A * u * Math.exp(1 - u) * (j < w * .3 ? 1.15 : 1), k = ((Math.floor(at) + j) % n + n) % n; x[k] += v; env[k] += A * Math.exp(-j / (per * .3)); }
  }
  let m = 0; for (let i = 0; i < n; i++) m += x[i]; m /= n;
  const nz = new Float32Array(n); for (let i = 0; i < n; i++) { x[i] -= m; nz[i] = (r() * 2 - 1) * env[i]; }
  const b1 = ring(x, sr, 'bp', E.body[0], 1.6), b2 = ring(x, sr, 'bp', E.body[1], 2.2), b3 = ring(x, sr, 'bp', E.body[2], 2.4), hiss = ring(nz, sr, 'bp', load ? 2300 : 1300, .7);
  let out = new Float32Array(n); const g = load ? 3.4 : 2;
  for (let i = 0; i < n; i++) { let v = x[i] * (load ? .42 : .55) + b1[i] * (load ? .8 : 1) + b2[i] * (load ? 1.5 : .9) + b3[i] * (load ? 2.3 : .8) + hiss[i] * E.grit * (load ? 1.5 : .7); if (E.jet) { const p = i / n * TAU; v = v * .45 + Math.sin(p * Math.round(fires * 7.02) + Math.sin(p * 5) * .8) * .24 + Math.sin(p * Math.round(fires * 10.53) + Math.sin(p * 7) * .7) * .15 + hiss[i] * .5; } out[i] = Math.tanh(v * g); }
  out = ring(out, sr, 'hp', 62, .7); out = ring(out, sr, 'lp', load ? 8500 : 3400, .7);
  let e = 0; for (let i = 0; i < n; i++) e += out[i] * out[i]; e = .22 / Math.sqrt(e / n); for (let i = 0; i < n; i++) out[i] = soft(out[i] * e, .95);
  return out;
}
const LOOPS = {
  roar: sr => seam(new Pad(sr, 1.9, 31).nz({ ty: 'lp', f: 1500, q: .8, d: 1.9, h: 2, g: 1.3, tr: [41, .45] }).nz({ ty: 'bp', f: 480, q: 1.2, d: 1.9, h: 2, g: 1.6, tr: [27, .5] }).nz({ ty: 'hp', f: 2600, d: 1.9, h: 2, g: .22 }).drive(2.4), .25),
  skid: sr => seam(new Pad(sr, 1.6, 32).nz({ f: 980, q: 9, d: 1.6, h: 2, g: 1, tr: [17, .35] }).nz({ f: 1620, q: 10, d: 1.6, h: 2, g: .8, tr: [23, .4] }).nz({ f: 2900, q: 2, d: 1.6, h: 2, g: .35 }).nz({ ty: 'lp', f: 500, d: 1.6, h: 2, g: .5 }).drive(1.5), .3),
  charge: sr => seam(new Pad(sr, 1.3, 33).osc({ w: 'saw', f: 146.8, d: 1.3, h: 2, g: .5, tr: [36.7, .8], p: -.3 }).osc({ w: 'saw', f: 220.4, d: 1.3, h: 2, g: .4, tr: [36.7, .8], p: .3 }).nz({ ty: 'hp', f: 3600, cr: 120, d: 1.3, h: 2, g: 1.2 }).filt('lp', 5000).drive(1.6), .2),
  wind: sr => { const p = new Pad(sr, 5, 34); [[420, 1.2, .23, 1], [900, 1.6, .37, .6], [2300, .8, .61, .35]].forEach(([f, q, m, g], i) => p.nz({ ty: 'bp', f, q, d: 5, h: 6, g, tr: [m, .55], p: (i - 1) * .5, wide: 1 })); return seam(p, .8); },
  // the Maw: a throat, not weather
  maw: sr => { const p = new Pad(sr, 6.6, 35); p.nz({ ty: 'lp', f: 170, q: 1.1, d: 6.6, h: 7, g: 5, tr: [.47, .4], wide: 1 }).osc({ w: 'saw', f: 41, d: 6.6, h: 7, g: .5, vib: [.31, .09], tr: [19, .8], p: -.4 }).osc({ w: 'saw', f: 57.6, d: 6.6, h: 7, g: .45, vib: [.23, .12], tr: [23.7, .8], p: .4 }).nz({ ty: 'bp', f: 310, q: 3, d: 6.6, h: 7, g: 1.7, tr: [13, .85], wide: 1 }).nz({ ty: 'bp', f: 760, q: 2, d: 6.6, h: 7, g: .55, tr: [.63, .9], wide: 1 }).nz({ ty: 'hp', f: 2200, cr: 7, d: 6.6, h: 7, g: 1, wide: 1 }); return seam(p.drive(1.7), 1); },
  heart: sr => new Pad(sr, .86, 36).osc({ f: 92, f1: 43, c: .03, h: .03, k: .06, d: .3, g: 1 }).osc({ t: .21, f: 80, f1: 40, c: .03, h: .02, k: .06, d: .3, g: .75 }).nz({ ty: 'lp', f: 400, k: .02, d: .08, g: .5 }).nz({ t: .21, ty: 'lp', f: 340, k: .02, d: .08, g: .35 }).drive(1.8),
};
const LOOP_RMS = { roar: .22, skid: .16, charge: .16, wind: .16, maw: .24, heart: .24 };

// ------------------------------------------------------------------ runtime
function impulse(ctx, secs, bright) {
  const sr = ctx.sampleRate, n = Math.floor(secs * sr), b = ctx.createBuffer(2, n, sr), r = rng(91);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c), pre = Math.floor((.012 + c * .004) * sr); let z = 0, y = 0;
    for (let i = pre; i < n; i++) { const t = (i - pre) / sr, f = bright * Math.exp(-t * 2.2 / secs) + 350, k = 1 - Math.exp(-TAU * f / sr); z += ((r() * 2 - 1) - z) * k; y += (z - y) * .02; d[i] = (z - y) * Math.exp(-t * 6.2 / secs) * Math.min(1, t * 90 + .25) / Math.sqrt(k); }
    for (let e = 0; e < 7; e++) d[pre + Math.floor((.004 + r() * .06) * sr)] += (r() < .5 ? -1 : 1) * .9 * (1 - e / 9) * 2;
    const F = Math.floor(.05 * sr); for (let i = 0; i < F; i++) d[n - 1 - i] *= i / F;
  }
  return b;
}
const BUSES = { drum: [.05, 0], bass: [.0, 0], harm: [0, 0], lead: [0, 0], perc: [0, 0], hype: [0, 0] };
const layer = x => ({ drum: .74 + .26 * smooth(0, .5, x), bass: .9 + .1 * x, harm: .8 + .2 * smooth(0, .6, x), lead: .34 + .66 * smooth(.1, .5, x), perc: smooth(.08, .55, x), hype: smooth(.5, .92, x) });

class Deck {
  constructor(A, name, kit) {
    const c = A.ctx, th = THEMES[name]; this.A = A; this.name = name; this.kit = kit; this.th = th; this.song = kit.song; this.bpm = th.bpm; this.shift = 0; this.isFinal = false;
    this.voices = new Set(); this.nodes = []; const mk = v => { const g = c.createGain(); g.gain.value = v; this.nodes.push(g); return g; };
    this.out = mk(0); this.mix = mk(th.gain); this.mix.connect(this.out); this.out.connect(A.musicIn);
    this.pump = mk(1); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.lp.Q.value = .8; this.nodes.push(this.lp); this.lp.connect(this.pump); this.pump.connect(this.mix);
    this.verb = c.createConvolver(); this.verb.buffer = kit.ir; this.nodes.push(this.verb); const vg = mk(.62); this.verb.connect(vg); vg.connect(this.mix);
    this.echo = c.createDelay(1.5); this.nodes.push(this.echo); const fb = mk(.36), dl = c.createBiquadFilter(); dl.type = 'bandpass'; dl.frequency.value = 1700; dl.Q.value = .5; this.nodes.push(dl); this.echo.connect(dl); dl.connect(fb); fb.connect(this.echo); dl.connect(this.mix); dl.connect(this.verb); this.tempo(c.currentTime);
    this.bus = {}; const L = layer(th.always ? 1 : A.intensity);
    for (const b in BUSES) { const g = mk(L[b]); g.connect(b === 'bass' || b === 'harm' ? this.lp : this.mix); this.bus[b] = g; }
    // per-track strips share one gain + optional panner and sends, so notes stay at two nodes
    this.strips = new Map();
    this.i = 0; this.e = 0; this.seq = this.song.list; this.t = 0; this.rnd = rng(5); this.dead = 0;
  }
  tempo(t) { this.step = 60 / this.bpm / 4; this.echo.delayTime.setValueAtTime(Math.min(1.4, this.step * this.th.delay), t); }
  strip(bus, o) {
    const key = bus + '|' + (o.w || 0) + '|' + (o.e || 0) + '|' + (o.p || 0); let s = this.strips.get(key); if (s) return s;
    const c = this.A.ctx; s = o.p && c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (o.p && s.pan) s.pan.value = o.p; s.connect(this.bus[bus]); this.nodes.push(s);
    // sends tap the bus-scaled signal through their own small gains
    const send = (v, d) => { const g = c.createGain(); g.gain.value = v; s.connect(g); g.connect(d); this.nodes.push(g); (this.sends || (this.sends = [])).push([bus, g, v]); };
    const L = layer(this.th.always ? 1 : this.A.intensity)[bus]; if (o.w) { send(o.w, this.verb); this.sends[this.sends.length - 1][1].gain.value = o.w * L; } if (o.e) { send(o.e, this.echo); this.sends[this.sends.length - 1][1].gain.value = o.e * L; }
    this.strips.set(key, s); return s;
  }
  intensity(x, t) { if (this.th.always) return; const L = layer(this.isFinal ? Math.max(x, .85) : x); for (const b in this.bus) this.bus[b].gain.setTargetAtTime(L[b], t, .5); for (const [b, g, v] of this.sends || []) g.gain.setTargetAtTime(v * L[b], t, .5); }
  start(t, fade) { this.t = t; this.out.gain.setValueAtTime(0, t); this.out.gain.linearRampToValueAtTime(1, t + fade); }
  // Schedule everything that starts before `until`.
  fill(until) {
    const now = this.A.ctx.currentTime, S = this.th.steps; let guard = 0;
    while (this.t < until && guard++ < 4000) {
      const bar = this.seq[this.i], barLen = this.step * S;
      if (this.e === 0 && this.t + barLen < now) { this.next(barLen); continue; } // fell behind (tab stalled): skip whole bars
      if (this.e === 0 && bar.lp) { const f = this.lp.frequency; f.cancelScheduledValues(this.t); f.setValueAtTime(bar.lp[0], this.t); if (bar.lp[2]) f.exponentialRampToValueAtTime(bar.lp[1], this.t + barLen * bar.lp[2] * .98); }
      while (this.e < bar.ev.length) {
        const ev = bar.ev[this.e], sw = this.th.swing && ev.st % 2 ? this.th.swing * this.step : 0, at = this.t + ev.st * this.step + sw;
        if (at >= until) return;
        this.e++; if (at > now - .02) this.note(ev, Math.max(at, now));
      }
      if (this.t + barLen > until) return;
      this.next(barLen);
    }
  }
  next(barLen) { this.t += barLen; this.e = 0; if (++this.i >= this.seq.length) { if (this.seq === this.song.sting) { this.seq = this.song.list; this.i = this.song.final; } else this.i = this.song.loop; } }
  note(ev, t) {
    const A = this.A, c = A.ctx, z = this.kit.zone(ev.inst, ev.m + (ev.dr ? 0 : this.shift)); if (!z) return;
    let live = 0; for (const v of this.voices) if (v.t0 <= t && v.t1 > t) live++;
    if (live >= A.maxVoices && (ev.bus === 'hype' || ev.bus === 'perc' || live > A.maxVoices + 8)) return;
    const s = c.createBufferSource(), g = c.createGain(), v = ev.v * (1 + (this.rnd() - .5) * .1); s.buffer = z.buf;
    const rate = ev.dr ? 1 + (this.rnd() - .5) * .012 : Math.pow(2, (ev.m + this.shift - z.m) / 12); s.playbackRate.value = rate;
    let end = t + z.buf.duration / rate; g.gain.setValueAtTime(v, t);
    if (!ev.dr) { const off = t + ev.len * this.step * (ev.len > 1 ? .96 : .88), rel = ev.len >= 8 ? .09 : .035; if (off < end) { g.gain.setTargetAtTime(0, off, rel); end = Math.min(end, off + rel * 7); } }
    s.connect(g); g.connect(this.strip(ev.bus, ev.o)); s.start(t); s.stop(end);
    const vo = { s, g, t0: t, t1: end }; this.voices.add(vo); s.onended = () => { s.disconnect(); g.disconnect(); this.voices.delete(vo); };
    if (ev.o.pump) { const p = this.pump.gain, k = 1 - .5 * ev.o.pump * Math.min(1, ev.v * 1.4); p.setTargetAtTime(k, t, .006); p.setTargetAtTime(1, t + .045, .075); }
  }
  cut(t) { for (const v of this.voices) { if (v.t0 > t) { try { v.s.stop(0); } catch { /* already stopped */ } v.s.disconnect(); v.g.disconnect(); this.voices.delete(v); } else if (v.t1 > t) { v.g.gain.setTargetAtTime(0, t, .04); try { v.s.stop(t + .3); } catch { /* ended */ } } } this.pump.gain.cancelScheduledValues(t); this.pump.gain.setTargetAtTime(1, t, .02); }
  final() {
    if (this.isFinal || this.th.always) return; const t = this.A.ctx.currentTime + .05; this.isFinal = true; this.cut(t);
    this.bpm = this.th.bpm * 1.1; this.shift = 2; this.tempo(t); if (this.song.sting.length) { this.seq = this.song.sting; this.i = 0; } this.e = 0; this.t = t + .06;
    this.lp.frequency.cancelScheduledValues(t); this.lp.frequency.setValueAtTime(18000, t); this.intensity(this.A.intensity, t);
  }
  stop(fade) { const t = this.A.ctx.currentTime, g = this.out.gain; const v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(0, t + fade); this.dead = t + fade + .05; }
  free() { for (const v of this.voices) { v.s.onended = null; try { v.s.stop(0); } catch { /* ended */ } v.s.disconnect(); v.g.disconnect(); } this.voices.clear(); for (const n of this.nodes) n.disconnect(); this.nodes.length = 0; }
}

class EngineVoice {
  constructor(A, kind) {
    const c = A.ctx; this.A = A; this.kind = kind; this.E = ENG[kind]; this.seen = c.currentTime; this.next = 0; this.gear = 0; this.shiftT = 0; this.vol = 0; this.thr = 0; this.nodes = []; this.layers = {};
    const g = v => { const n = c.createGain(); n.gain.value = v; this.nodes.push(n); return n; };
    this.out = g(0); this.pan = c.createStereoPanner ? c.createStereoPanner() : g(1); this.nodes.push(this.pan); this.out.connect(this.pan); this.pan.connect(A.engIn);
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 900; this.lp.Q.value = 1.1; this.nodes.push(this.lp); this.lp.connect(this.out);
    const L = A.engineLoops(kind); this.src = [];
    this.g0 = g(1); this.g1 = g(0);
    for (const [b, n] of [[L[0], this.g0], [L[1], this.g1]]) { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(n); n.connect(this.lp); s.start(0, Math.random() * b.duration * .9); this.src.push(s); }
    this.b0 = L.base0; this.b1 = L.base1; this.dead = 0; this.phase = Math.random() * 9;
  }
  layer(name, on, tau, rate) {
    let l = this.layers[name]; const c = this.A.ctx, t = c.currentTime;
    if (!l) { if (on < .004 || !this.A._ready('loop', name)) return; const b = this.A.loopBuf(name); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(this.out); s.start(0, Math.random() * b.duration * .9); l = this.layers[name] = { s, g, off: 0 }; }
    l.g.gain.setTargetAtTime(on, t, tau); if (rate) l.s.playbackRate.setTargetAtTime(rate, t, .06);
    if (on < .004) { if (!l.off) l.off = t; else if (t - l.off > .8) { l.s.stop(); l.s.disconnect(); l.g.disconnect(); delete this.layers[name]; } } else l.off = 0;
  }
  set(p) {
    const c = this.A.ctx, t = c.currentTime; this.seen = t; if (t < this.next) return; this.next = t + .028;
    const sp = clamp(num(p.speed), 0, 1.5), th = clamp(typeof p.throttle === 'boolean' ? +p.throttle : num(p.throttle, 1)), bo = clamp(num(p.boost)), dr = clamp(num(p.drift), 0, 3), vol = clamp(num(p.vol, 1), 0, 1.5), E = this.E; this.vol = vol;
    // six close ratios with a little hysteresis; each upshift cuts the torque and lets the revs fall
    const G = [.13, .28, .45, .63, .82]; let g = this.gear; const g0 = g; while (g < 5 && sp > G[g] + .012) g++; while (g > 0 && sp < G[g - 1] - .03) g--;
    if (g !== g0) { this.gear = g; if (!E.jet) { this.shiftT = t + (g > g0 ? .085 : .05); if (g > g0 && vol > .55 && th > .3) this.A.pop(vol, num(p.pan)); } }
    const a = g ? G[g - 1] : 0, b = g < 5 ? G[g] : 1.05, fr = clamp((sp - a) / (b - a), 0, 1.35), shifting = t < this.shiftT;
    let rpm = E.jet ? .12 + sp * .8 : g === 0 ? .08 + fr * .8 : .46 + g * .032 + fr * (.44 - g * .012);
    if (g === 0) rpm = Math.max(rpm, .06 + th * .5 * (1 - fr)); // revving on the line
    rpm += bo * .13 + dr * .015; if (shifting) rpm -= .05; rpm += Math.sin(t * 11 + this.phase) * .004 + Math.sin(t * 27) * .003 * th;
    const f = E.lo * Math.pow(E.hi / E.lo, clamp(rpm, .02, 1.16)), load = shifting ? .12 : clamp(th * .85 + bo * .5), tau = shifting ? .02 : .045;
    this.src[0].playbackRate.setTargetAtTime(f / this.b0, t, tau); this.src[1].playbackRate.setTargetAtTime(f / this.b1, t, tau);
    const mix = clamp(load * .75 + rpm * .35 - .1); this.g0.gain.setTargetAtTime(Math.sqrt(1 - mix) * .95, t, .04); this.g1.gain.setTargetAtTime(Math.sqrt(mix) * .8, t, shifting ? .015 : .04);
    this.lp.frequency.setTargetAtTime(650 + 1900 * rpm + 5200 * load * (.35 + rpm * .65) + bo * 2600, t, .05);
    this.out.gain.setTargetAtTime(vol * (.52 + .3 * load + .12 * rpm + bo * .12), t, .05);
    if (this.pan.pan) this.pan.pan.setTargetAtTime(clamp(num(p.pan), -1, 1), t, .05);
    this.layer('roar', bo > .02 ? bo * .55 : 0, bo > .02 ? .03 : .14, .8 + bo * .35 + sp * .15);
    this.layer('skid', dr > 0 ? .13 + dr * .025 : 0, .05, .86 + sp * .16 + dr * .05);
    this.layer('charge', dr > .3 ? .05 + dr * .07 : 0, .08, Math.pow(2, [0, 0, 5, 12][Math.round(dr)] / 12));
  }
  stop(t = this.A.ctx.currentTime) { if (this.dead) return; this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0, t, .06); this.dead = t + .45; }
  free() { for (const s of this.src) { try { s.stop(); } catch { /* ended */ } s.disconnect(); } for (const k in this.layers) { const l = this.layers[k]; try { l.s.stop(); } catch { /* ended */ } l.s.disconnect(); l.g.disconnect(); } for (const n of this.nodes) n.disconnect(); }
}

export class GameAudio {
  constructor() {
    this.ctx = null; this.vol = { master: .9, music: .75, sfx: .9 }; this.want = null; this.intensity = .5; this.deck = null; this.old = []; this.engines = new Map(); this.dying = []; this.kits = new Map(); this.sfxBuf = {}; this.loops = {}; this.engBuf = {}; this.live = []; this.last = {}; this.beds = {}; this.kitRate = 1; this.coinN = 0; this.token = 0; this.asap = []; this.warming = false; this.sync = false; this._sr = 44100;
    const nav = typeof navigator !== 'undefined' ? navigator : {}; this.lite = (nav.maxTouchPoints > 1 && /Android|iPhone|iPad|Mobile/i.test(nav.userAgent || '')) || (nav.hardwareConcurrency || 8) <= 2;
    this.maxVoices = this.lite ? 26 : 44; this.maxSfx = this.lite ? 10 : 18;
  }
  // Call from a user gesture. Cheap to call again; also revives a context the browser suspended.
  async unlock() {
    if (!this.ctx) {
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext); if (!AC) return false;
      try { this._attach(new AC({ latencyHint: 'interactive' })); } catch { this.ctx = null; return false; }
      const s = this.ctx.createBufferSource(); s.buffer = this.ctx.createBuffer(1, 64, this.ctx.sampleRate); s.connect(this.ctx.destination); s.start();
      this.timer = setInterval(() => this._tick(), 50);
      this.onVis = () => { if (document.hidden) this.ctx.suspend(); else this.ctx.resume(); }; document.addEventListener('visibilitychange', this.onVis);
      this._warm();
      if (this.want) { const w = this.want; this.want = null; this.music(w); }
    }
    if (this.ctx.state !== 'running') await Promise.race([this.ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 400))]);
    return this.ctx.state === 'running';
  }
  // Build the fixed graph on any BaseAudioContext (the tests pass an OfflineAudioContext).
  _attach(ctx) {
    this.ctx = ctx; this._sr = Math.min(48000, ctx.sampleRate); const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
    this.master = g(this.vol.master); this.comp = ctx.createDynamicsCompressor(); const c = this.comp; c.threshold.value = -15; c.knee.value = 12; c.ratio.value = 3.2; c.attack.value = .006; c.release.value = .16;
    // transparent below about -5 dBFS, then a curve that cannot exceed -1.2 dBFS
    const pre = g(.4), clip = ctx.createWaveShaper(), N = 4097, cv = new Float32Array(N); for (let i = 0; i < N; i++) cv[i] = soft((i / (N - 1) * 2 - 1) * 2.5, .87); clip.curve = cv; clip.oversample = 'none';
    this.mixIn = g(.62); this.mixIn.connect(c); c.connect(pre); pre.connect(clip); clip.connect(this.master); this.master.connect(ctx.destination);
    this.musicVol = g(this.vol.music); this.musicIn = g(1); const lo = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 150; lo.gain.value = -3; hi.type = 'highshelf'; hi.frequency.value = 2600; hi.gain.value = 5; this.musicIn.connect(lo); lo.connect(hi); hi.connect(this.musicVol); this.musicVol.connect(this.mixIn);
    this.sfxVol = g(this.vol.sfx); this.sfxVol.connect(this.mixIn); this.sfxIn = g(1.5); this.sfxIn.connect(this.sfxVol);
    this.engIn = g(.55); this.engEq = ctx.createBiquadFilter(); this.engEq.type = 'peaking'; this.engEq.frequency.value = 2600; this.engEq.Q.value = .7; this.engEq.gain.value = -1; this.engIn.connect(this.engEq); this.engEq.connect(this.sfxVol);
    this.bedIn = g(1); this.bedIn.connect(this.sfxVol);
  }
  setVolumes(v = {}) {
    for (const k of ['master', 'music', 'sfx']) if (v[k] !== undefined) this.vol[k] = clamp(num(v[k], this.vol[k])); if (!this.ctx) return;
    const t = this.ctx.currentTime; this.master.gain.setTargetAtTime(this.vol.master, t, .03); this.musicVol.gain.setTargetAtTime(this.vol.music, t, .03); this.sfxVol.gain.setTargetAtTime(this.vol.sfx, t, .03);
  }
  // Slice long synthesis work so frames keep coming.
  async _breathe() { if (this.sync) return; const n = performance.now(); if (n - (this._sl || 0) > 7) { await new Promise(r => setTimeout(r, 0)); this._sl = performance.now(); } }
  // Until a buffer exists the caller skips it and asks for it next, instead of stalling the frame.
  _ready(kind, k) {
    if (this.sync || (kind === 'sfx' ? this.sfxBuf[k] : kind === 'loop' ? this.loops[k] : this._eng(k))) return true;
    if (!this.asap.some(q => q[0] === kind && q[1] === k)) this.asap.push([kind, k]); if (!this.warming) this._warm(); return false;
  }
  _make([kind, k]) { if (kind === 'sfx') this._sfx(k); else if (kind === 'loop') this.loopBuf(k); else this.engineLoops(k); }
  async _warm() {
    if (this.warming) return; this.warming = true;
    const first = ['ui_move', 'ui_ok', 'ui_back', 'countdown', 'go', 'boost', 'hit']; const todo = [...[...first, ...SFX_NAMES].map(n => ['sfx', n]), ...Object.keys(LOOPS).map(n => ['loop', n]), ...['kart', 'formula', 'bike', 'truck', 'buggy', 'hover'].map(n => ['eng', n])];
    while (this.ctx && (this.asap.length || todo.length)) { this._make(this.asap.shift() || todo.shift()); await this._breathe(); }
    this.warming = false;
  }
  // Optional: have a theme rendered before it is needed. Resolves when ready.
  preload(name) { return this.ctx && THEMES[name] ? this._kit(name) : Promise.resolve(); }
  _kit(name) {
    let k = this.kits.get(name); if (k) { this.kits.delete(name); this.kits.set(name, k); return k; }
    k = this._render(name); this.kits.set(name, k);
    for (const old of [...this.kits.keys()]) { if (this.kits.size <= (this.lite ? 2 : 4)) break; if (old !== name && (!this.deck || this.deck.name !== old)) this.kits.delete(old); }
    return k;
  }
  async _render(name) {
    const th = THEMES[name], song = compile(th), sr = this._sr, ctx = this.ctx, need = {}; const zones = {};
    const note = ev => { (need[ev.inst] || (need[ev.inst] = new Set())).add(ev.dr ? 0 : ev.m); }; for (const b of [...song.list, ...song.sting]) b.ev.forEach(note);
    for (const inst in need) {
      const def = th.ins[inst], Zs = zones[inst] = [];
      if (!def) { const p = inst === 'riser' ? riser(sr, 60 / th.bpm / 4 * th.steps * 2) : D[inst](sr); Zs.push({ m: 0, buf: p.norm(inst === 'riser' ? .2 : .3, .95).buf(ctx) }); await this._breathe(); continue; }
      const ms = [...need[inst]].sort((a, b) => a - b); let i = 0; const span = this.lite ? 5 : 4;
      while (i < ms.length) { const lo = ms[i]; let j = i; while (j + 1 < ms.length && ms[j + 1] - lo <= span) j++; const m = Math.round((lo + ms[j]) / 2); const [kind, p] = def, r = p.half ? Math.max(22050, sr / 2) : sr; Zs.push({ m, buf: VOICES[kind](r, p, m).buf(ctx) }); i = j + 1; await this._breathe(); }
    }
    return { song, ir: impulse(ctx, th.ir[0] * (this.lite ? .6 : 1), th.ir[1]), zone(inst, m) { const a = zones[inst]; if (!a) return null; let b = a[0]; for (const z of a) if (Math.abs(z.m - m) < Math.abs(b.m - m)) b = z; return b; }, zones };
  }
  music(name, o = {}) {
    if (name !== null && !THEMES[name]) name = null; if (!this.ctx) { this.want = name; return; }
    if (name === this.want && name && !(this.deck && this.deck.isFinal)) return; this.want = name; const tk = ++this.token, fade = num(o.fade, 1.1);
    const out = () => { if (this.deck) { this.deck.stop(fade); this.old.push(this.deck); this.deck = null; } };
    if (!name) { out(); return; }
    return this._kit(name).then(kit => { if (tk !== this.token) return; out(); const d = this.deck = new Deck(this, name, kit); d.start(this.ctx.currentTime + .08, this.old.length ? fade : .25); this._tick(); }).catch(e => { console.warn('audio: theme failed', name, e); });
  }
  setIntensity(x) { x = clamp(num(x)); const same = Math.abs(x - this.intensity) < .015; if (same) return; this.intensity = x; if (this.ctx && this.deck) this.deck.intensity(x, this.ctx.currentTime); }
  finalLap() { if (this.ctx && this.deck) { this.deck.final(); this._tick(); } }
  _tick() {
    const c = this.ctx; if (!c) return; const now = c.currentTime;
    if (this.deck) this.deck.fill(now + .55);
    for (let i = this.old.length - 1; i >= 0; i--) { const d = this.old[i]; if (now > d.dead) { d.free(); this.old.splice(i, 1); } else d.fill(Math.min(d.dead, now + .3)); }
    for (const [id, v] of this.engines) if (now - v.seen > .4) { v.stop(); this.engines.delete(id); this.dying.push(v); }
    for (let i = this.dying.length - 1; i >= 0; i--) if (now > this.dying[i].dead) { this.dying[i].free(); this.dying.splice(i, 1); }
    for (const k in this.beds) { const b = this.beds[k]; if (b.off && now - b.off > 1.5) { b.s.stop(); b.s.disconnect(); b.f.disconnect(); b.g.disconnect(); delete this.beds[k]; } }
  }
  // ---- buffers
  _sfx(n) { return this.sfxBuf[n] || (this.sfxBuf[n] = buildSfx(this._sr, n).buf(this.ctx)); }
  loopBuf(n) { if (this.loops[n]) return this.loops[n]; const p = LOOPS[n](this._sr); let e = 0; for (let i = 0; i < p.n; i++) e += p.L[i] ** 2 + p.R[i] ** 2; const g = LOOP_RMS[n] / Math.sqrt(e / 2 / p.n); p.each(v => soft(v * g, .95)); return (this.loops[n] = p.buf(this.ctx)); }
  _eng(k) { for (const q in this.engBuf) if (ENG[q] === ENG[k]) return this.engBuf[q]; return null; }
  engineLoops(kind) {
    const k = ENG[kind] ? kind : 'kart', E = ENG[k], got = this._eng(k); if (got) return got;
    const mk = a => { const b = this.ctx.createBuffer(1, a.length, this._sr); b.getChannelData(0).set(a); return b; }, b0 = E.lo * 1.7, b1 = E.hi * .62; const L = [mk(engineLoop(this._sr, E, b0, 0, 3)), mk(engineLoop(this._sr, E, b1, 1, 4))]; L.base0 = b0; L.base1 = b1; return (this.engBuf[k] = L);
  }
  // ---- engines
  engine(id, p = {}) {
    if (!this.ctx) return; const kind = ENG[p.kind] ? p.kind : 'kart'; let v = this.engines.get(id);
    if (v && v.kind !== kind) { v.stop(); this.dying.push(v); this.engines.delete(id); v = null; }
    if (!v) {
      if (num(p.vol, 1) < .01 || !this._ready('eng', kind)) return;
      if (this.engines.size >= (this.lite ? 3 : 5)) { let q = null; for (const [i, w] of this.engines) if (!q || w.vol < q[1].vol) q = [i, w]; if (q[1].vol >= num(p.vol, 1)) return; q[1].stop(); this.dying.push(q[1]); this.engines.delete(q[0]); }
      v = new EngineVoice(this, kind); this.engines.set(id, v);
    }
    v.set(p);
  }
  stopEngines() { for (const v of this.engines.values()) { v.stop(); this.dying.push(v); } this.engines.clear(); }
  // exhaust crack on an upshift
  pop(vol, pan) { if (!this.sfxBuf._pop) this.sfxBuf._pop = new Pad(this._sr, .2, 77).nz({ f: 900, q: .8, k: .018, d: .12, g: 1.6 }).osc({ f: 210, f1: 70, c: .015, k: .03, d: .16 }).nz({ t: .045, f: 1300, k: .012, d: .06, g: .8 }).drive(2.6).tail(.12, .5).norm(.22, .9).buf(this.ctx); this._shot(this.sfxBuf._pop, .2 * vol, pan, .92 + Math.random() * .16, 0, '_pop'); }
  // ---- one-shots
  play(name, o = {}) {
    if (!this.ctx) return; name = String(name); if (!Z[name]) return; const t = this.ctx.currentTime, vol = clamp(num(o.vol, 1), 0, 2); if (vol < .01) return;
    const prev = this.last[name] ?? -9; if (t - prev < (GAP[name] || .02)) return;
    if (!this._ready('sfx', name)) { if (!o.late) setTimeout(() => this.play(name, { ...o, late: 1 }), 60); return; }
    this.last[name] = t;
    let rate = clamp(num(o.rate, 1), .25, 4);
    if (name === 'coin' && o.rate === undefined) { this.coinN = t - prev < .9 ? Math.min(9, this.coinN + 1) : 0; rate = Math.pow(2, [0, 2, 3, 5, 7, 9, 10, 12, 14, 15][this.coinN] / 12); }
    else if (o.rate === undefined && /^(hit|bump|land|hop|explosion|throw|crumble|thunder|splash|spin)$/.test(name)) rate = .95 + Math.random() * .1;
    this._shot(this._sfx(name), Z[name][0] * vol, num(o.pan), rate, PRIO[name] ?? 1, name);
    const d = DUCK[name]; if (d && vol > .35) this.duck(1 - (1 - d) * Math.min(1, vol), name.startsWith('finish') ? 2.2 : .25);
  }
  duck(to, hold) { const g = this.musicIn.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, .012); g.setTargetAtTime(1, t + hold, .28); }
  _shot(buf, vol, pan, rate, pr, name) {
    const c = this.ctx, t = c.currentTime; if (this.live.length >= this.maxSfx) { let k = 0; for (let i = 1; i < this.live.length; i++) if (this.live[i].pr < this.live[k].pr) k = i; const v = this.live[k]; if (v.pr > pr) return; this.live.splice(k, 1); v.g.gain.setTargetAtTime(0, t, .015); try { v.s.stop(t + .09); } catch { /* ended */ } }
    const s = c.createBufferSource(), g = c.createGain(); let p = null; s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); if (pan && c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(this.sfxIn); } else g.connect(this.sfxIn);
    s.start(t); const v = { s, g, pr, name }; this.live.push(v); s.onended = () => { s.disconnect(); g.disconnect(); if (p) p.disconnect(); const i = this.live.indexOf(v); if (i >= 0) this.live.splice(i, 1); };
  }
  // ---- beds
  _bed(name, gain, cut, rate) {
    const c = this.ctx, t = c.currentTime; let b = this.beds[name];
    if (!b) { if (gain < .003 || !this._ready('loop', name)) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.loopBuf(name); s.loop = true; f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.bedIn); s.start(); b = this.beds[name] = { s, f, g, off: 0, v: -1, n: 0 }; }
    if (t < b.n && gain > 0) return; b.n = t + .05; if (Math.abs(gain - b.v) < .002 && !(gain < .003 && !b.off)) return; b.v = gain;
    b.g.gain.setTargetAtTime(gain, t, .15); b.f.frequency.setTargetAtTime(cut, t, .15); b.s.playbackRate.setTargetAtTime(rate, t, .3); b.off = gain < .003 ? b.off || t : 0;
  }
  maw(x) { if (!this.ctx) return; x = clamp(num(x)); this._bed('maw', x * (.22 + .45 * x), 130 + 4200 * x * x, .84 + x * .26); const h = smooth(.35, .9, x); this._bed('heart', h * .62, 600, .92 + h * .42); }
  wind(x) { if (!this.ctx) return; x = clamp(num(x)); this._bed('wind', x * x * .42, 500 + 6500 * x, .75 + x * .55); }
  // Live counts, for tests and debug overlays.
  stats() { return { state: this.ctx ? this.ctx.state : 'none', theme: this.want, voices: this.deck ? this.deck.voices.size : 0, strips: this.deck ? this.deck.nodes.length : 0, decks: (this.deck ? 1 : 0) + this.old.length, sfx: this.live.length, engines: this.engines.size, dying: this.dying.length, beds: Object.keys(this.beds).length }; }
  dispose() { if (!this.ctx) return; clearInterval(this.timer); document.removeEventListener('visibilitychange', this.onVis); this.ctx.close(); this.ctx = null; }
}
export default GameAudio;
export const _test = { Deck, EngineVoice, compile, VOICES };
