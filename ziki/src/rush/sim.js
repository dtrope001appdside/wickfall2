// The rules of running, in three dimensions. No picture and no clock of its own in here: the same steps always give the same run,
// so a bot can prove that every course can be done (tests/r-*.mjs).
// Ahead is -z. A solid is a box (hw,hh,hd are half sizes) or, with `r`, a round plate. x,y,z is its middle.
import {clamp} from '../core/util.js';
export const STEP=1/120;
export const K={run:7.6,top:9.6,hopTop:10.8,acc:58,air:30,stop:46,gUp:27,gDown:36,jump:10.2,cut:.5,coyote:.12,buffer:.14,hop:.13,slide:.62,slideUp:1.28,wait:.22,r:.38,tall:.95,low:.45,step:.34,zip:19,reach:8.5};
const {hypot,abs,max,min,sin,cos,sign,floor}=Math;
export const newBody=(x=0,y=0,z=0)=>({x,y,z,px:x,py:y,pz:z,vx:0,vy:0,vz:0,yaw:-Math.PI/2,on:null,air:0,buf:0,flow:0,hops:0,slideT:0,slideW:0,stun:0,zip:null,safe:0,cap:0,landT:9,last:null,boost:null,cut:false});
export function createWorld(solids=[]){
 const W={t:0,solids,movers:solids.filter(s=>s.move),arms:[],balls:[],blooms:[],sparks:[],ev:[],floor:-14,mul:1,jumpMul:1,slideMul:1,grid:null};
 W.add=s=>{W.solids.push(s);if(s.move)W.movers.push(s);return s;};
 // solids are looked up in slices of 8 m along z, so a long track costs no more than a short one
 W.index=()=>{const g=new Map();for(const s of W.solids){const a=floor((s.z-(s.hd??s.r)-(s.mz||0)-1)/8),b=floor((s.z+(s.hd??s.r)+(s.mz||0)+1)/8);for(let i=a;i<=b;i++){let l=g.get(i);if(!l)g.set(i,l=[]);l.push(s);}}W.grid=g;return W;};
 const NONE=[];W.near=z=>W.grid?W.grid.get(floor(z/8))||NONE:W.solids;
 // where a moving thing is at a given time; used by the step and by the bot that looks ahead
 W.at=(s,t,o={})=>{o.x=s.x0??s.x;o.y=s.y0??s.y;o.z=s.z0??s.z;const m=s.move;if(m){const q=sin((t*m.v+(m.p||0))*Math.PI*2);o.x+=(m.x||0)*q;o.y+=(m.y||0)*q;o.z+=(m.z||0)*q;}return o;};
 W.there=(s,t=W.t)=>{if(s.beat!=null){const p=((t/s.every+s.beat*.5)%1+1)%1;return p<.56;}if(s.drop)return !(s.gone>0&&s.gone>.5);return true;};
 const o={};
 W.tick=()=>{W.t+=STEP;for(const s of W.movers){W.at(s,W.t,o);s.dx=o.x-s.x;s.dy=o.y-s.y;s.dz=o.z-s.z;s.x=o.x;s.y=o.y;s.z=o.z;}
  for(const s of W.drops||NONE)if(s.gone>0){s.gone+=STEP;if(s.gone>3.1)s.gone=0;}};
 W.over=(s,x,z,m=0)=>s.r?hypot(x-s.x,z-s.z)<s.r+m:abs(x-s.x)<s.hw+m&&abs(z-s.z)<s.hd+m;
 W.top=s=>s.y+s.hh;
 // the highest floor under a point, for shadows on the ground and for the camera
 W.under=(x,y,z)=>{let b=-99;for(const s of W.near(z))if(W.there(s)&&W.over(s,x,z,.1)){const t=s.y+s.hh;if(t<=y+.3&&t>b)b=t;}return b;};
 return W;}
