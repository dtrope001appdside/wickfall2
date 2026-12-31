// The picture of the running games, seen from behind Ziki. It only reads the rules; nothing here changes how a run goes.
// Colour language: cream plates are safe, coral and cream stripes mean "under", yellow stripes mean "over", pink throws you up, a cracked plate will fall.
import * as THREE from 'three';
import {mat,raw,keepMask,U} from '../gfx/shade.js';
import {Geo,C,mix,mul,sat,noise} from '../gfx/geo.js';
import * as part from '../gfx/parts.js';
import {createZiki} from '../actors/ziki.js';
import {shader,keepMark} from '../wild/paint.js';
import {COLOURS,PALE} from '../core/colours.js';
import {clamp,damp,lerp,smooth,rng} from '../core/util.js';
import {armAt,ballAt,K} from './sim.js';
const {sin,cos,PI,hypot,abs,max,min}=Math,TAU=PI*2;
export const LOOKS={
 isle:{top:'#8fd05a',top2:'#5fae4a',rim:'#d9f08a',side:'#b07a4c',low:'#5c3b34',road:'#e2d8c0',road2:'#c9b998',grass:'#86b45e',grass2:'#6a9c56',edge:'#7cc04f',leaf:['#4fbf5a','#8fd44a','#2fa67a','#ffcf5a'],wood:{},far:'#9ad6c8'},
 lamp:{top:'#b98ae0',top2:'#8a5fc4',rim:'#ffd7f0',side:'#7a4f8c',low:'#3a2450',road:'#d8c2e4',road2:'#b8a0cc',grass:'#a08ac8',grass2:'#8672b4',edge:'#ff9f6a',leaf:['#7a5fd0','#c46ac8','#4f7ad8','#ff9a7a'],wood:{d:'#2a1c3c',m:'#5a3f6c',l:'#c88a9a',moss:'#8a5fc4'},far:'#c49ad8'},
 root:{top:'#3fb8a8',top2:'#2a8a98',rim:'#b8fff0',side:'#4a4a8c',low:'#22204c',road:'#8fc4c4',road2:'#6a9cae',grass:'#5a9c9a',grass2:'#4a7f94',edge:'#ff7fa8',leaf:['#2fae9a','#4f7ae0','#8a5ce0','#ff7fa8'],wood:{d:'#14122c',m:'#3a3468',l:'#6a86c8',moss:'#2fae9a'},far:'#6ab8d8'}};
const TINT={cp:['#fff1c8','#ffe09a','#ffffff','#d9a35a','#7a4f34'],end:['#ffe38a','#ffc64a','#ffffff','#d98a3a','#7a4224'],pad:['#ff7fb6','#ff5f9e','#ffe0f0','#b83f7a','#5c2450'],crumb:['#f0b27a','#d98a52','#ffe2b8','#9a5a3a','#5a3024'],move:['#8f9aff','#6a78f0','#e0e4ff','#4a4ab0','#2a2868'],blink0:['#5fd0ff','#3aa8f0','#e0f8ff','#2f6ab8','#1c3a70'],blink1:['#ffb84a','#f0953a','#fff0c8','#b8642f','#6a321c'],strip:['#7ff0e0','#3fd0d8','#ffffff','#2a8a98','#1c4a5c'],log:['#ffd24a','#e0a02f','#fff2b8','#9a6424','#5a3818'],rail:['#ff7a5c','#e8573f','#ffe0d0','#a83a2c','#5c1f1c'],wall:null,post:['#fff1c8','#ffd98a','#ffffff','#c98a4a','#7a4f34'],stone:null};
// a plate or a block with a soft edge. Perimeter ring by ring: flat top, bright rim, a lip of moss, the side, and (for a plate in the air) a hanging root of rock
function block(G,s,p,o={}){if(o.stripe){const w=s.r?0:s.hw>s.hd,L=w?s.hw:s.hd,n=max(3,Math.round(L*2/.62)|1),h=L/n;for(let i=0;i<n;i++){const c=-L+h*(2*i+1),q=i&1?['#fff3d8','#ffe9c0','#ffffff','#e8d2a8','#b89a78']:p;block(G,{...s,x:s.x+(w?c:0),z:s.z+(w?0:c),hw:w?h:s.hw,hd:w?s.hd:h},q,{...o,stripe:false,tight:true});}return;}
 const X=s.x-(o.ox||0),Y=s.y-(o.oy||0),Z=s.z-(o.oz||0),hh=s.hh,cs=p.map(C),P=[];
 if(s.r){const n=max(14,Math.round(s.r*7));for(let i=0;i<n;i++){const a=i/n*TAU;P.push([cos(a)*s.r,sin(a)*s.r,cos(a),sin(a)]);}}
 else{const R=min(s.hw,s.hd,.42)*.8,ex=(a,b,n)=>{for(let i=0;i<n;i++){const t=i/n;P.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t),a[2],a[3]]);}},w=s.hw,d=s.hd,cx=[[w-R,d-R,0],[-w+R,d-R,1],[-w+R,-d+R,2],[w-R,-d+R,3]];
  for(let k=0;k<4;k++){const[x,z,q]=cx[k],m=3;for(let i=0;i<=m;i++){const a=(q+i/m)*PI/2;P.push([x+cos(a)*R,z+sin(a)*R,cos(a),sin(a)]);}const[x2,z2,q2]=cx[(k+1)%4],a0=(q+1)*PI/2,n=max(1,Math.round(hypot(x2-x,z2-z)/3));if(n>1)ex([x+cos(a0)*R,z+sin(a0)*R,cos(a0),sin(a0)],[x2+cos(a0)*R,z2+sin(a0)*R],n);}}
 const n=P.length,tall=hh*2,lip=min(.26,tall*.4),drop=o.drop||0,b=min(.09,hh*.5),I=min(.2,(s.r||min(s.hw,s.hd))*.3);
 const rings=[[-I,hh,.06,1,0],[-b*.3,hh,.35,1,2],[0,hh-b,1,.35,2],[.02,hh-lip,1,0,1],[-.05,hh-lip-.02,1,-.1,3],[-.06,-hh,1,-.2,3]];if(drop)rings.push([-.35*(s.r||min(s.hw,s.hd)),-hh-drop*.45,1,-.5,4],[-.8*(s.r||min(s.hw,s.hd)),-hh-drop,.4,-1,4]);
 const E=o.glow?2:0,row=rings.map(([off,y,nr,ny,ci],k)=>P.map(([x,z,nx,nz],i)=>{const w=k>4&&drop?(noise(X+x*1.3+k,Z+z*1.3,k)-.5)*.5:0,q=noise((X+x)*.6,(Z+z)*.6,3);let c=cs[ci];if(ci===0)c=mix(cs[0],cs[1],q);return G.v(X+x+nx*(off+w),Y+y+(k>5?w:0),Z+z+nz*(off+w),nx*nr,ny,nz*nr,c,E+(X+x)*.32,(Z+z)*.32,0);}));
 for(let k=0;k<row.length-1;k++)for(let i=0;i<n;i++){const j=(i+1)%n;G.q(row[k][i],row[k][j],row[k+1][j],row[k+1][i]);}
 // the top: rows across, so that a wide floor has its two tones and not one flat fan
 const nx=s.r?1:max(1,Math.round(s.hw/2.2)),nz=s.r?1:max(1,Math.round(s.hd/2.2));if(s.r||nx*nz<2){const m=G.v(X,Y+hh,Z,0,1,0,mix(cs[0],cs[1],.25),E+X*.32,Z*.32);for(let i=0;i<n;i++)G.t(m,row[0][(i+1)%n],row[0][i]);}
 else{const W=s.hw-I+.02,D=s.hd-I-.02,V=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=(i/nx*2-1)*W,z=(j/nz*2-1)*D,q=noise((X+x)*.21,(Z+z)*.21,7);V.push(G.v(X+x,Y+hh+.004,Z+z,0,1,0,mix(cs[0],cs[1],sat(q*1.5-.25)),E+(X+x)*.32,(Z+z)*.32));}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;G.q(V[a],V[a+nx+1],V[a+nx+2],V[a+1]);}}}
