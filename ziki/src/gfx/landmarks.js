// Single great things far behind the run, one every few minutes: the places a child remembers a chapter by.
// landmark(name) -> Group with userData.update(dt,t,near) and userData.dispose(). Its foot is y=0 of the run, its middle x=0; it stands at z=0 of the group.
// Colours follow the same rules as everything else: uv.x>=2 glows by itself and is hardly touched by the mist.
import * as THREE from 'three';
import {Geo,M,C,mix,mul,noise,sat,sm,rng,V} from './geo.js';
import {mat,raw,u,U,AW,keepMask} from './shade.js';
import * as P from './parts.js';
import {halos} from './air.js';
const TAU=Math.PI*2,memo=P.memo;
const rock=(G,x,y,z,r,o={})=>G.in(M(x,y,z,0,o.ry||0,o.rz||0),q=>q.lump({r,d:o.d??2,amp:o.amp??.16,f:1.3,seed:o.seed||x*3+y,cut:true,step:o.step||0,c:(k,ny,e)=>{const n=noise(e[0]*.3+9,e[1]*.35,e[2]*.3+3);let c=mix(o.a,o.b,sat(k*.7+n*.6));return mix(c,o.moss||c,sm(.45,.8,ny)*(o.mk??.8));}}));
const bark=(d,m,l,mo)=>(t,a,ny,p)=>{const n=noise(p.x*.35+a,p.y*.16,a*2);let c=mix(d,m,sat(.2+n*.9));c=mix(c,l,sat(n*1.5-.85));return mix(c,mo,sm(.3,.8,ny)*.85);};
const pt=(l)=>l.map(p=>new V(p[0],p[1],p[2]||0));
const MADE={
 // the great empty swing: somebody called "look at me" from up here
 swing(K){const d=C('#3a2b34'),m=C('#7a5240'),l=C('#c89a64'),mo=C('#7fb04a');
  K.solid('lm.swing',G=>{const c=bark(d,m,l,mo);G.tube(pt([[-15,-34,0],[-13.5,-14,0],[-12,-2,0],[-12.5,10,0],[-9.5,18,0],[-3,22,0],[6,22.6,0],[14,20.6,0],[19,17.5,0]]),(t,a)=>(4.6-3.9*Math.pow(t,.75))*(1+.12*Math.cos(a*5+t*7)),{rad:12,seg:30,uv:[3,1],c});
   G.tube(pt([[-12,9,0],[-17,16,-1],[-22,19,-2]]),t=>1.5-1.1*t,{rad:8,seg:8,uv:[2,1],c});G.tube(pt([[-10.5,17,0],[-13,23,-1],[-12,28,-1]]),t=>1.3-1*t,{rad:8,seg:8,uv:[2,1],c});G.tube(pt([[4,22,0],[7,26,-1],[12,28.5,-2]]),t=>.9-.7*t,{rad:7,seg:7,uv:[2,1],c});},{BARK:1,PIX:1,one:1});
  K.many(P.puff(42,.74),{LEAF:1,SWAY:1},[[-22,21,-2,5.4],[-13,28,-2,6.4],[-5,26.5,-3,5.2],[2,27.5,-3,5],[12,30,-3,5.8],[20,21,-1,4.8],[-17,25,1.5,4.4],[7,25.5,-2,4.2]],['#6aa83a','#8fc03e','#4f9a48']);
  const s=K.solid('lm.swing.s',G=>{const w=C('#b9814e'),lt=C('#f0c98c');for(const x of[-3.1,3.1])G.tube(pt([[x*.92,0,0],[x,-16,0]]),()=>.2,{rad:5,seg:6,c:(t)=>mix(C('#c9a468'),C('#f2dca0'),t),cap:false});G.in(M(0,-16.2,0),q=>{for(let i=0;i<3;i++)q.in(M(0,0,-.75+i*.75),z=>z.box(8,.42,.66,i%2?w:lt));});
   for(const x of[-3.1,3.1])for(let k=0;k<7;k++)G.in(M(x*(.92+.08*k/7),-1.6-k*2.1,.1,.4,k*2.4,k%2?1.9:-1.9),q=>q.leaf({len:1.1,wid:.62,seg:2,c0:C('#3f8a3c'),c1:C('#a8d04e'),s1:.4}));},{PIX:1});
  s.position.set(6.5,22,1);K.glow([[6.5,6.6,0,11,'#ffd98a',.34],[3.4,6.4,1.5,1.3,'#fff0b8',.9],[9.6,6.4,1.5,1.3,'#fff0b8',.9]]);
  K.tick((dt,t)=>{s.rotation.z=.17*Math.sin(t*.72);s.rotation.x=.05*Math.sin(t*.5+1);});},
 // a tree that grew into a ring; light and water go through it
 ring(K){const d=C('#2f2338'),m=C('#7a4a48'),l=C('#d08f62'),mo=C('#5f9a48');
  K.solid('lm.ring',G=>{const c=bark(d,m,l,mo),p=[];for(let i=0;i<=26;i++){const a=-Math.PI/2-.34+i/26*(TAU+.68),R=12.6+.6*Math.sin(a*3);p.push([Math.cos(a)*R+(i<2?-3*(2-i):i>24?3*(i-24):0),9.5+Math.sin(a)*R-(i<2||i>24?3.4*(i<2?2-i:i-24):0),i/26*3-1.5]);}G.tube(pt(p),(t,a)=>(2.7-1.0*Math.sin(Math.PI*t))*(1+.13*Math.cos(a*4+t*22)),{rad:11,seg:52,uv:[3,1],c});
   G.tube(pt([[0,-36,0],[.4,-14,0],[0,-3,0]]),(t,a)=>(4.6-1.4*t)*(1+.12*Math.cos(a*5+t*5)),{rad:12,seg:12,uv:[3,1],c});for(const[a,L]of[[.5,6],[1.2,7],[2.0,6.5],[2.8,5.5]])G.tube(pt([[Math.cos(a)*13,9.5+Math.sin(a)*13,0],[Math.cos(a)*(13+L*.5),10.5+Math.sin(a)*(13+L*.5),-1],[Math.cos(a)*(13+L),12.5+Math.sin(a)*(13+L),-2]]),t=>1.1-.85*t,{rad:7,seg:6,uv:[2,1],c});},{BARK:1,PIX:1,one:1});
  K.many(P.puff(42,.74),{LEAF:1,SWAY:1},[[-19,16,-2,5],[-13.5,22,-2,5.6],[-5,26,-2,5.4],[5,27,-2.5,5.8],[14,23,-2,5.4],[19.5,16.5,-2,4.6],[-15.5,4,1,2.6],[15.5,2,1,2.8]],['#d97a4e','#f0a83e','#c85f58','#e8c04a']);
  const f=K.fall([[0,-1.5,.5,3.6,34]],'#ffd0a8');void f;K.glow([[0,10,-3,24,'#ffb87a',.4],[0,10,-3,12,'#ffe6b0',.42]]);
  K.flock(16,'#4a2a44',[0,10,2],18);},
 // a paper whale, moored over the market like a ship
 whale(K){const g=K.solid('lm.whale',G=>{const a=C('#f6dcb0'),b=C('#ef7f5a'),e=C('#fff3d8'),rib=C('#a85a48');const L=13,prof=t=>Math.pow(Math.sin(Math.PI*Math.pow(t,.72)),.8)*4.6+.12,cy=t=>1.6*Math.pow(t,2.4)*3;
    const N=26,R=18,rows=[];for(let i=0;i<=N;i++){const t=i/N,x=-L+2*L*t,r=prof(1-t);rows.push(Array.from({length:R+1},(_,j)=>{const an=j/R*TAU,ny=Math.cos(an),nz=Math.sin(an),Y=ny*r*(ny<0?.8:1);const under=sm(.05,-.35,ny);let c=mix(i%3===0?mul(b,.82):b,j%2?e:a,under);if(ny>.55)c=mul(c,1.06);return G.v(-x,cy(t)+Y,nz*r*.86,0,ny,nz,mul(c,.92+.1*(i%2)),j/R*2>=1.98?1.97:j/R*1.9,t*4);}));}
    for(let i=0;i<N;i++)for(let j=0;j<R;j++)G.q(rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]);
    // tail and fins are kites
    for(const s of[-1,1]){G.in(M(-L*.98,4.7,0,s*.95,0,1.75),q=>q.leaf({len:6.6,wid:4,seg:4,bend:.25,fold:.1,c0:b,c1:a,s1:.6}));G.in(M(4.6,-2.2,s*3.0,s*1.1,0,2.5),q=>q.leaf({len:5.4,wid:2.6,seg:4,bend:.3,c0:b,c1:a,s1:.5}));}
    // a round, kind eye on the side we see, and the seam of the mouth
    G.in(M(8.7,.5,3.05,0,.42,0),q=>{const c0=q.v(0,0,.2,0,0,1,C('#2a1c34')),r1=[],r2=[];for(let i=0;i<=14;i++){const an=i/14*TAU;r1.push(q.v(Math.cos(an)*.62,Math.sin(an)*.62,.18,0,0,1,C('#2a1c34')));r2.push(q.v(Math.cos(an)*.95,Math.sin(an)*.95,.1,0,0,1,C('#fff6e0')));}for(let i=0;i<14;i++){q.t(c0,r1[i],r1[i+1]);q.q(r1[i],r2[i],r2[i+1],r1[i+1]);}});
    G.tube(pt([[12.4,-1.0,1.4],[10.4,-1.9,3.0],[7.6,-1.6,3.9]]),()=>.1,{rad:4,seg:8,c:()=>rib,cap:false});},{PIX:1});
  g.position.y=12;const lamps=[[-6,-6.2],[-2,-7.4],[2.4,-7.2],[6.4,-5.8]],s=K.solid('lm.whale.l',G=>{const ro=C('#8a5a4a');for(const[x,y]of lamps){G.tube(pt([[x*.9,-2.5,0],[x,y+.6,0]]),()=>.05,{rad:3,seg:2,c:()=>ro,cap:false});G.in(M(x,y,0),q=>q.lathe([[.1,-.8],[.75,-.5],[.95,.1],[.6,.6],[.1,.7]],{rad:9,u:2.02,c:k=>mix(C('#ff7a3c'),C('#ffe9a0'),1-Math.abs(k-.5)*1.6)}));}
    for(const[x,z]of[[-9,1],[8.4,1]])G.tube(pt([[x,-1,0],[x*1.25,-14,z],[x*1.1,-34,z*4]]),()=>.09,{rad:3,seg:8,c:()=>ro,cap:false});},{PIX:1,SWAY:1});s.position.y=12;
  const h=K.glow([[0,12.5,-3,15,'#ffb45a',.5],...lamps.map(([x,y])=>[x,y+12,1,2.6,'#ff9a4a',.8])]);void h;
  K.tick((dt,t)=>{const y=12+Math.sin(t*.55)*.9;g.position.y=y;s.position.y=y;g.rotation.z=s.rotation.z=.05*Math.sin(t*.42);g.rotation.y=.16*Math.sin(t*.23);});K.night(g,'#ffb866',.55);},
 // "in a minute": the clock that has said one minute to for as long as anybody knows
 clock(K){const w=C('#8a5a48'),wd=C('#3f2a3c'),wl=C('#d59a68'),ro=C('#8a4a62');
  K.solid('lm.clock',G=>{const c=bark(C('#2a1f3c'),C('#6b4560'),C('#c88a72'),C('#4f7a86'));G.tube(pt([[1,-36,0],[0,-16,0],[.4,-6,0],[0,2,0]]),(t,a)=>(4.2-1.3*t)*(1+.12*Math.cos(a*5+t*6)),{rad:12,seg:14,uv:[3,1],c});
   G.lathe([[2.6,1],[4.0,2.4],[6.6,3.2],[6.9,3.8],[6.2,4.0]],{rad:16,ribs:.02,c:(k,a,ny,j)=>mix(wd,mix(w,wl,(j%2)*.5),sat(.4+ny*.6))});G.lathe([[5.6,4],[5.9,8],[5.8,15],[5.2,19]],{rad:16,ribs:.025,c:(k,a,ny,j)=>mix(wd,mix(w,wl,(j%2)*.45),.45+.5*k)});
   for(let ring=0;ring<5;ring++){const R=7.4-ring*1.45,n=18-ring*3;for(let i=0;i<n;i++){const a=(i+ring*.5)/n*TAU;G.in(M(Math.cos(a)*R*.72,20.2+ring*1.75,Math.sin(a)*R*.72,0,-a+Math.PI/2,0).multiply(M(0,0,0,Math.PI-.9)),q=>q.leaf({len:3.1,wid:2.5,seg:1,bend:.2,wf:t=>t<.1?.8:t>.9?.45:1,c0:mix(wd,ro,.5),c1:mix(ro,C('#ef9a72'),.25+.5*((i*7%5)/5)),rib:1}));}}
   G.lathe([[.5,27.6],[.8,28.6],[.35,29.6],[.0,31.2]],{rad:8,c:()=>C('#ffd27a')});
   // the face: a lit paper disc, twelve strokes, a wooden rim
   G.in(M(0,11.4,5.5),q=>{const n=30,c0=q.v(0,0,.5,0,0,1,[1.9,1.55,.95],2.5,.5),R1=[],R2=[];for(let i=0;i<=n;i++){const a=i/n*TAU;R1.push(q.v(Math.cos(a)*4.0,Math.sin(a)*4.0,.45,0,0,1,[1.55,1.02,.5],2.5,.5));R2.push(q.v(Math.cos(a)*4.9,Math.sin(a)*4.9,.3,0,0,1,[1.0,.5,.22],2.5,.5));}for(let i=0;i<n;i++){q.t(c0,R1[i],R1[i+1]);q.q(R1[i],R2[i],R2[i+1],R1[i+1]);}
    const rp=[];for(let i=0;i<=28;i++){const a=i/28*TAU;rp.push(new V(Math.cos(a)*5.1,Math.sin(a)*5.1,.4));}q.tube(rp,()=>.42,{rad:6,seg:36,c:()=>wl,cap:false});for(let i=0;i<12;i++){const a=i/12*TAU;q.in(M(Math.sin(a)*4.15,Math.cos(a)*4.15,.62,0,0,-a),z=>z.box(i%3?.26:.44,i%3?.7:1.15,.1,C('#4a2438')));}});
   for(const s of[-1,1])G.tube(pt([[s*5.6,18,2],[s*10,15.4,2],[s*15,16.4,1]]),()=>.08,{rad:3,seg:8,c:()=>C('#5a3f4c'),cap:false});for(const[x,y]of[[-13,14.2],[-10,13.6],[-7.6,14.8],[7.6,14.8],[10,13.6],[13,14.2]])G.in(M(x,y,2),q=>q.lathe([[.1,-.8],[.7,-.5],[.9,.1],[.55,.6],[.1,.8]],{rad:9,u:2.02,c:k=>mix(C('#ff6f4e'),C('#ffd98a'),1-Math.abs(k-.5)*1.6)}));},{PIX:1});
  const hand=(key,L,wd2)=>{const o=K.solid(key,G=>G.leaf({len:L,wid:wd2,seg:3,bend:0,fold:0,c0:C('#3a1a30'),c1:C('#3a1a30'),wf:t=>.35+.65*Math.sin(Math.PI*Math.min(1,.15+t*.85))}),{PIX:1});o.position.set(0,11.4,6.35);return o;};const hh=hand('lm.hh',2.5,.8),mh=hand('lm.mh',3.9,.62);hh.rotation.z=.03;
  K.glow([[0,11.4,6.5,9,'#ffb45a',.6],[0,11.4,-2,20,'#ff8a4a',.3],...[[-13,14.2],[-10,13.6],[10,13.6],[13,14.2]].map(([x,y])=>[x,y,2.5,2.4,'#ff8a4a',.7])]);
  // the long hand leans toward the full hour, shivers, and falls back
  K.tick((dt,t)=>{const q=(t%4)/4,e=q<.72?sm(0,.72,q):1-sm(.72,.8,q);mh.rotation.z=.105-.085*e+.012*Math.sin(t*38)*sm(.5,.72,q)*(q<.72?1:0);});},
 // the Hush sat here for a long time; the stone is smooth where it waited
 seat(K){const a=C('#333a5c'),b=C('#8f8098'),mo=C('#5aa85a'),sm1=C('#c9b8bc');
  K.solid('lm.seat',G=>{const o={a,b,moss:mo,d:2,amp:.12};rock(G,0,-19,0,[13,19,7],{...o,seed:3,step:3});rock(G,-.5,11.5,-4.6,[9.6,15,3.6],{...o,seed:5,amp:.1,step:2.6});rock(G,-10.6,3.4,.6,[3.0,6.6,5.2],{...o,seed:8});rock(G,10.6,2.6,.6,[3.2,6.0,5.2],{...o,seed:11});rock(G,-5,24.5,-4.6,[3,4.4,2.8],{...o,seed:14});rock(G,5.6,23,-4.6,[3.4,4,2.8],{...o,seed:17});
   // the worn hollow: pale, polished, still the shape of somebody
   G.in(M(0,.7,2.6),q=>q.lump({r:[6.8,1.5,3.8],d:2,amp:.04,f:1,c:(k,ny)=>mix(b,sm1,sat(ny*1.2))}));G.in(M(0,8.4,-1.7),q=>q.lump({r:[4.7,6.4,.9],d:2,amp:.04,f:1,c:(k)=>mix(b,sm1,.35+.6*k)}));for(const s of[-1,1])G.in(M(s*2.1,14.6,-1.75,0,0,-s*.28),q=>q.lump({r:[1.0,2.3,.7],d:1,amp:.04,f:1,c:(k)=>mix(b,sm1,.7+.3*k)}));},{ROCK:1,PIX:1});
  K.fall([[-15.5,20,-3,1.7,50],[16,17,-3,1.3,46]],'#7fd0e0');K.many(P.fern(9),{LEAF:1,SWAY:1},[[-10.5,10,3,2.6],[10.4,8.6,3,2.4],[-6,27.5,-3,2.4],[6,26.4,-3,2.2],[-3,2,6,1.4],[4.4,1.8,6,1.2]],['#3f9a50','#5fb85a']);K.glow([[0,8,1,9,'#cfe6ff',.26]]);},
 // when the rain has gone: a rainbow that starts at a leaning tower of stone
 rainbow(K){const a=C('#3a3f66'),b=C('#a08a8e'),mo=C('#6fbf5a');K.solid('lm.bow',G=>{const o={a,b,moss:mo,d:2,amp:.2,step:2.4};for(const[x,y,r,h,s]of[[-20,-10,6,17,1],[-17.5,10,4.2,9,4],[-15,21,3.0,5.4,7],[21,-14,6.4,15,9],[23,3,4.4,8,12]])rock(G,x,y,0,[r,h,r*.8],{...o,seed:s});},{ROCK:1,PIX:1});K.many(P.puff(42,.74),{LEAF:1},[[-15,27,0,3.6],[-21,8,1,3.2],[23,12,0,3.8],[18,1.5,2,3]],['#5fae4a','#8fcf4e']);K.fall([[-12.4,16,1,1.2,48]],'#a4e0ee');
  const m=raw(`varying vec2 v;varying vec3 w;void main(){v=position.xy;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,`uniform float uT,uK;varying vec2 v;varying vec3 w;void main(){float r=length(v-vec2(0.,-9.));float q=(r-25.)/6.5;if(q<0.||q>1.)discard;vec3 c=q<.17?mix(vec3(.54,.36,1.),vec3(.24,.48,1.),q/.17):q<.34?mix(vec3(.24,.48,1.),vec3(.2,.8,.5),(q-.17)/.17):q<.58?mix(vec3(.2,.8,.5),vec3(1.,.86,.2),(q-.34)/.24):q<.8?mix(vec3(1.,.86,.2),vec3(1.,.5,.16),(q-.58)/.22):mix(vec3(1.,.5,.16),vec3(1.,.42,.6),(q-.8)/.2);float a=smoothstep(0.,.16,q)*smoothstep(1.,.84,q);a*=.62*smoothstep(-16.,-2.,v.y)*(.86+.14*sin(v.x*.4+uT*.6));gl_FragColor=vec4(c,a*uK);}`,{uK:u(1)},{});keepMask(m);const g=new THREE.PlaneGeometry(70,46,1,1);g.translate(0,8,0);const o=new THREE.Mesh(g,m);o.position.z=-3;o.renderOrder=-5;o.frustumCulled=false;o.layers.set(1);K.add(o,g,m);let k=0;K.tick((dt,t,near)=>{k+=((near?1:0)-k)*Math.min(1,dt*.7);m.uniforms.uK.value=k;});K.flock(12,'#ffffff',[-6,12,3],16);},
 // half a circle of stone; the water draws the other half
 gate(K){const a=C('#4a4f7a'),b=C('#c0a8a4'),mo=C('#8ab86a');const g=G=>{const p=[];for(let i=0;i<=24;i++){const an=-.12+i/24*(Math.PI+.24);p.push(new V(Math.cos(an)*12.5,Math.sin(an)*12.5,0));}G.tube(p,(t,an)=>1.75*(1+.12*(noise(t*30,Math.cos(an)*2,Math.sin(an)*2)-.5)+.05*Math.round(Math.sin(t*46))),{rad:10,seg:46,uv:[3,1],c:(t,an,ny,q)=>{const n=noise(q.x*.5,q.y*.5,an);return mix(mix(a,b,sat(n*1.2+.15)),mo,sm(.45,.85,ny)*.8);}});for(const x of[-12.5,12.5])rock(G,x,-1,0,[3.4,2.2,3],{a,b,moss:mo,d:1,seed:x});
    for(let i=0;i<9;i++){const an=.5+i*.27;G.in(M(Math.cos(an)*12.5,Math.sin(an)*12.5+1.4,.6,.4,an,.2),q=>q.leaf({len:2.0,wid:.9,seg:2,c0:C('#3f7a4a'),c1:C('#a8cc6a'),s1:.4}));}};
  const o=K.solid('lm.gate',g,{ROCK:1,PIX:1});o.position.y=-2.6;K.mirror('lm.gate',g,{ROCK:1,PIX:1},[0,-2.6,0]);K.many(P.puff(42,.74),{LEAF:1},[[-13,1.5,-2,3.2],[13.6,1,-2,3],[-7,10.6,-1,2.4],[2,11.8,-1,2]],['#5f9f72','#8ab86a','#ffb0c8']);
  K.glow([[0,3,-4,19,'#ffd9c0',.42],[0,2.4,-4,8,'#fff4e0',.6]]);K.flock(12,'#fff6ee',[0,5,2],14);},
 // "watch me float": a paper boat as large as a house, with one small light, and little ones behind it
 boat(K){const w=C('#fff6ea'),s=C('#6f78c4');const one=(q,e)=>{const V3=(x,y,z,c,nx,ny,nz)=>q.v(x*e,y*e,z*e,nx,ny,nz,c);const tri=(A,B,D,c)=>{const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=D[0]-A[0],vy=D[1]-A[1],vz=D[2]-A[2];let n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];if(n[2]<0)n=n.map(v=>-v);q.t(...[A,B,D].map((p,i)=>V3(...p,mul(c,i===2?1.05:.92),...n)));};
    for(const z of[1,-1]){tri([-3.4,0,0],[3.4,0,0],[0,.2,1.5*z],mul(s,.8));tri([-3.4,0,0],[0,.2,1.5*z],[-6.4,3.9,.2*z],z>0?w:s);tri([3.4,0,0],[6.4,3.9,.2*z],[0,.2,1.5*z],z>0?mix(w,s,.35):s);tri([-6.4,3.9,.2*z],[0,.2,1.5*z],[0,3.0,1.9*z],z>0?mix(w,s,.12):s);tri([6.4,3.9,.2*z],[0,3.0,1.9*z],[0,.2,1.5*z],z>0?mix(w,s,.5):s);}
    tri([-2.9,3.2,0],[0,3.0,.5],[0,8.2,0],w);tri([2.9,3.2,0],[0,8.2,0],[0,3.0,.5],mix(w,s,.42));};
  const f=[[0,0,2.15],[-17,-7,.62],[15,-9,.7],[24,-3,.42],[-25,-12,.55]],g=G=>{for(const[x,z,e]of f)G.in(M(x,0,z,0,.12*Math.sin(x),0),q=>one(q,e));};
  const o=K.solid('lm.boat',g,{TRUE:1}),m=K.mirror('lm.boat',g,{TRUE:1},[0,-2.7,0]);o.position.y=-2.7;const h=K.glow([[0,4.4,4.6,6.5,'#ffcf7a',1.7],[0,4.4,4.6,15,'#ffb45a',.6],...f.slice(1).map(([x,z,e])=>[x,-2.7+e*3.6,z+1.5,3.2*e+1,'#ffcf7a',.9])]);void h;
  K.night(o,'#ffe6b8',.35);K.tick((dt,t)=>{const r=.035*Math.sin(t*.6);o.rotation.z=r;m.rotation.z=r;o.position.y=-2.7+.18*Math.sin(t*.8);});},
 // the oldest light in the roots: a dome that breathes, with threads that reach the ground
 dome(K){K.solid('lm.dome',G=>{const a=C('#241a48'),b=C('#7f62b0');G.tube(pt([[3,-36,0],[1.5,-16,0],[-.6,0,0],[0,14,0]]),(t,an)=>(3.2-1.4*t)*(1+.12*Math.cos(an*6+t*8)),{rad:12,seg:16,uv:[3,1],c:(t,an,ny)=>mix(a,b,sat(.25+t*.6+.2*Math.sin(an*6)))});
   G.lathe([[1.8,13],[7,12.2],[12.6,11.4]],{rad:32,ribs:.02,u:2.02,c:(k,an,ny,j)=>mul(mix([1.5,.62,1.3],[.45,.95,1.35],k),j%2?1:.6)});G.lathe([[12.7,11.3],[12.9,12.6],[11.6,16.2],[8.2,19.6],[3.8,21.4],[0,21.9]],{rad:32,c:k=>mix(C('#6a5ad8'),C('#2d2a78'),k)});
   for(let i=0;i<34;i++){const an=i*2.4,e=.18+.8*((i*.618)%1),R=12.4*Math.sqrt(1-Math.pow(e,2.2)),y=11.8+10*e;G.in(M(Math.cos(an)*R,y,Math.sin(an)*R,0,0,0,.34+.34*((i*.37)%1)),q=>q.lump({d:0,amp:0,c:()=>[.75,1.7,1.65]}));}
   const r=rng(5);const n0=G.s.length;for(let i=0;i<20;i++){const an=i/20*TAU+r()*.2,R=11.6-(i%3)*2.6,L=7+r()*11,x=Math.cos(an)*R,z=Math.sin(an)*R;G.tube(pt([[x,11.6,z],[x+r()-.5,11.6-L*.5,z],[x+(r()-.5)*2,11.6-L,z]]),()=>.075,{rad:3,seg:5,c:()=>[.45,.95,1.25],cap:false,s:t=>t*2.4});G.in(M(x+0,11.6-L,z,0,0,0,.3),q=>q.lump({d:0,amp:0,s:2.4,c:()=>[1.2,1.8,1.6]}));}for(let i=n0;i<G.s.length;i++)G.u[i*2]=2.5;},{PIX:1,SWAY:1,TRUE:1});
  const h=K.glow([[0,13,2,22,'#7a8aff',.42],[0,10.5,6,12,'#ff8fe0',.4],[0,0,2,9,'#5fe0e8',.3]]);K.tick((dt,t)=>{h.scale.setScalar(1);h.material.uniforms.uK2.value=.75+.35*Math.sin(t*.9);});K.rise(26,'#8affea',[0,2,3],13);},
 // roots that grew into an open hand, and what it holds
 hand(K){const d=C('#1d1438'),m=C('#5a3f78'),l=C('#b088b8'),mo=C('#2fa58c');K.solid('lm.hand',G=>{const c=bark(d,m,l,mo),T=(p,r0,r1,seg=12)=>G.tube(pt(p),(t,a)=>(r0+(r1-r0)*t)*(1+.12*Math.cos(a*4+t*9)+.10*Math.exp(-Math.pow((t-.52)*9,2))),{rad:9,seg,uv:[2,1],c});
    T([[2,-36,0],[1,-18,0],[0,-7,0],[0,1,0]],4.6,4.0,14);G.in(M(0,3.2,0),q=>q.lump({r:[5.6,3.6,3],d:2,amp:.14,f:1.4,c:(k,ny)=>mix(mix(d,m,.3+.6*k),mo,sm(.5,.9,ny)*.5)}));
    T([[-3.4,2,.4],[-7.6,6.2,1.6],[-9.6,11,2.4],[-8.2,15.4,2.6]],1.7,.55);T([[-3,5,0],[-5.4,11.6,.2],[-5.8,18,.8],[-4.0,22.4,1.8]],1.45,.45);T([[-.6,5.6,-.4],[-.8,13,-.8],[-.4,20.4,-.2],[.4,25,1.2]],1.5,.45);T([[2.2,5,-.2],[4.2,12,-.2],[5.2,18.6,.4],[4.4,23,1.6]],1.4,.42);T([[4.2,3.4,.2],[8.2,8.4,.6],[9.8,13.6,1.2],[8.8,17.6,2]],1.25,.38);},{BARK:1,PIX:1,one:1});
  const o=K.solid('lm.hand.o',G=>{G.lump({r:[2.6,2.6,2.6],d:2,amp:.03,c:k=>mix([1.7,1.05,.5],[2.0,1.75,1.2],k)});for(let i=0;i<G.s.length;i++)G.u[i*2]=2.5;},{});o.position.set(0,12.4,2.6);const h=K.glow([[0,12.4,3,7.5,'#ffd08a',1.0],[0,12.4,3,20,'#ff9a7a',.42]]);K.tick((dt,t)=>{o.position.y=12.4+.5*Math.sin(t*.8);const s=1+.05*Math.sin(t*1.7);o.scale.setScalar(s);h.material.uniforms.uK2.value=.8+.3*Math.sin(t*1.7);});K.rise(22,'#ffcf8a',[0,8,3],8);},
 // screens on screens, taller than any tree, all switched off
 tower(K){const l=[];const r=rng(23);for(let i=0;i<9;i++)for(let j=0;j<(i<3?3:i<7?2:1);j++){const n=i<3?3:i<7?2:1;l.push([(j-(n-1)/2)*5.6+(r()-.5)*1.4,-14+i*5.1+(r()-.5),(r()-.5)*3,1.42+r()*.5,(r()-.5)*.8,(r()-.5)*.5]);}
  K.many(P.slab(1),{PIX:1,SCREEN:1,AWAKE:{u:AW,c:['#9fe3d6','#8fb6ff','#c3a8ff']}},l,['#dedde6','#c9c8d4','#f2f0f8'],true);K.glow([[0,12,-3,20,'#d8d8f0',.3],[0,33,2,5,'#ffffff',.5]]);},
 // a door left open a hand's width, and the light behind it
 door(K){const w=C('#c4c2d0'),d=C('#6a6878'),e=C('#efedf6');K.solid('lm.door',G=>{G.in(M(0,8,-1),q=>{q.in(M(-8.2,0,0),z=>z.box(2,28,2.6,d));q.in(M(8.2,0,0),z=>z.box(2,28,2.6,d));q.in(M(0,14.6,0),z=>z.box(18.4,2.4,3,mix(d,w,.4)));});
    const s0=G.s.length;G.in(M(-5.6,7.4,-1.8),q=>q.box(4.6,26,.2,[2.1,1.7,1.15]));for(let i=s0;i<G.s.length;i++)G.u[i*2]=2.5;
    G.in(M(7,7.2,-.4,0,.62,0),q=>q.in(M(-6.4,0,0),z=>{z.box(12.8,26,.9,w);for(const y of[-7.2,5])z.in(M(0,y,.5),b=>b.box(9,9.6,.3,mix(w,e,.7)));z.in(M(-5,-1.4,1),b=>b.lump({r:[.7,.7,.7],d:1,amp:0,c:()=>C('#ffcf7a')}));}));for(let i=0;i<3;i++)G.in(M(0,-7-i*2.2,1+i*1.6),q=>q.box(19+i*3,2.2,4+i*2,mix(d,w,.5-.1*i)));},{PIX:1});
  K.glow([[-5,7,1,13,'#ffd9a0',.75],[-6,-3,3,9,'#ffe6c0',.45]]);K.rise(16,'#fff0c8',[-5,2,3],6);}
};
export const LANDMARKS=Object.keys(MADE);
// on a wide, low screen the top of the forest is out of the picture: these stand a little deeper there
export const SINK={whale:5.5,rainbow:5,clock:1.5,swing:1.5,seat:3,hand:1,dome:1.5};
const flockVS=`attribute vec4 a;uniform float uT,uS;uniform vec3 at;varying float vS;varying vec2 v;void main(){float t=uT*(.28+.12*a.x)+a.y*6.283;vec3 p=at+vec3(cos(t)*uS*(.45+.55*a.z),sin(t*2.+a.w*6.)*uS*.16+(a.w-.5)*uS*.4,sin(t)*uS*.3);float f=sin(uT*(6.+3.*a.z)+a.w*40.);vec2 d=vec2(-sin(t)>0.?1.:-1.,0.);v=position.xy;vec3 q=vec3(position.x*(.75+.25*a.x)*1.5,position.y*.42+abs(position.x)*f*.75,0.);vec4 w=modelMatrix*vec4(p,1.);vec4 m=viewMatrix*w;m.xyz+=q*.8;gl_Position=projectionMatrix*m;}`;
export function landmark(name){const g=new THREE.Group(),own=[],ticks=[];g.name='landmark:'+name;
 const K={add(o,...d){g.add(o);own.push(...d);return o;},
  solid(key,f,mo){const geo=memo(key,()=>{const G=new Geo();f(G);return G;}),m=mat({THIN:1,...mo}),o=new THREE.Mesh(geo,m);o.frustumCulled=false;return K.add(o,m);},
  mirror(key,f,mo,at){const o=K.solid(key,f,{...mo,MIRROR:1});o.position.set(...at);o.renderOrder=60;return o;},
  many(geo,mo,l,cs,turn){const m=mat({THIN:1,...mo}),im=new THREE.InstancedMesh(geo,m,l.length),X=new THREE.Matrix4(),c=new THREE.Color();l.forEach((p,i)=>{X.copy(turn?M(p[0],p[1],p[2],0,p[4],p[5],p[3]):M(p[0],p[1],p[2],0,i*1.9,0,p[3]*1.12,p[3]*.82,p[3]));im.setMatrixAt(i,X);im.setColorAt(i,c.set(cs[i%cs.length]).multiplyScalar(.92+.16*((i*.618)%1)));});im.frustumCulled=false;own.push({dispose(){im.dispose();}});return K.add(im,m);},
  // halos: x,y,z,size,colour,strength
  glow(l){const c=new THREE.Color(),o=halos(l.length,(i,A,a,B,b,Q,q)=>{const p=l[i];A[a]=p[0];A[a+1]=p[1];A[a+2]=p[2];A[a+3]=(i*.37)%1;B[b]=B[b+1]=p[3];c.set(p[4]);Q[q]=c.r*p[5];Q[q+1]=c.g*p[5];Q[q+2]=c.b*p[5];});
   const m=o.material;m.uniforms.uK2={value:1};m.vertexShader=m.vertexShader.replace('vec4 m=viewMatrix*vec4(p,1.);','vec4 m=viewMatrix*modelMatrix*vec4(p,1.);').replace(/p\.x\+=wrapX\(a\.x\);/,'');m.fragmentShader='uniform float uK2;'+m.fragmentShader.replace('gl_FragColor=vec4(vC*','gl_FragColor=vec4(uK2*vC*');o.renderOrder=62;return K.add(o,m,o.geometry);},
  fall(l,hex){const c=new THREE.Color(hex),g2=new THREE.PlaneGeometry(1,1,1,1);const m=raw(`varying vec2 v;varying vec3 w;void main(){v=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,`uniform float uT;uniform sampler2D uPaint;uniform vec3 c,uFogC;varying vec2 v;varying vec3 w;void main(){float n=texture2D(uPaint,vec2(w.x*.11,w.y*.03+uT*.34)).g*.6+texture2D(uPaint,vec2(w.x*.27,w.y*.05+uT*.6)).g*.5;float e=1.-abs(v.x-.5)*2.;float a=smoothstep(0.,.35,e+(n-.55)*.6)*smoothstep(0.,.4,v.y)*smoothstep(1.,.97,v.y);vec3 k=mix(c,vec3(1.),smoothstep(.5,.75,n)*.7);gl_FragColor=vec4(mix(k,uFogC,.28),a*.85);}`,{c:u(c)},{transparent:true,depthWrite:false,side:THREE.DoubleSide});own.push(g2,m);for(const[x,y,z,w,h]of l){const o=new THREE.Mesh(g2,m);o.position.set(x,y-h/2,z);o.scale.set(w*2,h,1);o.renderOrder=61;o.frustumCulled=false;g.add(o);}return m;},
  flock(n,hex,at,size){const q=new THREE.InstancedBufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,-.5,0,1,.1,0,0,.35,0,-1,.1,0]),3));q.setIndex([0,1,2,0,2,3]);const r=rng(n+size),a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=r();q.setAttribute('a',new THREE.InstancedBufferAttribute(a,4));q.instanceCount=n;const m=raw(flockVS,`uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}`,{uS:u(size),at:u(new THREE.Vector3(...at)),c:u(new THREE.Color(hex))},{side:THREE.DoubleSide});const o=new THREE.Mesh(q,m);o.frustumCulled=false;return K.add(o,q,m);},
  // little lights that go up from it
  rise(n,hex,at,size){const c=new THREE.Color(hex),r=rng(n),o=halos(n,(i,A,a,B,b,Q,q)=>{A[a]=at[0]+(r()-.5)*2*size;A[a+1]=at[1]+r()*size;A[a+2]=at[2]+r()*2;A[a+3]=r();B[b]=B[b+1]=.35+r()*.4;B[b+2]=.5+r()*.8;B[b+3]=size*1.6;Q[q]=c.r;Q[q+1]=c.g;Q[q+2]=c.b;},{rise:true,core:'1.4'});const m=o.material;m.vertexShader=m.vertexShader.replace('vec4 m=viewMatrix*vec4(p,1.);','vec4 m=viewMatrix*modelMatrix*vec4(p,1.);').replace(/p\.x\+=wrapX\(a\.x\);/,'');o.renderOrder=63;return K.add(o,m,o.geometry);},
  // something of paper, lit from inside
  night(o,hex,k){const t=o.material.uniforms.uTint.value,c=new THREE.Color(hex);t.setRGB(1+c.r*k*.6,1+c.g*k*.5,1+c.b*k*.4);},
  tick(f){ticks.push(f);}};
 MADE[name](K);
 g.userData.update=(dt,t,near)=>{for(const f of ticks)f(dt,t,near);};g.userData.dispose=()=>{for(const o of own)o.dispose?.();};return g;}
