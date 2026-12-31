// What a guardian leaves of a world: statues and kerb stones of the way that really fly off, a road of slabs that rises for its paws and
// crumbles behind it, and a wall of blocks that it runs through.
import * as THREE from 'three';
import {BGeo,noise,createCrowd,palette} from './kit.js';
import {fwd,right,heightAt,WORLDS} from '../path.js';
import {clamp} from '../../core/util.js';
const {sin,cos,PI,max,min,abs,floor}=Math,V3=THREE.Vector3;
// ---- things of the world itself: the copy in its pool is taken and thrown
// nothing that flies may fill the picture: the nearer it comes to the eye the smaller it is drawn. m: its place, r: its size, k: how much of the picture it may take
const EYE=new V3(),AT=new V3(),RIM=(root,cam)=>{EYE.copy(cam.position);root.worldToLocal(EYE);},small=(x,y,z,r,k)=>{const d=AT.set(x,y,z).distanceTo(EYE);return d<1.4?0:min(1,k*(d-1.2)/r);};
export function createWreck(low,{puffs,chunks},root,cam){const N=low?7:14,L=Array.from({length:N},()=>({p:null,i:0,t:9,m:new THREE.Matrix4(),c:new V3(),o:new V3(),v:new V3(),w:new V3()})),X=new THREE.Matrix4(),Y=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),one=new V3(1,1,1),at=new V3();let live=0;const JUNK=/glow|halo|mist|spray|shaft|flies|fall|foam|curtain/;
 return{
  // all that stands d0..d1 metres along the way and x0..x1 metres to that side. low: kerb stones too
  hit(V,S,d0,d1,side,x0,x1,{kerb=false,sp=1,top=9,toRoot=null}={}){const f=fwd(S.h),r=right(S.h),pre=WORLDS[S.world]+'.';let n=0;d1=min(d1,S.d0+S.len-(S.turn?9:0));if(d1<=d0)return 0;
   for(const[name,p]of V.pools){if(!name.startsWith(pre)||!p.live)continue;const B=p.B;for(let i=0,j=0;i<p.used;i++,j+=4){const R=B[j+3];if(R<0||R>6.6)continue;const a=B[j]-S.ox,b=B[j+2]-S.oz,k=a*f[0]+b*f[1]+S.d0;if(k<d0||k>d1)continue;const x=(a*r[0]+b*r[1])*side;if(x<x0||x>x1)continue;const y=B[j+1]-heightAt(S,k);if(y>top||(kerb?y<-6||R>5.2:y<-1.2||R<1.3))continue;
     if(JUNK.test(name)){B[j+3]=-1;p.dirty=true;continue;}const o=L.find(o=>!o.p);if(!o)return n;o.p=p;o.i=i;o.t=0;o.m.fromArray(p.M,i*16);o.c.set(B[j],B[j+1],B[j+2]);o.o.set(0,0,0);const u=side*(5+Math.random()*7)*sp,g=(9+Math.random()*9)*sp;o.v.set(r[0]*u+f[0]*g,(8+Math.random()*7)*sp,r[1]*u+f[1]*g);o.w.set((Math.random()-.5)*9,(Math.random()-.5)*7,(Math.random()-.5)*9);live++;n++;this.last.set(k,x*side,y);}}
   return n;},last:new V3(),
  // what leans in over the way at the height of the tail is gone before Ziki flies there (arches, which stand over the middle, stay)
  sweep(V,S,d0,d1){const f=fwd(S.h),r=right(S.h),pre=WORLDS[S.world]+'.';for(const[name,p]of V.pools){if(!name.startsWith(pre)||!p.live)continue;const B=p.B;for(let i=0,j=0;i<p.used;i++,j+=4){const R=B[j+3];if(R<1||R>12)continue;const a=B[j]-S.ox,b=B[j+2]-S.oz,k=a*f[0]+b*f[1]+S.d0;if(k<d0||k>d1)continue;const x=abs(a*r[0]+b*r[1]),y=B[j+1]-heightAt(S,k);if(x>3.4&&x-R*.8<3.6&&y+R*.8>3.5&&y<9){B[j+3]=-1;p.dirty=true;}}}},
  // for a view from the side: what stands there is taken away
  clearSide(V,S,d0,d1,side,x0,x1){const f=fwd(S.h),r=right(S.h),pre=WORLDS[S.world]+'.';for(const[name,p]of V.pools){if(!name.startsWith(pre)||!p.live)continue;const B=p.B;for(let i=0,j=0;i<p.used;i++,j+=4){const R=B[j+3];if(R<.25||R>40)continue;const a=B[j]-S.ox,b=B[j+2]-S.oz,k=a*f[0]+b*f[1]+S.d0;if(k<d0||k>d1+R)continue;const x=(a*r[0]+b*r[1])*side,y=B[j+1]-heightAt(S,k);if(x<x0||x>x1||y+R*.8<1.5)continue;B[j+3]=-1;p.dirty=true;}}},
  // the guardian gallops with Ziki on its back: what hangs over the way d0..d1 metres on flies up and forward; what is too big is taken away when it has passed Ziki
  crash(V,S,d0,d1){const f=fwd(S.h),r=right(S.h),pre=WORLDS[S.world]+'.';let n=0;for(const[name,p]of V.pools){if(!name.startsWith(pre)||!p.live)continue;const B=p.B;for(let i=0,j=0;i<p.used;i++,j+=4){const R=B[j+3];if(R<.5||R>22)continue;const a=B[j]-S.ox,b=B[j+2]-S.oz,k=a*f[0]+b*f[1]+S.d0;if(k<d0-9||k>d1)continue;const x=a*r[0]+b*r[1],y=B[j+1]-heightAt(S,k);if(abs(x)-R*.62>3.1||y+R*.75<4.6||y-R>12||y<1.2)continue;
     if(R>6.6||JUNK.test(name)){if(k<d0-1.5){B[j+3]=-1;p.dirty=true;}continue;}if(k<d0)continue;const o=L.find(o=>!o.p);if(!o){B[j+3]=-1;p.dirty=true;continue;}o.p=p;o.i=i;o.t=0;o.m.fromArray(p.M,i*16);o.c.set(B[j],B[j+1],B[j+2]);o.o.set(0,0,0);const e=(x>=0?1:-1)*(6+Math.random()*8),g=26+Math.random()*12;o.v.set(r[0]*e+f[0]*g,11+Math.random()*8,r[1]*e+f[1]*g);o.w.set((Math.random()-.5)*9,(Math.random()-.5)*7,(Math.random()-.5)*9);live++;n++;this.last.set(k,x,y);}}return n;},
  tick(dt){if(!live)return;RIM(root,cam);for(const o of L){if(!o.p)continue;const p=o.p;if(p.B[o.i*4+3]<0){o.p=null;live--;continue;}o.t+=dt;o.v.y-=24*dt;o.o.addScaledVector(o.v,dt);if(o.t>1.5){p.B[o.i*4+3]=-1;p.dirty=true;o.p=null;live--;continue;}
    X.makeTranslation(-o.c.x,-o.c.y,-o.c.z).multiply(o.m);Y.compose(at.addVectors(o.c,o.o),Q.setFromEuler(E.set(o.w.x*o.t,o.w.y*o.t,o.w.z*o.t)),one.setScalar(small(at.x,at.y,at.z,p.B[o.i*4+3]||1,.13)));X.premultiply(Y);p.set(o.i,X,null);}},
  clear(){for(const o of L)o.p=null;live=0;}};}
