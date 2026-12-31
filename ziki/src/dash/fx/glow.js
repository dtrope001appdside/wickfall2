// Light round Ziki: the comet of the blaze, the burning line on the ground, the shield and the pull, and the veil over the whole picture (danger, a near miss, the passage between worlds).
import * as THREE from 'three';
import {raw} from '../../gfx/shade.js';
import {fwd,right,heightAt} from '../path.js';
import {premult,BEND} from './pool.js';
const NOISE=`float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p,float w){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,w),b=mod(i.x+1.,w);return mix(mix(h(vec2(a,i.y)),h(vec2(b,i.y)),f.x),mix(h(vec2(a,i.y+1.)),h(vec2(b,i.y+1.)),f.x),f.y);}`;
const mesh=(par,g,m,ord)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.layers.set(1);o.renderOrder=ord;o.visible=false;par.add(o);return o;};
// a bell of fire, open toward the eye: seen from behind it is a crown of streaming light with Ziki in the middle
export function createComet(scene){const g=new THREE.CylinderGeometry(1,1,1,28,9,true);const un={uF:{value:0},uK:{value:0},uB:{value:0}};
 const m=premult(raw(`uniform float uF,uK,uB;varying vec2 w;varying float fr;${NOISE}void main(){w=vec2(uv.x,1.-uv.y);float t=w.y,a=uv.x*6.2832;float r=mix(.12,1.0,pow(t,.38))+t*.42;r*=1.+uB*.8;r+=(n(vec2(uv.x*9.,t*3.-uF*5.),9.)-.5)*.42*t;vec3 p=vec3(cos(a)*r,sin(a)*r*.92,-1.7+t*(4.1+uB));vec3 nr=vec3(cos(a),sin(a),-.4);vec4 m=viewMatrix*modelMatrix*vec4(p,1.);fr=1.-abs(dot(normalize(mat3(viewMatrix)*nr),normalize(m.xyz)));gl_Position=projectionMatrix*m;}`,
  `uniform float uF,uK;varying vec2 w;varying float fr;${NOISE}void main(){float t=w.y;float a=n(vec2(w.x*14.,t*2.2-uF*5.5),14.)*.6+n(vec2(w.x*34.,t*3.2-uF*8.5),34.)*.55;float e=smoothstep(.30+t*.34,.62+t*.36,a+(1.-t)*.26)*smoothstep(1.,.6,t);float head=smoothstep(.32,0.,t);float k=clamp(e*1.05+head*.4,0.,1.)*uK*(.5+.6*fr);vec3 c=mix(vec3(1.,.86,.36),vec3(1.,.40,.02),smoothstep(.0,.36,t-(e-.5)*.12));c=mix(c,vec3(.95,.05,.16),smoothstep(.36,.9,t));if(k<.006)discard;gl_FragColor=vec4(c*k*1.45,k*.86);}`,un)),o=mesh(scene,g,m,26);
 return{un,mesh:o,dispose(){scene.remove(o);g.dispose();m.dispose();}};}
