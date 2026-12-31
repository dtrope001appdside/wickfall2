// Everything Little paints on the flat canvas: cards, hand pads, the phone turning over, the hint hand, the quiet night.
import {COLOURS,INK} from '../core/colours.js';
import {clamp,smooth,lerp} from '../core/util.js';
import {draw as picture} from '../field/pictures.js';
import {pen} from '../field/art/pen.js';
import {ziki} from '../field/art/things.js';
const TAU=Math.PI*2;
export const mix=(a,b,k)=>{const h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),x=h(a),y=h(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,'0')).join('');};
const shades={};for(const c in COLOURS){const h=COLOURS[c];shades[c]={hex:h,pale:mix(h,'#ffffff',.72),soft:mix(h,'#ffffff',.42),deep:mix(h,'#1b1440',.34)};}
export const shade=c=>shades[c]||shades.green;
export function dropShape(g,x,y,r){g.beginPath();g.moveTo(x,y-r*1.45);g.bezierCurveTo(x+r*.35,y-r*.85,x+r,y-r*.35,x+r,y+r*.2);g.arc(x,y+r*.2,r,0,Math.PI);g.bezierCurveTo(x-r,y-r*.35,x-r*.35,y-r*.85,x,y-r*1.45);g.closePath();}
export function paintDrop(g,x,y,r,c,glow=0){const s=shade(c);if(glow){const q=g.createRadialGradient(x,y,r*.4,x,y,r*2.6);q.addColorStop(0,s.hex+'99');q.addColorStop(1,s.hex+'00');g.fillStyle=q;g.fillRect(x-r*2.7,y-r*2.7,r*5.4,r*5.4);}
 dropShape(g,x,y,r);const q=g.createLinearGradient(x-r,y-r,x+r,y+r);q.addColorStop(0,s.soft);q.addColorStop(.45,s.hex);q.addColorStop(1,s.deep);g.fillStyle=q;g.fill();
 g.save();g.translate(x-r*.42,y-r*.05);g.rotate(.45);g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(0,0,r*.14,r*.34,0,0,TAU);g.fill();g.restore();}
// a wash of paint with a wet, uneven edge
export function wash(g,x,y,rx,ry,seed=1,wob=.07){g.beginPath();for(let i=0;i<=40;i++){const a=i/40*TAU,k=1+wob*(Math.sin(a*3+seed*2.1)+.7*Math.sin(a*5+seed*4.7)+.5*Math.sin(a*8+seed));const px=x+Math.cos(a)*rx*k,py=y+Math.sin(a)*ry*k;i?g.lineTo(px,py):g.moveTo(px,py);}g.closePath();}
// a painted card. cx,cy = middle; w,h = its full size, and scale makes it smaller, so the painting is made once and stays sharp
export function card(ui,m,cx,cy,w,h,{rot=0,scale=1,alpha=1,time=0,on=0,lift=0,seed=1}={}){const g=ui.g,s=shade(m.colour);if(alpha<=0||scale<=.01)return;const r=Math.min(w,h)*.13,b=Math.min(w,h)*.035,f=Math.min(w,h)*.062,X=-w/2,Y=-h/2;
 g.save();g.globalAlpha*=alpha;g.translate(cx,cy);g.rotate(rot);g.scale(scale,scale);
 g.fillStyle='rgba(20,16,40,.16)';ui.path(X-3,Y+6+lift,w+6,h+4,r+3);g.fill();g.fillStyle='rgba(20,16,40,.24)';ui.path(X+3,Y+10+lift,w-6,h-2,r);g.fill();
 ui.path(X,Y,w,h,r);g.fillStyle='#fffaf0';g.fill();
 if(on>0){ui.path(X-3,Y-3,w+6,h+6,r+3);g.lineWidth=10*on;g.strokeStyle='#fffaf0';g.stroke();}
 ui.path(X+b,Y+b,w-2*b,h-2*b,r-b);const q=g.createLinearGradient(X,Y,X+w*.3,Y+h);q.addColorStop(0,s.soft);q.addColorStop(.5,s.hex);q.addColorStop(1,mix(s.hex,'#1b1440',.14));g.fillStyle=q;g.fill();
 const i=b+f;picture(g,m.pic,0,0,Math.min(w,h)-2*i,{w:w-2*i,h:h-2*i,r:Math.max(4,r-i*.8)});
 const d=Math.min(w,h)*.098,dy=h/2-d*.55,bob=1+.05*Math.sin(time*2.4+seed)+.08*on*Math.sin(time*5);g.fillStyle='#fffaf0';g.beginPath();g.arc(0,dy,d*1.72,0,TAU);g.fill();g.save();g.translate(0,dy+d*.1);g.scale(bob,bob);paintDrop(g,0,0,d,m.colour);g.restore();
 g.restore();}
