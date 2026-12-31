// The air: lines of wind that grow with speed, and what floats in each world (spores, embers, crystal dust, petals, rain, lantern sparks).
import * as THREE from 'three';
import {raw} from '../../gfx/shade.js';
import {quad,premult} from './pool.js';
const seeds=(g,n)=>{const a=new Float32Array(n*4);for(let i=0;i<a.length;i++)a[i]=Math.random();g.setAttribute('a',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;};
export function createWind(scene,n){const g=quad();seeds(g,n);const un={uGo:{value:0},uK:{value:0},uLen:{value:1},uC:{value:new THREE.Color('#ffffff')},uSw:{value:0}};
 const m=premult(raw(`attribute vec4 a;uniform float uGo,uK,uLen,uSw;uniform vec2 uBend;uniform vec3 uCam;varying vec2 v;varying float f;
  void main(){v=position.xy;float L=64.,z=mod(a.x*L+uGo*(1.05+a.y*.5),L)-L+7.;float an=a.z*6.283,R=3.1+a.w*a.w*8.5;vec2 c=vec2(cos(an)*R*1.15,1.9+sin(an)*R*.8);float low=step(c.y,.12);c.y=mix(c.y,.12+a.w*.5,low);c.x=mix(c.x,sign(c.x)*(2.9+a.y*4.),low);
  float l=uLen*(.6+a.w*.9),zz=z+position.y*l;vec3 p=vec3(c,zz);p.x+=uSw*(zz-2.)*.35;float b=max(uCam.z-p.z-6.,0.);p.xy+=uBend*b*b;vec3 e=normalize(uCam-p),s=normalize(cross(vec3(uSw*.35,0.,1.),e));float D=length(uCam-p);p+=s*position.x*(.011+D*.0011);
  f=smoothstep(-57.,-30.,z)*smoothstep(1.2,4.5,D)*step(fract(a.y*7.+a.x*3.),uK*1.15)*(.35+.65*fract(a.w*9.));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  `uniform vec3 uC;uniform float uK;varying vec2 v;varying float f;void main(){float y=v.y*.5+.5,a=(1.-abs(v.x))*smoothstep(0.,.35,y)*smoothstep(1.,.55,y)*f*(.22+.5*uK);if(a<.004)discard;gl_FragColor=vec4(uC*a*1.35,a*.55);}`,un)),o=new THREE.Mesh(g,m);o.frustumCulled=false;o.layers.set(1);o.renderOrder=22;scene.add(o);
 return{un,mesh:o,update(dt,go,k,len){un.uGo.value=(un.uGo.value+go)%6400;un.uK.value=k;un.uLen.value=len;o.visible=k>.02;},dispose(){scene.remove(o);g.dispose();m.dispose();}};}
// shape: 0 soft light, 1 leaf or petal, 2 rain, 3 cut glitter, 4 cloud wool. up: metres a second. way: how strongly the speed draws it out
export const AIR=[
 {shape:0,c:['#d6ff7a','#ffe58a'],size:.05,up:.25,sway:.5,way:.35,k:1,mix:1,c2:'#9fe05a'},
 {shape:0,c:['#ff8a2a','#ffd04a'],size:.045,up:1.7,sway:.7,way:.9,k:1.3,mix:0},
 {shape:3,c:['#8ff0ff','#d9a8ff'],size:.065,up:-.18,sway:.25,way:.12,k:1.25,mix:0},
 {shape:1,c:['#ffb3d1','#ffffff'],size:.095,up:-.55,sway:.9,way:.1,k:1,mix:0},
 {shape:2,c:['#bfe2f2','#eaf8ff'],size:.013,up:-19,sway:0,way:1.4,k:.75,mix:0},
 {shape:0,c:['#ffb04a','#ff6f8a'],size:.085,up:.7,sway:.6,way:.2,k:1.15,mix:0}].map(o=>({...o,c:o.c.map(h=>new THREE.Color(h))}));
export function createMotes(root,n){const g=quad();seeds(g,n);const un={uF:{value:0},uEye:{value:new THREE.Vector3()},uSh:{value:0},uS:{value:.05},uUp:{value:0},uSway:{value:0},uV:{value:new THREE.Vector3()},uKa:{value:0},uA:{value:new THREE.Color()},uB:{value:new THREE.Color()}};
 const m=premult(raw(`attribute vec4 a;uniform float uF,uSh,uS,uUp,uSway,uKa;uniform vec3 uEye,uV;varying vec2 v;varying float f,s;varying vec3 h;uniform vec3 uA,uB;
  void main(){v=position.xy;vec3 B=vec3(26.,13.,26.);vec3 p=a.xyz*B;p.y+=uUp*uF*(.6+.8*a.w);p.x+=sin(uF*(.5+a.w)+a.w*40.)*uSway;p.z+=cos(uF*(.4+a.x)+a.y*40.)*uSway;p=mod(p-uEye,B)-B*.5+uEye;vec4 w=modelMatrix*vec4(p,1.);vec4 m=viewMatrix*w;
  float D=-m.z;f=smoothstep(2.,4.5,D)*smoothstep(24.,13.,D)*uKa;s=a.w;h=mix(uA,uB,step(.55,fract(a.w*13.)));
  // drawn out along its way over the picture
  vec3 vv=mat3(viewMatrix)*(mat3(modelMatrix)*uV+vec3(0.,uSh>1.5&&uSh<2.5?uUp*.06:0.,0.));vec2 d=vv.xy+m.xy*vv.z/max(D,.5);float l=length(d);vec2 q=position.xy;float z=uS*(.55+.9*fract(a.w*5.));
  if(uSh>.5&&uSh<1.5){float r=uF*(1.5+2.*a.w)+a.w*9.;q.y*=.25+.75*abs(cos(r*1.4));q=mat2(cos(r),sin(r),-sin(r),cos(r))*q;m.xy+=q*z;}
  else{d=l>.001?d/l:vec2(0.,1.);if(uSh<.5)f*=.55+.45*sin(uF*(1.5+3.*a.x)+a.y*30.);m.xy+=vec2(d.y,-d.x)*q.x*z*(uSh>1.5&&uSh<2.5?1.+D*.05:1.)+d*q.y*(z+min(l,1.4)*.5);}
  gl_Position=projectionMatrix*m;}`,
  `uniform float uSh,uF;varying vec2 v;varying float f,s;varying vec3 h;void main(){float r=length(v),a,cov=.35;vec3 c=h;if(uSh<.5){float k=max(0.,1.-r);a=k*k+smoothstep(.4,.1,r)*.6;c=mix(c,vec3(1.,1.,.9),smoothstep(.5,0.,r)*.55)*1.5;}
  else if(uSh<1.5){vec2 p=v;p.x*=1.35-.4*v.y;a=1.-smoothstep(.75,.95,length(p));c*=.72+.4*fract(s*7.)+.2*v.y;cov=1.;}
  else if(uSh<2.5){a=(1.-abs(v.x))*smoothstep(1.,.2,abs(v.y))*.6;cov=.5;}
  else{float k=pow(max(0.,sin(uF*(2.+5.*s)+s*50.)),6.);vec2 p=abs(v);a=(1.-smoothstep(.3,.42,p.x+p.y*.8))*(.35+k)+max(0.,1.-r)*k*.05/(p.x*p.y*8.+.04);c=mix(c,vec3(1.),k*.6)*1.5;}
  a*=f;if(a<.006)discard;gl_FragColor=vec4(c*a,a*cov);}`,un)),o=new THREE.Mesh(g,m);o.frustumCulled=false;o.layers.set(1);o.renderOrder=21;root.add(o);const inv=new THREE.Matrix4();let cur=-1;
 return{un,mesh:o,update(dt,T,world,cam,v,fx,fz){const w=AIR[world];if(world!==cur){un.uKa.value=Math.max(0,un.uKa.value-dt*3);if(cur<0||un.uKa.value<=0){cur=world;un.uSh.value=w.shape;un.uS.value=w.size;un.uUp.value=w.up;un.uSway.value=w.sway;un.uA.value.copy(w.c[0]);un.uB.value.copy(w.c[1]);}}else un.uKa.value=Math.min(w.k,un.uKa.value+dt*1.5);
   un.uF.value=T%600;const k=AIR[cur].way*v*.012;un.uV.value.set(-fx*k,0,-fz*k);un.uEye.value.copy(cam).applyMatrix4(inv.copy(root.matrixWorld).invert());un.uEye.value.x+=fx*8;un.uEye.value.z+=fz*8;},
  dispose(){root.remove(o);g.dispose();m.dispose();}};}
