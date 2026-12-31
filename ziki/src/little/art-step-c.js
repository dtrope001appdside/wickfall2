// The painted steps and things of the newer activities: hero crown puppet ramp vet treasure cafe course.
// (P) => paints in 100 x 100 on a transparent ground, like art-step-a.js and art-step-b.js. Anybody may do any of them.
import {lt,dk,al} from '../field/art/pen.js';
import {cushion,star,plate,cup,bowl,sock} from '../field/art/things.js';
import {kid,mitt as paw,SKINS,HAIRS} from './art-kid.js';
import {arrow,spark,mitt,bearHead,crayon,sheet} from './art-step-b.js';
const INK='#14212b',G='#2fc07a',Y='#ffc531',C='#ff6f52',B='#3d7bff',K='#ff7fb6',V='#8a5cff',OR='#ff7d3a',T='#2fa3a8',[S1,S2,S3,S4]=SKINS,BEAR='#b98352';
const HEART='M0 7C-10 0 -9 -8 -4 -8C-1.6 -8 0 -6 0 -4.4C0 -6 1.6 -8 4 -8C9 -8 10 0 0 7Z';
export const heart=(P,x,y,s,c=C)=>P.at(x,y,s,0,()=>P.vol(HEART,c,{k:2}));
const speed=(P,l,c=OR,w=3)=>{for(const[x,y,n]of l)P.line(`M${x} ${y}h${n}`,c,w);};
export const car=(P,x,y,s,c=C,rot=0)=>P.at(x,y,s,rot,()=>{P.vol('M-20 -7C-20 -13 -14 -13 -11 -14L-6 -22Q-5 -24 -2 -24L8 -24Q11 -24 12 -21L15 -14Q21 -13 21 -8L21 -5L-20 -5Z',c,{k:3});P.fill('M-7 -14L-3.4 -20.6L1.6 -20.6L1.6 -14Z','#dff4ff');P.fill('M4 -14L4 -20.6L8.6 -20.6L11.4 -14Z','#dff4ff');P.fill(P.ell(19,-10,1.8,2.2),'#ffe9a0');for(const q of[-11,12]){P.vol(P.ell(q,-5,6,6),'#2c3550',{k:1.6});P.fill(P.ell(q,-5,2.6,2.6),'#fff0cf');}});
// a whole bear, sitting. wrap: a bandage round its head
export const bear=(P,x,y,s,{wrap=false,nap=false}={})=>P.at(x,y,s,0,()=>{P.shade(1,0,17,4,.35);for(const q of[-1,1]){P.vol(P.ell(q*10,-4,6,4.8,q*.4),BEAR,{k:2});P.vol(P.ell(q*11,-16,4,7,-q*.7),BEAR,{k:2});}P.vol(P.ell(0,-13,10.4,12),BEAR,{k:3});P.fill(P.ell(0,-11.6,6.2,7.4),lt(BEAR,.55));bearHead(P,0,-31,1.25,nap);
 if(wrap)P.at(0,-31,1.25,0,()=>{P.vol('M-9 -3.4Q0 -7.6 9 -4.6L8 -8Q0 -11.4 -8 -6.6Z','#ffffff',{k:1,dark:.7});P.line('M-9 -3.4Q0 -7.6 9 -4.6L8 -8Q0 -11.4 -8 -6.6Z','#7fa9c4',.9);});});