export function tick(ui,x,y,r,down,time){const g=ui.g,k=(1+.05*Math.sin(time*4))*(down?.93:1);g.save();g.translate(x,y);g.scale(k,k);
 g.fillStyle='rgba(20,16,40,.3)';g.beginPath();g.arc(0,r*.12,r,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();const q=g.createLinearGradient(0,-r,0,r);q.addColorStop(0,'#4fdc92');q.addColorStop(1,'#1fa767');g.fillStyle=q;g.beginPath();g.arc(0,0,r*.88,0,TAU);g.fill();
 g.lineCap=g.lineJoin='round';g.lineWidth=r*.24;g.strokeStyle='#fff';g.beginPath();g.moveTo(-r*.4,r*.02);g.lineTo(-r*.1,r*.34);g.lineTo(r*.44,-r*.3);g.stroke();g.restore();}
// an open hand print. size is the height; mirrored for the left side
export function hand(g,x,y,size,fill,{flip=1,rot=0,line=null}={}){const s=size/100;g.save();g.translate(x,y);g.rotate(rot);g.scale(s*flip,s);
 const F=[[-21,-14,-27,-41,13],[-7,-18,-9,-52,13.5],[8,-17,10,-49,13],[21,-9,27,-35,11.5]];
 g.lineCap='round';const pass=(c,e)=>{g.strokeStyle=g.fillStyle=c;for(const f of F){g.lineWidth=f[4]+e;g.beginPath();g.moveTo(f[0],f[1]);g.lineTo(f[2],f[3]);g.stroke();}
  g.lineWidth=14+e;g.beginPath();g.moveTo(-20,18);g.quadraticCurveTo(-36,12,-43,-4);g.stroke();g.beginPath();g.moveTo(-28-e/2,-12);g.bezierCurveTo(-30-e/2,26,-20,44+e/2,2,44+e/2);g.bezierCurveTo(26,44+e/2,32+e/2,20,28+e/2,-10);g.quadraticCurveTo(0,-26-e/2,-28-e/2,-12);g.fill();};
 if(line)pass(line,9);pass(fill,0);g.restore();}
export function pad(ui,x,y,r,size,c,{on=0,p=0,time=0,flip=1,seed=1}={}){const g=ui.g,s=shade(c),k=1+(on?-.04:.025*Math.sin(time*2.6+seed));g.save();g.translate(x,y);g.scale(k,k);
 g.fillStyle='rgba(20,16,40,.28)';wash(g,0,r*.07,r,r,seed,.03);g.fill();g.fillStyle='#fffaf0';wash(g,0,0,r,r,seed,.03);g.fill();
 const q=g.createRadialGradient(0,0,r*.1,0,0,r*.9);q.addColorStop(0,on?s.soft:s.pale);q.addColorStop(1,on?s.hex:s.soft);g.fillStyle=q;wash(g,0,0,r*.88,r*.88,seed+2,.035);g.fill();
 if(on){for(let i=0;i<3;i++){const a=(time*.9+i/3)%1;g.globalAlpha=(1-a)*.5;g.lineWidth=4;g.strokeStyle='#fff';g.beginPath();g.arc(0,0,r*(.5+a*.7),0,TAU);g.stroke();}g.globalAlpha=1;}
 hand(g,0,r*.05,size,on?'#fff':s.hex,{flip,line:on?s.deep:'#fffdf6'});
 if(p>0){g.lineCap='round';g.lineWidth=r*.12;g.strokeStyle='#fff';g.beginPath();g.arc(0,0,r*.98,-Math.PI/2,-Math.PI/2+TAU*p);g.stroke();g.lineWidth=r*.075;g.strokeStyle=s.hex;g.beginPath();g.arc(0,0,r*.98,-Math.PI/2,-Math.PI/2+TAU*p);g.stroke();}
 g.restore();}
// the phone turns over and lies down. t runs 0..1 and rests at both ends
export function phone(ui,x,y,s,t,time){const g=ui.g,k=smooth((t-.22)/.42),a=k*Math.PI,c=Math.cos(a),back=c<0,sx=Math.max(.05,Math.abs(c)),lift=Math.sin(a)*s*.2,dn=smooth((t-.6)/.18);
 g.save();g.translate(x,y);
 // the table: a warm round of wood with a cloth
 g.fillStyle='rgba(20,16,40,.25)';g.beginPath();g.ellipse(0,s*.5,s*1.02,s*.27,0,0,TAU);g.fill();let q=g.createLinearGradient(0,s*.2,0,s*.72);q.addColorStop(0,'#ffd9a0');q.addColorStop(1,'#d98f55');g.fillStyle=q;g.beginPath();g.ellipse(0,s*.44,s,s*.25,0,0,TAU);g.fill();
 g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(0,s*.42,s*.72,s*.17,0,0,TAU);g.fill();
 g.fillStyle='rgba(70,36,20,'+(.12+.22*dn)+')';g.beginPath();g.ellipse(0,s*.43,s*(.3+.2*dn),s*(.06+.05*dn),0,0,TAU);g.fill();
 // lying down = squeezed flat
 const flat=lerp(1,.34,dn);g.translate(0,lerp(-s*.2-lift,s*.33,dn));g.scale(sx,flat);g.rotate(lerp(-.06,.0,dn));const w=s*.62,h=s*1.12;
 if(dn>0){g.fillStyle='#1c2440';ui.path(-w/2,-h/2+s*.09/flat*dn*.6,w,h,s*.11);g.fill();}
 ui.path(-w/2,-h/2,w,h,s*.11);g.fillStyle=back?'#4a63c8':'#1c2440';g.fill();
 if(back){q=g.createLinearGradient(-w/2,-h/2,w/2,h/2);q.addColorStop(0,'#7f98f5');q.addColorStop(1,'#4a5fc4');ui.path(-w/2+3,-h/2+3,w-6,h-6,s*.1);g.fillStyle=q;g.fill();ui.path(w*.08,-h/2+h*.06,w*.32,w*.32,s*.06);g.fillStyle='#33428e';g.fill();g.fillStyle='#10183a';for(const d of [.16,.32]){g.beginPath();g.arc(w*d,-h/2+h*.06+w*(d+.0),w*.06,0,TAU);g.fill();}}
 else{ui.path(-w/2+s*.045,-h/2+s*.045,w-s*.09,h-s*.09,s*.075);q=g.createLinearGradient(0,-h/2,0,h/2);q.addColorStop(0,'#ffe9a8');q.addColorStop(1,'#86d8a8');g.fillStyle=q;g.fill();sleepy(g,0,h*.06,w*.36,time);}
 g.restore();
 if(t>.8){const z=clamp((t-.8)/.2);g.save();g.globalAlpha*=Math.sin(z*Math.PI);zed(g,x+s*.42,y+s*.05-z*s*.4,s*.17);zed(g,x+s*.62,y-s*.12-z*s*.45,s*.11);g.restore();}}
function zed(g,x,y,s){g.lineWidth=s*.34;g.lineCap=g.lineJoin='round';for(const [c,w] of [['rgba(30,24,64,.5)',.5],['#fff',.28]]){g.strokeStyle=c;g.lineWidth=s*w;g.beginPath();g.moveTo(x-s/2,y-s/2);g.lineTo(x+s/2,y-s/2);g.lineTo(x-s/2,y+s/2);g.lineTo(x+s/2,y+s/2);g.stroke();}}
// z z z: three of them rise from a sleeper, one after another, swaying and growing. x,y = where the breath comes from, s = size of the biggest
export function zeds(g,x,y,s,time,a=1,dir=1){if(a<=.01)return;g.save();for(let i=0;i<3;i++){const q=(time*.21+i/3)%1,k=.35+.65*q;g.save();g.globalAlpha=a*Math.min(1,q*5)*(1-smooth(clamp((q-.62)/.38)));g.translate(x+dir*(s*(.15+1.15*q)+Math.sin(time*1.1+i*2.1)*s*.16),y-s*3.6*q);g.rotate(Math.sin(time*.9+i*2)*.14);zed(g,0,0,s*k);g.restore();}g.restore();}
// a round sleepy chameleon face
export function sleepy(g,x,y,r,time=0,col='#8fd3b0'){const b=1+.03*Math.sin(time*1.6);g.save();g.translate(x,y);g.scale(b,b);g.fillStyle=mix(col,'#1b1440',.22);g.beginPath();g.moveTo(-r*.55,-r*.6);g.quadraticCurveTo(-r*.1,-r*1.55,r*.5,-r*.62);g.closePath();g.fill();
 g.fillStyle=col;g.beginPath();g.ellipse(0,0,r,r*.82,0,0,TAU);g.fill();for(const e of [-1,1]){g.fillStyle=mix(col,'#ffffff',.35);g.beginPath();g.arc(e*r*.52,-r*.18,r*.34,0,TAU);g.fill();g.strokeStyle=INK;g.lineWidth=r*.07;g.lineCap='round';g.beginPath();g.arc(e*r*.52,-r*.2,r*.17,.35,Math.PI-.35);g.stroke();}
 g.strokeStyle=INK;g.beginPath();g.arc(0,r*.12,r*.42,.45,Math.PI-.45);g.stroke();g.fillStyle='rgba(255,120,120,.4)';for(const e of [-1,1]){g.beginPath();g.arc(e*r*.68,r*.2,r*.13,0,TAU);g.fill();}g.restore();}
// a pointing hand for "do this with your finger"
export function finger(g,x,y,s,press=0){g.save();g.translate(x,y);g.rotate(-.28);g.scale(s/100*(1-press*.08),s/100*(1-press*.08));g.lineCap=g.lineJoin='round';
 const sh=(c,e)=>{g.strokeStyle=g.fillStyle=c;g.lineWidth=22+e;g.beginPath();g.moveTo(0,12);g.lineTo(0,62);g.stroke();g.lineWidth=20+e;for(const [a,b] of [[19,56],[37,60],[53,67]]){g.beginPath();g.moveTo(a,b);g.lineTo(a,b+18);g.stroke();}
  g.lineWidth=18+e;g.beginPath();g.moveTo(-8,84);g.lineTo(-24,66);g.stroke();g.beginPath();g.roundRect(-11-e/2,60-e/2,75+e,52+e,22);g.fill();};
 g.globalAlpha*=.3;g.save();g.translate(4,7);sh('#1b1440',10);g.restore();g.globalAlpha/=.3;sh('#2a2350',9);sh('#fff',0);g.strokeStyle='#d9d3ea';g.lineWidth=3;for(const a of [28,45]){g.beginPath();g.moveTo(a,62);g.lineTo(a,82);g.stroke();}g.restore();}
export function pointLine(g,x0,y0,x1,y1,n,time,hex,grow){for(let i=1;i<=n;i++){const k=((i+(time*3)%1)/(n+1)),x=lerp(x0,x1,k),y=lerp(y0,y1,k)-Math.sin(k*Math.PI)*0;g.globalAlpha=Math.sin(k*Math.PI)*grow;g.fillStyle='#fff';g.beginPath();g.arc(x,y,9-4*k,0,TAU);g.fill();g.fillStyle=hex;g.beginPath();g.arc(x,y,6.2-3*k,0,TAU);g.fill();}g.globalAlpha=1;}
export function caption(ui,s,a,y){if(!s||a<=.01)return;const g=ui.g,z=Math.max(17,16.5*ui.u),W=Math.min(ui.W-28-ui.safe.l-ui.safe.r,640*ui.u);ui.font(z,600);const L=g.measureText(s).width+34<=W?[s]:ui.wrap(s,W-34,z,600,'Fredoka'),n=L.length;ui.font(z,600);const w=Math.min(W,Math.max(...L.map(l=>g.measureText(l).width))+34),h=z*(2.05+(n-1)*1.22),x=ui.W/2-w/2,y0=y<ui.H/2?y-z:y+z-h;g.save();g.globalAlpha=a;ui.path(x,y0,w,h,z*1.02);g.fillStyle='rgba(22,18,48,.8)';g.fill();L.forEach((l,i)=>ui.text(l,ui.W/2,y0+h/2+1+(i-(n-1)/2)*z*1.22,{size:z,align:'center',max:w-24}));g.restore();}
// the quiet end: Ziki sleeps in the real picture; this only lays the evening round it, with a moon that looks on
export function night(ui,a,time,s){const g=ui.g,W=ui.W,H=ui.H;g.save();g.globalAlpha=a;const w=W>H*1.12,mx=w?W*.5:W*.6,my=w?H*.2:H*.16,r=Math.min(W,H)*.085;
 let q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'rgba(10,14,48,.62)');q.addColorStop(.42,'rgba(16,20,62,.14)');q.addColorStop(.75,'rgba(14,16,50,.06)');q.addColorStop(1,'rgba(9,10,34,.86)');g.fillStyle=q;g.fillRect(0,0,W,H);
 for(let i=0;i<34;i++){const x=(Math.sin(i*127.1)*43758.5%1+1)%1*W,y=(Math.sin(i*311.7)*24634.6%1+1)%1*H*.36;g.globalAlpha=a*(.3+.35*Math.sin(time*.6+i*2.3)**2);g.fillStyle='#fff6d8';g.beginPath();g.arc(x,y,.8+(i%4)*.4,0,TAU);g.fill();}
 g.globalAlpha=a;q=g.createRadialGradient(mx,my,r*.6,mx,my,r*5);q.addColorStop(0,'rgba(255,236,190,.34)');q.addColorStop(1,'rgba(255,236,190,0)');g.fillStyle=q;g.fillRect(0,0,W,H);g.fillStyle='#ffeec2';g.beginPath();g.arc(mx,my,r,.35*Math.PI,1.62*Math.PI);g.quadraticCurveTo(mx-r*.35,my-r*.1,mx+r*Math.cos(.35*Math.PI),my+r*Math.sin(.35*Math.PI));g.fill();
 if(s)ui.text(s,W/2,H-ui.safe.b-30*ui.u,{size:17*ui.u,weight:500,align:'center',color:'rgba(255,244,220,.8)',max:W-48});g.restore();}
