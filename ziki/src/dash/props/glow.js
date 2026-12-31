// Light, fire and smoke of the props: one draw call each. They follow the bend of the far way like everything else.
import * as THREE from 'three';
import {raw,FOG} from '../../gfx/shade.js';
const BEND=`{float bz=max(uCam.z-w.z-6.,0.);w.xy+=uBend*bz*bz;}`;
const pre={transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor};
// ---- signs on the ground. x0: kind, strength, phase, length in metres; x1: colour, width in metres
export const signGeo=()=>{const g=new THREE.PlaneGeometry(1,1,1,6);g.rotateX(-Math.PI/2);return g;};
export const signMat=()=>raw(`attribute vec4 x0,x1;uniform vec3 uCam;uniform vec2 uBend;varying vec2 v;varying vec4 vA,vB;varying float vD;void main(){v=vec2(position.x+.5,.5-position.z);vA=x0;vB=x1;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vD=uCam.z-w.z;${BEND}gl_Position=projectionMatrix*viewMatrix*w;}`,
`uniform float uT;uniform sampler2D uPaint;varying vec2 v;varying vec4 vA,vB;varying float vD;
float box(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*smoothstep(b+s,b-s,x);}
void main(){float k=vA.x,s=vA.y,L=vA.w,W=vB.w;vec2 m=vec2((v.x-.5)*W,v.y*L);float a=0.,dark=0.;vec3 c=vB.rgb;float e=.02+vD*.0016;
 if(k<.5){ // jump: arrows that run ahead, and a bar where it begins
  float q=abs(m.x);float r=fract((m.y-q*.8)*.55-uT*1.6);a=box(r,.1,.42,.05+e*.5)*smoothstep(1.02,.9,q)*smoothstep(0.,L*.8,m.y)*.85;a=max(a,box(m.y,L-.34,L-.08,e)*smoothstep(W*.5,W*.5-.1,q));dark=a*.8;}
 else if(k<1.5){ // slide: red and cream tape on the floor
  float b=box(m.y,L*.5-.24,L*.5+.24,e);float st=smoothstep(.5-e,.5+e,abs(fract((m.x+m.y)*.62)-.5)*2.);c=mix(vec3(.9,.03,.05),vec3(1.,.86,.66),st);a=b*.95;gl_FragColor=vec4(c*a*s,a*s);return;}
 else if(k<2.5){ // keep out: a lane that fills with pink bars, thicker toward the thing
  float q=abs(m.x);float g=v.y;float r=abs(fract((m.x+m.y)*.5+0.)-.5)*2.;float st=smoothstep(.62-g*.3+e,.62-g*.3-e,r)*.0+smoothstep(.55-e*2.,.55+e*2.,r);float ed=box(q,W*.5-.2,W*.5-.06,e);a=(st*.62*g*g+ed*g)*smoothstep(W*.5,W*.5-.06,q);a=max(a,g*g*.22);a*=.82+.18*sin(uT*9.-m.y*1.2);dark=a*.55;}
 else if(k<3.5){ // the shadow of what will come down
  vec2 q=(v-.5)*2.;float n=texture2D(uPaint,v*.7).r-.5;float r=max(abs(q.x)*1.02,abs(q.y))+n*.12;float in_=smoothstep(1.,.62,r);dark=in_*.8*s;float ed=box(r,.8,.93,.05);a=ed*(.7+.3*sin(uT*14.));a+=in_*step(.5,fract((m.x-m.y)*.45))*.25;a*=s;gl_FragColor=vec4(c*a,min(1.,dark+a*.3));return;}
 else if(k<4.5){ // heat before the flame
  vec2 q=(v-.5)*2.;float r=length(q);float n=texture2D(uPaint,v*.8+uT*.05).r;a=pow(max(0.,1.-r),1.4)*(1.+n)*s;float ring=box(r,.62,.74,.05)*s;c=mix(c,vec3(1.,.85,.4),pow(max(0.,1.-r),3.));gl_FragColor=vec4(c*(a*1.1+ring),a*.35);return;}
 else if(k<5.5){ // where the wheel will roll: arrows that come toward the player
  float q=abs(m.x);float r=fract((m.y-q*.7)*.4+uT*1.5);a=box(r,.1,.4,.06+e*.5)*smoothstep(1.02,.92,q)*smoothstep(0.,.35,v.y)*.9;a=max(a,box(q,1.,1.08,e)*v.y);dark=a*.5;}
 else if(k<6.5){ // the glow at the bottom of a hole
  vec2 q=(v-.5)*2.;float n=texture2D(uPaint,m*.09+vec2(uT*.03,-uT*.05)).r*.6+texture2D(uPaint,m*.21-uT*.04).r*.5;float h=smoothstep(.4,.75,n);gl_FragColor=vec4(c*(.35+h*1.5)*s,1.);return;}
 else if(k>7.5){ // a low curtain of light at a torn edge, with arrows that rise
  float q=abs(m.x);a=pow(max(0.,1.-v.y),4.)*.6;a*=smoothstep(W*.5,W*.5-.08,q);dark=a*.5;}
 else{ // the way to a gate: big arrows sideways (phase -1 left, 1 right)
  float x=(vA.z>0.?v.x:1.-v.x)*W,q=abs(v.y-.5)*L;float r=fract((x+q*.75)*.36-uT*1.1);a=box(r,.12,.5,.03+e)*smoothstep(L*.5,L*.5-.15,q)*smoothstep(0.,W*.25,x)*smoothstep(W,W*.86,x);dark=a*.85;}
 a*=s;gl_FragColor=vec4(c*a*1.25,min(1.,dark*s+a*.25));}`,{},{...pre,polygonOffset:true,polygonOffsetFactor:-1.5,polygonOffsetUnits:-4});
