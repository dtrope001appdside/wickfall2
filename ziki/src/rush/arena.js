// The survival rounds. Shadows hunt Ziki and three friends through a garden of walls until the clock runs out.
// Whoever is caught turns grey and stands still. Anybody with colour can wake them again by staying close.
// Four kinds of shadow, each with a rule of its own: the common one leaps when it is near; the statue moves only while Ziki looks away;
// the hopper jumps over walls and lands where a ring shows; the echo runs in Ziki's own footsteps. The giant and the thief belong to two of the goals.
// Tools: momentum, slide under the rails (the shadows have to go round), lamps that keep them away, and a burst of colour paid for with sparks.
import {rng,clamp} from '../core/util.js';
import {createWorld,newBody,moveBody,K,STEP} from './sim.js';
const {hypot,abs,min,max,floor}=Math;
export const R0=24,N=R0*2;
// three ways to lay the walls, and the six worlds of the temple run: a new place in every round
export const MAPS=[5,9,3],PLACES=[3,0,5,2,4,1];
// who hunts in each of the twelve rounds, and what can be done to win before the bell
const PLAN=[['shade shade'],['shade statue'],['shade shade','carry'],['shade hopper'],['shade statue','lamps'],['giant shade','lure'],['shade echo','','dark'],['shade hopper','thief'],['shade statue hopper'],['shade hopper echo','carry'],['shade statue echo','lamps'],['giant hopper echo','lure']];
export const GOALS={lamps:4,carry:3,lure:3,thief:4},NEWKIND=['','statue','','hopper','','','echo'];
// after the twelfth round they come again from the seventh on
// caught three times and the round is over. A friend, or drumming on Jump, wakes Ziki the first two times
export const LIVES=3;
export const same=n=>n>11?6+n%6:n;
export const roundOf=(k,n=same(k))=>({n,map:{seed:MAPS[n%3],world:PLACES[n%6]},time:[40,45,55,50,55,60][min(n,5)],kinds:PLAN[n][0].split(' '),goal:PLAN[n][1]||'',dark:PLAN[n][2]==='dark',speed:.80+.0095*min(n,11)});
// a friend's round and the round of the day are the same for everybody: the powers come from the number of the round
export const kitOf=n=>n>2?{feet:min(2,floor(n/3)),hands:1}:{};
// a power taken three times does something new (see TEXT q.k.*3)
export const FULL=3,OVERTIME=4;
export const CARDS={feet:{mul:.05},spring:{jump:.1},slide:{slide:.45},heart:{},hands:{},spare:{}};
export function buildArena(map){const r=rng(map.seed),W=createWorld(),lamps=[];W.tall=1.45;W.low=.72;const put=s=>W.add(s),free=[];
 put({hw:R0+1,hh:.5,hd:R0+1,x:0,y:-.5,z:0,kind:'ground'});for(const s of[-1,1]){put({hw:R0+2,hh:2.2,hd:.8,x:0,y:2.2,z:s*(R0+1.2),kind:'hedge'});put({hw:.8,hh:2.2,hd:R0+2,x:s*(R0+1.2),y:2.2,z:0,kind:'hedge'});}
 const used=[],ok=(x,z,m)=>hypot(x,z)>5.5&&abs(x)<R0-2&&abs(z)<R0-2&&used.every(u=>hypot(u[0]-x,u[1]-z)>m+u[2]);
 const spot=(m,f)=>{for(let i=0;i<160;i++){const x=Math.round((r()-.5)*2*(R0-4)),z=Math.round((r()-.5)*2*(R0-4));if(ok(x,z,m)){used.push([x,z,m]);f(x,z);return;}}};
 for(const[x,z]of[[-13,-13],[13,-13],[-13,13],[13,13]]){used.push([x,z,2]);lamps.push({x,z,on:0,rest:0});put({r:.35,hh:1.4,x,y:1.4,z,kind:'lamp'});}
 // rooms: an L of wall with a rail to slide under
 for(let i=0;i<6;i++)spot(4,(x,z)=>{const a=r()<.5,s=r()<.5?-1:1;if(a){put({hw:3,hh:1.7,hd:.5,x,y:1.7,z,kind:'wall'});put({hw:.5,hh:1.7,hd:2,x:x+s*2.5,y:1.7,z:z+2.5,kind:'wall'});put({hw:1.6,hh:1.1,hd:.26,x:x-s*4.6,y:1.16+1.1,z,kind:'rail'});}else{put({hw:.5,hh:1.7,hd:3,x,y:1.7,z,kind:'wall'});put({hw:2,hh:1.7,hd:.5,x:x+2.5,y:1.7,z:z+s*2.5,kind:'wall'});put({hw:.26,hh:1.1,hd:1.6,x,y:1.16+1.1,z:z-s*4.6,kind:'rail'});}});
 for(let i=0;i<7;i++)spot(2.2,(x,z)=>{const a=r()<.5;put({hw:a?1.9:.45,hh:.42,hd:a?.45:1.9,x,y:.42,z,kind:'log'});});
 for(let i=0;i<4;i++)spot(1.6,(x,z)=>put({r:1.15,hh:.1,x,y:.1,z,pad:14.2,kind:'pad',soft:true}));
 for(let i=0;i<9;i++)spot(1.5,(x,z)=>put({r:.8+r()*.5,hh:2.4,x,y:2.4,z,kind:'pillar'}));
 // a map of squares: 0 free, 1 a shadow must go round, 2 it climbs slowly
 const G=new Uint8Array(N*N);for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=i-R0+.5,z=j-R0+.5;for(const s of W.solids){if(s.kind==='ground'||s.kind==='pad'||!W.over(s,x,z,.45))continue;G[j*N+i]=max(G[j*N+i],s.kind==='log'?1:2);}if(!G[j*N+i])free.push([x,z]);}
 W.index();return{W,lamps,G,free,map,r};}
