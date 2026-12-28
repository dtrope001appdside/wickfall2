// Sprite and decal atlases, painted once on the GPU at load time.
import * as THREE from 'three';
export const TILE = { smoke: 0, fire: 8, flash: 24, side: 28, jet: 32, glow: 36, streak: 37, mote: 38, grit: 40, wisp: 44, star: 48 };
const VERT = `out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const NOISE = `
float h31(uvec3 q){ q = q*uvec3(1597334673u,3812015801u,2798796415u); uint n = (q.x^q.y^q.z)*1597334673u; n ^= n>>15; n*=2246822519u; n ^= n>>13; return float(n)*2.3283064365386963e-10; }
float vn(vec3 p){ p += 512.; vec3 i=floor(p), f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); uvec3 u=uvec3(i);
  return mix(mix(mix(h31(u),h31(u+uvec3(1,0,0)),f.x),mix(h31(u+uvec3(0,1,0)),h31(u+uvec3(1,1,0)),f.x),f.y),
             mix(mix(h31(u+uvec3(0,0,1)),h31(u+uvec3(1,0,1)),f.x),mix(h31(u+uvec3(0,1,1)),h31(u+uvec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p,int o){ float a=.5,s=0.,t=0.; for(int i=0;i<o;i++){ s+=a*vn(p); t+=a; a*=.5; p=p*2.03+vec3(17.1,3.7,9.2);} return s/t; }
float h11(float x){ return h31(uvec3(uint(x+4096.),7u,13u)); }
`;
const SPRITE = `precision highp float; precision highp int; in vec2 vUv; out vec4 o; uniform float uKind, uSeed, uT; ${NOISE}
float den(vec3 p){ // billowing ball: cauliflower lobes from inverted ridges
  float r=length(p); vec3 q=p*1.7+uSeed*7.3;
  vec3 w=vec3(vn(q*1.1+3.),vn(q*1.1+11.),vn(q*1.1+23.))-.5; q+=w*.9;
  float n=0.,a=.55,f=1.; for(int i=0;i<4;i++){ n+=a*(1.-abs(2.*vn(q*f)-1.)); a*=.5; f*=2.1; q+=4.7; }
  float k = uKind<.5 ? 1.5 : 1.7;
  return clamp((.80 - r*1.18 + (n-.62)*k*(.35+r*.75))*4.5,0.,1.); }
float edge(vec2 p){ vec2 a=smoothstep(1.,.86,abs(p)); return a.x*a.y; }
void main(){
  vec2 p=vUv*2.-1.; float r=length(p), th=atan(p.y,p.x); o=vec4(0.);
  if(uKind<1.5){ // 0 smoke, 1 fire: ray-marched. R alpha, GB normal, A occlusion or heat
    float T=1., occ=0.; vec3 N=vec3(0.); const int S=14; float ds=2./float(S), heat=0.;
    for(int i=0;i<S;i++){ vec3 q=vec3(p,1.-(float(i)+.5)*ds); if(dot(q,q)>1.25) continue;
      if(uKind>.5) q*= .62+.5*(1.-uT); float d=den(uKind>.5? q+vec3(0.,-uT*.25,uT*.55):q); if(d<=0.001) continue;
      float a=1.-exp(-d*ds*(uKind<.5?5.5:9.)); float w=T*a;
      float e=.13; N+=w*vec3(d-den(q+vec3(e,0,0)),d-den(q+vec3(0,e,0)),e*2.2);
      occ+=w*clamp(.42+.75*length(q)*(.6+.4*q.y)+.15*q.z,0.,1.);
      heat+=w*clamp(d*1.25-.35*length(q)+.28,0.,1.); T*=1.-a; if(T<.02) break; }
    float A=1.-T; N=normalize(N+vec3(0,0,1e-4)); float f=smoothstep(1.,.72,r)*edge(p);
    if(uKind<.5) o=vec4(A*f, N.xy*.5+.5, occ/max(A,1e-3));
    else { float ero=smoothstep(uT*.55-.12,uT*.55+.2,fbm(vec3(p*3.2,uSeed+uT*1.3),4)+.12); o=vec4(A*f*ero, N.xy*.5+.5, clamp(heat/max(A,1e-3)*(.22+1.25*smoothstep(.30,.70,fbm(vec3(p*(3.4+uT*1.6),uT*2.+uSeed),4)))*ero*1.12,0.,1.)); }
  } else if(uKind<2.5){ // muzzle flash seen from the front: uneven petals with torn edges
    float s=0., core=0.; float np=4.+floor(h11(uSeed*3.)*3.);
    for(float i=0.;i<np;i++){ float a=6.2832*(i+(h11(uSeed*7.+i)-.5)*.55)/np, L=.42+.5*h11(uSeed*13.+i*3.); float d=abs(mod(th-a+3.14159,6.2832)-3.14159);
      float wob=fbm(vec3(p*5.,uSeed+i),3)-.5; float w=(.17+.16*h11(uSeed+i*5.))*(1.-.55*r/L); float v=smoothstep(w,w*.12,d+wob*.32)*smoothstep(L,L*.18,r+wob*.42); s=max(s,v); }
    float n=fbm(vec3(p*7.,uSeed*3.),4); float blob=exp(-r*r*(26.-14.*n)); s=s*(.45+.9*n)+blob*1.4; core=clamp(blob*1.6+s*s*.55,0.,1.);
    s*=smoothstep(1.,.8,r); o=vec4(clamp(s,0.,1.),.5,.5,core);
  } else if(uKind<3.5){ // flash from the side: x runs from muzzle to tip
    float x=vUv.x, n=fbm(vec3(x*5.-uSeed,p.y*4.,uSeed*3.),5)-.5; float env=smoothstep(0.,.06,x)*pow(max(1.-x,0.),.7);
    float bulge=.16+.52*pow(sin(3.1416*pow(clamp(x,0.,1.),.62)),1.2); float y=abs(p.y+n*.5*x)/(bulge+.001); float b=smoothstep(1.,.1,y+n*1.1);
    float diam=exp(-pow((x-.2)*9.,2.))*exp(-p.y*p.y*60.); float s=b*env*(.55+1.1*(n+.5)); o=vec4(clamp(s+diam,0.,1.)*edge(p),.5,.5,clamp(s*s*1.1+diam-.35*x,0.,1.));
  } else if(uKind<4.5){ // dirt or dust kick-up: x along the normal from the surface
    float x=vUv.x, y=p.y; float s=0.; for(float i=0.;i<7.;i++){ float a=(h11(uSeed*5.+i)-.5)*1.15, L=.45+.5*h11(uSeed*9.+i*2.); float c=y-a*x*1.25; float w=.035+.2*x*(.5+h11(i+uSeed)); float n=fbm(vec3(x*6.-i,y*7.,uSeed+i*3.),4);
      s+=smoothstep(w,w*.1,abs(c)+(n-.5)*.2)*smoothstep(L,L*.35,x+(n-.5)*.45)*(.35+.65*n); }
    float g=fbm(vec3(vUv*22.,uSeed),3); s=clamp(s*.75,0.,1.)*mix(1.,smoothstep(.36,.62,g),.55*x)*smoothstep(0.,.05,x); o=vec4(s*edge(p),.5,.5+.3*sign(y)*min(1.,abs(y)*2.),.45+.55*g);
  } else if(uKind<5.5){ float g=exp(-r*r*5.)*.55+exp(-r*r*38.); o=vec4(clamp(g,0.,1.)*smoothstep(1.,.5,r),.5,.5,exp(-r*r*30.)); }
  else if(uKind<6.5){ float x=p.x; float w=.62*pow(max(1.-abs(x),0.),.35)*(.55+.45*x); float v=exp(-pow(p.y/max(w,.02),2.)*3.5)*smoothstep(1.,.75,abs(x)); o=vec4(v*(.25+.75*smoothstep(-1.,.8,x)),.5,.5,v*v*smoothstep(-.6,.9,x)); }
  else if(uKind<7.5){ float v=smoothstep(1.,.2,r+(fbm(vec3(p*3.,1.),3)-.5)*.5); o=vec4(v,.5,.5,1.); }
  else if(uKind<8.5){ // grit: a cloud of separate specks
    float s=0.,l=.6; for(float L=0.;L<3.;L++){ float sc=7.+L*7.; vec2 g=p*sc+uSeed*9.+L*31., c=floor(g); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 k=c+vec2(i,j); float a=h31(uvec3(k+900.,uint(L)+1u)),b=h31(uvec3(k+900.,uint(L)+11u)),q=h31(uvec3(k+900.,uint(L)+21u));
      vec2 ctr=k+.5+(vec2(a,b)-.5)*.8; float rr=length((ctr-uSeed*9.-L*31.)/sc); if(q>.62-.5*rr) continue; vec2 d=g-ctr; float an=a*6.28; d=mat2(cos(an),-sin(an),sin(an),cos(an))*d; d.x*=1.+b*1.6; float v=smoothstep(.34,.2,max(abs(d.x),abs(d.y*1.2+d.x*.4))*(.7+q)); if(v>s){ s=v; l=.35+.65*b; } } }
    o=vec4(s*smoothstep(1.,.8,r),.5,.5,l); }
  else if(uKind<9.5){ // thin wisp
    vec2 q=p; q.x+=(fbm(vec3(p*1.6,uSeed),3)-.5)*1.1; q.y+=(fbm(vec3(p*1.6,uSeed+9.),3)-.5)*.8; float n=fbm(vec3(q*vec2(3.4,1.5),uSeed*2.),5); float v=smoothstep(.42,.78,n+.18*(1.-r)); v*=smoothstep(1.,.25,r); o=vec4(v*.85,.5+.25*(n-.5),.5+.4*p.y,.8); }
  else { float a=exp(-abs(p.y)*46.)*exp(-abs(p.x)*3.4)+.7*exp(-abs(p.x)*60.)*exp(-abs(p.y)*5.); float g=exp(-r*r*30.); o=vec4(clamp(a*.7+g,0.,1.)*smoothstep(1.,.7,r),.5,.5,g); }
}`;
// Decals. uMode 0: colour and alpha; 1: normal, roughness and metalness.
const DECAL = `precision highp float; precision highp int; in vec2 vUv; out vec4 o; uniform float uKind, uSeed, uMode; ${NOISE}
vec3 col; float alpha, rough, metal;
float H(vec2 p){ float r=length(p), th=atan(p.y,p.x), n=fbm(vec3(p*3.,uSeed),4)-.5, n2=fbm(vec3(p*11.,uSeed+4.),4)-.5; col=vec3(0.); alpha=0.; rough=.95; metal=0.; float h=0.;
  if(uKind<.5){ // concrete spall: chipped shallow bowl with a deep dark pocket, dust halo, hairline cracks
    float R=.34+n*.34+.05*sin(th*5.+uSeed*9.); float bowl=smoothstep(R,R*.62,r+n2*.09); float pit=smoothstep(.155,.055,r+n2*.09); float cr=0.;
    for(float i=0.;i<5.;i++){ float a=6.2832*h11(uSeed*11.+i*3.), L=.45+.4*h11(uSeed*5.+i); float d=abs(mod(th-a+3.14159+n*1.2,6.2832)-3.14159)*r; cr=max(cr,smoothstep(.013,.002,d)*step(.2,r)*smoothstep(L,L*.5,r)); }
    h=-bowl*.10-pit*.34+n2*.13*bowl-cr*.03; float hal=exp(-r*r*7.)*(.55+n); col=mix(vec3(.34,.325,.30),vec3(.44,.42,.39)*(.85+n2),bowl); col=mix(col,vec3(.045,.042,.04),pit*.94); col*=1.-.75*cr; alpha=max(max(bowl,cr*.75),clamp(hal*.5,0.,.42)); }
  else if(uKind<1.5){ // sheet metal: dark punched hole, bright torn lip, paint flaked off to bare metal in an uneven patch, dished panel around it
    float R=.135+n*.05; float hole=smoothstep(R,R*.86,r+n2*.02); float lip=smoothstep(R*1.75+n*.12,R*1.1,r)*(1.-hole); float s=.5+.5*sin(th*13.+n*9.+uSeed);
    float e=r+n*.55+n2*.16+.035*sin(th*3.+uSeed*5.); float bare=smoothstep(.43,.385,e)*(1.-hole), rim=smoothstep(.50,.44,e)*(1.-bare)*(1.-hole); float sc=0.;
    for(float i=0.;i<6.;i++){ float a=6.2832*h11(uSeed*11.+i*3.), L=.5+.4*h11(uSeed*5.+i); float d=abs(mod(th-a+3.14159,6.2832)-3.14159)*r; sc=max(sc,smoothstep(.016,.004,d)*step(.2,r)*smoothstep(L,L*.6,r)*step(.35,vn(vec3(r*16.,i*7.,uSeed)))); }
    float dish=smoothstep(.85,.12,r); h=-dish*dish*.17+lip*.12*(.6+.4*s)-hole*.3-bare*.012+n2*.03*bare; float br=fbm(vec3(r*30.,th*1.5,uSeed+7.),3)-.5;
    vec3 steel=vec3(.47,.465,.45)*(.80+.5*br+.5*n2); col=mix(vec3(.05,.047,.045),steel,max(bare,sc)); col=mix(col,vec3(.86,.845,.81)*(.72+.28*s),lip); col=mix(col,vec3(.006),hole);
    float shine=max(max(bare,sc),lip)*(1.-hole); metal=shine*.45; rough=mix(.8,.36,shine); alpha=max(max(max(hole,lip),max(bare,sc*.85)),max(rim*.7,exp(-r*r*7.)*.45)); }
  else if(uKind<2.5){ // wood: ragged hole, fibres torn along the grain (x)
    float g=fbm(vec3(p.x*1.6,p.y*26.,uSeed),4)-.5; float e=length(p*vec2(.44,1.25))+g*.24; float tear=smoothstep(.34,.19,e); float hole=smoothstep(.15,.085,length(p*vec2(.8,1.))+g*.10); h=-tear*.13-hole*.4+g*.40*tear; col=mix(vec3(.50,.345,.19)*(.8+1.5*g),vec3(.022,.014,.009),hole); col=mix(col,vec3(.13,.08,.045),smoothstep(.1,.36,-g)*.6*tear); alpha=max(max(tear,hole),exp(-r*r*18.)*.35); }
  else if(uKind<3.5){ // soil: soft crater with a thrown rim
    float R=.30+n*.22; float bowl=smoothstep(R,.03,r); float rim=exp(-pow((r-R*1.2)*7.,2.))*(.5+n2*1.6); h=-bowl*.34+rim*.13+n2*.08*smoothstep(.8,.2,r); col=vec3(.085,.070,.054)*(1.+n2*1.4)*(1.-.62*bowl); alpha=clamp(smoothstep(.72,.18,r+n*.55)*.88,0.,1.); }
  else if(uKind<4.5){ // glass: frosted centre, radial and ring fractures
    float a=0.; for(float i=0.;i<13.;i++){ float t=6.2832*(i+(h11(uSeed*7.+i)-.5)*.8)/13., L=.5+.5*h11(uSeed*3.+i); float d=abs(mod(th-t+3.14159+n*.4,6.2832)-3.14159)*r; a=max(a,smoothstep(.013,.003,d)*smoothstep(L,L*.6,r)); }
    for(float i=1.;i<4.;i++){ float d=abs(r-(i*.16+n*.12)); a=max(a,smoothstep(.010,.002,d)*step(.45,vn(vec3(th*3.,i*4.,uSeed)))*.8); } float hole=smoothstep(.07,.05,r+n2*.03), fr=smoothstep(.22,.06,r+n2*.12); h=a*.12-hole*.2+n2*.2*fr; col=mix(vec3(.62,.68,.70),vec3(.03),hole); rough=.35; alpha=max(max(a*.8,fr*.72),hole); }
  else if(uKind>5.5){ // asphalt: broken binder around a dark pocket, pale crushed stone inside and thrown around it
    float R=.36+n*.42; float bowl=smoothstep(R,R*.7,r+n2*.12); float pit=smoothstep(.17,.07,r+n2*.10); float st=vn(vec3(p*13.,uSeed)), sp=smoothstep(.70,.80,vn(vec3(p*26.,uSeed+3.)))*smoothstep(.95,.3,r);
    h=-bowl*.13-pit*.32+st*.10*bowl; col=mix(vec3(.10,.098,.095),vec3(.29,.28,.265)*(.55+.8*st),bowl*smoothstep(.25,.6,st+bowl*.2)); col=mix(col,vec3(.30,.29,.27),sp*(1.-bowl)); col=mix(col,vec3(.012),pit*.95); float dust=exp(-r*r*5.)*(.6+n); col=mix(col,vec3(.27,.26,.245),(1.-bowl)*clamp(dust,0.,1.)*.75); alpha=max(max(bowl,sp*.8),clamp(dust*.62,0.,.5)); }
  else { // scorch: soot thrown outward in rays, pale ash at the middle
    float rays=fbm(vec3(cos(th)*3.4,sin(th)*3.4,uSeed+r*.6),5); float e=r*(1.42-.95*(rays-.5)*2.); float soot=smoothstep(1.,.12,e+n*.4); float speck=smoothstep(.60,.8,vn(vec3(p*75.,uSeed)))*smoothstep(1.,.3,r); col=mix(vec3(.018,.016,.015),vec3(.085,.078,.07),smoothstep(.26,.0,r+n*.3)*.7+max(0.,n2)*.35); h=n2*.12*soot-smoothstep(.35,.0,r)*.16; alpha=clamp(soot*.93+speck*.35,0.,.95)*smoothstep(1.,.85,r); rough=.97; }
  alpha*=smoothstep(1.,.9,r); return h; }
void main(){ vec2 p=vUv*2.-1.; float e=.014, h=H(p); vec4 c=vec4(col,alpha); float ro=rough, me=metal; if(uMode<.5){ o=c; return; }
  float hx=H(p+vec2(e,0.)),hy=H(p+vec2(0.,e)); vec3 n=normalize(vec3((h-hx)/e*.9,(h-hy)/e*.9,1.)); o=vec4(n.xy*.5+.5,ro,me); }`;
function painter(renderer) {
  const cam = new THREE.Camera(), geo = new THREE.PlaneGeometry(2, 2), scene = new THREE.Scene(), mats = [];
  return {
    material(frag, uniforms) { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending }); mats.push(m); return m; },
    run(target, mat, n, count, set) {
      const mesh = new THREE.Mesh(geo, mat), px = target.width / n, old = renderer.getRenderTarget(), ac = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); mesh.frustumCulled = false; scene.add(mesh); renderer.autoClear = false;
      target.texture.generateMipmaps = false; target.scissorTest = true; target.viewport.set(0, 0, target.width, target.height); target.scissor.set(0, 0, target.width, target.height); renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.clear();
      for (let i = 0; i < count; i++) { const s = set(i); if (!s) continue; const w = px * (s.span || 1); target.viewport.set((i % n) * px, Math.floor(i / n) * px, w, w); target.scissor.copy(target.viewport); if (i === count - 1 || s.last) target.texture.generateMipmaps = true; renderer.setRenderTarget(target); renderer.render(scene, cam); }
      target.scissorTest = false; target.viewport.set(0, 0, target.width, target.height); scene.remove(mesh); renderer.setRenderTarget(old); renderer.autoClear = ac; renderer.setClearColor(cc, ca);
    },
    dispose() { geo.dispose(); mats.forEach(m => m.dispose()); }
  };
}
const target = (size, aniso) => { const t = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }); t.texture.anisotropy = aniso; return t; };
export const DECAL_KIND = { concrete: [0, 4], metal: [4, 3], wood: [8, 2], asphalt: [10, 2], dirt: [12, 2], sand: [12, 2], glass: [14, 2], scorch: [7, 1] };
export function paintAtlases(renderer, small) {
  const P = painter(renderer), T = TILE, S = target(small ? 1024 : 2048, 1), u = { uKind: { value: 0 }, uSeed: { value: 0 }, uT: { value: 0 } };
  P.run(S, P.material(SPRITE, u), 8, 49, i => {
    const k = i < 8 ? 0 : i < 24 ? 1 : i < 28 ? 2 : i < 32 ? 3 : i < 36 ? 4 : i === 36 ? 5 : i === 37 ? 6 : i === 38 ? 7 : i < 40 ? -1 : i < 44 ? 8 : i < 48 ? 9 : 10;
    if (k < 0) return null; u.uKind.value = k; u.uSeed.value = k === 1 ? 3 : 1 + i * 1.37; u.uT.value = k === 1 ? (i - T.fire) / 15 : 0; return { last: i === 48 };
  });
  const D = target(small ? 512 : 1024, small ? 2 : 8), N = target(small ? 512 : 1024, small ? 2 : 8), d = { uKind: { value: 0 }, uSeed: { value: 0 }, uMode: { value: 0 } }, m = P.material(DECAL, d);
  const kind = i => i < 4 ? 0 : i < 7 ? 1 : i === 7 ? 5 : i < 10 ? 2 : i < 12 ? 6 : i < 14 ? 3 : 4;
  for (const [t, mode] of [[D, 0], [N, 1]]) { d.uMode.value = mode; P.run(t, m, 4, 16, i => { d.uKind.value = kind(i); d.uSeed.value = 2 + i * 1.71; return {}; }); }
  P.dispose(); return { sprites: S.texture, decals: D.texture, decalNormals: N.texture, dispose() { S.dispose(); D.dispose(); N.dispose(); } };
}
