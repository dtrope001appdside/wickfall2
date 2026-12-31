// Only what the eye can see is drawn. The way is made of pools (one shape, many copies); each keeps all its copies here and gives the graphics card
// just those inside the view, near ones in full, far ones in a simpler shape, and throws shadows only from what stands close to Ziki.
// The same is done for what stands round the world (the backdrop). Nothing is hidden above or below, so that rolling and swaying never uncovers a hole.
import * as THREE from 'three';
import {U} from '../gfx/shade.js';
const {abs,max,min,sqrt,tan,cos,sin,atan2,PI}=Math,M4=new THREE.Matrix4(),S0=new THREE.Sphere(),V0=new THREE.Vector3(),SHADE=13,LOOSE=2.5;
// ---- the eye: two side walls and what lies behind it, a little wider than the picture
export function createEye(camera){// open: for tests, everything is seen
 const e={x:0,y:0,z:0,rx:1,ry:0,rz:0,fx:0,fy:0,fz:-1,t:1,k:1,bx:0,by:0,c:1,s:0,px:0,py:0,pz:0,moved:true,open:false,cut:1/* below 1 what has an end ends sooner */,near:1/* below 1 the simple shapes start closer */};const last={x:1e9,z:0,yaw:0,rx:0,rz:0,t:0,y:0};
 // root: what slides and turns under the camera. Gives back whether it is time to look again
 e.look=(root,force)=>{camera.updateMatrixWorld();const m=camera.matrixWorld.elements,yaw=root.rotation.y,t=tan(camera.fov*PI/360)*camera.aspect*1.05;
  const far=abs(root.position.x-last.x)+abs(root.position.z-last.z)+abs(m[12]-last.y),turn=abs(yaw-last.yaw)+abs(m[0]-last.rx)+abs(m[2]-last.rz);e.moved=force||far>1.2||turn>.012||abs(t-last.t)>.03;if(!e.moved)return false;
  last.x=root.position.x;last.z=root.position.z;last.y=m[12];last.yaw=yaw;last.rx=m[0];last.rz=m[2];last.t=t;
  e.x=m[12];e.y=m[13];e.z=m[14];e.rx=m[0];e.ry=m[1];e.rz=m[2];e.fx=-m[8];e.fy=-m[9];e.fz=-m[10];e.t=t;e.k=sqrt(1+t*t);e.bx=U.uBend.value.x;e.by=U.uBend.value.y;e.c=cos(yaw);e.s=sin(yaw);e.px=root.position.x;e.py=root.position.y;e.pz=root.position.z;return true;};
 // a ball in the scene: is any of it in the picture?
 e.sees=(X,Y,Z,r)=>{if(e.open)return true;const a=X-e.x,b=Y-e.y,c=Z-e.z,f=a*e.fx+b*e.fy+c*e.fz;return f>-r&&abs(a*e.rx+b*e.ry+c*e.rz)<=max(f,0)*e.t+r*e.k;};
 return e;}
