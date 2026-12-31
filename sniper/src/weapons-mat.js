// Procedural PBR materials for the viewmodels. Data texture layout: R = wear mask, G = roughness detail, B = grime / tone.
import * as THREE from 'three';
import { NIGHT, LAMP, LAMP_GLSL } from './map.js';
const N = 512;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
function noise(cells, out, amp) { // tileable value noise, added into out
  const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = rnd() - 0.5;
  const X0 = new Int32Array(N), X1 = new Int32Array(N), F = new Float32Array(N);
  for (let i = 0; i < N; i++) { const f = i * cells / N, a = f | 0, t = f - a; X0[i] = a; X1[i] = (a + 1) % cells; F[i] = t * t * (3 - 2 * t); }
  for (let y = 0, k = 0; y < N; y++) { const a = X0[y] * cells, b = X1[y] * cells, v = F[y]; for (let x = 0; x < N; x++, k++) { const p = X0[x], q = X1[x], u = F[x], l = g[a + p] + (g[a + q] - g[a + p]) * u, m = g[b + p] + (g[b + q] - g[b + p]) * u; out[k] += (l + (m - l) * v) * amp; } }
}
const fbm = (c, oct, gain = 0.55) => { const o = new Float32Array(N * N); for (let i = 0, a = 1; i < oct; i++, a *= gain, c *= 2) noise(Math.min(c, N), o, a); return o; };
function scratches(o, n, len, amp) { for (let i = 0; i < n; i++) { let x = rnd() * N, y = rnd() * N, a = rnd() * 6.28, l = len * (0.3 + rnd()), v = amp * (0.3 + rnd() * 0.7); const bend = (rnd() - 0.5) * 0.01; for (let t = 0; t < l; t++) { const k = ((y | 0) & 511) * N + ((x | 0) & 511), f = Math.sin(t / l * 3.14); o[k] += v * f; x += Math.cos(a); y += Math.sin(a); a += bend; } } }
const tex = (d, aniso) => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
function normalTex(h, k, an) {
  const d = new Uint8Array(N * N * 4), m = N - 1;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { const nx = (h[y * N + ((x - 1) & m)] - h[y * N + ((x + 1) & m)]) * k, ny = (h[((y - 1) & m) * N + x] - h[((y + 1) & m) * N + x]) * k, l = 127.5 / Math.sqrt(nx * nx + ny * ny + 1); d[i] = nx * l + 127.5; d[i + 1] = ny * l + 127.5; d[i + 2] = l + 127.5; d[i + 3] = 255; }
  return tex(d, an);
}
function dataTex(r, g, b, an) { const d = new Uint8Array(N * N * 4), c = v => v < 0 ? 0 : v > 1 ? 255 : v * 255; for (let i = 0; i < N * N; i++) { d[i * 4] = c(r[i]); d[i * 4 + 1] = c(g[i]); d[i * 4 + 2] = c(b[i]); d[i * 4 + 3] = 255; } return tex(d, an); }
const map = (a, f) => { const o = new Float32Array(a.length); for (let i = 0; i < o.length; i++) o[i] = f(a[i], i); return o; };

