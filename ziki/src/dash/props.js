// What lies in the way, what is picked up, what Ziki rides on, and the two doors at the fork.
// Movers are a function of the distance that is left, never of a clock. Everything is written anew each frame into a few pools
// (props/kit.js Dyn), only for what is near: so things can rise, swing, fall, roll and break without anything being built again.
// props/: kit (shapes, the language of colours), dangers (six worlds), glow (signs, light, fire), items, gates, rides.
import * as THREE from 'three';
import {mat} from '../gfx/shade.js';
import {clamp,smooth} from '../core/util.js';
import {LANE,HALF,laneX,bit,fwd,right,heightAt} from './path.js';
import {C,build,Dyn,mul,JUMP,SLIDE,DODGE} from './props/kit.js';
import * as D from './props/dangers.js';
import * as L from './props/glow.js';
import {ITEMS,GLOWS} from './props/items.js';
import {RELICS,LIGHTS,RING} from './props/relics.js';
import {FRAME,sign,SIGN,doorGeo,doorMat,R0} from './props/gates.js';
import {ghostGeo,ghostMat,HUE} from './props/ghosts.js';
import {createRides} from './props/rides.js';
const {sin,cos,PI,min,max,abs}=Math,fract=x=>x-Math.floor(x),FULLW=3.45,ONE=1.1,GS=1.28;
const FIRE=[[2.0,.2,.02],[2.1,.24,.02],[.7,.25,2.2],[2.1,.4,.3],[.25,.8,2.2],[2.1,.2,.75]],KJ=[JUMP[0],JUMP[1]*.8,JUMP[2]*.8],KD=[1.5,.12,1.05];
const MADE={lowA:w=>G=>D.LOW[w](G,FULLW),low1:w=>G=>D.LOW[w](G,ONE),highA:w=>G=>D.HIGH[w](G,FULLW),high1:w=>G=>D.HIGH[w](G,ONE-.14),swingF:w=>D.SWINGF(w),swingH:w=>D.SWINGH[w],fullA:w=>D.FULL[w][0],fullB:w=>D.FULL[w][1],air:w=>D.AIR[w],roll:w=>D.ROLL[w],
 fallL:w=>G=>D.FALL[w](G,6.1),fallS:w=>G=>D.FALL[w](G,3.75),plinth:w=>D.PLINTH(w),stomp:w=>D.STOMPER(w),vent:w=>D.VENT(w),edge:()=>D.EDGE,edgeL:()=>D.EDGEL,stone:()=>D.STONE,wall:()=>D.WALL,shard:()=>D.SHARD,gate:w=>FRAME[w],sign:w=>sign[w],hoop:w=>RING[w],item:w=>ITEMS[w],relic:w=>RELICS[w]};
const CAP={stomp:3,edge:24,edgeL:24,stone:48,wall:64,shard:110,gate:2,sign:2,hoop:8,item:4,relic:2,vent:10,roll:8,lowA:6,highA:6,swingF:3,swingH:3,fallL:4,fallS:6,fullA:16,fullB:16,air:24},TINT={edge:1,stone:1,wall:1,shard:1},CAST={stomp:1,lowA:1,low1:1,highA:1,high1:1,swingH:1,fullA:1,fullB:1,roll:1,fallL:1,fallS:1,air:1};
const STAY={stomp:1,hoop:1,edge:1,edgeL:1,stone:1,wall:1,shard:1,lowA:1,low1:1,item:1,relic:1,vent:1},STONY={edge:1,stone:1,wall:1},SMOOTH={item:1,hoop:1,relic:1,shard:1,edgeL:1,vent:1};
// each kind only when its world needs it: which shapes a world gets ready ahead of time, one a frame
const NEED=['lowA','highA','fullA','fullB','low1','high1','swingF','swingH','roll','fallL','fallS','stomp','plinth','vent','air','edge','edgeL','stone','wall','shard','relic'];

