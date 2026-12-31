// The light run. Every spark makes Ziki faster, for good. Behind comes the wave, and in each new stretch it is quicker than before.
// Sparks also fill the light: when it is full it bursts out, the ruin round Ziki comes to life, and for some seconds nothing on the way can stop it.
// Between the stretches is a gate with a sum: which side gives more? The way is made from a number, so it can be learnt, and a friend can run the very same one.
// It is as wide as the way of the temple run and comes in the same pieces of 2 m, so the six worlds fit it (stage.js).
import {rng,clamp} from '../core/util.js';
import {HALF as H0,LANE as L0} from '../dash/path.js';
import {createWorld} from './sim.js';
export const HALF=H0,LAND=152,LANDS=6;
const LANES=[-L0,0,L0],RING=[0,5,3,1,4,2],two=v=>Math.round(v/2)*2;
// three of the six worlds in one run, two stretches in each; the next number begins with other ones
export const worldsOf=n=>[0,1,2].map(i=>RING[(n*3+i+(n>>1))%6]);
export const speedOf=l=>10+14.5*(1-Math.exp(-l/150));
// how fast the wave is in a stretch, number by number
// it never outruns a good runner: GOOD is the number that a careful player with every gate right has there
const GOOD=[31,68,98,130,163,203];
export const waveOf=(land,world)=>Math.min([9,12.6,15.6,18,19.9,21.2][clamp(land,0,5)]*[.80,.88,.94,.99,1.03,1.06,1.09,1.11,1.13][Math.min(world,8)],[.96,.965,.97,.975,.98][clamp(Math.min(world,8)-4,0,4)]*speedOf(GOOD[clamp(land,0,5)]+Math.max(0,Math.min(world,8)-4)*4.5));
// every world begins with a little more speed. It is the same for everybody, so a friend's run is fair
export const headStart=world=>Math.min(40,world*5);
export const FILL=18,BLAZE=6.5; // sparks for the light to be full, seconds that it lasts
export const GIFTS=['magnet','shield','wind','back'];
export function buildTrack(world=0,seed=null){const r=rng(seed==null?900+world*17:seed*31+11),W=createWorld(),gates=[],posts=[],holes=[],gifts=[];let z=6;const ws=worldsOf(world);W.drops=[];W.tall=1.45;W.low=.72;
 const at=()=>ws[clamp(Math.floor(-(z-1)/LAND/2),0,2)],put=s=>W.add(s),floor=(len,o={})=>{len=Math.max(2,two(len));const s=put({hw:HALF,hh:.5,hd:len/2,x:0,y:-.5,z:z-len/2,kind:'road',...o});z-=len;return s;},hole=len=>{len=Math.max(2,two(len));holes.push({d:-z+len/2,len});z-=len;return len;},spark=(x,y,Z)=>W.sparks.push({x,y,z:Z}),on=o=>put({w:at(),breaks:true,...o});
 const line=(x,z0,n,gap=1.7)=>{for(let i=0;i<n;i++)spark(x,.75,z0-i*gap);};
 put({hw:HALF,hh:.5,hd:20,x:0,y:-.5,z:26,kind:'road'});
 for(let L=0;L<LANDS;L++){const v=waveOf(L,world)*1.12,end=-(L+1)*LAND;
  // the plate where a stretch begins, with its gate (none before the first)
  posts.push(z);floor(L?20:16,{land:L});
  if(L){const g={z:z+7,w:at(),...sums(r,L,world<1?2:world<3?1:world<6?0:world<8?-1:-2),done:false};gates.push(g);for(const x of[-HALF,HALF])put({hw:.18,hh:2.2,hd:.3,x,y:2.2,z:g.z,kind:'post'});}
  let last=-1,n=0;const wish=r.int(1,3);while(z>end+(L<LANDS-1?38:24)){const free=Math.max(7,v*.75);let k;do k=r.int(0,world>1?10:7);while(k===last||(L===0&&(k===5||k===6)));last=k;n++;
   if(n===wish&&(L||world)){const s=floor(14);gifts.push({x:r.pick(LANES),y:1.25,z:s.z,kind:GIFTS[r.int(0,3)],got:0});}
   if(k===0){ // a hole across, sparks in an arc over it
    floor(free);const x=r.pick(LANES),z0=z,w=hole(clamp(v*.34,3,world?6.4:4.6));for(let i=0;i<5;i++)spark(x,.8+Math.sin((i+.5)/5*Math.PI)*1.5,z0-w*(i+.5)/5);floor(4);}
   else if(k===1){ // logs, one lane open
    const s=floor(free+5),o=r.int(0,2);for(let i=0;i<3;i++)if(i!==o)on({hw:1.1,hh:.45,hd:.42,x:LANES[i],y:.45,z:s.z-1,kind:'log'});for(let i=0;i<3;i++)spark(LANES[(o+1)%3],[.9,1.75,.9][i]+.4,s.z+1-i*2);line(LANES[o],s.z+4,3);}
   else if(k===2){const s=floor(free+6);on({hw:HALF,hh:1.1,hd:.3,x:0,y:1.16+1.1,z:s.z-1,kind:'rail'});line(r.pick(LANES),s.z+2.4,4,1.6);}
   else if(k===3){ // two walls to weave through, two lanes wide each
    const s=floor(free+14),q=r()<.5?-1:1;for(const[i,d]of[[0,4],[1,-5]]){const e=q*(i?-1:1);on({hw:2.27,hh:1.7,hd:.5,x:e*1.15,y:1.7,z:s.z+d,kind:'wall',v:r.int(0,1)});line(-e*L0,s.z+d+1.6,3);}}
   else if(k===4){const s=floor(free+7),x=r.pick(LANES);put({hw:1.1,hh:.03,hd:2.6,x,y:.03,z:s.z,kind:'strip',boost:true,w:at()});line(x,s.z-3,3);}
   else if(k===5){ // stones over the void
    const n=3,g=two(clamp(v*.22,2,3.6));floor(5);let z0=z,x;for(let i=0;i<n;i++){z-=g;x=r.pick(LANES)*.8;put({hw:1.6,hh:.4,hd:1.9,x,y:-.4,z:z-2,kind:'stone',w:at()});spark(x,.8,z-2);spark(x,1.8,z-4-g/2);z-=4;}z-=g;holes.push({d:-(z0+z)/2,len:z0-z});floor(5);}
   else if(k===6){const s=floor(free+8),b={x:0,y:6.55,z:s.z-1,len:5.1,r:.98,a:.62,v:.32+L*.02,p:r(),w:at()};W.balls.push(b);line(0,s.z+2,4);}
   else if(k===8){ // under a rail and at once over a hole
    const s=floor(free+9),z0=s.z-(free+9)/2;on({hw:HALF,hh:1.1,hd:.3,x:0,y:1.16+1.1,z:z0+Math.min(8,v*.42),kind:'rail'});const x=r.pick(LANES);line(x,z0+Math.min(8,v*.42)+3,2,1.6);const w=hole(clamp(v*.26,3,5));for(let i=0;i<4;i++)spark(x,.8+Math.sin((i+.5)/4*Math.PI)*1.5,z0-w*(i+.5)/4);floor(6);}
   else if(k===9){ // stairs of walls: the open lane moves from one side to the other
    const g=Math.max(9,v*.62),s=floor(free+g*2+5),q=r()<.5?-1:1;for(let i=0;i<3;i++){const e=(i-1)*q,z1=s.z+g-i*g;for(const x of LANES)if(Math.abs(x-e*L0)>.1)on({hw:1.12,hh:1.7,hd:.45,x,y:1.7,z:z1,kind:'wall',v:i%2});line(e*L0,z1+1.7,3);}}
   else if(k===10){ // two balls that swing against each other
    const g=Math.max(9,v*.6),s=floor(free+g+6),p=r();for(const i of[0,1])W.balls.push({x:0,y:6.55,z:s.z+g/2-i*g,len:5.1,r:.98,a:.62,v:.32+L*.02,p:p+i*.5,w:at()});line(0,s.z+g/2+2,3);}
   else{const s=floor(free+3),x=r.pick(LANES);put({hw:1.1,hh:.12,hd:1.1,x,y:.12,z:s.z,kind:'pad',pad:13,push:0,soft:true,w:at()});for(let i=0;i<4;i++)spark(x,2.8+Math.sin((i+.5)/4*Math.PI)*1.2,s.z-2-i*v*.17);}
  }floor(z-end>0?z-end:4);}
 posts.push(z);floor(76,{end:true});W.index();
 // the small light that is not a spark: one in every run, over a lane somewhere behind the first gate. Only a jump reaches it
 const glow={x:r.pick(LANES),y:2.7,z:-LAND*(1.3+r()*2.2),got:0,n:0};
 freeGlow(W,glow);
 return{W,gates,posts,holes,gifts,glow,ws,length:-posts[posts.length-1],world,seed};}
