// The way ahead in the temple run. It is made as Ziki runs: straights with rows of dangers, sharp corners, one wild ride in every world,
// and at the end of a world a fork with two gates. Everything is a number along the way (s), never a clock, so a run is always fair:
// what lies in a lane when Ziki gets there was decided when the way was made. The picture may let it roll, fall or swing until then.
import {rng,clamp,lerp,smooth} from '../core/util.js';
export const LANE=2.3,HALF=3.75,CELL=2;          // lanes at -2.3, 0, 2.3; half the width of the way; the floor comes in pieces of 2 m
export const WORLDS=['jungle','forge','crystal','sky','storm','city'];
export const RIDES=['cart','chute','flight'];
export const FAST=5;                              // from 3000 m on the top speed goes on growing, by up to so many m/s. Rows are laid in seconds, so the time to react stays
// how fast Ziki runs after d metres. fresh: 1 (or true) somebody new, who starts slower and has more time to grow into it, 0 (or false) whoever knows the way, and all between
export const speedAt=(d,fresh=0)=>{const k=+fresh||0;return k*(15.5+12.5*(1-Math.exp(-d/1150)))+(1-k)*(16+13*(1-Math.exp(-d/750)))+FAST*(1-Math.exp(-Math.max(0,d-3000)/2200));};
export const FLY=2.6;                             // the upper height of a flight
export const DROP={T:.86,H:2.5};                  // the great drop of a chute: seconds in the air, height over the water
// what each danger asks: jump it, slide under it, or be in another lane
export const ASK={low:'jump',gap:'jump',high:'slide',swing:'slide',full:'dodge',roller:'dodge',fall:'dodge',fire:'dodge'};
// NOW and THEN: phase 0 stands in both times, 1 only NOW, 2 only THEN. What belongs to the other time is a ghost and does nothing
export const there=(o,then)=>!o.phase||(o.phase===2)===!!then;
export const bit=l=>1<<l,ALL=7,laneX=l=>(l-1)*LANE;
const FW=[[0,-1],[1,0],[0,1],[-1,0]];            // the way each heading faces, in the world's x and z. +1 turns right
export const fwd=h=>FW[h&3],right=h=>FW[(h+1)&3];
// the height of the way inside a section, from its start (0) on. A shape has a drop (negative goes down) and a hump
export const lift=(S,s)=>{const k=clamp(s/S.len),l=S.steps;let y=S.drop*smooth(k);if(S.hump){const h=Math.sin(Math.PI*k);y+=S.hump*h*h;}if(l)for(let i=0;i<l.length;i++)y-=l[i].h*smooth((s-l[i].s)/l[i].l);return y;};
export const heightAt=(S,d)=>S.y0+lift(S,d-S.d0);
export const place=(S,d,x=0)=>{const f=fwd(S.h),r=right(S.h),k=d-S.d0;return{x:S.ox+f[0]*k+r[0]*x,y:heightAt(S,d),z:S.oz+f[1]*k+r[1]*x};};

