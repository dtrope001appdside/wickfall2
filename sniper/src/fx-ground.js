// What the ground is made of at a point, and flat rings on it: blast wave with its dust sheet, and ripples in puddles.
import * as THREE from 'three';
// The ground look (soil, asphalt, slabs, puddles) is decided inside the ground shader. Run that same shader once from above with its
// masks as output and keep the result on the CPU, so that impacts always match what is on screen. Returns at(x, z, out {kind, damp}).
export function scanGround(ctx, N) {
  const none = (x, z, o) => o, g = ctx.scene.getObjectByName('ground'), src = g?.material; if (!src?.isMeshStandardMaterial || !g.geometry) return none;
  g.geometry.computeBoundingBox(); const half = g.geometry.boundingBox.max.x, r = ctx.renderer; let ok = false;
  const m = src.clone(); m.onBeforeCompile = (sh, rr) => { src.onBeforeCompile(sh, rr); const f = sh.fragmentShader; ok = ['float soil=', 'float slab=', 'float pud=', 'float damp_='].every(k => f.includes(k)); if (ok) { const i = f.lastIndexOf('}'); sh.fragmentShader = f.slice(0, i) + '\ngl_FragColor=vec4(soil,slab,pud,damp_);\n}'; } }; m.customProgramCacheKey = () => 'fx-ground-scan';
  const s = new THREE.Scene(), mesh = new THREE.Mesh(g.geometry, m), cam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 20); s.add(mesh); s.fog = ctx.scene.fog; s.environment = ctx.scene.environment; mesh.frustumCulled = false; cam.position.set(0, 10, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
  const rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false }), old = r.getRenderTarget(), D = new Uint8Array(N * N * 4); r.setRenderTarget(rt); r.render(s, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, D); r.setRenderTarget(old); m.dispose(); rt.dispose(); if (!ok) return none;
  return (x, z, o) => { const i = Math.floor((x + half) / (2 * half) * N), j = Math.floor((half - z) / (2 * half) * N); if (i < 0 || j < 0 || i >= N || j >= N) return o; const k = (j * N + i) * 4; o.damp = D[k + 3] / 255; o.kind = D[k + 2] > 150 ? 'water' : D[k] > 128 ? 'dirt' : D[k + 1] > 128 ? 'concrete' : 'asphalt'; return o; };
}
const VS = `precision highp float; in vec4 aP, aQ; out vec2 vP; flat out vec4 vQ; out float vZ; out float vFog; uniform vec3 uFog; // aP position radius | aQ kind progress seed -
void main(){ vP=position.xz*2.; vQ=aQ; vec3 w=aP.xyz+vec3(vP.x,0.,vP.y)*aP.w; vec4 mv=viewMatrix*vec4(w,1.); vZ=-mv.z; float d=length(mv.xyz); vFog=uFog.x>0.?1.-exp(-uFog.x*uFog.x*d*d):uFog.z>0.?smoothstep(uFog.y,uFog.z,d):0.; gl_Position=aP.w>0.?projectionMatrix*mv:vec4(2.,2.,2.,1.); }`;
const FS = `precision highp float; precision highp int; in vec2 vP; flat in vec4 vQ; in float vZ; in float vFog; out vec4 o;
uniform highp sampler2D uDepth; uniform vec4 uProj; uniform float uSoft, uPlain; uniform vec3 uAmbUp, uSunCol, uFogCol;
float h2(vec2 p){ uvec2 q=uvec2(ivec2(p)+4096)*uvec2(1597334673u,3812015801u); uint n=(q.x^q.y)*1597334673u; n^=n>>15; return float(n)*2.3283064e-10; }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*8.9+1.)*.08; }
void main(){ float r=length(vP), t=vQ.y; if(r>1.) discard; if(uSoft>.5){ float z=texture(uDepth,gl_FragCoord.xy*uProj.zw).r; if(uProj.x*uProj.y/(uProj.y-z*(uProj.y-uProj.x))<vZ-.05-vZ*.004) discard; }
  vec3 c; float a;
  if(vQ.x<.5){ // blast: a thin front that outruns a torn sheet of dust
    float k=1.-pow(1.-min(t*2.4,1.),2.6), n=fbm(vP*5.+vQ.z), n2=fbm(vec2(atan(vP.y,vP.x)*5.,r*3.-t*2.)+vQ.z); float R=k*.96*(.93+.12*n2);
    float front=smoothstep(R-.10,R-.012,r)*smoothstep(R+.012,R-.004,r)*pow(1.-min(t*2.4,1.),1.2);
    float S=(1.-pow(1.-t,4.))*.88, sheet=smoothstep(S,S*.72,r+(n2-.5)*.34)*smoothstep(.02,S*.8+.03,r)*smoothstep(.22,.62,n*.6+n2*.5)*pow(1.-t,1.6)*smoothstep(0.,.05,t);
    a=clamp(front*.36+sheet*.62,0.,.8); c=vec3(.42,.39,.35)*(uAmbUp*.8+uSunCol*.14)*.31831*(.8+.5*n); }
  else { // ripples: a packet of crests that widens and dies; crests mirror brighter sky, troughs the dark water
    float R=.95*pow(t,.6), w=.10+.30*t, x=(r-R+w*.5)/w; float e=exp(-x*x*2.2)*pow(1.-t,1.3)*smoothstep(1.,.85,r)*smoothstep(0.,.08,t)*(.7+.6*vn(vP*3.+vQ.z)); float s=sin((r-R)*(62.-26.*t)), up=max(s,0.); a=e*(up*up*.26+max(-s,0.)*.42); c=s>0.?uAmbUp*.31831*.8+uSunCol*.008:vec3(.008); }
  if(a<.004) discard; c=mix(c,uFogCol,vFog); if(uPlain>.5) c=pow(min(c,1.),vec3(.4545)); o=vec4(c*a,a); }`;