// no rail, wall or ball where Ziki jumps for the beast: it moves on until its place is free
function freeGlow(W,g){for(let i=0;i<60&&(W.solids.some(s=>(s.kind==='rail'||s.kind==='wall'||s.kind==='log'||s.kind==='pad')&&Math.abs(s.x-g.x)<s.hw+.7&&Math.abs(s.z-g.z)<s.hd+3.4)||W.balls.some(b=>Math.abs(b.z-g.z)<5)||!W.solids.some(s=>s.kind==='road'&&Math.abs(s.z-g.z)<s.hd-3.5));i++)g.z-=1.5;}
// two sums over a gate, one a multiplication and one an addition. Which is more? They are close, so guessing is right only half the time
function sums(r,L,easy=0){const a=r.int(2,Math.max(3,4+Math.ceil(L/2)-easy)),b=r.int(2,Math.max(4,5+Math.ceil(L/2)-easy)),n=a*b;let d=r.int(2,4+L);if(r()<.5&&n-d>7)d=-d;const m=n+d,p=r.int(Math.ceil(m*.3),Math.floor(m*.7)),A={s:a+'×'+b,n},B={s:p+'+'+(m-p),n:m};return r()<.5?{L:A,R:B}:{L:B,R:A};}
// after a fall: a little back, where there is road for a run-up. Close before a hole it is the start of the next piece of road
export const backZ=(W,z)=>{const want=z+3,R=W.solids.filter(f=>f.kind==='road');if(R.some(f=>want<=f.z+f.hd-.7&&want>=f.z-f.hd+2.2))return want;let s=null;for(const f of R)if(f.z+f.hd-.7<=want&&(!s||f.z>s.z))s=f;return s?s.z+s.hd-.7:want;};
export const gateGives=g=>g.n;
// ---- one run
export function createRun(world,seed=null,ease=world){const T=buildTrack(world,seed),R={...T,level:headStart(world),wave:18,hold:0,land:0,t:0,over:null,near:0,got:0,gateK:0,light:0,blaze:0,blazes:0,magnet:0,shield:0,wind:0,smashed:0,chain:0,topChain:0,chainT:0,ev:[]};
 R.W.speed=speedOf(R.level);R.W.floor=-9;R.W.auto=true;const near0=world?4.6:6.4;
 R.step=(B,dt)=>{if(R.over)return;R.t+=dt;if(R.bumpT>0)R.bumpT-=dt;const d=-B.z,land=clamp(Math.floor(d/LAND),0,LANDS-1);if(land>R.land){R.land=land;R.ev.push({k:'land',n:land});}
  // the wave waits a moment at the start, and it never falls so far back that it is forgotten. The light holds it back
  const v=waveOf(clamp(Math.floor(-R.wave/LAND),0,5),ease)*(R.blaze>0?.62:1)*(1-.02*(R.lag||0));
  // once in every stretch the wave rears up and really comes close, whoever runs. Then it lets go, until the last metres
  R.surge=Math.max(0,(R.surge||0)-dt);const home=d>T.length-95&&d<T.length;if((home?!R.home:d>(land+.5)*LAND&&R.surged!==land)&&R.blaze<=0&&R.t>9&&!(R.bumpT>0)){if(home)R.home=1;R.surged=land;R.surge=home?9:3.4;R.aim=Math.max(near0,(R.wave-B.z)*(home?.45:.6));R.ev.push({k:home?'last':'surge'});}
  if(R.hold>0)R.hold-=dt;else if(R.t>2.4)R.wave-=v*dt;let gap=R.wave-B.z;if(gap>18){R.wave=B.z+18;gap=18;}if(R.surge>0&&R.hold<=0&&R.blaze<=0&&gap>R.aim)R.wave=B.z+R.aim+(gap-R.aim)*Math.exp(-3*dt);if(R.t<(ease?11:18)&&R.wave-B.z<4)R.wave=B.z+4; /* nobody new is caught in the first seconds */R.gap=R.wave-B.z;R.near=clamp(1-R.gap/15);
  if(R.near>.4)R.close=(R.close||0)+dt;else if(R.close>.4&&R.near<.42){R.close=0;R.ev.push({k:'escape'});}
  for(const g of R.gates)if(!g.done&&B.z<g.z){g.done=true;const s=B.x<0?g.L:g.R,o=B.x<0?g.R:g.L,a=gateGives(s),b=gateGives(o);const good=a>=b;/* the smaller side gives two thirds of its number, and the wave a little less haste. Two of them, and the next sum is an easier one */const win=good?a:Math.ceil(a*2/3);R.level+=win;if(!good)R.lag=Math.min(4,(R.lag||0)+1);R.miss=good?0:(R.miss||0)+1;if(R.miss>1){const q=R.gates.find(q=>!q.done);if(q)Object.assign(q,sums(rng(Math.round(-q.z)+R.miss),1,2));}if(good){R.wave+=6;if(R.blaze<=0)R.light=Math.min(.97,R.light+.3);}R.ev.push({k:'gate',a:win,b,good,s,z:g.z});}
  for(const g of R.gifts)if(!g.got&&Math.abs(g.z-B.z)<1.1&&Math.abs(g.x-B.x)<1.25&&Math.abs(g.y-B.y-.7)<1.5){g.got=R.W.t;if(g.kind==='magnet')R.magnet=8;else if(g.kind==='shield')R.shield=1;else if(g.kind==='wind')R.wind=4;else if(g.kind==='back'){R.wave=B.z+18;R.surge=0;}R.ev.push({k:'gift',g});}
  if(!R.glow.got&&Math.abs(R.glow.z-B.z)<1.6&&Math.abs(R.glow.x-B.x)<1.5&&R.glow.y-B.y<2.1){R.glow.got=R.W.t;R.ev.push({k:'glow',g:R.glow});}
  // whoever missed it meets it again, one and a half stretches on, for as long as there is road
  if(!R.glow.got&&R.glow.z>B.z+9&&R.glow.z-1.5*LAND>-T.length+40){R.glow.z=B.z-1.5*LAND;R.glow.x=LANES[(LANES.indexOf(R.glow.x)+1+R.glow.n)%LANES.length];freeGlow(T.W,R.glow);R.glow.n++;R.ev.push({k:'glowagain',g:R.glow});}
  if(R.chainT>0&&(R.chainT-=dt)<=0)R.chain=0;
  if(R.blaze>0){R.blaze-=dt;R.light=Math.max(0,R.blaze/BLAZE);if(R.blaze<=0){R.blaze=0;R.light=0;R.ev.push({k:'dim'});}}
  R.magnet=Math.max(0,R.magnet-dt);R.W.magnet=R.blaze>0||R.magnet>0?3.1:1.15;R.W.smash=R.blaze>0||R.shield>0;R.wind=Math.max(0,R.wind-dt);
  R.W.speed=speedOf(R.level)*(R.blaze>0?1.12:1)*(R.wind>0?1.22:1);
  if(d>=T.length+4)R.over='end';else if(R.gap<=.6)R.over='wave';};
 // once in a run: on from the last gate, with the number of that moment
 R.from=o=>{R.level=o.level;R.land=o.land;R.surged=o.land;R.got=o.got;R.t=3;R.wave=o.z+15;R.hold=1.2;for(const g of R.gates)if(g.z>=o.z)g.done=true;};
 R.spark=()=>{R.level++;R.got++;R.chain++;R.chainT=1.5;R.topChain=Math.max(R.topChain,R.chain);if(R.blaze<=0&&(R.light+=1/FILL)>=.999){R.light=1;R.blaze=BLAZE;R.blazes++;R.ev.push({k:'blaze'});}};
 // a knock costs some of the light, never the speed
 R.knock=()=>{if(!(R.bumpT>0))R.hold=Math.max(R.hold,.5);R.bumpT=3;if(R.blaze<=0)R.light=Math.max(0,R.light-.25);R.chain=0;};
 return R;}
