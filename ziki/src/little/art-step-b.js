// The small step pictures on the recipe card, second half: cloud, ears, boat, hug, book, draw, den, socks, bed.
// Each is painted in 100 x 100 on a transparent ground, everything inside 6..94, light from the upper left.
import {lt,dk,mix,al,leaf} from '../field/art/pen.js';
import {cushion,sock,basket,star,bird} from '../field/art/things.js';
import {kid,limb2,mitt as paw} from './art-kid.js';
const INK='#14212b',G='#2fc07a',Y='#ffc531',C='#ff6f52',B='#3d7bff',K='#ff7fb6',V='#8a5cff',OR='#ff7d3a',SEA='#3f9fd8';
const S1='#f0c29a',S2='#e0a274',S3='#8a5636';
// a movement arrow along a curve, its head on the last point
const arrow=(P,x0,y0,cx,cy,x1,y1,w=4.4,c=OR)=>{const a=Math.atan2(y1-cy,x1-cx),h=w*2.5,bx=x1-Math.cos(a)*h*.9,by=y1-Math.sin(a)*h*.9;P.line(`M${x0} ${y0}Q${cx} ${cy} ${bx} ${by}`,c,w);
 P.at(x1,y1,1,a,()=>{const d=`M0 0L${-h*1.25} ${-h*.78}L${-h*1.25} ${h*.78}Z`;P.fill(d,c);P.line(d,c,1.6);});};
const spark=(P,x,y,r,c='#ffb81f')=>P.fill(star(x,y,r,4,.24),c);
const note=(P,x,y,s,c)=>P.at(x,y,s,.1,()=>{P.line('M-4 7L-4 -6L6 -8.6L6 4.4',c,2.4);P.line('M-4 -5.4L6 -8',c,3.4);P.fill(P.ell(-6.4,7,3.6,2.9,-.4),c);P.fill(P.ell(3.6,4.6,3.6,2.9,-.4),c);});
const waves=(P,x,y,n,l,c=SEA,w=2.6)=>{let d=`M${x} ${y}`;for(let i=0;i<n;i++)d+=`q${l/2} ${-l*.62} ${l} 0`;P.line(d,c,w);};
const cloudShape=(P,x,y,s,c='#ffffff',edge='#7fb8d8')=>P.at(x,y,s,0,()=>{const b=[[0,0,9],[-9,2,6.5],[9,2.4,7],[-4,-5,7],[5,-4.4,6.4],[-15,4,4.4],[16,4.4,4.6]],d=new Path2D();for(const[a,e,r]of b){d.moveTo(a+r,e);d.arc(a,e,r,0,Math.PI*2);}P.line(d,edge,2.4/s);P.fill(d,P.lin(0,-12,0,10,c,mix(c,'#a9d3ea',.6)));for(const[a,e,r]of b)P.fill(P.ell(a,e,r,r),P.rad(a-r*.3,e-r*.4,r,al('#ffffff',.8),al('#ffffff',0)));});
// a hand with a sleeve as long as the picture has room for. Fingers up at rot 0, wrist on 0,8.
const mitt=(P,x,y,s,c,{rot=0,flip=false,pose='open',sleeve=B,arm=16}={})=>P.at(x,y,[flip?-s:s,s],rot,()=>{const F={open:['M-6 -8L-9.4 -20.6','M-2.2 -9L-3.2 -25','M2.2 -9L3.6 -24.4','M6 -7L9.6 -18.6'],flat:['M-5.8 -8L-6.4 -21.4','M-2 -9L-2.2 -24.6','M2 -9L2.2 -24','M5.8 -8L6.4 -20'],fist:['M-5.8 -7L-5.8 -11','M-2 -8L-2 -12.6','M2 -8L2 -12.6','M5.8 -7L5.8 -11.4'],point:['M-5.4 -7L-5.4 -10.6','M-1.8 -8L-1.8 -12.2','M2 -8L2 -12.2','M6 -8L6.6 -26']}[pose],T=pose==='open'?'M7 0L16 -7':pose==='flat'?'M7 0L12 -8':'M8 0L1.6 -4.6';
 const g=P.g,all=[...F,T],o=dk(c,.5);P.vol(P.rr(-9.4,8,18.8,arm,4),sleeve,{k:3});for(const d of all)P.line(d,o,6.2);P.fill(P.rr(-9,-11.4,18,22.4,7),o);g.save();g.translate(-.4,-.45);for(const d of F)P.line(d,c,4.6);P.fill(P.rr(-8,-10.6,16,21,6.6),c);if(pose==='fist'||pose==='point')P.line(T,o,6);P.line(T,c,4.7);g.translate(-.9,-.6);for(const d of all)P.line(d,al(lt(c,.6),.6),1.2);g.restore();P.vol(P.rr(-10.6,8,21.2,5.8,2.2),lt(sleeve,.25),{k:1.4});});
