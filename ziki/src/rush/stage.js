// The six worlds of the temple run, lent to the other runs: the way or the garden is laid out with their shapes, and round it stands their distance.
// As in the temple run Ziki is the middle of the scene and the world slides and turns under the camera (root), so sun, far things and fog need nothing new.
// createStage(ctx) -> {root, lay(sections,{wrap}), follow(o), look(), flip(then), theme(w), dispose()}. A stage is kept from run to run: making it is the dear part.
import * as THREE from 'three';
import {U,SHIFT} from '../gfx/shade.js';
import {castOf} from '../gfx/gfx.js';
import {rng} from '../core/util.js';
import {WORLDS,fwd,right,heightAt} from '../dash/path.js';
import {createWorldKit} from '../dash/worlds.js';
import {createWave} from '../dash/fx/wave.js';
import {Pool,createEye} from '../dash/cull.js';
const{cos,sin,PI,abs}=Math;
export function createStage(ctx){const gfx=ctx.gfx,{scene,camera}=gfx,q=gfx.quality,low=q==='low',root=new THREE.Group();scene.add(root);SHIFT.on=true;
 const wave=createWave(ctx,{scene,quality:q}),W=createWorldKit(ctx,{root,scene,quality:q}),eye=createEye(camera),pools=new Map(),built=new Map();
 const tmp=new THREE.Matrix4(),pos=new THREE.Vector3(),quat=new THREE.Quaternion(),eul=new THREE.Euler(0,0,0,'YXZ'),scl=new THREE.Vector3(),col=new THREE.Color();
 let list=[],wrap=null,T=0,world=-1,shown=3,again=true,since=0,cur=null;const run={P:{list},sec:null,d:0,v:0,ride:0,then:0,t:0,obs:[]};
 const pool=n=>{let p=pools.get(n);if(!p){const d=W.prefab(n);if(!d)throw Error('no prefab '+n);p=new Pool(root,typeof d.geo==='function'?d.geo():d.geo,d.mat,{...d,lo:low?null:d.geo.lo,end:low?48:d.end||(q==='mid'&&/\.kerb/.test(n)?56:0)});if(p.phase)p.show(!!(shown&p.phase));pools.set(n,p);}return p;};
 function puts(S,out){const f=fwd(S.h),r=right(S.h),yaw=-S.h*PI/2;return(name,x,y,s,o={})=>{const p=pool(name);p.live++;const i=p.free.length?p.free.pop():p.used++;while(i>=p.cap)p.grow();const base=o.flat?S.y0:heightAt(S,S.d0+s);pos.set(S.ox+f[0]*s+r[0]*x,base+y,S.oz+f[1]*s+r[1]*x);eul.set(o.rx||0,yaw+(o.ry||0),o.rz||0);quat.setFromEuler(eul);const z=o.s??1;scl.set(o.sx??z,o.sy??z,o.sz??z);tmp.compose(pos,quat,scl);p.set(i,tmp,o.c?col.set(o.c):null);out.push(name,i);return{name,i};};}
 function build(S){const out=[],put=puts(S,out),r=rng(S.seed);W.dress(S,wrap?wrap(put,S):put,r,run);S.more?.(put,r,WORLDS[S.world]+'.');built.set(S,out);again=true;}
 function drop(S){const l=built.get(S);if(!l)return;for(let i=0;i<l.length;i+=2)pools.get(l[i]).clear(l[i+1]);built.delete(S);again=true;}
 // a world that comes later is made in small steps, a little in every picture
 const jobs=[],asked=new Set(),warmed=new WeakSet(),cold=[];
 const prep=w=>{if(asked.has(w))return;asked.add(w);const go=()=>{if(!W.step(w)){jobs.unshift(go);return;}const t=W.theme(w);for(const n of Object.keys(t.prefabs))if(!/[~^]/.test(n))jobs.push(()=>pool(WORLDS[w]+'.'+n));for(const n of Object.keys(t.prefabs))if(!/[~^]/.test(n))jobs.push(()=>pool(WORLDS[w]+'.'+n).simple());};jobs.push(go);};
 const V={root,wave,run,eye,worlds:W,get world(){return world;},get then(){return run.then;},pools,quality:q,
  theme:w=>W.theme(w),pal:w=>W.theme(w).palette,
  // sections: as in dash/path.js, straight ones: see way() below. wrap(put,S): may move or leave out what a world puts
  lay(l,o={}){for(const s of[...built.keys()])drop(s);list=run.P.list=l;wrap=o.wrap||null;run.sec=l[0];run.then=o.then?1:0;wave.reset(run.then);world=-1;again=true;T=0;jobs.length=0;asked.clear();for(const s of l)if(s.d0<(o.d||0)+170)build(s);},
  // p: where Ziki is, yaw: where the camera looks (as in view.js), sec: the section Ziki is on
  follow(dt,{x=0,z=0,yaw=-PI/2,sec=list[0],d=0,v=0}){T+=dt;run.t+=dt;run.sec=sec;run.d=d;run.v=v;const a=yaw+PI/2,c=cos(a),n=sin(a);root.rotation.y=a;root.position.set(-(x*c+z*n),0,-(-x*n+z*c));U.uWay.value.set(c,n,x,z);U.uWayY.value=0;root.updateMatrixWorld();
   for(const s of built.keys())if(s.d0+s.len<d-60)drop(s);for(const s of list)if(!built.has(s)&&s.d0+s.len>=d-60&&s.d0<d+(low?130:210)){build(s);break;}
   wave.update(run);{const b=wave.busy?3:wave.then?2:1;if(b!==shown){shown=b;eye.cut=b&2?(low?.4:q==='mid'?.78:1):1;eye.near=b&2?(q==='mid'?.2:.18):q==='high'?.72:1;again=true;for(const p of pools.values())if(p.phase)p.show(!!(b&p.phase));W.show(b);}}
   if(sec.world!==world){W.enter(sec.world,world<0?0:1.2);world=sec.world;}
   for(const s of list)if(s.d0>d&&s.d0<d+190&&s.world!==world){prep(s.world);break;}
   W.update(dt,T,run,V);
   if(--since<0){since=20;scene.traverse(o=>{if((o.isMesh||o.isPoints)&&o.material&&!warmed.has(o)){warmed.add(o);if(o.isMesh&&!o.customDepthMaterial)o.customDepthMaterial=castOf(o);cold.push(o);}});}
   const t=performance.now();while(jobs.length&&performance.now()-t<1.5)jobs.shift()();if(cold.length){const o=cold.shift();if(o.parent)gfx.warm([o]);}if(jobs.length)gfx.busy();},
  flip(then,perfect){if(!!run.then===!!then)return;run.then=then?1:0;wave.flip(then,null,perfect);},
  mood(name,s){gfx.setMood(name,s);},
  // after the camera has moved: only what is in the picture is drawn
  look(){const all=eye.look(root,again);if(all)W.look(eye);for(const p of pools.values())if(all||p.dirty)p.look(eye);again=false;},
  scene(p,out=pos){return out.set(p.x,p.y,p.z).applyMatrix4(root.matrixWorld);},
  dispose(){U.uBend.value.set(0,0);U.uWay.value.set(1,0,0,0);U.uWayY.value=0;U.uNear.value.z=0;for(const s of[...built.keys()])drop(s);for(const p of pools.values())p.dispose();SHIFT.on=false;wave.dispose();W.dispose();scene.remove(root);camera.far=240;camera.fov=42;camera.updateProjectionMatrix();}};
 return V;}
// a straight section for a stage: from d0 on, len metres (even), h: heading, at: where it starts
export const way=(i,world,d0,len,o={})=>({i,kind:'run',world,d0,len,turn:0,h:0,ox:0,oz:-d0,y0:0,drop:0,hump:0,obs:[],sparks:[],items:[],rings:[],seed:world*977+i*131+7,view:0,...o});