// ---- round light and smoke, always turned to the eye. x0: kind (0 light, 1 smoke, 2 star, 3 streak), strength, turn, -; x1: colour
export const puffGeo=()=>new THREE.PlaneGeometry(1,1);
export const puffMat=()=>raw(`attribute vec4 x0,x1;uniform vec3 uNear;uniform vec3 uCam;uniform vec2 uBend;varying vec2 v;varying vec4 vA;varying vec3 vC;varying float vF;void main(){v=uv*2.-1.;vA=x0;vC=x1.rgb;mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(0.,0.,0.,1.);vec2 z=vec2(length(m[0].xyz),length(m[1].xyz));vF=smoothstep(.6,2.2,uCam.z-w.z)*mix(1.,smoothstep(3.4,.4,w.z),uNear.z*smoothstep(1.6,3.,z.x));${BEND}
  float c=cos(x0.z),s=sin(x0.z);vec4 q=viewMatrix*w;vec2 p=position.xy*z;q.xy+=vec2(p.x*c-p.y*s,p.x*s+p.y*c);gl_Position=projectionMatrix*q;}`,
`uniform float uT;uniform sampler2D uPaint;varying vec2 v;varying vec4 vA;varying vec3 vC;varying float vF;void main(){float r=length(v),k=vA.x;vec3 c=vC*vA.y;float a=0.,o=0.;
 if(k<.5){a=pow(max(0.,1.-r),2.2)*1.2+smoothstep(.34,.0,r)*.5;}
 else if(k<1.5){float n=texture2D(uPaint,v*.22+vA.z*.37).r*.65+texture2D(uPaint,v*.5-vA.z*.21).r*.4;float d=smoothstep(1.,.35,r+(.55-n)*.9);o=d*vA.y;c=vC*(.7+.5*n+.25*v.y);gl_FragColor=vec4(c*o,o)*vF;return;}
 else if(k<2.5){float p=pow(max(0.,1.-abs(v.x)),8.)*pow(max(0.,1.-abs(v.y)),1.5)+pow(max(0.,1.-abs(v.y)),8.)*pow(max(0.,1.-abs(v.x)),1.5);a=p*1.2+pow(max(0.,1.-r),3.)*.6;}
 else{a=pow(max(0.,1.-abs(v.x)),2.)*smoothstep(-1.,.8,v.y)*smoothstep(1.,.85,v.y);}
 gl_FragColor=vec4(c*a*vF,0.);}`,{},{...pre});
// ---- a jet of flame. x0: height 0..1, seed, -, -; x1: colour of the outer flame
export const flameGeo=()=>{const g=new THREE.PlaneGeometry(1,1,1,1);g.translate(0,.5,0);return g;};
export const flameMat=()=>raw(`attribute vec4 x0,x1;uniform vec3 uNear;uniform vec3 uCam;uniform vec2 uBend;varying vec2 v;varying vec4 vA;varying vec3 vC;varying float vF;void main(){v=vec2(position.x*2.,position.y);vA=x0;vC=x1.rgb;mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(0.,position.y,0.,1.);float W=length(m[0].xyz);vec2 d=normalize(uCam.xz-w.xz);w.xz+=vec2(d.y,-d.x)*position.x*W;vF=mix(1.,smoothstep(2.4,-.2,w.z),uNear.z)*smoothstep(.8,3.,uCam.z-w.z);${BEND}gl_Position=projectionMatrix*viewMatrix*w;}`,
`uniform float uT;uniform sampler2D uPaint;varying vec2 v;varying vec4 vA;varying vec3 vC;varying float vF;void main(){float t=uT*1.7+vA.y;vec2 q=vec2(v.x*.16+vA.y,v.y*.34-t*.85);float n=texture2D(uPaint,q).r*.6+texture2D(uPaint,q*vec2(2.3,2.)-vec2(0.,t*.6)).r*.5-.52;
 float y=v.y/max(vA.x,.02);float w=mix(.62,.86,smoothstep(0.,.35,y))*sqrt(max(0.,1.-y*.92));float x=abs(v.x+n*.9*y);float f=(w-x)+n*(.5+y*.9);f*=smoothstep(1.25,.7,y);
 float a=smoothstep(.0,.16,f),core=smoothstep(.42,.8,f*(1.2-y*.6));vec3 c=mix(vC*vec3(.75,.5,.6),vC,smoothstep(.02,.2,f));vec3 hi=vC.b>vC.r*.5?vC*.75+vec3(.28,.3,.3):vec3(vC.r,.95,.07);c=mix(c,hi,smoothstep(.2,.48,f));c=mix(c,hi+vec3(.1,.4,.35),core*smoothstep(.75,.1,y));gl_FragColor=vec4(c*a,a*.9)*vF;}`,{},{...pre});
export {BEND,pre,FOG};
