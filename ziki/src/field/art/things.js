// Things that appear in more than one picture. Each is painted around 0,0 standing on y=0 unless it says otherwise.
import {lt,dk,mix,al,leaf,clump} from './pen.js';
const TAU=Math.PI*2, INK='#14212b', NAVY='#2c4a80';

// Ziki, as in the game: young = the round one of the small ones, otherwise the explorer with the tall crest and the striped scarf.
// Seen from the side, looking to the right, feet on y=0, about 62 wide with the tail
export function ziki(P,x,y,s,{c='#2fc07a',flip=false,rot=0,look=[.5,-.2],tongue=null,sleep=false,happy=true,young=false,bands=null,crest='#f2662e',iris='#e8a02e',scarf=young?null:NAVY,tail=1,up=0,to=null}={}){const g=P.g;
 if(to){const h=young?1.2:.9,a=-rot,b=.06+up;let X=to[0]-x,Y=to[1]-y;[X,Y]=[(X*Math.cos(a)-Y*Math.sin(a))/(flip?-s:s),(X*Math.sin(a)+Y*Math.cos(a))/s];X-=12;Y+=24;tongue=[(X*Math.cos(b)-Y*Math.sin(b))/h,(X*Math.sin(b)+Y*Math.cos(b))/h];}
 P.at(x,y,[flip?-s:s,s],rot,()=>{
  const far=dk(c,.34);
  // far legs
  P.limb('M7 -11Q13 -7 11 -1',far,4.4);P.limb('M-9 -10Q-4 -6 -7 -1',far,4.6);P.fill(P.ell(13,-1,3.4,1.8),far);P.fill(P.ell(-5,-1,3.4,1.8),far);
  // tail: a spiral that thins to nothing
  const pts=[];for(let i=0;i<=70;i++){const t=i/70,a=2.72-t*TAU*1.34*tail,r=11.5*(1-t*.8);pts.push([-24.5+Math.cos(a+3.3)*r-(1-t)*1.5,-9.5+Math.sin(a+3.3)*r*1.02,4.4*(1-t*.78)]);}
  const j=[[-15,-15,6.2],[-18.5,-17.2,5.6]];const all=[...j,...pts.slice(2)];
  for(const pass of[0,1,2]){for(let i=1;i<all.length;i++){const a=all[i-1],b=all[i];g.lineCap='round';g.beginPath();const o=pass===0?0:pass===1?-.35:-b[2]*.22;g.moveTo(a[0]+o,a[1]+o);g.lineTo(b[0]+o,b[1]+o);g.lineWidth=b[2]*(pass===0?1:pass===1?.78:.2);g.strokeStyle=pass===0?dk(c,.42):pass===1?c:al(lt(c,.7),.7);g.stroke();}}
  // body
  const body='M12 -26C4 -36 -12 -34 -19 -21C-22 -14 -18 -8 -10 -6.5C-1 -5 9 -6 13 -12C16 -17 16 -23 12 -26Z';
  // crest along the back
  for(let i=0;i<9;i++){const t=i/8,px=11-t*28,py=-27.5-Math.sin(t*2.6+.25)*6.4+t*7.5;P.at(px,py,1,-.1-t*.75,()=>P.fill('M-2.3 1.6Q-1.4 -2.6 .2 -3Q1.6 -1.6 2.3 1.6Z',mix(crest,c,.12)));}
  P.vol(body,c,{k:4.4,tex:34,box:[-22,-36,40,32],inside:()=>{
   P.fill('M-19 -10C-8 -14 4 -13 16 -16L16 -3L-19 -3Z',al(mix(lt(c,.6),'#ffb84a',.4),.6));
   const B=bands||[];for(let i=0;i<5;i++){const X=8-i*6.3;P.fill(`M${X} -37Q${X-3.4} -24 ${X-1} -11Q${X-3} -9 ${X-4} -12Q${X-7} -24 ${X-3.6} -37Z`,B[i]?B[i]:al(i%2?lt(c,.5):dk(c,.38),i%2?.5:.42));}
   for(let i=0;i<26;i++){P.fill(P.ell(-17+P.R()*30,-30+P.R()*20,.5+P.R()*.5,.45),al(P.R()<.5?lt(c,.65):dk(c,.4),.55));}}});
  // near legs, mitten feet
  P.limb('M6 -12Q3 -7 7 -1.6',c,5.2);P.limb('M-13 -11Q-18 -6 -13.5 -1.6',c,5.6);
  for(const fx of[8,-12.4]){P.vol(P.ell(fx+1.4,-1.5,3.5,2),c,{k:1.4});P.vol(P.ell(fx-1.9,-1.4,2.2,1.8),c,{k:1.2});}
  // the explorer's scarf: navy with two yellow stripes round the neck, and a long yellow end down the near side
  if(scarf){const real=scarf===NAVY,y1=real?'#ffc83d':lt(scarf,.4),y0=real?'#f2b32c':lt(scarf,.3);P.vol('M.6 -31C-2.4 -26 -3.6 -18 -3.2 -10.6L-.8 -7L2 -11C2.8 -18 3 -24 3.4 -29Z',y0,{k:1.6,inside:()=>{for(const q of[-26.6,-24.4])P.line(`M-4 ${q}L6 ${q+.8}`,scarf,1.1);}});
   const n='M.4 -31.6C.6 -25 3 -18.6 9.4 -15.4Q14.4 -13.2 19 -17.6';P.line(n,dk(scarf,.5),6.6);P.line(n,scarf,5.4);g.save();g.lineCap='butt';for(const q of[-1.5,1.5]){g.save();g.translate(q*.62,-q*.78);P.line('M.6 -33C.8 -25 3 -18.6 9.4 -15.4Q14.4 -13.2 19 -17.6',y1,.95);g.restore();}g.restore();}
  // head
  const hs=young?1.2:.9;P.at(12,-24,hs,-.06-up,()=>{
   if(young){
    P.vol('M-6 2C-8 -5 -7 -14 -1 -19C2 -21.4 6 -20.6 9 -17C13 -12 19 -8.6 22 -4.4C23.6 -1.6 21.6 2 17 3.4C10 6 -1 8 -6 2Z',c,{k:3.6,tex:14,box:[-8,-21,30,28],inside:()=>{P.fill('M-8 5C2 5 14 3 24 -2L22 10L-8 10Z',al(lt(c,.72),.55));P.fill('M-9 -8C-3 -12 0 -16 2 -23L-10 -22Z',al(lt(c,.4),.5));}});
    P.line('M-1 -18Q-2.4 -11 -4.6 -5',al(lt(c,.6),.6),1);}
   else{const hd='M-5.4 2.6C-7.4 -3 -10.6 -14 -11.6 -22.6C-12.2 -28.4 -6.4 -29.6 -2 -26C5 -20.2 13 -13 20.4 -8C25 -4.8 24 .6 19 2.8C11 6.2 -1.4 8.2 -5.4 2.6Z';P.vol(hd,c,{k:3.6,tex:16,box:[-11,-28,34,35],inside:()=>{P.fill('M-8 5.4C2 5.4 14 3.4 25 -2.4L23 10L-8 10Z',al(lt(c,.72),.55));P.fill('M-14 -30L8 -30L6 -18L-2 -24.2Q-7.6 -27 -9.8 -22L-14 -20Z',al('#ff8a4a',.9));P.line('M-6.6 -22Q4 -14 17 -7.6',al(lt(c,.65),.55),1.4);}});P.line('M-7.8 -17Q-6 -8 -4 -2.6',al(dk(c,.5),.4),.9);}
   if(tongue){const[tx,ty,tc]=tongue;P.line(`M20 -.6Q${(20+tx)/2} ${ty/2-3} ${tx} ${ty}`,'#b83f55',2.2);P.line(`M20 -.9Q${(20+tx)/2} ${ty/2-3.3} ${tx} ${ty-.2}`,'#ff8fa0',1.1);P.vol(P.ell(tx,ty,2.5,2.2),'#f0647c',{k:1.2});}
   P.line(happy?'M21.6 -2.6C17 1.6 11 2.2 5.6 .2Q4.4 -.6 4.2 -2':'M21.6 -2.4C16 .4 11 .6 6 .4',al(dk(c,.75),.85),.9);
   P.fill(P.ell(20.4,-5,.55,.4),al(dk(c,.8),.7));P.glow(4.5,1.2,4,'#ff7f6a',.35);
   // the turret eye
   const ex=young?6.6:7.4,ey=young?-7.4:-6.2,er=young?6.1:6;P.vol(P.ell(ex,ey,er,er*.98),lt(c,.24),{k:2.2});
   if(sleep){P.line(`M${ex-3.4} ${ey+.4}Q${ex} ${ey+3.2} ${ex+3.4} ${ey+.4}`,dk(c,.8),1);}
   else{const q=er*.66;P.fill(P.ell(ex+look[0]*.8,ey+look[1]*.8,q,q),'#fff8e6');P.fill(P.ell(ex+look[0]*1.5,ey+look[1]*1.5,q*.78,q*.78),iris);P.fill(P.ell(ex+look[0]*1.9,ey+look[1]*1.9,q*.52,q*.52),INK);P.fill(P.ell(ex+look[0]*1.9-q*.24,ey+look[1]*1.9-q*.28,q*.2,q*.2),'#fff');P.line(`M${ex-er*.72} ${ey-er*.5}Q${ex} ${ey-er*1.1} ${ex+er*.72} ${ey-er*.45}`,al(dk(c,.5),.8),.9);}
  });
 });}