// the line of light: it runs ahead of Ziki over the ground, and behind it the stone goes on glowing
export function createTrail(root){const N=30,A0=-8,A1=20,W=1.5,g=new THREE.BufferGeometry(),P=new Float32Array((N+1)*6),D=new Float32Array((N+1)*4),I=[],hist=new Float32Array(64);for(let i=0;i<=N;i++){D[i*4]=-1;D[i*4+2]=1;if(i<N)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);}g.setIndex(I);g.setAttribute('position',new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('q',new THREE.BufferAttribute(D,2).setUsage(THREE.DynamicDrawUsage));
 const un={uF:{value:0},uK:{value:0},uD:{value:0}},m=premult(raw(`attribute vec2 q;varying vec2 w;${BEND}void main(){w=q;vec4 p=modelMatrix*vec4(position,1.);p.xyz=bent(p.xyz);gl_Position=projectionMatrix*viewMatrix*p;gl_Position.z-=.0006*gl_Position.w;}`,
  `uniform float uF,uK,uD;varying vec2 w;${NOISE}void main(){float x=w.x,s=w.y-uD,ax=abs(x);vec2 p=vec2(x*2.4,w.y*1.5);float a=n(p*1.3+7.,999.),b=n(p*3.1,999.);float cr=smoothstep(.13,.0,abs(a-.5)+abs(b-.5)*.22);vec3 c;float k,cov;
  if(s<0.){float age=-s/8.;float w0=smoothstep(1.,.55,ax+(b-.5)*.5);float hot=exp(-age*2.6);c=mix(vec3(.10,.015,.01),mix(vec3(1.,.16,.01),vec3(1.,.72,.2),hot),clamp(cr*1.2+hot*.5,0.,1.))*(1.+cr*1.1);k=w0*(1.-age*age);cov=k*.88;c*=k;}
  else{float f=s/20.;float wd=mix(.55,1.,f);float e=smoothstep(wd,wd*.2,ax);float run=pow(.5+.5*sin(w.y*1.1-uF*16.),3.);float ln=smoothstep(.55,.95,n(vec2(x*7.,w.y*.35-uF*7.),999.));c=mix(vec3(1.,.70,.2),vec3(1.,.28,.03),f);k=e*(1.-f)*(.38+.5*run+.6*ln)*smoothstep(0.,.03,1.-f);cov=k*.55;c*=k*1.15;}
  gl_FragColor=vec4(c*uK,cov*uK);}`,un)),o=mesh(root,g,m,8);
 return{un,mesh:o,update(R,k,T){hist[((R.d*2)|0)&63]=R.x;o.visible=k>.01;if(!o.visible)return;un.uK.value=k;un.uF.value=T;un.uD.value=R.d;const L=R.P.list;for(let i=0;i<=N;i++){const s=A0+(A1-A0)*i/N;let d=R.d+s,S=R.sec;if(d<S.d0){const p=L[L.indexOf(S)-1];if(p)S=p;else d=S.d0;}const end=S.d0+S.len;if(d>end){if(S.turn)d=end;else{const nx=L[L.indexOf(S)+1];if(nx)S=nx;else d=end;}}
    const x=s<0?hist[((d*2)|0)&63]:R.x,f=fwd(S.h),r=right(S.h),kk=d-S.d0,y=heightAt(S,d)+.035;for(const e of[0,1]){const j=i*6+e*3,xx=x+(e?W:-W)*.62;P[j]=S.ox+f[0]*kk+r[0]*xx;P[j+1]=y;P[j+2]=S.oz+f[1]*kk+r[1]*xx;}D[i*4+1]=D[i*4+3]=R.d+s;}
   g.attributes.position.needsUpdate=true;g.attributes.q.needsUpdate=true;},dispose(){root.remove(o);g.dispose();m.dispose();}};}
// a bubble (shield) and turning rings (the pull)
export function createAura(scene){const g=new THREE.IcosahedronGeometry(1,3),un={uF:{value:0},uSh:{value:0},uMg:{value:0},uPop:{value:0}};
 const m=premult(raw(`uniform float uPop;varying vec3 p;varying float fr;void main(){p=position;vec4 m=viewMatrix*modelMatrix*vec4(position*(1.+uPop*.9),1.);fr=1.-abs(dot(normalize(mat3(viewMatrix)*mat3(modelMatrix)*position),normalize(m.xyz)));gl_Position=projectionMatrix*m;}`,
  `uniform float uF,uSh,uMg,uPop;varying vec3 p;varying float fr;void main(){vec2 q=vec2(atan(p.x,-p.z)*3.8197,p.y*4.2);vec2 r=vec2(1.,1.732);vec2 a=mod(q,r)-r*.5,b=mod(q-r*.5,r)-r*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;g=abs(g);float e=max(dot(g,vec2(.5,.866)),g.x);float hex=smoothstep(.40,.49,e);float sweep=pow(max(0.,sin(p.y*3.-uF*2.6+p.x)),8.);
  float s=(pow(max(fr,0.),2.6)*1.0+hex*(.12+.55*sweep)*(.35+fr)+.03)*uSh*.72*(1.-uPop);vec3 c=mix(vec3(.25,.75,1.),vec3(.85,1.,1.),pow(max(fr,0.),4.)+sweep*.4)*s*1.5;
  float y=p.y,m1=smoothstep(.09,.0,abs(fract(y*1.4+uF*1.3)-.5)-.02)*smoothstep(1.,.2,abs(y)),k=m1*(.3+.7*pow(.5+.5*sin(atan(p.x,p.z)*2.+uF*7.+y*4.),2.))*uMg*(.25+fr);c+=mix(vec3(1.,.25,.75),vec3(1.,.8,.95),k*.6)*k*1.5;float o=s*.35+k*.35;if(o<.004)discard;gl_FragColor=vec4(c,o);}`,un)),o=mesh(scene,g,m,27);o.position.set(0,.75,0);
 return{un,mesh:o,dispose(){scene.remove(o);g.dispose();m.dispose();}};}
