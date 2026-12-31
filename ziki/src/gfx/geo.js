// A small modelling kit. Everything in Ziki's world is modelled here in code: tubes, leaves, lumps and turned shapes,
// with a colour, a sway weight and a uv on every corner. uv.x >= 2 means "glows by itself".
import * as THREE from 'three';
import {rng} from '../core/util.js';
const V=THREE.Vector3, tmp=new V(), tn=new V(), nm=new THREE.Matrix3();
const col=new THREE.Color();
export const C=h=>{col.set(h);return[col.r,col.g,col.b];};
export const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
export const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const sat=x=>x<0?0:x>1?1:x, sm=(a,b,x)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x);};
export {sat,sm};
const h3=(x,y,z)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647-1234567);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
export function noise(x,y,z=0){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);let a=x-X,b=y-Y,c=z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 const l=(p,q,t)=>p+(q-p)*t,f=k=>l(l(h3(X,Y,Z+k),h3(X+1,Y,Z+k),a),l(h3(X,Y+1,Z+k),h3(X+1,Y+1,Z+k),a),b);return l(f(0),f(1),c);}
export const M=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(new V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new V(sx,sy,sz));

// a corner whose uv.x is 2 or more glows by itself (gfx/shade.js): paint coordinates of big things turn back before that
export const fold=x=>x>1.9?Math.max(-9,3.8-x):x;
export class Geo{
 constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.s=[];this.i=[];this.m=null;}
 in(m,f){const o=this.m;this.m=o?o.clone().multiply(m):m;f(this);this.m=o;return this;}
 v(x,y,z,nx,ny,nz,c,u=0,v=0,s=0){tmp.set(x,y,z);tn.set(nx,ny,nz);if(this.m){tmp.applyMatrix4(this.m);tn.applyNormalMatrix(nm.getNormalMatrix(this.m));}else tn.normalize();
  this.p.push(tmp.x,tmp.y,tmp.z);this.n.push(tn.x,tn.y,tn.z);this.c.push(c[0],c[1],c[2]);this.u.push(u,v);this.s.push(s);return this.s.length-1;}
 t(a,b,c){this.i.push(a,b,c);} q(a,b,c,d){this.i.push(a,b,c,a,c,d);}
 get tris(){return this.i.length/3;}
 build(){const g=new THREE.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new THREE.BufferAttribute(new Float32Array(a),k));f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('uv',this.u,2);f('aS',this.s,1);
  g.setIndex(this.s.length>65535?new THREE.BufferAttribute(new Uint32Array(this.i),1):new THREE.BufferAttribute(new Uint16Array(this.i),1));g.computeBoundingSphere();g.computeBoundingBox();return g;}

 // a tube along points. r(t,a) radius, c(t,a,ny) colour, s(t) sway
 tube(pts,r,{rad=8,seg=12,c,s=()=>0,uv=[3,1],cap=true,curve=null}={}){const cu=curve||(pts.length>2?new THREE.CatmullRomCurve3(pts,false,'centripetal'):new THREE.LineCurve3(pts[0],pts[1]));const len=cu.getLength();
  const P=new V(),T=new V(),N=new V(),B=new V(),last=new V();const rows=[];
  for(let i=0;i<=seg;i++){const t=i/seg;cu.getPointAt(t,P);cu.getTangentAt(t,T);if(!i){N.set(0,1,0);if(Math.abs(T.y)>.9)N.set(0,0,1);}N.addScaledVector(T,-N.dot(T)).normalize();B.crossVectors(T,N);
   const row=[];for(let j=0;j<=rad;j++){const a=j/rad*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),R=r(t,a);const nx=N.x*ca+B.x*sa,ny=N.y*ca+B.y*sa,nz=N.z*ca+B.z*sa;
    row.push(this.v(P.x+nx*R,P.y+ny*R,P.z+nz*R,nx,ny,nz,c(t,a,ny,P),-j/rad*uv[0],t*len*uv[1]*.25,s(t)));}rows.push(row);last.copy(P);}
  for(let i=0;i<seg;i++)for(let j=0;j<rad;j++)this.q(rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]);
  if(cap)for(const e of[0,1]){cu.getPointAt(e,P);cu.getTangentAt(e,T);const k=e?1:-1,m=this.v(P.x+T.x*k*r(e,0)*.4,P.y+T.y*k*r(e,0)*.4,P.z+T.z*k*r(e,0)*.4,T.x*k,T.y*k,T.z*k,mul(c(e,0,.5,P),1.15),.5,.5,s(e));const w=rows[e?seg:0];for(let j=0;j<rad;j++)e?this.t(m,w[j],w[j+1]):this.t(m,w[j+1],w[j]);}
  return this;}

 // a quick leaf for masses: folded along its rib, bent over its length. Base at origin, grows along +y, faces +z
 leaf({len=1,wid=.4,seg=2,fold=.18,bend=.25,c0,c1,s0=0,s1=0,nd=null,nk=.75,wf=null,rib=1.12}){const rows=[];
  for(let i=0;i<=seg;i++){const t=i/seg,w=(wf?wf(t):Math.sin(Math.PI*Math.pow(t,.8))*.98+.02)*wid*.5,y=t*len*(1-.12*bend*t),z=-bend*t*t*len,c=mix(c0,c1,t),s=s0+(s1-s0)*t;let n=[0,bend*t*1.6,1];if(nd)n=[nd[0]*nk+n[0]*(1-nk),nd[1]*nk+n[1]*(1-nk),nd[2]*nk+n[2]*(1-nk)];
   if(i===0||(i===seg&&!wf)){rows.push([this.v(0,y,z,n[0],n[1],n[2],c,.5,t,s)]);continue;}
   rows.push([this.v(-w,y,z+fold*w*1.6,n[0]-.35,n[1],n[2],mul(c,.92),0,t,s),this.v(0,y,z,n[0],n[1],n[2],mul(c,rib),.5,t,s),this.v(w,y,z+fold*w*1.6,n[0]+.35,n[1],n[2],mul(c,1.02),1,t,s)]);}
  for(let i=0;i<seg;i++){const a=rows[i],b=rows[i+1];if(a.length===1&&b.length===1)continue;if(a.length===1){this.t(a[0],b[1],b[0]);this.t(a[0],b[2],b[1]);}else if(b.length===1){this.t(a[0],a[1],b[0]);this.t(a[1],a[2],b[0]);}else{this.q(a[0],a[1],b[1],b[0]);this.q(a[1],a[2],b[2],b[1]);}}
  return this;}

 // one of the eight shapes a child can notice. Outline fan with a raised middle ring
 shape(name,{c0,c1,ce=null,size=1,cup=.16,bend=.15,s0=0,s1=0,full=true,em=0}){if(name==='zigzag')return this.bolt({c0,c1,ce,size,cup,bend,s0,s1,em});const o=outline(name),n=o.length,cy=name==='heart'?.5:name==='fan'?.62:name==='bell'?.55:name==='triangle'?.62:.5;const f=(x,y,k)=>{const r2=(x*x+(y-cy)*(y-cy));return[x*size,y*size*(1-.06*bend),(cup*(r2*1.6)-bend*y*y)*size];};
  const u=em?2:0;const cm=this.v(...f(0,cy),0,.1,1,mix(c0,c1,.55),u+.5,.5,(s0+s1)/2),A=[],B=[];
  for(const[x,y]of o){const t=sat(y);const c=mix(c0,c1,t);if(full){const p=f(x*.62,cy+(y-cy)*.62);A.push(this.v(...p,-x*.35,.1-(y-cy)*.35,1,mul(c,1.04),u+.5+x*.62,cy+(y-cy)*.62,s0+(s1-s0)*t));}const p=f(x,y);B.push(this.v(...p,-x*.8,.1-(y-cy)*.8,1,ce?mix(c,ce,.6):mul(c,.9),u+.5+x,y,s0+(s1-s0)*t));}
  for(let i=0;i<n;i++){const j=(i+1)%n;if(full){this.t(cm,A[i],A[j]);this.q(A[i],B[i],B[j],A[j]);}else this.t(cm,B[i],B[j]);}return this;}

 // the zigzag is a folded band, not a fan: five pairs of corners with a raised rib between them
 bolt({c0,c1,ce,size,cup,bend,s0,s1,em}){const u=em?2:0,P=[[-.02,0,.26,.12],[-.42,.36,.02,.36],[-.04,.55,.42,.53],[-.5,.72,-.03,.75],[.06,1.08,.32,.9]],R=P.map(([ax,ay,bx,by],i)=>{const t=i/4,c=mix(c0,c1,t),s=s0+(s1-s0)*t,z=(x,y)=>(cup*(x*x+(y-.5)*(y-.5))*1.2-bend*y*y)*size;const v=(x,y,h,nx,k)=>this.v(x*size,y*size,z(x,y)+h*size,nx,.1-(y-.5)*.3,1,k,u+.5+x*.5,y,s);const e=ce?mix(c,ce,.6):mul(c,.9);return[v(ax,ay,0,-.7,e),v((ax+bx)/2,(ay+by)/2,.05,0,mul(c,1.12)),v(bx,by,0,.7,e)];});
  for(let i=0;i<4;i++)for(const k of[0,1])this.q(R[i][k],R[i][k+1],R[i+1][k+1],R[i+1][k]);return this;}

 // turned shape: profile [[r,y],...] bottom to top
 lathe(pr,{rad=12,c,wob=0,s=()=>0,ribs=0,u=0,flat=false}={}){const rows=pr.map(([r,y],k)=>{const a=pr[Math.max(0,k-1)],b=pr[Math.min(pr.length-1,k+1)];let ny=-(b[0]-a[0]),nr=b[1]-a[1];const l=Math.hypot(ny,nr)||1;ny/=l;nr/=l;const row=[];for(let j=0;j<=rad;j++){const an=j/rad*Math.PI*2,q=1+wob*Math.sin(an*3+k)+(ribs?ribs*(j%2?1:-1):0);const ca=Math.cos(an),sa=Math.sin(an);row.push(this.v(ca*r*q,y,sa*r*q,ca*nr,ny,sa*nr,c(k/(pr.length-1),an,ny,j),u+j/rad*(u<1.99?1.98:2),y,s(k/(pr.length-1))));}return row;});
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<rad;j++)this.q(rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]);return this;}

 // a lump: soft (smooth) or cut (rock facets)
 lump({r=[1,1,1],d=1,amp=.2,f=1.4,seed=0,c,cut=false,s=0,step=0}={}){const g=new THREE.IcosahedronGeometry(1,d),a=g.attributes.position,map=new Map(),n=a.count,pt=[];
  const at=i=>{const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=1+amp*(noise(x*f+seed*7.3+9,y*f+3,z*f+seed)*2-1);let Y=y*k*r[1];if(step)Y=Math.round(Y/step)*step*.75+Y*.25;return[x*k*r[0],Y,z*k*r[2],x/r[0],y/r[1],z/r[2]];};
  for(let i=0;i<n;i+=3){const q=[at(i),at(i+1),at(i+2)];if(cut){const[A,B,D]=q,ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=D[0]-A[0],vy=D[1]-A[1],vz=D[2]-A[2];const N=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],l=Math.hypot(...N)||1;N[0]/=l;N[1]/=l;N[2]/=l;const id=q.map(e=>{const k=sat(e[1]/r[1]*.5+.5);const l2=Math.hypot(e[3],e[4],e[5]);const w=.72;return this.v(e[0],e[1],e[2],N[0]*w+e[3]/l2*(1-w),N[1]*w+e[4]/l2*(1-w),N[2]*w+e[5]/l2*(1-w),c(k,N[1],e),fold(e[0]*.3+e[2]*.3),e[1]*.3,s);});this.t(...id);}
   else{const id=q.map(e=>{const key=e.slice(0,3).map(x=>x.toFixed(3)).join();if(!map.has(key))map.set(key,this.v(e[0],e[1],e[2],e[3],e[4],e[5],c(sat(e[1]/r[1]*.5+.5),e[4],e),fold(e[0]*.3+e[2]*.3),e[1]*.3,s));return map.get(key);});this.t(...id);}}
  return this;}
}
// Outlines: base at (0,0), tip near (0,1), half width under .5
const cache={};
export function outline(n){if(cache[n])return cache[n];const o=[],T=Math.PI*2;const sym=l=>{const r=l.slice();for(let i=l.length-1;i>=0;i--)if(Math.abs(l[i][0])>1e-3)r.push([-l[i][0],l[i][1]]);return r;};let r;
 if(n==='round'){for(let i=0;i<14;i++){const a=-Math.PI/2+i/14*T;o.push([Math.cos(a)*.5,.5+Math.sin(a)*.5]);}r=o;}
 else if(n==='heart')r=sym([[0,.02],[.22,.2],[.42,.44],[.52,.68],[.46,.88],[.3,.99],[.13,.95],[0,.8]]);
 else if(n==='star'){for(let i=0;i<10;i++){const a=-Math.PI/2+i/10*T,q=i%2?.56:.25;o.push([Math.cos(a)*q,.5-Math.sin(a)*q]);}r=o.map(([x,y])=>[x,y]);}
 else if(n==='feather')r=sym([[0,0],[.05,.14],[.2,.2],[.15,.3],[.27,.38],[.19,.48],[.29,.57],[.19,.66],[.25,.75],[.13,.84],[.12,.92],[0,1.05]]);
 else if(n==='long')r=sym([[0,0],[.08,.16],[.15,.36],[.17,.55],[.13,.76],[.06,.93],[0,1.05]]);
 else if(n==='bell')r=sym([[0,0],[.14,.05],[.24,.2],[.28,.42],[.34,.62],[.5,.86],[.36,.9],[.24,1],[.12,.91],[0,1.02]]);
 else if(n==='fan')r=sym([[0,0],[.05,.18],[.3,.44],[.63,.7],[.61,.8],[.48,.86],[.42,.96],[.26,.95],[.16,1.04],[0,1]]);
 else if(n==='triangle')r=sym([[0,0],[.045,.03],[.19,.3],[.34,.58],[.5,.86],[.51,.94],[.45,.985],[.22,1],[0,1]]); // stands on its point, like the one in the notebook
 else if(n==='square')r=sym([[0,.02],[.2,.02],[.41,.02],[.48,.09],[.48,.3],[.48,.5],[.48,.7],[.48,.91],[.41,.98],[.2,.98],[0,.98]]);
 else r=sym([[0,1.04],[.1,.84],[.25,.6],[.37,.38],[.36,.2],[.22,.05],[0,0]].reverse()); // drop
 return cache[n]=r;}
export const SHAPES=['round','heart','star','feather','long','bell','fan','drop','square','triangle','zigzag'];
export {rng,V};
