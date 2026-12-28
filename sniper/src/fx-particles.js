// CPU-simulated particles drawn as one instanced mesh with premultiplied alpha, plus GPU dust motes around the camera.
import * as THREE from 'three';
import { TILE } from './fx-atlas.js';
// field offsets in the particle store
const F = { px: 0, py: 1, pz: 2, vx: 3, vy: 4, vz: 5, age: 6, life: 7, s0: 8, s1: 9, grow: 10, rot: 11, vrot: 12, r: 13, g: 14, b: 15, a: 16, fadeIn: 17, tile: 18, frames: 19, mode: 20, grav: 21, drag: 22, stretch: 23, floor: 24, sun: 25, glow: 26, soft: 27, near: 28, wind: 29, ax: 30, ay: 31, az: 32, kind: 33, len: 34, dist: 35, turb: 36, fadePow: 37, bounce: 38, seed: 39 }, N = 40;
export const MODE = { LIT: 0, ADD: 1, FIRE: 2 };
const LIGHTS = `
uniform vec3 uAmbUp, uAmbDown, uSunCol, uSunDir; uniform vec3 uLP[LN]; uniform vec4 uLC[LN]; uniform vec4 uLD[LN]; uniform vec3 uFogCol; uniform vec3 uFog; uniform float uPlain;
vec3 lamps(vec3 p, out vec3 dirSum){ vec3 s=vec3(0.); dirSum=vec3(0.); for(int i=0;i<LN;i++){ vec3 d=uLP[i]-p; float q=dot(d,d); float cut=uLC[i].w; if(cut<=0.) continue; float l=sqrt(q); vec3 n=d/max(l,1e-3); float w=clamp(1.-pow(l/cut,4.),0.,1.); float a=w*w/max(q,.12); if(uLD[i].w>-1.) a*=smoothstep(uLD[i].w,mix(uLD[i].w,1.,.35),dot(-n,uLD[i].xyz)); vec3 c=uLC[i].rgb*a; c/=1.+max(c.r,max(c.g,c.b))*.11; s+=c; dirSum+=n*dot(c,vec3(.33)); } return s; }
float fogAmount(float d){ return uFog.x>0. ? 1.-exp(-uFog.x*uFog.x*d*d) : uFog.z>0. ? smoothstep(uFog.y,uFog.z,d) : 0.; }
`;
const DEPTH = `
uniform sampler2D uDepth; uniform vec4 uProj; // near, far, 1/width, 1/height
float sceneDepth(){ float z=texture(uDepth,gl_FragCoord.xy*uProj.zw).r; return uProj.x*uProj.y/(uProj.y-z*(uProj.y-uProj.x)); }
`;
const VS = `precision highp float;
in vec4 a0,a1,a2,a3,a4; // pos size | axis rot | colour alpha | tile frameBlend mode glow | sun soft near frames
out vec2 vUv; out vec4 vCol; flat out vec4 vA; flat out vec2 vR; out vec3 vAmb; out vec3 vSun; out vec3 vLampDir; out float vZ; out vec2 vC; out float vFog; out float vY; flat out vec2 vSN; flat out vec4 vSunV;
uniform float uPix; ${LIGHTS}
void main(){
  vec3 P=a0.xyz; vec3 toCam=cameraPosition-P; float dist=length(toCam); vec3 V=toCam/max(dist,1e-4); vec2 c=position.xy*2.; float size=a0.w; float k=1.;
  float m=dist*uPix*.75; float hw=max(size,m); k=size/hw; vec3 wp; float al=length(a1.xyz);
  vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  if(al>1e-4){ vec3 A=a1.xyz, sd=cross(A/al,V); float sl=length(sd); sd = sl>1e-3 ? sd/sl : right; vec3 al2=normalize(cross(V,sd)); wp=P+A*c.x+sd*hw*c.y+al2*hw*c.x*smoothstep(.35,.0,sl); vR=vec2(1.,0.); }
  else { float cs=cos(a1.w), sn=sin(a1.w); vec2 r=vec2(cs*c.x-sn*c.y,sn*c.x+cs*c.y)*hw; wp=P+right*r.x+up*r.y; vR=vec2(cs,sn); }
  vec4 mv=viewMatrix*vec4(wp,1.); vZ=-mv.z; vY=wp.y; gl_Position=projectionMatrix*mv; if(a2.w<=0.||size<=0.) gl_Position=vec4(2.,2.,2.,1.);
  vUv=position.xy+.5; vC=c; vCol=vec4(a2.rgb,a2.a*mix(k,1.,step(a3.z,.5)*.0+.12)); vA=a3; vSN=a4.yz;
  vec3 ld; vec3 L=lamps(P,ld); vAmb=mix(uAmbDown,uAmbUp,.62)+L*.55; float lm=length(ld); vLampDir=(viewMatrix*vec4(ld*1.6,0.)).xyz;
  float mu=dot(-V,uSunDir), g=.55; float hg=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5); vSun=uSunCol*a4.x; vSunV=vec4((viewMatrix*vec4(uSunDir,0.)).xyz, .30*hg); vFog=fogAmount(dist);
}`;
const FS = `precision highp float;
in vec2 vUv; in vec4 vCol; flat in vec4 vA; flat in vec2 vR; in vec3 vAmb,vSun,vLampDir; in float vZ; in vec2 vC; in float vFog; in float vY; flat in vec2 vSN; flat in vec4 vSunV; out vec4 o;
uniform sampler2D uTex; uniform float uSoft; ${DEPTH.replace('uniform sampler2D', 'uniform highp sampler2D')} ${LIGHTS.replace(/vec3 lamps[^\n]*\n/, '')}
vec4 tile(float t,vec2 uv,vec2 dx,vec2 dy){ vec2 c=vec2(mod(t,8.),floor(t/8.)); return textureGrad(uTex,(c+clamp(uv,.012,.988))*.125,dx,dy); }
vec3 fire(float h){ return vec3(1.,.27,.035)*smoothstep(.06,.5,h)*1.4 + vec3(4.6,1.5,.20)*smoothstep(.34,.85,h) + vec3(8.,4.9,1.9)*smoothstep(.8,1.2,h); }
void main(){
  vec2 dx=dFdx(vUv)*.125, dy=dFdy(vUv)*.125; float t0=floor(vA.x); vec4 s=tile(t0,vUv,dx,dy); if(vA.y>0.) s=mix(s,tile(t0+1.,vUv,dx,dy),vA.y);
  float f=1.; if(uSoft>.5){ float d=sceneDepth()-vZ; f=clamp(d/max(vSN.x,1e-3),0.,1.); if(d<=0.) discard; f=f*f*(3.-2.*f); } else f=smoothstep(0.,vSN.x*.8,vY); // without scene depth, fade towards the ground plane
  if(vSN.y>0.) f*=smoothstep(vSN.y*.25,vSN.y,vZ);
  float a=s.r*vCol.a*f; if(a<.002) discard; vec3 rgb; float al=a;
  vec2 n2=s.gb*2.-1.; n2=vec2(vR.x*n2.x-vR.y*n2.y,vR.y*n2.x+vR.x*n2.y); vec3 n=vec3(n2,sqrt(max(0.,1.-dot(n2,n2))));
  if(vA.z>.5&&vA.z<1.5){ rgb=mix(vCol.rgb,vec3(dot(vCol.rgb,vec3(.4)))*vec3(1.6,1.45,1.2),s.a*.75)*a*(.35+1.3*s.a); al=0.; }
  else { float thin=1.-s.r; float nl=clamp(dot(n,vSunV.xyz)*.6+.4,0.,1.); nl*=mix(nl,1.,.35);
    vec3 L=vAmb*(.55+.45*n.y*.6+.25)*mix(.35,1.,s.a)+vSun*(nl*.85*mix(.5,1.,s.a)+vSunV.w*thin*thin*.9)+max(0.,dot(n,vLampDir))*vAmb/(dot(vAmb,vec3(.33))+1e-3)*.6;
    rgb=vCol.rgb*L*.31831;
    if(vA.z>1.5){ float h=s.a*vA.w; rgb=rgb*.6+fire(h)*smoothstep(0.,.25,h); al*=.92; } else rgb+=fire(vA.w*(1.25-s.a))*.5;
    rgb*=al; }
  if(al>0.) rgb=mix(rgb,uFogCol*al,vFog); else rgb*=1.-vFog;
  o=vec4(rgb,al);
  if(uPlain>.5){ // drawn straight to the canvas: apply the same output transform as the scene
    #ifdef TONE_MAPPING
    vec3 b=o.rgb/max(al,.001); if(al>0.) b=toneMapping(b)*al; else b=toneMapping(o.rgb); o.rgb=b;
    #endif
    o.rgb = al>0. ? linearToOutputTexel(vec4(o.rgb/max(al,.001),1.)).rgb*al : linearToOutputTexel(vec4(o.rgb,1.)).rgb; }
}`;
const MVS = `precision highp float; in vec4 seed; out float vA; out vec3 vC; out float vZ; uniform float uTime,uPix,uPR; ${LIGHTS}
void main(){ vec3 B=vec3(14.,7.,14.); vec3 drift=vec3(.22,-.035,.13)*uTime*(.5+seed.w)+vec3(sin(uTime*.31+seed.x*40.),sin(uTime*.23+seed.y*50.)*.6,cos(uTime*.27+seed.z*60.))*.28;
  vec3 p=mod(seed.xyz*B+drift-cameraPosition,B)-B*.5; vec3 w=p+cameraPosition; float d=length(p); vec4 mv=viewMatrix*vec4(w,1.); vZ=-mv.z; gl_Position=projectionMatrix*mv;
  float px=(.0009+.0021*seed.w*seed.w)/max(d*uPix,1e-5)*2.; float sz=max(px,1.4); gl_PointSize=min(sz*1.6,14.); vec3 ld; vec3 L=lamps(w,ld); float mu=dot(p/max(d,1e-3),uSunDir), g=.72; float hg=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
  float tw=.55+.45*sin(uTime*(1.1+seed.w*2.3)+seed.x*90.); vC=(uSunCol*.30*hg*tw+L*.9+mix(uAmbDown,uAmbUp,.6)*.35)*.31831; vA=min(1.,px*px/(sz*sz))*smoothstep(.35,1.1,d)*smoothstep(6.9,4.,d)*step(.02,w.y)*.8; }`;