// ---- the road that rises for it
const HL=1.75;
const roadGeo=()=>{const G=new BGeo(),n=(P,k)=>noise(P[0]*.9+k,P[1],P[2]*.9);G.box([0,-.45,0],[0,0,0],[3.0,.45,HL-.06],(k,ny,P)=>ny>.5?[.8*(.7+.5*n(P,1)),.25,0]:[0,.55+.3*k,0],{b:.16});for(const[x,y,z,s]of[[-1.6,-1.5,.2,1.2],[1.2,-1.9,-.3,1.5],[.1,-3,.1,1.1]])G.plate([x,y,z],[0,x,0],[s*1.1,s,s],k=>[0,.3+.35*k,0],{seed:x});for(const e of[-1,1])G.box([e*2.86,.06,0],[0,0,0],[.12,.09,HL*.9],()=>[0,0,1],{b:.04});return G.build();};
export function createRoad(root,low){const N=low?16:26,c=createCrowd(root,roadGeo(),0,N,{pal:true,grain:.7}),L=Array.from({length:N},()=>({k:null,S:null,d:0,m:0,y:-60,v:0,t:0,out:9,w:0,at:0}));let live=0,w=-1;c.visible=false;
 return{c,X:8.0,top:-.3,
  // it is needed around d on that side
  need(S,d,side,ahead=9,back=2.2){if(d>S.d0+S.len+3)return;for(let q=floor((d-back)/(HL*2));q*HL*2<d+ahead;q++){const at=q*HL*2+HL,k=q*2+(side>0?1:0);if(at<S.d0-1||at>S.d0+S.len+3)continue;const o=L[((k%N)+N)%N];if(o.k===k&&o.S===S&&o.out>8)continue;if(o.k===k&&o.S===S&&o.t<.6)continue;Object.assign(o,{k,S,d:at,m:side,y:-11-Math.random()*5,v:0,t:0,out:9,w:(Math.random()-.5)*.1,at:Math.random()*.1});live=1;}},
  // it gives way: everything, or what lies behind d
  drop(d=1e9){for(const o of L)if(o.k!=null&&o.out>8&&o.d<d)o.out=0;},
  paint(world,pal){if(w===world)return;w=world;palette(c.m,pal.top,pal.side,pal.trim,pal.glow,1);},
  tick(dt,T){if(!live){c.visible=false;return;}c.visible=true;live=0;for(let i=0;i<N;i++){const o=L[i];if(o.k==null){c.set(i,0,-300,0,0,0,0,0);continue;}live=1;o.t+=dt;if(o.out>8){if(o.t>o.at){const a=(this.top-o.y)*190-o.v*17;const h=min(dt,.03);o.v+=a*h;o.y+=o.v*h;}}else{o.out+=dt;if(o.out>.12){o.v=min(o.v,0)-26*dt;o.y+=o.v*dt;}if(o.y<-46){o.k=null;c.set(i,0,-300,0,0,0,0,0);continue;}}
    const S=o.S,f=fwd(S.h),r=right(S.h),k=o.d-S.d0,q=clamp(o.d,S.d0,S.d0+S.len),sl=Math.atan2(heightAt(S,min(q+1,S.d0+S.len))-heightAt(S,max(q-1,S.d0)),2),u=o.out<8?o.out:0;c.set(i,S.ox+f[0]*k+r[0]*this.X*o.m,heightAt(S,q)+o.y,S.oz+f[1]*k+r[1]*this.X*o.m,sl+u*o.w*7,-S.h*PI/2,o.w*(o.out<8?1+u*9:.35),1);}c.tick(T);},
  clear(){for(const o of L)o.k=null;live=0;c.visible=false;},dispose(){c.dispose();}};}
