// Wobble tower: a friend swings on a vine, one tap lets go. Timing and balance, from the nest up through the clouds to the moon.
import * as THREE from 'three';
import {mesh,geo,cloudGeo,parachute,toy} from './things.js';
import {M,C,mix,noise,sat} from '../gfx/geo.js';
import {clamp,lerp,damp,smooth,ease} from '../core/util.js';
import {star} from './draw.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=Math.random,SKY=[['morning',0],['golden',.36],['bedtime',.72],['bedtime',1]],FAR=['moon','planet','whale','castle'];
export default P=>{const {S,ctx,ui}=P;let stack,fall,hang,lives=3,misses,row=0,GOAL=12,TOP=10,far,healed,early,off,combo,score,T,A,swayT,camY,camX,list,li,over,ot,lost,giant,wob,moon,port,first,topped,hearts;
 const base=()=>1.02*S.size*.86;
 const topY=()=>stack.length?stack[stack.length-1].y+stack[stack.length-1].h:base();
 const bend=y=>Math.sin(T*1.7)*A*Math.pow(Math.max(0,y-base())/6,1.25);
 const topX=()=>(stack.length?stack[stack.length-1].x:0)+bend(topY());
 function next(){const r=list[li++%list.length],p=P.pal(r),s=(giant?1.25:.8)*(1+(R()-.5)*.12);p.root.scale.setScalar(s);S.add(p.root);hang={p,s,h:p.h*s*.9,w:p.w*s,t:0,ph:(R()<.5?-1:1)*Math.PI/2,big:giant,gate:.4,w0:P.ease(1.75,2.6)};giant=false;}
 const rope=()=>geo('rope',G=>{G.tube([V(0,0,0),V(.03,2,0),V(-.03,4,0),V(0,6,0)],()=>.035,{rad:6,seg:10,c:()=>C('#5a8a3a'),uv:[0,0]});for(let i=0;i<13;i++)G.in(M(0,.3+i*.45,0,0,i*2.1,0).multiply(M(0,0,0,.9)),q=>q.leaf({len:.24,wid:.15,seg:3,bend:.3,c0:C('#3f9a3a'),c1:C('#a2e65c')}));});
 const lay=()=>{port=ui.portrait;};
 const view=(y,x)=>port?{x,y:y+.15,z:0,w:4.4,h:6.9,rx:.5,ry:.575,rw:1,rh:.86,yaw:0,pitch:2}:{x,y:y+.35,z:0,w:7,h:5.7,rx:.46,ry:.56,rw:1,rh:.9,yaw:0,pitch:2};
 let vine=null;
 return{icon:'tower',voice:'p.tower',music:'hero',
  start(){lives=P.level<2?5:4;GOAL=12+P.level;TOP=GOAL*.72+1.6;far=FAR[P.round%4];healed=early=false;S.enter({biome:'nest',mood:'morning',seed:'tower'});S.size=1.35;S.rig.position.set(0,0,0);S.yaw=S.yawTo=-.12;stack=[];lost=[];hearts=0;misses=row=0;combo=0;score=0;T=0;A=.02;camY=1.9;camX=0;over=false;ot=0;giant=false;wob=0;first=true;topped=false;li=0;lay();list=P.roster().slice(0,24);for(let i=list.length-1;i>(ctx.save.data.play.made.length?1:0);i--){const lo=ctx.save.data.play.made.length?1:0,j=lo+(R()*(i+1-lo)|0);[list[i],list[j]]=[list[j],list[i]];}
   // up there the hanging plants of the nest would show their cut ends
   ctx.gfx.scene.children.find(c=>c.name==='world:nest')?.traverse(m=>{if(!m.isInstancedMesh)return;const b=m.geometry.boundingBox||(m.geometry.computeBoundingBox(),m.geometry.boundingBox);if(b.min.y<-2.9&&b.max.y<1.8&&m.instanceMatrix.array[13]>7)m.visible=false;});
   vine=S.add(mesh(rope(),toy(),false));const cg=cloudGeo(),im=S.add(new THREE.InstancedMesh(cg,toy(),14));im.layers.set(1);im.frustumCulled=false;const m=new THREE.Matrix4(),q=new THREE.Quaternion();for(let i=0;i<14;i++){const f=i%6===0,y=4.6+i/14*(TOP-2),s=f?.4+R()*.2:.5+R()*.6,sd=i%2?1:-1;m.compose(V(sd*(f?3.6+R()*1.2:2.6+R()*5),y+R(),f?.9:-3.6-R()*4),q,V(s,s*.8,s*.7));im.setMatrixAt(i,m);}
   for(let i=0;i<7;i++){const c=S.add(mesh(cg,toy(),false));c.position.set((i-3)*1.9+.4*(i%2),9.6+.5*(i%2),-4.7+.5*(i%3));c.scale.set(1.25,.95,.7);}
   moon=S.add(new THREE.Group());moon.add(mesh(geo('far.'+far,G=>{if(far!=='moon')return faraway(G,far);G.lump({r:[1.9,1.9,1.5],d:7,amp:0,c:(t,ny,e)=>{const n=noise(e[0]*2.3+4,e[1]*2.3,e[2]*2);return mix([1.1,1.0,.66],[.86,.74,.42],sat((n-.62)*5));}});for(const s of[-1,1]){G.in(M(s*.5,.2,1.42,0,s*.25),z=>z.lump({r:[.13,.2,.06],d:2,amp:0,c:()=>C('#3a2a3a')}));G.in(M(s*.46,.28,1.49),z=>z.lump({r:[.045,.06,.03],d:1,amp:0,c:()=>[1.2,1.2,1.2]}));G.in(M(s*.86,-.1,1.24,0,s*.4),z=>z.lump({r:[.2,.12,.05],d:2,amp:0,c:()=>C('#ff9aa8')}));}G.tube([V(-.32,-.2,1.5),V(-.16,-.34,1.52),V(0,-.38,1.53),V(.16,-.34,1.52),V(.32,-.2,1.5)],()=>.035,{rad:6,seg:12,c:()=>C('#3a2a3a'),uv:[0,0]});})));moon.position.set(port?1.0:2.2,base()+TOP+1.5,-3.4);
   S.shot(view(camY,0),0);next();},
  resize(){lay();},
  tap(){if(over)return;if(!hang||fall)return;if(hang.t<hang.gate){hang.gate=Math.min(3/hang.w0,hang.t+.5);P.sfx('p.creak');return;}first=false;fall=hang;hang=null;fall.vy=0;fall.vx=0;fall.p.mood('joy');P.sfx('p.boing',{pitch:1.25});},
  key(c){if(c==='Space'||c==='ArrowDown')this.tap();},
  update(dt){T+=dt;if(!over&&T%2.6<dt)P.sfx(A>.24?'p.warn':'p.creak');moon.rotation.z=.05*Math.sin(T*.8);moon.rotation.y=.16*Math.sin(T*.6);A=damp(A,Math.min(A,.34),.4,dt);const ty=topY(),lv=P.level;
   const goY=over?null:Math.max(1.9,ty+.75);if(!over){camY=damp(camY,goY,3.2,dt);camX=damp(camX,topX()*.7,3,dt);S.follow(view(camY,camX),9,dt);}
   const hi=clamp((S.cur.y-1.9)/(TOP-1));let i=0;while(i<SKY.length-2&&hi>SKY[i+1][1])i++;ctx.gfx.mixMood(SKY[i][0],SKY[i+1][0],smooth((hi-SKY[i][1])/(SKY[i+1][1]-SKY[i][1])));ctx.gfx.setFocus(V(0,S.cur.y-.4,0));
   // the one on the vine
   const pivot=ty+6.1;if(hang){const h=hang;h.t+=dt;const w=P.ease(1.75,2.6)*(1+score*.012)*(row>1?.65:1),amp=P.ease(.295,.36)*(port?1:1.15),a=Math.sin(h.t*w+h.ph)*amp,L=3.65-h.h*.5;h.x=topX()*.6+Math.sin(a)*L*1.25;h.y=pivot-Math.cos(a)*L-h.h*.5;h.p.root.position.set(h.x,h.y+(1-ease.back(clamp(h.t*3)))*2,0);h.p.lean=a*1.1;h.p.update(dt);
     vine.visible=true;vine.position.copy(h.p.root.position);vine.position.y+=h.h*.98;vine.rotation.z=-a*.9;}
   else if(vine){vine.position.y+=dt*7;if(fall)vine.rotation.z*=.97;}
   if(fall){const f=fall;f.vy-=17*dt;f.y+=f.vy*dt;f.p.root.position.set(f.x,f.y,0);f.p.lean=damp(f.p.lean,0,8,dt);f.p.update(dt);const tx=topX(),prev=stack[stack.length-1],dx=f.x-tx,reach=((prev?prev.w:.75)+f.w*.55)*P.ease(1,.88)*(row>1?1.3:1);
     if(!f.miss&&f.y<=ty){if(Math.abs(dx)<reach){land(f,dx);fall=null;}else{f.miss=true;}}
     else if(f.miss&&f.y<ty-.3||f.y<-1){misses++;row++;combo=0;P.sfx('p.fall');P.sfx('p.flutter',{gain:.7});const c=mesh(parachute(),toy(),false);c.position.y=f.p.h*.9;f.p.root.add(c);c.scale.setScalar(.01);f.c=c;f.p.mood('joy');f.t=0;f.vy=-1.1;f.vx=Math.sign(dx)*.9;lost.push(f);fall=null;if(misses>=lives)finish();else next();}}
   for(const f of lost){f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx=damp(f.vx,.3*Math.sign(f.vx),.8,dt);f.c.scale.setScalar(damp(f.c.scale.x,1.15,9,dt));f.p.root.position.set(f.x,f.y,.6);f.p.lean=Math.sin(f.t*3)*.22;f.p.update(dt);if(f.t<.4&&!f.g){f.g=1;P.sfx('p.giggle');}}
   // the tower
   if(!over||ot<TUMBLE())for(const s of stack){const b=bend(s.y);s.p.root.position.set(s.x+b,s.y,0);s.p.lean=b*.13+Math.sin(T*2.1+s.ph)*.02;s.p.update(dt);}
   S.ziki.look(null);S.belly=0;
   if(over)end(dt);else{const m=misses===lives-1||A>.2;if(m)for(const s of stack.slice(-3))s.p.mood('scared');}},
  drawUI(g){const s=P.K.safe(),u=ui.u,z=13*u;{const q=z*.78,w=lives*q*2+q*1.1;P.K.glass(ui.mx(s.r-w,w),s.t+7*u,w,q*3.4,{r:q*1.7,a:.6,shadow:false});for(let i=0;i<lives;i++)leaf(g,ui.mx(s.r-q*1.5-i*q*2),s.t+7*u+q*1.7,q,i<lives-misses);}
   // how far to the moon
   if(!over){const x=ui.mx(s.r-12*u),y0=ui.H*.78,y1=ui.H*.24,k=clamp(score/GOAL);g.lineCap='round';g.lineWidth=9*u;g.strokeStyle='rgba(6,34,42,.5)';g.beginPath();g.moveTo(x,y0);g.lineTo(x,y1);g.stroke();g.strokeStyle='#ffd23f';g.lineWidth=5*u;g.beginPath();g.moveTo(x,y0);g.lineTo(x,lerp(y0,y1,k));g.stroke();g.beginPath();g.arc(x,y1-13*u,11*u,0,7);g.fillStyle='#ffeaa0';g.fill();star(g,x,lerp(y0,y1,k),8*u,'#ff7fb6');}
   if(first&&T>2.2){const h=hang?S.screen(V(hang.x,hang.y-.1,0)):null;h?P.hand(h.x,h.y):0;}},
  stop(){for(const s of [...stack||[],...lost||[],hang,fall])s?.p.dispose();stack=[];lost=[];hang=fall=null;},
  get score(){return score;},get auto(){return{hang,fall,topX,over,get w(){return stack.length;},A,misses};}};
 // where the tower goes: the moon, a planet with rings, a whale with a star on its nose, a castle on a cloud
 function faraway(G,k){const lump=(x,y,z,r,c,o={})=>G.in(M(x,y,z,o.rx||0,o.ry||0,o.rz||0),q=>q.lump({r:Array.isArray(r)?r:[r,r,r],d:o.d??4,amp:0,c:typeof c==='function'?c:()=>c})),ink=C('#3a2a3a'),face=(y,z,w,s=1)=>{for(const d of[-1,1]){lump(d*w,y,z,[.13*s,.19*s,.06],ink,{d:2});lump(d*w-.03,y+.07*s,z+.05,[.045*s,.06*s,.03],[1.2,1.2,1.2],{d:1});lump(d*w*1.75,y-.28*s,z-.12,[.18*s,.1*s,.05],C('#ff9aa8'),{d:2});}G.tube([V(-.24*s,y-.3*s,z+.02),V(0,y-.46*s,z+.05),V(.24*s,y-.3*s,z+.02)],()=>.035,{rad:6,seg:10,c:()=>ink,uv:[0,0]});};
  if(k==='planet'){lump(0,0,0,1.55,(t,ny,e)=>mix(C('#ff8a5c'),C('#ffd98a'),sat(.5+.5*Math.sin(e[1]*9+noise(e[0]*2,e[1]*3,2)*3))),{d:7});for(let r=0;r<3;r++)G.in(M(0,0,0,.32,0,.28),q=>q.tube(Array.from({length:49},(_,i)=>V(Math.cos(i/48*6.283)*(2.1+r*.24),0,Math.sin(i/48*6.283)*(2.1+r*.24))),()=>.1,{rad:7,seg:90,c:()=>C(['#ffe9b0','#c58bff','#7fd0ff'][r]),uv:[0,0]}));face(.3,1.5,.42,1.15);}
  if(k==='whale'){lump(0,0,0,[2.0,1.25,1.2],(t,ny,e)=>mix(C('#f4f1ff'),mix(C('#5a6fe0'),C('#8fb4ff'),sat(e[1])),sat((e[1]+.28)*5)),{d:7});lump(-2.1,.45,0,[.7,.35,.35],C('#5a6fe0'),{rz:-.5});for(const d of[-1,1]){lump(-2.7,.95,d*.35,[.5,.12,.3],C('#7f98f2'),{rz:-.6,ry:d*.5});lump(d*.9,-.7,1.0,[.5,.14,.32],C('#5a6fe0'),{rz:-d*.5});}face(.12,1.17,.5,1.1);for(let i=0;i<9;i++)lump(-1.3+((i*.61)%1)*2.4,.62+.4*((i*.37)%1),.86-.3*((i*.37)%1),.05,[1.3,1.25,.9],{d:1});G.tube([V(.3,1.15,0),V(.3,1.7,0),V(.75,2.0,0)],()=>.09,{rad:8,seg:12,c:()=>C('#bdf0ff'),uv:[0,0]});G.tube([V(.3,1.15,0),V(.3,1.7,0),V(-.15,2.0,0)],()=>.09,{rad:8,seg:12,c:()=>C('#bdf0ff'),uv:[0,0]});}
  if(k==='castle'){for(const[x,y,r]of[[0,-1.2,1.3],[-1.4,-1.35,.9],[1.4,-1.35,.95],[.6,-.95,.8],[-.6,-1,.8]])lump(x,y,0,[r,r*.6,r*.7],(t)=>mix([.72,.8,1],[1.1,1.1,1.1],sat(t*1.3)));const tw=(x,h,r,c)=>{G.tube([V(x,-1,0),V(x,h,0)],()=>r,{rad:20,seg:3,c:(t)=>mix(C('#ffd9ea'),C('#fff6ff'),t),uv:[0,0]});G.in(M(x,h-.02,0),q=>q.lathe([[r*1.35,0],[r*.7,r*1.3],[.02,r*2.6],[0,r*2.62]],{rad:20,c:t=>mix(C(c),C('#ffffff'),t*.2)}));lump(x,h+r*2.75,0,.09,[1.3,1.1,.5]);};tw(0,1.0,.62,'#ff7fb6');tw(-1.15,.35,.4,'#8a7bff');tw(1.15,.35,.4,'#5ec8ff');face(.35,.6,.24,.75);G.in(M(0,-.72,.55),q=>q.lump({r:[.26,.4,.1],d:4,amp:0,c:()=>C('#a8603a')}));}}
 function TUMBLE(){return topped?3.4:2.5;}
 function leaf(g,x,y,z,on){g.save();g.translate(x,y);g.rotate(.5);g.beginPath();g.moveTo(0,z);g.bezierCurveTo(-z,z*.4,-z*.8,-z*.7,0,-z*1.2);g.bezierCurveTo(z*.8,-z*.7,z,z*.4,0,z);g.fillStyle=on?'#8fe05a':'rgba(6,34,42,.5)';g.fill();g.lineWidth=2;g.strokeStyle=on?'#1f6a34':'rgba(255,243,216,.3)';g.stroke();g.beginPath();g.moveTo(0,z);g.lineTo(0,-z*.7);g.stroke();g.restore();}
 function land(f,dx){const perfect=Math.abs(dx)<P.ease(.2,.11),y=topY(),px=stack.length?stack[stack.length-1].x:0;score++;row=0;const s={p:f.p,x:px+(perfect?0:dx*.62),y,h:f.h,w:f.w,ph:R()*7};stack.push(s);f.p.root.position.set(s.x,y,0);const at=V(s.x+bend(y),y+.1,.4);
  f.p.squash(-6);stack.slice(-6,-1).reverse().forEach((q,i)=>P.later(.03+i*.04,()=>q.p.squash(-3.2/(i+1))));if(stack.length<6)P.later(.05*stack.length,()=>S.squash(-2.4));P.later(.25,()=>f.p.mood('idle'));
  if(perfect){combo++;P.sfx('p.perfect',{pitch:2**(Math.min(7,combo-1)/12)});P.burst('spark',at,'#ffd23f');combo>1&&P.plus(V(s.x+.4,y+.6,.5),combo);A*=.55;f.p.sing(.3);if(combo%3===0){giant=true;A=.01;if(misses&&!healed){healed=true;misses--;P.sfx('p.star');}P.sfx('p.rain');P.sfx('p.giggle');P.burst('petal',at,'#ff7fb6');for(const q of stack){q.p.hop(1.6);q.p.mood('joy');P.later(1.2,()=>q.p.mood('idle'));}}}
  else{combo=0;A=Math.min(.42,A+Math.abs(dx)*P.ease(.11,.2));P.sfx('p.land',{pitch:2**([0,2,4,5,7,9,11,12][Math.min(7,score%8)]/12)});P.juice(at,'#fff2c0',6);}
  if(score===6||score===13)P.later(.3,()=>P.say('p.high'));
  if(score>=GOAL){topped=true;finish();P.later(.2,()=>{P.sfx('p.hatch');for(const c of['#ffd23f','#ff7fb6','#5ec8ff'])P.burst('petal',V(0,topY()+.6,.6),c);ctx.gfx.flood(V(0,topY(),0),'#ffeaa0',2.4);for(const q of stack)q.p.mood('joy');P.say(far==='moon'?'p.moon':'p.wow');});}else next();}
 function finish(){over=true;ot=0;if(hang){hang.p.dispose();hang=null;}vine.visible=false;}
 // the camera slides down the whole tower, Ziki's nose tickles, and everybody tumbles into the grass
 function end(dt){const was=ot;ot+=dt;const a=topped?1.6:.5,b=TUMBLE();if(ot<b){const k=smooth((ot-a)/(b-a));S.follow({...view(lerp(camY,1.95,k),camX*(1-k))},14,dt);if(ot>b-.9){S.nod(Math.sin(T*40)*1.1);if(was<=b-.9)P.sfx('p.sneeze');}return;}
  if(was<b){S.squash(7);S.nod(-9);P.shake(.8);P.burst('leaf',V(1,.6,.5),'#8fe05a');stack.forEach((s,i)=>{const d=i%2?1:-1,q=s.p.root.position;s.b={vx:d*(1+R()*(1.4+i*.1)),vy:3+R()*4,vz:-.4+R()*3.4,x:q.x,y:q.y>6?6+R()*3:q.y,z:0,r:0,vr:(R()-.5)*14,n:0};s.p.mood('joy');});P.sfx('p.fall');}
  S.follow(port?{x:0,y:1.25,w:5,h:4.4,rh:.7,ry:.7,pitch:8}:{x:0,y:1.4,w:7.4,h:3.8,rh:.86,rx:P.rx(),pitch:7},3,dt);
  // nobody sits inside somebody else: they push each other aside, and who comes from above stays on top
  for(let n=0;n<2;n++)for(let i=0;i<stack.length;i++)for(let j=i+1;j<stack.length;j++){const a=stack[i],c=stack[j],p=a.b,q=c.b,dx=q.x-p.x,dy=(q.y-p.y)*.9,dz=q.z-p.z,need=(a.w+c.w)*.92,l=Math.hypot(dx,dy,dz)||.01;if(l<need){const f=(need-l)*.3/l,u=Math.abs(dy)>need*.45?1:.15;p.x-=dx*f;q.x+=dx*f;p.z-=dz*f;q.z+=dz*f;if(u===1){const up=dy>0?q:p;up.y+=Math.abs(dy)*f*1.2;if(up.vy<0)up.vy*=.6;}}}
  for(const s of stack){const q=s.b,lim=port?1.5:3.3;q.vy-=15*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z=clamp(q.z+q.vz*dt,-.6,1.15);if(q.z<=-.6||q.z>=1.15)q.vz*=-.5;if(q.y<=0)q.vz*=1-3*dt;if(Math.abs(q.x)>lim){q.vx*=-.7;q.x=clamp(q.x,-lim,lim);}if(q.y<0){q.y=0;if(q.vy<-2){q.vy*=-.46;s.p.squash(-4);if(q.n++<2&&R()<.5)P.sfx('p.land',{pitch:.8+R()*.8});}else q.vy=0;q.vx*=.7;q.vr*=.4;q.r=damp(q.r,Math.round(q.r/6.283)*6.283,8,dt);}else q.r+=q.vr*dt;s.p.root.position.set(q.x,q.y,q.z+.2);s.p.lean=q.r;s.p.update(dt);}
  if(was<b+.7&&ot>=b+.7){S.rig.position.z=1.5;P.sfx('p.giggle');S.ziki.pose('cheer');}
  if(was<b+2.2&&ot>=b+2.2){const l=P.level;P.done({score,ace:!misses,stars:score>=Math.ceil(GOAL*.8)&&misses<=lives-2?3:score>=Math.ceil(GOAL*.45)?2:1,icon:'tower'});}}
};
