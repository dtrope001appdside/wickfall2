// The eleven shapes a find can have, as blossoms (painted) and as inked specimens for the journal.
import {lt,dk,mix,al,leaf} from './pen.js';
const TAU=Math.PI*2;
export const SHAPES=['round','heart','star','feather','long','bell','fan','drop','square','triangle','zigzag'];
// each fits in -10..10 and points upward
export const SHAPE={round:'M0 -9A9 9 0 1 1 -.01 -9Z',heart:'M0 9.4C-14 0 -11 -10 -5 -9.2C-2 -8.8 -.4 -6.8 0 -5C.4 -6.8 2 -8.8 5 -9.2C11 -10 14 0 0 9.4Z',
 star:'M0 -10.4Q1.6 -10 3.2 -4.4Q9.4 -4.6 10 -3Q9.6 -1.4 5 2Q7 8 5.8 9.2Q4 9.4 0 5.8Q-4 9.4 -5.8 9.2Q-7 8 -5 2Q-9.6 -1.4 -10 -3Q-9.4 -4.6 -3.2 -4.4Q-1.6 -10 0 -10.4Z',
 feather:'M-.7 12L-.6 6.4C-2.4 6.3 -3.8 5.2 -4.3 3.2L-2 2.2L-4.7 .6C-5 -1 -4.9 -2.4 -4.6 -3.8C-4 -7.4 -2.2 -10.4 .6 -12.4C3.2 -9.8 4.6 -6.6 4.8 -3.2L2.4 -2.4L4.7 -.6C4.6 .8 4.4 2 4 3C3.2 5.2 2 6.3 .6 6.4L.7 12Z',
 long:'M0 10.4C-4.6 6 -4.6 -6 0 -10.6C4.6 -6 4.6 6 0 10.4Z',bell:'M0 -10.6C1.5 -10.6 1.9 -9.8 1.8 -8.9C4.6 -8 5.2 -5 5.4 -2.4C5.6 1 6.8 4.2 10 6.6Q9.4 8.6 7.2 8Q6.2 10 4.6 9.8Q3.2 9.6 2.3 8.2Q1.4 10.2 0 10.2Q-1.4 10.2 -2.3 8.2Q-3.2 9.6 -4.6 9.8Q-6.2 10 -7.2 8Q-9.4 8.6 -10 6.6C-6.8 4.2 -5.6 1 -5.4 -2.4C-5.2 -5 -4.6 -8 -1.8 -8.9C-1.9 -9.8 -1.5 -10.6 0 -10.6Z',
 fan:'M0 9.4L-10 -2.6Q-9.6 -6.6 -6.6 -5.6Q-6.4 -9.4 -2.8 -7.8Q0 -11.6 2.8 -7.8Q6.4 -9.4 6.6 -5.6Q9.6 -6.6 10 -2.6Z',drop:'M0 -10.6C5 -4 7.6 -.6 7.6 2.8A7.6 7.2 0 0 1 -7.6 2.8C-7.6 -.6 -5 -4 0 -10.6Z',
 square:'M-7.4 -8.8H7.4Q8.8 -8.8 8.8 -7.4V7.4Q8.8 8.8 7.4 8.8H-7.4Q-8.8 8.8 -8.8 7.4V-7.4Q-8.8 -8.8 -7.4 -8.8Z',
 triangle:'M0 -9.8Q1.4 -9.8 2.1 -8.5L10 6.2Q11 8.6 8.6 8.6H-8.6Q-11 8.6 -10 6.2L-2.1 -8.5Q-1.4 -9.8 0 -9.8Z',
 zigzag:'M1.6 -10.8L-7 -4.2Q-7.8 -3.4 -6.8 -2.8L.2 .2L-5.8 3.6Q-6.6 4.3 -5.7 5L2.6 10.8L4.4 8.4L-.8 4.6L6.2 .9Q7.2 .2 6.2 -.6L-1.2 -3.8L3.6 -8.2Z'};
