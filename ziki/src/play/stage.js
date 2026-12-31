// The 3D side of the games for 4 to 7: a place, Ziki, a camera that fits a box of the world into the screen, and Ziki's long tongue.
import * as THREE from 'three';
import {createWorld} from '../gfx/world.js';
import {U} from '../gfx/shade.js';
import {createZiki} from '../actors/ziki.js';
import {COLOURS} from '../core/colours.js';
import {clamp,lerp,smooth,damp} from '../core/util.js';
import {dress} from '../little/stage.js';
import {today} from '../core/save.js';
import {SCENES} from './scenes.js';
const D=Math.PI/180,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
export const spring=(a,to,k,c,dt)=>{for(let n=dt;n>1e-5;n-=.02){const h=Math.min(n,.02);a[1]+=((to-a[0])*k-a[1]*c)*h;a[0]+=a[1]*h;}};
export function createStage(ctx){const {scene,camera:cam}=ctx.gfx,own=[];let alive=[],world=null,land=null,z=null,T=0;
 const rig=new THREE.Group(),sq=[0,0],nd=[0,0],sp=[0,0],mv={vx:0,vy:0,ground:true,swing:null,aim:null};
 const tm=new THREE.MeshStandardMaterial({color:'#ff5f7c',roughness:.2,emissive:'#8a1230',emissiveIntensity:.4}),band=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,14,1).translate(0,.5,0),tm),blob=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),tm);for(const m of[band,blob]){m.layers.enable(1);m.frustumCulled=false;m.visible=false;}
 const cur={x:0,y:1,z:0,w:4,h:3,yaw:0,pitch:5,rx:.5,ry:.5,rw:1,rh:1},from={...cur},to={...cur};let ct=1,cs=1;const dir=V(),right=V(),up=V(),p=V(),q=V(),r0=V(),sv=V();
 const was=new Map(),soft=on=>{for(const l of scene.children)if(l.isDirectionalLight&&l.shadow){if(on){if(!was.has(l))was.set(l,[l.shadow.intensity,l.shadow.radius]);l.shadow.intensity=.55;l.shadow.radius=6;}else if(was.has(l)){[l.shadow.intensity,l.shadow.radius]=was.get(l);was.delete(l);}}};
 const S={rig,cur,to,move:mv,yaw:0,yawTo:0,belly:0,bellyNow:0,roll:0,sway:1,size:1,tip:null,mouth:V(),get ziki(){return z;},get time(){return T;},
  enter({biome='nest',place=null,seed='play',mood='morning',ziki=true}={}){S.clear();if(place)biome=null;if(biome){world||(world=createWorld(ctx));land=world.build({biome,seed,length:biome==='nest'?12:26,garden:[]});}
   z||(z=createZiki(ctx,{style:'little'}));rig.clear();rig.add(z.root);rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.scale.setScalar(1);z.root.scale.setScalar(1);z.root.rotation.set(0,0,0);z.root.position.set(0,0,0);z.pose('idle');z.look(null);z.tongue(null);S.tip=null;S.belly=S.bellyNow=S.roll=0;S.sway=S.size=1;sq[0]=sq[1]=nd[0]=nd[1]=sp[0]=sp[1]=0;rig.visible=ziki;scene.add(rig,band,blob);soft(true);mv.vx=mv.vy=0;mv.ground=true;S.dress();
   U.uToy.value=biome==='nest'?1:0;ctx.gfx.setMood(mood,0);ctx.gfx.setGrey(0,0);ctx.gfx.setFocus(V(0,.8,0));if(place)alive=SCENES[place](S,ctx.ui.H>=ctx.ui.W);},
  dress(){const l=ctx.save.data.little,b=l.bands||[];dress(z,b,0,l.lastDay===today()?b[b.length-1]||null:null);if(!b.length)z.setSkin(COLOURS.green,0);},
  branch:(pts,r)=>S.add((world||(world=createWorld(ctx))).branch(pts,r)),get land(){return land;},
  add(o){own.push(o);scene.add(o);return o;},drop(o){const i=own.indexOf(o);if(i>=0)own.splice(i,1);scene.remove(o);if(o.isInstancedMesh)o.dispose();},
  clear(){alive=[];U.uToy.value=0;soft(false);land?.dispose?.();land=null;for(const o of own){scene.remove(o);if(o.isInstancedMesh)o.dispose();o.userData.dispose?.();}own.length=0;scene.remove(rig,band,blob);},
  shot(o,secs=1){Object.assign(from,cur);Object.assign(to,o);ct=0;cs=Math.max(.001,secs);if(secs<=0){Object.assign(cur,to);ct=1;}},
  // follow: slides the picture without starting a new move
  follow(o,k,dt){for(const n in o){cur[n]=damp(cur[n],o[n],k,dt);to[n]=cur[n];}},
  squash(v){sq[1]+=v;},nod(v){nd[1]+=v;},spin(v){sp[1]+=v;},
  screen(v,out={}){q.copy(v).project(cam);out.x=(q.x+1)/2*ctx.ui.W;out.y=(1-q.y)/2*ctx.ui.H;out.z=q.z;return out;},
  // the point of a plane (z = depth) under a finger
  at(x,y,depth,out=V()){q.set(x/ctx.ui.W*2-1,1-y/ctx.ui.H*2,.5).unproject(cam).sub(cam.position);return out.copy(cam.position).addScaledVector(q,(depth-cam.position.z)/(q.z||-1e-4));},
  ray(x,y,rc){rc.layers.enableAll();rc.setFromCamera(new THREE.Vector2(x/ctx.ui.W*2-1,1-y/ctx.ui.H*2),cam);return rc;},
  update(dt){T+=dt;spring(sq,0,190,11,dt);spring(nd,0,120,14,dt);spring(sp,0,60,9,dt);S.yaw=damp(S.yaw,S.yawTo,6,dt);S.bellyNow=damp(S.bellyNow,S.belly,6,dt);
   const s=clamp(sq[0],-.4,.45),b=S.bellyNow;rig.rotation.y=S.yaw+sp[0];rig.scale.set(1-s*.5,1+s,1-s*.5).multiplyScalar(S.size);z.root.rotation.z=nd[0];z.root.rotation.x=S.roll;z.root.scale.set(1+b*.06,1+b*.3,1+b*1.05);
   if(rig.visible){z.update(dt,mv);z.root.updateWorldMatrix(true,true);S.mouth.copy(z.mouth);}
   const on=!!S.tip&&rig.visible;band.visible=blob.visible=on;if(on){z.tongue(S.tip);r0.copy(S.tip).sub(S.mouth).setLength(-.07).add(S.mouth);r0.y-=.035;sv.subVectors(S.tip,r0);const l=Math.max(.02,sv.length()),r=clamp(.075/Math.sqrt(Math.max(.35,l)),.042,.095);band.position.copy(r0);band.quaternion.setFromUnitVectors(UP,sv.multiplyScalar(1/l));band.scale.set(r,l,r);blob.position.copy(S.tip);blob.quaternion.copy(band.quaternion);blob.scale.set(.125,.11,.125);}else z.tongue(null);
   land?.update?.(dt,0);for(const f of alive)f(dt);S.camera(dt);},
  camera(dt){if(ct<1){ct=Math.min(1,ct+dt/cs);const k=smooth(ct);for(const n in cur)cur[n]=lerp(from[n],to[n],k);}
   const A=ctx.ui.W/ctx.ui.H,f=Math.tan(cam.fov*D/2),d=Math.max(cur.h/(2*f*cur.rh),cur.w/(2*f*A*cur.rw)),k=ctx.reduced?0:S.sway,a=(cur.yaw+Math.sin(T*.27)*1.3*k)*D,b=(cur.pitch+Math.sin(T*.21+1)*.7*k)*D;
   dir.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));right.set(Math.cos(a),0,-Math.sin(a));up.crossVectors(dir,right);
   p.set(cur.x,cur.y,cur.z).addScaledVector(right,-(cur.rx-.5)*2*f*A*d).addScaledVector(up,(cur.ry-.5)*2*f*d);cam.position.copy(p).addScaledVector(dir,d);cam.up.set(0,1,0);cam.lookAt(p);cam.updateMatrixWorld();}};
 return S;}
