// Six chapters, written as beats. A beat moves a cursor along and leaves branches, blossoms, motes and light behind it.
// Motes always lie on the line a good run would take, so following them teaches the way.
import {K,surf} from './sim.js';
import {harden,PACE} from './hard.js';
const rad=Math.PI/180;
// v: 0 the first time. After that the same chapter by another way: other colours are asked for, some jumps become a swing or a wind,
// chains bend the other way, and the light is another one. It is a list of small changes to the beats, so every way can be proved like the first.
const another=(B,v,lake,level)=>{const o={...B},n=v%3,p=v+(v/3|0),hue=c=>c==null?c:(c+n)%3,nd=l=>l&&l.map(hue);let hops=0,sw=0,back=0,over=false;const N=Object.create(B);
 N.swings=(c,q={})=>{const k=sw++;let {d=9,dy=0}=q;if(!lake&&c>1&&!B.hunted){dy=dy?-dy:(k%2?.5:-.4);}o.swings(c,{...q,d:Math.min(9.7,d+(k%3)*.2),dy,need:nd(q.need)});};
 N.highEcho=(b=4,h)=>{over=b<0;o.highEcho(b,h);};   // a shell over a gap needs its gap
 N.hop=(w,dy=0,q)=>{const k=hops++;if(over){over=false;o.hop(w,dy,q);}else if((k+p)%3===0)o.swings(1,{land:6.3});else if((k+p)%3===1&&!lake){o.draft(11,2.6);back=2.6;}else o.hop(w,-dy,q);};
 // whatever the winds and the bent chains did to the height is given back on the next bark: the forest stays where it was
 N.run=(len,q={})=>{if(level&&!q.slip&&!q.bridge&&len>10&&!B.hunted){const off=level(B.x)-B.y;back=0;if(Math.abs(off)>.8)q={...q,rise:Math.max(-4.2,Math.min(4.2,off)),amp:0};}else if(back&&!q.slip&&!q.bridge&&len>10){q={...q,rise:(q.rise||0)-back,amp:0};back=0;}return o.run(len,q);};
 N.finale=p=>o.finale(p,hue);N.blend=(c,q)=>o.blend(hue(c),q);N.wall=(c,...q)=>o.wall(hue(c),...q);N.lift=(l,q={})=>o.lift(l,{...q,need:hue(q.need)});return N;};