// ---- the patterns, made by hand. One row: "beats lanes gold flag". Lanes left to right: . free, L low, H high, W swing, G gap (all lanes), g a hole in one lane,
// X wall, F falling, I fire, O roller. gold: the lane the sparks lead through (none: stay). s: sparks draw the whole curve, r: a risky lane with rich sparks beside a safe one.
// a, b: from which and up to which difficulty (0 .. 1). Every pattern may come mirrored.
// Two rows with a stroke between them: what stands NOW / what stood THEN; two gold lanes likewise. B: the bridge is broken, too far to jump. *: THEN stars lie in every free lane. m: in the beat of the music.
// XXX or B in one of the two is a trap that only a flip can solve; it never stands in both.
const m1=x=>x.row[0]==='B'||x.then?.[0]==='B';
const pat=(a,b,rows)=>rows.trim().split('\n').map(l=>{const[n,q]=l.trim().split(': ');const R=q.split('|').map(x=>{const m=x.trim().split(' '),[now,then]=m[1].split('/'),f=m.slice(2).join(''),g=f.match(/\d/g)||[];return{b:+m[0],row:now,then:then||null,g:g[0]?+g[0]:null,g2:g[1]?+g[1]:null,s:f.includes('s'),r:f.includes('r'),star:f.includes('*'),m:f.includes('m'),n};});return{n,a,b,rows:R,sum:R.reduce((t,x)=>t+(x.m?1.05:x.b)+(m1(x)?.9:0),0),tight:R.some(x=>x.b<.6)};});
export const PATTERNS={run:[
 ...pat(0,.45,`hop then door: 1 LLL|1 X.X 1
  duck then side: 1 HHH|1 XX. 2
  leap and lean: 1 GGG|1 .XX 0
  zig: 1 X.. 1|1 ..X 1|1 XX. 2
  ball alley: 1 .O. 0|1 O.. 1|1 ..O 1
  warm fire: 1 II. 2|1 LLL
  first stones: 1 .FF 0|1 HHH
  two hops: 1 LLL|.9 LLL|1 X.X 1
  stepping holes: 1 g.g 1|1 .g. 0|1 g.g 1
  small treasure: 1 .LL 1r|1 X.. 1`),
 ...pat(.05,.9,`jump and slide: 1 LLL|.8 WWW
  slide and jump: 1 HHH|.8 LLL|1 X.X 1
  leap and duck: 1 GGG|.9 HHH
  river: 1 .XX 0s|.9 X.X 1s|.9 XX. 2s|.9 X.X 1s
  golden middle: 1 XL. 1r|1 .LX 1r
  windows: 1 XHX 1|1 XLX 1
  crossing windows: 1 XXL 2|1 XHX 1|1 LXX 0
  fire bend: 1 II. 2s|.9 I.I 1s|.9 .II 0s
  drums: 1 LLL|.85 LLL|.85 LLL
  two swings: 1 WWW|.9 WWW|1 GGG
  crooked bridge: 1 gg. 2s|.9 g.g 1s|.9 .gg 0s
  under the beam: 1 .HX 1r|1 ..L 2r
  balls and beam: 1 OO. 2|.9 HHH|.9 .O. 0`),
 ...pat(.25,1,`over under over: 1 LLL|.8 WWW|.8 LLL
  dodge and jump: 1 XX. 2|.85 LLL|.85 X.X 1
  river with a gate: 1 .XX 0s|.85 X.X 1s|.85 XX. 2s|.85 HHH|.85 X.X 1
  fire doors: 1 IHI 1|.9 IIL 2|.9 ILI 1
  balls and leap: 1 O.O 1|.85 GGG|.9 .O. 0
  canyon: 1 GGG|.95 GGG|.95 HHH
  falling hall: 1 FF. 2s|.85 F.F 1s|.85 .FF 0s|.85 LLL
  mixed doors: 1 LXH 0|1 HXL 2|1 XLX 1
  greedy lane: 1 .XL 2r|.95 X.H 2r|.95 .XL 2r`),
 ...pat(.5,1,`storm of four: 1 LLL|.8 HHH|.8 GGG|.9 HHH
  needle: 1 X.X 1s|.8 XX. 2s|.8 X.X 1s|.8 .XX 0s
  furnace: 1 I.I 1|.8 LLL|.8 II. 2|.8 HHH
  gauntlet: 1 OO. 2|.8 WWW|.85 XLX 1|.85 GGG
  crown jewels: 1 XHL 1r|.9 LHX 1r|.9 XLX 1r
  stone rain: 1 F.F 1|.8 HHH|.8 .FF 0|.8 F.F 1|.8 LLL`)],
 // the cart: a beat like wheels on rails. The chute: long curves. The flight: wide sweeps between walls, no feet
 cart:[...pat(0,1,`rails: 1 GGG|1 HHH|1 GGG
  lean: 1 XX. 2|.9 X.X 1|.9 .XX 0
  two beams: 1 HHH|.85 HHH|.95 GGG
  lean and leap: 1 X.X 1|.85 GGG|.95 HHH`),...pat(.2,1,`rattle: 1 HHH|.85 GGG|.95 HHH|.85 X.X 1
  broken track: 1 GGG|.95 GGG|1 XX. 2`)],
 chute:[...pat(0,1,`long curve: 1 .XX 0s|.95 X.X 1s|.95 XX. 2s|.95 X.X 1s
  splash: 1 LLL|1 X.X 1s
  under the root: 1 HHH|1 XX. 2s
  slalom: 1 XX. 2s|.95 .XX 0s|.95 XX. 2s
  log and root: 1 LLL|.95 HHH|1 X.X 1s
  thread: 1 XLX 1s|.95 XHX 1s|.95 .XX 0s`),...pat(.2,1,`rapids: 1 LLL|.85 HHH|.9 .XX 0s|.9 X.X 1s
  white water: 1 X.X 1s|.85 XX. 2s|.85 X.X 1s|.85 LLL`)],
 flight:[...pat(0,1,`sweep: 1 .XX 0s|.9 X.X 1s|.9 XX. 2s
  pillars: 1 .X. 0s|.9 X.X 1s|.9 .X. 2s
  over and under: 1 LLL|1 HHH
  over the wall: 1 LLL|1 XX. 2s|1 HHH
  high window: 1 XLX 1s|1 X.X 1s|1 XHX 1s`),...pat(.2,1,`dive line: 1 XX. 2s|.85 X.X 1s|.85 XX. 2s|.85 X.X 1s|.85 .XX 0s
  loop: 1 LLL|.9 HHH|.9 LLL|.95 .HH 0s
  crossing: 1 XXL 2s|.95 LXX 0s|.95 HHH
  eye of the needle: 1 X.X 1s|.8 X.X 1s|.85 .XX 0s`)]};
