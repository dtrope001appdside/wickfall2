// THE RIDE: the guardian of the great festival scoops Ziki up, throws them onto its neck and thunders down the way. And the end of it, when the light goes out.
import * as THREE from 'three';
import {CHEST,NECK,HEAD} from './bones.js';
import {laneX,there,bit} from '../path.js';
import {U} from '../../gfx/shade.js';
import {clamp,damp,lerp,smooth} from '../../core/util.js';
const {sin,cos,PI,max,min,abs,exp}=Math,TAU=PI*2,V3=THREE.Vector3;
export const GOLD=['#ffd23f','#fff3c0','#ff9a2a'],PAPER=['#ffd84a','#ff5f8a','#4fd8ff','#8ff0a4','#ffffff','#ff8a3a'];
const TOSS=.78,FALL=1.25,HIGH=2.7,BIG=1.8,BYE=.75; // BYE: how long the farewell is seen from near
// K: what the guardian lends: {A,Q,H,WH,n,F,rest,paw,step,wreck,road,puffs,chunks,cue,gfx,low,side,mode}
export function createRide(K){const {A,Q,H,WH,n,F,rest,paw,wreck,road,puffs,chunks,cue,gfx,low}=K,p=new V3(),q=new V3(),seat=new V3(),X={k:0,on:false};
 let toss=0,joy=0,joyIn=1.2,lx=0,lift=0,lv=0,duck=0,scan=0,sad=0,lean=0,back=1,sw=0,x0=0,z0=0,y0=0,yw=0,zy=0,shots=0,bells=0,cyy=0,bye=-1,turn=0,punch=0,front=false,slamT=0,slk=0,fy=0,peek=0,peekIn=1.4,pk=0,ps=1;
 const wrap=a=>Math.atan2(sin(a),cos(a));
 X.start=(R,face)=>{front=!!face;slamT=fy=0;K.mode('ride');X.on=true;x0=A.x;z0=min(A.z,7);y0=A.y;yw=A.yaw;zy=0;lx=R.x;toss=joy=lift=lv=duck=sad=lean=peek=pk=0;joyIn=1.5;peekIn=.6;shots=0;bye=-1;turn=punch=0;X.shot=0;A.hot=0;A.act=null;A.near=1;A.boosted=0;back=-A.side;road.drop();cue('whoosh',{gain:.9});cue('bell',{gain:1});gfx.shake(.3);};
 // the great paws at a gallop with weight: both front paws strike almost together, then the hind legs push
 function romp(dt,v,k=1){const f=(1.42+v*.013)*k,o=A.ph;A.ph=(A.ph+dt*f)%1;const h=A.ph,w=h*TAU,go=1.9;rest();
  const a=paw(H[0][1],h,-go-1.5,go-1.3,-1.6,.42,1.75,.30),b=paw(H[1][1],h-.09,-go-1.5,go-1.3,1.6,.42,1.75,.30);paw(H[2][1],h-.50,-.9,2.1,-1.0,.3,.9,.32);paw(H[3][1],h-.58,-.9,2.1,1.0,.3,.9,.32);
  Q.lp=a?lerp(-1.25,.45,smooth(a)):0;Q.rp=b?lerp(-1.25,.45,smooth(b)):0;Q.lc=a?.8*sin(PI*a):0;Q.rc=b?.8*sin(PI*b):0;
  Q.y=.46*cos(w-.78*TAU);Q.pitch=.17*sin(w-.55*TAU);Q.chestP=.13*sin(w-.5*TAU);Q.hipP=-.26*sin(w-.5*TAU);Q.neckP=-Q.pitch*.8+.36;Q.headP=-Q.chestP*.8-.26+.09*sin(w*2)*(1-.8*sad);Q.headR=.07*sin(w*.5);Q.jaw=.34+.16*sin(w);Q.sun=.10+.06*sin(w+1);Q.tail=.45+.35*sin(w);Q.eye=1.05;
  // the muscles: a shoulder swells while its paw carries, a haunch while it pushes
  const load=(a,d)=>{a=((a%1)+1)%1;return a<d?sin(PI*a/d):-.45*sin(PI*(a-d)/(1-d));};K.m.uniforms.uFlex.value.set(load(h+.05,.36),load(h-.04,.36),load(h-.47,.38),load(h-.55,.38)).multiplyScalar(1-.6*sad);
  return h>=.02&&(o<.02||o>.6)&&h<.5;}
 function land(v,k){for(const e of[-1,1]){p.set(A.x+e*1.9,A.y+.15,A.z-2.7);puffs.burst('dust',p,low?2:Math.round(3*k),{spread:.7,sp:3.4,up:.8*k,life:.34,s0:.3,s1:1.0*k,c:K.tint.dust,vx:e*4.5,vz:-v*.35});if(!low)chunks.burst(p,3,{sp:3,up:7*k,s:.18,c:K.tint.stone,vx:e*4,floor:A.y,vz:-v*.55,life:.9});}
  gfx.shake(.2*k);cue('step',{gain:min(1,.75*k)});if(++bells&1)cue('bell',{gain:.32});}
 // what stands in the other time does not stand here: only the dangers that are there
 const ahead=(R,v)=>{let m=9;for(const o of R.sec.obs){if(o.done||o.hit||o.kind==='gap'||!there(o,true)||!(o.lanes&bit(R.lane)))continue;const e=(o.d-R.d)/v;if(e>-.02&&e<m)m=e;}return m;};
 X.event=(e,R,V)=>{if(e.k==='smash'){shots++;toss=1;punch=1;p.set(0,.9,-3.6);const c=K.tint;if(sad>.4){puffs.burst('dust',p,3,{c:c.dust,vz:-R.v*.8});toss=0;return;}chunks.burst(p,low?6:16,{sp:11,up:6.5,s:.36,c:c.stone,spread:1.2,vz:-R.v*.95,life:.9});puffs.burst('dust',p,low?2:4,{spread:1.4,sp:7,up:.9,life:.27,s0:.5,s1:1.35,c:c.dust,vz:-R.v*.8});puffs.burst('spark',p,low?8:22,{spread:1,sp:13,up:6,life:.6,s0:.26,s1:.05,c:GOLD,grav:-14,vz:-R.v*.85});puffs.burst('paper',p,low?3:8,{spread:1,sp:9,up:6,life:1.1,s0:.13,s1:.13,c:PAPER,grav:-6,vz:-R.v*.6});
    gfx.shake(.4);cue('smash',{gain:1});if(shots%3===1){joy=.95;cue('roar',{gain:.8,pitch:1.25});}}
  else if(e.k==='stomp'){joy=0;peek=0;cue('whoosh',{gain:1});cue('growl',{gain:.9,pitch:1.2});puffs.burst('dust',p.set(A.x,A.y+.2,A.z+1.6),low?3:8,{spread:1.6,sp:5,up:1.4,life:.6,s0:.5,s1:1.7,c:K.tint.dust,vz:-R.v*.3});}
  else if(e.k==='slam'){slamT=.42;punch=1;toss=0;land(R.v,2);for(const x of[-1.5,0,1.5]){p.set(A.x+x,A.y+.2,A.z-4.2);chunks.burst(p,low?5:12,{sp:9,up:12,s:.34,c:K.tint.stone,floor:A.y,vz:-R.v*.75,life:1.1});puffs.burst('spark',p,low?4:12,{spread:1,sp:12,up:9,life:.7,s0:.28,s1:.05,c:GOLD,grav:-16,vz:-R.v*.7});}cue('crash',{gain:1});cue('bell',{gain:1});if(e.n)cue('roar',{gain:.9,pitch:1.15});}
  else if(e.k==='bound'){lv=1;joy=max(joy,.5);cue('whoosh',{gain:.8});}
  else if(e.k==='thud'){land(R.v,1.7);gfx.shake(.6);cue('crash',{gain:.5});cue('bell',{gain:.8});}};
 // it carries Ziki. dn: how high the way is at z
 // the farewell needs a second and a half without a corner and with nothing on the way
 const clear=(R,S,v)=>{if(S.kind!=='run'||S.turn&&S.d0+S.len-R.d<v*1.6)return false;for(const o of S.obs)if(!o.done&&!o.hit&&there(o,true)&&o.d>R.d-3&&!(o.kind==='gap'&&!(o.lanes&bit(R.lane)))&&o.d-o.len*.5-R.d<v*1.15)return false;return true;};
 X.update=(dt,T,R,V,S,dn)=>{const v=max(R.v*R.dip,9),t=A.t,port=F.port;A.keep=false;K.m.uniforms.uNear.value=0;K.m.uniforms.uFill.value=damp(K.m.uniforms.uFill.value,1,5,dt);K.g.visible=true;A.s=damp(A.s,port?1.02:1.0,5,dt);
  sw=wrap(S.h*PI/2-V.root.rotation.y);const want=laneX(R.lane)-R.x;lean=damp(lean,clamp(want*.2,-.36,.36)-clamp(sw,-1,1)*.42,9,dt);A.x-=abs(R.x-lx)<1.5?(R.x-lx)*.55:0;lx=R.x;
  // the end is near: it slows, and looks round
  if(bye>=0)bye+=dt;else if(R.ride<2.2&&R.ride>.8&&t>1.5&&clear(R,S,v))bye=0;const near_=bye>=0&&bye<BYE,end=near_||R.ride<.5&&t>1.5&&!R.golden;sad=damp(sad,end?1:bye>=0&&!R.golden?.4:0,near_?13:7,dt);punch=max(0,punch-dt*3);
  const hit=romp(dt,v,1-.38*sad),near=ahead(R,v);duck=damp(duck,near<.30&&sad<.5?1:0,near<.3?17:8,dt);toss=max(0,toss-dt*2.9);joy=max(0,joy-dt);joyIn-=dt;if(joyIn<0&&sad<.1&&t>1){joyIn=2.6+Math.random();joy=.85;cue('roar',{gain:.75,pitch:1.2});}
  const air=max(0,R.y-HIGH);lift=damp(lift,air*1.35,26,dt);const fly=smooth(lift/.5);
  // horns down, through it, and up again
  {const u=sin(PI*toss)*(toss>0?1:0);Q.neckP+=-.62*duck+.52*u;Q.headP+=-.42*duck+.40*u;Q.headR+=.34*u*(shots&1?1:-1);Q.y-=.35*duck;Q.pitch+=-.09*duck+.06*u;Q.sun+=.25*u;}
  // now and then it looks round at the friend on its back: the whole face is seen from the side
  {peekIn-=dt;if(peekIn<0&&peek<=0&&near>.75&&sad<.05&&t>1.3){peek=1.6;peekIn=2.9+Math.random();ps=(X.sd||0)>=0?1:-1;joy=max(joy,.3);}if(peek>0&&(near<.32||sad>.1))peek=min(peek,.22);peek=max(0,peek-dt);pk=damp(pk,peek>.2?1:0,peek>.2?9:7,dt);A.gazeAt=pk>.3?seat:null;
   if(pk>.01){Q.neckY=ps*-.62*pk;Q.headY=ps*-.98*pk;Q.headR+=ps*(-.16+.07*sin(T*7))*pk;Q.neckP=lerp(Q.neckP,.62,pk);Q.headP=lerp(Q.headP,-.10,pk);Q.sun-=.75*pk;Q.jaw=lerp(Q.jaw,.42+.1*sin(T*9),pk);Q.low=lerp(Q.low,.85,pk);Q.brow=lerp(Q.brow,1,pk);Q.ear=lerp(Q.ear,.9,pk);}}
  if(joy>0&&duck<.4){const u=(1-pk)*min(1,joy*4,(.85-joy)*6+.2);Q.jaw=max(Q.jaw,1.05*u);Q.headP+=.30*u;Q.neckP+=.16*u;Q.sun+=.30*u;Q.headR+=.1*sin(T*19)*u;}
  if(fly>.02){const r=clamp((R.y-HIGH-(X.ly||0))/max(dt,.004)*.05,-1,1);H[0][1].lerp(q.set(-1.7,1.1,-3.4),fly);H[1][1].lerp(q.set(1.7,1.3,-3.4),fly);H[2][1].lerp(q.set(-1.05,.9,3.0),fly);H[3][1].lerp(q.set(1.05,1.0,3.0),fly);Q.lp=Q.rp=lerp(Q.lp,.5,fly);Q.lc=Q.rc=lerp(Q.lc,-.4,fly);Q.pitch=lerp(Q.pitch,.26*r,fly);Q.y*=1-fly;Q.tail=1;Q.jaw=max(Q.jaw,.9*fly);}X.ly=air;
  // THE STOMP: up on the hind legs with both fists over its head, and down with the whole weight
  slamT=max(0,slamT-dt);if(R.stomp){const k=R.stomp.t/R.stomp.T,up=smooth(k/.4),d=smooth((k-.66)/.30),w=up*(1-d);for(const e of[-1,1]){const h=H[e>0?1:0][1];h.lerp(q.set(e*lerp(1.9,1.35,d),lerp(6.4,.5,d),lerp(-1.5,-3.9,d)),up);}H[2][1].lerp(q.set(-1.15,lerp(-.1,1.2,d),lerp(1.3,3.0,d)),up);H[3][1].lerp(q.set(1.15,lerp(-.1,1.2,d),lerp(1.3,3.0,d)),up);Q.lp=Q.rp=lerp(1.0,-.2,d);Q.lc=Q.rc=lerp(1.1,.9,d);Q.pitch=lerp(Q.pitch,lerp(.85,-.42,d),up);Q.hipP=lerp(Q.hipP,-.35*(1-d),up);Q.neckP=lerp(Q.neckP,lerp(-.15,.42,d),up);Q.headP=lerp(Q.headP,lerp(.25,.12,d),up);Q.headY=Q.neckY=0;Q.jaw=max(Q.jaw,1.1*w+.6*d);Q.sun=.6*up;Q.y=.3*w-.5*d;Q.tail=1;}
  else if(slamT>0){const u=smooth(slamT/.30);for(const e of[-1,1])H[e>0?1:0][1].lerp(q.set(e*1.35,.42,-3.7),u);Q.pitch=lerp(Q.pitch,-.34,u);Q.y=lerp(Q.y,-.85,u);Q.neckP=lerp(Q.neckP,.5,u);Q.headP=lerp(Q.headP,.2,u);Q.jaw=max(Q.jaw,1.1*u);Q.sun=max(Q.sun,.7*u);}
  if(hit&&fly<.3&&!R.stomp)land(v,1-.3*sad);
  // sad eyes over the shoulder. The light goes out in them
  if(sad>.01){Q.neckY=back*-.72*sad;Q.headY=back*-.74*sad;Q.headR+=back*(.10+.05*sin(T*1.7))*sad;Q.headP=lerp(Q.headP,-.16,sad);Q.neckP=lerp(Q.neckP,.02,sad);for(const q of['y','pitch','chestP','hipP'])Q[q]*=1-.72*sad;Q.jaw*=1-.96*sad;if(sad>.8&&Math.random()<dt*7){n[HEAD].getWorldPosition(p);puffs.add('spark',p.x+back*.95,p.y+.15,p.z+(Math.random()<.5?-.5:.5),0,-1.2,-v*.98,.7,.13,.08,'#8fe0ff',-7,.6);}Q.eye=lerp(1.05,.62,sad);Q.tail*=1-.7*sad;Q.sun-=.25*sad;}
  A.sad=sad;const gone=R.golden?-1:bye>=0&&bye<BYE?bye-.30:.62-R.ride,dim=smooth(gone/.36);K.m.uniforms.uEyeL.value=gone>0?max(.06,(1-dim)*(.6+.4*(sin(T*34)>-.2?1:.2))):1;K.m.uniforms.uFlick.value=R.ride<.5&&t>1&&!R.golden?-.55*smooth((.5-R.ride)/.45):0;
  // in from the side and under Ziki
  const u=smooth(clamp(t/.62)),o=1-u;A.x=damp(A.x,0,9,dt);if(o>0){A.x=lerp(x0,0,u);A.z=lerp(z0,1.3,u);}else A.z=damp(A.z,1.3+.9*sad,5,dt);A.yaw=lerp(yw,-sw*.75-want*.07-ps*.30*pk,u);X.pk=pk;A.rz=-lean*u;A.y=lerp(y0,dn(A.z),u)+lift+(o>0?1.2*sin(PI*u)*.4:0);
  // the one that stood in the way: it dives under Ziki, who runs up over its bowed head, and turns round beneath their feet
  if(front&&t<.95){const u1=smooth(t/.46),u2=smooth((t-.34)/.46),b=1-smooth((t-.16)/.24);A.x=lerp(x0,0,u1);A.z=lerp(z0,1.3,u1);A.yaw=lerp(PI*(A.side||1),-sw*.75,u2);A.y=lerp(y0,dn(A.z),u1)+.9*sin(PI*u2);Q.y-=1.0*b;Q.pitch-=.3*b;Q.neckP=lerp(Q.neckP,-.5,b);Q.headP=lerp(Q.headP,.3,b);Q.jaw*=1-b;for(const w of WH)w.big=damp(w.big||1,1,8,dt);if(t>.34&&t<.8&&Math.random()<dt*40){p.set(A.x+(Math.random()-.5)*5,A.y+.1,A.z+(Math.random()-.5)*4);puffs.burst('dust',p,1,{spread:.8,sp:5,up:1.6,life:.7,s0:.5,s1:1.9,c:K.tint.dust,vz:-v*.4});}}
  // the open paw under Ziki, up, and let go
  const f=A.side>0?0:1;if(!front&&t<.46){const k=smooth(t/.10)*(1-smooth((t-.34)/.12));WH[f].k=k;WH[f].roll=PI*k;WH[f].v.set(A.side*.25,max(.35,zy-.55),-.35);Q[f?'rp':'lp']=0;Q[f?'rc':'lc']=.2;}else{WH[f].roll=0;for(const w of WH){w.yaw=0;w.big=damp(w.big||1,1,8,dt);}}
  // nothing may pass between the farewell and the eye
  if(R.ride<3.3&&t>1)wreck.clearSide(V,S,R.d-5,R.d+10,back,3.6,9);
  // whatever hangs over the way flies; what is too big for that is gone before it can stand before the lens
  if((scan-=dt)<0){scan=.05;if(S.kind==='run'&&t>.35){const c=wreck.crash(V,S,R.d+1.5,R.d+7);if(c){p.set(clamp(wreck.last.y,-4,4)-R.x,5.5,-6);chunks.burst(p,low?2:4,{sp:9,up:5,s:.3,c:K.tint.stone,vz:-R.v*.9,life:.8});gfx.shake(.3);cue('smash',{gain:.6});}
    if(hit)for(const e of[-1,1])wreck.hit(V,S,R.d+1,R.d+4,e,3.4,4.9,{kerb:true,sp:.7});}}
  if(!low||Math.random()<.4){if(Math.random()<dt*16){n[HEAD].getWorldPosition(p);puffs.add('paper',p.x+(Math.random()-.5)*3.2,p.y+.6,p.z+.5,(Math.random()-.5)*3,1.5+Math.random()*2,-R.v*.55,1.5,.11,.11,PAPER[Math.random()*6|0],-3,1.4);}}
  return 0;};
 // ---- after it: Ziki is off, the ember comes back
 X.stop=(R,gold)=>{X.on=false;A.gazeAt=null;X.gold=!!gold;K.mode('wake');A.side=A.to=K.side(R,A.side);x0=A.x;z0=A.z;y0=A.y;yw=A.yaw;A.w1=A.w2=0;sad=A.sad=0;};
 X.wake=(dt,T,R,V,S,dn,at)=>{const t=A.t,u=smooth((t-.10)/.62),e=A.side,v=max(R.v*R.dip,9);K.g.visible=true;A.near=1;romp(dt,v,.8);const b=1-smooth((t-.45)/.2),r=smooth((t-.52)/.12)*(1-smooth((t-1.05)/.25));
  // it stumbles, its head hangs; then the embers catch, and it roars at the one it carried a moment ago
  if(X.gold){Q.jaw=.5;Q.tail=1;A.x=lerp(x0,at.x,u);A.z=lerp(z0,at.z,u);A.yaw=lerp(yw,at.yaw,u);A.y=lerp(y0,dn(A.z)+(u>.5?road.top:0),u);if(t>.25)road.need(S,R.d-A.z,e,12);if(t>.75){X.gold=false;K.bye(R);}return;} // still a friend: it falls back beside the way and waves
  Q.y-=.55*b;Q.neckP-=.5*b;Q.headP-=.5*b;Q.jaw=.05+1.1*r;Q.eye=lerp(.1,1.45,smooth((t-.5)/.12));K.m.uniforms.uEyeL.value=1;K.m.uniforms.uFlick.value=0;Q.sun=-.2*b+.5*r;Q.neckY=lerp(0,e*.5,r);Q.headY=lerp(0,e*.62,r);Q.headP+=.24*r+.05*sin(T*47)*r;Q.pitch+=.24*r;Q.headR=.06*sin(T*39)*r;H[0][1].y+=1.1*r;H[1][1].y+=1.1*r;
  A.x=lerp(x0,at.x,u);A.z=lerp(z0,at.z,u);A.yaw=lerp(yw,at.yaw,u);A.rz*=1-u;A.y=lerp(y0,dn(A.z)+(u>.5?road.top:0),u);if(t>.25)road.need(S,R.d-A.z,e,12);
  if(t>.52&&!A.w1){A.w1=1;cue('roar',{gain:1});gfx.shake(.85);n[HEAD].getWorldPosition(p);puffs.burst('spark',p,low?8:24,{spread:1.2,sp:9,up:6,life:.8,s0:.24,s1:.05,c:['#ff7a1a','#ffc04a','#ff4a1a'],grav:-6,vz:-v*.8});puffs.burst('dust',p,low?3:7,{spread:1.5,sp:6,up:2,life:.9,s0:.6,s1:2.4,c:K.tint.dust,vz:-v*.8});}
  if(t>FALL)K.mode('chase');};
 // ---- where Ziki sits. After the pose, before the picture
 const e1=new THREE.Euler(0,0,0,'YXZ');
 X.late=(V,R)=>{const Z=V.Z.root,t=A.t;seat.set(0,1.36,-.07).applyMatrix4(n[CHEST].matrixWorld);
  if(A.mode==='ride'&&front&&t<TOSS){ // over the head, the neck and the shoulders, on their own feet
   let y=0;for(const[b,r,w]of[[HEAD,1.05,1.9],[NECK,1.0,1.7],[CHEST,1.36,2.6]]){p.setFromMatrixPosition(n[b].matrixWorld);y=max(y,(p.y+r)*(1-smooth((abs(p.z)-w*.45)/(w*1.1))));}const h=smooth((t-.36)/.38);y=lerp(y,seat.y,h);fy=y>fy?damp(fy,y,26,X.dt||.016):damp(fy,y,12,X.dt||.016);zy=fy;Z.position.set(seat.x*h,fy,seat.z*h);Z.rotation.set(0,PI/2,0,'YXZ');Z.rotateZ(.35*(1-h)*smooth(t/.1));Z.scale.multiplyScalar(lerp(1,BIG,smooth(t/TOSS)));}
  else if(A.mode==='ride'){const k=clamp(t/TOSS);if(k<1){const u=smooth(k),y=lerp(min(R.y,.4),seat.y,u)+2.5*sin(PI*Math.pow(k,1.25));zy=y;Z.position.set(lerp(0,seat.x,u),y,lerp(0,seat.z,u));{/* half a turn, face to whoever watches, and back into the saddle: never head down */const f=smooth(k/.34)*(1-smooth((k-.66)/.34));Z.rotation.set(0,PI/2+A.side*PI*.86*f,0,'YXZ');Z.rotateZ(.22*f);Z.rotateX(A.side*.16*sin(PI*k));}}
   else{Z.position.copy(seat);Z.position.y+=.05*abs(sin(A.ph*TAU));/* glad, Ziki turns round to whoever watches */turn=damp(turn,joy>.12&&sad<.2&&t>1?1:0,8,X.dt||.016);e1.set(0,PI/2+A.yaw+(sad*back*-.5)+back*2.15*turn,0);Z.rotation.copy(e1);Z.rotateX(A.rz*-.6);}
   Z.scale.multiplyScalar(lerp(1,BIG,smooth(k)));}
  else if(A.mode==='wake'&&t<.42){const k=clamp(t/.42),u=smooth(k);p.copy(Z.position);Z.position.lerpVectors(seat,p,u);Z.position.y=lerp(seat.y,p.y,k*k)+.9*sin(PI*k);Z.scale.multiplyScalar(lerp(BIG,1,u));}};
 X.pose=()=>A.mode==='wake'?(A.t<.42?'star':null):A.mode!=='ride'?null:front&&A.t<.62?'run':A.t<TOSS*.9?'star':X.up?'cheer':sad>.4?'sad':duck>.75||abs(lean)>.34?'cling':'cheer';
 // ---- the picture of it: from behind and above, the whole beast, the small rider between the horns, and the way beyond them
 const P0=new V3(),L0=new V3(),d0=new V3(),C=new V3(),L=new V3();
 X.camera=(cam,dt,T,R,V)=>{const go=A.mode==='ride'?1:0;X.k=go?min(1,X.k+dt/.85):max(0,X.k-dt/.95);if(X.k<=0){if(X.near){X.near=0;U.uNear.value.x=.35;U.uNear.value.y=1.9;}return;}
  X.near=1;U.uNear.value.x=lerp(.35,2.6,X.k);U.uNear.value.y=lerp(1.9,4.4,X.k);
  const port=cam.aspect<1,k=smooth(X.k),t=A.t,b=smooth(X.b=damp(X.b||0,go&&bye>=0&&bye<BYE?1:0,go?15:9,dt)),sway=sin(T*.9)*.35;cyy=damp(cyy,lift*(R.stomp?.95:.62),R.stomp?13:6,dt);slk=damp(slk,R.stomp?1:slamT>0?.6:0,R.stomp?9:5,dt);X.dt=dt;
  // on a wide screen a crane: high over the shoulder, then low along the flank and up again, always on the side where more of the way is; it banks into the swing
  const w=T*.62+1,low_=port?0:.5+.5*sin(w),sd=damp(X.sd??0,clamp(-R.x*.55,-1.4,1.4)+sin(w*.5)*2.3,2.2,dt),bk=port?0:clamp((sd-(X.sd??sd))/max(dt,.004)*.035,-.09,.09);X.sd=sd;X.bk=damp(X.bk||0,bk,4,dt);
  // up and round in one swing; for the farewell nearer and beside its face
  // for the farewell it swings to the side: the great face, its horns, and the small rider above it
  C.set(lerp((port?sway:sd)-lean*2.2+sw*1.1,back*(port?5.9:5.5),b),lerp(port?8.4:8.3-1.7*low_-lift*1.1,port?4.7:4.5,b)+cyy+slk*.9,lerp(port?10.6:10.9-.8*low_-punch*.5,-.9,b)+slk*2.6);L.set(lerp((port?0:sd*.25)-lean*1.2-sw*1.6,back*.3,b),lerp(port?1.9:.9+.5*low_,port?4.2:4.35,b)+cyy*.9+slk*1.1,lerp(port?-7.5:-13,.15,b));
  {const q=pk*(1-b)*go,z=port?.55:1;C.x+=ps*3.1*z*q;C.y-=1.9*z*q;C.z-=1.5*z*q;L.x+=ps*.4*q;L.y+=.9*q;} // it swings out to see the face
  const arc=go?sin(PI*k):0;C.x+=-A.side*2.6*arc;C.z+=.6*arc;
  P0.copy(cam.position);cam.getWorldDirection(d0);L0.copy(P0).addScaledVector(d0,P0.z+8);cam.position.lerpVectors(P0,C,k);L0.lerp(L,k);const r=(-lean*(port?.32:.5)*(1-b)-X.bk*(1-b)+sin(A.ph*TAU)*.008)*k;cam.up.set(sin(r),cos(r),0);cam.lookAt(L0);const f=lerp(cam.fov,lerp((port?70:62)+min(8,max(0,R.v-18)*.6)+punch*4,port?86:70,b),k);if(abs(f-cam.fov)>.01){cam.fov=f;cam.updateProjectionMatrix();}};
 // is this a picture to keep? Ziki on its back and glad, both horns and the way ahead in view, nothing in between
 X.photo=R=>{const S=R.sec,t=A.t;if(A.mode!=='ride'||X.k<1||X.b>.02||bye>=0||t<1.6||lift>.25||duck>.3||abs(lean)>.16||abs(sw)>.05||S.kind!=='run'||S.turn&&S.d0+S.len-R.d<R.v*1.3)return 0;return turn>.85?2:t>3.2?1:0;};
 X.reset=()=>{X.sd=undefined;X.on=false;X.k=X.b=0;A.sad=0;K.m.uniforms.uEyeL.value=1;K.m.uniforms.uFlick.value=0;U.uNear.value.x=.35;U.uNear.value.y=1.9;WH[0].roll=WH[1].roll=0;};
 return X;}