// in the dark there is always a small warm breath, so nobody ever meets a dead screen
export function ember(ui,x,y,r,a,time,c){const g=ui.g,b=.5+.5*Math.sin(time*.95),R=r*(1+.18*b),q=g.createRadialGradient(x,y,0,x,y,R),s=shade(c);g.save();g.globalAlpha=a*(.5+.5*b);q.addColorStop(0,s.soft+'66');q.addColorStop(.5,s.hex+'2e');q.addColorStop(1,s.hex+'00');g.fillStyle=q;g.fillRect(x-R,y-R,R*2,R*2);g.restore();}
// Ziki's foot against the glass: two bundles of toes, soft pads. on = a finger has just met it
export function paw(g,x,y,s,time,a=1,on=0){g.save();g.globalAlpha*=a;g.translate(x,y);for(let i=0;i<2;i++){const k=(time*.55+i/2)%1;g.globalAlpha=a*(1-k)*.8;g.lineWidth=s*.05;g.strokeStyle='#fff';g.beginPath();g.arc(0,0,s*(.5+k*.55),0,TAU);g.stroke();}
 g.globalAlpha=a;const k=1+.05*Math.sin(time*4)+on*.2;g.scale(k*s/100,k*s/100);g.lineCap='round';
 const toes=[[-34,-20,12],[-17,-31,12.5],[12,-33,12],[28,-24,12],[37,-8,11]],pass=(c,e)=>{g.strokeStyle=g.fillStyle=c;for(const [x0,y0,x1,y1,w] of [[-4,16,-21,-13,33],[4,16,20,-12,36]]){g.lineWidth=w+e;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();}for(const [x,y,r] of toes){g.beginPath();g.arc(x,y,r+e/2,0,TAU);g.fill();}g.beginPath();g.ellipse(0,26,21+e/2,19+e/2,0,0,TAU);g.fill();};
 g.save();g.globalAlpha=a*.3;g.translate(2,6);pass('#1b1440',8);g.restore();pass('#4c5b73',8);pass('#d3dbe6',0);g.fillStyle='#f4f7fb';for(const [x,y,r] of toes){g.beginPath();g.arc(x,y,r*.62,0,TAU);g.fill();}g.fillStyle='#f3b9c6';for(const [x,y,rx,ry,q] of [[-17,-5,8,12,-.45],[18,-4,10,12,.5],[0,24,11,9,0]]){g.beginPath();g.ellipse(x,y,rx,ry,q,0,TAU);g.fill();}g.restore();}
