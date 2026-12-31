// Surface textures generated on the GPU. Each surface gives two maps:
//  map  : sRGB albedo, alpha = how much the vertex tint applies (1 = paint/fabric, 0 = rust/bare)
//  nrh  : normal.xy, roughness, height (0..1)
import * as THREE from 'three';

const NOISE = /* glsl */`
precision highp float; precision highp int;
uint hu(ivec2 p,int s){ uint h=uint(p.x)*374761393u+uint(p.y)*668265263u+uint(s)*2147483647u; h=(h^(h>>13))*1274126177u; h^=h>>16; h*=2246822519u; return h^(h>>13); }
float h1(ivec2 p,int s){ return float(hu(p,s))*(1./4294967296.); }
vec2 h2(ivec2 p,int s){ uint h=hu(p,s); return vec2(float(h&65535u),float(h>>16))*(1./65536.); }
ivec2 wr(ivec2 p,ivec2 n){ return ivec2(((p.x%n.x)+n.x)%n.x,((p.y%n.y)+n.y)%n.y); }
float vn(vec2 uv,ivec2 n,int s){ vec2 p=uv*vec2(n); ivec2 i=ivec2(floor(p)); vec2 f=p-floor(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h1(wr(i,n),s),h1(wr(i+ivec2(1,0),n),s),f.x),mix(h1(wr(i+ivec2(0,1),n),s),h1(wr(i+1,n),s),f.x),f.y); }
float fbm(vec2 uv,ivec2 n,int o,int s){ float a=.5,r=0.,t=0.; for(int i=0;i<8;i++){ if(i>=o)break; r+=a*vn(uv,n,s+i); t+=a; a*=.5; n*=2; } return r/t; }
float fbm(vec2 uv,int n,int o,int s){ return fbm(uv,ivec2(n),o,s); }
// x: distance to nearest, y: distance to border, z: id
vec3 vor(vec2 uv,ivec2 n,int s){ vec2 p=uv*vec2(n); ivec2 i=ivec2(floor(p)); vec2 f=p-floor(p); float a=9.,b=9.,id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec2 g=ivec2(x,y); ivec2 c=wr(i+g,n); vec2 d=vec2(g)+h2(c,s)*.9+.05-f; float l=dot(d,d); if(l<a){b=a;a=l;id=h1(c,s+7);}else if(l<b)b=l; }
  a=sqrt(a); b=sqrt(b); return vec3(a,b-a,id); }
float ss(float a,float b,float x){ return smoothstep(a,b,x); }
`;
// painted metal: rust eats outwards from small cores, the paint around it stains and darkens gradually
const paintSrc = (th, run) => `
    float n=fbm(u,4,6,1), f=fbm(u,200,3,40), g=fbm(u,24,5,30);
    vec2 w=u+(vec2(fbm(u,40,3,50),fbm(u,40,3,60))-.5)*.02;
    float pe=fbm(w,9,7,90)+.05*(g-.5)+.03*(f-.5); float rust=ss(${th.toFixed(3)},${(th + 0.045).toFixed(3)},pe), stain=ss(${(th - 0.075).toFixed(3)},${(th + 0.02).toFixed(3)},pe);
    float scr=0.; for(int i=0;i<3;i++){ float q=vn(u+vec2(0,u.x*float(i-1)),ivec2(2+i,260),100+i); scr+=ss(.93,.97,q)*ss(.6,.75,fbm(u,ivec2(8,14),3,110+i)); }
    scr=min(scr,1.)*.55;
    a=vec3(.80)*(.8+.34*n)*(.96+.08*f); t=1.;
    float run=ss(.52,.8,fbm(u+vec2(0,.02),ivec2(60,3),4,80))*ss(.45,.7,fbm(u,6,4,85));
    a=mix(a,vec3(.30,.19,.12),run*${run}); t-=run*.3;
    a*=mix(vec3(1.),vec3(.58,.47,.40),stain*(.5+.5*g)); a=mix(a,vec3(.36,.33,.30),scr); t-=scr;
    vec3 ru=mix(vec3(.062,.032,.021),vec3(.185,.088,.043),fbm(u,60,4,120)); a=mix(a,ru,rust); t*=1.-rust; t=clamp(t,0.,1.);
    h=.003+.0004*g+.00012*f-.0005*rust+rust*.0010*f-.0002*scr; r=mix(.47+.22*g+.06*f,.93,max(rust,stain*.4)); r=mix(r,.7,run*.5);`;
