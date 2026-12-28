// Rendering core: the light field, the lit material, and post-processing.
// Instead of dozens of costly real-time lights, every lamp and lantern is drawn as a shadow-casting
// polygon into one small top-down texture. Every surface then samples that texture.
import * as T from '../vendor/three.js';
import { TAU } from './util.js';

export const U = { uTime: { value: 0 }, uLight: { value: null }, uVis: { value: null }, uMap: { value: new T.Vector2(46, 32) }, uFog: { value: 1 }, uAmb: { value: new T.Color(0x16222e) }, uMe: { value: new T.Vector3() }, uCut: { value: 1 } };
const PX = 11;

// A batch of light polygons sharing one draw call.
export class Fans {
  constructor(max, kind) {
    this.max = max; this.n = 0; const g = this.g = new T.BufferGeometry();
    this.p = new Float32Array(max * 3); this.o = new Float32Array(max * 3); this.c = new Float32Array(max * 3);
    for (const [k, a] of [['position', this.p], ['off', this.o], ['col', this.c]]) g.setAttribute(k, new T.BufferAttribute(a, 3).setUsage(T.DynamicDrawUsage));
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({
      uniforms: { uTime: U.uTime }, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: kind === 'vis' ? T.MaxEquation : T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor,
      vertexShader: `attribute vec3 off,col;varying vec3 vO,vC;void main(){vO=off;vC=col;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: kind === 'vis' ? `varying vec3 vO,vC;void main(){float d=length(vO.xy);gl_FragColor=vec4(vec3(smoothstep(1.,.72,d)),1.);}`
        : `uniform float uTime;varying vec3 vO,vC;void main(){float d=length(vO.xy);float f=max(0.,1.-d);float k=vO.z;float fl=k<0.?1.:.93+.07*sin(uTime*7.+k*31.)*sin(uTime*3.1+k*17.);gl_FragColor=vec4(vC*(f*f*.9+pow(f,7.)*.9)*fl,1.);}` }));
    this.mesh.material.side = T.DoubleSide; this.mesh.frustumCulled = false;
  }
  reset() { this.n = 0; }
  add(grid, x, z, r, col, k, rays = 64, phase = -1) {
    let px, pz, qx, qz; const { p, o, c } = this;
    for (let i = 0; i <= rays; i++) {
      const a = i / rays * TAU, dx = Math.cos(a), dz = Math.sin(a), d = Math.min(r, grid.ray(x, z, dx, dz, r) + .12), nx = x + dx * d, nz = z + dz * d, ox = dx * d / r, oz = dz * d / r;
      if (i && this.n + 3 <= this.max) { let n = this.n * 3; for (const [vx, vz, u, v] of [[x, z, 0, 0], [px, pz, qx, qz], [nx, nz, ox, oz]]) { p[n] = vx; p[n + 1] = 0; p[n + 2] = vz; o[n] = u; o[n + 1] = v; o[n + 2] = phase; c[n] = col.r * k; c[n + 1] = col.g * k; c[n + 2] = col.b * k; n += 3; } this.n += 3; }
      px = nx; pz = nz; qx = ox; qz = oz;
    }
  }
  flush() { this.g.setDrawRange(0, this.n); for (const k of ['position', 'off', 'col']) { const a = this.g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 3); a.needsUpdate = true; } }
}

const quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; const qScene = new T.Scene(); qScene.add(quad); const qCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const VS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const pass = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec2 vUv;` + fs, uniforms: u, depthTest: false, depthWrite: false });
const blurMat = () => pass(`uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,vUv)*.227;c+=(texture2D(t,vUv+d*1.385)+texture2D(t,vUv-d*1.385))*.316;c+=(texture2D(t,vUv+d*3.231)+texture2D(t,vUv-d*3.231))*.0703;gl_FragColor=c;}`, { t: { value: null }, d: { value: new T.Vector2() } });

export class LightField {
  constructor() { this.st = new Fans(24000); this.dy = new Fans(15000); this.vi = new Fans(1200, 'vis'); this.sL = new T.Scene(); this.sL.add(this.st.mesh, this.dy.mesh); this.sV = new T.Scene(); this.sV.add(this.vi.mesh); this.cam = new T.OrthographicCamera(); this.blur = blurMat(); }
  setMap(m) {
    this.dispose(); const o = { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: false }; this.a = new T.WebGLRenderTarget(m.W * PX, m.H * PX, o); this.b = new T.WebGLRenderTarget(m.W * PX, m.H * PX, o); this.v = new T.WebGLRenderTarget(m.W * PX, m.H * PX, o);
    const c = this.cam; c.left = 0; c.right = m.W; c.top = 0; c.bottom = -m.H; c.near = 0; c.far = 20; c.position.set(0, 10, 0); c.up.set(0, 0, -1); c.lookAt(0, 0, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
    U.uMap.value.set(m.W, m.H); U.uLight.value = this.a.texture; U.uVis.value = this.v.texture;
  }
  dispose() { this.a?.dispose(); this.b?.dispose(); this.v?.dispose(); }
  soften(r, t) { quad.material = this.blur; const u = this.blur.uniforms; u.t.value = t.texture; u.d.value.set(1 / t.width, 0); r.setRenderTarget(this.b); r.render(qScene, qCam); u.t.value = this.b.texture; u.d.value.set(0, 1 / t.height); r.setRenderTarget(t); r.render(qScene, qCam); }
  render(r) { r.setClearColor(0, 1); r.setRenderTarget(this.a); r.clear(); r.render(this.sL, this.cam); this.soften(r, this.a); r.setRenderTarget(this.v); r.clear(); r.render(this.sV, this.cam); this.soften(r, this.v); }
}

export const GLSL = `uniform sampler2D uLight,uVis;uniform vec2 uMap;uniform float uTime,uFog,uCut;uniform vec3 uAmb,uMe;
vec2 l2(vec2 p){return vec2(p.x/uMap.x,1.-p.y/uMap.y);}
vec3 lf(vec2 p){vec2 u=l2(p);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0.);vec3 c=texture2D(uLight,u).rgb;return c/(1.+max(c.r,max(c.g,c.b))*.42);}
float sight(vec2 p){return mix(1.,texture2D(uVis,l2(p)).r,uFog);}
float lum(vec3 c){return dot(c,vec3(.3,.55,.15));}
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ign(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 shroud(vec3 c,float v){return mix(vec3(lum(c))*vec3(.16,.21,.30)+uAmb*.05,c,v);}
`;
// Patch a standard material so that it takes its light from the light field.
export function lit(mat, o = {}) {
  mat.userData.fade = { value: 1 }; mat.userData.tint = { value: new T.Color(0, 0, 0) };
  mat.onBeforeCompile = s => {
    for (const k of ['uTime', 'uLight', 'uVis', 'uMap', 'uFog', 'uAmb', 'uMe', 'uCut']) s.uniforms[k] = U[k]; s.uniforms.uFade = mat.userData.fade; s.uniforms.uTint = mat.userData.tint;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 fx;varying vec2 vFx;varying vec3 vWP,vWN;uniform float uTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFx=fx;transformed.xz+=vec2(sin(uTime*1.3+position.x*1.7+position.z),cos(uTime*1.1+position.z*1.9))*fx.y*.07;`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n{vec4 q=vec4(transformed,1.);vec3 n=objectNormal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;n=mat3(instanceMatrix)*n;\n#endif\nvWP=(modelMatrix*q).xyz;vWN=mat3(modelMatrix)*n;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vFx;varying vec3 vWP,vWN;uniform float uFade;uniform vec3 uTint;\n${GLSL}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif(uFade<.99&&ign(gl_FragCoord.xy)>uFade)discard;
      ${o.wall ? `{vec2 q=vWP.xz-uMe.xz;float near=smoothstep(2.05,1.8,length(q*vec2(1.,.9)-vec2(0.,1.1)))*step(.36,vWP.y)*step(.15,q.y)*(uCut>.5&&uCut<1.5?1.:0.);if(uCut>1.5&&q.y>(uCut>2.5?1.25:.6)&&vWP.y>.36)discard;if(near>.02&&ign(gl_FragCoord.xy)<near*.97)discard;}` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.color || ''}`)
      .replace('#include <opaque_fragment>', `{
      vec3 N=normalize(vWN);${o.normal || ''}vec2 sp=vWP.xz+N.xz*${o.off ?? '.34'};vec3 L=lf(sp);
      vec2 g=vec2(lum(lf(sp+vec2(.55,0.)))-lum(lf(sp-vec2(.55,0.))),lum(lf(sp+vec2(0.,.55)))-lum(lf(sp-vec2(0.,.55))))/(lum(L)+.04);
      vec3 ld=normalize(vec3(g.x*1.3,.62,g.y*1.3));float nl=max(0.,dot(N,ld)*.78+.22);
      vec3 vd=normalize(cameraPosition-vWP),hv=normalize(ld+vd);float sp2=pow(max(0.,dot(N,hv)),${o.shine || '24.'})*${o.gloss || '.22'};
      float hi=1.-smoothstep(1.1,3.2,vWP.y)*.75;
      outgoingLight+=diffuseColor.rgb*L*nl*1.62*hi+L*sp2*hi;
      float rim=pow(1.-max(0.,dot(N,vd)),3.);outgoingLight+=(L*.35+uAmb*.6)*rim*diffuseColor.rgb*1.6;
      ${o.extra || ''}
      outgoingLight+=diffuseColor.rgb*vFx.x+uTint;
      float vv=sight(sp);vec3 al=diffuseColor.rgb;vec3 night=mix(vec3(lum(al)),al,.7)*(uAmb*4.2+vec3(.03,.045,.075))*(.45+.55*max(0.,N.y)+.35*max(0.,N.z))+lum(outgoingLight)*uAmb*.9;outgoingLight=mix(night,outgoingLight+al*uAmb*.35,vv);}
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'lit' + (o.key || ''); return mat;
}

export class Post {
  constructor(r) {
    this.r = r; this.bA = blurMat(); this.size = [0, 0]; this.fx = { danger: { value: 0 }, grey: { value: 0 }, flash: { value: new T.Vector4(1, 1, 1, 0) } };
    this.bright = pass(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=(texture2D(t,vUv+d).rgb+texture2D(t,vUv-d).rgb+texture2D(t,vUv+d*vec2(1,-1)).rgb+texture2D(t,vUv-d*vec2(1,-1)).rgb)*.25;c=min(c,vec3(8.));float b=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.72,1.6,b),1.);}`, { t: { value: null }, d: { value: new T.Vector2() } });
    this.comp = pass(`uniform sampler2D t,b1,b2;uniform float time,danger,grey,asp;uniform vec4 flash;uniform vec3 lift;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
      void main(){vec2 q=vUv-.5;float v=dot(q,q);vec3 c=texture2D(t,vUv).rgb;vec3 b=texture2D(b1,vUv).rgb*.42+texture2D(b2,vUv).rgb*.55;c+=b;
      c=aces(c*.92);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12-grey);c+=lift*(1.-c)*.045;
      c*=1.-smoothstep(.12,.62,v)*.72;float e=smoothstep(.10,.5,v);c=mix(c,vec3(.36,.10,.62)*(.4+b*.4),e*danger*.72);
      c=mix(c,flash.rgb,flash.a);c+=(h(vUv*731.+fract(time))-.5)*.012;gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.);}`,
      { t: { value: null }, b1: { value: null }, b2: { value: null }, time: U.uTime, asp: { value: 1 }, lift: { value: new T.Color(.2, .3, .5) }, ...this.fx });
  }
  resize(w, h, msaa) { if (this.size[0] === w && this.size[1] === h && this.msaa === msaa) return; this.size = [w, h]; this.msaa = msaa; for (const k of ['s', 'a', 'a2', 'b', 'b_']) this[k]?.dispose(); const o = { type: T.HalfFloatType, depthBuffer: false }, m = (d) => new T.WebGLRenderTarget(Math.max(2, w >> d), Math.max(2, h >> d), o); this.s = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: msaa }); this.a = m(2); this.a2 = m(2); this.b = m(4); this.b_ = m(4); }
  draw(m, to) { quad.material = m; this.r.setRenderTarget(to); this.r.render(qScene, qCam); }
  blur(src, tmp, out) { const u = this.bA.uniforms; u.t.value = src.texture; u.d.value.set(1 / out.width, 0); this.draw(this.bA, tmp); u.t.value = tmp.texture; u.d.value.set(0, 1 / out.height); this.draw(this.bA, out); }
  render(scene, cam) {
    const r = this.r; r.setRenderTarget(this.s); r.clear(); r.render(scene, cam); const u = this.bright.uniforms; u.t.value = this.s.texture; u.d.value.set(1.5 / this.s.width, 1.5 / this.s.height); this.draw(this.bright, this.a); this.blur(this.a, this.a2, this.a); this.blur(this.a, this.b_, this.b); this.blur(this.b, this.b_, this.b);
    const c = this.comp.uniforms; c.t.value = this.s.texture; c.b1.value = this.a.texture; c.b2.value = this.b.texture; this.draw(this.comp, null);
  }
}