// paint that lands on the glass, holds a moment and runs down. list: {x,y,r,t0,seed}, t = seconds since the splash
export function splats(g,list,t,c){const s=shade(c);for(const p of list){const a=t-p.t0;if(a<=0||a>2.1)continue;const k=a<.16?a/.16:1,pop=k*(1+.35*Math.sin(Math.min(1,a/.3)*Math.PI)),run=smooth((a-.25)/1.6),al=1-smooth((a-1)/.55);g.save();g.globalAlpha=al;g.translate(p.x,p.y);const r=p.r*pop;
  g.fillStyle=s.hex;wash(g,0,0,r,r*.94,p.seed,.16);g.fill();for(let i=0;i<5;i++){const an=p.seed*2+i*1.26,d=r*(1.25+.2*Math.sin(p.seed+i*3));g.beginPath();g.arc(Math.cos(an)*d,Math.sin(an)*d,r*(.1+.05*(i%3)),0,TAU);g.fill();}
  g.lineCap='round';g.strokeStyle=s.hex;for(const [dx,w,l] of [[-.35,.2,1.5],[.25,.26,2.2]]){g.lineWidth=r*w;g.beginPath();g.moveTo(dx*r,r*.4);g.lineTo(dx*r,r*(.6+l*run));g.stroke();}
  g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(-r*.35,-r*.4,r*.2,r*.12,-.6,0,TAU);g.fill();g.restore();}}