const cell=v=>clamp(floor(v+R0),0,N-1);
// how far every square is from a point, going round the walls
function field(G,x,z,D){D.fill(9999);const q=[[],[],[],[]];let i0=cell(z)*N+cell(x);D[i0]=0;let l=[i0],d=0;const wait=new Map();while(l.length||wait.size){const nx=[];for(const i of l){if(D[i]<d)continue;const a=i%N,b=(i-a)/N;for(let k=0;k<4;k++){const p=a+(k===0)-(k===1),s=b+(k===2)-(k===3);if(p<0||s<0||p>=N||s>=N)continue;const j=s*N+p,g=G[j];if(g===2)continue;const c=d+(g?3:1);if(c<D[j]){D[j]=c;if(g){let w=wait.get(c);if(!w)wait.set(c,w=[]);w.push(j);}else nx.push(j);}}}d++;l=nx;const w=wait.get(d);if(w){wait.delete(d);l=l.concat(w);}if(d>400)break;}return D;}
// the way down a field from a point, smoothed over the neighbours
function down(D,G,x,z,o){const a=cell(x),b=cell(z);let best=D[b*N+a],bx=0,bz=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){if(!i&&!j)continue;const p=a+i,s=b+j;if(p<0||s<0||p>=N||s>=N)continue;if(i&&j&&(G[b*N+p]===2||G[s*N+a]===2))continue;const d=D[s*N+p]+(i&&j?.3:0);if(d<best){best=d;bx=p-R0+.5-x;bz=s-R0+.5-z;}}const l=hypot(bx,bz)||1;o.x=bx/l;o.z=bz/l;return best;}
const clear=(G,x0,z0,x1,z1)=>{const d=hypot(x1-x0,z1-z0),n=Math.ceil(d*2);for(let i=1;i<n;i++){if(G[cell(z0+(z1-z0)*i/n)*N+cell(x0+(x1-x0)*i/n)]===2)return false;}return true;};
export const RINGR=2.1,LIGHT=4.5,DOWN=14,WAKE=1.5,NEED=8;
export function createRound(n,cards={},seed=0){const lap=n>11?floor((n-12)/6)+1:0;n=same(n);const Q=roundOf(n);Q.speed+=.02*min(lap,4);/* every time round they are a little faster */const A=buildArena(Q.map),W=A.W,G=A.G,r=rng(seed*31+n*7+3);const has=k=>cards[k]||0,full=k=>has(k)>=FULL;
 W.mul=1+has('feet')*.05;W.jumpMul=1+min(2,has('spring'))*.1;W.slideMul=1+has('slide')*.45;W.magnet=1.15+has('heart')*.6;
 const A0=[0,1,2,3].map(i=>{const a=i*Math.PI/2+.4,b=newBody(i?Math.cos(a)*2.4:0,.05,i?Math.sin(a)*2.4:0);return Object.assign(b,{i,down:0,wake:0,out:false,saved:0,caught:0,I:{x:0,z:0,jump:false,slide:false,hold:false},think:r()*.2,way:null,F:new Uint16Array(N*N),mul:i?.95+i*.012:1});});
 const me=A0[0];const spots=A.free.filter(([x,z])=>hypot(x,z)>14),near1=A.free.filter(([x,z])=>z<-6&&hypot(x,z)>10&&hypot(x,z)<14),first=near1.length?near1:spots;
 const H=[];Q.kinds.forEach((kind,i)=>{const l=i?spots:first,s=l[floor(r()*l.length)],big=kind==='giant';H.push({i,kind,x:s[0],z:s[1],y:0,vx:0,vz:0,big,size:1,r:big?1.7:kind==='echo'?.7:.95,st:'wake',t:(n?1.4+i*1.1:4+i*2.6)+(kind==='echo'?2:0)+((n===8||n===10)&&i===2?14:0),target:null,ex:0,ez:0,slow:0,look:r()*6,lag:3.1,jump:2.4});});
 // the thief hunts nobody: it runs away with the light, and Ziki is the hunter for once
 const far=(m,f=me)=>{let p=A.free[0],b=-1;for(let i=0;i<14;i++){const q=A.free[floor(r()*A.free.length)],d=min(hypot(q[0]-f.x,q[1]-f.z),m);if(d>b){b=d;p=q;}}return p;};
 const TH=Q.goal==='thief'?(p=>({i:H.length,kind:'thief',x:p[0],z:p[1],y:0,vx:0,vz:0,size:1,r:.7,st:'hunt',t:0,think:0,puff:4,ex:0,ez:0}))(far(12)):null,TRAIL=[];
 const S={W,A,Q,me,folk:A0,hunters:H,thief:TH,all:TH?[...H,TH]:H,trail:TRAIL,orb:null,goal:Q.goal,done_:0,need:GOALS[Q.goal]||0,lamps:A.lamps,t:0,left:Q.time,over:null,ev:W.ev,charge:0,score:0,spare:has('spare'),downs:0,got:0,near:0,burst:0,sparksT:0,light:0,nears:0,chain:0,glow:null,lives:LIVES};
 const sow=()=>{let alive=0;for(const c of W.sparks)if(!c.got)alive++;for(let i=alive;i<16;i++){const p=A.free[floor(r()*A.free.length)];W.sparks.push({x:p[0],y:.55,z:p[1]});}if(W.sparks.length>80)W.sparks.splice(0,W.sparks.length,...W.sparks.filter(c=>!c.got));};sow();
 const o={};
 const catchIt=b=>{if(b.i===0&&S.spare>0){S.spare--;b.safe=2;push(b.x,b.z,7);if(full('spare')){S.burst=1;S.light=LIGHT;push(b.x,b.z,11);}W.ev.push({k:'spare',b});return;}b.down=S.left<15?max(5,S.left-1):DOWN;b.wake=0;if(b.i===0){S.chain=0;if(--S.lives<=0)b.out=true;}b.caught++;b.vx=b.vz=0;b.slideT=0;b.flow=0;W.ev.push({k:'caught',b});push(b.x,b.z,9);if(b.i===0)S.downs++;},WARN=n<2?.52:n<4?.46:.41;
 const push=(x,z,R)=>{for(const h of H){if(h.st==='leap'||h.st==='wake')continue;const dx=h.x-x,dz=h.z-z,d=hypot(dx,dz)||1;if(d<R){h.st='flee';h.t=1.6+(R-d)*.12;h.ex=dx/d;h.ez=dz/d;if(h.kind==='echo')h.lag=min(6,h.lag+h.t+.6);}}};
 S.useBurst=()=>{if(S.charge<NEED||me.down)return false;S.charge=0;S.burst=1;S.light=LIGHT;push(me.x,me.z,11);for(const f of A0)if(f.down&&f!==me&&hypot(f.x-me.x,f.z-me.z)<(full('heart')?99:6))wakeUp(f,me);W.ev.push({k:'burst',b:me});return true;};
 const wakeUp=(f,by)=>{f.down=0;f.wake=0;f.safe=1.6;if(by){by.saved++;}W.ev.push({k:'wake',b:f,by});if(by===me){S.score+=50;if(full('hands'))push(f.x,f.z,9);}};
 const nearest=(x,z)=>{let b=null,d=99;for(const h of H){const q=hypot(h.x-x,h.z-z);if(q<d){d=q;b=h;}}return[b,d];};
 // a friend looks round a few times a second: where is it far from every shadow, and is there somebody to wake?
 function think(f){f.think=.16+r()*.08;const[h,d]=nearest(f.x,f.z);let goal=null;for(const g of A0)if(g.down>0&&g!==f){const[,q]=nearest(g.x,g.z),e=hypot(g.x-f.x,g.z-f.z);if(q>2.2&&(g===me||e<22)&&(!goal||g===me)&&(g===me?f.i===1||f.i===2||d>9:true))goal=g;}
  f.goal=goal;let bx=0,bz=0,bs=-1e9;for(let k=0;k<16;k++){const a=k*Math.PI/8,cx=Math.cos(a),cz=Math.sin(a);let s=0,far=0;for(let e=1;e<=6;e++){const x=f.x+cx*e,z=f.z+cz*e;if(abs(x)>R0-.6||abs(z)>R0-.6||G[cell(z)*N+cell(x)]===2)break;far=e;}if(far<1.5)continue;s+=min(far,4)*.8;const x=f.x+cx*min(far,4),z=f.z+cz*min(far,4);for(const q of H){const e=hypot(q.x-x,q.z-z);s-=(q.big?70:46)/(e*e+1.5);}if(goal&&d>(goal===me?2.8:4))s-=hypot(goal.x-x,goal.z-z)*(goal===me?2.4:1.5);else s-=hypot(x,z)*.10;s+=(cx*f.I.x+cz*f.I.z)*1.1;if(s>bs){bs=s;bx=cx;bz=cz;}}
  if(goal&&hypot(goal.x-f.x,goal.z-f.z)<1.5){bx=bz=0;}else if(!goal&&d>12&&r()<.4){bx*=.4;bz*=.4;}f.I.x=bx;f.I.z=bz;}
 /* one part of the goal is done */const step_=()=>{const k=++S.done_;S.score+=25*k;W.ev.push({k:k>=S.need?'all':'lit',n:k,of:S.need});if(k>=S.need){S.done=1;S.score+=100;}};
 function goals(dt){
  if(Q.goal==='carry'){const o=S.orb;if(!o){if(S.t>1.6){const p=far(20);S.orb={x:p[0],y:1.1,z:p[1],held:false};W.ev.push({k:'orb'});}}
   else if(o.held){if(me.down){o.held=false;o.x=clamp(me.x,1-R0,R0-1);o.z=clamp(me.z,1-R0,R0-1);W.ev.push({k:'drop'});}else{o.x=me.x;o.z=me.z;if(hypot(me.x,me.z)<2.9){S.orb=null;step_();}}}
   else if(!me.down&&hypot(o.x-me.x,o.z-me.z)<1.5&&me.y<2){o.held=true;W.ev.push({k:'take'});}}
  // the light of a lamp burns the giant, once for each time it is lit
  if(Q.goal==='lure'){const g=H[0];if(g.st!=='wake')for(const l of S.lamps)if(l.on>0&&!l.hit&&hypot(l.x-g.x,l.z-g.z)<6.6){l.hit=1;g.size-=.13;g.r=1.7*g.size;g.st='flee';g.t=2.6;const d=hypot(g.x-l.x,g.z-l.z)||1;g.ex=(g.x-l.x)/d;g.ez=(g.z-l.z)/d;W.ev.push({k:'burn',h:g});step_();}}
  if(TH){const h=TH,dx=h.x-me.x,dz=h.z-me.z,d=hypot(dx,dz)||1;h.think-=dt;h.puff-=dt;if(h.puff<-1.3)h.puff=3.6;const v=base()*(h.puff<0?.34:d>13?.45:.86);
   if(h.think<=0){h.think=.14;let bs=-1e9;for(let k=0;k<16;k++){const a=k*Math.PI/8,cx=Math.cos(a),cz=Math.sin(a);let q=0;for(let e=1;e<=5;e++){const x=h.x+cx*e,z=h.z+cz*e;if(abs(x)>R0-1||abs(z)>R0-1||G[cell(z)*N+cell(x)]===2)break;q=e;}if(q<1.5)continue;const x=h.x+cx*q,z=h.z+cz*q,s=min(hypot(x-me.x,z-me.z),15)+q*.5-hypot(x,z)*.12+(cx*h.ex+cz*h.ez)*1.2;if(s>bs){bs=s;h.gx=cx;h.gz=cz;}}h.ex=h.gx||0;h.ez=h.gz||0;}
   h.vx+=(h.ex*v-h.vx)*(1-Math.exp(-8*dt));h.vz+=(h.ez*v-h.vz)*(1-Math.exp(-8*dt));const x=h.x+h.vx*dt,z=h.z+h.vz*dt,no=(x,z)=>abs(x)>R0-.8||abs(z)>R0-.8||G[cell(z)*N+cell(x)]===2;if(!no(x,h.z))h.x=x;if(!no(h.x,z))h.z=z;
   if(!me.down&&d<1.55&&me.y<2.2&&!(h.safe>S.t)){W.ev.push({k:'snatch',x:h.x,z:h.z});step_();const p=far(22);h.x=p[0];h.z=p[1];h.vx=h.vz=0;h.puff=4;h.safe=S.t+1;}}}
 S.step=I=>{if(S.over)return;const dt=STEP;S.t+=dt;W.tick();S.left=max(0,Q.time-S.t);/* in the very first round the shadows sleep until Ziki runs, or four seconds */if(n===0&&!S.up&&(I.x||I.z||I.jump)&&S.t>.4){S.up=1;const q=max(0,H[0].t-1.3);for(const h of H)h.t-=q;}S.burst=max(0,S.burst-dt*1.5);if(S.light>0&&(S.light-=dt)<=0){S.light=0;W.ev.push({k:'dim'});}
  // the small light that is not a spark: it comes after some seconds, floats through the garden and waits for nobody but Ziki
  if(!S.glow&&S.t>9){let p=A.free[0],b=-1;for(let i=0;i<9;i++){const q=A.free[floor(r()*A.free.length)],d=min(hypot(q[0]-me.x,q[1]-me.z),19);if(d>b){b=d;p=q;}}S.glow={x:p[0],y:1.1,z:p[1],got:0};W.ev.push({k:'glowcomes',g:S.glow});}
  if(S.glow&&!S.glow.got&&!me.down&&hypot(S.glow.x-me.x,S.glow.z-me.z)<1.5){S.glow.got=W.t;W.ev.push({k:'glow',g:S.glow});S.score+=100;}
  for(const f of A0){if(f.out)continue;if(f.i){f.think-=dt;f.I.jump=false;f.I.slide=false;if(f.think<=0&&!f.down)think(f);
    // over a log, or a slide when a shadow is close
    if(!f.down&&f.on){const x=f.x+f.I.x*1.1,z=f.z+f.I.z*1.1;if(G[cell(z)*N+cell(x)]===1){f.I.jump=true;}const[,d]=nearest(f.x,f.z);if(d<2.6&&r()<.02)f.I.slide=true;}f.I.hold=f.vy>0;}
   const J=f.i?f.I:I;if(f.down>0){f.down-=dt;moveBody(W,f,{x:0,z:0});let help=null;for(const g of A0)if(g!==f&&!g.down&&!g.out&&hypot(g.x-f.x,g.z-f.z)<2.1&&abs(g.y-f.y)<1.5)help=g;f.help=help;f.wake=help?f.wake+dt/WAKE*(help===me?1+has('hands'):1):max(0,f.wake-dt*.25);if(f===me&&I.jump)f.wake+=.11;if(f.wake>=1)wakeUp(f,help);else if(f.down<=0){f.out=true;W.ev.push({k:'out',b:f});}}
   else{/* up on the walls is no hiding place, and hopping there is none either: the time counts in the air, too */if(f.y>2.2){f.high=(f.high||0)+dt;f.dip=0;}else if((f.dip=(f.dip||0)+dt)>.5)f.high=0;const q=f.mul,v0=f.vy,air=!f.on;W.mul=(1+(f.i?0:has('feet')*.05));f.mul=q;moveBody(W,f,J);if(!f.i&&air&&f.on&&v0<-9&&full('spring'))push(f.x,f.z,6);if(f.y<-3){f.x=0;f.z=0;f.y=.1;}}}
  for(const e of W.ev)if(e.k==='spark'&&!e.seen){e.seen=true;if(e.b===me){S.charge=min(NEED,S.charge+1+has('heart'));S.score+=5;S.got++;}else e.c.got=1;}
  S.sparksT-=dt;if(S.sparksT<=0){S.sparksT=2.5;sow();}
  for(const l of S.lamps){if(l.on>0){l.on-=dt;if(l.on<=0){l.rest=Q.goal==='lure'?7:14;l.hit=0;}}else if(l.rest>0)l.rest-=dt;else for(const f of A0)if(!f.down&&!f.out&&hypot(f.x-l.x,f.z-l.z)<1.25&&(!f.i||Q.goal!=='lamps'&&Q.goal!=='lure'&&nearest(f.x,f.z)[1]<6)){l.on=5;W.ev.push({k:'lamp',l,b:f});/* the round of the lamps: whoever lights all four has won, long before the bell */if(Q.goal==='lamps'&&!l.lit){l.lit=1;step_();}break;}}
  goals(dt);
  // the last ten seconds: every shadow comes for Ziki
  if(!S.finale&&S.left<10&&!me.down){S.finale=1;for(const h of H){h.target=me;h.pick=3;}W.ev.push({k:'finale'});}
  if(!me.down){TRAIL.push(me.x,me.y,me.z);if(TRAIL.length>3*900)TRAIL.splice(0,3*300);}
  for(const h of H)(h.kind==='echo'?follow:h.kind==='hopper'?hop:hunt)(h,dt);
  const[,d]=nearest(me.x,me.z);S.near=me.down?0:clamp(1-(d-1.5)/8);S.score+=me.down||me.out?0:dt*4;
  if(me.out)S.over='lost';else if(S.left<=0&&me.down>0){/* the bell rings and Ziki lies there: a few seconds are left to get up */if(!S.extra){S.extra=OVERTIME;W.ev.push({k:'extra'});}else if((S.extra-=dt)<=0)S.over='lost';}else if(S.left<=0||S.done){S.over='won';if(S.done)S.score+=Math.ceil(S.left)*5;S.stand=A0.filter(f=>f.i&&!f.out&&!f.down).length;S.score+=100+S.stand*50;}
 };
 const base=()=>(S.finale?1.05:1)*K.run+(K.top-K.run)*.8;
 const warm=l=>S.lamps.some(q=>q.on>0&&hypot(q.x-l.x,q.z-l.z)<5),near_=(h,q)=>{S.nears++;S.chain++;const n=10*min(S.chain,5);S.score+=n;W.ev.push({k:'near',h,n});if(full('feet'))S.charge=min(NEED,S.charge+2);void q;};
 // the echo: every step of Ziki, three seconds later, over logs and through the air. Only standing still, or crossing the own way, is dangerous
 function follow(h,dt){h.t-=dt;if(h.st==='wake'){if(h.t<=0){h.st='hunt';W.ev.push({k:'rise',h});}return;}if(h.st==='flee'){h.x+=h.ex*7*dt;h.z+=h.ez*7*dt;h.x=clamp(h.x,1-R0,R0-1);h.z=clamp(h.z,1-R0,R0-1);if(h.t<=0)h.st='hunt';return;}
  h.lag=max(1.9,h.lag-dt*.03);if(me.down){h.vx=h.vz=0;h.lag=max(h.lag,3);return;}
  const n=TRAIL.length/3,i=max(0,n-1-Math.round(h.lag/dt))*3,X=TRAIL[i],Y=TRAIL[i+1],Z=TRAIL[i+2],dx=X-h.x,dz=Z-h.z,d=hypot(dx,dz);if(warm({x:X,z:Z})){h.vx=h.vz=0;h.lag+=dt;return;}const m=min(d,base()*1.45*dt),x0=h.x,z0=h.z;if(d>.001){h.x+=dx/d*m;h.z+=dz/d*m;}h.y+=(Y-h.y)*(1-Math.exp(-14*dt));h.vx=(h.x-x0)/dt;h.vz=(h.z-z0)/dt;h.target=me;
  if(me.safe<=0&&!(me.slideT>0&&full('slide'))&&hypot(me.x-h.x,me.z-h.z)<h.r&&abs(me.y-h.y)<1.3&&!warm(me)){catchIt(me);h.lag=4;}}
 // the hopper walks slowly, crouches, shows where it will land, and comes over any wall
 function hop(h,dt){if(h.st==='leap'){h.t-=dt;const k=clamp(1-h.t/.8);h.x=h.x0+(h.ex-h.x0)*k;h.z=h.z0+(h.ez-h.z0)*k;h.y=Math.sin(k*Math.PI)*5.2;h.vx=(h.ex-h.x0)/.8;h.vz=(h.ez-h.z0)/.8;if(h.t>0)return;h.y=0;h.vx=h.vz=0;h.ring=0;h.st='tired';h.t=1.5;h.jump=2.3;W.ev.push({k:'thud',h});
   for(const f of A0)if(!f.down&&!f.out&&f.safe<=0&&hypot(f.x-h.x,f.z-h.z)<RINGR&&f.y<1.1&&!warm(f))catchIt(f);{const d=hypot(me.x-h.x,me.z-h.z);if(!me.down&&d<RINGR+1.9)near_(h);}return;}
  if(h.st==='crouch'){h.t-=dt;h.vx*=.8;h.vz*=.8;if(h.t<=0){h.st='leap';h.t=.8;h.x0=h.x;h.z0=h.z;W.ev.push({k:'hop',h});}return;}
  h.jump-=dt;const f=h.target;if(h.st==='hunt'&&h.jump<=0&&f&&!f.down&&!f.out){const d=hypot(f.x-h.x,f.z-h.z);if(d>2.5&&d<14){let x=clamp(f.x+f.vx*.55,1.2-R0,R0-1.2),z=clamp(f.z+f.vz*.55,1.2-R0,R0-1.2);if(G[cell(z)*N+cell(x)]===2){let b=99,p=null;for(const q of A.free){const e=hypot(q[0]-x,q[1]-z);if(e<b){b=e;p=q;}}x=p[0];z=p[1];}h.st='crouch';h.t=n<7?.8:.65;h.ex=x;h.ez=z;h.ring=1;W.ev.push({k:'ready',h});return;}}
  hunt(h,dt);}
 function hunt(h,dt){h.t-=dt;h.look+=dt;if(h.slow>0)h.slow-=dt;let v=base()*Q.speed*(h.big?.86+.05*(1-h.size)/.13:h.kind==='hopper'?.72:h.kind==='statue'?1.06:1)*(Q.dark?.95:1)*(S.light>0?.55:1),tx=0,tz=0,k=7;
  if(h.st==='wake'){if(h.t<=0){h.st='hunt';W.ev.push({k:'rise',h});}h.vx=h.vz=0;return;}
  // the statue: in Ziki's sight it is stone
  if(h.kind==='statue'){const dx=h.x-me.x,dz=h.z-me.z,d=hypot(dx,dz)||1,see=!me.down&&d<20&&(dx*Math.cos(me.yaw)+dz*Math.sin(me.yaw))/d>.5&&clear(G,me.x,me.z,h.x,h.z);if(see){if(!(h.ice>0))W.ev.push({k:'freeze',h,d});h.ice=.22;}else if(h.ice>0)h.ice-=dt;if(h.ice>0){h.vx=h.vz=0;h.cold=true;return;}h.cold=false;}
  if(h.st==='flee'){v*=.9;tx=h.ex;tz=h.ez;if(h.t<=0)h.st='hunt';}
  else if(h.st==='tired'){v*=.22;if(h.t<=0)h.st='hunt';down(h.target?.F||A0[0].F,G,h.x,h.z,o);tx=o.x;tz=o.z;}
  else if(h.st==='ready'){v=0;k=12;if(h.t<=0){h.st='lunge';h.t=.55;const f=h.target,l=hypot(f.x+f.vx*.22-h.x,f.z+f.vz*.22-h.z)||1;h.ex=(f.x+f.vx*.22-h.x)/l;h.ez=(f.z+f.vz*.22-h.z)/l;W.ev.push({k:'lunge',h});}}
  else if(h.st==='lunge'){v=base()*1.62;k=30;tx=h.ex;tz=h.ez;h.miss=min(h.miss??9,hypot(me.x-h.x,me.z-h.z));if(h.t<=0){if(h.target===me&&!me.down&&h.miss<h.r+1.7)near_(h);h.miss=9;h.st='tired';h.t=1.15;}}
  else{// who is nearest on foot? A shadow keeps its choice for a while, and it leaves the grey ones alone
   h.pick=(h.pick||0)-dt;if(!h.target||h.target.down||h.target.out||h.pick<=0){h.pick=2.2;let b=null,bd=1e9;for(const f of A0){if(f.down||f.out)continue;let d=f.F[cell(h.z)*N+cell(h.x)];if(d>9000)d=hypot(f.x-h.x,f.z-h.z)*1.5;for(const q of H)if(q!==h&&q.target===f)d+=7;if(f===me)d-=S.finale?12:h.kind==='statue'||S.orb?.held?9:2;if(d<bd){bd=d;b=f;}}h.target=b;}
   const f=h.target;if(f){const d=hypot(f.x-h.x,f.z-h.z),see=clear(G,h.x,h.z,f.x,f.z);if(see){tx=(f.x-h.x)/(d||1);tz=(f.z-h.z)/(d||1);}else{down(f.F,G,h.x,h.z,o);tx=o.x;tz=o.z;}if(see&&d<4.4&&d>1.6&&h.slow<=0&&h.kind!=='statue'&&h.kind!=='hopper'){h.st='ready';h.t=WARN;h.slow=3.4;W.ev.push({k:'ready',h});}}}
  // lamps keep them out, and they keep a little apart
  for(const l of S.lamps)if(l.on>0){const dx=h.x-l.x,dz=h.z-l.z,d=hypot(dx,dz)||1;if(d<6.5){const q=(6.5-d)*.9;tx+=dx/d*q;tz+=dz/d*q;if(h.st==='lunge')h.t=0;}}
  for(const q of H)if(q!==h){const dx=h.x-q.x,dz=h.z-q.z,d=hypot(dx,dz)||1;if(d<2.6){tx+=dx/d*(2.6-d)*.5;tz+=dz/d*(2.6-d)*.5;}}
  if(G[cell(h.z)*N+cell(h.x)]===1)v*=.45;const l=hypot(tx,tz)||1,m=min(1,l);tx=tx/l*m*v;tz=tz/l*m*v;h.vx+=(tx-h.vx)*(1-Math.exp(-k*dt));h.vz+=(tz-h.vz)*(1-Math.exp(-k*dt));
  let x=h.x+h.vx*dt,z=h.z+h.vz*dt;const solid=(x,z)=>abs(x)>R0-.7||abs(z)>R0-.7||G[cell(z)*N+cell(x)]===2;if(solid(h.x,h.z)){h.x*=.99;h.z*=.99;}else{if(solid(x,h.z)){x=h.x;h.vx=0;}if(solid(x,z)){z=h.z;h.vz=0;}h.x=x;h.z=z;}
  for(const f of A0)if(!f.down&&!f.out&&f.safe<=0&&h.st!=='tired'&&h.st!=='flee'&&(f.y<2.4||f.high>1.6)&&!(f===me&&f.slideT>0&&full('slide'))&&hypot(f.x-h.x,f.z-h.z)<h.r+(f.high>1.6?1.5:.18)){if(S.lamps.some(l=>l.on>0&&hypot(l.x-f.x,l.z-f.z)<5))continue;catchIt(f);h.st='tired';h.t=1.5;}
 }
 // the fields are made again in turn, one each few steps
 let turn=0;const base_=S.step;S.step=I=>{if(++turn%6===0){const f=A0[(turn/6)%4];field(G,f.x,f.z,f.F);}base_(I);};for(const f of A0)field(G,f.x,f.z,f.F);
 return S;}
