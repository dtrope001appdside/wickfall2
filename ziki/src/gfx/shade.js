// One painterly surface for the whole world, and the light it lives in.
// All numbers that a mood changes are shared uniforms, so a mood change touches nothing but these.
import * as THREE from 'three';
const u=v=>({value:v}),c=()=>u(new THREE.Color());
export const U={uWay:u(new THREE.Vector4(1,0,0,0)),uWayY:u(0),/* where the moving way lies (temple run): cos, sin, offset; at rest everywhere else */uT:u(0),uBend:u(new THREE.Vector2()),uX:u(0),uCam:u(new THREE.Vector3()),uWind:u(1),uKey:u(new THREE.Vector3(-.45,.75,.5).normalize()),uSunD:u(new THREE.Vector3(-.12,.2,-1).normalize()),uRim:u(new THREE.Vector3(-.3,.55,-.8).normalize()),
 uKeyC:c(),uRimC:c(),uSkyL:c(),uGnd:c(),uFogC:c(),uFogS:c(),uFogL:c(),uFog:u(new THREE.Vector4(16,.02,-3,.2)),uPaint:u(null),uWater:u(-3),uGlow:u(1),uToy:u(0),/* 1: wood as smooth as a toy (games for the young) */uFoot:u(new THREE.Vector4(0,-99,0,0)),/* where Ziki stands, and how wide the dark is on the ground, for cards that throw no shadows */uWet:u(0),uClear:u(new THREE.Vector4(0,0,0,0)),uNear:u(new THREE.Vector3(.35,1.9,0))}; // uNear: what lies between Ziki and the eye melts away (temple run): from, to (scene z), on
// ---- THE SHIFT (temple run): two times in one place. Light, fog and paint exist twice (A now, B then); up to three fronts roll away from Ziki, and every point
// of the picture knows by its distance on which side of them it lies. uWv: radius of the newest, second and third front, and the time the newest one brings (0 now, 1 then).
export const SHIFT={on:false,paint:false,fine:false,stuff:0,back:false}; // back: what is made now is scenery (worlds.js) and steps behind the way.
// fine: not a weak phone; stuff: which world's stone, wood and metal (0..5). on: materials made from now on know both times. paint: they may also be repainted (worlds only)
const PAIR3=['uKeyC','uRimC','uSkyL','uGnd','uFogC','uFogS','uFogL','uSunD'],PAIRS=new Set([...PAIR3,'uFog']);
for(const n of PAIR3){U[n+'A']=u(U[n].value.clone());U[n+'B']=u(U[n].value.clone());}U.uFogA=u(U.uFog.value.clone());U.uFogB=u(U.uFog.value.clone());
Object.assign(U,{uWv:u(new THREE.Vector4(1e5,1e5,1e5,0)),uWe:u(new THREE.Vector4()),uWc:u(new THREE.Vector3(0,1,0)),uWcv:u(new THREE.Vector3(0,0,-5)),uRay:u(new THREE.Vector4(1,1,0,0)),uWa:c(),uWb:c(),uMx:u(0),uFest:u(1),
 uT1:c(),uT2:c(),uT3:c(),uT4:c(),uT5:c(),uT6:c(),uT7:c(),uTs:u(new THREE.Vector4(1,1,1,1))}); // paint of then: light stone, deep stone, two paints, the light in the inlays, blossom; how much: new colour, pattern, polish, small lights
