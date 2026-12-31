// Shared by the sky, the storm and the city: surfaces that stay put while the way slides under Ziki, a floor for the whole world (clouds, sea,
// streets), soft light and mist, things that drift in the air, and small helpers for laying a section out.
import * as THREE from 'three';
import {Geo,C,M,mix,mul,noise,sat,sm,V} from '../../gfx/geo.js';
import {mat,raw,U,FOG} from '../../gfx/shade.js';
import '../../gfx/parts.js';
import {HALF,heightAt} from '../path.js';
export {THREE,Geo,C,M,mix,mul,noise,sat,sm,V,U,FOG,raw};
export const TAU=Math.PI*2;
// where Ziki is on the world's own ground, how far the world has turned, how deep the world's floor lies, a flash of light
export const KU={uZ:{value:new THREE.Vector3()},uYaw:{value:new THREE.Vector2(1,0)},uGY:{value:-14},uFl:{value:0}};
// SIDE: how far along a wall. By the side the wall shows; the sum of both draws the paint out into streaks on every wall that stands aslant
const DECL='\n#define SIDE (abs(vJ.x)>abs(vJ.z)*1.03?vR.z:vR.x)\nuniform vec3 uZ;uniform vec2 uYaw;uniform float uGY,uFl;varying vec3 vR,vI,vJ;varying float vH;\n';
export const BEND='{float bz=max(uCam.z-w.z-6.,0.);w.xy+=uBend*bz*bz;}';
const PAINT='vec3 an=abs(vN);vec2 rq=an.y>.6?vR.xz:vec2(SIDE,vR.y);vec3 b=texture2D(uPaint,rq*.11).rgb;c*=.8+.4*b.r;';
// the house surface (gfx/shade.js) with places to plug in: vd/fd declarations, vp changes p and n, vw changes w and N, paint colours the bare surface, fx the lit one.
// air:[low,high,y0,y1] is for the backdrop: no bend, and a mist that is thick at the foot and thin at the top
export function skin(o={},{vd='',vp='',vw='',fd='',paint=PAINT,fx='',un={},air=null}={}){const m=mat({carve:1,...o});if(air)for(const d of['NEAR','SCENE','COVER'])delete m.defines[d];Object.assign(m.uniforms,KU,un);const f=x=>Number(x).toFixed(3);
 let v=m.vertexShader,g=m.fragmentShader;const sub=(s,a,b)=>{if(!s.includes(a))throw Error('skin: '+a);return s.replace(a,()=>b);};
 v=sub(v,'vec4 w=m4*vec4(p,1.);',`
#ifdef USE_INSTANCING
 vH=floor(fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453)*64.)/64.;
#else
 vH=.5;
#endif
 ${vp}
#ifdef USE_INSTANCING
 vR=(instanceMatrix*vec4(p,1.)).xyz;vI=vR-instanceMatrix[3].xyz;vJ=mat3(instanceMatrix)*n;
#else
 vR=p;vI=p;vJ=n;
#endif
 vec4 w=m4*vec4(p,1.);`);
 v=sub(v,'{float bz=max(uCam.z-w.z-6.,0.);w.xy+=uBend*bz*bz;}',vw+(air?'':BEND));
 if(air)v=sub(v,'vF=fogOf(w.xyz,uCam);',`vF=fogOf(w.xyz,uCam);vF.a=mix(${f(air[0])},${f(air[1])},smoothstep(${f(air[2])},${f(air[3])},w.y));`);
 g=sub(g,'vec3 b=texture2D(uPaint,vU*.5+vW.xy*.05).rgb;c*=.78+.44*b.r;',paint);g=sub(g,' c*=uTint;',fx+'\n c*=uTint;');
 m.vertexShader=DECL+vd+'\n'+v;m.fragmentShader=DECL+fd+'\n'+g;return m;}
// vR: a corner's place in the world; vI: the same, from the middle of its thing; vJ: which way it faces there.
// a turn about an axis, for the vp of things that spin
export const SPIN='void spinX(inout vec3 a,float t){float c=cos(t),s=sin(t);a.yz=vec2(a.y*c-a.z*s,a.y*s+a.z*c);}void spinY(inout vec3 a,float t){float c=cos(t),s=sin(t);a.xz=vec2(a.x*c+a.z*s,-a.x*s+a.z*c);}void spinZ(inout vec3 a,float t){float c=cos(t),s=sin(t);a.xy=vec2(a.x*c-a.y*s,a.x*s+a.y*c);}\n';

