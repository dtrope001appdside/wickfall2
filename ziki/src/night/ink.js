// Light as a liquid: a small square of colour that drifts, spreads and fades. The room throws it on the walls, a finger pours more in.
import * as THREE from 'three';
const N=72;
export function createInk(){
 const a=new Float32Array(N*N*3),b=new Float32Array(N*N*3),px=new Uint8Array(N*N*4),tex=new THREE.DataTexture(px,N,N);tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;let A=a,B=b,T=0,acc=0;
 const I={tex,
  clear(){A.fill(0);B.fill(0);},
  // x,y 0..1; r a share of the square; k how much
  pour(x,y,r,c,k){const X=x*N,Y=y*N,R=Math.max(1.5,r*N),x0=Math.max(1,X-R*2|0),x1=Math.min(N-2,X+R*2|0),y0=Math.max(1,Y-R*2|0),y1=Math.min(N-2,Y+R*2|0);
   for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const w=Math.exp(-((i-X)**2+(j-Y)**2)/(R*R))*k,o=(j*N+i)*3;A[o]=Math.min(1.5,A[o]+c.r*w);A[o+1]=Math.min(1.5,A[o+1]+c.g*w);A[o+2]=Math.min(1.5,A[o+2]+c.b*w);}},
  update(dt,keep=.93,flow=1){acc+=dt;if(acc<1/30)return;const d=Math.min(acc,.1);acc=0;T+=d;const fade=Math.pow(keep,d),v=5.2*flow*d,t=T*.11;
   for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const u=i/N*6.28,w=j/N*6.28; // slow eddies: the turn of a smooth hill, so nothing piles up
     const vx=Math.cos(w*1.5+t*1.3+Math.sin(u+t))*.75+Math.cos(w*3.1-t*1.7+u)*.35,vy=Math.sin(u*1.4-t+Math.cos(w*1.2-t*.7))*.75+Math.sin(u*2.7+t*1.4-w)*.35;
     let x=i-vx*v,y=j-vy*v;x=x<1?1:x>N-2.01?N-2.01:x;y=y<1?1:y>N-2.01?N-2.01:y;const xi=x|0,yi=y|0,fx=x-xi,fy=y-yi,o=(j*N+i)*3,p=(yi*N+xi)*3,q=p+N*3;
     for(let c=0;c<3;c++){const s=(A[p+c]*(1-fx)+A[p+3+c]*fx)*(1-fy)+(A[q+c]*(1-fx)+A[q+3+c]*fx)*fy;const n=(A[o-3+c]+A[o+3+c]+A[o-N*3+c]+A[o+N*3+c])*.25;B[o+c]=(s*.965+n*.035)*fade;}}
   [A,B]=[B,A];for(let i=0,k=0,m=0;i<N*N;i++,k+=3,m+=4){px[m]=Math.min(255,Math.sqrt(A[k]/1.5)*255);px[m+1]=Math.min(255,Math.sqrt(A[k+1]/1.5)*255);px[m+2]=Math.min(255,Math.sqrt(A[k+2]/1.5)*255);px[m+3]=255;}tex.needsUpdate=true;},
  dispose(){tex.dispose();}};return I;}