export function build(spec,v=0){
 const L={branches:[],blossoms:[],walls:[],motes:[],echoes:[],drafts:[],perches:[],vistas:[],hints:[],next:[],events:[],tales:[],falls:null,dark:!!spec.dark,water:spec.water??null,chase:null,calm:1e9,look:!!spec.look,end:0,id:spec.id,v,marks:[],scares:[],snaps:[],finale:null};
 let x=0,y=spec.y0||0;const drop0=spec.drop??.5;const mote=(mx,my)=>L.motes.push({x:mx,y:my});
 const B={
  run(len,{rise=0,amp=0,slip=false,m=0,perch=true,waves=0,bridge=false,arc=0}={}){const b={x0:x,x1:x+len,y0:y,y1:y+rise,amp,slip,waves,bridge};L.branches.push(b);
   if(perch)L.perches.push({x:x+1.5,y:surf(b,x+1.5),branch:L.branches.length-1});
   if(m){const a=x+len*.5-m*.55;for(let i=0;i<m;i++){const q=a+i*1.1;mote(q,surf(b,q)+.55);}}
   // sparks on the line of a jump: worth a press, never needed
   if(arc)for(let i=0;i<5;i++){const u=(i+.5)/5,q=x+len*arc-2.6+5.2*u;mote(q,surf(b,q)+.6+4*u*(1-u)*2.15);}
   x+=len;y+=rise;return b;},
  // a gap to jump; motes draw the jump
  hop(w,dy=0,{high=false}={}){w*=spec.id?1.2:1.12;const n=5,h=high?2.7:1.7;for(let i=0;i<n;i++){const u=(i+.5)/n;mote(x-1+(w+2)*u,y+dy*u+.5+h*4*u*(1-u)*.92);}x+=w;y+=dy;},
  // a chain of blossoms over nothing. need: which colour opens each one
  swings(n,{d=9,dy=0,h=5.25,need=null,len=K.len,first=3.1,land=6.4,drop=drop0,m=true,big=0,shy=false,echo=-1}={}){const y0=y;let bx=x+first,by=y+h;
   for(let i=0;i<n;i++){const q={x:bx,y:by,len,need:need?need[i%need.length]:null,big,shy:shy===true||!!shy&&shy.includes(i)};L.blossoms.push(q);
    if(i===echo)L.echoes.push({x:bx,y:by-len+.1});   // a shell on the line itself: whoever swings through hears it
    if(m)for(const a of [-24,-8,8,24,40])if(i!==echo||Math.abs(a)>8)mote(bx+Math.sin(a*rad)*len,by-Math.cos(a*rad)*len);
    if(i<n-1){if(m){const px=bx+Math.sin(44*rad)*len,py=by-Math.cos(44*rad)*len;mote(px+1.1,py+.62);mote(px+2.2,py+.75);}bx+=d;by+=dy;}}
   if(m){const px=bx+Math.sin(44*rad)*len,py=by-Math.cos(44*rad)*len;mote(px+1.1,py+.62);mote(px+2.2,py+.75);}
   x=bx+land;y=y0+dy*(n-1)-drop;},
  // a blossom above the bark: a way up to something hidden
  lift(len=16,{at=7,need=null,echo=false}={}){const b=B.run(len);const q={x:b.x0+at,y:surf(b,b.x0+at)+5.5,len:4.3,need,free:true};L.blossoms.push(q);
   for(const a of [8,24,40])mote(q.x+Math.sin(a*rad)*4.3,q.y-Math.cos(a*rad)*4.3);
   if(echo)B.echo(q.x+5.0,q.y-1.5);else for(let i=0;i<3;i++)mote(q.x+4.2+i*1,q.y-1.9+[0,.25,.1][i]);},
  // a lantern over the bark. The wall is what Ziki must match.
  blend(colour,{len=15,warn=12,rise=0,m=3}={}){const b=B.run(len,{rise,m});B.wall(colour,b.x0+Math.min(len-4,10.5),warn);},
  wall(colour,xh,warn=12,w=9){L.walls.push({x0:xh-w*.55,x1:xh+w*.45,xh,xs:xh-warn,colour,y:0});},
  draft(w,rise,{motes=true}={}){L.drafts.push({x0:x-.6,x1:x+w-1.2,y0:y-9,top:y+rise+1.5});
   if(motes)for(let i=0;i<6;i++){const u=i/5;mote(x+1+(w-2)*u,y-.4+(rise+4.6)*Math.sin(u*1.45)+.4);}x+=w;y+=rise;},
  echo(ex,ey){L.echoes.push({x:ex,y:ey});},
  highEcho(back=4,h=3.55){const b=L.branches[L.branches.length-1],Y=back>0&&back<6.4?Math.min(surf(b,x-back),surf(b,x-back-2.7)+.3):y;B.echo(x-back,Y+h);if(h<4&&back>0)for(let i=0;i<3;i++)mote(x-back-2.7+i*.85,Y+1.5+i*.75);},   // over the last bark: a long jump
  tale(len=25,o){const b=B.run(len+11,{m:4,...o});L.tales.push({x0:b.x0,x1:b.x1});return b;},     // a calm stretch, where a line of the story has time
  // a bough comes down out of the dark and becomes the bridge
  bridge(len=11){L.events.push({x:x-7.4,kind:'bough',at:x});return B.run(len,{bridge:true,perch:false,m:3});},
  moment(kind,dx=0,o){L.events.push({x:x+dx,kind,...o});},
  vista(len=26){const b=B.run(len+9,{amp:.35,m:6});L.vistas.push({x0:b.x0,x1:b.x1});return b;},
  // two very long swings over a waterfall
  fallsOver(){const a=x;L.events.push({x:x-3,kind:'falls'});B.swings(3,{d:12.6,len:6.2,h:7.1,first:3.4,land:8.2,big:2.2,drop:1});L.falls={x0:a,x1:x,y};},
  // The last stretch of a chase, another one in every chapter. One danger a bar of the chase music; a dot: only half a bar to the next.
  //  h hangs down (slide), l comes up (jump), wh wl the same out of the water, r a rock thrown over Ziki (jump), u an urchin that flares up (jump),
  //  c0 to c2 a hand that asks for a colour, s a gap with a blossom (s1: the blossom asks for a colour)
  // Then the bark ends, and one great leap gets away. After a swing, and after every four dangers, there is a place to start again from.
  finale(pat,hue=c=>c){if(v%2)pat=pat.split(' ').map(t=>/^w?[hl]$/.test(t)?t.replace(/[hl]/,c=>c==='l'?'h':'l'):t).join(' ');
   const V=PACE[spec.id]+1.7,bar=V*16*60/592,x0=x;let pts=[],rests=[],since=0,b=null,n=0,q=x+Math.max(15,bar),l=x;
   const seal=end=>{b=B.run(end-x);const bi=L.branches.length-1;L.perches[L.perches.length-1].fin=true;for(const p of rests)L.perches.push({x:p,y:surf(b,p),branch:bi,fin:true});
    for(const [p,k] of pts){const c=k[0],y1=surf(b,p),kind=c==='c'?'hue':c==='r'||c==='u'||k.includes('l')?'low':'high';n++;L.snaps.push({x:p,y:y1,kind,snap:true,sig:c==='r'?'rock':c==='u'?'urchin':'snap',by:{w:'water',r:'rock',u:'urchin'}[c]||'arm',hue:c==='c'?hue(+k[1]):null});
     if(c==='c')L.walls.push({x0:p-4,x1:p+4.2,xh:p,xs:p-12,colour:hue(+k[1]),y:0,snap:true});for(let i=-2;i<3;i++)mote(p+i*1.1,y1+(kind==='low'?2.35-.22*i*i:.5));}pts=[];rests=[];};
   for(const k of pat.split(' ')){if(k[0]==='s'){seal(q-3.4);B.swings(1,{d:9.4,need:k[1]?[hue(+k[1])]:null});q=x+11;since=0;continue;}
    if(since>=4&&q-l>12){rests.push(l+3);since=0;}pts.push([q,k]);l=q;since++;q+=k.endsWith('.')?bar/2:bar;}
   rests.push(l+3);seal(q);
   const G=11,T=2*K.leapV/K.g;L.floorTop=b.y1;L.finale={x0,x1:b.x1,v:V,lx:b.x1-8,to:b.x1+G+3.5,n};if(L.water!=null)L.events.push({x:x0+2,kind:'dive'});for(let i=1;i<10;i++){const u=i/10;mote(b.x1-1+(G+4.5)*u,y+.5+K.leapV*T*u-K.g*(T*u)**2/2);}x+=G;},
  hint(kind,back=0){L.hints.push({x:x-back,kind});},
  // one short fright: the Hush runs at Ziki for a few seconds and lets go again
  scare(len=40){L.scares.push({x0:x+2,x1:x+2+len});},
  // a great thing far behind the run, seen best at dx from here
  mark(name,dx=0,dy=0){L.marks.push({name,x:x+dx,y:y+dy});},
  // the light of the chapter changes here
  light(dx=0){L.light=x+dx;L.events.push({x:x+dx,kind:'light'});},
  chase(){B.hunted=true;L.chase=x+2;},calm(){L.calm=x+1.5;},
  get x(){return x;},get y(){return y;}
 };
 if(v){const F=build(spec,0),k=F.end;spec.beats(another(B,v,spec.water!=null,spec.water!=null?null:q=>{const at=q*k/(k*1.03);let b=F.branches[0];for(const c of F.branches)if(c.x0<=at)b=c;else break;return surf(b,at);}));}else spec.beats(B);L.events.sort((a,b)=>a.x-b.x);L.end=x-9;{const b=L.branches[L.branches.length-1];b.x1+=0;L.branches.push({x0:b.x1,x1:b.x1+30,y0:b.y1,y1:b.y1+.6,amp:0});}L.length=x+34;
 L.motes.sort((a,b)=>a.x-b.x);L.blossoms.sort((a,b)=>a.x-b.x);L.walls.sort((a,b)=>a.xh-b.xh);
 // where each release should aim: just under the next blossom, or onto the next bark
 L.blossoms.forEach((b,i)=>{let n=null;const nb=L.blossoms.find((q,j)=>j>i&&q.x>b.x+4&&!q.free),br=L.branches.find(q=>q.x0>b.x+1.5);
  if(b.free)n=null;else if(nb&&(!br||nb.x<br.x0))n=nb.big?{x:nb.x-4.4,y:nb.y-nb.len+.1}:{x:nb.x-3.4,y:nb.y-4.6};else if(br)n={x:br.x0+1.3,y:br.y0+.2};L.next[i]=n;});
 for(const w of L.walls){const b=L.branches.find(b=>w.xh>=b.x0&&w.xh<=b.x1);if(b)w.y=surf(b,w.xh);else{let s=null;for(const q of L.blossoms)if(!s||Math.abs(q.x-w.xh)<Math.abs(s.x-w.xh))s=q;w.y=s?s.y-4.6:0;}}
 // the ground nobody sees: a little under the lowest thing nearby
 const cell=8,N=Math.ceil(L.length/cell)+2,F=new Float32Array(N).fill(1e9);const low=(a,b,v)=>{for(let i=Math.max(0,Math.floor((a-12)/cell));i<=Math.min(N-1,Math.floor((b+12)/cell));i++)F[i]=Math.min(F[i],v);};
 for(const b of L.branches)low(b.x0,b.x1,Math.min(b.y0,b.y1)-5);for(const b of L.blossoms)low(b.x,b.x,b.y-10.5-(b.big?1.5:0));if(L.water!=null)for(let i=0;i<N;i++)if(F[i]<1e8)F[i]=Math.max(F[i],L.water+.2);
 L.floor=q=>{const v=F[Math.max(0,Math.min(N-1,Math.floor(q/cell)))];return v>1e8?(L.water??-20):v;};
 harden(L,spec,v);return L;
}
const rep=(n,f)=>{for(let i=0;i<n;i++)f(i);};