// ---- a chest of prefabs: shapes are modelled when first used, or a few at a time while nothing else happens
export function chest(){const P={},make=[],mats=new Set(),own=[];let dead=false,timer=0;
 const T={P,mats,own,add(name,f,m,o={}){let g=null;const geo=()=>{if(!g){const x=f();g=x.build?x.build():x;}return g;};make.push(geo);mats.add(m);P[name]={geo,mat:m,...o};return T;},
  warm(){let i=0;const go=()=>{if(dead||i>=make.length)return;const t=performance.now();while(i<make.length&&performance.now()-t<3)make[i++]();timer=setTimeout(go,40);};timer=setTimeout(go,300);return T;},
  dispose(group){dead=true;clearTimeout(timer);for(const g of make.used||[])g.dispose();for(const m of mats)m.dispose();for(const x of own)x.dispose?.();group?.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of[].concat(o.material))m.dispose();});}};
 // remember what was really made
 make.used=[];const add=T.add;T.add=(n,f,m,o)=>add(n,()=>{const x=f(),g=x.build?x.build():x;make.used.push(g);return g;},m,o);return T;}
export const model=f=>()=>{const G=new Geo();f(G);return G;};

// ---- shapes
// a paving stone with worn edges: the top has uv 0..1 so that a surface can draw on it, the sides 1..1.9
export function flag(G,x,y,z,w,h,d,top,side,deep=side,{b=.07,seed=0,ch=.03}={}){const n=(i,k)=>noise(i*3.1+seed,k*2.7,seed)-.5;
 const ring=(X,Z,Y,c,ny,o)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,e],i)=>G.v(x+a*X+n(i,1)*ch*o,y+Y-Math.abs(n(i,2))*ch*2*o,z+e*Z+n(i,3)*ch*o,a*(1-ny),ny,e*(1-ny),c,o===1&&ny===1?(a+1)/2:1.2,o===1&&ny===1?(e+1)/2:.5));
 const A=ring(w-b,d-b,h,top,1,1),E=ring(w,d,h-b,mix(top,side,.5),.4,1),F=ring(w,d,-h,deep,0,0);G.q(A[3],A[2],A[1],A[0]);for(const[p,q]of[[A,E],[E,F]])for(let i=0;i<4;i++){const j=(i+1)%4;G.q(p[i],p[j],q[j],q[i]);}return G;}
// a hoop in the xy plane, square in section: R its radius, w half its breadth, d half its depth. c(t angle, side 0..3, i) colour
export function hoop(G,R,w,d,{seg=40,c,from=0,to=TAU,s=0,em=0}={}){const pr=[[-w,-d],[w,-d],[w,d],[-w,d]],nn=[[0,-1],[1,0],[0,1],[-1,0]];
 for(let k=0;k<4;k++){const a=pr[k],b=pr[(k+1)%4],n=nn[k];let last=null;for(let i=0;i<=seg;i++){const t=from+(to-from)*i/seg,x=Math.cos(t),y=Math.sin(t),q=c(t,k,i),row=[a,b].map(e=>G.v(x*(R+e[0]),y*(R+e[0]),e[1],x*n[0],y*n[0],n[1],q,em?2.5:i/seg,.5,s));if(last)G.q(last[0],last[1],row[1],row[0]);last=row;}}return G;}
