// Post-processing: HDR target, bright pass + mip-chain dual-filter bloom, one composite pass.
// Usage per frame:
//   single view:  post.begin(); renderer.render(scene, cam); post.render({...})
//   split screen: post.begin(0,2); render(cam1); post.begin(1,2); render(cam2); post.render({..., views:2, p2:{boost,...}})
import * as THREE from 'three';

// ---------------------------------------------------------------- shared tileable noise (also used by fx.js)
// R smooth fbm, G ridge (thin bright lines = cracks), B billow (cauliflower), A white noise
let _noise = null;
export function noiseTexture() {
  if (_noise) return _noise;
  const N = 256, data = new Uint8Array(N * N * 4);
  let s = 1234567;
  const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const G = 64, gx = new Float32Array(G * G * 8), gy = new Float32Array(G * G * 8);
  for (let i = 0; i < gx.length; i++) { const a = rnd() * 6.28318; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  const perlin = (x, y, p, l) => { // tileable with period p
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const x0 = xi % p, x1 = (xi + 1) % p, y0 = yi % p, y1 = (yi + 1) % p, o = l * G * G;
    const a = o + y0 * G + x0, b = o + y0 * G + x1, c = o + y1 * G + x0, d = o + y1 * G + x1;
    const n0 = gx[a] * fx + gy[a] * fy, n1 = gx[b] * (fx - 1) + gy[b] * fy;
    const n2 = gx[c] * fx + gy[c] * (fy - 1), n3 = gx[d] * (fx - 1) + gy[d] * (fy - 1);
    return (n0 + (n1 - n0) * u) * (1 - v) + (n2 + (n3 - n2) * u) * v;
  };
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
    const u = x / N, v = y / N;
    let f = 0, b = 0, a = 1, w = 0;
    for (let o = 0, p = 4; o < 5; o++, p *= 2) {
      f += perlin(u * p, v * p, p, o) * a;
      b += Math.abs(perlin(u * p + 0.37 * p % 1, v * p, p, 7 - o)) * a;
      w += a; a *= 0.55;
    }
    const wx = f * 0.06 + 1, r = 1 - Math.min(1, Math.abs(perlin((u + wx) * 5 % 5, (v + wx) * 5 % 5, 5, 6)) * 2.6);
    data[i] = Math.max(0, Math.min(255, (f / w * 1.9 + 0.5) * 255));
    data[i + 1] = r * 255;
    data[i + 2] = Math.max(0, Math.min(255, (1 - b / w * 3.1) * 255));
    data[i + 3] = rnd() * 255;
  }
  _noise = new THREE.DataTexture(data, N, N);
  _noise.wrapS = _noise.wrapT = THREE.RepeatWrapping;
  _noise.magFilter = THREE.LinearFilter; _noise.minFilter = THREE.LinearMipmapLinearFilter;
  _noise.generateMipmaps = true; _noise.needsUpdate = true;
  return _noise;
}

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

const BRIGHT = `
uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
vec3 tap(vec2 o){ // clamps fireflies and NaN, soft knee
  vec3 c = texture2D(tSrc, vUv + o * uTexel).rgb;
  c = min(max(c, vec3(0.)), vec3(24.));
  if (!(c.r + c.g + c.b < 1e4)) c = vec3(0.);
  float m = max(c.r, max(c.g, c.b));
  float k = clamp((m - .75) / .9, 0., 1.); k = k * k * (3. - 2. * k);
  c *= k * max(m - .7, 0.) / max(m, 1e-3);
  return c / (1. + m * .16);
}
void main(){ vec3 c = (tap(vec2(-OFS,-OFS)) + tap(vec2(OFS,-OFS)) + tap(vec2(-OFS,OFS)) + tap(vec2(OFS,OFS))) * .25;
  gl_FragColor = vec4(c, 1.); }`;

