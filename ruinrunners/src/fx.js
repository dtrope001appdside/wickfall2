// All particle effects and world item visuals.
// Particles are stateless on the CPU: birth state goes into ring buffers, vertex shaders integrate the motion.
// One draw call per class: marks (skids), rings/decals, puffs (smoke+fire+glow in one premultiplied batch),
// ribbons (trails+lightning), jets (boost flames), sparks, debris. Classes with nothing alive are not drawn.
// Call the continuous emitters (driftSpark, tireSmoke, boostFlame, trail, skid, ...) every frame; rates are per second.
// Call fx.update(dt, camera) AFTER the emitters and before rendering.
import * as THREE from 'three';
import { noiseTexture } from './post.js';

const { sin, cos, sqrt, max, min, abs, PI } = Math;
const TAU = PI * 2;
let _s = 9871;
const R = () => ((_s = (Math.imul(_s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296; // cheap rng, no state shared with gameplay
const RR = (a, b) => a + (b - a) * R();
const S1 = () => R() * 2 - 1;

const _colors = new Map();
const lin = (hex) => { let c = _colors.get(hex); if (!c) { c = new THREE.Color(hex); _colors.set(hex, c); } return c; };
const TIERS = ['#48c8ff', '#48c8ff', '#ff9a1f', '#ff3fd0'].map(lin);

// ------------------------------------------------------------------ GLSL shared chunks
const COMMON = `
uniform float uTime; uniform vec4 uFog; uniform vec3 uFogCol;
float fogK(float d){ return uFog.x < .5 ? 0. : uFog.x < 1.5 ? smoothstep(uFog.y, uFog.z, d) : 1. - exp(-uFog.w * uFog.w * d * d); }
vec3 motion(vec3 p, vec3 v, float g, float k, float t){ // linear drag + gravity, exact
  float kk = max(k, .02), e = (1. - exp(-kk * t)) / kk;
  p += v * e; p.y += g * (t - e) / kk; return p; }
`;

const PUFF_V = COMMON + `
attribute vec4 a0, a1, a2, a3, a4;   // pos birth | vel life | rgb size0 | size1 gravity drag seed | type alpha floor spin
varying vec2 vUv; varying vec4 vC; varying vec4 vP; varying vec3 vL; varying vec2 vH;
uniform vec3 uSunDir;
void main(){
  float t = uTime - a0.w, age = t / a1.w;
  if (age < 0. || age >= 1.) { gl_Position = vec4(0., 0., -2., 1.); return; }
  float ty = a4.x;
  vec3 p = motion(a0.xyz, a1.xyz, a3.y, a3.z, t);
  if (ty < 1.5) { p.x += sin(a3.w * 40. + t * 1.7) * .16 * t * a3.x; p.z += cos(a3.w * 71. + t * 1.3) * .16 * t * a3.x; }
  float grow = ty < 1.5 ? 1. - pow(1. - age, 2.6) : sqrt(age);
  float size = mix(a2.w, a3.x, grow);
  float an = a3.w * 6.2832 + a4.w * t, c = cos(an), s = sin(an);
  vec2 q = mat2(c, s, -s, c) * position.xy;
  vec4 mv = viewMatrix * vec4(p, 1.);
  float d = -mv.z;
  // sprites are pulled a little towards the eye: hides the hard cut where they meet geometry
  float pull = min(size * .45, d * .4);
  mv.xyz += normalize(-mv.xyz) * pull;
  mv.xy += q * size * (1. - pull / max(d, .1));
  gl_Position = projectionMatrix * mv;
  vUv = position.xy; vC = vec4(a2.rgb, a4.y * smoothstep(1.4, 3.6 + min(size, 2.4) * .4, d) * (1. - fogK(d)));
  vP = vec4(age, ty, a3.w, t);
  vec3 L = (viewMatrix * vec4(uSunDir, 0.)).xyz; vL = vec3(L.x * c + L.y * s, -L.x * s + L.y * c, L.z);  // light in sprite space
  vH = vec2(p.y + q.y * size - a4.z, max(size * (ty > 1.5 ? .55 : .35), .12));
}`;
const PUFF_F = `
uniform sampler2D tNoise; uniform vec3 uSun, uAmb;
varying vec2 vUv; varying vec4 vC; varying vec4 vP; varying vec3 vL; varying vec2 vH;
void main(){
  float r = length(vUv), age = vP.x, ty = vP.y, seed = vP.z;
  if (r > 1.) discard;
  vec4 o; float ground = smoothstep(0., vH.y, vH.x);
  if (ty > 1.5) {
    if (ty < 2.5) {                       // GLOW
      float g = pow(1. - r, 2.4); o = vec4(vC.rgb * g * (1. - age) * (1. - age), 0.);
    } else {                              // FLASH: hot irregular star
      float a = atan(vUv.y, vUv.x) / 6.2831853;
      float n = textureLod(tNoise, vec2(a * 2., seed), 0.).r * .6 + textureLod(tNoise, vec2(a * 5., seed + .3), 0.).r * .5;
      float reach = mix(.30, 1., smoothstep(.46, .86, n));
      float k = pow(clamp(1. - r / reach, 0., 1.), 2.4) * .8 + pow(1. - r, 5.);
      o = vec4(mix(vC.rgb, vec3(dot(vC.rgb, vec3(.45))), k * .7) * k * (1. - age * age), 0.);
    }
    gl_FragColor = o * vC.a * ground; return;
  }
  vec2 so = vec2(seed * 7.31, seed * 3.77);
  float t = vP.w;
  float n1 = texture2D(tNoise, vUv * .15 + so + vec2(0., -t * .035)).b;
  vec4 nn = texture2D(tNoise, vUv * .34 + so.yx + (n1 - .5) * .10 + vec2(t * .02, -t * .06));
  float n = n1 * .72 + nn.b * .28;
  float body = 1. - r * r;
  // fake volume: sphere normal bent by the noise
  vec3 N = normalize(vec3(vUv + (vec2(n1, nn.r) - .5) * 1.1, sqrt(max(1. - r * r, .04))));
  float dl = clamp(dot(N, vL) * .6 + .4, 0., 1.);
  if (ty < .5) {                          // SMOKE, dust, mist
    float er = mix(.12, .78, age);
    float a = smoothstep(er, er + .42, body * .72 + n * .56 - .12) * smoothstep(0., .08, age) * (1. - smoothstep(.45, 1., age));
    vec3 lit = uAmb * (.55 + .45 * n) + uSun * dl * (.35 + .65 * n) * .55;
    a *= vC.a * ground; o = vec4(vC.rgb * lit * a, a);
  } else {                                // FIRE: burns from the inside out, cools to soot
    float dens = body * .95 + (n - .5) * 1.45;
    float er = mix(-.05, .95, age * age * .8 + age * .2);
    float a = smoothstep(er, er + .30, dens);
    float heat = clamp((dens - er) * 1.45 + (nn.b - .5) * .55 + (N.y * .0 + .30) - age * 1.45, 0., 1.4);
    vec3 col = vC.rgb;
    vec3 deep = col * col * vec3(.9, .55, .55) + col * .05;
    vec3 e = deep * smoothstep(.02, .30, heat) * 1.3;
    e = mix(e, col * vec3(1., .86, .8) * 3., smoothstep(.22, .66, heat));
    e = mix(e, (col * .55 + vec3(.55, .42, .26)) * 6., smoothstep(.80, 1.25, heat));
    vec3 soot = vec3(.050, .044, .044) * (uAmb * 1.1 + uSun * dl) * (.5 + n);
    a *= vC.a * mix(ground, 1., .25);
    float solid = mix(.55, 1., smoothstep(.1, .5, age));
    o = vec4((e + soot * (1. - smoothstep(0., .3, heat))) * a, a * solid);
  }
  gl_FragColor = o;
}`;

const SPARK_V = COMMON + `
attribute vec4 a0, a1, a2, a3, a4;   // pos birth | vel life | rgb width | gravity drag stretch opaque | floor bounce seed twinkle
varying vec2 vUv; varying vec4 vC; varying float vA, vF;
vec3 at(float t){ vec3 p = motion(a0.xyz, a1.xyz, a3.x, a3.y, t);
  if (p.y < a4.x) p.y = a4.x + (a4.x - p.y) * a4.y * exp(-t * 1.6); return p; }
void main(){
  float t = uTime - a0.w, age = t / a1.w;
  if (age < 0. || age >= 1.) { gl_Position = vec4(0., 0., -2., 1.); return; }
  vec3 p = at(t), q = at(max(t - a3.z, 0.));
  vec3 cv = cameraPosition - p; float d = length(cv);
  vec3 ax = p - q; float len = length(ax);
  float w = a2.w * (1. - age * age * .75), pxw = d * .0011, wide = max(w, pxw);
  vec3 dir = len > 1e-4 ? ax / len : vec3(0., 1., 0.);
  vec3 side = cross(dir, cv / d); float sl = length(side); side = sl > .02 ? side / sl : vec3(1., 0., 0.);
  vec3 up2 = normalize(cross(cv / d, side));
  // capsule: streak plus a round head so end-on sparks still read
  vec3 wp = mix(q, p, position.y * .5 + .5) + side * position.x * wide + up2 * position.y * wide * sign(dot(up2, dir) + 1e-4);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
  vUv = position.xy;
  float tw = mix(1., .35 + .65 * step(.5, fract(a4.z * 13. + t * 19.)), a4.w);
  vC = vec4(a2.rgb * tw * (w / wide) * smoothstep(1.6, 3.6, d) * (1. - fogK(d)), a3.w * smoothstep(1.6, 3.6, d) * (1. - fogK(d))); vA = age; vF = min(1., (w / wide) * dot(vC.rgb, vec3(.5))) ;
}`;
const SPARK_F = `
uniform vec3 uSun, uAmb; varying vec2 vUv; varying vec4 vC; varying float vA, vF;
void main(){
  float x = 1. - abs(vUv.x), tail = smoothstep(-1., .75, vUv.y) * smoothstep(1., .8, vUv.y);
  float g = x * x * tail, core = smoothstep(.55, 1., x) * tail;
  float fade = 1. - vA * vA;
  if (vC.a > .01) { float a = smoothstep(.1, .5, g) * vC.a * fade; gl_FragColor = vec4(vC.rgb * (uAmb + uSun * .8) * a, a); return; }
  vec3 c = vC.rgb * g * fade; float m = max(vC.r, max(vC.g, vC.b));
  c += mix(vC.rgb, vec3(m), .22 * (1. - vA)) * core * fade * 1.1;
  gl_FragColor = vec4(c, clamp(g * 1.6, 0., .75) * fade * vF);
}`;

const RIB_V = COMMON + `
attribute vec4 a0, a1, a2, a3, a4;   // p0 birth0 | p1 birth1 | tan0 width | tan1 life | rgb type(0 ribbon 1 arc)
varying vec2 vUv; varying vec4 vC; varying vec2 vP;
void main(){
  float e = position.y;
  vec3 p = mix(a0.xyz, a1.xyz, e), T = normalize(mix(a2.xyz, a3.xyz, e) + vec3(1e-5));
  float age = (uTime - mix(a0.w, a1.w, e)) / a3.w, old = (uTime - a1.w) / a3.w;
  if (old >= 1. || uTime < a0.w - .001) { gl_Position = vec4(0., 0., -2., 1.); return; }
  age = clamp(age, 0., 1.);
  vec3 cv = cameraPosition - p; float d = length(cv);
  vec3 side = cross(T, cv / d); float sl = length(side); side /= max(sl, .12);
  float w = a2.w * (a4.w > .5 ? 1. - age * .6 : mix(1., .15, age));
  float wide = max(w, d * .0012);
  gl_Position = projectionMatrix * viewMatrix * vec4(p + side * position.x * wide, 1.);
  vUv = vec2(position.x, mix(a0.w, a1.w, e)); vP = vec2(age, a4.w);
  vC = vec4(a4.rgb * (w / wide), smoothstep(2.6, 6., d) * (1. - fogK(d)));
}`;
const RIB_F = `
uniform sampler2D tNoise; uniform float uTime; varying vec2 vUv; varying vec4 vC; varying vec2 vP;
void main(){
  float x = 1. - abs(vUv.x), age = vP.x; vec3 c;
  if (vP.y > .5) {
    float fl = .55 + .45 * step(.4, fract(uTime * 23. + vC.r));
    c = (vC.rgb * x * x * 1.3 + vec3(max(vC.r, max(vC.g, vC.b))) * smoothstep(.72, .95, x) * 1.5) * fl * (1. - age);
  } else {
    float n = texture2D(tNoise, vec2(vUv.x * .22, vUv.y * .9)).r;
    float str = smoothstep(.35, .75, n);
    float body = x * x * (.10 + 1.1 * str), core = smoothstep(.86, 1., x) * (.5 + .5 * str);
    c = (vC.rgb * body * .9 + mix(vC.rgb, vec3(max(vC.r, max(vC.g, vC.b))), .4) * core * 1.1) * (1. - age) * (1. - age);
  }
  gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)) * .55, 0., .6)) * vC.a;
}`;

const SKID_V = COMMON + `
attribute vec4 a0, a1, a2, a3, a4;   // p0 birth0 | p1 birth1 | side0 alpha0 | side1 alpha1 | rgb life
varying vec3 vW; varying float vX, vA; varying vec3 vC;
void main(){
  float e = position.y, age = (uTime - mix(a0.w, a1.w, e)) / a4.w;
  if (uTime < a0.w - .001 || (uTime - a1.w) > a4.w) { gl_Position = vec4(0., 0., -2., 1.); return; }
  vec3 p = mix(a0.xyz, a1.xyz, e) + mix(a2.xyz, a3.xyz, e) * position.x;
  vec4 mv = viewMatrix * vec4(p, 1.); float d = length(mv.xyz); mv.xyz *= .996;
  gl_Position = projectionMatrix * mv;
  vX = position.x; vW = p; vC = a4.rgb;
  vA = mix(a2.w, a3.w, e) * (1. - smoothstep(.55, 1., age)) * (1. - fogK(d));
}`;
const SKID_F = `
uniform sampler2D tNoise; uniform vec3 uAmb, uSun; varying vec3 vW; varying float vX, vA; varying vec3 vC;
void main(){
  float n = texture2D(tNoise, vW.xz * .55).r, tread = .72 + .28 * smoothstep(-.35, .35, sin(vX * 11.));
  float a = smoothstep(1., .62, abs(vX) + (n - .5) * .35) * vA * tread * (.7 + .5 * n);
  a = clamp(a, 0., .92); gl_FragColor = vec4(vC * (uAmb + uSun * .6) * a, a);
}`;

const RING_V = COMMON + `
attribute vec4 a0, a1, a2, a3;       // pos birth | up life | rgb size | type seed alpha wall
attribute float part;
varying vec3 vUv; varying vec4 vC; varying vec4 vP;
void main(){
  float t = uTime - a0.w, age = t / a1.w;
  if (age < 0. || age >= 1. || (part > .5 && a3.w <= 0.)) { gl_Position = vec4(0., 0., -2., 1.); return; }
  vec3 U = normalize(a1.xyz), X = normalize(abs(U.y) > .9 ? cross(U, vec3(0., 0., 1.)) : cross(U, vec3(0., 1., 0.))), Z = cross(X, U);
  float R = (1. - exp(-age * 4.2)) / .985;                 // radius of the front, 0..1
  vec3 p = a0.xyz;
  if (part > .5) {
    float h = position.y, s = a2.w * .86 * (R * (1. + h * .10));
    p += (X * position.x + Z * position.z) * s + U * (h * a3.w * (1. - age) * (.4 + .6 * min(age * 8., 1.)) + .02);
  } else p += (X * position.x + Z * position.z) * a2.w + U * .06;
  vec4 mv = viewMatrix * vec4(p, 1.); float d = length(mv.xyz);
  if (part < .5) mv.xyz *= a3.x < .5 ? .97 : .985;          // slides towards the eye along the view ray: same pixels, wins the depth test
  gl_Position = projectionMatrix * mv;
  vUv = vec3(position.x, part > .5 ? position.y : position.z, part > .5 ? atan(position.z, position.x) : 0.);
  vC = vec4(a2.rgb, a3.z * (1. - fogK(d)) * (part > .5 ? smoothstep(3., 8., d) : smoothstep(1.2, 3.5, d))); vP = vec4(age, a3.x + part * 10., a3.y, R);
}`;
const RING_F = `
uniform sampler2D tNoise; uniform vec3 uAmb, uSun; varying vec3 vUv; varying vec4 vC; varying vec4 vP;
void main(){
  float age = vP.x, ty = vP.y, seed = vP.z, R = vP.w * .86; vec4 o;
  if (ty > 9.) {                                            // vertical wall of the shock front
    float a = vUv.z / 6.2831853, h = vUv.y;
    float n = textureLod(tNoise, vec2(a * 6. + seed, h * .25 - age * .9), 0.).r * .6 + textureLod(tNoise, vec2(a * 15., h * .5 - age * 1.8 + seed), 0.).r * .4;
    float f = smoothstep(h * .75 + .12, h * .75 + .5, n + .12) * (1. - h);
    vec3 c = vC.rgb * f * 1.1 + vec3(max(vC.r, max(vC.g, vC.b))) * smoothstep(.12, 0., h) * .22;
    o = vec4(c * (1. - age) * (1. - age), 0.);
  } else {
    float r = length(vUv.xy); if (r > 1.) discard;
    float a = atan(vUv.y, vUv.x) / 6.2831853;
    if (ty < .5) {                                          // SHOCK
      float n = textureLod(tNoise, vec2(a * 7. + seed, r * .25 - age * .25), 0.).r;
      float dd = r - R, w = mix(.10, .035, age);
      float front = dd > 0. ? exp(-dd * dd / (w * w * .06)) : exp(dd / w * .85);
      float trail = dd < 0. ? smoothstep(.40, .75, n) * exp(dd / .28) * .55 : 0.;
      vec3 c = vC.rgb * (front + trail) + vec3(max(vC.r, max(vC.g, vC.b))) * pow(front, 6.) * .28;
      o = vec4(c * pow(1. - age, 1.6), 0.);
    } else if (ty < 1.5) {                                  // SCORCH with cooling cracks
      vec4 n = texture2D(tNoise, vUv.xy * .34 + seed);
      float e = 1. - smoothstep(.30, .98, r + (n.r - .5) * .75);
      float al = e * .86 * (1. - smoothstep(.6, 1., age));
      float cr = smoothstep(.80, .97, n.g) * smoothstep(.9, .2, r) * pow(max(1. - age * 1.7, 0.), 2.);
      o = vec4(vec3(.012, .010, .010) * al + vC.rgb * cr * 3.2, al);
    } else {                                                // SWIRL: collapsing pickup ring
      float R2 = mix(.9, .1, pow(age, .6)), dd = abs(r - R2);
      float arms = .45 + .55 * smoothstep(.2, .9, sin((a * 6.2831853 + r * 5. + age * 9.) * 3.));
      o = vec4(vC.rgb * exp(-dd * 17.) * arms * sin(min(age * 3.6, 1.) * 1.5708) * (1. - age * age), 0.);
    }
  }
  if (ty < .5 || ty > 1.5) o.a = clamp(max(o.r, max(o.g, o.b)) * .5, 0., .75);
  gl_FragColor = o * vC.a;
}`;

const JET_V = COMMON + `
attribute vec4 a0, a1, a2;           // pos power | dir len | rgb seed
attribute float slice;               // -1 side ribbon, else position of the disc 0..1
varying vec2 vUv; varying vec4 vC; varying vec4 vP;
float prof(float u){ return (.55 + .9 * smoothstep(0., .16, u)) * pow(max(1. - u, 0.), .62) + .02; }
void main(){
  float pw = a0.w; vec3 cv = cameraPosition - a0.xyz; float d = length(cv); vec3 V = cv / d;
  float fl = 1. + .10 * sin(uTime * 71. + a2.w * 9.) + .07 * sin(uTime * 113. + a2.w * 5.);
  float L = a1.w * fl, rad = .235 * (.62 + .5 * pw), endon = abs(dot(a1.xyz, V)); vec3 wp;
  if (slice < -.5) {
    vec3 side = normalize(cross(a1.xyz, V) + 1e-5); float u = position.y;
    wp = a0.xyz + a1.xyz * (u * L - .03) + side * position.x * rad * 1.9;
    vUv = vec2(position.x, u); vP = vec4(-1., smoothstep(1., .72, endon), pw, a2.w);
  } else {
    float u = slice; vec3 X = normalize(cross(V, vec3(0., 1., 0.))), Y = cross(X, V);
    float R = rad * prof(u) * 1.6;
    wp = a0.xyz + a1.xyz * u * L + (X * position.x + Y * (position.y * 2. - 1.)) * R;
    vUv = vec2(position.x, position.y * 2. - 1.); vP = vec4(u, mix(.10, .68, smoothstep(.55, .95, endon)), pw, a2.w);
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
  vC = vec4(a2.rgb, (1. - fogK(d)) * smoothstep(1.4, 3., d));
}`;
const JET_F = `
uniform sampler2D tNoise; uniform float uTime; varying vec2 vUv; varying vec4 vC; varying vec4 vP;
void main(){
  float u, x, pw = vP.z; vec3 c;
  vec3 hot = mix(vec3(1., .86, .62), vec3(.55, .85, 1.25), smoothstep(.35, 1., pw));
  if (vP.x < -.5) {
    u = vUv.y; x = abs(vUv.x);
    float n = texture2D(tNoise, vec2(vUv.x * .22 + vP.w, u * .42 - uTime * 2.1)).r;
    float R = ((.55 + .9 * smoothstep(0., .16, u)) * pow(max(1. - u, 0.), .62) + .02) * .52 * (.72 + .6 * n);
    float env = smoothstep(R, R * .15, x);
    float k = 4.5, ph = fract(u * k), tri = abs(ph - .5) * 2.;           // shock cells: X-shaped pinches
    float cell = smoothstep(.30, .0, abs(x / max(R, .02) - tri * .62)) * (1. - u) ;
    float dia = exp(-pow((ph - .5) * 5.2, 2.)) * smoothstep(R * .62, 0., x) * smoothstep(1., .25, u);
    float core = smoothstep(R * .55, 0., x) * smoothstep(.95, .1, u);
    c = vC.rgb * env * (1.3 - u) * .62 + hot * core * .22 + hot * (dia * 4.6 + cell * env * .55) * (.4 + .6 * pw);
  } else {
    float r = length(vUv); if (r > 1.) discard; u = vP.x;
    float ring = exp(-pow((r - .48) * 7., 2.)) * .55 * step(u, .2);
    float ph = fract(u * 4.5), dia = exp(-pow((ph - .5) * 5.2, 2.)) * step(.05, u);
    c = vC.rgb * (pow(1. - r, 1.8) * .42 + ring * .8) * (1.2 - u) + hot * (pow(max(1. - r * 1.7, 0.), 2.) * .28 + pow(max(1. - r * 2.3, 0.), 1.5) * dia * 2.6) * (1.1 - u);
  }
  gl_FragColor = vec4(c * vP.y * vC.a * (.45 + .75 * pw), 0.);
}`;

const DEB_V = COMMON + `
attribute vec4 a0, a1, a2, a3, a4;   // pos birth | vel life | rgb size | gravity drag floor seed | scale hot(-1 = confetti)
varying vec3 vN, vC, vE; varying vec3 vW;
mat3 rot(vec3 a, float t){ float c = cos(t), s = sin(t), i = 1. - c;
  return mat3(c+a.x*a.x*i, a.x*a.y*i+a.z*s, a.x*a.z*i-a.y*s, a.x*a.y*i-a.z*s, c+a.y*a.y*i, a.y*a.z*i+a.x*s, a.x*a.z*i+a.y*s, a.y*a.z*i-a.x*s, c+a.z*a.z*i); }
void main(){
  float t = uTime - a0.w, age = t / a1.w;
  if (age < 0. || age >= 1.) { gl_Position = vec4(0., 0., -2., 1.); return; }
  float hot = a4.w, sd = a3.w; vec3 p = motion(a0.xyz, a1.xyz, a3.x, a3.y, t);
  float low = a3.z - p.y;
  if (low > 0.) p.y = a3.z + (hot < 0. ? 0. : abs(sin(min(low * .55, 3.1416))) * exp(-low * .35) * 1.1);   // damped hops, then rest
  if (hot < 0.) { p.x += sin(t * 3.1 + sd * 50.) * .35; p.z += cos(t * 2.6 + sd * 31.) * .35; }
  vec3 ax = normalize(vec3(sin(sd * 91.), cos(sd * 57.), sin(sd * 23. + 1.)) + .01);
  mat3 M = rot(ax, sd * 6.3 + (hot < 0. ? t * (7. + sd * 9.) : (6. + sd * 15.) * (1. - exp(-t * .9))));
  float s = a2.w * smoothstep(1., .82, age) * smoothstep(1.2, 3.2, distance(cameraPosition, p));
  vec3 wp = p + M * (position * a4.xyz * s);
  vN = M * (normal / a4.xyz); vC = a2.rgb; vW = wp;
  vE = hot < 0. ? vec3(0.) : hot * vec3(5., 1.15, .16) * exp(-t * 2.1) ;
  vec4 mv = viewMatrix * vec4(wp, 1.); gl_Position = projectionMatrix * mv;
}`;
const DEB_F = `
uniform vec3 uSun, uAmb, uSunDir; varying vec3 vN, vC, vE; varying vec3 vW;
void main(){ vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW); if (dot(N, V) < 0.) N = -N;
  vec3 c = vC * (uAmb * (.7 + .3 * N.y) + uSun * max(dot(N, uSunDir), 0.)) + vE * smoothstep(.45, .8, fract(dot(floor(vN * 3.1), vec3(.37, .71, .53)))) ;
  gl_FragColor = vec4(c, 1.); }`;

// ------------------------------------------------------------------ ring-buffer instance pool
class Pool {
  constructor(fx, cap, vecs, baseGeo, vs, fs, order, solid) {
    this.cap = cap; this.st = vecs * 4; this.i = 0; this.used = 0; this.until = 0;
    this.a = new Float32Array(cap * this.st);
    for (let k = 0; k < cap; k++) this.a[k * this.st + 3] = -1e4;
    this.buf = new THREE.InstancedInterleavedBuffer(this.a, this.st, 1); this.buf.setUsage(THREE.DynamicDrawUsage);
    const g = this.geo = new THREE.InstancedBufferGeometry();
    g.index = baseGeo.index; for (const n in baseGeo.attributes) g.setAttribute(n, baseGeo.attributes[n]);
    for (let v = 0; v < vecs; v++) g.setAttribute('a' + v, new THREE.InterleavedBufferAttribute(this.buf, 4, v * 4));
    g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({
      uniforms: fx.u, vertexShader: vs, fragmentShader: fs, transparent: !solid, depthWrite: !!solid, side: THREE.DoubleSide, toneMapped: false,
      blending: solid ? THREE.NoBlending : THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.visible = false;
    this.mesh.matrixAutoUpdate = false; this.mesh.name = 'fx' + order; fx.group.add(this.mesh);
    this.ranges = Array.from({ length: 48 }, () => ({ start: 0, count: 0 })); this.nr = 0; this.full = false; this.clean = false;
    this.mesh.onAfterRender = () => { this.clean = true; };
  }
  touch(i) {                                   // mark instance i for upload, merging neighbours
    const s = i * this.st, r = this.nr ? this.ranges[this.nr - 1] : null;
    if (r && s === r.start + r.count) r.count += this.st;
    else if (r && s >= r.start && s < r.start + r.count) return;
    else if (this.nr < 48) { const q = this.ranges[this.nr++]; q.start = s; q.count = this.st; } else this.full = true;
  }
  next(end) {                                  // returns float offset of a fresh instance that lives until `end`
    const i = this.i; this.i = (i + 1) % this.cap; if (i >= this.used) this.used = i + 1;
    if (end > this.until) this.until = end;
    this.touch(i); return i * this.st;
  }
  flush(now) {
    const b = this.buf;
    if (this.nr) {
      b.updateRanges.length = 0;               // if the last batch never reached the GPU (not drawn), send everything
      if (this.clean && !this.full) for (let k = 0; k < this.nr; k++) b.updateRanges.push(this.ranges[k]);
      this.clean = false;
      b.needsUpdate = true; this.nr = 0; this.full = false;
    }
    this.geo.instanceCount = this.used; this.mesh.visible = now < this.until;
  }
  clear() { for (let k = 0; k < this.cap; k++) { this.a[k * this.st + 3] = -1e4; } this.i = this.used = 0; this.until = 0; this.buf.updateRanges.length = 0; this.clean = false; this.nr = 0; this.buf.needsUpdate = true; this.mesh.visible = false; }
  dispose() { this.geo.dispose(); this.mat.dispose(); this.mesh.removeFromParent(); }
}

const geoFrom = (attrs, index) => { const g = new THREE.BufferGeometry(); for (const k in attrs) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(attrs[k][0]), attrs[k][1])); if (index) g.setIndex(index); return g; };

// Finds the velocity of emitters that are only known by their position from call to call.
class Tracker {
  constructor(n) { this.e = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: -9, born: -9, ok: false, fresh: true, pw: 0, c: null, dx: 0, dy: 0, dz: 0 })); }
  // entry for this emitter; entry.ok = velocity known, entry.fresh = first call in a while
  hit(p, now, window) {
    let best = null, bd = 1e9, old = this.e[0];
    for (let i = 0; i < this.e.length; i++) {
      const e = this.e[i], dt = now - e.t; if (e.t < old.t) old = e;
      if (dt <= 0 || dt > window) continue;
      const x = p.x - e.x - e.vx * dt, y = p.y - e.y - e.vy * dt, z = p.z - e.z - e.vz * dt, d = x * x + y * y + z * z;
      if (d < bd && d < (e.ok ? 2.2 : 9)) { bd = d; best = e; }
    }
    if (!best) { best = old; best.ok = false; best.fresh = true; best.born = now; best.vx = best.vy = best.vz = 0; }
    else { const dt = now - best.t, a = best.ok ? .5 : 1; best.vx += ((p.x - best.x) / dt - best.vx) * a; best.vy += ((p.y - best.y) / dt - best.vy) * a; best.vz += ((p.z - best.z) / dt - best.vz) * a; best.ok = true; best.fresh = false; }
    best.x = p.x; best.y = p.y; best.z = p.z; best.t = now; return best;
  }
}

// ------------------------------------------------------------------ item geometry builder: everything merges into one mesh
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.r = []; this.m = []; this.s = []; }
  // o: c colour, r rim colour, e emissive, g gloss, k lava cracks, w type, spin [x,y,z,speed], smooth, warp fn(v)
  add(geo, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, src = g.attributes.normal, mat = o.m || new THREE.Matrix4();
    const c = lin(o.c || '#888'), r = lin(o.r || '#000'), sp = o.spin || [0, 1, 0, 0], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mat);
    for (let i = 0; i < P.count; i += 3) {
      for (let k = 0; k < 3; k++) { v[k].fromBufferAttribute(P, i + k); if (o.warp) o.warp(v[k]); v[k].applyMatrix4(mat); }
      a.subVectors(v[1], v[0]); b.subVectors(v[2], v[0]); a.cross(b).normalize();
      for (let k = 0; k < 3; k++) {
        if (o.w) b.fromBufferAttribute(src, i + k); else if (o.smooth) b.fromBufferAttribute(src, i + k).applyMatrix3(nm).normalize(); else b.copy(a);
        this.p.push(v[k].x, v[k].y, v[k].z); this.n.push(b.x, b.y, b.z);
        const t = o.fade ? o.fade(v[k]) : 1;
        this.c.push(c.r * t, c.g * t, c.b * t); this.r.push(r.r, r.g, r.b);
        this.m.push((o.e || 0) * t, o.g ?? .4, o.k || 0, o.w || 0); this.s.push(sp[0], sp[1], sp[2], sp[3]);
      }
    }
    return this;
  }
  geo() { return geoFrom({ position: [this.p, 3], normal: [this.n, 3], color: [this.c, 3], aRim: [this.r, 3], aMat: [this.m, 4], aSpin: [this.s, 4] }); }
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion();
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