// four-pointed stars that light up round something new, then go
export function twinkle(g,x,y,r,t,c){const s=shade(c);g.save();for(let i=0;i<7;i++){const q=(t-.1*i)/(i%3===0?1.5:1.05);if(q<=0||q>=1)continue;const a=i*2.4+.4,d=r*(i?.75+.35*(i%3):.1),k=Math.sin(q*Math.PI),z=r*(i?.3+.14*(i%2):.62)*k;g.save();g.translate(x+Math.cos(a)*d*.7,y+Math.sin(a)*d*1.15);g.rotate(q*.7+i);
  for(const [m,f] of [[1.45,s.hex],[1,'#fffdf0']]){g.fillStyle=f;g.globalAlpha=k*(m>1?.75:1);g.beginPath();for(let j=0;j<8;j++){const b=j*Math.PI/4,l=(j%2?.26:1)*z*m;g.lineTo(Math.cos(b)*l,Math.sin(b)*l);}g.closePath();g.fill();}g.restore();}g.restore();}
// small painted answers from the sleeper: 0 zeds, 1 the phone lies down, 2 two pairs of feet walk off, 3 a moon
export function aside(ui,k,x,y,s,time){const g=ui.g;g.save();g.translate(x,y);g.fillStyle='rgba(20,16,40,.35)';g.beginPath();g.arc(0,s*.04,s*.54,0,TAU);g.fill();g.fillStyle=['#5b67b8','#ffe2b0','#bfe8b4','#2b3377'][k];g.beginPath();g.arc(0,0,s*.5,0,TAU);g.fill();g.lineWidth=s*.05;g.strokeStyle='#fffaf0';g.stroke();g.beginPath();g.arc(0,0,s*.47,0,TAU);g.clip();
 if(k===0){for(let i=0;i<3;i++){const q=(time*.35+i/3)%1;g.globalAlpha=Math.sin(q*Math.PI);zed(g,-s*.16+q*s*.34,s*.26-q*s*.52,s*(.13+.13*q));}}
 else if(k===1)phone(ui,0,-s*.05,s*.42,(time*.24)%1,time);
 else if(k===2){for(let i=0;i<6;i++){const q=(time*.5)%6,on=clamp(q-i+1.2)*(1-smooth(q-5));if(on<=0)continue;const u=i/5,px=lerp(-s*.28,s*.24,u),py=lerp(s*.3,-s*.26,u);g.globalAlpha=on;foot(g,px-s*.07+(i%2)*s*.08,py+(i%2)*s*.07,s*.17,'#4a7f5a');foot(g,px+s*.13+(i%2)*s*.05,py+s*.1+(i%2)*s*.05,s*.1,'#e0704f');}}
 else{g.fillStyle='#ffeec2';g.beginPath();g.arc(-s*.02,0,s*.24,.35*Math.PI,1.62*Math.PI);g.quadraticCurveTo(-s*.12,0,s*.09,s*.214);g.fill();for(const [a,b,p] of [[.2,-.2,0],[.28,.12,2],[-.3,-.28,4]]){g.globalAlpha=.5+.5*Math.sin(time*1.6+p);g.beginPath();g.arc(a*s,b*s,s*.03,0,TAU);g.fill();}}
 g.restore();}
