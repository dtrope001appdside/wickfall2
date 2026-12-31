// What stands in the other time, seen from this one: not a thing but its drawing in the air. Thin lines of light with a breath of light between them:
// amber for what is NOW, blue-white for what was THEN. One program, one shape for each way of being in the way. Origin as in dangers.js: the middle of the lane, y 0.
import * as THREE from 'three';
import {raw,U} from '../../gfx/shade.js';
import {premult} from '../fx/pool.js';
const {sin,cos,PI,abs}=Math;
export const HUE=[[1.75,.86,.20],[.62,1.25,2.0]]; // NOW, THEN
function draw(f){const P=[],Q=[],K=[],I=[];const v=(a,b,s,l)=>(P.push(a[0],a[1],a[2]),Q.push(b[0],b[1],b[2]),K.push(s,l),P.length/3-1);
 const g={line(a,b,w=1){const l=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),i=v(a,b,-w,0);v(a,b,w,0);v(b,a,w,l);v(b,a,-w,l);I.push(i,i+1,i+2,i+1,i+3,i+2);},
  loop(p,w,open){for(let i=0;i<p.length-(open?1:0);i++)g.line(p[i],p[(i+1)%p.length],w);},
  fill(p){const c=p.map(q=>v(q,q,9,q[1]));for(let i=1;i<p.length-1;i++)I.push(c[0],c[i],c[i+1]);},
  box(x0,x1,y0,y1,z0,z1){const F=z=>[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];g.loop(F(z1),1);g.loop(F(z0),.6);F(z0).forEach((p,i)=>g.line(p,F(z1)[i],.6));g.fill(F(z1));}};
 f(g);const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('q',new THREE.Float32BufferAttribute(Q,3));o.setAttribute('k',new THREE.Float32BufferAttribute(K,2));o.setIndex(I);return o;}
const arc=(x,y,r,a,b,n,z=0)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return[x+cos(t)*r,y+sin(t)*r,z];});
// a sign in the middle says what it is, in the language of the marks: up, down, cross
const up=(g,y,z,s=.3)=>{for(const d of[0,.24])g.loop([[-s,y-.12+d,z],[0,y+.12+d,z],[s,y-.12+d,z]],1.3,1);},down=(g,y,z,s=.3)=>{for(const d of[0,-.24])g.loop([[-s,y+.12+d,z],[0,y-.12+d,z],[s,y+.12+d,z]],1.3,1);},cross=(g,y,z,s=.3)=>{g.line([-s,y-s,z],[s,y+s,z],1.4);g.line([-s,y+s,z],[s,y-s,z],1.4);};
export const SHAPES={
 low:g=>{g.box(-1.02,1.02,.04,.95,-.35,.35);up(g,.42,.36);},
 lowA:g=>{g.box(-3.4,3.4,.04,.95,-.35,.35);for(const x of[-2.2,0,2.2])g.loop([[x-.3,.3,.36],[x,.62,.36],[x+.3,.3,.36]],1.3,1);},
 high:g=>{g.box(-1.02,1.02,1.45,2.9,-.3,.3);down(g,2.3,.31);for(const e of[-1,1])g.line([e*1.02,0,0],[e*1.02,1.45,0],.7);},
 highA:g=>{g.box(-3.4,3.4,1.45,2.9,-.3,.3);for(const x of[-2.2,0,2.2])g.loop([[x-.3,2.34,.31],[x,2.02,.31],[x+.3,2.34,.31]],1.3,1);for(const e of[-1,1])g.line([e*3.4,0,0],[e*3.4,1.45,0],1);},
 full:g=>{const top=z=>[[-1.0,.04,z],...arc(0,2.35,1.0,PI,0,8,z),[1.0,.04,z]],F=top(.5),K=top(-.5);g.loop(F,1.1);g.loop(K,.6);for(const i of[0,3,5,9].filter(i=>i<F.length))g.line(F[i],K[i],.6);g.fill(F);cross(g,1.6,.52,.36);},
 roll:g=>{const F=arc(0,1.12,1.1,0,PI*2,18,.6),K=arc(0,1.12,1.1,0,PI*2,18,-.6);g.loop(F,1.1,1);g.loop(K,.6,1);for(let i=0;i<18;i+=3)g.line(F[i],K[i],.6);g.fill(F.slice(0,18));cross(g,1.12,.62,.34);},
 fire:g=>{const F=[[-.95,.04],[-1.0,1.0],[-.62,1.9],[-.7,2.7],[-.2,2.1],[0,3.5],[.28,2.3],[.72,3.0],[.62,1.8],[1.0,.95],[.95,.04]].map(p=>[...p,.1]);g.loop(F,1.1);g.fill(F);g.loop([[-.4,.04,.12],[-.45,.8,.12],[0,1.7,.12],[.45,.8,.12],[.4,.04,.12]],.8,1);},
 // one metre of bridge: a joint across, both edges. The hole: its rim with teeth, and lines that go down
 deck:g=>{for(const e of[-1,1]){g.line([e*1.08,.05,-.5],[e*1.08,.05,.5],1.1);}g.line([-1.08,.05,.5],[1.08,.05,.5],1.0);g.line([-1.08,.05,.5],[1.08,.05,-.5],.35);g.fill([[-1.08,.05,.5],[1.08,.05,.5],[1.08,.05,-.5],[-1.08,.05,-.5]]);},
 hole:g=>{const R=[[-1.06,.06,.5],[1.06,.06,.5],[1.06,.06,-.5],[-1.06,.06,-.5]];g.loop(R,1.2);g.line(R[0],R[2],.6);g.line(R[1],R[3],.6);g.fill(R);}};
