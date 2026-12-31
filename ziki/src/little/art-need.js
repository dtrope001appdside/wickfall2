// The things a child fetches before the game begins: one small painted picture each, 100 x 100, on nothing.
import {lt,dk,al,leaf,cloud,sky} from '../field/art/pen.js';
import {cushion,ball,sock,pot,basket,star,plate,window_,hand} from '../field/art/things.js';
const INK='#14212b',G='#2fc07a',Y='#ffc531',C='#ff6f52',B='#3d7bff',K='#ff7fb6',V='#8a5cff',T='#2fa3a8',WOOD='#c98a4e',GO='#ff7d3a';
const S1='#8a5636',S2='#c98a5e',S3='#e0a274',S4='#f0c29a';
// a rounded piece of a room, so that a floor or a wall has an edge on the cream card
const inset=(P,x,y,w,h,f)=>{const g=P.g,d=P.rr(x,y,w,h,12);g.save();g.clip(d);f();g.restore();P.line(d,'#8a5b3c',2);};
// a whole small person, feet on y=0. arms: where the two hands are. leg: how long the legs are
const HAIR={
 bob:(P,c)=>P.vol('M-13 4C-16 -12 -8 -17 0 -16.6C8 -17 16 -12 13 4C10 5 9.6 0 9.6 -4C4 -4 -4 -5 -6 -8.4C-7.6 -5 -9.4 -4 -9.6 -1C-9.6 2 -10 5 -13 4Z',c,{k:2.4}),
 curls:(P,c)=>{for(const[x,y,r]of[[-11,-3,4.6],[-10.4,-9.4,5],[-5,-13.4,5.2],[1.6,-14.6,5.2],[7.6,-12,5],[11.2,-6.6,4.6],[11.6,-1,3.6]])P.vol(P.ell(x,y,r,r),c,{k:1.8});},
 short:(P,c)=>P.vol('M-12.2 -1C-14 -13 -7 -16.4 0 -16.2C8 -16.6 14 -12 12.2 -1C10.4 -4 10 -6 8 -8.6C2 -6.4 -5 -6.6 -8.6 -8C-10 -6 -11 -4 -12.2 -1Z',c,{k:2.4})};
const person=(P,x,y,s,{skin=S3,hair='#5b3426',cut='bob',top=Y,legs='#2c4a80',leg=20,body=20,arms=[[-20,-22],[20,-22]],head=1}={})=>P.at(x,y,s,0,()=>{
 const hip=-leg,sh=hip-body,hy=sh-9.6*head;P.shade(1,0,16,4,.4);
 for(const q of[-1,1]){P.limb(`M${q*4.6} ${hip}L${q*5.6} -4`,legs,8.4);P.vol(P.ell(q*7,-2.4,5.4,3.2),C,{k:1.4});}
 arms.forEach(([ax,ay],i)=>{const q=i?1:-1;P.limb(`M${q*7} ${sh+5}L${ax} ${ay}`,top,6.8);P.vol(P.ell(ax+q*1.4,ay,3.9,3.9),skin,{k:1.4});});
 P.vol(`M-8 ${sh}Q0 ${sh-2.6} 8 ${sh}Q11 ${sh+3} 10.8 ${hip+3}Q0 ${hip+6} -10.8 ${hip+3}Q-11 ${sh+3} -8 ${sh}Z`,top,{k:3});
 P.at(0,hy,head,0,()=>{for(const q of[-1,1])P.vol(P.ell(q*12.4,1,2.6,3.2),skin,{k:1});P.vol(P.ell(0,0,12.6,12.4),skin,{k:3});
  HAIR[cut](P,hair);for(const q of[-1,1]){P.fill(P.ell(q*4.6,.8,1.5,1.9),INK);P.fill(P.ell(q*4.6-.5,.1,.5,.5),'#fff');P.fill(P.ell(q*7.8,5,2.2,1.6),al('#ff6f5f',.4));}
  P.line('M-4.4 5.2Q0 9.4 4.4 5.2',dk(skin,.72),1.5);});});
