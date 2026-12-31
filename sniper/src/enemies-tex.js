// Tiling material layers for the soldiers, packed in two texture arrays, and the single material that uses them.
import * as THREE from 'three';
import { NIGHT, LAMP_GLSL } from './map.js';
export const LAYER = { cloth: 0, nylon: 1, molle: 2, hard: 3, knit: 4, rubber: 5, glove: 6, skin: 7 };
// size in metres covered by one repeat of each layer
export const TILE = [0.62, 0.16, 0.152, 0.22, 0.12, 0.2, 0.16, 0.14];
const N = 512, M = N * N;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// adds one octave of periodic value noise with cx * cy cells
function octave(out, cx, cy, amp, ridged = false, warp = null) {
  const g = new Float32Array(cx * cy); for (let i = 0; i < g.length; i++) g[i] = rnd() * 2 - 1;
  const xi = new Int32Array(N), xj = new Int32Array(N), xf = new Float32Array(N);
  if (!warp) {
    for (let x = 0; x < N; x++) { const u = x / N * cx, i = u | 0, f = u - i; xi[x] = i % cx; xj[x] = (i + 1) % cx; xf[x] = f * f * (3 - 2 * f); }
    for (let y = 0; y < N; y++) {
      const v = y / N * cy, j = v | 0, f = v - j, t = f * f * (3 - 2 * f), a = (j % cy) * cx, b = ((j + 1) % cy) * cx;
      for (let x = 0, k = y * N; x < N; x++, k++) {
        const p = g[a + xi[x]], q = g[b + xi[x]], r = p + (g[a + xj[x]] - p) * xf[x], s = q + (g[b + xj[x]] - q) * xf[x], n = r + (s - r) * t;
        out[k] += ridged ? amp * (1 - Math.abs(n) * 2.2) : amp * n;
      }
    }
  } else for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) {
    let u = (x / N + warp[k]) * cx, v = (y / N + warp[(k + 91733) % M]) * cy; u -= Math.floor(u / cx) * cx; v -= Math.floor(v / cy) * cy;
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv), a = (j % cy) * cx, b = ((j + 1) % cy) * cx, i0 = i % cx, i1 = (i + 1) % cx;
    const r = g[a + i0] + (g[a + i1] - g[a + i0]) * su, s = g[b + i0] + (g[b + i1] - g[b + i0]) * su, n = r + (s - r) * sv;
    out[k] += ridged ? amp * (1 - Math.abs(n) * 2.2) : amp * n;
  }
  return out;
}
const field = () => new Float32Array(M), ss = (a, b, x) => { x = x < a ? 0 : x > b ? 1 : (x - a) / (b - a); return x * x * (3 - 2 * x); };
export function createMaterial(ctx) {
  const LN = TILE.length, A = new Uint8Array(M * 4 * LN), B = new Uint8Array(M * 4 * LN);
  const grain = field(); for (let i = 0; i < M; i++) grain[i] = rnd() * 2 - 1;
  const wear = octave(octave(octave(field(), 4, 4, 0.5), 11, 11, 0.3), 37, 37, 0.2);
  // h in millimetres; colour writes linear values, 0.5 = neutral
  function pack(l, h, col, rough) {
    const px = TILE[l] * 1000 / N, o = l * M * 4, c = [0, 0, 0];
    for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) {
      const xm = (x + N - 1) % N, xp = (x + 1) % N, ym = ((y + N - 1) % N) * N, yp = ((y + 1) % N) * N, yy = y * N;
      const dx = (h[yy + xp] - h[yy + xm]) / (2 * px), dy = (h[yp + x] - h[ym + x]) / (2 * px), s = 1 / Math.sqrt(1 + dx * dx + dy * dy), q = o + k * 4;
      // small scale cavity from the height curvature
      const curv = (h[yy + (x + 5) % N] + h[yy + (x + N - 5) % N] + h[((y + 5) % N) * N + x] + h[((y + N - 5) % N) * N + x]) / 4 - h[k];
      B[q] = (-dx * s * 0.5 + 0.5) * 255; B[q + 1] = (-dy * s * 0.5 + 0.5) * 255; B[q + 2] = Math.max(0.25, Math.min(1, 1 - Math.max(0, curv) * 0.9 / Math.sqrt(px))) * 255; B[q + 3] = 255;
      c[0] = c[1] = c[2] = 0.5; col(k, x, y, c);
      for (let i = 0; i < 3; i++) A[q + i] = Math.pow(Math.max(0, Math.min(1, c[i])), 1 / 2.2) * 255;
      A[q + 3] = Math.max(0.03, Math.min(1, rough(k, x, y))) * 255;
    }
  }
  { // battledress: folds, ripstop grid, blotched four-tone print
    const w = octave(octave(field(), 3, 3, 0.09), 7, 7, 0.035), h = field(), f = field(), b1 = field(), b2 = field();
    octave(f, 5, 3, 0.55, true, w); octave(f, 9, 6, 0.4, true, w); octave(f, 19, 13, 0.3, true, w);
    for (let k = 0, y = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const v = Math.max(0, f[k]); h[k] = v * v * (5 + 7 * v) + ((x % 8 === 0 || y % 8 === 0) ? 0.12 : 0) + (((x + y) & 1) ? 0.03 : 0) + grain[k] * 0.03; }
    octave(b1, 7, 9, 0.6, false, w); octave(b1, 19, 25, 0.35, false, w); octave(b1, 60, 64, 0.16);
    octave(b2, 6, 10, 0.6, false, w); octave(b2, 23, 29, 0.35, false, w); octave(b2, 64, 60, 0.16);
    pack(0, h, (k, x, y, c) => {
      const p = ss(0.02, 0.09, b1[k]), q = ss(0.1, 0.17, b2[k]), s = ss(0.3, 0.35, b1[k] * 0.6 - b2[k] * 0.7);
      let r = 0.56, g = 0.54, b = 0.47; r += (0.36 - r) * p; g += (0.4 - g) * p; b += (0.33 - b) * p; r += (0.7 - r) * q; g += (0.62 - g) * q; b += (0.5 - b) * q; r += (0.2 - r) * s; g += (0.2 - g) * s; b += (0.18 - b) * s;
      const v = (0.92 + wear[k] * 0.22 + grain[k] * 0.05) * (x % 8 === 0 || y % 8 === 0 ? 1.06 : 1) * (0.8 + Math.min(0.34, Math.max(0, f[k]) * 0.3)); c[0] = r * v; c[1] = g * v; c[2] = b * v;
    }, k => 0.86 + wear[k] * 0.12);
  }
  { // coated nylon pack cloth
    const h = field(), f = octave(octave(field(), 4, 3, 0.7), 9, 7, 0.4);
    for (let k = 0, y = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const a = (x >> 1) & 3, b = (y >> 1) & 3; h[k] = f[k] * 1.1 + (((a + b) & 2) ? 0.16 : 0) + grain[k] * 0.05; }
    pack(1, h, (k, x, y, c) => { const v = 0.5 + wear[k] * 0.16 + grain[k] * 0.05 + ((((x >> 1) + (y >> 1)) & 2) ? 0.04 : 0); c[0] = v * 1.02; c[1] = v; c[2] = v * 0.97; }, k => 0.74 + wear[k] * 0.16);
  }
  { // webbing rows on nylon: 25 mm tape on a 38 mm pitch with bar tacks
    const h = field(), t = new Uint8Array(M), P = N / 4;
    for (let k = 0, y = 0; y < N; y++) for (let x = 0; x < N; x++, k++) {
      const r = (y % P) / P * 38, inT = r > 6 && r < 31, e = Math.min(r - 6, 31 - r), sx = (x % P) / P * 38, tack = inT && Math.abs(sx - 19) < 1.3;
      t[k] = inT ? tack ? 2 : 1 : 0;
      h[k] = inT ? (tack ? 1.05 : 1.5 + 0.3 * Math.cos(sx / 38 * 6.283)) * ss(0, 1.2, e) + ((y & 3) < 2 ? 0.1 : 0) + (e < 2.2 && e > 1.5 ? -0.15 : 0) : (((x >> 1) + (y >> 1)) & 2 ? 0.12 : 0) + grain[k] * 0.04;
    }
    pack(2, h, (k, x, y, c) => { let v = 0.46 + wear[k] * 0.14 + grain[k] * 0.045; if (t[k]) v *= 1.08; if (t[k] === 2) v *= (x & 3) < 2 ? 0.8 : 0.95; c[0] = v * 1.02; c[1] = v; c[2] = v * 0.96; }, k => (t[k] ? 0.66 : 0.8) + wear[k] * 0.14);
  }
  { // polymer and phosphated metal with handling marks
    const h = field(), s = field(); octave(h, 160, 160, 0.05); octave(h, 256, 256, 0.04);
    for (let i = 0; i < 210; i++) { let x = rnd() * N, y = rnd() * N, a = rnd() * 6.283, n = 10 + rnd() * rnd() * 130; const d = rnd(); for (; n-- > 0;) { const k = ((y | 0) & 511) * N + ((x | 0) & 511); s[k] = Math.max(s[k], d); h[k] -= 0.03 * d; x += Math.cos(a) + 2 * N; y += Math.sin(a) + 2 * N; a += (rnd() - 0.5) * 0.03; x %= N; y %= N; } }
    pack(3, h, (k, x, y, c) => { const v = 0.5 + wear[k] * 0.1 + s[k] * 0.22 + grain[k] * 0.02; c[0] = c[1] = c[2] = v; }, k => 0.5 + wear[k] * 0.3 - s[k] * 0.1);
  }
  { // knitted face covering
    const h = field(); const f = octave(field(), 5, 4, 0.8, true);
    for (let k = 0, y = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const u = (x % 8) / 8 * 6.283, v = ((y + (x % 8 < 4 ? x % 8 : 8 - x % 8)) % 8) / 8 * 6.283; h[k] = 0.22 * Math.abs(Math.sin(u)) + 0.1 * Math.sin(v) + Math.max(0, f[k]) * 1.1; }
    pack(4, h, (k, x, y, c) => { const v = 0.44 + h[k] * 0.13 + wear[k] * 0.12 + grain[k] * 0.05; c[0] = c[1] = c[2] = v; }, () => 0.93);
  }
  { // boot leather and rubber
    const h = field(); octave(h, 46, 46, 0.3, true); octave(h, 90, 90, 0.16, true); octave(h, 6, 14, 0.7, true);
    pack(5, h, (k, x, y, c) => { const d = Math.max(0, wear[k]) * 0.35, v = 0.44 + wear[k] * 0.15 + grain[k] * 0.03; c[0] = v + d * 0.5; c[1] = v + d * 0.42; c[2] = v + d * 0.3; }, k => 0.62 + wear[k] * 0.25);
  }
  { // synthetic suede glove
    const h = field(); octave(h, 10, 5, 0.5, true); octave(h, 100, 100, 0.12);
    pack(6, h, (k, x, y, c) => { const v = 0.47 + wear[k] * 0.16 + grain[k] * 0.06; c[0] = v * 1.02; c[1] = v; c[2] = v * 0.96; }, k => 0.8 + wear[k] * 0.14);
  }
  { // weathered skin: pores, fine creases, blotches
    const h = field(), t = octave(octave(field(), 5, 5, 0.5), 17, 17, 0.35), p = octave(field(), 150, 150, 1); octave(h, 36, 60, 0.05, true); for (let k = 0; k < M; k++) h[k] -= ss(0.35, 0.8, p[k]) * 0.13;
    pack(7, h, (k, x, y, c) => { const v = 0.5 + t[k] * 0.09 - ss(0.35, 0.8, p[k]) * 0.05 + grain[k] * 0.012; c[0] = v * 1.02; c[1] = v - t[k] * 0.05; c[2] = v - t[k] * 0.05; }, k => 0.52 + t[k] * 0.12 + ss(0.35, 0.8, p[k]) * 0.15);
  }
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, N, N, LN); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = ctx.quality.level === 'low' ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const uRim = { value: ctx.quality.level === 'low' ? 1.4 : 1.1 }, uA = { value: mk(A, true) }, uB = { value: mk(B, false) };
  const base = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  // Every soldier has its own instance, so the fade and the tint can differ. They share one program.
  return function make() {
    const m = base.clone(), u = m.userData.u = { ...(NIGHT && { uAmb: { value: new THREE.Vector3() }, uKey: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3(0, 1, 0) } }), uFade: { value: 0 }, uLift: { value: 1 }, uWound: { value: 0 }, uLock: { value: 0 }, uBand: { value: new THREE.Color(1, 0.05, 0.02) }, uTint: { value: new THREE.Color(1, 1, 1) }, uRim, uA, uB };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aMat; varying vec3 vRest; varying vec3 vMat; varying vec2 vTuv; flat varying float vLayer;`)
        .replace('#include <shadowmap_vertex>', `#ifdef USE_SHADOWMAP
 worldPosition.xyz += normalize(objectNormal) * 0.022; // the skeleton already works in world space