// ---- the patterns of the shift
export const SHIFT={run:[
 ...pat(0,.6,`first bridge: 1.1 BBB/... 1
  the fallen wall: 1 .../XXX 1|1 LLL/... 1
  closed hall: 1 XXX/... 1|1 X../..X 1
  two doors: 1 X.X/.XX 10|1 .XX/X.X 01
  log or road: 1 GGG/... 1|1 .../LLL 1
  star street: 1 XX./... 2*|.95 X../..X 1*
  there and back: 1 XXX/... 1|1.05 .../XXX 1
  beam of old: 1 .../HHH 1|1 LLL/... 1
  the open gate: 1 X.X/... 1*|1 BBB/... 1`),
 ...pat(.03,1,`leap through time: 1 LLL/.X. 10|.3 BBB/... 1*|1 X.X/... 1
  duck and back: 1 XX./HHH 21|.9 ..X/XXX 1
  golden rain: 1 X.X/.X. 1*|.9 X.X/... 1*|.9 X.X/.X. 1*
  heartbeat: 1 XXX/... 1|1 .../XXX 1m|1 XXX/... 1m|1 .../XXX 1m
  two rivers: 1 .XX/XX. 02s|.9 X.X/X.X 11s|.9 XX./.XX 20s
  over or under: 1 HHH/LLL 1|.9 LLL/HHH 1
  bridge and beam: 1 BBB/... 1|1 HHH/XXX 1
  locked door: 1 XHX/XXX 1|.95 XXX/XLX 1
  treasure of then: 1 .X./XLX 01r*|1 .X./XHX 01r*
  slide through time: 1 HHH/... 1|.5 XXX/... 1*
  mirror: 1 XL./.HX 21|.95 .HX/XL. 01`),
 ...pat(.18,1,`three bridges: 1 BBB/... 1|1 .../BBB 1|1 BBB/... 1
  leap into today: 1 .X./LLL 01|.3 .../BBB 1
  broken stair: 1 GGG/... 1|.9 .../GGG 1|.9 GGG/... 1
  crossing times: 1 X.X/.XX 10|.9 XX./X.X 21|.9 .XX/XX. 02
  procession: 1 .X./O.O 01|.9 X.X/.O. 10|.9 XXX/O.O 1*
  collapsing hall: 1 FF./... 2|.9 F.F/XXX 1|.9 XXX/.X. 0*
  island of light: 1 GGG/... 1|1 BBB/HHH 1|1 X.X/... 1*
  last lantern: 1 X.X/XXX 1|.95 XXX/X.X 1|.95 X.X/XXX 1`),
 ...pat(.4,1,`needle of time: 1 XX./.XX 20|.85 XXX/X.X 1|.85 X.X/XXX 1
  long heartbeat: 1 XXX/X.X 1|1 X.X/XXX 1m|1 XXX/X.X 1m|1 X.X/XXX 1m|1 XXX/... 1m*
  storm of ages: 1 LLL/XXX 1|.9 XXX/HHH 1|.9 GGG/XXX 1|.9 XXX/... 1*
  flight of stairs: 1 LLL/... 1|.3 BBB/... 1|.95 HHH/XXX 1|.9 XXX/LLL 1
  dance of doors: 1 .XX/XX. 02s|.85 XX./.XX 20s|.85 .XX/XX. 02s|.85 X.X/XXX 1`)],
 cart:[...pat(0,1,`end of the line: 1.1 BBB/... 1
  old signal: 1 .../XXX 1|1 HHH/... 1
  points: 1 X.X/.XX 10|1 XX./X.X 21
  leap to the old rails: 1 HHH/... 1|1.1 BBB/... 1`),...pat(.15,1,`two lines: 1 BBB/... 1|1.1 .../BBB 1
  signal box: 1 XXX/HHH 1|.95 HHH/XXX 1`)],
 chute:[...pat(0,1,`the dam: 1 XXX/... 1*
  old lock: 1 .../XXX 1|1 LLL/... 1
  two currents: 1 .XX/XX. 02s|.95 XX./.XX 20s
  sunken garden: 1 X.X/.X. 1*|1 X.X/... 1*`),...pat(.15,1,`lock and dam: 1 XXX/.X. 0|1 .X./XXX 0`)],
 flight:[...pat(0,1,`wall of cloud: 1 XXX/... 1*
  the old tower: 1 .../XXX 1|1 .X./X.X 01
  two skies: 1 .XX/XX. 02s|.95 XX./.XX 20s
  star field: 1 X.X/.X. 1*|.95 X.X/... 1*`),...pat(.15,1,`towers of then: 1 XXX/X.X 1|1 X.X/XXX 1
  under the arch: 1 XXX/HHH 1|1 LLL/... 1`)]};
// ---- what only somebody who has run a while meets. m: how much mastery (0 .. 1) it asks. Rhythm corridors, a flip in the air, a flip while sliding,
// and bluffs: rows that look like a trap and are none, where a flip leads into the wall
const deep=(m,b,rows)=>pat(0,b,rows).map(p=>({...p,m}));
export const MASTER=[
 ...deep(.08,1,`leap and turn: 1 GGG|.5 XXX/... 1*|1.05 .../XXX 1
  duck and turn: 1 HHH|.45 XXX/... 1*|1.05 .../XXX 1
  first bluff: 1 LLL/XXX 1|1 XXX/... 1*|1 .../XXX 1
  the calm wall: 1 .../XXX 1|1 HHH/XXX 1|1 XXX/... 1*`),
 ...deep(.28,1,`short corridor: 1 XXX/X.X 1|1 X.X/XXX 1m|1 XXX/X.X 1m|1 X.X/XXX 1m|1 XXX/... 1m*
  double bluff: 1 XHX/XXX 1|.95 LLL/XXX 1|.95 XXX/HHH 1|1 .../XXX 1
  hop, turn, hop: 1 LLL|.5 XXX/... 1*|1.1 GGG|.5 .../XXX 1
  under and away: 1 HHH|.45 .../XXX 1|1.05 XXX/... 1*`),
 ...deep(.5,1,`corridor of doors: 1 XXX/.XX 0|1 X.X/XXX 1m|1 XXX/XX. 2m|1 X.X/XXX 1m|1 XXX/.XX 0m|1 X.X/XXX 1m
  bluff in the rhythm: 1 XXX/... 1|1 .../XXX 1m|1 LLL/XXX 1|1 XXX/... 1|1 .../XXX 1m
  stair in the air: 1 GGG|.5 XXX/... 1|1.1 GGG|.5 .../XXX 1|1.1 GGG|.5 XXX/... 1*`),
 ...deep(.74,1,`the long corridor: 1 XXX/X.X 1|1 X.X/XXX 1m|1 XXX/X.X 1m|1 X.X/XXX 1m|1 XXX/X.X 1m|1 X.X/XXX 1m|1 XXX/X.X 1m|1 X.X/XXX 1m|1 XXX/... 1m*
  the masters' hall: 1 LLL/XXX 1|1 XXX/HHH 1|.95 .../XXX 1|.95 XXX/... 1*|1 GGG|.5 .../XXX 1`)];
// a turn there and one back, as short as it can be: it fits where little room is left. ONCE: only one of them
const PAIRS=pat(0,1,`pair: 1 XXX/... 1*|1 .../XXX 1
  pair of steps: 1 XXX/LLL 1|1 LLL/XXX 1
  pair of doors: 1 XXX/X.X 1|1 X.X/XXX 1
  pair of beams: 1 XXX/... 1*|1 HHH/XXX 1`),ONCE=[null,...pat(0,1,`out of now: 1 XXX/... 1*
  out of then: 1 .../XXX 1`)];
