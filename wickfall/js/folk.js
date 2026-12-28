// The lantern folk (characters) and the particle effects.
import * as T from '../vendor/three.js';
import { TAU, rand, damp, clamp, angDiff } from './util.js';
import { lit, Geo, U, GLSL, box, cyl, ball, cone, ring, lathe, leaf } from './gfx.js';
import { FLAMES } from './sim.js';

const ICE = new T.Color(.12, .4, .75), BRASS = 0xd0a45a, IRON = 0x3a3444, VIOLET = new T.Color(1.1, .45, 2.4);
const glassGeo = [() => ball(.27, 18), () => cyl(.24, .24, .46, 6).clone().rotateY(Math.PI / 6), () => lathe('gl', [[.12, .25], [.18, .16], [.23, 0], [.29, -.17], [.31, -.23]], 18)];

function headGeo(shape, top) {
  const G = new Geo(); // origin is the centre of the glass
  if (shape === 0) { for (const ry of [0, .72, -.72]) G.add(ring(.285, .013, 20), 0, 0, 0, BRASS, { ry }); G.add(cyl(.17, .2, .07, 12), 0, -.27, 0, BRASS).add(cyl(.12, .19, .08, 12), 0, .27, 0, BRASS); }
  if (shape === 1) { for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + TAU / 12; G.add(box(.035, .5, .035, .008), Math.sin(a) * .25, 0, Math.cos(a) * .25, BRASS, { ry: a }); } G.add(cyl(.29, .31, .07, 6), 0, -.26, 0, IRON).add(cyl(.2, .33, .13, 6), 0, .29, 0, IRON); }
  if (shape === 2) { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + Math.PI; G.add(cyl(.012, .012, .5, 5), Math.sin(a) * .23, 0, Math.cos(a) * .23, BRASS, { ry: a, rx: -.36 }); } G.add(ring(.315, .035, 22), 0, -.23, 0, BRASS, { rx: Math.PI / 2 }).add(cyl(.08, .15, .1, 12), 0, .27, 0, BRASS); }
  const y = .33;
  if (top === 0) G.add(cone(.17, .13, 12), 0, y + .03, 0, IRON).add(ring(.12, .022, 18), 0, y + .18, 0, BRASS);
  if (top === 1) G.add(cyl(.1, .12, .3, 10), 0, y + .13, 0, IRON).add(cyl(.15, .12, .06, 10), 0, y + .29, 0, BRASS).add(cone(.19, .1, 10), 0, y + .4, 0, IRON).add(cyl(.02, .02, .1, 5), .08, y + .34, 0, IRON);
  if (top === 2) { G.add(ball(.09, 9), 0, y + .02, 0, BRASS); for (let i = 0; i < 5; i++) G.add(leaf(.42, .085), 0, y + .04, 0, 0xb84a5a, { ry: Math.PI + (i - 2) * .5, rx: -1.05 + Math.abs(i - 2) * .16, top: 0xffc07a, sway: .5 }); }
  if (top === 3) G.add(cyl(.42, .45, .035, 20), 0, y - .02, 0, IRON).add(cyl(.2, .24, .24, 14), 0, y + .1, 0, IRON).add(cyl(.247, .25, .06, 14), 0, y + .03, 0, 0xb84a4a);
  return G.build();
}
function bodyGeo(col) {
  const G = new Geo(), dark = new T.Color(col).multiplyScalar(.42).getHex(), hi = new T.Color(col).lerp(new T.Color(0xffe0c0), .28).getHex();
  G.add(lathe('cloak', [[.0, .16], [.33, .14], [.36, .17], [.32, .34], [.25, .56], [.19, .74], [.13, .82], [0, .84]], 20), 0, 0, 0, dark, { top: col });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; G.add(ball(.075, 6), Math.sin(a) * .32, .19, Math.cos(a) * .32, dark, { sx: 1, sy: 1.1, sz: 1 }); }
  G.add(ring(.165, .062, 16), 0, .78, 0, hi, { rx: Math.PI / 2, sz: 1.2 }).add(box(.11, .3, .04, .018), .1, .64, .2, hi, { rx: -.28, rz: .12 }).add(ball(.035, 7), 0, .58, .25, BRASS).add(ball(.03, 7), 0, .44, .295, BRASS);
  G.add(lathe('cape', [[.17, .8], [.27, .66], [.285, .6]], 18), 0, .01, 0, new T.Color(col).multiplyScalar(.78).getHex(), { top: hi }); return G.build();
}
const FOOT = new Geo().add(box(.15, .12, .23, .05), 0, .06, .03, 0x2a2028).build(), HAND = new Geo().add(ball(.075, 9), 0, 0, 0, 0xeadcc6).build();
const EYE = ball(.042, 10);
const TOOLS = {
  snuffer: new Geo().add(cyl(.018, .024, .95, 7), 0, .22, 0, IRON).add(lathe('sn', [[0, .2], [.04, .19], [.09, .12], [.15, 0], [.12, .01], [0, .1]], 14), 0, .66, .06, 0xb8a8d8, { rx: .5, glow: .35 }).add(ring(.05, .014, 12), 0, -.26, 0, BRASS).build(),
  horn: new Geo().add(cyl(.05, .07, .42, 10), 0, .06, .16, BRASS, { rx: Math.PI / 2 }).add(lathe('horn', [[.06, 0], [.09, .08], [.16, .16], [.15, .17], [.05, .04]], 14), 0, .06, .34, 0xe85a3a, { rx: Math.PI / 2, glow: .5 }).add(box(.05, .2, .06, .015), 0, -.04, .05, IRON).build(),
  match: new Geo().add(box(.05, .85, .05, .01), 0, .2, 0, 0xe0b888).add(ball(.085, 10), 0, .64, 0, 0xd83a2a, { sy: 1.35, glow: 1.1 }).build(),
  spark: new Geo().add(ball(.09, 10), 0, .12, 0, 0xffe08a, { glow: 3.5 }).build(),
};