// each body sets: vec3 a (linear albedo), float t (tint), float h (metres), float r (roughness)
const S = {
  concrete: { tile: 3, hmax: 0.012, src: `
    float n=fbm(u,3,7,1), m=fbm(u,9,5,20), f=fbm(u,150,3,40);
    vec2 w=u+(vec2(fbm(u,7,4,50),fbm(u,7,4,60))-.5)*.16;
    vec3 v=vor(u,ivec2(54),3); float pit=(1.-ss(.03,.10+.12*fract(v.z*31.),v.x))*step(.86,v.z);
    vec3 c=vor(w,ivec2(3),9); float crack=(1.-ss(.002,.012,c.y))*ss(.5,.62,fbm(u,5,3,70));
    float line=1.-ss(.0,.0028,abs(fract(u.y*6.+.5)-.5)/6.);
    a=mix(vec3(.225,.215,.195),vec3(.37,.355,.325),ss(.25,.75,n)); a*=.86+.28*m; a*=.88+.24*f;
    a=mix(a,a*vec3(.62,.6,.57),ss(.55,.8,fbm(u,ivec2(26,3),4,80))*.55);
    a*=1.-.4*pit; a*=1.-.6*crack; a*=1.-.16*line; t=.85;
    h=.0045*m+.0012*f-.0016*pit-.004*crack-.0012*line+.004; r=.9-.16*ss(.5,.75,m)+.06*f;` },
  plaster: { tile: 4, hmax: 0.012, src: `
    float n=fbm(u,4,6,1), f=fbm(u,220,3,40), g=fbm(u,30,4,30);
    vec2 w=u+(vec2(fbm(u,16,4,50),fbm(u,16,4,60))-.5)*.05;
    float pe=fbm(w,5,7,90); float peel=ss(.655,.665,pe); float edge=ss(.625,.655,pe)*(1.-peel);
    vec3 c=vor(w,ivec2(4),9); float crack=(1.-ss(.001,.007,c.y))*ss(.48,.6,fbm(u,5,3,70));
    vec3 paint=vec3(.74)*(.84+.3*n)*(.94+.12*f); vec3 conc=vec3(.29,.27,.24)*(.6+.8*g);
    a=mix(paint,conc,peel); a=mix(a,a*1.12,edge*.6); a*=1.-.5*crack; t=1.-peel;
    a=mix(a,a*vec3(.72,.68,.6),ss(.5,.8,fbm(u,ivec2(40,3),4,80))*.4);
    h=.006+.0014*f+.0008*g-.0026*peel-.004*crack+.0005*edge; r=mix(.78+.12*f,.94,peel);` },
  paint: { tile: 2.5, hmax: 0.006, src: paintSrc(0.715, 0.35) },
  coat: { tile: 2.5, hmax: 0.006, src: paintSrc(0.765, 0.18) }, // vehicle paint: far fewer rust chips
  cont: { tile: 2.5, hmax: 0.006, src: `
    float n=fbm(u,4,6,1), f=fbm(u,200,3,40), g=fbm(u,24,5,30);
    a=vec3(.80)*(.84+.28*n)*(.96+.08*f); t=1.; h=.003+.0005*g+.00012*f; r=.50+.20*g+.06*f;` }, // containers: the wear is added per instance in the material
  steel: { tile: 1.2, hmax: 0.004, src: `
    vec3 v=vor(u+(fbm(u,12,3,5)-.5)*.05,ivec2(34),3); float g=fbm(u,9,5,30), f=fbm(u,ivec2(20,260),3,40);
    float rust=ss(.64,.74,fbm(u,7,6,90));
    a=vec3(.50,.51,.52)*(.72+.22*v.z+.24*g); a=mix(a,vec3(.16,.075,.035),rust*.85); t=.8*(1.-rust);
    h=.002+.0003*f+.0002*v.z-.0002*rust; r=mix(.40+.2*g+.12*v.z,.92,rust);` },
  wood: { tile: 1.2, hmax: 0.012, src: `
    float row=floor(u.y*8.); float fy=fract(u.y*8.); int ri=int(row);
    float id=h1(ivec2(ri,3),4), off=h1(ivec2(ri,9),4);
    vec2 q=vec2(u.x+off,u.y); float wv=(fbm(q,ivec2(3,24),3,200)-.5)*.02;
    float gr=fbm(q+vec2(0,wv),ivec2(4,150),4,10+ri*3), fi=fbm(q,ivec2(10,420),3,60);
    float kn=0.; vec3 v=vor(q,ivec2(3,8),33); kn=(1.-ss(.06,.16,v.x*vec2(1.).x))*step(.7,v.z);
    float gap=ss(.0,.035,min(fy,1.-fy));
    a=mix(vec3(.20,.125,.065),vec3(.42,.29,.165),gr)*(.72+.5*id)*(.85+.3*fi); a=mix(a,vec3(.085,.045,.022),kn*.8);
    a=mix(a,vec3(dot(a,vec3(.33)))*vec3(1.02,1.,.95),.45); a*=mix(.18,1.,gap); t=.75;
    h=.004+.0014*gr+.0008*fi+.001*id+.005*gap-.001*kn; r=.72+.2*gr;` },
  fabric: { tile: .8, hmax: 0.006, src: `
    vec2 p=u*vec2(190.); float ck=mod(floor(p.x)+floor(p.y),2.); vec2 q=fract(p)-.5;
    float w=mix(cos(q.x*3.14159)*(.7+.3*cos(q.y*6.28)),cos(q.y*3.14159)*(.7+.3*cos(q.x*6.28)),ck);
    float n=fbm(u,4,6,1), wr_=fbm(u+vec2(fbm(u,5,3,9)*.1,0),ivec2(7,4),5,20);
    a=vec3(.72)*(.72+.34*n)*(.72+.34*w)*(.9+.2*vn(u,ivec2(190,3),44)); t=1.; a=mix(a,a*vec3(.7,.62,.52),ss(.5,.8,fbm(u,3,5,60))*.6);
    h=.0004*w+.0055*wr_; r=.93-.05*n;` },
  sheet: { tile: 1.2, hmax: 0.05, src: `
    float x=fract(u.x*6.); float rib=ss(.0,.12,x)*(1.-ss(.42,.54,x)); float mini=ss(.74,.76,x)*(1.-ss(.80,.82,x));
    float n=fbm(u,4,6,1), g=fbm(u,30,4,30), f=fbm(u,200,2,40);
    float seam=ss(.0,.006,fract(u.y)); // no rust here: it is placed in the material, or the tile would show
    vec2 sc=(vec2(fract(u.x*6.)-.27,fract(u.y*2.)-.06))*vec2(.2,.6); float screw=1.-ss(.008,.011,length(sc));
    a=vec3(.62,.63,.62)*(.82+.2*n)*(.94+.1*f); a*=mix(.55,1.,seam); a*=1.-.35*screw; t=1.;
    h=.026*rib+.003*mini+.0016*seam+.004*screw+.0006*g; r=.46+.2*g;` },
  hesco: { tile: 1.0, hmax: 0.03, src: `
    vec2 g=abs(fract(u*13.)-.5); float d=min(.5-g.x,.5-g.y)/13.; float wire=1.-ss(.0022,.0034,d); float hor=step(.5-g.y,.5-g.x);
    float n=fbm(u,4,6,1), cl=fbm(u,ivec2(3,4),4,20), fz=fbm(u,260,2,40);
    float puff=(1.-pow(max(g.x,g.y)*2.,3.));
    a=vec3(.60,.52,.38)*(.65+.5*n)*(.85+.3*fz); a*=mix(.75,1.,ss(.0,.012,d-.003)); t=1.; a=mix(a,mix(vec3(.4),vec3(.22,.12,.07),ss(.45,.65,cl)),wire); t*=1.-wire;
    h=.014*cl+.004*puff+wire*(.0045+.002*hor)+.0006*fz; r=mix(.96,.5,wire);` },
  asphalt: { tile: 3, hmax: 0.012, src: `
    vec3 v=vor(u,ivec2(330),3), v2=vor(u,ivec2(190),5); float n=fbm(u,4,6,1), g=fbm(u,24,5,30);
    float st=1.-ss(.1,.62,v.x), s2=(1.-ss(.1,.5,v2.x))*step(.6,v2.z);
    vec2 w=u+(vec2(fbm(u,8,5,50),fbm(u,8,5,60))-.5)*.2; vec3 c=vor(w,ivec2(4),9); float crack=(1.-ss(.003,.016,c.y))*ss(.46,.6,fbm(u,4,3,70));
    a=mix(vec3(.030,.030,.032),vec3(.125,.118,.108)*(.5+v.z),st*.50); a=mix(a,vec3(.17,.158,.142)*(.6+.7*v2.z),s2*.42); a*=.72+.55*n; a=mix(a,vec3(.11,.092,.07),ss(.45,.8,g)*.4); a*=1.-.65*crack; t=0.;
    h=.0008*st+.0007*s2+.0022*g-.0045*crack+.004; r=.90-.10*st+.06*n;` },
  gravel: { tile: 2.4, hmax: 0.03, src: `
    vec3 v=vor(u+(fbm(u,40,2,9)-.5)*.01,ivec2(66),3), v2=vor(u,ivec2(150),5); float n=fbm(u,4,6,1), g=fbm(u,30,5,30), f=fbm(u,180,3,40);
    float has=step(.5,v.z), st=has*(1.-ss(.22,.4,v.x)), dm=has*sqrt(max(0.,1.-v.x*v.x*6.)); float s2=(1.-ss(.2,.44,v2.x))*step(.4,v2.z)*(1.-st);
    vec3 dirt=mix(vec3(.115,.084,.054),vec3(.225,.175,.12),n*.6+g*.4)*(.8+.4*f);
    vec3 sc=mix(vec3(.18,.165,.15),vec3(.33,.30,.265),fract(v.z*17.)); a=mix(dirt,sc*(.75+.4*f),st); a=mix(a,mix(vec3(.15,.13,.11),vec3(.33,.29,.25),fract(v2.z*13.)),s2*.85); t=0.;
    h=.010*g+.0042*st*dm+.0014*s2+.0006*f+.004; r=.95-.12*st;` },
  grime: { tile: 1, hmax: 0.004, src: `
    float n=fbm(u,4,6,1), f=fbm(u,150,3,40), g=fbm(u,20,4,30); a=vec3(.72)*(.7+.5*n)*(.92+.16*f); t=1.; a=mix(a,vec3(.2,.16,.11),ss(.5,.75,g)*.28); t=.95; h=.001*g+.0006*f; r=.62+.24*g+.1*f;` }
};
const VS = `out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }`;