// a floating or sea-born rock: flat or domed above, hanging far down below. top(k,ny,e) colours
export function crag(G,{x=0,y=0,z=0,r=[10,2,12],d=2,seed=0,amp=.25,taper=1.2,step=0,c}={}){const g=new THREE.IcosahedronGeometry(1,d),a=g.attributes.position;const P=i=>{const X=a.getX(i),Y=a.getY(i),Z=a.getZ(i),k=1+amp*(noise(X*1.7+seed*3.1+9,Y*1.7+3,Z*1.7+seed)*2-1);let q=1,yy;if(Y>0)yy=Y*r[1]*k;else{const t=-Y;q=Math.pow(1-t*.96,.5*taper)/Math.sqrt(Math.max(.04,1-t*t))*(t>.98?0:1);yy=-t*r[2]*k;if(step)yy=yy*.4+Math.round(yy/step)*step*.6;}return[X*k*q*r[0],yy,Z*k*q*r[0]];};
 for(let i=0;i<a.count;i+=3){const A=P(i),B=P(i+1),D=P(i+2),u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],w=[D[0]-A[0],D[1]-A[1],D[2]-A[2]];const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;n[0]/=l;n[1]/=l;n[2]/=l;
  G.t(...[A,B,D].map(e=>G.v(x+e[0],y+e[1],z+e[2],n[0],n[1],n[2],c(e,n[1]),-15,.3)));}g.dispose();return G;}
// a crown of leaves: a soft round body that the surface (shade.js, RICH) breaks up into single leaves
export const crown=(G,x,y,z,r,o={})=>G.in(M(x,y,z),g=>{const a=g.u.length;g.lump({r:[r,r*.8,r],d:1,amp:.24,f:2,seed:x*3+z,s:.12,...o});for(let i=a;i<g.u.length;i+=2)g.u[i]=-30;});
// a box with its foot at y: w,h,d are full sizes
export const block=(G,x,y,z,w,h,d,c,{ry=0,rz=0,rx=0,em=0}={})=>G.in(M(x,y+h/2,z,rx,ry,rz),q=>q.box(w,h,d,c,em));
// everything in f glows by itself
export function lit(G,f){const a=G.u.length;f(G);for(let i=a;i<G.u.length;i+=2)G.u[i]=2.5;return G;}
export const P3=l=>l.map(p=>new V(p[0],p[1],p[2]||0));

// ---- light, mist and falling water, one draw call each
const HEAD=`attribute float aS;uniform float uT;uniform vec3 uCam;uniform vec2 uBend;varying vec2 v;varying vec3 vC,vW;varying float vS;${DECL}`;
const INST=`vec3 ic=vec3(1.);
#ifdef USE_INSTANCING_COLOR
 ic=instanceColor;
#endif
#ifdef USE_INSTANCING
 mat4 im=instanceMatrix;
#else
 mat4 im=mat4(1.);
#endif
 vH=fract(sin(dot(im[3].xz,vec2(12.9898,78.233)))*43758.5453);vec2 sz=vec2(length((modelMatrix*im)[0].xyz),length((modelMatrix*im)[1].xyz));`;
export const card=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1]),3));g.setIndex([0,1,2,0,2,3]);return g;};
const ADD={transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending},SEE={transparent:true,depthWrite:false,side:THREE.DoubleSide};
export{ADD,SEE};
// a soft light that always faces us. sx, sy: its half size
export const glowMat=()=>raw(`${HEAD}void main(){${INST}v=position.xy;vec4 w=modelMatrix*vec4(im[3].xyz,1.);${BEND}float D=length(w.xyz-uCam);vS=smoothstep(1.5,7.,D)*(1.-smoothstep(150.,300.,D))*(.88+.12*sin(uT*(1.+vH*2.)+vH*40.));vC=ic;vec4 m=viewMatrix*w;m.xy+=position.xy*sz;m.z+=.4;gl_Position=projectionMatrix*m;}`,
 `varying vec2 v;varying vec3 vC,vW;varying float vS;void main(){float r=length(v),a=max(0.,1.-r);gl_FragColor=vec4(vC*(a*a*.6+smoothstep(.2,.0,r)*.5)*vS,1.);}`,{...KU},ADD);
