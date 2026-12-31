// Obstacle courses. A course is a list of stages; each stage teaches or mixes one idea and ends on a plate with a light: from there Ziki starts again.
// `route` is the way through, plate by plate. The bot in bot.js follows it, and the medals are measured from its time.
import {rng} from '../core/util.js';
import {createWorld} from './sim.js';
export const COURSES=[
 {id:0,mood:'morning',look:'isle',seed:11,medal:[38,55],stages:[['steps',4,2.2,1.5,.35,1],['bars',3],['movers',3,1.9,.24],['steps',5,3.1,1.1,.5,1.6],['launch',2],['spin',1,1.15]]},
 {id:1,mood:'bedtime',look:'lamp',seed:23,medal:[60,85],stages:[['beam',3,.42],['fall',5,2.3],['swing',3],['bloom',3],['climb',9],['bars',5],['spin',2,1.35]]},
 {id:2,mood:'ember',look:'root',seed:37,medal:[95,130],stages:[['blink',6,2.3],['bloom',4],['swing',4],['fall',7,3],['movers',4,2.6,.34],['climb',12],['spin',3,1.6],['mix']]}];
export function buildCourse(id){const C=COURSES[id],r=rng(C.seed),W=createWorld(),route=[],cps=[];let x=0,y=0,z=0,first=true;W.drops=[];
 const put=s=>{W.add(s);if(s.drop)W.drops.push(s);return s;};
 // a plate after a gap; the cursor moves to its far edge
 const plate=(hw,hd,gap=0,dy=0,dx=0,o={})=>{x+=dx;y+=dy;z-=gap+hd;const hh=o.hh||.45,s=put({hw,hh,hd,x,y:y-hh,z,...o});if(s.move){s.x0=s.x;s.y0=s.y;s.z0=s.z;s.mz=Math.abs(s.move.z||0);}z-=hd;if(!o.skip)route.push(s);return s;};
 const disc=(R,gap,dy=0,dx=0,o={})=>{x+=dx;y+=dy;z-=gap+R;const s=put({r:R,hh:.45,x,y:y-.45,z,...o});z-=R;route.push(s);return s;};
 const spark=(X,Y,Z)=>W.sparks.push({x:X,y:Y,z:Z});
 const cp=(gap=2)=>{const s=plate(2.3,1.9,gap,0,0,{cp:cps.length,kind:'cp'});cps.push(s);return s;};
 const wig=k=>(r()-.5)*2*k;
 const SEG={
  steps(n,gap,w,dy,side){for(let i=0;i<n;i++){plate(w,w*.95,gap,i%3===2?-dy*.4:dy,(i%2?-1:1)*side*(.6+r()*.5));spark(x,y+.5,z+w*.95);}},
  // under the rail on the belly, over the log
  bars(n){const L=5.4;for(let i=0;i<n;i++){const s=plate(2.1,L/2,i?1.8:2.2,0,wig(.5),{kind:'deck'});const low=i%2===0||n>3&&r()<.4;if(low){put({hw:2.1,hh:.5,hd:.3,x,y:y+.58+.5,z:s.z,kind:'rail'});s.act='slide';spark(x,y+.3,s.z);}else{put({hw:2.1,hh:.42,hd:.36,x,y:y+.42,z:s.z,kind:'log'});s.act='hop';spark(x,y+1.7,s.z);}s.at=s.z;}},
  movers(n,gap,v){for(let i=0;i<n;i++){const s=plate(1.35,1.35,gap+(i?0:.2),i%2?.35:0,0,{kind:'move',move:i%3===2?{y:1.1,v:v*.9,p:i*.3}:{x:2.3,v,p:i*.31}});spark(x,y+(i%3===2?1.6:.6),s.z);}},
  spin(n,v){for(let i=0;i<n;i++){const s=disc(4.3,2.2,i?.4:0,0,{kind:'disc'});W.arms.push({x,y:y+.42,z:s.z,len:4.15,w:.2,h:.24,v:(i%2?-1:1)*v,p:i*1.1,both:i>0||n>1});s.act='arm';for(let k=0;k<5;k++)spark(x+Math.cos(k*1.257)*2.6,y+.5,s.z+Math.sin(k*1.257)*2.6);}},
  beam(n,w){for(let i=0;i<n;i++){plate(w,3.2,1.9,.3,wig(1.1),{kind:'beam'});for(let k=-1;k<2;k++)spark(x,y+.5,z+3.2+k*1.8);}},
  fall(n,gap){for(let i=0;i<n;i++){plate(1.05,1.05,gap,i%2?.3:.1,(i%2?-1:1)*(.7+r()*.6),{drop:true,kind:'crumb'});if(i%2)spark(x,y+.6,z+1.05);}},
  swing(n){const L=n*4.4+1;const s=plate(1.05,L/2,2,0,0,{kind:'deck'});s.act='run';s.balls=[];for(let i=0;i<n;i++){const b={x,y:y+5.7,z:z+L-2.9-i*4.4,len:5.05,r:.62,a:1.0,v:.34,p:i*.27};W.balls.push(b);s.balls.push(b);spark(x,y+.5,b.z+2.1);}},
  launch(n){for(let i=0;i<n;i++){const s=plate(1.3,1.3,2.1,0,wig(.6),{pad:16.4,push:9.4,kind:'pad'});spark(x,y+3.4,s.z-3.4);spark(x,y+5,s.z-6);plate(1.9,1.7,6.8,2.6,0);}},
  bloom(n){for(let i=0;i<n;i++){plate(1.5,1.5,i?1.9:2,i?.2:0,0);const f={x:x+wig(.8),y:y+3.5,z:z-5.2};W.blooms.push(f);route[route.length-1].bloom=f;spark(f.x,f.y+1.3,f.z-1.2);plate(1.8,1.6,10.4,.6,0);}},
  // round and round a tall trunk
  climb(n){plate(1.6,1.6,2,0,0);const cx=x,cz=z-5.2,R=4.6;put({r:2.1,hh:12,x:cx,y:y+4,z:cz,kind:'trunk'});const st=(Math.PI*3)/n;let a=Math.PI/2,Y=y;for(let i=0;i<n;i++){a+=st;Y+=i?1.02:.7;const s=put({hw:1.05,hh:.3,hd:1.05,x:cx+Math.cos(a)*R,y:Y-.3,z:cz+Math.sin(a)*R,kind:'shelf',cx,cz});route.push(s);if(i%2)spark(s.x,Y+.5,s.z);}
   x=cx;y=Y;z=cz-R-1.05;plate(2.2,1.6,1.8,.5,0,{kind:'deck'});},
  blink(n,gap){for(let i=0;i<n;i++){plate(1.4,1.4,gap,.15,(i%2?-1:1)*.7,{beat:i%2,every:2.6,kind:'blink'});if(i%2)spark(x,y+.6,z+1.4);}},
  mix(){SEG.bars(3);SEG.fall(3,2.4);SEG.launch(1);SEG.bloom(1);SEG.swing(3);}};
 plate(2.6,2.6,0,0,0,{cp:0,kind:'cp'});z=-2.6;W.solids[0].z=0;cps.push(W.solids[0]);first=false;
 C.stages.forEach(([k,...a],i)=>{SEG[k](...a);const s=cp(2);if(i===C.stages.length-1){s.end=true;s.kind='end';s.hw=3.2;}});
 W.index();return{W,route,cps,C,length:-z};}
