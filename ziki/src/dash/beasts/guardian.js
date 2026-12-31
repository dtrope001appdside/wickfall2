// THE GUARDIAN: a temple that got up and runs. A bull-ape of living stone round a core of fire, with a bronze sun of blades behind its head,
// a ring in its nose, two broken columns on its back and a temple bell on its tail. It never touches anybody harder than a grandmother with a tissue.
import * as THREE from 'three';
import {BGeo,M,mix,mul,noise,sat,beastMat,createRig,reach,faceAll,palette,timeWave} from './kit.js';
import {J,NB,BODY,HIPS,CHEST,NECK,HEAD,JAW,AL,AR,LL,LR,TAIL,HEART,CHAIN,EAR,BROW,LID,LOW,L1,L2,K1,K2,APOLE,LPOLE} from './bones.js';
import {createHide,atHead} from './hide.js';
import {raw,U,FOG} from '../../gfx/shade.js';
import {heightAt,place,laneX,bit,WORLDS} from '../path.js';
import {createWreck,createRoad,createWall} from './wreck.js';
import {createBeams} from './kit.js';
import {createRide,GOLD,PAPER} from './ride.js';
import {clamp,damp,lerp,smooth} from '../../core/util.js';
const {sin,cos,PI,max,min,abs,sign}=Math,TAU=PI*2,V3=THREE.Vector3;
const GLOW={jungle:'#ff9a2a',forge:'#46e6ff',crystal:'#ff8a2a',sky:'#ff8424',storm:'#ff9a32',city:'#ffae3a'};

// ---- the gate it breaks out of. Its colours are the world's own
function gateGeo(low){const G=new BGeo(),A=[1,0,0],B=[0,1,0],T=[0,0,1];const n2=(P,k)=>noise(P[0]*.7+k,P[1]*.7,P[2]*.7+k),st=(k,ny,P)=>mul(mix(B,A,sat(.35+k*.55+ny*.3)),.72+.5*n2(P,3)),dk=(k,ny,P)=>mul(B,.45+.4*k+.2*n2(P,1)),tr=(k,ny)=>mul(T,.6+.4*k+.35*sat(ny));
 G.bone(0,()=>{
  // the floor in front of it, wide steps on both sides
  // stones laid by hand: darker where the towers stand on them, and a carved sun in the middle
  const near=(x,z)=>sat((11.2-z)/2.6)*sat((6.6-abs(x))/1.1)*.62+.38;const NXT=low?6:9,NZT=low?5:8,wx=12.8/NXT,wz=11.2/NZT;
  G.box([0,-.72,5.5],[0,0,0],[6.4,.6,5.6],dk,{b:.1});
  for(let a=0;a<NXT;a++)for(let b=0;b<NZT;b++){const x=-6.4+(a+.5)*wx,z=-.1+(b+.5)*wz+(a&1?wz*.0:0),q=noise(a*3.1+2,b*2.7),y=-.16+.05*(q-.5);if(Math.hypot(x,z-4.6)<2.5)continue;G.box([x,y,z],[(q-.5)*.02,0,(noise(a,b*2+9)-.5)*.02],[wx/2-.035,.14,wz/2-.035],(k,ny,P)=>{const s=near(x+P[0],z+P[2])*(.52+.42*q);return ny>.5?[.72*s,.42*s,(q>.72?.3:0)*s]:[0,.3,0];},{b:.05});}
  G.in(M(0,-.05,4.6),()=>{G.lathe([[2.62,-.12],[2.62,.03],[2.38,.05],[2.34,0],[0,.0]],{rad:low?18:30,c:t=>t<.55?[0,.18,.5]:[.4,.3,0]});for(let i=0;i<(low?10:16);i++){const a=i/(low?10:16)*TAU;G.box([sin(a)*1.72,.02,cos(a)*1.72],[0,a,0],[.13,.04,i&1?.34:.52],()=>[0,.12,.62],{b:.03,taper:.7});}G.lathe([[1.0,0],[1.0,.06],[.84,.07],[.8,.02]],{rad:18,c:()=>[0,.12,.6]});G.glow(()=>G.lathe([[.5,.02],[.46,.07],[0,.09]],{rad:14,c:t=>mul([1,1,1],.45+.5*t)}));});
  G.box([0,-1.6,6.5],[0,0,0],[9.4,.8,6.6],dk,{b:.2});for(const e of[-1,1])G.box([e*6.1,.2,5.4],[0,0,0],[.35,.36,5.6],tr,{b:.1});
  for(const e of[-1,1]){let y=-1;const W=[2.5,2.3,2.15,1.95];for(let i=0;i<4;i++){const h=1.7;G.box([e*(5.4+i*.06),y+h,11.4],[0,0,0],[W[i],h,2.3-.12*i],st,{b:.22});y+=h*2;if(i<3){G.box([e*(5.4+i*.06),y,11.4],[0,0,0],[W[i]+.16,.2,2.45-.12*i],tr,{b:.08});}}
   G.box([e*5.6,y+.35,11.4],[0,0,0],[2.3,.4,2.4],tr,{b:.12});for(let i=0;i<3;i++)G.box([e*(4.3+i*1.3),y+1.2,11.2],[0,0,0],[.38,.55,.5],st,{b:.1,taper:.7});
   // side wings that step down
   G.box([e*9.6,2.6,12.2],[0,0,0],[1.9,3.8,1.8],st,{b:.25});G.box([e*9.6,6.6,12.2],[0,0,0],[2.1,.28,2],tr);G.box([e*12.7,1.2,12.6],[0,0,0],[1.5,2.6,1.5],dk,{b:.25});
   // fire bowls
   G.box([e*4.9,1.1,8.2],[0,0,0],[.4,1.1,.4],st,{taper:.7});G.in(M(e*4.9,2.2,8.2),()=>{G.lathe([[.2,0],[.74,.34],[.82,.62],[.55,.5]],{rad:10,c:(t,a,n)=>mul(T,.7+.5*sat(n)),s:()=>1});G.glow(()=>G.lathe([[.5,.45],[.42,.95],[.2,1.5],[0,2.05]],{rad:7,wob:.2,c:t=>mul([1,1,1],2.4-1.2*t)}));});
   // carved lines of light on the towers
   G.glow(()=>{for(let i=0;i<3;i++){const y0=1+i*3.3;G.box([e*5.45,y0+.8,8.95+i*.12],[0,0,0],[.9,.07,.05],()=>[.9,.9,.9],{b:.01});G.box([e*5.45,y0-.1,8.95+i*.12],[0,0,0],[.07,.75,.05],()=>[.9,.9,.9],{b:.01});G.box([e*5.45-.75,y0-.3,8.95+i*.12],[0,0,0],[.07,.5,.05],()=>[.9,.9,.9],{b:.01});G.box([e*5.45+.75,y0-.3,8.95+i*.12],[0,0,0],[.07,.5,.05],()=>[.9,.9,.9],{b:.01});}});}
  // the lintel with the face of the guardian
  G.box([0,8.7,11.2],[0,0,0],[3.5,1.5,1.9],st,{b:.2});G.box([0,7.15,11.2],[0,0,0],[3.6,.24,2.1],tr);G.box([0,10.4,11.2],[0,0,0],[3.9,.3,2.2],tr);G.box([0,12,11.3],[0,0,0],[2.5,1.3,1.6],st,{b:.25,taper:.8});G.box([0,13.5,11.3],[0,0,0],[2.2,.28,1.7],tr);
  G.box([0,8.9,9.15],[.1,0,0],[.75,1,.4],tr,{taper:1.25,s:1});G.box([0,8.35,8.7],[.1,0,0],[.36,.5,.35],tr,{taper:.8,s:1});for(const e of[-1,1]){G.horn([[e*.7,9.4,9.1],[e*1.7,9.5,8.9],[e*2.3,10.2,8.6],[e*2.1,11,8.3]],.34,(t,n)=>mul(T,.8+.5*sat(n)),{rad:7,seg:9,s:1,pw:1.5});G.glow(()=>G.in(M(e*.42,9.1,8.72,0,0,-e*.35),()=>G.lump({r:[.24,.12,.1],d:1,amp:0,c:()=>[2.2,2.2,2.2]})));}
  for(let i=-5;i<=5;i++){const a=i*.3;G.box([sin(a)*1.9,9.6+cos(a)*1.9,9.35],[0,0,-a],[.14,i&1?.5:.8,.08],tr,{taper:.3,s:1,b:.05});}
  // the dark inside
  G.glow(()=>{const d=()=>[.012,.014,.022];G.box([0,3.4,16],[0,0,0],[4,4,.2],d);for(const e of[-1,1])G.box([e*3.2,3.4,13],[0,0,0],[.2,4,3],d);G.box([0,7.1,13],[0,0,0],[4,.2,3],d);G.box([0,-.05,13.4],[0,0,0],[4,.12,3],d);});});
 // two doors, each hinged on its outer edge
 for(const[b,e]of[[1,1],[2,-1]])G.bone(b,()=>{G.box([e*1.45,3.45,0],[0,0,0],[1.45,3.45,.3],dk,{b:.12});for(const y of[.7,3.4,6.2])G.box([e*1.45,y,-.12],[0,0,0],[1.47,.2,.32],tr,{b:.06,s:1});G.in(M(e*2.55,3.4,-.42),()=>{G.tube(Array.from({length:11},(_,i)=>{const a=i/10*TAU;return new V3(sin(a)*.42,-.42+cos(a)*.42,0);}),()=>.08,{rad:5,seg:12,c:()=>T,s:()=>1});});G.glow(()=>{for(const y of[1.6,2.5,4.5,5.3])G.box([e*1.3,y,-.32],[0,0,e*.3*(y>3?1:-1)],[.7,.05,.04],()=>[1.1,1.1,1.1],{b:.01});});});
 return G.build();}

const EYELIGHT=`uniform float uK,uHorn,uSeed,uT;uniform vec3 uGl;uniform vec2 uAt;varying vec2 v;
void main(){vec2 p=v;float e=sign(uAt.x),s,l=0.;
 // what stands so near takes the light from the edge of the way
 {vec2 q=vec2((p.x-e*4.4)*.6,(p.y-uAt.y-.6)*.24);s=exp(-dot(q,q)*2.2)*.6*uHorn;}
 // two beams from its eyes: they come in from the side and sweep over the stones round Ziki
 for(int i=0;i<2;i++){float f=float(i)-.5;vec2 a=vec2(uAt.x*.8,uAt.y-1.6+f*1.1),b=vec2(sin(uT*1.1+uSeed)*1.1,3.2+f*2.2+sin(uT*.8)*1.2-1.);vec2 d=normalize(b-a),q=p-a;float t=dot(q,d),L=length(b-a),w=.28+.10*t;float x=dot(q,vec2(-d.y,d.x));l+=exp(-x*x/(w*w))*smoothstep(0.,2.5,t)*smoothstep(L+2.8,L-1.,t)*.55+exp(-dot((p-b)*vec2(.9,.6),(p-b)*vec2(.9,.6)))*.5;}
 gl_FragColor=vec4(uGl*l*.62*uK,s*uK*(1.-min(l*.6,1.)));}`;

