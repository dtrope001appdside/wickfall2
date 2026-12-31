// The one hand behind every picture: light from the upper left, warm in the light, cool in the shade.
// All pictures are painted in a space whose short side is 100; the longer side simply shows more.
import {rng} from '../../core/util.js';
const cache=new Map();
export const rgb=h=>{let c=cache.get(h);if(!c){const s=h.length===4?'#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3]:h;c=[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));cache.set(h,c);}return c;};
export const mix=(a,b,t)=>{const A=rgb(a),B=rgb(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');};
export const al=(h,a)=>{const c=rgb(h);return`rgba(${c[0]},${c[1]},${c[2]},${a})`;};
export const lt=(c,t=.3)=>mix(c,'#ffedbd',t), dk=(c,t=.3)=>mix(c,'#0b2536',t);
const TAU=Math.PI*2;
export function pen(g,seed=1){
 const R=rng(seed), P={g,R,
  at(x,y,s,rot,f){g.save();g.translate(x,y);if(rot)g.rotate(rot);if(Array.isArray(s))g.scale(s[0],s[1]);else if(s!==1)g.scale(s,s);f(P);g.restore();},
  lin(x0,y0,x1,y1,...st){const l=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>Array.isArray(c)?l.addColorStop(c[0],c[1]):l.addColorStop(i/(st.length-1),c));return l;},
  rad(x,y,r,...st){const l=g.createRadialGradient(x,y,0,x,y,r);st.forEach((c,i)=>Array.isArray(c)?l.addColorStop(c[0],c[1]):l.addColorStop(i/(st.length-1),c));return l;},
  fill(d,c){g.fillStyle=c;g.fill(typeof d==='string'?new Path2D(d):d);},
  line(d,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.stroke(typeof d==='string'?new Path2D(d):d);},
  rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);},
  glow(x,y,r,c,a=.6){g.fillStyle=P.rad(x,y,r,al(c,a),[.45,al(c,a*.32)],al(c,0));g.fillRect(x-r,y-r,r*2,r*2);},
  shade(x,y,rx,ry,a=.35,c='#0b2536'){g.save();g.translate(x,y);g.scale(1,ry/rx);g.fillStyle=P.rad(0,0,rx,al(c,a),[.55,al(c,a*.55)],al(c,0));g.fillRect(-rx,-rx,rx*2,rx*2);g.restore();},
  // a solid thing: base colour, a lit edge on the upper left, a cool edge on the lower right
  vol(d,c,{k=3,light=.55,dark=.5,tex=0,box=null,inside=null,fill=null}={}){
   const p=typeof d==='string'?new Path2D(d):d;g.fillStyle=fill||c;g.fill(p);g.save();g.clip(p);g.lineJoin='round';
   if(tex&&box)P.dabs(box[0],box[1],box[2],box[3],tex,c);
   inside?.(P);
   for(let i=3;i>0;i--){g.save();g.translate(-k*.26*i,-k*.3*i);g.lineWidth=k*.62*i;g.strokeStyle=al(dk(c,.72),dark*.3);g.stroke(p);g.restore();}
   for(let i=2;i>0;i--){g.save();g.translate(k*.17*i,k*.2*i);g.lineWidth=k*.36*i;g.strokeStyle=al(lt(c,.75),light*.42);g.stroke(p);g.restore();}
   g.restore();return P;},
  dabs(x,y,w,h,n,c,a=.22){for(let i=0;i<n;i++){const X=x+R()*w,Y=y+R()*h,l=1.5+R()*4,t=R()*.9-.45;g.strokeStyle=al(R()<.5?lt(c,.5):dk(c,.45),a*(.4+R()*.6));g.lineWidth=.5+R()*1.5;g.lineCap='round';g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+l*.5,Y+t*l-.6,X+l,Y+t*l);g.stroke();}},
  ell(x,y,rx,ry,rot=0){const p=new Path2D();p.ellipse(x,y,rx,ry,rot,0,TAU);return p;},
  rr(x,y,w,h,r){r=Math.min(r,w/2,h/2);return new Path2D(`M${x+r} ${y}H${x+w-r}Q${x+w} ${y} ${x+w} ${y+r}V${y+h-r}Q${x+w} ${y+h} ${x+w-r} ${y+h}H${x+r}Q${x} ${y+h} ${x} ${y+h-r}V${y+r}Q${x} ${y} ${x+r} ${y}Z`);},
  poly(...a){let s='';for(let i=0;i<a.length;i+=2)s+=(i?'L':'M')+a[i]+' '+a[i+1];return new Path2D(s+'Z');},
  // a rounded limb or cord along points, thick to thin
  limb(d,c,w){const p=typeof d==='string'?new Path2D(d):d;P.line(p,dk(c,.42),w);g.save();g.translate(-w*.07,-w*.08);P.line(p,c,w*.8);g.translate(-w*.13,-w*.14);P.line(p,al(lt(c,.6),.75),w*.22);g.restore();}
 };
 return P;
}