// glove panels: knit back, suede palm and leather reinforcements, parted by grooves with rows of stitches
const GLOVE = {
  vert: ['attribute vec4 seam; varying vec4 vSeam;', 'vSeam = seam;'],
  head: `varying vec4 vSeam;
    float lineAt( float d, float r, float w ) { return ( 1.0 - smoothstep( r - w * 0.5, r + w, abs( d ) ) ) * min( 1.0, r / max( w, 1e-6 ) + 0.25 ); }
    float dash( float a, float w ) { return mix( 1.0 - smoothstep( 0.27, 0.36, abs( fract( a / 0.0040 ) - 0.5 ) ), 0.62, smoothstep( 0.0008, 0.0020, w ) ); }
    vec3 raise( vec3 p, vec3 n, float h ) { vec3 dx = dFdx( p ), dy = dFdy( p ), a = cross( dy, n ), b = cross( n, dx ); float det = dot( dx, a ); vec3 g = sign( det ) * ( dFdx( h ) * a + dFdy( h ) * b ); return normalize( abs( det ) * n - g ); }`,
  color: `
    vec4 sd = vSeam; vec2 slope; { vec3 dx = dFdx( vViewPosition ), dy = dFdy( vViewPosition ), n = cross( dx, dy ); float k = 1.0 / max( dot( n, n ), 1e-20 ); vec3 a = cross( dy, n ) * k, b = cross( n, dx ) * k; // true distance along the surface: divide by the slope of the field
      slope = vec2( length( dFdx( vSeam.x ) * a + dFdy( vSeam.x ) * b ), length( dFdx( vSeam.z ) * a + dFdy( vSeam.z ) * b ) ); sd.xz /= clamp( slope, 0.3, 1.5 ); slope = smoothstep( 0.22, 0.5, slope ); }
    vec4 sw = min( fwidth( vSeam ), vec4( 0.004 ) ); float fab = smoothstep( 0.4, 0.6, vSurf.w ), knit = smoothstep( -sw.x, sw.x, sd.x ), lea = smoothstep( -sw.z, sw.z, sd.z );
    float mott = texture2D( roughnessMap, vRoughnessMapUv * 0.37 + 0.41 ).b, polish = smoothstep( 0.42, 0.72, texture2D( roughnessMap, vRoughnessMapUv * 0.29 ).r );
    vec3 suede = vec3( 0.084, 0.064, 0.044 ) * ( 0.62 + 0.8 * mott );
    diffuseColor.rgb = mix( diffuseColor.rgb, mix( mix( suede, vec3( 0.040, 0.043, 0.037 ), knit ), vec3( 0.0215, 0.0205, 0.0195 ) * ( 0.75 + 0.6 * mott ), lea ), fab );
    float groove = max( lineAt( sd.x, 0.0007, sw.x ) * ( 1.0 - lea ) * slope.x, lineAt( sd.z, 0.0007, sw.z ) * slope.y ) * fab;
    float st = max( lineAt( sd.x + 0.0024, 0.00046, sw.x ) * ( 1.0 - lea ) * dash( vSeam.y, sw.y ) * slope.x, max( lineAt( sd.z - 0.0023, 0.00046, sw.z ), lineAt( sd.z - 0.0043, 0.00046, sw.z ) ) * dash( vSeam.w, sw.w ) * slope.y ) * fab;
    diffuseColor.rgb = mix( diffuseColor.rgb * ( 1.0 - 0.72 * groove ), vec3( 0.155, 0.13, 0.092 ), st * 0.8 );`,
  rough: `roughnessFactor = mix( roughnessFactor, mix( roughnessFactor * mix( 1.02, 0.66, polish * ( 1.0 - knit ) ), mix( 0.62, 0.36, polish ) + dt.g * 0.14, lea ), fab * ( 1.0 - st ) );`,
  normal: `normal = raise( - vViewPosition, normal, ( 0.0005 * smoothstep( 0.0, 0.0016, sd.z ) - 0.0006 * groove + 0.00035 * st ) * fab );`
};
function patch(m, wearColor, wearRough, wearMetal, x) {
  m.onBeforeCompile = s => {
    if (NIGHT) Object.assign(s.uniforms, LAMP);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 surf; varying vec4 vSurf;' + (x ? x.vert[0] : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf;' + (x ? x.vert[1] : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vSurf;${NIGHT ? LAMP_GLSL.pars : ''}${x ? x.head : ''}`)
      .replace('#include <roughnessmap_fragment>', `
        vec4 dt = texture2D( roughnessMap, vRoughnessMapUv ); vec4 dl = texture2D( roughnessMap, vRoughnessMapUv * 0.21 + 0.13 );${x ? x.color : ''}
        float worn = smoothstep( 0.72, 1.0, vSurf.y * 0.74 + ( dt.r - 0.5 ) * 0.6 + ( dl.r - 0.5 ) * 1.0 );
        float roughnessFactor = clamp( vSurf.z * ( 0.62 + 0.76 * dt.g ) * ( 0.9 + 0.2 * dl.b ), 0.06, 1.0 );
        diffuseColor.rgb *= 0.76 + 0.32 * dt.b + 0.16 * dl.g;
        float dust = ( 1.0 - vSurf.x ) * ( 1.0 - vSurf.x ) * smoothstep( 0.35, 0.8, dl.b );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.075, 0.062, 0.047 ), dust * 0.55 ); roughnessFactor = mix( roughnessFactor, 0.95, dust * 0.5 );
        diffuseColor.rgb = mix( diffuseColor.rgb, ${wearColor}, worn ); roughnessFactor = mix( roughnessFactor, ${wearRough}, worn );${x ? x.rough : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${x ? x.normal : ''}`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = mix( ${x ? '0.0' : 'vSurf.w'} * ( 1.0 - dust * 0.4 ), ${wearMetal}, worn );`)
      .replace('#include <aomap_fragment>', `
        ${NIGHT ? LAMP_GLSL.add : ''}
        float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
        reflectedLight.indirectDiffuse *= vSurf.x;
        reflectedLight.indirectSpecular *= saturate( pow( dotNV + vSurf.x, exp2( - 16.0 * material.roughness - 1.0 ) ) - 1.0 + vSurf.x ) * mix( vSurf.x, 1.0, 0.45 );
        float sh = mix( 1.0, smoothstep( 0.0, 0.7, vSurf.x ), 0.72 ); reflectedLight.directDiffuse *= sh; reflectedLight.directSpecular *= sh;`);
  };
  m.customProgramCacheKey = () => 'vm' + wearColor + wearRough + wearMetal + (x ? 'g' : '');
  return m;
}