// a strip of paper with points; f paints on it, x -40..40
const zig=(P,x,y,s,c,f)=>P.at(x,y,s,0,()=>{const d='M-38 14L-38 -10L-28.5 4L-19 -14L-9.5 4L0 -17L9.5 4L19 -14L28.5 4L38 -10L38 14Z';P.shade(2,16,38,5,.3);P.vol(d,c,{k:2.4});P.line(d,dk(c,.4),1.4);f?.();});
const jewel=(P,x,y,r,c)=>{P.vol(P.poly(x,y-r,x+r*.86,y,x,y+r,x-r*.86,y),c,{k:r*.4});P.line(P.poly(x,y-r,x+r*.86,y,x,y+r,x-r*.86,y),dk(c,.45),.9);};
// a crown to wear; the middle of its lower edge at x,y
export const crown=(P,x,y,s,c=Y)=>P.at(x,y,s,0,()=>{P.vol('M-17 0Q0 5 17 0L19 -17L10 -9L0 -22L-10 -9L-19 -17Z',c,{k:3});P.line('M-17 0Q0 5 17 0L19 -17L10 -9L0 -22L-10 -9L-19 -17Z',dk(c,.42),1.2);jewel(P,0,-6,4.4,C);jewel(P,-10.4,-3.4,3,B);jewel(P,10.4,-3.4,3,G);});
// a sock with a face that talks. x,y = the wrist
export const puppet=(P,x,y,s,c,{flip=false,open=1}={})=>P.at(x,y,[flip?-s:s,s],0,()=>{const o=open*7;P.vol(`M-9 0L-10 -26C-11 -43 6 -46 14 -40Q25 -35 23 -28L6 ${-26}L9 0Z`,c,{k:4,inside:()=>{for(let i=0;i<3;i++)P.rect(-12,-6-i*8,24,3.4,al(lt(c,.75),.9));}});P.vol(`M4 -27L22 ${-25+o*.5}Q20 ${-15+o*.4} 7 -14Z`,dk(c,.12),{k:2});P.fill(`M6 -27L21 -28L20 ${-25+o*.5}Z`,'#8c2438');
 for(const q of[-1,6]){P.fill(P.ell(q,-39,4.6,5.2),'#ffffff');P.line(P.ell(q,-39,4.6,5.2),INK,1);P.fill(P.ell(q+1.4,-38.4,2,2.6),INK);}for(const q of[-10,-5,0])P.line(`M${q} -44Q${q-3} -50 ${q-1} -54`,dk(c,.5),2.4);});
const slope=(P,x,y,w,h,c=B)=>{P.shade(x+w/2,y+2,w*.6,4,.3);P.vol(P.poly(x,y-h,x+w,y-3,x+w,y,x,y-h+4.6),'#fff4d8',{k:1});P.vol(P.poly(x,y-h-3.4,x+w,y-5.4,x+w,y-3,x,y-h),c,{k:1.6});P.line(P.poly(x,y-h-3.4,x+w,y-5.4,x+w,y,x,y-h+4.6),al(dk(c,.5),.8),1.2);};
const frog=(P,x,y,s)=>P.at(x,y,s,0,()=>{for(const q of[-1,1]){P.vol(P.ell(q*9,-3,5.4,3.2,q*.4),dk(G,.1),{k:1.4});P.vol(P.ell(q*5,-15.4,3.6,3.6),G,{k:1.2});}P.vol(P.ell(0,-7,9.6,7.4),G,{k:2.6});for(const q of[-1,1]){P.fill(P.ell(q*5,-15.8,2.3,2.3),'#fff');P.fill(P.ell(q*5+.4,-15.6,1.2,1.4),INK);}P.line('M-5 -7Q0 -3.4 5 -7','#145a3a',1.6);});
const bubble=(P,x,y,w,h,tx,ty,f)=>{P.fill(P.poly(x-4,y+h*.3,tx,ty,x+6,y+h*.3),'#5a86a8');P.fill(P.ell(x,y,w/2+1.5,h/2+1.5),'#5a86a8');P.fill(P.ell(x,y,w/2,h/2),'#ffffff');P.fill(P.poly(x-2.6,y+h*.3,tx,ty-2,x+4.6,y+h*.3),'#ffffff');f();};
const badge=(P,x,y,r=6)=>{P.fill(star(x,y,r),'#ffffff');P.fill(star(x,y,r*.7),Y);};