// ---- the wall of blocks
const blockGeo=()=>{const G=new BGeo();G.box([0,0,0],[0,0,0],[.5,.42,.62],(k,ny,P)=>{const n=.62+.5*noise(P[0]*2.3,P[1]*2.3+3,P[2]*2.3);return[n,n,n];},{b:.1});return G.build();};
const BL={0:['#a9a58a','#7f8a68','#8fb044'],1:['#8a4a3a','#5a3038','#ff9a3a'],2:['#9adcff','#7a8af0','#ffb0f4'],3:['#fff0d8','#e0c49a','#ffc04a'],4:['#c8b89a','#7a90a0','#c8643a'],5:['#ff7a6a','#ffd890','#8a5ad8']};
export function createWall(root,low,cam){const NX=low?7:9,NY=low?5:7,N=NX*NY,c=createCrowd(root,blockGeo(),0,N,{pal:false,grain:.8}),L=Array.from({length:N},()=>({p:new V3(),v:new V3(),w:new V3(),r:new V3()}));c.m.uniforms.uPal.value.identity();let mode=0,t=0,S=null,d=0,m=1,X0=6.4;c.visible=false;const p=new V3(),q=new V3();
 return{get mode(){return mode;},
  // it stands along the way (or, across: over its path) d metres on
  stand(S_,d_,side,world,{x=6.4,across=false,big=1}={}){S=S_;d=d_;m=side;X0=x;t=0;mode=1;const f=fwd(S.h),r=right(S.h),h0=heightAt(S,clamp(d,S.d0,S.d0+S.len)),P=BL[world];this.ry=-S.h*PI/2+(across?PI/2:0);this.f=f;this.r=r;this.big=big;for(let i=0;i<N;i++){const a=(i%NX-(NX-1)/2+(floor(i/NX)&1?.25:-.25))*1.26*big,y=floor(i/NX)*.86*big+.1,o=L[i],k=across?0:a,l=(across?X0+4*big+a:X0)*side;o.p.set(S.ox+f[0]*(d+k-S.d0)+r[0]*l,h0+y,S.oz+f[1]*(d+k-S.d0)+r[1]*l);o.r.set(0,0,0);o.h0=h0;c.color(i,P[(i*7+(i>>2))%3]);}},
  // it flies apart. fwd: metres a second along the way, out: away from it
  burst(along,out,up){if(mode!==1)return;mode=2;t=0;for(const o of L){const a=along*(.5+Math.random()*.8),b=m*out*(Math.random()*1.25-.12);o.v.set(this.f[0]*a+this.r[0]*b,up*(.25+Math.random()),this.f[1]*a+this.r[1]*b);o.w.set(Math.random()*12-6,Math.random()*10-5,Math.random()*12-6);}},
  tick(dt,T){if(!mode)return;t+=dt;c.visible=true;RIM(root,cam);const g=min(1,t/.16);if(mode===1&&t>2.5||mode===2&&t>2.6){mode=0;c.visible=false;return;}for(let i=0;i<N;i++){const o=L[i];if(mode===2){o.v.y-=20*dt;o.p.addScaledVector(o.v,dt);o.r.addScaledVector(o.w,dt);c.set(i,o.p.x,o.p.y,o.p.z,o.r.x,this.ry+PI/2+o.r.y,o.r.z,this.big*clamp((2.4-t)*3)*small(o.p.x,o.p.y,o.p.z,.8,.10));}else{const j=sin(t*70+i*3)*.03;c.set(i,o.p.x+j,o.p.y-(1-g)*6,o.p.z+j,0,this.ry+PI/2,0,this.big*small(o.p.x,o.p.y,o.p.z,.8,.16));}}c.tick(T);},
  clear(){mode=0;c.visible=false;},dispose(){c.dispose();}};}
