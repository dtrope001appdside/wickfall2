// The director. Every 8 to 14 seconds something happens that is worth a shout: always beside, above or beyond the way.
// What comes, and when, hangs on the run's seed, so no two runs show the same.
import * as THREE from 'three';
import {createBeams,palette} from './kit.js';
import {drake,tailDrake,whale,rays,flock} from './sky.js';
import {herd,giant,collapse,boulder,serpent} from './ground.js';
import {meteors,fireworks,lanterns,thunder,fleet} from './lights.js';
import {U} from '../../gfx/shade.js';
import {mayFlash} from '../fx/calm.js';
import {heightAt,fwd,right} from '../path.js';
import {clamp,damp,rng} from '../../core/util.js';
const {sin,cos,atan2}=Math,V3=THREE.Vector3;
const ALL={tail:tailDrake,drake,whale,rays,flock,herd,giant,collapse,boulder,serpent,meteors,fireworks,lanterns,thunder,fleet};
// worlds: 0 jungle, 1 forge, 2 crystal, 3 sky, 4 storm, 5 city
const POOL=[['drake','flock','herd','boulder','collapse','serpent'],['serpent','meteors','drake','boulder','giant','collapse'],['rays','herd','serpent','meteors','whale'],['whale','drake','flock','rays','collapse','fireworks'],['thunder','serpent','drake','whale','rays'],['fireworks','lanterns','herd','drake','collapse','flock']];
// THEN, on the night of the great festival
const GLAD=[['fireworks','drake','fleet','giant','lanterns'],['fleet','fireworks','giant','drake'],['rays','fireworks','whale','lanterns'],['fleet','whale','fireworks','drake'],['whale','fleet','fireworks','rays'],['fireworks','fleet','lanterns','drake','flock']],ONLY={fireworks:2,lanterns:2,fleet:2,meteors:1,thunder:1,collapse:1};
// what the beasts wear THEN: pearl, gold and one strong colour for each world; the giant is ivory with blue eyes
const WEAR=[['#22b4b8','#ffe6a0','#f03a7a','#fff0b8'],['#2f62e8','#eaf4ff','#ffb02a','#a8ecff'],['#ff62b4','#fff0fa','#ffd050','#ffe6f6'],['#ff8a5a','#fff2d8','#ffc430','#fff4c8'],['#ff7a48','#fff0da','#14b0a6','#ffeab0'],['#e0265a','#ffe07a','#2a66f0','#fff2ac']],STONE=['#dfe4f4','#ffd27a','#19b0a4','#8fe2ff'],WEARS={drake:1.4,tail:1.5,whale:1.4,rays:1.5,serpent:1.5,herd:1.25,giant:1.5};
// those that come along with Ziki catch up after a corner; the others stay where they are in the world. How fast they catch up:
const KEEP={drake:1.5,rays:1.4,herd:2.2,lanterns:1.5,whale:1,fleet:1.2,tail:8,fireworks:1.3};
const RAGE=['fireworks','meteors','meteors','fireworks','thunder','fireworks'];
// these give way to the guardian: they climb out of the picture, and none comes while it is near
const SHY=new Set(['drake','whale','rays','flock','serpent','giant','fleet']);
export function createShows(ctx,env,fx){const{scene,root}=env,low=env.quality==='low',air=new THREE.Object3D();scene.add(air);const beams=createBeams(scene,low?420:900),made=new Map();let r=rng(1),wait=6,now=null,next=null,last=[],yaw=null,ay=0,fl=0,want=null,prep=.4;const flC=new THREE.Color(),lit=[U.uSkyL,U.uKeyC].map(u=>({u,add:new THREE.Color(),set:new THREE.Color()}));
 const E={scene,root,air,low,gfx:ctx.gfx,puffs:fx.puffs,chunks:fx.chunks,cue:fx.cue,beams,get wreck(){return fx.wreck;},R:null,V:null,world:0,mix:0,
  pal(){return E.V.worlds?.theme(E.world)?.palette||{top:'#b8a878',side:'#7d7358',deep:'#3a4038',trim:'#c98a3a',glow:'#ffe27a'};},
  toRoot(x,y,z,o){const a=root.rotation.y,c=cos(a),s=sin(a),X=x-root.position.x,Z=z-root.position.z;return o.set(X*c-Z*s,y-root.position.y,X*s+Z*c);},
  dirRoot(x,y,z,o){const a=root.rotation.y,c=cos(a),s=sin(a);return o.set(x*c-z*s,y,x*s+z*c);},
  fromRoot(p,o){const a=root.rotation.y,c=cos(a),s=sin(a);return o.set(p.x*c+p.z*s+root.position.x,p.y+root.position.y,-p.x*s+p.z*c+root.position.z);},
  wayRoot(S,d,x,y,o){const f=fwd(S.h),q=right(S.h),k=d-S.d0;return o.set(S.ox+f[0]*k+q[0]*x,heightAt(S,d)+y,S.oz+f[1]*k+q[1]*x);},
  wayScene(S,d,x,y,o){E.wayRoot(S,d,x,y,o);return E.fromRoot(o,o);},
  fromAir(p,o){return o.copy(p).applyMatrix4(air.matrixWorld);},
  // the whole place lights up for a moment
  flash(hex,k){if(!mayFlash())return;if(ctx.reduced)k*=.3;fl=Math.max(fl,k);flC.set(hex);}};
 let rg=0,clock=0,glad=-9;const show=(s,v)=>{for(const m of s.meshes||[s.mesh])if(m)m.visible=v;};
 const get=n=>{let s=made.get(n);if(!s){s=ALL[n](E);show(s,false);made.set(n,s);}return s;};
 const pool=()=>((E.R?.then?GLAD:POOL)[E.world]||POOL[0]),dress=()=>{const k=E.mix;for(const m of now.s.meshes||[now.s.mesh]){const w=m?.userData.two;if(!w)continue;const P=m.material.uniforms.uPal.value.elements;for(let i=0;i<9;i++)P[i]=w.p0[i]+(w.p1[i]-w.p0[i])*k;m.userData.gl.copy(w.g0).lerp(w.g1,k);m.material.uniforms.uGl.value.copy(m.userData.gl);}now.s.mix?.(k);now.mix=k;};
 const pick=()=>{const l=pool().filter(n=>!last.includes(n));return l[Math.floor(r()*l.length)];};
 const begin=n=>{const s=get(n);now={n,s};ay=0;air.rotation.y=0;air.updateMatrixWorld(true);root.updateMatrixWorld(true);s.start(r);show(s,true);for(const m of s.meshes||[s.mesh])if(m?.material.uniforms.uGl)(m.userData.gl||=new THREE.Color()).copy(m.material.uniforms.uGl.value);if(WEARS[n])for(const m of s.meshes||[s.mesh]){if(!m?.material.uniforms.uPal)continue;const c=n==='giant'?STONE:WEAR[E.world],u=m.material.uniforms,p0=u.uPal.value.elements.slice(),g0=u.uGl.value.clone();palette(m.material,...c,WEARS[n]);m.userData.two={p0,p1:u.uPal.value.elements.slice(),g0,g1:u.uGl.value.clone()};}dress();if(n!=='tail')last.push(n);if(last.length>3)last.shift();};
 const lift=y=>{for(const m of now.s.meshes||[now.s.mesh])if(m)m.position.y=y;};let gone=0;
 const end=()=>{if(!now)return;lift(0);gone=0;now.s.stop?.();show(now.s,false);now=null;};
 const X={hush:false,names:Object.keys(ALL),pool:POOL,get now(){return now?.n;},
  fits(n){return !get(n).fits||get(n).fits(E.R);},
  stage(n){if(!ALL[n])return false;end();want=n;return true;},
  event(e,R){if(e.k==='tail'){want='tail';E.wreck?.sweep(E.V,R.sec,R.d+16,R.d+R.v*6.5+10);}else if(e.k==='flip'){ // the sky answers: what belongs to the other time is gone, and THEN something great comes soon
    if(now&&ONLY[now.n]===(e.then?1:2)){end();wait=1.5+r()*2;}next=null;if(e.then&&!now&&!R.tail&&want!=='tail'&&clock-glad>5){glad=clock;wait=Math.min(wait,.55);}}
   else if(e.k==='mount'&&now?.n!=='fireworks'&&!R.tail)want='fireworks';
   else if(e.k==='hunt')now?.s.leave?.(); // the stags flee from the guardian
   // the great rage: at once something burns in the sky, and all that is there burns brighter
   else if(e.k==='rage'&&now?.n!=='tail'&&!R.tail&&want!=='tail'){let n=RAGE[R.sec.world];if(ONLY[n]===(R.then?1:2))n=R.then?'fireworks':'meteors';if(!made.has(n))n='fireworks';if(now?.n!==n)want=n;E.flash('#ffb060',.3);}},reset(){want=null;rg=0;end();wait=5.5;next=null;last=[];yaw=null;fl=0;E.R=null;},
  update(dt,T,R,V,o){if(E.R!==R){E.R=R;r=rng((R.seed||1)*31+7);wait=4.5+r()*3;next=null;}E.V=V;E.world=R.sec.world;clock+=dt;E.mix=R.mix||0;
   // the air turns with the way, and what follows Ziki swings round after it
   if(yaw==null)yaw=root.rotation.y;let d=root.rotation.y-yaw;d=atan2(sin(d),cos(d));yaw=root.rotation.y;ay+=d;if(now&&KEEP[now.n])ay=damp(atan2(sin(ay),cos(ay)),0,KEEP[now.n],dt);air.rotation.y=ay;air.updateMatrixWorld(true);root.updateMatrixWorld(true);
   if(o.wait){ // everything is modelled while the title stands: one shape at a time
    if((prep-=dt)<0){prep=.12;const n=X.names.find(n=>!made.has(n));if(n)get(n);}}
   beams.begin();
   if(X.hush&&!R.over){if(now&&SHY.has(now.n)){gone+=dt;lift(60*gone*gone);if(gone>.8){end();next=null;}}wait=Math.max(wait,1.2);}else if(gone>0&&now){end();next=null;}
   if(want){const n=want;want=null;end();begin(n);}
   else if(!now&&!o.wait&&!R.over){wait-=dt;if(wait<2.5&&!next){next=pick();get(next);} // made a little early, never in the moment it is needed
    if(wait<=0&&next){if(X.fits(next))begin(next);else if(wait<-1.2){const l=pool().filter(n=>n!==next&&last[last.length-1]!==n&&made.has(n)&&X.fits(n));if(l.length)begin(l[Math.floor(r()*l.length)]);else wait=-.7;}}}
   if(now&&now.mix!==E.mix)dress();
   if(now&&now.s.update(dt)===false){end();next=null;wait=1+r()*3;}
   rg=damp(rg,R.rage>0?1:0,3,dt);if(now&&(rg>.01||now.lit)){now.lit=rg>.01;for(const m of now.s.meshes||[now.s.mesh])if(m?.userData.gl)m.material.uniforms.uGl.value.copy(m.userData.gl).multiplyScalar(1+rg*(1.1+.4*sin(T*11)));}
   beams.end();
   // light: put back what was lent, then lend again
   for(const l of lit){const v=l.u.value;if(l.on&&v.equals(l.set))v.sub(l.add);l.on=false;}
   fl*=Math.exp(-dt*7);if(fl>.02)for(const l of lit){l.add.copy(flC).multiplyScalar(fl*(l===lit[0]?.9:1.3));l.u.value.add(l.add);l.set.copy(l.u.value);l.on=true;}},
  dispose(){for(const l of lit)if(l.on&&l.u.value.equals(l.set))l.u.value.sub(l.add);for(const s of made.values())s.dispose();beams.dispose();scene.remove(air);}};
 return X;}