// which traps a row holds: 1 one of NOW, 2 one of THEN
const opens=row=>row[0]!=='B'&&[0,1,2].some(l=>'.LHWGg'.includes(row[l])),trap=q=>!q.then||opens(q.row)===opens(q.then)?0:opens(q.row)?2:1;
const LESSON=pat(0,1,`lesson: 1 BBB/... 1|1 .../XXX 1`)[0];
const SOLO=pat(0,1,`a: 1 LLL|1 ... 1
  b: 1 HHH|1 ... 1
  c: 1 X.X 1|1 ... 1
  d: 1 .XX 0|1 ... 1
  e: 1 .L. 1r|1 ... 1`).map(p=>({...p,rows:p.rows.slice(0,1),sum:1})),REST=pat(0,1,`curl: 1.2 ... 0s|1 ... 2s`)[0];
// the first steps of somebody new teach one thing at a time; whoever knows the way gets a different storm at once
const FRESH=pat(0,1,`one: 2.25 LLL|1.55 HHH|1.55 .XX 0`)[0];
// the piece of the story floats over a low thing in the middle; beside it the way is free. A calm row before it shows it from afar
const RELIC=pat(0,1,`relic: 1.15 ... 1s|1.05 XL. 1s`)[0];
// and once the shift is known, its room stands only THEN: today a wall is there, with a free way to both sides
const ROOM=pat(0,1,`relic: 1.15 ... 1s|1.05 .X./XLX 01s`)[0];
const KIND={L:'low',H:'high',W:'swing',G:'gap',X:'full',F:'fall',I:'fire',O:'roller'},FAVOUR=['O','I','F','G','L','W'];