export const NEED2={
sock(P){P.shade(54,86,26,5,.4);sock(P,46,60,2.5,C,.04,'stripe');},
sheet(P){sheet(P,50,50,56,74,-.08);},
tape(P){P.shade(50,86,34,6,.35);P.vol('M50 84L86 84L86 77L62 77Z','#ffe39a',{k:1.6});P.line('M50 84L86 84L86 77L62 77Z','#b98a2a',1.4);P.vol(P.ell(44,50,33,34),'#ffd86b',{k:6});P.vol(P.ell(44,50,20,21),C,{k:3});P.fill(P.ell(44,50,14,15),'#fffaf0');P.line(P.ell(44,50,14,15),dk(C,.4),1.8);},
car(P){P.shade(50,72,42,7,.35);car(P,49,74,2,C);},
towel(P){P.shade(50,84,40,6,.35);for(let i=0;i<3;i++){const y=80-i*17;P.vol(P.rr(13,y-16,74,17,8),[T,lt(T,.2),lt(T,.35)][i],{k:4});P.rect(66,y-15.6,4,16,al('#ffffff',.75));P.rect(73,y-15.6,3,16,al('#ffffff',.75));}},
cups(P){plate(P,36,76,28,'#9fd3f0');cup(P,34,72,26,28,C);cup(P,70,88,26,28,Y);}};

