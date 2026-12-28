// Shared toolkit for the scenery modules: uniforms, material hooks, GPU texture baking, SDF meshing, scatter.
import * as THREE from 'three';
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
export function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export const lin=(hex,k=1)=>{const c=new THREE.Color(hex);return new THREE.Vector3(c.r*k,c.g*k,c.b*k);};
// ---- CPU noise -------------------------------------------------------------
const PT=new Float32Array(4096);{const r=rng(77);for(let i=0;i<4096;i++)PT[i]=r()*2-1;}
const h3=(x,y,z)=>PT[(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))&4095];
const fd=t=>t*t*(3-2*t);
export function n3(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=fd(x-X),v=fd(y-Y),w=fd(z-Z);
  const a=h3(X,Y,Z),b=h3(X+1,Y,Z),c=h3(X,Y+1,Z),d=h3(X+1,Y+1,Z),e=h3(X,Y,Z+1),f=h3(X+1,Y,Z+1),g=h3(X,Y+1,Z+1),h=h3(X+1,Y+1,Z+1);
  const p=a+(b-a)*u,q=c+(d-c)*u,r=e+(f-e)*u,s=g+(h-g)*u,m=p+(q-p)*v,n=r+(s-r)*v;return m+(n-m)*w;}
export const n2=(x,z)=>n3(x,7.3,z);
export function fbm(x,y,z,o=4){let a=.5,s=0;for(let i=0;i<o;i++){s+=a*n3(x,y,z);x=x*2.03+11.1;y=y*2.03+5.7;z=z*2.03+3.3;a*=.5;}return s;}
export function ridge(x,z,o=5){let a=.5,s=0,p=1;for(let i=0;i<o;i++){let n=1-Math.abs(n2(x,z));n*=n;s+=a*n*p;p=n;x=x*2.07+4.2;z=z*2.07+9.1;a*=.5;}return s;}
// ---- GLSL library ----------------------------------------------------------
export const NOISE=`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 float a=h12(mod(i,per)),b=h12(mod(i+vec2(1,0),per)),c=h12(mod(i+vec2(0,1),per)),d=h12(mod(i+1.,per));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float gn(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 #define G_(o) dot(h22(mod(i+o,per))*2.-1.,f-o)
 return .5+.7*mix(mix(G_(vec2(0,0)),G_(vec2(1,0)),u.x),mix(G_(vec2(0,1)),G_(vec2(1,1)),u.x),u.y);}
float fbmp(vec2 p,vec2 per,int o){float a=.5,s=0.,n=0.;for(int i=0;i<o;i++){s+=a*gn(p,per);n+=a;p=p*2.+per*0.;per*=2.;a*=.5;}return s/n;}
// F1, F2, id, distance to cell border
vec4 vor(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p),mg=vec2(0),mr=vec2(0);float d1=9.,d2=9.;float id=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,per),o=h22(c),r=g+o-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;mr=r;mg=g;id=h12(c+7.7);}else if(d<d2)d2=d;}
 float e=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(x,y),r=g+h22(mod(i+g,per))-f;if(dot(mr-r,mr-r)>1e-5)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}
 return vec4(sqrt(d1),sqrt(d2),id,e);}
`;
export const SKYUV=`
vec2 eqUV(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}
`;
// common world uniforms block; every scenery shader declares it
export const UB=`
uniform float uT,uMood,uFlash;uniform vec3 uSun,uSunCol,uFogCol,uFogSun,uBounce;uniform vec4 uFogP;uniform vec2 uBounceP;uniform sampler2D uNoise,uGrad,uSky;
${SKYUV}
vec3 fogColorDir(vec3 r){float s=max(dot(r,uSun),0.);return mix(uFogCol,uFogSun,s*s*s*.75+.25*s)*(1.-.45*uMood)+uFlash*uFogCol*1.5;}
vec3 applyFog(vec3 c,vec3 w){vec3 v=w-cameraPosition;float d=length(v);vec3 r=v/max(d,.001);
 float k=uFogP.z*v.y;float hf=uFogP.y*exp(-clamp((cameraPosition.y-uFogP.w)*uFogP.z,-2.,40.))*(abs(k)<.001?1.:(1.-exp(-clamp(k,-30.,30.)))/k);
 float f=1.-exp(-d*(uFogP.x*(1.+uMood)+hf));return mix(c,fogColorDir(r),clamp(f,0.,1.));}
`;
export function makeUniforms(){const u=(v)=>({value:v});return{uT:u(0),uMood:u(0),uFlash:u(0),uSun:u(V(0,1,0)),uSunCol:u(V(1,1,1)),uFogCol:u(V(.5,.5,.5)),uFogSun:u(V(1,.8,.6)),uFogP:u(new THREE.Vector4(.001,0,.05,0)),
  uBounce:u(V()),uBounceP:u(new THREE.Vector2(0,30)),uNoise:u(null),uGrad:u(null),uSky:u(null)};}