const say=(W,B,k,x)=>W.ev.push({k,b:B,...x});
export const isLow=B=>B.slideT>0;
// I: {x,z} the way to go in the world, length 0..1; jump, slide: true on the step they are pressed; hold: jump is still held
export function moveBody(W,B,I){const dt=STEP;B.px=B.x;B.py=B.y;B.pz=B.z;B.landT+=dt;
 if(B.on){B.x+=B.on.dx||0;B.y+=B.on.dy||0;B.z+=B.on.dz||0;}
 if(B.stun>0)B.stun-=dt;if(B.safe>0)B.safe-=dt;if(B.slideW>0)B.slideW-=dt;
 let ix=I.x||0,iz=I.z||0,il=hypot(ix,iz);if(il>1){ix/=il;iz/=il;il=1;}if(B.stun>0||B.zip){ix*=.15;iz*=.15;}
 if(I.jump)B.buf=K.buffer;else if(B.buf>0)B.buf-=dt;
 let sp=hypot(B.vx,B.vz);
 // running on without a break makes Ziki faster. A bump or a stop takes it away again
 const along=sp>.5&&il>.3?(B.vx*ix+B.vz*iz)/(sp*il):0;
 if(il>.6&&along>.35&&sp>K.run*.7)B.flow=min(1,B.flow+dt/2.6);else B.flow=max(0,B.flow-dt/(il>.3?.8:.35));
 const base=(W.speed??(K.run+(K.top-K.run)*B.flow))*W.mul*(B.mul||1),hopUp=1+.035*min(B.hops,4);let cap=base*hopUp;B.cap=cap;
 // slide
 if(I.slide&&B.slideT<=0&&B.slideW<=0&&B.stun<=0&&!B.zip){B.slideT=K.slide*W.slideMul;const a=il>.2?Math.atan2(iz,ix):B.yaw,v=max(sp,cap)*K.slideUp;B.vx=cos(a)*v;B.vz=sin(a)*v;if(!B.on)B.vy=min(B.vy,-7);say(W,B,'slide');sp=v;}
 if(B.slideT>0){B.slideT-=dt;if(B.slideT<=0){let low=false;for(const s of W.near(B.z))if(!s.ghost&&W.there(s)&&W.over(s,B.x,B.z,K.r*.6)&&s.y-s.hh>B.y+.1&&s.y-s.hh<B.y+K.tall)low=true;if(low)B.slideT=.05;else B.slideW=K.wait;}
  const a=Math.atan2(B.vz,B.vx);if(il>.2){const w=Math.atan2(iz,ix);let d=Math.atan2(sin(w-a),cos(w-a));d=clamp(d,-2.6*dt,2.6*dt);const v=max(cap*.9,sp-cap*.35*dt);B.vx=cos(a+d)*v;B.vz=sin(a+d)*v;}}
 else{const A=(B.on?(il>.05?K.acc:K.stop):K.air)*(W.speed?max(1,W.speed/9):1)*dt,tx=ix*cap,tz=iz*cap,dx=tx-B.vx,dz=tz-B.vz,d=hypot(dx,dz),k=(!B.on&&il<.05)?.25:(!B.on&&along>.6&&sp>cap)?.12:1;if(d>1e-6){const q=min(1,A*k/d);B.vx+=dx*q;B.vz+=dz*q;}}
 if(il>.15&&B.stun<=0){const w=Math.atan2(iz,ix);B.yaw+=Math.atan2(sin(w-B.yaw),cos(w-B.yaw))*(1-Math.exp(-16*dt));}
 // tongue: in the air, near a glowing flower, the jump button pulls Ziki to it and throws Ziki on
 if(B.zip){const f=B.zip,dx=f.x-B.x,dy=f.y-.6-B.y,dz=f.z-B.z,d=hypot(dx,dy,dz);if(d<.75||f.t>.9){B.zip=null;const h=hypot(f.dx,f.dz)||1,v=max(cap,9);B.vx=f.dx/h*v;B.vz=f.dz/h*v;B.vy=K.jump*W.jumpMul*1.02;B.air=9;B.cut=true;say(W,B,'fling',{f:f.f});}else{f.t+=dt;B.vx=dx/d*K.zip;B.vy=dy/d*K.zip;B.vz=dz/d*K.zip;}}
 else if(B.buf>0&&!B.on&&B.air>K.coyote){const f=reach(W,B,ix,iz);if(f){B.buf=0;B.slideT=0;B.zip={x:f.x,y:f.y,z:f.z,f,t:0,dx:f.x-B.x,dz:f.z-B.z};f.used=W.t;say(W,B,'zip',{f});}}
 // jump
 if(B.buf>0&&(B.on||B.air<K.coyote)&&B.stun<=0&&!B.zip&&!W.noJump){let roof=false;if(isLow(B))for(const s of W.near(B.z))if(!s.ghost&&W.there(s)&&W.over(s,B.x,B.z,K.r*.6)&&s.y-s.hh>B.y+.1&&s.y-s.hh<B.y+K.tall)roof=true;
  if(!roof){B.hops=B.landT<K.hop?B.hops+1:0;B.buf=0;B.vy=K.jump*W.jumpMul+max(0,(B.on?.dy||0)/STEP*.6);B.on=null;B.air=9;B.cut=false;if(B.slideT>0){B.slideT=0;say(W,B,'long');}say(W,B,'jump',{n:B.hops});}}
 if(!I.hold&&!B.cut&&B.vy>2&&!B.on&&!B.zip){B.vy*=K.cut;B.cut=true;}
 if(B.on&&B.landT>K.hop*2)B.hops=0;
 if(!B.zip){B.vy-=(B.vy>0?K.gUp:K.gDown)*dt;B.vy=max(B.vy,-26);}
 // sideways
 const tall=isLow(B)?K.low:K.tall;B.x+=B.vx*dt;B.z+=B.vz*dt;
 if(!B.zip)for(let n=0;n<2;n++)for(const s of W.near(B.z)){if(s.ghost||!W.there(s))continue;const t=s.y+s.hh,b=s.y-s.hh;if(t<=B.y+(B.on?K.step:.12)||b>=B.y+tall)continue;
  let nx,nz,d;if(s.r){nx=B.x-s.x;nz=B.z-s.z;d=hypot(nx,nz)||1e-4;if(d>=s.r+K.r)continue;nx/=d;nz/=d;d=s.r+K.r-d;}
  else{const cx=clamp(B.x,s.x-s.hw,s.x+s.hw),cz=clamp(B.z,s.z-s.hd,s.z+s.hd);nx=B.x-cx;nz=B.z-cz;d=hypot(nx,nz);if(d>=K.r)continue;if(d>1e-5){nx/=d;nz/=d;d=K.r-d;}else{const ax=s.hw-abs(B.x-s.x),az=s.hd-abs(B.z-s.z);if(ax<az){nx=sign(B.x-s.x)||1;nz=0;d=ax+K.r;}else{nx=0;nz=sign(B.z-s.z)||1;d=az+K.r;}}}
  // nearly on top while going up: let Ziki scramble over the edge
  if(!B.on&&t-B.y<.42&&B.vy>-4){B.y=t;B.vy=max(B.vy,0);continue;}
  B.x+=nx*d;B.z+=nz*d;const vn=B.vx*nx+B.vz*nz;if(vn<0){B.vx-=nx*vn;B.vz-=nz*vn;if(vn<-5.5){B.flow*=.25;B.hops=0;say(W,B,'bump');}}}
 // up and down
 const y0=B.y,was=B.on;B.y+=B.vy*dt;let g=null,gt=-99;
 if(!B.zip)for(const s of W.near(B.z)){if(s.ghost||!W.there(s))continue;const t=s.y+s.hh,b=s.y-s.hh;
  if(B.vy<=0&&y0>=t-(was?K.step+.02:.16)-max(0,(s.dy||0))&&B.y<=t+(was?.1:0)&&W.over(s,B.x,B.z,.2)&&t>gt){g=s;gt=t;}
  else if(B.vy>0&&y0+tall<=b+.05&&B.y+tall>b&&W.over(s,B.x,B.z,.1)){B.y=b-tall;B.vy=0;}}
 if(g){B.y=gt;const v=B.vy;B.vy=0;B.on=g;B.air=0;if(!was){B.landT=0;say(W,B,'land',{v,s:g});}touch(W,B,g);}
 else{if(was)B.air=0;B.on=null;B.air+=dt;}
 for(const a of W.arms){if(abs(a.z-B.z)>a.len+1||B.safe>0)continue;const q=armAt(a,W.t),dx=B.x-a.x,dz=B.z-a.z,u=dx*cos(q)+dz*sin(q),v=-dx*sin(q)+dz*cos(q);if(u>(a.both?-a.len:.3)&&u<a.len&&abs(v)<a.w+K.r*.7&&B.y<a.y+a.h&&B.y+tall>a.y-a.h){const s=sign(a.v)||1;hit(W,B,-sin(q)*s*9,cos(q)*s*9);}}
 for(const b of W.balls){if(abs(b.z-B.z)>5||B.safe>0)continue;const p=ballAt(b,W.t);if(hypot(p.x-B.x,p.y-(B.y+tall/2),p.z-B.z)<b.r+K.r)hit(W,B,sign(p.vx||1)*9.5,0);}
 for(const c of W.sparks)if(!c.got&&abs(c.z-B.z)<1.6&&abs(c.x-B.x)<(W.magnet||1.05)&&abs(c.y-B.y-.45)<1.35){c.got=W.t||1e-9;say(W,B,'spark',{c});}
}
export const armAt=(a,t)=>(a.p||0)+a.v*t;
export const ballAt=(b,t)=>{const q=sin((t*b.v+(b.p||0))*Math.PI*2),a=q*b.a;return{x:b.x+sin(a)*b.len,y:b.y-cos(a)*b.len,z:b.z,vx:cos((t*b.v+(b.p||0))*Math.PI*2)};};
function hit(W,B,x,z){B.vx=x;B.vz=z;B.vy=7;B.on=null;B.air=9;B.cut=true;B.stun=.42;B.safe=.9;B.flow=0;B.hops=0;B.slideT=0;B.zip=null;say(W,B,'hit');}
function touch(W,B,s){B.last=s;
 if(s.drop&&!s.gone){s.gone=.001;say(W,B,'crack',{s});}
 if(s.pad){B.vy=s.pad;B.on=null;B.air=9;B.cut=true;B.slideT=0;if(s.push){const v=s.push;B.vx=(s.px||0)*v;B.vz=(s.pz??-1)*v;}say(W,B,'pad',{s});}
 if(s.boost){const v=max(B.cap*1.45,hypot(B.vx,B.vz));B.vz=-v;B.flow=1;if(B.boost!==s){B.boost=s;say(W,B,'boost',{s});}}
 if(s.cp!=null)say(W,B,'cp',{n:s.cp,s});}
// the flower the tongue would take now: ahead, within reach, not the one just used
export function reach(W,B,ix=cos(B.yaw),iz=sin(B.yaw)){let best=null,b=1e9;for(const f of W.blooms){if(f.used&&W.t-f.used<1.2)continue;const dx=f.x-B.x,dz=f.z-B.z,dy=f.y-B.y,d=hypot(dx,dy,dz);if(d>K.reach||d<1)continue;const h=hypot(dx,dz)||1,il=hypot(ix,iz)||1,c=(dx*ix+dz*iz)/(h*il);if(c<.2)continue;const q=d-c*2;if(q<b){b=q;best=f;}}return best;}