export const ghostGeo=k=>draw(SHAPES[k]);
export const ghostMat=()=>premult(raw(`attribute vec3 q;attribute vec2 k;attribute vec4 x0;uniform vec3 uCam;uniform vec2 uBend;uniform float uT;varying vec3 vC;varying vec4 vA;varying float vY;
vec4 at(vec3 p,mat4 m,float sh){vec4 w=m*vec4(p,1.);w.x+=sh*sin(w.y*7.+uT*9.);float bz=max(uCam.z-w.z-6.,0.);w.xy+=uBend*bz*bz;return viewMatrix*w;}
void main(){mat4 m=modelMatrix*instanceMatrix;vC=x0.rgb;float gl=pow(max(0.,sin(uT*1.7+x0.a*3.+m[3].z*.05)),20.)*.10;vec4 a=at(position,m,.012+gl);vY=position.y;if(k.x>8.){vA=vec4(9.,k.y,x0.a,1.);gl_Position=projectionMatrix*a;return;}
 vec4 b=at(q,m,.012+gl);a.z=min(a.z,-.25);b.z=min(b.z,-.25);vec2 A=a.xy/-a.z,B2=b.xy/-b.z,d=B2-A;d=dot(d,d)>1e-9?normalize(d):vec2(1.,0.);float D=-a.z,w=(.055+.0042*D)*abs(k.x);vec2 n=vec2(-d.y,d.x)*sign(k.x);
 a.xy+=n*w*2.2-d*w*.6;vA=vec4(sign(k.x)*(dot(vec2(0.),d)+1.),k.y,x0.a,D);gl_Position=projectionMatrix*a;}`,
 `uniform float uT;varying vec3 vC;varying vec4 vA;varying float vY;void main(){float f=fract(vA.z),k=floor(vA.z)*.01;if(vA.x>8.){float s=.5+.5*sin(vY*17.-uT*5.),e=pow(max(0.,sin(vY*1.5-uT*2.6)),14.);float a=.05+.07*s+.20*e;gl_FragColor=vec4(vC*a*k,a*.25*k);return;}
 float x=abs(vA.x),c=smoothstep(.42,.12,x),h=pow(max(0.,1.-x),2.);float r=.78+.22*sin(vA.y*5.-uT*6.);vec3 col=mix(vC,vec3(1.35,1.4,1.45),c*.45)*c*1.15+vC*h*.42;k*=mix(.42,1.,smoothstep(8.,18.,vA.w));gl_FragColor=vec4(col*r*k,(c*.55+h*.12)*k);}`,{},{side:THREE.DoubleSide}));
