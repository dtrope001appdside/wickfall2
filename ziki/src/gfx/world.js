// Builds places, and keeps them running past the camera for ever: every layer is a short strip that wraps around
// in the vertex shader, only as wide as the screen needs. Biomes are described in biomes.js, touchable things in touch.js.
import * as THREE from 'three';
import {rng} from '../core/util.js';
import {U,AW,mat,u} from './shade.js';
import {BIOMES} from './biomes.js';
import {BIOME_MOOD} from './moods.js';
import * as touch from './touch.js';
import * as air from './air.js';
import {landmark} from './landmarks.js';
import {frontLeaf} from './parts.js';
const V=THREE.Vector3,E=new THREE.Euler(0,0,0,'YXZ'),QU=new THREE.Quaternion(),MX=new THREE.Matrix4(),PO=new V(),SC=new V(),CO=new THREE.Color();
const GCOL=new Map(),lin=h=>{let c=GCOL.get(h);if(!c)GCOL.set(h,c=new THREE.Color(h));return c;};
const MAXA=2.3,MAXZ=30; // widest screen and farthest camera the strips are made for
export function createWorld(ctx){const gfx=ctx.gfx;let last=null;
 function build({biome='canopy',seed=1,length=60,garden=[]}={}){
  const group=new THREE.Group();group.name='world:'+biome;const r=rng(seed+biome),strips=[],own=[],fronts=[],ticks=[],hooks={},low=gfx.quality==='low';
  const W={r,seed,length,group,low,kit:air,lin,quality:gfx.quality,U,
   // places along a strip: z in [far,near], one thing every so many metres
   grove({z,every,tag='',jz=1,min=46}){const g=rng(seed+biome+tag+z),[far,near]=z,Pm=(MAXZ-far)*.77*MAXA*1.05+14,n=Math.max(1,Math.ceil(Pm/every)),l=[];for(let i=0;i<n;i++)l.push({x:(i+.5+(g()-.5)*.7)*every,z:near+(far-near)*(jz?((i*.618+g()*.35)%1):.5),s:g(),t:g(),k:i});return{l,every,far,near,n,min};},
   strew(gr,geo,mo,k,put,o={}){const n=gr.n*k,m=mat({WRAP:1,...mo}),im=new THREE.InstancedMesh(geo,m,n);let c=0;const P={};for(const s of gr.l)for(let j=0;j<k;j++){P.x=s.x;P.y=0;P.z=s.z;P.sx=P.sy=P.sz=1;P.rx=P.ry=P.rz=0;P.c='#ffffff';P.v=.24;P.k=1;put(P,s,j,r);E.set(P.rx,P.ry,P.rz);MX.compose(PO.set(P.x,P.y,P.z),QU.setFromEuler(E),SC.set(P.sx,P.sy,P.sz));im.setMatrixAt(c,MX);const q=(1-P.v/2+r()*P.v)*P.k;CO.copy(typeof P.c==='string'?lin(P.c):P.c);CO.setRGB(CO.r*q*(.94+r()*.12),CO.g*q,CO.b*q*(.94+r()*.12),THREE.LinearSRGBColorSpace);im.setColorAt(c,CO);c++;}
    im.frustumCulled=false;im.receiveShadow=!!mo.shade;im.renderOrder=o.order??Math.round(-gr.near);group.add(im);strips.push({gr,k,m:im,p:m.uniforms.uP,extra:!!o.extra});own.push(m);
    if(o.mirror){const mm=mat({WRAP:1,...mo,MIRROR:1}),i2=new THREE.InstancedMesh(o.mirrorGeo||geo,mm,n);i2.instanceMatrix=im.instanceMatrix;i2.instanceColor=im.instanceColor;i2.frustumCulled=false;i2.renderOrder=im.renderOrder+40;group.add(i2);strips.push({gr,k,m:i2,p:mm.uniforms.uP,extra:o.mirror==='extra'});own.push(mm);}
    return im;},
   // quads made of air that wrap in the same way
   veil(kind,gr,k,put,o={}){const m=air[kind](gr.n*k,(i,A,a,B,b,K,c)=>{const s=gr.l[Math.floor(i/k)];const q={x:s.x,y:0,z:s.z,seed:r(),w:1,h:1,e:0,f:0,c:'#ffffff',k:1};put(q,s,i%k,r);A[a]=q.x;A[a+1]=q.y;A[a+2]=q.z;A[a+3]=q.seed;B[b]=q.w;B[b+1]=q.h;B[b+2]=q.e;B[b+3]=q.f;const l=lin(q.c);K[c]=l.r*q.k;K[c+1]=l.g*q.k;K[c+2]=l.b*q.k;},o);m.renderOrder=o.order??100-gr.near;group.add(m);strips.push({gr,k,m,geo:m.geometry,p:m.material.uniforms.uP,extra:!!o.extra});own.push(m.material,m.geometry);return m;},
   put(geo,mo,o={}){const m=mat(mo),e=new THREE.Mesh(geo,m);e.receiveShadow=!!mo.shade;if(o.at)e.position.set(...o.at);if(o.s)e.scale.setScalar(o.s);if(o.ry)e.rotation.y=o.ry;if(o.rz)e.rotation.z=o.rz;group.add(e);own.push(m);return e;},
   air(m,order=150){m.renderOrder=order;group.add(m);own.push(m.material,m.geometry);return m;},
   // big soft leaves right in front of the lens; they follow the top and the bottom edge of the picture
   front(hex,{z=5,scale=1}={},mo={}){for(const s of[1,-1])for(const k of[0,1]){const gr=W.grove({z:[z-.8,z+.8],every:k?6.3:7.7,tag:'front'+s+k,min:26});const uc=u(0);const m=W.strew(gr,frontLeaf(k),{FRONT:1,SWAY:1,NOFOG:1,GROW:1,uCY:uc,...mo},1,(p,q)=>{p.rz=(s>0?Math.PI:0)+(q.t-.5)*.7;const e=scale*(.7+q.s*.7);p.sx=p.sy=p.sz=e;p.c=hex;p.v=.5;},{order:300});m.layers.set(1);fronts.push({uc,s,z,g:m.material.uniforms.uGrow});}},
   still(geo,mo,n,put){const m=mat(mo),im=new THREE.InstancedMesh(geo,m,n),P={};for(let i=0;i<n;i++){P.x=P.y=P.z=0;P.sx=P.sy=P.sz=1;P.rx=P.ry=P.rz=0;P.c='#ffffff';put(P,i,r);E.set(P.rx,P.ry,P.rz);im.setMatrixAt(i,MX.compose(PO.set(P.x,P.y,P.z),QU.setFromEuler(E),SC.set(P.sx,P.sy,P.sz)));const q=.9+r()*.2;CO.copy(lin(P.c)).multiplyScalar(q);im.setColorAt(i,CO);}im.frustumCulled=false;group.add(im);own.push(m,im);return im;},
   wet(k){U.uWet.value=k;},water(y){U.uWater.value=y;},
   air_specks:o=>air.specks(low?Math.round(o.n*.5):o.n,o),air_rain:n=>air.rain(low?Math.round(n*.45):n),
   air_water(){const m=air.water(),s=gfx.sky.material.uniforms;for(const k of['hor','mid','top'])m.material.uniforms[k]=s[k];return m;},
   butterflies(n){const m=air.butterflies(n);W.air(m,180);},
   tick(f){ticks.push(f);},AW,mix(v){if(v<=0&&!W.from)return;W.from??=gfx.mood;gfx.mixMood(W.from,'awake',v);},sprout(l){for(const m of l)m.userData.off=true;return l;},hook(o){Object.assign(hooks,o);}};U.uWet.value=0;U.uClear.value.w=0;AW.value.set(0,0,0,0);touch.setBark({heart:'pale',roots:'night',canyon:'stone'}[biome]||'wood');
  gfx.drain=biome==='nest'?1.8:1;BIOMES[biome](W);
  // the child's own finds, growing on mossy boughs beside the way (in the nest, round the bough itself)
  const made=[];garden.slice(-24).forEach((p,i)=>{const pl=touch.plant(p);if(biome==='nest'){const k=garden.length>1?i/(Math.min(24,garden.length)-1):.5;pl.position.set(-5.6+k*11.2,-.1,-.95-.25*(i%2));pl.scale.setScalar(.85);}
   else{const n=Math.min(24,garden.length),x=6+(length-10)*(i+.5)/n,y=-.6+Math.sin(i*2.1)*1.1,b=touch.branch([{x:x-1.1,y,z:-3.4},{x:x+1.1,y:y+.1,z:-3.4}],.24);pl.position.set(x,y-.04,-3.4);pl.scale.setScalar(1.25);group.add(b);made.push(b);}group.add(pl);made.push(pl);});
  gfx.scene.add(group);
  // give every strip only as many things as this screen can see
  let ka=0,kz=0,kq='',kv=0;function fit(){const c=gfx.camera,z=Math.ceil(c.position.z/2);if(c.aspect===ka&&z===kz&&gfx.quality===kq&&c.fov===kv)return;ka=c.aspect;kz=z;kq=gfx.quality;kv=c.fov;const T=Math.tan(c.fov*Math.PI/360)*2*Math.min(c.aspect,MAXA),lo=gfx.quality==='low';for(const s of strips){const g=s.gr,vis=(Math.min(MAXZ,c.position.z+1)-g.far)*T+13,n=Math.min(g.n,Math.max(Math.ceil(Math.max(vis,g.min)/g.every),1));s.p.value=n*g.every;const k=n*s.k;if(s.geo)s.geo.instanceCount=k;else s.m.count=k;s.m.visible=!(lo&&s.extra)&&!s.m.userData.off;}}
  const api={group,biome,
   // tall things step aside around x, in front of z and (wider) behind it, so that what stands there is seen against the sky. No argument: nothing is moved
   clear(x,hw=10,z=-30){if(x==null)U.uClear.value.w=0;else U.uClear.value.set(x,hw,z,1);},
   bloom(v){hooks.bloom?.(v);kq='';},wake(x){hooks.wake?.(x);},mood:BIOME_MOOD[biome],strips,update(dt=0,x){fit();const c=gfx.camera;const e=c.matrixWorld.elements,py=-e[9]/Math.max(.2,e[10]);for(const f of fronts){const d=c.position.z-f.z;const h=d*Math.tan(c.fov*Math.PI/360);f.uc.value=c.position.y+d*py+f.s*h*1.02;f.g.value=h*(f.s>0?.42:.3);}for(const f of ticks)f(dt,x??c.position.x);},
   dispose(){U.uClear.value.w=0;gfx.scene.remove(group);for(const s of strips)s.m.dispose?.();for(const m of own)m.dispose?.();group.traverse(o=>o.userData?.dispose?.());}};
  api.update(0,0);last=api;return api;}
 return{build,BIOME_MOOD,bloom(v){last?.bloom(v);},wake(x){last?.wake(x);},branch:touch.branch,blossom:touch.blossom,leafWall:touch.leafWall,lantern:touch.lantern,mote:touch.mote,echo:touch.echo,plant:touch.plant,perch:touch.perch,landmark};}