const ITEM_V = COMMON + `
attribute vec3 color, aRim; attribute vec4 aMat, aSpin;
#ifdef INST
attribute vec4 i0, i1;               // pos scale | up seed
#endif
uniform float uSpin, uLift, uBob, uGrow;
varying vec3 vN, vW, vO, vC, vR; varying vec4 vM; varying float vF, vS; varying vec2 vU;
vec3 rotA(vec3 v, vec3 a, float t){ float c = cos(t), s = sin(t); return v * c + cross(a, v) * s + a * dot(a, v) * (1. - c); }
void main(){
  float seed = 0.;
  #ifdef INST
  seed = i1.w; if (i0.w <= .001) { gl_Position = vec4(0., 0., -2., 1.); return; }
  #endif
  vec3 p = position, n = normal; float bill = step(.5, aMat.w);
  if (aSpin.w != 0. && bill < .5) { float a = uTime * aSpin.w + seed * 6.28; p = rotA(p, normalize(aSpin.xyz), a); n = rotA(n, normalize(aSpin.xyz), a); }
  float a = uTime * uSpin + seed * 6.28; if (bill > .5) { p = vec3(0., normal.y, 0.); }
  p = rotA(p, vec3(0., 1., 0.), a); n = rotA(n, vec3(0., 1., 0.), a);
  p.y += uBob * sin(uTime * 2.3 + seed * 6.28);
  // small things grow gently with distance so they stay legible at racing speed
  #ifdef INST
  vec3 org = i0.xyz;
  #else
  vec3 org = modelMatrix[3].xyz;
  #endif
  float far = uGrow * clamp((distance(cameraPosition, org) - 10.) / 40., 0., 1.), sc = 1. + far * .8; p *= sc; if (bill > .5) sc *= 1. + far * .5;
  #ifdef INST
  vec3 U = normalize(i1.xyz), X = normalize(cross(abs(U.z) > .9 ? vec3(1., 0., 0.) : U, abs(U.z) > .9 ? U : vec3(0., 0., 1.))), Z = cross(X, U);
  mat3 B = mat3(X, U, Z); p = i0.xyz + B * (p * i0.w); n = B * n; sc *= i0.w;
  #endif
  vec4 w = modelMatrix * vec4(p, 1.); vec4 mv = viewMatrix * w;
  if (bill > .5) mv.xy += position.xy * sc * length(modelMatrix[1].xyz);
  gl_Position = projectionMatrix * mv;
  vN = normalize(mat3(modelMatrix) * n); vW = w.xyz; vO = position; vC = color; vR = aRim; vM = aMat; vU = position.xy; vS = seed;
  vF = fogK(-mv.z); if (bill > .5) vO.x = normal.y + position.y * sc + uLift;   // height over the road, to fade the halo there
}`;
const ITEM_FC = `
uniform sampler2D tNoise; uniform vec3 uSun, uAmb, uSunDir, uFogCol; uniform float uTime;
varying vec3 vN, vW, vO, vC, vR; varying vec4 vM; varying float vF, vS; varying vec2 vU;
vec3 env(vec3 r){ vec3 sky = uAmb * mix(vec3(.25), vec3(1.7), smoothstep(-.15, .55, r.y)) + vec3(.35) * smoothstep(.05, .0, abs(r.y - .22)) ;
  return sky + uSun * (pow(max(dot(r, uSunDir), 0.), 60.) * 5. + pow(max(dot(r, uSunDir), 0.), 6.) * .4); }
`;
const ITEM_F = ITEM_FC + `
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float nv = max(dot(N, V), 0.);
  vec3 base = vC; float g = vM.y;
  vec3 c = base * (uAmb * (.65 + .35 * N.y) + uSun * max(dot(N, uSunDir), 0.)) * (1. - g * .55);
  c += env(reflect(-V, N)) * g * mix(vec3(.10), base * 1.3 + .05, g) * (.45 + 1.1 * pow(1. - nv, 4.));
  c += vR * (pow(1. - nv, 2.6) * 1.35 + .03);
  if (vM.z > 0.) { vec4 n = texture2D(tNoise, vO.xy * .55 + vO.z * .31 + vec2(0., uTime * .01));
    float br = .7 + .3 * sin(uTime * 3. + vS * 6.28 + vO.y * 4.);
    c = c * (1. - .4 * smoothstep(.6, .9, n.g)) + vR * (smoothstep(.62, .95, n.g) * 7. * br + smoothstep(.55, .85, n.r) * .6) * vM.z; }
  c += vC * vM.x * (.88 + .12 * sin(uTime * 7. + vO.y * 3.));
  gl_FragColor = vec4(mix(c, uFogCol, vF), 1.);
}`;
const GLASS_F = ITEM_FC + `
void main(){
  vec4 o; float w = vM.w;
  if (w > 1.5) {                                        // inner flame
    vec2 q = vU / vM.y; float up = q.y * .5 + .5;
    float n = texture2D(tNoise, vec2(q.x * .22 + vS, q.y * .20 - uTime * .85)).r, n2 = texture2D(tNoise, vec2(q.x * .5 - vS, q.y * .42 - uTime * 1.5)).b;
    float x = abs(q.x + (n - .5) * .9 * up); float wd = .62 * pow(max(1. - up, 0.), .7) * smoothstep(-.02, .22, up);
    float f = smoothstep(wd, wd * .1, x + (n2 - .5) * .30 * up);
    o = vec4(mix(vC, vec3(1.15, .52, .10), smoothstep(.55, 1., f) * (1. - up)) * f * vM.x, f * .85);
  } else if (w > .5) {                                  // halo
    float r = length(vU) / vM.y; float h = pow(max(1. - r, 0.), 2.6);
    o = vec4(vC * h * vM.x * (.9 + .1 * sin(uTime * 5. + vS * 9.)), 0.) * smoothstep(-.02, .7, vO.x);
  } else {                                              // crystal
    vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.) N = -N; float nv = dot(N, V), fr = pow(1. - nv, 2.5);
    vec3 irid = .5 + .5 * cos(6.2832 * (nv * 1.1 + vec3(.0, .33, .62)) + vO.y * 2.);
    vec3 c = env(reflect(-V, N)) * (.02 + .38 * fr) * vM.y + vC * (fr * 1.1 + .05) + irid * vC * .16 * vM.y;
    float n = texture2D(tNoise, vO.xy * .42 + vO.z * .37).g; c += vR * smoothstep(.90, .985, n) * vM.x;
    float a = clamp(.10 + fr * .75, 0., .85); o = vec4(c, a);
  }
  o.rgb = mix(o.rgb, uFogCol * o.a, vF); if (o.a < .001) o.rgb *= 1. - vF; gl_FragColor = o;
}`;

