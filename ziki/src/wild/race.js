// Race yourself: the best trip through a chapter runs along as a light. The clock counts only the time of the rules, so that a slowed world costs nobody a second.
import {smooth,clamp,damp} from '../core/util.js';
export const EACH=.25,MEDALS=[[1.6,'#e09a63'],[1.3,'#dfe9f2'],[1.1,'#ffd23f']];
const PACE=[8.5,8.74,8.92,9.2,9.19,9.12]; // metres a second of a trip without a single mistake, chapter by chapter
export const par=(c,end)=>end/PACE[c],times=(c,end)=>MEDALS.map(m=>Math.ceil(par(c,end)*m[0])),medalOf=(c,end,t)=>{const l=times(c,end);return t<=l[2]?3:t<=l[1]?2:t<=l[0]?1:0;};
export const clock=t=>{const s=Math.max(0,Math.floor(t*10+1e-6)/10),m=Math.floor(s/60);return m+':'+String((s-m*60).toFixed(1)).padStart(4,'0');};
// what is kept of a trip: a point every quarter of a second, in tenths of a metre
export function recorder(){const p=[];return{p,step(S){while(p.length/2<=S.t/EACH)p.push(Math.round(S.x*10),Math.round(S.y*10));}};}
export function createGhost(r){const p=r.p,n=p.length/2,far=new Float32Array(n);let m=-1e9,near=0;for(let i=0;i<n;i++)far[i]=m=Math.max(m,p[i*2]/10);
 const G={r,at(t,o){const q=clamp(t/EACH,0,n-1.001),i=Math.floor(q),k=q-i;o.x=(p[i*2]*(1-k)+p[i*2+2]*k)/10;o.y=(p[i*2+1]*(1-k)+p[i*2+3]*k)/10;return o;},
  // seconds behind (+) or before (-) the light: how long ago, or in how long, it is where Ziki is
  gap(t,x){while(near<n-1&&far[near]<x)near++;while(near>0&&far[near-1]>=x)near--;const a=near?far[near-1]:far[0],b=far[near],k=b>a?clamp((x-a)/(b-a)):0;return t-Math.max(0,near-1+k)*EACH;}};return G;}
const A={x:0,y:0},B={x:0,y:0};
export function drawGhost(ui,G,t,screen,reduced,me){const g=ui.g,u=ui.u;G.at(t,A);screen(A.x,A.y+.45,B);const x=B.x,y=B.y;screen(me.x,me.y+.45,B);/* on top of Ziki it steps back, so that both can be told apart */const close=clamp((Math.hypot(x-B.x,y-B.y)/u-14)/46);g.save();g.globalAlpha=.5+.5*close;
 if(x>-20&&x<ui.W+20){g.lineCap='round';g.lineJoin='round';g.globalCompositeOperation='lighter';
  let ax=x,ay=y;for(let i=1;i<=14;i++){G.at(Math.max(0,t-i*.055),A);screen(A.x,A.y+.45,B);const k=1-i/15;g.strokeStyle=`rgba(120,220,255,${.5*k*k})`;g.lineWidth=17*u*k;g.beginPath();g.moveTo(ax,ay);g.lineTo(B.x,B.y);g.stroke();ax=B.x;ay=B.y;}
  const r=(24+(reduced?0:2*Math.sin(t*7)))*u,c=g.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,'rgba(255,255,255,.95)');c.addColorStop(.28,'rgba(170,240,255,.8)');c.addColorStop(1,'rgba(70,180,255,0)');g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.globalCompositeOperation='source-over';
  // two eyes: it is somebody
  g.fillStyle='#0d3550';for(const e of[1,9]){g.beginPath();g.ellipse(x+e*u,y-1.5*u,2.5*u,3.9*u,0,0,7);g.fill();}}
 else{const s=x>0?1:-1,px=s>0?ui.W-ui.safe.r-20*u:ui.safe.l+20*u,py=clamp(y,ui.H*.34,ui.H*.62);g.fillStyle='rgba(8,24,30,.6)';g.beginPath();g.arc(px,py,14*u,0,7);g.fill();g.strokeStyle='#9be8ff';g.lineWidth=3.4*u;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(px-3*s*u,py-6*u);g.lineTo(px+4*s*u,py);g.lineTo(px-3*s*u,py+6*u);g.stroke();}g.restore();}
let shown=0;
export function drawClock(ui,t,gap,y,dt){const g=ui.g,u=Math.min(1.25,ui.u),x=ui.W/2;shown=damp(shown,gap,8,dt);g.save();g.direction='ltr';ui.text(clock(t),x,y,{size:23*u,weight:700,align:'center',shadow:'rgba(4,16,22,.7)'});
 if(t>2){const a=Math.abs(shown),s='\u2066'+(a<.05?'':shown>0?'+':'−')+a.toFixed(1)+'\u2069',z=16*u,w=58*u;ui.path(x-w/2,y+15*u,w,21*u,10.5*u);g.fillStyle=shown>.05?'rgba(150,52,30,.85)':'rgba(16,110,72,.88)';g.fill();ui.text(s,x,y+26*u,{size:z,weight:700,align:'center'});}g.restore();}
