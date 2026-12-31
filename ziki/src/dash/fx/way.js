// Light that lies on the way itself: the glowing lanes of the rage, and the ribbon of the chosen look behind Ziki. Two draw calls at most, only while they are lit.
import * as THREE from 'three';
import {raw} from '../../gfx/shade.js';
import {fwd,right,heightAt,laneX,bit,HALF} from '../path.js';
import {premult,BEND} from './pool.js';
const VS=`attribute vec4 q;varying vec4 w;uniform vec2 uLift;${BEND}void main(){w=q;vec4 p=modelMatrix*vec4(position,1.);p.xyz=bent(p.xyz);gl_Position=projectionMatrix*viewMatrix*p;gl_Position.z-=.0008*gl_Position.w;}`;
const NO=`float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}`;
const strip=(root,rows,cols,fs,un,ord)=>{const V=rows*cols*2,g=new THREE.BufferGeometry(),P=new Float32Array(V*3),Q=new Float32Array(V*4),I=[];for(let c=0;c<cols;c++)for(let i=0;i<rows-1;i++){const a=(c*rows+i)*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}g.setIndex(I);
 g.setAttribute('position',new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('q',new THREE.BufferAttribute(Q,4).setUsage(THREE.DynamicDrawUsage));const m=premult(raw(VS,fs,un)),o=new THREE.Mesh(g,m);o.frustumCulled=false;o.layers.set(1);o.renderOrder=ord;o.visible=false;root.add(o);
 return{g,m,o,P,Q,put(v,x,y,z,a,b,c,d){let i=v*3;P[i]=x;P[i+1]=y;P[i+2]=z;i=v*4;Q[i]=a;Q[i+1]=b;Q[i+2]=c;Q[i+3]=d;},done(){g.attributes.position.needsUpdate=true;g.attributes.q.needsUpdate=true;},dispose(){root.remove(o);g.dispose();m.dispose();}};};
// the section that holds the metre d, never round a corner that is not taken yet
const find=(R,d)=>{const L=R.P.list;let i=L.indexOf(R.sec),S=R.sec;while(d<S.d0&&i>0){const p=L[i-1];if(p.turn)return null;S=p;i--;}while(d>S.d0+S.len){if(S.turn||!L[i+1])return null;S=L[++i];}return S;};
const SIDE=[-1,1];
const wayOf=S=>S&&(S.kind==='run'||S.kind==='gate');
// ---- the rage: every lane is edged with light, and waves of it run ahead over the stone. Holes stay dark
export function createRageWay(root,low){const N=low?22:40,ST=low?3:2,un={uF:{value:0},uK:{value:0},uD:{value:0},uR:{value:0}},s=strip(root,N,3,`uniform float uF,uK,uD,uR;varying vec4 w;${NO}void main(){if(w.z<.01)discard;float ax=abs(w.x),s=w.y-uD;float edge=smoothstep(.80,.93,ax)*smoothstep(1.01,.97,ax);float wave=pow(.5+.5*sin(w.y*.42-uF*9.),6.);
  vec2 c=vec2(w.x*1.15,w.y*.5);float zig=abs(fract(w.y*.25-uF*.9+ax*.32)-.5);float ar=smoothstep(.13,.05,zig)*smoothstep(.72,.55,ax);float vein=smoothstep(.09,.0,abs(n(c*2.2+w.w*7.)-.5))*.5;
  vec3 g=mix(vec3(1.,.72,.14),vec3(.50,.42,1.),.5+.5*sin(w.y*.13-uF*2.));float a=edge*(.55+.6*wave)+ar*(.16+.6*wave)+vein*(.18+.5*wave)+wave*.10;if(uR>.01){float ar2=smoothstep(.16,.0,abs(fract(w.y*.125-uF*1.3+ax*.18)-.5)-.10)*smoothstep(1.,.3,ax);vec2 q=vec2(w.x*1.5,w.y*1.1),i=floor(q),f2=abs(fract(q)-.5);float st=step(.62,h(i+w.w*9.))*(.010/(f2.x*f2.y+.010))*smoothstep(.5,.1,f2.x+f2.y)*(.5+.5*sin(uF*7.+h(i)*40.));vec3 g2=mix(vec3(1.,.55,.08),vec3(1.,.86,.45),clamp(ar2*.8+st,0.,1.));g=mix(g,g2,uR);a=mix(a,edge*.75+ar2*.34+st*.30+wave*.08,uR);}a*=mix(1.15,.76,uR)*w.z*uK*smoothstep(64.,34.,s)*smoothstep(-6.,-3.,s);gl_FragColor=vec4(g*a*1.35,a*.35);}`,un,7);
 let k=0;return{update(dt,on,R,T){k+=((on?1:0)-k)*(1-Math.exp(-dt*(on?5:3)));s.o.visible=k>.02;if(!s.o.visible)return;un.uK.value=k;un.uF.value=T;un.uD.value=R.d;const d0=Math.floor((R.d-6)/ST)*ST;
   for(let i=0;i<N;i++){const d=d0+i*ST,S=find(R,d),ok=wayOf(S);for(let l=0;l<3;l++){const v=(l*N+i)*2;if(!ok){s.put(v,0,-90,0,-1,d,0,l);s.put(v+1,0,-90,0,1,d,0,l);continue;}let a=1;for(const o of S.obs)if(o.kind==='gap'&&o.lanes&bit(l)&&(!o.phase||(o.phase===2)===!!R.then)&&Math.abs(o.d-d)<o.len/2+ST*.8){a=0;break;}
     const f=fwd(S.h),r=right(S.h),q=d-S.d0,y=heightAt(S,d)+.045,x=laneX(l);for(const e of SIDE){const X=x+e*1.13;s.put(v+(e>0?1:0),S.ox+f[0]*q+r[0]*X,y,S.oz+f[1]*q+r[1]*X,e,d,a,l);}}}s.done();},reset(){k=0;s.o.visible=false;},dispose:s.dispose,un};}
// ---- the ribbon of a look. kind: 1 ember, 2 frost, 3 bolt, 4 petal, 5 star, 6 gold
export const TRAILS={ember:{i:1,a:'#ffb52e',b:'#ff3a0a'},frost:{i:2,a:'#e8fbff',b:'#3aa8ff'},bolt:{i:3,a:'#fff27a',b:'#4a56ff'},petal:{i:4,a:'#ffd6ea',b:'#ff4f9a'},star:{i:5,a:'#b8f4ff',b:'#6a3cff'},gold:{i:6,a:'#fff3b0',b:'#ffa81a'}};
export function createRibbon(root){const N=22,LEN=9,un={uF:{value:0},uK:{value:0},uD:{value:0},uI:{value:1},uA:{value:new THREE.Color()},uB:{value:new THREE.Color()}},hx=new Float32Array(64),hy=new Float32Array(64);
 const s=strip(root,N,1,`uniform float uF,uK,uD,uI;uniform vec3 uA,uB;varying vec4 w;${NO}void main(){float t=clamp((uD-w.y)/9.,0.,1.),x=w.x,ax=abs(x),W=mix(.95,.35,t);float body=smoothstep(W,W*.35,ax),k=0.,hot=smoothstep(W*.4,0.,ax);
  if(uI<1.5){float f=n(vec2(x*3.,w.y*2.+uF*2.))*.6+n(vec2(x*7.,w.y*5.+uF*5.))*.4;k=smoothstep(.25+t*.4,.75,f+hot*.35)*body*1.3;}
  else if(uI<2.5){vec2 p=vec2(x*2.2,w.y*2.2),i=floor(p),f=fract(p)-.5;float q=h(i);float c=smoothstep(.42,.1,abs(f.x)+abs(f.y))*step(.45,q);k=body*(.28+c*(1.1+.6*sin(uF*6.+q*40.)));hot=max(hot*.4,c);}
  else if(uI<3.5){float z=(abs(fract(w.y*.42)-.5)*4.-1.)*W*.62,z2=(abs(fract(w.y*.71+.3)-.5)*4.-1.)*W*.45;float l=smoothstep(.20,.03,abs(x-z))+.7*smoothstep(.12,.02,abs(x+z2));k=body*.25+l*(.8+.4*step(.5,h(vec2(floor(uF*18.),2.))));hot=clamp(l,0.,1.);}
  else if(uI<4.5){k=body*.75*(.7+.3*sin(w.y*2.4+x*4.));hot*=.6;}
  else if(uI<5.5){vec2 p=vec2(x*1.8,w.y*1.4),i=floor(p),f=fract(p)-.5;float q=h(i+3.);f=abs(f);float c=step(.5,q)*(.012/(f.x*f.y+.012))*smoothstep(.5,.1,f.x+f.y);k=body*.5+c*(.7+.5*sin(uF*8.+q*50.));hot=clamp(c,0.,1.);}
  else{float r=smoothstep(.75,1.,sin(w.y*2.2+uF*6.+cos(x*3.)*1.6));k=body*(.5+.9*r);hot=max(hot,r);}
  k*=pow(1.-t,1.3)*w.z*uK*smoothstep(0.,.06,t);vec3 c=mix(uB,uA,hot);gl_FragColor=vec4(c*k*1.5,k*.45);}`,un,8);
 return{update(R,id,T,ok){hx[((R.d*2)|0)&63]=R.x;hy[((R.d*2)|0)&63]=R.y;const q=TRAILS[id];s.o.visible=!!q&&ok;if(!s.o.visible)return;un.uI.value=q.i;un.uA.value.set(q.a);un.uB.value.set(q.b);un.uK.value=1;un.uF.value=T%200;un.uD.value=R.d;
   for(let i=0;i<N;i++){const d=R.d-LEN*i/(N-1),S=find(R,d);if(!wayOf(S)){s.put(i*2,0,-90,0,-1,d,0,0);s.put(i*2+1,0,-90,0,1,d,0,0);continue;}const f=fwd(S.h),r=right(S.h),g=d-S.d0,j=((d*2)|0)&63,x=hx[j],up=hy[j],y=heightAt(S,d)+.04;for(const e of SIDE){const X=x+e*.42;s.put(i*2+(e>0?1:0),S.ox+f[0]*g+r[0]*X,y,S.oz+f[1]*g+r[1]*X,e,d,up>.25?.0:1,0);}}s.done();},
  dispose:s.dispose};}