// our own soft bear: one floppy ear, a patch on its tummy
const bearHead=(P,x,y,s,nap,c='#b98352')=>P.at(x,y,s,0,()=>{P.vol(P.ell(-6.4,-6.6,3.6,3.6),c,{k:1.6});P.fill(P.ell(-6.4,-6.4,1.9,1.9),lt(c,.5));P.vol(P.ell(0,0,9,8.2),c,{k:3,tex:16,box:[-9,-8,18,16]});P.vol('M4 -7.6C8 -10 12 -6 11.6 0C11.4 2.6 8.6 2.4 7.8 .2C7 -2.6 5 -4 4 -7.6Z',dk(c,.14),{k:1.5});P.fill(P.ell(-.6,2.4,4.2,3.3),lt(c,.6));P.fill(P.ell(-.6,.8,1.7,1.2),INK);P.line('M-2.6 3.6Q-.6 5.2 1.4 3.6',INK,.8);
 if(nap)P.line('M-6.4 -1.8Q-4.6 .2 -2.8 -1.8M1.8 -1.8Q3.6 .2 5.4 -1.8',INK,1.1);else{P.fill(P.ell(-4.4,-1.9,1.15,1.35),INK);P.fill(P.ell(3.4,-1.9,1.15,1.35),INK);P.fill(P.ell(-4.8,-2.4,.4,.4),'#fff');P.fill(P.ell(3,-2.4,.4,.4),'#fff');}});
// a little bed on the floor seen from above: pillow, then blanket with its edge turned down
const bed=(P,x,y,s,f,bear)=>P.at(x,y,s,0,()=>{P.shade(1,4,43,42,.34);
 cushion(P,0,-10,66,27,'#8fc8f0');bear?.();
 P.vol('M-36 -4Q0 -9 36 -4Q39 16 37 37Q0 42 -37 37Q-39 16 -36 -4Z',V,{k:5,tex:40,box:[-37,-6,74,46],inside:()=>{for(let r=0;r<3;r++)for(let i=0;i<5-r%2;i++)P.fill(star(-27+i*13.5+(r%2)*6.75,13+r*10,3.6),al('#ffe08a',.95));}});
 P.vol('M-37 -5Q0 -11 37 -5L37.6 5Q0 0 -37.6 5Z','#d9c8ff',{k:2});f?.();});