// Pickups lying on the floor: four fireworks and five powers, each with its own silhouette.
const base = (G, c) => G.add(ring(.4, .028, 26), 0, .05, 0, c, { rx: Math.PI / 2, glow: 1.6 });
const PICK = {
  sparkler: G => { for (let i = -1; i < 2; i++) G.add(cyl(.018, .018, .6, 5), i * .12, .5, 0, 0xd8c8b0, { rz: -i * .3 }).add(ball(.075, 7), i * .21, .82, 0, 0xffe08a, { glow: 2.5 }); base(G, 0xffd070); },
  cracker: G => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; G.add(cyl(.065, .065, .36, 8), Math.sin(a) * .13, .52, Math.cos(a) * .13, i % 2 ? 0xd8402f : 0xf0b040, { glow: .5 }); } G.add(cyl(.215, .215, .07, 12), 0, .52, 0, 0x5a2030); base(G, 0xff6a4a); },
  rocket: G => { G.add(cyl(.12, .12, .46, 12), 0, .6, 0, 0xe85040, { glow: .5 }).add(cone(.17, .24, 12), 0, .95, 0, 0xffd070, { glow: .7 }).add(cyl(.02, .02, .5, 5), .1, .32, 0, 0xc8a878).add(cyl(.127, .127, .08, 12), 0, .62, 0, 0xfff0d0); base(G, 0xff8a50); },
  pinwheel: G => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; G.add(box(.12, .3, .05, .01), Math.sin(a) * .2, .65 + Math.cos(a) * .2, 0, i % 2 ? 0x60e0c0 : 0xffb050, { rz: -a - .5, glow: .7 }); } G.add(ball(.08, 9), 0, .65, 0, 0xfff0c0, { glow: 1.5 }); base(G, 0x60e0c0); },
  wind: G => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) G.add(leaf(.42 - i * .08, .1), s * .05, .5 + i * .13, 0, 0x6fe8ff, { ry: s * 1.57, rx: -.5, glow: 1.1 }); base(G, 0x6fe8ff); },
  glass: G => { G.add(lathe('bellp', [[0, .5], [.08, .47], [.2, .3], [.25, .06], [.3, 0]], 16), 0, .35, 0, 0xbfe6ff, { glow: .8 }).add(ball(.05, 8), 0, .9, 0, 0xfff0d0, { glow: 1 }); base(G, 0xbfe6ff); },
  flurry: G => { for (let i = -1; i < 2; i++) G.add(cone(.09, .42 - Math.abs(i) * .1, 8), i * .17, .62 - Math.abs(i) * .05, 0, 0xff5a3a, { glow: 1.3, top: 0xffe08a }); base(G, 0xff6a4a); },
  sight: G => { G.add(ball(.2, 14), 0, .62, 0, 0xf4eaff, { sz: .6, glow: .7 }).add(ball(.1, 10), 0, .62, .09, 0x8a40e0, { sz: .6, glow: 1.2 }); for (const s of [-1, 1]) G.add(leaf(.34, .13), s * .16, .62, 0, 0xc79bff, { ry: s * 1.57, rx: -.3, glow: .8 }); base(G, 0xc79bff); },
  pod: G => { G.add(ball(.27, 16), 0, .6, 0, 0x2fae62, { sy: 1.15, glow: .5 }); for (const z of [-.25, .25]) G.add(box(.09, .32, .05, .01), 0, .62, z, 0xffffff, { glow: 1.6 }).add(box(.32, .09, .05, .01), 0, .62, z, 0xffffff, { glow: 1.6 }); base(G, 0x6dff9a); },
  frost: G => { for (let i = 0; i < 3; i++) G.add(box(.07, .56, .07, .01), 0, .62, 0, 0xbfe8ff, { rz: i * Math.PI / 3, glow: 1.2 }); G.add(ball(.1, 6), 0, .62, 0, 0xffffff, { glow: 1.2 }); base(G, 0x8fd0ff); },
};
const pickGeo = {}; export const pickup = k => pickGeo[k] ||= (() => { const G = new Geo(); PICK[k](G); return G.build(); })();
const bubble = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: U.uTime }, vertexShader: `varying vec3 n,v,p;void main(){p=position;vec4 q=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `varying vec3 n,v,p;uniform float uTime;void main(){float f=pow(1.-max(0.,dot(normalize(n),v)),2.2);f+=.12*step(.93,sin(p.y*9.-uTime*3.));gl_FragColor=vec4(vec3(.5,.85,1.3)*f,1.);}` });

export class Folk {
  constructor(c) {
    this.c = c; this.root = new T.Group(); this.vis = 1; this.step = rand(9); this.lean = [0, 0]; this.tool = null; this.dead = 0; this.flameCol = new T.Color(FLAMES[c.flame].hex); this.base = this.flameCol.clone();
    this.mat = lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: T.DoubleSide }), { key: 'folk', gloss: '.35', off: '.12' });
    this.glass = new T.ShaderMaterial({ uniforms: { ...U, col: { value: this.flameCol }, on: { value: 1 }, fade: this.mat.userData.fade, seed: { value: rand(9) } }, vertexShader: `varying vec3 vN,vV,vP;void main(){vP=position;vec4 q=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `varying vec3 vN,vV,vP;uniform vec3 col;uniform float on,fade,seed,uTime;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}void main(){if(fade<.99&&h(floor(gl_FragCoord.xy))>fade)discard;float d=max(0.,dot(normalize(vN),vV));float fl=.92+.08*sin(uTime*9.+seed*7.)*sin(uTime*5.3+seed);vec3 c=col*(.42+.95*pow(d,2.2)*fl)+vec3(1.,.9,.7)*pow(d,7.)*.55*fl;c+=col*smoothstep(.25,-.25,vP.y)*.25;c=mix(vec3(.05,.05,.075)+pow(1.-d,3.)*.2,c,on);gl_FragColor=vec4(c,1.);}` });
    this.body = new T.Mesh(bodyGeo(c.cloak), this.mat); this.head = new T.Group(); this.head.position.y = 1.12; this.frame = new T.Mesh(headGeo(c.shape, c.top), this.mat); this.bulb = new T.Mesh(glassGeo[c.shape](), this.glass); this.head.add(this.frame, this.bulb);
    const em = this.em = new T.MeshBasicMaterial({ color: 0x1c0e14 }); this.eyes = [-1, 1].map(s => { const e = new T.Mesh(EYE, em); e.position.set(s * .088, .0, [.262, .214, .245][c.shape]); e.scale.set(1, 1.6, .5); this.head.add(e); return e; });
    this.feet = [-1, 1].map(s => { const f = new T.Mesh(FOOT, this.mat); f.position.x = s * .13; this.root.add(f); return f; }); this.hands = [-1, 1].map(s => { const f = new T.Mesh(HAND, this.mat); this.root.add(f); return f; });
    this.up = new T.Group(); this.up.add(this.body, this.head); this.root.add(this.up);
    this.root.traverse(o => { if (o.isMesh && o !== this.bulb) o.castShadow = true; }); this.bub = new T.Mesh(ball(.82, 20), bubble); this.bub.position.y = .85; this.bub.renderOrder = 7; this.bub.visible = false; this.root.add(this.bub); this.ice = 0; this.blink = rand(3); this.squash = 0;
  }
  hold(k) { if (this.tool?.k === k) return; if (this.tool) { this.tool.m.removeFromParent(); this.tool = null; } if (k) { const m = new T.Mesh(TOOLS[k], this.mat); m.castShadow = true; this.hands[1].add(m); this.tool = { k, m }; } }
  update(dt, t, o = {}) {
    const c = this.c, r = this.root, sp = Math.hypot(c.vx, c.vz); r.position.set(c.x, 0, c.z); this.mat.userData.fade.value = this.vis; r.visible = this.vis > .04;
    if (!c.alive) { this.dead = Math.min(1, this.dead + dt * 1.7); const k = this.dead, b = k < .7 ? (k / .7) ** 2 : 1 - Math.sin((k - .7) / .3 * Math.PI) * .08; this.up.rotation.set(0, r.rotation.y ? 0 : 0, b * 1.35); this.up.position.y = b * .16; this.glass.uniforms.on.value = Math.max(0, 1 - k * 3); this.eyes.forEach(e => e.scale.y = Math.max(.25, 1.6 - k * 3)); this.feet.forEach((f, i) => f.position.z = b * (.1 + i * .1)); this.hands.forEach((h, i) => h.position.set((i ? .3 : -.2) + b * .2, .5 * (1 - b) + .07, .2)); this.hold(null); return; }
    this.dead = 0; this.bub.visible = c.shield || c.safe > .1; this.ice = damp(this.ice, c.iced > o.now ? 1 : 0, 9, dt);
    r.rotation.y = c.face; this.step += sp * dt * 3.1; const w = Math.min(1, sp / 3), s = Math.sin(this.step), drawn = c.drawn > 0 || c.wind > 0; const bob = Math.abs(Math.cos(this.step)) * .055 * w + Math.sin(t * 2 + c.id) * .012 + (o.cheer ? Math.abs(Math.sin(t * 6 + c.id)) * .22 : 0);
    this.feet.forEach((f, i) => { const q = i ? s : -s; f.position.z = q * .17 * w; f.position.y = Math.max(0, Math.cos(this.step + (i ? 0 : Math.PI))) * .1 * w; f.rotation.x = -q * .5 * w; });
    const turn = angDiff(this.pf ?? c.face, c.face) / Math.max(dt, .001); this.pf = c.face; this.lean[0] = damp(this.lean[0], Math.min(.3, sp * .05) + (c.dashT > 0 ? .35 : 0), 9, dt); this.lean[1] = damp(this.lean[1], clamp(-turn * .035, -.25, .25), 8, dt);
    this.squash = damp(this.squash, c.dashT > 0 ? .16 : 0, 14, dt); this.up.rotation.set(this.lean[0], 0, this.lean[1] + s * .035 * w + (c.stun > 0 ? Math.sin(t * 9) * .16 : 0)); this.up.position.y = bob; this.up.scale.set(1 - this.squash * .5, 1 + this.squash * .4 - c.dimK * .1, 1 + this.squash); this.head.rotation.set(-this.lean[0] * .6 + c.dimK * .22, Math.sin(t * .7 + c.id * 2) * .12 * (1 - w), -s * .05 * w); this.head.position.y = 1.12 - Math.abs(s) * .012 * w;
    const wind = c.wind > 0 ? 1 : 0; this.windK = damp(this.windK || 0, wind, 16, dt); this.thr = Math.max(0, (this.thr || 0) - dt * 3.2);
    const ch = o.cheer ? .55 : 0; this.hands[0].position.set(-.32, .5 + bob + ch, .1 - s * .15 * w); this.hands[1].position.set(.33, .52 + bob + ch + this.windK * .5 + this.thr * .4, .12 + s * .15 * w + this.windK * .2 + this.thr * .3); this.hands[1].rotation.set(drawn ? .5 - this.windK * 1.1 : .15, 0, -.12);
    this.hold(drawn && !c.gear ? 'snuffer' : c.gear || c.role === 'fighter' ? 'horn' : o.known && c.role === 'keeper' && c.reload < 5 ? 'match' : o.known && c.spark ? 'spark' : null);
    this.flameCol.lerp(drawn ? VIOLET : this.base, 1 - Math.exp(-9 * dt)); this.glass.uniforms.on.value = damp(this.glass.uniforms.on.value, 1 - c.dimK * .68, 8, dt); this.mat.userData.tint.value.copy(this.flameCol).multiplyScalar(.018); if (this.ice > .02) this.mat.userData.tint.value.add(ICE.clone().multiplyScalar(this.ice)); if (this.hurt > 0) { this.hurt -= dt * 5; this.mat.userData.tint.value.addScalar(Math.max(0, this.hurt) * .9); }
    this.blink -= dt; if (this.blink < -.12) this.blink = rand(1.5, 4.5); const by = this.blink < 0 ? .2 : c.stun > 0 ? .5 : 1.6; this.eyes.forEach((e, i) => { e.scale.y = damp(e.scale.y, by, 30, dt); e.rotation.z = drawn ? (i ? .6 : -.6) : 0; e.scale.x = drawn ? .85 : 1; }); this.em.color.setHex(drawn ? 0xffffff : 0x1c0e14);
  }
  dispose() { this.root.removeFromParent(); this.body.geometry.dispose(); this.frame.geometry.dispose(); this.mat.dispose(); this.glass.dispose(); this.em.dispose(); }
}