const berry=(P,x,y,s,rot)=>P.at(x,y,s,rot,()=>{P.shade(1,14,11,3.4,.3);P.vol('M0 15C-13 7 -14 -8 -7 -10.4C-3 -11.6 0 -10 0 -10C0 -10 3 -11.6 7 -10.4C14 -8 13 7 0 15Z','#e8362f',{k:4});
 for(const[a,b]of[[-6.6,-3.6],[0,-4.2],[6.6,-3.6],[-3.4,1.2],[3.6,1.2],[0,6],[-6.6,4],[6.4,4]])P.fill(P.ell(a,b,.9,1.4),'#ffe08a');
 P.vol('M-10.6 -12.4Q-6 -13.4 -2.4 -12L-1 -17.6L1.6 -17.6L2.4 -12Q6 -13.4 10.6 -12.4Q8 -7.6 4.6 -8.6L0 -4.4L-4.6 -8.6Q-8 -7.6 -10.6 -12.4Z','#3faa4e',{k:1.8});});
const block=(P,x,y,w,c,f)=>{const d=w*.3,s=w*.72;P.vol(P.poly(x,y-w,x+d,y-w-d*.8,x+w+d,y-w-d*.8,x+w,y-w),lt(c,.42),{k:1.4});P.vol(P.poly(x+w,y-w,x+w+d,y-w-d*.8,x+w+d,y-d*.8,x+w,y),dk(c,.32),{k:1.4});
 P.vol(P.rr(x,y-w,w,w,2.4),c,{k:3,tex:12,box:[x,y-w,w,w]});P.line(P.rr(x+w*.14,y-w*.86,s,s,2),al(lt(c,.7),.8),1.4);f(x+w/2,y-w/2,w*.25);};
const quaver=(P,x,y,s,c,rot)=>P.at(x,y,s,rot,()=>{const d='M8.4 -2V-42C9 -33 22 -31 20 -18C18 -25 13 -26 8.4 -27';P.line(d,dk(c,.42),6);P.vol(P.ell(0,0,11,9,-.35),c,{k:4});P.g.save();P.g.translate(-.5,-.5);P.fill('M8.4 -42C9 -33 22 -31 20 -18C18 -25 13 -26 8.4 -27Z',c);P.line(d,c,4);P.g.restore();P.fill(P.ell(-4,-3.4,3,1.8,-.5),al('#ffffff',.6));});
const crayon=(P,x,y,l,c,rot)=>P.at(x,y,1,rot,()=>{P.vol(`M-4 ${-l+13}L-1.8 ${-l+1}Q0 ${-l-1} 1.8 ${-l+1}L4 ${-l+13}Z`,lt(c,.12),{k:1.6});P.vol(P.rr(-6,-l+12,12,l-12,2),c,{k:3});P.rect(-6,-l+17,12,2.4,dk(c,.45));P.rect(-6,-7.4,12,2.4,dk(c,.45));P.vol(P.rr(-3.8,-l+25,7.6,l-38,3.4),lt(c,.55),{k:1});});