// the traps that must be turned come in slowly: none asked for before the eighth run (runs = 7 begun before it), all of it in the fourteenth
export const OLD=7,START=20,ripeness=(runs=0)=>clamp((runs-OLD+1)/7);
// how much a run asks of whoever has started `runs` of them, d metres on
export const mastery=(runs=0,d=0)=>runs<OLD?0:clamp(.08+.45*clamp((runs-OLD)/12)+(.1+.4*ripeness(runs))*clamp(d/3200));
export function createPath(seed=1,opt={}){const old3=(opt.runs??0)>=OLD,K=ripeness(opt.runs),gapOf=()=>lerp(START,r.range(3.6,5.6),K);let side=1,turnAt=0,gapTo=lerp(START,5,K); /* the time somebody is in who only turns when nothing else helps, and when it was last needed */const soft=+opt.fresh||0,first1=soft>=1,r=rng(seed),L=[];const known=opt.flips??2;let lesson=known<2?1:0,phased=0,all=0;const WANT=r.range(11.2,19.6);const early=!first1&&!lesson&&r()<.6; /* a great moment right after the first straight */let turnsDone=0,world=opt.world??0,part=0,rideN=opt.ride??Math.floor(r()*3),before=lesson?4:early?3:r()<.5?4:2,after=1,turned=0,seen=[world],n=0,uid=0,calmAt=lesson?99:early?.6:6;
 const pace=d=>speedAt(d,opt.fresh),missing=w=>!!opt.relics&&!opt.relics[w];
 const P={list:L,seen,share:.42,holdTo:!lesson&&r()<.7?WANT*17.6+76:0,min:lesson?1e9:11.2,want:lesson?1e9:WANT,late:lesson?1e9:28, /* a straight for the ambush is laid as soon as the way is `want` seconds long (reckoned like S.t0), and from `min` on also before a ride or a gate if the paw would come later than `late` after it */get phased(){return phased/Math.max(1,all);},get world(){return world;},stop:false};
 const add=o=>{const p=L[L.length-1],S={i:n++,kind:'run',world,len:70,turn:0,drop:0,hump:0,steps:null,amb:0,lesson:0,shift:!lesson,gold:0,obs:[],sparks:[],items:[],rings:[],seed:Math.floor(r()*1e9),must:0,...o};
  if(p){S.d0=p.d0+p.len;S.t0=p.t0+p.len/(pace(p.d0+p.len/2)*(p.kind==='run'||p.kind==='gate'?1:1.25));const f=fwd(p.h);S.ox=p.ox+f[0]*p.len;S.oz=p.oz+f[1]*p.len;S.y0=p.y0+lift(p,p.len);S.h=(p.turn===2?p.h+(p.took||1):p.h+p.turn)&3;}else{S.d0=S.t0=0;S.ox=S.oz=S.y0=0;S.h=0;}
  L.push(S);fill(S);return S;};
 const ob=(S,s,kind,lanes,o={})=>{const q={id:uid++,d:S.d0+s,kind,lanes,len:1,v:Math.floor(r()*1e6),done:false,hit:false,...o};S.obs.push(q);return q;};
 const spark=(S,s,x,y=.8,phase=0)=>S.sparks.push({d:S.d0+s,x,y,got:0,phase});
 const line=(S,s0,l,k,y=.8,gap=1.9)=>{for(let i=0;i<k;i++)spark(S,s0+i*gap,laneX(l),y);};
 const arc=(S,s,l,w=7,n=5)=>{for(let i=0;i<n;i++){const t=(i+.5)/n;spark(S,s+(t-.5)*w,laneX(l),.8+Math.sin(t*Math.PI)*1.7);}};
 // a ring of sparks to fly through
 const ring=(S,s,l,y)=>{S.rings.push({d:S.d0+s,x:laneX(l),y,got:0});for(let i=0;i<8;i++){const a=i/8*Math.PI*2;spark(S,s,laneX(l)+Math.cos(a)*.95,y+Math.sin(a)*.95);}};
 const JUMP=/^(LLL|GGG)$/,feet=q=>!!q&&(JUMP.test(q.row)||JUMP.test(q.then||'')); // a jump must be over before the next one starts
 const pass=c=>'.LHWGg'.includes(c);
 // holes fall exactly on whole floor stones, so that what one sees is what counts
 const snap=(x,n)=>{const L0=L[L.length-2],o=(L0&&L0.turn?HALF:0)+(n%2?CELL/2:0);return o+Math.round((x-o)/CELL)*CELL;};
 // how long a broken bridge is: clearly further than Ziki can jump
 const broken=v=>2*Math.ceil((clamp(.80-.011*(v-13),.58,.8)*v*1.15+2.4)/2);
 const wear=(row,fl)=>(fl?row[2]+row[1]+row[0]:row).replace(/X/g,skin).replace('HHH',beam+beam+beam).replace('LLL',foot+foot+foot),can=row=>row[0]!=='B'&&[0,1,2].some(l=>pass(row[l]));
 // a row that is not the same NOW and THEN
 function lay2(S,s,q,flip,s0,v,hard){const A=wear(q.row,flip),Z=wear(q.then,flip),ok=[can(A),can(Z)],from=P.lane,step=clamp(v*.1,1.5,2.4),cells=S.kind==='cart'?2+Math.round(1+hard):2+Math.round(hard*2),fly=S.kind==='flight',les=q.n==='lesson'?(ok[0]?2:1):0;
  const both=ok[0]&&ok[1],o=(kind,lanes,phase,at,len)=>{const more={phase,...(both||phase===(ok[0]?1:2)?{}:{force:ok[0]?2:1}),...(les?{lesson:les}:{}),...(len?{len}:{})};ob(S,at,kind,lanes,more);};
  const parts=(a,z,f)=>{const m=a&z;if(m)f(m,0);if(a&~z)f(a&~z,1);if(z&~a)f(z&~a,2);},mask=(row,c)=>[0,1,2].reduce((m,l)=>row[l]===c?m|bit(l):m,0);
  for(const c in KIND)parts(mask(A,c),mask(Z,c),(m,ph)=>{if(c==='G')o('gap',ALL,ph,snap(s,cells),cells*CELL);else if(m===5&&(c==='L'||c==='H')){o(KIND[c],1,ph,s);o(KIND[c],4,ph,s);}else o(KIND[c],m,ph,s);});
  parts(mask(A,'g'),mask(Z,'g'),(m,ph)=>{for(let l=0;l<3;l++)if(m&bit(l))o('gap',bit(l),ph,snap(s,2),2*CELL);});
  const nB=broken(v)/CELL;parts(mask(A,'B'),mask(Z,'B'),(m,ph)=>o('gap',ALL,ph,snap(s,nB),nB*CELL));
  // the sparks show both ways; where only one time leads on, they change over in good time before the trap
  const G=[A,Z].map((row,k)=>{let g=(k?q.g2??q.g:q.g)??from;if(flip&&(q.g!=null||k&&q.g2!=null))g=2-g;return pass(row[g])?g:[1,0,2].find(l=>pass(row[l]))??from;}),same=both&&G[0]===G[1]&&A[G[0]]===Z[G[0]],h0=P.lv||0;let h9=h0;
  const T0=Math.max(s0+3,s0+(s-s0)*.2);
  [A,Z].forEach((row,k)=>{if(!ok[k]||same&&k)return;const g=G[k],c=row[g],ph=same?0:k+1,x0=laneX(from),x1=laneX(g),h1=c==='L'?1:c==='H'?0:h0,over='LGg'.includes(c)&&!fly,far=m1(q)&&!les?nB*CELL/2-1:m1(q)?nB*CELL/2:1,stop=over?s-4:s+far;if(ok[k])h9=fly?h1:h0;
   for(let x=T0;x<stop;x+=step){const e=smooth((x-T0)/Math.max(1,s-(m1(q)?nB*CELL/2:3)-T0));spark(S,x,lerp(x0,x1,e),fly?.85+FLY*lerp(h0,h1,e):c==='.'?.8:.6,!both&&x<s-(m1(q)?nB*CELL/2:0)-v*.6?0:ph);}
   if(over)for(let i=0;i<5;i++){const t=(i+.5)/5,w=c==='G'?cells*CELL+4:8;spark(S,s+(t-.5)*w,x1,.8+Math.sin(t*Math.PI)*1.7,ph);}
   if(k&&q.star&&!m1(q))for(let l=0;l<3;l++)if(l!==g&&row[l]==='.')for(let i=0;i<6;i++)spark(S,s+(i-3)*step,laneX(l),fly?.85+FLY*h1:.8,2);
   if(k&&c==='L'&&S.rel&&q.n==='relic')S.items.push({d:S.d0+s,x:x1,y:2.3,kind:'relic',w:S.world,got:0,phase:2});});
  if(fly)P.lv=h9;if(S.kind==='run'&&S.i>1&&!S.items.length&&!S.rel&&q.star&&ok[1]&&r()<.22)S.items.push({d:S.d0+s+2,x:laneX(G[1]),y:1.1,kind:r.pick(['shield','magnet','bolt']),got:0,phase:2});
  P.lane=ok[0]?G[0]:G[1];P.was=q;all++;phased++;{const k=ok[0]===ok[1]?0:ok[0]?2:1;if(k===side){side=3-k;turnAt=S.t0+s/v;gapTo=gapOf();}}return P.lane;}
 // one row of a pattern becomes dangers and sparks. s0: where the row before it was. Gives back the gold lane
 function lay(S,s,q,flip,s0,v,hard){if(q.then)return lay2(S,s,q,flip,s0,v,hard);if(S.shift&&q.row!=='...')all++;const row=wear(q.row,flip),from=P.lane;let g=q.g==null?from:flip?2-q.g:q.g;if(!pass(row[g]))g=[1,0,2].find(l=>pass(row[l]));
  const cells=S.kind==='cart'?2+Math.round(1+hard):2+Math.round(hard*2);
  for(const c in KIND){let m=0;for(let l=0;l<3;l++)if(row[l]===c)m|=bit(l);if(!m)continue;if(c==='G')ob(S,snap(s,cells),'gap',ALL,{len:cells*CELL});else if(m===5&&(c==='L'||c==='H')){ob(S,s,KIND[c],1);ob(S,s,KIND[c],4);}else ob(S,s,KIND[c],m);}
  for(let l=0;l<3;l++)if(row[l]==='g')ob(S,snap(s,2),'gap',bit(l),{len:2*CELL});
  const c=row[g],step=clamp(v*.1,1.5,2.4);
  if(S.kind==='flight'){ // the sparks show the height as well
   const x0=laneX(from),x1=laneX(g),h0=P.lv,h1=c==='L'?1:c==='H'?0:h0,A=s0+Math.max(3,(s-s0)*.2);P.lv=h1;for(let x=A;x<s-1;x+=step){const k=smooth((x-A)/Math.max(1,s-4-A));spark(S,x,lerp(x0,x1,k),.85+FLY*lerp(h0,h1,k));}if(c!=='.'||r()<.45)ring(S,s,g,.85+FLY*h1);else spark(S,s,x1,.85+FLY*h1);}
  else if(q.n==='relic'&&c==='L'){arc(S,s,g,8,7);S.items.push({d:S.d0+s,x:laneX(g),y:2.3,kind:'relic',w:S.world,got:0});}
  else if(c==='L')arc(S,s,g,q.r?8:7,q.r?9:5);else if(c==='G')arc(S,s,g,cells*CELL+4);else if(c==='g')arc(S,s,g,8);
  else if(q.s||S.amb&&!q.r&&c==='.'){const x0=laneX(from),x1=laneX(g),A=s0+Math.max(3,(s-s0)*.2);for(let x=A;x<s+1;x+=step){const k=smooth((x-A)/Math.max(1,s-3-A));spark(S,x,lerp(x0,x1,k));}}
  else{const n=q.r?9:5,w=q.r?step*.6:step;line(S,s-w*(n-1)*.6,g,n,c==='.'?.8:.5,w);}
  if(S.kind==='run'&&S.i>1&&!S.items.length&&!S.rel){const rich=q.r&&r()<.4;if(rich||r()<.13)S.items.push({d:S.d0+(rich?s+3:s-(s-s0)*.4),x:laneX(rich?g:from),y:1.1,kind:r.pick(['shield','magnet','bolt']),got:0});}
  P.lane=g;P.was=q;return g;}
 const recent=[];let queue=[],flip=false,skin='X',beam='H',foot='L',wait=0,wave=0,busy=0;
 // which pattern next: one that fits the difficulty and the room that is left, not one of the last few, rather a new one than an easy one, and every world has its favourite
 function choose(S,hard,room,t=0){const f=FAVOUR[S.world];let best=null,top=0;const hall=r()<K; /* the halls of the masters come in slowly as well */const flat=S.must===1&&(opt.runs??0)>=4; /* no holes where the guardian may stand in the way */const holes=p=>flat&&p.rows.some(q=>/[GgB]/.test(q.row));const ends=S.t0+S.len/pace(S.d0+S.len/2)/(S.kind==='run'?1:1.25),calm=S.must===1,due=old3&&S.shift&&!calm&&(t-turnAt>gapTo||room<4.2&&ends+(part===before+after+1?5.4:2.6)-turnAt>lerp(22,8.2,K)), /* or it is the last place for it before a corner or a gate */old=due||!calm&&S.shift&&phased<(all+1.5)*P.share,M=old3?mastery(opt.runs,S.d0):0,turns=(p,n)=>{const a=trap(p.rows[0])||p.rows.map(trap).find(Boolean);return n===2?p.rows.some(q=>trap(q)===1)&&p.rows.some(q=>trap(q)===2):a===side;};
  // a turn is due: the hall that asks for one there and one back, or at least for one out of the time that whoever is lazy is in
  if(due){const pool=[...(S.kind==='run'&&hall?MASTER.filter(p=>p.m<=M):[]),...SHIFT[S.kind].filter(p=>p.a<=hard)].filter(p=>p.sum<=room&&!recent.includes(p)&&turns(p,2)&&p.rows.findIndex(q=>trap(q)===side)<3&&!holes(p));for(const p of pool.length?pool:PAIRS.filter(p=>p.sum<=room&&(S.kind!=='flight'||p.n==='pair'))){const k=Math.pow(r(),1/(p.m!=null?2.6:1));if(k>top){top=k;best=p;}}if(!best&&room>=1)best=ONCE[side];}
  if(!best)for(const p of old&&S.kind==='run'&&M&&hall?[...SHIFT.run,...MASTER.filter(p=>p.m<=M)]:(old?SHIFT:PATTERNS)[S.kind]){if(p.a>hard||p.b<hard||p.sum>room||recent.includes(p)||holes(p))continue;const w=(1+p.a*3)*(S.kind==='run'&&p.rows.some(q=>q.row.toUpperCase().includes(f))?2:1)*(p.rows.some(q=>q.r)?1.3:1),k=Math.pow(r(),1/w);if(k>top){top=k;best=p;}}
  if(!best&&old)for(const p of PATTERNS[S.kind]){if(p.a>hard||p.b<hard||p.sum>room||recent.includes(p)||holes(p))continue;const k=r();if(k>top){top=k;best=p;}}
  if(!best&&room>=1)best=r.pick(SOLO.filter(p=>S.kind==='run'||S.kind!=='flight'&&p.n<'e'||p.n==='c'||p.n==='d'));if(best){recent.push(best);if(recent.length>(S.kind==='run'?12:2))recent.shift();flip=r()<.5;dress(S);if(best.tight||flat)foot='L';}return best;}
 // the same pattern in other clothes: walls may be fire, falling stones or rollers, above all where the world likes them. A hanging beam may swing
 function dress(S){const f=FAVOUR[S.world];skin='X';beam='H';foot='L';if(S.kind!=='run')return;const k=r();if(k<.62)skin='FIO'.includes(f)&&r()<.5?f:r.pick(['F','I','O']);if(r()<(f==='W'?.7:.35))beam='W';if(r()<(f==='G'?.6:.3))foot='G';}
 const free=(h,v)=>h.big?h.s-1+v*(DROP.T+.5):h.s+h.l*.9+v*.12;
 // the great drop: sparks draw the leap, and lead over to another lane in the air
 function leap(S,h,v){const a=P.lane,b=a===1?(r()<.5?0:2):1,W=v*DROP.T;for(let i=0;i<9;i++){const t=(i+.5)/9;spark(S,h.s-1+W*t,lerp(laneX(a),laneX(b),smooth(t*1.2-.1)),.8+DROP.H*4*t*(1-t));}P.lane=b;}
 // the lesson: a long straight with nothing on it but a bridge that is broken NOW, and then a wall that stands only THEN
 function teach(S,p){const v=pace(S.d0),b=broken(v),[one,two]=LESSON.rows,a=v*2.7+b/2,w=a+b/2+v*2;queue=[];recent.length=0;skin='X';beam='H';foot='L';P.lane=1;lay2(S,a,one,false,v*.5,v,0);lay2(S,w,two,false,a+b/2,v,0);all=phased=0;wait=.4;busy=0;}
 function fill(S){const p=L[L.length-2];if(S.lesson){teach(S,p);return;}const base=S.d0,kv=S.kind==='run'?1:1.25,at=s=>pace(base+s)*kv,v0=at(0);
  if(S.kind==='gate'){queue=[];wait=0;for(let s=v0*.5;s<S.len-9;s+=2)for(const k of[-1,1])if(k!==S.gold||s<S.len*.3)spark(S,s,k*lerp(.5,LANE,smooth(s/S.len)));
   // one of the two gates has a golden street that only stands THEN: today a wall is before it
   if(S.gold){const l=S.gold<0?0:2;ob(S,S.len*.46,'full',bit(l),{phase:1});for(let s=S.len*.3;s<S.len-4;s+=1.7)spark(S,s,laneX(l),s%3.4<1.7?.8:1.3,2);}return;}
  const ease=1+.1*soft,easy=S.kind==='run'?1:1.06;let s=0,last=-9,edge=S.turn||S.cut||S.kind!=='run';const vEnd=at(S.len),end=S.turn?S.len-Math.max(14,vEnd*1.02):edge?S.len-vEnd*.45:S.len-5;
  // after a corner the eye needs time: nothing can be seen before it
  const edgeIn=p&&(p.turn||p.kind!==S.kind);let first=0;if(!p){P.lane=1;for(let i=0;i<8;i++)spark(S,8+i*1.9,0);if(first1)queue=[...FRESH.rows];first=first1?0:2.3;}else if(p.turn){queue=[];first=1.4+2.3/v0;busy=0;}else if(p.kind!==S.kind){queue=[];first=S.kind==='run'?.7:.95;busy=0;P.lv=0;if(S.kind==='run'&&missing(S.world)){S.rel=1;queue=[...(S.shift?ROOM:RELIC).rows];flip=r()<.5;skin='X';foot='L';beam='H';}}else first=wait;
  // the waves: a calm stretch, a brisk one, a hard one
  if(S.kind!=='run'||p?.turn)wave++;const tense=S.kind==='run'?[1.08,1,.92][wave%3]*(S.amb?1-.06*(1-soft):1):S.kind==='chute'?.8:.97;
  s=first*v0;let fresh=true;for(;;){const hard=clamp((base+s-60)/1700)*ease,v=at(s),B=lerp(1.04,.78,hard)*tense*easy*(1-.12*clamp((base+s-2600)/5000)-.1*clamp((base+s-5000)/6000));
   if(!queue.length){const room=edge?(end-s)/(v*B)+(fresh?.999:0):99;let q=null;if(busy>9&&!edge&&S.kind==='run'){q=REST;busy=0;flip=r()<.5;}else q=choose(S,hard,room,S.t0+s/v);if(!q)break;queue=[...q.rows];}
   const Z=(opt.runs??0)>=7?clamp((base+s-2500)/3500):0;const q=queue[0],half=m1(q)?broken(v)/2:0,dt=fresh&&p&&first>0&&(p.turn||p.kind!==S.kind)||fresh&&!p&&!first1||fresh&&p&&wait>0?0:q.m?.87:q.b<.6?q.b*B:Math.max(feet(q)&&feet(P.was)?.82-.01*(v/kv-14):q.then?trap(q)&&P.was&&trap(P.was)&&trap(q)!==trap(P.was)?.8-.12*Z:.66-.08*Z:.6-.12*Z,q.b*B*(1-.18*Z)*(1-.25*clamp((base+s-6000)/6250))),e0=s+dt*v,n=e0+half;
   if(n+half>end){if(edge)queue=[];else wait=(e0-S.len)/v;break;}
   // nothing lies on a fall, nor right behind it, where it could not be seen
   {const b=S.steps?.find(h=>n>h.s-(h.big?v*.3:2)&&n<free(h,v));if(b){s=free(b,v);if(b.big&&!b.fed){b.fed=1;leap(S,b,v);}fresh=true;first=1;wait=0;if(s>end){queue=[];break;}lay(S,s,queue.shift(),flip,b.s+b.l,v,hard);last=s;fresh=false;continue;}}
   s=Math.max(n,6+half);queue.shift();
   // sparks lead out of a corner or a ride to the first danger
   if(fresh&&p&&edgeIn&&!q.s)for(let x=v*.45;x<s-v*.75;x+=v*.11)spark(S,x,laneX(P.lane));
   lay(S,s,q,flip,Math.max(last,s-half-v*1.2,1),v,hard);s+=half;last=s;busy+=dt;fresh=false;}
  // and lead into the corner
  if(S.turn&&last>0)for(let x=last+vEnd*.4;x<S.len-1;x+=vEnd*.12)spark(S,x,laneX(P.lane));
  if(edge)wait=0;else wait=Math.max(.12,wait);}
 // the next section: a world is three or four straights with corners, a ride, two or three more, and the fork. Lengths follow the speed, so that a stretch always lasts about as long
 function next(){if(P.stop)return false;const p=L[L.length-1],v=pace(p?p.d0+p.len:0),even=x=>Math.round(x/2)*2;if(!p){add({len:first1?102:even(r.range(88,104)),turn:r()<.5?1:-1});part=1;return true;}
  const side=()=>{let t=r()<.5?1:-1;if(Math.abs(turned+t)>1)t=-t;turned+=t;return t;},len=()=>even(clamp(v*r.range(4.6,6.2),66,Math.max(136,v*4.6)));
  if(p.kind==='gate')return false;if(part===1&&seen.length+turnsDone>1){before=v>25?4:3;after=v>25?3:2;}
  // sometimes a corner follows close upon a corner, sometimes the way just goes on
  const wave=()=>r()<.45?{hump:r.range(1.5,3.2)*(r()<.5?1:-1)}:r()<.5?{drop:-r.range(3,8)}:{},// now and then a long straight without a corner: there the guardian may burst in, or the flying beast come by
   soon=()=>p.t0+p.len/v-calmAt>=4,leg=()=>p.amb===1?{len:even(v*(p.rel?6.2:4.1)),turn:side(),amb:2,...wave()}:soon()&&!p.short?(part--,calmAt=p.t0+p.len/v+7.5,{len:even(v*4.1),turn:0,amb:1,...wave()}):p.turn&&!p.short&&r()<.22?{len:even(clamp(v*2.5,48,72)),turn:side(),short:1}:{len:len(),turn:side(),...wave()};
  if(lesson&&p.kind==='run'&&p.turn&&p.t0+p.len/v>8.2){const b=broken(v);add({len:even(v*5.8+b),turn:0,lesson:1});lesson=0;P.min=P.want=P.late=0;return true;}
  // the straight of the ambush is laid on purpose: calm in front, its corner far behind, and no ride before the guardian has carried Ziki
  if(p.must===1){if(part<before-1||part>before&&part<=before+after)part++;add({len:even(v*r.range(4.1,4.9)),turn:side(),amb:2,must:2,...wave()});return true;}
  const e=p.d0+p.len,et=p.t0+p.len/v/(p.kind==='run'?1:1.25),cart=part===before-1; /* the next one leads straight into a ride */
  if(p.kind==='run'&&!p.cut&&(p.amb!==1||p.rel)&&et>=P.min&&!(cart&&e+v*4.5<P.holdTo&&et<P.want)&&(et+(cart?23:part>before+after?10:8.5)>P.late||et>=P.want&&!cart&&part<=before+after)){P.min=et+18;P.want=et+r.range(27,36);P.late=et+45;P.holdTo=Math.max(P.holdTo,e+v*(p.lesson?26:16));calmAt=p.t0+p.len/v+11;add({len:even(v*r.range(4.1,4.6)),turn:0,amb:1,must:1,...wave()});return true;}
  // the guardian may come: no ride and no gate before it has had its room
  if(p.kind==='run'&&!p.cut&&(cart?e+v*4.5:e)<P.holdTo&&(cart||part===before+after)&&!lesson){if(cart&&after>1)after--; /* the world gets no longer by it */add({len:len(),turn:side(),...wave()});return true;}
  if(part<before){part++;add(part===before?{len:len(),turn:0,cut:1,amb:p.amb===1?2:0,...wave()}:leg());}
  else if(part===before){part++;const kind=RIDES[rideN++%3],k=clamp(v/18,.9,1.25),m=x=>Math.round(x*k);add({kind,len:even((kind==='flight'?240:kind==='cart'?230:210)*k),...(kind==='chute'?{steps:[{s:m(50),l:m(16),h:7},{s:m(112),l:m(20),h:14,big:1},{s:m(168),l:m(16),h:8}]}:kind==='cart'?{hump:-7,drop:-6}:{hump:5,drop:4})});}
  else if(RIDES.includes(p.kind)&&turnsDone){calmAt=p.t0+p.len/v+9;add({len:even(v*4.1),turn:0,amb:1});}
  else if(part<=before+after){part++;add(part===before+after+1&&p.amb!==1?{len:len(),turn:side(),...wave()}:leg());}
  else{const left=WORLDS.map((_,i)=>i).filter(i=>!seen.includes(i)),pool=left.length>=2?left:WORLDS.map((_,i)=>i).filter(i=>i!==world);const a=pool.splice(Math.floor(r()*pool.length),1)[0],b=pool.splice(Math.floor(r()*pool.length),1)[0];add({kind:'gate',gold:(opt.runs??0)>=3?(r()<.5?-1:1):0,len:even(clamp(v*2.7,44,64)),turn:2,ways:[a,b]});P.stop=true;}
  return true;}
 // the fork is chosen: dir -1 left, 1 right
 P.choose=(S,dir)=>{turnsDone++;S.took=dir;world=S.ways[dir<0?0:1];if(!seen.includes(world))seen.push(world);part=0;P.stop=false;turned=0;part=0;turned=r()<.5?1:-1;add({len:Math.round(clamp(pace(S.d0)*r.range(4.4,5.6),66,120)/2)*2,turn:turned});part=1;return world;};
 // more things on the way while it is run: the guardian's ride
 P.ob=(S,s,kind,lanes,o)=>ob(S,s,kind,lanes,o);
 P.ensure=d=>{while(!L.length||L[L.length-1].d0+L[L.length-1].len<d)if(!next())break;};
 P.at=d=>{for(let i=L.length-1;i>=0;i--)if(d>=L[i].d0)return L[i];return L[0];};
 P.trim=d=>{while(L.length>1&&L[0].d0+L[0].len<d)L.shift();};
 P.ensure(260);return P;}