const WARM=new THREE.Color('#ffb648').multiplyScalar(1.5),SOFT=new THREE.Color('#a8dcff').multiplyScalar(.55); // THEN: a warm heart, soft eye light on the ground
export function createGuardian(ctx,env,fx){const {scene,root}=env,low=env.quality==='low',{puffs,chunks,cue}=fx,TINT={dust:'#cdb892',stone:'#8d968f'};
 const g=createHide(scene,low?2:env.quality==='mid'?1:0,{cast:!low}),m=g.m,tide=timeWave(m),n=g.nodes;
 // the bones, each hung on its parent at the place where its joint lies in the sculpted body
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),mir=(a,e)=>[a[0]*e,a[1],a[2]],bone=(i,p,at,from)=>g.bone(i,p,...sub(at,from)),HJ=J.HEAD,CH=J.CHEST;
 bone(BODY,null,J.BODY,[0,0,0]);bone(HIPS,BODY,J.HIPS,J.BODY);bone(CHEST,BODY,CH,J.BODY);bone(NECK,CHEST,J.NECK,CH);bone(HEAD,NECK,HJ,J.NECK);bone(JAW,HEAD,atHead(J.JAW),HJ);bone(HEART,CHEST,[0,2.35,-2.02],CH);
 for(const e of[-1,1]){const s=e>0?1:0,A=e>0?AR:AL,B=e>0?LR:LL;bone(A,CHEST,mir(J.S,e),CH);g.bone(A+1,A,0,-L1,0);g.bone(A+2,A+1,0,-L2,0);g.bone(A+3,A+2,0,-.16,-.58);bone(B,HIPS,mir(J.H,e),J.HIPS);g.bone(B+1,B,0,-K1,0);g.bone(B+2,B+1,0,-K2,0);
  bone(EAR+s,HEAD,mir(atHead(J.EARS),e),HJ);bone(BROW+s,HEAD,mir(atHead(J.BROWS),e),HJ);bone(LID+s,HEAD,mir(atHead(J.EYE),e),HJ);bone(LOW+s,HEAD,mir(atHead(J.EYE),e),HJ);bone(CHAIN+s,CHEST,[e*.52,2.42,-1.98],CH);}
 bone(TAIL,HIPS,J.T,J.HIPS);for(let i=1;i<4;i++)g.bone(TAIL+i,TAIL+i-1,0,0,J.TL);scene.add(g.o);g.o.rotation.order='YXZ';
 {g.o.updateMatrixWorld(true);const q0=new THREE.Quaternion(),t=new V3(),p=new V3();for(const[e,A,B]of[[-1,AL,LL],[1,AR,LR]]){reach(n[A],n[A+1],t.set(...mir(J.W,e)),p.set(...mir(APOLE,e)),L1,L2);faceAll(n[A+2],q0);reach(n[B],n[B+1],t.set(...mir(J.N,e)),p.set(...mir(LPOLE,e)),K1,K2);faceAll(n[B+2],q0);}g.bind();}
 // the gate
 const gm=beastMat({bones:1}),gate=createRig(scene,gateGeo(low),gm);const g0=gate.bone(0,null),D1=gate.bone(1,0,-2.9,0,9.9),D2=gate.bone(2,0,2.9,0,9.9);root.add(gate.o);
 // light and shadow on the way
 const NZ=10,dg=new THREE.PlaneGeometry(9.5,17,4,NZ);dg.rotateX(-PI/2);const dm=raw(`uniform vec2 uBend;uniform vec3 uCam;varying vec2 v;void main(){v=vec2(position.x,position.z);vec4 w=modelMatrix*vec4(position,1.);float bz=max(uCam.z-w.z-6.,0.);w.xy+=uBend*bz*bz;gl_Position=projectionMatrix*viewMatrix*w;gl_Position.z-=.0008*gl_Position.w;}`,EYELIGHT,{uK:{value:0},uHorn:{value:1},uSeed:{value:0},uGl:{value:new THREE.Color()},uAt:{value:new THREE.Vector2()}},{transparent:true,depthWrite:false});dm.blending=THREE.CustomBlending;dm.blendSrc=THREE.OneFactor;dm.blendDst=THREE.OneMinusSrcAlphaFactor;const decal=new THREE.Mesh(dg,dm);decal.frustumCulled=false;decal.renderOrder=1;scene.add(decal);
 // ---- what a pose can say. Points for hands and feet are measured from its own middle on the ground, facing -z
 const NUM=['y','z','pitch','roll','hipP','chestP','chestY','neckP','neckY','headP','headY','headR','jaw','sun','eye','lp','rp','lc','rc','tail','brow','low','ear','tx'],P={},Q={};for(const k of NUM)P[k]=Q[k]=0;const H=['hl','hr','fl','fr'].map(()=>[new V3(),new V3()]);
 const rest=()=>{for(const k of NUM)Q[k]=0;Q.eye=1;{const k=A?.then||0;Q.brow=lerp(-.9,.55,k);Q.low=lerp(.35,.30,k);Q.ear=lerp(-.7,.35,k);}H[0][1].set(-1.45,.42,-1.5);H[1][1].set(1.45,.42,-1.5);H[2][1].set(-.85,.3,1.7);H[3][1].set(.85,.3,1.7);};let A=null;rest();for(const k of NUM)P[k]=Q[k];for(const h of H)h[0].copy(h[1]);
 A={mode:'hide',t:0,ph:0,x:0,y:0,z:14,yaw:0,side:-1,swipe:9,swipeT:0,hit:[0,0],ready:false,world:-1,gateOn:true,blink:3,near:0,slam:0,kx:0,sideT:0,off:0,pose:null,cut:0,fallY:0,s:1,cross:0,turnDir:0,crashed:false,rt:0,rock:0};
 const tv=new V3(),tw=new V3(),pole=new V3(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),eu=new THREE.Euler(0,0,0,'YXZ'),fwdv=new V3();
 const scenePt=(x,y,z,o)=>o.set(x,y,z).applyMatrix4(g.o.matrixWorld);
 function apply(dt,rate){const k=1-Math.exp(-rate*dt);for(const q of NUM)P[q]+=(Q[q]-P[q])*k;for(const h of H)h[0].lerp(h[1],k);
  g.o.rotation.set(A.rx,A.yaw,A.rz);g.o.position.set(A.x,A.y,A.z);if(A.rx||A.rz){tv.set(0,2.5*A.s,0).applyEuler(g.o.rotation);g.o.position.x-=tv.x;g.o.position.y+=2.5*A.s-tv.y;g.o.position.z-=tv.z;}g.o.scale.setScalar(A.s);n[BODY].position.set(0,J.BODY[1]+P.y,J.BODY[2]+P.z);n[BODY].rotation.set(P.pitch,0,P.roll);n[HIPS].rotation.set(P.hipP,0,-P.roll*.4);n[CHEST].rotation.set(P.chestP,P.chestY,0);n[NECK].rotation.set(P.neckP,P.neckY,0);n[HEAD].rotation.set(P.headP,P.headY,P.headR);n[JAW].rotation.set(-P.jaw*.62,0,0);
  soft(dt);
  g.o.updateMatrixWorld(true);
  for(let i=0;i<2;i++){const b=i?AR:AL,e=i?1:-1;scenePt(H[i][0].x,H[i][0].y,H[i][0].z,tv);if(WH[i].k>.001)tv.lerp(WH[i].v,WH[i].k);if(A.keep&&!WH[i].roll)outside(tv,.6*A.s);pole.set(e*APOLE[0],APOLE[1],APOLE[2]).applyAxisAngle(U0,A.yaw);reach(n[b],n[b+1],tv,pole,L1*A.s,L2*A.s);eu.set(i?P.rp:P.lp,A.yaw-e*.12+(WH[i].yaw||0),WH[i].roll*(i?1:-1));n[b+2].scale.setScalar(WH[i].big||1);faceAll(n[b+2],qa.setFromEuler(eu));n[b+3].rotation.set(-(i?P.rc:P.lc),0,0);
   const l=i?LR:LL;{/* the ball of the foot is where the pose wants it; the heel stands above and behind, and lifts as the leg pushes */const f=H[2+i][0],k=clamp((f.z-1.25)*.42+(f.y-.3)*.35,-.35,.95),c=cos(k),s=sin(k),y=J.N[1]-J.F[1],z=J.N[2]-J.F[2];scenePt(f.x,f.y-.08+y*c+z*s,f.z+z*c-y*s,tv);eu.set(-k,A.yaw,0);}pole.set(e*LPOLE[0],LPOLE[1],LPOLE[2]).applyAxisAngle(U0,A.yaw);reach(n[l],n[l+1],tv,pole,K1*A.s,K2*A.s);faceAll(n[l+2],qa.setFromEuler(eu));}g.pack();}
 // ---- what follows by itself: lids, brows, ears, tail, chains, and the wind in mane and cloth. S: a weight on a spring for each
 const SP={x:0,vx:0,y:0,vy:0,ox:0,oy:0,on:false},lookAt=new V3();
 function soft(dt){const h=min(dt,.034);{const x=A.x+P.headY*1.2+P.neckY,y=g.o.position.y+P.y+P.headP*-.8;if(!SP.on){SP.on=true;SP.ox=x;SP.oy=y;}const ax=clamp((SP.ox-x)/max(h,.004)*.06,-.7,.7),ay=clamp((SP.oy-y)/max(h,.004)*.09,-.8,.8);SP.ox=x;SP.oy=y;SP.vx+=((ax-SP.x)*150-SP.vx*11)*h;SP.x+=SP.vx*h;SP.vy+=((ay-SP.y)*170-SP.vy*11)*h;SP.y+=SP.vy*h;}
  m.uniforms.uFlow.value.set(clamp(SP.x,-.8,.8),clamp(SP.y+P.sun*.5,-.7,.8),1,1);const k=A.then||0,sad=A.sad||0;
  A.blink-=dt;if(A.blink<-.13)A.blink=1.6+Math.random()*3.2;const bl=A.blink<0?1-abs(A.blink+.065)/.065:0,open=clamp(P.eye,.05,1.7);
  for(let i=0;i<2;i++){const e=i?1:-1;
   // upper lid: its rim falls when it is shut; the roll tells the mood: inner side low is anger, outer side low is sorrow
   const up=lerp(lerp(-.55,.50+.28*(open-1),smooth(open))-.20*max(0,-P.brow)*(1-sad),-.62,bl),mood=clamp(P.brow,-1.2,1)*(1-sad)+sad*1.1;n[LID+i].rotation.set(up+.10*mood,-e*.36,e*(mood<0?-mood*.62:mood*-.10-sad*.42));n[LOW+i].rotation.set(lerp(-.70,-.20,clamp(P.low+.25*(1-min(open,1)),0,1))+.35*bl,-e*.36,e*.05);
   const br=n[BROW+i],b=atHeadB[i];br.position.set(b[0]-e*.03*max(0,-mood),b[1]+(mood<0?mood*.075:mood*.075)+.05*(open-1),b[2]);br.rotation.set(0,0,e*(mood<0?-mood*.42:mood*-.10-sad*.42));
   n[EAR+i].rotation.set(-SP.y*.5+.1*sin(T1*2.3+i),e*(-.55*max(0,-P.ear)-.1),e*(P.ear*.42+.28*SP.y-.3*sad+.10*sin(A.ph*TAU+i))-SP.x*.4);
   n[CHAIN+i].rotation.set(clamp(-P.pitch-P.chestP+SP.y*.9+.18*sin(A.ph*TAU-1+i),-1,1),0,SP.x*1.1+.12*sin(A.ph*TAU*.5+i));}
  for(let i=0;i<4;i++){const w=A.ph*TAU;n[TAIL+i].rotation.set(clamp(.10-P.tail*[.30,.34,.16,-.28][i]+.10*sin(w-i*.9)-P.pitch*.4*(i<1),-1,1),(sin(w*.5+i*-.85)*.24+P.tx*.3)*(1+.4*i*k)-SP.x*.25,0);}
  // the eyes find whom they look at
  {const w=n[HEAD].matrixWorld;lookAt.set(0,A.mode==='ride'?3.6:1.2,A.mode==='ride'?-.6:0);if(A.gazeAt)lookAt.copy(A.gazeAt);tw.copy(lookAt).applyMatrix4(IM.copy(w).invert());const l=max(.6,abs(tw.z));const gx=tw.z<.6?clamp(tw.x/l,-.42,.42):sign(tw.x)*.42,gy=clamp((tw.y-.2)/l,-.30,.30),G_=m.uniforms.uGaze.value;G_.x=damp(G_.x,gx,14,dt);G_.y=damp(G_.y,gy,14,dt);G_.z=damp(G_.z,lerp(.34,.42,sad)+.05*sin(T1*1.3),6,dt);}}
 const IM=new THREE.Matrix4(),atHeadB=[-1,1].map(e=>sub(mir(atHead(J.BROWS),e),HJ));
 const U0=new V3(0,1,0),WH=[{k:0,v:new V3(),roll:0},{k:0,v:new V3(),roll:0}];
 // ---- what the camera sees. The middle of the picture belongs to the way: neither horn nor fist may come nearer than KEEP
 const F={x:0,z:5.3,tw:1.13,port:false,Dt:7.9,D:7,s:1.15,th:.95},KEEP=.64;
 function frame(){const c=ctx.gfx.camera;F.port=c.aspect<1;F.tw=max(Math.tan(clamp(c.fov,60,95)*PI/360)*c.aspect,.3);F.x=clamp(c.position.x,-2.4,2.4);F.z=clamp(c.position.z,4.2,8);F.Dt=F.port?7.4:11;F.D=F.Dt/F.tw;F.s=F.port?.86:1.06;F.th=F.port?.8:.95;}
 const HT=[2,3,4,5].map(i=>sub(atHead(J.HORN[i]),HJ)),edge=(z,k=KEEP)=>max(k*F.tw*(F.z-z),0);
 const outside=(p,r)=>{const e=A.side;if(p.z>F.z-1)return;const l=F.x+e*(edge(p.z)+r);if((p.x-l)*e<0)p.x=l;};
 // one paw through one stride. duty: how much of it on the ground
 const paw=(h,ph,z0,z1,x,y0,lift,duty)=>{ph=((ph%1)+1)%1;if(ph<duty){h.set(x,y0,lerp(z0,z1,ph/duty));return 0;}const u=(ph-duty)/(1-duty);h.set(x*(1+.16*sin(PI*u)),y0+lift*Math.pow(sin(PI*Math.pow(u,.85)),1.2),lerp(z1,z0,smooth(u)));return u;};
 function step(i,hard=1){const h=n[[AL,AR,LL,LR][i]+2];tv.setFromMatrixPosition(h.matrixWorld);if(tv.z>12)return;tv.y=A.y+.1;if(!(A.palm>0))puffs.burst('dust',tv,low?3:5,{spread:.7,sp:3.4*hard,up:2.2*hard,life:.75,s0:.35,s1:1.5*hard,c:TINT.dust,vz:-5});if(!low)chunks.burst(tv,2,{sp:4,up:5,s:.16,c:TINT.stone,floor:A.y,vz:0,life:.7});if(i<2)cue('step',{gain:.35+.5*A.near});}
 // the same gallop for a body that looks at Ziki while it runs along the way
 const along=(h,ph,go,x,z,y0,lift,duty)=>{const c=cos(A.yaw),s=sin(A.yaw);ph=((ph%1)+1)%1;let u,y=y0,k=0;if(ph<duty)u=lerp(go,-go,ph/duty);else{k=(ph-duty)/(1-duty);u=lerp(-go,go,smooth(k));y+=lift*sin(PI*Math.pow(k,.85));}h.set(x+s*u,y,z-c*u);return k;};
 function bound(dt,v){const f=1.6+v*.02,o=A.ph;A.ph=(A.ph+dt*f)%1;const p=A.ph,w=p*TAU,go=1.5,e=A.side;rest();
  const a=along(H[0][1],p,go,-1.55,-1.3,.42,1.7,.34),b=along(H[1][1],p-.16,go,1.55,-1.3,.42,1.7,.34);along(H[2][1],p-.52,1.2,-1,1.2,.3,.8,.34);along(H[3][1],p-.64,1.2,1,1.2,.3,.8,.34);
  Q.lp=a?lerp(-1.1,.3,smooth(a)):0;Q.rp=b?lerp(-1.1,.3,smooth(b)):0;Q.lc=a?.7*sin(PI*a):0;Q.rc=b?.7*sin(PI*b):0;
  Q.y=.42*cos(w-.8*TAU);Q.pitch=.1*sin(w-.55*TAU);Q.roll=e*.08*sin(w-.5*TAU);Q.chestP=.12*sin(w-.5*TAU);Q.hipP=-.2*sin(w-.5*TAU);Q.jaw=.3+.2*sin(w);Q.sun=.05+.05*sin(w+1);Q.tail=.35+.3*sin(w);
  {const l=(a,d)=>{a=((a%1)+1)%1;return a<d?sin(PI*a/d):-.4*sin(PI*(a-d)/(1-d));};m.uniforms.uFlex.value.set(l(p,.34),l(p-.15,.34),l(p-.52,.34),l(p-.63,.34));}
  {let k=-Math.atan2(F.x-A.x,A.z-F.z)-A.yaw;k=clamp(Math.atan2(sin(k),cos(k)),-1.75,1.75);Q.chestY=k*.22;Q.neckY=k*.36;Q.headY=k*.42+e*.08*sin(T1*.9);} // it looks at the one who watches, with both eyes
  Q.headR=e*(.05*sin(w)-.04);Q.neckP=-.05;Q.headP=-.14+.06*sin(w*2);
  for(const[i,q]of[[0,0],[1,.16]])if((o<q||o>q+.5)&&p>=q&&p<q+.5){step(i);if(A.near>.8&&A.z<4)ctx.gfx.shake(.15);}
  for(const[i,q]of[[2,.52],[3,.64]])if(o<q&&p>=q&&A.z<4)step(i,.6); // the hind feet throw up less
  // breath: two clouds at every bound
  if(o<.5&&p>=.5&&A.near>.5&&A.z<4){n[JAW].getWorldPosition(tv);tw.set(0,-.1,-1.5*A.s).applyQuaternion(n[JAW].getWorldQuaternion(qa));tv.add(tw);for(let i=0;i<(low?1:3);i++)puffs.add('dust',tv.x,tv.y,tv.z,tw.x*1.4+(Math.random()-.5),tw.y+.6,tw.z*1.4-R0.v*.75,.7,.16,.75,'#ffe6cc',1.5,1.6);if(!low)puffs.burst('spark',tv,3,{spread:.2,sp:2,up:1.6,life:.6,s0:.09,s1:.03,c:GLOW[WORLDS[A.world]],vz:-R0.v*.7});}}
 let T1=0,R0={v:16};
 function gallop(dt,v){const f=1.75+v*.024,o=A.ph;A.ph=(A.ph+dt*f)%1;const p=A.ph,w=p*TAU,go=min(1.75,v*.32/f*.5);rest();
  const a=paw(H[0][1],p,-go-1.25,go-1.0,-1.45,.42,1.35,.32),b=paw(H[1][1],p-.13,-go-1.25,go-1.0,1.45,.42,1.35,.32);paw(H[2][1],p-.52,-.55,2.0,-.95,.3,.8,.32);paw(H[3][1],p-.62,-.55,2.0,.95,.3,.8,.32);
  Q.lp=a?lerp(-1.25,.35,smooth(a)):0;Q.rp=b?lerp(-1.25,.35,smooth(b)):0;Q.lc=a?.7*sin(PI*a):0;Q.rc=b?.7*sin(PI*b):0;
  Q.y=.3*cos(w-.8*TAU);Q.pitch=.17*sin(w-.55*TAU);Q.chestP=.16*sin(w-.5*TAU);Q.hipP=-.24*sin(w-.5*TAU);Q.neckP=-Q.pitch*.7-.05;Q.headP=-Q.chestP*.7+.06*sin(w*2);Q.jaw=.28+.18*sin(w);Q.sun=.06+.05*sin(w+1);Q.tail=.35+.3*sin(w);
  for(const[i,q]of[[0,0],[1,.13]])if((o<q||o>q+.5)&&p>=q&&p<q+.5)step(i);}
 const mode=(k)=>{A.mode=k;A.t=0;};
 function tint(w){A.world=w;const name=WORLDS[w];m.uniforms.uGl.value.set(GLOW[name]).multiplyScalar(1.25);dm.uniforms.uGl.value.set(GLOW[name]);}
 // ---- beside the way: it runs on a road that rises for it, and looks at Ziki all the time
 const PAL0={top:'#b8a878',side:'#7d7358',trim:'#c98a3a',glow:'#ffe27a'},WHITE=new THREE.Color(3,3.4,4),wreck=fx.wreck=createWreck(low,fx,root,ctx.gfx.camera),road=createRoad(root,low),wall=createWall(root,low,ctx.gfx.camera),bolts=createBeams(scene,low?60:110),WET={0:'#dff8f0',1:'#ff8a3a',2:'#a8f0ff',3:'#ffffff',4:'#e0f4ff',5:'#ffd07a'},FIRE=['#ff5a7a','#ffd84a','#5fd0ff','#8ff08a','#c88aff','#ff9a4a','#ffffff'];
 const HOW=['wall','rise','wall','drop','rise','wall'],END=['tumble','sink','spin','coyote','bolt','rocket'];
 // the side it may be on: never the one that Ziki has to turn to
 const toEnd=R=>R.sec.d0+R.sec.len-R.d,bad=(R,e)=>R.sec.turn&&toEnd(R)<42&&(R.sec.turn===2||R.sec.turn===e),side=(R,e)=>bad(R,e)&&!bad(R,-e)?-e:e;
 // nothing that Ziki must see on this side for the next 36 metres
 const clearSide=(R,e)=>{const S=R.sec;if(S.turn&&toEnd(R)<36)return false;const b=e>0?4:1;for(const o of S.obs)if(!o.done&&o.d>R.d-2&&o.d-R.d<36&&o.lanes&b)return false;return true;};
 const boom=(k=1,col)=>{/* no dust before the face while it holds out its hand */if(!(A.palm>0))puffs.burst('dust',tv,low?5:Math.round(9*k),{spread:1.4*k,sp:4.5*k,up:5*k,life:.95,s0:.55,s1:2.2*Math.min(k,1.25),c:col||TINT.dust,vx:A.side*(3+4*k),vz:-R0.v*.75});chunks.burst(tv,low?4:Math.round(8*k),{sp:6,up:9,s:.32,c:TINT.stone,vx:A.side*3,vz:-R0.v*.7,floor:-30});};
 function hunt(e,R,V){if(e.again){A.hot=1;A.world0=e.w??R.sec.world;A.actIn=1.6;return;}A.palm=0;A.paws=e.paws||null;A.kind=e.how||'';if(e.how==='block')return drop(e,R);A.side=e.how==='duo'?-1:side(R,e.side||A.side);A.to=A.side;A.hot=1;A.world0=e.w??R.sec.world;A.how=e.how==='duo'&&HOW[A.world0]!=='wall'?'rise':HOW[A.world0];mode('enter');A.near=1;A.hit1=A.hit2=0;A.act=null;A.actIn=.9;A.blink=3;cue('rumble',{gain:.9});if(A.how==='wall'){frame();A.wd=min(R.d+R.v*.42+max(4,F.D-F.z+3),R.sec.d0+R.sec.len-2);wall.stand(R.P.at(A.wd),A.wd,A.side,A.world0,{x:F.port?5.4:6.2});tv.set(A.side*7,0,R.d-A.wd);boom(.7);}}
 // ---- the other two ambushes (run.js `another`): what is dangerous are the marks on the way (props.js pawMark), here comes what belongs to them
 const till=(o,R)=>(o.d-R.d)/max(R.v*R.dip,9),laneAt=(o,R)=>{let x=0,k=0;for(let l=0;l<3;l++)if(o.lanes&bit(l)){x+=laneX(l);k++;}return x/k-R.x;};
 function crack(x,z,R,k=1){tv.set(x,A.y+.15,z);puffs.burst('dust',tv,low?5:12,{spread:1.2,sp:7*k,up:2.6*k,life:.55,s0:.4,s1:1.5*k,c:TINT.dust,vz:R.v*.85});chunks.burst(tv,low?4:11,{sp:7,up:9,s:.26,c:TINT.stone,floor:0,vz:R.v*.6,life:.9});puffs.burst('spark',tv,low?4:12,{spread:.8,sp:9,up:6,life:.5,s0:.2,s1:.04,c:['#ff5ad0','#ffb0f0','#ffffff'],grav:-12,vz:R.v*.5});ctx.gfx.shake(.6*k);cue('step',{gain:1});cue('smash',{gain:.7});}
 // one: out of the sky, before Ziki on the way. It backs away in front of them, face to face, snaps once, and bows its head
 function drop(e,R){A.side=side(R,R.x>0?-1:1);A.to=A.side;A.hot=1;A.world0=e.w??R.sec.world;A.near=1;A.act=null;A.hit1=A.hit2=A.hit3=0;A.off=0;mode('block');A.x=0;A.yaw=PI;A.z=-17;A.y=30;A.blink=3;cue('whoosh',{gain:1});cue('rumble',{gain:.8});}
 function block(dt,T,R,V,S,dn){const t=A.t,v=max(R.v*R.dip,9),port=F.port,o=A.paws?.[0],s=o?till(o,R):-9,far=port?-13.5:-12;A.keep=false;A.near=1;g.visible=true;A.s=damp(A.s,port?1.0:1.12,6,dt);m.uniforms.uFill.value=damp(m.uniforms.uFill.value,1.5,5,dt);
  if(A.off>0){ // it makes room: one leap to the side, and it runs there as always
   A.off+=dt;const q=clamp((A.off)/.5),u=smooth(q),e=A.side,X=F.x+e*(.86*F.Dt+A.s*2.3*sin(F.th)),Z=F.z-F.D+A.s*2.3*cos(F.th);bound(dt,v);A.x=lerp(A.x0,X,u);A.z=lerp(A.z0,Z,u);A.yaw=lerp(PI*e,e*F.th,u);A.y=dn(A.z)+3.4*sin(PI*q);Q.pitch+=.3*sin(PI*q);if(q>.6)road.need(S,R.d-A.z,e,12);if(q>=1){A.off=0;A.ox=0;mode('chase');}return 0;}
  const fall=clamp(t/.46);bound(dt,v);Q.eye=1.4;Q.jaw=.55+.2*sin(A.ph*TAU);Q.headY*=.4;Q.neckY*=.4;Q.sun=.3;
  if(fall<1){A.z=lerp(-19,far,fall);A.x=0;A.y=dn(A.z)+30*(1-fall*fall);Q.jaw=1;H[0][1].set(-2.7,3.6,-2);H[1][1].set(2.7,3.8,-2);H[2][1].set(-1.2,.8,1.6);H[3][1].set(1.2,.8,1.6);Q.lp=Q.rp=.8;return 0;}
  if(!A.hit1){A.hit1=1;A.y=dn(A.z);crack(-2,A.z+2,R,1.2);crack(2,A.z+2,R,1.2);ctx.gfx.shake(1);cue('crash',{gain:1});cue('roar',{gain:1});const d=R.d-A.z;for(const e of[-1,1])wreck.hit(V,S,d-6,d+8,e,5.2,12);}
  const land=smooth((t-.46)/.3);Q.y-=.9*(1-land);Q.pitch-=.2*(1-land);
  // the snap: it draws back, the jaws shoot forward into the lane that is marked, and close
  let tx=-R.x*.8+.5*sin(T*2.1),tz=far;if(s>.62||s<0)A.lx=null;
  if(s>0&&s<.95){const lx=laneAt(o,R),w=smooth((.95-s)/.4)*(1-smooth((.50-s)/.08)),f=smooth((.50-s)/.14)*(1-smooth((.20-s)/.14));tx=lerp(tx,lx,smooth((.95-s)/.35));tz=lerp(far-1.6*w,-s*v-3.6,f);Q.jaw=s>.30?.5+.75*w+.7*f:.02;Q.neckP+=.3*w-.42*f;Q.headP+=.34*w-.05*f;Q.y-=.6*f+.2*w;Q.pitch+=.16*w-.18*f;Q.sun+=.4*w;Q.ear=-1;if(s<.30&&!A.hit2){A.hit2=1;crack(lx,-s*v,R,.9);n[JAW].getWorldPosition(tv);puffs.burst('spark',tv,low?6:16,{spread:.5,sp:8,up:4,life:.5,s0:.2,s1:.05,c:GLOW[WORLDS[A.world]],vz:-R.v*.4});cue('growl',{gain:.9});}
   A.z=damp(A.z,tz,f>.02?30:9,dt);A.x=damp(A.x,tx,f>.02?16:9,dt);}
  else{
   // NOW! The head goes down to the stones before Ziki's feet, the eyes are of the other time
   const ask=A.palm>0;if(ask){A.palm-=dt;if(R.reach)A.palm=max(.02,min(A.palm,R.reach.t));}const k=A.bow=damp(A.bow||0,ask?1:0,ask?9:12,dt);if(ask)tx=0;tz=lerp(far,port?-9.6:-8.2,k);
   if(k>.01){const b=1+sin(TAU*A.t*2.6);Q.y-=1.0*k;Q.pitch-=.30*k;Q.neckP-=.50*k;Q.headP=lerp(Q.headP,.30+.05*b,k);Q.jaw*=1-.9*k;Q.headR+=.16*sin(T*2.4)*k;Q.brow=lerp(Q.brow,.9,k);Q.ear=lerp(Q.ear,.6,k);Q.low=lerp(Q.low,.7,k);Q.tail=1;Q.sun+=.2*k;m.uniforms.uEyeT.value=k>.4?1:0;
    n[HEAD].getWorldPosition(tv);if(Math.random()<dt*(low?18:44)*k)puffs.add('spark',tv.x+(Math.random()-.5)*3,tv.y-.4,tv.z+1,(Math.random()-.5)*1.6,1.6+Math.random()*2.4,0,.8,.24,.05,Math.random()<.6?'#9fe4ff':'#ffd060',0,1);if(!R.over&&k>.5&&(A.pulse=(A.pulse||0)-dt)<0){A.pulse=.28;puffs.add('spark',tv.x,tv.y+.2,tv.z+1.2,0,.4,0,.45,.6,2.4,'#8fdcff',0,1);cue('bell',{gain:.35});}}
   A.z=damp(A.z,tz,6,dt);A.x=damp(A.x,tx,7,dt);}
  A.yaw=PI;A.y=damp(A.y,dn(A.z),18,dt);
  if(Math.random()<dt*22){tv.set(A.x+(Math.random()<.5?-1.4:1.4),A.y+.1,A.z-1);puffs.burst('dust',tv,1,{spread:.6,sp:3,up:2,life:.7,s0:.4,s1:1.6,c:TINT.dust,vz:R.v*.3});}
  if(tide.to&&t>.6||!(A.palm>0)&&t>1&&(!(R.hunt>0)||s<-.75&&!R.reach&&A.hit3))leave(R);return .3;}
 const leave=R=>{if(A.mode!=='block'||A.off>0)return;A.side=A.to=side(R,A.side);A.off=.001;A.x0=A.x;A.z0=A.z;A.palm=0;A.bow=0;};
 // two: it strikes on the left, leaps over the way, strikes on the right, and there it holds out its hand
 const HIT=.34;
 function duo(dt,T,R,V,S,dn){const v=max(R.v*R.dip,9),[a,b]=A.paws,s1=till(a,R),s2=till(b,R),second=s1<-.06,o=second?b:a,s=second?s2:s1,e=second?1:-1,f=e>0?0:1,W=WH[f];A.keep=false;A.near=1;g.visible=true;A.s=damp(A.s,1.28,9,dt);m.uniforms.uFill.value=damp(m.uniforms.uFill.value,.8,8,dt);m.uniforms.uNear.value=.014;/* before the marks on the ground: no light of theirs may shine through the paw */const gapT=till(b,R)-till(a,R),q=second?clamp((-.06-s1)/max(gapT-HIT-.06,.1)):1,px=laneAt(o,R)+e*(second?.35:-.15),pz=-s*v,bx=px+e*4.3,top=road.top;
  if(second&&!A.hit3){A.hit3=1;A.x0=A.x;A.y0=A.y;A.z0=A.z;cue('whoosh',{gain:1});cue('growl',{gain:.7});}
  bound(dt,v);Q.eye=1.4;Q.jaw=.9;A.side=A.to=e;const yaw=e*.95;
  if(q<1){const u=smooth(q);A.x=lerp(A.x0,bx,u);A.z=lerp(A.z0,-HIT*v+1.2,smooth(min(1,q*1.9)));/* first ahead, then over: the head stays in the picture */A.y=lerp(A.y0,dn(A.z)+top,u)+3.4*sin(PI*Math.pow(q,.9));A.yaw=lerp(-.95,yaw,u);Q.pitch=.35*sin(PI*q);H[0][1].set(-2.6,2.2,-2.6);H[1][1].set(2.6,2.2,-2.6);H[2][1].set(-1.2,1.2,2.4);H[3][1].set(1.2,1.2,2.4);Q.tail=1;Q.sun=.4;if(q>.7)road.need(S,R.d-A.z,e,12);return .3;}
  // up with the great paw, and down
  const up=smooth((HIT+.34-s)/.24),dn_=smooth((HIT+.07-s)/.07),wz=min(pz,-HIT*v*.55);A.x=damp(A.x,bx,second?30:11,dt);A.z=damp(A.z,s<HIT?min(max(pz,-HIT*v)+1.4,-3):-HIT*v+1.2,s<HIT?30:9,dt);A.y=damp(A.y,dn(A.z)+top,18,dt);A.yaw=damp(A.yaw,yaw,10,dt);road.need(S,R.d-A.z,e,12);
  W.k=max(up,second?1:0);W.big=1+.75*up;W.roll=0;W.v.set(px+e*.3*(1-dn_),lerp(5.6,dn(pz)+.5,dn_),lerp(wz,pz,dn_));Q[f?'rp':'lp']=lerp(.8,-.1,dn_);Q[f?'rc':'lc']=lerp(-.5,.35,dn_);Q.y-=.75*dn_;Q.roll+=e*(.16*(1-dn_)*up-.20*dn_);Q.pitch+=.24*up*(1-dn_)-.16*dn_;Q.sun+=.3*up;
  const h=second?'hit2':'hit1';if(s<HIT&&!A[h]){A[h]=1;crack(px,pz,R,1.1);if(!second)crack(px-1.4,pz+.6,R,.7);cue('roar',{gain:.8});}
  if(second&&s<-.05||tide.to){W.k=0;A.act=null;A.actIn=1;A.ox=0;mode('chase');}return .5;}
 function escape(R){if(!A.hot)return;A.hot=0;A.act=null;A.end=tide.to?'bye':END[A.world0];mode('trip');A.palm=0;A.ox=0;m.uniforms.uFlick.value=m.uniforms.uEyeT.value=0;A.hit1=A.hit2=A.hit3=0;A.vy=0;frame();A.zs=F.z-F.D-(F.port?3:8.5);if(A.z>5){A.z=5;A.x=F.x+A.side*9;}if(A.end==='tumble'){A.wd=min(R.d+R.v*.5-A.zs+2.6,R.sec.d0+R.sec.len);wall.stand(R.P.at(A.wd),A.wd,A.side,A.world0,{x:F.port?5:7.4,across:true});}cue('growl',{gain:.8});}
 // what it has in its way flies off
 let scan=0;function plough(dt,R,V,S,a=-1.5,b=4.5,x1=12){scan-=dt;if(scan>0||S.kind==='gate')return;scan=.07;const d=R.d-A.z,k=wreck.hit(V,S,d+a,d+b,A.side,5.2,x1);if(k){V.at(S,clamp(wreck.last.x-S.d0,0,S.len),wreck.last.y,1.2+max(0,wreck.last.z*.5),tv);boom(.75);cue('smash',{gain:.55,at:A.side*.5});if(A.hot)ctx.gfx.shake(.3);}}
 // the ending with lightning
 function zap(){const x=A.x,y=A.y+3.6*A.s,z=A.z-1.5;for(let b=0;b<2;b++){let px=x+(b-.5)*16+A.side*6,py=44,pz=z-3;for(let i=1;i<=9;i++){const u=i/9,qx=lerp(px,x,u)+(i<9?(Math.random()-.5)*5*(1-u):0),qy=lerp(44,y,u);bolts.add(px,py,pz,.3,qx,qy,z,.3,'#a8ecff',1.6);bolts.add(px,py,pz,1.3,qx,qy,z,1.3,'#a8ecff',.25);px=qx;py=qy;pz=z;}}}
 function beside(dt,T,R,V,S,dn){if(A.kind==='duo'&&(A.mode==='enter'||A.mode==='chase')&&till(A.paws[0],R)<HIT+.36){A.kind='';A.hit1=A.hit2=A.hit3=0;mode('duo');return duo(dt,T,R,V,S,dn);}const e0=A.side,v=max(R.v*R.dip,9),port=F.port;A.keep=true;m.uniforms.uNear.value=.2*smooth((F.z-A.z-2)/3);m.uniforms.uFill.value=damp(m.uniforms.uFill.value,A.mode==='trip'?1.8:1.5,5,dt);A.s=damp(A.s,F.s*(A.mode==='trip'&&A.t>.5?A.end==='rocket'?1.3:1.22:1),A.mode==='trip'?3:6,dt);g.visible=true;const s=A.s,th=F.th;
  // where it belongs: horns, both eyes and an arm in the outer fifth of the picture
  const hx=F.x+A.side*.86*F.Dt,hz=F.z-F.D,X=hx+A.side*(s*2.3*sin(th)+(A.ox||0)),Z=hz+s*2.3*cos(th),yaw=A.side*th;const top=road.top;
  if(A.mode==='enter'){const t=A.t,w=A.how==='wall',t0=w?.38:.08,t1=w?1:.72;bound(dt,v);Q.jaw=1;Q.sun=.35;Q.eye=1.35;const u=clamp((t-t0)/(t1-t0)),z0=w?R.d-A.wd:Z-7,x0=w?A.side*(port?9:12):X+A.side*2;A.yaw=lerp(A.side*1.5,yaw,smooth(u));A.x=lerp(x0,X,smooth(u));A.z=lerp(z0,A.kind==='duo'?Z-4.5:Z,smooth(u));
   const s1=smooth(u/.3)*(1-smooth((u-.6)/.4));H[0][1].lerp(tw.set(-2.6,4.2,-2),s1);H[1][1].lerp(tw.set(2.6,4.4,-2),s1);Q.lp=Q.rp=.8*s1;Q.lc=Q.rc=-.4*s1;Q.pitch+=.35*s1;A.keep=u>.55;
   if(w){A.y=dn(A.z)+top+2.2*sin(PI*u);if(t<t0){A.y-=.6;tv.set(A.side*7,1+Math.random()*4,A.z);if(Math.random()<dt*30)boom(.35);}else if(!A.hit1){A.hit1=1;wall.burst(R.v*.85,7,13);tv.set(A.side*7.4,3,A.z);boom(1.6);boom(1.3);ctx.gfx.shake(.85);cue('crash',{gain:1});cue('roar',{gain:1});wreck.hit(V,S,A.wd-7,A.wd+7,A.side,5.2,14);if(A.world0===5||A.world0===2)puffs.burst('spark',tv,low?8:22,{spread:2.5,sp:9,up:8,life:1.1,s0:.22,s1:.05,c:A.world0===5?FIRE:'#a8f0ff',grav:-10,vz:-R.v*.8});}if(t>t0-.1)road.need(S,R.d-A.z,A.side,12);}
   else if(A.how==='rise'){A.y=dn(A.z)+top+(u<.62?lerp(-17,A.kind==='duo'?1.4:4.6,1-Math.pow(1-u/.62,2)):lerp(A.kind==='duo'?1.4:4.6,0,Math.pow((u-.62)/.38,2)));if(u<.75)for(let i=0;i<(low?1:3);i++){const a=Math.random()-.5;puffs.add(A.world0===1&&Math.random()<.6?'spark':'dust',A.x+a*7,dn(A.z)-7+u*9,A.z+Math.random()*4-2,a*12,12+Math.random()*13,-R.v*.7+Math.random()*5,1.3,A.world0===1?.32:.8,A.world0===1?.1:2.8,WET[A.world0],-20,.6);}if(!A.hit2){A.hit2=1;ctx.gfx.shake(.6);cue('splash',{gain:1});cue('roar',{gain:1});}if(u>.55)road.need(S,R.d-A.z,A.side,12);if(u>=1&&!A.hit1){A.hit1=1;A.t=max(A.t,.95);tv.set(A.x,A.y+.3,A.z-1);boom(1.2);ctx.gfx.shake(.8);cue('crash',{gain:.8});}}
   else{A.y=dn(A.z)+top+27*Math.pow(1-u,1.6)*(1-u*.2);if(u>.5)road.need(S,R.d-A.z,A.side,12);if(u>=1&&!A.hit1){A.hit1=1;tv.set(A.x-A.side*1.5,A.y+.3,A.z-1);boom(1.7);boom(1.2,'#ffffff');ctx.gfx.shake(1);cue('crash',{gain:1});cue('roar',{gain:1});const d=R.d-A.z;wreck.hit(V,S,d-8,d+9,A.side,5.2,14);}}
   if(t>1.02)mode('chase');return u;}
  if(A.mode==='trip')return trip(dt,T,R,V,S,dn,v,yaw);
  // ---- the run beside Ziki
  const want=(R.chase>.35||A.hot)&&!(S.turn===2&&toEnd(R)<38)?1:0;A.near=damp(A.near,want,want?6:2.2,dt);A.flip=(A.flip||0)+dt;
  if(A.to===A.side&&A.mode==='chase'){const f=side(R,A.side);if(f!==A.side)A.to=f;else if(!A.hot&&A.flip>6.5&&A.act==null&&side(R,-A.side)===-A.side)A.to=-A.side;if(A.to!==A.side)A.flip=0;}
  const far=max(17,14.5-Z);let back=(1-A.near)*far;if(A.to!==A.side){back=far+3;if(A.z>7.6){A.side=A.to;A.x=F.x+A.side*9.5;A.yaw=A.side*.5;}}
  if(A.mode==='chase'&&A.z<2&&A.to===A.side)hold(dt);
  let tx=X+(A.z>4?A.side*1.5:0),tz=Z+back,ty=dn(A.z)+top;
  bound(dt,v);A.roar=max(0,(A.roar||0)-dt);if(A.roar>0){Q.jaw=1.05;Q.headP+=.3;Q.sun=.34;}Q.eye=A.hot?1.35:1.1;
  // THEN it is no hunter: it bounds along like a huge dog, its tail wags the bell, its mouth is open with joy
  if(tide.to&&A.mode==='chase'){A.act=null;A.actIn=.6;const w=A.ph*TAU;Q.y+=.30*max(0,sin(w-.3));Q.headR+=.24*sin(T*2.3);Q.headP+=.10+.08*sin(T*4.6);Q.jaw=.42+.10*sin(T*9);Q.tail=.9+.2*sin(T*17);Q.pitch*=1.5;Q.sun=.2;Q.eye=1.08;}
  if(A.palm>0){A.palm-=dt;if(R.reach)A.palm=max(.02,min(A.palm,R.reach.t));offer(dt,T,R,A.to===A.side&&A.z<8&&A.mode==='chase');}else{A.of=0;m.uniforms.uHand.value.set(-9,0,0);if(m.uniforms.uFlick.value){m.uniforms.uFlick.value=m.uniforms.uEyeT.value=0;}for(const w of WH){w.roll=w.yaw=0;w.big=damp(w.big||1,1,9,dt);}}
  if(A.mode==='skid'){ // it cannot turn as fast as a chameleon
   const q=A.t,out=-A.turnDir;if(q<.5){A.side=A.to=out;tx=F.x+out*(F.Dt*1.32+q*4);tz=F.z-F.D+q*5;A.yaw=damp(A.yaw,-out*-1.2,14,dt);rest();Q.roll=out*.3;Q.y=-.45;Q.jaw=.9;Q.eye=1.35;Q.headP=.1;Q.neckY=out*.5;Q.headY=out*.4;H[0][1].set(-2,.42,-2.1);H[1][1].set(2,.42,-2.1);H[2][1].set(-1.2,.3,.5);H[3][1].set(1.2,.3,.5);tv.set(A.x,A.y+.1,A.z-1.6);if(Math.random()<dt*46)puffs.burst('dust',tv,2,{spread:1.4,sp:3,up:1.6,life:.8,s0:.4,s1:1.9,c:TINT.dust});
     if(q>.16&&!A.crashed){A.crashed=true;cue('crash',{gain:.9});ctx.gfx.shake(.55);tv.set(A.x+out*1.3,A.y+1.6,A.z-1.9);boom(1.4);wreck.hit(V,S,R.d-8,R.d+16,out,5.2,16);}}
   else{tz=Z+max(16,12-Z)*(1-smooth((q-.6)/.6));A.yaw=damp(A.yaw,yaw,6,dt);if(q>1.1)mode('chase');}}
  else{A.yaw=damp(A.yaw,yaw,6,dt);
   // it claws, it snaps, it breaks the edge of the way, and it is always just too late
   if(A.act==null&&!(A.palm>0)&&!tide.to){A.actIn-=dt*(A.hot?1.7:1);if(A.actIn<0&&A.near>.85&&A.z<2.5&&A.to===A.side&&!R.over){const free=clearSide(R,A.side),k=Math.random();A.act=free&&k<.5?'claw':free&&k<.75?'pound':'snap';A.at=0;A.hit3=0;cue('whoosh',{gain:.5});if(A.act==='snap')cue('growl',{gain:.7});}}
   if(A.act!=null){const D={claw:.72,pound:.66,snap:.6}[A.act],q=(A.at+=dt)/D,e=A.side,f=e>0?1:0,b=1-f;if(q>=1){A.act=null;A.actIn=.8+Math.random()*1.1;}
    else if(A.act==='claw'){const u=sin(PI*q);WH[f].k=smooth(u*1.6);WH[f].v.set(0,A.y+lerp(4.4,.9,smooth(q*1.35)),A.z-2.6*s-1.6*u);WH[f].v.x=F.x+e*(edge(WH[f].v.z)+.4);Q[f?'rp':'lp']=lerp(1.1,-.3,q);Q[f?'rc':'lc']=lerp(-.6,1,smooth((q-.4)*3));Q.jaw=.9;Q.roll+=e*.16*u;tx-=e*.15*u;}
    else if(A.act==='pound'){const up=smooth(q/.42),dn_=smooth((q-.46)/.14),i=b;WH[i].k=smooth(q*6)*(1-smooth((q-.86)/.14));WH[i].v.set(0,A.y+lerp(lerp(1,5.6*s,up),.55,dn_),A.z-.9*s);WH[i].v.x=F.x+e*(edge(WH[i].v.z)+.3);Q[i?'rp':'lp']=lerp(.7*up,-.1,dn_);Q[i?'rc':'lc']=.9;Q.jaw=.8;Q.pitch+=.22*up*(1-dn_);if(q>.6&&!A.hit3){A.hit3=1;ctx.gfx.shake(.42);cue('step',{gain:1});cue('smash',{gain:.6,at:e*.6});const d=R.d-WH[i].v.z;if(S.kind!=='gate')wreck.hit(V,S,d-1.4,d+2.4,e,3.6,4.9,{kerb:true,sp:.7});V.at(S,clamp(d-S.d0,0,S.len),e*4.6,.3,tv);boom(.8);}}
    else{const u=smooth(q/.3)*(1-smooth((q-.6)/.4));tx-=e*.2*u;Q.neckP-=.1*u;Q.headP+=.12*u;Q.jaw=q<.42?1.1*smooth(q/.3):.02;Q.neckY+=e*.12*u;if(q>.44&&!A.hit3){A.hit3=1;cue('smash',{gain:.4});n[JAW].getWorldPosition(tv);puffs.burst('spark',tv,low?3:8,{spread:.4,sp:5,up:3,life:.5,s0:.14,s1:.04,c:GLOW[WORLDS[A.world]],vz:-R.v*.8});}}}}
  // to offer its paw it comes close, right up to the edge of the way
  if(A.of>.01&&A.palm>0){const k=smooth(A.of);tz=lerp(tz,F.port?-7.5:-1.6,k);A.yaw=damp(A.yaw,A.side*(F.port?.62:.62),9,dt);}
  const kr=A.to!==A.side||A.z>5?7:9;A.cx??=F.x;A.x+=F.x-A.cx;A.cx=F.x;A.x=damp(A.x,tx,kr,dt);A.z=damp(A.z,tz,A.mode==='skid'?10:back>18?9:A.of>.01?7:4.2,dt);A.y=damp(A.y,ty,14,dt);
  if(A.near>.4&&A.z<9&&A.to===A.side&&!(A.mode==='skid'&&A.t<.6))road.need(S,R.d-A.z,A.side,A.z<4?11:14);else road.drop();if(A.near>.6&&A.z<4)plough(dt,R,V,S);
  g.visible=A.z<14||A.near>.05;return A.z<4?A.near:0;}
 // both its eyes and the brow between them stand in the outer part of the picture, whatever the lens does
 function hold(dt,all){if(A.z>F.z-3)return;if(all)tv.setFromMatrixPosition(n[CHEST].matrixWorld);else tv.set(0,.2,-.7).applyMatrix4(n[HEAD].matrixWorld);tw.copy(tv).applyMatrix4(ctx.gfx.camera.matrixWorldInverse);if(tw.z<-2){const x=tw.x/(-tw.z*F.tw),want=A.side*(all?F.port?.62:.70:F.port?.60:.76);A.ox=clamp((A.ox||0)+A.side*(want-x)*-tw.z*F.tw*min(1,dt*9),-9,4);}}
 // ---- NOW! For a moment something in it remembers: a paw opens beside Ziki, low at the edge of the way, and the eyes and the stone flicker between the times
 function offer(dt,T,R,ok){const e=A.side,f=e>0?0:1,t=A.palmT-A.palm,q=clamp(t/A.palmT);A.of=damp(A.of||0,ok?1:0,11,dt);const k=smooth(A.of),beat=1+sin(TAU*(t*2.2+t*t*1.5)),W=WH[f];
  W.k=k;W.roll=PI*.9*k;W.yaw=e*.55*k;W.big=1+(F.port?.95:.55)*k;{/* the open hand lies beside the way, outside the middle of the picture: the ray through that place is followed as far as the hand's depth */const c=ctx.gfx.camera,z=F.port?-5.4:-1.0;tv.set(e*(F.port?.66:.64),-.1,.5).unproject(c).sub(c.position);const u=(z-c.position.z)/min(tv.z,-.01);W.v.set(c.position.x+tv.x*u,A.y+.72+.22*beat*k,z);}Q[f?'rp':'lp']=-.12;Q[f?'rc':'lc']=.10+.34*beat*(1-q*.4);
  Q.jaw*=1-.75*k;Q.headR+=e*-.26*k;Q.headP-=.02*k;Q.neckP+=.16*k;Q.low=lerp(Q.low,.6,k);Q.brow=lerp(Q.brow,.9,k);Q.ear=lerp(Q.ear,.5,k);Q.roll+=e*.10*k;Q.sun+=.16*k;Q.eye=1.25;
  const g=sin(TAU*(t*3.1+t*t*2.4))>-.15?1:0;m.uniforms.uEyeT.value=k>.4?1:0;m.uniforms.uFlick.value=0;/* the hand and the eyes are of the other time, all the rest is a dark shape */m.uniforms.uHand.value.set((f?AR:AL)+2.5,k>.35?1:0,k*(.8+.2*beat));
  n[AL+(f?4:0)+3].getWorldPosition(tv);const c=min(1,k*1.4);if(Math.random()<dt*(low?20:46)*c)puffs.add('spark',tv.x+(Math.random()-.5)*1.5,tv.y+.1,tv.z+(Math.random()-.5)*1.2,(Math.random()-.5)*1.4,1.7+Math.random()*2,-R.v*.93,.8,.2,.05,g?'#9fe4ff':'#ffd060',0,1);
  if(!R.over&&k>.5&&(A.pulse=(A.pulse||0)-dt)<0){A.pulse=.30-.10*q;puffs.add('spark',tv.x,tv.y+.35,tv.z,0,.5,-R.v*.97,.42,.5,1.7,g?'#8fdcff':'#ffcf50',0,1);cue('bell',{gain:.35});}}
 // ---- how it is left behind: six ways for six worlds
 function trip(dt0,T,R,V,S,dn,v,yaw){const t=A.t,e=A.side,slow=t<.5?1:.78,dt=dt0*slow,q=(t-.5)*slow, // big things fall slowly
  h=dn(A.z)+road.top;let kr=8;bound(dt,v);
  const outX=(z,k=.84,r=1.6)=>F.x+e*(max(k*F.tw*(F.z-z),6.2)+r);
  if(q<0){ // one last spurt: it wants to cut Ziki off
   A.z=damp(A.z,A.zs,7.5,dt);hold(dt,1);A.x=damp(A.x,outX(A.z,.8)+e*A.ox,8,dt);A.y=damp(A.y,h,14,dt);A.yaw=damp(A.yaw,e*.35,6,dt);Q.eye=1.4;Q.jaw=1;Q.headY=e*.8;road.need(S,R.d-A.z,e,A.end==='sink'||A.end==='coyote'?5:13);plough(dt,R,V,S);return 1;}
  A.near=0;const K=A.end;if(!A.hit1){A.hit1=1;A.y0=A.y;A.vy=0;A.yw=A.yaw;cue('crash',{gain:1});if(K!=='coyote')ctx.gfx.shake(.8);wreck.hit(V,S,R.d-A.z-9,R.d-A.z+(K==='rocket'?26:9),e,5.2,15,{top:14});wreck.clearSide(V,S,R.d-6,R.d-A.z+(K==='rocket'?16:1),e,5,18);/* in the dust of the crash all that stood before it goes: the ending is seen from first to last */tv.set(A.x-e,A.y+2.5,A.z-2);
    if(K==='tumble'){wall.burst(R.v*.7,5,12);boom(1.8);A.vy=9;cue('bell',{gain:1});}if(K==='spin'){boom(1.2,'#c8f4ff');A.vy=3;}if(K==='sink'){road.drop();boom(1.3);}if(K==='coyote'){road.drop();}if(K==='bolt'){A.bolt=.32;A.white=1.6;A.vy=11;cue('thunder',{gain:1});ctx.gfx.shake(1);}if(K==='rocket'){boom(1.2);cue('rocket',{gain:1});}if(K==='bye'){A.vy=11;cue('roar',{gain:.7,pitch:1.3});cue('bell',{gain:1});cue('confetti',{gain:.7});tv.set(A.x,A.y+5,A.z-1);puffs.burst('paper',tv,low?8:24,{spread:1.5,sp:7,up:7,life:2,s0:.14,s1:.14,c:PAPER,grav:-5,vz:-R.v*.7});}}
  let rel=.2; // how much of Ziki's pace it has lost
  const land=y=>{if(A.y<h+y&&A.vy<0){A.y=h+y;const b=A.vy;A.vy=b<-5?-b*.42:0;if(b<-5){tv.set(A.x,A.y+.2,A.z);boom(1);ctx.gfx.shake(.45);cue('step',{gain:1});}}};
  if(K==='bye'){rel=.05+.75*smooth((q-.5)/1.2);A.vy-=26*dt;A.y+=A.vy*dt;if(A.y<h&&A.vy<0){A.y=h;A.vy=q<1.1?8.5:0;tv.set(A.x,A.y+.2,A.z);boom(.6);cue('step',{gain:.8});}road.need(S,R.d-A.z,e,12);A.yaw=A.yw+e*.8*smooth(q/.5);rest();const c=sin(T*13);Q.pitch=.55;Q.jaw=.8;Q.headR=.22*sin(T*6);Q.tail=1;Q.sun=.3;H[0][1].set(-2.3,4.6+.5*c,-1.2);H[1][1].set(2.3,4.6-.5*c,-1.2);Q.lp=Q.rp=1.1;Q.lc=.4*c;Q.rc=-.4*c;H[2][1].set(-1.05,.4,1.1);H[3][1].set(1.05,.4,1.1);kr=20;}
  else if(K==='tumble'){rel=.12+.75*smooth(q/1.5);A.vy-=30*dt;A.y+=A.vy*dt;land(0);road.need(S,R.d-A.z,e,12);const a=smooth(q/1.05);A.rx=-TAU*1.0*a*1;A.rz=e*.5*sin(PI*a);A.yaw=lerp(A.yw,e*1.5,smooth((q-.7)/.5));rest();const c=1-smooth((q-.95)/.3);Q.pitch=-.5*c;Q.jaw=.8;H[0][1].set(-2.4,3.4*c+.42,-1.6);H[1][1].set(2.4,3.0*c+.42,-1.6);H[2][1].set(-1.1,1.4*c+.3,.2+c);H[3][1].set(1.1,1.6*c+.3,.2+c);Q.headR=.5*sin(q*13)*(1-c);if(q>1)Q.eye=.35;kr=14;}
  else if(K==='spin'){rel=.1+.8*smooth((q-.3)/1.1);A.vy-=30*dt;A.y+=A.vy*dt;land(-1.2);road.need(S,R.d-A.z,e,12);A.yaw=A.yw+e*TAU*1.75*(1-Math.pow(1-clamp(q/1.5),2));rest();Q.pitch=-.1;Q.y=-.3;Q.jaw=1;Q.eye=1.5;Q.headR=.3*sin(q*9);H[0][1].set(-3.1,1.9,-1.4);H[1][1].set(3.1,2.1,-1.4);H[2][1].set(-1.8,1.5,2.4);H[3][1].set(1.8,1.5,2.4);Q.lc=Q.rc=-.5;kr=14;tv.set(A.x+(Math.random()-.5)*4,A.y+1.3,A.z+(Math.random()-.5)*4);puffs.burst('spark',tv,low?1:3,{spread:.6,sp:6,up:6,life:.7,s0:.22,s1:.05,c:['#a8f0ff','#ffb0f4'],grav:-12,vz:-R.v*.4});if(q>.95&&!A.hit2){A.hit2=1;tv.set(A.x,A.y+2.4,A.z-1.5);boom(1.6,'#c8f4ff');puffs.burst('spark',tv,low?8:26,{spread:1,sp:12,up:11,life:1.1,s0:.3,s1:.06,c:['#a8f0ff','#ffffff','#ffb0f4'],grav:-14,vz:-R.v*.5});ctx.gfx.shake(.7);cue('crash',{gain:1});cue('bell',{gain:.7});}}
  else if(K==='sink'||K==='coyote'){const w=K==='coyote'?.55:.05,f=max(0,q-w);rel=K==='coyote'?.04+.5*smooth((q-w)/.7):.14+.45*smooth(q);if(f>0){A.vy-=25*dt;A.y+=A.vy*dt;}rest();
   if(f<=0){A.ph=(A.ph+dt*4.6)%1;const a=A.ph*TAU;for(let i=0;i<4;i++){const c=a+i*1.9;H[i][1].set((i&1?1:-1)*(i<2?1.5:1),1.1+.8*sin(c),(i<2?-1.4:1.2)+1.3*cos(c));}Q.headP=q>.3?-.75:.05;Q.headY=q>.3?0:e*.9;Q.jaw=q>.3?.5:.15;Q.eye=q>.3?1.7:1.1;} // it runs on in the air until it looks down
   else{const c=sin(q*23);H[0][1].set(-2.7,5.1+.9*c,-.9);H[1][1].set(2.7,5.1-.9*c,-.9);Q.lp=Q.rp=1.2;Q.jaw=1.1;Q.eye=1.7;Q.headP=.45;Q.pitch=.5;H[2][1].set(-1,1+.5*c,1);H[3][1].set(1,1-.5*c,1);if(K==='coyote')A.rz=e*-1.3*smooth(f/.8);}
   kr=24;if(A.y<h-7.5&&!A.hit2){A.hit2=1;const n=low?10:30;for(let i=0;i<n;i++){const a=(i/n-.5)*2;puffs.add(A.world0===1&&i%3?'spark':'dust',A.x+a*3,h-6,A.z+(Math.random()-.5)*4,a*9,13+Math.random()*13*(1-abs(a)*.5),-R.v*.35,1.5,A.world0===1?.42:1.2,A.world0===1?.12:4,i%4?WET[A.world0]:'#fff2c0',-17,.5);}ctx.gfx.shake(.7);cue('splash',{gain:1});}}
  else if(K==='bolt'){rel=.08+.5*smooth((q-.5)/.8);A.vy-=(q<.75?24:30)*dt;A.y+=A.vy*dt;if(q<.8)land(0);else if(!A.hit3){A.hit3=1;road.drop();cue('crack',{gain:1});}rest();const j=q<.8?1:0,z=sin(q*90)*.12*j;A.rz=q>.8?e*-.9*smooth((q-.8)/.6):0;H[0][1].set(-3+z,4.7+z,-.8);H[1][1].set(3-z,4.7-z,-.8);H[2][1].set(-1.7,1,.8+z);H[3][1].set(1.7,1,.8-z);Q.lc=Q.rc=-.6;Q.lp=Q.rp=1.2;Q.jaw=.9;Q.headR=z;Q.sun=.5;Q.pitch=.6;Q.eye=q<.8?1.8:.4;if(q<.45)A.white=max(A.white,1.1*(1-q/.45)); /* one light that goes out slowly */kr=26;if(Math.random()<dt*34){n[HEAD].getWorldPosition(tv);puffs.burst('dust',tv,1,{spread:1,sp:1,up:3,life:1,s0:.4,s1:1.8,c:'#5a5560',vz:-R.v*.7});puffs.burst('spark',tv,3,{spread:1.6,sp:6,up:3,life:.4,s0:.16,s1:.04,c:'#c8f4ff',vz:-R.v*.8});}if(A.y<h-7&&!A.hit2){A.hit2=1;for(let i=0;i<(low?9:26);i++){const a=Math.random()*2-1;puffs.add('dust',A.x+a*3,h-6,A.z,a*9,12+Math.random()*13,-R.v*.35,1.5,1.2,4,WET[4],-17,.5);}cue('splash',{gain:1});}}
  else{ // straight into the fireworks
   const u=max(0,q-.28);rel=-.06-1.05*smooth(u/.7);rest();if(!A.hit2&&q>.28){A.hit2=1;A.vy=F.port?6:4.6;cue('firework',{gain:1});cue('whoosh',{gain:1});ctx.gfx.shake(.7);}if(u>0){A.vy+=(F.port?13:4)*dt;A.y+=A.vy*dt;}A.yaw=A.yw+e*u*u*5.5;Q.pitch=1.05*smooth(u*4);Q.jaw=1.1;Q.eye=1.7;const c=sin(q*31)*.4;H[0][1].set(-2.9,3.6+c,-.6);H[1][1].set(2.9,3.6-c,-.6);H[2][1].set(-1.2,.8+c,1);H[3][1].set(1.2,.8-c,1);kr=20;
   for(let i=0;i<(low?2:5);i++){puffs.add('spark',A.x+(Math.random()-.5)*2,A.y+.4,A.z+(Math.random()-.5)*2,(Math.random()-.5)*5,-9-Math.random()*9,-R.v*.9,.9,.7,.12,FIRE[Math.floor(Math.random()*7)],0,1);}
   if(q<.8&&Math.random()<dt*13){tv.set(A.x+(Math.random()-.5)*7+e*2,A.y+1+Math.random()*5,A.z-1);puffs.burst('spark',tv,low?6:14,{spread:.3,sp:11,up:9,life:.9,s0:.6,s1:.1,c:FIRE[Math.floor(Math.random()*7)],grav:-6,vz:-R.v});cue('firework',{gain:.6});}
   if(A.y>h+(F.port?19:10.5)&&!A.hit3){A.hit3=1;A.boomed=1;tv.set(A.x,A.y,A.z);for(const c of FIRE)puffs.burst('spark',tv,low?4:11,{spread:.4,sp:17,up:15,life:1.3,s0:.55,s1:.08,c,grav:-7,vz:-R.v*.9});cue('firework',{gain:1});ctx.gfx.shake(.5);}}
  A.z+=R.v*R.dip*rel*(q<1.1?.5:1)*dt0;{const w=K==='rocket'?smooth((q-.5)/1.1):0;if(K!=='rocket'&&q<.8)hold(dt,1);A.x=damp(A.x,lerp(outX(A.z,.76,1.7),e*2.5,w)+e*A.ox*(1-w),6-3*w,dt);}A.rate=kr;const gone=A.z>9||A.y<h-24||A.hit3&&K==='rocket'||q>2.9;if(gone){mode('chase');A.near=0;A.z=17;A.y=dn(17);A.side=A.to=side(R,e);if(!(R.chase>.35))road.drop();g.visible=false;}return 0;}
 const ride=createRide({A,Q,H,WH,n,F,rest,paw,wreck,road,puffs,chunks,cue,gfx:ctx.gfx,low,side,mode,tint:TINT,m,g,bye:R=>{mode('chase');A.hot=1;escape(R);}});
 const G={rig:g,gate,A,P,ride,tide,get sit(){return ride.pose();},
  get pose(){return A.pose;},
  reset(V){ride.reset();A.palm=A.off=A.bow=0;A.kind='';A.paws=null;m.uniforms.uHand.value.set(-9,0,0);m.uniforms.uFlex.value.set(0,0,0,0);mode('gate');A.s=1;A.cross=0;A.world=-1;A.gateOn=true;A.pose=null;A.fallY=0;A.near=1;A.side=-1;A.swipe=2.2;A.cut=0;A.crashed=false;A.rock=0;A.hot=0;A.to=-1;A.act=null;A.actIn=1;A.rx=A.rz=0;wreck.clear();road.clear();wall.clear();D1.rotation.set(0,-.95,0);D2.rotation.set(0,1.05,0);D1.position.set(-2.9,0,9.9);D2.position.set(2.9,0,9.9);rest();},
  event(e,R,V){if(e.k==='start'){mode('burst');A.pose=null;cue('crash',{gain:1});}
   else if(e.k==='hunt')hunt(e,R,V);else if(e.k==='escape')escape(R);
   else if(e.k==='mount'){A.palm=0;A.kind='';ride.start(R,A.mode==='block');}else if(e.k==='unmount')ride.stop(R,e.golden);else if(A.mode==='ride'&&(ride.event(e,R,V),0)){}
   else if(e.k==='reach'){A.palm=A.palmT=e.sec;A.act=null;if(R?.reach)R.reach.side=A.side;e.side=A.side;cue('bell',{gain:.7});}else if(e.k==='reachgone'){A.palm=0;A.hit3=1;leave(R);}
   else if(e.k==='turn'&&A.near>.3&&A.mode!=='trip'&&A.mode!=='ride'&&A.mode!=='wake'&&!A.off){A.turnDir=e.dir;mode('skid');A.crashed=false;cue('slide',{gain:.6});}
   else if(e.k==='slip'){A.kind='';if(A.mode==='block')leave(R);else if(A.near<.3&&A.mode==='chase'){A.z=13;A.side=side(R,R.x>0?-1:1);A.to=A.side;}if(A.mode!=='block'&&A.mode!=='burst'&&A.mode!=='enter'&&A.mode!=='trip'&&A.mode!=='wake')mode('chase');A.roar=.9;cue('roar',{gain:.9});}
   else if(e.k==='over'){A.rt=ctx.time;A.pose=null;if(R.over==='fell'){mode('look');A.hot=0;}else{mode('catch');A.hot=0;cue('roar',{gain:1});}A.did=0;A.kx=R.sec.kind;}
   else if(e.k==='calm'){cue('growl',{gain:.5});}},
  // for the turntable of the workshop: it only stands and breathes
  still(dt,T,R,V,pose){T1=T;frame();const t=A.force?1:0;if(tide.to!==t)tide.set(t);tide.tick(dt,0,0,0,9,4);g.times(t,t);A.then=t;m.uniforms.uGl.value.set(GLOW[WORLDS[A.world]]).multiplyScalar(1.4);n[HEART].scale.setScalar(t);A.x=0;A.y=0;A.z=0;A.yaw=0;A.s=1;A.keep=false;g.visible=true;WH[0].k=WH[1].k=0;A.ph=0;rest();const b=sin(T*1.7);Q.y=.03*b;Q.chestP=.02*b;Q.jaw=pose==='roar'?1.1:.08;H[0][1].set(-1.3,.42,-1.22);H[1][1].set(1.3,.42,-1.22);H[2][1].set(-.84,.3,1.62);H[3][1].set(.84,.3,1.62);A.gazeAt=A.gazeAt||new V3();A.gazeAt.set(0,4,-20);apply(dt,20);},
  update(dt,T,R,V,o){A.t+=dt;const S=R.sec,hy=heightAt(S,R.d),dn=z=>heightAt(S,clamp(R.d-z,S.d0,S.d0+S.len))-hy;if(S.world!==A.world){tint(S.world);const th=V.worlds?.theme(S.world);TINT.dust=th?.palette?.top||TINT.dust;TINT.stone=th?.palette?.side||TINT.stone;}
   // ---- the gate stays behind on the way
   {const h=!!ctx.save?.data?.dash?.relics&&[0,1,2,3,4,5].every(i=>ctx.save.data.dash.relics[i]);A.heart=h||!!G.heartOn;const b=T*1.25%1,k=1+.16*Math.exp(-b*9)+.10*Math.exp(-Math.abs(b-.24)*14);n[HEART].scale.setScalar(max(A.heart?1.3*k*(1+.25*(A.rg||0)):0,1.05*k*tide.k));}
   if(A.gateOn){const p0=R.P.list[0];if(p0.d0>1||R.d>75){A.gateOn=false;gate.visible=false;}else{gate.visible=true;gate.o.position.set(p0.ox,p0.y0,p0.oz);gate.o.rotation.y=-p0.h*PI/2;const pal=V.worlds?.theme(p0.world)?.palette||{};if(A.gw!==p0.world){A.gw=p0.world;palette(gm,pal.top||'#b8a878',pal.side||'#7d7358',pal.trim||'#c98a3a',pal.glow||'#ffe27a',1);}
     if(A.mode!=='gate'){const q=A.bt=(A.bt||0)+dt;for(const[D,e]of[[D1,-1],[D2,1]]){const k=max(0,q-.12);D.position.set(e*(2.9+k*7),k*7-14*k*k,9.9-k*11);D.rotation.set(-k*5,e*(-.4+k*3),e*k*4);D.scale.setScalar(q>.9?0:1);}}else{A.bt=0;if(A.heart){D1.rotation.y=-1.9;D2.rotation.y=1.9;}D1.scale.setScalar(1);D2.scale.setScalar(1);}}}
   // which time it lives in: the wave of the flip runs over its body
   {const t=(A.force??(R.then||V.promise?1:0))?1:0;if(o.wait)tide.set(t);else if(t!==tide.to)tide.go(t);tide.tick(dt,0,.8,0,Math.hypot(A.x,A.y+1.8,A.z),4.4*A.s);{const t=m.uniforms.uTw.value,f=m.uniforms.uFlick.value;g.times(f<0?0:Math.min(t.x,t.y),f>0?1:Math.max(t.x,t.y));}A.then=damp(A.then||0,tide.to,9,dt);}
   A.lift=damp(A.lift||0,A.mode==='ride'?1:0,5,dt);
   const fly=S.kind==='flight';let rate=22,lit=0;T1=T;R0=R;frame();A.keep=false;WH[0].k=WH[1].k=0;A.rx=A.rz=0;m.uniforms.uNear.value=0;if(!(A.palm>0&&A.mode==='chase')){m.uniforms.uHand.value.set(-9,0,0);m.uniforms.uEyeT.value=0;}
   if(o.wait||A.mode==='gate'){ // in the dark behind the doors: two eyes, a breath, a paw that tries the door
    if(A.mode!=='gate')G.reset();const b=sin(T*1.1);rest();A.x=.15*sin(T*.5);A.z=12.6+.35*sin(T*.6)+R.d;A.y=0;A.yaw=0;Q.y=-.25+.06*b;Q.headP=-.1+.05*b;Q.headY=.12*sin(T*.7);Q.neckP=-.15;Q.eye=.62+.3*smooth(.5+.5*sin(T*.6));Q.jaw=.1+.06*b;Q.sun=-.25;if(A.heart){A.z=9.0+R.d;Q.y=-.35+.05*b;Q.pitch=.8;Q.hipP=-.7;Q.headP=-.62+.05*b;Q.neckP=-.36;if(T*1.25%1<dt*1.25){n[HEART].getWorldPosition(tv);tv.z-=.5;puffs.add('spark',tv.x,tv.y,tv.z,0,0,0,.6,.5,1.5,'#c02a5a',0,1);for(let i=0;i<4;i++)puffs.add('spark',tv.x+(Math.random()-.5)*1.4,tv.y+Math.random()*.6,tv.z,(Math.random()-.5)*.8,.9,-.6,1.8,.13,.04,'#ffc0d8',0,1);}Q.headY=-.15+.1*sin(T*.5);Q.headR=.22+.05*sin(T*.7);Q.eye=.75+.1*b;Q.jaw=.08;Q.sun=.05;H[0][1].set(-1.9,.42,-1.3);H[1][1].set(1.9,.42,-1.3);Q.tail=.8+.3*sin(T*3);}rate=8;g.visible=true;const k=T%2.6;if(k<dt)puffs.burst('dust',tv.set(0,1.6,10.2+R.d),3,{spread:.8,sp:1,up:.4,life:1.6,s0:.4,s1:1.8,c:'#c8c4bc',vz:-2});}
   else if(A.mode==='burst'){const q=A.t/1.02,gz=9.9+R.d;A.near=1;g.visible=true;rest();
    if(A.t>=.1&&!A.did1){A.did1=1;cue('roar',{gain:1});ctx.gfx.shake(.75);for(let i=0;i<3;i++)puffs.burst('dust',tv.set((i-1)*2,2+i,gz-.6),low?5:9,{spread:1.6,sp:7,up:3,life:1.2,s0:.8,s1:3.4,c:TINT.dust,vz:-9});chunks.burst(tv.set(0,3.5,gz-.5),low?16:30,{sp:7,up:9,s:.42,c:TINT.stone,spread:1.6,floor:0,vz:-9});puffs.burst('spark',tv,14,{spread:1.5,sp:9,up:5,life:.9,s0:.16,s1:.05,c:GLOW[WORLDS[S.world]],grav:-9,vz:-8});}
    // one leap: out of the dark, arms wide, down on both fists
    if(A.heart&&!A.did3){A.did3=1;n[HEART].getWorldPosition(tv);puffs.burst('spark',tv,low?10:26,{spread:.5,sp:5,up:5,life:1.5,s0:.3,s1:.06,c:['#ff8ac0','#ffd84a','#fff0c0'],grav:-2,vz:-6});}const u=clamp((A.t-.08)/.66),z0=12.8+R.d,z1=6.6;if(u<1){A.z=lerp(z0,z1,u<.15?u*.6:.09+(u-.15)/.85*.91);A.y=2.5*sin(PI*Math.pow(u,.85));A.x=lerp(0,-.7,u);A.yaw=-.06;const s=smooth(u/.35),d=smooth((u-.62)/.38);Q.pitch=.55*s*(1-d)-.12*d;Q.neckP=.1*s;Q.headP=-.35*s+.1;Q.jaw=1.05*s;Q.sun=.32*s;
      H[0][1].set(-1.7-1.5*s*(1-d),lerp(1.2,3.6,s)*(1-d)+.4*d,-1.6-1.4*s);H[1][1].set(1.7+1.5*s*(1-d),lerp(1.2,3.9,s)*(1-d)+.4*d,-1.6-1.4*s);H[2][1].set(-.9,.6,2.2);H[3][1].set(.9,.6,2.2);Q.lp=Q.rp=.9*s*(1-d);Q.lc=Q.rc=-.35*s;rate=26;}
    else{if(!A.did2){A.did2=1;ctx.gfx.shake(.95);cue('step',{gain:1});for(const i of[0,1]){step(i,1.9);step(i,1.5);}A.ph=.05;}
     A.y=dn(A.z);gallop(dt,max(R.v,10));A.z=damp(A.z,8.5,3,dt);A.x=damp(A.x,-5,2.5,dt);Q.jaw=.8;Q.sun=.2;if(A.t>1.3){A.did1=A.did2=A.did3=0;A.side=side(R,-1);A.to=A.side;mode('chase');}}}
   else if(A.mode==='chase'||A.mode==='skid'||A.mode==='enter'||A.mode==='trip')lit=beside(dt,T,R,V,S,dn);
   else if(A.mode==='ride'){if(!(R.ride>0)&&!A.fake)ride.stop(R);else ride.update(dt,T,R,V,S,dn);rate=26;}else if(A.mode==='wake'){const th=F.th,sd=A.side;if(A.t<.4)A.ox=-3;else hold(dt);ride.wake(dt,T,R,V,S,dn,{x:F.x+sd*.86*F.Dt+sd*(A.s*2.3*sin(th)+(A.ox||0)),z:F.z-F.D+A.s*2.3*cos(th),yaw:sd*th});rate=24;}
   else if(A.mode==='block'){lit=block(dt,T,R,V,S,dn);rate=26;}else if(A.mode==='duo'){lit=duo(dt,T,R,V,S,dn);rate=30;}else if(A.mode==='catch')doCatch(dt,T,R,V);else if(A.mode==='look')doLook(dt,T,R,V,S);
   if(A.mode==='catch'||A.mode==='look')rate=A.rate||10;else if(A.mode==='trip')rate=28;
   if(g.visible||A.mode==='gate')apply(o.wait?dt:max(dt,A.mode==='catch'||A.mode==='look'?A.rdt:0),rate);
   road.paint(S.world,V.worlds?.theme(S.world)?.palette||PAL0);road.tick(dt,T);wall.tick(dt,T);wreck.tick(dt);bolts.begin();if(A.bolt>0){A.bolt-=dt;zap();}bolts.end();
   {const rg=R.rage>0?1:0;A.rg=damp(A.rg||0,rg,4,dt);A.white=damp(A.white||0,0,5,dt);m.uniforms.uGl.value.set(GLOW[WORLDS[A.world]]).multiplyScalar(1.25+.35*(A.hot?1:0)+1.5*A.rg*(.8+.2*sin(T*17)));if(tide.k>.01)m.uniforms.uGl.value.lerp(WARM,.8*tide.k);dm.uniforms.uGl.value.set(GLOW[WORLDS[A.world]]).lerp(SOFT,tide.k);if(A.white>.02){m.uniforms.uGl.value.lerp(WHITE,min(1,A.white));}}
   // light and shadow ahead of it
   {const un=dm.uniforms;un.uK.value=damp(un.uK.value,lit,5,dt);decal.visible=un.uK.value>.02&&!fly;if(decal.visible){un.uAt.value.set(A.x+R.x,0);const p=dg.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,dn(p.getZ(i)-4)+.05);p.needsUpdate=true;decal.position.set(-R.x,0,-4);un.uAt.value.y=A.z+4;}}},
  dispose(){g.dispose();gate.dispose();road.dispose();wall.dispose();bolts.dispose();scene.remove(decal);dg.dispose();dm.dispose();}};
 // the clock on the wall, because the game itself slows down at the end
 const real=()=>{const t=ctx.time-A.rt,d=clamp(t-(A.rl??0),0,.05);A.rl=t;A.rdt=d;return t;};
 const conf=['#ffd84a','#ff7fb6','#5fd0ff','#8ff0a4','#ffffff','#ff9a4a'];
 const clear=R=>{for(const S of R.P.list)for(const c of S.sparks)if(abs(c.d-R.d)<16)c.got=1;}; // no spark may hang before the lens
 const CT=.52;let CZ=9.8;
 function doCatch(dt,T,R,V){const t=real(),port=ctx.gfx.camera.aspect<1;if(!(A.did&8)){A.did|=8;clear(R);for(const S of R.P.list)for(const o of S.obs)if(o.kind!=='gap'&&abs(o.d-R.d-o.len*.5)<15)o.broke=1;}A.s=1;g.visible=true;A.near=1;rest();A.rate=16;A.yaw=damp(A.yaw,0,8,A.rdt);
  if(!(A.did&16)){A.did|=16;/* just behind a corner there is no ground so far back: then it all happens a little nearer */{const L=R.P.list,o=L[L.indexOf(R.sec)-1];CZ=o&&o.h!==R.sec.h?clamp(R.d-R.sec.d0+3.2,4.6,9.8):9.8;}A.pose='fall';A.x=-.5;A.z=17;A.y=0;A.ph=0;}
  if(t<CT){ // seen from the front: Ziki tumbles back, and it comes down behind with open arms
   const q=clamp(t/.36),d=smooth((q-.6)/.4);A.x=lerp(-1.4,0,q);A.z=lerp(16,CZ,smooth(q));A.y=3.4*sin(PI*Math.pow(q,.8));Q.pitch=.5*(1-d)-.1*d;Q.jaw=1;Q.sun=.3;Q.headP=-.2;H[0][1].set(-1.6-1.5*(1-d),lerp(4.2,.45,d),-2.4);H[1][1].set(1.6+1.3*(1-d),lerp(4.4,.45,d),lerp(-2.2,-4.2,d));H[2][1].set(-.95,.4,1.6);H[3][1].set(.95,.4,1.6);Q.lc=Q.rc=-.3;Q.lp=Q.rp=.7*(1-d);A.rate=30;if(q>=1&&!(A.did&32)){A.did|=32;ctx.gfx.shake(.6);cue('step',{gain:1});for(const x of[-1.7,1.7]){tv.set(x,.2,CZ-2.5);puffs.burst('dust',tv,low?3:6,{spread:.8,sp:5,up:1.8,life:.9,s0:.4,s1:1.7,c:TINT.dust});chunks.burst(tv,3,{sp:4,up:6,s:.22,c:TINT.stone,floor:0,vz:0});}}return;}
  if(!(A.did&1)){A.did|=1;A.x=0;A.z=CZ;cue('catch',{gain:.8});ctx.gfx.shake(.35);A.snap=1;}
  // up on its hind legs, Ziki in its paw
  const u=t-CT,up=smooth(u/.3),ro=smooth((u-.24)/.16)*(1-smooth((u-1.45)/.4));A.x=0;A.z=CZ;A.y=0;const b=sin(t*3.1);
  Q.pitch=.72*up;Q.y=.55*up;Q.z=.3*up;Q.hipP=-.5*up;Q.chestP=.12*up;Q.neckP=-.42*up+.28*ro;Q.headP=-.35*up+.3*ro;Q.headY=.02*up*(1-ro);Q.headR=.12*up*(1-ro)+.04*b;Q.jaw=.12+1.0*ro;Q.sun=.12+.32*ro+.03*sin(t*34)*ro;Q.eye=1.25;Q.low=.1;Q.brow=.6;Q.tail=.4;
  H[0][1].set(-2.15,2.2+.25*b*(1-ro)+1.6*ro,-1.1);Q.lp=.4+.6*ro;Q.lc=.5-.7*ro;H[1][1].set(1.95,4.05+.13*b,-1.95);Q.rp=1.25;Q.rc=.95;H[2][1].set(-1.05,.3,1.2);H[3][1].set(1.05,.3,1.2);
  if(ro>.5&&!(A.did&2)){A.did|=2;cue('roar',{gain:1});cue('confetti',{gain:.8});ctx.gfx.shake(.85);}
  if(ro>.4){n[HEAD].getWorldPosition(tv);tv.z-=1.9;tv.y-=.2;for(let i=0;i<(low?2:4);i++){const h=conf[Math.floor(Math.random()*6)];puffs.add('paper',tv.x+(Math.random()-.5)*.5,tv.y,tv.z,(Math.random()-.5)*9,1.5+Math.random()*4.5,-4-Math.random()*8,2.6,.1,.1,h,-4.5,1.6);}if(Math.random()<.12)puffs.burst('dust',tv,1,{sp:2,up:1,life:.6,s0:.2,s1:.8,c:TINT.dust,vz:-7});}
  A.grip=1;}
 function doLook(dt,T,R,V,S){const t=real();if(!(A.did&8)){A.did|=8;clear(R);V.fx?.pool?.clear?.();}A.s=1;g.visible=true;A.near=1;rest();A.rate=11;A.yaw=damp(A.yaw,0,8,A.rdt);const q=t/.55,dst=4.7;A.x=damp(A.x,1.2,7,A.rdt);
  if(!(A.did&1)){A.did|=1;A.z=max(A.z,10);A.pose='fall';cue('fall',{gain:.7});}
  if(q<1){A.z=damp(A.z,dst,6.5,A.rdt);Q.pitch=.2;Q.hipP=.3;Q.y=-.5;Q.jaw=.6;Q.eye=1.3;H[0][1].set(-1.6,.42,-2.6);H[1][1].set(1.6,.42,-2.6);H[2][1].set(-1.1,.3,.4);H[3][1].set(1.1,.3,.4);tv.set(A.x+(Math.random()-.5)*3,.1,A.z-2);if(Math.random()<.2)puffs.burst('dust',tv,1,{spread:.8,sp:3,up:.6,life:.5,s0:.2,s1:.7,c:TINT.dust});}
  else{if(!(A.did&2)){A.did|=2;ctx.gfx.shake(.4);cue('step',{gain:.7});chunks.burst(tv.set(0,0,.4),low?7:14,{sp:2,up:2.4,s:.13,c:TINT.stone,vz:-1,spread:1.6,life:2.4});}
   A.z=damp(A.z,dst,6,A.rdt);const e=smooth((t-.6)/.5),h=sin((t-.6)*2.1);Q.pitch=-.26*e;Q.y=-.25*e;Q.neckP=-.1*e;Q.headP=(-.3+.16*sin((t-.6)*1.7))*e;Q.headR=.42*h*e;Q.headY=.22*sin((t-.6)*1.3)*e;Q.jaw=.12;Q.eye=1+.25*e;Q.sun=-.18*e;Q.tail=.9*e;H[0][1].set(-1.35,.42,-2.7);H[1][1].set(1.35,.42,-2.7);Q.lc=Q.rc=.55*e;
   // it scratches its head: where did that thing go?
   const s=smooth((t-1.9)/.35);if(s>0){H[1][1].set(lerp(1.35,1.45,s),lerp(.42,2.7,s)+.16*sin(t*17)*s,lerp(-2.7,-2.55,s));Q.rp=.9*s;Q.rc=.3+.4*sin(t*17)*s;}}}
 // Ziki goes where the paw goes, or down the hole. After the pose, before the picture
 const wq=new THREE.Quaternion();
 G.late=(V,R,over)=>{if(!over){if(A.mode==='ride'||A.mode==='wake')ride.late(V,R);return;}const Z=V.Z.root,t=ctx.time-A.rt;
  if(A.mode==='catch'){if(t<CT){const q=clamp(t/.4),k=1-(1-q)*(1-q);Z.position.set(0,R.y*(1-q)+1.5*sin(PI*q),lerp(0,CZ-4.6,k));Z.rotation.set(0,PI*(.5+.18*k),0,'YXZ');Z.rotateZ(TAU*k);return;}n[AR+3].getWorldPosition(tv);const b=sin(t*9),u=smooth((t-CT)/.16);Z.position.set(lerp(0,tv.x-.15,u),lerp(0,tv.y+.05,u),lerp(CZ-4.6,tv.z-.35,u));Z.rotation.set(0,PI*.68+.16*b,.12*sin(t*13),'YXZ');}
  else if(A.mode==='look'){const s=max(0,t-.42);A.fallY=.35*sin(min(1,t/.42)*PI)-8.5*s*s;Z.position.set(0,R.y+A.fallY,-min(1.1,t*3));Z.rotation.set(0,PI*(.5+.32*smooth(t/.3)),0,'YXZ');Z.rotateX(.25*sin(t*22));Z.rotateZ(.35-s*2.6);Z.visible=A.fallY>-26;if(A.fallY<-9&&!(A.did&4)){A.did|=4;puffs.burst('dust',tv.set(0,-9,-1.6),9,{sp:3,up:5,life:1.4,s0:.5,s1:2.4,c:'#ffffff'});}}};
 // ---- the camera, when there is something to see behind Ziki
 const PA=new V3(),LA=new V3(),PN=new V3(),LN=new V3(),dir=new V3();
 G.camera=(cam,dt,T,R,V,o)=>{const port=cam.aspect<1,wide=clamp((cam.aspect-1)/.8);let f=0;
  if(o.over&&(A.mode==='catch'||A.mode==='look')){const t=ctx.time-A.rt;
   // when the sheet with the metres comes, the guardian stands beside it (or, on a phone, above it)
   if(A.mode==='catch'){const k=smooth(t/1.7),q=smooth((t-.9)/.55);cam.position.set(port?.9:lerp(1.7,.5,k),lerp(1.25,1.75,k),(port?-.35:lerp(-.2,.1,k))+CZ-9.8);cam.up.set(.02*(1-k),1,0).normalize();cam.lookAt(port?0:lerp(-.6,-3.6*wide,q),port?lerp(2.7,.9,q):lerp(2.5,3.0,k),CZ-.8);f=port?82:lerp(66,62,q);}
   else{const k=smooth(t/1.5),S=R.sec,ob=S.obs.find(q=>q.kind==='gap'&&abs(q.d-R.d)<9),L=ob?ob.d+ob.len/2-R.d:4,q=smooth((t-.95)/.5);cam.position.set(port?2.2:lerp(3.1,2.6,k),lerp(4.3,3.7,k),-min(L,5)-(port?5.6:4.4));cam.up.set(0,1,0);cam.lookAt(port?.4:.6-3.3*wide*q,lerp(.2,1.5,smooth((t-.7)/.7))-(port?3.3*q:0),2.4);f=port?74:60;}
   if(f){cam.fov=f;cam.updateProjectionMatrix();}return;}
  const p=o.wait?0:1-(o.intro??0);if(p>=1){if(!R.over){
   // for the ambush the picture steps back and a little aside, so that the head and the hand have room next to the way
   const near=A.mode==='chase'||A.mode==='enter'||A.mode==='skid'?A.near*(A.z<4?1:0):0,k=A.ck=damp(A.ck||0,max(near*.55,smooth(A.of||0)*(A.palm>0?1:0)),A.palm>0?7:3.5,dt),e=A.cs=damp(A.cs||0,A.side,5,dt);
   if(k>.004){const q=ride.k>0?1-smooth(ride.k):1,u=k*q;cam.position.x-=e*(port?.35:.9)*u;cam.position.y+=(port?.5:.55)*u;cam.position.z+=(port?2.4:2.3)*u;cam.rotateY(-e*(port?.05:.085)*u);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();}
   ride.camera(cam,dt,T,R,V);}return;}
  // from beside the way in front of Ziki, looking back at the gate; then back along the edge and in behind. Never through what lies on the way
  const w=sin(T*.35)*.2;PN.copy(cam.position);cam.getWorldDirection(dir);LN.copy(PN).addScaledVector(dir,PN.z+8);const k=smooth((p-.4)/.6),kx=smooth((p-.6)/.4);
  PA.set(port?3.0:4.15+w,port?1.9:1.45,port?-6.2:-3.7);A.up=o.wait?0:damp(A.up||0,1,5,dt);LA.set(port?-.75:-1.5,(port?1.4:1.25)+A.up*(port?1.3:1.15),5);
  cam.position.set(lerp(PA.x,PN.x,kx),lerp(PA.y,PN.y,k)+.5*sin(PI*k),lerp(PA.z,PN.z,k));
  const u=1-k;dir.set(LA.x*u*u+LN.x*k*k-.6*2*u*k,LA.y*u*u+1.3*2*u*k+LN.y*k*k,LA.z*u*u-.4*2*u*k+LN.z*k*k);cam.up.set(-.14*sin(PI*k),1,0).normalize();cam.lookAt(dir);cam.fov=lerp(port?72:62,cam.fov,k);cam.updateProjectionMatrix();};
 G.reset();return G;}