function foot(g,x,y,s,c){g.save();g.translate(x,y);g.rotate(.75);g.fillStyle=c;g.beginPath();g.ellipse(0,-s*.22,s*.27,s*.36,0,0,TAU);g.fill();g.beginPath();g.ellipse(0,s*.36,s*.2,s*.22,0,0,TAU);g.fill();g.restore();}
// a small control for the grown-up: nothing happens on a tap, a ring closes while it is held
export function mark(ui,id,x,y,icon,label,small,store,dt,a){const g=ui.g,z=88,p=a>.8?ui.hold(id,x-z/2,y-z/2,z,z,label,store,dt,2):0,r=21;g.save();g.globalAlpha=a*(ui.isDown(id)?1:.72);g.fillStyle='rgba(16,14,40,.6)';g.beginPath();g.arc(x,y-8,r,0,TAU);g.fill();g.lineWidth=2;g.strokeStyle='rgba(255,250,240,.75)';g.stroke();icon(g,x,y-8);
 const tz=12*Math.max(1,ui.u);ui.font(tz,500,'Rubik');const tw=Math.min(z+8,g.measureText(small).width)+14;ui.path(x-tw/2,y+25-tz*.8,tw,tz*1.6,tz*.8);g.fillStyle='rgba(16,14,40,.6)';g.fill();ui.text(small,x,y+25.5,{size:tz,weight:500,fam:'Rubik',align:'center',max:z+8,color:'#fffaf0'});if(p>0){g.lineWidth=5;g.lineCap='round';g.strokeStyle='#ffd86b';g.beginPath();g.arc(x,y-8,r+4,-Math.PI/2,-Math.PI/2+TAU*p);g.stroke();}g.restore();return p>=1;}