const shelfBook=(P,x,y,w,h,c)=>{P.vol(P.rr(x,y-h,w,h,2),c,{k:2.6});P.rect(x,y-h*.84,w,h*.07,lt(c,.6));P.rect(x,y-h*.2,w,h*.07,lt(c,.6));};
const openBook=(P,x,y,s,f)=>P.at(x,y,s,0,()=>{P.shade(0,14,38,6,.35);P.vol('M-36 -16Q-16 -24 0 -15Q16 -24 36 -16L38 17Q16 9 0 17Q-16 9 -38 17Z',C,{k:2});P.vol('M-33.5 -19Q-14 -27 0 -17L0 13Q-14 5 -33.5 12Z','#fff7e2',{k:2.2});P.vol('M33.5 -19Q14 -27 0 -17L0 13Q14 5 33.5 12Z','#fbeccb',{k:2.2});P.line('M0 -16L0 12',al('#a58a5c',.7),1);f?.();});
const face=(P,x,y,s,skin,hair,lip=C)=>P.at(x,y,s,0,()=>{P.line('M-11 -3Q-9 -15 0 -13Q9 -15 11 -3',hair,5);P.fill(P.ell(0,0,10.6,11.4),skin);P.line(P.ell(0,0,10.6,11.4),INK,1.5);P.line('M-10.4 -4Q-7 -9.6 0 -9.4Q7 -9.6 10.4 -4',hair,4.4);P.fill(P.ell(-4,0,1.5,1.9),INK);P.fill(P.ell(4,0,1.5,1.9),INK);P.line('M-4.8 4.4Q0 9 4.8 4.4',lip,2.2);});
const crayon=(P,x,y,l,c,rot)=>P.at(x,y,1,rot,()=>{const w=l*.2;P.vol(P.rr(l*.18,-w/2,l*.82,w,1.2),c,{k:1.8});P.rect(l*.32,-w/2,l*.5,w,al(lt(c,.65),.55));P.vol(`M0 -${w*.12}L${l*.2} ${-w*.42}V${w*.42}L0 ${w*.12}Z`,dk(c,.08),{k:1});});
const sheet=(P,x,y,w,h,rot,f)=>P.at(x,y,1,rot,()=>{P.shade(2,3,w*.62,h*.6,.32);P.rect(-w/2-1,-h/2-1,w+2,h+2,'#8fb9c9');P.rect(-w/2,-h/2,w,h,P.lin(-w/2,-h/2,w/2,h/2,'#ffffff','#eef5f6','#d3e3e8'));f?.();});
const blanket=(P,x,y,w,h,rot,c=C)=>P.at(x,y,1,rot,()=>{P.shade(2,4,w*.6,h*.62,.3);for(let i=0;i<9;i++)for(const q of[-1,1])P.line(`M${q*w*.48} ${(i-4)*h*.108}l${q*5.4} ${(i%2)*1.2-.6}`,'#e0a04a',2);
 P.vol(`M${-w/2} ${-h/2}Q0 ${-h/2-1.6} ${w/2} ${-h/2}Q${w/2+1.2} 0 ${w/2} ${h/2}Q0 ${h/2+1.8} ${-w/2} ${h/2}Q${-w/2-1.2} 0 ${-w/2} ${-h/2}Z`,c,{k:2.6,tex:50,box:[-w/2,-h/2,w,h],inside:()=>{for(const q of[-.4,-.2,0,.2,.4])P.rect(q*w-(q?1.8:3.4),-h/2-3,q?3.6:6.8,h+6,al('#fff0cf',.92));}});
 P.vol(`M${w/2+.6} ${h/2-17}L${w/2-17} ${h/2+1}Q${w/2-15} ${h/2-14} ${w/2+.6} ${h/2-17}Z`,lt(c,.45),{k:1.6});});
// the den: a table under a blanket, with a warm opening in front
const den=(P,inside)=>{P.shade(50,88,46,6,.4);P.fill('M20 36L80 36L84 88L16 88Z',P.lin(0,34,0,88,'#4a3568','#b0603e','#f0b45e'));P.glow(50,72,26,'#ffdf90',.75);inside?.();
 P.vol('M9 24Q50 15 91 24L93 38Q84 47 75.6 39Q67 49 58.6 41Q50 50 41.4 41Q33 49 24.4 39Q16 47 7 38Z',V,{k:4,tex:40,box:[7,18,86,28],inside:()=>{for(let i=0;i<6;i++)P.fill(star(16+i*13.6,31+(i%2)*3,3.8),'#ffe08a');}});
 P.vol('M8 36C6 58 8 74 6.6 88L22 88C25 72 20 54 24 38Z',V,{k:3});P.vol('M92 36C94 58 92 74 93.4 88L78 88C75 72 80 54 76 38Z',V,{k:3});};