export function createMaterials(ctx) {
  const an = Math.min(ctx.quality.level === 'low' ? 2 : 8, ctx.renderer.capabilities.getMaxAnisotropy());
  const std = o => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, vertexColors: true, ...o });
  // blasted and coated metal
  const big = fbm(6, 6, 0.62), fine = fbm(170, 2, 0.8), spot = fbm(20, 4), sc = new Float32Array(N * N); scratches(sc, 90, 120, 1);
  const metal = patch(std({ normalMap: normalTex(map(fine, (v, i) => v * 0.30 - sc[i] * 0.3), 0.20, an), roughnessMap: dataTex(map(big, (v, i) => 0.5 + v * 0.75 + sc[i] * 0.3), map(spot, (v, i) => 0.5 + v * 0.16 + fine[i] * 0.14 - sc[i] * 0.2), map(big, (v, i) => 0.5 - v * 0.55 + spot[i] * 0.2), an) }), 'vec3( 0.31, 0.305, 0.30 )', '0.24 + dt.g * 0.2', '1.0');
  // moulded polymer: tight spark-eroded grain, much finer than the knit and suede
  const peb = fbm(96, 2, 0.45), grit = fbm(150, 2, 0.6), soft = fbm(5, 6, 0.6);
  const poly = patch(std({ normalMap: normalTex(map(grit, v => Math.max(-0.16, v) * 0.9), 0.36, an), roughnessMap: dataTex(map(soft, v => 0.5 + v * 0.7), map(grit, (v, i) => 0.52 - v * 0.35 + soft[i] * 0.25), map(soft, (v, i) => 0.5 + v * 0.45 + peb[i] * 0.2), an) }), 'diffuseColor.rgb * 1.55 + 0.012', '0.48', '0.0');
  // woven cloth: twill with a ripstop grid
  const wv = new Float32Array(N * N), stain = fbm(4, 6, 0.6);
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const p = (x + y) & 15, q = (x - y + 1024) & 7, r = (x & 63) < 5 || (y & 63) < 5 ? 0.5 : 0; wv[k] = Math.sin(p / 16 * 6.283) * 0.34 + Math.sin(q / 8 * 6.283) * 0.2 + r + fine[k] * 0.5; }
  const cloth = patch(std({ normalMap: normalTex(map(wv, (v, i) => v + stain[i] * 0.4), 0.55, an), roughnessMap: dataTex(map(stain, v => 0.5 + v * 0.6), map(wv, v => 0.72 - v * 0.12), map(wv, (v, i) => 0.42 + v * 0.3 + stain[i] * 0.5), an) }), 'diffuseColor.rgb * 1.3', '0.95', '0.0');
  // glove: tight knit with leather-like grain
  const kn = new Float32Array(N * N); for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) kn[k] = Math.abs(Math.sin(x / N * 6.283 * 40 + ((y >> 3) & 1) * 1.57)) * Math.abs(Math.sin(y / N * 6.283 * 32)) * 0.8 + fine[k] * 0.45 + peb[k] * 0.5;
  const glove = patch(std({ normalMap: normalTex(kn, 0.62, an), roughnessMap: dataTex(map(soft, v => 0.5 + v * 0.7), map(kn, v => 0.7 - v * 0.18), map(soft, (v, i) => 0.36 + v * 0.45 + kn[i] * 0.28), an) }), 'diffuseColor.rgb * 1.4', '0.7', '0.0', GLOVE);
  const all = { metal, poly, cloth, glove };
  for (const k of ['metal', 'poly', 'cloth', 'glove']) all[k].name = 'vm-' + k;
  // coated lens
  all.glass = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { env: { value: new THREE.Color(0.35, 0.4, 0.55) } },
    vertexShader: 'varying vec3 vN, vV; varying vec2 vP; void main(){ vP = position.xy; vec4 m = modelViewMatrix * vec4(position,1.); vV = -m.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform vec3 env; varying vec3 vN, vV; varying vec2 vP; void main(){ float c = abs(dot(normalize(vN), normalize(vV))); float f = pow(1. - c, 3.); vec3 coat = mix(vec3(.16,.32,.75), vec3(.75,.3,.42), smoothstep(.45,.9,1.-c)); gl_FragColor = vec4(env * coat * (.12 + 2.0 * f), .012 + .5 * f);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  // collimated dot: drawn where the line of sight is parallel to the optic axis, so it sits at infinity like a real red dot
  all.reticle = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { eye: { value: new THREE.Vector3() }, power: { value: 1 }, size: { value: 0.0032 } },
    vertexShader: 'varying vec3 vL; void main(){ vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 eye; uniform float power, size; varying vec3 vL; void main(){ vec3 d = vL - eye; vec2 a = d.xy / max(1e-5, -d.z); float r = length(a), w = fwidth(r); float k = 1. - smoothstep(size - w, size + w, r); float g = exp(-r * r / (size * size * 9.)) * .05; gl_FragColor = vec4(vec3(5.5, .05, .03) * k + vec3(1.6,.03,.02) * g, k) * power;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  all.dot = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); // sight dots, coloured per vertex
  // small engraved text
  all.decal = text => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; text(g); const t = new THREE.CanvasTexture(c); t.anisotropy = an; return new THREE.MeshStandardMaterial({ color: 0x8c8c86, alphaMap: t, transparent: true, depthWrite: false, roughness: 0.7, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 }); };
  // reflections: use the world's environment, or a small dusk gradient when there is none
  let fallback = null; const lit = [metal, poly, cloth, glove];
  all.sync = () => {
    let e = ctx.scene.environment;
    if (!e) { if (!fallback) { const s = new THREE.Scene(), g = new THREE.SphereGeometry(5, 32, 16), c = []; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 5, x = p.getX(i) / 5, w = Math.max(0, -x * 0.8 + 0.2) * Math.exp(-Math.abs(y) * 5); const k = y > 0 ? 1 : 0.22; c.push(0.24 * k + w * 2.6, 0.3 * k + w * 1.15, 0.48 * k + w * 0.45); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false }))); const pm = new THREE.PMREMGenerator(ctx.renderer); fallback = pm.fromScene(s, 0.02).texture; pm.dispose(); g.dispose(); } e = fallback; }
    const k = (ctx.scene.environment ? ctx.scene.environmentIntensity : 1) * 1.2;
    for (const m of lit) { if (m.envMap !== e) { m.envMap = e; m.needsUpdate = true; } m.envMapIntensity = k; }
  };
  all.sync(); return all;
}
// surfaces (linear albedo). Metals: colour is F0.
export const S = {
  anod: { mat: 'metal', color: [0.082, 0.088, 0.100], rough: 0.36, metal: 1, wear: 1.1 },
  anodL: { mat: 'metal', color: [0.060, 0.065, 0.075], rough: 0.41, metal: 1, wear: 1.1 },
  anod2: { mat: 'metal', color: [0.062, 0.064, 0.07], rough: 0.46, metal: 1, wear: 1.05 },
  steel: { mat: 'metal', color: [0.16, 0.16, 0.165], rough: 0.42, metal: 1 },
  dark: { mat: 'metal', color: [0.03, 0.03, 0.032], rough: 0.6, metal: 0.7 },
  bright: { mat: 'metal', color: [0.5, 0.49, 0.47], rough: 0.3, metal: 1, wear: 0 },
  brass: { mat: 'metal', color: [0.78, 0.52, 0.24], rough: 0.3, metal: 1, wear: 0 },
  copper: { mat: 'metal', color: [0.7, 0.33, 0.2], rough: 0.34, metal: 1, wear: 0 },
  poly: { mat: 'poly', color: [0.022, 0.0225, 0.024], rough: 0.74, metal: 0 },
  fde: { mat: 'poly', color: [0.135, 0.104, 0.071], rough: 0.82, metal: 0, wear: 0.9 },
  rubber: { mat: 'poly', color: [0.012, 0.012, 0.0125], rough: 0.85, metal: 0, wear: 0 },
  white: { mat: 'poly', color: [0.62, 0.75, 0.6], rough: 0.5, metal: 0, wear: 0 },
  olive: { mat: 'metal', color: [0.05, 0.058, 0.03], rough: 0.65, metal: 0.1, wear: 0.55 }
};