const MFS = `precision highp float; in float vA; in vec3 vC; in float vZ; out vec4 o; uniform float uSoft; ${DEPTH.replace('uniform sampler2D', 'uniform highp sampler2D')} uniform float uPlain;
void main(){ vec2 p=gl_PointCoord*2.-1.; float a=vA*smoothstep(1.,.15,length(p)); if(uSoft>.5&&sceneDepth()<vZ) discard; if(a<.003) discard; vec3 c=vC*a; if(uPlain>.5) c=pow(c,vec3(.4545))*.5; o=vec4(c,a*.35); }`;
export function createParticles(ctx, atlas, cap, motes) {
  const D = new Float32Array(cap * N), out = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * 20), 20); out.setUsage(THREE.DynamicDrawUsage);
  const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); geo.setAttribute('position', q.attributes.position); geo.setIndex(q.index);
  for (let i = 0; i < 5; i++) geo.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(out, 4, i * 4)); geo.instanceCount = 1;
  const LN = 10, v3 = n => Array.from({ length: n }, () => new THREE.Vector3()), v4 = n => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 0));
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
  const U = { uTex: { value: atlas }, uDepth: { value: white }, uProj: { value: new THREE.Vector4(0.03, 900, 1, 1) }, uSoft: { value: 0 }, uPlain: { value: 1 }, uPix: { value: 0.001 }, uTime: { value: 0 },
    uAmbUp: { value: new THREE.Vector3(1, 1, 1) }, uAmbDown: { value: new THREE.Vector3(0.4, 0.4, 0.4) }, uSunCol: { value: new THREE.Vector3(3, 2, 1.3) }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uLP: { value: v3(LN) }, uLC: { value: v4(LN) }, uLD: { value: v4(LN) }, uFogCol: { value: new THREE.Color(0) }, uFog: { value: new THREE.Vector3() } };
  const opt = { glslVersion: THREE.GLSL3, uniforms: U, defines: { LN }, transparent: true, depthWrite: false, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const mat = new THREE.ShaderMaterial({ ...opt, side: THREE.DoubleSide, vertexShader: VS, fragmentShader: FS }), mesh = new THREE.Mesh(geo, mat);
  const mg = new THREE.BufferGeometry(), ms = new Float32Array(motes * 4); for (let i = 0; i < ms.length; i++) ms[i] = Math.random(); mg.setAttribute('seed', new THREE.BufferAttribute(ms, 4)); mg.setDrawRange(0, motes);
  const mmat = new THREE.ShaderMaterial({ ...opt, vertexShader: MVS, fragmentShader: MFS }), pts = new THREE.Points(mg, mmat);
  mesh.frustumCulled = pts.frustumCulled = false; mesh.renderOrder = 51; pts.renderOrder = 50; mesh.castShadow = mesh.receiveShadow = false;
  const group = new THREE.Group(); group.name = 'fx-overlay'; group.add(pts, mesh);
  let n = 0;
  // `P` is one reusable description. begin() restores defaults; emit() copies it into the store.
  const P = { px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, life: 1, s0: 0.1, s1: 0.1, grow: 0.5, rot: 0, vrot: 0, r: 1, g: 1, b: 1, a: 1, fadeIn: 0, tile: 0, frames: 0, mode: 0, grav: 0, drag: 0, stretch: 0, floor: -99, sun: 1, glow: 0, soft: 0.3, near: 0.5, wind: 0, ax: 0, ay: 0, az: 0, kind: 0, len: 0, dist: 0, turb: 0, fadePow: 1, bounce: 0.35 };
  const DEF = { ...P }, KEYS = Object.keys(DEF);
  const begin = () => { for (let i = 0; i < KEYS.length; i++) P[KEYS[i]] = DEF[KEYS[i]]; P.rot = Math.random() * 6.283; return P; };
  const emit = () => { let i = n; if (n >= cap) i = (Math.random() * cap) | 0; else n++; const o = i * N; for (let k = 0; k < KEYS.length; k++) D[o + F[KEYS[k]]] = P[KEYS[k]]; D[o + F.age] = -1; D[o + F.seed] = Math.random() * 100; };
  const keys = new Uint8Array(cap), order = new Uint16Array(cap), bins = new Uint16Array(257), O = out.array;
  function update(dt, time) {
    for (let i = 0; i < n; i++) {
      const o = i * N; let age = D[o + F.age]; if (age < 0) { D[o + F.age] = 0; continue; } // always drawn at least once
      age += dt; if (age >= D[o + F.life]) { n--; if (i !== n) D.copyWithin(o, n * N, n * N + N); i--; continue; } D[o + F.age] = age;
      if (D[o + F.kind] === 1) continue; // tracers are placed analytically
      const dr = Math.exp(-D[o + F.drag] * dt), w = D[o + F.wind]; let vx = D[o + F.vx] * dr, vy = D[o + F.vy] * dr - D[o + F.grav] * dt, vz = D[o + F.vz] * dr;
      const tb = D[o + F.turb]; if (tb > 0) { const s = D[o + F.seed]; vx += Math.sin(time * 1.7 + s + D[o + 1] * 0.9) * tb * dt; vz += Math.cos(time * 1.3 + s * 1.7 + D[o + 1] * 0.8) * tb * dt; vy += Math.sin(time * 1.1 + s * 2.3) * tb * 0.4 * dt; }
      D[o] += (vx + w * 0.55) * dt; D[o + 1] += vy * dt; D[o + 2] += (vz + w * 0.32) * dt; const fl = D[o + F.floor];
      if (D[o + 1] < fl && vy < 0) { D[o + 1] = fl; const b = D[o + F.bounce]; vy *= -b; vx *= 0.35 + b; vz *= 0.35 + b; if (Math.abs(vy) < 0.25) vy = 0; }
      D[o + 3] = vx; D[o + 4] = vy; D[o + 5] = vz; D[o + F.rot] += D[o + F.vrot] * dt;
    }
  }
  function write(cam) { // depth-sorted (256 logarithmic bins) into the instance buffer
    const e = cam.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14], fx = -e[8], fy = -e[9], fz = -e[10]; bins.fill(0);
    for (let i = 0; i < n; i++) { const o = i * N, z = (D[o] - cx) * fx + (D[o + 1] - cy) * fy + (D[o + 2] - cz) * fz, k = z <= 0.05 ? 255 : Math.max(0, Math.min(255, 255 - ((Math.log2(z) + 4.33) * 23) | 0)); keys[i] = k; bins[k + 1]++; }
    for (let k = 0; k < 256; k++) bins[k + 1] += bins[k]; for (let i = 0; i < n; i++) order[bins[keys[i]]++] = i;
    for (let j = 0; j < n; j++) {
      const o = order[j] * N, w = j * 20, age = Math.max(0, D[o + F.age]), t = age / D[o + F.life], fi = D[o + F.fadeIn]; let a = D[o + F.a] * Math.pow(1 - t, D[o + F.fadePow]); if (fi > 0 && age < fi) a *= (age + 0.008) / (fi + 0.008);
      const sz = D[o + F.s0] + (D[o + F.s1] - D[o + F.s0]) * Math.pow(t, D[o + F.grow]), st = D[o + F.stretch]; let ax = D[o + F.ax], ay = D[o + F.ay], az = D[o + F.az], x = D[o], y = D[o + 1], z = D[o + 2], glow = D[o + F.glow];
      if (D[o + F.kind] === 1) { const v = Math.hypot(D[o + 3], D[o + 4], D[o + 5]), d = D[o + F.turb] + age * v, h = Math.min(d, D[o + F.dist]), tl = Math.min(h, Math.max(0, d - D[o + F.len])), m = (h + tl) / 2 / v, l = Math.max(0.0001, (h - tl) / 2 / v); x += D[o + 3] * m; y += D[o + 4] * m; z += D[o + 5] * m; ax = D[o + 3] * l; ay = D[o + 4] * l; az = D[o + 5] * l; a = h - tl > 0.01 ? D[o + F.a] : 0; }
      else if (st > 0) { ax = D[o + 3] * st; ay = D[o + 4] * st; az = D[o + 5] * st; }
      else if (D[o + F.kind] === 2) { const s = 0.35 + 0.65 * Math.pow(t, D[o + F.grow]); ax *= s; ay *= s; az *= s; x += ax; y += ay; z += az; } // jets grow out of the surface
      const fr = D[o + F.frames] > 0 ? t * (D[o + F.frames] - 1.01) : 0, ff = Math.floor(fr); if (glow > 0) glow *= D[o + F.mode] === 2 ? 1 - t * 0.75 : Math.pow(1 - t, 3);
      O[w] = x; O[w + 1] = y; O[w + 2] = z; O[w + 3] = sz; O[w + 4] = ax; O[w + 5] = ay; O[w + 6] = az; O[w + 7] = D[o + F.rot]; O[w + 8] = D[o + F.r]; O[w + 9] = D[o + F.g]; O[w + 10] = D[o + F.b]; O[w + 11] = a;
      O[w + 12] = D[o + F.tile] + ff; O[w + 13] = fr - ff; O[w + 14] = D[o + F.mode]; O[w + 15] = glow; O[w + 16] = D[o + F.sun]; O[w + 17] = D[o + F.soft]; O[w + 18] = D[o + F.near]; O[w + 19] = 0;
    }
    if (!n) O.fill(0, 0, 20); geo.instanceCount = Math.max(1, n); out.clearUpdateRanges(); out.addUpdateRange(0, Math.max(1, n) * 20); out.needsUpdate = true;
  }
  return { group, mesh, points: pts, U, begin, emit, P, update, write, white, clear() { n = 0; }, get count() { return n; }, LN,
    setSoft(depth, w, h, cam) { const on = !!depth; U.uSoft.value = on ? 1 : 0; U.uPlain.value = on ? 0 : 1; U.uDepth.value = depth || white; U.uProj.value.set(cam.near, cam.far, 1 / w, 1 / h); if (mat.depthTest === on) { mat.depthTest = mmat.depthTest = !on; } U.uPix.value = 2 * Math.tan(cam.fov * Math.PI / 360) / h; } };
}