const inst=(geo,mat,cap,o,tint)=>{const m=new THREE.InstancedMesh(geo,mat,cap);m.frustumCulled=false;m.receiveShadow=o.receive!==false;m.layers.set(o.layer||0);m.renderOrder=o.order||0;m.count=0;m.visible=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(tint){m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);m.instanceColor.setUsage(THREE.DynamicDrawUsage);}return m;};
// a set of copies never moves by itself: it shares the place of what it hangs on, and nobody has to reckon it out again in every picture
const NOP=()=>{};export const still=(m,root)=>{m.matrixAutoUpdate=m.matrixWorldAutoUpdate=false;m.matrixWorld=root.matrixWorld;m.updateMatrixWorld=NOP;return m;};
const up=(a,n)=>{a.clearUpdateRanges();a.addUpdateRange(0,n);a.needsUpdate=true;};
const triOf=g=>(g.index?g.index.count:g.attributes.position.count)/3;
// one mesh and the list of copies it shows
class Show{constructor(root,geo,mat,cap,o,tint){this.m=inst(geo,mat,cap,o,tint);this.l=new Int32Array(cap).fill(-1);this.n=0;this.was=0;this.near=0;this.diff=true;this.on=true;this.seen=false;root.add(still(this.m,root));if(o.phase)this.m.onAfterRender=()=>{this.seen=true;};
  if(o.cast){const s=this;this.m.onBeforeShadow=()=>{s.m.count=s.near;};this.m.onAfterShadow=()=>{s.m.count=s.was;};}}
 // a piece of one time only rests while the other one is here; it is drawn once in any case, so that the card has it ready
 show(on){this.on=on;this.m.visible=this.was>0&&(on||!this.seen);}
 begin(){this.n=0;this.diff=false;}
 add(i){const k=this.n++;if(this.l[k]!==i){this.l[k]=i;this.diff=true;}}
 end(M,C,dirty){const n=this.n,m=this.m;if(n!==this.was||this.diff||dirty){const a=m.instanceMatrix.array,l=this.l;for(let k=0;k<n;k++){const i=l[k]*16,j=k*16;for(let e=0;e<16;e++)a[j+e]=M[i+e];}if(n)up(m.instanceMatrix,n*16);if(C){const c=m.instanceColor.array;for(let k=0;k<n;k++){const i=l[k]*3,j=k*3;c[j]=C[i];c[j+1]=C[i+1];c[j+2]=C[i+2];}if(n)up(m.instanceColor,n*3);}}
  this.was=m.count=n;m.visible=n>0&&(this.on||!this.seen);}
 free(root){root.remove(this.m);this.m.dispose();}}
