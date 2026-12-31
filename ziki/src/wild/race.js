// Race yourself: the best trip through a chapter runs along as a light. The clock counts only the time of the rules, so that a slowed world costs nobody a second.
import {smooth,clamp,damp} from '../core/util.js';
import {level} from './levels.js';
import {play} from './bot.js';
export const EACH=.25,MEDALS=[[1.6,'#e09a63'],[1.3,'#dfe9f2'],[1.1,'#ffd23f'],[1.02,'#8ff3ff']];
const PACE=[8.5,8.74,8.92,9.2,9.19,9.12]; // metres a second of a trip without a single mistake, chapter by chapter
export const par=(c,end)=>end/PACE[c],times=(c,end)=>MEDALS.map(m=>Math.ceil(par(c,end)*m[0])),medalOf=(c,end,t)=>{const l=times(c,end);return t<=l[3]?4:t<=l[2]?3:t<=l[1]?2:t<=l[0]?1:0;};
export const clock=t=>{const s=Math.max(0,Math.floor(t*10+1e-6)/10),m=Math.floor(s/60);return m+':'+String((s-m*60).toFixed(1)).padStart(4,'0');};
// ---- the sprints: three stretches of every chapter, about forty seconds each. From and to are resting places; s is the time of a run without a mistake
export const LEGS=[[[0,13,43],[15,28,43.5],[34,44,37]],[[0,13,41],[18,34,46.7],[37,47,35.3]],[[0,13,38.6],[15,29,43.6],[34,45,37.7]],[[0,12,37.8],[14,28,46.2],[30,41,38.7]],[[0,12,40.8],[16,27,40.9],[29,41,39]],[[0,14,41.8],[16,26,37.8],[27,38,37.7]]];
const LEGM=[1.5,1.28,1.1,.985];// three rivals: whoever beats one meets a faster one, and in the end the own best trip
export const RIVALS=[1.24,1.12,1.02];
export const legTimes=(c,k)=>LEGM.map(m=>Math.ceil(LEGS[c][k][2]*m)),legMedal=(c,k,t)=>{const l=legTimes(c,k);return t<=l[3]?4:t<=l[2]?3:t<=l[1]?2:t<=l[0]?1:0;};
// whoever has no time yet runs against a light that knows the way, and takes it a little slower than it could
export function rival(c,k,SLOW=RIVALS[0]){const[a,z]=LEGS[c][k],L=level(c,1),r=recorder();L.end=L.perches[z].x;const R=play(L,{seed:1,max:90,step:S=>r.step(S)},a),n=r.p.length/2,p=[];for(let i=0;i<n*SLOW;i++){const q=Math.min(n-1.001,i/SLOW),j=Math.floor(q),f=q-j;for(const o of[0,1])p.push(Math.round(r.p[j*2+o]*(1-f)+r.p[j*2+2+o]*f));}return{v:1,t:R.time*SLOW,p,bot:true};}
// the quarters of a race: gates of light in the picture, and at each one how far ahead or behind
export function createSplits(x0,x1){const xs=[.25,.5,.75,1].map(k=>x0+(x1-x0)*k),S={xs,i:0,flash:0,gap:0,at:[],pass(G,t,x){if(S.i<4&&x>=xs[S.i]){S.gap=G.gap(t,x);S.at.push(S.gap);S.i++;S.flash=1.7;return S.i;}return 0;}};return S;}
export function drawSplits(ui,S,G,screen,dt,reduced){const g=ui.g,u=ui.u;for(let i=S.i;i<4;i++){screen(S.xs[i],0,B);const x=B.x;if(x<-60*u||x>ui.W+60*u)continue;const last=i===3,w=(last?26:16)*u,c=last?'255,226,122':'140,232,255',l=g.createLinearGradient(x-w,0,x+w,0);l.addColorStop(0,`rgba(${c},0)`);l.addColorStop(.5,`rgba(${c},.5)`);l.addColorStop(1,`rgba(${c},0)`);g.fillStyle=l;g.fillRect(x-w,ui.H*.16,w*2,ui.H*.62);
   if(last){const z=9*u;for(let a=0;a<2;a++)for(let q=0;q<Math.ceil(ui.H*.62/z);q++){g.fillStyle=(a+q)%2?'rgba(255,255,255,.85)':'rgba(16,32,44,.8)';g.fillRect(x+(a-1)*z,ui.H*.16+q*z,z,z);}}
   else{g.fillStyle='rgba(12,40,56,.85)';g.beginPath();g.arc(x,ui.H*.2,17*u,0,7);g.fill();g.lineWidth=2.5*u;g.strokeStyle='#9be8ff';g.stroke();ui.text(String(i+1),x,ui.H*.2+1,{size:19*u,weight:700,align:'center'});}}
 if(S.flash>0&&S.i<4){S.flash-=dt;const a=Math.abs(S.gap),up=S.gap<=0,k=smooth(S.flash*3),z=reduced?1:1+.5*Math.max(0,(S.flash-1.5)/.2),s='\u2066'+(a<.05?'±0.0':(up?'−':'+')+a.toFixed(1))+'\u2069';g.save();g.globalAlpha=k;g.translate(ui.W/2,ui.H*(ui.portrait?.27:.32));g.scale(z,z);ui.path(-74*u,-28*u,148*u,56*u,28*u);g.fillStyle=up?'rgba(16,110,72,.92)':'rgba(170,62,34,.92)';g.fill();g.lineWidth=2.5*u;g.strokeStyle='#fff';g.stroke();ui.text(s,0,2*u,{size:36*u,weight:700,align:'center'});g.restore();}}