#endif
#include <shadowmap_vertex>`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position; vMat = aMat.yzw; vLayer = aMat.x; vTuv = uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRest; uniform vec3 uBand; varying vec3 vMat; varying vec2 vTuv; flat varying float vLayer; ${NIGHT ? LAMP_GLSL.pars : ''} uniform sampler2DArray uA, uB; uniform float uFade, uRim, uLift, uWound, uLock; uniform vec3 uTint;
vec4 eB; float eAO, eD, eR; float hurtAt(vec3 c, float r, float n) { return 1.0 - smoothstep(r * 0.45, r, length((vRest - c) * vec3(1.0, 0.75, 1.0)) + n); }`)
        .replace('#include <map_fragment>', `
 if (uFade > 0.0) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (n < uFade) discard; }
 vec3 tc = vec3(vTuv, vLayer); vec4 eA = texture(uA, tc); eB = texture(uB, tc);
 eAO = vMat.z * eB.b; diffuseColor.rgb *= eA.rgb * 2.0 * (vLayer < 2.5 ? uTint : vec3(1.0)) * mix(0.72, 1.0, eAO);
 if (vMat.x > 2.0) diffuseColor.rgb = uBand * (0.75 + 0.5 * eA.r);
 // far soldiers: the print averages out into a paler, warmer figure, so that they separate from walls in the shade.
 // uLift is low in front of sunlit walls and sky, where the dark figure reads better.
 eD = smoothstep(2.0, 19.0, length(vViewPosition)) * uLift; diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3333))), 0.35) * 1.6 + vec3(0.16, 0.108, 0.058), eD); eAO = mix(eAO, 1.0, 0.55 * eD);
 if (vMat.x > 2.0) diffuseColor.rgb = uBand;
 eR = smoothstep(13.0, 30.0, length(vViewPosition)) * (1.0 - 0.75 * vMat.y) * uLift; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.335, 0.19), 0.6 * eR);
 // from a distance the helmet takes the colour of the side, so that a tan soldier on tan ground can be found
 if (vRest.y > 1.60) diffuseColor.rgb = mix(diffuseColor.rgb, uBand * 0.8, 0.6 * smoothstep(9.0, 22.0, length(vViewPosition)));
 // a hit leaves a dark, soft-edged mark on the cloth: shoulder first, then the side, then the thigh. It is drawn after the distance lift, and grows with distance, so that it can be read from across the yard
 if (uWound > 0.0) { float n = (eA.r - 0.45) * 0.12, far = 1.0 + 0.5 * smoothstep(8.0, 30.0, length(vViewPosition)), s = max(hurtAt(vec3(0.12, 1.34, -0.09), (0.13 + 0.09 * uWound) * far, n), max(hurtAt(vec3(-0.09, 1.12, -0.10), 0.22 * far * smoothstep(0.3, 0.7, uWound), n), hurtAt(vec3(0.11, 0.72, -0.07), 0.20 * far * smoothstep(0.5, 0.9, uWound), n))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.020, 0.014), s * 0.96); eR *= 1.0 - s; eAO = mix(eAO, 1.0, 0.4 * s); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(eA.a * vMat.x, 0.04, 1.0);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
        .replace('#include <normal_fragment_maps>', `{
 vec3 n = vec3((eB.xy * 2.0 - 1.0) * (1.0 - 0.7 * eD), 0.0); n.z = sqrt(max(0.05, 1.0 - dot(n.xy, n.xy)));
 vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vTuv), s1 = dFdy(vTuv);
 vec3 q1p = cross(q1, normal), q0p = cross(normal, q0), T = q1p * s0.x + q0p * s1.x, B2 = q1p * s0.y + q0p * s1.y; float dt = max(dot(T, T), dot(B2, B2));
 if (dt > 0.0) normal = normalize((T * n.x + B2 * n.y) * inversesqrt(dt) + normal * n.z); }`)
        .replace('#include <aomap_fragment>', `
 ${NIGHT ? LAMP_GLSL.add : ''}
 reflectedLight.directDiffuse *= mix(0.6, 1.0, eAO); reflectedLight.directSpecular *= eAO; reflectedLight.indirectSpecular *= eAO * eAO;
 // fibre scatter at grazing angles, which keeps the outline readable against the evening sky
 float eF = 1.0 - saturate(dot(normal, geometryViewDir)); reflectedLight.indirectDiffuse *= eAO * (vMat.y < 0.5 ? 1.3 + 2.4 * eF * eF * eF : 1.0);
 // evening light catching the outline, wider and stronger with distance
 reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.42, 0.33, 0.25) * eR;
 if (vMat.x > 2.0) reflectedLight.indirectDiffuse += uBand * 0.55;
 reflectedLight.indirectDiffuse += ${NIGHT ? 'mix(vec3(.60,.46,.34),vec3(.20,.24,.30),smoothstep(9.,24.,length(vViewPosition)))*clamp(.55+dot(uAmb+uKey,vec3(.5)),.55,1.)' : 'vec3(0.66, 0.40, 0.22)'} * uRim * eD * mix(0.35, 1.0, eAO) * pow(eF, mix(3.0, 2.0, eD)); reflectedLight.indirectDiffuse += uLock * (vec3(1.7, 0.62, 0.30) * smoothstep(0.35, 0.95, eF) + diffuseColor.rgb * 0.8);`);
    };
    m.customProgramCacheKey = () => 'soldier2';
    return m;
  };
}
