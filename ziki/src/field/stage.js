// The 3D side of my screens: a world, Ziki on a branch, and a camera that fits a box of the world into a part of the screen.
import * as THREE from 'three';
import {createWorld} from '../gfx/world.js';
import {createZiki} from '../actors/ziki.js';
import {LEG} from '../actors/sculpt.js';
import {COLOURS,FOUND} from '../core/colours.js';
import {lerp,smooth,damp} from '../core/util.js';
import {today} from '../core/save.js';
import {dress} from '../little/stage.js';
const D=Math.PI/180;let world=null;const cast={};
// one Ziki of each kind serves all of these screens
export const actor=(ctx,style)=>cast[style]||(cast[style]=createZiki(ctx,{style}));
export function createStage(ctx){
 const V=()=>new THREE.Vector3(),{scene,camera:cam}=ctx.gfx,S={};
 let land=null,front=[],own=[],z=null,T=0,yaw=-.6,yawTo=-.6,ct=1,cs=1,free=true;const move={vx:0,vy:0,ground:true,swing:null,aim:null},p=V(),q=V(),dir=V(),right=V(),up=V();
 let waved=0,arm=null;const PAW=LEG+3;
 // a wave goodbye: over whatever the pose does, the far front foot, the one with clear air beside it, is lifted and swung from side to side
 const greet=dt=>{waved=damp(waved,S.wave?1:0,5,dt);if(waved<.01)return;const m=z.root.getObjectByProperty('isSkinnedMesh',true),b=m?.skeleton?.bones;if(!b?.[PAW+2])return;
  if(arm?.m!==m){const at=i=>new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(m.skeleton.boneInverses[PAW+i]).invert()),A=at(0),B=at(1),C=at(2);arm={m,l1:A.distanceTo(B),l2:B.distanceTo(C),d1:B.clone().sub(A).normalize(),d2:C.clone().sub(B).normalize(),u:V(),q:new THREE.Quaternion(),q0:new THREE.Quaternion()};}
  const s=ctx.reduced?0:Math.sin(T*7.5)*.42,k=waved,h=b[PAW],e=b[PAW+1],f=b[PAW+2],u=arm.u;
  u.set(.2,.3,-1).normalize();arm.q.setFromUnitVectors(arm.d1,u);h.quaternion.slerp(arm.q,k);p.copy(h.position).addScaledVector(u,arm.l1*1.3);e.position.lerp(p,k);
  u.set(.1,1,-.75-s*1.5).normalize();arm.q.setFromUnitVectors(arm.d2,u);e.quaternion.slerp(arm.q,k);p.copy(e.position).addScaledVector(u,arm.l2*1.3);f.position.lerp(p,k);f.quaternion.slerp(arm.q,k);};
 const cur={x:0,y:1,z:0,w:4,h:3,yaw:0,pitch:5,rx:.5,ry:.5,rw:1,rh:1},from={...cur},to={...cur};
 S.shot=(o,secs=1.4)=>{Object.assign(from,cur);Object.assign(to,o);ct=0;cs=Math.max(.001,secs);if(secs<=0){Object.assign(cur,to);ct=1;}};
 S.enter=({biome='nest',style='little',mood=null,seed='door',garden=[]}={})=>{world||(world=createWorld(ctx));land=world.build({biome,seed,length:biome==='nest'?12:26,garden});
  front=(land.strips||[]).filter(q=>q.gr?.near>3&&q.m?.renderOrder===300).map(q=>q.m);
  z=actor(ctx,style);S.style=style;S.wave=false;waved=0;scene.add(z.root);z.root.position.set(0,0,0);z.root.scale.setScalar(1);z.pose('idle');z.look(null);z.tongue(null);yaw=yawTo=-.62;
  const bare=!land.group.children.length;if(biome!=='nest'||bare)S.add(world.branch([{x:-13,y:-1.6,z:-2.4},{x:-6,y:-.42,z:-.6},{x:-2,y:-.02,z:0},{x:2,y:.02,z:0},{x:6,y:.34,z:-.5},{x:13,y:1.9,z:-2.6}],.34));
  if(mood)ctx.gfx.setMood(mood,0);ctx.gfx.setFocus(new THREE.Vector3(0,.6,0));ctx.gfx.setGrey(0,0);S.world=world;S.ziki=z;S.dress();};
 S.add=o=>{own.push(o);scene.add(o);return o;};
 S.dress=()=>{const d=ctx.save.data;if(S.style==='little'){const b=d.little.bands||[];dress(z,b,0,S.colour());if(!b.length)z.setSkin(COLOURS.green,0);}else{z.setBands([null,null,null,null,null]);const j=d.field.journal,l=j&&j[j.length-1];z.setSkin(FOUND[l?.colour]||COLOURS.green,0);}}; // the last colour the child brought home
 // ages 4 to 7: the colour that was caught today. Ziki keeps it on the whole body until tomorrow
 S.colour=()=>{const l=ctx.save.data.little,b=l.bands||[];return S.style==='little'&&l.lastDay===today()?b[b.length-1]||null:null;};
 S.exit=()=>{land?.dispose?.();land=null;for(const o of own){scene.remove(o);o.userData.dispose?.();}own=[];if(z){z.tongue(null);z.look(null);z.root.rotation.set(0,0,0);z.root.scale.setScalar(1);z.root.position.set(0,0,0);scene.remove(z.root);}};
 S.turn=(a,now)=>{yawTo=a;if(now)yaw=a;};
 S.at=(x,y,depth,out)=>{q.set(x/ctx.ui.W*2-1,1-y/ctx.ui.H*2,.5).unproject(cam).sub(cam.position);return out.copy(cam.position).addScaledVector(q,(depth-cam.position.z)/(q.z||-1e-4));};
 S.screen=(v,out)=>{q.copy(v).project(cam);out.x=(q.x+1)/2*ctx.ui.W;out.y=(1-q.y)/2*ctx.ui.H;return out;};
 S.update=dt=>{T+=dt;yaw=damp(yaw,yawTo,4,dt);if(z){z.root.rotation.y=yaw;z.update(dt,move);greet(dt);}land?.update?.(dt,0);for(const m of front)m.visible=false; // the big soft leaves are made for a camera further away
  if(ct<1){ct=Math.min(1,ct+dt/cs);const k=smooth(ct);for(const n in cur)cur[n]=lerp(from[n],to[n],k);}
  const A=ctx.ui.W/ctx.ui.H,f=Math.tan(cam.fov*D/2),d=Math.max(cur.h/(2*f*cur.rh),cur.w/(2*f*A*cur.rw)),k=ctx.reduced?0:1,a=(cur.yaw+Math.sin(T*.27)*1.5*k)*D,b=(cur.pitch+Math.sin(T*.21+1)*.8*k)*D;
  dir.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));right.set(Math.cos(a),0,-Math.sin(a));up.crossVectors(dir,right);
  p.set(cur.x,cur.y,cur.z).addScaledVector(right,-(cur.rx-.5)*2*f*A*d).addScaledVector(up,(cur.ry-.5)*2*f*d);cam.position.copy(p).addScaledVector(dir,d);cam.up.set(0,1,0);cam.lookAt(p);cam.updateMatrixWorld();};
 S.move=move;return S;}