// what is kept of a trip: a point every quarter of a second, in tenths of a metre
export function recorder(old){const p=old?[...old]:[];return{p,step(S){while(p.length/2<=S.t/EACH)p.push(Math.round(S.x*10),Math.round(S.y*10));}};}
export function createGhost(r){shown=0;pass=0;const p=r.p,n=p.length/2,far=new Float32Array(n);let m=-1e9,near=0;for(let i=0;i<n;i++)far[i]=m=Math.max(m,p[i*2]/10);
 const G={r,at(t,o){const q=clamp(t/EACH,0,n-1.001),i=Math.floor(q),k=q-i;o.x=(p[i*2]*(1-k)+p[i*2+2]*k)/10;o.y=(p[i*2+1]*(1-k)+p[i*2+3]*k)/10;return o;},
  // seconds behind (+) or before (-) the light: how long ago, or in how long, it is where Ziki is
  gap(t,x){while(near<n-1&&far[near]<x)near++;while(near>0&&far[near-1]>=x)near--;const a=near?far[near-1]:far[0],b=far[near],k=b>a?clamp((x-a)/(b-a)):0;return t-Math.max(0,near-1+k)*EACH;}};return G;}
const A={x:0,y:0},A2={x:0,y:0},B={x:0,y:0},A0=(G,t)=>G.at(t,A);
// the rival is a chameleon, too, made of light: tail, back, crest, legs that run, and one bright eye. One unit is one metre
function cham(g,run){const l=g.createLinearGradient(-.8,-.5,.9,.4);l.addColorStop(0,'rgba(60,170,255,.55)');l.addColorStop(1,'rgba(205,250,255,.92)');g.strokeStyle=l;g.fillStyle=l;g.lineCap=g.lineJoin='round';
 for(const[X,p]of[[-.34,0],[.30,.5],[-.24,.5],[.40,0]]){const a=Math.sin(run+p*6.28)*.55;g.lineWidth=.13;g.beginPath();g.moveTo(X,.18);g.lineTo(X+Math.sin(a)*.22,.38);g.lineTo(X+Math.sin(a)*.42+.06,.52-Math.max(0,Math.cos(run+p*6.28))*.14);g.stroke();}
 g.lineWidth=.16;g.beginPath();g.moveTo(-.5,.05);g.bezierCurveTo(-.95,.1,-1.25,-.1,-1.2,-.42);g.bezierCurveTo(-1.16,-.7,-.78,-.68,-.8,-.42);g.bezierCurveTo(-.82,-.28,-.98,-.3,-.97,-.42);g.stroke();
 g.beginPath();g.moveTo(-.62,.08);g.bezierCurveTo(-.5,-.5,.25,-.52,.45,-.34);g.quadraticCurveTo(.5,-.78,.72,-.74);g.quadraticCurveTo(1.02,-.5,1.14,-.16);g.quadraticCurveTo(1.0,.08,.62,.1);g.bezierCurveTo(.3,.36,-.4,.36,-.62,.08);g.closePath();g.fill();g.lineWidth=.05;g.strokeStyle='rgba(255,255,255,.95)';g.stroke();
 g.fillStyle='rgba(255,255,255,.96)';g.beginPath();g.arc(.76,-.33,.19,0,7);g.fill();g.fillStyle='#0d3550';g.beginPath();g.arc(.81,-.33,.095,0,7);g.fill();}