const DOWN = `
uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
void main(){ vec2 h = uTexel;
  vec3 c = texture2D(tSrc, vUv).rgb * 4.;
  c += texture2D(tSrc, vUv - h).rgb + texture2D(tSrc, vUv + h).rgb;
  c += texture2D(tSrc, vUv + vec2(h.x,-h.y)).rgb + texture2D(tSrc, vUv - vec2(h.x,-h.y)).rgb;
  gl_FragColor = vec4(c * .125, 1.); }`;

const UP = `
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uGain; varying vec2 vUv;
void main(){ vec2 h = uTexel;
  vec3 c = texture2D(tSrc, vUv + vec2(-2.*h.x, 0.)).rgb + texture2D(tSrc, vUv + vec2(2.*h.x, 0.)).rgb
         + texture2D(tSrc, vUv + vec2(0., -2.*h.y)).rgb + texture2D(tSrc, vUv + vec2(0., 2.*h.y)).rgb;
  c += 2. * (texture2D(tSrc, vUv + vec2(-h.x, h.y)).rgb + texture2D(tSrc, vUv + h).rgb
           + texture2D(tSrc, vUv + vec2(h.x, -h.y)).rgb + texture2D(tSrc, vUv - h).rgb);
  gl_FragColor = vec4(c / 12. * uGain, 1.); }`;

