// Ziki's skin: soft scales, bands that pour on, colour that sweeps from nose to tail, eyes and mouth painted at any size.
import * as THREE from 'three';
import {rng} from '../core/util.js';
let scaleTex=null;
function scales(){ // tileable bed of soft scales: normal in rg, height in b, a random number per scale in a
 if(scaleTex)return scaleTex;const N=192,G=12,r=rng(7),pt=[];for(let j=0;j<G;j++)for(let i=0;i<G;i++)pt.push([(i+(j&1)*.5+.5+(r()-.5)*.42)/G,(j+.5+(r()-.5)*.42)/G,r()]);
 const h=new Float32Array(N*N),id=new Float32Array(N*N),d=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x+.5)/N,v=(y+.5)/N,cj=Math.floor(v*G);let a=9,b=9,w=0;for(let dj=-2;dj<=2;dj++)for(let di=0;di<G;di++){const p=pt[((cj+dj+G)%G)*G+di];let dx=Math.abs(u-p[0]),dy=Math.abs(v-p[1]);if(dx>.5)dx=1-dx;if(dy>.5)dy=1-dy;const q=Math.hypot(dx,dy);if(q<a){b=a;a=q;w=p[2];}else if(q<b)b=q;}
  const e=Math.min(1,(b-a)*G*1.5);h[y*N+x]=Math.sqrt(1-(1-e)*(1-e))*(.75+.25*w);id[y*N+x]=w;}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const g=(i,j)=>h[((y+j+N)%N)*N+(x+i+N)%N],o=(y*N+x)*4;const sx=(g(1,0)-g(-1,0))*.9,sy=(g(0,1)-g(0,-1))*.9;d[o]=127.5+127.5*Math.max(-1,Math.min(1,-sx));d[o+1]=127.5+127.5*Math.max(-1,Math.min(1,-sy));d[o+2]=h[y*N+x]*255;d[o+3]=id[y*N+x]*255;}
 const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return scaleTex=t;}

const PAL=[['#2fc07a','#ffe08a','#ff6f52'],['#ffc531','#fff2c2','#ff7a3c'],['#ff6f52','#ffe0b8','#ffc531'],['#3d7bff','#c9ecff','#ffb52e'],['#ff7fb6','#ffe6dc','#8a5cff'],['#8a5cff','#e9d6ff','#ff7fb6'],['#cfd6df','#fbf3e4','#a08a74','#f0e2cc']];
const _c=new THREE.Color(),_h={h:0,s:0,l:0};
// belly and crest that suit any skin colour
export function palette(hex,out){out.skin.set(hex);const key='#'+out.skin.getHexString(),p=PAL.find(q=>q[0]===key);if(p){if(p[3])out.skin.set(p[3]);out.belly.set(p[1]);out.crest.set(p[2]);return;}
 out.skin.getHSL(_h);if(_h.s<.22){out.skin.lerp(_c.set('#f0e2cc'),.8*(1-_h.s/.22));out.belly.copy(out.skin).lerp(_c.set('#fff'),.6);out.crest.setHSL(_h.h,_h.s,_h.l*.72);return;}
 let b=null,bd=9;for(const q of PAL){if(q[0]==='#cfd6df')continue;const o={h:0,s:0,l:0};_c.set(q[0]).getHSL(o);let e=Math.abs(o.h-_h.h);e=Math.min(e,1-e);if(e<bd){bd=e;b=q;}}out.belly.set(b[1]);out.crest.set(b[2]);}

