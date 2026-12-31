// The 3D side of Little: Ziki's rig, the camera's moments, the line of old skins, the colour drop and the tongue.
import * as THREE from 'three';
import {createWorld} from '../gfx/world.js';
import {createZiki} from '../actors/ziki.js';
import {COLOURS,PALE} from '../core/colours.js';
import {clamp,lerp,smooth,damp} from '../core/util.js';
import {createSkinLine} from './skins.js';
import {createBank} from './bank.js';
import {createHat} from './hats.js';
import {keepMask} from '../gfx/shade.js';

const D2R=Math.PI/180;
export function createStage(ctx){
 const gfx=ctx.gfx,cam=gfx.camera,scene=gfx.scene,V=()=>new THREE.Vector3();
 const world=createWorld(ctx),ziki=createZiki(ctx,{style:'little'}),rig=new THREE.Group(),line=createSkinLine(ctx),bank=createBank(),hat=createHat(ziki);
 rig.add(ziki.root);
 let nest=null,own=null,time=0,W=1,H=1;
 // ---- springs that make the body feel soft: squash (s), nod (n), lean (l), spin (r)
 const sp={s:[0,0],n:[0,0],l:[0,0],r:[0,0]},goal={n:0,l:0,roll:0,size:1};
 const spring=(a,to,k,c,dt)=>{a[1]+=((to-a[0])*k-a[1]*c)*dt;a[0]+=a[1]*dt;};
 const face={yaw:-.9,to:-.9},walk={x:0,y:0,z:0,vx:0,vy:0};
 // ---- the colour drop
 const drop=new THREE.Group(),dropMat=new THREE.MeshStandardMaterial({color:'#fff',roughness:.12,metalness:0,emissive:'#fff',emissiveIntensity:.28});
 {const g=new THREE.SphereGeometry(.3,28,20),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/.3,k=y>0?1-.62*y*y:1;p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k);if(y>0)p.setY(i,p.getY(i)*(1+.42*y));}g.computeVertexNormals();
  const body=new THREE.Mesh(g,dropMat);drop.add(body);drop.userData.body=body;
  const shine=new THREE.Mesh(new THREE.SphereGeometry(.06,10,8),new THREE.MeshBasicMaterial({color:'#fff'}));shine.scale.set(.8,1.5,.5);shine.position.set(-.13,.1,.24);shine.rotation.z=-.5;body.add(shine);
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),q=x.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(.35,'rgba(255,255,255,.35)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,64,64);
  const glow=new THREE.Sprite(keepMask(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthWrite:false,opacity:.6}),false,true));glow.scale.setScalar(1.7);glow.position.z=-.3;drop.add(glow);drop.userData.glow=glow;
  drop.traverse(o=>o.layers.enable(1));glow.layers.set(1);drop.visible=false;}
 const dp={home:V(),p:V(),v:V(),wob:[0,0],free:true,hot:0,scale:1};
 // a leaf that ends up on Ziki's nose after one kind of miss
 const leaf=new THREE.Mesh((()=>{const s=new THREE.Shape();s.moveTo(-.2,0);s.quadraticCurveTo(0,.17,.24,0);s.quadraticCurveTo(0,-.17,-.2,0);return new THREE.ShapeGeometry(s,8);})(),new THREE.MeshStandardMaterial({color:'#58b04a',side:THREE.DoubleSide,roughness:.7}));leaf.visible=false;leaf.layers.enable(1);
 // ---- a fat, rubbery tongue for small fingers, worn over Ziki's own
 const tongMat=new THREE.MeshStandardMaterial({color:'#ff5f7c',roughness:.2,emissive:'#8a1230',emissiveIntensity:.4}),band=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,14,1).translate(0,.5,0),tongMat),blob=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),tongMat);for(const m of [band,blob]){m.layers.enable(1);m.visible=false;m.frustumCulled=false;}
 const UP=new THREE.Vector3(0,1,0),span=new THREE.Vector3(),root0=new THREE.Vector3();let tipAt=null;
 function tongueSkin(){const on=!!tipAt;band.visible=blob.visible=on;if(!on)return;root0.copy(tipAt).sub(mouth).setLength(-.07).add(mouth);root0.y-=.035;span.subVectors(tipAt,root0);const l=Math.max(.02,span.length()),r=clamp(.062/Math.sqrt(Math.max(.35,l)),.034,.085);band.position.copy(root0);band.quaternion.setFromUnitVectors(UP,span.multiplyScalar(1/l));band.scale.set(r,l,r);blob.position.copy(tipAt);blob.quaternion.copy(band.quaternion);const b=.105;blob.scale.set(b*(1.08-.1*Math.min(1,l)),b*(.9+.16*Math.min(1,l)),b);}
 // ---- camera moments: a box in the world is fitted into a region of the screen
 const cur={x:0,y:1,z:0,w:4,h:3,yaw:0,pitch:6,rx:.5,ry:.5,rw:1,rh:1},from={...cur},to={...cur};let ct=1,cs=1;
 const shot=(o,secs=1.6)=>{Object.assign(from,cur);Object.assign(to,o);ct=0;cs=Math.max(.001,secs);if(secs<=0)Object.assign(cur,to);};
 const dir=V(),right=V(),up=V(),tmp=V(),tmp2=V(),mouth=V(),look=V(),nose=V();
 function camera(dt){
  if(ct<1){ct=Math.min(1,ct+dt/cs);const k=smooth(ct);for(const n in cur)cur[n]=lerp(from[n],to[n],k);}
  const f=Math.tan(cam.fov*D2R/2),asp=W/H,d=Math.max(cur.h/(2*f*cur.rh),cur.w/(2*f*asp*cur.rw));
  const sw=ctx.reduced?0:1,yaw=(cur.yaw+Math.sin(time*.31)*1.2*sw)*D2R,pit=(cur.pitch+Math.sin(time*.23+1)*.7*sw)*D2R;
  dir.set(Math.sin(yaw)*Math.cos(pit),Math.sin(pit),Math.cos(yaw)*Math.cos(pit));right.set(Math.cos(yaw),0,-Math.sin(yaw));up.crossVectors(dir,right);
  tmp.set(cur.x,cur.y,cur.z).addScaledVector(right,-(cur.rx-.5)*2*f*asp*d).addScaledVector(up,(cur.ry-.5)*2*f*d);
  cam.position.copy(tmp).addScaledVector(dir,d);cam.up.set(0,1,0);cam.lookAt(tmp);cam.updateMatrixWorld();
 }
 const st={
  rig,ziki,drop,dp,line,mouth,leaf,world,shot,cur,goal,walk,
  resize(w,h){W=w;H=h;line.refit();bank.visible=h>w*1.05;},
  enter(skins){nest=world.build({biome:'nest',seed:'nest',length:12,garden:[]});
   // stand-in branch while the real nest has nothing in it
   if(!nest.group.children.length){own=new THREE.Group();own.add(world.branch([{x:-9,y:-.5,z:-1},{x:-4,y:-.05,z:0},{x:0,y:0,z:0},{x:4,y:-.05,z:0},{x:9,y:.4,z:-1}],.32));scene.add(own);}
   scene.add(bank,rig,drop,leaf,line.group,band,blob);line.set(skins);walk.x=walk.y=walk.z=walk.vx=walk.vy=0;drop.visible=leaf.visible=false;gfx.setFocus?.(new THREE.Vector3(0,.6,0));},
  exit(){goal.roll=0;goal.size=1;ziki.root.rotation.x=0;ziki.root.scale.setScalar(1);nest?.dispose?.();nest=null;if(own){scene.remove(own);own=null;}scene.remove(bank,rig,drop,leaf,line.group,band,blob);st.tongue(null);hat.wear(null,true);},
  update(dt){time+=dt;hat.update(dt);
   spring(sp.s,0,190,11,dt);spring(sp.n,goal.n,120,14,dt);spring(sp.l,goal.l,90,12,dt);spring(sp.r,0,60,9,dt);
   face.yaw=damp(face.yaw,face.to,5,dt);walk.x+=walk.vx*dt;walk.y+=walk.vy*dt;
   rig.position.set(walk.x,walk.y,walk.z);rig.rotation.set(0,face.yaw+sp.r[0],0);
   const s=clamp(sp.s[0],-.4,.4);rig.scale.set(1-s*.55,1+s,1-s*.55);
   ziki.root.rotation.z=sp.n[0]+sp.l[0];ziki.root.rotation.x=damp(ziki.root.rotation.x,goal.roll,6,dt);ziki.root.scale.setScalar(damp(ziki.root.scale.x,goal.size,6,dt));
   ziki.update(dt,opt);ziki.root.updateWorldMatrix?.(true,true);mouth.copy(ziki.mouth);tongueSkin();
   if(drop.visible&&dp.free){spring(dp.wob,0,160,7,dt);dp.p.x=damp(dp.p.x,dp.home.x+Math.sin(time*1.1)*.2,3,dt);dp.p.y=damp(dp.p.y,dp.home.y+Math.sin(time*1.7)*.12,2.2,dt);dp.p.z=dp.home.z;}
   if(drop.visible){drop.position.copy(dp.p);const w=clamp(dp.wob[0],-.5,.5)+Math.sin(time*4.2)*.045,k=dp.scale*(1+dp.hot*.12*(1+Math.sin(time*14)*.3));drop.userData.body.scale.set(k*(1+w*.6),k*(1-w),k*(1+w*.6));drop.userData.body.rotation.z=Math.sin(time*1.4)*.16+dp.hot*Math.sin(time*22)*.09;drop.userData.glow.scale.setScalar(k*(1.7+.18*Math.sin(time*3)+dp.hot*.9));}
   line.update(dt,time);nest?.update?.(dt,0);camera(dt);},
  tongue(v){tipAt=v;ziki.tongue(v);},
  squash(v){sp.s[1]+=v;hat.kick(v);},nod(v){sp.n[1]+=v;hat.kick(v*.6);},hat:(id,now)=>hat.wear(id,now),spin(v){sp.r[1]+=v;},wobble(v){dp.wob[1]+=v;},
  turn(yaw,now){face.to=yaw;if(now)face.yaw=yaw;},
  // where a screen point meets the plane Ziki lives in
  at(px,py,z,out){tmp2.set(px/W*2-1,1-py/H*2,.5).unproject(cam).sub(cam.position);const k=(z-cam.position.z)/(tmp2.z||-1e-4);return out.copy(cam.position).addScaledVector(tmp2,k);},
  screen(v,out){tmp2.copy(v).project(cam);out.x=(tmp2.x+1)/2*W;out.y=(1-tmp2.y)/2*H;return out;},
  lookAt(px,py){if(px==null)ziki.look(null);else{st.at(px,py,1.6,look);ziki.look(look);}},
  lookV(v){ziki.look(v);},
  // a colour runs over all of Ziki
  pour(name){ziki.setSkin(COLOURS[name],.6);ziki.blink();},
  // is this screen point on Ziki?
  hit(px,py){st.at(px,py,0,tmp);const dx=(tmp.x-walk.x)/1.25,dy=(tmp.y-walk.y-.55)/.95;return dx*dx+dy*dy<1;},
  dropColour(hex){dropMat.color.set(hex);dropMat.emissive.set(hex);drop.userData.glow.material.color.set(hex);},
  wear(bands,secs=0,now=null,plain=false){dress(ziki,bands,secs,now,plain);},
  // the middle of a band on the side we see, in the world. i counts from 1, the way they were caught
  bandAt(i,out){const at=ziki.material.userData.u.uBandAt.value,k=Math.min(i,5)-.5;return ziki.root.localToWorld(out.set(at.x-k*at.y,.37,.19));},
  // both eyes on the tip of the nose
  cross(on){ziki.glance?.(on?nose.copy(mouth).addScaledVector(tmp2.subVectors(mouth,rig.position).setY(0).normalize(),.05):null);},
  // the old skin is off, at once
  bare(){st.wear([]);for(const F of ziki.material.userData.u.uFill.value)F.y=F.z=F.w=0;},
 };
 const opt=st.move={vx:0,vy:0,ground:true,swing:null,aim:null};
 return st;
}
// the skin Ziki wears this week: the newest five bands share the whole back, what came before them tints the body. now = today's colour:
// until the next day the whole body keeps it, the other days lie over it, and its own band is a lighter one. plain: a cream body, whatever came before
export function dress(ziki,bands,secs=0,now=null,plain=false){const hex=k=>COLOURS[k]||null;let l=bands.slice(-5).map(hex);
 if(now){const c=hex(now),light='#'+new THREE.Color(c).lerp(new THREE.Color('#ffffff'),.5).getHexString();l=l.map(h=>h===c?light:h);}
 ziki.material.userData.u.uBandAt.value.set(.035,.34/Math.max(3,l.length));ziki.setBands([0,1,2,3,4].map(i=>l[i]||null));ziki.setSkin(now?hex(now):plain?PALE:bodyOf(bands),secs);}
export function bodyOf(bands){const c=new THREE.Color(PALE),o=bands.slice(0,-5);if(o[0])c.lerp(new THREE.Color(COLOURS[o[0]]),.5);if(o[1])c.lerp(new THREE.Color(COLOURS[o[1]]),.45);return '#'+c.getHexString();}