// One pooled point cloud draws every spark, moth, smoke puff and petal.
export class Sparks {
  constructor(n = 900) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ l: 0 })); const g = this.g = new T.BufferGeometry(); this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n * 3); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('col', new T.BufferAttribute(this.c, 4)); g.setAttribute('sz', new T.BufferAttribute(this.s, 3));
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d'); const gr = c.createRadialGradient(32, 32, 0, 32, 32, 31); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(96, 34); c.bezierCurveTo(84, 4, 66, 12, 70, 28); c.bezierCurveTo(72, 40, 84, 38, 96, 36); c.bezierCurveTo(108, 38, 120, 40, 122, 28); c.bezierCurveTo(126, 12, 108, 4, 96, 34); c.fill(); c.beginPath(); c.ellipse(84, 44, 11, 7, .6, 0, TAU); c.ellipse(108, 44, 11, 7, -.6, 0, TAU); c.fill(); c.fillRect(94, 20, 4, 32);
    for (let i = 0; i < 9; i++) { const x = 160 + Math.cos(i * 2.4) * 13, y = 32 + Math.sin(i * 2.4) * 13, q = c.createRadialGradient(x, y, 0, x, y, 17); q.addColorStop(0, 'rgba(255,255,255,.32)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(130, 1, 60, 62); } c.fillStyle = '#fff'; c.beginPath(); c.ellipse(224, 32, 20, 10, .5, 0, TAU); c.fill();
    this.pts = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...U, map: { value: new T.CanvasTexture(cv) }, h: this.h = { value: 800 } }, vertexShader: `attribute vec4 col;attribute vec3 sz;varying vec4 vC;varying vec2 vS;uniform float h;varying vec3 vW;void main(){vC=col;vS=sz.yz;vW=position;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=sz.x*h/-m.z;}`, fragmentShader: `varying vec4 vC;varying vec2 vS;varying vec3 vW;uniform sampler2D map;${GLSL}void main(){vec2 q=gl_PointCoord-.5;float a=vS.y;q=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));if(vS.x>.5&&vS.x<1.5)q.x/=.35+.65*abs(sin(uTime*17.+a*9.));q+=.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;float t=texture2D(map,vec2((q.x+vS.x)/4.,1.-q.y)).a;float v=.15+.85*sight(vW.xz);vec3 L=vS.x>1.5?lf(vW.xz)*.9+uAmb*.8:vec3(1.);gl_FragColor=vec4(vC.rgb*L*t*v,vC.a*t*v);}` })); this.pts.frustumCulled = false; this.pts.renderOrder = 8;
  }
  add(x, y, z, o) { const q = this.d[this.i = (this.i + 1) % this.n]; Object.assign(q, { x, y, z, vx: 0, vy: 0, vz: 0, g: 0, drag: 1.5, s0: .1, s1: 0, l: 1, L: 1, r: 1, gr: 1, b: 1, a: 0, k: 0, rot: 0, spin: 0, fl: 0 }, o); q.L = q.l; }
  burst(n, x, y, z, col, { sp = 3, up = 2, l = .8, s = .13, k = 0, a = 0, g = -5, fl = 0, mul = 2 } = {}) { const c = new T.Color(col); for (let i = 0; i < n; i++) { const an = rand(TAU), v = rand(.2, 1) * sp; this.add(x, y, z, { vx: Math.cos(an) * v, vz: Math.sin(an) * v, vy: rand(.2, 1) * up, g, l: l * rand(.5, 1.2), s0: s * rand(.6, 1.3), s1: k ? s * .8 : 0, r: c.r * mul, gr: c.g * mul, b: c.b * mul, k, a, rot: rand(TAU), spin: rand(-2, 2), fl }); } }
  moths(x, z, col, n = 14) { const c = new T.Color(col).lerp(new T.Color(1, .95, .85), .45); for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(.5, 1.8); this.add(x, rand(.7, 1.3), z, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(.5, 1.6), drag: .4, l: rand(1.8, 3.6), s0: rand(.16, .3), s1: .1, r: c.r * 1.3, gr: c.g * 1.3, b: c.b * 1.3, k: 1, a: .7, rot: rand(-.6, .6), fl: 2.4 }); } }
  smoke(x, y, z, n, col = 0x8a80a0, s = .5) { const c = new T.Color(col); for (let i = 0; i < n; i++) this.add(x + rand(-.15, .15), y, z + rand(-.15, .15), { vx: rand(-.4, .4), vz: rand(-.4, .4), vy: rand(.4, 1.2), drag: 1, l: rand(.9, 2.2), s0: s * .4, s1: s * 1.7, r: c.r * .8, gr: c.g * .8, b: c.b * .8, k: 2, a: .55, rot: rand(TAU), spin: rand(-.8, .8) }); }
  update(dt, t) { const { p, c, s } = this; for (let i = 0; i < this.n; i++) { const q = this.d[i]; if (q.l <= 0) { s[i * 3] = 0; continue; } q.l -= dt; const e = Math.exp(-q.drag * dt); q.vx *= e; q.vz *= e; q.vy = q.vy * e + q.g * dt; if (q.fl) { q.vx += Math.sin(t * 5 + i * 3) * q.fl * dt * 2; q.vz += Math.cos(t * 4.3 + i * 5) * q.fl * dt * 2; q.vy += Math.sin(t * 7 + i) * dt * 2; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .03 && q.g < 0) { q.y = .03; q.vy *= -.35; } q.rot += q.spin * dt; const k = Math.max(0, q.l / q.L), f = Math.min(1, k * 2.4) * Math.min(1, (1 - k) * 9 + .25); p[i * 3] = q.x; p[i * 3 + 1] = q.y; p[i * 3 + 2] = q.z; c[i * 4] = q.r * f; c[i * 4 + 1] = q.gr * f; c[i * 4 + 2] = q.b * f; c[i * 4 + 3] = q.a * f; s[i * 3] = q.s0 + (q.s1 - q.s0) * (1 - k); s[i * 3 + 1] = q.k; s[i * 3 + 2] = q.rot; } for (const k in this.g.attributes) this.g.attributes[k].needsUpdate = true; }
}
// Slow drifting motes, snow or paper around the camera, moved entirely on the GPU.
export function weather(kind, col, n = 260) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const k = { pollen: [.05, -.12, .6], snow: [.075, .9, 1], pages: [.05, .1, .5] }[kind], c = { value: new T.Vector3() };
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, c, h: { value: 800 }, tint: { value: new T.Color(col) }, k: { value: new T.Vector3(...k) } }, vertexShader: `uniform vec3 c,k;uniform float h,uTime;varying vec3 vW;varying float a;void main(){vec3 b=vec3(26.,4.5,22.);vec3 q=position*b+vec3(sin(uTime*.5+position.y*30.)*k.z,-uTime*k.y*(.6+position.x),cos(uTime*.4+position.x*30.)*k.z);q=mod(q-c+b*.5,b)-b*.5+c;q.y=mod(position.y*4.5-uTime*k.y*(.6+position.x),4.5);vW=q;a=.4+.6*sin(uTime*2.+position.z*40.);vec4 m=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=k.x*h/-m.z*(.6+position.z);}`, fragmentShader: `varying vec3 vW;varying float a;uniform vec3 tint;${GLSL}void main(){float d=length(gl_PointCoord-.5)*2.;vec3 L=lf(vW.xz)*1.2+uAmb*.5;gl_FragColor=vec4(tint*L*smoothstep(1.,.1,d)*a*sight(vW.xz),1.);}` })); m.frustumCulled = false; m.renderOrder = 9; m.userData = m.material.uniforms; return m;
}
