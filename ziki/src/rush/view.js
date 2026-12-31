// The picture of the light run and the shadow chase, seen from behind Ziki. It only reads the rules; nothing here changes how a run goes.
// The world round it comes from stage.js: Ziki is the middle of the scene, and the way slides and turns under the camera. Everything in here hangs on stage.root, in the metres of the rules.
// Colour language, the same as in the temple run: mint light and arrows up: jump. Red and cream stripes: slide. A tall lit face: go round it. Pink throws you up.
import * as THREE from 'three';
import {mat,raw,keepMask,U} from '../gfx/shade.js';
import {Geo,C,M,mix,mul,sat,noise} from '../gfx/geo.js';
import {createZiki} from '../actors/ziki.js';
import {shader,keepMark} from '../wild/paint.js';
import {COLOURS} from '../core/colours.js';
import {clamp,damp,lerp,smooth,rng} from '../core/util.js';
import {slab} from '../dash/themes/ruin.js';
import {LOW,HIGH,FULL,AIR,SWINGF} from '../dash/props/dangers.js';
import {chev,lamp,log,hoop,JUMP,GOLD,INK} from '../dash/props/kit.js';
import {way} from './stage.js';
import {ballAt} from './sim.js';
import {HALF,LAND} from './track.js';
import {R0} from './arena.js';
const {sin,cos,PI,hypot,abs,max,min}=Math,TAU=PI*2,SIZE=1.5;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// sparks: soft lights that always face the player, keep their colour, and bend away with the way
const lights=(n,size)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4),c=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('a',a);g.setAttribute('k',c);g.instanceCount=n;
 const m=keepMask(raw(`attribute vec4 a;attribute vec3 k;uniform float uT;uniform vec3 uCam;uniform vec2 uBend;varying vec2 v;varying vec3 c;varying float s;void main(){v=position.xy;c=k;s=.75+.25*sin(uT*5.+a.x*3.+a.z*1.7);vec4 p=modelMatrix*vec4(a.xyz,1.);p.y+=sin(uT*2.6+a.x*1.7+a.z)*.09;float bz=max(uCam.z-p.z-6.,0.);p.xy+=uBend*bz*bz;vec4 m=viewMatrix*p;m.xy+=position.xy*a.w*${size.toFixed(2)};m.z+=.1;gl_Position=projectionMatrix*m;if(a.w<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
 `varying vec2 v;varying vec3 c;varying float s;void main(){vec2 q=abs(v);float r=length(v),st=pow(pow(q.x,.72)+pow(q.y,.72),1.39)*.62;float b=smoothstep(.40,.33,st),i=smoothstep(.24,.10,st),h=pow(max(0.,1.-r),2.4)*.6,ray=(exp(-q.x*22.)*smoothstep(.95,.1,q.y)+exp(-q.y*22.)*smoothstep(.95,.1,q.x))*.5*s;float a=max(b,max(h,ray));if(a<.01)discard;vec3 o=mix(c*.95,vec3(1.,.99,.9),max(i,ray*.7));gl_FragColor=vec4(o*(1.+b*.6),a);}`,{},{side:THREE.DoubleSide,depthWrite:false}),true);
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.layers.set(1);o.renderOrder=12;return Object.assign(o,{A:a,C:c});};
const SHADOW=`uniform vec3 rim;uniform float st,open,big,k,seed;uniform vec2 gaze;float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
void main(){vec2 p=(u-vec2(.5,.36))*4.6;float n=fb(p*.9+vec2(seed,-t*1.5)),n2=fb(p*2.1+vec2(-t*.6,seed-t*2.3));float rise=st;p.y/=1.+rise*.22;p.x*=1.+rise*.08;
 float d=length((p-vec2(0.,.25))*vec2(1.,.86))-1.02;float body=sg(p,vec2(0.,-.2),vec2(0.,-1.4))-.78+.16*sin(p.x*7.+t*5.+seed);d=min(d,body);
 for(int i=-1;i<2;i++){float f=float(i);d=min(d,sg(p,vec2(f*.42,.95),vec2(f*(.62+.12*sin(t*3.+f)),1.62+rise*.35+.12*sin(t*4.+f*2.+seed)))-.13);}
 // arms go up before a jump
 float ax=abs(p.x);d=min(d,sg(vec2(ax,p.y),vec2(.8,-.1),vec2(1.25+.2*rise,-.35+1.45*rise))-.17);
 d+=(n-.5)*.34+(n2-.5)*.12;d=max(d,-(p.y+.62+.30*abs(sin(p.x*3.6+seed+t*1.6))+.05*sin(p.x*11.+t*6.)));float a=smoothstep(.035,-.045,d);float hz=exp(-max(d,0.)*5.)*.34;if(max(a,hz)<.012)discard;
 vec3 c=mix(vec3(.05,.035,.11),vec3(.004,.003,.014),smoothstep(0.,-.35,d));c+=rim*(smoothstep(-.11,-.02,d)*.8+smoothstep(-.3,0.,d)*.2)*(.65+.35*sin(p.y*2.+t*2.));c+=rim*.10*n2*n2;
 vec2 e=vec2(ax,p.y)-vec2(.43,.34)-gaze*vec2(.12,.1);e.x=ax-.43;float R=.27+.07*rise;float lid=mix(.95,-.15,open);float el=length(vec2(e.x,e.y))-R;float o=smoothstep(.04,-.04,el)*smoothstep(-.05,.05,mix(R*1.2,.02,1.-open)-e.y+(rise*.0-.25*rise)*(e.x));
 vec3 ec=mix(vec3(.93,.96,1.),vec3(1.,.58,.2),rise);c+=ec*exp(-max(el,0.)*5.)*.55*open;float pu=length(e-gaze*vec2(.1,.07))-.115;c=mix(c,mix(ec*1.15,vec3(.09,.07,.18),smoothstep(.03,-.03,pu)),o);
 // the mouth opens before a jump
 {vec2 q=vec2(p.x,p.y+.18+.06*rise);float w=.34+.12*rise,hh=.05+.24*rise;float mo=length(q/vec2(w,hh))-1.;float teeth=step(.0,sin(p.x*22.))*step(q.y,hh)*smoothstep(hh*.35,hh*.9,q.y+abs(sin(p.x*11.))*.05);float mk=smoothstep(.12,-.05,mo)*open;c=mix(c,mix(vec3(1.,.42,.18)*(.9+.5*rise),vec3(1.,.95,.85),teeth*rise),mk*(.35+.65*rise));}
 c=mix(rim*.5,c,clamp(a/max(a+hz*.6,.001),0.,1.));gl_FragColor=vec4(c,max(a,hz*(.6+.6*rise))*k);}`;
const WAVE=`uniform float near;uniform vec2 me;uniform float ox;void main(){float x=wp.x+ox,y=wp.y;float n=fb(vec2(x*.12+t*.08,y*.16-t*.5))*1.1+fb(vec2(x*.4-t*.3,y*.5-t*1.1))*.4;float h=9.5+2.5*sin(x*.21+t*.9)+n*3.6;float a=smoothstep(h,h-3.2,y)*smoothstep(-13.,-7.,y);a*=mix(1.,smoothstep(1.3,3.1,length(vec2((x-me.x)*.75,(y-me.y-1.1)*1.1))+n*.9)*.92,near);if(a<.01)discard;float w=fb(vec2(x*.3,y*.34-t*.9));vec3 c=mix(vec3(.10,.09,.20),vec3(.46,.46,.66),w*w*1.7);c+=vec3(.78,.8,1.)*smoothstep(1.7,0.,abs(y-h+1.7))*.42;
 for(int i=0;i<4;i++){vec2 e=vec2(-9.+6.*float(i)+sin(t*.7+float(i)*2.)*.8,4.4+1.5*sin(float(i)*2.4+t*.5));vec2 q=vec2(abs(x-e.x)-.85,y-e.y);float r=length(q)-.5;c+=vec3(1.,.7,.42)*exp(-max(r,0.)*1.7)*.45;c=mix(c,mix(vec3(1.,.93,.78),vec3(.1,.07,.18),smoothstep(.05,-.05,length(q-vec2(0.,-.06))-.2)),smoothstep(.05,-.05,r));}
 gl_FragColor=vec4(c,a*.97);}`;
const DISC=`uniform vec3 c;uniform float k,fill;void main(){vec2 p=(u-.5)*2.;float r=length(p);if(r>1.)discard;float a=fill<0.?smoothstep(1.,.25,r)*.6:0.;if(fill>=0.){float an=atan(p.x,p.y)/6.2832+.5;a=smoothstep(.04,.0,abs(r-.86)-.07)*(an<fill?1.:.28)+smoothstep(.8,.0,r)*.16;}gl_FragColor=vec4(c,a*k);}`;

const c3=l=>l.map(C),P=p=>[C(p.top),C(p.side),C(p.deep)];
// ---- the shapes. Made once for each world and kept as long as the stage
const SHAPE={
 log:(w,s)=>G=>LOW[w](G,s),
 rail:(w,s)=>G=>HIGH[w](G,s),
 wall:(w,k)=>G=>FULL[w][k](G),
 ball:w=>G=>{AIR[w](G);},
 frame:w=>G=>SWINGF(w)(G),
 stone:(w,k,p)=>G=>{const q=P(p);slab(G,0,-.02,0,1.6,.38,1.9,q[0],q[1],q[2],{seed:w*7+1});G.in(M(0,-.75,0),g=>g.lathe([[0,-1.9],[.5,-1.4],[1.15,-.3],[1.35,.35]],{rad:9,c:k=>mix(q[2],q[1],k)}));for(const e of[-1,1]){lamp(G,0,.22,e*1.82,3.0,.08,mul(C(p.glow),1.6),.05);G.in(M(e*1.52,.37,0),g=>g.box(.07,.05,3.5,mul(C(p.trim),1.5),1));}},
 pad:(w,k,p)=>G=>{const q=P(p);G.lathe([[1.18,-.12],[1.2,.02],[1.05,.1]],{rad:20,c:()=>q[1]});for(let i=0;i<3;i++)G.in(M(0,.1+i*.035,0),g=>g.lathe([[1.02-.3*i,0],[.86-.3*i,.05],[.74-.3*i,.05]],{rad:20,u:2.02,c:()=>i%2?[2.2,1.7,2.0]:[2.2,.42,1.3]}));G.in(M(0,.2,0),g=>g.lump({r:[.24,.1,.24],d:1,c:()=>[2.4,1.9,2.2]}));for(let i=0;i<G.u.length;i+=2);},
 strip:(w,k,p)=>G=>{G.in(M(0,.03,0),g=>g.box(2.3,.05,5.2,INK));for(let i=0;i<4;i++)G.in(M(0,.075,1.9-i*1.25,-PI/2),g=>chev(g,0,0,0,.95,true,[.2,1.7,2.1]));for(const e of[-1,1])G.in(M(e*1.12,.08,0),g=>g.box(.09,.06,5.2,[.3,1.9,2.2],1));},
 // the gate with the sum: two rings of light under one roof
 gate:(w,k,p)=>G=>{const q=P(p),H=HALF;for(const e of[0,1])G.in(M(0,4.45-e*.42,0),g=>g.lump({r:[.3-.08*e,.34,.3-.08*e],d:1,cut:true,c:()=>e?mul(C(p.glow),2):q[1]}));for(const x of[-H,H]){slab(G,x,1.9,0,.24,1.95,.3,q[0],q[1],q[2],{seed:x});slab(G,x,.2,0,.38,.22,.44,q[0],q[1],q[2]);G.in(M(x,4.1,0),g=>g.lump({r:[.34,.34,.34],d:1,cut:true,c:()=>mul(C(p.glow),1.9)}));}slab(G,0,4.75,0,H+.75,.26,.42,q[0],q[1],q[2]);slab(G,0,5.15,0,H*.55,.18,.36,GOLD,GOLD,q[1]);for(const e of[-1,1]){const cc=e<0?[.25,1.0,2.3]:[2.3,.35,1.2];lamp(G,e*H/2,4.38,.34,H-.6,.12,cc,.1);for(const s of[-1,1])lamp(G,e*H/2+s*(H/2-.32),2.1,.32,.1,4.1,cc,.08);G.in(M(e*(H+.6),5.1,0,0,0,-e*.4),g=>g.leaf({len:1.5,wid:.6,seg:4,c0:GOLD,c1:q[0],bend:.2}));}},
 chunk:(w,k,p)=>G=>{const q=P(p);slab(G,0,0,0,.3+.1*k,.24,.26,q[0],q[1],q[2],{seed:k*5+2});if(k)G.in(M(0,.1,.27),g=>g.box(.4,.09,.04,mul(C(p.trim),1.9),1));},
 // low enough to look over: the camera stands high, and nothing may hide Ziki
 pillar:(w,s,p)=>G=>{const q=P(p);slab(G,0,.16,0,s*1.15,.18,s*1.15,q[0],q[1],q[2]);G.lathe([[s*.94,.32],[s*.82,.6],[s*.8,1.35],[s*.95,1.5]],{rad:14,ribs:.05,c:(k,a,ny,j)=>mul(mix(q[2],mix(q[1],q[0],.6),sat(k*.9+.3)),j%2?.86:1.06)});G.in(M(0,.52,0),g=>g.lathe([[s*.9,-.08],[s*1.0,0],[s*.9,.08]],{rad:14,c:()=>GOLD}));slab(G,0,1.66,0,s*1.15,.16,s*1.15,q[0],q[1],q[2]);
  G.in(M(0,1.8,0),g=>g.lathe([[s*.2,0],[s*.62,.14],[s*.74,.34],[s*.62,.36]],{rad:12,c:()=>GOLD}));for(let i=0;i<7;i++){const a=i/7*TAU;G.in(M(cos(a)*s*.3,2.1,sin(a)*s*.3,0,-a,.85),g=>g.leaf({len:.75+.25*(i%2),wid:.34,seg:3,c0:C(p.leaf),c1:C(p.leaf2),bend:.5}));}G.in(M(0,2.35,0),g=>g.lump({r:[.2,.24,.2],d:1,c:()=>mul(C(p.glow),1.8)}));for(let i=0;i<4;i++)G.in(M(0,.95,0,0,i*PI/2+.4),g=>lamp(g,0,0,s*.84,.1,.6,mul(C(p.glow),1.5),.05));},
 lampPost:(w,k,p)=>G=>{const q=P(p);slab(G,0,.14,0,.62,.16,.62,q[0],q[1],q[2]);G.lathe([[.34,.3],[.2,.7],[.15,2.3],[.3,2.55]],{rad:10,c:k=>mix(q[2],GOLD,sat(k*1.2))});for(let i=0;i<4;i++){const a=i*PI/2+.78;G.tube([V(cos(a)*.24,2.5,sin(a)*.24),V(cos(a)*.62,3.0,sin(a)*.62),V(cos(a)*.3,3.75,sin(a)*.3)],()=>.045,{rad:5,seg:5,c:()=>GOLD});}G.in(M(0,3.72,0),g=>g.lathe([[.46,0],[.3,.22],[0,.55]],{rad:8,c:()=>GOLD}));},
};
// a wall of great hewn stones with a cap and a line of light, any length. L along x
function wall(G,len,h,d,p,seed){const q=P(p),r=rng(seed);const rows=3,H=(h-.34)/rows;for(let j=0;j<rows;j++){const n=max(1,Math.round(len/1.5)),o=j%2?.5:0;for(let i=0;i<n+(o?1:0);i++){const a=clamp((i-o)/n,0,1)*len-len/2,b=clamp((i+1-o)/n,0,1)*len-len/2;if(b-a<.1)continue;const k=.82+.32*r();slab(G,(a+b)/2,H*(j+.5),0,(b-a)/2-.025,H/2-.02,d/2+(r()-.5)*.07,mul(q[0],k),mul(mix(q[1],q[0],.25),k),q[2],{seed:seed+i*3+j*17});}}
 slab(G,0,h-.16,0,len/2+.12,.17,d/2+.14,q[0],mix(q[0],q[1],.4),q[1],{seed});for(const e of[-1,1])G.in(M(0,h-.42,e*(d/2+.045)),g=>g.box(len-.1,.075,.05,mul(C(p.trim),1.7),1));for(const e of[-1,1])G.in(M(e*(len/2-.05),h+.02,0),g=>g.lathe([[.3,0],[.34,.12],[.16,.3],[0,.52]],{rad:8,c:()=>GOLD}));}

// a clump of leaves with a few shining buds: along the walls of the garden
function clump(G,x,z,p,k,r,big=1){const n=7+(r()*3|0);for(let i=0;i<n;i++){const a=i/n*TAU+r()*.5,l=(.8+r()*.75)*big;G.in(M(x+cos(a)*.14,.04,z+sin(a)*.14,0,-a,.75+r()*.55),g=>g.leaf({len:l,wid:l*.32,seg:3,c0:mul(C(p.leaf),.7+.4*k),c1:mul(C(p.leaf2),.9+.3*r()),bend:.65}));}for(let i=0;i<3;i++){const a=r()*TAU,h=(.45+r()*.7)*big;G.in(M(x+cos(a)*.42*big,h,z+sin(a)*.42*big),g=>g.lump({r:[.11,.13,.11],d:1,c:()=>mul(C(i?p.bud:p.glow),1.5)}));}}
// the rim of the shadows burns in the colour that the place does not have
const RIM=[[.75,.35,1.6],[1.5,.42,.2],[.35,1.1,1.5],[1.6,.5,.25],[.3,1.0,1.6],[1.3,.4,1.1]];
const GREEN=[['#2f8f4a','#9fdc5a','#ff8fc0'],['#1f8a86','#7fe8c0','#ffd45a'],['#7a3fae','#ff8fd0','#ffd45a'],['#5a5aa8','#9ff0ff','#ff9adf'],['#8a4a2a','#ffb04a','#ff6a4a'],['#2f7f8a','#a8e06a','#ffd45a']];
export function createView(ctx,stage,{W,kind='track',hue='green',folk=null,hunters=null,lamps=null,ws=[0],holes=[],gates=[],gifts=[],length=0,skin=null}){
 const gfx=ctx.gfx,{scene,camera}=gfx,root=stage.root,low=gfx.quality==='low',own=[],mats=[],group=new THREE.Group();root.add(group);const keep=o=>{own.push(o);return o;},track=kind==='track',arena=!track;
 // ---- the way or the garden, in the shapes of its world
 const secs=[];if(track){for(let i=-1;i<13;i++){const land=clamp(i>>1,0,5),d0=i<0?-38:i*LAND/2,len=i<0?38:LAND/2,S=way(i+1,ws[land>>1],d0,len);S.land=land;for(const h of holes){const a=h.d-h.len/2,b=h.d+h.len/2;if(b>d0&&a<d0+len)S.obs.push({kind:'gap',lanes:7,phase:0,d:h.d,len:h.len});}secs.push(S);}
   // no island under or before the road: a hole would show its cut face
   stage.lay(secs,{wrap:put=>(n,x,y,s,o)=>/(^|\.)under$/.test(n)?put(n,x,y-6,s,o):/(^|\.)isle/.test(n)&&Math.abs(x)<19&&y<1?null:put(n,x,y,s,o)});}
 else{// two ways cross under the garden: what they put near the middle is moved out to its rim
  const w=ws[0],A=30,L=2*(R0+A);for(const h of[0,1]){const S=way(h,w,0,L,{h,seed:w*331+h*57+5});if(h){S.ox=-L/2;S.oz=0;}else S.oz=L/2;secs.push(S);}
  const far=/(tile|kerb|pier|deck|under|bank|curtain|string|bridge|roots|gate|beam|rail)/i;
  const wrap=(put,S)=>(n,x,y,s,o={})=>{const k=n.slice(n.indexOf('.')+1);if(far.test(k))return null;const m=s-L/2,ax=abs(x),e=x<0?-1:1;if(ax<4)return abs(m)>R0+9?put(n,x,y,s,o):null;const X=e*(ax+R0-1.5);if(abs(m)<R0+22||ax>20)return put(n,X,y-(ax>9?0:.6),s,o);return null;};
  stage.lay(secs,{wrap,d:0});stage.eye.moved=true;}
 const pal=w=>{const g=GREEN[w%6];return{...stage.pal(w),leaf:g[0],leaf2:g[1],bud:g[2]};},M1=keep(mat({shade:1,TRUE:1})),MR=keep(mat(low?{shade:1,HEWN:1,LITE:1}:{shade:1,ROCK:1})),MF=keep(mat({shade:1})),made=stage.shapes||=new Map();
 const shape=(k,w,a)=>{const n=k+w+'/'+a;let g=made.get(n);if(!g){const G=new Geo();SHAPE[k](w,a,pal(w))(G);made.set(n,g=G.build());}return g;};
 const show=(geo,m,x,y,z,o={})=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);if(o.ry)q.rotation.y=o.ry;q.castShadow=o.cast!==false;q.receiveShadow=true;q.layers.set(o.layer??1);q.frustumCulled=false;(o.to||group).add(q);return q;};
 // dangers and helpers: each one a thing of its own, so that the light can smash it. Made when Ziki comes near
 const things=[],flying=[];
 const add=(z,f,s=null)=>things.push({z,f,s,m:null});
 for(const s of W.solids){const w=s.w??ws[0],flat=s.hd>s.hw;
  if(s.kind==='log'){const L=flat?s.hd:s.hw;add(s.z,()=>show(shape('log',w,L),M1,s.x,0,s.z,{ry:flat?PI/2:0}),s);}
  else if(s.kind==='rail'){const L=flat?s.hd:s.hw;add(s.z,()=>show(shape('rail',w,L),M1,s.x,0,s.z,{ry:flat?PI/2:0}),s);}
  else if(s.kind==='wall'&&track)add(s.z,()=>{const g=new THREE.Group();g.position.set(s.x,0,s.z);group.add(g);for(const e of[-1,1])show(shape('wall',w,(s.v+(e>0?1:0))%2),M1,e*1.15,0,0,{to:g});return g;},s);
  else if(s.kind==='stone')add(s.z,()=>show(shape('stone',w,0),M1,s.x,0,s.z));
  else if(s.kind==='pad')add(s.z,()=>show(shape('pad',w,0),M1,s.x,s.y-s.hh+.02,s.z,{cast:false}));
  else if(s.kind==='strip')add(s.z,()=>show(shape('strip',w,0),M1,s.x,0,s.z,{cast:false}));
  else if(s.kind==='pillar')add(s.z,()=>show(shape('pillar',w,Math.round(s.r*10)/10),MF,s.x,0,s.z,{layer:0}));
  else if(s.kind==='lamp')add(s.z,()=>show(shape('lampPost',w,0),M1,s.x,0,s.z));}
 for(const b of W.balls){let ball,rope;add(b.z,()=>{const g=new THREE.Group();group.add(g);show(shape('frame',b.w,0),M1,b.x,0,b.z,{to:g});ball=show(shape('ball',b.w,0),M1,0,0,0,{to:g});ball.scale.setScalar(b.r/1.12);const G=new Geo();log(G,.03,0,0,.001,()=>GOLD);G.tube([V(0,0,0),V(0,-b.len+.8,0)],()=>.06,{rad:5,seg:1,c:()=>GOLD});const m=keep(G.build());rope=show(m,M1,b.x,b.y,b.z,{to:g});g.tick=t=>{const q=ballAt(b,t);if(!b.broke)ball.position.set(q.x,q.y,q.z);rope.rotation.z=Math.atan2(q.x-b.x,b.y-q.y);ball.rotation.z=rope.rotation.z*.6;};g.ball=ball;return g;},b);}
 for(const g of gates)add(g.z,()=>show(shape('gate',g.w,0),M1,0,0,g.z));
 // the garden: floor of great plates, hewn walls, a rim
 if(arena){const w=ws[0],p=pal(w),q=P(p),G=new Geo(),B=new Geo(),r=rng(w*13+3),n=low?12:16,z=2*(R0+1)/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=(i+.5)*z-R0-1,y=(j+.5)*z-R0-1,k=.56+.26*r(),ring=abs(hypot(x,y)-7.5)<1.9||abs(hypot(x,y)-19)<1.6;slab(B,x,-.27,y,z/2-.045,.25,z/2-.045,mul(ring?mix(q[0],C(p.trim),.35):mix(q[0],q[1],.18),k),mul(q[1],k),q[2],{seed:i*31+j});}
  // lines of light in the joints of the middle, and a star
  for(let i=0;i<48;i++){const a=i/48*TAU,b=(i+.8)/48*TAU;for(const R of[5.5,9.4]){const v=(t,e)=>G.v(cos(t)*(R+e),.012,sin(t)*(R+e),0,1,0,mul(C(R<6?p.glow:p.trim),.8),2.5,.5);G.q(v(a,0),v(b,0),v(b,.11),v(a,.11));}}
  for(let i=0;i<8;i++){const a=i/8*TAU,R=i%2?2.4:4.6,v=(x,y,k)=>G.v(x,.014,y,0,1,0,mul(mix(C(i%2?p.glow:p.trim),q[1],.5),k*.62),2.5,.5),c=cos(a),s=sin(a);G.q(v(0,0,1.5),v(c*R*.32-s*.5,s*R*.32+c*.5,1.1),v(c*R,s*R,.5),v(c*R*.32+s*.5,s*R*.32-c*.5,1.1));}
  for(const s of W.solids){if(s.kind==='wall'){const f=s.hd>s.hw;B.in(M(s.x,0,s.z,0,f?PI/2:0),g=>wall(g,2*(f?s.hd:s.hw),2.25,2*(f?s.hw:s.hd),p,Math.round(s.x*7+s.z*3)&255));}
   else if(s.kind==='hedge'){const f=s.hd>s.hw,L=2*(R0+1.2);for(let i=0;i<6;i++){const o=(i+.5)/6*L-L/2;B.in(M(s.x+(f?0:o),0,s.z+(f?o:0),0,f?PI/2:0),g=>wall(g,L/6,1.9,1.2,p,i*9+40));}}}
  {const R=R0+.05,L=new Geo();for(let i=0;i<(low?20:36);i++){const e=i%4,o=(r()*2-1)*(R0-.5);clump(L,e<2?o:(e-2.5)*2*R,e<2?(e-.5)*2*R:o,p,r(),r,1.05+r()*.5);}for(const s of W.solids)if(s.kind==='wall')for(const e of[-1,1]){const f=s.hd>s.hw,l=(f?s.hd:s.hw)*.75*e,d=(f?s.hw:s.hd)+.16;clump(L,s.x+(f?d*(r()<.5?-1:1):l),s.z+(f?l:d*(r()<.5?-1:1)),p,r(),r,.75);}keep(show(keep(L.build()),M1,0,0,0));}
  keep(show(keep(B.build()),MR,0,0,0,{layer:0}));keep(show(keep(G.build()),M1,0,0,0,{cast:false}));}
 // ---- lights
 const cap=arena?80:120,SP=lights(cap,arena?.78:.62);group.add(SP);keep(SP.geometry);keep(SP.material);
 const col=new THREE.Color(),SPC=['#ffd84a','#ffe88a','#ffc24a'],HOTC=['#7af0ff','#ffd0f4','#fff08a'];
 const TR=track?lights(low?26:44,1):null,tail=[];if(TR){group.add(TR);keep(TR.geometry);keep(TR.material);}let hot=0,flare=null,ringT=9;const RB=['#7af0ff','#ff8fe0','#fff08a','#8ff0a4'].map(c=>new THREE.Color(c));
 const bits=[];let bitN=0;const chip=(x,y,z,w,vz)=>{if(bits.length<(low?14:30)){const m=show(shape('chunk',w,bits.length%2),M1,0,-99,0);bits.push({m,t:9});}const b=bits[bitN++%bits.length];b.m.geometry=shape('chunk',w,bitN%2);b.t=0;b.m.position.set(x,y,z);b.m.scale.setScalar(.6+Math.random()*.9);b.vx=(Math.random()-.5)*15;b.vy=4+Math.random()*9;b.vz=vz;b.s=(Math.random()-.5)*20;};
 const flat=(fs,un,size)=>{const m=shader(fs,un);keepMark(m,true);const g=new THREE.PlaneGeometry(1,1);g.rotateX(-PI/2);keep(m);keep(g);mats.push(m);const o=new THREE.Mesh(g,m);o.scale.setScalar(size);o.layers.set(1);o.renderOrder=5;o.frustumCulled=false;group.add(o);return o;};
 // ---- Ziki, and the friends in their own colours
 const HUES=[hue,...['pink','blue','yellow','violet','coral','green'].filter(h=>h!==hue)],people=(folk||[null]).map((b,i)=>{const z=createZiki(ctx,{style:'wild',plain:i>0}),hex=!i&&skin?.hex||COLOURS[HUES[i]];z.root.scale.setScalar(SIZE*(i?.92:1));z.setSkin(hex,0);if(!i&&skin?.bands)z.setBands?.([0,1,2,3,4].map(j=>skin.bands[j]||null));z.rim?.(.011,'#'+new THREE.Color(hex).multiplyScalar(.16).getHexString());group.add(z.root);const sh=flat(DISC,{c:{value:new THREE.Color('#0a1626')},k:{value:.85},fill:{value:-1}},1.5),ring=folk?flat(DISC,{c:{value:new THREE.Color('#fff1c8')},k:{value:0},fill:{value:0}},4.2):null;return{z,b,sh,ring,yaw:-PI/2,grey:false,lt:0,hex,s:0,v:0,air:false,flip:0,n:0,from:1};});
 const Z=people[0].z,shock=track?flat(DISC,{c:{value:new THREE.Color('#fff0b0')},k:{value:0},fill:{value:1}},1):null,pool1=track?flat(DISC,{c:{value:new THREE.Color('#ffe08a')},k:{value:0},fill:{value:-1}},7):null;
 const hq=keep(new THREE.PlaneGeometry(1,1)),hs=(hunters||[]).map((h,i)=>{const m=shader(SHADOW,{rim:{value:new THREE.Vector3(...RIM[ws[0]%6])},st:{value:0},open:{value:0},big:{value:0},k:{value:1},seed:{value:i*7.3},gaze:{value:new THREE.Vector2()}});keepMark(m,true);m.blendSrcAlpha=THREE.OneFactor;keep(m);mats.push(m);const o=new THREE.Mesh(hq,m);o.layers.set(1);o.renderOrder=9;o.frustumCulled=false;o.scale.setScalar(h.big?7.8:5.3);group.add(o);const sh=flat(DISC,{c:{value:new THREE.Color('#0a0820')},k:{value:1},fill:{value:-1}},h.big?4.8:3);return{h,m,o,sh,y:0};});
 const glow=(lamps||[]).map(l=>{const G=new Geo();G.lump({r:[.4,.5,.4],d:2,amp:.03,c:()=>C('#fff1c8')});for(let i=0;i<G.u.length;i+=2)G.u[i]=2.5;const m=keep(mat({TRUE:1})),o=new THREE.Mesh(keep(G.build()),m);o.position.set(l.x,3.15,l.z);o.layers.set(1);group.add(o);const c=flat(DISC,{c:{value:new THREE.Color('#ffe49a')},k:{value:0},fill:{value:1}},12);c.position.set(l.x,.05,l.z);return{l,m,c};});
 let wave=null;if(track){const m=shader(WAVE,{near:{value:0},me:{value:new THREE.Vector2()},ox:{value:0}});m.side=THREE.DoubleSide;keep(m);mats.push(m);wave=new THREE.Mesh(keep(new THREE.PlaneGeometry(90,30)),m);wave.position.set(0,4,30);wave.frustumCulled=false;wave.renderOrder=8;group.add(wave);}
 // ---- camera: reckoned in the metres of the rules, then carried over to the scene
 const cam={yaw:-PI/2,pitch:.32,dist:5.6,x:0,y:2,z:6,tx:0,ty:1,tz:0,free:0,fov:60,first:true,kick:0,roll:0,dip:0,dv:0};camera.near=.1;camera.far=420;const pv=V(0,0,0),foc=V(0,0,0),bm=gfx.bursts;
 let near=0;const View={root,Z,people,cam,hs,world:W,stage,
  drag(dx,dy){cam.yaw+=dx*.0052;cam.pitch=clamp(cam.pitch+dy*.0035,-.05,1.05);cam.free=1.4;},
  // the way "up" on the stick points, in the world
  dir(x,y,o){const c=cos(cam.yaw),s=sin(cam.yaw);o.x=c*-y-s*x;o.z=s*-y+c*x;return o;},
  project(x,y,z,o){pv.set(x,y,z).applyMatrix4(root.matrixWorld);const b=max(camera.position.z-pv.z-6,0);pv.x+=U.uBend.value.x*b*b;pv.y+=U.uBend.value.y*b*b;o.d=camera.position.distanceTo(pv);pv.project(camera);o.x=(pv.x*.5+.5)*ctx.ui.W;o.y=(-pv.y*.5+.5)*ctx.ui.H;o.on=pv.z<1&&abs(pv.x)<1&&abs(pv.y)<1;o.back=pv.z>1;return o;},
  cut(){cam.first=true;},
  kick(k){cam.kick=max(cam.kick,k);},
  // a step of the rules that the body feels
  feel(k,b){const p=people.find(q=>(q.b||null)===b)||people[0];if(k==='jump'){p.v+=5;p.n++;p.flip=p===people[0]&&!ctx.reduced&&p.n%4===0?1:0;}else if(k==='land'){p.v-=6;if(p===people[0])cam.dv-=1.6;}else if(k==='slide')p.v-=4;},
  blaze(){ringT=0;},
  smash(s,b){flare={x:clamp(b.x,s.x-(s.hw||.6),s.x+(s.hw||.6)),y:1.1,z:s.z,t:0};for(let i=0;i<(low?7:14);i++)chip(flare.x+(Math.random()-.5)*2.6,.4+Math.random()*2,s.z,s.w??ws[0],(b.vz||-14)*(i%4?.95+Math.random()*.8:.35));for(const t of things)if(t.s===s&&t.m){t.fly=true;const m=t.m.ball||t.m;flying.push({m,t:0,vx:(Math.random()-.5)*14,vy:7+Math.random()*7,vz:-16-Math.random()*12,s:(Math.random()-.5)*14});}},
  update(dt,al,o={}){const t=ctx.time,me=o.me;for(const m of mats)m.uniforms.t.value=t;
   const mx=lerp(me.px,me.x,al),mz=lerp(me.pz,me.z,al),d=track?-mz:0;
   people.forEach((p,i)=>{const b=p.b||me;if(!b)return;const x=lerp(b.px,b.x,al),y=lerp(b.py,b.y,al),z=lerp(b.pz,b.z,al),r=p.z.root,sp=hypot(b.vx,b.vz);r.position.set(x,y,z);const want=sp>.6&&!b.stun?Math.atan2(b.vz,b.vx):b.yaw,dy=Math.atan2(sin(want-p.yaw),cos(want-p.yaw));p.yaw+=dy*(1-Math.exp(-14*dt));
    const h=min(dt,.034);p.v+=(-p.s*230-p.v*13)*h;p.s=clamp(p.s+p.v*h,-.3,.36);const q=1+p.s*(ctx.reduced?.4:1),z0=SIZE*(i?.92:1),w=z0/Math.sqrt(q);r.scale.set(w,z0*q,w);
    const fly=!b.on&&!b.down;if(fly&&!p.air)p.from=max(b.vy,1);p.air=fly;if(!fly)p.flip=0;const k=fly?clamp((p.from-b.vy)/(2*p.from)):0;r.rotation.set(0,-p.yaw,0,'YXZ');r.rotateX(clamp(-dy*1.4,-.35,.35)*(b.on?1:.4));if(p.flip){r.translateY(.6);r.rotateZ(-smooth(k*1.08)*TAU);r.translateY(-.6);}
    const gone=b.out;r.visible=!gone&&!(i&&hypot(cam.X-x,cam.Z-z)<4.2)&&!(b.safe>0&&!b.down&&sin(t*28)>.55&&arena);let ps;if(b.down>0)ps='sad';else if(o.cheer)ps='cheer';else if(b.stun>0)ps='fall';else if(b.slideT>0)ps='skid';else if(!b.on)ps=p.flip?'tuck':k<.72?['bound','star','leap'][p.n%3]:'dive';else if(b.landT<.09&&sp<4)ps='land';else ps=sp>.7?'run':'idle';p.z.pose(ps);
    const g=b.down>0;if(g!==p.grey){p.grey=g;p.z.setSkin(g?'#8d93a4':p.hex,g?.3:.6);if(!g)gfx.burst('petal',r.position,p.hex);}
    p.z.update(dt,{vx:sp/SIZE*.86,vy:b.vy,ground:!!b.on});
    const u=W.under(x,y+.1,z);p.sh.visible=u>-50&&!gone;p.sh.position.set(x,u+.025,z);const e=clamp((y-u)/5);p.sh.scale.setScalar(lerp(1.7,.9,e));p.sh.material.uniforms.k.value=lerp(.8,.62,e);
    if(p.ring){const U1=p.ring.material.uniforms,on=b.down>0&&!gone;U1.k.value=damp(U1.k.value,on?1:0,8,dt);p.ring.visible=U1.k.value>.02;p.ring.position.set(x,.06,z);U1.fill.value=on?b.wake:1;}});
   // things come and go with the way
   {let n=cam.first?99:2;for(const q of things){const e=me.z-q.z,in_=arena||e>-14&&e<(low?105:150);if(in_&&!q.m&&n>0&&(arena||e<130)){q.m=q.f();if(!cam.first)n--;}if(q.m){q.m.visible=in_&&!q.out;if(in_)q.m.tick?.(W.t);if(track&&!q.fly&&(q.s?.breaks||q.s?.a)){const k0=q.sk||0;q.sk=e<-.8?min(1,k0+dt/.12):e>0?0:k0;if(q.sk!==k0)q.m.position.y=-5*q.sk*q.sk;}}}
    for(let i=flying.length;i--;){const f=flying[i],m=f.m;f.t+=dt;f.vy-=24*dt;m.position.x+=f.vx*dt;m.position.y+=f.vy*dt;m.position.z+=f.vz*dt;m.rotation.x+=f.s*dt;m.rotation.z+=f.s*.7*dt;if(f.t>1.3){m.visible=false;m.position.y=-99;const q=things.find(q=>q.m===m);if(q)q.out=true;flying.splice(i,1);}}}
   for(const b of bits)if(b.t<1.2){b.t+=dt;b.vy-=26*dt;const p=b.m.position;p.x+=b.vx*dt;p.y+=b.vy*dt;p.z+=b.vz*dt;b.m.rotation.x+=b.s*dt;b.m.rotation.z+=b.s*.6*dt;if(p.y<.2&&p.y>-2&&b.vy<0&&abs(p.x)<HALF){p.y=.2;b.vy*=-.4;b.vx*=.7;}if(b.t>=1.2)p.y=-99;}
   // the light round Ziki: a glow, and a ribbon that stays behind
   if(TR){hot=damp(hot,o.blaze?1:0,o.blaze?14:4,dt);const n=TR.geometry.instanceCount;let k=0;const L=tail[0];if(!L||hypot(L[0]-mx,L[2]-mz)>.42||cam.first){if(cam.first)tail.length=0;tail.unshift([mx,me.y+.75,mz]);if(tail.length>10)tail.pop();}
    if(flare){flare.t+=dt;const e=flare.t/.22;if(e>=1)flare=null;else{TR.A.setXYZW(k,flare.x,flare.y,flare.z,(1.5+3.5*e)*(1-e));TR.C.setXYZ(k++,1.5,1.3,.8);}}
    pool1.visible=hot>.02;if(hot>.02){pool1.position.set(mx,.07,mz+.2);pool1.scale.setScalar(7.5+(ctx.reduced?0:.5*sin(t*7)));pool1.material.uniforms.k.value=1.25*hot;for(let i=1;i<tail.length&&k<n;i++){const q=tail[i],c=RB[(i>>1)%4],e=1-i/tail.length;TR.A.setXYZW(k,q[0]+sin(i*.7+t*6)*.16*(.2+i*.05),q[1]-.25+sin(i*1.1)*.18,q[2]+.35,(.16+.40*e)*hot);TR.C.setXYZ(k++,c.r,c.g,c.b);}}
    for(;k<n;k++)TR.A.setW(k,0);TR.A.needsUpdate=TR.C.needsUpdate=true;ringT+=dt;const e=ringT/.7;shock.visible=e<1;if(e<1){shock.position.set(mx,.09,mz-4*e);shock.scale.setScalar(3+34*e);shock.material.uniforms.k.value=(1-e)*.95;}}
   // sparks near Ziki
   {const l=W.sparks,n=l.length;let k=0,i0=0;if(n>cap){while(i0<n-1&&l[i0].z>me.z+10)i0+=4;i0=max(0,i0-6);}const pull=o.magnet?1:0,cs=o.blaze?HOTC:SPC;for(let i=i0;i<n&&k<cap;i++){const c=l[i];let s=1,x=c.x,y=c.y,z=c.z;if(c.got){const a=W.t-c.got;if(a>.26)continue;const e=smooth(a/.26);x=lerp(x,mx,e);y=lerp(y,me.y+.7,e);z=lerp(z,mz,e);s=(1+a*3)*(1-a/.26);}else if(o.blaze)s=1.25;SP.A.setXYZW(k,x,y,z,s);col.set(cs[i%3]);SP.C.setXYZ(k,col.r,col.g,col.b);k++;}for(let i=k;i<cap;i++)SP.A.setW(i,0);SP.A.needsUpdate=SP.C.needsUpdate=true;void pull;}
   if(wave&&o.wave!=null){wave.position.z=damp(wave.position.z,o.wave+1.2,12,dt);if(cam.first)wave.position.z=o.wave+1.2;}
   camStep(dt,al,o,mx,mz);
   // the world is laid under the camera, then the camera is carried over
   U.uNear.value.z=o.orbit||o.front?0:1;if(track)U.uBend.value.set(sin(d*.0061)*.0009+sin(d*.0023+1)*.0006,-.00042+sin(d*.0047+2)*.00034).multiplyScalar((ctx.reduced?.4:1)*clamp(1-abs(cam.yaw+PI/2)*1.4));else U.uBend.value.set(0,0);
   const S=track?secs.find(s=>d>=s.d0&&d<s.d0+s.len)||secs[1]:secs[0];stage.follow(dt,{x:mx,z:mz,yaw:cam.yaw,sec:S,d:track?d:R0+30,v:hypot(me.vx,me.vz)});
   if(bm){bm.matrixAutoUpdate=false;bm.matrix.copy(root.matrixWorld);bm.matrixWorld.copy(root.matrixWorld);}
   const p=camera.position.set(cam.X,cam.Y,cam.Z).applyMatrix4(root.matrixWorld);foc.set(cam.lx,cam.ly,cam.lz).applyMatrix4(root.matrixWorld);camera.up.set(sin(cam.roll),cos(cam.roll),0);camera.lookAt(foc);
   for(const q of hs){const{h,m,o:g,sh}=q,Q=m.uniforms,big=h.big;const up=h.st==='wake'?clamp(1-h.t/1.3):1,hop=(h.target?.high>1&&hypot(h.target.x-h.x,h.target.z-h.z)<3?2.6:0)+(h.st==='lunge'?.4:0);q.y=damp(q.y,hop,10,dt);g.position.set(h.x,(big?2.6:1.6)*(up*.94+.06)-(1-up)*1.2+q.y,h.z);g.rotation.y=Math.atan2(cam.X-h.x,cam.Z-h.z);Q.st.value=damp(Q.st.value,h.st==='ready'||h.st==='lunge'?1:0,14,dt);Q.open.value=damp(Q.open.value,h.st==='tired'?.35:h.st==='wake'?up:1,8,dt);Q.k.value=damp(Q.k.value,clamp(up*1.4)*(o.blaze?.5:1)*clamp((hypot(cam.X-h.x,cam.Z-h.z)-1.2)/2,.2),9,dt);const f=h.target||me,dx=f.x-h.x,dz=f.z-h.z,l=hypot(dx,dz)||1,rx=cos(g.rotation.y),rz=-sin(g.rotation.y);Q.gaze.value.set((dx*rx+dz*rz)/l,-.3);sh.position.set(h.x,.03,h.z);sh.material.uniforms.k.value=up;}
   for(const g of glow){const on=g.l.on>0,r=g.l.rest>0;g.m.uniforms.uTint.value.setScalar(on?1.5+.1*sin(t*3):r?.22:.8+.1*sin(t*3));const u=g.c.material.uniforms;u.k.value=damp(u.k.value,on?.95:0,7,dt);g.c.visible=u.k.value>.02;u.fill.value=on?g.l.on/5:1;}
   if(wave){const Q=wave.material.uniforms;Q.near.value=cam.Z>wave.position.z-.4?1:0;Q.me.value.set(mx,me.y);Q.ox.value=mx;}
   stage.look();cam.first=false;gfx.setFocus(foc.set(0,me.y,0));void p;
  },
  dispose(){for(const p of people)p.z.dispose();root.remove(group);for(const o of own)o.dispose?.();if(bm){bm.matrixAutoUpdate=true;bm.matrix.identity();bm.matrixWorld.identity();}camera.up.set(0,1,0);U.uBend.value.set(0,0);U.uNear.value.z=0;gfx.setGrey(0,.2);}};
 function camStep(dt,al,o,x,z){const b=o.me,y=lerp(b.py,b.y,al),sp=hypot(b.vx,b.vz),port=ctx.ui.portrait;if(cam.free>0)cam.free-=dt;
  // it turns back by itself: to the way ahead in the run, to where Ziki runs in the garden
  if(cam.free<=0){let want=null,k=2.4;if(o.ahead!=null){want=o.ahead;k=o.orbit?1.6:2.2;}else if(sp>3&&b.down<=0){want=Math.atan2(b.vz,b.vx);const d=abs(Math.atan2(sin(want-cam.yaw),cos(want-cam.yaw)));k=d>2.2?0:1.15*sin(min(d,PI/2)+.25);}if(want!=null)cam.yaw+=Math.atan2(sin(want-cam.yaw),cos(want-cam.yaw))*(1-Math.exp(-k*dt));cam.pitch=damp(cam.pitch,o.pitch??.34,1.4,dt);}
  const fast=clamp((sp-9)/14),D=(o.dist||5.6)*(port?1.12:1)-(track&&!o.orbit?fast*1.1:0),c=cos(cam.pitch);const ty=b.on||y<cam.ty-1.4||y>cam.ty+1.6?y+1.2:cam.first?y+1.2:lerp(cam.ty,y+1.2,.35);
  const lag=track&&!o.orbit?.74:1;if(cam.first){cam.tx=x*lag;cam.ty=y+1.2;cam.tz=z;}else{cam.tx=damp(cam.tx,x*lag,track?11:22,dt);cam.tz=damp(cam.tz,z,track?60:26,dt);cam.ty=damp(cam.ty,ty,y<cam.ty-1.7?12:7,dt);}
  {const q=o.toward,m=arena&&q?min(4.2,hypot(q.x,q.z)*.42)*q.k/(hypot(q.x,q.z)||1):0;cam.ox=damp(cam.ox||0,m?q.x*m:0,2.2,dt);cam.oz=damp(cam.oz||0,m?q.z*m:0,2.2,dt);}
  let d=D;const cx=-cos(cam.yaw)*c,cz=-sin(cam.yaw)*c,cy=sin(cam.pitch);
  // over the walls, not in front of them: it stays far enough back to show who comes from behind. Where a wall would hide Ziki it rises a little
  let up=0;if(arena&&!o.orbit){for(let i=1;i<=10;i++){const q=D*c*i/10,X=cam.tx-cos(cam.yaw)*q,Zz=cam.tz-sin(cam.yaw)*q;if(abs(X)>R0+3.4||abs(Zz)>R0+3.4){d=max(D*.62,D*(i-1)/10);break;}const lim=abs(X)>R0+.4||abs(Zz)>R0+.4?2.1:2.45;let hit=lim<2.2;if(!hit)for(const s of W.near(Zz))if(s.hh>1.2&&s.kind!=='lamp'&&s.kind!=='rail'&&W.over(s,X,Zz,.3)){hit=true;break;}if(hit){const need=.7+(lim-.7)/max(q,1.1)*(D*c)-cam.ty;up=max(up,min(need-cy*D,D*.42));}}}
  else if(arena)for(let i=1;i<=12;i++){const q=D*i/12,X=cam.tx+cx*q,Yy=cam.ty+cy*q,Zz=cam.tz+cz*q;let hit=abs(X)>R0+.4||abs(Zz)>R0+.4;if(!hit)for(const s of W.near(Zz))if(s.hh>1.2&&s.kind!=='lamp'&&s.kind!=='rail'&&W.over(s,X,Zz,.3)&&Yy<s.y+s.hh+.3&&Yy>s.y-s.hh){hit=true;break;}if(hit){d=max(1.8,D*(i-1)/12);break;}}
  cam.dist=cam.first?d:damp(cam.dist,d,d<cam.dist?18:4,dt);const h=min(dt,.034);cam.dv+=(-cam.dip*210-cam.dv*17)*h;cam.dip+=cam.dv*h;
  cam.up=cam.first?up:damp(cam.up||0,up,up>(cam.up||0)?9:2.5,dt);cam.X=cam.tx+cam.ox+cx*cam.dist;cam.Z=cam.tz+cam.oz+cz*cam.dist;cam.Y=cam.ty+cy*cam.dist+(D-cam.dist)*(arena?.5:.16)+cam.up+(ctx.reduced?0:cam.dip+(b.on&&track?-abs(sin(z*.92))*(.03+fast*.05):0)+sin(ctx.time*83)*(fast*fast*.012+cam.kick*.014));const f=(o.lead??1.2)*clamp(cam.dist/D*1.5-.3),low1=arena?1-cam.dist/D:0;cam.lx=cam.tx+cam.ox+cos(cam.yaw)*f;cam.ly=cam.ty+.25-low1*.5;cam.lz=cam.tz+cam.oz+sin(cam.yaw)*f;
  cam.roll=damp(cam.roll,ctx.reduced||arena?0:clamp(-b.vx*.012,-.12,.12),7,dt);
  const fov=(port?72:60)+(ctx.reduced?0:fast*17+cam.kick*8+(o.blaze?9:0));cam.kick=damp(cam.kick,0,3.6,dt);cam.fov=cam.first?fov:damp(cam.fov,fov,5,dt);if(abs(camera.fov-cam.fov)>.02||camera.far!==420){camera.far=420;camera.fov=cam.fov;camera.updateProjectionMatrix();}}
 return View;}