// p: the three colours on the leaves, in order. g: green y: yellow and so on.
export const CHAPTERS=[
{id:0,biome:'canopy',mood:'golden',music:'wild',seed:11,p:['green','coral','blue'],y0:3.5,light:['golden','blaze'],again:[['moon','morning'],['blaze','moon'],['morning','golden'],['after','blaze']],leaves:false,breaks:true,beats(B){
 B.run(21,{m:4});B.swings(1,{land:6.2});B.run(6);B.moment('flock',3);B.scare(38);B.run(19,{slip:true,rise:-3.5,m:7});B.swings(1,{d:12.6,len:6.2,h:7.1,first:3.9,land:8.2,big:2.2,drop:0});
 B.run(14);B.bridge(11);B.run(13);B.hop(3.6);B.run(14);B.swings(1);B.tale(26);B.hop(4,.4);B.run(12);
 B.swings(2,{d:9,echo:1});B.run(13,{m:4,rise:.6});B.hop(4);B.run(14);B.bridge(11);B.moment('peek',4);B.run(17,{rise:4.4,m:7});
 B.swings(3,{d:9,dy:.7});B.run(15,{rise:4,m:6});B.hop(4.2,.6);B.run(15,{rise:3.2,m:5});
 B.mark('swing',17);B.vista();
 B.swings(3,{d:9,dy:-.7});B.run(15,{rise:-3.4,m:4});B.hop(4.4,-1);B.run(15,{rise:-3.2,m:3});
 B.lift(17);B.run(14);B.highEcho(6,3.6);B.swings(2,{d:9.3,dy:-.8});B.scare(46);B.run(12);
 B.swings(4,{d:9.2,dy:-.4});B.run(14);B.bridge(12);B.run(12);B.hop(4.4,.4);B.run(12);B.hop(4.6);B.run(12);
 B.moment('peek',22);B.swings(5,{d:9.1,dy:.35});B.run(14,{rise:-1,m:4});B.hop(4.4);B.run(12);B.lift(17,{echo:true});
 B.swings(3,{d:9.4,dy:.7});B.run(12);B.hop(4.5);B.light(-3);B.run(14);
 B.mark('ring',16);B.vista(24);B.swings(4,{d:9.2});B.run(14,{m:3});
 B.hop(4.6,.5);B.run(12);B.hop(4.6,.5);B.run(13);B.swings(3,{d:9.6,dy:-.8});B.run(12,{m:3});B.lift(17);B.swings(6,{d:9.3,dy:.25});B.run(15,{m:4});
 B.chase();B.run(12);B.moment('break');B.hop(4.6);B.run(12);B.swings(3,{d:9.3});B.run(14);B.bridge(12);B.run(12);B.hop(4.8);B.run(12);B.swings(5,{d:9.3,dy:.3});B.moment('surge',6);B.run(12);B.hop(4.6);B.run(12);B.swings(4,{d:9.4});B.run(14);B.finale('h l h. h l h');B.calm();B.run(26,{m:5});}},
{id:1,biome:'market',mood:'morning',music:'wild',seed:22,p:['green','coral','blue'],light:['morning','bedtime'],again:[['golden','moon'],['bedtime','night'],['rain','golden'],['morning','bedtime']],leaves:true,beats(B){
 B.run(14,{m:3});B.swings(1);B.blend(1,{len:20,warn:13});B.hop(3.8);B.tale(26);
 B.blend(2,{len:19,warn:13});B.swings(2,{echo:1});B.run(12);B.blend(0,{warn:12.5});B.hop(4);B.run(12);
 B.lift(17);B.blend(1);B.swings(2,{d:9.2});B.run(12);B.blend(2);B.hop(4.2);B.blend(0);
 B.mark('whale',17);B.vista();B.swings(3,{d:9.2,dy:.4});B.run(12);B.blend(0,{len:14});B.blend(1,{len:16});
 B.hop(4.4);B.run(13);B.highEcho(6,3.6);B.swings(2,{d:9.3});B.blend(2,{len:16});B.hop(4.3,.4);B.run(12);
 B.blend(0,{len:15});B.blend(2,{len:15});B.moment('lanterns',-4.3);B.light(-4);B.swings(4,{d:9.2});B.tale(24);B.blend(1);B.hop(4.4);B.run(12);
 {const x=B.x;B.swings(4,{d:9.2});B.wall(0,x+18,12);}B.run(13);B.lift(17,{echo:true});B.hop(4.3);B.run(14);B.blend(2);
 B.swings(3,{d:9.3,dy:-.4});B.run(12);B.blend(1);B.mark('clock',16);B.vista(24);B.blend(0);
 B.blend(2,{len:15});B.blend(1,{len:15});B.blend(0,{len:16});{const x=B.x;B.swings(5,{d:9.3,dy:.3});B.wall(2,x+17,12);}B.run(13);B.hop(4.5);B.run(13,{m:3});
 B.chase();B.run(13);B.blend(1);B.hop(4.6);B.run(12);B.swings(3,{d:9.3});B.moment('surge',2);B.blend(0,{len:16});B.hop(4.7);B.blend(2,{len:16});B.swings(4,{d:9.3});B.moment('surge',2);B.run(12);B.blend(1,{len:16});B.hop(4.6);B.run(14);B.finale('h c0 l c2 h. h c1 l');B.calm();B.run(26,{m:5});}},
{id:2,biome:'canyon',mood:'rain',music:'wild',seed:33,p:['yellow','blue','violet'],light:['rain','after'],again:[['bedtime','after'],['moon','rain'],['after','blaze'],['rain','golden']],leaves:true,beats(B){
 B.run(14,{m:3});B.swings(1);B.run(14);B.draft(11,3);B.run(14,{m:3});B.draft(12,4);B.tale(26);
 B.swings(2,{d:9.2,dy:-1});B.run(13);B.hint('slide');B.run(19,{slip:true,rise:-4,m:6});B.hop(6.4,-.6);B.run(14);
 B.blend(1);B.draft(13,4);B.run(13);B.swings(3,{d:9.3,dy:-.8,echo:1});B.run(12);
 B.run(22,{slip:true,rise:-5.5,m:7});B.hop(7,-.8);B.run(14);B.blend(0);B.mark('seat',17);B.vista();
 B.draft(13,3.5);B.highEcho(6.5,5.6);B.run(13);B.swings(2,{d:9.4});B.blend(2,{len:16});B.hop(4.4);B.run(12);
 B.lift(17);B.draft(14,4.5);B.run(12,{m:3});B.run(20,{slip:true,rise:-4.5,m:6});B.swings(3,{d:9.5,first:3.8});B.run(13);
 B.blend(1);B.draft(12,3);B.run(14,{m:3});B.fallsOver();B.light(-2);B.tale(25);B.blend(2);
 B.swings(2,{d:9.4,dy:-.5});B.run(13);B.draft(13,4.5);B.highEcho(6.5,5.7);B.run(13);B.run(20,{slip:true,rise:-5,m:6});B.hop(7,-1);B.run(14);
 B.mark('rainbow',14);B.vista(24);B.blend(0);B.swings(2,{d:9.4});B.run(12);B.draft(12,4);B.run(12);B.swings(3,{d:9.5,dy:.4});B.run(13);
 B.chase();B.run(12);B.moment('storm');B.run(20,{slip:true,rise:-5,m:7});B.hop(7,-.8);B.run(12);B.swings(3,{d:9.4});B.run(12);B.draft(13,4.5);B.blend(1,{len:16});B.swings(3,{d:9.5});B.run(12);B.moment('storm');B.run(20,{slip:true,rise:-4.5,m:6});B.hop(7,-.6);B.run(13);B.draft(12,3);B.run(14);B.finale('r h r s h. h r l');B.calm();B.run(26,{m:5});}},
{id:3,biome:'lake',mood:'lake',music:'wild',seed:44,p:['pink','yellow','blue'],light:['lake','moon'],again:[['morning','blaze'],['moon','lake'],['blaze','bedtime'],['lake','moon']],leaves:true,y0:1,drop:0,water:-2.6,beats(B){
 B.run(16,{m:3});B.swings(1);B.run(16);B.swings(1,{need:[0]});B.tale(28);B.swings(1,{need:[1]});B.run(16);B.hop(4.2);B.run(12);
 B.swings(2,{d:9.2,need:[2],echo:1});B.run(16);B.swings(2,{d:9.2,need:[0]});B.blend(0,{len:16});B.hop(4.3);B.run(14);
 B.lift(18,{need:2});B.swings(3,{d:9.3,need:[2]});B.run(15);B.blend(1);B.swings(2,{d:9.3,need:[1,1]});B.run(13);
 B.mark('gate',17);B.vista();B.swings(3,{d:9.5,need:[null,null,0]});B.run(14);B.hop(4.4);B.run(13);B.highEcho(6,3.6);B.blend(2);B.swings(2,{need:[2]});B.run(16);
 B.moment('deep');B.swings(5,{d:9.5,need:[0,0,null,1,1]});B.light(-3);B.tale(26);B.hop(4.4,.4);B.run(12);B.blend(1);B.run(14);
 B.swings(3,{d:9.4,need:[2]});B.run(15);B.lift(18,{echo:true,need:0});B.blend(0);B.swings(2,{d:9.4,need:[0]});B.run(14);B.hop(4.5,-.4);B.run(13);
 B.mark('boat',15);B.vista(24);B.swings(4,{d:9.5,need:[1,1,null,2]});B.run(14);B.blend(2);B.hop(4.5);B.run(13);B.swings(3,{d:9.5,need:[0,null,1]});B.run(14);
 B.chase();B.run(14);B.swings(3,{d:9.4,need:[2]});B.moment('dive',2);B.run(14);B.blend(0,{len:16});B.swings(3,{d:9.4,need:[0]});B.run(13);B.hop(4.7);B.run(14);B.moment('dive',-6);B.swings(4,{d:9.5,need:[1,1,null,null]});B.run(12);B.blend(1);B.hop(4.6);B.run(14);B.finale('wl wh wl s1 wh c0 wl h');B.calm();B.run(26,{m:5});}},
{id:4,biome:'roots',mood:'night',music:'wild',seed:55,p:['yellow','violet','green'],light:['night','ember'],again:[['ember','moon'],['moon','night'],['bedtime','ember'],['night','ember']],leaves:true,dark:true,beats(B){
 B.run(16,{m:7});B.swings(1);B.hint('dark');B.tale(27,{m:0,arc:.62});B.hop(4.2);B.run(13,{m:6});B.swings(2,{d:9});B.run(14,{arc:.5});
 B.blend(1);B.swings(3,{d:9.2,dy:-.6,echo:1});B.run(14,{arc:.5});B.hop(4.4,-.6);B.run(12,{m:4});B.draft(12,3.5);B.run(14,{arc:.55});B.blend(0);
 B.swings(3,{d:9.3,dy:.4});B.run(14,{arc:.5});B.mark('dome',17);B.vista();B.swings(2,{d:9.3,need:[1]});B.run(14,{arc:.5});B.hop(4.4);B.run(14);B.highEcho(6,3.6);
 B.lift(17);B.blend(2);B.swings(4,{d:9.3,dy:-.4});B.run(14,{arc:.5});B.run(18,{slip:true,rise:-4,m:8});B.hop(6.6,-.6);B.run(14,{m:6});
 B.blend(1);B.moment('swarm',1);B.draft(13,4);B.light(-2);B.tale(26,{m:8});B.swings(3,{d:9.4,need:[null,null,2]});B.run(14,{arc:.5});B.hop(4.5);B.run(13,{m:4});B.highEcho(6,3.65);
 B.swings(5,{d:9.3,dy:.3});B.run(14,{arc:.5});B.blend(0);B.hop(4.4);B.run(14,{arc:.5});B.mark('hand',16);B.vista(24);B.blend(2);B.swings(3,{d:9.4});B.draft(12,3.5);B.run(14,{arc:.5});B.swings(3,{d:9.4,need:[0,0,1]});B.run(14,{arc:.5});B.hop(4.5);B.run(13,{m:5});
 B.chase();B.run(13,{m:4});B.swings(3,{d:9.4});B.moment('eyes',2);B.run(14,{arc:.55});B.blend(1,{len:16});B.hop(4.7);B.run(14,{arc:.55});B.draft(12,3.5);B.run(12,{m:4});B.moment('eyes');B.swings(5,{d:9.4});B.run(14,{arc:.55});B.blend(0,{len:16});B.hop(4.7);B.run(14,{m:5});B.finale('u h u s u h. h c1 u');B.calm();B.run(26,{m:8});}},
{id:5,biome:'heart',mood:'heart',music:'wild',seed:66,p:['coral','blue','pink'],light:['heart','thaw'],again:[['thaw','awake'],['awake','blaze'],['blaze','awake'],['morning','awake']],leaves:true,look:true,beats(B){
 B.run(14,{m:3});B.swings(2,{d:9.2});B.tale(26);B.swings(1,{shy:true});B.run(13);B.blend(0);B.hop(4.3);B.run(13);B.swings(3,{d:9.3,need:[0],echo:1});B.run(14);
 B.draft(12,4);B.run(12);B.blend(2);B.swings(3,{d:9.4,shy:true});B.run(13);B.run(20,{slip:true,rise:-4.5,m:6});B.hop(7,-.6);B.run(14);
 B.lift(18,{need:1});B.blend(1);B.swings(4,{d:9.4});B.run(13);B.mark('tower',17);B.vista();B.draft(13,4);B.highEcho(6.5,5.6);B.run(13);
 B.blend(0);B.swings(3,{d:9.5,need:[null,2,2]});B.run(14);B.moment('wake',-4);B.hop(4.5);B.light(1);B.tale(25);B.blend(2);B.swings(5,{d:9.4,dy:-.4,shy:[1,2,4]});B.run(13);
 B.run(20,{slip:true,rise:-5,m:6});B.swings(3,{d:9.5,first:3.8});B.run(13);B.draft(12,3.5);B.mark('door',14);B.run(12);B.blend(0);B.hop(4.5);B.run(13);B.highEcho(6,3.65);
 B.swings(4,{d:9.5,need:[1,1,null,0]});B.run(14);
 B.chase();B.run(13);B.blend(2,{len:16});B.moment('surge',-4);B.swings(4,{d:9.4,shy:[2,3]});B.run(13);B.draft(13,4.5);B.run(12);B.blend(1,{len:16});B.moment('stumble',-3);B.run(18,{slip:true,rise:-4.5,m:6});B.hop(7,-.6);B.run(13);B.swings(5,{d:9.5});B.run(13);B.blend(0,{len:16});B.moment('stumble',-3);B.hop(4.6);B.swings(3,{d:9.4,first:3.1,shy:true});B.run(16);B.finale('h r c1 h. h u s0 r h c2 h. h u');B.calm();B.run(64,{m:16,amp:.5});}},
];
export const level=(i,v=0)=>build(CHAPTERS[i],v);
// the two lights of a visit
// Three ways, their jumps in three orders, and four lights: it takes 36 visits before one is like another (12 in the first chapter, which has no colours to turn).
export const lights=(i,v=0)=>{const a=CHAPTERS[i].again;return v?a[(v-1)%a.length]:CHAPTERS[i].light;};