// a bank of mist or a loose cloud that always faces us
export const mistMat=(k=.8)=>raw(`${HEAD}void main(){${INST}v=position.xy;vec4 w=modelMatrix*vec4(im[3].xyz,1.);w.x+=sin(uT*.11+vH*30.)*2.;${BEND}float D=length(w.xyz-uCam);vS=smoothstep(4.,16.,D)*(1.-smoothstep(170.,260.,D));vC=ic;vec4 m=viewMatrix*w;m.xy+=position.xy*sz;vW=w.xyz;gl_Position=projectionMatrix*m;}`,
 `uniform sampler2D uPaint;uniform float uT;uniform vec3 uSkyL,uKeyC,uFogC,uFogS,uSunD,uCam;varying vec2 v;varying vec3 vC,vW;varying float vS;${DECL}void main(){vec2 q=v*.17+vH*7.;float n=texture2D(uPaint,q+vec2(uT*.004,0.)).r*.65+texture2D(uPaint,q*2.7-uT*.006).r*.45;vec2 e=v*vec2(1.,1.15);float a=smoothstep(1.,.15,length(e)+(n-.5)*1.1);float up=smoothstep(-.7,.6,v.y+(n-.5)*1.4);float s=pow(max(dot(normalize(vW-uCam),uSunD),0.),5.);vec3 c=vC*mix(uSkyL*1.05+uFogC*.25,uSkyL*.75+uKeyC*.42,up);c=mix(c,uFogS,s*.45);c*=1.+uFl*1.2;gl_FragColor=vec4(c,a*vS*${k.toFixed(2)});}`,{...KU},SEE);
