// Draws a Sim: owns the scene, camera, light field and all visual reactions to game events.
import * as T from '../vendor/three.js';
import { clamp, damp, dist, rand, TAU, lerp } from './util.js';
import { Fans, LightField, Post, U, lit, Geo, ball, cone, ring, GLSL } from './gfx.js';
import { buildWorld, paintFloor } from './world.js';
import { Folk, Sparks, weather, pickup } from './folk.js';
import { FLAMES, RULES, WEAPONS, POWERS, POD } from './sim.js';

const VIOLET = new T.Color(.8, .35, 1.6), WHITE = new T.Color(1, .82, .5);
export class View {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.info.autoReset = true; r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.onLost?.(); }); this.lf = new LightField(); this.post = new Post(r); this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(34, 1, 1, 90); this.folk = []; this.sparks = new Sparks(); this.scene.add(this.sparks.pts);
    this.hemi = new T.HemisphereLight(0x8aa8d8, 0x2a2430, .34); this.moon = new T.DirectionalLight(0x9ab4ff, .55); this.moon.castShadow = true; this.moon.shadow.mapSize.set(1024, 1024); const s = this.moon.shadow.camera; s.left = s.bottom = -15; s.right = s.top = 15; s.near = 1; s.far = 50; this.moon.shadow.bias = -.002; this.moon.shadow.normalBias = .04; this.scene.add(this.hemi, this.moon, this.moon.target);
    this.embers = new T.InstancedMesh(ball(.11, 9), new T.MeshBasicMaterial(), 24); this.embers.frustumCulled = false; this.scene.add(this.embers); this.emberCol = new T.Color(1.9, 1.05, .35);
    this.ringM = new T.Mesh(new T.RingGeometry(.44, .52, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7, depthWrite: false })); this.ringM.position.y = .04; this.ringM.renderOrder = 3; this.scene.add(this.ringM);
    this.tgt = new T.Mesh(new T.RingGeometry(.55, .68, 4, 1, 0, TAU).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(1.4, .6, 2.6), transparent: true, opacity: .9, depthWrite: false })); this.tgt.position.y = .05; this.scene.add(this.tgt);
    this.aim = new T.Mesh(new T.PlaneGeometry(.26, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime }, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec2 v;uniform float uTime;void main(){float a=step(.5,fract((1.-v.y)*9.-uTime*2.))*v.y;gl_FragColor=vec4(vec3(1.8,1.2,.5)*a,a*.8);}` })); this.aim.position.y = .07; this.aim.renderOrder = 6; this.scene.add(this.aim);
    this.matchM = new T.Mesh(new Geo().add(ball(.1, 10), 0, .55, 0, 0xff4a2a, { glow: 2.4, sy: 1.3 }).add(ring(.4, .03, 26), 0, .06, 0, 0xffd070, { rx: Math.PI / 2, glow: 1.4 }).build(), lit(new T.MeshStandardMaterial({ vertexColors: true }), { key: 'prop2' })); this.scene.add(this.matchM);
    this.pickMat = lit(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }), { key: 'prop2' }); this.picks = Array.from({ length: 32 }, () => { const m = new T.Mesh(pickup('rocket'), this.pickMat); m.visible = false; this.scene.add(m); return m; });
    this.focus = new T.Vector3(20, 0, 16); this.zoom = 1; this.shake = 0; this.slow = 1; this.mode = 'menu'; this.q = 2; this.dpr = 1; this.trailT = 0; this.offs = 0; this.ft = 16; this.fc = 0; this.scale = 1;
    this.pos = new T.Vector3(); this.ray = new T.Raycaster(); this.plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  }
  quality(q) { this.q = q; this.scale = 1; this.moon.castShadow = q > 0; this.resize(true); }
  resize(force) { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, [1, 1.5, 2][this.q]) * this.scale; if (!force && this.w === w && this.h === h && this.dpr === d) return; this.w = w; this.h = h; this.dpr = d; this.r.setPixelRatio(1); this.r.setSize(Math.round(w * d), Math.round(h * d), false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.post.resize(Math.round(w * d), Math.round(h * d), this.q ? 4 : 0); this.sparks.h.value = h * d * 1.63; if (this.wx) this.wx.userData.h.value = h * d * 1.63; }
  load(sim) {
    const m = sim.map; if (this.map !== m) { this.world?.root.removeFromParent(); this.world?.dispose(); this.wx?.removeFromParent(); this.map = m; this.floorCv = paintFloor(m, sim.grid); this.world = buildWorld(m, sim.grid, this.floorCv); this.scene.add(this.world.root); this.lf.setMap(m); const th = this.world.th; this.scene.fog = new T.Fog(th.sky, 24, 48); this.scene.background = new T.Color(th.sky); this.moon.color.set(th.moon); this.hemi.color.set(th.moon); this.wx = weather(th.weather, th.motes, th.weather === 'snow' ? 420 : 200); this.scene.add(this.wx); this.resize(true); }
    this.sim = sim; this.folk.forEach(f => f.dispose()); this.folk = sim.all.map(c => { const f = new Folk(c); this.scene.add(f.root); return f; }); this.lampK = m.lamps.map(() => 1); this.dirty = true; this.sparks.d.forEach(d => d.l = 0); this.who = sim.me; this.tagsDirty = true; this.shot = null; this.focus.set(this.who.x, 0, this.who.z);
  }
  setLook(l) { const c = this.sim.me; Object.assign(c, l); this.folk[0].dispose(); this.folk[0] = new Folk(c); this.scene.add(this.folk[0].root); this.sparks.burst(16, c.x, 1, c.z, FLAMES[l.flame].hex, { g: 1, sp: 1.4 }); }
  hearing(p) { const d = dist(p, this.who); return d > 13 ? 0 : (1 - d / 13) * (this.canSee(p) ? 1 : .55); }
  canSee(p) { return this.sim.grid.los(this.who, p); }
  on(type, d) {
    const S = this.sparks, me = this.sim.me; const seen = p => this.canSee(p) || this.mode === 'free';
    switch (type) {
      case 'ember': S.burst(7, d.e.x, .5, d.e.z, 0xffa040, { sp: 1.6, up: 2.4, g: -1, s: .1 }); break;
      case 'launch': { const w = d.k === 'rocket' ? 1.6 : 1; S.burst(6 * w, d.c.x + Math.sin(d.c.face) * .5, .95, d.c.z + Math.cos(d.c.face) * .5, d.c.role === 'snuffer' ? 0xa050ff : 0xffc060, { sp: 3, up: 1.5, l: .35 }); this.folk[d.c.id].thr = 1; if (d.c === me) this.shake = Math.max(this.shake, .17 * w); break; }
      case 'bounce': S.burst(7, d.x, .9, d.z, 0x70ffe0, { sp: 2.5, up: 1.5, l: .4 }); break;
      case 'hurt': this.folk[d.c.id].hurt = 1; S.burst(14, d.c.x, 1.1, d.c.z, FLAMES[d.c.flame].hex, { sp: 3.4, up: 2.6, l: .5 }); if (d.by === me) this.hold = Math.max(this.hold || 0, .04); if (d.c === me) this.shake = .4; break;
      case 'gear': S.burst(14, d.c.x, .7, d.c.z, 0xffc870, { sp: 2, up: 2.6, g: -2 }); break;
      case 'power': S.burst(26, d.c.x, .7, d.c.z, POWERS[d.k].hex, { sp: 2.6, up: 3.4, g: -2, l: 1 }); if (d.k === 'frost') { for (let i = 0; i < 70; i++) { const a = i / 70 * TAU, c = new T.Color(.7, 1.3, 2); S.add(d.c.x, .4, d.c.z, { vx: Math.sin(a) * 13, vz: Math.cos(a) * 13, vy: rand(0, .8), drag: 2.3, l: .8, s0: .3, r: c.r, gr: c.g, b: c.b }); } if (seen(d.c)) this.shake = Math.max(this.shake, .3); } break;
      case 'heal': S.burst(34, d.c.x, .5, d.c.z, POD.hex, { sp: 1.8, up: 4, g: -2, l: 1.1 }); break;
      case 'shatter': S.burst(34, d.x, 1, d.z, 0xbfe6ff, { sp: 4.5, up: 4, l: .9 }); if (seen(d)) this.shake = Math.max(this.shake, .3); break;
      case 'respawn': S.burst(24, d.x, .6, d.z, FLAMES[d.flame].hex, { sp: 1.6, up: 4, g: -1, l: 1 }); break;
      case 'spark': if (d === me) S.burst(30, d.x, 1, d.z, 0xffd060, { sp: 2.4, up: 3, g: -2 }); break;
      case 'dash': S.smoke(d.x, .15, d.z, 5, 0xb0a8b8, .35); break;
      case 'draw': S.burst(12, d.x, 1.2, d.z, 0xa050ff, { sp: 1, up: 1.8, g: 1 }); break;
      case 'shade': S.smoke(d.x, .6, d.z, 14, 0x6a4a9a, .7); break;
      case 'snuffed': S.moths(d.t.x, d.t.z, FLAMES[d.t.flame].hex, 18); S.smoke(d.t.x, 1, d.t.z, 14); S.burst(20, d.t.x, 1.1, d.t.z, FLAMES[d.t.flame].hex, { sp: 2.6 }); this.shake = Math.max(this.shake, d.t === me || d.by === me ? .5 : seen(d.t) ? .28 : 0); if (d.by === me) this.hold = this.sim.brawl ? .09 : .16; break;
      case 'throw': this.folk[d.id].thr = 1; break;
      case 'shotEnd': if (d.blast) { S.burst(70, d.x, .8, d.z, d.dark ? 0xa050ff : 0xffa040, { sp: 8, up: 5, l: .9, s: .2 }); S.burst(24, d.x, .8, d.z, 0x60e0ff, { sp: 6, up: 6, l: 1.1 }); S.smoke(d.x, .6, d.z, 12, 0x8a7a90, .9); this.boom = { x: d.x, z: d.z, k: 1, dark: d.dark }; this.shake = Math.max(this.shake, seen(d) ? .6 : .2); break; }
        S.burst(d.small ? 6 : d.hit ? 26 : 12, d.x, .9, d.z, d.dark ? 0xa050ff : 0xffb050, { sp: 4, up: 3, s: .14, l: .55 }); if (!d.small && seen(d)) this.shake = Math.max(this.shake, .14); break;
      case 'dazzled': S.burst(26, d.c.x, 1.2, d.c.z, 0xfff0b0, { sp: 2, up: 2, g: -1 }); break;
      case 'caught': S.moths(d.c.x, d.c.z, 0xb070ff, 34); S.burst(90, d.c.x, 1.1, d.c.z, 0xffc060, { sp: 7, up: 6, l: 1.5, s: .18 }); S.smoke(d.c.x, 1, d.c.z, 20, 0x7a50b0, .9); this.shake = .8; this.post.fx.flash.value.set(1, .86, .6, .32); this.shot = d.c; break;
      case 'end': if (d !== 'light') this.shot = d === 'snuffer' ? this.sim.snuffer : this.sim.me.alive ? this.sim.me : null; break;
      case 'matchTaken': S.burst(24, d.x, .8, d.z, 0xff7040, { sp: 2.2 }); break;
      case 'outage': case 'blackout': { const g = type === 'outage' ? d : d.g; this.world.lamps.forEach(l => { if (l.grp === g) { S.smoke(l.x, 1.6, l.z, 5, 0x908898, .4); S.burst(8, l.x, 1.5, l.z, 0xffb060, { sp: 1.4 }); } }); break; }
      case 'clue': S.moths(me.x, me.z, 0xc0a0ff, 8); break;
    }
  }
  fx(dt) { const f = this.post.fx; f.flash.value.w = Math.max(0, f.flash.value.w - dt * 1.7); }
  frame(dt, o = {}, raw = dt) {
    const { sim, lf, world } = this, t = U.uTime.value += dt, me = this.who, free = this.mode !== 'play'; this.fx(raw); this.resize();
    // lamps ease on and off; static light polygons are only rebuilt while something changes
    world.lamps.forEach((l, i) => { const on = sim.lampOn(sim.map.lamps[i]) ? 1 : 0; if (Math.abs(this.lampK[i] - on) > .01) { this.lampK[i] = damp(this.lampK[i], on, on ? 3 : 7, dt); this.dirty = true; const k = this.lampK[i]; world.flame.setColorAt(i, new T.Color(.06, .05, .08).lerp(l.col.clone().multiplyScalar(2.1), k)); world.flame.instanceColor.needsUpdate = true; } });
    if (this.dirty) { if (this.dirty === true) world.lamps.forEach((l, i) => world.flame.setColorAt(i, new T.Color(.06, .05, .08).lerp(l.col.clone().multiplyScalar(2.1), this.lampK[i]))); world.flame.instanceColor.needsUpdate = true; this.dirty = false; lf.st.reset(); world.lamps.forEach((l, i) => { if (this.lampK[i] > .02) lf.st.add(sim.grid, l.x, l.z, l.r, l.col, l.k * this.lampK[i], 120, i + 1); }); world.bank.forEach(l => lf.st.add(sim.grid, l.x, l.z, l.r, l.col, l.k, 60, -1)); lf.st.flush(); }
    lf.dy.reset(); lf.vi.reset();
    this.folk.forEach((f, i) => {
      const c = f.c, seen = free || c === me || me.pow.sight > 0 || !me.alive && this.mode === 'free' || dist(c, me) < 13 && sim.grid.los(me, c), hid = c.shade > 0 && c !== sim.me ? .0 : c.shade > 0 ? .35 : 1; f.vis = damp(f.vis, (seen ? 1 : 0) * hid, seen ? 12 : 7, dt); f.update(dt, t, { now: sim.t, cheer: sim.phase === 'end' && c.alive && (sim.brawl ? c === sim.best : (sim.winner === 'snuffer') === (c.role === 'snuffer')), known: c === sim.me || sim.phase === 'end' || c.role === 'keeper' });
      const on = f.glass.uniforms.on.value; if (on > .03) { const mine = c === me, r = (mine ? 5.6 : 3.6) * (1 - c.dimK * .5); lf.dy.add(sim.grid, c.x, c.z, r, f.flameCol, (mine ? .78 : .7) * on * (c.shade > 0 ? .12 : 1) * (c.drawn > 0 ? .55 : 1), mine ? 130 : 44, i + 3); }
      if (c.alive && c.trail && r2(c) > 4 && Math.random() < dt * 14 && c.shade <= 0) this.trail(c);
      if (c.alive && c.drawn > 0 && f.vis > .3 && Math.random() < dt * 26) this.sparks.smoke(c.x, 1.3, c.z, 1, 0x9060e0, .3);
      if (!c.alive && f.vis > .3 && Math.random() < dt * 2.2) this.sparks.smoke(c.x, .3, c.z, 1, 0xa090d0, .28);
      if (c.alive && f.vis > .3 && c.pow.wind > 0 && Math.random() < dt * 40) this.sparks.add(c.x + rand(-.2, .2), rand(.2, 1.1), c.z + rand(-.2, .2), { vx: -c.vx * .2, vz: -c.vz * .2, l: .5, s0: .16, r: .5, gr: 1.5, b: 2 });
      if (c.alive && f.vis > .3 && c.pow.flurry > 0 && Math.random() < dt * 24) this.sparks.add(c.x + rand(-.3, .3), .3, c.z + rand(-.3, .3), { vy: 2.4, l: .6, s0: .14, r: 2.4, gr: .7, b: .3 });
      if (c.stun > 0 && Math.random() < dt * 20) this.sparks.burst(1, c.x, 1.7, c.z, 0xffe080, { sp: 1, up: 1, g: 0 });
    });
    if (this.boom) { this.boom.k -= dt * 2.6; if (this.boom.k <= 0) this.boom = null; else lf.dy.add(sim.grid, this.boom.x, this.boom.z, 7, this.boom.dark ? VIOLET : WHITE, 3.2 * this.boom.k ** 2, 90, -1); }
    for (const s of sim.shots) { const big = !s.small; lf.dy.add(sim.grid, s.x, s.z, big ? 5 : 2.6, s.dark ? VIOLET : WHITE, big ? 1.5 : .8, big ? 48 : 16, -1); for (let k = 0; k < (big ? 3 : 1); k++) this.sparks.add(s.x + rand(-.05, .05), .95, s.z + rand(-.05, .05), { vx: rand(-.7, .7), vz: rand(-.7, .7), vy: rand(-.2, 1), l: big ? rand(.2, .5) : .16, s0: big ? rand(.2, .4) : .26, ...(s.dark ? { r: 1.6, gr: .6, b: 3.2 } : s.k === 'pinwheel' ? { r: .8, gr: 2.8, b: 2 } : { r: 3, gr: 1.5, b: .5 }) }); }
    const items = [...sim.pods, ...sim.gear]; this.picks.forEach((m, i) => { const g = items[i]; m.visible = !!g; if (!g) return; const s = free || dist(me, g) < 15 && this.canSee(g); g.s = damp(g.s || 0, s ? 1 : 0, 9, dt); m.visible = g.s > .03; if (!m.visible) return; const q = pickup(g.k); if (m.geometry !== q) m.geometry = q; m.position.set(g.x, Math.sin(t * 3 + g.id) * .07, g.z); m.rotation.y = t * 1.8 + g.id; m.scale.setScalar(g.s * 1.15); lf.dy.add(sim.grid, g.x, g.z, 2.2, new T.Color(g.k === 'pod' ? POD.hex : POWERS[g.k]?.hex ?? 0xffb060), .8 * g.s, 16, g.id); });
    if (sim.item) { this.matchM.visible = free || dist(me, sim.item) < 14 && this.canSee(sim.item); this.matchM.position.set(sim.item.x, Math.sin(t * 2.4) * .06, sim.item.z); this.matchM.rotation.y = t; lf.dy.add(sim.grid, sim.item.x, sim.item.z, 3, new T.Color(1, .4, .2), 1.1, 40, 2); } else this.matchM.visible = false;
    const mt = new T.Matrix4(); let n = 0; for (const e of sim.embers) { if (n >= 24) break; const s = free || dist(e, me) < 15 && this.canSee(e); const k = Math.min(1, (sim.t - e.born) * 2) * (s ? 1 : 0); e.k = damp(e.k || 0, k, 8, dt); mt.makeScale(e.k, e.k * 1.3, e.k).setPosition(e.x, .42 + Math.sin(t * 2.6 + e.id) * .08, e.z); this.embers.setMatrixAt(n, mt); this.embers.setColorAt(n++, this.emberCol); if (e.k > .1) lf.dy.add(sim.grid, e.x, e.z, 1.5, new T.Color(1, .5, .18), .75 * e.k, 14, e.id); if (Math.random() < dt * 1.5 && e.k > .5) this.sparks.add(e.x, .5, e.z, { vy: .7, vx: rand(-.2, .2), l: .8, s0: .07, r: 2, gr: 1, b: .3, drag: .2 }); } this.embers.count = n; this.embers.instanceMatrix.needsUpdate = true; if (this.embers.instanceColor) this.embers.instanceColor.needsUpdate = true;
    U.uFog.value = damp(U.uFog.value, free ? 0 : 1, 4, dt); lf.vi.add(sim.grid, me.x, me.z, 15, WHITE, 1, 360); lf.dy.flush(); lf.vi.flush();
    // markers
    this.ringM.visible = this.mode === 'play' && me.alive; this.ringM.position.x = me.x; this.ringM.position.z = me.z; this.ringM.material.color.setHex(FLAMES[me.flame].hex); this.ringM.material.opacity = .55 - me.dimK * .35;
    this.tgt.visible = !!o.target; if (o.target) { this.tgt.position.x = o.target.x; this.tgt.position.z = o.target.z; this.tgt.rotation.y = t * 2; const s = 1 + Math.sin(t * 8) * .08; this.tgt.scale.set(s, 1, s); }
    this.aim.visible = o.aim !== undefined && o.aim !== null; if (this.aim.visible) { this.aim.position.x = me.x; this.aim.position.z = me.z; this.aim.rotation.y = o.aim; this.aim.scale.z = sim.grid.ray(me.x, me.z, Math.sin(o.aim), Math.cos(o.aim), WEAPONS[sim.arms(me) || 'spark'].range); }
    this.sparks.update(dt, t); this.camera(dt, t); this.wx.userData.c.value.copy(this.focus);
    U.uMe.value.set(me.x, 0, me.z); U.uCut.value = this.mode === 'menu' ? 3 : this.mode === 'reveal' || this.shot ? 2 : 1; this.moon.target.position.copy(this.focus); this.moon.position.set(this.focus.x - 9, 17, this.focus.z - 7);
    lf.render(this.r); this.r.setClearColor(0, 1); this.post.render(this.scene, this.cam); this.adapt(dt);
  }
  trail(c) { const k = c.trail; const o = { vy: rand(.1, .5), vx: rand(-.3, .3), vz: rand(-.3, .3), l: 1.1, s0: .12, drag: .6 }; const x = c.x + rand(-.15, .15), z = c.z + rand(-.15, .15); if (k === 1) this.sparks.add(x, .3, z, { ...o, r: 2, gr: 1, b: .3, s0: .09 }); if (k === 2) this.sparks.add(x, .7, z, { ...o, k: 3, a: .8, r: 1.6, gr: .8, b: 1, s0: .16, s1: .12, vy: -.2, spin: 3, fl: .6, l: 1.8 }); if (k === 3) this.sparks.add(x, .7, z, { ...o, k: 1, a: .6, r: 1.1, gr: 1.1, b: 1.4, s0: .2, s1: .1, fl: 2, l: 1.8 }); if (k === 4) this.sparks.add(x, .2, z, { ...o, r: .5, gr: 1.4, b: 2, s0: .16, s1: .05 }); }
  // choose a close-up angle with no lamp or plant between the camera and the subject
  clearYaw(p) {
    if (this.cy?.p === p && Math.hypot(this.cy.x - p.x, this.cy.z - p.z) < .6) return this.cy.a; const g = this.sim.grid; let best = 0, bs = 1e9;
    for (const a of [0, .35, -.35, .7, -.7, 1.05, -1.05]) { let s = Math.abs(a) * .5; for (let d = .8; d < 5.5; d += .4) { const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (d < 4 && g.isSolid(x, z) && !g.isOpaque(x, z)) s += 2 / d; for (const l of this.map.lamps) if (Math.hypot(l[0] - x, l[1] - z) < .75) s += 3; for (const c of this.sim.all) if (c !== p && c.alive && Math.hypot(c.x - x, c.z - z) < .7) s += 1.5; } if (s < bs) { bs = s; best = a; } }
    this.cy = { p, x: p.x, z: p.z, a: best }; return best;
  }
  camera(dt, t) {
    const c = this.cam, port = c.aspect < 1, who = this.who, m = this.mode; let D, pitch, tx, ty = .4, tz, k = 6, yaw = 0;
    if (m === 'reveal') { D = port ? 8.6 : 7.4; pitch = .5; yaw = this.clearYaw(who) + Math.sin(t * .3) * .08; tx = who.x + (c.aspect > 1.1 ? 0 : 0); tz = who.z; ty = port ? -.1 : .1; k = 9; }
    else if (m === 'menu') { D = port ? 7.8 : 6.6; pitch = .36; yaw = Math.sin(t * .16) * .32; tx = who.x; tz = who.z; ty = port ? .55 : .8; this.offs = this.menuOff || 0; tx += c.aspect > 1.1 ? 1.35 : 0; k = 4; }
    else if (this.shot) { D = 6.6; pitch = .62; yaw = this.clearYaw(this.shot) + Math.sin(t * .3) * .08; if (this.shot.alive) this.shot.face += Math.atan2(Math.sin(yaw - this.shot.face), Math.cos(yaw - this.shot.face)) * Math.min(1, dt * 4); tx = this.shot.x; tz = this.shot.z; ty = .8; k = 4; }
    else { D = port ? 20.5 : 13.6; pitch = port ? .98 : .94; const la = this.mode === 'play' ? .34 : 0; tx = who.x + who.vx * la * .8; tz = Math.min(this.map.H - (port ? 7.2 : 5.2), who.z + who.vz * la + (port ? .1 : .2)); tx = clamp(tx, port ? 4 : 7, this.map.W - (port ? 4 : 7)); if (this.aim.visible) { tx += Math.sin(this.aim.rotation.y) * 1.5; tz += Math.cos(this.aim.rotation.y) * 1.5; } }
    this.focus.x = damp(this.focus.x, tx, k, dt); this.focus.z = damp(this.focus.z, tz, k, dt); this.focus.y = damp(this.focus.y, ty, k, dt); this.D = damp(this.D ?? D, D, 2.6, dt); this.P = damp(this.P ?? pitch, pitch, 2.6, dt); this.Y = damp(this.Y ?? yaw, yaw, 2.6, dt); this.shake = Math.max(0, this.shake - dt * 1.4); const s = this.reduced ? 0 : this.shake ** 2 * .9;
    const f = this.focus; c.position.set(f.x + Math.sin(this.Y) * Math.cos(this.P) * this.D + Math.sin(t * 47) * s, f.y + Math.sin(this.P) * this.D + Math.sin(t * 53) * s, f.z + Math.cos(this.Y) * Math.cos(this.P) * this.D); c.lookAt(f.x + Math.sin(t * 41) * s * .4, f.y, f.z); c.updateMatrixWorld();
  }
  project(x, y, z) { this.pos.set(x, y, z).project(this.cam); return { x: (this.pos.x * .5 + .5) * this.w, y: (-this.pos.y * .5 + .5) * this.h, on: this.pos.z < 1 && Math.abs(this.pos.x) < .97 && Math.abs(this.pos.y) < .97, nx: this.pos.x, ny: this.pos.y, z: this.pos.z }; }
  ground(px, py) { this.ray.setFromCamera(new T.Vector2(px / this.w * 2 - 1, -(py / this.h) * 2 + 1), this.cam); const o = new T.Vector3(); return this.ray.ray.intersectPlane(this.plane, o) || o; }
  // drop the resolution a little when the device cannot keep up
  adapt() { if (this.noAdapt) return; const n = performance.now(), d = n - (this.last || n); this.last = n; if (d > 200 || d <= 0) return; this.ft = lerp(this.ft, d, .05); if (++this.fc < 90) return; this.fc = 0; this.good ||= 0;
    // if fewer pixels did not help, the frame rate is capped elsewhere (low power mode): give the pixels back
    if (this.tried && this.was - this.ft < 1.2) { this.scale = Math.min(1, this.scale + .13); this.capped = true; this.tried = false; return; } if (this.ft > 24 && this.scale > .6 && !this.capped) { this.was = this.ft; this.scale -= .13; this.tried = true; } else if (this.tried) { this.tried = false; }
    if (this.was && !this.tried) this.was = 0; if (this.ft < 18.5 && this.scale < 1 && ++this.good > 14) { this.good = 0; this.scale = Math.min(1, this.scale + .13); } }
}
const r2 = c => c.vx * c.vx + c.vz * c.vz;