// ---- plants ----
const LEAF={oval:(l,w)=>`M0 0C${-w*.9} ${-l*.18} ${-w*.8} ${-l*.75} 0 ${-l}C${w*.8} ${-l*.75} ${w*.9} ${-l*.18} 0 0Z`,
 lance:(l,w)=>`M0 0C${-w*.7} ${-l*.3} ${-w*.42} ${-l*.8} 0 ${-l}C${w*.42} ${-l*.8} ${w*.7} ${-l*.3} 0 0Z`,
 round:(l,w)=>`M0 0C${-w*1.5} ${l*.06} ${-w*1.25} ${-l*.95} 0 ${-l}C${w*1.25} ${-l*.95} ${w*1.5} ${l*.06} 0 0Z`,
 heart:(l,w)=>`M0 0C${-w*.6} ${l*.3} ${-w*1.5} ${l*.02} ${-w} ${-l*.42}C${-w*.7} ${-l*.75} ${-w*.2} ${-l*.8} 0 ${-l}C${w*.2} ${-l*.8} ${w*.7} ${-l*.75} ${w} ${-l*.42}C${w*1.5} ${l*.02} ${w*.6} ${l*.3} 0 0Z`,
 lobed:(l,w)=>{const k=[[.5,.16],[.34,.24],[1,.38],[.5,.46],[.92,.68],[.4,.72]];let a='M0 0',b='';for(const[x,y]of k)a+=`Q${-w*x*.9} ${-l*(y-.1)} ${-w*x} ${-l*y}`;a+=`Q${-w*.3} ${-l*.9} 0 ${-l}Q${w*.3} ${-l*.9} ${w*k[5][0]} ${-l*k[5][1]}`;for(let i=4;i>=0;i--)b+=`Q${w*k[i+1][0]*.8} ${-l*(k[i][1]+.03)} ${w*k[i][0]} ${-l*k[i][1]}`;return a+b+'Z';}};
// a leaf from its stalk at 0,0 to its tip at 0,-l: one half in light, one in shade
export function leaf(P,x,y,l,w,rot,c,{type='oval',veins=true,stalk=0,soft=false}={}){const g=P.g;P.at(x,y,1,rot,()=>{const d=new Path2D(LEAF[type](l,w));
 if(stalk)P.line(`M0 0Q1 ${stalk*.5} 0 ${stalk}`,dk(c,.3),Math.max(.6,w*.12));
 g.fillStyle=P.lin(-w,-l,w,0,lt(c,.28),c,dk(c,.3));g.fill(d);g.save();g.clip(d);
 g.fillStyle=al(dk(c,.6),.24);g.beginPath();g.moveTo(0,l*.2);g.quadraticCurveTo(w*.12,-l*.5,0,-l*1.1);g.lineTo(w*2,-l*1.1);g.lineTo(w*2,l*.3);g.fill();
 if(!soft){g.lineWidth=w*.1;g.strokeStyle=al(lt(c,.8),.5);g.save();g.translate(w*.05,w*.05);g.stroke(d);g.restore();}
 if(veins){g.lineCap='round';g.strokeStyle=al(lt(c,.65),.55);g.lineWidth=Math.max(.25,w*.07);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(w*.1,-l*.5,0,-l*.97);g.stroke();g.lineWidth=Math.max(.2,w*.035);
  for(let i=1;i<7;i++){const y0=-l*i*.13;for(const s of[-1,1]){g.beginPath();g.moveTo(w*.05,y0);g.quadraticCurveTo(s*w*.45,y0-l*.08,s*w*1.1,y0-l*.22);g.stroke();}}}
 g.restore();});}
// a mass of leaves, dark at the back and lit at the front
export function clump(P,x,y,rx,ry,c,n=60,s=5){const R=P.R;P.fill(P.ell(x,y,rx*.92,ry*.9),dk(c,.45));
 for(let i=0;i<n;i++){const t=i/n,a=R()*TAU,q=Math.sqrt(R()),px=x+Math.cos(a)*rx*q*(1-.12*t),py=y+Math.sin(a)*ry*q*(1-.12*t)-ry*.08*t,li=.5-((px-x)/rx*.45+(py-y)/ry*.6),k=li*.75+t*.35-.2;
  P.at(px,py,1,a*.6+R()*1.2,()=>{P.g.fillStyle=k>.42?lt(c,(k-.42)*.85):dk(c,(.42-k)*.95);P.g.beginPath();P.g.ellipse(0,0,s*(.55+R()*.5),s*(.28+R()*.2),0,0,TAU);P.g.fill();});}}