export function drawGhost(ui,G,t,screen,reduced,me){const g=ui.g,u=ui.u;G.at(t,A);screen(A.x,A.y+.45,B);const x=B.x;let y=B.y;screen(me.x,me.y+.45,B);/* on top of Ziki it steps back, so that both can be told apart */const close=clamp((Math.hypot(x-B.x,y-B.y)/u-14)/70),y0=y;y-=(1-close)*38*u;/* side by side it runs above Ziki, never on top */g.save();g.globalAlpha=.72+.28*close;
 if(x>-20&&x<ui.W+20){g.lineCap='round';g.lineJoin='round';g.globalCompositeOperation='lighter';
  let ax=x,ay=y;for(let i=1;i<=14;i++){G.at(Math.max(0,t-i*.055),A);screen(A.x,A.y+.45,B);const k=1-i/15;g.strokeStyle=`rgba(120,220,255,${.5*k*k})`;g.lineWidth=17*u*k;g.beginPath();const by=B.y-(y0-y);g.moveTo(ax,ay);g.lineTo(B.x,by);g.stroke();ax=B.x;ay=by;}
  // its size is the size of Ziki in the picture
  screen(A0(G,t).x+1,A.y+.45,B);const m=Math.max(9*u,Math.abs(B.x-x))*1.12;G.at(Math.max(0,t-.1),A);const dy=G.at(t,A2).y-A.y,run=reduced?0:t*13;g.globalCompositeOperation='source-over';g.save();g.translate(x,y);g.rotate(clamp(-dy*.45,-.6,.6));g.scale(m,m);
  const c=g.createRadialGradient(0,0,0,0,0,1.7);c.addColorStop(0,'rgba(120,225,255,.42)');c.addColorStop(1,'rgba(70,180,255,0)');g.fillStyle=c;g.beginPath();g.arc(0,0,1.7,0,7);g.fill();cham(g,run);g.restore();}
 else{const s=x>0?1:-1,px=s>0?ui.W-ui.safe.r-20*u:ui.safe.l+20*u,py=clamp(y,ui.H*.34,ui.H*.62);g.fillStyle='rgba(8,24,30,.6)';g.beginPath();g.arc(px,py,14*u,0,7);g.fill();g.strokeStyle='#9be8ff';g.lineWidth=3.4*u;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(px-3*s*u,py-6*u);g.lineTo(px+4*s*u,py);g.lineTo(px-3*s*u,py+6*u);g.stroke();}g.restore();}
let shown=0,pass=0;
// when Ziki goes past the light: 1 once, for the sound and the word
export const passed=()=>{const v=pass===2;if(v)pass=0;return v;};
export function drawClock(ui,t,gap,y,dt){const g=ui.g,u=Math.min(1.25,ui.u),x=ui.W/2;shown=damp(shown,gap,8,dt);if(t>2){if(gap>.2)pass=1;else if(gap<-.12&&pass===1)pass=2;}g.save();g.direction='ltr';ui.text(clock(t),x,y,{size:23*u,weight:700,align:'center',shadow:'rgba(4,16,22,.7)'});
 if(t>2){const a=Math.abs(shown),s='\u2066'+(a<.1?'':shown>0?'+':'−')+(a<.1?0:a).toFixed(1)+'\u2069',z=16*u,w=58*u;ui.path(x-w/2,y+15*u,w,21*u,10.5*u);g.fillStyle=a<.1?'rgba(20,48,60,.85)':shown>0?'rgba(150,52,30,.85)':'rgba(16,110,72,.88)';g.fill();ui.text(s,x,y+26*u,{size:z,weight:700,align:'center'});}g.restore();}