const balled=(P,x,y,r,c,rot=0)=>P.at(x,y,r/12,rot,()=>{P.vol(P.ell(0,0,12.4,11.4),c,{k:4,inside:()=>{for(const q of[-14,-9,-4,1])P.line(`M${q+2} -14Q${q-3} 0 ${q+2} 14`,al(lt(c,.78),.95),2.2);P.fill(P.ell(-13,5,6,6),lt(c,.5));}});
 P.vol(P.ell(6.6,0,6.4,10.4,.06),lt(c,.52),{k:1.4});for(let i=0;i<14;i++){const a=i/14*Math.PI*2;P.line(`M${6.6+Math.cos(a)*4.8} ${Math.sin(a)*8.6}L${6.6+Math.cos(a)*5.8} ${Math.sin(a)*9.8}`,al(dk(c,.3),.7),.9);}P.fill(P.ell(7,0,4.3,8),dk(c,.55));P.vol('M4 -4C5 -7.6 13 -8 17 -4.4C20 -1 18 5 13.6 6.4C9.6 7.4 5 6 4 3Z',c,{k:2,inside:()=>{P.line('M8 -9Q6.4 0 8 9',al(lt(c,.78),.95),2);P.fill(P.ell(19,0,6.4,9),lt(c,.5));}});});
const patch=(P,x,y,rx,ry)=>P.vol(P.ell(x,y,rx,ry),SEA,{k:3,fill:P.lin(0,y-ry,0,y+ry,'#3f9fd8','#8fd8ea')});
const sound=(P,x,y,a,cs,r0=8,dr=7,w=3.4)=>cs.forEach((c,i)=>{const g=P.g;g.lineCap='round';g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.arc(x,y,r0+i*dr,a-.62,a+.62);g.stroke();});

export {arrow,spark,note,mitt,bearHead,openBook,crayon,sheet};

