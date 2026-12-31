// One pool for everything that flies off: dust, leaves, sparks, rings, chips, swishes and the caught sparks on their way to Ziki.
// A particle is written once and then moves in the vertex shader. Most of them live in the way's own space (they stay where they were kicked up);
// kinds from 20 on live in the scene, round Ziki, which never moves.
import * as THREE from 'three';
import {raw} from '../../gfx/shade.js';
export const PUFF=0,LEAF=1,STREAK=2,MOTE=3,RING=4,CHIP=5,SWISH=6,FLY=7,PAPER=8,DROP=9,FLARE=10,SCENE=20;
export const quad=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);return g;};
// light is laid on with its own cover: 1 paints, 0 only adds
export const premult=m=>{m.transparent=true;m.depthWrite=false;m.side=THREE.DoubleSide;m.blending=THREE.CustomBlending;m.blendEquation=THREE.AddEquation;m.blendSrc=THREE.OneFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;(m.defines||={}).SEE='';return m;};
export const BEND=`uniform vec2 uBend;uniform vec3 uCam;vec3 bent(vec3 w){float b=max(uCam.z-w.z-6.,0.);w.xy+=uBend*b*b;return w;}`;
const VS=`attribute vec4 p0,p1,p2,p3;uniform float uF,uY;${BEND}varying vec2 v;varying vec4 vC;varying float vK,vS,vA;
void main(){float t=uF-p0.w,L=p1.w,k=t/L;v=position.xy;if(k>1.||t<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float K=p2.w,sc=step(19.5,K);K-=sc*20.;vK=K;float dr=max(p2.y,.01),sz=p2.z,sd=fract(p0.w*7.31+float(gl_InstanceID)*.618)*6.283;vS=sd;vA=k;
 vec3 p=p0.xyz+p1.xyz*(1.-exp(-dr*t))/dr;p.y-=p2.x*t*t*.5/(1.+dr*t*.5);vec3 vel=p1.xyz*exp(-dr*t);vel.y-=p2.x*t/(1.+dr*t*.5);
 vec2 q=position.xy;float a=smoothstep(1.,.6,k);
 if(K>6.5&&K<7.5){float e=k*k*(3.-2.*k);e=mix(e,k*k,.4);vec3 b=vec3(0.,uY+.55,.15);p=mix(p0.xyz,b,e)+p1.xyz*sin(k*3.1416)*(1.-k*.4);sz*=1.-.55*k;a=1.;}
 if(K>3.5&&K<4.5){sz*=1.-pow(1.-k,3.);p.xz+=q*sz;a=pow(1.-k,1.4);vec4 w=vec4(p,1.);w=sc>.5?w:modelMatrix*w;w.xyz=bent(w.xyz);vC=vec4(p3.rgb,a);gl_Position=projectionMatrix*viewMatrix*w;return;}
 if(K<.5){sz*=.45+1.5*sqrt(k);a=(1.-k)*(1.-k)*smoothstep(0.,.06,k);float r=sd+t*(fract(sd*3.)-.5)*3.;q=mat2(cos(r),sin(r),-sin(r),cos(r))*q;}
 if(K>.5&&K<1.5||K>4.5&&K<5.5||K>7.5&&K<8.5){float r=sd+t*(4.+3.*fract(sd));if(K<4.5||K>7.){p.x+=sin(sd+t*4.)*.16;p.z+=cos(sd*2.+t*3.)*.12;}q.y*=.2+.8*abs(cos(r*1.3));q=mat2(cos(r),sin(r),-sin(r),cos(r))*q;vS=cos(r*1.3);}
 vec4 w=vec4(p,1.);w=sc>.5?w:modelMatrix*w;w.xyz=bent(w.xyz);vec4 m=viewMatrix*w;
 if(K>1.5&&K<2.5||K>8.5&&K<9.5){vec3 g=sc>.5?vel:mat3(modelMatrix)*vel;vec2 d=(viewMatrix*vec4(g,0.)).xy;float l=length(d);d=l>.01?d/l:vec2(0.,1.);q=vec2(d.y,-d.x)*q.x*(K<5.?.55:.8)+d*q.y*(1.+min(l*(K<5.?.26:.1),3.2));}
 if(K>5.5&&K<6.5){float r=p3.w,g=.55+.75*(1.-pow(1.-k,3.));q=mat2(cos(r),sin(r),-sin(r),cos(r))*q*g;a=(1.-k)*(1.-k);}
 if(K>9.5&&K<10.5){a=pow(1.-k,2.);sz*=.6+.7*sqrt(k);}
 if(K>2.5&&K<3.5)a*=smoothstep(0.,.08,k)*(.75+.25*sin(t*21.+sd*9.));
 // nothing may stand right in front of the eye
 a*=smoothstep(.7,2.2,-m.z);vC=vec4(p3.rgb,a);m.xy+=q*sz;m.z+=.12;gl_Position=projectionMatrix*m;}`;