// a pool: slots are handed out section by section and given back with it. o: see docs/DASH.md; lo(): the simpler shape; loose: how far its points wander by themselves (m, at size 1)
export class Pool{constructor(root,geo,mat,o={}){this.root=root;this.geo=geo;this.mat=mat;this.o=o;this.end=o.end||0;this.cap=o.cap||64;this.used=0;this.live=0;this.free=[];this.phase=o.phase||0;this.on=true;this.dirty=false;this.tris=triOf(geo);
  if(!geo.boundingSphere)geo.computeBoundingSphere();const b=geo.boundingSphere;this.c=b.center.clone();this.r=b.radius+(o.loose||0);this.at=24*(o.far||1);this.kr=5*(o.far||1);
  this.M=new Float32Array(this.cap*16);this.B=new Float32Array(this.cap*4);this.C=o.tint?new Float32Array(this.cap*3).fill(1):null;this.a=new Show(root,geo,mat,this.cap,o,o.tint);this.b=null;this.lo=o.lo||null;this.gl=null;this.a.m.castShadow=!!o.cast;}
 show(on){this.on=on;this.a.show(on);this.b?.show(on);}
 // the simpler shape is modelled when there is time for it
 simple(){const f=this.lo;this.lo=null;if(!f)return;const g=this.gl=f();if(triOf(g)>this.tris*.75){g.dispose();this.gl=null;return;}this.tb=triOf(g);this.b=new Show(this.root,g,this.mat,this.cap,{...this.o,cast:false},this.o.tint);this.b.on=this.on;this.dirty=true;}
 grow(){const cap=this.cap*2,g=(a,n)=>{const b=new Float32Array(n).fill(1);b.set(a);return b;};this.M=g(this.M,cap*16);this.B=g(this.B,cap*4);if(this.C)this.C=g(this.C,cap*3);this.cap=cap;this.a.free(this.root);this.a=new Show(this.root,this.geo,this.mat,cap,this.o,this.o.tint);this.a.m.castShadow=!!this.o.cast;if(this.b){this.b.free(this.root);this.b=new Show(this.root,this.gl,this.mat,cap,{...this.o,cast:false},this.o.tint);this.b.on=this.on;}this.a.on=this.on;}
 set(i,mx,c){mx.toArray(this.M,i*16);V0.copy(this.c).applyMatrix4(mx);const j=i*4,B=this.B;B[j]=V0.x;B[j+1]=V0.y;B[j+2]=V0.z;B[j+3]=this.r*mx.getMaxScaleOnAxis();if(c&&this.C){this.C[i*3]=c.r;this.C[i*3+1]=c.g;this.C[i*3+2]=c.b;}this.dirty=true;}
 clear(i){this.B[i*4+3]=-1;this.free.push(i);this.live--;this.dirty=true;}
 // what the eye sees of it. Called when the eye has moved or the pool has changed
 look(e){if(!this.live){this.used=0;this.free.length=0;this.a.m.visible=false;if(this.b)this.b.m.visible=false;this.dirty=false;return;}
  const{a,b,B,used}=this,cast=this.o.cast,{c,s,px,py,pz,bx,by}=e,bend=2*(abs(bx)+abs(by));a.begin();b?.begin();
  for(let pass=cast?0:1;pass<2;pass++){for(let i=0,j=0;i<used;i++,j+=4){let r=B[j+3];if(r<0)continue;const x=B[j],z=B[j+2];let X=c*x+s*z+px,Y=B[j+1]+py;const Z=c*z-s*x+pz;
    if(cast){const near=abs(X)<SHADE+r&&abs(Z)<SHADE+r&&r<30;if(near!==!pass)continue;if(!pass){a.add(i);continue;}}
    const q=max(e.z-Z-6,0);X+=bx*q*q;Y+=by*q*q;const R=r+LOOSE+bend*q*r;if(!e.sees(X,Y,Z,R)||this.end&&q>(this.end+r*(r<2.4?18:9))*e.cut)continue; // weak phones: what would be a few points of the picture is left out
    if(b&&!e.open){const d=e.z-Z;const far=(this.at+r*this.kr)*e.near;if(X*X+d*d>far*far){b.add(i);continue;}}a.add(i);}if(!pass)a.near=a.n;}
  // a few far ones beside near ones: one call for all of them is cheaper than two
  if(b&&a.n&&b.n&&b.n*(this.tris-this.tb)<1700){for(let k=0;k<b.n;k++)a.add(b.l[k]);b.n=0;}
  if(cast)a.m.castShadow=a.near>0;a.end(this.M,this.C,this.dirty);b?.end(this.M,this.C,this.dirty);this.dirty=false;}
 dispose(){this.a.free(this.root);if(this.b){this.b.free(this.root);}this.gl?.dispose();}}