export const STEP={
cloud1(P){P.vol(P.rr(8,7,84,76,5),'#c98d5c',{k:2});P.g.save();P.g.clip(P.rr(13,12,74,66,2));P.rect(13,12,74,66,P.lin(0,12,0,78,'#3f9fd8','#a5e0ec'));for(let i=0;i<5;i++){const a=-1.25+i*.42;P.line(`M${74+Math.cos(a)*8} ${26+Math.sin(a)*8}L${74+Math.cos(a)*14.5} ${26+Math.sin(a)*14.5}`,Y,2.8);}P.g.restore();cloudShape(P,62,33,1.16,'#ffffff','#e2f2fa');
 kid(P,36,87,1.06,{skin:S2,hair:'#6b3f26',shirt:Y,pose:{legs:'none',face:.75,up:1,tilt:-.3,arms:[[-16,-3],[19,-3]],mouth:'open'}});P.vol(P.rr(6,81,88,9,2.4),lt('#c98d5c',.2),{k:2});paw(P,20,82,1.1,S2);paw(P,54,82,1.1,S2);},
cloud2(P){patch(P,50,50,43,43);P.at(50,60,1.9,0,()=>{P.vol('M-12 -5C-19 -17 -16 -26 -11 -24C-6 -22 -7 -11 -6 -5ZM-4 -6C-7 -19 -2 -26 2 -23C5 -19 1 -11 1 -5Z','#ffffff',{k:1.6,dark:.3});cloudShape(P,0,2,.98,'#ffffff','#e2f2fa');P.fill(P.ell(-11,0,1.7,2),'#2f5f7d');P.fill(P.ell(-17.6,3.4,1.7,1.4),'#ff7f9a');});},
cloud3(P){cloudShape(P,50,25,1.5);mitt(P,34,69,1.1,S3,{pose:'point',rot:.12,sleeve:B,arm:13});mitt(P,74,75,.76,S1,{pose:'point',rot:-.12,flip:true,sleeve:Y,arm:15});},
ears1(P){P.shade(50,88,40,6,.34);kid(P,50,87,1.24,{skin:S2,hair:['#3a2620','bob'],shirt:Y,pose:{legs:'sit',eyes:'closed',arms:[[-17,-10],[17,-10]]}});},
ears2(P){sound(P,4,50,0,[B,G,K],14,9,5);P.at(66,50,1.34,0,()=>{P.vol('M-15 -8C-17 -25 -4 -31 6 -28C18 -25 21 -11 16 0C12 9 9 11 7 19C5 28 -6 31 -11 24C-14 19 -10 15 -12 9C-13 5 -14.4 -2 -15 -8Z',S2,{k:4});P.line('M-9 -10C-9 -21 1 -23.4 7 -20.6C13.6 -17.6 13.6 -8 9.6 -1.6C6.6 3 3.6 6 2.4 12',dk(S2,.45),3);P.line('M-6 -5C-3 -12 4 -12 4.4 -6C4.6 -1 -1 1 -3 6C-4 9 -7 9 -8 6',dk(S2,.45),3);P.fill(P.ell(-4,1.4,3.4,5),dk(S2,.6));P.fill(P.ell(-4.6,22,3,2.6),al(lt(S2,.7),.6));});},
ears3(P){bird(P,72,31,1.5,C,true);sound(P,53,23,2.5,[B,G,K],8,8,4.4);mitt(P,27,76,.94,S2,{pose:'point',rot:.42,sleeve:Y,arm:10});},
boat1(P){P.vol(P.rr(7,14,86,74,30),'#8fd0ea',{k:3,light:.8,dark:.25});waves(P,24,23,5,10.4,B,3);waves(P,24,85,5,10.4,B,3);waves(P,9.5,50,1,8,B,3);waves(P,82.5,53,1,8,B,3);waves(P,10,60,1,8,B,3);waves(P,82,43,1,8,B,3);blanket(P,50,52,54,42,-.05);},
boat2(P){P.fill(P.ell(50,81,44,13),'#8fd0ea');P.vol('M13 70Q50 66 88 70L93 85Q50 90 7 85Z',C,{k:2,inside:()=>{for(const q of[18,34,50,66,82])P.line(`M${q} 62L${50+(q-50)*1.14} 92`,al('#fff0cf',.9),3.4);}});
 kid(P,24,79,.84,{big:true,skin:S1,hair:['#6b3f26','curly'],shirt:B,pose:{legs:'side',face:.8,arms:[[27,-28],[29,-23]],bend:[3,3],mouth:'open'}});kid(P,60,79,.84,{skin:S1,hair:['#b8702c','short'],shirt:Y,pose:{pants:'#2a9d8f',legs:'side',face:.8,arms:[[26,-20],[28,-15]],bend:[3,3],mouth:'open'}});waves(P,9,91,7,11.6,B,3);arrow(P,88,40,80,14,56,18,4.6);},
boat3(P){P.fill(P.ell(50,78,44,15),al(SEA,.32));P.line('M50 66Q44 44 52 28',dk('#a8683c',.35),8.4);P.line('M50 66Q44 44 52 28','#c98a4e',6.4);for(let i=0;i<5;i++)P.line(`M${45.4+Math.abs(i-2)*.7} ${60-i*7}l6 -1.4`,'#7a4a2c',1.4);
 for(const[r,l,c]of[[-1.95,32,dk(G,.18)],[1.95,32,dk(G,.18)],[-1.2,34,G],[1.2,34,G],[-.45,24,lt(G,.12)],[.5,24,lt(G,.12)]])leaf(P,52,28,l,9,r,c,{type:'lance'});P.vol(P.ell(48,32,3.6,3.6),C,{k:1.2});P.vol(P.ell(56,32,3.6,3.6),C,{k:1.2});
 cushion(P,50,82,62,20,Y);waves(P,8,86,3,9);waves(P,64,88,3,9);waves(P,30,91,3,12);},
hug1(P){P.shade(50,90,24,4,.34);kid(P,50,90,.98,{skin:S1,hair:['#6b3f26','curly'],shirt:C,pose:{arms:[[-34,-50],[34,-50]],hands:'open',bend:[-3,-3],mouth:'open',eyes:'happy'}});},
hug2(P){P.shade(48,91,32,4,.34);kid(P,36,91,.84,{big:true,skin:S1,hair:['#6b3f26','bob'],shirt:B,pose:{face:.6,up:-.8,tilt:.2,eyes:'closed',arms:[[-6,-50],[10,-40]],armsBack:true}});
 kid(P,60,91,.84,{skin:S1,hair:['#6b3f26','curly'],shirt:C,pose:{pants:'#2a9d8f',face:-.7,up:.3,tilt:-.24,eyes:'closed',arms:[[-24,-38],[-20,-30]],bend:[0,0]}});
 limb2(P,[32,35+7],[69,64],13,S1,B,6.4,.62);paw(P,69,64,.95,S1);P.fill('M78 27C68 20 69 11 74 11C76.6 11 78 13 78 14.6C78 13 79.4 11 82 11C87 11 88 20 78 27Z',C);},
hug3(P){mitt(P,29,63,1.16,S2,{pose:'open',flip:true,rot:-.06,sleeve:G,arm:15});mitt(P,71,63,1.16,S2,{pose:'open',rot:.06,sleeve:G,arm:15});},
book1(P){P.shade(50,88,44,4,.4);const b=[[9,13,42,B],[23,12,48,Y],[63,13,46,G],[77,14,40,K]];for(const[x,w,h,c]of b)shelfBook(P,x,84,w,h,c);P.rect(37,42,24,42,al(INK,.3));shelfBook(P,39,70,20,50,C);P.fill(star(49,50,6.6),'#ffe08a');P.vol(P.rr(6,83,88,7,2),'#b87545',{k:2});mitt(P,64,24,1,S3,{pose:'fist',rot:-2,sleeve:V,arm:9});arrow(P,22,30,22,20,22,8,5);},
book2(P){openBook(P,50,66,1.12,()=>{P.fill(P.ell(-18,-6,8,7),Y);for(let i=0;i<3;i++)P.line(`M20 ${-13+i*7}Q26 ${-15+i*7} 30 ${-13.6+i*7}`,al('#8f7a5a',.7),1.8);P.vol('M0 -17C2 -34 12 -42 22 -40C16 -30 15 -14 16 -8C10 -6 2 2 0 13Z','#ffffff',{k:3,dark:.7,fill:P.lin(0,0,20,-20,'#e9d6a8','#ffffff')});P.line('M0 -17C2 -34 12 -42 22 -40C16 -30 15 -14 16 -8C10 -6 2 2 0 13Z','#a58a5c',1);});arrow(P,78,26,50,-6,22,26,4.6);},
book3(P){openBook(P,50,50,1.16,()=>{P.vol('M-30 -16Q-14 -23 -3 -15L-3 7Q-14 1 -30 7Z','#5fc4ea',{k:1.4});P.vol('M-27 0C-24 6 -12 6 -9 -1L-7 -5L-12 -3C-15 -3 -16 -4 -17 -6Z',Y,{k:1.4});P.vol(P.ell(-21,-7,5,4.8),Y,{k:1.4});P.fill('M-26 -8L-30 -5.6L-25.4 -4.6Z',C);P.fill(P.ell(-22.4,-8,1,1.2),INK);for(let i=0;i<4;i++)P.line(`M8 ${-14+i*6.4}Q18 ${-19+i*6.4} 29 ${-15.6+i*6.4}`,al('#8f7a5a',.6),1.6);});mitt(P,58,78,1,S3,{pose:'point',rot:-.72,sleeve:G,arm:8});},
draw1(P){kid(P,29,80,1.1,{big:true,skin:S1,hair:['#6b3f26','bob'],shirt:B,pose:{legs:'none',face:.75,up:-.2,arms:[[-12,-2],[12,-2]]}});kid(P,76,82,.92,{skin:S1,hair:['#b8702c','curly'],shirt:Y,pose:{legs:'none',face:-.75,up:.6,tilt:.1,arms:[[-12,-2],[12,-2]]}});
 P.vol(P.rr(6,78,88,13,2.4),'#c98d5c',{k:2});for(const x of[29,75])P.vol(P.poly(x-14,79.5,x+14,79.5,x+16,87,x-16,87),'#ffffff',{k:1.2});crayon(P,46,81,13,C,.35);crayon(P,59,86,13,G,-2.6);},
draw2(P){sheet(P,45,48,70,74,-.05,()=>{face(P,0,-3,2.2,'#ffd9b0','#8a4a2c',B);});crayon(P,52,57,42,B,.78);mitt(P,82,81,.8,S3,{pose:'fist',rot:-.75,sleeve:Y,arm:4});},
draw3(P){sheet(P,27,50,36,42,-.06,()=>face(P,0,1,1.22,'#ffd9b0',B));sheet(P,73,50,36,42,.06,()=>face(P,0,1,1.22,'#b9784a','#4a2c22'));arrow(P,24,23,50,7,76,23,5);arrow(P,76,76,50,92,24,77,5,B);},
den1(P){P.shade(50,90,38,4,.4);for(const x of[24,71])P.vol(P.rr(x,60,6,30,1.6),'#a86a44',{k:1.6});P.vol(P.rr(17,54,66,8,2.4),'#c98d5c',{k:2});P.vol('M13 26Q32 35 50 35Q68 35 87 26L90 46Q80 54 70 51Q50 57 30 51Q20 54 10 46Z',V,{k:4,tex:40,box:[10,20,80,36],inside:()=>{for(let i=0;i<5;i++)P.fill(star(22+i*14,41+(i%2)*4,3.8),'#ffe08a');}});mitt(P,19,23,.84,S3,{pose:'fist',rot:2.5,sleeve:B,arm:3});mitt(P,83,25,.6,S1,{pose:'fist',rot:-2.4,flip:true,sleeve:Y,arm:6});arrow(P,50,8,50,16,50,29,5);},
den2(P){den(P,()=>{cushion(P,40,86,28,17,K,.04);});cushion(P,70,92,34,20,Y,-.1);arrow(P,84,66,72,48,46,62,5);},
den3(P){den(P,()=>{kid(P,62,91,.8,{big:true,skin:S2,hair:['#6b3f26','curly'],shirt:B,pose:{legs:'none',face:-.3,tilt:-.1,arms:[[-9,-2],[9,-2]]}});kid(P,37,92,.84,{skin:S1,hair:['#b8702c','short'],shirt:Y,pose:{legs:'none',face:.2,tilt:-.08,arms:[[-9,-2],[9,-2]],mouth:'none'}});mitt(P,39,80,.5,S1,{pose:'point',rot:-.05,sleeve:Y,arm:6});});},
socks1(P){for(const[x,y,c,r,k,f]of[[23,35,V,-.3,'stripe'],[52,34,Y,.35,'dot',1],[78,35,B,-.1,'dot'],[24,74,G,.4,'dot',1],[50,71,K,-.25,'stripe'],[78,76,C,.3,'stripe',1]]){P.shade(x+1,y+6,14,8,.26);sock(P,x-(f?-3:3),y,1.14,c,r,k,f);}},
socks2(P){P.shade(28,82,24,5,.36);P.shade(72,82,24,5,.36);sock(P,22,68,1.8,G,0,'stripe');sock(P,66,68,1.8,G,0,'stripe');spark(P,50,16,8);spark(P,64,9,4);spark(P,36,10,4);},
socks3(P){const f=basket(P,64,90,52,34,'#d9a05f');sock(P,50,56,.78,Y,-.3,'dot');sock(P,74,57,.78,B,.18,'stripe');f();balled(P,24,36,15.4,G,-.25);P.line('M10 56Q10 62 13 66M21 58Q22 64 25 67',al(G,.8),2.8);arrow(P,34,16,62,6,66,42,5);},
bed1(P){bed(P,50,49,1.05);},
bed2(P){bed(P,50,52,1.08,null,()=>{bearHead(P,0,-21,1.9);});for(const q of[-1,1])P.vol(P.ell(50+q*15,57,7,5,q*.3),'#b98352',{k:2});},
bed3(P){bed(P,46,59,.86,null,()=>{bearHead(P,0,-20,2.1,true);});P.vol('M80 7A14 14 0 1 0 92 29A12 12 0 0 1 80 7Z','#ffc93c',{k:2});note(P,17.4,19.6,1,B);note(P,37,13,.8,C);},
};