export const deckIcon=(g,x,y)=>{for(let i=0;i<3;i++){g.save();g.translate(x+(i-1)*8,y+Math.abs(i-1)*2.4);g.rotate((i-1)*.28);g.beginPath();g.roundRect(-5.5,-8,11,16,3);g.fillStyle=['#ffc531','#ff7fb6','#3d7bff'][i];g.fill();g.lineWidth=1.5;g.strokeStyle='#fffaf0';g.stroke();g.restore();}};
export const doneIcon=(g,x,y)=>{g.lineWidth=4;g.lineCap=g.lineJoin='round';g.strokeStyle='#8ff0b4';g.beginPath();g.moveTo(x-8,y+1);g.lineTo(x-2,y+7);g.lineTo(x+9,y-7);g.stroke();};
// three other pictures: a small fan of cards inside an arrow that goes round
export function more(g,x,y,r,time,down){const k=(1+.03*Math.sin(time*2.6))*(down?.92:1);g.save();g.translate(x,y);g.scale(k,k);g.fillStyle='rgba(20,16,40,.3)';g.beginPath();g.arc(0,r*.12,r,0,TAU);g.fill();g.fillStyle='#fffaf0';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
 g.save();g.rotate(Math.sin(time*1.3)*.16);g.lineWidth=r*.13;g.lineCap='round';g.strokeStyle='#ff9f43';g.fillStyle='#ff9f43';for(const a of[0,Math.PI]){g.save();g.rotate(a);g.beginPath();g.arc(0,0,r*.76,-2.7,-.75);g.stroke();g.translate(Math.cos(-.55)*r*.76,Math.sin(-.55)*r*.76);g.rotate(1.0);g.beginPath();g.moveTo(r*.2,0);g.lineTo(-r*.14,-r*.19);g.lineTo(-r*.14,r*.19);g.closePath();g.fill();g.restore();}g.restore();
 g.scale(r/21,r/21);deckIcon(g,0,-1);g.restore();}
// the note under a picture: the whole thing to do, small, for the grown-up
export function note(ui,s,title,x,y,w,h,a){if(a<=.02||h<20)return;const g=ui.g;let z=Math.max(12.5,13.5*ui.u);const p=11,tz=z*.8;while(z>10&&ui.para(s,0,0,w-2*p,{size:z,lh:1.28,draw:false})+tz*1.4+p*1.3>h)z*=.95;const th=ui.para(s,0,0,w-2*p,{size:z,lh:1.28,draw:false}),bh=th+tz*1.4+p*1.3;
 g.save();g.globalAlpha*=a;ui.path(x,y+3,w,bh,14);g.fillStyle='rgba(20,16,40,.25)';g.fill();ui.path(x,y,w,bh,14);g.fillStyle='rgba(255,250,240,.95)';g.fill();const R=ui.mx(0)!==0;ui.text(title,R?x+w-p:x+p,y+p*.6+tz*.6,{size:tz,weight:600,fam:'Rubik',color:'#7a7396'});ui.para(s,x+p,y+p*.6+tz*1.4,w-2*p,{size:z,lh:1.28,color:INK});g.restore();}