export function tree(P,x,y,h,c='#3f9a63',bark='#7a5238',s=1){const w=h*.075*s;P.vol(`M${x-w*1.6} ${y}Q${x-w*.7} ${y-h*.12} ${x-w*.7} ${y-h*.6}L${x+w*.7} ${y-h*.6}Q${x+w*.7} ${y-h*.12} ${x+w*1.8} ${y}Z`,bark,{k:w*.7,tex:14,box:[x-w,y-h*.6,w*2,h*.6]});
 clump(P,x-h*.16,y-h*.62,h*.2,h*.16,dk(c,.12),50,h*.05);clump(P,x+h*.17,y-h*.64,h*.2,h*.17,dk(c,.16),50,h*.05);clump(P,x,y-h*.79,h*.26,h*.21,c,90,h*.052);}
export function grass(P,x0,x1,y,h,c,n=60){const g=P.g,R=P.R;g.lineCap='round';for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),b=y+R()*h*.5,l=h*(.4+R()*.7),t=(R()-.5)*h*.7;g.strokeStyle=al(R()<.55?lt(c,.15+R()*.35):dk(c,R()*.4),.85);g.lineWidth=.35+R()*.7;g.beginPath();g.moveTo(x,b);g.quadraticCurveTo(x+t*.2,b-l*.6,x+t,b-l);g.stroke();}}
export function cloud(P,x,y,s,c='#fff6e2'){const b=[[0,0,9],[-9,2,6.5],[9,2.4,7],[-4,-5,7],[5,-4.4,6.4],[-15,4,4],[16,4.4,4.2]];P.g.save();P.g.translate(x,y);P.g.scale(s,s);const d=new Path2D();for(const[a,e,r]of b){d.moveTo(a+r,e);d.arc(a,e,r,0,TAU);}
 P.g.fillStyle=P.lin(0,-12,0,9,c,mix(c,'#9fc3d6',.45));P.g.fill(d);for(const[a,e,r]of b){P.g.fillStyle=P.rad(a-r*.3,e-r*.4,r,al('#ffffff',.55),al('#ffffff',0));P.g.beginPath();P.g.arc(a,e,r,0,TAU);P.g.fill();}P.g.restore();}

// ---- places ---- e = {L,T,R,B}: the edges of the picture in picture units
export function sky(P,e,kind='golden'){const C={golden:['#2f8fa3','#8fcdb8','#ffe2a0','#ffc978'],day:['#3f9fce','#8fd3dd','#e9f3d2','#fff0c0'],dusk:['#27335e','#7a5a8c','#f08f6e','#ffc27a'],night:['#0d1c3a','#1c3157','#2f5575','#4c7c86'],rain:['#456f80','#7fa3a6','#b9cbb9','#d6d8bd']}[kind];
 P.rect(e.L,e.T,e.R-e.L,e.B-e.T,P.lin(0,e.T,0,Math.min(e.B,92),...C));return C;}
export function hills(P,e,y,amp,c,seed=1){let d=`M${e.L} ${e.B}`;for(let x=e.L;x<=e.R+4;x+=4)d+=`L${x} ${(y+Math.sin(x*.045+seed)*amp+Math.sin(x*.11+seed*2.3)*amp*.4).toFixed(2)}`;P.fill(d+`L${e.R+4} ${e.B}Z`,P.lin(0,y-amp,0,y+amp*4,lt(c,.18),dk(c,.12)));}
export function farTrees(P,e,y,c,n=16,h=16){const R=P.R;for(let i=0;i<n;i++){const x=e.L+(i+R()*.8)*(e.R-e.L)/n,s=h*(.6+R()*.7);P.g.fillStyle=mix(c,'#fff0c0',R()*.12);P.g.beginPath();P.g.ellipse(x,y-s*.6,s*.42,s*.55,0,0,TAU);P.g.ellipse(x+s*.3,y-s*.4,s*.32,s*.4,0,0,TAU);P.g.fill();}P.fill(`M${e.L} ${y-h*.3}H${e.R}V${e.B}H${e.L}Z`,P.lin(0,y-h*.3,0,y+h*.6,c,dk(c,.18)));}
export function ground(P,e,y,c,tuft=90){P.rect(e.L,y,e.R-e.L,e.B-y,P.lin(0,y,0,e.B,lt(c,.3),c,dk(c,.38)));P.dabs(e.L,y,e.R-e.L,e.B-y,90,c,.28);if(tuft)grass(P,e.L,e.R,y+1,5,c,tuft);}
export function wood(P,e,c='#8a5b3c'){sky(P,e,'golden');farTrees(P,e,60,'#79b79a',18,34);farTrees(P,e,66,'#4b9580',16,30);}
export function room(P,e,{wall='#3f8f92',floor='#b9794c',y=66,win=true}={}){P.rect(e.L,e.T,e.R-e.L,y-e.T,P.lin(e.L,e.T,e.R,y,lt(wall,.34),wall,dk(wall,.38)));P.dabs(e.L,e.T,e.R-e.L,y-e.T,70,wall,.12);
 P.rect(e.L,y,e.R-e.L,e.B-y,P.lin(0,y,0,e.B,lt(floor,.1),dk(floor,.35)));const g=P.g;g.strokeStyle=al(dk(floor,.6),.35);g.lineWidth=.5;for(let i=-9;i<20;i++){g.beginPath();g.moveTo(50+(i*13-50)*.8,y);g.lineTo(50+(i*13-50)*1.9,y+45);g.stroke();}
 P.rect(e.L,y-2.6,e.R-e.L,2.8,lt(wall,.55));P.rect(e.L,y+.1,e.R-e.L,1.1,al('#0b2536',.3));
 if(win){g.save();g.globalAlpha=.34;P.fill(P.poly(8,12,34,8,44,50,16,56),'#ffe9a8');P.fill(P.poly(20,y,52,y,74,y+30,30,y+30),'#ffe9a8');g.globalAlpha=.5;P.line('M21 10L30 53M12 34L39 29',al(wall,.8),1.6);g.restore();}}