const f=v=>{const s=(+v).toFixed(5);return s;};
export function skinMaterial(S,quality){
 const wild=!!S.scarf,U={uScale:{value:scales()},uSk:{value:[0,1,2,3].map(()=>new THREE.Color('#cfd6df'))},uBe:{value:[0,1,2,3].map(()=>new THREE.Color('#eef1f5'))},uCr:{value:[0,1,2,3].map(()=>new THREE.Color('#a9b4c4'))},uSw:{value:new THREE.Vector4(1,0,0,0)},
  uBand:{value:[0,1,2,3,4].map(()=>new THREE.Color('#fff'))},uOld:{value:[0,1,2,3,4].map(()=>new THREE.Color('#fff'))},uFill:{value:[0,1,2,3,4].map(()=>new THREE.Vector4())}, // fill, new on, old on, wet
  uLid:{value:[new THREE.Vector4(1,1,0,0),new THREE.Vector4(1,1,0,0)]},uPup:{value:[new THREE.Vector4(0,0,1,0),new THREE.Vector4(0,0,1,0)]},uT:{value:0},uGlow:{value:0},uHide:{value:0},uGulp:{value:new THREE.Vector4(0,0,0,.1)},uGulpC:{value:new THREE.Color('#ffd362')},uBandAt:{value:new THREE.Vector2(S.bands[0],S.bands[1])},uBlush:{value:wild?.25:.8}};
 const m=new THREE.MeshStandardMaterial({color:'#fff',roughness:.55,metalness:0});m.userData.u=U;
 const E=S.eye;
 m.customProgramCacheKey=()=>'ziki-'+(wild?'w':'l')+quality;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aRest;attribute vec4 aA,aM;uniform vec4 uGulp;varying vec3 vRest,vRN;varying vec4 vA,vM;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=aRest;vRN=normal;vA=aA;vM=aM;\nif(uGulp.z>.001&&aM.x<.5){float gd=length((aRest.xy-uGulp.xy)*vec2(1.,.55))/uGulp.w;transformed+=normal*uGulp.w*.46*uGulp.z*exp(-gd*gd*1.6)*smoothstep(-.6,.2,-aA.w);}');
  const LIP=`(${f(S.lip[0])}+${f(S.lip[1])}*(p.x-${f(S.lip[2])})*(p.x-${f(S.lip[2])})+${f(S.lip[3])}*p.z*p.z/(1.+p.z*p.z*33.3333)+5.*pow(max(0.,${f(S.corner-.005)}-p.x),2.))`;
  const spots=S.spots.map(([x,y,r])=>`e=length(p.xy-vec2(${f(x)},${f(y)}))/${f(r)};sp=max(sp,1.-smoothstep(.78,1.,e));dome+=(e<1.)?normalize(vec2(p.xy-vec2(${f(x)},${f(y)}))+1e-5)*smoothstep(.35,.95,e)*(1.-smoothstep(.95,1.,e)):vec2(0.);`).join('');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vRest,vRN;varying vec4 vA,vM;
uniform sampler2D uScale;uniform vec3 uSk[4],uBe[4],uCr[4],uBand[5],uOld[5];uniform vec4 uSw,uFill[5],uLid[2],uPup[2];uniform vec4 uGulp;uniform vec3 uGulpC;uniform vec2 uBandAt;uniform float uT,uGlow,uBlush,uHide;float zPale=0.;
float zRough;vec3 zN;float zBump;float zEmit;float zEye;float zSoft;float zMouth;vec3 zIrid;
float aas(float e,float x){float w=max(fwidth(x)*.75,.0004);return smoothstep(e-w,e+w,x);}
vec3 sweep(vec3 c[4],float s,float id,out float edge){vec3 r=c[0];edge=0.;for(int i=1;i<4;i++){float k=uSw[i];if(k>0.){float a=k*1.22-.02-s-(id-.5)*.10;float q=smoothstep(0.,.045,a);r=mix(r,c[i],q);edge=max(edge,(1.-smoothstep(0.,.13,abs(a-.03)))*step(k,.999));}}return r;}
vec3 deep(vec3 c){float g=dot(c,vec3(.3,.55,.15));vec3 s=max(c+(c-g)*.35,0.);return s*vec3(.36,.38,.46);}
`).replace('#include <lights_physical_pars_fragment>',THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',`float zd=dot(geometryNormal,directLight.direction);vec3 zw=saturate((zd+vec3(.42,.26,.20)*zSoft)/(1.+vec3(.42,.26,.20)*zSoft));vec3 zirr=mix(vec3(dotNL),zw,.85)*directLight.color;
	vec3 irradiance = dotNL * directLight.color;`).replace('reflectedLight.directDiffuse += irradiance *','reflectedLight.directDiffuse += zirr *'))
  .replace('#include <color_fragment>',`
{vec3 p=vRest;float az=abs(p.z);zRough=.52;zN=vec3(0.);zBump=0.;zEmit=0.;zEye=0.;zMouth=0.;zSoft=1.;zIrid=vec3(0.);vec3 col;float ao=vM.z;
int part=int(vM.x+.5);
// scales, laid from the side and from above
vec3 rn=normalize(vRN);float side=smoothstep(.35,.75,abs(rn.z));
vec4 sA=texture2D(uScale,p.xy*${f(wild?3.5:2.8)}),sB=texture2D(uScale,p.xz*${f(wild?3.5:2.8)}+.37);vec4 sc=mix(sB,sA,side);
vec2 sn=sc.xy*2.-1.;float edge=0.;
if(part==0){
 float s=vA.x;vec3 sk=sweep(uSk,s,sc.a,edge);{float mx=max(sk.r,max(sk.g,sk.b)),mn=min(sk.r,min(sk.g,sk.b));zPale=(1.-smoothstep(.42,.62,(mx-mn)/mx))*smoothstep(.12,.3,mx);}vec3 be=sweep(uBe,s,sc.a,edge),cr=sweep(uCr,s,sc.a,edge);
 vec3 dk=deep(sk);float head=smoothstep(-.35,.35,vA.z);float leg=smoothstep(-.4,.5,vA.w);
 col=sk*mix(.90,1.06,sc.a*.6+sc.b*.4);
 // darker along the back, warm light below
 float up=smoothstep(${f(wild?.42:.34)},${f(wild?.68:.68)},p.y)*(1.-head);col=mix(col,mix(sk,dk,.55),up*.40);
 float belly=${f(S.belly[0])}+(.3-p.x)*${f(S.belly[1])}-p.y; // rises toward the tail
 belly=smoothstep(-.012,.012,belly+(sc.b-.5)*.012)*(1.-leg)*(1.-head)*smoothstep(${f(S.tail.x-.03)},${f(S.tail.x+.07)},p.x);
 float torso=(1.-head)*(1.-smoothstep(-.25,.05,vA.w))*(1.-smoothstep(-.12,.0,vA.y));
 ${wild?`// flank markings, soft chevrons
 float ch=sin((p.x+abs(p.y-.46)*.55)*46.);col=mix(col,mix(sk,dk,.75),smoothstep(.25,.75,ch)*.50*torso*smoothstep(.36,.46,p.y));`:''}
 // five bands that pour down from the back
 {float bx=(uBandAt.x-(p.x-(p.y-.4)*.10))/uBandAt.y;int i=int(floor(bx));if(i>=0&&i<5){float fx=fract(bx);vec4 F=uFill[i];float gap=.5-abs(fx-.5);float shape=aas(.055,gap+(sc.b-.6)*.03);
  float drip=sin(fx*9.4+float(i)*2.1)*.5+sin(fx*4.1+float(i)*1.3+uT*.6)*.5;float h=(${f(wild?.68:.70)}-p.y)/${f(wild?.42:.56)};float wave=F.x*1.45-.16-h+drip*.075*(1.-F.x*.6);float on=aas(0.,wave);
  float m=shape*torso;col=mix(col,uOld[i]*mix(.92,1.05,sc.b),m*F.z*(1.-on*step(.001,F.y)));vec3 nb=uBand[i]*mix(.90,1.06,sc.b);float lipw=(1.-smoothstep(.0,.06,wave))*on*(1.-smoothstep(.9,1.,F.x));
  col=mix(col,mix(nb,nb*1.25+.06,lipw),m*F.y*on);zRough=mix(zRough,.22,m*F.y*on*F.w);zEmit+=lipw*m*F.y*.10;}}
 col=mix(col,be*mix(.93,1.03,sc.b),belly);
 // pearls on the flank
 {float sp=0.,e;vec2 dome=vec2(0.);${spots}sp*=torso*smoothstep(.3,.6,abs(rn.z)+.25)*(1.-belly);col=mix(col,mix(col,vec3(1.),.42),sp);sn=mix(sn,dome*1.2,sp);zRough=mix(zRough,.32,sp);}
 // head: lighter face, dark collar where the helmet ends
 vec3 face=mix(sk,mix(sk,vec3(1.),.30),${f(wild?.22:.42)});face=mix(face,mix(face,be,.55),smoothstep(.03,-.07,p.y-min(${LIP},${f(S.lip[0]+.05)}))*smoothstep(${f(S.corner-.26)},${f(S.corner-.10)},p.x));
 col=mix(col,face*mix(.96,1.03,sc.b),head);
 {float w=mix(.30,.85,smoothstep(${f(S.hinge[1]-.14)},${f(S.hinge[1]+.10)},p.y));float c=(1.-aas(w,vA.z+(sc.b-.5)*.015))*head*smoothstep(${f(S.lip[0]-.09)},${f(S.lip[0]+.03)},p.y);col=mix(col,dk*1.35,c*.95);}
 ${wild?`// a dark stripe through the eye, and a crest edge on the helmet
 {float yy=p.y-(${f(E.p[1])}+(${f(E.p[0])}-p.x)*.42);float st=(1.-smoothstep(.016,.030,abs(yy)*(1.+.0*p.x)))*smoothstep(.10,.16,p.x)*(1.-smoothstep(.62,.72,p.x))*head;col=mix(col,dk*1.1,st*.72);
 float rg=smoothstep(.030,.016,az)*smoothstep(.70,.76,p.y+max(0.,p.x-.2)*.55)*head*step(p.x,.40);col=mix(col,cr,rg*.9);}`:''}
 // crest
 {float c=aas(.02,vA.y+.0);float ridge=smoothstep(-.1,1.,vA.y);col=mix(col,cr*mix(.80,1.12,ridge),c);}
 // legs a touch deeper toward the feet, toes lighter
 col=mix(col,mix(sk,dk,.28*smoothstep(.22,.02,p.y)),leg*.9);
 // tail rings
 {float tl=smoothstep(${f(S.tail.x-.02)},${f(S.tail.x-.14)},p.x);float u=(${f(S.tail.x)}-p.x)/${f(S.tail.len)};float rr=sin(pow(max(u,0.),1.25)*${f(wild?52:40)});col=mix(col,mix(sk,dk,.6),tl*smoothstep(.45,.75,rr)*${f(wild?.55:.38)});col=mix(col,cr,tl*smoothstep(.90,.985,u)*${f(wild?.9:.0)});}
 // nostril, blush, smile
 {float n=length(vec2(p.x-${f(S.nose[0])},(p.y-${f(S.nose[1])})*1.25));col=mix(col,dk*.35,(1.-aas(${f(S.nose[3])},n))*head*step(.02,az));
 float b=length(vec2(p.x-${f(S.cheek[0])},p.y-${f(S.cheek[1])}))/${f(S.cheek[2])};col=mix(col,mix(col,vec3(1.,.28,.22),.55),(1.-smoothstep(.45,1.,b))*uBlush*head);
 float ly=p.y-${LIP};float t=mix(ly,-ly,smoothstep(.35,.65,vM.w));float in0=smoothstep(${f(S.corner-.085)},${f(S.corner-.045)},p.x)*head;float open=smoothstep(${f(S.corner-.012)},${f(S.corner+.012)},p.x);
 float th=mix(.0030,.0056,smoothstep(${f(S.corner-.07)},${f(S.corner+.06)},p.x));float ln=mix(1.-aas(th,abs(ly)),1.-aas(mix(.0056,.0012,smoothstep(.35,.65,vM.w)),t),open)*in0;col=mix(col,dk*.26,ln);sn*=1.-ln;
 // inside of the mouth, with a tongue lying in it
 float in1=(1.-smoothstep(-.0050,-.0025,t))*open*in0*smoothstep(.02,.30,vM.y);vec3 mc=mix(vec3(.34,.040,.085),vec3(.07,.008,.028),smoothstep(${f(S.lip[2])},${f(S.corner-.02)},p.x));
 in1=max(in1,smoothstep(.55,.95,vM.y)*(1.-ln));float pad=(1.-smoothstep(.78,.92,length(vec2((p.x-${f(S.corner+.05)})/${f(wild?.20:.21)},p.z/${f(wild?.060:.092)}))))*step(.5,vM.w);mc=mix(mc,vec3(.88,.17,.24)*(.80+.2*smoothstep(.0,.02,az)),pad);col=mix(col,mc,in1);zMouth=max(in1,ln*.8);zRough=mix(zRough,.6,in1);
 }
 // what was swallowed shines through the skin on its way down
 if(uGulp.z>.001){float gd=length((p.xy-uGulp.xy)*vec2(1.,.86))/uGulp.w;float gs=smoothstep(.15,.5,abs(rn.z)+.22)*(1.-leg*.75)*(1.-zMouth),gc=exp(-gd*gd*5.)*gs*uGulp.z,gh=exp(-gd*gd*.75)*gs*uGulp.z;vec3 gk=uGulpC*uGulpC*.55+uGulpC*.45;col=mix(col,gk,clamp(gh*1.15,0.,1.));col=mix(col,mix(uGulpC,vec3(1.,.98,.88),.62),clamp(gc*.9,0.,1.));zEmit+=gh*.12+gc*.55;}
 zBump=mix(.34,.13,max(head,leg*.7))*mix(1.,.6,belly);
 col=mix(col,col*vec3(1.25,1.2,1.1)+.10,edge*.75);zEmit+=edge*.28;
 zN=mix(vec3(sn.x,0.,sn.y),vec3(sn.x,sn.y,0.),side);
 zIrid=vec3(1.-.9*max(belly,head*smoothstep(${f(S.lip[0]+.06)},${f(S.lip[0]-.02)},p.y)));
}else if(part<3){ // eyes
 float s=vA.x;vec3 sk=sweep(uSk,s,.5,edge);{float mx=max(sk.r,max(sk.g,sk.b)),mn=min(sk.r,min(sk.g,sk.b));zPale=(1.-smoothstep(.42,.62,(mx-mn)/mx))*smoothstep(.12,.3,mx);}vec3 dk=deep(sk);int e=part-1;vec2 q=p.xy;float r=length(q);vec4 L=uLid[e],P=uPup[e];
 float lidc=0.;vec3 lid=mix(sk,vec3(1.),${f(wild?.10:.24)});
 col=mix(mix(dk*1.5,sk,smoothstep(-.3,.34,p.z)*.8),sk,smoothstep(.985,.93,r)*step(.2,p.z));col=mix(col,mix(sk,vec3(1.),${f(wild?.14:.28)}),smoothstep(.93,.86,r)*step(.3,p.z));
 // fine rings on the turret
 col*=1.-.10*smoothstep(.2,.9,sin(r*62.))*step(.78,r);col=mix(col,dk*.75,smoothstep(.745,.715,r));
  {float hr=smoothstep(.735,.775,r)*smoothstep(.98,.93,r)*uHide;col=mix(col,vec3(1.,.93,.70),hr*.92);zEmit+=hr*.55;}
 if(r<.735){float k=r/.70;
  float seam=L.z*(.20-.62*q.x*q.x)+.02;float tilt=L.w*(-q.x);float upE=mix(seam,.80,L.x)+tilt*(1.-.25*L.x);float loE=mix(seam,-.80,L.y);
  float open=aas(0.,upE-q.y)*aas(0.,q.y-loE);float hole=1.-aas(.695,r);open*=hole;
  vec2 c=P.xy;float d=length(q-c);vec3 iris=${wild?'mix(vec3(1.,.62,.08),vec3(.86,.25,.02),smoothstep(.22,.49,d))':'mix(vec3(.36,.20,.10),vec3(.13,.06,.05),smoothstep(.30,.47,d))'};
  float ir=${f(wild?.485:.470)},pr=${f(wild?.290:.400)}*P.z;
  float a=atan(q.y-c.y,q.x-c.x);${wild?'iris*=.86+.22*sin(a*17.+sin(a*5.)*2.)*smoothstep(.24,.38,d);iris*=mix(1.25,.72,smoothstep(-.30,.30,q.y-c.y));':'iris=mix(iris,vec3(.62,.34,.14),smoothstep(.10,-.40,q.y-c.y)*.8);'}
  vec3 eye=mix(vec3(.96,.97,.98),vec3(.70,.76,.84),smoothstep(.45,.72,r)*.75);eye*=mix(1.,.72,smoothstep(.25,.0,upE-q.y)*.8);
  eye=mix(eye,vec3(.035,.03,.05),1.-aas(ir+.028,d));eye=mix(eye,iris,1.-aas(ir,d));eye=mix(eye,vec3(.012,.012,.028),1.-aas(pr,d));
  vec2 g1=q-c-vec2(${wild?'.13,.17':'.15,.185'}),g2=q-c+vec2(.13,.16);float gl=1.-aas(${wild?'.078':'.118'},length(g1));gl=max(gl,(1.-aas(${wild?'.034':'.050'},length(g2)))*.85);
  eye=mix(eye,vec3(1.),gl);zEmit+=gl*open*.75;
  // lids: soft folds, dark lash line where they meet the eye
  float dl=min(abs(q.y-upE),abs(q.y-loE));float shut=1.-smoothstep(.02,.14,upE-loE);vec3 ld=lid*mix(.80,1.05,smoothstep(.0,.22,dl));ld*=1.-.10*smoothstep(.3,.9,sin((q.y>upE?q.y-upE:loE-q.y)*46.));
  float lash=(1.-aas(mix(.030,.050+.045*max(L.z,0.),shut),dl))*hole*(1.-smoothstep(.60,.69,abs(q.x)));ld=mix(ld,vec3(.02,.018,.04),lash*.96);zMouth=lash*(1.-open);eye=mix(eye,vec3(.05,.045,.09),(1.-aas(.032,abs(q.y-upE)))*.9);
  vec3 w=mix(ld,eye,open);col=mix(col,w,hole);zEye=open*hole;zRough=mix(.5,.10,zEye);zSoft=1.-.7*zEye;zN=vec3(0.);}
 col=mix(col,col*1.2+.10,edge*.6);zIrid=vec3(.6*(1.-zEye));
}else{ // leaf-fibre scarf: p.x along, p.y across, p.z=1 on the loose ends
 float a=p.x*170.,b=p.y*30.;float wv=sin(a+3.14*step(0.,sin(b)))*.5+.5,wf=abs(sin(b));vec3 base=mix(vec3(.030,.065,.17),vec3(.085,.16,.33),wv*.45+.4*wf);
 vec3 gold=vec3(.98,.56,.09)*mix(.72,1.05,wv);float ey=abs(p.y)-mix(.30,.36,p.z);col=base;
 float s1=aas(.255,p.x)-aas(.275,p.x)+aas(.29,p.x)-aas(.30,p.x);float tipg=aas(.325,p.x);col=mix(col,gold,clamp((s1+tipg)*p.z,0.,1.));col=mix(col,gold*.95,(1.-p.z)*(1.-aas(.055,abs(abs(p.y)-.27))));
 col=mix(col,col*1.7+vec3(.02,.04,.10),uHide);zEmit+=uHide*.35;
 zN=vec3(0.);zRough=.85;zBump=0.;zSoft=1.3;
}
col=max(mix(vec3(dot(col,vec3(.3,.55,.15))),col,${f(wild?1.14:1.08)}),0.);diffuseColor.rgb=col*mix(vec3(.46,.36,.42),vec3(1.),ao);}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=zRough;')
  .replace('#include <normal_fragment_maps>',`{ // tilt the normal by the scales, in the skin's own frame
 vec3 q0=dFdx(vRest),q1=dFdy(vRest),r0=dFdx(-vViewPosition),r1=dFdy(-vViewPosition);float fz=max(length(q0),length(q1));float fade=1.-smoothstep(.006,.020,fz);
 float dt=zBump*fade;if(dt>0.){vec3 nn=normalize(vRN);vec3 t=zN-nn*dot(nn,zN);
 // solve for the view-space direction of t from screen derivatives
 float a=dot(q0,q0),b=dot(q0,q1),c=dot(q1,q1),d0=dot(q0,t),d1=dot(q1,t),D=a*c-b*b;if(D>1e-14){vec2 k=vec2(c*d0-b*d1,a*d1-b*d0)/D;vec3 vt=r0*k.x+r1*k.y;float l=length(vt);if(l>1e-5)normal=normalize(normal+vt/max(1.,l)*dt*1.9);}}}`)
  .replace('vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;',`
 vec3 zl=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse*.35;float nv=saturate(dot(normal,geometryViewDir));float fr=pow(1.-nv,2.6);
 vec3 rimc=mix(diffuseColor.rgb,vec3(1.,.96,.90),.35)*(.42+dot(zl,vec3(.3,.5,.2))*2.0);
 zPale*=1.-zEye;totalDiffuse+=rimc*fr*.62*(1.-zPale)*(1.-zEye)*(1.-zMouth)*mix(.35,1.,saturate(normal.y*.5+.6));
 // pale skin has no colour to stand out with, so its edge goes soft and dark and draws the silhouette
 {float ed=smoothstep(.66,.16,nv);totalDiffuse*=mix(vec3(1.),vec3(${wild?'.22,.15,.19':'.42,.32,.34'}),ed*zPale);totalSpecular*=1.-ed*zPale*.8;}
 vec3 ir=.5+.5*cos(6.2831*(nv*1.35+vec3(.02,.36,.68))+vRest.x*5.);totalDiffuse+=zIrid*(ir-.42)*diffuseColor.rgb*smoothstep(.15,.75,1.-nv)*(.22+.10*uGlow);
 // the hero never sinks into the dark: a soft fill that fades out as real light arrives
 {const vec3 lw=vec3(.3,.55,.15);float got=dot(totalDiffuse,lw)/max(dot(diffuseColor.rgb,lw),.02);totalDiffuse+=diffuseColor.rgb*.24*(1.-smoothstep(.05,.55,got))*(1.-.8*zMouth)*(.65+.35*normal.y);}
 // and never burns out: however many lamps shine on it, the skin keeps the name of its colour
 {const vec3 lw=vec3(.3,.55,.15);float g0=dot(totalDiffuse,lw)/max(dot(diffuseColor.rgb,lw),.02),lim=mix(1.02,1.25,zPale);if(g0>lim*.75){float k=lim*.75+lim*.45*(1.-exp(-(g0-lim*.75)/(lim*.45)));totalDiffuse=mix(totalDiffuse*(k/g0),diffuseColor.rgb*k,.5*smoothstep(lim,lim*2.5,g0));}totalSpecular=totalSpecular/(1.+dot(totalSpecular,lw)*1.6);}
 vec3 outgoingLight = totalDiffuse + totalSpecular*(1.-.75*zMouth) + totalEmissiveRadiance + diffuseColor.rgb*(zEmit*1.2+uGlow*.15);`);
 };
 return m;}
