// Speed you can see, and everything that glows round Ziki. The parts are in fx/: pool (all that flies off), gems (the sparks on the way),
// air (wind, and what floats in each world), glow (blaze, shield, pull, and the veil over the picture). At most nine draw calls.
import * as THREE from 'three';
import {place,fwd,right,laneX,bit,WORLDS} from './path.js';
import {CALM} from './run.js';
import {clamp,damp} from '../core/util.js';
import {createPool,PUFF,LEAF,STREAK,MOTE,RING,CHIP,SWISH,FLY,PAPER,DROP,FLARE,SCENE} from './fx/pool.js';
import {createGems} from './fx/gems.js';
import {createWind,createMotes} from './fx/air.js';
import {createComet,createTrail,createAura,createVeil} from './fx/glow.js';
import {createRageWay,createRibbon,TRAILS} from './fx/way.js';
import {createMarks} from './fx/marks.js';
import {mayFlash} from './fx/calm.js';
const C=h=>new THREE.Color(h),{random,sin,cos,PI,min,max,abs}=Math,rr=(a,b)=>a+random()*(b-a);
// what the feet tear up in each world, and the light of the passage into it
const LOOK=[{dust:C('#cda873'),bit:LEAF,bits:[C('#6fbf3a'),C('#c4d94a'),C('#e8a93a')],fall:3,light:C('#c8ff8a'),glow:C('#7fe04a')},
 {dust:C('#6e4b40'),bit:MOTE,bits:[C('#ff7a1e'),C('#ffc23a'),C('#ff4a1a')],fall:-2.5,light:C('#ffb04a'),glow:C('#ff5a1e')},
 {dust:C('#8fa6f0'),bit:CHIP,bits:[C('#8ff0ff'),C('#c9a0ff'),C('#ffffff')],fall:9,light:C('#a0f0ff'),glow:C('#6a7aff')},
 {dust:C('#ffffff'),bit:LEAF,bits:[C('#ffb3d1'),C('#ffffff'),C('#ffe08a')],fall:1.6,light:C('#ffffff'),glow:C('#6ac4ff')},
 {dust:C('#a9c4d4'),bit:DROP,bits:[C('#cfe9f6'),C('#ffffff'),C('#9fd0e8')],fall:13,light:C('#dff6ff'),glow:C('#5a9ac8')},
 {dust:C('#c9979a'),bit:PAPER,bits:[C('#ff5f7a'),C('#ffc64a'),C('#5fd0e0')],fall:1.8,light:C('#ffc890'),glow:C('#ff5a9a')}];
