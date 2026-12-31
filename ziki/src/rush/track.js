// The speed run. Every spark makes Ziki faster, for good. Behind comes the wave, and in each new land it is quicker than before.
// Between the lands is a gate with a sum: which side gives more? The track is made from the number of the world, so it can be learnt.
import {rng,clamp,lerp} from '../core/util.js';
import {createWorld} from './sim.js';
export const LANDS=[{mood:'morning',look:'isle'},{mood:'golden',look:'isle'},{mood:'lake',look:'lamp'},{mood:'blaze',look:'lamp'},{mood:'moon',look:'root'},{mood:'ember',look:'root'}];
export const HALF=5.2,LAND=150;
export const speedOf=l=>8.2+13.5*(1-Math.exp(-l/150));
// how fast the wave is in a land, world by world
export const waveOf=(land,world)=>[7,9.4,11.8,13.9,15.6,16.9][clamp(land,0,5)]*[.8,.9,.96,1.02,1.06,1.09,1.12,1.15,1.18][Math.min(world,8)];
export const headStart=best=>Math.min(40,Math.floor(best/60));
export function buildTrack(world=0){const r=rng(900+world*17),W=createWorld(),gates=[],posts=[];let z=6;const LEN=LANDS.length*LAND;W.drops=[];
 const put=s=>W.add(s),floor=(len,o={})=>{const s=put({hw:HALF,hh:.5,hd:len/2,x:0,y:-.5,z:z-len/2,kind:'road',...o});z-=len;return s;},spark=(x,y,Z)=>W.sparks.push({x,y,z:Z});
 const line=(x,z0,n,gap=1.7)=>{for(let i=0;i<n;i++)spark(x,.55,z0-i*gap);},LANE=[-3.4,0,3.4];
 for(let L=0;L<LANDS.length;L++){const v=waveOf(L,world)*1.12,end=-(L+1)*LAND;
  // the plate where a land begins, with its gate (none before the first)
  posts.push(z);floor(L?20:16,{land:L,cpad:true});
  if(L){const a=r.int(2,4)*5+L*2,m=r()<.5?1.3:1.2,g={z:z+7,L:{kind:'+',n:a},R:{kind:'x',n:m},done:false};if(r()<.5)[g.L,g.R]=[g.R,g.L];gates.push(g);for(const x of[-HALF,0,HALF])put({hw:.18,hh:1.9,hd:.35,x,y:1.9,z:g.z,kind:'post'});}
  let last=-1;while(z>end+24){const free=Math.max(7,v*.75);let k;do k=r.int(0,7);while(k===last||(L===0&&(k===5||k===6)));last=k;
   if(k===0){ // a hole across, sparks in an arc over it
    floor(free);const w=clamp(v*.36,3,world?6.4:4.6),x=r.pick(LANE);for(let i=0;i<5;i++)spark(x,.6+Math.sin((i+.5)/5*Math.PI)*1.5,z-w*(i+.5)/5);z-=w;floor(4);}
   else if(k===1){ // logs, one lane open
    const s=floor(free+5),o=r.int(0,2);for(let i=0;i<3;i++)if(i!==o)put({hw:1.65,hh:.45,hd:.45,x:LANE[i],y:.45,z:s.z-1,kind:'log'});for(let i=0;i<3;i++)spark(LANE[(o+1)%3],[.9,1.75,.9][i]+.4,s.z+1-i*2);line(LANE[o],s.z+4,3);}
   else if(k===2){const s=floor(free+6);put({hw:HALF,hh:.6,hd:.3,x:0,y:.57+.6,z:s.z-1,kind:'rail'});line(r.pick(LANE),s.z+2.4,4,1.6);}
   else if(k===3){ // walls to weave through
    const s=floor(free+12),q=r()<.5?-1:1;for(const[i,d]of[[0,3],[1,-4]]){put({hw:3,hh:1.3,hd:.5,x:q*(i?-1:1)*2.2,y:1.3,z:s.z+d,kind:'wall'});line(-q*(i?-1:1)*3.4,s.z+d+1.6,3);}}
   else if(k===4){const s=floor(free+7);put({hw:1.5,hh:.03,hd:2.6,x:r.pick(LANE),y:.03,z:s.z,kind:'strip',boost:true});line(W.solids[W.solids.length-1].x,s.z-3,3);}
   else if(k===5){ // stones over the void
    const n=3,g=clamp(v*.24,2,3.6);floor(5);for(let i=0;i<n;i++){z-=g;const x=r.pick(LANE)*.8;put({hw:1.9,hh:.4,hd:1.9,x,y:-.4,z:z-1.9,kind:'stone'});spark(x,.6,z-1.9);spark(x,1.6,z-3.8-g/2);z-=3.8;}z-=g;floor(5);}
   else if(k===6){const s=floor(free+8),b={x:0,y:5.4,z:s.z-1,len:4.75,r:.75,a:.85,v:.32+L*.02,p:r()};W.balls.push(b);line(0,s.z+2,4);}
   else{const s=floor(free+3),x=r.pick(LANE);put({hw:1.2,hh:.12,hd:1.2,x,y:.12,z:s.z,kind:'pad',pad:13,push:0,soft:true});for(let i=0;i<4;i++)spark(x,2.6+Math.sin((i+.5)/4*Math.PI)*1.2,s.z-2-i*v*.17);}
  }floor(z-end>0?z-end:4);}
 posts.push(z);floor(26,{end:true,cpad:true});W.index();return{W,gates,posts,length:-posts[posts.length-1],world};}
export const gateGives=(g,level)=>g.kind==='+'?g.n:Math.round(level*(g.n-1));
// ---- one run
export function createRun(world,best){const T=buildTrack(world),R={...T,level:headStart(best),wave:22,land:0,t:0,over:null,near:0,got:0,gateK:0,ev:[]};
 R.W.speed=speedOf(R.level);R.W.floor=-9;
 R.step=(B,dt)=>{if(R.over)return;R.t+=dt;const d=-B.z,land=clamp(Math.floor(d/LAND),0,LANDS.length-1);if(land>R.land){R.land=land;R.ev.push({k:'land',n:land});}
  // the wave waits a moment at the start, and it never falls so far back that it is forgotten
  const v=waveOf(Math.max(0,Math.min(5,Math.floor(-R.wave/LAND))),world);if(R.t>2.4)R.wave-=v*dt;const gap=R.wave-B.z;if(gap>26)R.wave=B.z+26;R.gap=R.wave-B.z;R.near=clamp(1-R.gap/16);
  for(const g of R.gates)if(!g.done&&B.z<g.z){g.done=true;const s=B.x<0?g.L:g.R,o=B.x<0?g.R:g.L,a=gateGives(s,R.level),b=gateGives(o,R.level);R.level+=a;R.ev.push({k:'gate',a,good:a>=b,s});}
  R.W.speed=speedOf(R.level);
  if(d>=T.length+4)R.over='end';else if(R.gap<=.6)R.over='wave';};
 R.spark=()=>{R.level++;R.got++;};return R;}