const COMPOSITE = `
uniform sampler2D tSrc, tBloom, tNoise;
uniform vec4 uA[2];       // boost, danger, flash, hurt   (0 = top or only view, 1 = bottom)
uniform vec2 uAsh;
uniform float uT, uViews, uAspect, uBloom;
uniform vec2 uRes;
uniform float uLift;
uniform vec3 uShadow, uHigh, uGrade; // grade: saturation, contrast, exposure
varying vec2 vUv;

vec3 aces(vec3 c){ // fitted RRT+ODT (Hill)
  c = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777) * c;
  c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081);
  return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * c, 0., 1.);
}
vec3 src(vec2 u){ return min(texture2D(tSrc, u).rgb, vec3(60.)); }

void main(){
  // per-view local coordinates; everything radial uses these
  float bottom = (uViews > 1.5 && vUv.y < .5) ? 1. : 0.;
  vec4 A = bottom > .5 ? uA[1] : uA[0];
  float ash = bottom > .5 ? uAsh.y : uAsh.x;
  float boost = A.x, danger = A.y, flash = A.z, hurt = A.w;
  vec2 lo = vec2(0.), hi = vec2(1.);
  if (uViews > 1.5) { lo.y = bottom > .5 ? 0. : .5; hi.y = lo.y + .5; }
  vec2 px = 1. / uRes; lo += px * .5; hi -= px * .5;
  vec2 ctr = vec2(.5, mix(lo.y, hi.y, .5));
  vec2 l = (vUv - ctr) / (hi - lo) * 2.;                    // -1..1 in this view
  float r = length(l) * .7071;                              // 1 in the corner
  float asp = uAspect * uViews;                             // aspect of this view
  float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));

  // radial blur with spectral weights: centre is untouched
  float edge = smoothstep(.26, .95, r);
  float amt = (boost * .115 + hurt * .05) * edge;
  float ca = (boost * .34 + hurt * .9 + danger * .12) * edge;
  vec3 c;
  if (amt + ca * .004 > .0006) {
    vec2 d = ctr - vUv; vec3 sum = vec3(0.), wt = vec3(0.);
    float j = (ign - .5) * .9;
    for (int i = 0; i < TAPS; i++) {
      float f = (float(i) + .5 + j) / float(TAPS);          // 0 at pixel .. 1 inward
      float s = f * 2. - 1.;
      vec3 w = max(vec3(1.) + ca * vec3(s, -abs(s) * .5, -s), .02) * (1.15 - f * .6);
      vec2 u = vUv + d * (f * amt + (f - .5) * ca * .010);
      sum += src(clamp(u, lo, hi)) * w; wt += w;
    }
    c = sum / wt;
  } else c = src(vUv);

  // bloom, compressed so it can never veil the picture
  vec3 b = texture2D(tBloom, vUv).rgb;
  float bl = max(b.r, max(b.g, b.b));
  c += b * uBloom / (1. + bl * .55);

  // speed streaks: thin radial needles at the rim, only under boost
  if (boost > .02) {
    float a = atan(l.y, l.x * min(asp, 2.2) * .6) / 6.2831853;
    float n = textureLod(tNoise, vec2(a * 9., r * .05 - uT * .9), 0.).r * .55 + textureLod(tNoise, vec2(a * 23., r * .09 - uT * 2.3), 0.).r * .45;
    float k = smoothstep(.60, .78, n) * smoothstep(.50, 1.0, r) * boost;
    c = c * (1. + k * .8) + k * vec3(.30, .32, .36);
  }

  // hits knock the colour out for an instant
  float lum = dot(c, vec3(.2126, .7152, .0722));
  c = mix(c, vec3(lum) * vec3(1.25, .82, .78), hurt * (.25 + .5 * edge));

  c *= uGrade.z * (1. + flash * flash * 5.) + flash * flash * flash * .35;
  c = aces(c / .6);
  c = pow(c, vec3(1. / 2.2));                               // grade in display space
  lum = dot(c, vec3(.299, .587, .114));                     // lift shadows and mid-tones by luminance: hue and black point stay put
  c *= pow(max(lum, .012), uLift - 1.) ;
  lum = dot(c, vec3(.299, .587, .114));
  c = mix(vec3(lum), c, uGrade.x);
  c *= mix(uShadow, uHigh, smoothstep(.02, .85, lum));
  vec3 sc = c * c * (3. - 2. * c);
  c = mix(c, sc, uGrade.y);

  // vignette. danger closes in as a heartbeat of dark red, clear in the middle
  float beat = pow(.5 + .5 * sin(uT * 7.4), 3.) * .7 + pow(.5 + .5 * sin(uT * 7.4 - 1.15), 6.) * .45;
  // the lower middle of the frame belongs to the kart: every vignette backs off there
  float keep = smoothstep(.95, .35, length((l - vec2(0., -.55)) * vec2(1., .85)));
  float vg = smoothstep(.50, 1.2, l.y < 0. ? length(l * vec2(1., .62)) * .7071 : r) * (1. - keep);
  c *= 1. - vg * (.24 + danger * .16);
  float rim = max(abs(l.x), abs(l.y)); rim = mix(rim, r * 1.2, .5);    // hugs the border of the frame
  float rd = smoothstep(.86 - .08 * beat * danger, 1.12, rim) * danger * (.45 + .5 * beat) * (1. - keep);
  c = mix(c, vec3(.62, .02, .03) * (.16 + lum * .75), clamp(rd * 1.15, 0., .92));
  float hr = smoothstep(.55, 1.05, r) * hurt * (1. - keep);
  c = mix(c, vec3(.92, .06, .04) * (.35 + lum * .75), hr * .85);

  // soot thrown over the lens: thick, crawling, with a few ragged holes to steer by
  if (ash > .004) {
    vec2 q = l * vec2(asp, 1.) * .22;
    float n1 = texture2D(tNoise, q * .8 + vec2(uT * .021, -uT * .05)).b;
    float n2 = texture2D(tNoise, q * 2.1 + vec2(-uT * .04, uT * .03) + n1 * .13).r;
    float n3 = texture2D(tNoise, q * 5.3 + n2 * .1).b;
    float cover = ash * 1.12 - .60 + (n1 * .6 + n2 * .6 - .55) * 1.25 + r * .55 * ash;
    float a = smoothstep(-.05, .55, cover);
    float lit = smoothstep(.30, .95, n1 * .45 + n3 * .25 + n2 * .35);
    vec3 soot = mix(vec3(.050, .042, .042), vec3(.25, .22, .205), lit);
    float rim = a * (1. - a) * 4.;
    soot += vec3(.55, .16, .03) * rim * smoothstep(.55, .8, n2) * .6;
    float clr = smoothstep(.45, 1.0, length((l - vec2(0., -.22)) * vec2(1.15, .95)));   // the kart and the road ahead always show through
    c = mix(c, soot, a * mix(.10, uViews > 1.5 ? .5 : .66, clr));
  }

  c = mix(c, vec3(1., .985, .95), smoothstep(.55, 1.05, flash) * .95);

  // grain doubles as dither
  float g = fract(sin(dot(gl_FragCoord.xy + fract(uT) * 61.7, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  c += g * (.030 * (1. - lum * .75) + .004);
  // 2.2 -> piecewise sRGB
  c = pow(clamp(c, 0., 1.), vec3(2.2));
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  gl_FragColor = vec4(c, 1.);
}`;