const TYPES = { SMOKE: 0, FIRE: 1, GLOW: 2, FLASH: 3 };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0);

// Module-level factories: they belong to the most recently created FX.
let _live = null;
export const makeItemMesh = (id) => _live.makeItemMesh(id);
export const makeInstanced = (id, count) => _live.makeInstanced(id, count);

export class FX {
  constructor(scene, quality = 1) {
    _live = this;
    this.scene = scene; this.q = quality; this.t = 1; this.dt = 1 / 60; this.k = [.45, .75, 1][quality] ?? 1; // k scales counts
    this.group = new THREE.Group(); this.group.name = 'fx'; this.group.matrixAutoUpdate = false; scene.add(this.group);
    this.sunDir = new THREE.Vector3(.4, .75, .5).normalize();
    this.u = {
      uTime: { value: 1 }, tNoise: { value: noiseTexture() }, uFog: { value: new THREE.Vector4() }, uFogCol: { value: new THREE.Color(0, 0, 0) },
      uSunDir: { value: this.sunDir }, uSun: { value: new THREE.Color(1.6, 1.45, 1.25) }, uAmb: { value: new THREE.Color(.42, .45, .55) },
    };
    this.skidColor = new THREE.Color(.012, .011, .012);
    const Q = quality, quad = geoFrom({ position: [[-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3] }, [0, 1, 2, 0, 2, 3]);
    const strip = geoFrom({ position: [[-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3] }, [0, 1, 2, 0, 2, 3]);
    // decal quad + open cylinder wall
    const rp = [-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], rt = [0, 0, 0, 0], ri = [0, 2, 1, 0, 3, 2], SEG = [24, 40, 56][Q] ?? 56;
    for (let i = 0; i <= SEG; i++) { const a = -PI + i / SEG * TAU * .99999; rp.push(cos(a), 0, sin(a), cos(a), 1, sin(a)); rt.push(1, 1); if (i < SEG) { const b = 4 + i * 2; ri.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const ring = geoFrom({ position: [rp, 3], part: [rt, 1] }, ri);
    // jet: one side ribbon and a stack of discs so it has volume when seen from behind
    const DN = [4, 6, 8][Q] ?? 8, jp = [], js = [], ji = [];
    for (let i = -1; i < DN; i++) { const b = jp.length / 3; jp.push(-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0); const s = i < 0 ? -1 : i / DN; js.push(s, s, s, s); ji.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const jet = geoFrom({ position: [jp, 3], slice: [js, 1] }, ji);
    const chunk = new THREE.IcosahedronGeometry(1, 0); { const P = chunk.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), f = .72 + .5 * abs(sin(x * 5.1 + y * 9.7 + z * 3.3)); P.setXYZ(i, x * f, y * f, z * f); } chunk.computeVertexNormals(); chunk.deleteAttribute('uv'); }
    this.base = [quad, strip, ring, jet, chunk];
    const c = (a) => a[Q] ?? a[2];
    this.skids = new Pool(this, c([260, 700, 1400]), 5, strip, SKID_V, SKID_F, 2);
    this.rings = new Pool(this, c([20, 36, 48]), 4, ring, RING_V, RING_F, 3);
    this.debris = new Pool(this, c([90, 200, 380]), 5, chunk, DEB_V, DEB_F, 0, true);
    this.puffs = new Pool(this, c([340, 800, 1500]), 5, quad, PUFF_V, PUFF_F, 10);
    this.ribs = new Pool(this, c([420, 900, 1600]), 5, strip, RIB_V, RIB_F, 11);
    this.jets = new Pool(this, c([48, 64, 64]), 3, jet, JET_V, JET_F, 12);
    this.sparks = new Pool(this, c([700, 1700, 3200]), 5, quad, SPARK_V, SPARK_F, 13);
    this.pools = [this.skids, this.rings, this.debris, this.puffs, this.ribs, this.jets, this.sparks];
    this.tDrift = new Tracker(32); this.tJet = new Tracker(c([48, 64, 64])); this.tOnce = new Tracker(24); this.trails = new Map(); this.marks = new Map();
    this.meteors = []; this.items = []; this._sun = null; this._lt = 0; this.cam = new THREE.Vector3(); this.cam2 = new THREE.Vector3(); this.hasCam = false;
    this.geos = new Map(); this.own = [];
    this._mats();
  }

  // ---------------------------------------------------------------- low level emitters
  // how many particles this frame for a per-second rate
  _n(rate, pos) {
    let r = rate * this.k * this.dt;
    if (pos && this.hasCam) { const d = min(pos.distanceToSquared(this.cam), pos.distanceToSquared(this.cam2)); if (d > 32400) return 0; if (d > 3600) r *= 3600 / d; }
    return (r + R()) | 0;
  }
  puff(ty, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, grav, drag, alpha, floor, spin, delay) {
    const t = this.t + (delay || 0), P = this.puffs, a = P.a; let o = P.next(t + life);
    a[o++] = x; a[o++] = y; a[o++] = z; a[o++] = t; a[o++] = vx; a[o++] = vy; a[o++] = vz; a[o++] = life;
    a[o++] = r; a[o++] = g; a[o++] = b; a[o++] = s0; a[o++] = s1; a[o++] = grav; a[o++] = drag; a[o++] = R();
    a[o++] = ty; a[o++] = alpha; a[o++] = floor; a[o] = spin;
  }
  spark(x, y, z, vx, vy, vz, life, w, r, g, b, grav, drag, stretch, floor, bounce, twinkle, opaque, delay) {
    const t = this.t + (delay || 0), P = this.sparks, a = P.a; let o = P.next(t + life);
    a[o++] = x; a[o++] = y; a[o++] = z; a[o++] = t; a[o++] = vx; a[o++] = vy; a[o++] = vz; a[o++] = life;
    a[o++] = r; a[o++] = g; a[o++] = b; a[o++] = w; a[o++] = grav; a[o++] = drag; a[o++] = stretch; a[o++] = opaque || 0;
    a[o++] = floor; a[o++] = bounce; a[o++] = R(); a[o] = twinkle || 0;
  }
  chunk(x, y, z, vx, vy, vz, life, s, r, g, b, grav, drag, floor, sx, sy, sz, hot) {
    const t = this.t, P = this.debris, a = P.a; let o = P.next(t + life);
    a[o++] = x; a[o++] = y; a[o++] = z; a[o++] = t; a[o++] = vx; a[o++] = vy; a[o++] = vz; a[o++] = life;
    a[o++] = r; a[o++] = g; a[o++] = b; a[o++] = s; a[o++] = grav; a[o++] = drag; a[o++] = floor; a[o++] = R();
    a[o++] = sx; a[o++] = sy; a[o++] = sz; a[o] = hot;
  }
  ring(ty, pos, up, life, size, r, g, b, alpha, wall, delay) {
    const t = this.t + (delay || 0), P = this.rings, a = P.a; let o = P.next(t + life);
    a[o++] = pos.x; a[o++] = pos.y; a[o++] = pos.z; a[o++] = t; a[o++] = up.x; a[o++] = up.y; a[o++] = up.z; a[o++] = life;
    a[o++] = r; a[o++] = g; a[o++] = b; a[o++] = size; a[o++] = ty; a[o++] = R(); a[o++] = alpha; a[o] = wall;
  }
  // jagged lightning between two points
  arc(x0, y0, z0, x1, y1, z1, col, gain, width, life, segs, jag) {
    const P = this.ribs, a = P.a, t = this.t; let px = x0, py = y0, pz = z0;
    for (let i = 1; i <= segs; i++) {
      const f = i / segs, j = i === segs ? 0 : jag, nx = x0 + (x1 - x0) * f + S1() * j, ny = y0 + (y1 - y0) * f + S1() * j, nz = z0 + (z1 - z0) * f + S1() * j;
      const dx = nx - px, dy = ny - py, dz = nz - pz; let o = P.next(t + life);
      a[o++] = px; a[o++] = py; a[o++] = pz; a[o++] = t; a[o++] = nx; a[o++] = ny; a[o++] = nz; a[o++] = t;
      a[o++] = dx; a[o++] = dy; a[o++] = dz; a[o++] = width; a[o++] = dx; a[o++] = dy; a[o++] = dz; a[o++] = life;
      a[o++] = col.r * gain; a[o++] = col.g * gain; a[o++] = col.b * gain; a[o] = 1;
      px = nx; py = ny; pz = nz;
    }
  }

  // ---------------------------------------------------------------- driving
  // dirVel: velocity of the shower (world). Tier 1 thin needles low to the ground, 2 a grinding fan with embers, 3 a tall plume with lightning.
  driftSpark(pos, dv, tier) {
    tier = tier < 1 ? 1 : tier > 3 ? 3 : tier | 0;
    const c = TIERS[tier], sp = dv.length(), w = this.tDrift.hit(pos, this.t, .12), ix = w.vx * .52, iy = w.vy * .5, iz = w.vz * .52, n = this._n([0, 210, 340, 520][tier], pos), fl = pos.y + .02;
    const spread = [0, 2.8, 4.6, 5.8][tier], up = [0, 1.8, 3.6, 6.2][tier], I = [0, 5, 4.6, 4.4][tier], L = [0, .34, .48, .66][tier], W = [0, .013, .018, .020][tier];
    for (let i = 0; i < n; i++) {
      const u = R(), f = .45 + .75 * R(), s = spread * (.5 + sp * .04);
      this.spark(pos.x + S1() * .07, pos.y + .04, pos.z + S1() * .07, ix + dv.x * f + S1() * s, iy + dv.y * f + up * (.25 + u * u * 1.25), iz + dv.z * f + S1() * s,
        L * RR(.5, 1.25), W * RR(.7, 1.5), c.r * I, c.g * I, c.b * I, -15, 1.1, [0, .022, .028, .030][tier], fl, .55, 0, 0, -R() * this.dt);
    }
    if (this._n([0, 16, 24, 30][tier], pos)) this.puff(TYPES.GLOW, pos.x, pos.y + .12, pos.z, w.vx, .1, w.vz, .07, [0, .42, .62, .8][tier], [0, .55, .85, 1.15][tier], c.r * 1.7, c.g * 1.7, c.b * 1.7, 0, 0, 1, pos.y - .05, 0);
    if (tier >= 2) {
      if (this._n(34, pos)) this.puff(TYPES.FIRE, pos.x, pos.y + .10, pos.z, ix + dv.x * .12 + S1(), .8 + R() * 1.2, iz + dv.z * .12 + S1(), RR(.10, .18), .10, tier === 3 ? .30 : .24, c.r * .7, c.g * .7, c.b * .7, 2, 2, .4, fl - .3, S1() * 5);
    }
    if (tier === 3) {
      if (this._n(30, pos)) { const a = R() * TAU, r = RR(.5, 1.05); this.arc(pos.x, pos.y + .08, pos.z, pos.x + cos(a) * r, pos.y + RR(.05, .8), pos.z + sin(a) * r, c, 5, .028, .085, 5, .13); }
      const m = this._n(46, pos);      // big slow diamonds hanging in the wake
      for (let i = 0; i < m; i++) this.spark(pos.x, pos.y + .1, pos.z, ix + dv.x * .4 + S1() * 2.4, RR(2, 5.6), iz + dv.z * .4 + S1() * 2.4, RR(.5, .85), .055, c.r * 5, c.g * 5, c.b * 5, -9, 1.6, .012, fl, .5, 1, 0, 0);
    }
  }
  tireSmoke(pos, vel) {
    const n = this._n(30, pos);
    for (let i = 0; i < n; i++) this.puff(TYPES.SMOKE, pos.x + S1() * .12, pos.y + .12, pos.z + S1() * .12, vel.x * .35 + S1() * .7, vel.y * .3 + RR(.3, 1), vel.z * .35 + S1() * .7,
      RR(.55, 1.05), .22, RR(.9, 1.55), .62, .62, .66, .7, 1.8, .34, pos.y - .12, S1() * 1.4);
  }
  dust(pos, vel, hex = '#8a7560') {
    const c = lin(hex), n = this._n(34, pos);
    for (let i = 0; i < n; i++) this.puff(TYPES.SMOKE, pos.x + S1() * .2, pos.y + .1, pos.z + S1() * .2, vel.x * .4 + S1() * 1.3, vel.y * .3 + RR(.6, 2.2), vel.z * .4 + S1() * 1.3,
      RR(.5, 1.2), .25, RR(1, 1.9), c.r, c.g, c.b, -.5, 1.9, .55, pos.y - .1, S1());
    if (this._n(16, pos)) this.chunk(pos.x, pos.y + .08, pos.z, vel.x * .5 + S1() * 2, RR(1.5, 4.5), vel.z * .5 + S1() * 2, .8, RR(.025, .07), c.r * .6, c.g * .6, c.b * .6, -16, .2, pos.y, 1, .7, .9, 0);
  }
  // vel: world velocity of the burning gas. The flame points along the gas velocity relative to the moving exhaust, so both
  // "a bit slower than the kart" and "straight backwards" work. The jet stays lit for 60 ms after a call, gliding along.
  boostFlame(pos, vel, power = 1, hex = '#ff7a1c') {
    power = min(max(power, 0), 1.35); if (power < .02) return;
    const e = this.tJet.hit(pos, this.t, .12); e.pw = power; e.c = lin(hex); if (!e.ok) return;
    let dx = vel.x - e.vx, dy = vel.y - e.vy, dz = vel.z - e.vz; const l = sqrt(dx * dx + dy * dy + dz * dz); if (l < .05) { e.pw = 0; return; }
    dx /= l; dy /= l; dz /= l; e.dx = dx; e.dy = dy; e.dz = dz; const c = e.c, ix = e.vx * .8, iy = e.vy * .8, iz = e.vz * .8;
    const n = this._n(14 * power, pos);
    for (let i = 0; i < n; i++) { const s = RR(3, 7); this.puff(TYPES.FIRE, pos.x + dx * .7, pos.y + dy * .7, pos.z + dz * .7, ix + dx * s + S1() * .5, iy + dy * s + .3, iz + dz * s + S1() * .5, RR(.12, .22), .10, RR(.2, .34), c.r * .5, c.g * .5, c.b * .5, 1.5, 2.5, .35, -1e3, S1() * 6); }
    const m = this._n(80 * power, pos);
    for (let i = 0; i < m; i++) { const s = RR(3, 11); this.spark(pos.x + dx * .3, pos.y + dy * .3, pos.z + dz * .3, ix + dx * s + S1() * 1.7, iy + dy * s + S1() * 1.4 + .8, iz + dz * s + S1() * 1.7, RR(.18, .5), RR(.008, .017), c.r * 5, c.g * 5, c.b * 5, -5, 1.4, .02, -1e3, 0, 0, 0, 0); }
  }
  _jets() {
    const P = this.jets, a = P.a, E = this.tJet.e; let n = 0;
    for (let i = 0; i < E.length && n < P.cap; i++) {
      const e = E[i], age = this.t - e.t; if (age > .06 + this.dt || !e.ok || !e.pw) continue;
      const lag = max(age - this.dt, 0), c = e.c, k = min((e.t - e.born) * 9 + .25, 1); let o = n * P.st; P.touch(n); n++;     // the flame punches out over 80 ms
      a[o++] = e.x + e.vx * lag; a[o++] = e.y + e.vy * lag; a[o++] = e.z + e.vz * lag; a[o++] = e.pw; a[o++] = e.dx; a[o++] = e.dy; a[o++] = e.dz; a[o++] = (.45 + 1.55 * e.pw) * k;
      a[o++] = c.r * 1.9; a[o++] = c.g * 1.9; a[o++] = c.b * 1.9; a[o] = i * .37;
    }
    P.used = n; P.until = n ? this.t + 1 : 0;
  }
  _forget() { for (const T of [this.tDrift, this.tJet, this.tOnce]) for (const e of T.e) { e.t = -9; e.ok = false; e.pw = 0; } }
  // Light ribbon. Call every frame while it should grow; it dissolves by itself.
  trail(id, pos, hex, width = .3, life = .55) {
    let s = this.trails.get(id); if (!s) this.trails.set(id, s = { p: new THREE.Vector3(), q: new THREE.Vector3(), tx: 0, ty: 0, tz: 0, t: -9, t0: 0, i: -1 });
    const P = this.ribs, a = P.a, now = this.t, gap = pos.distanceToSquared(s.p);
    if (now - s.t > .15 || gap > 400) { s.p.copy(pos); s.q.copy(pos); s.t = s.t0 = now; s.i = -1; s.tx = s.ty = s.tz = 0; return; }
    const dx = pos.x - s.p.x, dy = pos.y - s.p.y, dz = pos.z - s.p.z, d = sqrt(gap); s.t = now;
    if (d < .02) { return; }
    const nx = dx / d, ny = dy / d, nz = dz / d;
    if (s.i < 0) { s.i = P.i; P.next(now + life); }
    const c = lin(hex); let o = s.i * P.st; P.touch(s.i); if (now + life > P.until) P.until = now + life;
    const h = s.tx || s.ty || s.tz; const t0x = h ? s.tx : nx, t0y = h ? s.ty : ny, t0z = h ? s.tz : nz;
    a[o++] = s.p.x; a[o++] = s.p.y; a[o++] = s.p.z; a[o++] = s.t0; a[o++] = pos.x; a[o++] = pos.y; a[o++] = pos.z; a[o++] = now;
    a[o++] = t0x; a[o++] = t0y; a[o++] = t0z; a[o++] = width; a[o++] = nx; a[o++] = ny; a[o++] = nz; a[o++] = life;
    a[o++] = c.r * 1.5; a[o++] = c.g * 1.5; a[o++] = c.b * 1.5; a[o] = 0;
    if (d > .7 || now - s.t0 > .09) { s.p.copy(pos); s.t0 = now; s.tx = nx; s.ty = ny; s.tz = nz; s.i = -1; }
  }
  // Skid mark. right = kart right vector (its length does not matter). Alternate ids per wheel.
  skid(id, pos, right, on, width = .17) {
    let s = this.marks.get(id); if (!s) this.marks.set(id, s = { p: new THREE.Vector3(), r: new THREE.Vector3(), t: -9, t0: 0, a: 0, i: -1 });
    if (!on) { s.t = -9; return; }
    const P = this.skids, a = P.a, now = this.t; _v.copy(right).normalize().multiplyScalar(width);
    if (now - s.t > .15 || pos.distanceToSquared(s.p) > 100) { s.p.copy(pos); s.r.copy(_v); s.t = s.t0 = now; s.a = 0; s.i = -1; return; }
    s.t = now; const d = pos.distanceTo(s.p); if (d < .03) return;
    const LIFE = [5, 9, 14][this.q] ?? 14, al = min(.85, s.a + d * .8), c = this.skidColor;
    if (s.i < 0) { s.i = P.i; P.next(now + LIFE); }
    let o = s.i * P.st; P.touch(s.i); if (now + LIFE > P.until) P.until = now + LIFE;
    a[o++] = s.p.x; a[o++] = s.p.y + .035; a[o++] = s.p.z; a[o++] = s.t0; a[o++] = pos.x; a[o++] = pos.y + .035; a[o++] = pos.z; a[o++] = now;
    a[o++] = s.r.x; a[o++] = s.r.y; a[o++] = s.r.z; a[o++] = s.a; a[o++] = _v.x; a[o++] = _v.y; a[o++] = _v.z; a[o++] = al;
    a[o++] = c.r; a[o++] = c.g; a[o++] = c.b; a[o] = LIFE;
    if (d > .9) { s.p.copy(pos); s.r.copy(_v); s.t0 = now; s.a = al; s.i = -1; }
  }
  spray(pos, vel) {
    const one = vel.y > 8 && this.tOnce.hit(pos, this.t, .12).fresh, n = one ? 14 : this._n(26, pos), m = one ? 50 : this._n(80, pos), fl = pos.y;   // a strong upward call is a splash
    for (let i = 0; i < n; i++) this.puff(TYPES.SMOKE, pos.x + S1() * .15, pos.y + .1, pos.z + S1() * .15, vel.x * .4 + S1(), vel.y * .4 + RR(.8, 2.4), vel.z * .4 + S1(), RR(.35, .7), .2, RR(.8, 1.4), .78, .88, .95, -3, 1.6, .30, fl - .1, S1());
    for (let i = 0; i < m; i++) this.spark(pos.x, pos.y + .05, pos.z, vel.x * RR(.3, .8) + S1() * 1.8, vel.y * .5 + RR(1.2, 4.5), vel.z * RR(.3, .8) + S1() * 1.8, RR(.3, .6), RR(.012, .03), .8, .92, 1, -14, .4, .022, fl, .1, 0, .75, 0);
  }

  // ---------------------------------------------------------------- events
  // size = blast radius in metres (kart hit 2.5, thumper 6, meteor 12)
  explosion(pos, size = 3, hex = '#ff8a2a') {
    const c = lin(hex), k = this.k, s = size, x = pos.x, y = pos.y, z = pos.z, fl = y;
    // the colour of the item stays in the fire, pulled towards a readable flame hue
    const cr = c.r * .8 + .16, cg = c.g * .8 + .045, cb = c.b * .8 + .01;
    this.puff(TYPES.GLOW, x, y + s * .3, z, 0, 0, 0, .20, s * 2.6, s * 3.4, cr * 5 + 2.4, cg * 5 + 2, cb * 5 + 1.6, 0, 0, 1, fl, 0);
    this.puff(TYPES.FLASH, x, y + s * .35, z, 0, 0, 0, .17, s * 1.2, s * 2.7, cr * 9 + 5, cg * 9 + 5, cb * 9 + 5, 0, 0, 1, fl, 0);
    this.puff(TYPES.GLOW, x, y + s * .3, z, 0, 1, 0, .9, s * 1.6, s * 1.9, cr * .9, cg * .9, cb * .9, 0, 0, 1, fl, 0);
    this.ring(0, pos, _y, .62, s * 1.75, cr * 3.2, cg * 3.2, cb * 3.2, 1, s * .42);
    this.ring(1, pos, _y, 5, s * .95, cr * 1.4, cg * 1.4, cb * 1.4, 1, 0);
    // smoke first in the buffer so the fire is painted over it
    let n = (6 + 12 * k) | 0;
    for (let i = 0; i < n; i++) { const a = R() * TAU, e = R() * .9 + .1, v = s * RR(.7, 1.9), h = cos(e * 1.3);
      this.puff(TYPES.SMOKE, x + cos(a) * s * .3, y + s * .25 * h, z + sin(a) * s * .3, cos(a) * v * (1 - h * .6), v * h * .9 + s * .3, sin(a) * v * (1 - h * .6), RR(1.5, 2.9), s * .35, s * RR(.75, 1.25), .20, .175, .165, s * .22, 1.7, .74, fl - .2, S1() * .5, RR(.10, .34)); }
    // skirt of dust hugging the ground
    n = (5 + 8 * k) | 0;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * .4, v = s * RR(3.6, 5.2); this.puff(TYPES.SMOKE, x + cos(a) * s * .3, y + .2, z + sin(a) * s * .3, cos(a) * v, RR(.2, .8), sin(a) * v, RR(.7, 1.3), s * .16, s * RR(.35, .55), .30, .265, .245, .3, 3.2, .45, fl - .2, S1(), .02); }
    // fireball: dense core plus fast jets that break the silhouette
    n = (9 + 15 * k) | 0;
    for (let i = 0; i < n; i++) { const a = R() * TAU, h = R() * .95, w = sqrt(1 - h * h), v = s * RR(1.2, 3.9);
      this.puff(TYPES.FIRE, x + cos(a) * w * s * .12, y + s * .16 + h * s * .12, z + sin(a) * w * s * .12, cos(a) * w * v, h * v * 1.12, sin(a) * w * v, RR(.5, 1.3), s * .24, s * RR(.46, .88), cr, cg, cb, s * .9, 4.0, .95, fl - .3, S1() * 1.8, R() * .06); }
    n = (4 + 6 * k) | 0;
    for (let i = 0; i < n; i++) { const a = R() * TAU, h = RR(.25, .95), w = sqrt(1 - h * h), v = s * RR(5, 8.5);
      for (let j = 0; j < 4; j++) this.puff(TYPES.FIRE, x, y + s * .15, z, cos(a) * w * v * (1 - j * .17), h * v * (1 - j * .17), sin(a) * w * v * (1 - j * .17), RR(.35, .7), s * .12, s * (.13 + j * .055), cr, cg, cb, -s * .8, 4.2, .95, fl - .3, S1() * 3, 0); }
    n = (22 + 72 * k) | 0;
    for (let i = 0; i < n; i++) { const a = R() * TAU, h = R() * .95, w = sqrt(1 - h * h), v = s * RR(2.6, 8.5);
      this.spark(x, y + .3, z, cos(a) * w * v, h * v, sin(a) * w * v, RR(.45, 1.35), s * RR(.006, .013), cr * 7 + 1.2, cg * 7 + .5, cb * 7, -13, 1.25, .055, fl + .02, .45, R() < .3 ? 1 : 0, 0, 0); }
    n = (6 + 14 * k) | 0;
    for (let i = 0; i < n; i++) { const a = R() * TAU, h = RR(.35, .97), w = sqrt(1 - h * h), v = s * RR(1.7, 4) + 2; this.chunk(x, y + .3, z, cos(a) * w * v, h * v * 1.25, sin(a) * w * v, RR(1.5, 2.7), s * RR(.022, .062), .055, .048, .046, -17, .15, fl, RR(.5, 1), RR(.35, .7), RR(.9, 1.7), R() < .6 ? RR(.4, 1.2) : 0); }
  }
  shockRing(pos, up, size = 8, hex = '#48e0ff') {
    const c = lin(hex), n = (14 + 34 * this.k) | 0; _w.copy(up || _y).normalize();
    this.ring(0, pos, _w, .72, size * 1.16, c.r * 4.2, c.g * 4.2, c.b * 4.2, 1, size * .19);
    this.ring(0, pos, _w, .85, size * .74, c.r * 1.5, c.g * 1.5, c.b * 1.5, 1, 0, .09);
    this.puff(TYPES.GLOW, pos.x, pos.y + .6, pos.z, 0, 0, 0, .28, size * .55, size * .8, c.r * 4, c.g * 4, c.b * 4, 0, 0, 1, pos.y, 0);
    _v.set(_w.y, _w.z, _w.x).cross(_w).normalize(); _x.crossVectors(_w, _v);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * .2, ca = cos(a), sa = sin(a), v = size * RR(2.4, 4), h = RR(.3, 2.6); // sparks ride the front
      this.spark(pos.x, pos.y + .2, pos.z, (_v.x * ca + _x.x * sa) * v + _w.x * h, (_v.y * ca + _x.y * sa) * v + _w.y * h, (_v.z * ca + _x.z * sa) * v + _w.z * h, RR(.3, .65), .035, c.r * 5, c.g * 5, c.b * 5, -4, 3.4, .06, pos.y, .4, 0, 0, 0); }
    if (this.q) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + R(), r = size * .5; this.arc(pos.x, pos.y + .3, pos.z, pos.x + (_v.x * cos(a) + _x.x * sin(a)) * r, pos.y + (_v.y * cos(a) + _x.y * sin(a)) * r + .3, pos.z + (_v.z * cos(a) + _x.z * sin(a)) * r, c, 4, .05, .2, 7, size * .06); }
  }
  pickup(pos, hex = '#ffb347') {
    const c = lin(hex), n = (10 + 16 * this.k) | 0;
    this.puff(TYPES.GLOW, pos.x, pos.y, pos.z, 0, 0, 0, .24, .8, 1.7, c.r * 2.6, c.g * 2.6, c.b * 2.6, 0, 0, 1, pos.y - 1, 0);
    this.puff(TYPES.FLASH, pos.x, pos.y, pos.z, 0, 0, 0, .13, .5, 1.3, c.r * 4 + 1, c.g * 4 + 1, c.b * 4 + 1, 0, 0, 1, pos.y - 1, 0);
    this.ring(2, pos, _y, .45, 2.1, c.r * 3, c.g * 3, c.b * 3, 1, 0);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, v = RR(1.6, 3.6); this.spark(pos.x + cos(a) * .3, pos.y, pos.z + sin(a) * .3, cos(a) * v, RR(2, 6), sin(a) * v, RR(.4, .85), RR(.024, .044), c.r * 4.5, c.g * 4.5, c.b * 4.5, -9, 1.8, .03, -1e3, 0, i % 3 ? 0 : 1, 0, 0); }
  }
  crash(pos, normal) {
    const h = this.tOnce.hit(pos, this.t, .12);
    if (!h.fresh) {   // called every frame (grinding along something): a steady shower instead of repeated bangs
      const m = this._n(150, pos); for (let i = 0; i < m; i++) this.spark(pos.x + S1() * .3, pos.y + .05, pos.z + S1() * .3, h.vx * .6 + S1() * 3, h.vy * .5 + RR(.5, 4), h.vz * .6 + S1() * 3, RR(.25, .6), RR(.012, .022), 7, 3.4, 1, -16, 1, .035, pos.y - 1, .4, 0, 0, 0);
      return;
    }
    const n = (20 + 40 * this.k) | 0; _w.copy(normal || _y).normalize(); const fl = pos.y - .6;
    this.puff(TYPES.FLASH, pos.x, pos.y, pos.z, 0, 0, 0, .10, .5, 1.5, 7, 5.6, 3.6, 0, 0, 1, pos.y - 1, 0);
    this.puff(TYPES.GLOW, pos.x, pos.y, pos.z, 0, 0, 0, .16, 1.1, 1.6, 3, 1.7, .7, 0, 0, 1, pos.y - 1, 0);
    for (let i = 0; i < n; i++) { const v = RR(3, 13); _v.set(S1(), S1() * .8 + .25, S1()).normalize(); const d = _v.dot(_w); if (d < 0) _v.addScaledVector(_w, -2 * d); _v.addScaledVector(_w, .25);
      this.spark(pos.x, pos.y, pos.z, _v.x * v, _v.y * v + 1, _v.z * v, RR(.2, .65), RR(.013, .028), 7, 3.6, 1.1, -16, 1.2, .045, fl, .5, 0, 0, 0); }
    for (let i = 0; i < 7 * this.k + 2; i++) this.chunk(pos.x, pos.y, pos.z, _w.x * RR(1, 5) + S1() * 3, RR(2, 6), _w.z * RR(1, 5) + S1() * 3, RR(.8, 1.4), RR(.04, .10), .10, .095, .10, -17, .1, fl, 1.2, .35, .8, R() < .4 ? .8 : 0);
    for (let i = 0; i < 4; i++) this.puff(TYPES.SMOKE, pos.x, pos.y, pos.z, _w.x * RR(1, 3) + S1(), RR(.3, 1.5), _w.z * RR(1, 3) + S1(), RR(.5, .9), .3, RR(.9, 1.5), .42, .39, .37, .5, 2, .5, fl, S1());
  }
  confetti(pos) {
    const n = (40 + 80 * this.k) | 0, C = this._conf || (this._conf = ['#ffb01f', '#ff3b30', '#29d3c2', '#f7f1e3', '#7a5cff', '#ff5fb0'].map(lin));
    for (let i = 0; i < n; i++) { const c = C[i % 6], a = R() * TAU, v = R() * 5; this.chunk(pos.x + S1() * .3, pos.y, pos.z + S1() * .3, cos(a) * v, RR(6, 15), sin(a) * v, RR(2.6, 4.6), RR(.07, .12), c.r * 1.2, c.g * 1.2, c.b * 1.2, -5.5, 1.9, pos.y - 3, 1, .05, RR(.45, .8), -1); }
    for (let i = 0; i < 24 * this.k; i++) { const c = C[i % 6]; this.spark(pos.x, pos.y, pos.z, S1() * 5, RR(5, 13), S1() * 5, RR(.5, 1.1), .03, c.r * 4, c.g * 4, c.b * 4, -9, 1, .04, -1e3, 0, 1, 0, 0); }
  }
  // Crackle over a kart-sized body. Fine to call every frame while the effect lasts.
  electric(pos, hex = '#6f9cff') {
    const c = lin(hex), one = this.tOnce.hit(pos, this.t, .12).fresh, n = one ? 6 : this._n(44, pos);
    for (let i = 0; i < n; i++) { const a = R() * TAU, b = a + RR(.7, 2.4), r = 1.15; this.arc(pos.x + cos(a) * r, pos.y + RR(.1, 1.2), pos.z + sin(a) * r, pos.x + cos(b) * r, pos.y + RR(.1, 1.5), pos.z + sin(b) * r, c, 5, .06, one ? RR(.08, .3) : RR(.07, .15), 7, .22); }
    const m = this._n(60, pos);
    for (let i = 0; i < m; i++) this.spark(pos.x + S1(), pos.y + R() * 1.2, pos.z + S1(), S1() * 4, RR(0, 4), S1() * 4, RR(.12, .35), .018, c.r * 6, c.g * 6, c.b * 6, -9, 1, .035, -1e3, 0, 1, 0, 0);
    if (this._n(14, pos)) this.puff(TYPES.GLOW, pos.x, pos.y + .6, pos.z, 0, 0, 0, .1, 1.5, 1.9, c.r, c.g, c.b, 0, 0, 1, pos.y, 0);
  }
  // Rolling soot. Call every frame around a victim, or a few times for a burst.
  ash(pos) {
    const one = this.tOnce.hit(pos, this.t, .12).fresh, n = one ? (10 + 14 * this.k) | 0 : this._n(38, pos);
    for (let i = 0; i < n; i++) { const a = R() * TAU, r = RR(.2, 1.3); this.puff(TYPES.SMOKE, pos.x + cos(a) * r, pos.y + RR(.1, 1.4), pos.z + sin(a) * r, -sin(a) * 2.4 + S1(), RR(.3, 1.6), cos(a) * 2.4 + S1(), RR(.8, 1.7), .4, RR(1, 1.9), .075, .068, .07, .4, 1.3, .85, pos.y - .2, S1() * 2, one ? R() * .45 : 0); }
    if (this._n(24, pos)) this.spark(pos.x + S1(), pos.y + R() * 1.3, pos.z + S1(), S1() * 2.5, RR(.5, 3), S1() * 2.5, RR(.5, 1.1), .022, 5, 1.6, .3, 1, .8, .015, -1e3, 0, 1, 0, 0);
  }

  // Falling boulder with a burning bow wave. It does not detonate: call explosion(to, 12, ...) when it lands.
  meteor(from, to, seconds = 1.6, size = 2.1) {
    let m = this.meteors.find((e) => e.t >= e.T);
    if (!m) {
      const g = new THREE.Group(), rock = new THREE.Mesh(this._geo('meteor'), this.matRock), shell = new THREE.Mesh(this._geo('shell'), this.matShell);
      rock.frustumCulled = shell.frustumCulled = false; shell.renderOrder = 9; g.add(rock, shell); this.group.add(g); this.own.push(g);
      this.meteors.push(m = { g, rock, a: new THREE.Vector3(), b: new THREE.Vector3(), t: 1, T: 0, id: 'meteor' + this.meteors.length, s: 1 });
    }
    m.a.copy(from); m.b.copy(to); m.t = 0; m.T = seconds; m.s = size; m.g.visible = true;
    m.g.position.copy(from); m.g.quaternion.setFromUnitVectors(_y, _v.subVectors(from, to).normalize()); m.g.scale.setScalar(size); m.g.updateMatrixWorld(true);
  }
  _meteor(m, dt) {
    if (m.t >= m.T) return; m.t += dt; const k = min(m.t / m.T, 1), g = m.g; if (m.t >= m.T) { g.visible = false; return; }
    const e = k * (.35 + .65 * k); _v.lerpVectors(m.a, m.b, e); _w.copy(g.position); g.position.copy(_v);
    m.rock.rotation.set(m.t * 2.3, m.t * 1.4, 0); g.updateMatrixWorld(true);
    _x.subVectors(m.a, m.b).normalize(); const s = m.s, n = this._n(46), q = this._n(70);
    for (let i = 0; i < n; i++) { const f = R(), x = _v.x + (_w.x - _v.x) * f + _x.x * s * 1.6 + S1() * s * .4, y = _v.y + (_w.y - _v.y) * f + _x.y * s * 1.6 + S1() * s * .4, z = _v.z + (_w.z - _v.z) * f + _x.z * s * 1.6 + S1() * s * .4;
      if (i & 1) this.puff(TYPES.SMOKE, x, y, z, S1() * 2, S1() * 2 + 1, S1() * 2, RR(1.2, 2.2), s * .6, s * RR(1.3, 2), .10, .085, .08, 1, 1, .7, -1e3, S1(), .08);
      else this.puff(TYPES.FIRE, x + _x.x * s, y + _x.y * s, z + _x.z * s, _x.x * 9 + S1() * 2, _x.y * 9 + S1() * 2, _x.z * 9 + S1() * 2, RR(.5, .9), s * .55, s * RR(.75, 1.15), 1, .24, .04, 0, 2, .9, -1e3, S1() * 2); }
    for (let i = 0; i < q; i++) this.spark(_v.x + S1() * s * .7, _v.y + S1() * s * .7, _v.z + S1() * s * .7, _x.x * 16 + S1() * 9, _x.y * 16 + S1() * 9, _x.z * 16 + S1() * 9, RR(.5, 1.1), s * .02, 8, 2.6, .4, -6, .8, .05, -1e3, 0, 0, 0, 0);
    this.trail(m.id, _v, '#ff6a1c', s * .7, .8);
  }

  // ---------------------------------------------------------------- frame
  _light(dt) {
    this._lt -= dt; if (this._lt > 0) return; this._lt = .5;
    const sc = this.scene, u = this.u, f = sc.fog;
    if (!this._sun || !this._sun.parent) { this._sun = null; sc.traverse(this._find || (this._find = (o) => { if (o.isDirectionalLight && (!this._sun || o.intensity > this._sun.intensity)) this._sun = o; else if (o.isHemisphereLight) this._hemi = o; })); }
    if (this._sun) { const l = this._sun; _v.setFromMatrixPosition(l.matrixWorld); _w.setFromMatrixPosition(l.target.matrixWorld); _v.sub(_w); if (_v.lengthSq() > 0) this.sunDir.copy(_v.normalize()); const k = min(l.intensity, 4) * .55; u.uSun.value.copy(l.color).multiplyScalar(k); }
    if (f) { u.uFogCol.value.copy(f.color); if (f.isFogExp2) u.uFog.value.set(2, 0, 0, f.density); else u.uFog.value.set(1, f.near, f.far, 0);
      const c = f.color, m = max(c.r, c.g, c.b, .02), h = min(.55, .22 + m * .6) / m; const g = (c.r + c.g + c.b) / 3 * h * .35 + .14; u.uAmb.value.setRGB(c.r * h * .28 + g, c.g * h * .28 + g, c.b * h * .28 + g); } else u.uFog.value.x = 0;
  }
  // camera may be one camera or an array of two (split screen): used only to thin out far emitters
  update(dt, camera) {
    if (!(dt > 0)) return;                             // second view of a split screen: nothing moves
    this.dt = min(max(dt, .001), .05); this.t += dt;
    if (this.t > 1800) { this.t = 1; this.clear(); }   // keeps float32 time precise
    this.u.uTime.value = this.t;
    if (camera) { const a = camera.isCamera ? camera : camera[0], b = camera.isCamera ? camera : camera[1] || a; this.cam.setFromMatrixPosition(a.matrixWorld); this.cam2.setFromMatrixPosition(b.matrixWorld); this.hasCam = true; }
    this._light(dt);
    for (let i = 0; i < this.meteors.length; i++) this._meteor(this.meteors[i], dt);
    this._jets();
    for (let i = 0; i < this.pools.length; i++) this.pools[i].flush(this.t);
  }
  setTheme(theme) { // optional: tints skid marks to suit the road
    this.skidColor.setRGB(...({ ice: [.10, .17, .24], ruins: [.05, .035, .02], city: [.006, .006, .01] }[theme] || [.012, .011, .012]));
  }
  clear() { for (const p of this.pools) p.clear(); this.trails.clear(); this.marks.clear(); this._forget(); for (const m of this.meteors) { m.t = 1; m.T = 0; m.g.visible = false; } }
  dispose() {
    if (_live === this) _live = null;
    for (const p of this.pools) p.dispose(); for (const g of this.base) g.dispose(); for (const g of this.geos.values()) g.dispose();
    for (const o of this.own) { o.removeFromParent(); if (o.geometry?.isInstancedBufferGeometry) o.geometry.dispose(); }
    for (const m of this.matList) m.dispose(); this.group.removeFromParent(); this.trails.clear(); this.marks.clear();
  }

  // ---------------------------------------------------------------- items
  _mats() {
    this.matList = [];
    const mk = (vs, fs, o, extra) => { const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...this.u, uSpin: { value: 0 }, uLift: { value: .75 }, uBob: { value: 0 }, uGrow: { value: 1 }, ...extra }, toneMapped: false, ...o }); this.matList.push(m); return m; };
    const pre = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
    this.mk = mk; this.pre = pre;
    this.matSolid = mk(ITEM_V, ITEM_F, { side: THREE.DoubleSide }); this.matGlass = mk(ITEM_V, GLASS_F, { ...pre, side: THREE.DoubleSide });
    this.matRock = mk(ITEM_V, ITEM_F, {}, { uGrow: { value: 0 } });
    this.matShell = mk(COMMON + 'varying vec3 vN, vV; varying float vH; varying vec2 vQ; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vH = uv.y; vQ = uv; gl_Position = projectionMatrix * viewMatrix * w; }',
      `uniform sampler2D tNoise; uniform float uTime; varying vec3 vN, vV; varying float vH; varying vec2 vQ;
       void main(){ float nv = abs(dot(normalize(vN), vV)); float n = texture2D(tNoise, vec2(vQ.x * 2., vH * .45 - uTime * 1.1)).r, m = texture2D(tNoise, vec2(vQ.x * 4., vH * .9 - uTime * 2.)).b;
         float f = smoothstep(vH * .72, vH * .72 + .26, n * .75 + m * .5) * smoothstep(0., .3, nv) * 1.8;
         vec3 c = mix(vec3(2.4, .34, .04), vec3(3.6, 1.35, .30), smoothstep(.4, .05, vH)); float front = mix(.05 + pow(1. - nv, 2.) * .9, 1., smoothstep(.08, .34, vH)); f *= front * (1.1 - vH); gl_FragColor = vec4(c * f, f * .5); }`, { ...pre, side: THREE.DoubleSide });
  }
  _geo(id) { let g = this.geos.get(id); if (!g) { g = GEO[id](); this.geos.set(id, g); } return g; }

  // Origin is the centre of the object, +Z forward. Except mine, thumper and kingfallMarker: their origin is the ground point.
  makeItemMesh(id) {
    const root = new THREE.Group(); root.name = 'item_' + id;
    if (id === 'itembox' || id === 'coin') { const s = this.makeInstanced(id, 1); s.set(0, _v.set(0, 0, 0), _w.set(0, 1, 0), 1); root.add(s.mesh); root.userData.update = () => s.update(this.t); s.update(0); return root; }
    if (id === 'aegisShell') return this._shell(root);
    if (id === 'kingfallMarker') return this._marker(root);
    const key = { shard3: 'shard', ring: 'shard' }[id] || (GEO[id] ? id : 'cell');
    const body = new THREE.Group(); root.add(body);
    if (key === 'cell') { // generic glowing cell for items that never exist in the world
      const col = ITEM_COL[id] || '#ffb347', k = 'cell' + col; if (!this.geos.has(k)) { this.geos.set(k, GEO.cell(col)); this.geos.set(k + 'G', halo(col, 1.5, .55)); }
      body.add(new THREE.Mesh(this.geos.get(k), this.matSolid), new THREE.Mesh(this.geos.get(k + 'G'), this.matGlass));
    } else body.add(new THREE.Mesh(this._geo(key), this.matSolid), new THREE.Mesh(this._geo(key + 'G'), this.matGlass));
    body.children[1].renderOrder = 8; body.children[0].castShadow = false;
    const H = { mine: .62, thumper: .72 }[key] ?? 0, ph = R() * 6; body.position.y = H;
    root.userData.update = (dt, t = this.t) => {
      if (key === 'shard') { body.rotation.z = t * 9 + ph; body.position.y = H + sin(t * 9 + ph) * .04; }
      else if (key === 'stalker') { body.position.y = H + sin(t * 11 + ph) * .07; body.rotation.z = sin(t * 5.3 + ph) * .28; body.rotation.y = sin(t * 7.1 + ph) * .10; }
      else if (key === 'mine') { body.position.y = H + sin(t * 2 + ph) * .05; const p = 1 + max(0, sin(t * 5)) * .05; body.scale.setScalar(p); }
      else if (key === 'thumper') { body.rotation.x = t * 6 + ph; const p = 1 + .07 * abs(sin(t * 10)); body.scale.set(1 / p, p, p); }
      else if (key === 'core') { body.rotation.set(sin(t * 1.1 + ph) * .4, t * 1.6 + ph, 0); }
      else { body.rotation.y = t * 2 + ph; body.position.y = H + sin(t * 3 + ph) * .08; }
    };
    return root;
  }
  // Kart shield. Origin at the centre of the sphere, about .8 m over the road. Round in plan, so it needs no rotation. userData.setPower(0..1) fades it, userData.hit() flares it.
  _shell(root) {
    const g = this._geo('sphere'), m = this.mk(COMMON + 'varying vec3 vN, vV, vO; varying float vNear; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vO = position; vNear = smoothstep(1.5, 4.5, distance(cameraPosition, w.xyz)); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      `uniform sampler2D tNoise; uniform float uTime, uPow, uHit; varying float vNear; varying vec3 vN, vV, vO;
       void main(){ vec3 N = normalize(vN); float nv = abs(dot(N, normalize(vV))), fr = pow(1. - nv, 2.6);
         float lon = atan(vO.z, vO.x) / 6.2831853, lat = vO.y;
         // two counter-rotating families of spiral filaments: they beat against each other as the phase slips
         float n0 = texture2D(tNoise, vec2(lon * 2., lat * .3 + uTime * .05)).r - .5, w = 6.2831853;
         float f1 = pow(.5 + .5 * sin(w * (lon * 7. + lat * 1.5 + n0 * .35) + uTime * 1.9), 14.), f2 = pow(.5 + .5 * sin(w * (lon * 7. - lat * 1.5 - n0 * .35) - uTime * 1.9), 14.);
         float pole = smoothstep(1., .72, abs(lat)), seam = (f1 + f2) * .45 * pole, blink = f1 * f2 * 5. * pole;
         float n = texture2D(tNoise, vec2(lon * 3., lat * .5 - uTime * .35)).r;
         vec3 gold = vec3(1., .78, .17), pale = vec3(1., .97, .72);
         vec3 c = gold * fr * 3.4 + pale * pow(fr, 3.) * 3. + gold * seam * (.35 + 1.6 * fr + uHit * 2.) + pale * blink * .9 + gold * smoothstep(.6, .85, n) * fr * 2.;
         c += pale * uHit * (.35 + fr * 3.); c *= .92 + .08 * sin(uTime * 21.);
         gl_FragColor = vec4(c, clamp(fr * .5 + seam * .25, 0., .6)) * uPow * vNear; }`, { ...this.pre, side: THREE.FrontSide }, { uPow: { value: 1 }, uHit: { value: 0 } });
    const s = new THREE.Mesh(g, m); s.scale.set(1.75, 1.36, 1.75); s.renderOrder = 9; root.add(s);
    root.userData.setPower = (v) => { m.uniforms.uPow.value = v; s.visible = v > .003; }; root.userData.hit = () => { m.uniforms.uHit.value = 1; };
    root.userData.update = (dt) => { m.uniforms.uHit.value *= Math.exp(-6 * (dt || .016)); };
    root.userData.dispose = () => { m.dispose(); const i = this.matList.indexOf(m); if (i >= 0) this.matList.splice(i, 1); };
    return root;
  }
  // Ground reticle, radius 6 m at scale 1. The claws close and the pulse quickens until impact: over 2.6 s by itself, or driven by userData.setProgress(0..1).
  _marker(root) {
    const m = this.mk(COMMON + `attribute float part; varying vec3 vO; varying float vPart; void main(){ vO = position; vPart = part; vec3 p = position; vec4 mv = modelViewMatrix * vec4(p, 1.); if (part < .5) mv.xyz *= .985; gl_Position = projectionMatrix * mv; }`,
      `uniform sampler2D tNoise; uniform float uTime, uK; varying vec3 vO; varying float vPart;
       void main(){ vec3 red = vec3(1., .055, .02), hot = vec3(1., .55, .2); vec3 c; float al = 0.; float bt = .65 + .35 * sin(uTime * mix(7., 34., uK * uK));
         if (vPart > .5) { float h = vO.y / 34., a = atan(vO.z, vO.x) / 6.2831853; float n = texture2D(tNoise, vec2(a * 3., h * 1.5 + uTime * .9)).r;
           c = red * pow(1. - h, 2.2) * (.35 + 1.3 * smoothstep(.45, .8, n)) * bt * 1.1; }
         else { vec2 q = vO.xz / 6.; float r = length(q), a = atan(q.y, q.x), aa = max(fwidth(r), .003); if (r > 1.) discard;
           float s1 = step(.18, fract(a / 6.2831853 * 9. + uTime * .16)), s2 = step(.45, fract(a / 6.2831853 * 24. - uTime * .3));
           float o = smoothstep(.055 + aa, .05, abs(r - .93)) * s1 + smoothstep(.02 + aa, .015, abs(r - .80)) * s2 * .8;
           // five crown teeth driving inwards
           float t5 = abs(fract(a / 6.2831853 * 5. + .5) - .5) * 2.; float tip = mix(.62, .16, uK);
           float w = clamp((r - tip) / max(.86 - tip, .01), 0., 1.); float tooth = step(tip, r) * step(r, .76) * smoothstep(w * .52 + .02, w * .52 - .02, t5);
           float edge = tooth * smoothstep(w * .52 - .14, w * .52 - .02, t5);
           float sweep = exp(-abs(r - (1. - uK)) * 26.);
           float disc = (.10 + .20 * uK) * (1. - r * .4) * bt;
           c = red * (o * 3.4 + tooth * 1.0 * bt + edge * 2.6 + disc * .9) + hot * (sweep * 2.6 + smoothstep(.09, .0, r) * (1. + uK * 5.) * bt);
           al = clamp(.55 * smoothstep(1., .9, r) + tooth * .3 + o * .4, 0., .85); }
         if (vPart > .5) al = clamp(c.r * .5, 0., .6); gl_FragColor = vec4(c, al); }`, { ...this.pre, side: THREE.DoubleSide }, { uK: { value: 0 } });
    const s = new THREE.Mesh(this._geo('marker'), m); s.position.y = .06; s.renderOrder = 4; s.frustumCulled = false; root.add(s);
    let auto = true; const K = m.uniforms.uK; root.userData.setProgress = (k) => { auto = false; K.value = min(max(k, 0), 1); }; root.userData.update = (dt) => { if (auto) K.value = min(K.value + (dt || 0) / 2.6, 1); }; root.userData.dispose = () => { m.dispose(); const i = this.matList.indexOf(m); if (i >= 0) this.matList.splice(i, 1); };
    return root;
  }
  // 'itembox' | 'coin'. set(i, centre, up, scale): centre about 1.25 m (box) or .75 m (coin) over the road, scale 0 hides. The mesh is a Group of 2 instanced draws.
  makeInstanced(id, count) {
    const box = id === 'itembox', st = 8, arr = new Float32Array(count * st), buf = new THREE.InstancedInterleavedBuffer(arr, st, 1); buf.setUsage(THREE.DynamicDrawUsage);
    const mk = (key, base, order) => {
      const src = this._geo(key), g = new THREE.InstancedBufferGeometry(); for (const n in src.attributes) g.setAttribute(n, src.attributes[n]);
      g.setAttribute('i0', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('i1', new THREE.InterleavedBufferAttribute(buf, 4, 4)); g.instanceCount = count;
      const mkey = 'inst' + key; if (!this[mkey]) this[mkey] = this.mk(ITEM_V, base === this.matSolid ? ITEM_F : GLASS_F, { ...(base === this.matSolid ? {} : this.pre), side: THREE.DoubleSide, defines: { INST: 1 } }, { uSpin: { value: box ? .8 : 3.2 }, uLift: { value: box ? 1.2 : .72 }, uBob: { value: box ? .11 : .06 } });
      const m = new THREE.Mesh(g, this[mkey]); m.frustumCulled = false; m.renderOrder = order; this.own.push(m); return m;
    };
    const mesh = new THREE.Group(); mesh.name = 'inst_' + id; mesh.add(mk(id, this.matSolid, 0), mk(id + 'G', this.matGlass, 7));
    for (let i = 0; i < count; i++) { arr[i * st + 5] = 1; arr[i * st + 7] = box ? (i * .618) % 1 : (i * .07) % 1; }
    let dirty = true;
    return {
      mesh, count,
      set(i, p, up, scale = 1) { const o = i * st; if (p) { arr[o] = p.x; arr[o + 1] = p.y; arr[o + 2] = p.z; } arr[o + 3] = scale; if (up) { arr[o + 4] = up.x; arr[o + 5] = up.y; arr[o + 6] = up.z; } dirty = true; },
      update() { if (dirty) { buf.needsUpdate = true; dirty = false; } },
      dispose: () => { for (const m of mesh.children) m.geometry.dispose(); mesh.removeFromParent(); },
    };
  }
}

// ------------------------------------------------------------------ item models
const ITEM_COL = { surge: '#ff9a1f', surge3: '#ff5a1f', nova: '#48e0ff', aegis: '#fff27a', comet: '#ff7ad9', null: '#6f8cff', kingfall: '#ff2b1f', ash: '#9a9a9a', magpie: '#9df5e6' };
const plane = () => new THREE.PlaneGeometry(2, 2);
// billboard: normal.y carries the height of its centre, aMat.y its radius
const bill = (b, c, r, e, w, y = 0, sx = 1, sy = 1) => { const g = plane(), N = g.attributes.normal, P = g.attributes.position; for (let i = 0; i < 4; i++) { N.setXYZ(i, 0, y, 0); P.setXYZ(i, P.getX(i) * r * sx, P.getY(i) * r * sy, 0); } return b.add(g, { c, e, g: r, w, smooth: true }); };
const halo = (c, r, e) => bill(new Build(), c, r, e, 1).geo();
const Cone = (r, h, n) => new THREE.ConeGeometry(r, h, n, 1), Cyl = (a, b, h, n, open) => new THREE.CylinderGeometry(a, b, h, n, 1, !!open), Oct = (r) => new THREE.OctahedronGeometry(r, 0), Ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d), Tor = (R0, r, a = 5, b = 20, arc = TAU) => new THREE.TorusGeometry(R0, r, a, b, arc), Box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

const GEO = {
  // SHARD: a flung glass lance, blunt nothing: long three-bladed crystal with swept barbs and a molten spine
  shard() {
    const b = new Build(), G = '#5dff9b', D = '#0c6b3c';
    b.add(Oct(1), { m: M(0, 0, .12, 0, 0, 0, .15, .15, 1.02), c: '#5dff9b', r: G, e: 2.1, g: .7 });
    for (let i = 0; i < 3; i++) { const r = new THREE.Matrix4().makeRotationZ(i / 3 * TAU);
      b.add(Oct(1), { m: r.clone().multiply(M(0, .20, -.06, -.13, 0, 0, .055, .17, .86)), c: '#0a9a4a', r: G, e: .35, g: .9 });
      b.add(Oct(1), { m: r.clone().multiply(M(0, .42, -.62, -.62, 0, 0, .045, .11, .46)), c: D, r: G, e: .5, g: .9 });
    }
    return b.geo();
  },
  shardG() { return halo('#2bff83', 1.35, .62); },
  // STALKER: black hunting machine: hooked mandibles, one burning slit, tail whips
  stalker() {
    const b = new Build(), K = '#17131a', H = '#ff3355', S = '#3a2630';
    b.add(Oct(1), { m: M(0, 0, -.05, 0, 0, 0, .34, .22, .66), c: K, r: '#8a1028', g: .7 });
    b.add(Oct(1), { m: M(0, .13, -.18, -.12, 0, 0, .16, .22, .52), c: S, r: '#b0183a', g: .7 });
    b.add(Box(1, 1, 1), { m: M(0, .035, .36, -.35, 0, 0, .32, .055, .10), c: H, e: 9 });
    for (const s of [-1, 1]) {
      const pts = [[.26, -.02, .16], [.56, .02, .44], [.52, 0, .84], [.16, -.03, 1.12]], rr = [.115, .105, .07, .012];
      for (let i = 0; i < 3; i++) { const p = new THREE.Vector3(...pts[i]), q = new THREE.Vector3(...pts[i + 1]); p.x *= s; q.x *= s; const d = q.clone().sub(p), l = d.length(); b.add(Cyl(rr[i + 1], rr[i], l * 1.06, 5), { m: new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(_y, d.normalize()), new THREE.Vector3(1, 1, 1)), c: i === 2 ? '#ff4b66' : K, r: i === 2 ? H : '#8a1028', g: .7, e: i === 2 ? .8 : 0 }); }
      b.add(Cone(.17, .95, 3), { m: M(s * .44, .10, -.44, -1.75, 0, s * .62, 1, 1, .28), c: '#54121f', r: H, g: .7, e: .3 });          // swept blades
    }
    b.add(Tor(.20, .035, 4, 14), { m: M(0, 0, -.62), c: H, e: 5, spin: [0, 0, 1, 7] });
    b.add(Cone(.10, .62, 5), { m: M(0, .02, -.92, -PI / 2, 0, 0), c: K, r: H, g: .7 });
    return b.geo();
  },
  stalkerG() { const b = new Build(); bill(b, '#ff1f45', 1.5, .60, 1); return b.geo(); },
  // RIFT MINE: a crown of black thorns clenched round a violet hole
  mine() {
    const b = new Build(), V = '#b06bff', K = '#1c1426', d = new THREE.Vector3();
    b.add(Ico(.27, 1), { c: '#a45cff', r: '#ffffff', e: 2.2, smooth: true });
    const P = 11, ga = PI * (3 - sqrt(5));
    for (let i = 0; i < P; i++) { const y = 1 - (i + .5) / P * 1.86, r = sqrt(1 - y * y), a = i * ga; d.set(cos(a) * r, y, sin(a) * r); const L = i % 3 === 0 ? .72 : .52, q = new THREE.Quaternion().setFromUnitVectors(_y, d);
      b.add(Cone(.125, L, 4), { m: new THREE.Matrix4().compose(d.clone().multiplyScalar(.26 + L / 2), q, new THREE.Vector3(1, 1, 1)), c: K, r: V, g: .85 });
      b.add(Oct(.05), { m: new THREE.Matrix4().compose(d.clone().multiplyScalar(.27 + L), q, new THREE.Vector3(1, 1.8, 1)), c: V, e: 6 }); }
    for (let i = 0; i < 3; i++) b.add(Tor(.60, .035, 4, 9, 1.35), { m: M(0, 0, 0, PI / 2, 0, i / 3 * TAU), c: V, e: 3.6, spin: [0, 1, 0, -2.6] });
    return b.geo();
  },
  mineG() { return halo('#8a35ff', 1.5, .8); },
  // THUMPER: a fat pressure drum: two hazard plates crushing a glowing coil
  thumper() {
    const b = new Build(), Y = '#ffd23e', K = '#1d1a18', X = PI / 2;
    b.add(Cyl(.33, .33, .62, 10), { m: M(0, 0, 0, 0, 0, X), c: '#ffb21a', e: 2.6 });
    for (let i = -1; i <= 1; i++) b.add(Tor(.36, .055, 5, 14), { m: M(i * .17, 0, 0, 0, X, 0), c: K, r: Y, g: .8 });
    for (const s of [-1, 1]) {
      b.add(Cyl(s > 0 ? .50 : .60, s > 0 ? .60 : .50, .20, 8), { m: M(s * .42, 0, 0, 0, 0, X), c: Y, r: '#5a3a00', g: .55 });
      b.add(Cyl(.63, .63, .07, 8), { m: M(s * .31, 0, 0, 0, 0, X), c: K, r: Y, g: .7 });
      b.add(Cyl(.24, .32, .12, 8), { m: M(s * .57, 0, 0, 0, 0, X), c: K, r: Y, g: .8 });
      b.add(Cyl(.14, .14, .14, 8), { m: M(s * .60, 0, 0, 0, 0, X), c: '#ff4a12', e: 7 });
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .39; b.add(Box(.215, .15, .30), { m: M(s * .42, cos(a) * .55, sin(a) * .55, a, 0, 0), c: K, r: Y, g: .6 }); }
    }
    return b.geo();
  },
  thumperG() { return halo('#ffae1a', 1.35, .55); },
  // CORE: heart of a battle kart, gimballed. Origin at its centre, radius .5
  core() {
    const b = new Build(), A = '#4dffe0', B = '#c79a4a';
    b.add(Ico(.25, 0), { c: '#18d8b4', r: A, e: 1.5, g: .9, spin: [.3, 1, .2, 2] });
    b.add(Tor(.38, .035, 5, 22), { m: M(0, 0, 0, .4), c: B, r: '#ffe2a0', g: .95, spin: [1, 0, .3, 2.2] });
    b.add(Tor(.49, .03, 5, 24), { m: M(0, 0, 0, 1.5), c: B, r: '#ffe2a0', g: .95, spin: [0, .3, 1, -1.7] });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; b.add(Oct(.075), { m: M(cos(a) * .49, 0, sin(a) * .49), c: A, e: 5, spin: [0, .3, 1, -1.7] }); }
    return b.geo();
  },
  coreG() { return halo('#19d9c0', .95, .7); },
  cell(col) {
    const b = new Build(); b.add(Cyl(.26, .26, .6, 6), { c: col, e: 2.4 });
    for (const s of [-1, 1]) b.add(Cyl(s > 0 ? .20 : .36, s > 0 ? .36 : .20, .2, 6), { m: M(0, s * .38, 0), c: '#26222a', r: col, g: .85 });
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; b.add(Box(.06, .7, .10), { m: M(cos(a) * .32, 0, sin(a) * .32, 0, -a, 0), c: '#26222a', r: col, g: .85 }); } return b.geo();
  },
  // ITEMBOX: reliquary: brass crowns, claw ribs, a live flame behind split crystal
  itembox() {
    const b = new Build(), B = '#b8863b', D = '#4a2f16', F = '#ff8a2a';
    for (const s of [-1, 1]) {
      b.add(Cyl(s > 0 ? .10 : .27, s > 0 ? .27 : .10, .16, 6), { m: M(0, s * .68, 0), c: B, r: F, g: .95 });
      b.add(Cone(.085, .34, 6), { m: M(0, s * .92, 0, s > 0 ? 0 : PI), c: B, r: '#ffd98a', g: .95 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(Cone(.045, .34, 4), { m: M(cos(a) * .32, s * .53, sin(a) * .32, 0, 0, 0).multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(_y, new THREE.Vector3(cos(a) * .62, -s, sin(a) * .62).normalize()))), c: i % 2 ? D : B, r: '#ffc060', g: .9 }); }
    }
    b.add(Oct(.11), { c: '#ffcf80', e: 6, m: M(0, -.22, 0) });
    return b.geo();
  },
  itemboxG() {
    const b = new Build(); bill(b, '#ff7a1c', 1.7, .42, 1); bill(b, '#ff5208', .62, 2.6, 2, .06, .82, 1);
    // six crystal staves, pushed apart so light leaks from the cracks
    for (let i = 0; i < 6; i++) { const a0 = i / 6 * TAU, a1 = (i + 1) / 6 * TAU, am = (a0 + a1) / 2, off = .045 + (i % 3) * .022, yo = [(0), .03, -.035][i % 3];
      const P = (a, r, y) => [cos(a) * r + cos(am) * off, y + yo, sin(a) * r + sin(am) * off], T = [], q = (A, B2, C, D2) => T.push(...A, ...B2, ...C, ...A, ...C, ...D2);
      const rs = [[.24, .60], [.50, .20], [.50, -.20], [.24, -.60]];
      for (let k = 0; k < 3; k++) { const [r0, y0] = rs[k], [r1, y1] = rs[k + 1]; q(P(a0, r0, y0), P(a1, r0, y0), P(a1, r1, y1), P(a0, r1, y1)); }
      for (const a of [a0, a1]) for (let k = 0; k < 3; k++) { const [r0, y0] = rs[k], [r1, y1] = rs[k + 1]; q(P(a, r0, y0), P(a, r0 * .8, y0), P(a, r1 * .8, y1), P(a, r1, y1)); }
      const n = T.slice(); b.add(geoFrom({ position: [T, 3], normal: [n, 3] }), { c: '#1c8fd8', r: '#ffb060', g: .8, e: .45 }); }
    return b.geo();
  },
  // EMBER: a chip knocked off the mountain, still burning inside
  coin() {
    const b = new Build(), n = 7, r = (i) => .30 + .055 * sin(i * 2.7 + 1), O = '#ff7a1c', pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU; pts.push([cos(a) * r(i), sin(a) * r(i)]); }
    const T = [], E = [];
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n];
      for (const s of [1, -1]) { const h = .085 * s, k = .62; const A = [p[0] * k, p[1] * k, h], B2 = [q[0] * k, q[1] * k, h], C = [q[0], q[1], h * .45], D = [p[0], p[1], h * .45], c = [0, 0, h * .55];
        s > 0 ? T.push(...c, ...A, ...B2) : T.push(...c, ...B2, ...A); s > 0 ? T.push(...A, ...D, ...C, ...A, ...C, ...B2) : T.push(...A, ...C, ...D, ...A, ...B2, ...C); }
      const D1 = [p[0], p[1], .038], C1 = [q[0], q[1], .038], D2 = [p[0], p[1], -.038], C2 = [q[0], q[1], -.038]; E.push(...D1, ...D2, ...C2, ...D1, ...C2, ...C1); }
    b.add(geoFrom({ position: [T, 3], normal: [T, 3] }), { c: '#4a2417', r: O, g: .5, k: 1.1, e: .4 }); b.add(geoFrom({ position: [E, 3], normal: [E, 3] }), { c: '#ffa23a', e: 3.8 });
    for (const s of [1, -1]) b.add(Oct(.10), { m: M(0, 0, s * .06, 0, 0, 0, 1, 1.35, .45), c: '#ffd27a', e: 4 });
    return b.geo();
  },
  coinG() { return halo('#ff6a14', .72, .55); },
  meteor() { return new Build().add(Ico(1, 2), { c: '#2a1c18', r: '#ff5a14', g: .15, k: 1.5, warp: (v) => { const f = 1 + .20 * sin(v.x * 4.3 + 1) * cos(v.y * 3.7) + .12 * sin(v.z * 7.1 + v.x * 3); v.multiplyScalar(f); } }).geo(); },
  // teardrop open at the back, along +Y (the way it came from)
  shell() { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push(new THREE.Vector2(t < .25 ? sin(t / .25 * PI / 2) * 1.35 : 1.35 * pow1(1 - (t - .25) / .75 * .8), -1.3 + t * 6.2)); } return new THREE.LatheGeometry(p, 24); },
  sphere() { return new THREE.SphereGeometry(1, 40, 28); },
  marker() {
    const p = [-6, 0, -6, 6, 0, -6, 6, 0, 6, -6, 0, 6], t = [0, 0, 0, 0], ix = [0, 2, 1, 0, 3, 2];
    for (let i = 0; i <= 32; i++) { const a = -PI + i / 32 * TAU * .9999; p.push(cos(a) * .9, 0, sin(a) * .9, cos(a) * .35, 34, sin(a) * .35); t.push(1, 1); if (i < 32) { const b = 4 + i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    return geoFrom({ position: [p, 3], part: [t, 1] }, ix);
  },
};
function pow1(x) { return Math.pow(max(x, 0), .8); }
