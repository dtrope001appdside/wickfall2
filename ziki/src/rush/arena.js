// The survival rounds. Shadows hunt Ziki and three friends through a garden of walls until the clock runs out.
// Whoever is caught turns grey and stands still. Anybody with colour can wake them again by staying close.
// Tools: momentum, slide under the rails (the shadows have to go round), lamps that keep them away, and a burst of colour paid for with sparks.
import {rng,clamp} from '../core/util.js';
import {createWorld,newBody,moveBody,K,STEP} from './sim.js';
const {hypot,abs,min,max,floor}=Math;
export const R0=24,N=R0*2;
// three ways to lay the walls, and the six worlds of the temple run: a new place in every round
export const MAPS=[5,9,3],PLACES=[3,0,5,2,4,1];
export const TWISTS=['none','fast','dark','many','giant','lamps'];
// after the twelfth round they come again from the seventh on
// caught three times and the round is over. A friend, or drumming on Jump, wakes Ziki the first two times
export const LIVES=3;
export const same=n=>n>11?6+n%6:n;
export const roundOf=(k,n=same(k))=>({n,map:{seed:MAPS[n%3],world:PLACES[n%6]},time:[40,45,50,50,55,60][min(n,5)],hunters:2+(n>7&&n!==8?1:0)+(n>10?1:0),speed:.80+.0095*min(n,11),twist:n%3===2?['dark','giant','many'][floor(n/3)%3]:n%3===1&&n>3?'lamps':'none'});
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
export const LIGHT=4.5,DOWN=14,WAKE=1.5,NEED=8;
export function createRound(n,cards={},seed=0){n=same(n);const Q=roundOf(n),A=buildArena(Q.map),W=A.W,G=A.G,r=rng(seed*31+n*7+3);const has=k=>cards[k]||0,full=k=>has(k)>=FULL;
 W.mul=1+has('feet')*.05;W.jumpMul=1+min(2,has('spring'))*.1;W.slideMul=1+has('slide')*.45;W.magnet=1.15+has('heart')*.6;
 const A0=[0,1,2,3].map(i=>{const a=i*Math.PI/2+.4,b=newBody(i?Math.cos(a)*2.4:0,.05,i?Math.sin(a)*2.4:0);return Object.assign(b,{i,down:0,wake:0,out:false,saved:0,caught:0,I:{x:0,z:0,jump:false,slide:false,hold:false},think:r()*.2,way:null,F:new Uint16Array(N*N),mul:i?.95+i*.012:1});});
 const me=A0[0];const spots=A.free.filter(([x,z])=>hypot(x,z)>14),near1=A.free.filter(([x,z])=>z<-6&&hypot(x,z)>10&&hypot(x,z)<14),first=near1.length?near1:spots;
 const H=[];const count=Q.twist==='many'?Q.hunters+1:Q.twist==='giant'?2:Q.hunters;for(let i=0;i<count;i++){const s=(i?spots:first)[floor(r()*(i?spots:first).length)];const big=Q.twist==='giant'&&i===0;H.push({i,x:s[0],z:s[1],y:0,vx:0,vz:0,big,r:big?1.7:.95,st:'wake',t:n?1.4+i*1.1:4+i*2.6,target:null,ex:0,ez:0,slow:0,look:r()*6});}
 const S={W,A,Q,me,folk:A0,hunters:H,lamps:A.lamps,t:0,left:Q.time,over:null,ev:W.ev,charge:0,score:0,spare:has('spare'),downs:0,got:0,near:0,burst:0,sparksT:0,light:0,nears:0,chain:0,glow:null,lives:LIVES};
 const sow=()=>{let alive=0;for(const c of W.sparks)if(!c.got)alive++;for(let i=alive;i<16;i++){const p=A.free[floor(r()*A.free.length)];W.sparks.push({x:p[0],y:.55,z:p[1]});}if(W.sparks.length>80)W.sparks.splice(0,W.sparks.length,...W.sparks.filter(c=>!c.got));};sow();
 const o={};
 const catchIt=b=>{if(b.i===0&&S.spare>0){S.spare--;b.safe=2;push(b.x,b.z,7);if(full('spare')){S.burst=1;S.light=LIGHT;push(b.x,b.z,11);}W.ev.push({k:'spare',b});return;}b.down=S.left<15?max(5,S.left-1):DOWN;b.wake=0;if(b.i===0){S.chain=0;if(--S.lives<=0)b.out=true;}b.caught++;b.vx=b.vz=0;b.slideT=0;b.flow=0;W.ev.push({k:'caught',b});push(b.x,b.z,9);if(b.i===0)S.downs++;},WARN=n<2?.52:n<4?.46:.41;
 const push=(x,z,R)=>{for(const h of H){const dx=h.x-x,dz=h.z-z,d=hypot(dx,dz)||1;if(d<R){h.st='flee';h.t=1.6+(R-d)*.12;h.ex=dx/d;h.ez=dz/d;}}};
 S.useBurst=()=>{if(S.charge<NEED||me.down)return false;S.charge=0;S.burst=1;S.light=LIGHT;push(me.x,me.z,11);for(const f of A0)if(f.down&&f!==me&&hypot(f.x-me.x,f.z-me.z)<(full('heart')?99:6))wakeUp(f,me);W.ev.push({k:'burst',b:me});return true;};
 const wakeUp=(f,by)=>{f.down=0;f.wake=0;f.safe=1.6;if(by){by.saved++;}W.ev.push({k:'wake',b:f,by});if(by===me){S.score+=50;if(full('hands'))push(f.x,f.z,9);}};
 const nearest=(x,z)=>{let b=null,d=99;for(const h of H){const q=hypot(h.x-x,h.z-z);if(q<d){d=q;b=h;}}return[b,d];};
 // a friend looks round a few times a second: where is it far from every shadow, and is there somebody to wake?
 function think(f){f.think=.16+r()*.08;const[h,d]=nearest(f.x,f.z);let goal=null;for(const g of A0)if(g.down>0&&g!==f){const[,q]=nearest(g.x,g.z),e=hypot(g.x-f.x,g.z-f.z);if(q>2.2&&(g===me||e<22)&&(!goal||g===me)&&(g===me?f.i===1||f.i===2||d>9:true))goal=g;}
  f.goal=goal;let bx=0,bz=0,bs=-1e9;for(let k=0;k<16;k++){const a=k*Math.PI/8,cx=Math.cos(a),cz=Math.sin(a);let s=0,far=0;for(let e=1;e<=6;e++){const x=f.x+cx*e,z=f.z+cz*e;if(abs(x)>R0-.6||abs(z)>R0-.6||G[cell(z)*N+cell(x)]===2)break;far=e;}if(far<1.5)continue;s+=min(far,4)*.8;const x=f.x+cx*min(far,4),z=f.z+cz*min(far,4);for(const q of H){const e=hypot(q.x-x,q.z-z);s-=(q.big?70:46)/(e*e+1.5);}if(goal&&d>(goal===me?2.8:4))s-=hypot(goal.x-x,goal.z-z)*(goal===me?2.4:1.5);else s-=hypot(x,z)*.10;s+=(cx*f.I.x+cz*f.I.z)*1.1;if(s>bs){bs=s;bx=cx;bz=cz;}}
  if(goal&&hypot(goal.x-f.x,goal.z-f.z)<1.5){bx=bz=0;}else if(!goal&&d>12&&r()<.4){bx*=.4;bz*=.4;}f.I.x=bx;f.I.z=bz;}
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
  for(const l of S.lamps){if(l.on>0){l.on-=dt;if(l.on<=0)l.rest=14;}else if(l.rest>0)l.rest-=dt;else for(const f of A0)if(!f.down&&!f.out&&hypot(f.x-l.x,f.z-l.z)<1.25&&(!f.i||Q.twist!=='lamps'&&nearest(f.x,f.z)[1]<6)){l.on=5;W.ev.push({k:'lamp',l,b:f});/* the round of the lamps: whoever lights all four has won, long before the bell */if(Q.twist==='lamps'&&!l.lit){l.lit=1;const k=S.lamps.filter(l=>l.lit).length;S.score+=25;W.ev.push({k:k>3?'all':'lit',n:k});if(k>3)S.done=1;}break;}}
  // the last ten seconds: every shadow comes for Ziki
  if(!S.finale&&S.left<10&&!me.down){S.finale=1;for(const h of H){h.target=me;h.pick=3;}W.ev.push({k:'finale'});}
  for(const h of H)hunt(h,dt);
  const[,d]=nearest(me.x,me.z);S.near=me.down?0:clamp(1-(d-1.5)/8);S.score+=me.down||me.out?0:dt*4;
  if(me.out)S.over='lost';else if(S.left<=0&&me.down>0){/* the bell rings and Ziki lies there: a few seconds are left to get up */if(!S.extra){S.extra=OVERTIME;W.ev.push({k:'extra'});}else if((S.extra-=dt)<=0)S.over='lost';}else if(S.left<=0||S.done){S.over='won';if(S.done)S.score+=Math.ceil(S.left)*5;S.stand=A0.filter(f=>f.i&&!f.out&&!f.down).length;S.score+=100+S.stand*50;}
 };
 const base=()=>(S.finale?1.05:1)*K.run+(K.top-K.run)*.8;
 function hunt(h,dt){h.t-=dt;h.look+=dt;if(h.slow>0)h.slow-=dt;let v=base()*Q.speed*(h.big?.86:1)*(Q.twist==='dark'?.95:1)*(S.light>0?.55:1),tx=0,tz=0,k=7;
  if(h.st==='wake'){if(h.t<=0){h.st='hunt';W.ev.push({k:'rise',h});}h.vx=h.vz=0;return;}
  if(h.st==='flee'){v*=.9;tx=h.ex;tz=h.ez;if(h.t<=0)h.st='hunt';}
  else if(h.st==='tired'){v*=.22;if(h.t<=0)h.st='hunt';down(h.target?.F||A0[0].F,G,h.x,h.z,o);tx=o.x;tz=o.z;}
  else if(h.st==='ready'){v=0;k=12;if(h.t<=0){h.st='lunge';h.t=.55;const f=h.target,l=hypot(f.x+f.vx*.22-h.x,f.z+f.vz*.22-h.z)||1;h.ex=(f.x+f.vx*.22-h.x)/l;h.ez=(f.z+f.vz*.22-h.z)/l;W.ev.push({k:'lunge',h});}}
  else if(h.st==='lunge'){v=base()*1.62;k=30;tx=h.ex;tz=h.ez;h.miss=min(h.miss??9,hypot(me.x-h.x,me.z-h.z));if(h.t<=0){if(h.target===me&&!me.down&&h.miss<h.r+1.7){S.nears++;S.chain++;const n=10*min(S.chain,5);S.score+=n;W.ev.push({k:'near',h,n});if(full('feet'))S.charge=min(NEED,S.charge+2);}h.miss=9;h.st='tired';h.t=1.15;}}
  else{// who is nearest on foot? A shadow keeps its choice for a while, and it leaves the grey ones alone
   h.pick=(h.pick||0)-dt;if(!h.target||h.target.down||h.target.out||h.pick<=0){h.pick=2.2;let b=null,bd=1e9;for(const f of A0){if(f.down||f.out)continue;let d=f.F[cell(h.z)*N+cell(h.x)];if(d>9000)d=hypot(f.x-h.x,f.z-h.z)*1.5;for(const q of H)if(q!==h&&q.target===f)d+=7;if(f===me)d-=S.finale?12:2;if(d<bd){bd=d;b=f;}}h.target=b;}
   const f=h.target;if(f){const d=hypot(f.x-h.x,f.z-h.z),see=clear(G,h.x,h.z,f.x,f.z);if(see){tx=(f.x-h.x)/(d||1);tz=(f.z-h.z)/(d||1);}else{down(f.F,G,h.x,h.z,o);tx=o.x;tz=o.z;}if(see&&d<4.4&&d>1.6&&h.slow<=0){h.st='ready';h.t=WARN;h.slow=3.4;W.ev.push({k:'ready',h});}}}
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
