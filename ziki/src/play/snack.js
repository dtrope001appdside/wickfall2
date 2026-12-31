// Hungry Ziki: tap the fruit, the tongue snaps it. Aim, timing, watching for the right one; and a belly that grows until it must come out.
import * as THREE from 'three';
import {makeFruit,GOOD,FRUIT,mesh,geo} from './things.js';
import {Geo,M,C} from '../gfx/geo.js';
import {clamp,lerp,damp,smooth} from '../core/util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=Math.random,rr=(a,b)=>a+R()*(b-a),pick=l=>l[R()*l.length|0];
export default P=>{const {S,ctx,ui}=P;let F,licks,tongue,phase,pt,score,combo,last,want,bubble,big,over,T,spawnT,box,port,cursor,wasKey,spell,wait,yuck,left,first,seen,ev,idle,mel,goLen,block=0,pet=null,pw,peek=0;
 const Z0=.55;
 const lay=()=>{port=ui.H>=ui.W;S.shot(port?{x:0,y:2.35,z:0,w:3.7,h:5.6,rx:.5,ry:.55,rw:.98,rh:.84,yaw:0,pitch:3}:{x:0,y:1.65,z:0,w:6.1,h:4.4,rx:P.rx(),ry:.55,rw:.9,rh:.92,yaw:0,pitch:3},0);S.camera(0);edge();};
 const edge=()=>{const a=S.at(0,ui.H*.2,Z0),b=S.at(ui.W,ui.H*.62,Z0);box={l:a.x,r:b.x,t:a.y,b:Math.max(port?2.15:1.75,b.y)};};
 const put=(k,o={})=>{const f={g:S.add(makeFruit(k)),k,t:0,ph:R()*7,s:o.s||rr(1,1.18)*(port?1:1.12)*P.ease(1.18,.86),seed:R(),...o};
  if(!o.way){const w=R();f.way=w<.55?'cross':'hover';}const d=R()<.5?1:-1,sp=P.ease(.62,1.5)*rr(.8,1.2);
  if(f.way==='cross'){f.x=d>0?box.l-.6:box.r+.6;f.y=rr(box.b+.25,box.t-.2);f.vx=d*sp;f.vy=0;f.a=rr(.12,.35);}else if(f.way==='hover'){f.x=rr(box.l+.5,box.r-.5);f.y=box.b-1.6;f.to=rr(box.b+.35,box.t-.25);f.stay=P.ease(3.6,1.7);f.vx=0;}else{f.x=rr(box.l+.35,box.r-.35);f.y=box.t+1+(o.up||0);f.vy=-P.ease(1.35,2.3)*rr(.85,1.15);f.vx=0;}
  if(f.way==='hover'&&!o.gem)for(let i=0;i<8&&F.some(a=>!a.held&&Math.hypot(a.x-f.x,(a.to??a.y)-f.to)<1);i++){f.x=rr(box.l+.5,box.r-.5);f.to=rr(box.b+.35,box.t-.25);}
  f.g.position.set(f.x,f.y,Z0);f.g.scale.setScalar(.01);F.push(f);return f;};
 const gone=f=>{const i=F.indexOf(f);if(i>=0)F.splice(i,1);S.drop(f.g);};
 const tint=(hex,s=.25)=>S.ziki.setSkin(hex,s);
 // ---- the parts of a round
 const go=n=>{phase=n;pt=idle=0;spawnT=0;spell=0;};
 function wishes(){const l=P.level,a=pick(GOOD),o=GOOD.filter(k=>k!==a),b=pick(o),c=pick(o.filter(k=>k!==b));want=l<2?[a,a,a]:l<4?[a,b,a,b]:P.big?Array.from({length:l<5?3:l<7?4:l<9?5:6},(_,i)=>i<3?[a,b,c][i]:pick(GOOD)):[a,b,c,b,a];show();}
 function show(){if(bubble)S.drop(bubble);bubble=null;if(!want?.length)return;const n=P.big?want.length:Math.min(3,want.length),g=new THREE.Group();const w=.42+n*.3;const b=mesh(geo('bub'+n,G=>{const c=()=>[1.3,1.3,1.28];G.in(M(0,0,-.16),q=>q.lump({r:[w,.44,.12],d:3,amp:0,c}));G.in(M(-.35,-.52,-.12),q=>q.lump({r:[.12,.1,.08],d:2,amp:0,c}));G.in(M(-.5,-.74,-.1),q=>q.lump({r:[.07,.06,.05],d:2,amp:0,c}));}),undefined,false);g.add(b);
  want.slice(0,n).forEach((k,i)=>{const f=makeFruit(k);f.userData.wings.forEach(m=>m.visible=false);f.position.set((i-(n-1)/2)*.62*(n>1?.98:1),0,.12);f.scale.setScalar(i?.62:1.02);g.add(f);if(!i)g.userData.head=f;});g.userData.n=n;bubble=S.add(g);bubble.scale.setScalar(.01);peek=P.big?2+want.length*.55:1e9;}
 // each round has a surprise of its own in the middle: the giant melon, fruit in bubbles, the fruit train, a giant strawberry full of little ones
 const film=()=>{const m=new THREE.Mesh(geo('film',G=>G.lump({r:[.56,.56,.56],d:5,amp:0,c:()=>[1,1,1]})),new THREE.MeshStandardMaterial({color:'#bdf0ff',transparent:true,opacity:.2,roughness:.05,metalness:.1,emissive:'#7fd8ff',emissiveIntensity:.25,depthWrite:false}));m.layers.set(1);return m;};
 const second=r=>(r%4+1+(r>>2)%3)%4;
 const over1=()=>{wait=.9;P.sfx('p.star');S.ziki.pose('cheer');};
 function snap(f,free){if(licks.length>2)return;licks.push({f,p:f?null:free,t:0});if(f)f.held=true;}
 function gulp(f){const u=ui.u,p=S.mouth.clone();
  if(f===big){big.hp--;big.jig=1;S.squash(2.2);P.sfx('p.munch',{pitch:1+.06*(big.max-big.hp)});P.juice(big.g.position,'#ff5a6e',12);P.juice(big.g.position,'#8fdc5e',5);S.belly=Math.min(1.25,S.belly+.05);score++;if(big.hp<=0){if(ev===3)for(let i=0;i<7;i++){const f=put('strawberry',{way:'hover',s:.8,gem:1}),a=i/7*6.283;f.x=big.g.position.x;f.y=big.g.position.y;f.x1=clamp(f.x+Math.cos(a)*(port?1.25:1.9),box.l+.3,box.r-.3);f.to=clamp(f.y+Math.sin(a)*1.0,box.b,box.t);f.stay=9;}P.sfx('p.perfect');P.shake(.35);S.squash(5);for(const c of['#ff5a6e','#8fdc5e','#ffe58a'])P.burst('petal',big.g.position,c);S.drop(big.g);big=null;S.belly=Math.min(1.25,S.belly+.2);if(ev!==3)wait=1;}return;}
  if(f.film){f.g.remove(f.film);f.film=null;P.sfx('p.pop',{pitch:1.5});P.splash(f.g.position,14,1);f.t=.13;idle=0;if(P.level>2)return;}
  gone(f);const ok=!want||f.k===want[0];
  if(f.k==='sock'||(want&&!ok&&f.k!=='chili')){P.sfx('p.yuck');S.squash(-2);S.nod(5);yuck=.9;combo=0;if(want&&P.big)show();const g=S.add(makeFruit(f.k));left.push({g,x:p.x,y:p.y,vx:rr(1,2)*(R()<.5?-1:1),vy:4.4,t:0});if(f.k==='sock'){tint('#a8c24a',.15);P.juice(p,'#a8c24a',12);}return;}
  if(f.k==='chili'){spell=1.5;tint('#ff3a1f',.5);P.sfx('p.sneeze');P.burst('spark',p,'#ff7a2a');S.nod(-3);return;}
  const quick=T-last<P.ease(2.4,1.5);last=T;combo=f.free?combo:quick?combo+1:1;const gain=combo>=5?3:combo>=3?2:1;score+=gain;S.belly=Math.min(1.1,S.belly+.034);S.squash(2.6);P.sfx('p.munch');P.sfx('p.pop',{pitch:2**([0,2,4,7,9,12,14,16][Math.min(7,combo-1)]/12)});P.juice(p,FRUIT[f.k].c);P.plus(p,gain,'+'+gain);S.ziki.swallow(FRUIT[f.k].c);
  if(!f.free&&combo%5===0){// a rainbow tongue: three more at once
   P.sfx('p.rain');const l=F.filter(a=>!a.held&&!a.film&&a.t>.3&&a.k!=='sock'&&a.k!=='chili'&&!want).slice(0,pw==='sticky'?5:pw==='strong'?1:3);P.gifted(pw,pet.root.position.clone().setY(1));pet.mood('joy');P.later(1.4,()=>pet?.mood('idle'));
   if(pw==='spring')pet.hop(8);else if(pw==='wings'){pet.hop(5);pet.spin(16);for(const a of F)if(a.k==='sock'||a.k==='chili')a.leave=true;P.sfx('p.wind');for(let i=0;i<5;i++)P.later(i*.06,()=>P.burst('leaf',V((R()-.5)*3,1.6+R()*1.5,.2),'#bfe9ff'));}else if(pw==='strong'){pet.hop(4);P.later(.5,()=>{P.shake(.5);pet?.squash(-9);if(!want&&!over)for(let i=0;i<5;i++)put(pick(GOOD),{way:'fall',up:i*.45});});}else pet.squash(7);
   l.forEach((a,i)=>{a.held=a.free=true;a.suck=.001+.09*i;});['#ff5b5b','#ffd23f','#5ecb4e','#4a9dff'].forEach((c,i)=>P.later(i*.05,()=>P.juice(p,c,5,1.4)));if(combo%10===5)P.sfx('p.giggle');P.burst('spark',p,'#ffd23f');P.juice(p,'#ffd23f',14,1.5);S.spin(9);}
  if(want){want.shift();if(want.length)P.big?P.sfx('p.star',{gain:.6}):show();else{S.drop(bubble);bubble=null;want=null;P.sfx('p.star');P.juice(p.setY(1.8),'#ffd23f',16,1.6);S.ziki.pose('cheer');wait=.9;}}}
 const target=(x,y,wide=1)=>{const r0=Math.max(46*ui.u,40)*wide;let b=null,bd=1;if(big){const s=S.screen(big.g.position),e=S.screen(big.g.position.clone().add(V(big.s*.36)));const d=Math.hypot(s.x-x,s.y-y)/(Math.abs(e.x-s.x)*1.5+20);if(d<1)return big;}
  for(const f of F){if(f.held||f.t<.12)continue;const s=S.screen(f.g.position),d=Math.hypot(s.x-x,s.y-y)/(r0+f.s*16*ui.u);if(d<bd){bd=d;b=f;}}return b;};
 return{icon:'fruit',voice:'p.snack',teaser:r=>{const one=e=>{const g=makeFruit(['melon','apple','banana','strawberry'][e]);if(e===1){const f=film();f.scale.setScalar(1.15);g.add(f);}return g;},a=one(r%4);if(r<4)return a;const g=new THREE.Group(),b=one(second(r));b.scale.setScalar(.75);b.position.set(.62,-.3,.45);g.add(a,b);return g;},music:'groove',
  start(){S.enter({place:'orchard',mood:['morning','golden','morning','bedtime'][(P.round>>1)%4],seed:'snack'});F=[];licks=[];left=[];tongue=null;score=combo=0;last=-9;ev=P.round%4;idle=0;mel=null;want=bubble=big=null;over=false;pet?.dispose();{const r=P.roster()[0];pw=P.gift(r);pet=P.pal(r);S.add(pet.root);}T=block=0;wait=0;yuck=0;spell=0;cursor=null;first=true;seen={};S.rig.position.set(0,0,.1);S.yaw=S.yawTo=-1.02;S.size=1.62;lay();go('feast');for(let i=0;i<3;i++){const f=put(['apple','banana','strawberry'][i],{way:'hover'});f.x=lerp(box.l+.7,box.r-.7,i/2);f.y=box.b+.2;f.to=lerp(box.b,box.t,.45+.2*(i%2));f.stay=7;}},
  resize(){const o=box;lay();const n=box,X=v=>clamp(lerp(n.l,n.r,(v-o.l)/(o.r-o.l)),n.l+.45,n.r-.45),Y=v=>lerp(n.b,n.t,(v-o.b)/(o.t-o.b));for(const f of F){if(f.way!=='cross')f.x=X(f.x);if(f.x1!=null)f.x1=X(f.x1);f.y=Y(f.y);if(f.to!=null)f.to=clamp(Y(f.to),n.b,n.t);}},
  tap(x,y){idle=0;if(over||spell>0||T<block)return;const f=target(x,y,phase==='big'&&pt>12?1.5:1);if(!f){combo=0;block=T+.35;}first&&=!f;if(f)snap(f);else snap(null,S.at(x,y,Z0));},
  key(c){if(c==='Space'){const f=cursor&&(cursor===big||F.includes(cursor))&&!cursor.held?cursor:near();if(f)this.tap(...xy(f));else snap(null,V(0,2.2,Z0));return;}const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[c];if(!d)return;wasKey=true;const a=cursor&&F.includes(cursor)?xy(cursor):xy(near()||{g:{position:V(0,2,Z0)}});let b=null,bd=1e9;for(const f of F){if(f===cursor||f.held)continue;const q=xy(f),m=(q[0]-a[0])*d[0]+(q[1]-a[1])*d[1];if(m<6)continue;const e=m+Math.abs((q[0]-a[0])*d[1]+(q[1]-a[1])*d[0])*1.6;if(e<bd){bd=e;b=f;}}cursor=b||cursor||near();},
  update(dt){T+=dt;pt+=dt;idle+=dt;const lv=P.level;
   // the parts follow each other
   if(!over){if(wait>0){wait-=dt;if(wait<=0){wait=0;S.ziki.pose('idle');if(phase==='only')go('big');else if(phase==='big'){if(P.round>=4&&!seen.ev2){seen.ev2=1;seen.big=0;ev=second(P.round);go('big');}else go('rain');}}}
    else if(phase==='feast'){if(F.length<2)spawnT=Math.min(spawnT,.15);if((spawnT-=dt)<0&&pt<14){spawnT=P.ease(1.05,.5);if(F.length<P.ease(5,9)){const c=!seen.chili&&pt>6;if(c)seen.chili=1;put(c?'chili':lv>0&&R()<P.ease(.08,.22)?'sock':pick(GOOD),c?{way:'hover'}:{});}}if(pt>15&&!spell){for(const f of F)f.leave=true;go('only');wishes();P.say(P.big?'p.memo':'p.only');}}
    else if(phase==='only'){if(pt>(P.big?44:28)){S.drop(bubble);bubble=null;want=null;wait=.5;}else if((spawnT-=dt)<0){spawnT=P.ease(.95,.52);const has=F.some(f=>f.k===want[0]&&!f.leave&&f.x>box.l&&f.x<box.r);if(!has){put(want[0],{way:'hover'});}else if(F.length<P.ease(5,9))put(!has||R()<.3?want[0]:R()<.12&&lv>1?'sock':pick(GOOD));}}
    else if(phase==='big'){if(pt>.1&&!seen.big){seen.big=1;for(const f of F)f.leave=true;
      if(ev===0||ev===3){const k=ev?'strawberry':'melon',g=S.add(makeFruit(k)),h=ev?5+(lv>>1):8+lv;big={g,k,s:3.6*(port?1:.95),hp:h,max:h,jig:0,y:box.t+3};P.say('p.big');}
      else if(ev===1&&(P.say('p.pops'),1))for(let i=0;i<6+(lv>>1);i++){const f=put(pick(GOOD),{way:'hover',s:.9,gem:1});f.stay=99;f.x=lerp(box.l+.45,box.r-.45,(i*.618+.2)%1);f.y=box.b-1.6-i*.3;f.to=lerp(box.b,box.t,(i+.5)/(6+(lv>>1)));f.film=film();f.g.add(f.film);}
      else if(P.say('p.train'),1)for(let i=0;i<10+lv;i++){const f=put(GOOD[(i>>1)%8],{way:'train',s:.86,gem:1});f.i=i;}}
     // it ends when all of it is eaten; and nobody waits for ever
     if(ev&&!wait&&pt>1&&!big&&!F.some(f=>f.gem))over1();if(pt>21&&!wait){if(big){S.drop(big.g);big=null;}for(const f of F)f.leave=true;over1();}}
    else if(phase==='rain'){if((spawnT-=dt)<0&&pt<9.5){spawnT=P.ease(.42,.22);put(pick(GOOD),{way:'fall'});if(R()<P.ease(.1,.45))put(R()<.2&&lv>1?'sock':pick(GOOD),{way:'fall',up:.8});}if(pt>9.5&&!F.length&&!licks.length||pt>14){over=true;pt=0;S.ziki.pose('idle');}}}
   else{// too much of it: the belly rumbles, and out it comes; who ate almost nothing has nothing to burp
    if(score<8&&!seen.b){seen.r=seen.b=1;pt=2;P.sfx('p.yawn');S.ziki.pose('idle');}
    if(pt<1.3){S.belly=1.35+.08*Math.sin(T*34);S.nod(Math.sin(T*30)*1.4);if(!seen.r){seen.r=1;S.shot(port?{y:1.5,h:3.6,w:2.9}:{y:1.2,h:2.9,w:4},1.1);P.sfx('p.bump',{pitch:.7});}}
    else if(!seen.b){seen.b=1;P.sfx('p.burp');S.belly=0;S.squash(-7);P.shake(.7);const p=S.mouth.clone();['#ff5b5b','#ff9d2e','#ffd23f','#5ecb4e','#4a9dff','#b06aff'].forEach((c,i)=>P.later(i*.09,()=>{P.burst('petal',V((i%2?1:-1)*(1.6+.1*i),p.y+.2,-1.6),c);P.juice(p,c,8,1.8);}));P.later(.9,()=>ctx.gfx.flood(p,'#ffd23f',1.1));P.later(.9,()=>P.say('p.burp'));P.later(1,()=>S.ziki.pose('cheer'));}
    else if(pt>3.6&&!seen.d){seen.d=1;const l=P.level;P.done({score,ace:score>=90+l*32,stars:score>=45+l*16+(l>4?(l-4)*12:0)+(P.round>=4?10:0)?3:score>=22+l*9?2:1,icon:'fruit'});}}
   if(spell>0){spell-=dt;S.nod(Math.sin(T*50)*.5);if(spell<.65&&!seen['s'+(pt|0)]&&F.some(f=>!f.held)){P.shake(.4);for(const f of [...F])if(!f.held){f.held=true;f.suck=.001+R()*.18;}seen['s'+(pt|0)]=1;P.sfx('p.boing');}if(spell<=0){spell=0;S.dress();}}
   if(yuck>0){yuck-=dt;S.yawTo=-1.02+Math.sin(T*26)*.28*(yuck>.1);if(yuck<=0){S.yawTo=-1.02;S.dress();}}
   // nobody flies through somebody else
   for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){const a=F[i],b=F[j];if(a.held||b.held||a.leave||b.leave||a.way==='train'||b.way==='train')continue;const dx=b.g.position.x-a.g.position.x,dy=b.g.position.y-a.g.position.y,l=Math.hypot(dx,dy)||.01,need=.56*(a.s+b.s);if(l<need){const k=(need-l)*Math.min(1,dt*5),ux=dx/l,uy=dy/l;for(const[f,d]of[[a,-1],[b,1]]){if(f.way!=='cross')f.x=clamp(f.x+ux*k*d,box.l+.3,box.r-.3);if(f.way!=='fall'){f.y+=uy*k*d;if(f.to!=null)f.to=clamp(f.to+uy*k*d,box.b+.1,box.t);}}}}
   // fruit
   for(const f of [...F]){f.t+=dt;f.g.userData.flap(T*(f.way==='fall'?3:15)+f.ph);
    if(f.suck){f.suck+=dt;const k=clamp((f.suck-.15)*3.2);f.g.position.lerpVectors(f.from||(f.from=f.g.position.clone()),S.mouth,k*k);f.g.scale.setScalar(f.s*(1-k*.7));f.g.rotation.z+=dt*9;if(k>=1)gulp(f);continue;}
    if(f.held)continue;
    if(f.way==='cross'){f.x+=f.vx*dt*(f.leave?2.5:1);f.g.position.set(f.x,f.y+Math.sin(T*2.1+f.ph)*f.a,Z0);if(f.x<box.l-.9||f.x>box.r+.9){gone(f);continue;}}
    else if(f.way==='train'){if(f.leave){f.y+=dt*4;f.g.position.y=f.y;if(f.y>box.t+2){gone(f);continue;}}else{const w=box.r-box.l+1.6,n=pt*P.ease(1.15,2.1)-f.i*.62,k=n<0?n:n%w,b=n<0?0:Math.floor(n/w)%2;f.x=b?box.r+.8-k:box.l-.8+k;f.y=lerp(box.b,box.t,.5)+Math.sin(f.x*1.9+b*2)*(port?.62:.45);f.g.position.set(f.x,f.y,Z0);}}
    else if(f.way==='hover'){if(f.x1!=null)f.x=damp(f.x,f.x1,4,dt);if(f.t>f.stay||f.leave){f.vy=(f.vy||0)+dt*5;f.y+=f.vy*dt;if(f.y>box.t+2.4){gone(f);continue;}}else f.y=damp(f.y,f.to,3.2,dt);f.g.position.set(f.x+Math.sin(T*1.3+f.ph)*.16,f.y+Math.sin(T*2.6+f.ph)*.08,Z0);}
    else{f.y+=f.vy*dt;f.g.position.set(f.x+Math.sin(T*2+f.ph)*.12,f.y,Z0);if(f.y<-.6){gone(f);continue;}}
    f.g.scale.setScalar(damp(f.g.scale.x,f.s,9,dt));if(f.film)f.film.scale.setScalar(1+.04*Math.sin(T*5+f.ph));f.g.rotation.set(0,Math.sin(T*1.4+f.ph)*.5,Math.sin(T*2.2+f.ph)*.14);}
   for(const l of [...left]){l.t+=dt;l.vy-=9*dt;l.x+=l.vx*dt;l.y+=l.vy*dt;l.g.position.set(l.x,l.y,.9);l.g.rotation.z+=dt*8;if(l.t>1.6){S.drop(l.g);left.splice(left.indexOf(l),1);}}
   if(big){big.y=damp(big.y,port?box.b+.95:box.b+.75,3.4,dt);big.jig=damp(big.jig,0,7,dt);const s=big.s*(.45+.55*big.hp/big.max);big.g.position.set(Math.sin(T*1.1)*.18,big.y+Math.sin(T*2)*.07,.35);big.g.userData.flap(T*13);big.g.scale.set(s*(1+big.jig*.14),s*(1-big.jig*.16),s);big.g.rotation.set(0,Math.sin(T*.9)*.3,Math.sin(T*24)*.09*big.jig);}
   {const s=port?.52:.74;pet.root.scale.setScalar(s*Math.min(1.15,1.25/pet.h));pet.root.position.set(port?1.28:2.35,0,port?.75:.55);pet.yaw=-.35;const f=F.find(f=>!f.held);pet.look(f?f.g.position:null);pet.update(dt);}
   if(bubble&&(peek-=dt)<0&&idle>5)peek=3;if(bubble){const h=S.mouth;const bn=bubble.userData.n,bs=(port?.78:.85)*(bn>3?(port?3.4:3.8)/(bn+.4):1);bubble.position.set(port?bn>3?.15:.75:2.1,port?bn>3?2.35:2.0:1.75,.6);bubble.scale.setScalar(damp(bubble.scale.x,peek<0?.001:bs,10,dt));const f=bubble.userData.head;f.rotation.set(0,Math.sin(T*2)*.5,Math.sin(T*5)*.12);}
   // the tongue
   const l=licks[0];if(l){l.t+=dt*(licks.length>1?1.5:1);const out=.085,hold=.03,back=.13;l.to||=l.f?l.f.g.position:l.p;if(!l.s){l.s=1;P.sfx('tongue');S.nod(1.6);}
     const k=l.t<out?l.t/out:l.t<out+hold?1:1-smooth((l.t-out-hold)/back);tongue=(tongue||V()).lerpVectors(S.mouth,l.end||l.to,clamp(k));if(l.t>=out&&!l.end){l.end=l.to.clone();if(l.f)P.sfx('catch',{gain:.6});}
     if(l.f&&l.f!==big&&l.t>=out+hold){l.f.g.position.copy(tongue);l.f.g.scale.setScalar(l.f.s*lerp(.45,1,clamp(k)));}S.tip=tongue;if(l.t>=out+hold+back){licks.shift();if(l.f&&(l.f===big||F.includes(l.f))){l.f.held=false;gulp(l.f);}}}else S.tip=null;
   const eye=big||F.find(f=>!f.held&&f.t>.4);S.ziki.look(eye&&!over&&S.belly<1.02?eye.g.position:null);},
  stop(){pet?.dispose();pet=null;},
  drawUI(g){{const q=S.screen(pet.root.position.clone().add(V(port?0:.0,-.12,.3))),u=ui.u,sf=P.K.safe();q.y=Math.min(q.y,sf.b-42*u);q.x=clamp(q.x,sf.l+34*u,sf.r-34*u);const k=over||want?0:(combo%5)/5,r=17*u;g.beginPath();g.arc(q.x,q.y+8*u,r,0,7);g.lineWidth=6*u;g.strokeStyle='#fff6e8';g.stroke();if(k){g.beginPath();g.arc(q.x,q.y+8*u,r,-1.57,-1.57+6.283*k);g.strokeStyle='#ff7a5c';g.lineWidth=5*u;g.stroke();}P.badge(g,pw,q.x,q.y+8*u,26*u*(1+.1*Math.sin(T*5)*k));}
   if(first&&T>1.6&&F[0]&&phase==='feast'){const f=F.find(f=>!f.held&&f.t>.5);if(f)P.hand(...xy(f));}if(phase==='big'&&big&&big.hp===big.max&&pt>1.4)P.hand(...xy(big),true);{const f=idle>(want&&P.big?11:4)&&!over&&!(first&&T<6)?near():null;if(f)P.hand(...xy(f));}if(wasKey&&cursor&&!cursor.held&&(cursor===big||F.includes(cursor)))P.ring(...xy(cursor),42*ui.u);},
  get score(){return score;},get auto(){return{F,big,want,phase,xy,over,put};}};
 function near(){return big||F.filter(f=>!f.held&&f.t>.3&&f.x>box.l+.1&&f.x<box.r-.1&&f.k!=='sock'&&(!want||f.k===want[0])).sort((a,b)=>b.t-a.t)[0]||F.find(f=>!f.held);}
 function xy(f){const s=S.screen(f.g.position);return[s.x,s.y];}
};