//            shadows multiplier      highlights multiplier   saturation contrast exposure bloom
const GRADES = {
  volcano: { s: [1.02, .97, 1.06],   h: [1.04, 1.0, .935],  g: [1.10, .10, 1.10], l: .74, b: .74 },
  city:    { s: [.90, .98, 1.16],    h: [1.02, .985, 1.03],  g: [1.14, .22, 1.08], l: .89, b: .84 },
  ice:     { s: [.90, .99, 1.12],    h: [1.02, 1.0, .985],   g: [1.12, .26, .90],  l: 1.0, b: .54 },
  ruins:   { s: [.95, 1.01, 1.06],   h: [1.045, 1.01, .92],  g: [1.10, .18, .98],  l: .90, b: .62 },
};
const NEUTRAL = { s: [1, 1, 1], h: [1, 1, 1], g: [1.06, .22, 1], b: .7 };

export class Post {
  constructor(renderer, quality = 1) {
    this.renderer = renderer; this.quality = quality;
    const gl = renderer.getContext();
    const hdr = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    this.type = hdr && gl ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.target = new THREE.WebGLRenderTarget(4, 4, {
      type: this.type, format: THREE.RGBAFormat, samples: [2, 4, 4][quality] ?? 4,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: false, generateMipmaps: false,
    });
    this.target.texture.name = 'hdr';
    this.levels = [4, 5, 6][quality] ?? 6;
    this.first = quality === 0 ? 4 : 2;      // divisor of the first bloom level
    this.mips = [];
    for (let i = 0; i < this.levels; i++) {
      this.mips.push(new THREE.WebGLRenderTarget(4, 4, { type: this.type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }));
    }
    const mk = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    this.mBright = mk(BRIGHT, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } }, { OFS: quality === 0 ? '1.0' : '.75' });
    this.mDown = mk(DOWN, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.mUp = mk(UP, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uGain: { value: 1 } });
    this.mUp.blending = THREE.CustomBlending; this.mUp.blendEquation = THREE.AddEquation;
    this.mUp.blendSrc = THREE.OneFactor; this.mUp.blendDst = THREE.OneFactor; this.mUp.transparent = true;
    this.mFinal = mk(COMPOSITE, {
      tSrc: { value: this.target.texture }, tBloom: { value: this.mips[0].texture }, tNoise: { value: noiseTexture() },
      uA: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uAsh: { value: new THREE.Vector2() },
      uT: { value: 0 }, uViews: { value: 1 }, uAspect: { value: 1 }, uBloom: { value: .8 }, uRes: { value: new THREE.Vector2(1, 1) },
      uLift: { value: 1 }, uShadow: { value: new THREE.Vector3(1, 1, 1) }, uHigh: { value: new THREE.Vector3(1, 1, 1) }, uGrade: { value: new THREE.Vector3(1, .2, 1) },
    }, { TAPS: [4, 8, 12][quality] ?? 12 });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.quad = new THREE.Mesh(geo, this.mFinal); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad); this.scene.matrixWorldAutoUpdate = false;
    this.cam = new THREE.Camera();
    this._size = new THREE.Vector2();
    this._theme = 0;              // forces the first grade upload
    this.bloom = 1; this.exposure = 1;       // user multipliers
    const s = renderer.getSize(this._size); this.setSize(s.x, s.y, renderer.getPixelRatio());
  }
  // CSS size and device pixel ratio. Does not touch the renderer: call renderer.setSize yourself.
  setSize(w, h, dpr = 1) {
    const W = Math.max(8, Math.round(w * dpr)), H = Math.max(8, Math.round(h * dpr));
    if (W === this.w && H === this.h) return;
    this.w = W; this.h = H;
    this.target.setSize(W, H);
    let d = this.first;
    for (const m of this.mips) { m.setSize(Math.max(2, Math.ceil(W / d)), Math.max(2, Math.ceil(H / d))); d *= 2; }
    this.mFinal.uniforms.uRes.value.set(W, H); this.mFinal.uniforms.uAspect.value = W / H;
  }
  // Bind the HDR target. For split screen restricts drawing to one half: view 0 = top, 1 = bottom.
  begin(view = 0, views = 1) {
    const t = this.target, h2 = Math.floor(this.h / 2);
    if (views === 2) {
      const y = view === 0 ? this.h - h2 : 0, h = view === 0 ? h2 : this.h - h2;
      t.viewport.set(0, y, this.w, h); t.scissor.set(0, y, this.w, h); t.scissorTest = true;
    } else { t.viewport.set(0, 0, this.w, this.h); t.scissor.set(0, 0, this.w, this.h); t.scissorTest = false; }
    this.renderer.setRenderTarget(t);
  }
  _pass(mat, src, tw, th, dst) {
    mat.uniforms.tSrc.value = src; mat.uniforms.uTexel.value.set(tw, th);
    this.quad.material = mat; this.renderer.setRenderTarget(dst); this.renderer.render(this.scene, this.cam);
  }
  render(o) {
    const R = this.renderer, u = this.mFinal.uniforms, m = this.mips, n = m.length;
    const auto = R.autoClear, sh = R.shadowMap.autoUpdate; R.autoClear = false; R.shadowMap.autoUpdate = false;
    this.target.viewport.set(0, 0, this.w, this.h); this.target.scissorTest = false;
    // bloom
    this._pass(this.mBright, this.target.texture, 1 / this.w, 1 / this.h, m[0]);
    for (let i = 1; i < n; i++) this._pass(this.mDown, m[i - 1].texture, 1 / m[i - 1].width, 1 / m[i - 1].height, m[i]);
    for (let i = n - 1; i > 0; i--) {
      this.mUp.uniforms.uGain.value = i === n - 1 ? .75 : .92;
      this._pass(this.mUp, m[i].texture, .5 / m[i].width, .5 / m[i].height, m[i - 1]);
    }
    // composite
    if (o.theme !== this._theme) {
      this._theme = o.theme; const g = this._g = GRADES[o.theme] || NEUTRAL;
      u.uShadow.value.fromArray(g.s); u.uHigh.value.fromArray(g.h);
    }
    const g = this._g; u.uGrade.value.set(g.g[0], g.g[1], g.g[2] * this.exposure);
    u.uLift.value = g.l || 1;
    u.uBloom.value = g.b * this.bloom * (this.type === THREE.HalfFloatType ? 1 : 1.6) / (n * .42);
    const p2 = o.p2 || o;
    u.uA.value[0].set(o.boost || 0, o.danger || 0, o.flash || 0, o.hurt || 0);
    u.uA.value[1].set(p2.boost || 0, p2.danger || 0, p2.flash || 0, p2.hurt || 0);
    u.uAsh.value.set(o.ash || 0, p2.ash || 0);
    u.uT.value = (o.t || 0) % 600; u.uViews.value = o.views === 2 ? 2 : 1;
    this.quad.material = this.mFinal;
    R.setRenderTarget(null);
    const sc = R.getScissorTest(); if (sc) R.setScissorTest(false);
    R.getSize(this._size); R.setViewport(0, 0, this._size.x, this._size.y);
    R.render(this.scene, this.cam);
    if (sc) R.setScissorTest(true);
    R.autoClear = auto; R.shadowMap.autoUpdate = sh;
  }
  dispose() {
    this.target.dispose(); for (const m of this.mips) m.dispose();
    for (const m of [this.mBright, this.mDown, this.mUp, this.mFinal]) m.dispose();
    this.quad.geometry.dispose();
  }
}