// a curtain of falling water, from y 0 down to -1 and from x -1 to 1: scaled by sx and sy
export const curtain=(n=7)=>{const p=[],id=[],nn=[];for(let i=0;i<=n;i++)for(const x of[-1,0,1]){p.push(x,-i/n,0);nn.push(0,0,1);}for(let i=0;i<n;i++)for(let j=0;j<2;j++){const a=i*3+j;id.push(a,a+3,a+4,a,a+4,a+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nn),3));g.setIndex(id);return g;};
export const fallMat=({fade=1,speed=1,body='vec3(.35,.72,.86)',lit:k=1}={})=>raw(`${HEAD}varying vec2 vB;void main(){${INST}float t=-position.y;v=vec2(position.x,t);vB=sz;vC=ic;vec3 p=position;p.x*=1.+.35*t;p.z=.09*sz.y/max(length((modelMatrix*im)[2].xyz),.01)*sin(min(t*6.,1.57));p.x+=sin(t*5.+uT*1.3+vH*9.)*.05*t;vec4 w=modelMatrix*im*vec4(p,1.);${BEND}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 `uniform sampler2D uPaint;uniform float uT;uniform vec3 uCam,uSkyL,uKeyC;${FOG}varying vec2 v,vB;varying vec3 vC,vW;varying float vS;${DECL}void main(){float y=v.y*vB.y,sp=pow(max(v.y,0.)+.05,.6)*1.6;float a1=texture2D(uPaint,vec2(v.x*vB.x*.05+vH*5.,y*.016-uT*.34*${speed.toFixed(2)}+sp)).g,a2=texture2D(uPaint,vec2(v.x*vB.x*.13+vH*3.,y*.04-uT*.62*${speed.toFixed(2)}+sp*2.)).g;float n=a1*.6+a2*.5,ed=1.-abs(v.x);float foam=smoothstep(.42,.72,n)+smoothstep(.12,.0,v.y)*.6;float a=smoothstep(0.,.35,ed+(n-.55)*.8);a*=mix(1.,smoothstep(1.,.35,v.y+(n-.5)*.7),${fade.toFixed(2)});vec3 L=uSkyL*1.1+uKeyC*.4;vec3 c=mix(${body}*L*.8,vec3(.93,.98,1.)*L*${k.toFixed(2)},clamp(foam,0.,1.))*vC;c*=1.+uFl*1.5;vec4 f=fogOf(vW,uCam);gl_FragColor=vec4(mix(c,f.rgb,f.a*.85),a*(.62+.38*clamp(foam,0.,1.))*smoothstep(5.,17.,length(vW-uCam)));}`,{...KU},SEE);
// running water on the way (the chute): uv along the way, light from ahead lies on it
export const streamMat=({deep='#0a5a78',light='#8fe8ff',foam=1}={})=>skin({shade:1},{fd:'uniform vec3 kD,kL;',un:{kD:{value:new THREE.Color(deep)},kL:{value:new THREE.Color(light)}},paint:'vec3 b=vec3(.5);',
 fx:` if(vE<.5){float x=vU.x*7.5-3.75,s=vU.y;float r1=texture2D(uPaint,vec2(s*.012+uT*.42,x*.09)).r,r2=texture2D(uPaint,vec2(s*.03+uT*.8,x*.19+.4)).r;float st=smoothstep(.5,.66,r1*.55+r2*.5);vec3 V=normalize(uCam-vW);vec3 n=normalize(vec3((r1-.5)*.7,1.,(r2-.5)*.7));float fr=pow(1.-clamp(dot(n,V),0.,1.),3.);float g=pow(max(dot(reflect(-V,n),uSunD),0.),26.);float ed=smoothstep(2.6,3.7,abs(x)+(r2-.5)*1.5);float sh=getShadowMask();vec3 L=uSkyL+uKeyC*.55*sh;c=mix(kD,kL,.16+.62*fr+st*.3)*L;c=mix(c,vec3(.95,.99,1.)*L*1.15,clamp(max(st*st*.55,ed*.85)*${foam.toFixed(2)},0.,1.));c+=uRimC*g*1.1;c*=1.+uFl;}`});

// ---- the floor of the whole world: half a disc before the camera, dense near by. Its shader works in the world's own places (uZ, uYaw)
export function halfDisc(rings,sec,r0=6,r1=415,wide=1.5){const p=[],id=[];for(let i=0;i<=rings;i++){const r=r0*Math.pow(r1/r0,i/rings);for(let j=0;j<=sec;j++){const a=(j/sec*2-1)*wide;p.push(Math.sin(a)*r,0,-Math.cos(a)*r+8);}}for(let i=0;i<rings;i++)for(let j=0;j<sec;j++){const a=i*(sec+1)+j,b=a+sec+1;id.push(a,a+1,b+1,a,b+1,b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setIndex(id);return g;}
export const ROOT='vec2 toRoot(vec2 s){return vec2(s.x*uYaw.x-s.y*uYaw.y,s.x*uYaw.y+s.y*uYaw.x)+uZ.xz;}vec2 turnRoot(vec2 s){return vec2(s.x*uYaw.x-s.y*uYaw.y,s.x*uYaw.y+s.y*uYaw.x);}vec2 toScene(vec2 r){return vec2(r.x*uYaw.x+r.y*uYaw.y,-r.x*uYaw.y+r.y*uYaw.x);}\n';
export function still(geo,m,order=0){const o=new THREE.Mesh(geo,m);o.frustumCulled=false;o.renderOrder=order;return o;}
export function floorSheet(geo,vs,fs,un={},o={}){const D=`${DECL}uniform float uT;uniform vec3 uCam;uniform sampler2D uPaint;uniform vec2 uBend;varying vec3 vW;varying float vS;${ROOT}`;return still(geo,raw(D+vs,D.replace('uniform vec3 uCam;','')+FOG+'uniform vec3 uCam,uKeyC,uSkyL,uGnd,uRimC,uKey;'+fs,{...KU,...un},o));}

// ---- a cloud of small things that hang in the world while Ziki runs through it: petals, rain, lanterns.
// vs may use: p (place round the camera), h (vec4 of chance), q (corner of the card, -1..1); it sets gl_Position itself
export function swarm(n,box,vs,fs,un={},o=ADD){const g=new THREE.InstancedBufferGeometry(),c=card();g.setAttribute('position',c.attributes.position);g.setIndex(c.index);const a=new Float32Array(n*4);let s=7;for(let i=0;i<n*4;i++){s=(s*16807)%2147483647;a[i]=s/2147483647;}g.setAttribute('a',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
 const D=`uniform float uT;uniform vec3 uCam;uniform vec2 uBend;varying vec2 v;varying vec4 vA;varying vec3 vC;varying float vD;${DECL}`;
 return still(g,raw(`attribute vec4 a;${D}${ROOT}uniform vec3 uBox,uVel;uniform float uFwd;${box.decl||""}void main(){vec4 h=a;vec2 q=position.xy;v=q;vA=a;vec3 cc=uZ+vec3(0.,uBox.y*.18,0.);cc.xz+=turnRoot(vec2(0.,-uFwd));vec3 r=mod(a.xyz*uBox+uVel*uT-cc,uBox)-uBox*.5+cc-uZ;vec3 p=vec3(0.,r.y,0.);p.xz=toScene(r.xz);vD=length(p-uCam);vec3 e=abs(r-(cc-uZ))/uBox*2.;float ed=smoothstep(1.,.8,max(max(e.x,e.y),e.z));${vs}}`,D+fs,{...KU,uBox:{value:new THREE.Vector3(...box.size)},uVel:{value:new THREE.Vector3(...(box.vel||[0,0,0]))},uFwd:{value:box.ahead??box.size[2]*.4},...un},o));}

// ---- once a frame: where we are. depth: how far the world's floor lies under the lowest piece of the way in sight
export function groundwork(depth=14){let y=null;return(dt,T,R,V)=>{const p=V.root.position,a=V.root.rotation.y,c=Math.cos(a),n=Math.sin(a),A=-p.x,B=-p.z,hy=-p.y;KU.uZ.value.set(A*c-B*n,hy,A*n+B*c);KU.uYaw.value.set(c,n);let low=1e9;for(const S of R.P.list)if(S.d0<R.d+190)low=Math.min(low,S.y0,heightAt(S,S.d0+S.len*.5),heightAt(S,S.d0+S.len));const want=low-depth;y=y===null||Math.abs(want-y)>60?want:y+(want-y)*(1-Math.exp(-.7*dt));KU.uGY.value=y-hy;};}

// ---- laying out a section
export const prev=(S,run)=>{const L=run.P.list;return L[L.indexOf(S)-1];};
// may a thing of half size hs stand at s on side e, without lying across the way before or after this one?
export const free=(S,run,s,e,hs=2)=>{const p=prev(S,run);if(p&&p.turn&&(p.turn===2||p.turn===e)&&s-hs<7)return false;if(S.turn&&(S.turn===2||S.turn===e)&&s+hs>S.len-7)return false;return s-hs>-6;};
export function along(S,run,r,step,hs,f,{from=4,to=null,jit=.35}={}){const b=to??S.len;let i=0;for(let s=from+step*.3*r();s<b;s+=step*(1-jit+2*jit*r()),i++)for(const e of[-1,1])if(free(S,run,s,e,hs))f(s,e,i);}
// a cell on a slope is longer than a level one: how much
export const slope=(S,s)=>S.drop||S.hump||S.steps?Math.hypot(1,(heightAt(S,S.d0+s+1)-heightAt(S,S.d0+s-1))/2)*1.004:1;
// the edge of the way: k(s,e) for each cell with ground; the corner square gets its two closed sides
export function edges(S,put,run,K,name,{x=HALF+.1,y=0,o={}}={}){const[a,b]=K.span(S,run);for(let s=a+1;s<b-(S.turn?HALF*2:0);s+=2)for(const e of[-1,1])if(!K.gap(S,s,e<0?0:2))put(name,e*x,y,s,{pitch:1,sx:1,sy:1,sz:slope(S,s),ry:e<0?0:Math.PI,...o});
 if(S.turn){for(let i=-1;i<=2;i++)put(name,-1+i*2-(0),y,S.len+x,{ry:-Math.PI/2,...o});if(S.turn!==2)for(let s=S.len-HALF+.9;s<S.len+HALF+.3;s+=2)put(name,-S.turn*x,y,s,{ry:S.turn>0?0:Math.PI,...o});}}
// other stretches of the way may pass close by (a corner, then another): leave out what would stand on them.
// size: half widths by name; things that are not listed count as size 2, size 0 is never left out
export function guard(S,run,put,size){const f=[[0,-1],[1,0],[0,1],[-1,0]],a=f[S.h&3],b=f[(S.h+1)&3],O=run.P.list.filter(q=>q!==S);return(n,x,y,s,o={})=>{const k=size[n]??2;if(k&&(Math.abs(x)>4||s<0||s>S.len)){const R=k*Math.max(o.s??1,o.sx??0,o.sz??0)+5.2,X=S.ox+a[0]*s+b[0]*x,Z=S.oz+a[1]*s+b[1]*x;for(const q of O){const g=f[q.h&3],dx=X-q.ox,dz=Z-q.oz,t=dx*g[0]+dz*g[1],w=Math.abs(-dx*g[1]+dz*g[0]);if(t>-R&&t<q.len+R&&w<R&&(s<0||s>S.len||Math.abs(x)>5))return null;}}return put(n,x,y,s,o);};}