// ---- what stands round the world. It never slides, only turns with the way.
const TAU=PI*2,wrap=a=>a-TAU*Math.floor(a/TAU);
export function*backdrop(group){const list=[],own=[];group.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(group.matrixWorld).invert(),old=group.matrixAutoUpdate;
 const each=[];group.traverse(o=>{if(o.isMesh&&o.geometry&&(!o.geometry.isInstancedBufferGeometry||o.userData.look))each.push(o);});let t0=performance.now();
 for(const o of each){if(performance.now()-t0>1){yield;t0=performance.now();}const g=o.geometry;if(o.userData.look){list.push(o.userData.look);continue;}
  if(!g.boundingSphere)g.computeBoundingSphere();M4.multiplyMatrices(inv,o.matrixWorld);
  if(o.isInstancedMesh){if(triOf(g)*o.count<1500)continue;const n=o.count,src=o.instanceMatrix.array.slice(0,n*16),col=o.instanceColor?.array.slice(0,n*3)||null,B=new Float32Array(n*4),m=new THREE.Matrix4();for(let i=0;i<n;i++){m.fromArray(src,i*16);S0.copy(g.boundingSphere).applyMatrix4(m).applyMatrix4(o.matrixWorld);S0.center.applyMatrix4(inv);B.set([S0.center.x,S0.center.y,S0.center.z,S0.radius*1.15+4],i*4);}
   const l=new Int32Array(n).fill(-1);let was=n;list.push(e=>{let k=0,d=false;for(let i=0;i<n;i++){const x=B[i*4],z=B[i*4+2];if(!e.sees(e.c*x+e.s*z,B[i*4+1],e.c*z-e.s*x,B[i*4+3]))continue;if(l[k]!==i){l[k]=i;d=true;}k++;}
    if(d||k!==was){const a=o.instanceMatrix.array,c=col&&o.instanceColor.array;for(let j=0;j<k;j++){const i=l[j];for(let q=0;q<16;q++)a[j*16+q]=src[i*16+q];if(c)for(let q=0;q<3;q++)c[j*3+q]=col[i*3+q];}if(k){up(o.instanceMatrix,k*16);if(c)up(o.instanceColor,k*3);}was=o.count=k;}});continue;}
  S0.copy(g.boundingSphere).applyMatrix4(M4);const D=Math.hypot(S0.center.x,S0.center.z),R=S0.radius;
  // one thing to one side: it is there or it is not. Its layer is taken away, so that whoever shows and hides it is not disturbed
  if(D>R*1.3+12){const mask=o.layers.mask,w=new THREE.Matrix4();list.push(e=>{w.copy(o.matrix);for(let p=o.parent;p&&p!==group;p=p.parent)w.premultiply(p.matrix);S0.copy(g.boundingSphere).applyMatrix4(w);const x=S0.center.x,z=S0.center.z;o.layers.mask=e.sees(e.c*x+e.s*z,S0.center.y,e.c*z-e.s*x,S0.radius*1.2+8)?mask:0;});continue;}
  // a ring of mountains in one piece: its triangles are put in order round the viewer, twice, so that any stretch of the ring is one run of the list
  if(!g.index||o.material.transparent||triOf(g)<3000||o.userData.moves)continue;const P=g.attributes.position,I=g.index.array,n=I.length/3,A=new Float32Array(n);let half=0,near=0;const an=[0,0,0];
  for(let t=0;t<n;t++){let mr=1e9;for(let k=0;k<3;k++){V0.fromBufferAttribute(P,I[t*3+k]).applyMatrix4(M4);an[k]=atan2(V0.x,-V0.z);mr=min(mr,Math.hypot(V0.x,V0.z));}if(mr<25)near++;let d1=an[1]-an[0],d2=an[2]-an[0];d1=atan2(sin(d1),cos(d1));d2=atan2(sin(d2),cos(d2));const lo=min(0,d1,d2),hi=max(0,d1,d2);A[t]=wrap(an[0]+(lo+hi)/2);half=max(half,(hi-lo)/2);}
  if(near||half>.5)continue;yield;const ord=Array.from(A.keys()).sort((a,b)=>A[a]-A[b]),J=new I.constructor(n*6),K=new Float32Array(n);ord.forEach((t,i)=>{K[i]=A[t];for(let k=0;k<3;k++)J[i*3+k]=J[(n+i)*3+k]=I[t*3+k];});g.setIndex(new THREE.BufferAttribute(J,1));g.setDrawRange(0,n*3);
  const find=a=>{let lo=0,hi=n;while(lo<hi){const m=lo+hi>>1;K[m]<a?lo=m+1:hi=m;}return lo;};
  list.push(e=>{const w=e.open?PI:Math.atan(e.t)+half+.14;if(w>PI*.95){g.setDrawRange(0,n*3);return;}const yaw=atan2(e.s,e.c),mid=atan2(e.fx,-e.fz)+yaw,a=wrap(mid-w),b=wrap(mid+w),i=find(a),j=find(b);g.setDrawRange(i*3,((b>=a?j:j+n)-i)*3);});}
 group.matrixAutoUpdate=old;return e=>{for(const f of list)f(e);};}