const GOLD=C('#ffc42e'),HOT=C('#ff7a1a'),PINK=C('#ff5a8a'),WHITE=C('#fff6dc'),CYAN=C('#7af0ff'),STONE=C('#8a7a6a'),WATER=C('#d8f4ff'),STEEL=C('#ffd27a'),CONF=['#ff5f7a','#ffc64a','#5fe0a0','#5fc0ff','#c58aff'].map(C),RISE=[GOLD,C('#ffb01e'),C('#ff962a'),C('#ff7a4a'),C('#ff6a7a'),C('#ff78b4'),C('#ff9ae0'),C('#ffd0f0')];
export function createFx(ctx,env){const{root,scene,quality:Q}=env,low=Q==='low',amt=(low?.5:Q==='mid'?.8:1)*(ctx.reduced?.6:1);
 const pool=createPool(root,scene,low?340:Q==='mid'?640:900),gems=createGems(root,low),wind=createWind(scene,low?46:Q==='mid'?90:130),motes=createMotes(root,low?70:Q==='mid'?150:240),comet=createComet(scene),trail=createTrail(root),aura=createAura(scene),veil=createVeil(scene),marks=createMarks(ctx),rageWay=createRageWay(root,low),ribbon=createRibbon(root);
 const TC={};for(const k in TRAILS)TC[k]=[C(TRAILS[k].a),C(TRAILS[k].b)];
 let T=0,foot=0,side=1,chain=0,chainAt=-9,drift=0,driftDir=0,bz=0,burst=0,pass=-1,nr=0,flash=0,dg=0,sh=0,mg=0,pop=1,gust=0,spray=0,quiet=0,lastKind='run',flare=0,rg=0,lastDrop=0;
 const B={x:0,y:0,z:0,fx:0,fz:-1,rx:1,rz:0};
 // a particle given from where Ziki is: right, up, ahead
 const at=(k,x,y,s,vx,vy,vs,life,size,fall,drag,c,ex,late,lum)=>pool.put(k,B.x+B.rx*x+B.fx*s,B.y+y,B.z+B.rz*x+B.fz*s,B.rx*vx+B.fx*vs,vy,B.rz*vx+B.fz*vs,life,size,fall,drag,c,ex,late,lum);
 // and one that stays with Ziki
 const by=(k,x,y,z,vx,vy,vz,life,size,fall,drag,c,ex,late,lum)=>pool.put(k+SCENE,x,y,z,vx,vy,vz,life,size,fall,drag,c,ex,late,lum);
 const basis=R=>{const S=R.sec,f=fwd(S.h),r=right(S.h),k=R.d-S.d0;B.x=S.ox+f[0]*k+r[0]*R.x;B.z=S.oz+f[1]*k+r[1]*R.x;B.y=R.h();B.fx=f[0];B.fz=f[1];B.rx=r[0];B.rz=r[1];};
 const L=R=>LOOK[R.sec.world],pick=a=>a[random()*a.length|0],many=n=>{const q=n*amt;return(q|0)+(random()<q%1?1:0);};
 const light=k=>{if(mayFlash())flash=k;};
 const wet=R=>R.sec.kind==='chute',ground=R=>R.sec.kind!=='flight'&&R.sec.kind!=='cart';
 function dust(R,n,x,s,pw,sz){const l=L(R),c=wet(R)?WATER:l.dust;for(let i=many(n);i--;)at(PUFF,x+rr(-.2,.2),.08,s+rr(-.2,.2),rr(-1,1)*pw,rr(.3,1)*pw,rr(-.1,.45)*R.v*.5,rr(.4,.8),sz*rr(.6,1.2),-.6,2.6,c,0,0,rr(.85,1.15));}
 function bits(R,n,x,s,pw){const l=L(R),w=wet(R);for(let i=many(n);i--;)at(w?DROP:l.bit,x+rr(-.25,.25),.08,s+rr(-.3,.2),rr(-1,1)*pw,rr(.6,1.5)*pw,rr(.05,.5)*R.v*.6,rr(.6,1.3),rr(.05,.11)*(w?.8:l.bit===LEAF||l.bit===PAPER?1.25:l.bit===MOTE?.7:.75),w?13:l.fall*1.6,1.1,w?WATER:pick(l.bits));}
 function ring(c,size,life,y=.06,lum=1){by(RING,0,y-(ringY||0),0,0,0,0,life,size,0,1,c,0,0,lum);}let ringY=0;
 function shatter(R,o,n){const S=R.sec,l=L(R);for(let q=0;q<3;q++)if(o.lanes===undefined||o.lanes&bit(q)){const p=place(S,o.d,laneX(q));if(abs(laneX(q)-R.x)>3.2)continue;for(let i=many(n);i--;){const a=rr(-1,1),h=rr(.3,2.6);pool.put(CHIP,p.x+B.rx*a,p.y+h,p.z+B.rz*a,B.rx*a*7+B.fx*rr(4,20),rr(1,9),B.rz*a*7+B.fz*rr(4,20),rr(.6,1.3),rr(.10,.34),17,.5,random()<.35?l.dust:random()<.5?STONE:HOT);}
   for(let i=many(n*.6);i--;)pool.put(STREAK,p.x,p.y+1.2,p.z,B.rx*rr(-9,9)+B.fx*rr(6,24),rr(-2,9),B.rz*rr(-9,9)+B.fz*rr(6,24),rr(.3,.7),rr(.10,.2),6,1.4,random()<.5?GOLD:HOT);for(let i=many(4);i--;)pool.put(PUFF,p.x,p.y+rr(.4,1.8),p.z,B.fx*rr(4,12)+B.rx*rr(-3,3),rr(0,3),B.fz*rr(4,12)+B.rz*rr(-3,3),rr(.5,.9),rr(.6,1.1),-1,2,l.dust);pool.put(FLARE,p.x,p.y+1.2,p.z,B.fx*12,0,B.fz*12,.35,2.6,0,1,GOLD);}}
 const confetti=()=>{for(let i=many(70);i--;){const s=i&1?1:-1;by(PAPER,s*rr(3.4,5.2),rr(1.4,3),rr(-4,-1),-s*rr(1.5,5),rr(4,8.5),rr(-3,1),rr(1.4,2.4),rr(.07,.12),7,1.1,CONF[i%5]);}for(let i=many(26);i--;)by(STREAK,(i&1?1:-1)*3.6,1.6,-3,(i&1?-1:1)*rr(1,6),rr(4,10),rr(-4,0),rr(.5,1),rr(.08,.14),5,1.2,GOLD);};
 return{pool,
  reset(){pool.clear();chain=0;pass=-1;nr=flash=dg=bz=burst=gust=drift=sh=mg=0;pop=1;rg=0;rageWay.reset();},
  update(dt,_,R,V,o={}){T+=dt;basis(R);const S=R.sec,v=o.still?0:R.v*R.dip,kind=S.kind,run=!o.still&&!R.over;ringY=0;const fast=clamp((R.v-12.5)/14),y=R.y;
   pool.tick(dt,y);gems.update(T,R,V?.wave);motes.update(dt,T,S.world,ctx.gfx.camera.position,v,B.fx,B.fz);
   // ---- wind
   bz=damp(bz,R.blaze>0&&!R.over?1:0,R.blaze>0?14:5,dt);gust=max(0,gust-dt*1.4);const ride=kind==='flight'?.35:kind==='cart'||kind==='chute'?.22:0;
   const w=run?clamp(.05+fast*.62+ride+bz*.4+gust*.6):0;wind.update(dt,v*dt,ctx.reduced?w*.4:w,1.1+v*.11+bz*2+gust*2);wind.un.uC.value.lerpColors(WHITE,GOLD,bz*.8);wind.un.uSw.value=damp(wind.un.uSw.value,0,5,dt);
   if(run){
    // ---- feet
    foot+=dt*(4.7+max(0,R.v-13)*.11);if(foot>=1){foot%=1;side=-side;if(!R.air&&R.slide<=0&&ground(R)&&y<.05){const p=.7+fast*.8;dust(R,1.6+fast*1.6,side*.2,-.35,p,.24+.14*fast);bits(R,1+fast*1.4,side*.2,-.3,1.4+fast);}}
    // ---- sliding: a sheet of sparks and dust
    if(R.slide>0&&!R.air&&ground(R)){for(let i=many(3);i--;){const s=random()<.5?-1:1;at(wet(R)?DROP:STREAK,s*.28,.06,.1,s*rr(.5,4),rr(.6,3.6),rr(.1,.6)*R.v,rr(.22,.5),rr(.055,.1),9,1.2,wet(R)?WATER:random()<.4?WHITE:STEEL);}if(random()<amt*.8)dust(R,1,rr(-.3,.3),-.3,1.1,.34);}
    // ---- drifting out of a corner
    if(drift>0){drift-=dt;if(ground(R)){dust(R,2.4,-driftDir*.35,-.2,1.6,.42);bits(R,1.6,-driftDir*.3,-.2,2.2);for(let i=many(1.2);i--;)at(STREAK,-driftDir*.3,.06,0,-driftDir*rr(2,6),rr(.5,2.5),rr(0,.4)*R.v,rr(.2,.4),.075,8,1.3,STEEL);}}
    // ---- the rides
    spray+=dt*60;while(spray>=1){spray-=1;if(kind==='cart'&&y<.1){if(random()<amt*.75){const s=random()<.5?-1:1;at(STREAK,s*.62,.06,-.5,s*rr(.5,3.4),rr(.8,3.6),rr(.1,.5)*R.v,rr(.25,.6),rr(.05,.09),10,1,random()<.3?WHITE:STEEL);}}
     else if(kind==='chute'&&y<.2){for(const s of[-1,1])if(random()<amt*.8)at(random()<.55?DROP:PUFF,s*rr(.35,.7),.1,rr(-.2,.7),s*rr(1.4,3.6),rr(1.6,4.2),rr(.35,.8)*R.v,rr(.35,.7),random()<.5?rr(.06,.12):.3,11,1,WATER);}
     else if(kind==='flight'){for(const s of[-1,1])if(random()<amt*.55)at(MOTE,s*1.15,y+1.15+rr(-.05,.05),-.4,0,rr(-.2,.2),0,rr(.35,.6),rr(.06,.11),0,1,L(R).light);}
     // the blaze throws fire behind it
     if(bz>.3){if(random()<amt*.9)at(MOTE,rr(-.7,.7),y+rr(.1,1.5),rr(-.6,.6),rr(-1.5,1.5),rr(.3,2.4),rr(.15,.6)*R.v,rr(.4,.8),rr(.06,.13),-2,1,random()<.5?HOT:GOLD);if(random()<amt*.6)at(STREAK,rr(-.5,.5),.06,-.2,rr(-5,5),rr(1,4.5),rr(.1,.6)*R.v,rr(.3,.6),rr(.08,.13),9,1,random()<.3?PINK:GOLD);}
     else if(R.magnet>0&&random()<amt*.25){const a=rr(0,6.28);by(FLY,cos(a)*2.2,y+.8+sin(a)*1.6,rr(-1.5,.5),-sin(a)*.8,cos(a)*.8,0,.4,.09,0,1,PINK);}}
    const m=marks.check(R);if(m==='best'){confetti();light(1);}else if(m==='mile'){gust=1;light(.45);}
   }
   // ---- the rage, and what the chosen look leaves behind
   rg=damp(rg,R.rage>0&&!R.over?1:0,3,dt);rageWay.update(dt,run&&(R.rage>0||R.ride>0),R,T);{const u=rageWay.un.uR;u.value=damp(u.value,R.ride>0?1:0,5,dt);}if(run&&R.ride>0){for(let i=many(.8);i--;){const s=random()<.5?-1:1;by(i&1?MOTE:STREAK,s*rr(1.2,5),rr(0,.8),rr(-22,-3),0,rr(1.5,5),rr(6,14),rr(.6,1.2),rr(.09,.18),-1,.4,random()<.6?GOLD:WHITE);}}ribbon.update(R,R.trail,T,run&&bz<.3);
   if(run&&R.rage>0&&random()<amt*.8){const s=random()<.5?-1:1;by(MOTE,s*rr(1.6,5),rr(0,.6),rr(-16,-3),0,rr(1.2,3.4),rr(4,9),rr(.8,1.4),rr(.08,.16),-1,.5,random()<.5?GOLD:PINK);}
   if(run&&TC[R.trail]&&random()<amt*.62){const c=TC[R.trail],q=c[random()<.5?0:1],id=R.trail,k=id==='petal'?LEAF:id==='frost'?CHIP:id==='bolt'?STREAK:MOTE;at(k,rr(-.28,.28),y+rr(.1,.8),-.5,rr(-.9,.9),rr(.2,id==='bolt'?3:1.4),rr(.12,.4)*R.v,rr(.45,.95),k===LEAF?rr(.09,.14):k===CHIP?rr(.04,.08):rr(.07,.13),id==='ember'?-2:id==='petal'?1.2:id==='frost'?3:0,1.2,q);}
   flare=max(0,flare-dt*4);
   // ---- the lights that stay with Ziki
   comet.mesh.visible=bz>.02;if(comet.mesh.visible){burst=damp(burst,0,4,dt);comet.un.uF.value=T;comet.un.uK.value=bz*(R.blaze>0&&R.blaze<1?.65+.35*sin(T*18):1);comet.un.uB.value=burst;comet.mesh.position.set(0,y+(R.slide>0?.35:.72),0);comet.mesh.scale.setScalar(R.slide>0?.82:1.05);}
   trail.update(R,kind==='flight'?0:bz,T);
   sh=damp(sh,R.shield>0?1:0,8,dt);mg=damp(mg,R.magnet>0?min(1,R.magnet*1.2):0,6,dt);if(pop<1)pop=min(1,pop+dt*3.2);const popping=pop<1;aura.mesh.visible=sh>.02||mg>.02||popping;if(aura.mesh.visible){aura.un.uF.value=T;aura.un.uSh.value=popping?1.6:sh;aura.un.uPop.value=popping?pop:0;aura.un.uMg.value=mg;aura.mesh.position.y=y+(R.slide>0?.35:.72);aura.mesh.scale.set(.98,R.slide>0?.7:.98,1.12);}
   // ---- the veil
   nr=max(0,nr-dt*2.6);flash=max(0,flash-dt*2.2);if(pass>=0){pass+=dt/.95;if(pass>1)pass=-1;}dg=damp(dg,!o.still&&!(o.intro>.4)&&(R.chase>0||R.over==='caught')?clamp(R.chase/CALM+.3)*(.8+.2*sin(T*7)):0,5,dt);
   const u=veil.un;veil.mesh.visible=dg>.01||nr>.01||flash>.01||pass>=0||bz>.02;if(veil.mesh.visible){u.uF.value=T%100;u.uDg.value=dg;u.uNr.value.y=nr*nr*(ctx.reduced?.4:1);u.uFl.value=flash*flash*(ctx.reduced?.3:1);u.uPs.value=ctx.reduced&&pass>=0?-1:pass;u.uBz.value=bz;u.uAs.value=ctx.gfx.camera.aspect;}},
  event(e,R,V){V?.event?.(e);basis(R);const k=e.k,l=L(R),g=ground(R),y=R.y;
   if(k==='spark'){chain=T-chainAt<.9?chain+1:0;chainAt=T;const c=e.c,s=c.d-R.d,x=c.x-R.x,col=RISE[min(RISE.length-1,chain/5|0)],dir=x>.2?1:x<-.2?-1:chain&1?1:-1,far=clamp(s/9),life=.26+far*.26,n=low?2:4;
     // it swings out, then falls into Ziki; three smaller ones follow in its track
     for(let i=0;i<n;i++)by(FLY,x+rr(-.02,.02),c.y,-s,dir*rr(.75,.95),rr(.45,.6),0,life,.2-.038*i,0,1,col,0,i*.028);
     by(FLARE,x,c.y,-s,0,0,3,.2,.55,0,1,col);for(let i=many(3);i--;)by(STREAK,x,c.y,-s,rr(-3,3),rr(0,4),rr(0,5),rr(.2,.4),.07,5,1.5,col);
     if(chain&&chain%10===9){by(RING,0,.12,0,0,0,0,.45,1.9,0,1,col,0,0,1.2);for(let i=many(12);i--;){const a=i/12*6.28;by(STREAK,cos(a)*.4,.8+sin(a)*.4,0,cos(a)*5,sin(a)*5,1,.35,.09,0,2,col);}}}
   else if(k==='jump'){if(g){dust(R,5,0,-.2,1.6,.36);bits(R,5,0,-.2,2.4);}by(RING,0,.05,.1,0,0,0,.35,1.1,0,1,wet(R)?WATER:l.dust,0,0,1.1);for(let i=many(5);i--;)at(STREAK,rr(-.4,.4),.15,rr(-.4,.2),0,rr(4,7),R.v*.8,rr(.18,.32),.06,0,1,WHITE);}
   else if(k==='land'){if(wet(R)&&lastDrop){lastDrop=0;gust=1;for(const s of[-1,1])for(let i=many(26);i--;)at(i%3?DROP:PUFF,s*rr(.4,1.6),.1,rr(-.5,1),s*rr(2,7),rr(3,9),rr(.3,.8)*R.v,rr(.6,1.1),i%3?rr(.09,.18):rr(.4,.8),14,.7,WATER);}if(R.sec.kind!=='flight'){dust(R,8,0,0,2.4,.42);bits(R,6,0,0,2.4);for(const q of[0,.07])at(RING,0,.06,.55+q*4,0,0,R.v*.82,.42+q,1.5+q*5,0,2,wet(R)?WATER:l.dust,0,q,1.35);}}
   else if(k==='slide'){if(R.sec.kind!=='flight')dust(R,6,0,.2,1.8,.4);by(SWISH,.0,.55,-.2,0,0,3,.3,1.05,0,1,WHITE,-PI/2,0,.8);}
   else if(k==='shift'){const d=e.dir;by(SWISH,-d*.55,y+.75,.1,-d*1.5,0,3,.3,1.15,0,2,l.light,d>0?0:PI,0,.9);wind.un.uSw.value=d*.5;if(g&&y<.05){dust(R,4,-d*.3,0,1.6,.32);bits(R,3,-d*.3,0,2);}for(let i=many(6);i--;)by(STREAK,-d*rr(.2,.7),y+rr(.2,1.5),rr(-.4,.4),-d*rr(5,10),0,rr(2,6),rr(.14,.26),.05,0,2,WHITE);}
   else if(k==='edge'){dust(R,3,e.dir*.4,0,1.2,.3);for(let i=many(6);i--;)at(STREAK,e.dir*.45,.5,.2,-e.dir*rr(1,4),rr(1,3),R.v*.6,.25,.06,8,1,STEEL);}
   else if(k==='turn'){drift=.42;driftDir=e.dir;gust=1;wind.un.uSw.value=e.dir*1.6;by(SWISH,-e.dir*.8,.9,0,-e.dir*2,0,2,.42,1.9,0,2,WHITE,e.dir>0?0:PI,0,.9);if(e.late)shatter(R,{d:R.d+.5},0);}
   else if(k==='near'){const o=e.o,x=[0,1,2].reduce((a,q)=>o.lanes&bit(q)&&abs(laneX(q)-R.x)<abs(a)?laneX(q)-R.x:a,9);const s=x===9||abs(x)<.4?(random()<.5?-1:1):Math.sign(x);nr=1;u_nr(s);for(let i=many(16);i--;)by(STREAK,s*rr(.7,1.5),y+rr(.1,1.9),rr(-3,0),s*rr(.4,2.4),rr(-.5,1),rr(9,18),rr(.2,.38),rr(.06,.1),0,.6,random()<.6?CYAN:WHITE);by(FLARE,s*.7,y+.95,-.3,s*2,0,6,.28,.8,0,1,CYAN);}
   else if(k==='mult'){by(RING,0,y+.1,0,0,0,0,.6,2.4,0,1,GOLD,0,0,1.2);for(let i=many(14);i--;){const a=i/14*6.28;by(MOTE,cos(a)*.7,y+.2,sin(a)*.5,cos(a)*1.2,rr(3,5),sin(a),rr(.5,.8),.1,1,1.2,GOLD);}}
   else if(k==='slip'){flash=0;/* grey crumbs that fly to the sides and are behind Ziki in a blink: it must never look like a prize, nor hide the next danger */for(let i=many(7);i--;){const s=i&1?1:-1;at(PUFF,s*rr(.5,.9),rr(.05,.4),0,s*rr(2,5),rr(.2,1.2),0,rr(.12,.2),rr(.16,.26),0,2.4,STONE,0,0,.8);}for(let i=many(14);i--;){const s=i&1?1:-1;at(CHIP,s*rr(.3,.7),rr(.2,1.2),.2,s*rr(3,8),rr(1.5,5),rr(0,.3)*R.v,rr(.25,.45),rr(.05,.11),18,.6,random()<.6?STONE:l.dust,0,0,.8);}}
   else if(k==='shield'){pop=0;sh=0;by(FLARE,0,y+.8,-.6,0,0,0,.4,2.2,0,1,CYAN);for(let i=many(26);i--;){const a=rr(0,6.28),b=rr(-1,1);by(CHIP,cos(a)*.9,y+.8+b*.8,sin(a)*.9,cos(a)*6,b*5+2,sin(a)*4+3,rr(.4,.8),rr(.06,.15),10,1,CYAN,0,0,1.5);}}
   else if(k==='item'){const c=e.c.kind==='shield'?CYAN:e.c.kind==='magnet'?PINK:GOLD;by(FLARE,0,y+.9,0,0,0,0,.45,2.4,0,1,c);for(const q of[0,.1])by(RING,0,y+.1,0,0,0,0,.55,2.2+q*8,0,1,c,0,q,1.4);for(let i=many(28);i--;){const a=i/28*6.28;by(i&1?MOTE:STREAK,cos(a)*1.4,y+rr(.1,.6),sin(a),-sin(a)*3,rr(2.5,6),cos(a)*2,rr(.5,.9),rr(.08,.14),0,1.4,random()<.3?WHITE:c);}}
   else if(k==='relic'){const c=e.w===3?GOLD:LOOK[e.w].glow,h=LOOK[e.w].light;light(.3);gust=1;by(FLARE,0,y+.9,-.3,0,0,0,.6,2.6,0,1,h);for(const q of[0,.12,.26])by(RING,0,.06,0,0,0,0,.7,2.4+q*8,0,1,q?c:GOLD,0,q,.9);
     // light runs up round Ziki in two threads
     for(let i=many(56);i--;){const a=i*.42,u=i/56;by(i%3?MOTE:STREAK,cos(a)*1.25,y+.1+u*.5,sin(a)*.9,-sin(a)*3.4,3.2+u*3.5,cos(a)*2.2,rr(.7,1.3),rr(.1,.17),0,1.1,i&1?c:GOLD,0,u*.5,1.2);}
     for(let i=many(20);i--;){const a=rr(0,6.28);by(STREAK,0,y+1,-.5,cos(a)*rr(5,11),sin(a)*rr(5,11),rr(-3,2),rr(.4,.8),rr(.1,.18),0,1.8,random()<.4?WHITE:h);}}
   else if(k==='ring'){const n=min(6,e.n);by(FLARE,0,y+.9,-.8,0,0,2,.4,1.7+n*.15,0,1,GOLD);for(let i=many(18+n*3);i--;){const a=rr(0,6.28),s=rr(2.5,5+n);by(i&1?STREAK:MOTE,cos(a)*1.05,y+.9+sin(a)*1.05,-.6,cos(a)*s,sin(a)*s,rr(2,8),rr(.35,.7),rr(.08,.14),0,1.6,RISE[min(7,n)]);}gust=max(gust,.35+n*.08);}
   else if(k==='level'){const d=e.up?-1:1;for(const s of[-1,1])for(let i=many(6);i--;)by(STREAK,s*rr(.6,2.2),y+.6+d*rr(0,.6),rr(-.6,.8),s*rr(0,1),d*rr(4,8),rr(3,8),rr(.2,.4),.075,0,1.5,WHITE);}
   else if(k==='drop'){gust=1;lastDrop=1;for(let i=many(34);i--;)at(i&1?DROP:PUFF,rr(-2.6,2.6),.1,rr(-.6,.8),rr(-2.5,2.5),rr(2,8),rr(.35,1)*R.v,rr(.6,1.1),i&1?rr(.08,.16):rr(.3,.6),10,.8,WATER);}
   else if(k==='rage'){light(.6);gust=1;for(const q of[0,.1,.2])at(RING,0,.07,1,0,0,R.v,.8+q,4+q*14,0,1,q?PINK:GOLD,0,q,1.1);for(let i=many(40);i--;){const a=rr(0,6.28),s=rr(4,12);by(STREAK,cos(a)*.6,y+.8+sin(a)*.6,-.4,cos(a)*s,sin(a)*s,rr(-3,6),rr(.4,.8),rr(.1,.18),0,2,random()<.5?GOLD:PINK);}}
   else if(k==='full'){by(RING,0,y+.1,0,0,0,0,.7,2.6,0,1,HOT,0,0,1.3);}
   else if(k==='blaze'){burst=1.6;light(.7);gust=1;for(let i=0;i<3;i++)at(RING,0,.07,1+i,0,0,R.v,.6+i*.14,3+i*1.6,0,1,i?HOT:GOLD,0,i*.07,1.5);for(let i=many(44);i--;){const a=rr(0,6.28),s=rr(5,13);by(STREAK,cos(a)*.6,y+.8+sin(a)*.6,-.4,cos(a)*s,sin(a)*s,rr(-4,8),rr(.35,.7),rr(.12,.2),0,2.2,random()<.2?WHITE:random()<.6?HOT:PINK);}by(FLARE,0,y+.8,-1.4,0,0,0,.3,2.6,0,1,HOT,0,0,.6);}
   else if(k==='smash'){light(e.ride?.34:.5);if(e.o)shatter(R,e.o,14);by(FLARE,0,y+.9,-1.2,0,0,0,.35,3.2,0,1,HOT);}
   else if(k==='flip'){gust=max(gust,.7);light(.22);}
   else if(k==='perfect'){light(.2);gust=1;const c=[CYAN,GOLD,PINK];for(let q=0;q<3;q++)by(RING,0,y+.1,0,0,0,0,.42+q*.08,2+q*7,0,1,c[q],0,q*.045,.6);for(let i=many(22);i--;){const a=i/30*6.28;by(STREAK,cos(a)*.5,y+.9+sin(a)*.5,-.4,cos(a)*rr(7,13),sin(a)*rr(7,13),rr(-2,4),rr(.25,.5),rr(.1,.17),0,2,c[i%3]);}}
   else if(k==='mount'){light(.6);gust=1;for(const q of[0,.08,.18])at(RING,0,.07,1,0,0,R.v,.7+q,4+q*30,0,1,q?GOLD:WHITE,0,q,1.3);for(let i=many(50);i--;){const a=i*2.4,s=rr(5,12);by(i&1?STREAK:MOTE,cos(a)*.8,y+rr(.2,1.2),sin(a)*.8,cos(a)*s,rr(2,9),sin(a)*s,rr(.5,1.1),rr(.1,.2),4,1.4,random()<.7?GOLD:WHITE);}}
   else if(k==='stomp'){gust=1;for(let i=many(16);i--;){const s=i&1?1:-1;by(STREAK,s*rr(1.4,4),rr(0,.6),rr(-3,2),s*rr(0,1.5),rr(7,13),rr(3,8),rr(.25,.45),rr(.08,.13),0,1,random()<.4?WHITE:GOLD);}}
   // the stomp lands: rings that run out over the ground, a crown of dust, and stones that jump
   else if(k==='slam'){gust=1;for(let q=0;q<4;q++)by(RING,0,.12,-2.6,0,0,-1.5,.5+q*.12,5.5+q*4.5,0,1,q===1?WHITE:q===3?PINK:CYAN,0,q*.055,1.5-q*.2);
    for(let i=many(44);i--;){const a=i*2.4,s=rr(7,15),c=cos(a),n=sin(a);by(PUFF,c*1.6,.2,-2.6+n*1.4,c*s,rr(.4,2.6),n*s*.8+R.v*.35,rr(.45,.85),rr(.5,1),-1,2.6,l.dust);}
    for(let i=many(46);i--;){const a=rr(0,6.28),s=rr(5,16);by(i&1?STREAK:CHIP,cos(a)*1.4,.2,-2.6+sin(a),cos(a)*s,rr(5,14),sin(a)*s+4,rr(.45,.95),i&1?rr(.1,.18):rr(.08,.2),16,.8,i&1?random()<.3?WHITE:GOLD:STONE);}}
   else if(k==='unmount'){gust=.6;dust(R,10,0,0,2.4,.44);for(const q of[0,.07])at(RING,0,.06,.5,0,0,R.v*.8,.45+q,2+q*20,0,2,GOLD,0,q,1.1);}
   else if(k==='hop'||k==='rescue'){by(RING,0,.05,0,0,0,0,.5,1.8,0,1,CYAN,0,0,1.3);for(let i=many(16);i--;)by(MOTE,rr(-.7,.7),rr(-.6,.2),rr(-.6,.6),0,rr(2,5),2,rr(.4,.8),.1,0,1,CYAN);}
   else if(k==='world'){pass=0;gust=1;veil.un.uA.value.copy(GOLD);veil.un.uB.value.copy(LOOK[e.w].glow).lerp(LOOK[e.w].light,.35);}
   else if(k==='enter'&&e.kind!=='run'&&e.kind!=='gate'){gust=1;}
   else if(k==='over'){for(let i=many(18);i--;)at(PUFF,rr(-.8,.8),rr(.1,1),.3,rr(-3,3),rr(.5,3),rr(0,4),rr(.6,1.2),rr(.6,1.1),-1,2,l.dust);}
   function u_nr(s){veil.un.uNr.value.x=s;}},
  dispose(){for(const p of[pool,gems,wind,motes,comet,trail,aura,veil,rageWay,ribbon])p.dispose();}};}
