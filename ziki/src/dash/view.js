// The picture of the temple run. Ziki stands still in the middle of the scene and always faces the sun (-z); the way (root) slides and turns under it.
// Worlds, dangers, beasts and effects are made elsewhere and plug in here. See docs/DASH.md for what each part may rely on.
import {SWAP} from './themes/then.js';
import * as THREE from 'three';
import {U,SHIFT} from '../gfx/shade.js';
import {castOf} from '../gfx/gfx.js';
import {createZiki} from '../actors/ziki.js';
import {COLOURS} from '../core/colours.js';
import {clamp,lerp,damp,smooth,rng} from '../core/util.js';
import {WORLDS,CELL,HALF,LANE,laneX,fwd,right,heightAt,bit,ASK} from './path.js';
import {createWorldKit} from './worlds.js';
import {createProps} from './props.js';
import {createBeasts} from './beasts.js';
import {createFx} from './fx.js';
import {createWave} from './fx/wave.js';
import {Pool,createEye} from './cull.js';
const {sin,cos,abs,max,min,PI,random}=Math,V3=THREE.Vector3;
export function createView(ctx,run,{hue='green'}={}){const gfx=ctx.gfx,{scene,camera}=gfx,q=gfx.quality,low=q==='low',root=new THREE.Group(),own=[];scene.add(root);SHIFT.on=true;const wave=createWave(ctx,{scene,quality:q});let shown=3,again=false;
 const W=createWorldKit(ctx,{root,scene,quality:q}),props=createProps(ctx,{root,scene,quality:q}),fx=createFx(ctx,{root,scene,quality:q}),beasts=createBeasts(ctx,{root,scene,quality:q});
 const pools=new Map(),built=new Map(),eye=createEye(camera);const tmp=new THREE.Matrix4(),pos=new V3(),quat=new THREE.Quaternion(),eul=new THREE.Euler(0,0,0,'YXZ'),scl=new V3(),col=new THREE.Color();
 const defs=n=>W.prefab(n)||props.prefab(n);
 const pool=n=>{let p=pools.get(n);if(!p){const d=defs(n);if(!d)throw Error('no prefab '+n);p=new Pool(root,typeof d.geo==='function'?d.geo():d.geo,d.mat,{...d,lo:low?null:d.geo.lo,end:low?48:d.end||(q==='mid'&&/\.kerb/.test(n)?56:0)});if(p.phase)p.show(!!(shown&p.phase));pools.set(n,p);}return p;};
 // put a thing on a section: x to the right of the middle, y above the way (or above the section's own level with o.flat), s metres from the section's start
 function puts(S,list){const f=fwd(S.h),r=right(S.h),yaw=-S.h*PI/2;return(name,x,y,s,o={})=>{const p=pool(name);p.live++;const i=p.free.length?p.free.pop():p.used++;while(i>=p.cap)p.grow();const k=s,base=o.flat?S.y0:heightAt(S,S.d0+s);pos.set(S.ox+f[0]*k+r[0]*x,base+y,S.oz+f[1]*k+r[1]*x);const e=o.pitch?Math.atan2(heightAt(S,S.d0+s+.8)-heightAt(S,S.d0+s-.8),1.6):0;eul.set((o.rx||0)+e,yaw+(o.ry||0),o.rz||0);quat.setFromEuler(eul);const z=o.s??1;scl.set(o.sx??z,o.sy??z,o.sz??z);tmp.compose(pos,quat,scl);p.set(i,tmp,o.c?col.set(o.c):null);const it={name,i};list.push(it);return it;};}
 function build(S){const list=[],put=puts(S,list),r=rng(S.seed);W.dress(S,put,r,run);const live=[];for(const o of S.obs){const h=props.build(o,S,put,W.theme(S.world),r);if(h)live.push(h);}built.set(S,{list,live});}
 function drop(S){const b=built.get(S);if(!b)return;for(const{name,i}of b.list)pools.get(name).clear(i);for(const h of b.live)h.dispose?.();built.delete(S);}
 // ---- work ahead of need, a little in every frame: the shapes of a world, their simpler copies for far away, and the shaders of all that is new
 const jobs=[],ready=new Set(),warmed=new WeakSet(),done=new WeakMap(),cold=[];let since=0,born=0,waiting=true;
 const prep=w=>{if(ready.has(w))return;if(!W.step(w)){jobs.push(()=>prep(w));return;}ready.add(w);const t=W.theme(w),id=WORLDS[w],l=Object.keys(t.prefabs);for(const n of['tile','tileB','tileM','tileG'])if(t.prefabs[n])for(const e of['^1','^2'])l.push(n+e);for(const[n,o]of Object.entries(SWAP[w]))if(t.prefabs[n]){l.push(n+'~1');if(o!==1&&!t.prefabs[o[0]].phase)l.push(o[0]+'~2');}/* what stands in one time only */for(const n of l)jobs.push(()=>{pool(id+'.'+n);});for(const n of l)jobs.push(()=>{pool(id+'.'+n).simple();});};
 const ridesUp=()=>{if(props.warm())jobs.unshift(ridesUp);};jobs.push(ridesUp);
 const early=busy=>{if(--since<0){since=20;scene.traverse(o=>{if((o.isMesh||o.isPoints)&&o.material&&!warmed.has(o)){warmed.add(o);if(o.isMesh&&!o.customDepthMaterial)o.customDepthMaterial=castOf(o);
   // one program for each material and kind of thing; the rest only has to bring its points to the card
   const k=o.isInstancedMesh?o.instanceColor?4:2:1,d=done.get(o.material)|0;if(d&k)gfx.touch(o);else{done.set(o.material,d|k);cold.push(o);}}});}
  if(jobs.length||T-born<1)gfx.busy();
  if(busy)return;const t=performance.now();do{const j=jobs.shift();if(j)j();if(j===ridesUp)break;}while(jobs.length&&performance.now()-t<1.5);if(cold.length&&(waiting||since&1)&&performance.now()-t<1.5){const o=cold.shift();gfx.warm([o]);gfx.touch(o);}};
 // Ziki
 const Z=createZiki(ctx,{style:'wild'});Z.setSkin(COLOURS[hue],0);Z.rim?.(.011,'#'+new THREE.Color(COLOURS[hue]).multiplyScalar(.16).getHexString());scene.add(Z.root);
 // a line of light along Ziki's upper edge, in a colour that no world uses for its air, so that the runner stands out everywhere
 const EDGE=['#fff2b0','#8fe6ff','#ffe9a8','#fff8e0','#ffd890','#a0f4ff'].map(h=>new THREE.Color(h)),edge={uEdge:{value:new THREE.Color()},uEdgeK:{value:.9},uKin:{value:new THREE.Color('#3fae58')},uKinK:{value:0},uFlare:{value:2},uFlC:{value:new THREE.Color('#fff')}};
 // a chameleon after all: scale by scale the back takes something of the colour of the place, and at every flip a band of light runs from nose to tail
 const KIN=[['#8ad03a','#ff5a86'],['#ff7a3a','#4ab8ff'],['#a070ff','#ffb060'],['#58c8ff','#a088ff'],['#38b8c0','#ffa05a'],['#d060ff','#ffc83a']].map(p=>p.map(h=>new THREE.Color(h)));
 {const m=Z.material,f0=m.onBeforeCompile,k0=m.customProgramCacheKey;m.customProgramCacheKey=()=>k0()+'-run';m.onBeforeCompile=(sh,g)=>{f0(sh,g);Object.assign(sh.uniforms,edge);sh.fragmentShader='uniform vec3 uEdge,uKin,uFlC;uniform float uEdgeK,uKinK,uFlare;\n'+sh.fragmentShader.replace('float roughnessFactor=zRough;',`float roughnessFactor=zRough;if(vM.x<.5){vec3 zr=normalize(vRN);vec4 f1=mix(texture2D(uScale,vRest.xz*9.),texture2D(uScale,vRest.xy*9.),smoothstep(.35,.75,abs(zr.z)));float ff=1.-smoothstep(.004,.013,max(length(dFdx(vRest)),length(dFdy(vRest))));float bk=smoothstep(-.25,.5,zr.y),keep=1.-zMouth;
 diffuseColor.rgb*=mix(1.,.74+.42*f1.b,ff*.8*keep);roughnessFactor=mix(roughnessFactor,.34+.3*(1.-f1.b),ff*.7*keep);diffuseColor.rgb*=1.+.30*smoothstep(-.15,-.75,zr.y)*keep;
 float ps=.5+.28*sin(vRest.x*13.+sin(vRest.y*17.+vRest.z*9.)*1.4)+.22*sin(vRest.x*31.-vRest.y*23.),tk=smoothstep(f1.a*.5+.22,f1.a*.5+.42,ps*(.45+.75*bk))*uKinK*keep;float lm=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(diffuseColor.rgb,uKin*(lm*2.4+.05),tk*.62);
 float fq=vA.x-uFlare*1.5+.2+(f1.a-.5)*.10,fa=exp(-fq*fq*70.)*keep;diffuseColor.rgb=mix(diffuseColor.rgb,uFlC,fa*.8);totalEmissiveRadiance+=uFlC*fa*.9+uFlC*exp(-max(-fq,0.)*7.)*step(fq,0.)*.0;}else if(vM.x<2.5)totalEmissiveRadiance+=diffuseColor.rgb*zEye*(.10+.35*exp(-uFlare*uFlare*9.));`).replace('vec3 outgoingLight = totalDiffuse','{float e=1.-saturate(dot(normal,geometryViewDir));e=smoothstep(.42,.86,e)*saturate(normal.y*.75+.42);totalDiffuse+=uEdge*e*uEdgeK*(1.-zEye);}\n vec3 outgoingLight = totalDiffuse');};}
 // the body: a spring for squash and stretch, and which leap it is this time
 const B={s:0,v:0,leap:'bound',n:0,flip:0,spin:0,from:1,air:false,hot:-9,scr:0,back:0,aim:new V3(),st:{vx:0,vy:0,ground:true,aim:null}},SIZE=1.52;
 const cam={wx:0,x:0,y:3,z:6,fov:64,roll:0,rs:0,rv:0,pit:0,pv:0,call:0,kick:0,lag:0,first:true,py:0,look:1,dip:0,dv:0,duck:0,air:false,fallV:0};camera.near=.1;camera.far=420;
 let yaw=run.sec.h*PI/2,yawTo=yaw,T=0,worldNow=-1,lean=0,face=0;
 // ---- Ziki: leans, looks where it goes, squeezes and stretches, and leaps in another way each time
 const LEAPS=['bound','tuck','star'];
 function figure(dt,o,ride,swing,slope,want,sp){const R=run,S=R.sec,over=o.over,flying=R.air&&!over&&!R.rescue,z=Z.root;
  if(flying&&!B.air){B.from=max(R.vy,1);B.n++;B.leap=LEAPS[B.n%3];const wild=!ctx.reduced&&!ride&&(T-B.hot<2.2||R.mult>=4&&random()<.3);B.flip=wild&&B.n%2===0?1:0;B.spin=wild&&!B.flip?(random()<.5?-1:1):0;}
  B.air=flying;const p=flying?clamp((B.from-R.vy)/(2*B.from)):0,f=smooth(p*1.08-.02);if(!flying)B.flip=B.spin=0;
  {const h=min(dt,.034);B.v+=(-B.s*230-B.v*13)*h;B.s=clamp(B.s+B.v*h,-.34,.42);}const s=1+B.s*(ctx.reduced?.4:1),w=SIZE/Math.sqrt(s);z.scale.set(w,SIZE*s,w);
  z.position.set(0,R.y+(ride?.y||0),0);z.rotation.set(0,PI/2-swing+face-cam.call*.35,0,'YXZ');z.rotateX(lean*(ride?1.2:1)+cam.call*.22);z.rotateZ(slope*.8+(flying&&!ride?clamp(R.vy*.03,-.3,.28)*(B.flip?.2:1):0));
  // a flip turns about the belly, not about the feet
  if(B.flip||B.spin){const c=.42*SIZE;z.translateY(c);if(B.flip)z.rotateZ(-f*PI*2);else z.rotateX(B.spin*f*PI*2);z.translateY(-c);}
  B.scr=max(0,B.scr-dt);const st=B.st;if(o.still){st.vx=0;st.vy=0;st.ground=true;st.aim=null;Z.update(dt,st);return;}
  // the head goes first: into the new lane, into the corner, and now and then back over the shoulder when something is behind
  B.back+=dt;const hunted=(R.chase>0||R.hunt>0)&&!R.air&&R.slide<=0&&!R.call&&abs(want)<.2&&B.back%2.6<.42,side=want*1.5+swing*-9+cam.call*9;st.aim=over?null:hunted?B.aim.set((B.back/2.6|0)%2?-4:4,1.6,1.2):abs(side)>.5?B.aim.set(clamp(side,-7,7),.9+R.y,-5.5):null;
  Z.pose(over?(beasts.pose||(o.caught?'sad':'fall')):beasts.guardian.sit||(R.grab>0?'swing':ride?.pose||(R.slide>0?'skid':R.air?(p<.72?B.leap:'dive'):B.scr>0?'scramble':'run')));st.vx=sp*.62;st.vy=R.vy;st.ground=!R.air;Z.update(dt,st);
  {const c=KIN[S.world]||KIN[0];edge.uKin.value.lerp(c[R.then?1:0],1-Math.exp(-4*dt));edge.uKinK.value=damp(edge.uKinK.value,.85,1.5,dt);edge.uFlare.value=min(2,edge.uFlare.value+dt*1.7);st.sway=ctx.reduced?0:clamp(want*.9+swing*-1.6+cam.call*1.1,-2,2);}
  edge.uEdge.value.lerp(EDGE[S.world]||EDGE[0],1-Math.exp(-3*dt));edge.uEdgeK.value=damp(edge.uEdgeK.value,R.ride>0?1.7:S.world===3?.55:.95,5,dt);}
 const V={pools,eye,Z,cam,root,fx,beasts,props,worlds:W,wave,run,kick(a){cam.kick=max(cam.kick,a);},
  // every move is felt: the picture is knocked a little and swings back
  event(e){const k=e.k,d=e.dir||0;if(k==='flip'){edge.uFlare.value=0;edge.uFlC.value.copy(KIN[run.sec.world][e.then?1:0]).lerp(EDGE[1],.25).multiplyScalar(1.5);Z.blink();wave.flip(e.then,fx.pool);cam.kick=max(cam.kick,.8);cam.pv+=.5;B.v+=3;}else if(k==='perfect'){wave.perfect(fx.pool);cam.kick=1;B.v+=4;B.hot=T;}else if(k==='jump'){B.v+=5.2;cam.pv+=.5;cam.kick=max(cam.kick,.25);}else if(k==='land'){B.v-=6.4;}else if(k==='slide'){B.v-=4.2;cam.pv-=.45;cam.kick=max(cam.kick,.35);}else if(k==='shift'){B.v-=2;cam.rv-=d*1.15;}
   else if(k==='level'){cam.pv+=e.up?.9:-.8;B.v+=e.up?3:-3;cam.kick=max(cam.kick,.4);}else if(k==='ring'){cam.kick=max(cam.kick,.45);B.v+=2.5;}else if(k==='drop'){cam.kick=1;B.v+=4;B.hot=T;}else if(k==='grab'){cam.kick=1;B.v+=4;}else if(k==='near')B.hot=T;else if(k==='slip'){B.scr=.75;B.v-=5;cam.rv+=(random()<.5?-1:1)*2.2;}else if(k==='turn'){cam.rv-=d*1.3;cam.call=0;}else if(k==='rage'||k==='relic'||k==='blaze'){cam.kick=1;B.hot=T;}},
  // seconds since the last frame; o: {intro 0..1, over, dead}
  update(dt,o={}){T+=dt;const R=run,S=R.sec,L=R.P.list;
   for(const s of built.keys())if(!L.includes(s))drop(s);let busy=false;for(const s of L)if(!built.has(s)&&s.d0<R.d+(low?150:230)){build(s);busy=true;break;} // one section a frame: no hiccups
   // the front rolls; who only exists in one time is drawn while that time can be seen
   /* the promise: right after the start the festival runs once over the court and the guardian, and goes out again */V.promise=o.intro>0&&!R.then&&R.t>.22&&R.t<.80&&!ctx.reduced&&!V.dark;if(R.then!==undefined&&(R.then||V.promise?1:0)!==wave.then)wave.flip(R.then||V.promise,fx.pool);wave.update(R);{const b=wave.busy?3:wave.then?2:1;if(b!==shown){shown=b;eye.cut=b&2?(low?.4:q==='mid'?.78:1):1;eye.near=b&2?(q==='mid'?.2:.18):q==='high'?.72:1;again=true;for(const p of pools.values())if(p.phase)p.show(!!(b&p.phase));W.show(b);}}
   if(S.world!==worldNow){W.enter(S.world,worldNow<0?0:1.2);worldNow=S.world;prep(worldNow);}
   W.rage(R.rage>0&&!R.over);
   // both worlds behind a fork are made on the way to it, one a frame, so that the gate does not stutter
   for(const s of L)if(s.turn===2&&!s.took&&s.d0<R.d+150&&T-(s.warm??-9)>.4&&(s.warmN|0)<2){s.warm=T;prep(s.ways[s.warmN|0]);s.warmN=(s.warmN|0)+1;busy=true;break;}
   waiting=!!o.wait;if(o.wait)born=T;early(busy);
   // the heading: counted on, so that it always turns the short way
   {const h=S.h*PI/2;let e=h-yawTo;e=Math.atan2(sin(e),cos(e));yawTo+=e;}const before=yaw;yaw=damp(yaw,yawTo,cam.first?1e4:8.5,dt);const swing=yawTo-yaw;
   const f=fwd(S.h),r=right(S.h),k=R.d-S.d0,hy=R.h(),px=S.ox+f[0]*k+r[0]*R.x,pz=S.oz+f[1]*k+r[1]*R.x,c=cos(yaw),n=sin(yaw);
   root.rotation.y=yaw;root.position.set(-(px*c+pz*n),-hy,-(-px*n+pz*c));U.uWay.value.set(c,n,px,pz);U.uWayY.value=-hy; // stone keeps its grain while the way slides
   const sp=R.v*R.dip,want=laneX(R.lane)-R.x;lean=damp(lean,clamp(want*.22,-.4,.4),12,dt);face=damp(face,clamp(-want*.32,-.6,.6)-swing*.0,14,dt);
   const slope=Math.atan2(heightAt(S,min(R.d+1.2,S.d0+S.len))-hy,1.2),kind=S.kind;
   const ride=props.ride(kind,{T,dt,R,lean,view:V}); // what Ziki sits on or hangs from: gives back {y, pose, tilt} or nothing
   figure(dt,o,ride,swing,slope,want,sp);
   W.update(dt,T,R,V);props.update(dt,T,R,V,built);beasts.update(dt,T,R,V,o);fx.update(dt,T,R,V,o);
   // ---- camera: low and close, lower and nearer and wider with speed, leaning into every move, and always a little late.
   // It keeps behind Ziki; whatever stands between the two melts away (U.uNear), so that Ziki is never hidden and nothing fills the picture
   let beam=false,tall=false;for(const s of L){if(s.d0>R.d||s.d0+s.len<R.d-8||s!==S&&s.turn)continue;for(const o of s.obs){const e=o.d-R.d;if(e<-5||e>R.v*.3+1)continue;const a=ASK[o.kind];if(a==='slide'){if(e>-1.5&&e<R.v*.2&&(o.lanes===7||o.lanes&bit(R.lane)))beam=true;}else if(a==='dodge')tall=true;}}
   const calm=ctx.reduced||o.still,fast=clamp((R.v*(.4+.6*R.dip)-12.5)/15),hot=R.blaze>0||R.rage>0||R.grab>0,port=camera.aspect<1,ahead=heightAt(S,min(R.d+9,S.d0+S.len))-hy,back=hy-heightAt(S,max(R.d-5,S.d0)),toEnd=S.d0+S.len-R.d;
   U.uNear.value.z=o.over||o.intro>.05?max(0,U.uNear.value.z-dt*6):1;
   const low_=(R.slide>0||beam)&&!(ride&&!beam),fly=kind==='flight',D=(port?6:4.95)-fast*(port?1.5:1.55)+(fly?1.8:0)+(ride&&!fly?.5:0),Hh=(port?3.1:2.5)-fast*(port?.6:.6)+(fly?.9:0)+(ride&&!fly?.35:0);cam.duck=damp(cam.duck,low_?1:0,low_?15:7,dt);
   // the knees: a landing pushes the camera down, and it springs back
   const h=min(dt,.034);if(cam.air&&!R.air)cam.dv-=clamp(-cam.fallV*.19,.7,3.1);cam.air=R.air;cam.fallV=R.vy;cam.dv+=(-cam.dip*210-cam.dv*17)*h;cam.dip+=cam.dv*h;cam.rv+=(-cam.rs*130-cam.rv*13)*h;cam.rs+=cam.rv*h;cam.pv+=(-cam.pit*150-cam.pv*15)*h;cam.pit+=cam.pv*h;
   cam.wx=damp(cam.wx,R.x*(tall?.97:port?.78:.7),cam.first?1e4:tall?15:9,dt);cam.lag=cam.wx-R.x;cam.kick=damp(cam.kick,0,3.4,dt);
   // a corner that is called is felt before it comes
   cam.call=damp(cam.call,R.call&&S.turn&&!o.over?R.call*smooth(1-(toEnd-1)/(R.v*.62)):0,9,dt);
   cam.y=damp(cam.y,Hh-clamp(back,-3,3)*.8+R.y*.38+(R.big||0),cam.first?1e4:8,dt);cam.py=damp(cam.py,clamp(ahead,-5,5),cam.first?1e4:6,dt);cam.roll=damp(cam.roll,-lean*(ride?.42:.3)+clamp(swing,-1.2,1.2)*.3-cam.call*.1,10,dt);
   const rush=calm?0:fast*fast*.012+(hot?.016:0)+cam.kick*.014,ph=R.d*.92,stp=calm||R.air||ride||R.slide>0?0:.028+fast*.05,bob=-abs(sin(ph))*stp+sin(T*83)*rush,sway=sin(ph)*stp*.8+sin(T*71+1)*rush,q1=calm?0:1,dk=cam.duck*(port?.45:1);
   camera.position.set(cam.lag+swing*1.6+sway+cam.call*.35,cam.y+bob+cam.dip*q1-dk*(Hh-1.12),D-cam.kick*.7-dk*.35);{const a=(cam.roll+cam.rs*.5)*q1+sin(ph)*stp*.09;camera.up.set(sin(a),cos(a),0);}
   camera.lookAt(cam.lag*.5-swing*3.2+cam.call*1.5,1.12+R.y*.32+cam.py*.55-dk*.1+(cam.dip*.4+cam.pit*1.6)*q1,-8);
   const fov=(port?74:66)+(ctx.reduced?0:min(fast*(port?15:21)+cam.kick*(port?7:10)+cam.duck*4+(ride?4:0)+(hot?7:0),port?24:33));cam.fov=cam.first?fov:damp(cam.fov,fov,7,dt);if(abs(camera.fov-cam.fov)>.02||camera.far!==420){camera.far=420;camera.fov=cam.fov;camera.updateProjectionMatrix();}
   beasts.camera?.(camera,dt,T,R,V,o); // the opening and the end are seen from the front
   // on the guardian's back the eye rises before a gate, so that its two ways are seen over the great head
   cam.gate=damp(cam.gate||0,R.ride>0&&S.turn===2&&!o.over&&toEnd<max(R.v,8)*2.4?1:0,3.2,dt);if(cam.gate>.004){camera.position.y+=cam.gate*2.2;camera.rotateX(-cam.gate*.12);}
   // the way winds: far away it bends, slowly left and right, up and down
   U.uBend.value.set(sin(R.d*.0061)*.0011+sin(R.d*.0023+1)*.0007,-.00052+sin(R.d*.0047+2)*.00042).multiplyScalar(ctx.reduced?.4:1);
   // what is seen from here
   V.look(cam.first||again);again=false;
   cam.first=false;gfx.setFocus(Z.root.position);},
  look(force){const all=eye.look(root,force);if(all)W.look(eye);for(const p of pools.values())if(all||p.dirty)p.look(eye);},
  // where a point of the way lies in the scene
  at(S,s,x=0,y=0,out=new V3()){const f=fwd(S.h),r=right(S.h);out.set(S.ox+f[0]*s+r[0]*x,heightAt(S,S.d0+s)+y,S.oz+f[1]*s+r[1]*x);return out.applyMatrix4(root.matrixWorld);},
  dispose(){U.uBend.value.set(0,0);U.uWay.value.set(1,0,0,0);U.uWayY.value=0;U.uNear.value.z=0;for(const s of[...built.keys()])drop(s);for(const p of pools.values())p.dispose();SHIFT.on=false;wave.dispose();W.dispose();props.dispose();beasts.dispose();fx.dispose();Z.dispose();scene.remove(root,Z.root);camera.up.set(0,1,0);camera.far=240;camera.fov=42;camera.updateProjectionMatrix();gfx.setGrey(0,.2);}};
 const first=()=>{for(const s of run.P.list)if(s.d0<170)build(s);};
 // a new run on the same stage: nothing has to be made again
 V.reset=n=>{for(const s of[...built.keys()])drop(s);run=V.run=n;wave.reset(n.then);yaw=yawTo=n.sec.h*PI/2;worldNow=-1;cam.first=true;cam.kick=cam.dip=cam.dv=cam.duck=0;cam.air=false;cam.rs=cam.rv=cam.pit=cam.pv=cam.call=0;lean=face=0;B.s=B.v=B.flip=B.spin=B.scr=0;B.air=false;fx.reset?.();beasts.reset?.();first();};
 // build the first stretch before the first picture
 first();return V;}