const WAVEF=`float gK,gD;
float wavKw(float D,float w){if(uWe.x+uWe.y+uWe.z<=.001)return uWv.w;float k=1.-uWv.w;k=mix(k,uWv.w,smoothstep(-w,w,uWv.z-D));k=mix(k,1.-uWv.w,smoothstep(-w,w,uWv.y-D));return mix(k,uWv.w,smoothstep(-w,w,uWv.x-D));}
float wavK(float D){return wavKw(D,.12+.012*D);}
float wavB(float D){vec3 q=(uWv.xyz-D)/(.8+.075*D);return dot(exp(-q*q),uWe.xyz);}
vec3 wavE1(float r,float D){float q=(r-D)/(.22+.045*D);float a=exp(-(q+.9)*(q+.9)*2.2),b=exp(-(q-1.1)*(q-1.1)*1.1),m=exp(-q*q*5.);return uWa*a*1.1+uWb*b*.9+vec3(1.,.98,.92)*m*3.+uWb*step(0.,q)*exp(-max(q,0.)*.42)*.22;}
vec3 wavE(float D){return wavE1(uWv.x,D)*uWe.x+wavE1(uWv.y,D)*uWe.y+wavE1(uWv.z,D)*uWe.z;}
`;
export const WAVE='uniform vec4 uWv,uWe;uniform vec3 uWc,uWa,uWb;uniform float uMx;\n'+WAVEF;
// All of it lies in one row of numbers that goes to a material in one call: asking for each of forty values apart, eighty times a picture, was the dearest thing
// of a frame, and a flip changes nearly all of them. pack() writes the row anew before each picture (gfx.js).
const V4S=['uWv','uWe','uFogA','uFogB','uRay','uTs'],V3S=['uWc','uWa','uWb','uWcv',...PAIR3.flatMap(n=>[n+'A',n+'B']),'uT1','uT2','uT3','uT4','uT5','uT6','uT7'],F1S=['uMx','uFest'],TIMES=new Set([...V4S,...V3S,...F1S]),ROW=new Float32Array((V4S.length+V3S.length)*4),uTimes={value:ROW};
export function pack(){let j=0;for(const n of V4S){const v=U[n].value;ROW[j]=v.x;ROW[j+1]=v.y;ROW[j+2]=v.z;ROW[j+3]=v.w;j+=4;}for(let i=0;i<V3S.length;i++){const v=U[V3S[i]].value;if(v.isColor){ROW[j]=v.r;ROW[j+1]=v.g;ROW[j+2]=v.b;}else{ROW[j]=v.x;ROW[j+1]=v.y;ROW[j+2]=v.z;}if(i<F1S.length)ROW[j+3]=U[F1S[i]].value;j+=4;}}
pack();
const BLOCK=`uniform highp vec4 uTimes[${ROW.length/4}];\n`+V4S.map((n,i)=>`#define ${n} uTimes[${i}]\n`).join('')+V3S.map((n,i)=>`#define ${n} uTimes[${i+V4S.length}].xyz\n`+(i<F1S.length?`#define ${F1S[i]} uTimes[${i+V4S.length}].w\n`:'')).join('');
const OWN=(()=>{const o={uTimes};for(const k in U)if(!TIMES.has(k)&&!PAIRS.has(k))o[k]=U[k];return o;})(); // what is left for a material that knows both times
const each=f=>PAIR3.map(f).join('');
// far from any front it is one time or the other: nothing has to be mixed
const PAIRG='vec3 '+PAIR3.join()+';vec4 uFog;void lightOf(float k){if(k<=0.){'+each(n=>`${n}=${n}A;`)+'uFog=uFogA;}else if(k>=1.){'+each(n=>`${n}=${n}B;`)+'uFog=uFogB;}else{'+each(n=>`${n}=mix(${n}A,${n}B,k);`)+'uSunD=normalize(uSunD);uFog=mix(uFogA,uFogB,k);}}\n';
// (its last line keeps one broken or endless number from growing into a black square when the picture is made small for the glow)
// any shader learns the two times: its light becomes a mix of both, and the front draws its edge over whatever it paints
export function twice(src,frag){let s=src.replace(/uniform\s+(vec3|vec4)\s+([^;]+);/g,(m,t,l)=>{const k=l.split(',').map(x=>x.trim()).filter(n=>!PAIRS.has(n));return k.length?`uniform ${t} ${k.join(',')};`:'';}).replace(/void main\(\)/,'void main0_()');
 return BLOCK+WAVEF+PAIRG+s+(frag?`
void main(){vec3 P=vec3(gl_FragCoord.xy*uRay.xy+uRay.zw,-1.)/gl_FragCoord.w;gD=length(P-uWcv);bool wv=uWe.x+uWe.y+uWe.z>.001;if(wv){vec3 q=P*vec3(1.7,2.3,1.9);gD+=(sin(q.x+q.y)+sin(q.z-q.y*1.35+q.x*.4)+.6*sin(q.y*3.1+q.x*2.7+q.z*2.2))*(.07+.0045*gD);}
 gK=wv?wavK(gD):uWv.w;lightOf(gK);main0_();
#if defined(CALM)&&!defined(FLOOR)
 // values in groups: whatever is not the way has less colour, less glow and less contrast, the more the farther it is (P: the place seen from the eye)
 {float cD=length(P),ck=max(smoothstep(45.,100.,cD),max(smoothstep(3.9,5.6,abs(P.x)),smoothstep(2.6,4.2,P.y)))*mix(.5,1.,smoothstep(6.,60.,cD))*(mix(.66,1.,gK)+max(1.-uFest,0.)*.4);vec3 cc=gl_FragColor.rgb;
 #ifdef ADD
 cc*=1.-.42*ck;
 #else
 cc=mix(vec3(dot(cc,vec3(.3,.56,.14))),cc,1.-.32*ck);float cm=max(cc.r,max(cc.g,cc.b)),ct=mix(.50,.34,ck);if(cm>ct)cc*=(ct+(cm-ct)*(1.-.54*min(ck,1.)))/cm;
 #ifndef SEE
 cc=mix(cc,uFogC,.24*min(ck,1.)*smoothstep(12.,90.,cD));
 #endif
 #endif
 gl_FragColor.rgb=cc;}
#endif
 if(wv)gl_FragColor.rgb+=wavE(gD)
#ifdef SEE
 *min(1.,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b)))*min(gl_FragColor.a+.3,1.)*.5
#endif
 ;gl_FragColor=min(max(gl_FragColor,vec4(0.)),vec4(48.));}`:`
void main(){${/lightOf\(gK\)/.test(s)?'':'gK=uMx;lightOf(uMx);'}main0_();}`);}
// uClear: x, half width, how far back, on: tall things step aside so that a landmark can be seen
export const AW=u(new THREE.Vector4()); // the heart's waking, shared by everything pale
// tileable paint: r soft mottling, g long strokes (bark), b dapples
// 512 points: the big soft shapes are the old ones, finer grain lies on top of them, so that stone close to the eye has a surface and not a blur
export function paintTexture(){const S=512,d=new Uint8Array(S*S*4);const H=(x,y,k)=>{let n=Math.imul(x+k*57,374761393)^Math.imul(y+k*131,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
 // one octave: a net of p by q chance values, read smoothly; sh: how far each point is moved sideways first
 const net=(p,q,k)=>{const t=new Float32Array(p*q);for(let y=0;y<q;y++)for(let x=0;x<p;x++)t[y*p+x]=H(x,y,k);return(a,b)=>{const x=a*p,y=b*q,X=Math.floor(x),Y=Math.floor(y);let u=x-X,v=y-Y;u=u*u*(3-2*u);v=v*v*(3-2*v);const x0=(X%p+p)%p,x1=(x0+1)%p,y0=(Y%q)*p,y1=((Y+1)%q)*p,m=t[y0+x0],n=t[y1+x0];const c=m+(t[y0+x1]-m)*u,e=n+(t[y1+x1]-n)*u;return c+(e-c)*v;};};
 const r1=net(6,6,1),r2=net(14,14,2),r3=net(32,32,3),r4=net(74,74,11),r5=net(167,167,12),w1=net(4,4,7),g1=net(22,3,4),g2=net(44,7,5),g3=net(32,32,6),g4=net(150,18,13),s1=net(9,9,8),s2=net(21,21,9);
 for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i+=4){const a=x/S,b=y/S,w=w1(a,b)*.12,f=r4(a,b)-.5,e=r5(a,b)-.5;const r=.5*r1(a,b)+.3*r2(a,b)+.2*r3(a,b)+.15*f+.11*e,g=.55*g1(a+w,b)+.3*g2(a+w,b)+.15*g3(a,b)+.16*(g4(a+w,b)-.5)+.06*e,q=s1(a,b)*.6+s2(a,b)*.4+.05*f;d[i]=Math.max(0,Math.min(255,r*255));d[i+1]=Math.max(0,Math.min(255,g*255));d[i+2]=Math.max(0,Math.min(1,(q-.42)*4))*255;d[i+3]=255;}
 const t=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;}
export const FOG=`uniform vec3 uFogC,uFogS,uFogL;uniform vec4 uFog;uniform vec3 uSunD;
vec4 fogOf(vec3 w,vec3 cam){vec3 d=w-cam;float D=length(d);vec3 v=d/D;float a=1.-exp(-pow(max(D-uFog.x,0.)*uFog.y,1.25));float low=max(uFog.z-w.y+sin(w.x*.13+w.z*.2)*1.2,0.);float h=(1.-exp(-low*uFog.w))*smoothstep(uFog.x*.35,uFog.x*1.6,D);float s=pow(max(dot(v,uSunD),0.),11.)*.9;vec3 c=mix(uFogC,uFogS,s);c=mix(c,uFogL,h*(1.-a*.6)*(1.-s*.5));return vec4(c,1.-(1.-a)*(1.-h));}`;
const LIGHT=`uniform vec2 uBend;uniform float uThru;uniform vec3 uKey,uRim,uKeyC,uRimC,uSkyL,uGnd;
vec3 lit(vec3 n,vec3 V,vec3 c,float sh){float w=clamp(dot(n,uKey)*.62+.38,0.,1.);w=w*w*(3.-2.*w);vec3 amb=mix(uGnd,uSkyL,clamp(n.y*.5+.5,0.,1.));vec3 K=uKeyC,R=uRimC;
#ifdef TRUE
 // things whose colour matters keep it: the light on them is almost white
 float al=dot(amb,vec3(.33)),kl=dot(K,vec3(.33));amb=mix(amb,vec3(al*1.3+.2),.93);K=mix(K,vec3(kl*1.08),.93);R=mix(R,vec3(dot(R,vec3(.33))),.95);
#endif
 vec3 l=c*(amb+K*w*sh);
 float fr=1.-clamp(dot(n,V),0.,1.);fr*=fr*fr;l+=R*fr*clamp(dot(n,uRim)*.7+.45,0.,1.)*(.12*uThru+c)*.9;
#ifdef LEAF
 float b=pow(clamp(dot(-V,uSunD),0.,1.),8.);l+=c*R*uThru*(.12+.9*b)*clamp(.75-dot(n,uKey)*.5,0.,1.);
#endif
 return l;}`;
const VERT=`#include <common>
#include <shadowmap_pars_vertex>
attribute float aS;uniform float uT,uX,uP,uWind,uWater,uCY;uniform vec3 uCam;uniform vec4 uClear;centroid varying vec3 vC;centroid varying vec4 vF;varying vec2 vU;varying vec3 vW;varying vec3 vN;varying float vE;
${FOG}
${LIGHT}
#ifdef OPEN
attribute vec2 aP;uniform float uOpen;
#endif
#ifdef WET
attribute float aW;varying float vWt;
#endif
#ifdef GROW
uniform float uGrow;
#endif
#ifdef AWAKE
uniform vec4 uAw;uniform vec3 uAk[3]; // how awake the whole place is, where a screen lights up, how strongly
#endif
#ifdef SHIFT
varying vec3 vLoc;
#endif
void main(){vec3 p=position,n=normal;
#ifdef SHIFT
 vLoc=position;
#endif
#ifdef OPEN
 if(aP.x>-.5){float k=clamp(uOpen*1.3-aP.y*.3,0.,1.1);k=k*k*(3.-2.*min(k,1.));float t=length(p.xy);float a2=mix(1.12+aP.y*.12,.16+aP.y*.62,k)+mix(.75,-.62+aP.y*.2,k)*t;float ca=cos(aP.x),sa=sin(aP.x),c2=cos(a2),s2=sin(a2);vec3 rd=vec3(ca,0.,sa),tg=vec3(-sa,0.,ca),al=rd*c2+vec3(0.,s2,0.),up=vec3(0.,c2,0.)-rd*s2;p=tg*p.x*mix(.62,1.,k)+al*p.y+up*p.z+rd*.05;n=tg*n.x+al*n.y+up*n.z;}
#endif
#ifdef USE_INSTANCING
 mat4 m4=modelMatrix*instanceMatrix;
#else
 mat4 m4=modelMatrix;
#endif
#ifdef GROW
 p*=uGrow;
#endif
#if defined(SHIFT)&&defined(PHASE)
 // a piece of one time only: it grows out of the ground behind the front, or crumbles back into it
 
 #ifdef USE_INSTANCING
 float hi=fract(sin(dot(floor(instanceMatrix[3].xz*3.+.5),vec2(12.9,78.2)))*437.5);
 #else
 float hi=.5;
 #endif
 {float Di=distance(m4[3].xyz,uWc);float wd=1.2+.16*Di;float h=wavKw(Di+wd*(.9+.5*hi),wd);
 #if PHASE==1
 h=1.-h;
 #endif
 #ifdef FLY
 float g=1.-h;p*=smoothstep(0.,.22,h);p.y-=g*g*7.;float an=g*(2.5+3.*hi)*(hi<.5?1.:-1.);float cs=cos(an),sn=sin(an);p.xy=mat2(cs,sn,-sn,cs)*p.xy;n.xy=mat2(cs,sn,-sn,cs)*n.xy;p.x+=g*(hi-.5)*5.;
 #elif defined(HANG)
 p.y+=(1.-h)*(1.-h)*16.;p.xz*=smoothstep(0.,.2,h);
 #else
 p.y*=h*(1.+.34*sin(h*3.1416));p.xz*=smoothstep(0.,.35,h)*(1.+.12*sin(h*3.1416));
 #endif
 }
#endif
#ifdef AWAKE
 float hh=fract(sin(dot(m4[3].xz,vec2(12.9,78.2)))*437.585);float wk=smoothstep(0.,.45,uAw.x*(1.5+.012*50.)-hh*.35-.012*min(length(m4[3].xz-vec2(uCam.x,0.)),50.)-.05);
 #ifdef SPROUT
 p*=wk*(1.+.35*sin(wk*3.14));
 #endif
#endif
 #ifdef WRAP
 float wr=floor((uX-m4[3].x)/uP+.5)*uP;if(uClear.w>.5&&m4[3].y>-5.&&m4[3].z<-3.5&&m4[3].z>-76.&&abs(m4[3].x+wr-uClear.x)<(m4[3].z<uClear.z?uClear.y*1.5:uClear.y))p*=0.;
#endif
 vec4 w=m4*vec4(p,1.);vec3 N=normalize(mat3(m4)*n+vec3(0.,1e-6,0.));
#ifdef WRAP
 w.x+=wr;
#endif
#ifdef FRONT
 w.y+=uCY;
#endif
#ifdef SWAY
 {float ph=m4[3].x*.7+m4[3].z*.41+m4[3].y*.3;float g=sin(uT*.9+ph)+.5*sin(uT*2.1+ph*1.7+p.y*.6);float f=sin(uT*3.1+ph*2.+p.x*2.3+p.y*1.7);w.xyz+=aS*uWind*vec3(g*.16+f*.03,f*.045-abs(g)*.02,cos(uT*1.3+ph)*.08);}
#endif
#ifdef MIRROR
 w.y=2.*uWater-w.y;N.y=-N.y;w.x+=sin(w.y*2.2+uT*1.1)*.06*(uWater-w.y)*.5;
#endif
 {float bz=max(uCam.z-w.z-6.,0.);w.xy+=uBend*bz*bz;}
#ifdef SHIFT
 {gD=distance(w.xyz,uWc);float b=uWe.x+uWe.y+uWe.z>.001?wavB(gD):0.;if(b>.002){vec3 a=(w.xyz-uWc)/max(gD,.5);w.xyz+=(a*.35+vec3(0.,1.,0.))*b*(.10+.017*min(gD,90.))*smoothstep(1.5,6.,gD);}gK=wavK(gD);lightOf(gK);}
#endif
 vec4 mv=viewMatrix*w;gl_Position=projectionMatrix*mv;vW=w.xyz;vU=uv;vE=uv.x>=1.99?1.:0.;vN=N;vec3 c=color;
#ifdef WET
 vWt=aW;
#endif
#ifdef USE_INSTANCING_COLOR
 c*=instanceColor;
#endif
#ifdef AWAKE
 {float l=dot(c,vec3(.3,.56,.14));vec3 a=hh<.34?uAk[0]:hh<.67?uAk[1]:uAk[2];float k=wk;
 #ifdef SCREEN
 float dx=w.x-uAw.y;k=max(k,uAw.z*smoothstep(8.,2.,dx)*smoothstep(-22.,-7.,dx));a*=vE>.5?1.7:1.;l=vE>.5?l*.8+.25:l;
 #endif
 
 #ifndef SCREEN
 if(vE>.5)k=0.;
 #endif
 c=mix(c,a*(l*1.9),k);}
#endif
 vec3 V=normalize(uCam-w.xyz);
#ifdef PIX
 vC=c;
#else
 vC=vE>.5?c:lit(N,V,c,1.);
#endif
#ifdef MIRROR
 vF=fogOf(vec3(w.x,2.*uWater-w.y,w.z),uCam);vF.a*=.8; // a reflection is as far away as the thing itself, not deep in the mist
#else
 vF=fogOf(w.xyz,uCam);
#endif
 if(vE>.5)vF.a*=.55;
#ifdef THIN
 vF.a*=.62;
#endif
#ifdef NOFOG
 vF.a*=.0;
#endif
 vec4 worldPosition=w;vec3 transformedNormal=(viewMatrix*vec4(N,0.)).xyz;
#ifdef SHADE
 #include <shadowmap_vertex>
#endif
}`;
const FRAG=`#include <common>
#include <packing>
#ifdef SHADE
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
// the same soft edge as three.js draws (17 looks), but where the outer four and the middle agree the other twelve are left out
float getShadowMask(){
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
 vec3 q=vDirectionalShadowCoord[0].xyz;q.z+=directionalLightShadows[0].shadowBias;vec2 e=min(q.xy,1.-q.xy);if(!receiveShadow||min(e.x,e.y)<0.||q.z>1.)return 1.;vec2 d=directionalLightShadows[0].shadowRadius/directionalLightShadows[0].shadowMapSize;
 #define LK(x,y) texture2DCompare(directionalShadowMap[0],q.xy+d*vec2(x,y),q.z)
 float a=LK(-1.,-1.)+LK(1.,-1.)+LK(-1.,1.)+LK(1.,1.)+LK(0.,0.);if(a<.5||a>4.5)return a*.2;
 a+=LK(0.,-1.)+LK(-1.,0.)+LK(1.,0.)+LK(0.,1.)+LK(-.5,-.5)+LK(0.,-.5)+LK(.5,-.5)+LK(-.5,0.)+LK(.5,0.)+LK(-.5,.5)+LK(0.,.5)+LK(.5,.5);return a/17.;
#else
 return 1.;
#endif
}
#endif
uniform vec4 uFoot;uniform sampler2D uPaint;uniform float uToy,uT,uWater,uGlow,uWet,uA;uniform vec3 uCam,uTint;uniform vec4 uWay;uniform float uWayY;centroid varying vec3 vC;centroid varying vec4 vF;varying vec2 vU;varying vec3 vW;varying vec3 vN;varying float vE;
#ifdef WET
varying float vWt;
#endif
${FOG}
${LIGHT}
#ifdef NEAR
uniform vec3 uNear;
#endif
#ifdef SHIFT
varying vec3 vLoc;
#ifdef PAINT
// a painted frieze: two gilded lines, a coloured band, and a stepped line of light in it. x: gold, y: band, z: light, w: which paint
vec4 frieze(vec2 q,float e){float r=q.y/3.1,i=floor(r),y=(r-i)*3.1;float band=smoothstep(.06-e,.06+e,y)*smoothstep(.70+e,.70-e,y),g=smoothstep(.045+e,.0,abs(y-.05))+smoothstep(.045+e,.0,abs(y-.71));
 float s=abs(fract(q.x/.92+i*.5)-.5)*2.;s=floor(s*3.99)/3.;float ln=smoothstep(.05+e,.012,abs(y-.2-s*.34));float dt=smoothstep(.10+e,.04,length(vec2((fract(q.x/.92+i*.5)-.5)*.92,y-.24)));return vec4(g,band*(1.-.5*smoothstep(.12,.02,abs(y-.63)))*(1.+.0*y),max(ln,dt)*band,mod(i,2.));}
#endif
#endif
#ifdef RUIN
uniform vec3 uRa,uRb,uRc,uRe;uniform float uRh;
#endif
void main(){
float cov=1.,hz=0.;
#ifdef RUIN
 // the same giant a thousand years later: broken off high up, holes in its walls, its lamps out, things growing on it
 vec4 ru=texture2D(uPaint,vec2(vLoc.x*.0063+vLoc.z*.0041,vLoc.y*.0052+vLoc.z*.003)),rv=texture2D(uPaint,vec2(vLoc.x+vLoc.z*.7,vLoc.y)*.021);// how high it still stands depends on the place on the ground alone: so nothing can hang in the air above a gap. Its holes are only dark hollows
 vec2 rq=vec2(vLoc.x+vLoc.z*.35,vLoc.z-vLoc.x*.2);float rh=vLoc.y-uRh-(texture2D(uPaint,rq*.0052+.31,3.).r-.5)*120.-(texture2D(uPaint,rq*.019,2.5).r-.5)*26.-(floor(texture2D(uPaint,rq*.05,2.5).b*3.)-1.)*3.;if(rh>0.)discard;float rho=smoothstep(.56,.64,rv.g)*smoothstep(uRh*.1,uRh*.2,vLoc.y)*step(.25,ru.b);
#endif
#ifdef NEAR
 // between Ziki and the eye, and everything of the scenery that comes within arm's reach of the eye, fades: softly by coverage where the picture has several looks a point, else by a short band
 {float s=max(abs(vW.x-uCam.x)-2.8,0.)*.6,r=distance(vW,uCam),k=0.;
 #if NEAR==1
 k=smoothstep(uNear.x+s,uNear.y+s,vW.z);
 #else
 k=smoothstep(uNear.x+s+.8,uNear.y+s+2.2,vW.z)*smoothstep(3.9,5.,vW.y)*smoothstep(7.5,5.5,abs(vW.x-uCam.x)); // whatever flies or hangs across the line of sight
 #endif
 #ifdef SCENE
 k=max(k,smoothstep(6.2,NB,r+(texture2D(uPaint,gl_FragCoord.xy*.0016).r-.5)*1.2)*smoothstep(.7,1.5,vW.y)*smoothstep(1.05,.62,abs(gl_FragCoord.x*uRay.x+uRay.z))*max(smoothstep(6.1,6.7,abs(vW.x)),smoothstep(4.,4.8,vW.y))); // the walls of a chute stay
 #endif
 k*=uNear.z;hz=smoothstep(0.,.5,k)*.6;k=smoothstep(.38,.72,k);if(k>.001){float g=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
 #ifdef COVER
 cov=1.-k+(g-.5)*.12*step(.02,k);if(cov<.06)discard;cov=min(cov,1.);
 #else
 if(k>g*.98+.01)discard;
 #endif
 }}
#endif
#ifdef MIRROR
 if(vW.y>uWater)discard;
#endif
#ifdef CLIPW
 if(vW.y<uWater)discard;
#endif
 vec3 c=vC,bump=vec3(0.);
 if(vE>.5){c*=uGlow;}else{
#ifdef BARK
 vec3 b=texture2D(uPaint,vU).rgb;float b1=texture2D(uPaint,vU+vec2(.014,0.)).g;bump=normalize(vec3(-vN.z,0.,vN.x)+1e-4)*(b.g-b1)*2.6;float gr=mix(smoothstep(.36,.62,b.g),.55,smoothstep(.005,.028,length(fwidth(vU))));c*=.42+.78*gr+.35*b.r*gr;
 if(uToy>.5){float l=dot(vC,vec3(.3,.56,.14)),gv=smoothstep(.42,.56,texture2D(uPaint,vU*vec2(.45,.22)).g);bump*=.12;c=mix(mix(vec3(.17,.09,.06),vec3(.43,.26,.155),smoothstep(.02,.34,l))*(.84+.24*gv),vC*1.2,smoothstep(.0,.05,vC.g-vC.r));}
#elif defined(HEWN)
 vec3 wq=vec3(vW.x*uWay.x-vW.z*uWay.y+uWay.z,vW.y-uWayY,vW.x*uWay.y+vW.z*uWay.x+uWay.w),
#if defined(LITE)||defined(DUO)
 fN=normalize(cross(dFdx(vW),dFdy(vW))),
#else
 fN=vN,
#endif
 nq=abs(vec3(fN.x*uWay.x-fN.z*uWay.y,fN.y,fN.x*uWay.y+fN.z*uWay.x)); // the side a flat wall really shows, not the softened one: else its paint is drawn out into streaks
 nq*=nq;nq*=nq;nq/=nq.x+nq.y+nq.z+1e-5;
 
#ifdef LITE
 vec3 b=texture2D(uPaint,(nq.y>.5?wq.xz:nq.x>.5?wq.zy:wq.xy)*.34).rgb;
#elif defined(DUO)
 vec3 b=mix(texture2D(uPaint,(nq.x>nq.z?wq.zy:wq.xy)*.34).rgb,texture2D(uPaint,wq.xz*.34).rgb,nq.y); // the two walls are never seen mixed on cut stone: one look less
#else
 vec3 px=texture2D(uPaint,wq.zy*.34).rgb,py=texture2D(uPaint,wq.xz*.34).rgb,pz=texture2D(uPaint,wq.xy*.34).rgb;vec3 b=px*nq.x+py*nq.y+pz*nq.z;
#endif
 float big=texture2D(uPaint,vec2(wq.x+wq.z*.7,wq.y+wq.z*.4)*.06).r;
 float pit=smoothstep(.42,.26,b.r),fl=smoothstep(.62,.72,b.b*.5+b.r*.5);c*=(.80+.36*b.r)*(.76+.5*big);c*=1.-.24*pit;c+=c*fl*.16;bump=vec3((b.g-.5)*.28,(b.r-.5)*.5,(b.b-.5)*.14);
#ifndef LITE
 // layers in the rock, and old signs cut into it here and there: a dark groove with a lit lower lip
 c*=.86+.22*smoothstep(.44,.56,textureLod(uPaint,vec2(wq.x*.012+wq.z*.01,wq.y*.13),3.).r);
 float cut=smoothstep(26.,13.,length(uCam-vW))*(1.-smoothstep(.12,.3,nq.y));
 if(cut>.01){vec2 gp=(nq.x>nq.z?wq.zy:wq.xy)*.78,gi=floor(gp),f=fract(gp)-.5;float gh=fract(sin(dot(gi,vec2(12.9898,78.233)))*43758.5453);if(gh>.62){vec2 f2=f+vec2(0.,.03);float g,g2;
  if(gh>.86){g=min(abs(length(f)-.31),min(abs(length(f)-.19),abs(length(f)-.05)));g2=min(abs(length(f2)-.31),min(abs(length(f2)-.19),abs(length(f2)-.05)));}
  else if(gh>.74){vec2 a=abs(f),e=abs(f2);g=min(abs(max(a.x,a.y)-.33),abs(a.x+a.y-.27));g2=min(abs(max(e.x,e.y)-.33),abs(e.x+e.y-.27));}
  else{g=abs(abs(fract(f.x*3.+.5)-.5)*.42-f.y-.1);g2=abs(abs(fract(f2.x*3.+.5)-.5)*.42-f2.y-.1);g=max(min(g,abs(abs(f.y)-.30)),abs(f.x)-.42);g2=max(min(g2,abs(abs(f2.y)-.30)),abs(f2.x)-.42);}
  float wear=smoothstep(.25,.5,big+b.r*.3),k=smoothstep(.036,.016,g)*cut*wear,k2=smoothstep(.036,.016,g2)*cut*wear;c*=1.-.5*k;c+=c*.45*k2*(1.-k);}}
#endif
#elif defined(ROCK)
 vec3 wq=vec3(vW.x*uWay.x-vW.z*uWay.y+uWay.z,vW.y-uWayY,vW.x*uWay.y+vW.z*uWay.x+uWay.w);vec3 fN=abs(cross(dFdx(wq),dFdy(wq)));vec2 q=(fN.y>max(fN.x,fN.z)?wq.xz:fN.x>fN.z*1.03?wq.zy:wq.xy)*.17;vec3 b=texture2D(uPaint,q).rgb;vec3 b1=texture2D(uPaint,q+vec2(.004,.03)).rgb;float st=smoothstep(.44,.56,textureLod(uPaint,vec2(wq.x*.012+wq.z*.01,wq.y*.13),3.).r);c*=(.62+.62*b.r)*(.72+.42*st);bump=vec3(0.,(b1.r-b.r)*1.5+(st-.5)*.25,0.);
#else
 vec3 b=texture2D(uPaint,vU*.5+vW.xy*.05).rgb;c*=.78+.44*b.r;
#endif
#ifdef RICH
 // grown and weathered things, known by a mark in uv.x: a crown of single leaves with an eaten outline (-30), and a rock with grass, moss and layers (-15); pale walls on them have joints
 {float D0=distance(vW,uCam),nf=smoothstep(120.,35.,D0);vec3 wr=vec3(vW.x*uWay.x-vW.z*uWay.y+uWay.z,vW.y-uWayY,vW.x*uWay.y+vW.z*uWay.x+uWay.w),nr=abs(vec3(vN.x*uWay.x-vN.z*uWay.y,vN.y,vN.x*uWay.y+vN.z*uWay.x));vec2 q=nr.y>max(nr.x,nr.z)?wr.xz:nr.x>nr.z?wr.zy:wr.xy;
  if(vU.x<-20.){if(nf>.01){float best=.0,id=.5,rib=0.;for(int i=0;i<4;i++){float fi=float(i),r0=.5+fi*.8,rc=cos(r0),rs=sin(r0);vec2 g=mat2(rc,rs,-rs,rc)*q*(2.3+fi*.35)+vec2(fi*.37,fi*.71),ci=floor(g);float h=fract(sin(dot(ci+fi*7.,vec2(12.9898,78.233)))*43758.5453),a=h*6.283,ca=cos(a),sa=sin(a);vec2 f=mat2(ca,sa,-sa,ca)*(g-ci-.5-.34*vec2(fract(h*7.3)-.5,fract(h*13.7)-.5));float s=1.-dot(f*vec2(1.75,3.1),f*vec2(1.75,3.1));if(s>0.){best=.45+.55*smoothstep(0.,.55,s);id=h;rib=smoothstep(.055,.015,abs(f.y));bump=(vec3(ca,sa,.3)-.4)*.42*nf;}}
    float e=abs(dot(normalize(vN),normalize(uCam-vW)));if(best<.1&&e<.62*nf)discard;if(e<.26*nf+.34*(id-.5))discard;c*=mix(1.,(.40+.72*best)*(.74+.52*id)*(1.+.22*rib),nf)*(.86+.24*smoothstep(-.6,.8,vN.y));}}
  else if(vU.x<-12.){vec3 t1=texture2D(uPaint,q*.11).rgb,t2=texture2D(uPaint,q*.43+.3).rgb;float gr=smoothstep(.0,.10,vC.g-max(vC.r,vC.b));
   vec3 rk=c*(.55+.55*t1.r+.35*t2.r)*(.70+.45*smoothstep(.42,.58,textureLod(uPaint,vec2(wr.x*.010+wr.z*.012,wr.y*.10),3.).r));rk*=1.-.35*smoothstep(.42,.30,t2.r);rk=mix(rk,vec3(.17,.26,.09)*(.6+t2.r),smoothstep(.54,.66,t1.b*.4+t1.r*.6)*smoothstep(-.2,.5,vN.y)*.75);
   float bl=texture2D(uPaint,vec2(q.x*1.3,q.y*.9)).g,pt=smoothstep(.40,.60,t1.r*.65+t2.r*.35);vec3 gs=mix(vec3(.10,.23,.075),vec3(.36,.46,.12),pt)*(.50+.95*bl*mix(.6,1.,nf));gs=mix(gs,vec3(.34,.25,.15)*(.6+.6*t2.r),smoothstep(.36,.27,t1.r)*.8);
   c=mix(rk,gs,gr);bump=vec3((t2.g-.5)*.55,(t2.r-.5)*.8,(t2.b-.5)*.3);}
  #ifdef LEAF
  else if(vE<.5){float mx=max(vC.r,max(vC.g,vC.b)),sa=(mx-min(vC.r,min(vC.g,vC.b)))/max(mx,.02),dl=(1.-smoothstep(.40,.6,sa))*step(.16,mx)*smoothstep(.6,.3,nr.y);if(dl>.01){vec2 K=vec2(2.1,1.05),k=q/K;k.x+=.5*mod(floor(k.y),2.);vec2 id=floor(k),f=(k-id)*K,e=min(f,K-f);float h=fract(sin(dot(id,vec2(12.9,78.2)))*437.5),j=smoothstep(.07+D0*.0012,.02,min(e.x,e.y));float t1=texture2D(uPaint,q*.09).r;c*=mix(1.,(.80+.26*h)*(1.-.34*j*nf)*(.70+.6*t1),dl);c=mix(c,c*vec3(.62,.74,.50),dl*smoothstep(.56,.70,t1+texture2D(uPaint,q*.37).r*.12)*.8);}}
  #endif
 }
#endif
#ifdef VEIN
 float r=abs(vU.x-.5);float vv=smoothstep(.035,.0,r)*.5+smoothstep(.12,.0,abs(fract((vU.y-r*.9)*6.)-.5)-.38)*.0;float st=smoothstep(.42,.5,abs(fract((vU.y-r*.8)*5.5)-.5));c*=1.-st*.16;c+=c*vv*.6;
#endif
#ifdef CARVE
 // what a thing is made of, read from its colour: stone with cut courses or veins, gold and bronze, painted wood. All of it is reckoned from the place in the world
 float cM=0.,cW=0.,cN=0.;{vec3 wr=vec3(vW.x*uWay.x-vW.z*uWay.y+uWay.z,vW.y-uWayY,vW.x*uWay.y+vW.z*uWay.x+uWay.w),nr=abs(vec3(vN.x*uWay.x-vN.z*uWay.y,vN.y,vN.x*uWay.y+vN.z*uWay.x));float D0=length(vW-uCam),nf=smoothstep(75.,24.,D0),mx=max(vC.r,max(vC.g,vC.b)),mn=min(vC.r,min(vC.g,vC.b)),sa=(mx-mn)/max(mx,.02),fl=smoothstep(.55,.8,nr.y);cN=nf;
  vec2 q=nr.x>nr.z?wr.zy:wr.xy,q2=fl>.5?wr.xz:q;vec3 T=texture2D(uPaint,q2*.27).rgb;float gr=texture2D(uPaint,vec2(q2.y*.9,q2.x*.085)).g;
  cM=smoothstep(.45,.7,sa)*smoothstep(.27,.38,vC.g/max(vC.r,.01))*smoothstep(.0,.12,(vC.g-vC.b)/max(mx,.02))*smoothstep(-.02,.1,(vC.r-vC.g)/max(mx,.02));float dl=1.-smoothstep(.64,.84,sa);cW=(1.-cM)*(1.-dl);
  float m=(.80+.40*T.r);
  #if STUFF==3||STUFF==2
  // marble: veins, and a hair of a joint between great slabs
  float vn=abs(texture2D(uPaint,q2*.048+T.rg*.05).r-.5);m*=1.-dl*.34*smoothstep(.03,.0,vn);
  #define CX 2.7
  #define CY 1.9
  #define CJ .22
  #elif STUFF==1
  #define CX 2.0
  #define CY 1.3
  #define CJ .42
  #else
  #define CX 1.5
  #define CY .76
  #define CJ .46
  #endif
  #if CARVE==2
  if(fl<.5&&dl>.02&&nf>.01){vec2 k=vec2(q.x/CX,q.y/CY);k.x+=.5*mod(floor(k.y),2.);vec2 id=floor(k),f=(k-id)*vec2(CX,CY),e=min(f,vec2(CX,CY)-f);float h=fract(sin(dot(id,vec2(12.9,78.2)))*437.5),j=smoothstep(.055+D0*.0012,.012,min(e.x,e.y)),lip=smoothstep(.13,.05,f.y)*(1.-j)+smoothstep(.13,.05,e.x)*.3*(1.-j);float w=dl*nf;m*=mix(1.,(.84+.30*h)*(1.-CJ*j)*(1.+.22*lip),w);
   // here and there a block bears a sign: a ring, a step, a wave; dark groove, lit lower edge
   if(h>.72){vec2 g=(f-.5*vec2(CX,CY))/CY;float hh=fract(h*57.3),a,b;vec2 g2=g+vec2(0.,.045);
    if(hh<.34){a=min(abs(length(g)-.30),abs(length(g)-.12));b=min(abs(length(g2)-.30),abs(length(g2)-.12));}else if(hh<.67){a=abs(abs(g.x)+abs(g.y)-.32);b=abs(abs(g2.x)+abs(g2.y)-.32);a=min(a,abs(max(abs(g.x),abs(g.y))-.1));b=min(b,abs(max(abs(g2.x),abs(g2.y))-.1));}else{a=max(abs(g.y-.14*sin(g.x*11.)),abs(g.x)-.6);b=max(abs(g2.y-.14*sin(g2.x*11.)),abs(g2.x)-.6);}
    float ez=.035+D0*.0012,o=smoothstep(ez+.02,ez-.02,a)*w,l2=smoothstep(ez+.02,ez-.02,b)*w*(1.-o);m*=1.-.48*o+.40*l2;}}
  #endif
  // painted wood shows its grain, and the bare board where the paint has gone; metal is beaten, and green or rusty in the hollows
  if(fl>.5&&cW>.02){float pk=wr.z/.62,pf=abs(fract(pk)-.5)*.62,ph=fract(sin(floor(pk)*12.9)*437.5);m*=1.-cW*nf*(.42*smoothstep(.27,.30,pf)-.22*(ph-.4));} // boards
  m*=mix(1.,.95+.10*gr,cW*nf);float chip=smoothstep(.40,.24,T.r)*cW*nf;m*=mix(1.,mix(.70,.92,gK)+.12*T.b+.2*T.r,cM);
  c*=m;c=mix(c,vec3(.13,.085,.06)*(.5+gr),chip*.26*(1.-.6*gK));
  c=mix(c,(STUFF==1?vec3(.24,.075,.03):vec3(.09,.26,.21))*(.4+T.r),cM*smoothstep(.52,.36,T.r)*(STUFF==0?.24:STUFF==1||STUFF==4?.18:.0)*(1.-gK*.95));
  // worn edges are pale, feet are dark
  float cv=length(fwidth(vN))/max(length(fwidth(vW)),.004);c*=1.+smoothstep(1.2,5.,cv)*smoothstep(.35,.6,T.g)*.5*nf*(1.-.5*cW);
  c*=1.-.38*smoothstep(2.4,-.6,vW.y+uBend.y*0.)*(1.-fl)*(.55+.9*T.r)*step(-.9,vN.y);
  bump+=vec3((T.g-.5)*.35,(T.r-.5)*.6,(T.b-.5)*.2)*nf*(cM*.12+dl*.22);}
#endif
#ifdef SHIFT
 vec3 gGlow=vec3(0.);float gSt=0.;
 #ifdef PAINT
 if(gK>.002){float mx=max(vC.r,max(vC.g,vC.b)),mn=min(vC.r,min(vC.g,vC.b)),l=dot(vC,vec3(.3,.56,.14)),grn=smoothstep(.04,.22,(vC.g-max(vC.r,vC.b))/max(vC.g,.02)),dull=1.-smoothstep(.42,.72,(mx-mn)/max(mx,.02));vec3 t=c;float dt=clamp(dot(c,vec3(.3,.56,.14))/max(l,.004),.45,1.4); // the grain, joints and wear drawn so far
  vec3 wt=vec3(vW.x*uWay.x-vW.z*uWay.y+uWay.z,vW.y-uWayY,vW.x*uWay.y+vW.z*uWay.x+uWay.w),nt=abs(vec3(vN.x*uWay.x-vN.z*uWay.y,vN.y,vN.x*uWay.y+vN.z*uWay.x));
 #if defined(LEAF)
  t=mix(c*vec3(.80,1.05,1.25),uT6*(l*2.6+.10)*dt,smoothstep(.50,.62,texture2D(uPaint,wt.xz*.09+wt.y*.05).r)*uTs.x*smoothstep(.95,.6,dull));
 #elif defined(BARK)
  t=mix(c,vec3(l)*vec3(1.15,.95,.8),.5);{vec2 q=vec2(vU.x*3.,vU.y*1.6+vU.x*3.*.5),i=floor(q);float h=fract(sin(dot(i,vec2(12.9,78.2)))*437.5);vec2 f=fract(q)-.5;gGlow=uT5*exp(-dot(f,f)*60.)*step(.45,h)*(.7+.3*sin(uT*3.+h*40.))*uTs.w;}
 #else
  gSt=max(dull,grn);
  #ifdef PIX
  vec3 st=mix(uT2,uT1,smoothstep(.02,.55,l+grn*.12))*(.90+.18*b.r);
  #else
  vec3 st=uT1*(l+grn*.05)*(1.75-.4*l);
  #endif
  #ifdef FLOOR
  // the way: pale polished stone, a line of light between the lanes, light that runs along it
  if(vN.y>.5){float ax=abs(vLoc.x),al=wt.x+wt.z,ez=.006+gD*.0011;float ln=smoothstep(.045+ez,.012,abs(ax-1.105)),ha=exp(-abs(ax-1.105)*9.);float run=.55+.45*pow(.5+.5*sin(al*.33-uT*5.),4.);vec2 d=vec2(vLoc.x,vLoc.z);float md=abs(d.x)+abs(d.y)*.95;float dm=smoothstep(.035+ez,.01,abs(md-.62))+smoothstep(.03+ez,.01,abs(md-.40))*.6;float mid=smoothstep(1.13,1.09,ax);st=uT7*mix(.72,1.12,b.r)*mix(.82,1.12,mid);st=mix(st,uT7*2.1,dm*.5*smoothstep(60.,22.,gD));gSt=1.;gGlow=uT5*(ln*1.7+ha*.16+dm*mid*.22*smoothstep(50.,16.,gD))*run*uFest*smoothstep(170.,60.,gD);}
  #else
  float vert=smoothstep(.45,.2,nt.y),e1=.01+gD*.0014;vec2 q=vec2(nt.x>nt.z?wt.z:wt.x,wt.y);
  float n1=smoothstep(70.,26.,gD),n2=smoothstep(34.,75.,gD)*smoothstep(420.,150.,gD);vec4 f=n1>.01?frieze(q,e1)*vec4(n1,n1,n1,1.):vec4(0.);if(n2>.01){vec4 F=frieze(q/5.5,e1/5.5);F.xyz*=n2;f=f+F;}
  f.xyz*=vert*uTs.y;vec3 pt=mix(uT3,uT4,step(.5,fract(f.w*.5)*2.));st=mix(st,pt*(.75+.5*b.r)*mix(1.,l*2.+.3,.35),clamp(f.y,0.,1.)*.92);st=mix(st,vec3(1.0,.62,.17)*(.55+l),clamp(f.x,0.,1.));gGlow=uT5*f.z*gSt*uFest*(.8+.2*sin(uT*2.+q.x));
  #endif
  #ifndef FLOOR
  st*=mix(1.,dt,.85);
  #endif
  t=mix(c,st,gSt*uTs.x);
 #endif
  c=mix(c,t,gK);bump*=1.-.75*gK*gSt;gGlow*=gK;gSt*=gK;}
 #endif
#endif
#ifdef CLOSE
 // close to the eye the paint would blur: a finer grain with small chips in it, fading out before it could shimmer
 {float nc=smoothstep(17.,6.,distance(vW,uCam));if(nc>.01){vec3 wc=vec3(vW.x*uWay.x-vW.z*uWay.y+uWay.z,vW.y-uWayY,vW.x*uWay.y+vW.z*uWay.x+uWay.w),fN2=normalize(cross(dFdx(vW),dFdy(vW))),na=abs(vec3(fN2.x*uWay.x-fN2.z*uWay.y,fN2.y,fN2.x*uWay.y+fN2.z*uWay.x));vec3 g=texture2D(uPaint,(na.y>max(na.x,na.z)?wc.xz:na.x>na.z?wc.zy:wc.xy)*1.15).rgb;
  c*=1.+nc*((g.r-.45)*.30-.09*smoothstep(.34,.25,g.b));bump+=(g.gbr-.5)*vec3(.09,.11,.09)*nc;}}
#endif
#ifdef PIX
 float sh=1.;
 #ifdef SHADE
 sh=getShadowMask();
 #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
 sh=mix(1.,sh,directionalLightShadows[0].shadowIntensity);
 #endif

 #endif
 vec3 n=normalize(vN+bump+vec3(0.,1e-5,0.)),V=normalize(uCam-vW);c=lit(n,V,c,sh);
 #ifdef CARVE
 {vec3 rf=reflect(-V,n);float fr=pow(1.-max(dot(n,V),0.),4.);if(cM>.02){vec3 ev=mix(uGnd*.7,uSkyL*1.15,smoothstep(-.2,.3,rf.y))+uFogS*.8*exp(-rf.y*rf.y*18.)+(uRimC*1.5+.15)*pow(max(dot(rf,uRim),0.),16.);c=mix(c,c*.55+vC*ev*.95+ev*fr*.35,cM*(.45+.4*cN));}
 #if STUFF>=2&&STUFF<=4
 c+=(1.-cM)*(1.-cW)*mix(uFogS,uSkyL,smoothstep(-.1,.6,rf.y))*fr*.30*cN;
 #endif
 c+=cW*uRimC*pow(max(dot(rf,uRim),0.),26.)*.18;}
 #endif
 #if defined(SHIFT)&&defined(PAINT)
 if(gSt>.01){float fr=pow(1.-max(dot(n,V),0.),4.);vec3 rf=reflect(-V,n);c+=gSt*uTs.z*(mix(uFogS,uSkyL,smoothstep(-.1,.7,rf.y))*fr*.55+uRimC*pow(max(dot(rf,uRim),0.),22.)*.7);}
 #endif
 #ifdef WET
 // a skin of water: dark wood under it, a broad mirror of the sky on top, and bright streaks that run with the slope
 {float up=smoothstep(.1,.85,vN.y+bump.y*.2),q=vU.x*1.7;float r1=texture2D(uPaint,vec2(q,vW.x*.028-uT*.16)).g,r2=texture2D(uPaint,vec2(q*1.9+.3,vW.x*.05-uT*.34)).g;float st=smoothstep(.54,.62,r1*.5+r2*.5);
 vec3 sky=uSkyL*1.15+uKeyC*.42+.1;float br=smoothstep(.35,.7,texture2D(uPaint,vec2(vW.x*.045-uT*.42,.37+q*.12)).r);vec3 wc=c*vec3(.36,.42,.52)+sky*(up*(.14+.55*br)+pow(1.-max(dot(n,V),0.),3.)*.5);wc+=(sky+.25)*st*(.12+up*(.9+1.4*br));c=mix(c,wc,vWt);}
 #endif
 #if defined(ROCK)||defined(BARK)
 float sp=pow(max(dot(reflect(-V,n),uRim),0.),18.)*uWet;float sp2=pow(1.-max(dot(n,V),0.),4.)*uWet;c+=uSkyL*(sp*1.6+sp2*.5)*(.4+b.r);
 #endif
#endif
#ifdef SCENE
 // no shadow is a hole: where the light does not reach, the air itself fills it, more from above, with the grain of the stone in it, and edges catch a cool line
 {float l0=dot(c,vec3(.3,.56,.14)),dk=smoothstep(.17,.0,l0)*mix(.55,1.,gK);if(dk>.004){vec3 n0=normalize(vN+bump*.8+vec3(0.,1e-5,0.)),V0=normalize(uCam-vW);float f0=1.-max(dot(n0,V0),0.);c+=(uSkyL*.115+uFogC*.30)*(.30+.55*clamp(n0.y*.5+.5,0.,1.)+.30*clamp(dot(n0,V0),0.,1.))*(.45+1.1*b.r)*dk+mix(uSkyL,uRimC,.35)*f0*f0*f0*.22*dk;}}
#endif
#ifdef SHIFT
 c+=gGlow;
#endif
 }
#ifdef RUIN
 {float l=dot(vC,vec3(.3,.56,.14)),up=smoothstep(.15,.6,vN.y+(rv.r-.5)*1.2);vec3 q=mix(uRa,uRb,smoothstep(.3,.7,rv.r*.6+ru.r*.4))*(.35+l*1.5)*(uSkyL*1.1+uKeyC*.55);q=mix(q,uRc*(uSkyL+uKeyC*.7)*(.5+rv.b*.8),up*.85);q*=(1.-.45*smoothstep(-16.,0.,rh))*(1.-.6*rho);c=vE>.5?uRa*.12+uRe*step(.72,fract(sin(dot(floor(vLoc*.09),vec3(12.9,78.2,37.7)))*437.5))*(.75+.25*sin(uT*2.+vLoc.x)):q;}
#endif
#ifdef SHIFT
 if(vE>.5)c*=1.+gK*(uFest-.6)*.8;
#endif
 #if defined(SCENE)&&!defined(FLOOR)
 // THEN the first metres beside the way step back: less colour, less light, so that the way and its dangers lead
 if(gK>.002){float bz=max(uCam.z-vW.z-6.,0.),sx=abs(vW.x-uBend.x*bz*bz),k=gK*smoothstep(4.2,5.,sx)*smoothstep(17.,12.,sx);c=mix(vec3(dot(c,vec3(.3,.56,.14))),c,1.-.26*k)*(1.-(vE>.5?.34:.10)*k);}
 #endif
 if(uFoot.w>.01){vec3 fd=vW-uFoot.xyz,fu=cross(dFdx(vW),dFdy(vW));float hg=clamp(-fd.y,0.,2.6);if(fd.y<.18&&fd.y>-2.6)c*=1.-.8*smoothstep(uFoot.w*(1.+hg*.25),uFoot.w*.15,length(fd.xz*vec2(1.,1.2)))*(1.-hg*.36)*smoothstep(.2,.6,abs(fu.y)/max(length(fu),1e-9));}
 c*=uTint;
#ifdef NEAR
 c=mix(c,uFogC,hz); // it turns to haze first, so that what is left to fade is hardly seen
#endif
#ifdef MIRROR
 c=mix(c,vF.rgb,min(1.,vF.a+.12));c*=.82;
#else
 c=mix(c,vF.rgb,vF.a);
#endif
 float a=cov;
#ifdef FRONT
 vec2 e=vec2(abs(vU.x-.5)*2.,vU.y);a=smoothstep(1.,.2,e.x)*smoothstep(0.,.12,e.y)*smoothstep(1.,.6,e.y);a*=uA;
#endif
 gl_FragColor=vec4(c,a);
}`;
const VERT2=twice(VERT,false),FRAG2=twice(FRAG,true);
export function mat(o={}){const D={};for(const k of['LEAF','SWAY','WRAP','PIX','BARK','ROCK','VEIN','MIRROR','CLIPW','FRONT','NOFOG','OPEN','GROW','TRUE','AWAKE','SPROUT','SCREEN','WET','HANG','THIN','NEAR','HEWN','LITE','DUO','RUIN'])if(o[k])D[k]=k==='NEAR'?1:'';if(o.floor)D.FLOOR='';if(SHIFT.on&&SHIFT.back)D.CALM='';if(SHIFT.on){D.SHIFT='';if(SHIFT.paint&&!o.TRUE&&!o.keep&&!o.FRONT)D.PAINT='';if(o.phase)D.PHASE=o.phase;if(o.fly)D.FLY='';if((SHIFT.paint||o.phase)&&!o.TRUE&&!o.FRONT){D.SCENE='';D.NB=SHIFT.fine?'3.9':'5.3';if(!o.floor)D.NEAR=o.NEAR?1:2;if(SHIFT.fine&&!o.LEAF&&!o.BARK&&!o.ROCK&&!o.SWAY&&!o.floor){D.CARVE=o.carve||2;D.STUFF=SHIFT.stuff;}if(SHIFT.fine&&!o.BARK&&!o.ROCK&&!o.HEWN&&!o.floor)D.RICH='';}if(D.NEAR!==undefined&&SHIFT.fine)D.COVER='';if(D.CARVE||D.SCENE===''&&SHIFT.fine&&(o.ROCK||o.HEWN))D.CLOSE='';}
 if(o.shade){D.SHADE='';D.PIX='';}
 const un={...(SHIFT.on?OWN:U),uP:u(1e6),uCY:o.uCY||u(0),uTint:u(new THREE.Color(1,1,1)),uA:u(1),uThru:u(o.thru??1)}; // thru: how much light shines through a leaf or a petal
 if(o.OPEN)un.uOpen=u(1);if(o.GROW)un.uGrow=u(1);if(o.RUIN){un.uRa=u(new THREE.Color(o.RUIN.a));un.uRb=u(new THREE.Color(o.RUIN.b));un.uRc=u(new THREE.Color(o.RUIN.c));un.uRe=u(new THREE.Color(o.RUIN.e).multiplyScalar(o.RUIN.k));un.uRh=u(o.RUIN.h);}if(o.AWAKE){un.uAw=o.AWAKE.u;un.uAk=u(o.AWAKE.c.map(h=>new THREE.Color(h)));}
 if(o.shade)Object.assign(un,THREE.UniformsUtils.clone(THREE.UniformsLib.lights));
 const m=new THREE.ShaderMaterial({uniforms:un,defines:D,vertexShader:SHIFT.on?VERT2:VERT,fragmentShader:SHIFT.on?FRAG2:FRAG,vertexColors:true,lights:!!o.shade,side:o.one?THREE.FrontSide:THREE.DoubleSide,alphaToCoverage:'COVER'in D});
 if(o.FRONT){m.transparent=true;m.depthWrite=false;keepMask(m,true);}
 return m;}
// The alpha channel of the picture says "this keeps its colour". See-through things on layer 1 must not disturb it.
export function keepMask(m,cover=false,add=false){m.transparent=true;m.blending=THREE.CustomBlending;m.blendEquation=THREE.AddEquation;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=add?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=cover?THREE.OneMinusSrcAlphaFactor:THREE.OneFactor;return m;}
// a free-form shader that knows the shared light
// what a finished picture point becomes in the other time (code changes c), or that it is gone there (solid: cut away, else faded)
const TAIL='main0_();';
export const later=(m,code)=>{m.fragmentShader=m.fragmentShader.replace(TAIL,`main0_();if(gK>.002){vec3 c=gl_FragColor.rgb;${code}gl_FragColor.rgb=mix(gl_FragColor.rgb,c,gK);}`);return m;};
export const gone=(m,solid)=>{m.fragmentShader=m.fragmentShader.replace(TAIL,`main0_();${solid?'if(gK>.5)discard;':'gl_FragColor*=1.-gK;'}`);return m;};
export function raw(vs,fs,un={},{plain=false,...o}={}){if(SHIFT.on&&!plain){vs=twice(vs,false);fs=twice(fs,true);o.defines={SHIFT:'',...(o.transparent?{SEE:''}:{}),...(SHIFT.back?{CALM:''}:{}),...(o.blending===THREE.AdditiveBlending?{ADD:''}:{}),...o.defines};}return new THREE.ShaderMaterial({uniforms:{...(SHIFT.on&&!plain?OWN:U),uP:u(1e6),...un},vertexShader:vs,fragmentShader:fs,...o});}
export {u};
// the same material for a piece that exists in one time only. phase 1: now, 2: then; fly: it comes up from the deep and turns into its place
export function phased(m,phase,fly=false){const k=phase+(fly?4:0),l=m.userData.ph||(m.userData.ph={});if(l[k])return l[k];const n=m.clone();n.uniforms=m.uniforms;n.userData={};n.defines={...m.defines,PHASE:phase};if(fly)n.defines.FLY='';m.addEventListener('dispose',()=>n.dispose());return l[k]=n;}
