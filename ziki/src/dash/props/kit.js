// The language of the way and the small modelling helpers all props share.
// JUMP is always a mint light on the top edge with arrows up. SLIDE is always red and cream with a hot under edge and arrows down.
// DODGE is always tall, with a pink lit face. Nothing else on the way uses these three.
import * as THREE from 'three';
import {Geo,C,M,mix,mul,noise,sat,sm,V} from '../../gfx/geo.js';
import '../../gfx/parts.js';
import {slab} from '../themes/ruin.js';
import {still} from '../cull.js';
export {Geo,C,M,mix,mul,noise,sat,sm,V,slab};
export const TAU=Math.PI*2;
export const JUMP=[.12,1.75,1.05],SLIDE=[2.2,.42,.2],DODGE=[2.1,.16,1.45],RED=C('#e01f2c'),CREAM=C('#fff0cf'),INK=C('#141021'),GOLD=C('#ffbe3c');
export const hex={jump:'#22f0b4',slide:'#ff5a3a',dodge:'#ff3fc4'};
export const build=f=>{const G=new Geo();f(G);return G.build();};
export const pts=l=>l.map(p=>new V(p[0],p[1],p[2]||0));
// a flat many-cornered plate that looks at the player
export const poly=(G,l,z,c,em=1)=>{let x=0,y=0;for(const p of l){x+=p[0]/l.length;y+=p[1]/l.length;}const u=em?2.5:.5,a=G.v(x,y,z,0,0,1,em?mul(c,1.2):c,u,.5),r=l.map(p=>G.v(p[0],p[1],z,0,0,1,c,u,.5));for(let i=0;i<r.length;i++)G.t(a,r[i],r[(i+1)%r.length]);return G;};
// a lit bar on a dark bed, so that it reads on any ground
export const lamp=(G,x,y,z,w,h,c,d=.05)=>{G.in(M(x,y,z-.03),q=>q.box(w+.14,h+.14,d,INK));G.in(M(x,y,z+.02),q=>q.box(w,h,d,c,1));return G;};
export const chev=(G,x,y,z,s,up,c)=>{const k=up?1:-1,t=.42;for(const e of[-1,1])poly(G,[[x,y+k*s*.5],[x+e*s*.75,y-k*s*.28],[x+e*s*.75,y-k*s*(.28+t)],[x,y+k*s*(.5-t)]],z,c);return G;};
// the jump edge: a light along the top, and an arrow up for every lane
export const lip=(G,w,y,z=.3,arrows=true)=>{lamp(G,0,y,z,w*2-.1,.2,JUMP,.16);if(arrows){const n=w>2?3:1;for(let i=0;i<n;i++){const X=(i-(n-1)/2)*2.3;poly(G,[[X-.52,y-.1],[X+.52,y-.1],[X+.52,y-.62],[X-.52,y-.62]],z+.01,INK,0);chev(G,X,y-.38,z+.04,.5,true,JUMP);}}return G;};
// slanting red and cream stripes on a panel, with the hot edge below
export const stripes=(G,x,y,z,w,h,{n=Math.round(w*3.2),edge=true,arrows=true,d=.1}={})=>{G.in(M(x,y,z-d*.5-.02),q=>q.box(w*2+.1,h*2+.1,d,INK));const W=w*2/n,sl=h*.9,cl=a=>Math.max(-w,Math.min(w,a));for(let i=-2;i<n+2;i++){const a=-w+i*W,c=((i%2)+2)%2?[1.05,.02,.04]:[1.3,1.08,.72],b=[cl(a-sl/2),cl(a+W-sl/2),cl(a+W+sl/2),cl(a+sl/2)];if(b[1]-b[0]<.001&&b[2]-b[3]<.001)continue;const q=[[b[0],-h],[b[1],-h],[b[2],h],[b[3],h]].map(p=>G.v(x+p[0],y+p[1],z,0,.1,1,mul(c,p[1]>0?1.06:.9),2.5,.5));G.q(...q);}
 if(edge)G.in(M(x,y-h-.07,z),q=>q.box(w*2,.17,.18,SLIDE,1));if(arrows){const m=w>2?3:1;for(let i=0;i<m;i++){const X=x+(i-(m-1)/2)*2.3;poly(G,[[X-.44,y+h*.9],[X+.44,y+h*.9],[X+.44,y-h*.2],[X,y-h*1.02],[X-.44,y-h*.2]],z+.015,INK,0);chev(G,X,y+.04,z+.03,.42,false,[2.3,1.5,.6]);}}return G;};
// the lit face of what has to be passed: two slanting eyes and a zigzag mouth. s: half width
export const face=(G,y,z,s=.8,k=0,x=0)=>{const P=(l)=>poly(G,l.map(([a,b])=>[x+a*s,y+b*s]),z,DODGE),D=(l)=>poly(G,l.map(([a,b])=>[x+a*s,y+b*s]),z-.015,INK,0);
 for(const e of[-1,1]){D([[e*.08,.0],[e*.98,.62],[e*.98,-.02],[e*.5,-.2]]);P([[e*.2,.05],[e*.88,.46],[e*.86,.06],[e*.5,-.08]]);}
 if(k===0){D([[-.86,-.42],[.86,-.42],[.7,-.98],[-.7,-.98]]);for(let i=0;i<4;i++){const a=-.66+i*.44;P([[a-.19,-.52],[a+.19,-.52],[a,-.86]]);}}
 else if(k===1){D([[-.62,-.38],[.62,-.38],[.8,-.92],[-.8,-.92]]);P([[-.5,-.48],[.5,-.48],[.64,-.6],[-.64,-.6]]);P([[-.6,-.7],[.6,-.7],[.62,-.82],[-.62,-.82]]);}
 else{D([[-.5,-.45],[.5,-.45],[.34,-1.05],[-.34,-1.05]]);P([[-.36,-.54],[.36,-.54],[0,-.94]]);}return G;};