const VEINS={round:'M-5 2Q0 6 5 2M-6 -2Q0 2 6 -2',heart:'M0 -4L0 8M0 2L-5 -5M0 2L5 -5',star:'M0 -9L0 1L8.4 -3M0 1L5 8M0 1L-5 8M0 1L-8.4 -3',feather:'M0 11.8C-.2 4 0 -4 .5 -11.4M0 5.6L-2.8 3.2M0 5.6L2.6 3M0 3.2L-3.4 .2M0 3.2L3.2 0M0 .8L-3.6 -2.4M0 .8L3.5 -2.6M.1 -1.6L-3.3 -4.8M.1 -1.6L3.4 -5M.2 -4L-2.5 -7M.2 -4L2.8 -7.2M.3 -6.4L-1.3 -8.8M.3 -6.4L1.9 -9',long:'M0 9L0 -8M0 3L-2.4 -1M0 3L2.4 -1',bell:'M-8.2 5.6Q0 8 8.2 5.6M-2.4 -7Q-2.8 -1 -4.6 4M2.4 -7Q2.8 -1 4.6 4',fan:'M0 8L-6.6 -5M0 8L0 -9M0 8L6.6 -5M0 8L-3 -7M0 8L3 -7',drop:'M-4 3Q-3.4 6.4 0 7.4',square:'M-5.4 -5.4H5.4V5.4H-5.4ZM-8.6 -8.6L-5.4 -5.4M8.6 -8.6L5.4 -5.4M8.6 8.6L5.4 5.4M-8.6 8.6L-5.4 5.4',triangle:'M0 -4.6L5.6 5.4H-5.6ZM0 -9L0 -4.6M9 7.4L5.6 5.4M-9 7.4L-5.6 5.4',zigzag:'M1.4 -9.2L-5.4 -3.6L2.4 .2L-4.2 4.2L2.8 9.2'};
const pale=c=>c==='#f7f2e6',deep=c=>c==='#2d313d';
export function shape(P,name,c,s=1){P.at(0,0,s,0,()=>{P.vol(SHAPE[name],c,{k:name==='zigzag'?1.7:3.2,tex:14,box:[-10,-10,20,20],dark:pale(c)?.34:.5});if(pale(c))P.line(SHAPE[name],'rgba(92,84,70,.55)',.6);P.line(VEINS[name],pale(c)?'rgba(120,108,88,.5)':al(lt(c,.7),deep(c)?.42:.7),.7);P.fill(name==='zigzag'?P.ell(-2,-6,1.6,.7,-.65):P.ell(-3,-4,1.7,1,-.6),al('#ffffff',.55));});}
// How a shape sits on its plant, and where: the same places as world.plant() in gfx/touch.js, laid flat, so the page shows the plant that grew.
// ring: petals round a heart. stalks: each one on its own little stalk. hang: nodding from small arches. A bell and a triangle join the stem at their narrow end.
export const HABIT={round:'ring',heart:'ring',long:'ring',drop:'ring',fan:'ring',feather:'ring',triangle:'ring',star:'stalks',square:'stalks',zigzag:'stalks',bell:'hang'};
const TURNED=new Set(['bell','triangle']),INKED='#3b2c22',STEM='#5f8a4e';
const clampOpen=v=>v<0?0:v>1?1:v;
// a closed bud, tip up, about 22 tall, standing on 0,0
export function bud(P,c,ink=true){const w=pale(c)?'#fffdf6':c;P.fill('M0 -22C6 -16 7 -7 3.4 -1.6Q0 1 -3.4 -1.6C-7 -7 -6 -16 0 -22Z',w);P.fill('M0 -22C6 -16 7 -7 3.4 -1.6Q1.4 0 0 0Q3.4 -10 0 -22Z',al(dk(c,.4),pale(c)?.16:.34));P.line('M-1.4 -20Q-5 -12 -1 -3M1.2 -19Q4.4 -12 1.4 -3',al(pale(c)?'#8a8474':deep(c)?'#8a93a8':lt(c,.7),.75),.8);
 for(const d of['M0 1C-7 0 -8.4 -6 -7 -12.6C-4.6 -9.6 -2.4 -5 0 1Z','M0 1C7 0 8.4 -6 7 -12.6C4.6 -9.6 2.4 -5 0 1Z','M0 1C-3.4 -2 -2.6 -7 0 -10C2.6 -7 3.4 -2 0 1Z']){P.fill(d,'#7fae62');if(ink)P.line(d,al(INKED,.85),.7);}if(ink)P.line('M-5.4 -11.6C-5.4 -16 -3 -19.6 0 -22C3 -19.6 5.4 -16 5.4 -11.6',al(INKED,.88),.8);}
