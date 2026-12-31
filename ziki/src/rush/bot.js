// A player made of rules, for the tests: it follows the route of a course, looks ahead at what moves, jumps, slides and uses the tongue.
import {K,STEP,armAt,ballAt,reach} from './sim.js';
const {hypot,abs,max,min,cos,sin}=Math;
export function createBot(W,B,route,{wild=0}={}){let i=0,wait=0;const I={x:0,z:0,jump:false,slide:false,hold:false},o={};let holdT=0,slid=null;
 // time in the air until the feet are at height dy again
 const fly=dy=>{const v=K.jump*W.jumpMul,up=v/K.gUp,h=v*v/2/K.gUp;return h<dy?9:up+Math.sqrt(2*(h-dy)/K.gDown);};
 const safeAt=(x,z,y,t)=>{for(const a of W.arms){if(hypot(x-a.x,z-a.z)>a.len+.8)continue;const q=armAt(a,t),u=(x-a.x)*cos(q)+(z-a.z)*sin(q),v=-(x-a.x)*sin(q)+(z-a.z)*cos(q);if(u>(a.both?-a.len-.4:0)&&u<a.len+.4&&abs(v)<.95)return false;}return true;};
 // the nearest good place on a plate, not its middle
 const into=(s,o)=>{const m=.55;if(s.r){const d=hypot(B.x-o.x,B.z-o.z)||1,q=max(0,min(1,(s.r-m)/d));o.x+=(B.x-o.x)*q;o.z+=(B.z-o.z)*q;return;}const a=max(0,s.hw-m),b=max(0,s.hd-m);o.x=min(o.x+a,max(o.x-a,B.x));o.z=min(o.z+b,max(o.z-b,B.z));};
 return{I,get i(){return i;},reset(s){i=max(0,route.indexOf(s));wait=0;holdT=0;},step(){I.jump=I.slide=false;I.x=I.z=0;if(holdT>0)holdT-=STEP;I.hold=holdT>0;
  if(B.last){const k=route.indexOf(B.last,max(0,i-1));if(k>=0&&k<=i+3)i=k;}
  const cur=route[i],nx=route[i+1];if(!nx)return I;const go=(x,z,k=1)=>{const d=hypot(x-B.x,z-B.z)||1;I.x=(x-B.x)/d*k;I.z=(z-B.z)/d*k;return d;};const jump=()=>{I.jump=true;holdT=.6;I.hold=true;};
  if(B.zip)return I;
  if(B.on&&B.on!==cur&&!route.includes(B.on)){go(B.on.x,B.z-3);return I;}
  if(!B.on){ // in the air: the flower first, then the middle of the next plate
   const f=cur.bloom;if(f&&W.t-(f.used||-9)>1.2){go(f.x,f.z);if(B.vy<3&&reach(W,B,I.x,I.z)===f)jump();return I;}
   const t=fly(0)*.4;W.at(nx,W.t+max(.05,B.vy>0?.35:.12),o);into(nx,o);const d=hypot(o.x-B.x,o.z-B.z);if(cur.pad){go(nx.x,nx.z);return I;}go(o.x,o.z,d<.5?d:1);return I;}
  // on a plate: what is on it first
  if(cur.act==='slide'&&B.z>cur.at-.2){go(cur.x,cur.at-3);if(B.z-cur.at<2.1&&B.slideT<=0&&slid!==cur){I.slide=true;slid=cur;}return I;}
  if(cur.act==='hop'&&B.z>cur.at){go(cur.x,cur.at-3);if(B.z-cur.at<1.7)jump();return I;}
  if(cur.act==='run'){const b=cur.balls.find(b=>B.z>b.z-.75);if(b){go(b.x,b.z-2);const d=B.z-b.z;if(d>0&&d<2.3){for(let t=.0;t<.42;t+=.05){const p=ballAt(b,W.t+t),z=B.z-t*8;if(abs(p.x-b.x)<1.35&&abs(z-b.z)<1.15){I.x=0;I.z=d<1.4?.5:0;break;}}}return I;}}
  if(cur.act==='arm'){for(const t of[.08,.16,.22])if(!safeAt(B.x+B.vx*t,B.z+B.vz*t,B.y,W.t+t)){go(nx.x,nx.z);jump();return I;}}
  // the way to the next plate
  const hw=cur.r||cur.hw,hd=cur.r||cur.hd,dx=nx.x-B.x,dz=nx.z-B.z;const dy=W.top(nx)-B.y,T=fly(dy+.05);W.at(nx,W.t+T,o);if(cur.bloom){o.x=cur.bloom.x;o.z=cur.bloom.z;}else into(nx,o);
  const d=hypot(o.x-B.x,o.z-B.z)||1,ux=(o.x-B.x)/d,uz=(o.z-B.z)/d;
  // how far is it to the edge along that way?
  let e=0;while(e<9&&W.over(cur,B.x+ux*e,B.z+uz*e,.12))e+=.1;
  const reachIt=max(hypot(B.vx,B.vz),7.5)*T,half=0;const there=W.there(nx,W.t+T)&&W.there(nx,W.t+T+.12);
  const can=cur.bloom||(there&&d-half*.5<reachIt&&d>.2);wait+=STEP;
  if(e>.32){const k=can||e>1.2?1:.25;I.x=ux*k;I.z=uz*k;return I;}
  if(cur.drop&&cur.gone>.32&&there){I.x=ux;I.z=uz;jump();return I;}
  if(can){I.x=ux;I.z=uz;jump();wait=0;return I;}
  return I;}};}