export const rails=(G,x,y0,y1,z)=>{for(const e of[-1,1])lamp(G,e*x,(y0+y1)/2,z,.09,y1-y0,DODGE,.1);return G;};
// a six-sided crystal, flat faces
export const cry=(G,x,y,z,h,r,rx,rz,a,b,em=0,n=6)=>G.in(M(x,y,z,rx,0,rz),q=>{const c=k=>mix(a,b,k),t=h*.72;for(let i=0;i<n;i++){const p=i/n*TAU+.3,s=(i+1)/n*TAU+.3,m=(p+s)/2,X=Math.cos,Y=Math.sin,sh=.72+.42*noise(i*3.1,x*2+h,z),N=[X(m),.12,Y(m)],u=em?2.5:0;const w=[q.v(X(p)*r*.8,0,Y(p)*r*.8,...N,mul(c(0),sh),u),q.v(X(s)*r*.8,0,Y(s)*r*.8,...N,mul(c(0),sh),u),q.v(X(s)*r,t,Y(s)*r,...N,mul(c(.7),sh),u),q.v(X(p)*r,t,Y(p)*r,...N,mul(c(.7),sh),u)];q.q(...w);const N2=[X(m),.8,Y(m)];q.t(q.v(X(p)*r,t,Y(p)*r,...N2,mul(c(.75),sh*1.15),u),q.v(X(s)*r,t,Y(s)*r,...N2,mul(c(.75),sh*1.15),u),q.v(0,h,0,...N2,mul(c(1),sh*1.25),u));}});
// a beam lying across the way
export const log=(G,w,y,z,r,c,{rad=10,seg=8,wob=0,cap=true}={})=>G.tube([new V(-w,y,z),new V(w,y,z)],(t,a)=>r*(1+wob*(noise(t*9,a*1.3,w)-.5)),{rad,seg,c,cap,uv:[2,1]});
export const hoop=(G,x,y,z,r,w,c,em=0,rad=12)=>G.in(M(x,y,z,0,0,Math.PI/2),q=>q.lathe([[r*.96,-w],[r,-w*.8],[r,w*.8],[r*.96,w]],{rad,u:em?2.02:0,c:()=>c}));
export const ropeOf=(G,a,b,r,c,sag=0)=>G.tube([new V(...a),new V((a[0]+b[0])/2,(a[1]+b[1])/2-sag,(a[2]+b[2])/2),new V(...b)],()=>r,{rad:4,seg:sag?6:2,c:t=>mul(c,.85+.3*((t*14|0)%2)),cap:false});
export const leafy=(G,x,y,z,n,s,a,b,down=0)=>{for(let i=0;i<n;i++){const k=i/n*TAU+x;G.in(M(x,y,z,.7+.5*noise(i,x)+down,k,0,s*(.8+.5*noise(i*3,y))),q=>q.leaf({len:1,wid:.42,seg:2,bend:.5,c0:a,c1:b,s1:.12}));}return G;};
// many copies, written anew every frame. Everything on the way that moves or can be gone is one of these
const o3=new THREE.Vector3(),qq=new THREE.Quaternion(),s3=new THREE.Vector3(),ee=new THREE.Euler(0,0,0,'YXZ'),LM=new THREE.Matrix4();
const sendAll=(a,n)=>{a.clearUpdateRanges();a.addUpdateRange(0,n);a.needsUpdate=true;};
export class Dyn{constructor(root,geo,mat,{cap=16,cast=false,receive=true,layer=0,order=0,tint=false,extra=0}={}){this.root=root;this.cap=cap;this.n=0;const m=this.m=new THREE.InstancedMesh(geo,mat,cap);m.frustumCulled=false;m.castShadow=cast;m.receiveShadow=receive;m.layers.set(layer);m.renderOrder=order;m.count=0;m.visible=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(tint)m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);
  this.x=[];for(let i=0;i<extra;i++){const a=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);a.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('x'+i,a);this.x.push(a);}root.add(still(m,root));}
 begin(){this.n=0;}
 // base matrix times place, turn and size
 add(B,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){if(this.n>=this.cap)return -1;ee.set(rx,ry,rz);LM.compose(o3.set(x,y,z),qq.setFromEuler(ee),s3.set(sx,sy,sz)).premultiply(B);LM.toArray(this.m.instanceMatrix.array,this.n*16);return this.n++;}
 set(k,i,a,b,c,d){if(i<0)return;const l=this.x[k].array,j=i*4;l[j]=a;l[j+1]=b;l[j+2]=c;l[j+3]=d;}
 colour(i,c){if(i<0)return;const l=this.m.instanceColor.array;l[i*3]=c[0];l[i*3+1]=c[1];l[i*3+2]=c[2];}
 end(){const m=this.m;m.count=this.n;m.visible=this.n>0;const n=this.n;if(n){sendAll(m.instanceMatrix,n*16);if(m.instanceColor)sendAll(m.instanceColor,n*3);for(let i=0;i<this.x.length;i++)sendAll(this.x[i],n*4);}}
 dispose(){this.root.remove(this.m);this.m.dispose();}}
