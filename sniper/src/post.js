// HDR pipeline: MSAA half-float scene -> AO -> soft particles -> bloom and sun shafts -> tone map, grade, sRGB (once).
import * as THREE from 'three';
import { NIGHT } from './map.js';
const VERT = `out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const HEAD = `precision highp float; precision highp int; precision highp sampler2D; in vec2 vUv; out vec4 o;
uniform vec4 uProj; uniform vec4 uRay; // near far - - | tan half fov x,y and centre offset
float lin(float z){ return uProj.x*uProj.y/(uProj.y-z*(uProj.y-uProj.x)); }
vec3 vpos(vec2 uv,float d){ return vec3((uv*2.-1.+uRay.zw)*uRay.xy*d,-d); }
`;
// Half-resolution horizon AO. Output: visibility, linear depth.
const AO = HEAD + `uniform sampler2D tDepth; uniform vec2 uFull; uniform float uRadius, uPxScale, uFade; uniform float uRot;
float D(ivec2 p){ return lin(texelFetch(tDepth,clamp(p,ivec2(0),ivec2(uFull)-1),0).r); }
vec3 at(ivec2 p){ return vpos((vec2(p)+.5)/uFull,D(p)); }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy)*2; float d=D(p); o=vec4(1.,d,0.,1.); float fade=smoothstep(1.0,1.7,d)*smoothstep(uFade,uFade*.55,d); if(fade<=0.) return; vec3 P=at(p);
  vec3 l=P-at(p-ivec2(2,0)), r=at(p+ivec2(2,0))-P, b=P-at(p-ivec2(0,2)), t=at(p+ivec2(0,2))-P; vec3 dx=abs(l.z)<abs(r.z)?l:r, dy=abs(b.z)<abs(t.z)?b:t; vec3 N=normalize(cross(dx,dy)), V=normalize(-P);
  P+=N*d*.0012; ivec2 q=ivec2(gl_FragCoord.xy)&3; float n1=(float(((q.x+q.y)&3)*4+(q.x&3))+.5)/16., n2=(float((q.y-q.x)&3)+.5)*.25; n1=fract(n1+uRot);
  float rad=min(uRadius*uPxScale/d,uFull.y*.22); if(rad<3.) return; float vis=0.;
  for(int s=0;s<SLICES;s++){ float ph=(float(s)+n1)*3.14159265/float(SLICES); vec2 w=vec2(cos(ph),sin(ph)); vec3 dir=vec3(w,0.); vec3 od=dir-dot(dir,V)*V; vec3 ax=normalize(cross(dir,V)); vec3 pn=N-ax*dot(N,ax); float pl=length(pn); float sg=sign(dot(od,pn)); float cn=clamp(dot(pn,V)/max(pl,1e-4),0.,1.); float n=sg*acos(cn); float sn=sin(n);
    float h[2]; for(int k=0;k<2;k++){ float side=k==0?-1.:1.; float low=cos(n+side*1.5707963); float hc=low;
      for(int i=0;i<STEPS;i++){ float f=(float(i)+n2)/float(STEPS); f=f*f+2.2/rad; ivec2 sp=p+ivec2(round(w*side*f*rad)); if(any(lessThan(sp,ivec2(0)))||any(greaterThanEqual(sp,ivec2(uFull)))) break; vec3 S=at(sp); if(-S.z<.95) continue; vec3 v=S-P; float L=length(v); float c=dot(v/L,V); float fo=clamp((1.-L/uRadius)*1.8,0.,1.); c=mix(low,c,fo); hc=max(hc,c); }
      h[k]=side*acos(clamp(hc,-1.,1.)); }
    float h0=n+max(h[0]-n,-1.5707963), h1=n+min(h[1]-n,1.5707963); vis+=pl*((cn+2.*h0*sn-cos(2.*h0-n))+(cn+2.*h1*sn-cos(2.*h1-n)))*.25; }
  vis=clamp(vis/float(SLICES),0.,1.); o.r=mix(1.,vis,fade); }`;
const BLUR = HEAD + `uniform sampler2D tAO; uniform vec2 uDir; void main(){ ivec2 p=ivec2(gl_FragCoord.xy), m=textureSize(tAO,0)-1; vec2 c=texelFetch(tAO,p,0).rg; float s=c.r, w=1.; float k=14./max(c.g,.5);
  for(int i=-3;i<=3;i++){ if(i==0) continue; vec2 q=texelFetch(tAO,clamp(p+ivec2(uDir)*i,ivec2(0),m),0).rg; float x=exp(-abs(q.g-c.g)*k)*(1.-abs(float(i))*.17); s+=q.r*x; w+=x; } o=vec4(s/w,c.g,0.,1.); }`;
const APPLY = HEAD + `uniform sampler2D tColor,tDepth,tAO; uniform float uAO; uniform vec3 uFog; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 c=texelFetch(tColor,p,0); c.rgb=min(max(c.rgb,0.),vec3(300.)); if(c.r!=c.r||c.g!=c.g||c.b!=c.b) c.rgb=vec3(0.);
  if(uAO>0.){ float d=lin(texelFetch(tDepth,p,0).r); if(d<400.){ vec2 h=(vec2(p)+.5)*.5-.5; ivec2 b=ivec2(floor(h)), m=textureSize(tAO,0)-1; vec2 f=h-vec2(b); float s=0.,w=1e-4; for(int j=0;j<2;j++)for(int i=0;i<2;i++){ vec2 q=texelFetch(tAO,clamp(b+ivec2(i,j),ivec2(0),m),0).rg; float x=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)*exp(-abs(q.g-d)*12./max(d,.5))+1e-5; s+=q.r*x; w+=x; } float a=clamp(s/w,0.,1.);
    float fog=uFog.x>0.?exp(-uFog.x*uFog.x*d*d):uFog.z>0.?1.-smoothstep(uFog.y,uFog.z,d):1.; float L=dot(c.rgb,vec3(.2126,.7152,.0722)); a=mix(1.,a,uAO*fog*(1.-.55*smoothstep(.25,1.6,L))); // direct light and lamps keep most of their energy
    vec3 al=clamp(c.rgb/max(L,1e-3)*.35,0.,.9); c.rgb*=max(vec3(a),((a*(2.0404*al-.3324)-(4.7951*al-.6417))*a+(2.7552*al+.6903))*a); } } o=vec4(c.rgb,1.); }`;
const DOWN = HEAD + `uniform sampler2D tSrc; uniform vec2 uPx; uniform float uFirst; vec3 S(float x,float y){ return texture(tSrc,vUv+vec2(x,y)*uPx).rgb; } float K(vec3 c){ return uFirst>.5?1./(1.+max(c.r,max(c.g,c.b))):1.; }
void main(){ vec3 a=S(-2.,2.),b=S(0.,2.),c=S(2.,2.),d=S(-2.,0.),e=S(0.,0.),f=S(2.,0.),g=S(-2.,-2.),h=S(0.,-2.),i=S(2.,-2.),j=S(-1.,1.),k=S(1.,1.),l=S(-1.,-1.),m=S(1.,-1.); vec3 q0=(j+k+l+m)*.25,q1=(a+b+d+e)*.25,q2=(b+c+e+f)*.25,q3=(d+e+g+h)*.25,q4=(e+f+h+i)*.25; float w0=.5*K(q0),w1=.125*K(q1),w2=.125*K(q2),w3=.125*K(q3),w4=.125*K(q4); o=vec4((q0*w0+q1*w1+q2*w2+q3*w3+q4*w4)/(w0+w1+w2+w3+w4),1.); }`;
const UP = HEAD + `uniform sampler2D tSrc; uniform vec2 uPx; uniform float uW; vec3 S(float x,float y){ return texture(tSrc,vUv+vec2(x,y)*uPx).rgb; }
void main(){ o=vec4((S(0.,0.)*4.+(S(1.,0.)+S(-1.,0.)+S(0.,1.)+S(0.,-1.))*2.+S(1.,1.)+S(-1.,1.)+S(1.,-1.)+S(-1.,-1.))*.0625,uW); }`;
// Sky brightness near the sun, then two radial blurs.
const MASK = HEAD + `uniform sampler2D tSrc,tDepth; uniform vec2 uSun; uniform float uAspect; void main(){ float d=lin(texture(tDepth,vUv).r); vec2 q=(vUv-uSun)*vec2(uAspect,1.); vec3 c=min(texture(tSrc,vUv).rgb,vec3(6.)); o=vec4(c*smoothstep(250.,420.,d)*exp(-dot(q,q)*5.),1.); }`;
const RADIAL = HEAD + `uniform sampler2D tSrc; uniform vec2 uSun; uniform float uLen; void main(){ vec2 st=(uSun-vUv)*uLen*.125; vec3 s=vec3(0.); float w=0.; for(int i=0;i<8;i++){ float k=1.-float(i)*.07; vec2 u=vUv+st*float(i); vec2 e=max(vec2(0.),abs(u-.5)-.5); s+=texture(tSrc,clamp(u,.004,.996)).rgb*k*exp(-dot(e,vec2(3.))); w+=k; } o=vec4(s/w,1.); }`;
const FINAL = HEAD + `uniform sampler2D tColor,tBloom,tShaft; uniform vec2 uRes; uniform float uExp,uTime,uBloom,uShaft,uLow,uPulse,uDead,uSharp;
vec3 aces(vec3 c){ const mat3 A=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777)), B=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602)); c*=uExp/.6; c=A*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(B*c,0.,1.); }
vec3 srgb(vec3 c){ return mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308)))); }
float hs(uvec3 q){ q*=uvec3(1597334673u,3812015801u,2798796415u); uint n=(q.x^q.y^q.z)*1597334673u; n^=n>>15; n*=2246822519u; return float(n>>8)/16777216.; }
float lu(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
void main(){ vec2 px=1./uRes, q=vUv-.5; float r2=dot(q,q); vec2 ca=q*smoothstep(.10,.50,r2)*(${NIGHT ? '0.' : '.0042'}+.006*uLow); vec3 c=texture(tColor,vUv).rgb; if(r2>.10){ c.r=texture(tColor,vUv+ca).r; c.b=texture(tColor,vUv-ca).b; }
  vec3 n=texture(tColor,vUv+vec2(0.,px.y)).rgb,s=texture(tColor,vUv-vec2(0.,px.y)).rgb,e=texture(tColor,vUv+vec2(px.x,0.)).rgb,w=texture(tColor,vUv-vec2(px.x,0.)).rgb; // sharpening on compressed luminance, limited by local contrast
  float l=lu(c), a=l/(1.+l), b1=lu(n),b2=lu(s),b3=lu(e),b4=lu(w); b1/=1.+b1;b2/=1.+b2;b3/=1.+b3;b4/=1.+b4; float mn=min(a,min(min(b1,b2),min(b3,b4))),mx=max(a,max(max(b1,b2),max(b3,b4))); float amt=uSharp*sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.)); float t=clamp(a+(a-(b1+b2+b3+b4)*.25)*amt,mn*.92,min(mx*1.06,.995)); c*=clamp((t/(1.-t)+1e-5)/(l+1e-5),.5,2.);
  c=mix(c,texture(tBloom,vUv).rgb,uBloom); if(uShaft>0.) c+=texture(tShaft,vUv).rgb*uShaft;
  float vig=1.-smoothstep(.12,.62,r2)*.34; c*=vig; c=aces(c);
  float L=lu(c); c=mix(vec3(L),c,.97); c*=mix(vec3(.945,.995,1.075),vec3(1.028,1.,.955),smoothstep(.02,.62,L)); c=mix(c,c*c*(3.-2.*c),.10);
  if(uLow>0.){ L=lu(c); c=mix(c,vec3(L)*vec3(1.04,.98,.97),uLow*.68); float ed=smoothstep(.10,.52,r2)*uLow*(.62+.38*uPulse); c=mix(c,vec3(.20,.006,.004)*(.35+L),ed*.85); } if(uDead>0.){ L=lu(c); c=mix(c,vec3(L)*.55,uDead); }
  c=srgb(clamp(c,0.,1.)); uvec2 g=uvec2(gl_FragCoord.xy); uint fr=uint(mod(uTime*24.,1024.)); float gr=hs(uvec3(g,fr))+hs(uvec3(g,fr+77u))-1.; L=lu(c); c+=gr*(.007+.014*(1.-L)*smoothstep(0.,.12,L)); o=vec4(c,1.); }`;
export async function createPost(ctx) {
  const r = ctx.renderer, on = !!ctx.quality.post, high = ctx.quality.level === 'high'; r.info.autoReset = false;
  let warm = false;
  // Compile and upload everything while the loading screen is up, so the first shot and the first look around do not stall.
  function prewarm() {
    if (warm) return; warm = true; const back = []; ctx.camera.updateMatrixWorld(true); ctx.scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; back.push(o); } }); try { draw(1 / 60); } finally { for (const o of back) o.frustumCulled = true; }
  }
  if (!on) {
    const draw0 = () => { r.info.reset(); r.render(ctx.scene, ctx.camera); }; var draw = draw0;
    return { render: draw0, setSize() { prewarm(); }, setQuality() {}, enabled: false };
  }
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const fsq = new THREE.Mesh(tri), fcam = new THREE.Camera(); fsq.frustumCulled = false; const V2 = THREE.Vector2, uProj = { value: new THREE.Vector4() }, uRay = { value: new THREE.Vector4() };
  const mat = (frag, u, defines, x) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: frag, defines, uniforms: Object.assign({ uProj, uRay }, u), depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, ...x }), val = v => ({ value: v });
  const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, ...o });
  const scene = rt({ depthBuffer: true, samples: high ? 4 : 2 }); scene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const lit = rt(), near = { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, format: THREE.RGFormat }, ao0 = rt(near), ao1 = rt(near), MIPS = 6, mips = Array.from({ length: MIPS }, () => rt({ format: THREE.RGBAFormat })), sh0 = rt(), sh1 = rt();
  const mAO = mat(AO, { tDepth: val(scene.depthTexture), uFull: val(new V2()), uRadius: val(0.75), uPxScale: val(1), uFade: val(75), uRot: val(0) }, { SLICES: high ? 3 : 2, STEPS: high ? 5 : 4 });
  const mBlur = mat(BLUR, { tAO: val(null), uDir: val(new V2()) }), mApply = mat(APPLY, { tColor: val(scene.texture), tDepth: val(scene.depthTexture), tAO: val(ao0.texture), uAO: val(1), uFog: val(new THREE.Vector3()) });
  const mDown = mat(DOWN, { tSrc: val(null), uPx: val(new V2()), uFirst: val(0) }), mUp = mat(UP, { tSrc: val(null), uPx: val(new V2()), uW: val(0.5) }, undefined, { blending: THREE.CustomBlending, transparent: true, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const uSun = val(new V2()), mMask = mat(MASK, { tSrc: val(null), tDepth: val(scene.depthTexture), uSun, uAspect: val(1) }), mRad = mat(RADIAL, { tSrc: val(null), uSun, uLen: val(1) });
  const mFin = mat(FINAL, { tColor: val(lit.texture), tBloom: val(mips[0].texture), tShaft: val(sh0.texture), uRes: val(new V2()), uExp: val(1), uTime: val(0), uBloom: val(0.045), uShaft: val(0), uLow: val(0), uPulse: val(0), uDead: val(0), uSharp: val(0.85) });
  const pass = (m, t) => { fsq.material = m; r.setRenderTarget(t); r.render(fsq, fcam); };
  let W = 0, H = 0, low = 0, dead = 0, time = 0; const sun = new THREE.Vector3(), fwd = new THREE.Vector3();
  var draw = function (dt) {
    const cam = ctx.camera, fx = ctx.fx, over = fx?.overlay, ac = r.autoClear; time += dt; r.info.reset();
    // 1. opaque scene and any transparent geometry of the other modules
    if (over) { fx.auto = false; over.visible = false; } r.autoClear = true; r.setRenderTarget(scene); r.render(ctx.scene, cam); r.autoClear = false;
    const e = cam.projectionMatrix.elements; uProj.value.set(cam.near, cam.far, 0, 0); uRay.value.set(1 / e[0], 1 / e[5], e[8], e[9]);
    // 2. ambient occlusion
    mAO.uniforms.uPxScale.value = e[5] * H * 0.5; pass(mAO, ao0); for (let i = 0; i < 2; i++) { mBlur.uniforms.tAO.value = (i ? ao1 : ao0).texture; mBlur.uniforms.uDir.value.set(i ? 0 : 1, i); pass(mBlur, i ? ao0 : ao1); }
    const f = ctx.scene.fog, F = mApply.uniforms.uFog.value; if (!f) F.set(0, 0, 0); else if (f.isFogExp2) F.set(f.density, 0, 0); else F.set(0, f.near, f.far); pass(mApply, lit);
    // 3. particles over the resolved image: manual soft depth test
    if (over) { over.visible = true; fx.prepare(scene.depthTexture, W, H); r.setRenderTarget(lit); r.render(over, cam); }
    // 4. bloom
    for (let i = 0; i < MIPS; i++) { const s = i ? mips[i - 1] : lit; mDown.uniforms.tSrc.value = s.texture; mDown.uniforms.uPx.value.set(1 / s.width, 1 / s.height); mDown.uniforms.uFirst.value = i ? 0 : 1; pass(mDown, mips[i]); }
    for (let i = MIPS - 1; i > 0; i--) { mUp.uniforms.tSrc.value = mips[i].texture; mUp.uniforms.uPx.value.set(1 / mips[i].width, 1 / mips[i].height); mUp.uniforms.uW.value = i > 3 ? 0.62 : 0.5; pass(mUp, mips[i - 1]); }
    // 5. sun shafts, only while the sun is near the frame
    let k = 0; const sd = ctx.world?.sunDirection; if (sd) { cam.getWorldDirection(fwd); const c = fwd.dot(sun.copy(sd).normalize()); if (c > 0.15) { sun.multiplyScalar(500).add(cam.position).project(cam); uSun.value.set(sun.x * 0.5 + 0.5, sun.y * 0.5 + 0.5); const off = Math.max(Math.abs(sun.x), Math.abs(sun.y)); k = Math.min(1, (c - 0.15) * 3) * Math.max(0, Math.min(1, (1.7 - off) / 0.7)); } }
    if (k > 0) { mMask.uniforms.tSrc.value = mips[0].texture; mMask.uniforms.uAspect.value = W / H; pass(mMask, sh0); mRad.uniforms.tSrc.value = sh0.texture; mRad.uniforms.uLen.value = 0.75; pass(mRad, sh1); mRad.uniforms.tSrc.value = sh1.texture; mRad.uniforms.uLen.value = 0.1; pass(mRad, sh0); }
    // 6. output
    const p = ctx.player, hp = p ? p.health : 100, playing = ctx.game?.state !== 'menu', a = 1 - Math.exp(-dt * 4); low += ((playing && p?.alive !== false ? Math.max(0, Math.min(1, (42 - hp) / 34)) : 0) - low) * a; dead += ((playing && p?.alive === false ? 0.85 : 0) - dead) * a * 0.5;
    const U = mFin.uniforms; U.uExp.value = r.toneMappingExposure; U.uTime.value = time; U.uShaft.value = 0.22 * k; U.uLow.value = low < 0.004 ? 0 : low; U.uDead.value = dead < 0.004 ? 0 : dead; U.uPulse.value = Math.pow(0.5 + 0.5 * Math.sin(time * 6.98), 3); pass(mFin, null); r.autoClear = ac;
  };
  function setSize(w, h, pr = 1) {
    const x = Math.max(2, Math.floor(w * pr)), y = Math.max(2, Math.floor(h * pr)); if (x !== W || y !== H) {
      W = x; H = y; scene.setSize(x, y); lit.setSize(x, y); const hx = Math.ceil(x / 2), hy = Math.ceil(y / 2); ao0.setSize(hx, hy); ao1.setSize(hx, hy); let a = x, b = y; for (const m of mips) { a = Math.max(1, a >> 1); b = Math.max(1, b >> 1); m.setSize(a, b); } sh0.setSize(Math.max(1, x >> 2), Math.max(1, y >> 2)); sh1.setSize(sh0.width, sh0.height); mAO.uniforms.uFull.value.set(x, y); mFin.uniforms.uRes.value.set(x, y); }
    prewarm();
  }
  return { render: dt => draw(dt), setSize, enabled: true, uniforms: { ao: mApply.uniforms.uAO, bloom: mFin.uniforms.uBloom, sharpen: mFin.uniforms.uSharp } };
}