// over the whole picture. Edges only, except in the passage, which opens from the middle so that the way is seen at once
export function createVeil(scene){const g=new THREE.PlaneGeometry(2,2),un={uF:{value:0},uDg:{value:0},uNr:{value:new THREE.Vector2()},uPs:{value:-1},uFl:{value:0},uAs:{value:1},uA:{value:new THREE.Color()},uB:{value:new THREE.Color()},uBz:{value:0},uHy:{value:.58}};
 const m=premult(raw(`varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
  `uniform float uF,uDg,uPs,uFl,uAs,uBz,uHy;uniform vec2 uNr;uniform vec3 uA,uB;varying vec2 v;${NOISE}void main(){vec2 p=vec2(v.x*uAs,v.y-(uHy*2.-1.));float r=length(p),an=atan(p.y,p.x)*.15915+.5;vec2 e=abs(v);float rim=max(e.x*e.x,e.y*e.y*.9);rim=length(vec2(e.x*e.x,e.y*e.y));vec4 o=vec4(0.);
  if(uDg>.01){float q=n(vec2(an*22.,r*1.6+uF*1.1),22.)*.6+n(vec2(an*46.,r*3.+uF*2.2),46.)*.4;float a=smoothstep(.62,1.35,rim+(q-.5)*.62)*uDg;vec3 c=mix(vec3(.55,.02,.03),vec3(.10,.0,.02),smoothstep(.45,1.,a));o=vec4(c*a,a);}
  if(uBz>.01){float q=n(vec2(an*30.,1.2/max(r,.1)-uF*4.),30.);float a=smoothstep(.75,1.4,rim+(q-.5)*.8)*uBz*.5;o=o*(1.-a*.4)+vec4(vec3(1.,.42,.06)*a*1.3,a*.3);}
  if(uNr.y>.01){float x=v.x*sign(uNr.x),y=v.y+.15;float w=x-.62-.28*y*y;float q=n(vec2(y*9.+uF*3.,x*2.-uF*12.),999.);float a=smoothstep(-.05,.4,w+(q-.5)*.28)*smoothstep(1.,.2,abs(v.y))*uNr.y;o+=vec4(vec3(.45,.95,1.)*a*.95,a*.3);}
  if(uPs>=0.){float t=uPs;float z=1./max(r,.05);float q=n(vec2(an*40.,z*.9+uF*3.6),40.)*.55+n(vec2(an*90.,z*1.6+uF*6.),90.)*.45;float in1=smoothstep(0.,.17,t);float hole=pow(max(0.,(t-.16)/.84),1.05)*3.6;float open=smoothstep(hole-.35-q*.7,hole+.12,r);float a=in1*open*(1.-smoothstep(.55,.95,t));a*=mix(.55+.6*q,1.,smoothstep(.35,.0,abs(t-.17)*2.));a=min(a,.96);
   vec3 c=mix(uA,uB,smoothstep(.12,.4,t));c=mix(c*1.35,vec3(1.,.97,.9)*1.45,smoothstep(.35,.95,q)*.55+.5*exp(-r*2.4)*(1.-smoothstep(.2,.5,t)));o=o*(1.-a)+vec4(c*a,a*.72);}
  if(uFl>.01){float a=uFl*(.18+.55*smoothstep(.2,1.3,rim));o+=vec4(vec3(1.,.72,.3)*a,a*.3);}
  gl_FragColor=o;}`,un,{plain:true}));m.depthTest=false;const o=mesh(scene,g,m,60);
 return{un,mesh:o,dispose(){scene.remove(o);g.dispose();m.dispose();}};}