// Merge many small shapes into one mesh. Each vertex carries colour, glow and sway.
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color(), NM = new T.Matrix3(), V = new T.Vector3();
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.f = []; this.i = []; }
  add(g, x, y, z, col, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, glow = 0, sway = 0, top } = {}) {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)); NM.getNormalMatrix(M); const a = g.attributes.position, b = g.attributes.normal, base = this.p.length / 3; C.set(col); const r = C.r, gr = C.g, bl = C.b; let tr = r, tg = gr, tb = bl; if (top !== undefined) { C.set(top); tr = C.r; tg = C.g; tb = C.b; } g.boundingBox || g.computeBoundingBox(); const y0 = g.boundingBox.min.y, dy = g.boundingBox.max.y - y0 || 1;
    for (let i = 0; i < a.count; i++) { const h = (a.getY(i) - y0) / dy; V.fromBufferAttribute(a, i).applyMatrix4(M); this.p.push(V.x, V.y, V.z); V.fromBufferAttribute(b, i).applyMatrix3(NM).normalize(); this.n.push(V.x, V.y, V.z); this.c.push(r + (tr - r) * h, gr + (tg - gr) * h, bl + (tb - bl) * h); this.f.push(glow, sway * h); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(base + g.index.getX(i)); else for (let i = 0; i < a.count; i++) this.i.push(base + i); return this;
  }
  build() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('fx', new T.Float32BufferAttribute(this.f, 2)); g.setIndex(this.i); return g; }
}
// Scenery split into square chunks, so parts outside the camera view are never drawn.
export class Chunks {
  constructor(size = 12) { this.s = size; this.m = new Map(); }
  add(g, x, y, z, c, o) { const k = Math.floor(x / this.s) + ',' + Math.floor(z / this.s); let q = this.m.get(k); if (!q) this.m.set(k, q = new Geo()); q.add(g, x, y, z, c, o); return this; }
  meshes(mat, shadow = true) { const r = new T.Group(); for (const q of this.m.values()) { const m = new T.Mesh(q.build(), mat); m.castShadow = m.receiveShadow = shadow; r.add(m); } return r; }
}
const cache = {}; const memo = (k, f) => cache[k] ||= f();
export const box = (w, h, d, r = .04) => memo(`b${w}|${h}|${d}|${r}`, () => Math.min(w, h, d) < .16 ? new T.BoxGeometry(w, h, d) : new T.RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)));
export const cyl = (a, b, h, n = 10) => memo(`c${a}|${b}|${h}|${n}`, () => new T.CylinderGeometry(a, b, h, n));
export const ball = (r, n = 10) => memo(`s${r}|${n}`, () => new T.SphereGeometry(r, n, Math.ceil(n * .7)));
export const cone = (r, h, n = 8) => memo(`k${r}|${h}|${n}`, () => new T.ConeGeometry(r, h, n));
export const ring = (r, t, n = 18, arc = TAU) => memo(`t${r}|${t}|${n}|${arc}`, () => new T.TorusGeometry(r, t, 6, n, arc));
export const lathe = (key, pts, n = 14) => memo('l' + key + n, () => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n));
export const leaf = (l, w) => memo(`f${l}|${w}`, () => { const g = new T.BufferGeometry(), p = [], N = 4; for (let i = 0; i <= N; i++) { const t = i / N, y = Math.sin(t * 2.1) * l * .5, z = t * l, x = Math.sin(Math.min(1, t * 1.05) * Math.PI) ** .8 * w; p.push(-x, y - x * .25, z, 0, y, z, x, y - x * .25, z); } const ix = []; for (let i = 0; i < N; i++) for (const k of [0, 1]) { const a = i * 3 + k; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix.filter((_, i) => i % 12 < 6)); g.computeVertexNormals(); return g; });
