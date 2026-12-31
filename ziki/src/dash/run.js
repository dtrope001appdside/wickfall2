// The rules of the temple run: Ziki runs by itself; left and right change the lane and take the corners, jump, slide, and THE SHIFT:
// one key turns the whole world between NOW and THEN. Way and movement are the same in both, what stands on the way is not (path.js `there`).
// Two mistakes close together and the guardian has Ziki. One mistake alone only brings it near: every slip can be made good.
import {clamp,damp,rng,smooth} from '../core/util.js';
import {createPath,OLD,ripeness,speedAt,heightAt,laneX,bit,there,HALF,LANE,ASK,FLY,DROP} from './path.js';
export const STEP=1/120,FULL=150,CALM=8.6,BLAZE=4.2,SLIDE=.66;
export const WINDOW=13;                          // so near a corner nothing else is asked any more
export const EARLY=36;                           // a corner may be called this many metres early, as soon as the last danger before it is passed (R.open), and is taken at the right spot by itself
export const HOWS=[.33,.68];                     // from the fifth run on an ambush may be another one: up to the first number it blocks the way, up to the second it strikes twice
export const HUNT=5,RAGE=10,GRAB=3,HANG=4.4;     // seconds of an ambush, of the rage, on the tail of the flying beast, and how high it carries Ziki
// the shift: seconds the wave needs, the rest between two flips, how late a PERFECT flip is, the longest pause between flips of one chain
export const WAVE=.45,REST=.18,PERFECT=.3,CHAIN=1.75;
export const LONE=.6;                           // a flip counts as well timed only when no other press came so shortly before it
export const RIDE=9.78,REACH=1.3,BACK=2.7;          // seconds on the guardian's back, seconds in which it reaches for Ziki, and how high up there Ziki sits
// on its back: so many things to smash, one every BEAT seconds, each in another lane; how near Ziki must be; and the count that makes it a feast
export const TARGETS=12,BEAT=.74,WIDE=1.2,FEAST=11;
// the stomp: the guardian leaps (seconds in the air, longer when a wall wants it), smashes all lanes so many metres ahead, and rests. Some walls (o.target 3) only a stomp breaks; whoever does not stomp is carried over them
export const STOMP={T:.42,far:.74,reach:6,rest:1.5,H:2.3};
// how gentle the way is, 1 to 0: the first two runs teach, and after them it grows with the best distance, never with a single bad run
export const gentle=(best=0,told=0)=>told<2&&best<300?1:clamp(.98-Math.max(0,best-700)/3600);
const TRY=[0,-.1,.1,-.2,.2,-.3,.3,-.4,.4,-.5,-.6,-.7,-.8,-.9,-1];
const TIMERS=['safe','slide','magnet','wings'];
export function createRun(seed=1,opt={}){const six=l=>[0,1,2,3,4,5].map(i=>l?.[i]?1:0),relics=six(opt.relics),mems=six(opt.mems),second=relics.every(Boolean); /* the second chapter: memories lie where the relics were */const P=createPath(seed,{...opt,relics:second?mems:relics}),dice=rng(seed*7+3);
 const R={P,seed,t:0,d:0,x:0,lane:1,y:0,vy:0,v:0,air:false,slide:0,sec:P.list[0],call:0,chase:5,safe:0,rescue:0,slow:0,blaze:0,charge:0,shield:0,magnet:0,wings:0,mult:1,clean:0,need:6,best:1,score:0,sparks:0,near:0,rows:0,worlds:1,over:null,wound:false,ev:[],dip:1,slips:0,startT:0,duck:false,open:false,
  hunt:0,hunts:0,rage:0,grab:0,grabs:0,tail:null,lvl:0,turns:0,relics,found:[],heart:relics.every(Boolean),then:false,mix:0,shiftT:-9,flips:0,perfects:0,chain:0,forced:null,teach:null,miss:0,ride:0,rides:0,rideT:RIDE,helps:0,aid:0,mercy:false,spare:false,feast:FEAST,golden:!!opt.golden,mems,reach:null,smashed:0,stomp:null,stompAt:-9,walls:0,lost:opt.missed|0,how:'',look:opt.look||'leaf',trail:opt.trail||'none',
  showed(){flipOne=R.shiftT=0;}, /* the sheet before the run has just turned the world */
  get rested(){return R.t-R.shiftT>=(R.t-flipOne<1.5?.6:REST);}, /* two quick turns, then a breath: the picture must never flash more often */
  get m(){return R.mult*(R.rage>0?2:1);}};
 const ev=(k,o={})=>R.ev.push({k,...o});let flipOne=-9,jumpBuf=0,slideBuf=0,flipBuf=0,ramp=0,own=0,chainAt=-9,scan=0,rideTo=0,bound=null,reachAt=0,schooled=(opt.flips??2)>=2,rodeAt=-99,free0=0,shiftAt=-9,shiftFrom=1,jumpAt=-9,slideAt=-9,lastRow=-9,lastNear=-9,ownAt=-9,press=-9,press0=-9,savedAt=-9,again=0,friendAt=0,wallUp=0,beatN=0,stompBuf=0,pend=false,mountAt=-9;const dice2=rng(seed*13+5);let nextHow='';
 const kinds=(opt.runs??0)>=4&&!opt.golden,pickHow=()=>{const q=dice2();nextHow=!kinds?'':q<HOWS[0]?'block':q<HOWS[1]?'duo':'';};pickHow();
 const beast=dice()<.5; /* which great moment comes first */let goneAt=-9,huntIn=schooled?opt.golden?beast?15:6.8:dice.range(13,15.5):99,tailIn=beast?1.8:dice.range(24,32),offers=0,held=0,lastReach=-9,ripe=null,tornAt=-9,look=0,tailEnd=0,grabTo=0,ringN=0,glow=R.heart;
 R.h=()=>heightAt(R.sec,R.d);
 // time in the air gets shorter as Ziki gets faster, the jump stays as high
 const air=()=>clamp(.80-.011*(R.v-13),.58,.8),H=1.95;
 const jump=()=>{const T=air();R.g=8*H/(T*T);R.vy=R.g*T/2;R.air=true;R.slide=0;jumpBuf=0;jumpAt=R.t;if(R.t-goneAt<.2)R.safe=Math.max(R.safe,1); /* a leap for a tail that has just gone costs nothing */ev('jump');};
 const duck=()=>{R.slide=SLIDE;slideBuf=0;slideAt=R.t;ev('slide');};
 const drop=()=>{R.air=true;R.vy=0;R.g=42;}; // from a height back to the way
 // does this danger ask something of whoever is at x?
 const over=(o,x,w)=>{for(let l=0;l<3;l++)if(o.lanes&bit(l)&&Math.abs(laneX(l)-x)<w)return true;return false;};
 const is=o=>there(o,R.then),air0=()=>R.vy>0||R.y>0?(R.vy+Math.sqrt(Math.max(0,R.vy*R.vy+2*(R.g||42)*R.y)))/(R.g||42):0;
 const calmRage=()=>{if(R.rage>0){R.rage=0;ev('calmrage');}};
 // would one more mistake end the run
 const last=()=>R.chase>0&&R.t>(R.rides?10+6*(+opt.fresh||0):novice()?45:opt.fresh?32:27);
 // help with a trap that nobody turns: only a few times in a run, more for whoever is new; and in the first runs one mercy when the first missed one would be the end
 // what experience is worth, a little more with every run up to the fourteenth: the guardian gives up sooner, and one second mistake is forgiven if it comes before SPARE seconds.
 // It carries the traps and the speed that come with the runs, so that a run lasts longer and not shorter than the one before
 const OFTEN=clamp((opt.runs??0)/13),GRIT=1-.4*OFTEN,SPARE=42+8*OFTEN+36*OFTEN*OFTEN;
 const AID=(opt.runs??0)<3?6:3,aid=()=>!(R.d>2500&&(opt.runs??0)>=7)&&R.aid<AID&&(R.miss>=2||R.miss>0&&R.chase>0)||(opt.runs??0)<OLD&&!R.mercy&&last()&&(R.mercy=true);
 function slip(kind,o){if(R.safe>0||R.over)return false;R.chain=0;if(R.shield>0&&kind!=='gap'){R.shield=0;R.safe=1.1;ev('shield',{o});return false;}
  if(R.blaze>0){ev('smash',{o});R.score+=25*R.m;return false;}
  R.slips++;calmRage();R.mult=1;R.clean=0;R.need=6;if((R.wound||last())&&!(!R.wound&&!R.spare&&R.t<SPARE&&(R.spare=true))){R.over=kind==='gap'||R.golden?'fell':'caught';ev('over',{o,why:kind});return true;}
  /* past 5,000 m whoever knows the game has one mistake left, until a golden gate */if(R.d>5000&&(opt.runs??0)>=7)R.wound=true;R.hunt=0;R.how=''; /* the ambush becomes a chase: never two mistakes at once */
  R.chase=(CALM+(R.rides?7.5:-1)*(+opt.fresh||0)+10*clamp(R.d/2200))*GRIT+45*clamp((R.d-3000)/5000); /* the further, the more stubborn it is */reachAt=R.t-rodeAt>14&&R.t-lastReach>(novice()?1.5:R.rides?27:5)?R.chase-1.5:-1;R.dip=.62;R.safe=1.25;ev('slip',{o,why:kind});return true;}
 function taken(S,dir){ // round the corner: x stays, the way ahead starts anew
  const c=S.d0+S.len;if(S.turn===2){const w=P.choose(S,dir);R.worlds++;ev('world',{w,dir});R.score+=500*R.m;if(S.gold===dir&&R.then){R.wound=false;R.shield=1;const n=1000*R.m;R.score+=n;ev('golden',{w,score:n});}}
  missed(S);P.ensure(c+260);const past=R.d-c;R.d=c+(dir>0?R.x:-R.x);if(Math.abs(past+dir*R.x)>.6){R.x=clamp(-dir*past,-LANE,LANE);R.lane=clamp(Math.round(R.x/LANE)+1,0,2);} /* late: Ziki comes out on the far side */R.sec=P.list[P.list.indexOf(S)+1];R.call=0;R.turnT=0;R.turns++;ev('turn',{dir,late:R.late});R.late=false;R.score+=20*R.m;}
 // ---- the shift
 // what would hit Ziki within `sec` seconds if the world stayed as it is, and stands only in this time
 const doom=sec=>{const v=Math.max(R.v*R.dip,8),x=laneX(R.lane);let hit=null;for(const o of R.sec.obs){if(o.done||o.hit||!o.phase||!is(o))continue;const a=(o.d-o.len/2-R.d)/v,b=(o.d+o.len/2-R.d)/v;if(b<0||a>sec||!over(o,x,o.kind==='gap'?LANE*.5:1.3))continue;const ask=ASK[o.kind],fly=R.sec.kind==='flight',up=air0();
   if(o.kind==='gap'?R.air?up<b-.05&&up<sec+.05:a>-.1:ask==='dodge'||(ask==='jump'?fly?R.lvl<1:!R.air||up<b:fly?R.lvl>0:R.slide<Math.max(0,a)))if(!hit||o.d<hit.d)hit=o;}return hit;};
 // did this flip have a reason: a danger of this time in Ziki's lane, a star of the other one, or the paw
 const reason=()=>{if(R.reach)return true;const b=R.d+2*Math.max(R.v,8);for(const S of P.list){if(S.d0>b||S.d0+S.len<R.d)continue;for(const o of S.obs)if(o.phase&&!o.hit&&is(o)&&o.d+o.len/2>R.d&&o.d-o.len/2<b&&(o.force||o.lanes&bit(R.lane)))return true;if(!R.then){for(const c of S.sparks)if(c.phase===2&&!c.got&&c.d>R.d&&c.d<b)return true;for(const c of S.items)if(c.phase===2&&!c.got&&c.d>R.d&&c.d<b)return true;}}return false;};
 // saved by the world and not by the player: once is a gift, twice within three seconds costs the multiplier
 const saved=()=>{R.chain=0;R.clean=0;if(R.t-savedAt<3&&R.mult>1){R.mult=1;R.need=6;ev('lost');}savedAt=R.t;};
 function flip(auto){flipOne=auto?R.t:R.shiftT; /* a turn nobody asked for is followed by a long rest */const o=doom(auto?0:1.1),lone=R.t-ownAt>=LONE&&press-press0>=LONE,near=o&&!auto&&lone?doom(PERFECT):null;if(!auto&&(!lone||!reason())){R.chain=0;chainAt=-9;}R.then=!R.then;R.shiftT=R.t;flipBuf=0;if(auto==='hunt')tornAt=R.t; /* a press for the same turn must not turn it back */if(!auto){R.flips++;own=ownAt=R.t;R.miss=R.helps=0;}
  // whoever stands where something comes into being is spared: Ziki hops off the bridge that is no more, and slips out of the wall
  const up=R.then&&(!auto||auto==='gift')&&R.reach;if(!up)for(const q of R.sec.obs)if(!q.done&&!q.hit&&q.phase&&is(q)&&R.d>q.d-q.len/2-(q.kind==='gap'?.3:.9)&&R.d<q.d+q.len/2-(q.kind==='gap'?.7:0)&&over(q,R.x,1.3)&&!(R.ride>0)){q.hit=q.spared=true;if(auto!=='ride'&&auto!=='hunt')saved();if(q.kind==='gap'&&!R.air&&R.sec.kind!=='flight'){const left=q.d+q.len/2-R.d+1.2;R.slide=0;R.air=true;R.y=.05;const T=clamp(left/Math.max(R.v*R.dip,8),.3,1.3);R.g=8*Math.min(2,.5+T)/(T*T);R.vy=R.g*T/2;ev('hop');}}
  ev('flip',{then:R.then,...(auto?{auto}:{})});
  if(!auto&&o&&lone&&!o.spared){R.chain=R.t-chainAt<CHAIN?R.chain+1:1;chainAt=R.t;if(R.chain>1){const n=40*R.chain*R.m;R.score+=n;if(R.blaze<=0)R.charge=Math.min(FULL,R.charge+4);ev('chain',{n:R.chain,score:n});}}
  if(near){R.perfects++;if(R.mult<9){R.mult++;R.best=Math.max(R.best,R.mult);}R.score+=100*R.m;if(R.blaze<=0)R.charge=Math.min(FULL,R.charge+20);ev('perfect',{o:near,n:R.perfects});}
  if(up)mount(auto==='gift');}
 // ---- the guardian's back
 const clearEnd=(from,v)=>{for(let k=0;k<14;k++){const q=from+k*3;if(!ahead(q-v*.1,q+v*.95,o=>o.kind==='gap'&&o.phase!==(R.golden?1:2))&&!corner(q-4,q+v*.5))return q;}return 0;};
 const corner=(a,b)=>P.list.some(S=>S.turn&&S.d0+S.len>a&&S.d0+S.len<b);
 // how far it is to the next ride of another kind: nobody takes a cart on a guardian's back
 const NEED=11.6*1.22,LESS=8.4*1.22, /* room for a whole ride, and for a short one */roomy=gate=>{if(!gate){P.holdTo=Math.max(P.holdTo,R.d+R.v*(NEED+.8));P.ensure(R.d+R.v*(NEED+1));}const i=P.list.indexOf(R.sec);if(i<0||R.sec.kind!=='run'&&R.sec.kind!=='gate')return 0;let e=R.sec.d0+R.sec.len;if(gate&&R.sec.kind==='gate')return 0;for(const S of P.list.slice(i+1)){if(S.kind!=='run'&&(gate||S.kind!=='gate'))return e-R.d;e=S.d0+S.len;}return 999;};
 // where the guardian will be t seconds after it has set off: it gathers speed
 const aheadBy=t=>{const g=speedAt(R.d+t*12,opt.fresh)*1.22,v=R.v*R.dip;return g*t-(g-v)/2.6*(1-Math.exp(-2.6*t));};
 // the things to smash stand only THEN: one lane, another, another. Whoever never steers meets two of them. The last is a wall over the whole way
 function targets(gift){const N=gift?5:Math.floor(clamp((roomy()/(R.v*1.22)-2.75)/BEAT,7,TARGETS)),stompAt=i=>gift?i===2||i===4:i%3===2&&i<9,end=R.d+aheadBy(BEAT*(N+1)+.6);R.feast=N-1;R.rideT=R.ride=RIDE-(TARGETS-N)*BEAT;todo.length=0;
  const L0=R.lane,[a,b]=dice()<.5?[0,1,2].filter(l=>l!==L0):[2,1,0].filter(l=>l!==L0),row=N<9?[a,b,L0,a,b,L0]:[a,b,a,L0,b,a,b,L0,a];let j=0;for(let i=0;i<=N;i++){const st=i<N&&stompAt(i),d=R.d+aheadBy(.75+BEAT*i);todo.push(st?{d,end,kind:'full',lanes:7,target:3}:{d,end,kind:i===N?'full':['full','roller','full','fall'][j%4],lanes:i===N?7:bit(row[j++]),target:i===N?2:1});}
  wallUp=todo[N].d;lastT=R.d+.5;lay();}
 // what lies behind a gate is not known before it is chosen: the rest of the things is laid when it is
 const todo=[];let lastT=0;const lay=()=>{const e=P.at(1e9),shut=e.turn===2&&!e.took,E=e.d0+e.len;if(shut&&todo[0]?.d>E-6)return;for(const S of P.list)if(todo.length&&S.d0<todo[0].end&&S.d0+S.len>lastT)S.obs=S.obs.filter(o=>o.kind==='gap'||o.target||o.d<lastT||o.d>todo[0].end);
  const free=(d,far)=>{for(let k=0;k<9;k++){const S=P.at(d),s=d-S.d0,left=S.d0+S.len-d;if(s<far){d=S.d0+far+.1;continue;}if(S.turn&&left<5){d=S.d0+S.len+4.6;continue;}const g=S.obs.find(o=>o.kind==='gap'&&o.phase!==1&&Math.abs(o.d-d)<o.len/2+1.6);if(!g)return d;d=g.d+g.len/2+1.8;}return d;};
  while(todo.length){const q=todo[0],d=free(Math.max(q.d,lastT+7),q.target===3?R.v*1.15:4.5),S=P.at(d);if(shut&&d>E-4)return;todo.shift();if(S.kind!=='run'&&S.kind!=='gate'){R.feast=Math.max(1,R.feast-1);continue;}lastT=d;if(q.target===2)wallUp=d;P.ob(S,d-S.d0,q.kind,q.lanes,{phase:2,target:q.target});}};
 function mount(gift){mountAt=R.t;R.stomp=null;R.stompAt=-9;pend=false;stompBuf=0;R.walls=0;if(R.golden)plan();P.min+=2;P.want+=2;P.late+=2; /* up there the metres go by faster */quench();R.reach=null;R.hunt=0;R.chase=0;R.tail=null;R.rides++;R.air=false;R.vy=0;R.slide=0;R.rescue=0;bound=null;rideTo=0;R.call=0;R.score+=200*R.m;R.smashed=0;R.how='';for(const S of P.list)if(S.obs.some(o=>o.paw))S.obs=S.obs.filter(o=>!o.paw);targets(gift);
  // sparks in all three lanes, wherever there is room
  {const v=R.v*1.22;for(let d=R.d+v*.9,k=0;d<R.d+v*(R.rideT-.8);d+=v*.12,k++){const S=P.at(d);if(S.kind!=='run'||k%8>2)continue;for(let l=0;l<3;l++)S.sparks.push({d,x:laneX(l),y:1.1,got:0,phase:2});}}
  ev('mount',{w:R.sec.world,sec:R.rideT,...(gift?{gift:true}:{})});}
 function unmount(){R.ride=0;todo.length=0;R.stomp=null;pend=false;rodeAt=R.t;rideTo=0;bound=null;drop();R.safe=Math.max(R.safe,1.1);ev('unmount',{w:R.sec.world,n:R.smashed,golden:R.golden});if(R.golden){huntIn=dice.range(9,12);tailIn=Math.max(tailIn,4);return;}flip('ride');R.hunt=clamp(roomy(true)/R.v-.3,.9,HUNT*.7);R.hunts++;reachAt=-1;huntIn=Math.max(huntIn,8);tailIn=Math.max(tailIn,5);ev('hunt',{side:0,w:R.sec.world,again:1});}
 // what the great paws break up there. The last wall is the end of the feast
 const burst=o=>{o.hit=true;if(o.target===2){const big=R.smashed>=R.feast,n=(big?150:50)*R.smashed*R.m;R.score+=n;if(big&&R.mult<9){R.mult++;R.best=Math.max(R.best,R.mult);}ev('smash',{o,last:true});ev('finale',{n:R.smashed,big,score:n});}else{R.smashed++;if(o.target===3)R.walls++;const n=(o.target===3?60:20)*R.smashed*R.m;R.score+=n;ev('smash',{o,ride:R.smashed,score:n});}};
 // ---- the stomp. Before a hole or over it the leap waits: then its landing is the stomp
 const soonWall=v=>{for(const S of P.list){for(const o of S.obs)if(o.target===3&&!o.hit&&!o.done&&o.d>R.d-1&&o.d<R.d+v*1.6)return o;if(S.d0>R.d+v*1.6)break;}return null;};
 function leap(v){const w=soonWall(v);R.wall=w?{o:w,sec:(w.d-R.d)/v,ready:!R.stomp&&R.t-R.stompAt>=STOMP.rest}:null;
  if(stompBuf>0&&!R.stomp&&R.t-R.stompAt>=STOMP.rest&&R.t-mountAt>.7&&(!rideTo||rideTo-R.d>v*1)){stompBuf=0;pend=true;}
  if(pend&&!R.stomp){if(bound&&!bound.wall){bound.slam=true;pend=false;R.stompAt=R.t;}
   else if(!ahead(R.d+.5,R.d+v*STOMP.far+1,o=>o.kind==='gap'&&o.phase!==1&&o.lanes&bit(R.lane)&&o.d>R.d)){let T=STOMP.T;const y0=R.up||0;if(bound){bound=null;T=.24;}else if(w&&w.d-R.d-v*T>STOMP.reach-1)T=clamp((w.d-R.d-STOMP.reach+1)/v,T,STOMP.far);pend=false;R.stomp={t:0,T,y0};R.stompAt=R.t;ev('stomp',{sec:T});}}
  // nobody stomps: it leaps over the wall, and the wall stays
  if(w&&!bound&&!R.stomp&&!pend&&w.d-R.d<v*.17+.6){w.over=true;bound={a:R.d,len:v*.5,h:2.6,wall:true};ev('bound',{sec:.5,wall:true});}}
 function slam(){let n=0,wall=false;for(const S of P.list){if(S.d0>R.d+STOMP.reach)break;if(S.d0+S.len<R.d-3)continue;if(S!==R.sec&&R.sec.turn&&S.d0>=R.sec.d0+R.sec.len)break;for(const o of S.obs)if(o.kind!=='gap'&&o.kind!=='wall'&&!o.hit&&!o.done&&is(o)&&o.d>R.d-3&&o.d-o.len/2<R.d+STOMP.reach){n++;wall||=o.target===3;burst(o);}}R.score+=30*R.m;ev('slam',{n,wall});}
 function riding(v,dt){if(todo.length&&(scan&3)===0)lay();R.ride=rideTo?Math.max(.001,(rideTo-R.d)/Math.max(v,8)):Math.max(.001,R.ride-dt);
  if(!rideTo&&R.ride<1.5&&P.at(1e9).d0+P.at(1e9).len<R.d+v*3)R.ride=1.5; /* a gate: nobody knows yet what lies behind it */
  if(!rideTo&&R.ride<1.5&&R.d>wallUp-v*1.1){const e=clearEnd(Math.max(wallUp+v*1.2,/* a second behind the last wall for the farewell */R.d+v*Math.min(R.ride,.9)),v);if(e){rideTo=e;const a=Math.max(e-v*1.2,wallUp+2),b=e+v*.95;for(const S of P.list)if(S.d0<b&&S.d0+S.len>a&&S.obs.some(o=>o.kind!=='gap'&&o.d>a&&o.d<b))S.obs=S.obs.filter(o=>o.kind==='gap'||o.d<=a||o.d>=b);}else R.ride=1.5;}else if(!rideTo&&R.ride<1.4)R.ride=1.4;
  leap(v,dt);
  if(!bound&&!R.stomp)for(const o of R.sec.obs)if(o.kind==='gap'&&o.phase!==1&&!o.done&&o.lanes&bit(R.lane)&&o.d-o.len/2-R.d<v*.2&&o.d-o.len/2>R.d-1){const len=o.len+v*.45;bound={a:R.d,len,h:clamp(len*.12,1,2.4)};ev('bound',{sec:len/v});break;}
  let up=0;if(bound){const k=(R.d-bound.a)/bound.len;if(k>=1){const s=bound.slam;bound=null;if(s)slam();else ev('thud');}else up=Math.sin(k*Math.PI)*bound.h;}
  if(R.stomp){const q=R.stomp,k=(q.t+=dt)/q.T;if(k>=1){R.stomp=null;slam();}else up=Math.max(q.y0*(1-k*k),STOMP.H*(k<.62?Math.sin(k/.62*Math.PI/2):1-((k-.62)/.38)**2));}R.up=up;
  free0=damp(R.t-R.shiftT<.05?0:free0,BACK,7,dt);R.y=free0+up;R.air=false;}
 // from one paw to the next: so many seconds, and the way is told to keep a straight free for it
 const plan=()=>{pickHow();huntIn=dice.range(29,38);lastReach=R.t;const t=R.sec.t0+(R.d-R.sec.d0)/speedAt(R.d,opt.fresh);P.min=t+18;P.want=t+huntIn-1.5;P.late=t+44;};
 const novice=()=>(opt.flips??2)<2&&!R.rides; /* somebody new who has not ridden yet: the paw comes again and again */
 // a straight that was laid for the paw, and it did not come: the next one is laid at once
 const missed=S=>{if(S.must===2&&!R.reach&&R.hunt<=0&&R.t-lastReach>17){P.min=P.want=P.late=0;huntIn=Math.min(huntIn,2);}};
 // the fire goes out when the guardian comes
 const quench=()=>{if(R.blaze>0){R.blaze=0;R.safe=Math.max(R.safe,.8);}};
 // ---- the great moments of a long straight: how many metres it still is to the next corner or ride
 const straight=()=>{let i=P.list.indexOf(R.sec),S=R.sec;if(S.kind!=='run')return 0;while(!S.turn){const n=P.list[i+1];if(!n||n.kind!=='run'||n.lesson)break;S=n;i++;}return S.d0+S.len-R.d;};
 const ahead=(a,b,f)=>{for(const S of P.list){if(S.d0>b||S.d0+S.len<a)continue;for(const o of S.obs)if(o.d+o.len/2>a&&o.d-o.len/2<b&&f(o))return true;}return false;};
 const relicNear=m=>P.list.some(S=>S.items.some(c=>c.kind==='relic'&&!c.got&&c.d>R.d-2&&c.d<R.d+m));
 // the other two ambushes. Both ask for a dodge first; what they ask is a danger of today on the way like any other (o.paw), seen from afar.
 // block: it comes down before Ziki, backs away, snaps once at the lane Ziki is in, and lowers its head. duo: one paw left and in the middle, one right, and then the hand
 const another=(v,left)=>{v=Math.min(v,speedAt(R.d,opt.fresh)*1.03);/* a blaze has just gone out: it runs slower from here */R.how='';if(!nextHow||R.then||R.golden)return null;const gap=(a,b)=>ahead(R.d+v*a,R.d+v*b,o=>o.kind==='gap'&&o.phase!==2);let how=nextHow;if(how==='block'&&(left<v*4.1||gap(.55,3.9)))how='duo';if(how==='duo'&&(left<v*3.2||gap(1.1,2.9)))return null;
  const from=R.d+v*.5,to=R.d+v*(how==='block'?3.95:2.95),cleared=[];for(const S of P.list){if(S.d0>to||S.d0+S.len<from)continue;for(const o of S.obs)if(o.kind!=='gap'&&o.d>from&&o.d<to)cleared.push(o);if(cleared.length)S.obs=S.obs.filter(o=>!cleared.includes(o));}
  const put=(t,lanes,n)=>{const d=R.d+v*t,S=P.at(d);return P.ob(S,d-S.d0,'full',lanes,{phase:1,paw:n});};R.how=how;const paws=how==='block'?[put(2.05,bit(R.lane),3)]:[put(1.55,3,1),put(2.5,4,2)];reachAt=HUNT-(how==='block'?2.5:2.85);return{how,paws,cleared};};
 function moments(){if(!schooled||R.blaze>.4&&huntIn>0||R.rescue>0||R.air||R.sec.kind!=='run'||R.sec.lesson||R.ride>0)return;const v=R.v,left=straight();
  if(huntIn<=0){if(left>v*(novice()?2.4:4)&&roomy()>v*(LESS+2.6)&&!relicNear(v*2)&&!(R.then&&(R.t-R.shiftT<1.2||ahead(R.d-2,R.d+v,o=>o.phase===1)))){quench();if(R.then&&!R.golden)flip('hunt'); /* where it breaks in, the old time falls apart */R.hunt=HUNT;R.hunts++;held=0;reachAt=dice.range(2.7,3.5);const sp=another(v,left);huntIn=R.golden?dice.range(15,19):12;tailIn=Math.max(tailIn,3);if(R.golden)friendAt=HUNT-1.6;{const side=dice()<.5?-1:1;ev('hunt',{side:sp?-1:side,w:R.sec.world,golden:R.golden,...(sp||{})});}}return;}
  if(huntIn<3.5)return; /* the beast gives way to the guardian */
  if(tailIn<=0&&left>v*5.9&&!relicNear(v*5.6)){const sec=Math.min(2.6,left/v-4.4);let lane=1,least=99;for(const l of dice()<.5?[0,1,2]:[2,1,0]){let n=l===R.lane?.5:0;ahead(R.d,R.d+v*sec,o=>{if(o.lanes&bit(l))n+=ASK[o.kind]==='dodge'||o.kind==='gap'&&o.lanes!==7?1:0;return false;});if(n<least){least=n;lane=l;}}
   R.tail={lane,x:laneX(lane),t:sec,T:sec};tailIn=dice.range(38,50);ev('tail',{w:R.sec.world,lane,sec});}}
 // whoever knows the shift is asked for it again and again: if nothing ahead needs a flip out of this time soon enough, a wall of this time rises far ahead, where there is room
 const SOON=9,PATIENT=11*(1-ripeness(opt.runs)),watch=()=>{if(R.t-R.shiftT<PATIENT||R.ride>0||R.hunt>0||R.sec.must===1)return;const v=Math.max(R.v,8),since=R.t-R.shiftT-PATIENT,a=R.d+v*3,b=R.d+v*(SOON-since+(R.grab>0?GRAB:0));if(ahead(R.d,Math.max(b,a),o=>o.force&&is(o)))return;
  for(const from of[Math.max(a,b-v*3.5),a])for(let d=from;d<Math.max(b,a+v*4);d+=2){const S=P.at(d),s=d-S.d0,left=S.d0+S.len-d;if(S.kind==='gate'||S.lesson||S.steps?.some(h=>s>h.s-v*.9&&s<h.s+h.l+v*1.9)||s<v*1.4||left<(S.turn||S.cut||S.kind!=='run'?v*1.02:6)||ahead(d-v*.95,d+v*.95,()=>true)||S.items.some(c=>Math.abs(c.d-d)<v*.6))continue;P.ob(S,s,'full',7,{phase:R.then?2:1,force:R.then?2:1});for(let i=0;i<6;i++)for(let l=0;l<3;l++)S.sparks.push({d:d+(i-3)*2,x:laneX(l),y:.8,got:0,phase:R.then?1:2});return;}};
 // up on the tail: a line of sparks in the air, and where it ends the way is clear
 function grab(){const v=R.v*R.dip,lane=R.tail.lane;R.tail=null;let e=0;for(const room of[.95,.75,.6]){for(const k of TRY){const q=R.d+v*(GRAB+k);if(!ahead(q+v*.36,q+v*room,o=>o.kind==='gap')){e=q;break;}}if(e)break;}e||=R.d+v*GRAB;
  const a=e-v*.15,b=e+v*1.0;for(const S of P.list){if(S.d0>b||S.d0+S.len<a)continue;if(S.obs.some(o=>o.kind!=='gap'&&o.d>a&&o.d<b))S.obs=S.obs.filter(o=>o.kind==='gap'||o.d<=a||o.d>=b);}
  const to=lane===1?(dice()<.5?0:2):1,s0=R.d+v*.45,s1=e-v*.1,n=Math.max(8,Math.round((s1-s0)/1.7));for(let i=0;i<=n;i++){const k=i/n,q=clamp(Math.min(k*4-.9,3.3-k*4)),d=s0+(s1-s0)*k,S=P.at(d);S.sparks.push({d,x:laneX(lane)+(laneX(to)-laneX(lane))*q*q*(3-2*q),y:HANG+.85,got:0});}
  R.grab=GRAB;R.grabs++;grabTo=e;R.air=true;R.vy=0;R.slide=0;jumpBuf=slideBuf=0;R.score+=100*R.m;ev('grab',{w:R.sec.world,lane});}
 R.step=(I={})=>{const dt=STEP;if(R.over)return;R.t+=dt;if(glow&&R.t>2.4){glow=false;ev('heart');}R.turnT=(R.turnT??9)+dt;
  for(let i=0;i<4;i++){const k=TIMERS[i];if(R[k]>0)R[k]=Math.max(0,R[k]-dt);}R.mix=smooth(ramp=clamp(ramp+(R.then?dt:-dt)/WAVE));if(R.blaze>0){R.blaze-=dt;if(R.blaze<=0){R.blaze=0;R.safe=Math.max(R.safe,.8);}}
  if(R.chase>0){R.chase-=dt;if(R.chase<=0){R.chase=0;ev('calm');}if(R.t>6&&schooled)huntIn=Math.max(huntIn-dt,novice()||R.t-lastReach>30?1:4);else huntIn-=dt;}
  else if(R.hunt>0){if(!(reachAt>0&&!R.golden&&R.hunt<reachAt-.3&&(held+=dt)<4))R.hunt-=dt; /* it waits for a good moment to reach */if(R.hunt<=0){R.hunt=0;R.how='';const n=300*R.m;R.score+=n;ev('escape',{score:n});}}
  if(R.chase<=0)huntIn-=dt;
  const S0=R.sec;
  // while it hunts, it reaches for Ziki once: a flip into THEN now, and it is a friend. Missed, it costs nothing
  const near=R.hunt||R.chase;if(R.golden&&friendAt&&R.hunt>0&&R.hunt<friendAt&&!R.air&&(R.then||R.t-R.shiftT>.6)&&(R.then||!ahead(R.d-1,R.d+1,o=>o.kind==='gap'&&o.phase===2))&&R.rescue<=0&&R.turnT>.5&&R.grab<=0){friendAt=0;if(roomy()>R.v*LESS){if(!R.then)flip('gold');mount();}}
  if(!R.golden&&(R.hunt>0?R.hunt<reachAt-.25:(novice()?schooled:R.t>14&&R.t-lastReach>28)&&R.chase>1&&R.chase<reachAt-1)&&reachAt>0&&R.rescue<=0&&R.then&&!R.air&&R.t-R.shiftT>1.5&&!ahead(R.d-2,R.d+R.v,o=>o.phase===1))flip('hunt');
  if(!R.golden&&near>0&&reachAt>0&&!R.reach&&!R.then&&!R.air&&schooled&&near<reachAt&&near>.5&&R.t>(novice()?19:14)&&!R.teach&&!S0.lesson&&R.rescue<=0&&R.turnT>.5&&roomy()>R.v*LESS){reachAt=-1;R.reach={side:R.lane===0?1:R.lane===2?-1:dice()<.5?-1:1,t:REACH,T:REACH};if(R.hunt>0)R.hunt=Math.max(R.hunt,REACH+.3);plan();quench();offers++;ev('reach',{side:R.reach.side,sec:REACH,big:novice()});}
  if(R.reach&&(R.reach.t-=dt)<=0&&novice()&&opt.gift!==false&&++R.lost>=3&&!R.then&&R.rescue<=0){flip('gift');}
  else if(R.reach&&(R.reach.t<=0||R.hunt<=0&&R.chase<=0)){R.reach=null;R.how='';ev('reachgone',{lost:R.lost});
   if(novice()&&offers<5){if(R.hunt>0){R.hunt=dice.range(4.2,5);reachAt=R.hunt-dice.range(1.8,2.5);held=0;}else if(R.chase>4)reachAt=R.chase-dice.range(2.2,3);else huntIn=1.5;}}
  if(R.rage>0){R.rage-=dt;if(R.rage<=0){R.rage=0;ev('calmrage');}}
  if(R.hunt<=0&&R.chase<=0&&R.ride<=0)tailIn-=dt;if(R.tail){R.tail.t-=dt;if(R.tail.t<=0||R.chase>0){R.tail=null;goneAt=R.t;ev('tailgone');}}
  if(R.sec.must===1&&schooled&&R.ride<=0&&ripe!==R.sec){ripe=R.sec;if(R.t-lastReach>15)huntIn=Math.min(huntIn,dice.range(.2,1.6));} /* this straight was laid for it */
  if(R.chase>2&&reachAt<=0&&schooled&&!R.golden&&R.t-lastReach>(R.sec.must?15:28))reachAt=R.chase-dice.range(.3,.9); /* long without a paw: a chase will do as well */
  if(!R.tail&&R.chase<=0&&R.hunt<=0&&R.grab<=0&&R.ride<=0&&(huntIn<=0||tailIn<=0||R.sec.must===1)&&(look=(look+1)%6)===0)moments();
  R.dip=damp(R.dip,1,1.5,dt);const base=speedAt(R.d,opt.fresh),kv=R.sec.kind==='run'||R.sec.kind==='gate'?1:1.25,goal=base*kv*(R.ride>0?1.22:R.blaze>0?1.32:1);R.v=damp(R.v||base*.8,goal,2.6,dt)*1;const v=R.v*R.dip*(R.rescue>0?.55:1);
  // ---- what the player asks
  const S=R.sec,fly=S.kind==='flight',toEnd=S.d0+S.len-R.d,dir=(I.right?1:0)-(I.left?1:0);
  // the corner is open from the last danger before it on; before that a press only counts for the corner if it can mean nothing else
  R.open=false;const far=Math.max(EARLY,R.v*1.24);let wall=false;if(S.turn&&toEnd<far&&R.grab<=0){R.open=true;for(const o of S.obs)if(!o.done&&!o.hit&&is(o)&&o.d+o.len/2>R.d){R.open=false;if(ASK[o.kind]==='dodge'&&over(o,laneX(R.lane),1.32)||o.kind==='gap'&&o.lanes!==7)wall=true;}}
  if(dir){const fits=S.turn&&R.grab<=0&&(S.turn===2||S.turn===dir),n=clamp(R.lane+dir,0,2);
   if(R.call===dir){/* pressed again: it is heard already */}
   else if(fits&&(R.open||!wall&&toEnd<R.v*1.1||n===R.lane&&toEnd<far)){R.call=dir;ev('call',{dir});}
   else if(n!==R.lane){shiftFrom=R.lane;R.lane=n;shiftAt=R.t;ev('shift',{dir});}else ev('edge',{dir});}
  if(I.jump){if(R.ride>0)stompBuf=.4;else jumpBuf=.24;}if(stompBuf>0)stompBuf-=dt;if(I.down)slideBuf=.24;if(jumpBuf>0)jumpBuf-=dt;if(slideBuf>0)slideBuf-=dt;
  // the shift, and what helps with it. forced: the next danger that only a flip can solve {o,sec}
  if(I.flip&&(R.reach||R.t-tornAt>.3)){flipBuf=.24;press0=press;press=R.t;}if(flipBuf>0)flipBuf-=dt;
  if((scan=(scan+1)%4)===0||R.forced){R.forced=null;const vv=Math.max(v,8);for(const o of S.obs)if(o.force&&!o.done&&!o.hit&&is(o)){const sec=(o.d-o.len/2-R.d)/vv;if(sec>-.1&&sec<1.6&&(!R.forced||sec<R.forced.sec))R.forced={o,sec};}}
  // whoever has been helped over three of them and never pressed X gets the slow lesson once more
  if(again===0&&R.helps>=3)again=1;if(again===1&&R.forced&&!R.forced.o.lesson&&R.forced.sec>.8&&R.ride<=0&&R.blaze<=0){again=2;R.forced.o.lesson=R.forced.o.force===1?1:2;R.forced.o.again=true;}
  R.teach=R.forced&&R.forced.o.lesson&&R.forced.sec<.8&&R.ride<=0?{n:R.forced.o.lesson,o:R.forced.o,sec:R.forced.sec}:null;
  if(R.ride>0||R.grab>0||R.t<.6)flipBuf=0;
  if(flipBuf>0&&R.rested)flip();
  else if(R.forced&&R.rescue<=0&&R.grab<=0&&R.ride<=0&&R.blaze<=0&&R.forced.sec<(R.air?.02:.07)&&R.safe<=0&&(R.forced.o.lesson||aid())){const o=R.forced.o;o.helped=true;if(R.t-R.shiftT<.6)o.hit=true; /* never to and fro: the world has only just turned, so this one lets Ziki through */
   else{const b=R.d+Math.max(v,8)*.6;for(const q of S.obs)if(q.force&&!is(q)&&!q.done&&q.d+q.len/2>R.d&&q.d-q.len/2<b)q.hit=q.helped=true;if(!o.lesson)R.aid++;flip(o.lesson?'lesson':'help');R.helps++;saved();}}
  // the blaze starts by itself when its ring is full and no corner is near
  if(R.charge>=FULL&&R.blaze<=0&&R.ride<=0&&R.grab<=0&&!R.reach&&!((R.hunt>0||R.chase>0)&&reachAt>0)&&!(schooled&&!R.golden&&huntIn<BLAZE+1&&huntIn>-9)&&R.t-rodeAt>4&&!R.teach&&!S.lesson&&!R.over&&(!S.turn||toEnd>20)){R.charge=0;R.blaze=BLAZE;ev('blaze');}
  if(R.grab>0||R.ride>0)jumpBuf=slideBuf=0;
  else if(fly){ // two heights instead of jump and slide
   if(jumpBuf>0){if(R.lvl<1){R.lvl=1;jumpAt=R.t;ev('level',{up:true});}jumpBuf=0;}if(slideBuf>0){if(R.lvl>0){R.lvl=0;slideAt=R.t;ev('level',{up:false});}slideBuf=0;}}
  else{
   if(jumpBuf>0&&R.tail&&R.rescue<=0&&Math.abs(R.x-R.tail.x)<1.25)grab();
   if(jumpBuf>0&&!R.air&&R.rescue<=0)jump();
   if(slideBuf>0){if(R.air)R.vy=Math.min(R.vy,-15);if(!R.air)duck();}
   if(I.hold&&R.slide>0&&R.slide<.09&&R.t-slideAt<1.3)R.slide=.09;} // the key is still down: stay low a little longer
  if((opt.runs??0)>=OLD&&(beatN=(beatN+1)%24)===0)watch();
  // ---- moving
  {const to=laneX(R.lane),q=to-R.x,m=(13+R.v*.35)*dt;R.x+=Math.abs(q)<m?q:Math.sign(q)*m*(Math.abs(q)<.5?.8:1);}
  if(R.ride>0){riding(v,dt);if(rideTo&&R.d>=rideTo-.02)unmount();}
  else if(R.grab>0){R.grab=Math.max(0,(grabTo-R.d)/Math.max(v,8));R.y=damp(R.y,HANG,5.5,dt);if(R.grab<=0){drop();R.safe=Math.max(R.safe,.7);ev('ungrab');}}
  else if(fly){R.air=false;R.vy=0;const q=R.lvl*FLY-R.y,m=Math.max(3,Math.min(14,Math.abs(q)*14))*dt;R.y=Math.abs(q)<m?R.lvl*FLY:R.y+Math.sign(q)*m;}
  else if(R.air){R.vy-=R.g*dt;R.y+=R.vy*dt;if(R.y<=0){R.y=0;R.air=false;R.vy=0;ev('land');if(slideBuf>0)duck();}}
  if(R.rescue>0){R.rescue-=dt;R.y=Math.max(R.y,Math.sin(clamp(R.rescue/.7)*Math.PI)*1.8);if(R.rescue<=0){R.y=0;R.air=false;R.vy=0;ev('land');}}
  R.d+=v*dt;R.score+=v*dt*R.m;
  // the great drop of a chute: the water falls away and Ziki flies
  if(S.steps)for(const h of S.steps)if(h.big&&!h.gone&&R.d>=S.d0+h.s-1){h.gone=true;R.slide=0;R.air=true;R.g=8*DROP.H/DROP.T**2;R.vy=R.g*DROP.T/2;ev('drop',{h:h.h});}
  // ---- the corner. The guardian knows the way
  if(S.turn){const c=S.d0+S.len;if(R.ride>0&&!R.call&&c-R.d<9)R.call=S.turn===2?(R.x>.5||R.x>-.5&&dice()<.5?1:-1):S.turn;if(R.call){const at=c-(R.call>0?R.x:-R.x);if(R.d>=at)taken(S,R.call);}
   else if(R.d>=c+HALF-1){const way=S.turn===2?(R.x>0?1:-1):S.turn;if(!slip('wall',{d:c,kind:'wall'})||!R.over){R.late=true;taken(S,way);}if(R.over)return;}}
  else if(R.d>=S.d0+S.len){P.ensure(R.d+260);const i=P.list.indexOf(S);if(P.list[i+1]){R.sec=P.list[i+1];ev('enter',{kind:R.sec.kind});missed(S);R.lvl=0;ringN=0;if(fly&&R.y>.05)drop();if(S.kind!=='run'&&S.kind!=='gate'){R.score+=250*R.m;ev('leave',{kind:S.kind});}}}
  P.ensure(R.d+260);P.trim(R.d-60);
  // ---- dangers
  const inAir=R.sec.kind==='flight';
  for(const o of R.sec.obs){if(o.done)continue;const a=o.d-o.len/2,b=o.d+o.len/2;if(R.d<a-.45)continue;
   if(R.grab>0){if(R.d>b+.5)o.done=true;continue;} // far below
   if(R.ride>0){if(R.d>a-1&&o.kind!=='gap'&&!o.hit&&is(o)&&over(o,R.x,WIDE)&&(o.target!==3||R.stomp))burst(o);if(R.d>b+.5)o.done=true;continue;}
   if(!o.hit&&R.rescue<=0&&is(o)){const on=over(o,R.x,o.kind==='gap'?LANE*.5:1.3);
    if(on){let bad=false;const ask=ASK[o.kind];if(o.kind==='gap')bad=!inAir&&R.y<=.02&&!R.air&&R.d>a+.6&&R.d<b-.8;
     else if(ask==='jump')bad=R.y<(inAir?1.3:.55)&&R.d>a-.2&&R.d<b;else if(ask==='slide')bad=(inAir?R.y>1.3:R.slide<=0&&R.y<3.2)&&R.d<b;else bad=R.y<3.4&&R.d<b;
     if(bad){const free=R.safe>0||R.blaze>0;o.hit=true;if(o.force&&!free&&!R.shield)R.miss++;if(o.kind==='gap'&&free){R.y=.05;R.air=true;const T=o.len/Math.max(v,8)*1.25;R.g=8*1.1/(T*T);R.vy=R.g*T/2;ev('hop');}else if(slip(o.kind==='gap'?'gap':'hit',o)&&!R.over&&o.kind==='gap'){R.rescue=.7;ev('rescue',{o});}if(R.over)return;}}}
   if(R.d>b+.5){o.done=true;if(o.lesson===2&&!schooled){schooled=true;huntIn=dice.range(.9,2.5);tailIn=Math.max(tailIn,20);}if(o.lesson&&!o.helped&&!o.hit&&own>0){R.learned=(R.learned||0)+1;ev('learned',{n:o.lesson});}if(!o.hit&&o.d-lastRow>2.5||o.d<lastRow-9){lastRow=o.d;R.rows++;R.clean++;
     if(R.clean>=R.need){if(R.mult<9){R.clean=0;R.mult++;R.best=Math.max(R.best,R.mult);ev('mult',{n:R.mult});}
      else if(R.rage<=0){R.clean=0;R.need=30;R.rage=RAGE;ev('rage');}else R.clean=0;}} // the next rage takes longer to earn
    // a close call: the right key at the last moment
    if(!o.hit&&is(o)&&o.d-lastNear>2.5){const ask=ASK[o.kind],T=(o.len+.95)/Math.max(v,8),was=R.t-T;
     if(ask==='dodge'?was-shiftAt<.24&&shiftAt<=was+.05&&o.lanes&bit(shiftFrom):over(o,R.x,1.2)&&(ask==='jump'?(R.air||inAir)&&was-jumpAt<.17:(R.slide>0||inAir)&&was-slideAt<.15)){lastNear=o.d;R.near++;R.score+=30*R.m;if(R.blaze<=0)R.charge=Math.min(FULL,R.charge+10);ev('near',{o});}}}}
  // rings of a flight
  if(inAir)for(const c of R.sec.rings)if(!c.done&&R.d>=c.d){c.done=true;if(Math.abs(c.x-R.x)<1.25&&Math.abs(c.y-R.y-.85)<1.3){c.got=R.t;ringN++;R.score+=40*ringN*R.m;ev('ring',{c,n:ringN});}else ringN=0;}
  // ---- what lies on the way
  const pull=R.magnet>0||R.blaze>0||R.ride>0;const take=(S)=>{for(const c of S.sparks){if(c.got||c.d>R.d+(pull?9:1.1)||c.d<R.d-1.6||!there(c,R.then))continue;if(pull||Math.abs(c.x-R.x)<1.15&&Math.abs(c.y-(R.y+(R.slide>0?.45:.85)))<1.25){c.got=R.t;const w=c.phase===2?2:1;R.sparks+=w;if(R.blaze<=0&&R.ride<=0)R.charge=Math.min(FULL,R.charge+w);if(R.charge===FULL&&!R.told){R.told=true;ev('full');}if(R.charge<FULL)R.told=false;R.score+=10*w*R.m;ev('spark',{c});}}
   for(const c of S.items)if(!c.got&&there(c,R.then)&&Math.abs(c.d-R.d)<1.2&&Math.abs(c.x-R.x)<1.3){
    if(c.kind==='relic'){if(R.y<.3||R.y>3.9)continue;c.got=R.t;const l=second?R.mems:R.relics;if(l[c.w])continue;l[c.w]=1;R.found.push(c.w);R.heart=R.relics.every(Boolean);R.score+=500*R.m;huntIn=Math.max(huntIn,huntIn<-3?1.5:4);tailIn=Math.max(tailIn,6); /* a quiet moment to read what it says */ev('relic',{w:c.w,c,n:l.filter(Boolean).length,...(second?{mem:true}:{})});continue;}
    if(R.y>=2&&!(R.ride>0))continue;c.got=R.t;if(c.kind==='shield')R.shield=1;else if(c.kind==='magnet')R.magnet=9;else{R.charge=FULL;}ev('item',{c});}};take(R.sec);};
 return R;}
