// World assembly: sky, light, terrain, road, theme set dressing, hazards, the Maw and the title flyover.
import * as THREE from 'three';
import {V,clamp,lerp,sstep,rng,bake,NOISE_FRAG,GRAD_FRAG,makeUniforms,Clear} from './world_core.js';
import {makeSky} from './world_sky.js';
import {bakeSurface,roadMaterial,furnitureMaterial,buildRoad} from './world_road.js';
import {rockMaterial,kitMaterial,buildTerrain,chevrons} from './world_kit.js';
import {hazards,makeMaw} from './world_fx.js';
import * as volcano from './world_volcano.js';
import * as city from './world_city.js';
import * as ice from './world_ice.js';
import * as ruins from './world_ruins.js';
const THEMES={volcano,city,ice,ruins};
export function buildWorld(track,scene,renderer,quality=1){const q=clamp(quality|0,0,2),theme=track.spec.theme,pal=track.spec.palette,U=makeUniforms(),root=new THREE.Group();root.name='world';
  const tm=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;const rts=[];
  const nz=bake(renderer,512,512,NOISE_FRAG,{aniso:4});U.uNoise.value=nz.texture;rts.push(nz);const ng=bake(renderer,512,512,GRAD_FRAG,{uniforms:{t:{value:nz.texture}},aniso:4});U.uGrad.value=ng.texture;rts.push(ng);
  const {sky,rt:skyRT,T}=makeSky(renderer,U,theme,q);rts.push(skyRT);root.add(sky);
  const mod=THEMES[theme],ctx={track,theme,pal,U,root,q,renderer,scene,mx:track.mx,outSide:0,tick:[],own:[],clear:new Clear(track),T};
  // +1 when the outside of the lap (away from its middle) lies on the driver's right
  {let a=0;for(let i=0;i<track.N;i++)a+=track.kap[i];ctx.outSide=a>0?-1:1;}
  ctx.rockM=rockMaterial(U,theme,{q});ctx.rockC=rockMaterial(U,theme,{q});ctx.rockC.vertexColors=true;const rk=ctx.rockC.customProgramCacheKey;ctx.kit=kitMaterial(U,{side:THREE.DoubleSide});
  ctx.ter=buildTerrain(track,q,mod.terrain(track));for(const g of ctx.ter.geos){const m=new THREE.Mesh(g,ctx.rockM);m.receiveShadow=true;m.name='terrain';m.matrixAutoUpdate=false;root.add(m);}ctx.own.push(ctx.ter.tex);
  // road
  const uCol={value:0},surf=bakeSurface(renderer,theme,q);rts.push(surf.nor,surf.mis);const{gS,gF,isOpen}=buildRoad(track,theme,q);ctx.isOpen=isOpen;ctx.inCollapse=(s,side)=>track.collapse.some(c=>c.side===side&&track.inSpan(s,c,3));
  const NB=512,nd=new Uint8Array(NB*2*4);ctx.neon=(s,side,col,top)=>{const i=Math.floor(track.wrap(s)/track.length*NB)%NB;for(let k=-1;k<=1;k++){const o=(((i+k+NB)%NB)+(side>0?NB:0))*4,f=k?.45:1;for(let c=0;c<3;c++)nd[o+c]=Math.min(255,nd[o+c]+col[c]*f*150);nd[o+3]=Math.max(nd[o+3],top/26*255);}};
  const neonT=new THREE.DataTexture(nd,NB,2,THREE.RGBAFormat);neonT.wrapS=THREE.RepeatWrapping;neonT.magFilter=neonT.minFilter=THREE.LinearFilter;ctx.own.push(neonT);
  const roadM=roadMaterial(U,theme,pal,surf,uCol,neonT,track),furnM=furnitureMaterial(U,theme,pal,uCol);
  const road=new THREE.Mesh(gS,roadM);road.receiveShadow=true;road.frustumCulled=false;road.name='road';const furn=new THREE.Mesh(gF,furnM);furn.receiveShadow=furn.castShadow=true;furn.frustumCulled=false;furn.name='furniture';root.add(road,furn);
  const dep=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});furn.customDepthMaterial=dep;dep.onBeforeCompile=sh=>{sh.uniforms.uCol=uCol;sh.uniforms.uT=U.uT;sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\nuniform float uCol;attribute vec4 aK;`).replace('#include <begin_vertex>','#include <begin_vertex>\nif(aK.w>.5&&uCol>.25)transformed=aK.xyz-vec3(0.,300.,0.);');};
  mod.build(ctx);chevrons(ctx);neonT.needsUpdate=true;
  const hz=hazards(ctx),maw=makeMaw(ctx);
  // lights
  const sun=new THREE.DirectionalLight(new THREE.Color(...T.light),T.li);sun.castShadow=true;const ms=[1024,2048,4096][q];sun.shadow.mapSize.set(ms,ms);const sc=sun.shadow.camera;sc.left=sc.bottom=-70;sc.right=sc.top=70;sc.near=1;sc.far=420;sun.shadow.bias=-.0006;sun.shadow.normalBias=.09;sun.shadow.radius=2.2;
  const hemi=new THREE.HemisphereLight(new THREE.Color(...T.hemi[0]),new THREE.Color(...T.hemi[1]),T.hemi[2]);root.add(sun,sun.target,hemi);
  scene.add(root);const fogBefore=scene.fog,envBefore=scene.environment;scene.fog=new THREE.FogExp2(new THREE.Color(...T.fog),T.fogP[0]*1.4);
  // image based light: the real world seen from the start line, so ambient carries the lava, towers and sea
  const pm=new THREE.PMREMGenerator(renderer);scene.updateMatrixWorld(true);const others=[];for(const c of scene.children)if(c!==root&&c.visible&&!c.isLight){others.push(c);c.visible=false;}
  const hide=[];root.traverse(o=>{if(o.userData.air||o===furn||o===road||o.name==='gate'||o.name==='banner'){if(o.visible){hide.push(o);o.visible=false;}}});const sh0=renderer.shadowMap.autoUpdate;const e0=pm.fromEquirectangular(skyRT.texture);scene.environment=e0.texture;
  const p0=track.world(0,0,9);let env=e0;if(theme!=='ice'){sun.castShadow=false;env=pm.fromScene(scene,0,.5,3000,{size:256,position:p0});sun.castShadow=true;scene.environment=env.texture;}hide.forEach(o=>o.visible=true);others.forEach(o=>o.visible=true);scene.environmentIntensity=T.env;renderer.shadowMap.autoUpdate=sh0;renderer.toneMapping=tm;pm.dispose();
  const focus=track.world(0,0,0),lx=V(),ly=V(),lz=V().copy(T.sun),tmp=V();lx.crossVectors(V(0,1,0),lz).normalize();ly.crossVectors(lz,lx);const texel=140/ms;
  let flash=0,nextFlash=3,mood01=0;const fl=rng(3),still={intensity:0,maw:null};
  const casters=[];root.traverse(o=>{if(o.isMesh&&o.castShadow&&o!==furn&&o.frustumCulled){o.updateWorldMatrix(true,false);if(o.isInstancedMesh&&!o.boundingSphere)o.computeBoundingSphere();if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();let p=o;while(p&&!p.userData.haz)p=p.parent;if(!p)casters.push([o,(o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere).clone().applyMatrix4(o.matrixWorld)]);}});const sR=[42,75,95][q];
  const world={road,root,uniforms:U,focus,env:env.texture,sun,theme,hazard:hz,
    ground:(x,z)=>ctx.ter.at(x,z),
    setCollapse(p){uCol.value=clamp(p,0,1);},
    update(dt,t,camera,mood=still){U.uT.value=t%3600;mood01+=((mood.intensity||0)-mood01)*Math.min(1,dt*1.5);U.uMood.value=mood01;
      nextFlash-=dt*(1+mood01*1.5);if(nextFlash<0){nextFlash=theme==='city'?2.5+fl()*6:theme==='volcano'?4+fl()*9:theme==='ruins'||theme==='ice'?(mood01>.6?5+fl()*6:9):9;if(theme==='city'||theme==='volcano'||mood01>.6){flash=theme==='city'?1:.55;world.onLightning&&world.onLightning();}}
      flash*=Math.exp(-dt*5.5);U.uFlash.value=flash*(.55+.45*Math.sin(t*70));sky.position.copy(camera.position);
      // shadow box snapped to texels so it does not shimmer
      const f=world.focus;for(const c of casters)c[0].castShadow=c[1].center.distanceTo(f)-c[1].radius<sR;const a=Math.round(f.dot(lx)/texel)*texel,b=Math.round(f.dot(ly)/texel)*texel,c=f.dot(lz);tmp.set(0,0,0).addScaledVector(lx,a).addScaledVector(ly,b).addScaledVector(lz,c);sun.target.position.copy(tmp);sun.position.copy(tmp).addScaledVector(lz,210);sun.target.updateMatrixWorld();
      sun.intensity=T.li*(1-.5*mood01);hemi.intensity=T.hemi[2]*(1-.25*mood01)+flash*2.2;
      for(const k of ctx.tick)k(dt,t,camera,{intensity:mood01});maw(mood.maw,t);},
    menuCamera(t,camera){const S=mod.shots(track,ctx),d=11,k=Math.floor(t/d)%S.length,u=(t/d)%1,s=S[k];const e=u*u*(3-2*u);camera.position.copy(s[0]).lerp(s[1],lerp(u,e,.5));_l.copy(s[2]).lerp(s[3],e);camera.up.set(0,1,0);camera.lookAt(_l);world.focus.copy(camera.position).lerp(_l,.3);world.menuFade=Math.min(1,Math.min(u,1-u)*d*1.2);},
    dispose(){scene.remove(root);const seen=new Set();root.traverse(o=>{if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose();}if(o.isInstancedMesh)o.dispose();if(o.material&&!seen.has(o.material)){seen.add(o.material);o.material.dispose();}if(o.customDepthMaterial)o.customDepthMaterial.dispose();});sun.shadow.map&&sun.shadow.map.dispose();sun.dispose();rts.forEach(r=>r.dispose());ctx.own.forEach(x=>x.dispose());e0.dispose();if(env!==e0)env.dispose();if(scene.environment===env.texture)scene.environment=envBefore;scene.fog=fogBefore;}};
  return world;}
const _l=V();