// sparks, flowers and the ghost: soft lights that always face the player and keep their colour
const lights=(n,size)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4),c=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('a',a);g.setAttribute('k',c);g.instanceCount=n;
 const m=keepMask(raw(`attribute vec4 a;attribute vec3 k;uniform float uT;varying vec2 v;varying vec3 c;void main(){v=position.xy;c=k;vec3 p=a.xyz;p.y+=sin(uT*2.6+a.x*1.7+a.z)*.09;vec4 m=viewMatrix*vec4(p,1.);m.xy+=position.xy*a.w*${size.toFixed(2)};m.z+=.1;gl_Position=projectionMatrix*m;if(a.w<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
 `varying vec2 v;varying vec3 c;uniform float uT;void main(){float r=length(v);vec2 q=abs(v);float s=smoothstep(.36,.30,pow(pow(q.x,.72)+pow(q.y,.72),1.39)*.62);float h=pow(max(0.,1.-r),2.2)*.55;float a=max(s,h);if(a<.01)discard;vec3 o=mix(c,vec3(1.,.99,.9),s*smoothstep(.5,.0,r)*.9);gl_FragColor=vec4(o*(1.+s*.35),a);}`,{},{side:THREE.DoubleSide,depthWrite:false}),true);
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.layers.set(1);o.renderOrder=12;return Object.assign(o,{A:a,C:c});};
const SHADOW=`uniform float st,open,big,k,seed;uniform vec2 gaze;float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
void main(){vec2 p=(u-vec2(.5,.36))*4.6;float n=fb(p*.9+vec2(seed,-t*1.5)),n2=fb(p*2.1+vec2(-t*.6,seed-t*2.3));float rise=st;p.y/=1.+rise*.22;p.x*=1.+rise*.08;
 float d=length((p-vec2(0.,.25))*vec2(1.,.86))-1.02;float body=sg(p,vec2(0.,-.2),vec2(0.,-1.4))-.78+.16*sin(p.x*7.+t*5.+seed);d=min(d,body);
 for(int i=-1;i<2;i++){float f=float(i);d=min(d,sg(p,vec2(f*.42,.95),vec2(f*(.62+.12*sin(t*3.+f)),1.62+rise*.35+.12*sin(t*4.+f*2.+seed)))-.13);}
 // arms go up before a jump
 float ax=abs(p.x);d=min(d,sg(vec2(ax,p.y),vec2(.8,-.1),vec2(1.25+.2*rise,-.35+1.45*rise))-.17);
 d+=(n-.5)*.62+(n2-.5)*.22;float a=smoothstep(.10,-.16,d);a*=smoothstep(-1.75,-1.2,p.y);if(a<.01)discard;
 vec3 c=mix(vec3(.10,.07,.22),vec3(.012,.008,.04),smoothstep(0.,-.55,d));c+=vec3(.42,.34,.95)*smoothstep(-.16,.03,d)*.5;c+=vec3(.12,.08,.32)*n2*n2;
 vec2 e=vec2(ax,p.y)-vec2(.43,.34)-gaze*vec2(.12,.1);e.x=ax-.43;float R=.27+.07*rise;float lid=mix(.95,-.15,open);float el=length(vec2(e.x,e.y))-R;float o=smoothstep(.04,-.04,el)*smoothstep(-.05,.05,mix(R*1.2,.02,1.-open)-e.y+(rise*.0-.25*rise)*(e.x));
 vec3 ec=mix(vec3(.93,.96,1.),vec3(1.,.58,.2),rise);c+=ec*exp(-max(el,0.)*5.)*.55*open;float pu=length(e-gaze*vec2(.1,.07))-.115;c=mix(c,mix(ec*1.15,vec3(.09,.07,.18),smoothstep(.03,-.03,pu)),o);
 gl_FragColor=vec4(c,a*k);}`;
const WAVE=`uniform float near;uniform vec2 me;void main(){float x=wp.x,y=wp.y;float n=fb(vec2(x*.12+t*.08,y*.16-t*.5))*1.1+fb(vec2(x*.4-t*.3,y*.5-t*1.1))*.4;float h=9.5+2.5*sin(x*.21+t*.9)+n*3.6;float a=smoothstep(h,h-3.2,y)*smoothstep(-13.,-7.,y);a*=mix(1.,smoothstep(1.3,3.1,length(vec2((x-me.x)*.75,(y-me.y-1.1)*1.1))+n*.9)*.92,near);if(a<.01)discard;float w=fb(vec2(x*.3,y*.34-t*.9));vec3 c=mix(vec3(.10,.09,.20),vec3(.46,.46,.66),w*w*1.7);c+=vec3(.78,.8,1.)*smoothstep(1.7,0.,abs(y-h+1.7))*.42;
 for(int i=0;i<4;i++){vec2 e=vec2(-9.+6.*float(i)+sin(t*.7+float(i)*2.)*.8,4.4+1.5*sin(float(i)*2.4+t*.5));vec2 q=vec2(abs(x-e.x)-.85,y-e.y);float r=length(q)-.5;c+=vec3(1.,.7,.42)*exp(-max(r,0.)*1.7)*.45;c=mix(c,mix(vec3(1.,.93,.78),vec3(.1,.07,.18),smoothstep(.05,-.05,length(q-vec2(0.,-.06))-.2)),smoothstep(.05,-.05,r));}
 gl_FragColor=vec4(c,a*.97);}`;
const DISC=`uniform vec3 c;uniform float k,fill;void main(){vec2 p=(u-.5)*2.;float r=length(p);if(r>1.)discard;float a=fill<0.?smoothstep(1.,.25,r)*.6:0.;if(fill>=0.){float an=atan(p.x,p.y)/6.2832+.5;a=smoothstep(.04,.0,abs(r-.86)-.07)*(an<fill?1.:.28)+smoothstep(.8,.0,r)*.16;}gl_FragColor=vec4(c,a*k);}`;

export function createView(ctx,{W,look='isle',kind='course',length=60,seed=1,hue='green',folk=null,hunters=null,lamps=null,lands=null}){
 const gfx=ctx.gfx,{scene,camera}=gfx,root=new THREE.Group(),own=[],mats=[],low=gfx.quality==='low';scene.add(root);const keep=o=>{own.push(o);return o;};const Lk=LOOKS[look];
 const lookAt=z=>lands?LOOKS[lands[clamp(Math.floor(-z/lands.len),0,lands.length-1)].look]:Lk;
 const pal=s=>{const L=lookAt(s.z),k=s.kind==='blink'?'blink'+s.beat:s.kind,p=TINT[k];if(p)return p;if(s.kind==='ground')return[L.grass,L.grass2,L.rim,L.edge,L.low];if(s.kind==='road')return[L.road,L.road2,L.rim,L.edge,L.low];if(s.kind==='wall'||s.kind==='hedge')return[L.rim,L.top,L.rim,L.side,L.low];return[L.top,L.top2,L.rim,L.side,L.low];};
 const M0=keep(mat({shade:1,TRUE:1})),M1=keep(mat({shade:1,TRUE:1})),still=new Geo(),sign=new Geo(),movers=[],slices=[];
 const solidMesh=(geo,m,layer=0)=>{const o=new THREE.Mesh(keep(geo),m);o.receiveShadow=true;o.castShadow=true;o.layers.set(layer);root.add(o);return o;};
 const TRUEK={pad:1,strip:1,log:1,rail:1,cp:1,end:1,crumb:1,blink:1};
 for(const s of W.solids){if(s.kind==='trunk'){const p=W.solids.indexOf(s);still.tube([new THREE.Vector3(s.x,s.y-s.hh-18,s.z),new THREE.Vector3(s.x+.3,s.y,s.z),new THREE.Vector3(s.x,s.y+s.hh+14,s.z)],(t,a)=>s.r*(1.25-.3*t)*(1+.05*sin(a*5+t*9)),{rad:12,seg:14,c:(t,a,ny,P)=>mix(C(Lk.low),C(Lk.side),.4+.5*noise(a*2,t*22,p))});continue;}
  if(s.kind==='tree'){still.tube([new THREE.Vector3(s.x,0,s.z),new THREE.Vector3(s.x+.1,5.2,s.z)],t=>s.r*(.75-.25*t),{rad:8,seg:3,c:()=>mix(C(Lk.low),C(Lk.side),.7)});continue;}
  if(s.kind==='lamp'){still.tube([new THREE.Vector3(s.x,0,s.z),new THREE.Vector3(s.x,2.5,s.z)],t=>.3-.12*t,{rad:8,seg:3,c:()=>mix(C(Lk.low),C(Lk.side),.7)});continue;}
  const air=(s.kind!=='ground'&&s.kind!=='rail'&&s.kind!=='log'&&s.kind!=='wall'&&s.kind!=='hedge'&&s.kind!=='post'&&s.kind!=='strip'&&!s.soft),dr=air?(s.kind==='road'?2.2:s.kind==='rail'?0:min(1.9,.7+min(s.hw||s.r,s.hd||s.r)*.6)):0;
  const o={drop:dr,stripe:s.kind==='rail'||s.kind==='log'};
  if(s.move||s.drop||s.beat!=null){const G=new Geo();block(G,{...s,x:0,y:0,z:0},pal(s),o);const m=solidMesh(G.build(),TRUEK[s.kind]?M1:M0,TRUEK[s.kind]?1:0);movers.push({s,m});}
  else block(TRUEK[s.kind]?sign:still,s,pal(s),o);
  if(s.kind==='rail'){const L=lookAt(s.z),w=s.hw>s.hd;for(const e of[-1,1])block(still,{x:s.x+(w?e*(s.hw+.16):0),y:s.y-.45,z:s.z+(w?0:e*(s.hd+.16)),hw:.2,hh:s.hh+.5,hd:.2},[L.side,L.low,L.rim,L.side,L.low]);}
  if(s.pad){const h=s.y+s.hh;for(let i=0;i<3;i++){const R=(s.r||s.hw)*(.78-.24*i),n=22;for(let j=0;j<n;j++){const a=j/n*TAU,b=(j+1)/n*TAU,q=(A,r)=>sign.v(s.x+cos(A)*r,h+.03+i*.05,s.z+sin(A)*r,0,1,0,C(i%2?'#ff9fd0':'#fff6fb'),2.5,.5);sign.q(q(a,R*.72),q(b,R*.72),q(b,R),q(a,R));}}}
  if(s.boost){for(let i=0;i<4;i++){const z=s.z+s.hd-.7-i*1.3,h=s.y+s.hh+.03,v=(x,Z)=>sign.v(s.x+x,h,Z,0,1,0,C('#fffbe0'),2.5,.5),w=s.hw*.75;const a=v(-w,z),b=v(0,z-.65),c=v(w,z),d=v(w,z-.35),e=v(0,z-1),f=v(-w,z-.35);sign.q(a,b,e,f);sign.q(b,c,d,e);}}}
 if(still.p.length)solidMesh(still.build(),M0);if(sign.p.length)solidMesh(sign.build(),M1,1);
 // the lights over the plates where Ziki starts again, and the gate at the end
 const cps=W.solids.filter(s=>s.cp!=null||s.cpad&&s.end).map(s=>{const G=new Geo(),e=!!s.end,w=(s.hw||2)*(e&&s.cpad?.75:.86),h=e?5.4:4.7;G.tube([new THREE.Vector3(-w,0,0),new THREE.Vector3(-w*.94,h*.62,0),new THREE.Vector3(0,h,0),new THREE.Vector3(w*.94,h*.62,0),new THREE.Vector3(w,0,0)],()=>e?.17:.09,{rad:7,seg:22,c:t=>C(e?['#ff7a5c','#ffd23f','#5fd07a','#4f9dff','#b07aff'][Math.floor(t*4.99)]:'#fff1c8'),uv:[0,0]});const u=G.u;for(let i=0;i<u.length;i+=2)u[i]=2.5;const m=keep(mat({TRUE:1})),o=new THREE.Mesh(keep(G.build()),m);o.position.set(s.x,s.y+s.hh,s.z-(s.hd||s.r)*.3);o.layers.set(1);root.add(o);return{s,o,m,on:e?1:0};});
 // turning arms and swinging balls
 const arms=W.arms.map(a=>{const G=new Geo();G.tube([new THREE.Vector3(a.both?-a.len:0,0,0),new THREE.Vector3(a.len,0,0)],()=>a.w,{rad:9,seg:18,c:t=>C(((t*(a.both?18:9))|0)&1?'#fff3d8':'#ff7a5c')});G.lump({r:[.5,.5,.5],d:1,amp:.05,c:()=>C('#e8573f')});const o=solidMesh(G.build(),M1,1);o.position.set(a.x,a.y,a.z);return{a,o};});
 let ballG=null;const balls=W.balls.map(b=>{ballG||=keep((()=>{const G=new Geo();G.lump({r:[1,1,1],d:2,amp:.05,c:(k,ny)=>C(abs(ny)<.22?'#fff3d8':'#ff7a5c')});return G.build();})());const o=new THREE.Mesh(ballG,M1);o.scale.setScalar(b.r);o.castShadow=true;o.layers.set(1);root.add(o);const G=new Geo();G.tube([new THREE.Vector3(0,0,0),new THREE.Vector3(0,-b.len,0)],()=>.06,{rad:4,seg:1,c:()=>C('#7a4f34')});const p=solidMesh(G.build(),M0);p.position.set(b.x,b.y,b.z);const F=new Geo();for(const e of[-1,1])F.tube([new THREE.Vector3(e*3.3,-b.len-1.6,0),new THREE.Vector3(e*2.7,.1,0)],()=>.13,{rad:6,seg:2,c:()=>C('#8a5a3c')});F.tube([new THREE.Vector3(-2.9,.05,0),new THREE.Vector3(2.9,.05,0)],()=>.13,{rad:6,seg:2,c:()=>C('#8a5a3c')});const f=solidMesh(F.build(),M0);f.position.set(b.x,b.y,b.z);return{b,o,p};});
 // what stands around: trunks from the deep, crowns, clouds
 scenery();
 function scenery(){const r=rng(seed*77+5),X=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),sc=new THREE.Vector3(),c=new THREE.Color();
  const many=(geo,mo,n,put)=>{if(!n)return;const m=keep(mat(mo)),L=new Map();for(let i=0;i<n;i++){const o=put(i);if(!o)continue;const sl=long?Math.floor(-o.z/60):0;let l=L.get(sl);if(!l)L.set(sl,l=[]);l.push(o);}for(const[sl,l]of L){const im=new THREE.InstancedMesh(geo,m,l.length);let k=0;for(const o of l){e.set(o.rx||0,o.ry??r()*TAU,o.rz||0);X.compose(v.set(o.x,o.y,o.z),q.setFromEuler(e),sc.set(o.s*(o.w||1),o.s*(o.h||1),o.s*(o.w||1)));im.setMatrixAt(k,X);im.setColorAt(k,c.set(o.c||'#ffffff'));k++;}im.frustumCulled=false;im.receiveShadow=!!mo.shade;root.add(im);own.push(im);if(long)slices.push([im,-sl*60-30]);}};
  const long=kind!=='arena',len=length+70,at=(i,n,near,far)=>{if(long){const z=18-len*(i+r()*.8)/n,s=i%2?1:-1;return{x:s*lerp(near,far,r()*r()),z,L:lookAt(z)};}const a=(i+r()*.6)/n*TAU,R=lerp(near,far,r());return{x:cos(a)*R,z:sin(a)*R,L:Lk};};
  const y0=z=>{let y=0,b=1e9;if(kind==='course')for(const s of W.solids){const d=abs(s.z-z);if(d<b){b=d;y=s.y;}}return y;};
  const N=long?Math.round(len/(low?9:6.5)):low?16:26,near=kind==='track'?12:kind==='arena'?R_OUT+5:10,far=near+(long?26:20);const T=[];for(let i=0;i<N;i++){const p=at(i,N,near,far);T.push({...p,y:y0(p.z)-6+r()*4,s:.7+r()*.55,k:r()});}
  const by=l=>T.filter(t=>t.L===l);for(const l of Object.values(LOOKS)){const t=by(l);many(part.trunk(low?1:0,l.wood),{BARK:1,PIX:1},t.length,i=>({...t[i],y:t[i].y+2,s:t[i].s}));}
  many(part.puff(low?26:50,.6,'r'),{LEAF:1,SWAY:1},T.length*3,i=>{const t=T[(i/3)|0],a=r()*TAU;return{x:t.x+cos(a)*3.4,y:t.y+7+r()*9,z:t.z+sin(a)*3.4,s:2.6+r()*2.4,c:t.L.leaf[Math.floor(r()*3.2)]};});
  many(part.cloud(),{},long?Math.round(len/11):14,i=>{const p=at(i,long?Math.round(len/11):14,4,34);return{...p,y:y0(p.z)-9-r()*5,s:3+r()*3.5,ry:0,c:p.L.far};});
  if(kind==='arena'){const F=W.solids.filter(s=>s.kind==='tree');many(part.puff(low?40:70,.5,'t'),{LEAF:1,SWAY:1,shade:1},F.length*2,i=>{const s=F[i>>1];return{x:s.x+(i%2?.6:-.3),y:5.5+(i%2)*1.0,z:s.z+(i%2?-.4:.3),s:1.9-(i%2)*.4,c:Lk.leaf[(i>>1)%4]};});
   many(part.fern(low?5:8,'g'),{LEAF:1,SWAY:1},low?50:110,()=>{const x=(r()-.5)*46,z=(r()-.5)*46;for(const s of W.solids)if(s.kind!=='ground'&&W.over(s,x,z,.8))return null;return{x,y:0,z,s:.42+r()*.4,c:Lk.leaf[Math.floor(r()*4)]};});
   many(part.puff(low?26:44,.6,'h'),{LEAF:1,SWAY:1},low?60:96,i=>{const a=(i%4)*PI/2,t=((i>>2)/(low?15:24)*2-1)*25.5;return{x:cos(a)*25.8-sin(a)*t,z:sin(a)*25.8+cos(a)*t,y:4.2+r()*.9,s:1.7+r()*.9,c:Lk.leaf[Math.floor(r()*3)]};});}
  if(kind==='track'){const n=low?90:170;many(part.fern(low?5:8,'g'),{LEAF:1,SWAY:1},n,i=>{const z=8-length*(i+r())/n,s=i%2?1:-1;if(W.under(s*4.9,.2,z)<-1)return null;return{x:s*(4.95+r()*.2),y:0,z,s:.45+r()*.4,c:lookAt(z).leaf[Math.floor(r()*4)]};});}
  if(kind==='course'){const P=W.solids.filter(s=>['cp','deck'].includes(s.kind)||s.kind===undefined&&s.hw);many(part.fern(low?5:8,'g'),{LEAF:1,SWAY:1},P.length*2,i=>{const s=P[i>>1],e=i%2?1:-1;return{x:s.x+e*(s.hw-.18),y:s.y+s.hh-.02,z:s.z+(r()-.5)*s.hd*1.5,s:.28+r()*.25,c:Lk.leaf[Math.floor(r()*4)]};});}}
 // lights
 const SZ=kind==='arena'?.72:.55,cap=kind==='arena'?80:min(260,W.sparks.length),SP=lights(cap,SZ);root.add(SP);own.push(SP.geometry,SP.material);const FL=lights(max(1,W.blooms.length)+1,1.5);root.add(FL);own.push(FL.geometry,FL.material);
 const col=new THREE.Color(),setL=(o,i,x,y,z,s,hex)=>{o.A.setXYZW(i,x,y,z,s);if(hex){col.set(hex);o.C.setXYZ(i,col.r,col.g,col.b);}};const SPC=['#ffd84a','#ffe88a','#ffc24a'];
 const flat=(fs,un,size)=>{const m=shader(fs,un);keepMark(m,true);const g=new THREE.PlaneGeometry(1,1);g.rotateX(-PI/2);own.push(m,g);mats.push(m);const o=new THREE.Mesh(g,m);o.scale.setScalar(size);o.layers.set(1);o.renderOrder=5;o.frustumCulled=false;root.add(o);return o;};
 // Ziki, and the friends in their own colours
 const HUES=[hue,...['pink','blue','yellow','violet','coral','green'].filter(h=>h!==hue)],people=(folk||[null]).map((b,i)=>{const z=createZiki(ctx,{style:'wild',plain:i>0});z.root.scale.setScalar(1.12);z.setSkin(COLOURS[HUES[i]],0);z.rim?.(.011,'#'+new THREE.Color(COLOURS[HUES[i]]).multiplyScalar(.16).getHexString());root.add(z.root);const sh=flat(DISC,{c:{value:new THREE.Color('#0a1626')},k:{value:.85},fill:{value:-1}},1.5),ring=folk?flat(DISC,{c:{value:new THREE.Color('#fff1c8')},k:{value:0},fill:{value:0}},3.9):null;return{z,b,sh,ring,yaw:-PI/2,grey:false,pose:'',lt:0,hex:COLOURS[HUES[i]],tv:new THREE.Vector3()};});
 const Z=people[0].z;
 const hq=keep(new THREE.PlaneGeometry(1,1)),hs=(hunters||[]).map((h,i)=>{const m=shader(SHADOW,{st:{value:0},open:{value:0},big:{value:0},k:{value:1},seed:{value:i*7.3},gaze:{value:new THREE.Vector2()}});keepMark(m,true);m.blendSrcAlpha=THREE.OneFactor;keep(m);mats.push(m);const o=new THREE.Mesh(hq,m);o.layers.set(1);o.renderOrder=9;o.frustumCulled=false;o.scale.setScalar(h.big?6.6:3.9);root.add(o);const sh=flat(DISC,{c:{value:new THREE.Color('#0a0820')},k:{value:1},fill:{value:-1}},h.big?4.6:2.7);return{h,m,o,sh,y:0};});
 const glow=(lamps||[]).map(l=>{const G=new Geo();G.lump({r:[.62,.72,.62],d:2,amp:.03,c:()=>C('#fff1c8')});for(let i=0;i<G.u.length;i+=2)G.u[i]=2.5;const m=keep(mat({TRUE:1})),o=new THREE.Mesh(keep(G.build()),m);o.position.set(l.x,3.05,l.z);o.layers.set(1);root.add(o);const c=flat(DISC,{c:{value:new THREE.Color('#ffe49a')},k:{value:0},fill:{value:1}},12);c.position.set(l.x,.05,l.z);return{l,m,c};});
 let wave=null;if(kind==='track'){const m=shader(WAVE,{near:{value:0},me:{value:new THREE.Vector2()}});m.side=THREE.DoubleSide;keep(m);mats.push(m);wave=new THREE.Mesh(keep(new THREE.PlaneGeometry(90,30)),m);wave.position.set(0,4,30);wave.frustumCulled=false;wave.renderOrder=8;root.add(wave);}
 // ---- camera
 const cam={yaw:-PI/2,pitch:.32,dist:5.6,x:0,y:2,z:6,tx:0,ty:1,tz:0,free:0,fov:60,first:true,kick:0};camera.near=.1;
 const V={root,Z,people,cam,hs,world:W,ghost:null,
  drag(dx,dy){cam.yaw+=dx*.0052;cam.pitch=clamp(cam.pitch+dy*.0035,-.05,1.05);cam.free=1.4;},
  // the way "up" on the stick points, in the world
  dir(x,y,o){const c=cos(cam.yaw),s=sin(cam.yaw);o.x=c*-y-s*x;o.z=s*-y+c*x;return o;},
  project(x,y,z,o){const p=V.pv||(V.pv=new THREE.Vector3());p.set(x,y,z).project(camera);o.x=(p.x*.5+.5)*ctx.ui.W;o.y=(-p.y*.5+.5)*ctx.ui.H;o.on=p.z<1&&abs(p.x)<1&&abs(p.y)<1;o.back=p.z>1;return o;},
  cut(){cam.first=true;},
  update(dt,al,o={}){const t=ctx.time;for(const m of mats)m.uniforms.t.value=t;
   people.forEach((p,i)=>{const b=p.b||o.me;if(!b)return;const x=lerp(b.px,b.x,al),y=lerp(b.py,b.y,al),z=lerp(b.pz,b.z,al),r=p.z.root,sp=hypot(b.vx,b.vz);r.position.set(x,y,z);const want=sp>.6&&!b.stun?Math.atan2(b.vz,b.vx):b.yaw;p.yaw+=Math.atan2(sin(want-p.yaw),cos(want-p.yaw))*(1-Math.exp(-14*dt));r.rotation.y=-p.yaw;
    const gone=b.out;r.visible=!gone&&!(b.safe>0&&!b.down&&sin(t*28)>.55&&kind!=='track');let ps;if(b.down>0)ps='sad';else if(o.cheer)ps='cheer';else if(b.stun>0)ps='fall';else if(b.zip)ps='swing';else if(b.slideT>0)ps='slide';else if(!b.on)ps=b.vy>-7?'leap':'fall';else if(b.landT<.09&&sp<4)ps='land';else ps=sp>.7?'run':'idle';p.z.pose(ps);
    if(b.zip){p.tv.set(b.zip.x,b.zip.y,b.zip.z);if(!p.tg){p.tg=true;p.z.tongue(p.tv);}}else if(p.tg){p.tg=false;p.z.tongue(null);}
    const g=b.down>0;if(g!==p.grey){p.grey=g;p.z.setSkin(g?'#8d93a4':p.hex,g?.3:.6);if(!g)gfx.burst('petal',r.position,p.hex);}
    p.z.update(dt,{vx:sp/1.12,vy:b.vy,ground:!!b.on,swing:!!b.zip});
    const u=W.under(x,y+.1,z);p.sh.visible=u>-50&&!gone;p.sh.position.set(x,u+.025,z);const h=clamp((y-u)/5);p.sh.scale.setScalar(lerp(1.35,.8,h));p.sh.material.uniforms.k.value=lerp(.8,.62,h);
    if(p.ring){const U=p.ring.material.uniforms,on=b.down>0&&!gone;U.k.value=damp(U.k.value,on?1:0,8,dt);p.ring.visible=U.k.value>.02;p.ring.position.set(x,.06,z);U.fill.value=on?b.wake:1;}});
   for(const[m,z]of slices){const d=o.me.z-z;m.visible=d>-46&&d<(low?120:165);}
   for(const{s,m}of movers){m.position.set(s.x,s.y,s.z);if(s.drop){const g=s.gone||0;m.visible=g<2.6;m.position.y-=g>.5&&g<2.6?(g-.5)**2*9:0;if(g>0&&g<.5){m.position.x+=sin(t*70)*.035;m.position.y-=.04;}}
    if(s.beat!=null){const p=((W.t/s.every+s.beat*.5)%1+1)%1,on=p<.56;const k=on?(p<.06?smooth(p/.06):p>.42?1-.16*abs(sin((p-.42)*50)):1):p>.9?.28*(p-.9)/.1:0;m.scale.set(max(.001,k),max(.001,k),max(.001,k));m.visible=k>.02;}}
   for(const{a,o}of arms)o.rotation.y=-armAt(a,W.t);for(const{b,o,p}of balls){const q=ballAt(b,W.t);o.position.set(q.x,q.y,q.z);p.rotation.z=Math.atan2(q.x-b.x,b.y-q.y);}
   for(const c of cps){const lit=c.s.end||(o.cp??-1)>=c.s.cp;c.on=damp(c.on,lit?1:.18,5,dt);const q=c.m.uniforms.uTint.value;q.setScalar(.6+c.on*(.9+.12*sin(t*4)));}
   // sparks near Ziki, or all of them
   {const l=W.sparks,n=l.length,me=o.me;let k=0,i0=0;if(n>cap){while(i0<n-1&&l[i0].z>me.z+8)i0+=4;i0=max(0,i0-6);}for(let i=i0;i<n&&k<cap;i++){const c=l[i];let s=1;if(c.got){const a=W.t-c.got;if(a>.22)continue;s=1+a*4;s*=1-a/.22;}setL(SP,k,c.x,c.y,c.z,s,SPC[i%3]);k++;}for(let i=k;i<cap;i++)SP.A.setW(i,0);SP.A.needsUpdate=SP.C.needsUpdate=true;}
   {W.blooms.forEach((f,i)=>{const near=o.bloom===f;setL(FL,i,f.x,f.y,f.z,(near?1.25+.12*sin(t*12):.85),near?'#ffffff':'#ff8fd0');});const G=V.ghost;setL(FL,W.blooms.length,G?G.x:0,G?G.y+.5:0,G?G.z:0,G?.55:0,'#b9a4ff');FL.A.needsUpdate=FL.C.needsUpdate=true;}
   for(const q of hs){const{h,m,o:g,sh}=q,U=m.uniforms,big=h.big;const up=h.st==='wake'?clamp(1-h.t/1.4):1,hop=h.st==='lunge'?.55:0;q.y=damp(q.y,hop,10,dt);g.position.set(h.x,(big?2.35:1.38)*(up*.94+.06)-(1-up)*1.2+q.y,h.z);g.rotation.y=Math.atan2(camera.position.x-h.x,camera.position.z-h.z);U.st.value=damp(U.st.value,h.st==='ready'||h.st==='lunge'?1:0,14,dt);U.open.value=damp(U.open.value,h.st==='tired'?.35:h.st==='wake'?up:1,8,dt);U.k.value=clamp(up*1.4);const f=h.target||o.me,dx=f.x-h.x,dz=f.z-h.z,l=hypot(dx,dz)||1,rx=cos(g.rotation.y),rz=-sin(g.rotation.y);U.gaze.value.set((dx*rx+dz*rz)/l,-.3);sh.position.set(h.x,.03,h.z);sh.material.uniforms.k.value=up;}
   for(const g of glow){const on=g.l.on>0,r=g.l.rest>0;g.m.uniforms.uTint.value.setScalar(on?1.5+.1*sin(t*9):r?.22:.72+.1*sin(t*3));const u=g.c.material.uniforms;u.k.value=damp(u.k.value,on?.95:0,7,dt);g.c.visible=u.k.value>.02;u.fill.value=on?g.l.on/5:1;}
   if(wave&&o.wave!=null){wave.position.z=damp(wave.position.z,o.wave+1.2,12,dt);if(cam.first)wave.position.z=o.wave+1.2;const U=wave.material.uniforms;U.near.value=camera.position.z>wave.position.z-.4?1:0;if(o.me)U.me.value.set(o.me.x,o.me.y);}
   camStep(dt,al,o);
  },
  dispose(){for(const p of people)p.z.dispose();scene.remove(root);for(const o of own)o.dispose?.();camera.fov=42;camera.updateProjectionMatrix();gfx.setGrey(0,.2);}};
 function camStep(dt,al,o){const b=o.me,x=lerp(b.px,b.x,al),y=lerp(b.py,b.y,al),z=lerp(b.pz,b.z,al),sp=hypot(b.vx,b.vz),port=ctx.ui.portrait;if(cam.free>0)cam.free-=dt;
  // it turns back by itself: to the way ahead in a course, to where Ziki runs in the garden
  if(cam.free<=0){let want=null,k=2.4;if(o.ahead!=null){want=o.ahead;k=o.orbit?1.6:2.2;}else if(sp>3&&b.down<=0){want=Math.atan2(b.vz,b.vx);const d=abs(Math.atan2(sin(want-cam.yaw),cos(want-cam.yaw)));k=d>2.2?0:1.15*sin(min(d,PI/2)+.25);}if(want!=null)cam.yaw+=Math.atan2(sin(want-cam.yaw),cos(want-cam.yaw))*(1-Math.exp(-k*dt));cam.pitch=damp(cam.pitch,o.pitch??.34,1.4,dt);}
  const D=(o.dist||5.6)*(port?1.14:1),c=cos(cam.pitch);const ty=b.on||y<cam.ty-1.2||y>cam.ty+1.6?y+.95:cam.first?y+.95:lerp(cam.ty,y+.95,.35);
  if(cam.first){cam.tx=x;cam.ty=y+.95;cam.tz=z;}else{cam.tx=damp(cam.tx,x,22,dt);cam.tz=damp(cam.tz,z,26,dt);cam.ty=damp(cam.ty,ty,y<cam.ty-1.5?12:7,dt);}
  let d=D;const cx=-cos(cam.yaw)*c,cz=-sin(cam.yaw)*c,cy=sin(cam.pitch);
  // never inside a wall
  if(kind==='arena'||kind==='course')for(let i=1;i<=12;i++){const q=D*i/12,X=cam.tx+cx*q,Yy=cam.ty+cy*q,Zz=cam.tz+cz*q;let hit=kind==='arena'&&(abs(X)>24.6||abs(Zz)>24.6);if(!hit)for(const s of W.near(Zz))if(s.hh>1.2&&s.kind!=='lamp'&&W.over(s,X,Zz,.3)&&Yy<s.y+s.hh+.3&&Yy>s.y-s.hh){hit=true;break;}if(hit){d=max(1.5,D*(i-1)/12);break;}}
  cam.dist=cam.first?d:damp(cam.dist,d,d<cam.dist?18:4,dt);cam.x=cam.tx+cx*cam.dist;cam.y=cam.ty+cy*cam.dist;cam.z=cam.tz+cz*cam.dist;
  camera.position.set(cam.x,cam.y+(D-cam.dist)*(kind==='arena'?.62:.16),cam.z);const f=(o.lead??1.2)*clamp(cam.dist/D*1.5-.3),low1=kind==='arena'?1-cam.dist/D:0;camera.lookAt(cam.tx+cos(cam.yaw)*f,cam.ty+.35-low1*.5,cam.tz+sin(cam.yaw)*f);
  const fast=clamp((sp-8)/14),fov=(port?70:57)+(ctx.reduced?0:fast*17+cam.kick*6);cam.kick=damp(cam.kick,0,4,dt);cam.fov=cam.first?fov:damp(cam.fov,fov,5,dt);if(abs(camera.fov-cam.fov)>.02){camera.fov=cam.fov;camera.updateProjectionMatrix();}cam.first=false;gfx.setFocus(Z.root.position);}
 return V;}
const R_OUT=25;
