// One pool for every little burst. A particle is written once and then flies in the vertex shader; nothing runs per frame here.
import * as THREE from 'three';
import {raw,keepMask,u} from './shade.js';
const N=384,K={ // n, speed, up, gravity, drag, life, size, spin, glow, flutter
 leaf:[14,3.2,1.6,-2.2,2.2,1.9,.26,5,0,1],drop:[12,3.6,2.6,-9,.6,.9,.13,0,.5,0],spark:[20,5.2,.6,-1.5,3.4,.8,.12,0,2.2,0],splash:[22,3.4,4.2,-11,.4,.85,.12,0,.35,0],petal:[16,2.6,1.8,-1.6,2.4,2.4,.22,4,0,1],pollen:[22,1.5,.5,.25,1.6,2.6,.11,0,1.6,.6]};
const ID={leaf:0,petal:1,drop:2,splash:2,spark:3,pollen:3};
export function createParticles(scene){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
 const at=(n,k)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(N*k),k);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a;};const A=at('a0',4),V=at('a1',4),Q=at('a2',4),H=at('a3',4);for(let i=0;i<N;i++)A.array[i*4+3]=-99;g.instanceCount=N;
 const m=raw(`attribute vec4 a0,a1,a2,a3;uniform float uT;varying vec2 v;varying vec4 vC;varying float vK,vG;void main(){float t=uT-a0.w,L=a1.w;float k=t/L;v=position.xy;vK=a3.w;vG=a2.w;vC=vec4(a3.rgb,smoothstep(1.,.7,k)*smoothstep(-.001,.03,t));
  if(k>1.||t<0.){gl_Position=vec4(2.,2.,2.,1.);return;}float dr=a2.y;vec3 p=a0.xyz+a1.xyz*(1.-exp(-dr*t))/dr+vec3(0.,.5*a2.x*t*t/(1.+dr*t*.5),0.);
  float sd=fract(a0.w*7.31+float(gl_InstanceID)*.618)*6.283;vec2 q=position.xy;float sz=a2.z*(vK>2.5?(1.-k*.6):1.);vec3 vel=a1.xyz*exp(-dr*t)+vec3(0.,a2.x*t,0.);
  if(vK<1.5){float sp=sd+t*5.;p.x+=sin(sd+t*3.)*.18;q.y*=cos(sp*.9)*.85+.15;float c=cos(sd+t*2.),s=sin(sd+t*2.);q=mat2(c,s,-s,c)*q;vG+=.35*abs(sin(sp*.9));}
  vec4 mv=viewMatrix*modelMatrix*vec4(p,1.);if(vK>1.5&&vK<2.5||vK>2.5&&vG>2.){vec2 d=(viewMatrix*modelMatrix*vec4(vel,0.)).xy;float l=length(d);d=l>.01?d/l:vec2(0.,1.);float st=1.+min(l*.16,1.6);q=vec2(d.y,-d.x)*q.x+d*q.y*st;}
  mv.xy+=q*sz;mv.z+=.15;gl_Position=projectionMatrix*mv;}`,
 `varying vec2 v;varying vec4 vC;varying float vK,vG;void main(){float a;vec3 c=vC.rgb;float r=length(v);if(vK<.5){float w=.55*(1.-v.y*v.y);a=1.-smoothstep(w-.12,w,abs(v.x));c*=.7+vG+.5*step(0.,v.x)*.4;c+=c*smoothstep(.07,.0,abs(v.x))*.4;}else if(vK<1.5){vec2 p=v;p.x*=1.25-.35*v.y;a=1.-smoothstep(.8,.95,length(p));c*=.8+vG*.9+.25*v.y;}else if(vK<2.5){vec2 p=v;p.x*=1.5+.9*max(v.y,0.);a=1.-smoothstep(.72,.95,length(p));c=mix(c,vec3(1.),.25+.55*smoothstep(.45,.0,length(v-vec2(-.2,.0))));}else{float k=max(0.,1.-r);a=k*k*1.4;c=mix(c,vec3(1.,.98,.9),smoothstep(.45,1.,k)*.8)*(1.+vG);}a*=vC.a;if(a<.01)discard;gl_FragColor=vec4(c*a,vK>2.5?a*.35:a);}`,{},{transparent:true,depthWrite:false,side:THREE.DoubleSide});
 m.blending=THREE.CustomBlending;m.blendSrc=THREE.OneFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.layers.set(1);mesh.renderOrder=20;mesh.visible=false;scene.add(mesh);let head=0,until=0;const c=new THREE.Color();
 return{mesh,tick(t){mesh.visible=t<until;},burst(kind,p,hex,t,scale=1){const k=K[kind]||K.spark,n=Math.round(k[0]*scale);c.set(hex||'#ffe9a8');for(let i=0;i<n;i++){const j=head;head=(head+1)%N;const a=Math.random()*6.283,e=Math.random(),s=k[1]*(.35+e*.75);const y=Math.random()*2-1,q=Math.sqrt(1-y*y);
   A.setXYZW(j,p.x+Math.cos(a)*.12,p.y+y*.1,p.z+.1,t+Math.random()*.06);V.setXYZW(j,Math.cos(a)*q*s,(kind==='splash'?Math.abs(y)*.6:y)*s+k[2],Math.sin(a)*q*s*.6,k[5]*(.6+Math.random()*.6));Q.setXYZW(j,k[3],k[4],k[6]*(.6+Math.random()*.7),k[8]);const l=.75+Math.random()*.5;H.setXYZW(j,c.r*l,c.g*l,c.b*l,ID[kind]??3);}
  A.needsUpdate=V.needsUpdate=Q.needsUpdate=H.needsUpdate=true;until=t+4;mesh.visible=true;}};}