export function createSurfaces(renderer, size) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const prev = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  const scratch = new THREE.WebGLRenderTarget(size, size, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const pack = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { A: { value: scratch.textures[0] }, D: { value: scratch.textures[1] }, k: { value: 1 }, hm: { value: 1 } }, vertexShader: VS, fragmentShader: `
    in vec2 u; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; uniform sampler2D A,D; uniform float k,hm;
    float H(ivec2 p,ivec2 s){ return texelFetch(D,ivec2((p.x+s.x)%s.x,(p.y+s.y)%s.y),0).x; }
    void main(){ ivec2 s=textureSize(D,0),p=ivec2(gl_FragCoord.xy); vec4 d=texelFetch(D,p,0);
      vec2 g=vec2(H(p-ivec2(1,0),s)-H(p+ivec2(1,0),s),H(p-ivec2(0,1),s)-H(p+ivec2(0,1),s))*k; vec3 n=normalize(vec3(g,1.));
      o0=texelFetch(A,p,0); o1=vec4(n.xy*.5+.5,d.y,clamp(d.x/hm,0.,1.)); }` });
  const draw = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(scene, cam); };
  const out = {}, aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  for (const n in S) {
    const s = S[n], rt = new THREE.WebGLRenderTarget(size, size, { count: 2, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: aniso });
    rt.textures[0].colorSpace = THREE.SRGBColorSpace; rt.textures[0].name = n; rt.textures[1].name = n + '-nrh';
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: `${NOISE} in vec2 u; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){ vec3 a=vec3(.5); float t=1.,h=0.,r=.8; ${s.src} o0=vec4(max(a,0.),clamp(t,0.,1.)); o1=vec4(h,clamp(r,.03,1.),0.,1.); }` });
    draw(m, scratch); pack.uniforms.k.value = size / (2 * s.tile); pack.uniforms.hm.value = s.hmax; draw(pack, rt); m.dispose();
    out[n] = { map: rt.textures[0], nrh: rt.textures[1], tile: s.tile };
  }
  // four independent tiling fbm channels for world-space variation
  const nrt = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  const nm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: `${NOISE} in vec2 u; layout(location=0) out vec4 o; float c(float x){ return clamp((x-.5)*1.7+.5,0.,1.); } void main(){ o=vec4(c(fbm(u,4,7,1)),c(fbm(u,4,7,30)),c(fbm(u,8,6,60)),c(fbm(u,32,4,90))); }` });
  draw(nm, nrt); nm.dispose(); out.noise = nrt.texture;
  pack.dispose(); scratch.dispose(); quad.geometry.dispose(); renderer.setRenderTarget(prev); renderer.shadowMap.autoUpdate = auto;
  return out;
}