const FS=`varying vec2 v;varying vec4 vC;varying float vK,vS,vA;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 c=vC.rgb;float r=length(v),a=0.,cov=1.;
 if(vK<.5){float m=n(v*2.2+vS*3.)*.65+n(v*5.+vS)*.35;a=smoothstep(1.,.2,r+(m-.5)*.75)*.62;c*=.72+.5*m+.22*v.y;cov=.95;}
 else if(vK<1.5){float w=.5*(1.-v.y*v.y);a=1.-smoothstep(w-.12,w,abs(v.x));c*=.75+.6*abs(vS);c+=c*smoothstep(.07,.0,abs(v.x))*.5;}
 else if(vK<2.5){float x=abs(v.x),y=v.y*.5+.5;float w=mix(.12,1.,y);a=smoothstep(w,0.,x)*smoothstep(0.,.7,y)*smoothstep(1.,.86,y);c=mix(c,vec3(1.,.97,.85),smoothstep(.45,0.,x/w)*.75)*2.1;cov=.35;}
 else if(vK<3.5){float k=max(0.,1.-r);a=k*k*.8+smoothstep(.3,.12,r);c=mix(c,vec3(1.,.98,.92),smoothstep(.55,1.,k)*.8)*1.9;cov=.25;}
 else if(vK<4.5){float w=mix(.5,.1,sqrt(vA));float q=r-.9+w*.4;a=smoothstep(w,0.,abs(q)+(n(v*6.+vS)-.5)*w*.7)*step(r,1.);c=c*1.5+vec3(.2)*a;a*=.8;cov=.4;}
 else if(vK<5.5){vec2 p=abs(v);a=1.-smoothstep(.72,.8,p.x*.9+p.y*.62);c*=.55+.95*abs(vS)+.35*step(v.x*.4,v.y);}
 else if(vK<6.5){vec2 p=v-vec2(-.42,0.);float d=length(p)-.95,e=length(v-vec2(-.72,0.))-1.08;a=smoothstep(.02,-.10,d)*smoothstep(-.02,.22,e);a*=smoothstep(.98,.45,abs(v.y));c=mix(c,vec3(1.),smoothstep(.2,.8,a)*.5)*1.35;a*=.62;cov=.35;}
 else if(vK<7.5){float k=max(0.,1.-r);a=k*k*.55+smoothstep(.42,.2,r);c=mix(c,vec3(1.,1.,.94),smoothstep(.34,.12,r))*2.2;cov=.35;}
 else if(vK<8.5){a=step(max(abs(v.x)*1.5,abs(v.y)),.95);c*=.7+.65*abs(vS);}
 else if(vK<9.5){vec2 p=v;p.x*=1.5+.9*max(v.y,0.);a=1.-smoothstep(.6,.95,length(p));c=mix(c,vec3(1.),.35+.5*smoothstep(.5,.0,length(v-vec2(-.2,.0))));a*=.85;}
 else{float k=max(0.,1.-r);vec2 p=abs(v);float s=.02/(p.x*p.y*6.+.02)*k;a=k*k*k*1.2+s*.75;c=mix(c,vec3(1.,.99,.94),clamp(a,0.,1.)*.7)*2.;cov=.2;}
 a*=vC.a;if(a<.008)discard;gl_FragColor=vec4(c*a,a*cov);}`;
export function createPool(root,scene,N){const g=quad(),buf=new THREE.InstancedInterleavedBuffer(new Float32Array(N*16),16),A=buf.array,un={uF:{value:0},uY:{value:0}};buf.setUsage(THREE.DynamicDrawUsage);
 ['p0','p1','p2','p3'].forEach((n,i)=>g.setAttribute(n,new THREE.InterleavedBufferAttribute(buf,4,i*4)));for(let i=0;i<N;i++){A[i*16+3]=-99;A[i*16+7]=.01;}g.instanceCount=N;
 const m=premult(raw(VS,FS,un)),o=new THREE.Mesh(g,m);o.frustumCulled=false;o.layers.set(1);o.renderOrder=24;o.visible=false;root.add(o);let head=0,from=0,num=0,until=0,T=0;
 return{mesh:o,un,get time(){return T;},
  // kind, place, speed, seconds, size, falls, slows, colour, one more number (the turn of a swish), starts later
  put(k,x,y,z,vx,vy,vz,life,size,fall,drag,c,ex=0,late=0,lum=1){const i=head*16;head=(head+1)%N;num=Math.min(N,num+1);A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=T+late;A[i+4]=vx;A[i+5]=vy;A[i+6]=vz;A[i+7]=life;A[i+8]=fall;A[i+9]=drag;A[i+10]=size;A[i+11]=k;A[i+12]=c.r*lum;A[i+13]=c.g*lum;A[i+14]=c.b*lum;A[i+15]=ex;if(T+late+life>until)until=T+late+life;},
  tick(dt,y){T+=dt;un.uF.value=T;un.uY.value=y;o.visible=T<until+.05;if(num){buf.clearUpdateRanges();if(from+num<=N)buf.addUpdateRange(from*16,num*16);else{buf.addUpdateRange(from*16,(N-from)*16);buf.addUpdateRange(0,(from+num-N)*16);}buf.needsUpdate=true;from=head;num=0;}},
  clear(){for(let i=0;i<N;i++)A[i*16+3]=-99;head=0;from=0;num=N;until=0;},
  dispose(){root.remove(o);g.dispose();m.dispose();}};}