export function createProps(ctx,env){const {root,scene}=env,low=env.quality==='low',high=env.quality==='high',FAR=low?118:high?190:155;
 const hew=low?{HEWN:1,LITE:1}:{HEWN:1,DUO:env.quality==='mid'},M1=mat({shade:1,TRUE:1}),MS=mat({TRUE:1,NEAR:1}),MR=mat({shade:1,TRUE:1,ROCK:1,...hew}),N1=mat({shade:1,TRUE:1,NEAR:1}),NR=mat({shade:1,TRUE:1,ROCK:1,NEAR:1,...hew}),mats=[M1,MS,MR,N1,NR]; // N: melts away between Ziki and the eye
 const special=(n,g,m,o)=>{mats.push(m);const d=new Dyn(root,g,m,{receive:false,...o});return d;};
 const signs=special('sign',L.signGeo(),L.signMat(),{cap:72,extra:2,order:2}),puffs=special('puff',L.puffGeo(),L.puffMat(),{cap:low?120:260,extra:2,order:8}),flames=special('flame',L.flameGeo(),L.flameMat(),{cap:low?12:40,extra:2,order:6}),doors=special('door',doorGeo(),doorMat(),{cap:2,extra:1,order:1});
 const sky=new THREE.Group();scene.add(sky);const air=new Dyn(sky,puffs.m.geometry.clone(),puffs.m.material,{cap:low?16:32,extra:2,order:9,receive:false}); // light on the ride: it stands in the scene, not on the way
 const pools=new Map(),plist=[],fixed=[signs,puffs,flames,doors,air],queue=[],known=new Set();let warm=5,T=0,V=null,R=null;
 const ONE={edge:1,edgeL:1,stone:1,wall:1,shard:1},KEYS={},get=(n,w)=>{const q1=KEYS[n]||(KEYS[n]={}),k=q1[w]||(q1[w]=ONE[n]?n:n+w);let p=pools.get(k);if(!p){const far=n==='gate'||n==='sign'||n==='swingF';p=new Dyn(root,build(MADE[n](w)),far?MS:STAY[n]?(STONY[n]||w===0||w===3)&&!SMOOTH[n]?MR:M1:w===0||w===3?NR:N1,{cap:CAP[n]||12,tint:!!TINT[n]});p.casts=!low&&!!CAST[n];pools.set(k,p);plist.push(p);}return p;};
 const know=w=>{if(known.has(w))return;known.add(w);queue.push(['hoop',w]);for(const n of NEED)queue.push([n,w]);};
 for(const k in ITEMS)queue.push(['item',k]);
 const rides=createRides(ctx,env);
 // ---- the other time: what is only there is a drawing of light here
 const gm=ghostMat(),GK={lowA:4,highA:4,deck:60,hole:60},ghosts={};mats.push(gm);for(const k of['low','lowA','high','highA','full','roll','fire','deck','hole']){const d=ghosts[k]=new Dyn(root,ghostGeo(k),gm,{cap:GK[k]||10,extra:1,order:7,receive:false});d.m.layers.set(1);fixed.push(d);}
 let here=1; // how much of the danger is there while the front passes over it
 const gh=(k,b,x,y,z,a,c,sx=1,sy=1,sz=1)=>{const p=ghosts[k],i=p.add(b,x,y,z,0,0,0,sx,sy,sz);p.set(0,i,c[0],c[1],c[2],Math.floor(clamp(a)*100)+.5);};
 function ghost(o,S,rem,a){const s=o.d-S.d0,ls=laneSet[o.lanes],all=o.lanes===7,k=o.kind,c=HUE[o.phase===2?1:0],b=base(S,s),fl=S.kind==='flight';a*=smooth((96-rem)/30)*clamp((rem+4)/4);if(a<.03)return;const e=1+.10*sin(T*3.1+o.d);a*=.92*e;
  if(k==='gap'){if(fl)return;const n=max(1,Math.round(o.len/1.5));for(const l of ls)gh('hole',b,laneX(l),0,0,a,c,1,1,o.len);return void n;}
  if(k==='low'){if(all)gh('lowA',b,0,0,0,a,c);else for(const l of ls)gh('low',b,laneX(l),0,0,a,c);}
  else if(k==='high'||k==='swing'){const y=fl?1.7:0;if(all||k==='swing')gh('highA',b,0,y,0,a,c);else for(const l of ls)gh('high',b,laneX(l),y,0,a,c);}
  else{const q=k==='roller'?'roll':k==='fire'?'fire':'full';for(const l of ls)gh(q,b,laneX(l),fl?-.7:0,0,a,c);}}
 // a bridge that stands in the other time only: seen over the hole as joints of light
 function bridge(o,S,rem,a){const c=HUE[o.phase===1?1:0],n=max(2,Math.round(o.len/1.6)),l1=o.len/n;a*=smooth((110-rem)/30)*clamp((rem+6)/4);if(a<.03)return;const b=base(S,o.d-S.d0);for(const l of laneSet[o.lanes])for(let j=0;j<n;j++){const w=.75+.25*sin(T*5-j*.8);gh('deck',b,laneX(l),.02,((j+.5)/n-.5)*o.len,a*w,c,1,1,l1);}}
 // ---- frames: the matrix of a place on the way
 const B=new THREE.Matrix4(),pos=new THREE.Vector3(),q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),one=new THREE.Vector3(1,1,1);
 const base=(S,s,pitch=true)=>{const f=fwd(S.h),y=heightAt(S,S.d0+s),p=pitch?Math.atan2(heightAt(S,S.d0+s+.8)-heightAt(S,S.d0+s-.8),1.6):0;pos.set(S.ox+f[0]*s,y,S.oz+f[1]*s);e.set(p,-S.h*PI/2,0);return B.compose(pos,q.setFromEuler(e),one);};
 const mark=(k,x,z,W,len,s,c,ph=0,y=.075)=>{if(s<=.01)return;const i=signs.add(B,x,y,z,0,0,0,W,1,len);signs.set(0,i,k,s,ph,len);signs.set(1,i,c[0],c[1],c[2],W);};
 const puff=(m,x,y,z,sx,k,a,turn,c,sy=sx,p=puffs)=>{if(a<=.01)return;const i=p.add(m,x,y,z,0,0,0,sx,sy,1);p.set(0,i,k,a,turn,0);p.set(1,i,c[0],c[1],c[2],0);};
 const ID=new THREE.Matrix4(),DUST=[C('#d8c89a'),C('#b08070'),C('#a8a0f0'),C('#ffffff'),C('#c0d0d8'),C('#c8a8d8')];
 // ---- pieces that fly
 const bits=[];const breakUp=(o,S,hard)=>{if(o.broke||o.paw||o.phase&&(o.phase===2)!==!!R.then||o.kind==='gap'||o.kind==='wall')return;o.broke=T||.001;const w=S.world,pal=D.BITS[w],f=fwd(S.h),r=right(S.h),n=hard?low?14:30:low?7:13,s=o.d-S.d0,y0=heightAt(S,o.d),v=R.v*(hard?1.15:.7),ls=[0,1,2].filter(l=>o.lanes&bit(l)),hi=o.kind==='high'||o.kind==='swing';
  for(let i=0;i<n&&bits.length<110;i++){const a=i*2.39996,h=fract(i*.618+.3),l=ls[i%ls.length],x=laneX(l)+cos(a)*.8,y=hi?1.3+h*1.9:.2+h*(o.kind==='low'?.8:2.8),near=clamp(1-abs(x-R.x)/3.2),fw=v*(.55+.75*h)*(.35+near),sd=(x-R.x)*1.6+cos(a*3)*4,up=3+h*6*(.4+near);
   const lit=hard&&i%6===0,Z=hard?1:.6;bits.push({x:S.ox+f[0]*s+r[0]*x,y:y0+y,z:S.oz+f[1]*s+r[1]*x,vx:f[0]*fw*Z+r[0]*(hard?sd:(sin(a*7)<0?-1:1)*(4+5*h)),vy:up*Z,vz:f[1]*fw*Z+r[1]*(hard?sd:(sin(a*7)<0?-1:1)*(4+5*h)),f:y0,s:(.16+.3*fract(i*.37))*(lit?.7:1)*(hard?1:.55),a,w:4+9*h,t:hard?0:1.05,c:pal[i%pal.length],lit});}
  const m=base(S,s).clone();shock.push({m,t:0,x:R.x,y:hi?1.9:1.1,w,hard});};
 const shock=[],pops=[];
 const lanesOf=o=>[0,1,2].filter(l=>o.lanes&bit(l)),laneSet=[...Array(8)].map((_,n)=>lanesOf({lanes:n}));

 function danger(o,S,rem){const s=o.d-S.d0,w=S.world,ls=laneSet[o.lanes],all=o.lanes===7,fl=S.kind==='flight',cart=S.kind==='cart',B0=base(S,s),show=smooth((FAR-rem)/26)*here,near=smooth((82-rem)/30)*clamp((rem+1.5)/1.5)*here*here,k=o.kind;
  if(k==='gap')return gap(o,S,rem,ls,near,cart,fl);
  if(k==='low'){const rise=w===1||w===2?1-Math.pow(1-clamp((44-rem)/15),3)*(1)+.14*sin(clamp((44-rem)/15)*PI):1,y=-(1-rise)*1.05;if(all)get('lowA',w).add(B0,0,y,0,0,0,0,1,show,1);else for(const l of ls)get('low1',w).add(B0,laneX(l),y,0,0,0,0,1,show,1);if(rise<1&&rise>0)for(let i=0;i<4;i++)puff(B0,(i-1.5)*1.9,.3,.5,1.5*rise+.4,1,(1-rise)*.8,i,DUST[w]);
   if(S.kind!=='chute'&&!cart)for(const l of ls)mark(0,laneX(l),3.0,2.1,5,near,KJ);return;}
  if(k==='high'){const up=fl?1.7:0;if(all)get('highA',w).add(B0,0,up,0,0,0,0,1,show,1);else for(const l of ls)get('high1',w).add(B0,laneX(l),up,0,0,0,0,1,show,1);if(S.kind!=='chute'&&!cart)mark(1,all?0:laneX(ls[0]),.9,all?7.1:2.1,1.3,near,SLIDE);return;}
  if(k==='swing'){get('swingF',w).add(B0,0,0,0,0,0,0,1,show,1);const a=clamp(1.15*sin(rem*.17),-1.15,1.15);get('swingH',w).add(B0,0,D.SWH,0,a,0,0,1,show,1);mark(1,0,.9,7.1,1.3,near,SLIDE);mark(3,0,-5.3*sin(a),7,2.2,near*.75,[1.2,.25,.15]);return;}
  if(o.paw)return pawMark(o,S,rem,ls,near);
  if(o.target===3){const on=R.wall?.o===o&&R.wall.ready,b=on?.5+.5*sin(T*7):.35;get('stomp',w).add(B0,0,0,0,0,0,0,1,show,1);for(const l of ls)mark(0,laneX(l),6.6,2.2,11,near*(on?1:.75),KJ);puff(B0,0,1.62,.2,6.6,0,(.10+.22*b)*show,0,JUMP);for(const l of ls)puff(B0,laneX(l),3.5,.3,3.4,0,(.14+.22*b)*show,0,JUMP);
   for(let i=0;i<(low?3:9);i++){const t=fract(T*.9+i*.37);puff(B0,-3+6*fract(i*.618),3.4+t*3.2,.3,.3*(1-t)+.05,2,2.2*(1-t)*show,T+i,JUMP);}return;}
  if(k==='full'){for(const l of ls){if(fl){const v=fract(o.v*.0137+l*.41),bob=sin(T*1.4+v*20)*.12;get('air',w).add(B0,laneX(l),.95+(v-.5)*.35+bob,0,0,sin(T*.7+v*9)*.12,sin(T*.9+v*7)*.06,show);puff(B0,laneX(l),1,-.5,5.2,0,.22*near,0,DODGE);}
    else{const n=(o.v+l)%2?'fullB':'fullA';get(n,w).add(B0,laneX(l),S.kind==='chute'?-.1:0,0,0,0,0,1,show,1);if(S.kind==='chute'){for(let i=0;i<3;i++)puff(B0,laneX(l)+(i-1)*.8,.18,.75,1.1+.2*sin(T*9+i),1,.75*near,T*2+i,rides.WAT[w][3]>.9?[1.8,.8,.2]:[.95,1,1]);}else if(!cart)mark(2,laneX(l),5.1,2.15,8.6,near,KD);}}return;}
  if(k==='roller'){const room=min(9,S.len-2-s),ex=max(room*min(rem/24,1),-8),p=s+ex;base(S,p);for(const l of ls){const x=laneX(l),rot=-(ex)/1.12+l*1.3,idle=rem>24?sin(T*22)*.03:0;get('roll',w).add(B,x+idle,1.12*show,0,rot,0,0,show);if(rem<24&&rem>-7)for(let i=0;i<3;i++){const t=fract(-ex*.22+i/3);puff(B,x+(i-1)*.6,.25+t*.5,-.6-t*2.2,.7+t*1.3,1,(1-t)*.55,i+l,DUST[w]);}}base(S,s);for(const l of ls)mark(5,laneX(l),4.4,2.2,10,near,KD);return;}
  if(k==='fall'){const t=clamp((47-rem)/31),a=rem>47?sin(T*11)*.012*near:Math.pow(t,2.7)*1.47-(rem<16?.05*abs(sin((16-rem)*.6))*Math.exp(-(16-rem)*.22):0),after=(16-rem)/11,py=.5+.62*sin(min(a,1.57));
   const parts=ls.length===1?[[ls[0]===2?1:-1,ls[0]===1?6:3.75]]:o.lanes===5?[[-1,3.75],[1,3.75]]:o.lanes===3?[[-1,6]]:[[1,6]];for(const[side,L1]of parts){const x=side*4.75;get('plinth',w).add(B0,x,0,0,0,0,0,1,show,1);get(L1>5?'fallL':'fallS',w).add(B0,x,py,0,0,side>0?PI:0,-a,1,show,1);
    if(after>0&&after<1.4)for(let i=0;i<(L1>5?9:5);i++){const u=(i+.5)/(L1>5?9:5),z=(i%2?1:-1);puff(B0,x-side*(1.4+u*(L1-.6)),.25+after*1.1*(.5+fract(i*.61)),z*(1+after*2.4),1.3+after*2.2,1,.85*(1-after/1.4),i*1.3,DUST[w]);}}
   for(const l of ls){mark(3,laneX(l),0,2.3,3,smooth((85-rem)/22)*(rem<16?.45:1),KD);mark(2,laneX(l),5.6,2.15,7.6,near,KD);}return;}
  if(k==='fire'){const h=smooth((54-rem)/20),c=FIRE[w];for(const l of ls){const x=laneX(l);get('vent',w).add(B0,x,0,0,0,0,0,1,show,1);mark(4,x,.2,4.2,4.2,near*(1.05-h*.35),c);mark(2,x,5.4,2.15,7.8,near,KD);const n=low?1:3;if(h>.02)for(let i=0;i<n;i++){const j=flames.add(B0,x+(i?(i-1.5)*.7:0),.2,i?.3:0,0,0,0,i?1.7:2.9,(i?2.9:4.6)*(.94+.06*sin(T*17+i+l)),1);flames.set(0,j,h,l*3.1+i*1.7+w,0,0);flames.set(1,j,c[0],c[1],c[2],0);}puff(B0,x,1.2,-.4,5.5*h+1,0,.2*near,0,c);if(!low&&h>.3)for(let i=0;i<4;i++){const t=fract(T*(.9+.2*i)+i*.29+l*.4);puff(B0,x+sin(i*4+T*3)*.5,1+t*4.2,.2,.16*(1-t)+.05,0,3*(1-t),0,[2.2,1.2,.3]);}}}}
 // where a paw of the guardian will come down (beasts/guardian.js brings the paw): its shadow, a lane that fills with bars, and sparks that rise from the cracks
 function pawMark(o,S,rem,ls,near){const hot=smooth((R.v*1.1-rem)/(R.v*.6)),c=[KD[0]*(1+.5*hot),KD[1],KD[2]];for(const l of ls){const x=laneX(l);mark(3,x,0,2.5,5,near*(rem<R.v*.3?.55:1),KD);mark(2,x,2.4+(low?6:8),2.2,low?12:16,near*1.5,c);for(const e of[-1,1])puff(B,x+e*1.05,1.5,-.4,.5,3,.5*near*(.6+.4*sin(T*13)),0,KD,3.2);for(let i=0;i<(low?2:5);i++){const t=fract(T*1.1+i*.618+l*.3);puff(B,x+cos(i*2.4)*.9,t*2.1,sin(i*2.4)*1.4,.26*(1-t)+.05,2,2.2*(1-t)*near,T+i,KD);}}}
 function gap(o,S,rem,ls,near,cart,fl){if(fl)return;if(o.phase)bridge(o,S,rem,here);if(here<.5)return;base(S,o.d-S.d0);const n=o.len/2,pal=V?.worlds.theme(S.world).palette,st=o.pc||(o.pc=mul(C(pal?.side||'#777777'),S.world===0||S.world===3?.42:1)),tp=o.pt||(o.pt=C(pal?.top||'#999999')),gl=o.pg||(o.pg=mul(C(pal?.glow||'#ffd23f'),1.2)),all=o.lanes===7,sg=S.world===1?[2.2,.6,.08]:gl;
  for(const l of ls){const x=laneX(l);for(const side of[1,-1]){const ry=side>0?0:PI;get('edgeL',0).add(B,x,0,side*(n+.16),0,ry);if(!cart){const i=get('edge',0).add(B,x,0,side*n,0,ry);get('edge',0).colour(i,tp);}}
   if(cart){for(const side of[1,-1])puff(B,x,.15,side*n,1.5,0,.5*near,0,JUMP);continue;}
   if(!low||rem<60){let i=get('wall',0).add(B,x,0,-n);get('wall',0).colour(i,st);for(const e1 of[-1,1]){const nb=l+e1;if(nb>=0&&nb<=2&&o.lanes&bit(nb))continue;if(nb>=0&&nb<=2&&S.obs.some(p=>p!==o&&p.kind==='gap'&&abs(p.d-o.d)<1&&p.lanes&bit(nb)))continue;const m=Math.round(o.len/2.3);for(let j=0;j<m;j++){i=get('wall',0).add(B,x+e1*1.2,0,((j+.5)/m-.5)*o.len,0,-e1*PI/2,0,o.len/m/2.3,1,1);get('wall',0).colour(i,st);}}}
   mark(6,x,-n*.1,2.34,o.len+2.4,S.world===0||S.world===3?.28:.8,sg,0,-4.4);
   for(let j=0;j<(low?3:5);j++){const h=fract(j*.618+l*.37+o.v*.0001),t=clamp((26-rem)/22-h*.3),z=(j%2?1:-1)*(n-.12-.25*h),i=get('stone',0).add(B,x+(h-.5)*1.9,-.02-7*t*t,z-(j%2?1:-1)*t*.8,t*7,h*6,t*5,.8+.5*h);get('stone',0).colour(i,tp);}
   mark(0,x,n+2.75,2.1,5,near,KJ);if(near>.01){const i=signs.add(B,x,.45,n+.1,PI/2,0,0,2.24,1,.8);signs.set(0,i,8,near,0,1);signs.set(1,i,JUMP[0],JUMP[1],JUMP[2],2.24);}}
  if(!cart&&rem<30&&!low)puff(B,0,-2,0,9,0,.16*near,0,sg,5);}

 // ---- the two doors
 let turnK=0;function gate(S,rem){const s=S.len,near=smooth((95-rem)/25);turnK=S.took?min(1,turnK+dt0*4):0;base(S,s,false);for(const sd of[-1,1]){const w=S.ways[sd<0?0:1],pick=S.took===sd,off=S.took&&!pick,sw=pick?smooth(turnK):0,a=PI*(.17+.33*sw),x=sd*(6.7+2.1*sw),zz=-4.2*(1-sw),sc=GS*(off?1-.0*turnK:1),bob=sin(T*1.6+sd)*.14,hot=S.took?0:R.lane!==1&&(R.lane-1)===sd||R.call===sd?1:0;
   get('gate',w).add(B,x,0,zz,0,-sd*a,0,sc);const i=doors.add(B,x,0,zz,0,-sd*a,0,sc);doors.set(0,i,w,sd*3.3+5,.12+.35*hot+.12*sin(T*3),0);get('sign',w).add(B,x,15.0+bob,zz,0,-sd*(.35+.12*sin(T*.8+sd)),0,1.25+.1*hot);
   puff(B,x,15,zz-.8,9,0,.5+.2*hot,0,SIGN[w]);puff(B,x,6,zz-1.6,24,0,.2,0,SIGN[w]);puff(B,x,22,zz-1,2.6,3,.35,0,SIGN[w],30);for(let j=0;j<(low?3:8);j++){const t=fract(T*.35+j*.618),h=fract(j*.37);puff(B,x-sd*t*5+sin(j*3+T)*1.2,1+h*8,zz+.5+t*3,.22*sin(t*PI)+.02,2,2.2*sin(t*PI),T+j,SIGN[w]);}
   if(!S.took){mark(7,sd*2.0,6.5,3.4,3.2,near,SIGN[w],sd,.09);mark(7,sd*2.0,12.5,3.4,3.2,near*.8,SIGN[w],sd,.09);}else if(pick)for(let j=0;j<6;j++)puff(B,x,5.4,0,10,2,.5*(1-turnK),j,SIGN[w]);}}
 let dt0=0;
 function item(c,S,rem){const in1=!c.phase||c.got?1:V.wave?V.wave.there(c.phase,abs(rem)):1;if(in1<.05){base(S,c.d-S.d0,false);const l=HUE[c.phase===2?1:0],y=c.y+.25;puff(B,c.x,y,-.35,3.4,0,.20+.06*sin(T*4),0,l);puff(B,c.x,y,-.4,3.6,2,.4+.2*sin(T*3),T*.5,l);return;}const s=c.d-S.d0;base(S,s,false);const g=c.got?clamp((R.t-c.got)/.34):0;if(g>=1)return;const y=c.y+.25+sin(T*2.6+c.d)*.12,k=(1.4+.7*g)*(1-g*g)*in1,x=c.got?c.x+(R.x-c.x)*g:c.x;if(c.got)base(S,min(R.d-S.d0,S.len),false);
  get('item',c.kind).add(B,x,y+g*1.4,0,.05*sin(T*2),sin(T*1.9)*.75+g*9,0,k);get('item','ring').add(B,x,y+g*1.4,0,.35*sin(T*1.3),T*1.7+g*6,0,k*1.12);const l=GLOWS[c.kind];puff(B,x,y,-.35,5+g*4,0,.42*(1-g)+.08*sin(T*4),0,l);puff(B,x,y,-.45,4.6,2,.4*(1-g),T*.5,l);puff(B,x,3.6,-.4,1.1,3,.5*(1-g),0,l,7);for(let i=0;i<(low?3:6);i++){const a=T*2.2+i*TAU6;puff(B,x+cos(a)*1.5,y+sin(a*1.7+i)*.9,sin(a)*1.4,.2,2,1.8*(1-g),T+i,[2,1.8,1.1]);}}
 const TAU6=PI/3;
 // a ring of a flight: it turns, burns brighter as Ziki comes, and bursts open when it is flown through. The next ones wait darker behind it
 function hoop(c,S,rem){const w=S.world,l=LIGHTS[w],g=c.got?clamp((R.t-c.got)/.4):0;if(g>=1||rem<-1&&!c.got)return;base(S,c.got?min(R.d-S.d0+1.2*(1-g),S.len):c.d-S.d0,false);const near=smooth((70-rem)/50),k=c.got?1+1.5*g:1+.04*sin(T*6+c.d);
  get('hoop',w).add(B,c.x,c.y,0,0,0,T*1.3+c.d,k*smooth((FAR-rem)/20)*(1-g*g));puff(B,c.x,c.y,-.2,4.6*k,0,(.16+.2*near)*(1-g),0,l);puff(B,c.x,c.y,-.25,3.8*k,2,(.25+.5*near)*(1-g),T+c.d,[2,1.6,.8]);}
 // the lip of the great drop: a wall of spray, and light in the depth
 function brink(h,S,rem){const s=h.s,l=LIGHTS[S.world],n=low?5:10;base(S,s,false);const near=smooth((90-rem)/40);if(near<=0)return;for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,t=fract(T*1.4+i*.37);puff(B,u*3.4,.2+t*1.3,-.4-t*1.2,1.3+t*1.8,1,.5*(1-t)*near,i+T,rides.WAT[S.world][3]>.9?[1.7,.7,.2]:[.95,1,1]);}
  for(const e of[-1,1]){puff(B,e*4.4,3.4,-.2,1.2,3,.9*near,0,l,9);puff(B,e*4.4,2.4+.3*sin(T*5+e),-.1,2.4,2,1.1*near,T*e,[2,1.7,.9]);}base(S,min(S.len,s+h.l+3),false);for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,t=fract(T*.9+i*.53);puff(B,u*4,.3+t*2.6,(i%3-1)*2,2.2+t*3,1,.42*(1-t)*near,i*2+T*.5,[.95,1,1]);}puff(B,0,1,0,13,0,.22*near,0,l,7);}
 // a relic: it hangs in a tall shaft of light that is seen from the far end of the straight; when it is taken it flies up and round, and into Ziki
 function relic(c,S,rem){if(!c.got&&rem<-1)return;const w=c.w,in1=!c.phase||c.got?1:V.wave?V.wave.there(c.phase,abs(rem)):1,l=in1<.5?HUE[1]:LIGHTS[w],g=c.got?clamp((R.t-c.got)/.75):0;if(g>=1)return;const s=c.d-S.d0,seen=smooth((225-rem)/50),f=1-g;base(S,c.got?min(R.d-S.d0,S.len):s,false);
  const x=c.got?c.x+(R.x-c.x)*smooth(g*2):c.x,y=c.got?R.y+.9+1.9*sin(min(1,g*1.25)*PI)*(1-g*.4):c.y+.45+sin(T*2.1)*.14,k=1.2*in1*(c.got?(1+.5*sin(g*PI))*Math.pow(f,.6):1);
  get('relic',w).add(B,x,y,c.got?-1.4*sin(g*PI):0,.08*sin(T*1.7),sin(T*1.5)*.9+g*14,.06*sin(T*2.3),k);
  puff(B,x,y,-.6,6,0,.24*f*f*seen,0,l);puff(B,x,y,-.7,6.4+.4*sin(T*5),2,.5*f*seen,T*.35,l);puff(B,x,y,-.72,4.4,2,.45*f*seen,-T*.6,[2,1.7,1]);
  if(!c.got){puff(B,x,22,-.5,5+.3*sin(T*7),3,.6*seen,0,l,50);puff(B,x,22,-.52,1.5,3,.8*seen,0,[2,1.9,1.5],50);if(rem<90)mark(7,x,0,3.2,3.2,seen*.9,l,0,.09);for(let i=0;i<(low?4:9);i++){const t=fract(T*.3+i*.618),a=i*2.4+T*1.2;puff(B,x+cos(a)*(1.5-t*.6),t*7,sin(a)*(1.5-t*.6),.26*sin(t*PI)+.02,2,2*sin(t*PI)*seen,T+i,l);}}}
 return{prefab:()=>null,warm:()=>rides.warm(),
  // the view tells of each danger once, when its stretch is made; here it only makes sure that the shapes will be ready
  build(o,S){know(S.world);return null;},
  ride(kind,o){V=o.view;return rides.ride(kind,o);},
  event(e,r,v){R=r;V=v;if(e.k==='hunt'&&e.cleared)for(const o of e.cleared){const S=r.P.at(o.d);if(S&&!o.phase|(o.phase===2)===!!r.then)breakUp(o,S,false);} /* what stood where it strikes crumbles as it comes */
   if(e.o&&e.o.kind&&e.o.kind!=='wall'&&(e.k==='smash'||e.k==='slip'||e.k==='shield')){const S=r.P.at(e.o.d);if(S)breakUp(e.o,S,e.k==='smash');}
   if(e.k==='shield')pops.push({t:0,k:0});},
  update(dt,t,r,v,built){R=r;V=v;T=t;dt0=dt;for(let i=0;i<plist.length;i++)plist[i].begin();for(let i=0;i<fixed.length;i++)fixed[i].begin();
   if(queue.length){const[n,w]=queue.shift();get(n,w);}
   const all=r.P.list;for(const S of all){if(S.kind==='gate')for(const w of S.ways)if(!known.has('g'+w)){known.add('g'+w);queue.unshift(['gate',w],['sign',w]);}if(S.d0>r.d+FAR)continue;if(!built.has(S))continue;
    for(const o of S.obs){const rem=o.d-r.d;if(rem<(o.kind==='fall'?-4.4:-9)||rem>FAR||o.broke)continue;if(!o.phase){here=1;danger(o,S,rem);continue;}here=v.wave?v.wave.there(o.phase,abs(rem)):(o.phase===2)===!!r.then?1:0;if(here>.02)danger(o,S,rem);if(here<.98)ghost(o,S,rem,1-here);}
    for(const c of S.items){const rem=c.d-r.d;if(c.kind==='relic'){if(rem>-9&&rem<230)relic(c,S,rem);continue;}if(rem<-7||rem>FAR*.8)continue;item(c,S,rem);}
    if(S.rings)for(const c of S.rings){const rem=c.d-r.d;if(rem>-3&&rem<FAR)hoop(c,S,rem);}
    if(S.steps)for(const h of S.steps)if(h.big){const rem=S.d0+h.s-r.d;if(rem>-26&&rem<90)brink(h,S,rem);}
    if(S.kind==='gate'&&S.d0+S.len-r.d<150)gate(S,S.d0+S.len-r.d);}
   rides.flow(built,root);
   // pieces, and the burst where it broke
   for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t+=dt;if(b.t>1.7){bits.splice(i,1);continue;}b.vy-=19*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.y<b.f+b.s*.5&&b.vy<0&&b.t<1.1){b.y=b.f+b.s*.5;b.vy*=-.42;b.vx*=.75;b.vz*=.75;}const k=b.s*clamp((1.7-b.t)*2.5),p=get('shard',0),j=p.add(ID,b.x,b.y,b.z,b.a+b.t*b.w,b.a*2,b.t*b.w*.7,k*1.25,k,k);p.colour(j,b.c);if(b.lit)puff(ID,b.x,b.y,b.z,.9*k*4,0,1.2*(1-b.t/1.7),0,[2,1.3,.5]);}
   for(let i=shock.length-1;i>=0;i--){const h=shock[i];h.t+=dt*(h.hard?2.6:5.5);if(h.t>1){shock.splice(i,1);continue;}const k=1-h.t;
    // a hit: a little dust to both sides, gone in a fifth of a second. Only a smash, which is won, has light
    if(!h.hard){for(let j=0;j<(low?4:6);j++){const e=j&1?1:-1;puff(h.m,h.x+e*(.7+h.t*(1.2+j*.25)),.25+.18*j+h.t*.5,-.2,.5+.8*h.t,1,.42*k,j,DUST[h.w]);}continue;}puff(h.m,h.x,h.y,0,2+5*h.t,0,1.3*k*k,0,[2,1.5,.8]);puff(h.m,h.x,h.y,0,2+9*Math.sqrt(h.t),2,1.2*k,.4,[2,1.8,1.2]);for(let j=0;j<(low?5:10);j++){const a=j*2.4;puff(h.m,h.x+cos(a)*h.t*3.4,h.y+sin(a)*h.t*1.9,-h.t*5,1.1+2.6*h.t,1,.8*k,j,DUST[h.w]);}}
   // light on what Ziki rides
   rides.shine((x,y,z,sx,k,a,turn,c)=>puff(ID,x,y,z,sx,k,a,turn,c,sx,air),t,r);
   for(let i=pops.length-1;i>=0;i--){const p=pops[i],yz=r.y+rides.seat+.5;p.t+=dt*2.6;if(p.t>1){pops.splice(i,1);continue;}for(let j=0;j<12;j++){const a=j/12*PI*2;puff(ID,cos(a)*(1+p.t*2.2),yz+sin(a)*(1+p.t*2.2),-p.t,.5*(1-p.t)+.1,2,2*(1-p.t),a,[.6,1.6,2.2],undefined,air);}}
   if(warm>0){warm--;ID.identity();for(const p of fixed)if(!p.n){p.add(ID,0,-50,0,0,0,0,.0001);for(const x of p.x)x.array.fill(0,0,4);}get('shard',0).add(ID,0,-50,0,0,0,0,.0001);}
   for(let j=0;j<plist.length;j++){const p=plist[j];p.end();if(p.casts&&p.n){const a=p.m.instanceMatrix.array;let c=false;const m=root.matrixWorld.elements;for(let i=0;i<p.n&&!c;i++){const x=a[i*16+12],y=a[i*16+13],z=a[i*16+14];const X=m[0]*x+m[8]*z+m[12],Z=m[2]*x+m[10]*z+m[14];c=abs(X)<12&&Z>-15&&Z<9;}p.m.castShadow=c;}}
   for(const p of fixed)p.end();},
  dispose(){rides.dispose();for(const p of pools.values()){p.m.geometry.dispose();p.dispose();}for(const p of fixed){p.m.geometry.dispose();p.dispose();}for(const m of mats)m.dispose();scene.remove(sky);}};}