export function createRings(U, cap) {
  const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); geo.setAttribute('position', q.attributes.position); geo.setIndex(q.index); geo.instanceCount = cap;
  const P = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), Q = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); P.setUsage(THREE.DynamicDrawUsage); Q.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aP', P); geo.setAttribute('aQ', Q);
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 49; const b = Array.from({ length: cap }, () => ({ t: 0, life: 0, r: 0 })); let next = 0, live = 0;
  mesh.onBeforeRender = () => { const on = U.uSoft.value < 0.5; if (mat.depthTest !== on) mat.depthTest = on; };
  return { mesh,
    // kind 0 blast, 1 ripple. The first two slots belong to blasts, so rifle fire into water cannot cut one short.
    add(kind, x, y, z, r, life, delay = 0) { const i = kind ? 2 + (next = (next + 1) % (cap - 2)) : b[0].life > 0 && b[1].life <= 0 ? 1 : b[0].t - b[0].life > b[1].t - b[1].life || b[0].life <= 0 ? 0 : 1, e = b[i]; e.t = -delay - 1e-6; e.life = life; e.r = r; P.setXYZW(i, x, y + (kind ? 0.004 : 0.02), z, 0); Q.setXYZW(i, kind, 0, Math.random() * 60, 0); live = 1; },
    update(dt) { if (!live) return; live = 0; for (let i = 0; i < cap; i++) { const e = b[i]; if (e.life <= 0) continue; live = 1; e.t += dt; if (e.t >= e.life) { e.life = 0; P.setW(i, 0); continue; } P.setW(i, e.t > 0 ? e.r : 0); Q.setY(i, Math.max(0, e.t / e.life)); } P.needsUpdate = Q.needsUpdate = true; },
    clear() { for (let i = 0; i < cap; i++) { b[i].life = 0; P.setW(i, 0); } P.needsUpdate = true; live = 0; } };
}