// ---- canvas atlases -------------------------------------------------------
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function tex(c, aniso = 8) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; }

export const DECALS = {}; // name -> [u0,v0,u1,v1,aspect]
export function decalAtlas() {
  const W = 2048, H = 1024, c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
  let x = 0, y = 0, rowH = 0;
  const tile = (name, w, h, fn) => { if (x + w > W) { x = 0; y += rowH + 4; rowH = 0; } g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); DECALS[name] = [(x + 1) / W, 1 - (y + h - 1) / H, (x + w - 1) / W, 1 - (y + 1) / H, w / h]; x += w + 4; rowH = Math.max(rowH, h); };
  const wear = (w, h, n = 260, big = 5) => { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + R() * 0.7; g.beginPath(); const r = R() * R() * big; g.ellipse(R() * w, R() * h, r * (1 + R() * 2), r, R() * 3, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };
  const text = (s, col, px, w, h, font = 'Impact, "Arial Narrow Bold", sans-serif') => { g.fillStyle = col; g.font = `${px}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const m = g.measureText(s).width, k = Math.min(1, w * 0.94 / m); g.save(); g.translate(w / 2, h / 2 + px * 0.04); g.scale(k, 1); g.fillText(s, 0, 0); g.restore();
    g.globalCompositeOperation = 'destination-out'; const n = Math.round(m * k / (px * 0.42)); for (let i = 0; i <= n; i++) g.fillRect(w / 2 - m * k / 2 + i * (m * k / Math.max(1, n)) + px * 0.2, h * 0.1, px * 0.035, h * 0.8); g.globalCompositeOperation = 'source-over'; };
  tile('customs', 512, 128, (w, h) => { text('CUSTOMS', '#e8e2d2', 116, w, h); wear(w, h, 420); });
  tile('ops', 512, 128, (w, h) => { text('OPERATIONS', '#e8e2d2', 116, w, h); wear(w, h, 420); });
  tile('b1', 256, 256, (w, h) => { text('B1', '#e8e2d2', 230, w, h); wear(w, h, 380, 7); });
  tile('n07', 256, 128, (w, h) => { text('07', '#e9e4d8', 124, w, h); wear(w, h); });
  tile('n12', 256, 128, (w, h) => { text('12', '#e9e4d8', 124, w, h); wear(w, h); });
  tile('n31', 256, 128, (w, h) => { text('H-31', '#e9e4d8', 124, w, h); wear(w, h); });
  tile('keep', 512, 128, (w, h) => { g.fillStyle = '#c9a21c'; g.fillRect(4, 4, w - 8, h - 8); g.fillStyle = '#17150f'; g.fillRect(12, 12, w - 24, h - 24); text('KEEP CLEAR', '#d9b02a', 92, w, h); wear(w, h, 350); });
  tile('warn', 128, 128, (w, h) => { g.fillStyle = '#c99a12'; g.beginPath(); g.moveTo(64, 8); g.lineTo(122, 116); g.lineTo(6, 116); g.fill(); g.strokeStyle = '#15130e'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#15130e'; g.beginPath(); g.moveTo(70, 36); g.lineTo(48, 74); g.lineTo(62, 74); g.lineTo(54, 104); g.lineTo(82, 64); g.lineTo(67, 64); g.fill(); wear(w, h, 90, 4); });
  tile('hazard', 512, 64, (w, h) => { g.fillStyle = '#b98f1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#16140f'; for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(i * 64, h); g.lineTo(i * 64 + 32, h); g.lineTo(i * 64 + 96, 0); g.lineTo(i * 64 + 64, 0); g.fill(); } wear(w, h, 500, 5); });
  tile('board', 256, 192, (w, h) => { g.fillStyle = '#8a1d14'; g.fillRect(2, 2, w - 4, h - 4); g.fillStyle = '#ded8c8'; g.fillRect(10, 62, w - 20, h - 72); g.fillStyle = '#eee6d6'; g.font = '700 38px Arial'; g.textAlign = 'center'; g.fillText('RESTRICTED', w / 2, 46); g.fillStyle = '#1a1814'; g.font = '700 25px Arial'; g.fillText('AUTHORISED', w / 2, 100); g.fillText('PERSONNEL ONLY', w / 2, 132); g.font = '16px Arial'; g.fillText('ALL VEHICLES STOP HERE', w / 2, 164); wear(w, h, 160, 3); });
  tile('arrow', 128, 256, (w, h) => { g.fillStyle = '#cfcab8'; g.fillRect(50, 90, 28, 160); g.beginPath(); g.moveTo(64, 6); g.lineTo(116, 100); g.lineTo(12, 100); g.fill(); wear(w, h, 420, 8); });
  tile('amm', 256, 96, (w, h) => { g.fillStyle = '#d8c23c'; g.font = '700 36px "Arial Narrow", Arial'; g.textAlign = 'center'; g.fillText('5.56 BALL', w / 2, 38); g.font = '600 24px "Arial Narrow", Arial'; g.fillText('840 RDS   LOT 27-K', w / 2, 76); wear(w, h, 150, 3); });
  const blot = (w, h, rgb, n, a, r0, r1) => { for (let i = 0; i < n; i++) { const r = r0 + R() * (r1 - r0), an = R() * 7, d = R() * (Math.min(w, h) / 2 - r - 2), px = w / 2 + Math.cos(an) * d, py = h / 2 + Math.sin(an) * d, q = g.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(0.7, `rgba(${rgb},${a * 0.5})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); } };
  tile('oil', 256, 256, (w, h) => blot(w, h, '9,8,8', 60, 0.24, 6, 60));
  tile('soot', 256, 256, (w, h) => { // licks of soot that climb and tear at the edge
    for (let i = 0; i < 210; i++) { const u = (R() + R() + R()) / 1.5 - 1, px = w / 2 + u * w * 0.4, y0 = h * (0.62 + R() * 0.3), l = h * (0.2 + R() * 0.55) * (1 - Math.abs(u) * 0.8), ww = 3 + R() * 15, a = 0.05 + R() * 0.12, q = g.createLinearGradient(0, y0, 0, y0 - l); q.addColorStop(0, 'rgba(12,11,10,0)'); q.addColorStop(0.18, `rgba(12,11,10,${a})`); q.addColorStop(1, 'rgba(12,11,10,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(px - ww, y0); g.quadraticCurveTo(px - ww * 0.8 + R() * 8, y0 - l * 0.5, px + (R() - 0.5) * 26, y0 - l); g.quadraticCurveTo(px + ww * 0.8, y0 - l * 0.5, px + ww, y0); g.fill(); }
    for (let i = 0; i < 260; i++) { const an = R() * 7, d = Math.sqrt(R()) * w * 0.4; g.fillStyle = `rgba(12,11,10,${0.08 + R() * 0.3})`; g.beginPath(); g.arc(w / 2 + Math.cos(an) * d, h * 0.55 + Math.sin(an) * d * 0.9, 0.6 + R() * 3.4, 0, 7); g.fill(); } });
  tile('hole', 128, 128, (w, h) => { blot(w, h, '150,143,130', 18, 0.35, 8, 26); g.fillStyle = 'rgba(38,35,31,.9)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(64 + (R() - 0.5) * 26, 64 + (R() - 0.5) * 26, 4 + R() * 9, 3 + R() * 7, R() * 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(8,8,8,.95)'; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,28,25,.7)'; for (let i = 0; i < 6; i++) { g.lineWidth = 1 + R() * 1.4; let a = R() * 7, px = 64, py = 64; g.beginPath(); g.moveTo(px, py); for (let k = 0; k < 6; k++) { a += (R() - 0.5) * 0.8; px += Math.cos(a) * 9; py += Math.sin(a) * 9; g.lineTo(px, py); } g.stroke(); } });
  const drip = (rgb, amax) => (w, h) => { for (let i = 0; i < 70; i++) { const px = R() * w, ww = 2 + R() * 12, l = h * (0.2 + R() * 0.78) * (1 - Math.abs(px / w - 0.5) * 0.9), a = amax * (0.3 + R() * 0.7); const q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(0.35, `rgba(${rgb},${a * 0.6})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; for (let k = 0; k < 3; k++) g.fillRect(px - ww / 2 + k * ww * 0.16, 0, ww * (1 - k * 0.32), l); } g.globalCompositeOperation = 'destination-in'; const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(0.12, '#000'); e.addColorStop(0.88, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; };
  tile('drip', 256, 256, drip('26,23,19', 0.2)); tile('rustdrip', 256, 256, drip('88,42,18', 0.24));
  tile('poster', 160, 224, (w, h) => { g.fillStyle = '#b9ad90'; g.fillRect(2, 2, w - 4, h - 4); g.fillStyle = '#2a3a3a'; g.fillRect(12, 14, w - 24, 90); g.fillStyle = '#b9ad90'; for (let i = 0; i < 6; i++) g.fillRect(20, 26 + i * 12, 40 + R() * 80, 5); g.fillStyle = '#2b2823'; for (let i = 0; i < 9; i++) g.fillRect(14, 118 + i * 11, 60 + R() * 70, 3); wear(w, h, 60, 3); });
  tile('mapp', 320, 224, (w, h) => { g.fillStyle = '#a89c7c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.strokeStyle = 'rgba(80,58,34,.55)'; g.lineWidth = i % 4 ? 1 : 2; g.beginPath(); for (let a = 0; a <= 6.3; a += 0.1) { const r = 10 + i * 13 + Math.sin(a * 3 + i * 0.2) * 9 + Math.sin(a * 5) * 5; g.lineTo(130 + Math.cos(a) * r * 1.2, 110 + Math.sin(a) * r); } g.stroke(); } g.strokeStyle = '#3b4f63'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 170); g.bezierCurveTo(90, 120, 200, 210, 320, 90); g.stroke(); g.strokeStyle = 'rgba(40,40,40,.35)'; g.lineWidth = 1; for (let i = 0; i < 10; i++) { g.strokeRect(i * 32, 0, 0, h); g.strokeRect(0, i * 32, w, 0); } g.strokeStyle = '#8d2318'; g.lineWidth = 3; g.strokeRect(110, 80, 56, 44); });
  // container markings: seven short and three long boxes, all different
  ['DSKU 418207 4', 'VQXU 730955 1', 'NHZU 206148 8', 'DSKU 557316 0', 'OTQU 891402 6', 'KWJU 364079 3', 'VQXU 112683 5', 'DSKU 940271 7', 'NHZU 485530 2', 'KWJU 627894 9'].forEach((id, i) => tile('cid' + i, 400, 100, (w, h) => {
    const [a, n, d] = id.split(' '); g.fillStyle = g.strokeStyle = '#e6e2d6'; g.save(); g.scale(0.78, 0.78); g.font = '600 62px "Arial Narrow", Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText(`${a} ${n}`, 10, 40, 380); g.font = '600 34px "Arial Narrow", Arial, sans-serif'; g.fillText(i > 6 ? '42G1   MAX 32500 KG' : ['22G1   MAX 30480 KG', '22G1   MAX 28200 KG'][i & 1], 10, 98); g.lineWidth = 5; g.strokeRect(402, 12, 56, 56); g.font = '600 48px Arial'; g.fillText(d, 417, 42); g.restore(); wear(w, h, 180 + i * 45, 3.2); }));
  for (const k of [0, 1]) tile('paper' + k, 96, 128, (w, h) => { g.fillStyle = k ? '#cdc4ac' : '#d8d4c8'; g.fillRect(2, 2, w - 4, h - 4); g.fillStyle = 'rgba(40,40,46,.75)'; g.fillRect(12, 12, 44, 6); for (let i = 0; i < 13; i++) g.fillRect(12, 28 + i * 7, 30 + R() * 42, 2); if (k) { g.strokeStyle = 'rgba(120,40,30,.8)'; g.lineWidth = 3; g.strokeRect(54, 84, 28, 28); } });
  g.globalCompositeOperation = 'destination-over'; // neutral colour below transparent texels stops dark halos in mips
  const t = tex(c); return t;
}
export const SCREENS = {};
export function screenAtlas() {
  const c = canvas(512, 512), g = c.getContext('2d'); let i = 0;
  const tile = (n, fn) => { const x = (i % 2) * 256, y = (i >> 1) * 170; g.save(); g.beginPath(); g.rect(x, y, 256, 170); g.clip(); g.translate(x, y); fn(); g.restore(); SCREENS[n] = [(x + 2) / 512, 1 - (y + 168) / 512, (x + 254) / 512, 1 - (y + 2) / 512]; i++; };
  tile('map', () => { g.fillStyle = '#04161a'; g.fillRect(0, 0, 256, 170); g.strokeStyle = 'rgba(70,190,190,.25)'; for (let k = 0; k < 16; k++) { g.strokeRect(k * 16, 0, 0, 170); g.strokeRect(0, k * 16, 256, 0); } g.strokeStyle = 'rgba(110,230,215,.8)'; g.strokeRect(100, 50, 50, 34); g.strokeRect(170, 24, 44, 52); for (let k = 0; k < 9; k++) g.strokeRect(20 + R() * 60, 20 + R() * 120, 8, 22); g.strokeRect(12, 8, 232, 154); g.fillStyle = '#ffb347'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(30 + R() * 200, 20 + R() * 130, 3, 0, 7); g.fill(); } });
  tile('term', () => { g.fillStyle = '#05090c'; g.fillRect(0, 0, 256, 170); for (let k = 0; k < 17; k++) { g.fillStyle = k % 5 ? 'rgba(130,200,170,.85)' : 'rgba(240,190,90,.9)'; let x = 8; while (x < 60 + R() * 170) { const w = 6 + R() * 26; g.fillRect(x, 8 + k * 9.4, w, 4); x += w + 5; } } });
  tile('cam', () => { const q = g.createLinearGradient(0, 0, 0, 170); q.addColorStop(0, '#7d8a8c'); q.addColorStop(0.45, '#59646a'); q.addColorStop(1, '#23282b'); g.fillStyle = q; g.fillRect(0, 0, 256, 170); g.fillStyle = '#1b2023'; g.fillRect(20, 60, 90, 60); g.fillRect(140, 74, 80, 34); g.fillRect(0, 118, 256, 2); g.fillStyle = '#d6e0e0'; g.font = '12px monospace'; g.fillText('CAM 04  GATE N', 8, 16); g.fillText('REC', 222, 16); });
  tile('blind', () => { const q = g.createLinearGradient(0, 0, 0, 170); q.addColorStop(0, '#ffd9a0'); q.addColorStop(1, '#c98a48'); g.fillStyle = q; g.fillRect(0, 0, 256, 170); for (let k = 0; k < 28; k++) { g.fillStyle = `rgba(40,22,8,${0.45 + R() * 0.2})`; g.fillRect(0, k * 6.2, 256, 3.4); } g.fillStyle = 'rgba(20,12,6,.6)'; g.fillRect(150, 60, 46, 110); g.beginPath(); g.arc(172, 52, 17, 0, 7); g.fill(); });
  tile('white', () => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 170); });
  tile('led', () => { g.fillStyle = '#050606'; g.fillRect(0, 0, 256, 170); for (let k = 0; k < 90; k++) { g.fillStyle = ['#38ff8a', '#39d6ff', '#ffb02e', '#38ff8a'][(R() * 4) | 0]; g.fillRect(8 + ((R() * 30) | 0) * 8, 6 + ((R() * 14) | 0) * 12, 4, 3); } });
  return tex(c, 4);
}