export function table(P,e,{c='#b87545',y=52,back='#2d7a7c'}={}){P.rect(e.L,e.T,e.R-e.L,e.B-e.T,P.lin(e.L,e.T,e.R,y,lt(back,.42),back,dk(back,.4)));for(let i=0;i<16;i++)P.glow(e.L+P.R()*(e.R-e.L),e.T+P.R()*(y-e.T),4+P.R()*10,P.R()<.6?'#ffe2a0':'#9fe0c0',.28);
 P.rect(e.L,y,e.R-e.L,e.B-y,P.lin(0,y,0,e.B,lt(c,.34),c,dk(c,.36)));const g=P.g;for(let i=0;i<26;i++){const Y=y+P.R()**1.4*(e.B-y);g.strokeStyle=al(P.R()<.5?dk(c,.4):lt(c,.4),.26);g.lineWidth=.3+P.R()*.8;g.beginPath();g.moveTo(e.L,Y);g.bezierCurveTo(20,Y+P.R()*4-2,70,Y+P.R()*4-2,e.R,Y);g.stroke();}
 P.rect(e.L,y,e.R-e.L,.9,al('#fff0c0',.5));}
// big quiet leaves in the corners nearest to us, then light, brush marks and a cool rim: this ties every picture together
export function finish(P,e,{leaves=1,c='#14514f',shaft=true,vig=.42,corner='lr'}={}){const g=P.g,s=1;
 if(shaft){g.save();g.globalCompositeOperation='screen';for(const[x,w,a]of[[8,16,.16],[34,9,.1],[56,14,.08]]){g.fillStyle=P.lin(0,e.T,0,e.B,al('#ffe6a0',a),al('#ffe6a0',0));g.fill(P.poly(e.L+x-10,e.T-2,e.L+x+w-10,e.T-2,e.L+x+w+42,e.B,e.L+x+22,e.B));}g.restore();}
 g.save();g.globalAlpha=.6;P.dabs(e.L,e.T,e.R-e.L,e.B-e.T,46,'#7fa58c',.1);g.restore();
 if(leaves){const q=(x,y,r,l,w,t,cc)=>leaf(P,x,y,l*s,w*s,r,cc,{type:t,soft:true});
  if(corner.includes('l')){q(e.L-3,e.B+4,.15,34,8,'lance',dk(c,.35));q(e.L-4,e.B+2,.75,36,9,'lance',c);q(e.L-2,e.B+5,1.2,30,8,'lance',dk(c,.2));}
  if(corner.includes('r')){q(e.R+4,e.T-6,-2.5,30,10,'oval',dk(c,.25));q(e.R+6,e.T+4,-1.95,30,9,'oval',c);}
  if(leaves>1){q(e.R+3,e.B+5,-.5,32,8,'lance',dk(c,.3));q(e.R+5,e.B+3,-1.05,30,8,'lance',c);}}
 const r=Math.hypot(e.R-e.L,e.B-e.T)/2;g.fillStyle=P.rad((e.L+e.R)/2,(e.T+e.B)/2-6,r*1.08,[0,al('#0b2536',0)],[.55,al('#0b2536',0)],[1,al('#0b2536',vig)]);g.fillRect(e.L,e.T,e.R-e.L,e.B-e.T);}