// Patch a built-in lit material. h: {key,uniforms,vp,vb,vn,vo,fp,color,normal,rough,emis,out}
//  vW world pos, vN world geometric normal are always available in the fragment hooks.
export function hook(U,m,h={}){m.fog=false;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,h.uniforms||{});
    const R=(k,a,b)=>{if(!sh[k].includes(a))console.warn('hook miss',a,h.key);sh[k]=sh[k].replace(a,b);};
    R('vertexShader','#include <common>',`#include <common>\nvarying vec3 vW;varying vec3 vN;uniform float uT;\n${h.vp||''}`);
    if(h.vn)R('vertexShader','#include <beginnormal_vertex>',`#include <beginnormal_vertex>\n${h.vn}`);
    R('vertexShader','#include <begin_vertex>',`#include <begin_vertex>\n${h.vb||''}`);
    R('vertexShader','#include <project_vertex>',`#include <project_vertex>
     {vec4 wp_=vec4(transformed,1.);vec3 wn_=objectNormal;
     #ifdef USE_INSTANCING
      wp_=instanceMatrix*wp_;wn_=mat3(instanceMatrix)*wn_;
     #endif
     vW=(modelMatrix*wp_).xyz;vN=mat3(modelMatrix)*wn_;}
     ${h.vo||''}`);
    R('fragmentShader','#include <common>',`#include <common>\nvarying vec3 vW;varying vec3 vN;\n${UB}\n${h.fp||''}`);
    R('fragmentShader','#include <color_fragment>',`#include <color_fragment>\nfloat RGH=roughness;float MTL=metalness;vec3 EMI=vec3(0.);vec3 NW=normalize(vN);if(!gl_FrontFacing)NW=-NW;\n${h.color||''}`);
    R('fragmentShader','#include <roughnessmap_fragment>',`float roughnessFactor=RGH;`);
    R('fragmentShader','#include <metalnessmap_fragment>',`float metalnessFactor=MTL;`);
    R('fragmentShader','#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n${h.normal?`${h.normal}\nnormal=normalize((viewMatrix*vec4(NW,0.)).xyz);`:''}`);
    R('fragmentShader','#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=EMI;`);
    R('fragmentShader','#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*uBounce*exp(-max(vW.y-uBounceP.x,0.)/uBounceP.y)*(.55-.45*normalize(vN).y);\n${h.out||''}\n#include <opaque_fragment>\ngl_FragColor.rgb=applyFog(gl_FragColor.rgb,vW);`);
  };
  m.customProgramCacheKey=()=>'rr_'+(h.key||'x');return m;}
export const std=(U,p,h)=>hook(U,new THREE.MeshStandardMaterial({roughness:.9,metalness:0,...p}),h);
// Unlit shader with world fog and output chunks. frag must set `vec4 C`.
export function unlit(U,{vp='',vert='vec3 P=position;',fp='',frag,uniforms={},fog=1,instanced,...p}){
  return new THREE.ShaderMaterial({uniforms:{...U,...uniforms},...p,
   vertexShader:`varying vec3 vW;varying vec2 vUv;varying vec3 vN;uniform float uT,uMood;${vp}
   void main(){vUv=uv;vec3 N=normal;${vert}
   vec4 w=vec4(P,1.);
   #ifdef USE_INSTANCING
    w=instanceMatrix*w;N=mat3(instanceMatrix)*N;
   #endif
   w=modelMatrix*w;vW=w.xyz;vN=mat3(modelMatrix)*N;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`varying vec3 vW;varying vec2 vUv;varying vec3 vN;${UB}${fp}
   void main(){vec4 C=vec4(0.);${frag}
   gl_FragColor=C;${fog===1?'gl_FragColor.rgb=applyFog(C.rgb,vW);':fog===2?'{float d_=distance(vW,cameraPosition);gl_FragColor.rgb*=exp(-d_*uFogP.x*1.2);}':''}
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});}
// ---- GPU bake --------------------------------------------------------------
const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
export function bake(renderer,w,h,frag,{uniforms={},type=THREE.UnsignedByteType,srgb=false,aniso=1,wrap=THREE.RepeatWrapping,mips=true}={}){
  const rt=new THREE.WebGLRenderTarget(w,h,{type,format:THREE.RGBAFormat,depthBuffer:false,generateMipmaps:mips,minFilter:mips?THREE.LinearMipmapLinearFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,wrapS:wrap,wrapT:wrap,anisotropy:aniso});
  const m=new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 vUv;${NOISE}${SKYUV}\n${frag}`});
  quad.material=m;const o=renderer.getRenderTarget(),am=renderer.autoClear;renderer.autoClear=true;renderer.setRenderTarget(rt);renderer.render(quad,qcam);renderer.setRenderTarget(o);renderer.autoClear=am;m.dispose();return rt;}
// R soft fbm, G crack distance, B fine grain, A ridged
export const NOISE_FRAG=`void main(){vec2 u=vUv;float a=fbmp(u*5.,vec2(5.),6);vec2 w=u+(vec2(fbmp(u*6.,vec2(6.),3),fbmp(u*6.+3.3,vec2(6.),3))-.5)*.09;
 vec4 v=vor(w*8.,vec2(8.)),v2=vor(w*19.,vec2(19.));float cr=min(v.w*1.7,v2.w*2.6+.06);
 float r=0.,am=.55;vec2 p=u*6.,pe=vec2(6.);for(int i=0;i<5;i++){float n=1.-abs(gn(p,pe)*2.-1.);r+=am*n*n;p*=2.;pe*=2.;am*=.5;}
 float g=fbmp(u*48.,vec2(48.),3)*.6+h12(floor(u*512.))*.4;
 gl_FragColor=vec4(smoothstep(.2,.8,a),clamp(cr*2.,0.,1.),g,clamp(r,0.,1.));}`;
// gradients of the noise: RG = broad form + cracks, BA = fine grain
export const GRAD_FRAG=`uniform sampler2D t;float A(vec2 u){vec4 c=textureLod(t,u,0.);return c.r*.85+min(c.g,.22)*.55+c.a*.75;}float B(vec2 u){return textureLod(t,u,0.).b;}
void main(){float e=1./512.;vec2 a=vec2(A(vUv+vec2(e,0.))-A(vUv-vec2(e,0.)),A(vUv+vec2(0.,e))-A(vUv-vec2(0.,e))),b=vec2(B(vUv+vec2(e,0.))-B(vUv-vec2(e,0.)),B(vUv+vec2(0.,e))-B(vUv-vec2(0.,e)));gl_FragColor=vec4(clamp(.5+a*2.5,0.,1.),clamp(.5+b*.8,0.,1.));}`;
// ---- geometry helpers ------------------------------------------------------
export function geo(pos,idx,extra={}){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));if(idx)g.setIndex(idx);
  for(const k in extra)g.setAttribute(k,new THREE.Float32BufferAttribute(extra[k][0],extra[k][1]));return g;}
export function merge(list){ // [{g, m?:Matrix4, c?:[r,g,b], a?:number}] -> position normal color(+aM scalar) uv
  let nv=0,ni=0;for(const o of list){nv+=o.g.attributes.position.count;ni+=o.g.index?o.g.index.count:o.g.attributes.position.count;}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),A=new Float32Array(nv),T=new Float32Array(nv*2),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v=0,k=0;const p=V(),nm=new THREE.Matrix3();
  for(const o of list){const g=o.g,a=g.attributes,n=a.position.count;if(!a.normal)g.computeVertexNormals();if(o.m)nm.getNormalMatrix(o.m);const c=o.c||[1,1,1];const flip=o.m&&o.m.determinant()<0;
    for(let i=0;i<n;i++){p.fromBufferAttribute(a.position,i);if(o.m)p.applyMatrix4(o.m);p.toArray(P,(v+i)*3);p.fromBufferAttribute(g.attributes.normal,i);if(o.m)p.applyMatrix3(nm).normalize();p.toArray(N,(v+i)*3);
      if(a.color){C[(v+i)*3]=a.color.getX(i)*c[0];C[(v+i)*3+1]=a.color.getY(i)*c[1];C[(v+i)*3+2]=a.color.getZ(i)*c[2];}else{C[(v+i)*3]=c[0];C[(v+i)*3+1]=c[1];C[(v+i)*3+2]=c[2];}
      A[v+i]=o.a!==undefined?o.a:(a.aM?a.aM.getX(i):0);if(a.uv){T[(v+i)*2]=a.uv.getX(i);T[(v+i)*2+1]=a.uv.getY(i);}}
    const m=g.index?g.index.count:n;for(let i=0;i<m;i++){const j=flip?(i%3===0?i:i%3===1?i+1:i-1):i;I[k++]=v+(g.index?g.index.getX(j):j);}v+=n;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('aM',new THREE.BufferAttribute(A,1));g.setAttribute('uv',new THREE.BufferAttribute(T,2));g.setIndex(new THREE.BufferAttribute(I,1));return g;}
const E_=new THREE.Euler(),Q_=new THREE.Quaternion();
export const mtx=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0,o='XYZ')=>new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,o)),V(sx,sy,sz));
// bevelled box, soft edges catch light. w,h,d full sizes, b bevel
export function bbox(w,h,d,b=.06){const x=w/2,y=h/2,z=d/2,pos=[],idx=[];const q=(a,b2,c,e)=>{const i=pos.length/3;pos.push(...a,...b2,...c,...e);idx.push(i,i+1,i+2,i,i+2,i+3);};
  const X=x-b,Y=y-b,Z=z-b;
  q([-X,-Y,z],[X,-Y,z],[X,Y,z],[-X,Y,z]);q([X,-Y,-z],[-X,-Y,-z],[-X,Y,-z],[X,Y,-z]);q([x,-Y,Z],[x,-Y,-Z],[x,Y,-Z],[x,Y,Z]);q([-x,-Y,-Z],[-x,-Y,Z],[-x,Y,Z],[-x,Y,-Z]);q([-X,y,Z],[X,y,Z],[X,y,-Z],[-X,y,-Z]);q([-X,-y,-Z],[X,-y,-Z],[X,-y,Z],[-X,-y,Z]);
  q([X,-Y,z],[x,-Y,Z],[x,Y,Z],[X,Y,z]);q([-x,-Y,Z],[-X,-Y,z],[-X,Y,z],[-x,Y,Z]);q([x,-Y,-Z],[X,-Y,-z],[X,Y,-z],[x,Y,-Z]);q([-X,-Y,-z],[-x,-Y,-Z],[-x,Y,-Z],[-X,Y,-z]);
  q([-X,Y,z],[X,Y,z],[X,y,Z],[-X,y,Z]);q([X,Y,-z],[-X,Y,-z],[-X,y,-Z],[X,y,-Z]);q([x,Y,Z],[x,Y,-Z],[X,y,-Z],[X,y,Z]);q([-x,Y,-Z],[-x,Y,Z],[-X,y,Z],[-X,y,-Z]);
  const g=geo(pos,idx);g.computeVertexNormals();return g;}
export const cube=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
export function flat(g){const f=g.index?g.toNonIndexed():g;f.computeVertexNormals();return f;}
// lathe-like revolve with radial noise callback r(a,yk)
export function revolve(prof,seg=12,fn){const pos=[],idx=[],n=prof.length;for(let j=0;j<n;j++)for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2;let r=prof[j][0],y=prof[j][1];if(fn){const o=fn(i%seg/seg*Math.PI*2,j/(n-1),r,y);r=o[0];y=o[1];}pos.push(Math.sin(a)*r,y,Math.cos(a)*r);}
  for(let j=0;j<n-1;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,b=a+1,c=a+seg+1,d=c+1;idx.push(a,b,d,a,d,c);}const g=geo(pos,idx);g.computeVertexNormals();
  // weld the seam normals
  const N=g.attributes.normal;for(let j=0;j<n;j++){const a=j*(seg+1),b=a+seg,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}return g;}
// naive surface nets over an SDF. lo/hi arrays, cell size
export function sdfMesh(f,lo,hi,cell){const nx=Math.ceil((hi[0]-lo[0])/cell)+1,ny=Math.ceil((hi[1]-lo[1])/cell)+1,nz=Math.ceil((hi[2]-lo[2])/cell)+1,D=new Float32Array(nx*ny*nz);
  // coarse sampling skip: evaluate every cell, but large distances let us skip along x
  for(let k=0,o=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;){const d=f(lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell);const sk=Math.max(1,Math.min(nx-i,Math.floor(Math.abs(d)*.55/cell)));for(let q=0;q<sk;q++)D[o++]=d;i+=sk;}
  const id=new Int32Array(nx*ny*nz).fill(-1),pos=[],idx=[];const at=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const b=at(i,j,k);let m=0;const c=[];for(let q=0;q<8;q++){const d=D[b+(q&1)+(q>>1&1)*nx+(q>>2)*nx*ny];c.push(d);if(d<0)m|=1<<q;}if(m===0||m===255)continue;
    let x=0,y=0,z=0,n=0;for(let q=0;q<8;q++)for(let e=0;e<3;e++){const r=q|1<<e;if(r===q)continue;if(((m>>q)&1)===((m>>r)&1))continue;const t=c[q]/(c[q]-c[r]);x+=(q&1)+(e===0?t:0);y+=(q>>1&1)+(e===1?t:0);z+=(q>>2)+(e===2?t:0);n++;}
    id[b]=pos.length/3;pos.push(lo[0]+(i+x/n)*cell,lo[1]+(j+y/n)*cell,lo[2]+(k+z/n)*cell);}
  const Q=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?idx.push(a,b,c,a,c,d):idx.push(a,c,b,a,d,c);};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const b=at(i,j,k),s=D[b]<0;
    if(s!==D[b+1]<0)Q(id[b-nx-nx*ny],id[b-nx*ny],id[b],id[b-nx],s);
    if(s!==D[b+nx]<0)Q(id[b-1-nx*ny],id[b-1],id[b],id[b-nx*ny],s);
    if(s!==D[b+nx*ny]<0)Q(id[b-1-nx],id[b-nx],id[b],id[b-1],s);}
  const g=geo(pos,idx);g.computeVertexNormals();return g;}
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;}, smax=(a,b,k)=>-smin(-a,-b,k);
export const sdCap=(x,y,z,a,b,r0,r1=r0)=>{const px=x-a[0],py=y-a[1],pz=z-a[2],bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2];const h=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return Math.hypot(px-bx*h,py-by*h,pz-bz*h)-lerp(r0,r1,h);};
export const sdEll=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2];const k=Math.hypot(a,b,d),k1=Math.hypot(a/r[0],b/r[1],d/r[2]);return k1<1e-6?-Math.min(...r):k*(k-1)/k1;};
export const sdBox=(x,y,z,c,b,r=0)=>{const a=Math.abs(x-c[0])-b[0]+r,d=Math.abs(y-c[1])-b[1]+r,e=Math.abs(z-c[2])-b[2]+r;return Math.hypot(Math.max(a,0),Math.max(d,0),Math.max(e,0))+Math.min(Math.max(a,d,e),0)-r;};
// faceted boulder: icosphere cut by random planes
export function boulder(seed,det=2,cuts=9,rough=.12){const r=rng(seed),g=new THREE.IcosahedronGeometry(1,det),p=g.attributes.position,pl=[];for(let i=0;i<cuts;i++)pl.push([V(r()*2-1,r()*2-1,r()*2-1).normalize(),.52+r()*.35]);const v=V();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let l=1;for(const[n,d]of pl){const k=v.dot(n);if(k>.05)l=Math.min(l,d/k);}l*=1+rough*fbm(v.x*2.2+seed,v.y*2.2,v.z*2.2,3);v.multiplyScalar(l);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return g;}
// ---- track clearance -------------------------------------------------------
export class Clear{constructor(track){this.t=track;const c=this.c=16;this.h=new Map();for(let i=0;i<track.N;i++){const p=track.pos[i],k=Math.floor(p.x/c)+','+Math.floor(p.z/c);let a=this.h.get(k);if(!a)this.h.set(k,a=[]);a.push(i);}}
  *near(x,z,r){const c=this.c;for(let a=Math.floor((x-r)/c);a<=Math.floor((x+r)/c);a++)for(let b=Math.floor((z-r)/c);b<=Math.floor((z+r)/c);b++){const l=this.h.get(a+','+b);if(l)yield*l;}}
  // is a vertical cylinder (radius r, y0..y1) free of all road corridors?
  free(x,z,r,y0=-1e4,y1=1e4,pad=6.3){const t=this.t,R=(t.spec.arena?31:14)+pad+r+2;for(const i of this.near(x,z,R)){const p=t.pos[i];if(Math.hypot(p.x-x,p.z-z)<t.hw[i]+pad+r){const w=(t.hw[i]+4)*Math.abs(t.right[i].y),up=t.up[i].y*15;if(y1>p.y-3-w-Math.max(0,-up)&&y0<p.y+w+Math.max(0,up)+(t.grav[i]?6:0))return false;}}return true;}}
// ---- instancing in spatial cells so the frustum can cull ---------------------
export function scatter(parent,g,m,list,{cell=150,cast=false,receive=true,name='',color=true}={}){const B=new Map();for(const o of list){const p=o.m.elements,k=Math.floor(p[12]/cell)+','+Math.floor(p[14]/cell);let a=B.get(k);if(!a)B.set(k,a=[]);a.push(o);}
  const out=[];for(const a of B.values()){const im=new THREE.InstancedMesh(g,m,a.length);a.forEach((o,i)=>{im.setMatrixAt(i,o.m);if(color&&o.c)im.setColorAt(i,o.c);});im.castShadow=cast;im.receiveShadow=receive;im.name=name;im.matrixAutoUpdate=false;im.computeBoundingSphere();parent.add(im);out.push(im);}return out;}
// matrix from basis
export function basis(p,x,y,z,sx=1,sy=sx,sz=sx){const m=new THREE.Matrix4();m.makeBasis(x.clone().multiplyScalar(sx),y.clone().multiplyScalar(sy),z.clone().multiplyScalar(sz));m.setPosition(p);return m;}
// split an indexed mesh into spatial chunks (shared vertex buffer copies) for culling
export function chunkGrid(H,x0,z0,cell,nx,nz,cs,fn){const out=[];for(let cz=0;cz<nz;cz+=cs)for(let cx=0;cx<nx;cx+=cs){const w=Math.min(cs,nx-cx),d=Math.min(cs,nz-cz),pos=[],nor=[],idx=[],mp=new Int32Array((w+1)*(d+1)).fill(-1);
    const vert=(i,j)=>{const q=i+j*(w+1);if(mp[q]>=0)return mp[q];const X=cx+i,Z=cz+j,h=(a,b)=>H[clamp(a,0,nx)+clamp(b,0,nz)*(nx+1)];const e=V(h(X-1,Z)-h(X+1,Z),2*cell,h(X,Z-1)-h(X,Z+1)).normalize();pos.push(x0+X*cell,h(X,Z),z0+Z*cell);nor.push(e.x,e.y,e.z);return mp[q]=pos.length/3-1;};
    for(let j=0;j<d;j++)for(let i=0;i<w;i++){if(fn&&!fn(cx+i,cz+j))continue;const a=vert(i,j),b=vert(i+1,j),c=vert(i,j+1),e=vert(i+1,j+1);const h0=pos[a*3+1],h1=pos[b*3+1],h2=pos[c*3+1],h3=pos[e*3+1];if(Math.abs(h0-h3)<Math.abs(h1-h2))idx.push(a,c,e,a,e,b);else idx.push(a,c,b,b,c,e);}
    if(!idx.length)continue;const g=geo(pos,idx,{normal:[nor,3]});g.computeBoundingSphere();out.push(g);}return out;}