// one pressed plant on paper: 100 tall, standing on y=0, watercolour under brown ink. count = blossoms 0..12, every one of them can be counted; 0 is a closed bud
export function specimen(P,{c='#2fc07a',shape:sh='round',count=3,grow=1}){const g=P.g,n=Math.max(0,Math.min(12,count??3)),INK=INKED,stem=STEM,own=HABIT[sh]||'ring',wc=pale(c)?'#fffdf6':c,brown=c==='#96592f';
 const H=n<=8?1.15:1+Math.min(1.1,n*.075),tall=n===0?1.62:n===1?1.96:n>8?H+.42:own==='hang'?1.86:own==='stalks'?H+(n<4?.92:n<6?.94:.96):1.86,U=Math.min(52,own==='hang'&&n>1?44:52,97/tall),top={x:.1,y:H};
 const X=[0,-.06,.03,.1],pt=t=>{const q=Math.min(2.999,t*3),i=q|0,f=q-i,a=X[Math.max(0,i-1)],b=X[i],d=X[i+1],e=X[Math.min(3,i+2)];return[(b+(d-a)*f*.5+(2*a-5*b+4*d-e)*f*f*.5+(3*b-a-3*d+e)*f*f*f*.5)*U,-t*H*U];};
 const line=b=>{let d='';for(let i=0;i<=20;i++){const p=pt(b*i/20);d+=(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2);}return d;};
 for(let i=0;i<5;i++)P.line(`M0 0q${(i-2)*3} 3 ${(i-2)*5.4} ${7-Math.abs(i-2)}`,al(INK,.5),.6);
 P.line(line(grow),al(stem,.6),3.2);P.line(line(grow),INK,.8);
 const wash=(d,col,w=.8)=>{const p=new Path2D(d),wh=pale(col)||col==='#fffdf6',green=col===stem;P.fill(p,al(col,wh?.95:deep(col)?.72:brown&&!green?.78:green?.5:.6));g.save();g.translate(.5,.4);P.fill(p,al(col,.4));g.restore();g.save();g.clip(p);g.lineWidth=sh==='zigzag'?1:2.2;g.strokeStyle=wh?'rgba(130,140,150,.4)':al(dk(col,.3),.34);g.stroke(p);g.restore();P.line(p,al(INK,.88),w);};
 // a cup of leaves at the foot
 const lf=clampOpen(grow*3);if(lf>0)[[-.72,.5],[.74,.52],[-.4,.6],[.42,.58],[.02,.64]].forEach(([a,l],i)=>P.at(0,-.02*U,lf,a,()=>{const L=l*U,w=.13*U;wash(`M0 0C${-w*1.3} ${-L*.3} ${-w} ${-L*.72} 0 ${-L}C${w} ${-L*.72} ${w*1.3} ${-L*.3} 0 0Z`,stem,.7);P.line(`M0 0L0 ${-L*.86}`,al(INK,.45),.4);}));
 const vein=deep(c)?al('#f3e4c0',.45):brown?al('#f3dfc0',.5):al(INK,.42);
 // the shape round its middle, or grown from its narrow end at x,y. size as in the world
 const mid=(x,y,a,s)=>{const k=s*U/20;if(k<=.02)return;P.at(x*U,-y*U,k,a,()=>{wash(SHAPE[sh],wc,.8/k);P.line(VEINS[sh],vein,.45/k);});};
 const from=(x,y,a,s,lift=0)=>{const q=lift+s*.5;mid(x+Math.sin(a)*q,y+Math.cos(a)*q,a+(TURNED.has(sh)?Math.PI:0),s);};
 const stalk=(x,y,o=1)=>{const mx=(top.x+x)/2,my=top.y+(y-top.y)*.6+.05,cx=2*mx-(top.x+x)/2,cy=2*my-(top.y+y)/2,d=`M${top.x*U} ${-top.y*U}Q${cx*U} ${-cy*U} ${(top.x+(x-top.x)*o)*U} ${-(top.y+(y-top.y)*o)*U}`;P.line(d,al(stem,.6),2);P.line(d,al(INK,.9),.6);};
 const open=clampOpen((grow-.62)/.38),heart=()=>{const h=.15*U*open,x=top.x*U,y=-top.y*U;wash(`M${x-h} ${y}A${h} ${h} 0 1 1 ${x+h} ${y}A${h} ${h} 0 1 1 ${x-h} ${y}Z`,c==='#ffdc2e'||c==='#ff7d26'?'#8a5a34':'#f0a92a',.7);for(let i=0;i<7;i++)P.fill(P.ell(x+(P.R()-.5)*h*1.2,y+(P.R()-.5)*h*1.2,.55,.55),al(INK,.55));};
 if(n===0){if(open>0)P.at(top.x*U,-(H-.03)*U,open*U*.46/22,.09,()=>bud(P,c));return;}
 if(n>8){for(let i=0;i<n;i++){const t=.3+.7*(i/(n-1));if(t>grow+.001)continue;const[x,y]=pt(t),last=i===n-1,a=last?0:(i%2?-1:1)*(1.45-.5*i/n);from(x/U,-y/U,a,(own==='ring'?.5:own==='hang'?.44:.4)-.17*(i/n),own==='ring'?.05:.12);}return;}
 if(open<=0)return;
 if(n===1){from(top.x,top.y-.1,.06,.85*open);return;}
 if(own==='hang'){const two=n>4,at=[];for(let i=0;i<n;i++){const row=two?i%2:0,m=two?(row?n>>1:(n+1)>>1):n,j=two?i>>1:i,q=m>1?j/(m-1)*2-1:0;at.push([top.x+q*(row?.42:.72),top.y+(row?.62:.26)-q*q*.16,q,row]);}
  for(const[x,y]of at)stalk(x,y,open);if(open>.4)for(const r of[1,0])for(const[x,y,q,row]of at)if(row===r)from(x,y,Math.PI-q*.16,(n<4?.56:.46)*(open-.4)/.6);return;}
 if(own==='stalks'){const s=n<4?.54:n<6?.46:.4,R=n<4?.36:n<6?.44:.52,at=[];for(let i=0;i<n;i++){const a=n<4?(i/(n-1)-.5)*1.9:i/n*TAU;at.push([a,top.x+Math.sin(a)*(R+s*.5)*open,top.y+Math.cos(a)*(R+s*.5)*open]);}for(const[,x,y]of at)stalk(x,y);for(const[a,x,y]of at)mid(x,y,a*(n<4?.4:sh==='star'?1:0),s*open);heart();return;}
 const s=n<4?.62:.56;for(const odd of[0,1])for(let i=0;i<n;i++)if(i%2===odd)from(top.x,top.y,i/n*TAU,s*open,.1);heart();
}
