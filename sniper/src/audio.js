// WebAudio mixer. Sounds are synthesised in fx-synth.js; nothing here needs a context until resume().
import { synth, bed, impulse, variants, NAMES } from './fx-synth.js';
import { NIGHT } from './map.js';
const AIR = NIGHT ? 'rain' : 'crickets';
const SR = 44100;
// gain, distance at which it is at full level, reverb send, rolloff, voice cap, pitch spread, bus duck
const DEF = { g: 0.6, ref: 3, send: 0.12, roll: 1.1, cap: 4, spread: 0.05 }, MIX = {
  rifle: { g: 0.62, ref: 9, send: 0.34, roll: 0.9, cap: 5, spread: 0.035 }, pistol: { g: 0.55, ref: 8, send: 0.32, roll: 0.95, cap: 4, spread: 0.035 }, enemyRifle: { g: 0.95, ref: 9, send: 0.42, roll: 0.9, cap: 8, spread: 0.06 }, explosion: { g: 1.15, ref: 14, send: 0.5, roll: 0.75, cap: 3, spread: 0.08 },
  sniper: { g: 0.85, ref: 14, send: 0.6, roll: 0.8, cap: 3, spread: 0.02 }, shotgun: { g: 0.8, ref: 10, send: 0.45, roll: 0.9, cap: 3, spread: 0.03 }, launcher: { g: 0.85, ref: 10, send: 0.4, cap: 2 }, boltPull: { g: 0.55, send: 0.06 }, pump: { g: 0.62, send: 0.08 },
  incoming: { g: 0.75, ref: 12, send: 0.2, roll: 0.7, cap: 4, spread: 0.08 }, flyby: { g: 0.7, ref: 60, send: 0.3, roll: 0.6, cap: 1 }, droneHit: { g: 0.7, ref: 6, cap: 4, send: 0.15, spread: 0.1 }, droneFall: { g: 0.6, ref: 7, cap: 3, send: 0.15 }, beep: { g: 0.4, ref: 5, roll: 0.9, send: 0.05, spread: 0 }, collapse: { g: 0.9, send: 0.1, cap: 1 }, breath: { g: 0.5, send: 0, cap: 1 },
  dryfire: { g: 0.45, send: 0.04 }, reloadOut: { g: 0.5, send: 0.05 }, reloadIn: { g: 0.55, send: 0.05 }, bolt: { g: 0.55, send: 0.06 }, switch: { g: 0.42, send: 0.03 }, impactConcrete: { g: 0.5, ref: 3.2, cap: 6, spread: 0.12 }, impactMetal: { g: 0.5, ref: 3.6, cap: 6, spread: 0.14, send: 0.2 }, impactWood: { g: 0.5, cap: 5, spread: 0.12 }, impactDirt: { g: 0.45, cap: 5, spread: 0.14 }, impactWater: { g: 0.45, cap: 5, spread: 0.14 }, impactGlass: { g: 0.4, cap: 5, spread: 0.1 },
  hitmarker: { g: 0.42, send: 0, spread: 0.02 }, headshot: { g: 0.46, send: 0.05, spread: 0.01 }, kill: { g: 0.45, send: 0.05, spread: 0 }, footstep: { g: 0.24, ref: 2.2, roll: 1.5, send: 0.05, cap: 6, spread: 0.09 }, jump: { g: 0.3 }, land: { g: 0.5 }, slide: { g: 0.45 }, grenadeThrow: { g: 0.45 }, grenadeBounce: { g: 0.5, spread: 0.08 }, shell: { g: 0.16, ref: 1.2, roll: 1.8, cap: 4, spread: 0.08 },
  hurt: { g: 0.6, send: 0, cap: 2 }, heartbeat: { g: 0.7, send: 0, spread: 0.01, cap: 2 }, waveStart: { g: 0.55, send: 0.2, spread: 0 }, waveClear: { g: 0.42, send: 0.3, spread: 0 }, gameOver: { g: 0.6, send: 0.3, spread: 0 }, pickup: { g: 0.5 }, uiClick: { g: 0.4, send: 0 }, whizz: { g: 0.62, ref: 2.5, cap: 3, spread: 0.12 }, distant: { g: 0.2, send: 0.5, cap: 2, spread: 0.1 }
};
for (const k in MIX) MIX[k] = { ...DEF, ...MIX[k] };
const HRTF = new Set(['incoming', 'enemyRifle', 'footstep', 'whizz', 'grenadeBounce', 'explosion']);
const cache = new Map(), buffers = new Map();
function samples(name, i) { const k = name + i; let s = cache.get(k); if (!s) cache.set(k, s = synth(name, i, SR)); return s; }
function toBuffer(ac, key, chans) { let b = buffers.get(key); if (!b) { b = ac.createBuffer(chans.length, chans[0].length, SR); chans.forEach((c, i) => b.copyToChannel(c, i)); buffers.set(key, b); } return b; }
// sfx/ui/ambience -> duck -> master -> compressor -> limiter -> soft clip. Also used by the offline test.
function graph(ac, small) {
  const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, comp = (t, k, r, a, rel) => { const c = ac.createDynamicsCompressor(); c.threshold.value = t; c.knee.value = k; c.ratio.value = r; c.attack.value = a; c.release.value = rel; return c; };
  const clip = ac.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.72 ? a : 0.72 + 0.25 * Math.tanh((a - 0.72) / 0.25)); } clip.curve = curve; clip.connect(ac.destination);
  const trim = G(0.98, clip), lim = comp(-7, 2, 20, 0.001, 0.09); lim.connect(trim); const glue = comp(-20, 14, 3, 0.006, 0.2); glue.connect(lim); const master = G(0.7, glue), muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 20000; muffle.Q.value = 0.3; muffle.connect(master);
  const sfx = G(1, muffle), amb = G(1, muffle), ui = G(1, master), rev = ac.createConvolver(); rev.normalize = false;
  // The echo must be built at the device's own rate (48 kHz on most phones): a convolver refuses any other. Without it the game still plays, only drier.
  try { let ir = impulse(ac.sampleRate); if (small) ir = ir.map(c => { const n = (0.9 * ac.sampleRate) | 0, x = c.slice(0, n); for (let i = n >> 1; i < n; i++) x[i] *= 2 - 2 * i / n; return x; }); const b = ac.createBuffer(ir.length, ir[0].length, ac.sampleRate); ir.forEach((c, i) => b.copyToChannel(c, i)); rev.buffer = b; } catch (e) { console.warn('Echo is off', e); }
  const wet = G(0.55, sfx); rev.connect(wet); return { master, muffle, sfx, amb, ui, rev, G };
}
export async function createAudio(ctx) {
  const small = !!ctx.touch, VOICES = small ? 20 : 36, BEDS = [['battle', NIGHT ? 0.34 : 0.42], [AIR, NIGHT ? 0.3 : 0.05], ['wind', 0.34], ['generator', 0.055]]; // a phone gets fewer voices and a shorter echo, so that its sound never starves
  let ac = null, bus = null, vol = 0.7, dead = false, paused = false, pauseT = 0, voices = [], last = {}, lastV = {}, rumble = 9, listener = false, ringT = 0, dullT = 0, seen = -1, stuck = 0, retry = 0;
  // Synthesise in the background after load, a few milliseconds at a time; anything needed earlier is made on demand.
  const queue = []; for (let v = 0; v < 8; v++) for (const n of NAMES) if (v < variants(n)) queue.push([n, v]);
  queue.sort((a, b) => a[1] - b[1]); const beds = {}; const idle = globalThis.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 400 }) : f => setTimeout(f, 30);
  // the constant background comes first: without it every pause in the shooting is silence
  const work = () => { const t = performance.now(); for (const [k] of BEDS) if (!beds[k]) { beds[k] = bed(k, SR); startBeds(); idle(work); return; } while (queue.length && performance.now() - t < 7) { const [n, v] = queue.shift(); samples(n, v); if (ac) toBuffer(ac, n + v, [samples(n, v)]); } if (queue.length) idle(work); else for (const k of ['rotor', 'heli', 'fire']) if (!beds[k]) { beds[k] = bed(k, SR); idle(work); return; } };
  idle(work);
  const bedsOn = new Set(); function startBeds() { if (!ac || !bus) return; for (const [k, g] of BEDS) { if (bedsOn.has(k) || !beds[k]) continue; bedsOn.add(k); const s = ac.createBufferSource(); s.buffer = toBuffer(ac, '_' + k, beds[k]); s.loop = true; const n = bus.G(0, bus.amb); n.gain.setTargetAtTime(g, ac.currentTime, 0.6); s.connect(n); s.start(0, Math.random() * 3); } }
  let fails = 0;
  function resume() {
    if (dead) return; try { if (!ac) { const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) { dead = true; return; } ac = new C({ latencyHint: small ? 'balanced' : 'interactive' }); bus = graph(ac, small); /* a slightly larger buffer rides out a busy moment on a phone */ bus.master.gain.value = vol; startBeds(); } if (ac.state !== 'running') ac.resume()?.catch?.(() => {}); } catch (e) { console.warn('Sound could not start', e); ac?.close?.()?.catch?.(() => {}); ac = bus = null; buffers.clear(); bedsOn.clear(); listener = false; if (++fails > 3) dead = true; } // the next tap tries again
  }
  const lp = [0, 0, 0]; let cx = 0, cy = 0, cz = 0;
  function play(name, o) {
    if (!ac || dead || paused && name !== 'uiClick') return; const cnt = variants(name); if (!cnt) return; try {
      const m = MIX[name] || DEF, now = ac.currentTime, key = name; if (now - (last[key] ?? -1) < 0.012) return; let vol1 = o?.volume ?? 1; const pos = o?.position, pitch = (o?.pitch ?? 1) * (1 + (Math.random() * 2 - 1) * m.spread); let d = 0, cut = 20000, delay = 0;
      if (pos) { lp[0] = pos.x - cx; lp[1] = pos.y - cy; lp[2] = pos.z - cz; d = Math.hypot(lp[0], lp[1], lp[2]); if (m.g * vol1 * Math.pow(m.ref / Math.max(m.ref, d), m.roll) < 0.004) return; cut = 20000 / (1 + Math.pow(d / 42, 1.35)); delay = d > 12 ? Math.min(0.25, d / 343) : 0; // air absorption and travel time
        if (d > 3 && ctx.physics && !ctx.physics.lineOfSight(ctx.camera.position, pos)) { cut = Math.min(cut, name === 'explosion' ? 2600 : 3800); vol1 *= 0.75; } }
      last[key] = now; voices = voices.filter(v => v.end > now); const same = voices.filter(v => v.name === name); if (same.length >= m.cap) kill(same[0], now); if (voices.length >= VOICES) { let w = voices[0]; for (const v of voices) if (v.level < w.level) w = v; if (w.level > m.g * vol1) return; kill(w, now); }
      let i = (Math.random() * cnt) | 0; if (cnt > 1 && i === lastV[name]) i = (i + 1) % cnt; lastV[name] = i;
      const s = ac.createBufferSource(); s.buffer = toBuffer(ac, name + i, [samples(name, i)]); s.playbackRate.value = pitch; const g = bus.G(m.g * vol1); let end = s; const out = name === 'uiClick' ? bus.ui : bus.sfx;
      if (cut < 18000) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.4; s.connect(f); end = f; } end.connect(g);
      if (pos && d > 0.4) { const p = ac.createPanner(); p.panningModel = !small && HRTF.has(name) && d < 60 ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = m.ref; p.rolloffFactor = m.roll; p.maxDistance = 400; if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z); g.connect(p); p.connect(out); } else g.connect(out);
      if (m.send) { const k = bus.G(m.send * Math.pow(m.ref / Math.max(m.ref, d), m.roll * 0.55), bus.rev); g.connect(k); } // echo falls off more slowly than the direct sound
      s.start(now + delay); const v = { name, s, g, level: m.g * vol1 * Math.min(1, m.ref / Math.max(d, 0.1)), end: now + delay + s.buffer.duration / pitch }; voices.push(v); s.onended = () => g.disconnect();
      if (name === 'explosion') duck(d); else if (name === 'rifle' || name === 'pistol' || name === 'sniper' || name === 'shotgun') { const a = bus.amb.gain; a.cancelScheduledValues(now); a.setTargetAtTime(0.75, now, 0.01); a.setTargetAtTime(1, now + 0.35, 0.6); }
    } catch { /* an audio fault must never stop the game */ }
  }
  function kill(v, now) { v.end = 0; v.g.gain.setTargetAtTime(0, now, 0.012); try { v.s.stop(now + 0.08); } catch {} voices = voices.filter(x => x !== v); }
  function duck(d) { // close blasts dull the hearing for a moment and leave a faint ring
    const k = Math.max(0, 1 - d / 22), now = ac.currentTime; const a = bus.amb.gain; a.cancelScheduledValues(now); a.setTargetAtTime(0.6, now, 0.02); a.setTargetAtTime(1, now + 0.4, 0.5); if (k < 0.15 || now < dullT) return; dullT = now + 4; // once in a while only: a barrage must not keep the ears shut
    const low = 20000 * Math.pow(small ? 0.3 : 0.16, k), f = bus.muffle.frequency; f.cancelScheduledValues(now); f.setValueAtTime(20000, now + 0.12); f.exponentialRampToValueAtTime(low, now + 0.3); f.setValueAtTime(low, now + 0.4 + 0.3 * k); f.exponentialRampToValueAtTime(20000, now + 0.9 + 0.7 * k);
    if (k > 0.45 && now > ringT) { ringT = now + 3; const o = ac.createOscillator(), g = bus.G(0, bus.ui); o.frequency.value = 5200; o.connect(g); g.gain.setTargetAtTime(0.018 * k, now + 0.1, 0.05); g.gain.setTargetAtTime(0, now + 0.8, 0.7); o.start(); o.stop(now + 5); o.onended = () => g.disconnect(); }
  }
  // moving sound sources: rotors, engines and fires. A loop that has not been built yet stays silent until it is
  const loops = new Set();
  function loop(kind, gain = 0.5, ref = 6) {
    const L = { on: true, set(pos, v = 1, pitch = 1) {
      if (!ac || dead || !L.on) return; try {
        if (!L.s) { if (!beds[kind]) { if (!queue.length) beds[kind] = bed(kind, SR); return; } const mono = beds[kind][0], s = L.s = ac.createBufferSource(); s.buffer = toBuffer(ac, '_m' + kind, [mono]); s.loop = true; L.g = bus.G(0); L.p = ac.createPanner(); L.p.panningModel = 'equalpower'; L.p.distanceModel = 'inverse'; L.p.refDistance = ref; L.p.rolloffFactor = 1.15; s.connect(L.g); L.g.connect(L.p); L.p.connect(bus.sfx); s.start(0, Math.random() * s.buffer.duration); loops.add(L); }
        const t = ac.currentTime; L.p.positionX.setTargetAtTime(pos.x, t, 0.03); L.p.positionY.setTargetAtTime(pos.y, t, 0.03); L.p.positionZ.setTargetAtTime(pos.z, t, 0.03); L.g.gain.setTargetAtTime(gain * v, t, 0.06); L.s.playbackRate.setTargetAtTime(pitch, t, 0.08);
      } catch {} },
      stop() { if (!L.on) return; L.on = false; loops.delete(L); if (L.s) try { L.g.gain.setTargetAtTime(0, ac.currentTime, 0.05); L.s.stop(ac.currentTime + 0.3); L.s.onended = () => L.p.disconnect(); } catch {} } }; return L;
  }
  // recorded radio lines, played one at a time through a narrow band
  const lines = new Map(); let radioT = 0;
  async function say(id, wait = 0) {
    if (!ac || dead) return; try { let b = lines.get(id); if (b === undefined) { lines.set(id, null); const r = await fetch(new URL(`../voice/${id}.mp3`, import.meta.url)); b = r.ok ? await ac.decodeAudioData(await r.arrayBuffer()) : null; lines.set(id, b); } if (!b || paused) return;
      const now = ac.currentTime; if (now < radioT) return; const s = ac.createBufferSource(), g = bus.G(0.95, bus.ui); s.buffer = b; s.connect(g); s.start(now + wait); radioT = now + wait + b.duration + 0.25; const a = bus.sfx.gain; a.setTargetAtTime(0.75, now + wait, 0.05); a.setTargetAtTime(1, now + wait + b.duration, 0.2); } catch {}
  }
  // one long recording for the opening scene. ready(): it can start at once; start() returns its clock
  let film = null;
  const scene = {
    load(url) { film ||= { raw: fetch(url).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null), b: null }; },
    decode() { if (film && ac && !film.busy) { film.busy = true; film.raw.then(r => r && ac ? ac.decodeAudioData(r) : null).then(b => { film.b = b; film.failed = !b; }).catch(() => { film.failed = true; }); } },
    get ready() { return !!film?.b && ac?.state === 'running'; }, get failed() { return dead || !film || !!film.failed; },
    start(at = 0) { if (!film?.b || !ac || dead) return null; const s = ac.createBufferSource(), g = bus.G(1.25, bus.ui), t0 = ac.currentTime + 0.03 - at; s.buffer = film.b; s.connect(g); s.start(ac.currentTime + 0.03, at); const a = bus.amb.gain; a.cancelScheduledValues(0); a.setTargetAtTime(0.4, ac.currentTime, 0.3); const b = bus.sfx.gain; b.cancelScheduledValues(0); b.setTargetAtTime(0.6, ac.currentTime, 0.1);
      return { get time() { return ac.currentTime - t0; }, stop() { const n = ac.currentTime; g.gain.setTargetAtTime(0, n, 0.09); try { s.stop(n + 0.6); } catch {} a.cancelScheduledValues(0); a.setTargetAtTime(1, n, 0.3); b.cancelScheduledValues(0); b.setTargetAtTime(1, n, 0.1); film = { failed: true }; } }; }
  };
  function setPaused(p) { if (paused === p) return; paused = p; if (!ac || dead) return; clearTimeout(pauseT); const g = bus.master.gain, now = ac.currentTime; g.cancelScheduledValues(now); if (p) { g.setTargetAtTime(0, now, 0.03); pauseT = setTimeout(() => { if (paused) ac.suspend()?.catch?.(() => {}); }, 220); } else { ac.resume()?.catch?.(() => {}); g.setTargetAtTime(vol, now, 0.05); } }
  // Called every frame of play. The phone may stop the sound (a call, another app, a new headset) or leave its clock standing: ask for it back at once.
  function watch() {
    const t = performance.now(); if (paused || ac.currentTime !== seen) { seen = ac.currentTime; stuck = t; return; } if (t - stuck < 700 || t < retry) return; retry = t + 1500;
    if (ac.state === 'running') ac.suspend().then(() => paused || ac.resume()).catch(() => {}); else ac.resume()?.catch?.(() => {});
  }
  function update(dt) {
    if (ac && !dead) watch();
    const e = ctx.camera?.matrixWorld.elements; if (!ac || dead || !e) return; const L = ac.listener; cx = e[12]; cy = e[13]; cz = e[14];
    if (L.positionX) { const t = ac.currentTime, set = (p, v) => p.setTargetAtTime(v, t, 0.012); if (!listener) { listener = true; L.positionX.value = cx; L.positionY.value = cy; L.positionZ.value = cz; } if (!Number.isFinite(cx + e[8] + e[4])) return; L.positionX.value = cx; L.positionY.value = cy; L.positionZ.value = cz; L.forwardX.value = -e[8]; L.forwardY.value = -e[9]; L.forwardZ.value = -e[10]; L.upX.value = e[4]; L.upY.value = e[5]; L.upZ.value = e[6]; }
    else { L.setPosition(cx, cy, cz); L.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); }
    if ((rumble -= dt) < 0) { rumble = 11 + Math.random() * 22; play('distant', { volume: 0.5 + Math.random() * 0.5, pitch: 0.85 + Math.random() * 0.3 }); }
  }
  return { resume, play, loop, say, scene, update, setPaused, setVolume(v) { vol = Math.max(0, Math.min(1, v)); if (ac && !paused) bus.master.gain.setTargetAtTime(vol, ac.currentTime, 0.03); },
    names: NAMES, state: () => ({ ac: ac?.state, voices: voices.length, queued: queue.length, dead }) };
}
// Test helper: mix `events` [{name, at, volume, x}] through the real chain. Returns [left, right].
export async function renderOffline(events, seconds, volume = 0.7) {
  const oc = new OfflineAudioContext(2, Math.ceil(seconds * SR), SR); const b = graph(oc); b.master.gain.value = volume;
  for (const e of events) { const m = MIX[e.name] || DEF, s = oc.createBufferSource(), x = samples(e.name, e.variant || 0), q = oc.createBuffer(1, x.length, SR); q.copyToChannel(x, 0); s.buffer = q; const g = b.G(m.g * (e.volume ?? 1), b.sfx); s.connect(g); if (m.send) g.connect(b.G(m.send, b.rev)); s.start(e.at || 0); }
  const r = await oc.startRendering(); return [r.getChannelData(0), r.getChannelData(1)];
}