export const NEED={
plant(P){for(const[a,l,w,k]of[[-1.2,40,14,.22],[1.2,41,14,.25],[-.72,50,16,.08],[.7,51,16,.1],[-.24,60,16,-.1],[.3,57,15,-.02],[.02,42,14,-.22]])leaf(P,50+a*3,68,l,w,a,k>=0?dk('#3fb35f',k):lt('#3fb35f',-k));pot(P,50,92,36,'#d9643c');},
grown(P){person(P,33,92,1.06,{skin:S2,hair:'#3a2420',cut:'short',top:T,legs:'#5a4a86',leg:30,body:25,head:.94,arms:[[-15,-24],[22,-25]]});person(P,72,92,.94,{skin:S2,hair:'#3a2420',cut:'curls',top:Y,legs:B,leg:13,body:16,arms:[[-14.4,-28],[15,-14]]});},
jug(P){const g=P.g;P.shade(50,90,30,6,.35);P.line('M66 36C92 30 92 70 66 70','#2f6fa8',9);P.line('M66 36C91 31 91 69 66 69','#8fd0f0',5);
 const d='M20 20Q28 25 30 34C27 44 22 54 23 70C24 86 32 90 48 90C64 90 72 86 73 70C74 54 68 44 67 34L69 20Q44 25 20 20Z';P.vol(d,'#cfeaf6',{k:4,inside:()=>{P.rect(10,46,80,50,P.lin(0,46,0,90,'#5cc4f6','#2a86dc'));P.fill(P.ell(47,46,24,4.4),'#a8e6ff');P.fill(P.ell(38,66,2.6,2.6),al('#ffffff',.6));P.fill(P.ell(54,74,2,2),al('#ffffff',.6));P.fill(P.ell(58,60,1.7,1.7),al('#ffffff',.6));}});P.line(d,'#2f6fa8',2.6);P.line('M33 50Q29 62 31 76',al('#ffffff',.8),3);},
feet(P){P.shade(50,88,38,5,.3);for(const q of[-1,1])P.at(50+q*20,52,[q,1],q*.12,()=>{const c=S4;
  P.vol('M-7 30C-10 16 -15 2 -13.4 -10C-12 -20 10 -20 13 -9C15 2 9 16 8 30Z',c,{k:4});
  [[-8.4,-23.4,6.6,7.6],[1,-24,4.2,5],[7.6,-20.6,3.7,4.4],[12.6,-15.4,3.3,3.9],[15.6,-9,2.9,3.4]].forEach(([x,y,r,h])=>{P.vol(P.ell(x,y,r,h),c,{k:1.8,dark:.7});P.fill(P.ell(x,y-h*.36,r*.55,h*.36),'#ff9f9a');});
  P.vol(P.rr(-12,20,24,17,4),B,{k:3});P.vol(P.rr(-13,16,26,8,3.4),lt(B,.3),{k:1.6});});
 for(const q of[-1,1])for(const[r,h]of[[41,9]])P.line(`M${50+q*r} ${50-h}Q${50+q*(r+3)} 50 ${50+q*r} ${50+h}`,GO,3);},
room(P){inset(P,7,14,86,74,()=>{P.rect(0,0,100,46,P.lin(0,14,90,46,lt(T,.4),T));P.rect(0,42,100,4,'#fff0cf');P.rect(0,46,100,60,P.lin(0,46,0,90,'#dfa468','#b9743f'));for(let i=-4;i<14;i++)P.line(`M${50+(i*12-50)*.8} 46L${50+(i*12-50)*1.7} 92`,al('#7a4526',.45),.9);
 P.at(50,68,[1,.44],0,()=>{P.shade(0,5,38,38,.35);P.vol(P.ell(0,0,36,36),C,{k:4});P.fill(P.ell(0,0,27,27),'#fff0cf');P.fill(P.ell(0,0,19,19),Y);P.fill(P.ell(0,0,10,10),C);});});},
lamp(P){P.glow(50,40,44,'#ffc93a',.85);P.shade(50,90,24,5,.4);P.vol('M46 56H54V72Q68 76 68 88Q50 93 32 88Q32 76 46 72Z',B,{k:4});P.fill(P.ell(50,57,28,5),'#fff6c8');P.vol('M36 20Q50 17 64 20L79 55Q50 63 21 55Z','#ffd23f',{k:4,inside:()=>P.glow(50,48,26,'#fffbe0',.95)});P.line('M21 55Q50 63 79 55','#f2922e',3);P.line('M36 20Q50 17 64 20','#f2922e',2.6);
 for(const d of['M14 34L8 31','M86 34L92 31','M22 17L17 11','M78 17L83 11','M50 11V7','M13 66L8 69','M87 66L92 69'])P.line(d,'#f7a823',3.2);},
wall(P){inset(P,7,10,86,80,()=>{P.rect(0,0,100,74,P.lin(0,10,90,74,'#f0a080','#d9705a'));for(let i=0;i<9;i++)P.rect(9+i*11,0,4.6,74,al('#ffe0c0',.2));P.rect(0,76,100,30,P.lin(0,76,0,90,'#8a6ab0','#5f4a86'));P.rect(0,70,100,6.4,'#fff0cf');P.rect(0,75.6,100,1.2,al('#5a2a30',.4));P.fill('M4 92L30 24L82 54Z',P.lin(8,90,56,38,al('#fff3b0',.85),al('#fff3b0',.25)));P.fill(P.ell(56,38,31,25,.1),P.rad(56,38,31,'#fffce8',[.62,'#fff2b4'],[.8,al('#ffe89a',.75)],al('#ffe08a',0)));});},
hands(P){P.at(28,50,1.14,-.1,()=>hand(P,0,0,1,S3,{sleeve:Y}));P.at(72,50,1.14,.1,()=>hand(P,0,0,1,S3,{sleeve:Y,flip:true}));},
banana(P){P.shade(52,86,34,5,.3);P.vol('M22 14C28 11 31 15 30 20C34 46 52 64 80 66C88 67 90 72 86 76C62 92 14 74 20 22Z','#ffd02e',{k:7,light:.7,dark:.5});P.line('M25.6 26C27 54 48 74 80 72',al('#d99a1a',.8),1.8);P.vol('M20 24L19 11Q24 6 29 11L30 21Q25 26 20 24Z','#8a6a2a',{k:1.6});P.vol('M81 65.6Q90 66 90 72Q88 78 83 77.4Q86 71 81 65.6Z','#6a4a24',{k:1.2});},
strawberry(P){berry(P,50,32,1.34,.08);berry(P,28,68,1.42,-.2);berry(P,72,68,1.42,.22);},
yoghurt(P){P.shade(50,90,32,6,.4);P.vol('M22 44L30 87Q50 93 70 87L78 44Z',B,{k:6,tex:0});P.fill('M25 57Q50 66 75 57L72.4 72Q50 80 27.8 72Z','#ff9fc4');P.vol(P.ell(50,44,31,9.6),lt(B,.35),{k:1.6});P.fill(P.ell(50,44,27,7.4),'#c9dcec');
 P.at(64,40,1,.32,()=>{P.line('M0 0V-26',dk('#c9772e',.4),6.4);P.line('M0 0V-26','#e8963f',4.2);P.vol(P.ell(0,-28,5.4,6.6),'#e8963f',{k:1.8});});
 P.vol('M24 45C24 38 32 38 35 35C38 28 46 32 50 27C54 32 60 32 62 36C68 37 76 39 76 45Q50 56 24 45Z','#ffffff',{k:4,dark:.4,light:0});P.line('M34 43Q46 47 58 40M42 35Q48 38 54 34',al('#8fb0cc',.75),1.8);},
bowl(P){P.at(66,54,1,.5,()=>{P.line('M0 14V-34',dk(WOOD,.45),7.4);P.line('M0 14V-34',WOOD,5);P.vol(P.ell(0,-38,8,10),lt(WOOD,.12),{k:2.6});P.fill(P.ell(0,-38,4.6,6.4),al(dk(WOOD,.5),.4));});P.shade(48,90,36,6,.4);P.fill(P.ell(48,52,40,9),dk(B,.5));P.at(66,54,1,.5,()=>{P.line('M0 6V-12',dk(WOOD,.45),7.4);P.line('M0 6V-12',WOOD,5);});P.vol('M8 52C10 76 26 90 48 90C70 90 86 76 88 52Q80 61 48 61Q16 61 8 52Z',B,{k:8,tex:20,box:[8,52,80,40]});P.line('M8.6 52Q16 61 48 61Q80 61 87.4 52',lt(B,.6),2.4);P.line('M16 70Q28 77 48 77Q68 77 80 70',al('#ffffff',.75),3);},
snack(P){P.shade(50,72,46,20,.35);P.at(50,58,[1,.7],0,()=>{P.vol(P.ell(0,0,43,43),'#4fb4d0',{k:5});P.fill(P.ell(0,0,32,32),'#8fdcec');P.line(P.ell(0,0,32,32),al('#ffffff',.6),1.4);});
 const slice=(x,y,r)=>P.at(x,y,1,r,()=>{P.vol('M-19 -8C-14 16 14 16 19 -8Q0 -1 -19 -8Z','#fff3c4',{k:2});P.line('M-19 -8C-14 16 14 16 19 -8','#e03a34',4.4);P.fill(P.ell(-3,1.6,1.4,2.2,.5),'#7a4a2a');});
 P.at(39,41,1,-.16,()=>{P.vol('M-18 7C-17 -16 17 -16 18 7Z','#ff8f1e',{k:2.4});P.fill('M-14 5C-13 -11 13 -11 14 5Z','#ffb84a');P.line('M0 5L-9 -5M0 5V-8M0 5L9 -5','#fff0cf',1.7);});slice(34,58,.24);slice(39,74,.06);
 P.at(68,59,1,.2,()=>{P.shade(1,3,18,16,.3);P.vol(P.rr(-15.5,-15.5,31,31,4),'#eab45c',{k:3.4});for(const a of[-8,0,8])for(const b of[-8,0,8])P.fill(P.ell(a,b,1.7,1.7),'#8a5628');});},
note(P){quaver(P,30,80,1.14,V,-.08);quaver(P,66,62,1.06,C,.1);},
ball(P){ball(P,34,72,27,C,'#fff0cf');P.at(66,88,1,0,()=>{P.shade(6,0,25,5,.4);P.vol('M-10 -22L10 -22L11 -14C17 -13 26 -12 27 -6C28 -1 24 1 18 1H-6C-13 1 -12 -8 -10 -22Z',G,{k:3.4,inside:()=>{for(const q of[-19,-13,-7])P.rect(-14,q,27,2.8,'#eafff0');P.fill('M18 -16Q13 -6 17 3H34V-16Z',Y);P.fill('M-14 -7Q-5 -5 -4 4H-16Z',Y);}});for(const[y,w,k]of[[-23,13,.1],[-29.4,14,.3]])P.vol(P.ell(0,y,w,5.8),lt(G,k),{k:2.2});P.fill(P.ell(0,-31.4,8.6,2.5),dk(G,.55));});},
blocks(P){P.shade(52,90,44,6,.4);block(P,10,90,34,B,(x,y,r)=>P.fill(P.ell(x,y,r,r),'#fff3d0'));block(P,49,90,34,C,(x,y,r)=>P.fill(star(x,y,r*1.3),'#fff3d0'));block(P,29,54,34,Y,(x,y,r)=>P.fill(P.poly(x,y-r*1.1,x+r*1.2,y+r,x-r*1.2,y+r),'#d9503a'));},
cushion(P){P.shade(50,84,42,7,.35);cushion(P,50,82,80,58,K);for(const[x,y]of[[9,24],[91,24],[9,82],[91,82]])P.vol(P.ell(x+(x<50?2:-2),y,4,4),Y,{k:1.4});P.fill(star(50,51,13),Y);P.line(star(50,51,13),'#d97a1e',1.4);},
window(P){window_(P,17,14,66,62,P=>{sky(P,{L:12,T:8,R:88,B:80},'day');P.rect(12,8,76,72,P.lin(0,10,0,78,'#4aa8ea','#b4e4f8'));cloud(P,49,48,1.35,'#ffffff');},'#c9803f');},
blanket(P){P.shade(50,85,45,6,.4);const c='#f0688c',l=lt(c,.55);
 for(const[y,k]of[[70,.2],[60,.08]])P.vol(P.rr(8,y,84,13,6.5),dk(c,k),{k:2.6,inside:()=>{for(const x of[22,44,66])P.rect(x,y,9,13,l);}});
 for(let i=0;i<18;i++)P.line(`M${13+i*4.36} 60v8.6`,i%2?l:Y,2.4);
 P.vol('M24 20Q50 17 76 20Q80 20 82 24L93 54Q95 62 88 62H12Q5 62 7 54L18 24Q20 20 24 20Z',c,{k:4,inside:()=>{for(const[a,b]of[[31,22],[47,44],[63,66]])P.fill(P.poly(a,14,a+6.6,14,b+9,66,b,66),l);for(const[y,h]of[[27,4],[38,5],[51,6]])P.rect(4,y,92,h,al(l,.75));}});
 P.vol('M76 20Q80 20 82 24L88 40Q70 40 62 20Z',Y,{k:2.6});P.line('M10 57Q50 61 90 57',al('#ffffff',.35),2);},
ear(P){P.vol('M30 86C20 84 22 70 18 60C10 44 12 18 36 13C58 10 68 30 62 46C58 58 50 60 47 72C44 84 38 88 30 86Z',S3,{k:6});P.line('M24 46C20 28 34 20 44 25C54 30 52 42 46 48',dk(S3,.45),4);P.line('M32 48C30 38 38 33 42 39C44 46 34 50 35 60C36 66 32 70 29 68',dk(S3,.55),4);
 P.line('M72 38Q80 50 72 62',GO,4.6);P.line('M82 28Q94 50 82 72',GO,4.6);},
quiet(P){P.shade(50,90,42,6,.4);for(const x of[24,76])P.limb(`M${x} 82V89`,'#7a4a2a',6);P.vol('M20 60C14 20 30 10 50 10C70 10 86 20 80 60Z',V,{k:6,tex:20,box:[18,10,64,50]});P.vol(P.rr(22,54,56,28,6),dk(V,.12),{k:4});P.vol(P.rr(24,50,52,14,7),lt(V,.25),{k:3});for(const x of[8,74])P.vol(`M${x} 84V54Q${x} 44 ${x+9} 44Q${x+18} 44 ${x+18} 54V84Q${x+9} 87 ${x} 84Z`,lt(V,.06),{k:4});P.at(50,54,1,-.12,()=>cushion(P,0,0,28,22,Y));},
arms(P){person(P,50,92,1.3,{skin:S1,hair:'#2a1a18',cut:'curls',top:C,legs:B,leg:15,body:18,arms:[[-29,-38],[29,-38]]});},
book(P){P.shade(52,90,34,5,.4);P.vol('M20 14L78 14Q84 14 84 20V86Q84 90 78 90H26Q18 90 18 84V20Q18 14 24 14Z',dk(B,.3),{k:3});P.rect(24,80,58,7,'#fff6dc');for(const y of[82.4,84.8])P.line(`M25 ${y}H81`,'#c9b48a',.7);P.vol(P.rr(18,10,64,70,5),B,{k:4,tex:20,box:[18,10,64,70]});P.rect(18,14,9,62,dk(B,.35));P.vol(star(55,45,21),Y,{k:3});P.line(P.rr(32,15,45,60,4),lt(B,.6),2);},
paper(P){const sh=(x,y,r,c)=>P.at(x,y,1,r,()=>{P.shade(2,4,34,40,.32);P.vol(P.rr(-25,-33,50,66,2),c,{k:2,light:.1,dark:.3});P.line(P.rr(-25,-33,50,66,2),'#6f93b8',1.8);});sh(40,46,-.16,'#dcecf8');sh(58,54,.12,'#ffffff');P.at(58,54,1,.12,()=>P.vol('M25 -21L13 -33L13 -21Z','#b9d2ea',{k:1}));},
pencils(P){P.shade(50,88,34,6,.35);crayon(P,30,86,68,B,-.24);crayon(P,43,88,74,G,-.08);crayon(P,57,88,74,Y,.08);crayon(P,70,86,68,C,.24);},
table(P){P.shade(50,90,44,5,.35);const ch=(x,q)=>P.at(x,90,[q,1],0,()=>{P.limb('M-8 -26L-9 -2',dk(C,.18),5);P.limb('M10 -26L11 -2',dk(C,.1),5);P.limb('M-8 -26L-9 -58',C,5.4);P.vol(P.rr(-13,-66,9,28,4),lt(C,.1),{k:2.4});P.vol(P.rr(-12,-31,27,7,3.4),C,{k:2});});ch(20,1);ch(80,-1);
 for(const x of[34,66])P.limb(`M${x} 48V86`,dk(WOOD,.1),6.6);P.vol('M28 34H72L80 45H20Z',lt(WOOD,.35),{k:2});P.vol(P.rr(20,44,60,8,3),WOOD,{k:2.4});},
basket(P){const f=basket(P,50,90,80,44,'#e0a050');P.vol('M52 58C48 46 54 38 60 40C62 30 70 34 74 38C80 32 90 40 86 56Z',V,{k:3});P.line('M61 42Q60 50 64 56M75 40Q72 48 76 54',al(dk(V,.6),.55),1.6);P.at(33,36,1,-.36,()=>sock(P,0,0,1.15,G));P.at(74,32,1,.3,()=>sock(P,0,0,1,K,0,'dot'));f();
 P.at(48,56,1,.05,()=>{P.vol('M-9 -15Q0 -9 9 -15L23 -8L18 5L12 2L13 24Q0 27 -13 24L-12 2L-18 5L-23 -8Z',Y,{k:3});P.line('M-9 -15Q0 -7 9 -15',dk(Y,.4),2);P.fill(star(0,9,7),C);});},
socks(P){P.shade(50,88,42,6,.4);const s=(x,y,z,c,r,k,f)=>P.at(x,y,1,r,()=>sock(P,0,0,z,c,0,k,f));s(41,42,1.3,K,-.35,'stripe');s(66,44,1.3,Y,.35,'dot',true);s(29,68,1.4,B,-.55,'dot');s(71,68,1.4,G,.55,'stripe',true);s(47,77,1.5,C,.02,'stripe');},
toy(P){const c='#c98d52';P.shade(50,92,32,5,.4);P.at(50,90,1,0,()=>{for(const q of[-1,1]){P.vol(P.ell(q*17,-9,12,9.6,q*.4),c,{k:3});P.fill(P.ell(q*19,-9,6,5,q*.4),lt(c,.6));P.vol(P.ell(q*19,-30,7,12,-q*.6),c,{k:3});}P.vol(P.ell(0,-24,19,21),c,{k:5,tex:20,box:[-19,-45,38,42]});
 P.at(3,-21,1,.12,()=>{P.vol(P.rr(-8.6,-8.6,17.2,17.2,3),T,{k:1.8});P.g.save();P.g.setLineDash([2.4,2.4]);P.line(P.rr(-6.6,-6.6,13.2,13.2,2),'#fff0cf',1.3);P.g.restore();});
 P.vol(P.ell(-16,-74,7.6,7.6),c,{k:3});P.fill(P.ell(-16,-73.4,4,4),lt(c,.6));P.vol(P.ell(0,-59,21,19),c,{k:5,tex:16,box:[-20,-78,40,38]});P.vol('M12 -76C24 -80 32 -66 28 -54C24 -48 18 -54 18 -62C17 -68 14 -70 12 -76Z',dk(c,.14),{k:3});
 P.vol(P.ell(0,-53,9.6,7.6),lt(c,.6),{k:1.6});P.fill(P.ell(0,-56.6,3.6,2.6),INK);P.line('M0 -54V-51.6M-4.4 -51Q0 -47.6 4.4 -51',INK,1.5);for(const q of[-1,1]){P.fill(P.ell(q*8.4,-63,2.5,2.9),INK);P.fill(P.ell(q*8.4-.8,-64,.9,.9),'#fff');}});},
pillow(P){P.shade(50,78,44,7,.4);P.vol('M10 34Q12 26 20 30Q50 20 80 30Q88 26 90 34Q86 52 90 70Q88 78 80 74Q50 82 20 74Q12 78 10 70Q14 52 10 34Z','#8fc4f4',{k:7,light:.4});P.line('M22 38Q30 44 32 50M78 66Q70 62 68 56',al('#2f5f9a',.45),1.8);P.fill('M54 38A14 14 0 1 0 62 60A12 12 0 0 1 54 38Z','#fff6c8');for(const[x,y]of[[70,42],[30,62],[74,58]])P.fill(star(x,y,3.6),'#fff6c8');}
};
