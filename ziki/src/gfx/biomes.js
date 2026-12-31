// Seven places. Each is a list of strips from far (z=-90) to near (z=+7); the light comes from the mood.
import * as P from './parts.js';
const TAU=Math.PI*2,LEAF={LEAF:1,SWAY:1},BR={LEAF:1,SWAY:1,PIX:1,VEIN:1},TR={BARK:1,PIX:1,one:1},EM={SWAY:1};
const pick=(l,s)=>l[Math.floor(s*l.length)%l.length];
// crowns: a tree's worth of leaf clouds around a trunk
const crown=(W,g,geo,k,{y=[6,18],r=5,s=[3,5],c,extra=false,mirror=false,mo=LEAF,v=.3,flat=.8,dz=1,top=false})=>W.strew(g,geo,mo,k,(p,q,j,R)=>{if(top&&!j){const e=s[1];p.y=y[0]+q.t*.6;p.sx=e*1.2;p.sy=e*flat;p.sz=e;p.ry=q.s*6;p.c=pick(c,q.t);p.v=v;return;}const a=j*2.4+q.s*6,u=(j+.5)/k;p.x+=Math.cos(a)*r*(.45+.6*R());p.z+=Math.sin(a)*r*.6*dz;p.y=y[0]+(y[1]-y[0])*u+q.t*2;const e=s[0]+(s[1]-s[0])*R();p.sx=e*1.15;p.sy=e*flat;p.sz=e;p.ry=R()*TAU;p.rz=(R()-.5)*.3;p.c=pick(c,R());p.v=v;p.k=.82+.36*u;},{extra,mirror,mirrorGeo:mirror&&P.puff(34,.85)});
export const BIOMES={
canopy(W){const G=['#3f9a3c','#5aa83a','#2f8a48','#7cb53c','#93b83a'];
 // far crowns like clouds, and a fall of water between them
 const far=W.grove({z:[-90,-78],every:8,tag:'far'});crown(W,far,P.puff(20,1.1),3,{y:[-20,9],r:7,s:[8,13],c:['#4f9a58','#6aa850'],flat:.75});
 const fg=W.grove({z:[-73,-73],every:46,tag:'falls',jz:0});W.strew(fg,P.cliff(2,3,{a:'#3d5a58',b:'#7f9274',c:'#c7b083'}),{ROCK:1},2,(p,q,j)=>{p.x+=j?11:-10;p.y=j?1:3;p.sx=2.1;p.sy=1.25;p.sz=1.4;p.ry=j*2.2;});W.veil('falls',fg,1,(q)=>{q.y=17;q.w=5.4;q.h=44;q.z+=2.5;q.e=1.6;q.c='#7fd0d8';},{order:60});
 const f2=W.grove({z:[-68,-50],every:9,tag:'f2'});W.strew(f2,P.trunk(1),TR,1,(p,q)=>{p.sx=p.sz=1.3+q.s*.9;p.sy=1.2;p.ry=q.t*6;});crown(W,f2,P.puff(42,.74),4,{y:[6,27],r:8,s:[4.5,7.5],c:G});crown(W,f2,P.puff(42,.74),1,{y:[-13,-9],r:6,s:[6,8],c:['#2f7a48','#3f8f44']});
 const f1=W.grove({z:[-42,-25],every:9.5,tag:'f1'});W.strew(f1,P.trunk(2),TR,1,(p,q)=>{p.sx=p.sz=.95+q.s*.7;p.ry=q.t*6;});crown(W,f1,P.puff(110,.5),4,{y:[7,20],r:6,s:[3,4.8],c:G});crown(W,f1,P.puff(110,.5),1,{y:[-10,-7],r:4,s:[3.6,5],c:['#2f8a48','#4f9a3c'],extra:true});
 const n1=W.grove({z:[-19,-11],every:11,tag:'n1'});W.strew(n1,P.trunk(0),TR,1,(p,q)=>{p.sx=p.sz=.8+q.s*.5;p.ry=q.t*6;});crown(W,n1,P.puff(230,.35),2,{y:[8.5,13],r:4.6,s:[2.2,3.1],c:G});
 W.strew(n1,P.vine(12),LEAF,3,(p,q,j,R)=>{p.x+=(j-1)*3+R()*2;p.y=13+R()*3;p.z+=1.5;p.sy=.7+R()*.6;p.ry=R()*6;p.c='#6fa83e';});
 W.strew(n1,P.fern(9),LEAF,2,(p,q,j,R)=>{p.x+=(j?1:-1)*1.0;p.y=(j?4.6:.8)+R()*2;p.z+=1.2;p.rz=(j?-.6:.6);p.rx=.4;const e=1.4+R()*.7;p.sx=p.sy=p.sz=e;p.c='#76b840';},{extra:true});
 // the green below, falling away into bright mist
 const lo=W.grove({z:[-20,-6],every:4.2,tag:'lo'});W.strew(lo,P.broad(7),BR,1,(p,q)=>{p.y=-6.6+q.s*1.8+p.z*.06;const e=1.9+q.t*1.3;p.sx=p.sy=p.sz=e;p.ry=q.t*6;p.c=pick(['#3f9a48','#7ab53a','#2f8a58'],q.s);});W.strew(lo,P.puff(110,.5),LEAF,1,(p,q)=>{p.x+=2;p.y=-8.6+q.t*1.6;const e=2.4+q.s;p.sx=e*1.3;p.sy=e*.8;p.sz=e;p.c=pick(G,q.t);});
 const ce=W.grove({z:[-8,-4],every:5.4,tag:'ce'});W.strew(ce,P.spray(),LEAF,1,(p,q)=>{p.y=10.4+q.s*1.6;const e=1.25+q.t*.5;p.sx=p.sy=p.sz=e;p.ry=(q.t-.5);p.c=pick(['#6fb23a','#8fc03e','#4f9f40'],q.s);});
 const bl=W.grove({z:[-13,-7],every:9,tag:'bl'});W.strew(bl,P.bloomPlant(),LEAF,1,(p,q)=>{p.y=-3.6+q.s*1.2;const e=1.7+q.t*.6;p.sx=p.sy=p.sz=e;p.c=pick(['#ff8f7a','#ffd25e','#ffb0cf'],q.t);p.v=.1;},{extra:true});
 const m=W.grove({z:[-60,-14],every:15,tag:'mist'});W.veil('mist',m,1,(q,s)=>{q.y=-6.5+s.s*3+q.z*-.02;q.w=17+s.t*9;q.h=4.5+s.s*3;},{extra:false});
 const sh=W.grove({z:[-32,-5],every:8,tag:'sh'});W.veil('shafts',sh,1,(q,s)=>{q.y=19;q.w=.8+s.s*1.9;q.h=13;q.e=6+s.t*3;q.k=.75+s.t*.6;},{extra:true});
 W.air(W.air_specks({n:90,col:'#ffe08a',size:.055}));W.front('#1f6a4c');},

market(W){const G=['#3b5f8a','#4a4f94','#2f7a86','#6a5a9c'];const T={d:'#2a1f3c',m:'#6b4560',l:'#d08a72',moss:'#5a7a86'};
 const far=W.grove({z:[-90,-78],every:9.4,tag:'far'});crown(W,far,P.puff(20,1.1),3,{y:[-20,8],r:7,s:[8,13],c:['#5a5a9a','#6f5f9c'],flat:.75});
 const f2=W.grove({z:[-66,-46],every:11,tag:'f2'});W.strew(f2,P.trunk(1,T),TR,1,(p,q)=>{p.sx=p.sz=1.5+q.s*.8;p.sy=1.2;p.ry=q.t*6;});crown(W,f2,P.puff(42,.74),3,{y:[11,27],r:8,s:[4.5,7.5],c:G});W.strew(f2,P.hut(1),{PIX:1},2,(p,q,j,R)=>{p.x+=(j?2.4:-2.4);p.z+=2.4;p.y=(j?7:-1)+q.s*4;const e=1.5+R()*.4;p.sx=p.sy=p.sz=e;p.ry=(R()-.5)*.8;});
 const f1=W.grove({z:[-32,-20],every:12,tag:'f1'});W.strew(f1,P.trunk(2,T),TR,1,(p,q)=>{p.sx=p.sz=1.05+q.s*.5;p.ry=q.t*6;});crown(W,f1,P.puff(110,.5),2,{y:[11.5,18],r:6,s:[3,4.6],c:G});
 W.strew(f1,P.hut(2),{PIX:1},2,(p,q,j,R)=>{p.x+=(j?1.9:-2.1);p.z+=2.2;p.y=(j?6.2:-1.6)+q.s*2.4;const e=1.12+R()*.25;p.sx=p.sy=p.sz=e;p.ry=(R()-.5)*.7;});
 W.strew(f1,P.bridge(1),{PIX:1,SWAY:1},1,(p,q)=>{p.x+=6.5;p.z+=3.2;p.y=-1.9+q.s*2.6;p.sx=1.12;p.ry=(q.t-.5)*.35;p.rz=(q.s-.5)*.16;});W.strew(f1,P.bridge(1),{PIX:1,SWAY:1},1,(p,q)=>{p.x+=6;p.z-=2;p.y=6.6+q.t*2.6;p.sx=1.2;p.ry=(q.s-.5)*.4;p.rz=(q.t-.5)*.2;},{extra:true});
 W.strew(f1,P.awning(),{PIX:1},1,(p,q)=>{p.x+=4.8;p.z+=4;p.y=-4.4+q.t;p.sx=p.sy=p.sz=1.25;p.ry=(q.s-.5)*.5;},{extra:true});
 const n1=W.grove({z:[-13,-9.5],every:16,tag:'n1'});W.strew(n1,P.trunk(0,T),TR,1,(p,q)=>{p.sx=p.sz=.75+q.s*.25;p.ry=q.t*6;});W.strew(n1,P.hut(2),{PIX:1},1,(p,q)=>{p.x+=q.s>.5?1.7:-1.7;p.z+=1.6;p.y=6.6+q.t*1.6;p.sx=p.sy=p.sz=.82;p.ry=(q.s-.5)*.7;});W.strew(n1,P.bridge(),{PIX:1,SWAY:1},1,(p,q)=>{p.x+=7.5;p.y=-3.3+q.t*.8;p.z+=1;p.sx=1.3;p.ry=(q.s-.5)*.3;});crown(W,n1,P.puff(150,.42),2,{y:[10,13.5],r:4.6,s:[2.2,3],c:G});
 // lanterns, everywhere
 const s1=W.grove({z:[-27,-15],every:7,tag:'s1'});W.strew(s1,P.lampString(12,0,1),EM,2,(p,q,j,R)=>{p.y=(j?9.6:3.8)+q.s*2.6;p.ry=(R()-.5)*.5;p.rz=(R()-.5)*.22;p.x+=j*3;p.v=.1;});
 const s0=W.grove({z:[-10,-5.5],every:9,tag:'s0'});W.strew(s0,P.lampString(10,3),EM,1,(p,q)=>{p.y=9.2+q.s*1.4;p.ry=(q.t-.5)*.5;p.rz=(q.s-.5)*.2;p.v=.1;});
 const L=['#ff7a4e','#ffb930','#ff86b0','#ff9a3d','#9a78ff'];for(const k of[0,1]){const g=W.grove({z:[-9,-3.8],every:11,tag:'L'+k});W.strew(g,P.bigLamp(k),EM,1,(p,q)=>{p.y=5.6+q.s*2.6;p.sx=p.sz=p.sy=.62+q.t*.3;p.c=pick(L,q.t);p.v=.08;});W.veil('halos',g,1,(q,s)=>{q.y=5.6+s.s*2.6;q.z-=.4;q.w=q.h=2.3*(.62+s.t*.3);q.c=pick(L,s.t);q.k=.62;},{});}
 const hh=W.grove({z:[-30,-18],every:5,tag:'hh'});W.veil('halos',hh,1,(q,s)=>{q.y=-4+s.s*14;q.w=q.h=2+s.t*2;q.c=pick(L,s.s);q.k=.3;},{extra:true});
 const lo=W.grove({z:[-20,-7],every:4.6,tag:'lo'});W.strew(lo,P.puff(110,.5),LEAF,1,(p,q)=>{p.y=-9+q.t*1.8;const e=2.5+q.s;p.sx=e*1.3;p.sy=e*.8;p.sz=e;p.c=pick(G,q.t);});
 const ce=W.grove({z:[-7,-4],every:7.2,tag:'ce'});W.strew(ce,P.spray(),LEAF,1,(p,q)=>{p.y=11.2+q.s*1.4;const e=1.2+q.t*.5;p.sx=p.sy=p.sz=e;p.ry=q.t-.5;p.c=pick(['#4a6fa0','#5a62a8','#3a8a92'],q.s);});
 const m=W.grove({z:[-60,-14],every:15,tag:'mist'});W.veil('mist',m,1,(q,s)=>{q.y=-7+s.s*3;q.w=17+s.t*9;q.h=4.5+s.s*3;});
 W.air(W.air_specks({n:60,col:'#ffb36a',size:.06,rise:.3}));W.front('#38307a');},

canyon(W){const A={a:'#2a3154',b:'#75688a',c:'#cf8a72',moss:'#4aa860'},G=['#2f8a5e','#3f9a50','#5aa84a','#2a7a68'];const RK={ROCK:1,PIX:1};W.wet(1);
 const far=W.grove({z:[-90,-76],every:11,tag:'far'});W.strew(far,P.cliff(2,5,A),{ROCK:1},1,(p,q)=>{p.sx=1.7+q.s;p.sy=1.5+q.t*1.1;p.sz=1.5;p.y=-6+q.t*6;p.ry=q.s*6;});
 const f3=W.grove({z:[-62,-50],every:17,tag:'f3'});W.strew(f3,P.cliff(2,2,A),{ROCK:1},2,(p,q,j)=>{p.x+=j?6.5:-6;p.sx=1.15+q.s*.3;p.sy=(j?1.35:1.55)+q.t*.3;p.sz=1.2;p.y=-1+q.t*3;p.ry=q.s*6+j*2;});W.veil('falls',f3,1,(q,s)=>{q.y=20+s.t*4;q.z+=1.8;q.w=2.6+s.s*1.6;q.h=42;q.e=1.6;q.c='#5fb8d0';},{order:62});crown(W,f3,P.puff(42,.74),3,{y:[21,26],r:9,s:[3.5,5.5],c:G,flat:.7});
 const f1=W.grove({z:[-34,-24],every:15,tag:'f1'});W.strew(f1,P.cliff(3,1,A),RK,1,(p,q)=>{p.sx=.95+q.s*.35;p.sy=.95+q.t*.3;p.y=-5+q.t*4;p.ry=q.s*6;});crown(W,f1,P.puff(110,.5),3,{y:[11,15],r:4.4,s:[2.2,3.6],c:G,flat:.75});W.strew(f1,P.fern(9),LEAF,4,(p,q,j,R)=>{p.x+=(j-1.5)*2.1;p.z+=3.7;p.y=-4+j*3.4+R()*2;p.rx=.7;const e=1.8+R();p.sx=p.sy=p.sz=e;p.c=pick(G,R());},{extra:true});W.veil('falls',f1,1,(q,s)=>{q.x+=7.4;q.y=9+s.t*5;q.w=2.1+s.s*1.1;q.h=26;q.e=1.2;q.c='#6fc8dc';},{order:64});W.strew(f1,P.cliff(2,7,A),RK,1,(p,q)=>{p.x+=7.4;p.z-=3.4;p.sx=.8;p.sy=.95;p.y=-5+q.t*5;p.ry=1;});
 const ar=W.grove({z:[-19,-15],every:31,tag:'ar'});W.strew(ar,P.arch(A),RK,1,(p,q)=>{p.y=1.4+q.s*2;p.sx=1.05;p.ry=(q.t-.5)*.4;});W.strew(ar,P.vine(12),LEAF,5,(p,q,j,R)=>{p.x+=(j-2)*2.6;p.y=6.2+q.s*2-Math.abs(j-2)*.8;p.sy=.35+R()*.45;p.ry=R()*6;p.c='#4fa858';});W.strew(ar,P.fern(9),LEAF,5,(p,q,j,R)=>{p.x+=(j-2)*2.5;p.y=8.7+q.s*2-(j-2)*(j-2)*.55;const e=1+R()*.7;p.sx=p.sy=p.sz=e;p.c=pick(G,R());});
 const n1=W.grove({z:[-13,-9],every:12,tag:'n1'});W.strew(n1,P.cliff(3,8,A),RK,1,(p,q)=>{p.sx=.55+q.s*.15;p.sy=.62;p.sz=.6;p.y=-13.5+q.t*3;p.ry=q.t*6;});W.strew(n1,P.fern(9),LEAF,3,(p,q,j,R)=>{p.x+=(j-1)*1.6;p.y=-2.9+q.t*3-Math.abs(j-1)*1;p.z+=.8;const e=1.2+R()*.6;p.sx=p.sy=p.sz=e;p.c=pick(G,R());});
 const lo=W.grove({z:[-16,-7],every:5,tag:'lo'});W.strew(lo,P.broad(7),BR,1,(p,q)=>{p.y=-6.8+q.s*1.4;const e=1.8+q.t*1.1;p.sx=p.sy=p.sz=e;p.ry=q.t*6;p.c=pick(['#2f8a5e','#4a9f58','#2a7a78'],q.s);});W.strew(lo,P.boulder(A),RK,1,(p,q)=>{p.x+=2.4;p.y=-7.4+q.t;const e=1.6+q.s;p.sx=p.sy=p.sz=e;p.ry=q.t*6;});
 const ce=W.grove({z:[-8,-4.5],every:8,tag:'ce'});W.strew(ce,P.spray(),LEAF,1,(p,q)=>{p.y=11+q.s*1.4;const e=1.25+q.t*.5;p.sx=p.sy=p.sz=e;p.ry=q.t-.5;p.c=pick(G,q.s);});
 const m=W.grove({z:[-66,-12],every:11,tag:'mist'});W.veil('mist',m,1,(q,s)=>{q.y=-6+s.s*6;q.w=15+s.t*9;q.h=4+s.s*3.5;});
 W.air(W.air_rain(260),200);W.front('#1f5068');},

lake(W){W.water(-2.6);const G=['#4f9f7a','#6aab6a','#3f8f86','#8ab86a'],MI=true;
 const far=W.grove({z:[-90,-84],every:22,tag:'far'});W.strew(far,P.hill(),{},2,(p,q,j)=>{p.x+=j*10;p.z+=j*4;p.y=-3.4;p.sx=17+q.s*9;p.sy=(j?17:30)+q.t*13;p.sz=8;p.ry=q.t*.6;p.c=j?'#6f9f9a':'#7f95c4';},{mirror:true});
 const f2=W.grove({z:[-70,-48],every:15,tag:'f2'});W.strew(f2,P.hill(),{},1,(p,q)=>{p.y=-2.9;p.sx=8.5+q.s*4;p.sy=2.8;p.sz=4;p.c='#5f9f72';},{mirror:true});W.strew(f2,P.trunk(1),{...TR},2,(p,q,j)=>{p.x+=(j-.5)*5;p.sx=p.sz=.42;p.sy=.32;p.y=1;p.ry=q.t*5;},{mirror:true});crown(W,f2,P.puff(42,.74),5,{y:[1.5,12],r:6,s:[3,5],c:G,mirror:MI,flat:.75});
 const f1=W.grove({z:[-34,-22],every:17,tag:'f1'});W.strew(f1,P.mangrove(),TR,1,(p,q)=>{p.y=-2.4;p.sx=p.sy=p.sz=1.25+q.s*.4;p.ry=q.t*6;},{mirror:true});crown(W,f1,P.puff(110,.5),5,{y:[7.6,11.5],top:true,r:4.2,s:[2.4,3.8],c:G,mirror:MI,flat:.72});
 const n1=W.grove({z:[-15,-11],every:23,tag:'n1'});W.strew(n1,P.mangrove(),TR,1,(p,q)=>{p.y=-2.5;p.sx=p.sy=p.sz=.95+q.s*.2;p.ry=q.t*6;},{mirror:true});crown(W,n1,P.puff(150,.42),4,{y:[5.2,8.6],top:true,r:3.2,s:[1.8,2.7],c:G,mirror:MI,flat:.72});W.strew(n1,P.vine(12),LEAF,3,(p,q,j,R)=>{p.x+=(j-1)*2.4;p.y=6+R()*1.5;p.sy=.3+R()*.25;p.ry=R()*6;p.c='#6fae6a';},{extra:true});
 const pa=W.grove({z:[-26,1],every:2.7,tag:'pa'});W.strew(pa,P.pad(),{PIX:1},1,(p,q)=>{p.y=-2.6;const e=.75+q.s*1.0;p.sx=p.sy=p.sz=e;p.ry=q.t*6;p.c=pick(['#4f9f6a','#6fb06a','#3f937a'],q.s);});const lt=W.grove({z:[-20,-1],every:4.6,tag:'lt'});W.strew(lt,P.lotus(),{PIX:1},1,(p,q)=>{p.y=-2.62;const e=.7+q.t*.6;p.sx=p.sy=p.sz=e;p.c=pick(['#a9b8ff','#ffffff','#b9d8ff'],q.s);p.v=.1;},{mirror:true});W.veil('halos',lt,1,(q,s)=>{q.y=-2.1;q.w=q.h=1.1;q.c='#ffb890';q.k=.35;},{extra:true});
 const re=W.grove({z:[-10,-5],every:5.2,tag:'re'});W.strew(re,P.reeds(),LEAF,1,(p,q)=>{p.y=-2.5;const e=1.1+q.s*.5;p.sx=p.sy=p.sz=e;p.c=pick(['#7fae6a','#9ab86a','#5f9f7a'],q.t);},{mirror:true});
 const ce=W.grove({z:[-8,-4.5],every:9,tag:'ce'});W.strew(ce,P.spray(),LEAF,1,(p,q)=>{p.y=11+q.s*1.4;const e=1.2+q.t*.5;p.sx=p.sy=p.sz=e;p.ry=q.t-.5;p.c=pick(['#5fa87a','#8ab86a'],q.s);});
 W.air(W.air_water(),80);const m=W.grove({z:[-62,-9],every:11,tag:'mist'});W.veil('mist',m,1,(q,s)=>{q.y=-1.2+s.s*1.8;q.w=16+s.t*10;q.h=1.9+s.s*1.8;},{order:96});
 W.air(W.air_specks({n:70,col:'#ffe6c8',size:.05,rise:.06}));W.front('#3a7488');},

roots(W){const T={d:'#15102c',m:'#46386a',l:'#7f62a0',moss:'#1f8f86'},G=['#1f6a86','#2a5a94','#1f7f7a','#443f94'],N=['#5ffff0','#7ab8ff','#c79bff','#8dffb8','#ff9be0'];
 const far=W.grove({z:[-88,-76],every:8,tag:'far'});crown(W,far,P.puff(20,1.1),3,{y:[-20,12],r:7,s:[8,13],c:['#2a5f8a','#2f6f8a'],flat:.75});
 const f2=W.grove({z:[-64,-46],every:9,tag:'f2'});W.strew(f2,P.trunk(1,T),TR,1,(p,q)=>{p.sx=p.sz=1.7+q.s*1.2;p.sy=1.2;p.ry=q.t*6;});W.strew(f2,P.rootArch(1,T,1),TR,1,(p,q)=>{p.y=-2+q.s*3;p.sx=p.sy=p.sz=1.35;p.ry=q.t*6;},{extra:true});
 const f1=W.grove({z:[-36,-22],every:13,tag:'f1'});W.strew(f1,P.trunk(2,T),TR,1,(p,q)=>{p.sx=p.sz=1.35+q.s*.7;p.ry=q.t*6;});W.strew(f1,P.rootArch(0,T,1),TR,1,(p,q)=>{p.y=-1+q.s*3;p.ry=q.t*3;p.x+=4;});W.strew(f1,P.shelf(),{PIX:1,TRUE:1},1,(p,q,j,R)=>{p.x-=4;p.z+=1;p.y=1+q.t*5;p.rz=(q.s-.5)*.4;const e=1.7+R()*.6;p.sx=p.sy=p.sz=e;p.c=pick(N,R());p.v=.1;});crown(W,f1,P.puff(110,.5),3,{y:[11,19],r:6,s:[3,4.6],c:G});
 const n1=W.grove({z:[-16,-10],every:15,tag:'n1'});W.strew(n1,P.rootArch(1,T),TR,1,(p,q)=>{p.y=-3.2+q.s*2;p.sx=p.sy=p.sz=.8;p.ry=(q.t-.5)*1.4;});W.strew(n1,P.trunk(0,T),TR,1,(p,q)=>{p.x-=6;p.z-=1.5;p.sx=p.sz=.8+q.s*.4;p.ry=q.t*6;});W.strew(n1,P.shelf(),{PIX:1,TRUE:1},1,(p,q,j,R)=>{p.x-=2.6;p.y=2+q.t*2;p.rz=(q.s-.5)*.3;p.sx=p.sy=p.sz=.9+R()*.3;p.c=pick(N,q.t+j*.3);p.v=.1;});
 const sm=W.grove({z:[-15,-5.5],every:4.4,tag:'sm'});W.strew(sm,P.shroom(1),{PIX:1,SWAY:1,TRUE:1},1,(p,q)=>{p.y=-5.6+q.s*1.5;const e=1.35+q.t*1.3;p.sx=p.sy=p.sz=e;p.ry=q.t*6;p.c=pick(N,q.s);p.v=.1;});W.veil('halos',sm,1,(q,s)=>{q.y=-3.4+s.s*1.5;q.w=q.h=3+s.t*2;q.c=pick(N,s.s);q.k=.38;});
 const sb=W.grove({z:[-34,-18],every:7,tag:'sb'});W.strew(sb,P.shroom(0),{PIX:1,TRUE:1},1,(p,q)=>{p.y=-6.5+q.s*2;const e=3+q.t*2.2;p.sx=p.sy=p.sz=e;p.ry=q.t*6;p.c=pick(N,q.t);p.v=.1;});W.veil('halos',sb,1,(q,s)=>{q.y=-1.5+s.s*2;q.w=q.h=5+s.t*4;q.c=pick(N,s.t);q.k=.3;},{extra:true});
 const lo=W.grove({z:[-18,-6],every:4.2,tag:'lo'});W.strew(lo,P.fern(9),LEAF,1,(p,q)=>{p.y=-5.9+q.s*1.2;const e=1.9+q.t*1.1;p.sx=p.sy=p.sz=e;p.c=pick(['#1f8a8a','#2f6fa0','#3a4f9a'],q.t);});W.strew(lo,P.puff(110,.5),LEAF,1,(p,q)=>{p.y=-9+q.t*1.6;const e=2.4+q.s;p.sx=e*1.3;p.sy=e*.8;p.sz=e;p.c=pick(G,q.t);});
 const th=W.grove({z:[-13,-4],every:5,tag:'th'});W.strew(th,P.threads(),{SWAY:1},1,(p,q)=>{p.y=11.5+q.s*1.5;p.sx=p.sy=p.sz=1+q.t*.5;p.c=pick(N,q.s);p.v=.1;});
 const ce=W.grove({z:[-8,-4.5],every:6.5,tag:'ce'});W.strew(ce,P.spray(),LEAF,1,(p,q)=>{p.y=11.6+q.s*1.4;const e=1.25+q.t*.5;p.sx=p.sy=p.sz=e;p.ry=q.t-.5;p.c=pick(G,q.s);});
 const m=W.grove({z:[-60,-12],every:13,tag:'mist'});W.veil('mist',m,1,(q,s)=>{q.y=-6.5+s.s*3;q.w=16+s.t*9;q.h=4+s.s*3;});const sh=W.grove({z:[-40,-10],every:14,tag:'sh'});W.veil('shafts',sh,1,(q,s)=>{q.y=20;q.w=1.2+s.s*2;q.h=14;q.e=-5-s.t*3;q.k=.8;},{extra:true});
 const ff=W.grove({z:[-16,1],every:1.8,tag:'ff'});W.veil('halos',ff,1,(q,s)=>{q.y=1+s.s*4;q.w=q.h=.16+s.t*.16;q.e=.18+s.t*.2;q.f=13;q.c=pick(['#b8ff8a','#8affea','#ffe58a'],s.t);q.k=1.7;},{rise:true,core:'1.6'});
 W.front('#1a2a6a');},

heart(W){const PA={d:'#5a5a6a',m:'#a3a2b2',l:'#efedf4',moss:'#c4c3d0'},WH=['#c9c8d4','#dedde6','#b2b1c0'];
 // everything here can wake: aw = how far (0..1), where a screen lights, how strongly
 const aw=W.AW,A=(...c)=>({AWAKE:{u:aw,c}}),BK=A('#b98a5c','#c99a6a','#a87a52'),LF=A('#7fc94a','#4fb562','#b4d84e'),SC=A('#86dcc6','#7fb6ff','#b298ff'),FL=A('#ff8fb8','#ffc93a','#a98aff');
 const ey=W.put(P.eye(),{PIX:1,NOFOG:1,...A('#ffe2a0','#ffe2a0','#ffe2a0')},{s:2.3}),ha=W.air(W.kit.halos(1,(i,A,a,B,b,K,c)=>{A[a+3]=.2;B[b]=B[b+1]=30;K[c]=K[c+1]=K[c+2]=.16;}),70);W.tick((dt,x)=>{const X=x*.93+2.2;ey.position.set(X,9,-62);ey.rotation.z+=dt*.05;const A=ha.geometry.attributes.a;A.setXYZ(0,X,9,-64);A.needsUpdate=true;});
 const far=W.grove({z:[-84,-68],every:15,tag:'far'});W.strew(far,P.rib(),{BARK:1,PIX:1,...BK},1,(p,q)=>{p.y=-4+q.s*4;const e=1.5+q.t*.8;p.sx=p.sy=p.sz=e;p.ry=(q.t-.5)*1.6;p.c=pick(WH,q.s);},{});
 const f2=W.grove({z:[-52,-36],every:8,tag:'f2'});W.strew(f2,P.slab(1),{PIX:1,SCREEN:1,...SC},1,(p,q)=>{p.y=-3+q.s*17;const e=1.5+q.t*1.5;p.sx=p.sy=p.sz=e;p.ry=(q.t-.5)*1.1;p.rz=(q.s-.5)*.7;p.c=pick(WH,q.t);p.v=.1;});
 const f1=W.grove({z:[-36,-24],every:21,tag:'f1'});W.strew(f1,P.coral(),{BARK:1,PIX:1,SWAY:1,...BK},1,(p,q)=>{p.y=-6+q.s*2.5;p.sx=p.sy=p.sz=1.4+q.t*.4;p.ry=(q.t-.5);p.c='#dddce6';});W.strew(f1,P.rib(),{BARK:1,PIX:1,...BK},1,(p,q)=>{p.x+=10;p.y=-8+q.t*2;p.sx=p.sy=p.sz=.8+q.s*.25;p.ry=(q.s-.5)*1.8;p.c=pick(WH,q.t);});
 const n1=W.grove({z:[-17,-11],every:23,tag:'n1'});W.strew(n1,P.coral(),{BARK:1,PIX:1,SWAY:1,...BK},1,(p,q)=>{p.y=-6.2+q.s;p.sx=p.sy=p.sz=1.0+q.t*.2;p.ry=(q.t-.5);p.c='#c4c3d0';});W.strew(n1,P.slab(0),{PIX:1,SCREEN:1,...SC},2,(p,q,j,R)=>{p.x+=j?8:4.6;p.z+=j*2;p.y=(j?7:-1.6)+R()*2.4;p.sx=p.sy=p.sz=.72+R()*.3;p.ry=(R()-.5)*1.1;p.rz=(R()-.5)*.8;p.c='#ffffff';p.v=.08;});
 const lo=W.grove({z:[-20,-6],every:4.2,tag:'lo'});W.strew(lo,P.fern(9),{...LEAF,...LF},1,(p,q)=>{p.y=-5.6+q.s;const e=1.8+q.t;p.sx=p.sy=p.sz=e;p.c=pick(['#9a99aa','#c9c8d6','#aaa9ba'],q.t);});W.strew(lo,P.puff(110,.5),{...LEAF,...LF},1,(p,q)=>{p.x+=2;p.y=-8.6+q.t*1.6;const e=2.4+q.s;p.sx=e*1.3;p.sy=e*.8;p.sz=e;p.c=pick(['#86859a','#a9a8ba'],q.s);});
 const ce=W.grove({z:[-8,-4.5],every:7,tag:'ce'});W.strew(ce,P.spray(),{...LEAF,...LF},1,(p,q)=>{p.y=11+q.s*1.4;const e=1.25+q.t*.5;p.sx=p.sy=p.sz=e;p.ry=q.t-.5;p.c=pick(['#8f8ea2','#b9b8c8'],q.s);});W.strew(ce,P.threads(),{SWAY:1,...FL},1,(p,q)=>{p.x+=3;p.y=12;p.sx=p.sy=p.sz=1.1;p.c='#e8e8f4';});
 const m=W.grove({z:[-60,-12],every:12,tag:'mist'});W.veil('mist',m,1,(q,s)=>{q.y=-6+s.s*3.5;q.w=17+s.t*9;q.h=4.5+s.s*3;});const sh=W.grove({z:[-40,-10],every:11,tag:'sh'});W.veil('shafts',sh,1,(q,s)=>{q.y=20;q.w=1.4+s.s*2;q.h=14;q.e=2;q.k=.7;},{extra:true});

 // what was asleep in the grey: crowns, flowers and lights that only come up as the heart wakes
 const G=W.sprout([
  W.strew(f1,P.puff(110,.5),{...LEAF,...A('#8fd04a','#ff9cc0','#ffd25a'),SPROUT:1},4,(p,q,j,R)=>{const a=j*2.4+q.s*6;p.x+=Math.cos(a)*5.4;p.z+=Math.sin(a)*2;p.y=5+j*2.6+q.t*2;const e=2.4+R()*1.5;p.sx=e*1.2;p.sy=e*.75;p.sz=e;p.ry=R()*6;p.c='#d2d1e0';}),
  W.strew(n1,P.puff(110,.5),{...LEAF,...A('#ffa0c8','#7fc94a','#ffcf5a'),SPROUT:1},4,(p,q,j,R)=>{const a=j*2.4+q.s*6;p.x+=Math.cos(a)*3.6;p.z+=Math.sin(a)*1.2;p.y=4.2+j*1.7+q.t;const e=1.5+R()*.9;p.sx=e*1.2;p.sy=e*.75;p.sz=e;p.ry=R()*6;p.c='#d2d1e0';}),
  W.strew(lo,P.bloomPlant(),{...LEAF,...FL,SPROUT:1},1,(p,q)=>{p.x+=1;p.y=-4.4+q.s*1.4;const e=1.7+q.t*.9;p.sx=p.sy=p.sz=e;p.ry=q.t*6;p.c='#d2d1e0';})]);
 let wk=0,wt=0,bl=0;W.hook({bloom(v){bl=aw.value.x=Math.max(0,Math.min(1,v||0));for(const m of G)m.userData.off=bl<=.001;W.mix(bl);dust.material.uniforms.uK.value.setRGB(.75+.25*bl,.75+.05*bl,.86-.5*bl);dust.material.uniforms.uS.value=.075+.02*bl;},wake(x){aw.value.y=x;wt=1.6;}});
 W.tick(dt=>{wt-=dt;wk+=((wt>0?1:0)-wk)*Math.min(1,dt*(wt>0?3.5:.8));aw.value.z=wk;});
 const dust=W.air(W.air_specks({n:120,col:'#e6e6f2',size:.075,rise:.45,square:true}));W.front('#5a5a72',{},LF);},

nest(W){const G=['#5fb83a','#8acb3e','#43a648','#b2d644'];
 const far=W.grove({z:[-90,-80],every:26,tag:'far'});W.strew(far,P.hill(),{},2,(p,q,j)=>{p.x+=j*12;p.z+=j*8;p.y=-16+j*-3;p.sx=22+q.s*9;p.sy=(j?22:36)+q.t*8;p.sz=10;p.c=j?'#8fce5a':'#7cc48a';});
 const f2=W.grove({z:[-62,-44],every:9,tag:'f2'});crown(W,f2,P.puff(42,.74),3,{y:[-15,-5],r:7,s:[4.5,7],c:G,flat:.9});
 const f1=W.grove({z:[-32,-22],every:11,tag:'f1'});crown(W,f1,P.puff(110,.5),3,{y:[-14,-7.5],r:5,s:[3.4,5],c:G,flat:.9});
 const cl=W.grove({z:[-89,-84],every:17,tag:'cl'});W.strew(cl,P.cloud(),{NOFOG:1},1,(p,q)=>{p.y=11+q.s*24;const e=3.2+q.t*3.6;p.sx=e*1.15;p.sy=e*.9;p.sz=e*.5;p.c='#ffffff';p.v=.04;});
 W.put(P.homeTree(),TR,{at:[4.6,0,-6.4]});W.put(P.homeBough(),{BARK:1,shade:1,SWAY:1});W.put(P.nestCup(),{BARK:1,shade:1,SWAY:1},{at:[-2.7,-.08,-1.35],s:.95});
 // a round window of leaves about the whole picture
 const leaf=['#58b03a','#7cc63e','#9ad046'];const ring=[[-9.5,8,-7,3],[-6.2,10.6,-7.5,3],[-2,11.6,-8,2.8],[2.4,11.4,-8.4,3],[6.8,10.4,-7,3.1],[10.2,8,-8,3.2],[12.4,4.6,-9,3],[-12,4.8,-8.5,3],[-13,.6,-9,3.1],[-11,-3.6,-7,2.7],[-6.5,-4.8,-7,2.5],[-1.4,-5.4,-8,2.6],[8.8,-4.8,-7,2.6],[12.8,-2,-8.5,3]];
 W.still(P.puff(230,.35),LEAF,ring.length,(p,i,R)=>{const a=ring[i];p.x=a[0];p.y=a[1];p.z=a[2];p.sx=p.sy=p.sz=a[3];p.sy*=.86;p.ry=R()*6;p.c=pick(leaf,R());});
 W.still(P.spray(),LEAF,9,(p,i,R)=>{p.x=-9+i*2.3;p.y=10.6-Math.pow((i-4)/4,2)*2.6;p.z=-4.6+R();const e=1+R()*.35;p.sx=p.sy=p.sz=e;p.ry=(R()-.5);p.c=pick(leaf,R());});
 W.still(P.bloomPlant(),LEAF,6,(p,i,R)=>{p.x=[-7.4,-5.2,1.6,7.6,9.6,-9.4][i];p.y=-.35;p.z=-1.0-R()*.5;const e=.95+R()*.35;p.sx=p.sy=p.sz=e;p.c=['#ff9cc0','#ffd85a','#ff9a78','#ffd85a','#ff9cc0','#b79bff'][i];});
 W.still(P.vine(12),LEAF,5,(p,i,R)=>{p.x=[-7.8,-5.6,8.4,9.8,1.2][i];p.y=9.6;p.z=-5.6;p.sy=.32+R()*.3;p.ry=R()*6;p.c='#7cc046';});
 const sh=W.grove({z:[-20,-5],every:9,tag:'sh'});W.veil('shafts',sh,1,(q,s)=>{q.y=17;q.w=1+s.s*1.8;q.h=11;q.e=6;q.k=.6;},{extra:true});const m=W.grove({z:[-56,-18],every:14,tag:'mist'});W.veil('mist',m,1,(q,s)=>{q.y=-8+s.s*3;q.w=17+s.t*9;q.h=4+s.s*2;});
 W.air(W.air_specks({n:70,col:'#fff0a8',size:.06}));W.butterflies(5);W.front('#2f7a34');}
};