export const STEP={
// ---- hero: a star on the chest, feet on the floor ----
hero1(P){P.shade(48,91,24,4,.3);speed(P,[[7,30,9],[7,60,12],[8,74,9]],);kid(P,48,91,.9,{skin:S2,hair:[HAIRS[1],'curly'],shirt:V,pose:{lean:.1,legs:'one',face:.5,arms:[[-33,-46],[36,-44]],bend:[-2,-2],hands:'open',mouth:'open'}});badge(P,51.2,61,6.6);},
hero2(P){P.shade(50,91,24,4,.3);kid(P,50,91,.98,{skin:S4,hair:[HAIRS[0],'bob'],shirt:C,pose:{feet:[[-11,0],[11,0]],arms:[[-25,-60],[25,-60]],bend:[17,17],mouth:'open'}});badge(P,50,58,7);for(const q of[-1,1])for(const[a,b]of[[34,40],[39,48],[37,57]])P.line(`M${50+q*a} ${b}l${q*5} ${(b-48)*.35}`,OR,2.8);},
hero3(P){kid(P,50,80,1.06,{skin:S3,hair:[HAIRS[1],'short'],shirt:G,pose:{legs:'none',arms:[[-24,-2],[24,-2]],mouth:'none'}});P.shade(50,91,42,4,.3);P.vol(P.rr(10,54,80,36,12),B,{k:6});P.vol(P.rr(6,62,16,28,7),lt(B,.15),{k:3});P.vol(P.rr(78,62,16,28,7),lt(B,.15),{k:3});paw(P,32,55,1.2,S3);paw(P,68,55,1.2,S3);},
// ---- crown ----
crown1(P){P.vol(P.rr(6,42,88,24,1),Y,{k:3});P.line(P.rr(6,42,88,24,1),dk(Y,.4),1.6);P.g.save();P.g.setLineDash([5,4.6]);P.line('M24 38H92',C,2.6);P.g.restore();mitt(P,17,73,1.05,S2,{pose:'fist',rot:-.05,sleeve:T,arm:12});P.at(40,38,1,.12,()=>{for(const q of[-1,1]){P.line(`M-6 0L22 ${q*8}`,'#5d6f86',4.6);P.line(`M-6 0L22 ${q*8}`,'#b9c8d8',2.4);P.line(P.ell(-14,q*6.4,6.6,5.4),B,4);}P.fill(P.ell(0,0,2,2),INK);});},
crown2(P){zig(P,50,42,1.12,Y,()=>{jewel(P,-28.5,9,3.6,B);jewel(P,-19,-1,5,C);jewel(P,0,-2,6,V);jewel(P,-9.5,9.4,3.4,G);});P.line('M65 35L71 29L77 35L71 43Z',K,3);crayon(P,72,44,30,K,.95);mitt(P,84,74,1,S1,{pose:'fist',rot:-.5,sleeve:G,arm:10});},
crown3(P){P.shade(50,91,24,4,.3);kid(P,50,91,.86,{skin:S3,hair:[HAIRS[1],'curly'],shirt:T,pose:{arms:[[-27,-52],[27,-52]],hands:'open',mouth:'open',eyes:'happy'}});crown(P,50,30,1.02);spark(P,17,24,6);spark(P,84,20,7);},
// ---- puppet ----
puppet1(P){P.at(62,42,1.5,-.35,()=>{P.vol('M-5 -20L7 -20L7 -4C8 0 12 1 14 5C15 10 10 12 6 11L-3 8C-7 6 -6 0 -5 -4Z',C,{k:3,inside:()=>{for(let i=0;i<3;i++)P.rect(-8,-14+i*7,26,2.8,al(lt(C,.75),.9));}});P.fill(P.ell(1,-20,6,1.8),dk(C,.5));});mitt(P,26,68,1.1,S2,{pose:'flat',rot:.5,sleeve:B,arm:12});arrow(P,20,34,24,12,44,8,4.6);},
puppet2(P){puppet(P,42,91,1.5,C);for(const[r,c]of[[8,B],[16,G]])P.line(`M${84+r*.2-2} ${42-r}Q${84+r*.9} 44 ${82+r*.2} ${46+r}`,c,3.6);},
puppet3(P){puppet(P,21,70,1.05,G);puppet(P,79,70,1.05,V,{flip:true});P.vol(P.rr(6,62,88,28,7),B,{k:4});for(let i=0;i<5;i++)P.fill(star(18+i*16,76,4),'#ffe08a');spark(P,50,18,7);},
// ---- ramp ----
ramp1(P){cushion(P,27,88,42,22,C);cushion(P,27,68,40,20,Y);slope(P,16,88,76,38);arrow(P,84,24,52,8,34,32,4.6);},
ramp2(P){cushion(P,25,88,38,20,C);cushion(P,25,70,36,18,Y);slope(P,10,88,82,38);car(P,37,59,.94,G,.42);arrow(P,56,38,74,42,86,64,4.8);},
ramp3(P){cushion(P,25,90,38,17,C);cushion(P,25,75,37,17,Y);cushion(P,25,60,36,17,K);slope(P,10,90,80,52);car(P,74,80,.7,G,.55);arrow(P,64,42,66,26,64,11,5);},
// ---- vet ----
vet1(P){bear(P,64,90,1.5);for(const a of[-1.9,-1.3,-.7,-.1])P.line(`M${76+Math.cos(a)*9} ${35+Math.sin(a)*9}L${76+Math.cos(a)*16} ${35+Math.sin(a)*16}`,C,3.2);mitt(P,24,54,1.05,S4,{pose:'point',rot:1,sleeve:Y,arm:10});},
vet2(P){bear(P,64,91,1.5);heart(P,64,73,1.35);for(const[r,c]of[[11,C],[17,K]])P.line(`M${64+r} ${66-r*.4}Q${68+r*1.3} 73 ${64+r} ${80+r*.4}`,c,3);kid(P,24,91,.92,{skin:S2,hair:[HAIRS[0],'short'],shirt:G,pose:{lean:.12,face:.9,eyes:'closed',arms:[[-4,-24],[20,-24]]}});},
vet3(P){bear(P,50,92,1.72,{wrap:true});P.vol(P.rr(39,62,22,13,3),'#ffffff',{k:1.4,dark:.6});P.line(P.rr(39,62,22,13,3),'#7fa9c4',1.4);heart(P,50,69,.62);heart(P,18,28,1);heart(P,84,24,1.2,K);},
// ---- treasure ----
treasure1(P){bear(P,64,72,1.12);cushion(P,56,90,72,34,V);mitt(P,24,34,1.35,S3,{pose:'flat',rot:1.5,sleeve:T,arm:8});arrow(P,30,14,50,8,58,22,4.4);},
treasure2(P){P.shade(50,91,24,4,.3);kid(P,50,91,.9,{skin:S1,hair:[HAIRS[2],'bun'],shirt:Y,pose:{face:.6,arms:[[-22,-20],[16,-62]],bend:[5,12]}});P.fill(P.ell(17,28,11,11),'#cfeaff');P.line(P.ell(17,28,11,11),B,2);for(let i=0;i<3;i++){const a=i*Math.PI/3;P.line(`M${17-Math.cos(a)*7} ${28-Math.sin(a)*7}L${17+Math.cos(a)*7} ${28+Math.sin(a)*7}`,B,2.4);}
 P.fill(P.ell(83,28,11,11),'#ffe3c0');P.line(P.ell(83,28,11,11),C,2);P.fill('M83 19C86 24 90 26 89 31C88 36 78 36 77 31C76.6 28 79 27 79.6 24C81 26 82 24 83 19Z',C);P.fill(P.ell(83,31.6,2.8,3),Y);},
treasure3(P){P.shade(50,91,24,4,.3);P.glow(50,26,20,'#ffc93a',.85);kid(P,50,92,.8,{skin:S4,hair:[HAIRS[3],'curly'],shirt:B,pose:{arms:[[-18,-78],[18,-78]],bend:[8,8],hands:'open',mouth:'open',eyes:'happy',up:.6}});bear(P,50,35,.6);spark(P,18,22,7);spark(P,83,18,8);spark(P,80,52,5);},
// ---- cafe ----
cafe1(P){bear(P,30,82,1.3);P.vol(P.rr(8,78,84,9,3),'#c98a4e',{k:2});P.rect(16,87,5,6,'#8f5b3e');P.rect(79,87,5,6,'#8f5b3e');bubble(P,68,30,48,40,46,50,()=>{cup(P,60,40,13,15,C);P.vol('M72 40L86 40L86 32L72 28Z',K,{k:1.4});P.line('M72 28L86 32','#ffffff',2.6);P.fill(P.ell(74,25.6,2.6,2.6),'#e0403a');});},
cafe2(P){bowl(P,46,88,70,B);P.at(56,48,1,.5,()=>{P.line('M0 14V-30',dk('#c98a4e',.45),7);P.line('M0 14V-30','#c98a4e',4.8);});mitt(P,74,24,1,S3,{pose:'fist',rot:-2.5,sleeve:C,arm:8});arrow(P,20,40,40,28,54,38,4.4);spark(P,20,24,6);spark(P,36,14,5);},
cafe3(P){P.shade(42,91,24,4,.3);kid(P,38,91,.9,{skin:S2,hair:[HAIRS[1],'bob'],shirt:G,pose:{face:.6,arms:[[14,-24],[34,-24]],bend:[2,2],mouth:'open'}});plate(P,74,66,19,'#8fd0f0');cup(P,68,64,13,15,C);P.vol('M77 64L90 64L90 57L77 53Z',K,{k:1.4});P.line('M77 53L90 57','#ffffff',2.6);},
// ---- course ----
course1(P){cushion(P,20,82,29,17,C);cushion(P,50,82,29,17,Y);cushion(P,80,82,29,17,B);for(const x of[20,50])P.line(`M${x} 58Q${x+15} 26 ${x+28} 56`,OR,3.4);P.fill(P.poly(80,64,72,52,87,52),OR);},
course2(P){cushion(P,50,90,42,20,C);kid(P,46,66,.74,{skin:S3,hair:[HAIRS[1],'bun'],shirt:Y,pose:{face:.5,feet:[[-15,-4],[15,-4]],arms:[[-27,-54],[27,-54]],hands:'open',mouth:'open'}});arrow(P,10,82,8,40,22,22,4.2);frog(P,84,90,.82);},
course3(P){P.shade(48,90,40,5,.32);const c=T,s=S1,p='#2c4a80';P.limb('M26 58L18 74L10 86',p,10);P.limb('M30 60L34 76L25 87',p,10);P.limb('M62 56L68 72L66 87',c,8);P.limb('M56 58L54 74L52 87',dk(c,.12),8);P.vol('M22 50Q44 36 66 46Q72 56 64 64Q42 66 26 66Q16 58 22 50Z',c,{k:4});for(const x of[52,66])paw(P,x,86,1.1,s);
 kid(P,72,74,.9,{skin:s,hair:[HAIRS[2],'short'],shirt:c,pose:{legs:'none',face:.7,arms:[[0,0],[0,0]],mouth:'open'}});P.vol('M52 50Q60 44 68 48L74 62Q64 66 54 62Z',c,{k:1});bearHead(P,20,24,1.25);}
};