export const cushion=(P,x,y,w,h,c,rot=0)=>P.at(x,y,1,rot,()=>{P.vol(`M${-w*.52} ${h*.02}Q${-w*.43} ${-h*.5} ${-w*.52} ${-h*1.02}Q${-w*.3} ${-h*.92} 0 ${-h*1.16}Q${w*.3} ${-h*.92} ${w*.52} ${-h*1.02}Q${w*.43} ${-h*.5} ${w*.52} ${h*.02}Q${w*.3} ${-h*.06} 0 ${h*.1}Q${-w*.3} ${-h*.06} ${-w*.52} ${h*.02}Z`,c,{k:h*.3,tex:24,box:[-w/2,-h,w,h]});P.line(`M${-w*.44} ${-h*.16}Q0 0 ${w*.44} ${-h*.16}`,al(lt(c,.6),.5),.6);});
export const ball=(P,x,y,r,c,c2,air)=>{if(!air)P.shade(x,y,r*1.2,r*.3,.4);P.vol(P.ell(x,y-r,r,r),c,{k:r*.6,inside:()=>{if(c2){P.line(`M${x-r} ${y-r*1.2}Q${x} ${y-r*.5} ${x+r} ${y-r*1.3}`,c2,r*.3);P.line(`M${x-r*.2} ${y-r*2}Q${x+r*.5} ${y-r} ${x-r*.1} ${y}`,al(c2,.8),r*.16);}}});P.fill(P.ell(x-r*.36,y-r*1.42,r*.2,r*.13,-.6),al('#ffffff',.75));};
export const book=(P,x,y,w,h,c,rot=0)=>P.at(x,y,1,rot,()=>{P.vol(P.rr(-w/2,-h,w,h,h*.18),c,{k:1.6});P.rect(-w/2+w*.05,-h*.82,w*.95,h*.64,'#f4e6c4');for(let i=1;i<4;i++)P.rect(-w/2+w*.05,-h*(.82-.16*i),w*.95,.3,'#c9b48a');P.vol(P.rr(-w/2,-h,w*.09,h,h*.2),dk(c,.12),{k:1});P.rect(-w/2,-h,w,h*.16,lt(c,.15));});
export const cup=(P,x,y,w,h,c)=>{P.shade(x+w*.1,y,w*.8,h*.14,.42);P.line(`M${x+w*.46} ${y-h*.75}C${x+w*.9} ${y-h*.8} ${x+w*.86} ${y-h*.2} ${x+w*.38} ${y-h*.24}`,dk(c,.2),w*.13);P.line(`M${x+w*.46} ${y-h*.77}C${x+w*.88} ${y-h*.82} ${x+w*.82} ${y-h*.24} ${x+w*.38} ${y-h*.27}`,lt(c,.15),w*.07);P.vol(`M${x-w/2} ${y-h}L${x-w*.4} ${y-h*.08}Q${x} ${y+h*.07} ${x+w*.4} ${y-h*.08}L${x+w/2} ${y-h}Z`,c,{k:w*.22,tex:10,box:[x-w/2,y-h,w,h]});P.fill(P.ell(x,y-h,w/2,h*.1),dk(c,.5));P.line(P.ell(x,y-h,w/2,h*.1),lt(c,.45),w*.04);};
export const sock=(P,x,y,s,c,rot=0,kind='stripe',flip)=>P.at(x,y,[flip?-s:s,s],rot,()=>{const d='M-5 -20L5 -20L5.6 -6C6 -3 10 -2 13 0C17 3 14 7 9 7L-2 6.4C-6 6 -6.4 2 -6 -2Z';P.vol(d,c,{k:2.6,inside:()=>{if(kind==='stripe')for(let i=0;i<4;i++)P.rect(-7,-14+i*4.4,24,1.7,al(lt(c,.7),.85));if(kind==='dot')for(let i=0;i<12;i++)P.fill(P.ell(-4+(i*5.3)%17,-14+(i*3.7)%20,1.1,1.1),lt(c,.75));P.fill('M-7 1Q-2 3 -2 8L-8 8Z',lt(c,.45));P.fill('M10 -2Q9 3 10 8L18 8L18 -2Z',lt(c,.45));}});P.vol(P.rr(-5.6,-22,11.2,4.6,1.4),lt(c,.4),{k:1.2});});
export const pot=(P,x,y,w,c='#c9653f')=>{const h=w*.8;P.shade(x+w*.1,y,w*.75,h*.16,.42);P.vol(`M${x-w*.42} ${y-h*.8}L${x-w*.3} ${y}Q${x} ${y+h*.05} ${x+w*.3} ${y}L${x+w*.42} ${y-h*.8}Z`,c,{k:w*.2,tex:16,box:[x-w/2,y-h,w,h]});P.vol(P.rr(x-w*.5,y-h,w,h*.26,w*.05),lt(c,.12),{k:w*.08});};
export const pencil=(P,x,y,l,c,rot)=>P.at(x,y,1,rot,()=>{const w=l*.075;P.shade(l*.5,w*.9,l*.52,w*.8,.3);P.rect(0,-w/2,l*.82,w,c);P.rect(0,-w/2,l*.82,w*.3,lt(c,.45));P.rect(0,w*.2,l*.82,w*.3,dk(c,.3));P.rect(0,-w/2,l*.09,w,'#ff8f9a');P.rect(l*.09,-w/2,l*.05,w,'#d9d3bd');P.fill(P.poly(l*.82,-w/2,l,0,l*.82,w/2),'#f3d9a6');P.fill(P.poly(l*.945,-w*.16,l,0,l*.945,w*.16),dk(c,.3));});
export const paper=(P,x,y,w,h,rot,f,c='#fbf3dc')=>P.at(x,y,1,rot,()=>{P.shade(w*.04,h*.06,w*.62,h*.6,.3);P.rect(-w/2,-h/2,w,h,P.lin(-w/2,-h/2,w/2,h/2,'#fffaf0',c,mix(c,'#b9a47a',.3)));f?.(P);});
export const bowl=(P,x,y,w,c,f)=>{const h=w*.44;P.shade(x+w*.06,y,w*.6,h*.2,.42);P.fill(P.ell(x,y-h,w/2,w*.1),dk(c,.45));f?.(P);P.vol(`M${x-w/2} ${y-h}C${x-w*.46} ${y-h*.2} ${x-w*.22} ${y} ${x} ${y}C${x+w*.22} ${y} ${x+w*.46} ${y-h*.2} ${x+w/2} ${y-h}Q${x} ${y-h+w*.2} ${x-w/2} ${y-h}Z`,c,{k:w*.12,tex:14,box:[x-w/2,y-h,w,h]});};
export const basket=(P,x,y,w,h,c='#c58d4e')=>{P.shade(x+2,y,w*.62,h*.16,.42);P.fill(P.ell(x,y-h,w/2,w*.11),dk(c,.6));return()=>P.vol(`M${x-w/2} ${y-h}L${x-w*.4} ${y-1}Q${x} ${y+2} ${x+w*.4} ${y-1}L${x+w/2} ${y-h}Q${x} ${y-h+w*.22} ${x-w/2} ${y-h}Z`,c,{k:w*.12,inside:()=>{for(let i=0;i<9;i++)for(let j=0;j<12;j++){const X=x-w/2+j*w/11+(i%2)*w/22,Y=y-h+i*h/8;P.line(`M${X} ${Y+1}q${w/24} -1.6 ${w/12} 0`,al((i+j)%2?lt(c,.5):dk(c,.5),.8),h*.05);}}});};
export const star=(x,y,r,n=5,k=.5,rot=-Math.PI/2)=>{let d='';for(let i=0;i<n*2;i++){const a=rot+i*Math.PI/n,q=i%2?r*k:r;d+=(i?'L':'M')+(x+Math.cos(a)*q).toFixed(2)+' '+(y+Math.sin(a)*q).toFixed(2);}return d+'Z';};
export const plate=(P,x,y,r,c='#f4efe0')=>{P.shade(x,y+r*.12,r*1.1,r*.45,.4);P.at(x,y,[1,.5],0,()=>{P.vol(P.ell(0,0,r,r),c,{k:r*.14});P.fill(P.ell(0,0,r*.68,r*.68),mix(c,'#9fb3a8',.22));P.line(P.ell(0,0,r*.68,r*.68),al('#ffffff',.6),r*.03);});};
export const window_=(P,x,y,w,h,f,c='#e9cf9c')=>{const g=P.g;P.rect(x-3,y-3,w+6,h+6,dk(c,.42));g.save();g.beginPath();g.rect(x,y,w,h);g.clip();f(P);g.restore();P.rect(x+w/2-.9,y,1.8,h,c);P.rect(x,y+h*.4,w,1.6,c);g.lineWidth=2.6;g.strokeStyle=c;g.strokeRect(x-1.3,y-1.3,w+2.6,h+2.6);g.lineWidth=.6;g.strokeStyle=lt(c,.7);g.strokeRect(x-2.4,y-2.4,w+4.8,h+4.8);P.vol(P.rr(x-7,y+h+1,w+14,5,1),c,{k:1.6});};
export const bird=(P,x,y,s,c,flip)=>P.at(x,y,[flip?-s:s,s],0,()=>{P.line('M-1 0L-1.6 4M2 0L2 4','#5b4331',.7);P.vol('M-14 -3L-7 -7C-5 -12 1 -15 5 -14C9 -13 10.4 -10 9 -6C7 -1 1 1 -3 0C-7 -1 -9 -3 -14 -3Z',c,{k:2.4,inside:()=>P.fill('M9 -10C9 -4 4 -1 0 2L12 3L12 -10Z',lt(c,.7))});P.vol('M-9 -5C-4 -9 2 -9 4 -6C1 -2 -4 -2 -9 -5Z',dk(c,.2),{k:1.4});P.fill('M9.4 -11.4L13.6 -9.8L9.6 -8.6Z','#f2a53a');P.fill(P.ell(6.4,-11,.95,.95),INK);P.fill(P.ell(6.1,-11.3,.32,.32),'#fff');});
// two hands: soft mitts with four fingers. skin tones differ on purpose.
export const hand=(P,x,y,s,c,{rot=0,flip=false,pose='open',sleeve='#3d7bff'}={})=>P.at(x,y,[flip?-s:s,s],rot,()=>{const F={open:['M-6 -8L-8.6 -21','M-2 -9L-2.6 -25','M2.2 -9L3.4 -24','M6 -7L8.6 -19.5'],flat:['M-5.4 -8L-6 -22','M-1.8 -9L-2 -25','M1.8 -9L2 -24.4','M5.4 -8L5.8 -20.6'],fist:['M-5.4 -7L-5.4 -11','M-1.8 -8L-1.8 -12.6','M1.8 -8L1.8 -12.6','M5.4 -7L5.4 -11.4'],point:['M-5.4 -7L-5.4 -11','M-1.8 -8L-1.8 -12.6','M1.8 -8L1.8 -12.6','M5.2 -8L6.4 -25']}[pose],T=pose==='open'?'M7 -1L14.6 -8.4':pose==='flat'?'M7 0L11.4 -8':'M7 -1L3 -5.4';
 const g=P.g,all=[...F,T];P.vol(P.rr(-9.4,8,18.8,30,3),sleeve,{k:3});for(const d of all)P.line(d,dk(c,.42),5.6);P.fill(P.rr(-8.6,-11,17.2,22,7),dk(c,.42));g.save();g.translate(-.45,-.5);for(const d of F)P.line(d,c,4.7);P.fill(P.rr(-8,-10.6,16,21,6.6),c);P.line(T,c,4.8);g.translate(-.9,-.6);for(const d of all)P.line(d,al(lt(c,.6),.6),1.3);g.restore();P.line('M-5.6 1Q0 4.6 5 -2',al(dk(c,.5),.35),.7);P.vol(P.rr(-10.4,8,20.8,5.4,2),lt(sleeve,.2),{k:1.4});});
export const lantern=(P,x,y,s,c='#ffe08a')=>{P.glow(x,y,26*s,c,.7);P.at(x,y,s,0,()=>{P.line('M0 -12L0 -8',dk('#8a5b3c',.3),1);P.vol('M-5 -7Q0 -10 5 -7L6 5Q0 8 -6 5Z',c,{k:2});P.vol(P.rr(-5.6,-9,11.2,2.8,1),'#8a5b3c',{k:1});P.vol(P.rr(-5.6,4.4,11.2,2.6,1),'#8a5b3c',{k:1});P.fill(P.ell(0,-1,2.4,3.6),'#fffbe6');});};
export const potPlant=(P,x,y,s,c='#3f9a63',pc)=>{for(const[a,l,w,k]of[[-1.15,22,6,.2],[1.1,23,6,.25],[-.7,28,7,.1],[.68,29,7,.12],[-.28,33,7,0],[.26,31,7,-.1],[0,25,6,-.15]])leaf(P,x+a*2,y-10*s,l*s,w*s,a,k>=0?dk(c,k):lt(c,-k),{type:'oval'});pot(P,x,y,18*s,pc);};