// back to the three: the other two pictures, waiting, with an arrow
export function backBadge(g,x,y,r,flip){g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.fillStyle='rgba(20,16,40,.3)';g.beginPath();g.arc(0,r*.12,r,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.fillStyle='#ff9f43';g.beginPath();g.arc(0,0,r*.84,0,TAU);g.fill();g.lineWidth=r*.2;g.lineCap=g.lineJoin='round';g.strokeStyle='#fff';g.beginPath();g.moveTo(r*.42,r*.36);g.bezierCurveTo(r*.6,-r*.3,0,-r*.36,-r*.4,-r*.12);g.stroke();g.beginPath();g.moveTo(-r*.14,-r*.48);g.lineTo(-r*.44,-r*.1);g.lineTo(-r*.04,r*.16);g.stroke();g.restore();}

// one painted Ziki in one colour, kept
const kept=new Map(),CLEAR='rgba(0,0,0,0)';function self(c,px){const id=c+px;let k=kept.get(id);if(!k){if(kept.size>14)kept.clear();k=document.createElement('canvas');k.width=k.height=px;const q=k.getContext('2d');q.scale(px/72,px/72);q.translate(34,55);ziki(pen(q,5),0,0,1,{c,crest:mix(c,'#6a3f2a',.32),iris:'#7a4a28',young:true,scarf:null,look:[.3,-.8],bands:[CLEAR,CLEAR,CLEAR,CLEAR,CLEAR]});kept.set(id,k);}return k;}
// a soap bubble with a wish in it: pale, a drop falls, and colour runs from nose to tail. tx,ty = where the thinker's head is
export function wish(ui,x,y,r,tx,ty,t,colours,a){if(r<4)return;const g=ui.g,P=3.4,n=Math.floor(t/P),q=(t/P)%1,c=colours[n%colours.length],s=shade(c),px=Math.min(420,Math.ceil(r*3.4/40)*40);g.save();g.globalAlpha=a;
 const far=Math.hypot(tx-x,ty-y)||1,sx=x+(tx-x)/far*r*1.12,sy=y+(ty-y)/far*r*1.12;for(const [k,m] of [[.25,.15],[.72,.1]]){const bx=lerp(sx,tx,k),by=lerp(sy,ty,k),br=r*m*(1+.06*Math.sin(t*3+k*9));g.fillStyle='rgba(255,252,244,.94)';g.beginPath();g.arc(bx,by,br,0,TAU);g.fill();g.lineWidth=2;g.strokeStyle='rgba(40,60,110,.28)';g.stroke();}
 g.fillStyle='rgba(20,30,60,.16)';g.beginPath();g.arc(x,y+r*.07,r*1.02,0,TAU);g.fill();const w=g.createRadialGradient(x-r*.3,y-r*.4,r*.1,x,y,r);w.addColorStop(0,'#ffffff');w.addColorStop(.7,'#fbf6ea');w.addColorStop(1,'#d9e6f2');g.fillStyle=w;wash(g,x,y,r,r,2+t*.25,.014);g.fill();g.lineWidth=2.5;g.strokeStyle='rgba(255,255,255,.95)';g.stroke();g.save();g.clip();
 const z=r*1.72,X=x-z*.5,Y=y-z*.44,hop=q>.36&&q<.6?Math.sin((q-.36)/.24*Math.PI)*r*.09:0,run=smooth((q-.34)/.2),fade=smooth((q-.9)/.1);
 g.fillStyle='rgba(40,60,100,.14)';g.beginPath();g.ellipse(x,y+r*.6,r*.52,r*.08,0,0,TAU);g.fill();g.drawImage(self('#f3e4cf',px),X,Y-hop,z,z);
 if(run>0){g.save();g.globalAlpha=a*(1-fade);g.beginPath();g.arc(x+z*.2,y-z*.12-hop,z*1.02*run,0,TAU);g.clip();g.drawImage(self(s.hex,px),X,Y-hop,z,z);g.restore();
  if(q<.62)for(let i=0;i<7;i++){const u=(q-.34)/.28,an=i*.9+.3;g.globalAlpha=a*(1-u);paintDrop(g,x+z*.16+Math.cos(an)*r*.8*u,y-z*.2-Math.sin(an)*r*.6*u,r*.06,c);}g.globalAlpha=a;}
 if(q<.36){const u=clamp(q/.34);paintDrop(g,x+z*.16,lerp(y-r*1.35,y-z*.26,u*u),r*.17,c,.6);}
 g.restore();g.fillStyle='rgba(255,255,255,.9)';g.save();g.translate(x-r*.6,y-r*.56);g.rotate(-.75);g.beginPath();g.ellipse(0,0,r*.2,r*.07,0,0,TAU);g.fill();g.restore();g.restore();}
