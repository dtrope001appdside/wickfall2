// Terrain carving, shared materials (rock, kit props, lit windows, liquids), gate, supports, weather and birds.
import * as THREE from 'three';
import {V,clamp,lerp,sstep,rng,lin,n3,fbm,ridge,hook,std,unlit,geo,merge,mtx,bbox,scatter,basis,chunkGrid,Clear,revolve} from './world_core.js';
export const BUMP=`vec3 triG(vec3 p,vec3 n,float f){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec4 a=texture2D(uGrad,p.zy)-.5,b=texture2D(uGrad,p.xz)-.5,c=texture2D(uGrad,p.xy)-.5;a.xy+=a.zw*f;b.xy+=b.zw*f;c.xy+=c.zw*f;return vec3(b.x*w.y+c.x*w.z,a.y*w.x+c.y*w.z,a.x*w.x+b.y*w.y);}
vec3 bmp(vec3 N,vec3 p,float k,float f){vec3 g=triG(p,N,f);return normalize(N-k*(g-N*dot(g,N)));}
vec4 tri(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return texture2D(uNoise,p.zy)*w.x+texture2D(uNoise,p.xz)*w.y+texture2D(uNoise,p.xy)*w.z;}`;
// ---- rock: world-space triplanar strata, cracks, cover on ledges -------------
const ROCK={
 volcano:`vec3 c=mix(vec3(.020,.020,.024),vec3(.082,.077,.082),a.r*.7+b.r*.4);c*=.55+.75*b.b;c=mix(c,vec3(.085,.058,.050),smoothstep(.55,.9,a.a)*.35);float top=smoothstep(.45,.85,NW.y+(b.r-.5)*.5);c=mix(c,vec3(.098,.095,.100)*(.7+.5*b.b),top*.75);RGH=.88-.25*(1.-top)*b.a;
  float near=exp(-max(vW.y-uBounceP.x,0.)/7.);float cr=smoothstep(.16,.0,a.g)+.5*smoothstep(.12,.0,b.g);EMI+=vec3(5.,.85,.08)*cr*near*(.7+.4*sin(uT*1.2+a.r*20.));`,
 city:`vec3 c=vec3(.03,.034,.045)*(.6+.8*b.r);RGH=.5;float top=0.;`,
 ice:`float st=a.r*.6+.4*texture2D(uNoise,vec2(vW.y*.021+a.b*.02,(vW.x+vW.z)*.004)).r;vec3 c=mix(vec3(.030,.042,.070),vec3(.115,.145,.20),st);float bi=smoothstep(.60,.85,a.a)*smoothstep(.45,.65,texture2D(uNoise,vW.xz*.006).r);c=mix(c,vec3(.05,.24,.38),bi*.8);c*=.6+.7*b.r;
  float top=smoothstep(.36,.62,NW.y+(a.r-.5)*.40+(b.r-.5)*.12);vec3 sn=mix(vec3(.50,.60,.78),vec3(.82,.84,.88),.4+.6*a.r);c=mix(c,sn*(.92+.12*b.b),top);RGH=mix(.45,.86,top);EMI+=vec3(.02,.07,.10)*(1.-top);
  float dd=distance(vW,cameraPosition);EMI+=step(.988,fract(sin(dot(floor(vW.xz*26.),vec2(12.9898,78.233)))*43758.5))*top*uSunCol*1.3*smoothstep(38.,8.,dd)*step(.55,fract(dot(normalize(vW-cameraPosition),vec3(31.,17.,23.))));`,
 ruins:`float st=texture2D(uNoise,vec2(vW.y*.045+a.r*.10,.3)).r;vec3 c=mix(vec3(.27,.19,.115),vec3(.62,.48,.31),st*.65+b.r*.45);c*=.62+.55*b.b;c=mix(c,vec3(.17,.12,.09),smoothstep(.14,.0,a.g)*.8);
  float top=smoothstep(.50,.80,NW.y+(b.r-.5)*.45);float h=vW.y;vec3 gr=mix(vec3(.10,.17,.035),vec3(.26,.28,.07),a.r);vec3 sand=vec3(.74,.60,.38)*(.85+.25*b.b);c=mix(c,mix(sand,gr,smoothstep(6.4,8.8,h+a.r*4.)),top);RGH=.92;
  float wetb=smoothstep(5.9,4.5,h+a.r);c*=mix(1.,.42,wetb);RGH=mix(RGH,.28,wetb);`};
export function rockMaterial(U,theme,{q=1,inst=false}={}){return std(U,{envMapIntensity:theme==='ice'?.8:.7,vertexColors:false},{key:'rock_'+theme+(q?1:0),fp:BUMP,
  color:`vec4 a,b;{a=tri(vW*.031,NW);b=tri(vW*.17,NW);${ROCK[theme]}
   #ifdef USE_COLOR
    c*=vColor.rgb;
   #endif
   #ifdef USE_INSTANCING_COLOR
    c*=vColor.rgb;
   #endif
   diffuseColor.rgb=c;}`,
  normal:`{float dd=distance(vW,cameraPosition);float ff=smoothstep(500.,80.,dd);vec3 N0=NW;NW=bmp(NW,vW*.031,${theme==='ice'?'1.5':'2.3'}*(.35+.65*ff),.0);NW=bmp(NW,vW*.17,${theme==='ice'?'.8':'1.5'}*ff,.4);${q?`if(dd<45.)NW=bmp(NW,vW*.8,.55*smoothstep(45.,12.,dd),1.);`:''}}`});}
// ---- kit: vertex-coloured crafted props. aM = emissive strength, uv unused ----
export function kitMaterial(U,{rough=.7,metal=.0,key='',grime=.5,sway=0,side=THREE.FrontSide}={}){return std(U,{vertexColors:true,roughness:rough,metalness:metal,side},{key:'kit'+key+sway,
  vp:`attribute float aM;varying float vM;`,vb:`vM=aM;${sway?`{float k=max(transformed.y,0.);vec3 o=vec3(0.);
   #ifdef USE_INSTANCING
    o=instanceMatrix[3].xyz;
   #endif
   float f=sin(uT*1.7+o.x*.1+o.z*.13)+.5*sin(uT*3.1+o.x+transformed.x*.8);transformed.x+=f*k*k*${sway.toFixed(4)};transformed.z+=f*k*k*${(sway*.6).toFixed(4)};}`:''}`,
  fp:`varying float vM;${BUMP}`,color:`vec4 b=tri(vW*.23,NW);vec3 c=diffuseColor.rgb;EMI+=c*vM*(vM>5.?(.8+.2*sin(uT*7.+vW.x*2.)*sin(uT*4.3+vW.z)):1.);c*=mix(1.,.45+.8*b.r*(.6+.6*b.b),${grime.toFixed(2)});c*=1.-.5*smoothstep(.10,.0,b.g)*${grime.toFixed(2)};diffuseColor.rgb=c*(vM>.5?.15:1.);RGH=clamp(roughness+(b.r-.5)*.35,.08,1.);`,
  normal:`NW=bmp(NW,vW*.23,${(grime*1.1).toFixed(2)}*smoothstep(90.,15.,distance(vW,cameraPosition)),.8);`});}
// ---- terrain ----------------------------------------------------------------
export function buildTerrain(track,quality,T){ // T:{natural(x,z,d,E), reach, openAll, floor, margin, sideY}
  const cell=T.cell||[7,5,4][quality],mg=T.margin||240;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of track.pos){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);}x0-=mg;z0-=mg;x1+=mg;z1+=mg;
  const nx=Math.ceil((x1-x0)/cell),nz=Math.ceil((z1-z0)/cell),W=nx+1,n=W*(nz+1),N=track.N;
  const wS=new Float32Array(n),eS=new Float32Array(n),oS=new Float32Array(n),dm=new Float32Array(n).fill(1e3),cap=new Float32Array(n).fill(1e5);
  // smoothed openness per side
  const op=[new Float32Array(N),new Float32Array(N)];for(let i=0;i<N;i++)for(const k of[0,1]){const s=i*track.ds;op[k][i]=T.openAll||track.gapAt(s)||track.grav[i]||(T.open?T.open(s,k?1:-1):track.openAt(s,k?1:-1))?1:0;}
  const bl=a=>{const o=new Float32Array(N),r=9;for(let i=0;i<N;i++){let t=0;for(let k=-r;k<=r;k++)t+=a[(i+k+N)%N];o[i]=t/(2*r+1);}return o;};const O=[bl(op[0]),bl(op[1])];
  const RR=T.radius||64;for(let i=0;i<N;i+=2){const p=track.pos[i],r=track.right[i],hw=track.hw[i],gx=(p.x-x0)/cell,gz=(p.z-z0)/cell,rc=(RR+hw)/cell;const up=track.up[i].y;const gap=track.gapAt(i*track.ds);const rl=Math.hypot(r.x,r.z)||1;
    for(let b=Math.max(0,Math.ceil(gz-rc));b<=Math.min(nz,gz+rc);b++)for(let a=Math.max(0,Math.ceil(gx-rc));a<=Math.min(nx,gx+rc);a++){const dx=x0+a*cell-p.x,dz=z0+b*cell-p.z,D=Math.hypot(dx,dz),k=a+b*W;const d=D-hw;if(d>RR)continue;const lat=clamp((dx*r.x+dz*r.z)/rl,-hw-4,hw+4);const y=p.y+(up>.6?r.y*lat:-Math.abs(r.y)*(hw+3));
      if(d<dm[k])dm[k]=d;const w=1/Math.pow(Math.max(d,0)+1.5,4);wS[k]+=w;eS[k]+=w*y;oS[k]+=w*O[lat>0?1:0][i];
      const pr=T.pad||6.5;if(d<pr+cell*1.05)cap[k]=Math.min(cap[k],y-(gap?16:1.75));else cap[k]=Math.min(cap[k],y-1.75+(d-pr-cell*1.05)*(T.wall||2.4));}}
  const H=new Float32Array(n);for(let b=0;b<=nz;b++)for(let a=0;a<=nx;a++){const k=a+b*W,x=x0+a*cell,z=z0+b*cell;let h;if(wS[k]>0){const E=eS[k]/wS[k],o=oS[k]/wS[k],d=Math.max(dm[k],0);const nat=T.natural(x,z,d,E,o);const re=(T.reach||26)*(1+.7*fbm(x*.03,1,z*.03,3));const g=(1-sstep(5,re,d))*(1-sstep(.15,.75,o));h=lerp(nat,E-.75+(T.ledge?T.ledge(x,z,d):0),g);if(o>.3)h=Math.min(h,lerp(1e4,E-lerp(4,14,sstep(.3,.8,o)),sstep(.3,.5,o)*(1-sstep(18,40,d))+1e-9>0.02?1:0)||h);}else h=T.natural(x,z,1e3,0,0);
    H[k]=Math.min(h,cap[k]);}
  if(T.post)T.post(H,x0,z0,cell,nx,nz);
  const at=(x,z)=>{const u=clamp((x-x0)/cell,0,nx-.001),v=clamp((z-z0)/cell,0,nz-.001),i=u|0,j=v|0,f=u-i,g=v-j,k=i+j*W;return lerp(lerp(H[k],H[k+1],f),lerp(H[k+W],H[k+W+1],f),g);};
  const cs=Math.ceil(nx/[4,5,6][quality]);const low=T.floor??-1e9;const geos=chunkGrid(H,x0,z0,cell,nx,nz,cs,(i,j)=>{const k=i+j*W;return Math.max(H[k],H[k+1],H[k+W],H[k+W+1])>low;});
  // height map for shore effects
  const hs=256,hd=new Float32Array(hs*hs);for(let j=0;j<hs;j++)for(let i=0;i<hs;i++)hd[i+j*hs]=at(x0+(i+.5)/hs*nx*cell,z0+(j+.5)/hs*nz*cell);const hh=new Uint16Array(hs*hs);for(let i=0;i<hs*hs;i++)hh[i]=THREE.DataUtils.toHalfFloat(clamp(hd[i],-60,400));
  const tex=new THREE.DataTexture(hh,hs,hs,THREE.RedFormat,THREE.HalfFloatType);tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;
  return{geos,at,H,x0,z0,cell,nx,nz,tex,rect:new THREE.Vector4(x0,z0,1/(nx*cell),1/(nz*cell)),bounds:[x0,z0,x1,z1]};}
export const HMAP=`uniform sampler2D uH;uniform vec4 uHR;float ground(vec2 p){vec2 q=(p-uHR.xy)*uHR.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return -40.;return texture2D(uH,q).r;}`;
// polar disc whose rings grow with distance: dense waves near the middle, cheap at the horizon
export function disc(r0,r1,rings,seg){const pos=[0,0,0],idx=[];for(let j=0;j<rings;j++){const r=r0*Math.pow(r1/r0,j/(rings-1));for(let i=0;i<seg;i++){const a=(i+(j&1)*.5)/seg*Math.PI*2;pos.push(Math.sin(a)*r,0,Math.cos(a)*r);}}
  for(let i=0;i<seg;i++)idx.push(0,1+i,1+(i+1)%seg);for(let j=0;j<rings-1;j++)for(let i=0;i<seg;i++){const a=1+j*seg+i,b=1+j*seg+(i+1)%seg,c=a+seg,d=b+seg;if(j&1)idx.push(a,c,d,a,d,b);else idx.push(a,c,b,b,c,d);}const g=geo(pos,idx);g.computeVertexNormals();return g;}
export function lavaMesh(ctx,y,{flow=[.6,.25],size=2400,gain=1}={}){const{U,ter}=ctx;U.uBounce.value.set(1.25,.27,.05);U.uBounceP.value.set(y,16);
  const m=unlit(U,{uniforms:{uH:{value:ter.tex},uHR:{value:ter.rect}},vp:HMAP,vert:`vec3 P=position;{vec2 q=(modelMatrix*vec4(P,1.)).xz;P.y+=sin(q.x*.05+uT*.7)*.25+sin(q.y*.07-uT*.55)*.25;}`,fp:HMAP+LAVA,
   frag:`float d=distance(vW,cameraPosition);vec3 e=lava(vW.xz,vec2(${flow[0].toFixed(2)},${flow[1].toFixed(2)}),d);float g=ground(vW.xz)-(${y.toFixed(2)});float sh=smoothstep(-5.,-.2,g);e+=vec3(4.6,1.0,.10)*sh*(.45+.55*texture2D(uNoise,vW.xz*.05-uT*.02).r)*1.3;C=vec4(e*(1.+uMood*.5)*${gain.toFixed(2)},1.);`});
  const me=new THREE.Mesh(disc(20,size,[18,26,34][ctx.q],[32,48,64][ctx.q]),m);const b=ter.bounds;me.position.set((b[0]+b[2])/2,y,(b[1]+b[3])/2);me.name='lava';me.userData.sea=1;ctx.root.add(me);return me;}
export const LAVA=`
vec3 lava(vec2 p,vec2 fl,float d){vec2 dr=fl*uT*.55;vec2 w=(texture2D(uNoise,p*.006+uT*.0016).ra-.5);
 vec2 q=p+w*26.;vec4 a=texture2D(uNoise,(q-dr)*.0105),b=texture2D(uNoise,(q-dr*1.35)*.034+.4);vec4 c=texture2D(uNoise,(q-dr*1.8)*.13);
 float heat=smoothstep(.34,.80,a.r*.62+b.r*.42+.10*sin(uT*.35+a.a*9.));                       // big slow pools of open lava
 float cr=min(a.g*1.3,b.g*.9+.10);float seam=pow(1.-smoothstep(0.,.30,cr),2.2);float crust=clamp(.55*b.r+.55*c.r+.25*c.b-.25,0.,1.);
 float glow=clamp(seam*1.15+heat*heat*(.55+.6*b.a)-crust*.42*(1.-heat*.6),0.,1.6);glow=mix(glow,.42*heat+.16,smoothstep(300.,900.,d));
 vec3 e=vec3(.030,.017,.018)*(.4+1.6*crust);e+=vec3(1.9,.17,.012)*smoothstep(.02,.45,glow)+vec3(4.2,1.05,.07)*smoothstep(.30,.95,glow)+vec3(4.5,3.0,.8)*smoothstep(.95,1.5,glow);return e;}`;
// ---- weather: one Points draw, wrapped in a box around the camera on the GPU ----
export function weather(ctx,{count,box=[60,34,60],size=.1,vel=[0,-1,0],swirl=1,color=[1,1,1],add=false,streak=0,glow=0,alpha=1}){const r=rng(9),pos=new Float32Array(count*3),uv=new Float32Array(count*2);
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);for(let i=0;i<count;i++){pos[i*3]=r();pos[i*3+1]=r();pos[i*3+2]=r();uv[i*2]=r();uv[i*2+1]=r();}
  g.setAttribute('aP',new THREE.InstancedBufferAttribute(pos,3));g.setAttribute('aR',new THREE.InstancedBufferAttribute(uv,2));g.instanceCount=count;const U=ctx.U;const uV={value:V(...vel)};const uCV={value:V()};
  const m=new THREE.ShaderMaterial({uniforms:{...U,uV,uCV,uBox:{value:V(...box)},uC:{value:V(...color)},uO:{value:V()}},transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,
   vertexShader:`attribute vec3 aP;attribute vec2 aR;uniform vec3 uV,uBox,uO,uCV;uniform float uT,uMood;varying vec2 vU;varying float vA,vR;
    void main(){vec3 b=uBox;vec3 o=aP*b+uO*(.6+.8*aR.x)+vec3(sin(uT*(.7+aR.x)+aR.y*6.28),sin(uT*.9+aR.x*6.28)*.4,cos(uT*(.6+aR.y)+aR.x*6.28))*${swirl.toFixed(2)};vec3 w=cameraPosition+mod(o-cameraPosition+b*.5,b)-b*.5;
     vec3 d=w-cameraPosition;float l=length(d);vec3 f=d/l;vU=position.xy;vR=aR.x;float sz=${size.toFixed(3)}*(.5+aR.y);vec3 ax;float ln;
     ${streak?`vec3 rel=uV*(.8+.4*aR.x)-uCV;ln=max(sz,length(rel)*${streak.toFixed(3)});ax=normalize(rel);`:`ax=normalize(cross(f,vec3(sin(uT*3.*aR.x+aR.y*9.),cos(uT*2.*aR.y),.3)));ln=sz;`}
     vec3 sd=normalize(cross(ax,f));float px=l*.0011;float wd=max(sz,px);w+=ax*position.y*ln+sd*position.x*wd;vA=smoothstep(b.x*.5,b.x*.28,l)*smoothstep(.8,3.,l)*min(1.,sz/px);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`varying vec2 vU;varying float vA,vR;uniform vec3 uC;uniform float uT,uFlash;void main(){float r=${streak?`(1.-abs(vU.x))*(1.-vU.y*vU.y)`:`smoothstep(1.,.15,length(vU))`};vec3 c=uC*(1.+uFlash*3.);${glow?`c*=.4+1.6*step(.4,vR)*(.6+.4*sin(uT*9.*vR+vR*50.));`:''}gl_FragColor=vec4(c,r*vA*${alpha.toFixed(2)});
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`});
  const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.renderOrder=20;me.name='weather';me.userData.air=1;ctx.root.add(me);const last=V(),cv=V();let init=0;
  ctx.tick.push((dt,t,cam,mood)=>{m.uniforms.uO.value.addScaledVector(uV.value,dt*(1+mood.intensity*.8));if(!init){last.copy(cam.position);init=1;}if(dt>0){cv.subVectors(cam.position,last).divideScalar(dt);if(cv.length()>90)cv.set(0,0,0);uCV.value.lerp(cv,Math.min(1,dt*6));}last.copy(cam.position);});return me;}
// ---- walk the roadside --------------------------------------------------------
export function along(track,step,fn,{off=0}={}){const n=Math.floor(track.length/step);for(let k=0;k<n;k++)for(const side of[-1,1])fn(off+k*step,side,k);}
export function frameAt(track,s){const f=track.frame(s);return{pos:f.pos.clone(),tan:f.tan.clone(),right:f.right.clone(),up:f.up.clone(),hw:f.hw,kap:f.kap};}
// support pillars wherever the road floats
export function supports(ctx,g,m,{step=26,base=0,minH=7,w=1}={}){const{track,ter,clear,root}=ctx,list=[];for(let s=step/2;s<track.length;s+=step){if(track.gapAt(s)||track.gapAt(s+5)||track.gapAt(s-5))continue;const f=frameAt(track,s);if(f.up.y<.93)continue;const gy=Math.max(ter?ter.at(f.pos.x,f.pos.z)-3:base,base);const top=f.pos.y-2.6-Math.abs(f.right.y)*10.5,h=top-gy;if(h<minH)continue;
    // no other road between here and the ground
    let ok=true;for(const i of clear.near(f.pos.x,f.pos.z,34)){const p=track.pos[i];if(p.y<f.pos.y-6&&Math.hypot(p.x-f.pos.x,p.z-f.pos.z)<track.hw[i]+9)ok=false;}if(!ok)continue;const y=V(0,1,0),x=f.right.clone().setY(0).normalize(),z=V().crossVectors(x,y);const mm=basis(V(f.pos.x,top,f.pos.z),x,y,z,w,1,w);list.push({m:mm,h,s});}
  return list;}
// tapered pillar: unit geometry hanging from y=0 (top) to y=-1; the vertex shader keeps the head from stretching
// ---- corner chevrons ----------------------------------------------------------
export function chevrons(ctx,{poleColor=[.12,.12,.13]}={}){const{track,U,pal,root}=ctx,list=[],pole=[];let last=-99;for(let s=0;s<track.length;s+=7){const f=track.frame(s);if(Math.abs(f.kap)<.0165||track.gapAt(s))continue;const i=Math.floor(s/track.ds);if(track.grav[i%track.N])continue;const out=f.kap>0?-1:1;const F=frameAt(track,s);
    const lat=out*(F.hw+track.shoulder+2.1);const p=track.world(s,lat,1.95);const z=F.tan.clone().multiplyScalar(-1).addScaledVector(F.right,-out*.85).normalize(),y=F.up.clone(),x=V().crossVectors(y,z).normalize();list.push({m:basis(p,x,y,z),d:-out});
    pole.push({m:basis(track.world(s,lat,0).addScaledVector(z,-.12),x,y,z)});}
  if(!list.length)return;const g=new THREE.PlaneGeometry(2.7,1.5);const m=unlit(U,{side:THREE.DoubleSide,uniforms:{uL:{value:lin(pal.edge)}},vp:'attribute float aD;varying float vD;',vert:'vec3 P=position;vD=aD;',fp:'uniform vec3 uL;varying float vD;',
    frag:`vec2 p=(vUv-.5)*vec2(2.7,1.5);float x=p.x*(gl_FrontFacing?1.:-1.)*vD;float a=fract((x+abs(p.y)*.95)/1.35+uT*1.6);a=fract((x+abs(p.y)*.95)/1.35-uT*1.4);float aa=fwidth(p.x)*1.2;float on=smoothstep(.48-aa,.48+aa,a)*(1.-smoothstep(1.-aa*2.,1.,a));float bd=max(abs(p.x)-1.27,abs(p.y)-.67);float fr=smoothstep(-aa,aa,bd);
     C=vec4(vec3(.012,.012,.016)+uL*2.6*on*(1.-fr)+uL*1.1*fr,1.);if(!gl_FrontFacing)C.rgb*=.12;`});
  const gg=g.clone();const im=new THREE.InstancedMesh(gg,m,list.length);gg.setAttribute('aD',new THREE.InstancedBufferAttribute(new Float32Array(list.map(o=>o.d)),1));list.forEach((o,i)=>im.setMatrixAt(i,o.m));im.computeBoundingSphere();im.name='chevrons';im.userData.edge=1;root.add(im);
  const pg=merge([{g:bbox(.14,2.2,.14,.02),m:mtx(-.9,.6,0),c:poleColor},{g:bbox(.14,2.2,.14,.02),m:mtx(.9,.6,0),c:poleColor},{g:bbox(2.8,.1,.12,.02),m:mtx(0,1.16,.02),c:poleColor},{g:bbox(2.8,.1,.12,.02),m:mtx(0,2.72,.02),c:poleColor}]);
  scatter(root,pg,ctx.kit,pole,{cell:260,name:'chevpole'}).forEach(o=>o.userData.edge=1);}
// ---- start gate: theme supplies pylon geometry; banner is shared ----------------
export function bannerTexture(title){const c=document.createElement('canvas');c.width=2048;c.height=256;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,2048,256);x.textAlign='center';x.textBaseline='middle';
  // heavy cut-stone letterforms drawn from polygons: an original face, sheared and split by a fracture line
  x.fillStyle='#fff';x.font='900 190px "Arial Black",Impact,"Helvetica Neue",sans-serif';x.save();x.translate(1024,134);x.transform(1,0,-.16,1,0,0);const w=x.measureText(title).width;const k=Math.min(1,1720/w);x.scale(k*1.02,1);x.fillText(title,0,0);x.restore();
  x.globalCompositeOperation='destination-out';x.strokeStyle='#000';x.lineWidth=9;x.beginPath();let px=0;x.moveTo(0,150);while(px<2048){px+=40+Math.abs(Math.sin(px))*60;x.lineTo(px,132+Math.sin(px*1.7)*26);}x.stroke();x.globalCompositeOperation='destination-over';x.fillStyle='#000';x.fillRect(0,0,2048,256);
  x.globalCompositeOperation='source-over';x.fillStyle='#777';for(let i=0;i<9;i++)for(const s of[-1,1]){x.beginPath();const u=1024+s*(900+i*16);x.moveTo(u,30);x.lineTo(u+8,30);x.lineTo(u-s*50+8,226);x.lineTo(u-s*50,226);x.fill();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
export function startGate(ctx,{pylon,beam,y=16.5,banner=[24,3],lamp=[1,.8,.5]}){const{track,U,root,pal}=ctx,f=frameAt(track,1.2),up=V(0,1,0),x=f.right.clone().setY(0).normalize(),z=V().crossVectors(x,up);// z points along the road (right x up)
  const list=[];const off=f.hw+9.2;for(const s of[-1,1]){const p=f.pos.clone().addScaledVector(x,s*off);p.y=f.pos.y-1.2;list.push({g:pylon,m:basis(p,x.clone().multiplyScalar(s),up,z.clone())});}if(beam)list.push({g:beam,m:basis(f.pos.clone().setY(f.pos.y+y),x,up,z)});
  const me=new THREE.Mesh(merge(list),ctx.kit);me.castShadow=true;me.name='gate';root.add(me);
  const tx=bannerTexture('RUINRUNNERS');const bm=unlit(U,{side:THREE.DoubleSide,uniforms:{t:{value:tx},c1:{value:lin(pal.glow)},c2:{value:lin(pal.edge)}},fp:'uniform sampler2D t;uniform vec3 c1,c2;',frag:`vec2 u=vUv;if(gl_FrontFacing)u.x=1.-u.x;float a=texture2D(t,u).r;float sw=exp(-abs(fract(uT*.22)*1.6-.3-u.x+u.y*.08)*18.);float sc=.85+.15*sin(u.y*120.);C=vec4(vec3(.010,.010,.014)+(mix(c1,vec3(1.,.85,.6),.45)*a*2.6+vec3(3.)*a*sw)*sc+c2*.10*(1.-a)*smoothstep(.5,.0,abs(u.y-.5)),1.);`});
  const b=new THREE.Mesh(new THREE.PlaneGeometry(...banner),bm);b.matrixAutoUpdate=false;b.matrix.copy(basis(f.pos.clone().setY(f.pos.y+y+banner[1]/2+.5).addScaledVector(z,-1.15),x.clone(),up,z.clone().negate()));b.matrix.makeBasis(x.clone(),up,z.clone().negate());b.matrix.setPosition(f.pos.clone().setY(f.pos.y+y+banner[1]/2+.5).addScaledVector(z,-1.2));b.name='banner';root.add(b);ctx.own.push(tx);
  return{f,x,z,up};}
// ---- birds: instanced flapping, flocking on analytic orbits -----------------------
export function birds(ctx,{n=60,center=[0,60,0],R=120,color=[.02,.02,.025],size=1.6}){const g=geo([0,0,.9, 0,0,-.7, 1.0,.0,.15, 1.0,0,-.35, 2.1,0,-.35, -1.0,0,.15, -1.0,0,-.35, -2.1,0,-.35],[0,2,1,2,3,1,2,4,3,0,1,5,5,1,6,5,6,7]);const ig=new THREE.InstancedBufferGeometry();ig.index=g.index;ig.setAttribute('position',g.attributes.position);const a=new Float32Array(n*4),r=rng(4);for(let i=0;i<n*4;i++)a[i]=r();ig.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4));ig.instanceCount=n;
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...ctx.U,uCe:{value:V(...center)},uC:{value:V(...color)}},vertexShader:`attribute vec4 aS;uniform float uT;uniform vec3 uCe;varying vec3 vW;void main(){float fl=floor(aS.x*4.);float R=${R.toFixed(1)}*(.45+.3*fl)+(aS.y-.5)*26.;float sp=(.05+.012*fl)*(mod(fl,2.)*2.-1.);float a=uT*sp+fl*1.9+(aS.z-.5)*.5;vec3 c=uCe+vec3(sin(a)*R,fl*9.+(aS.w-.5)*16.+sin(a*3.+aS.y*6.)*5.,cos(a)*R);vec3 f=vec3(cos(a),0.,-sin(a))*sign(sp);vec3 rt=vec3(-f.z,0.,f.x);
    vec3 p=position*${size.toFixed(2)}*(.7+.6*aS.y);float w=abs(position.x);float gl=smoothstep(-.2,.6,sin(uT*.4+aS.w*20.));p.y+=sin(uT*(7.+3.*aS.z)+aS.w*30.)*w*w*.42*gl*${size.toFixed(2)}+w*.12;vW=c+rt*p.x+vec3(0.,1.,0.)*p.y+f*p.z;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader:`varying vec3 vW;uniform vec3 uC;${UB_()}void main(){gl_FragColor=vec4(applyFog(uC,vW),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`});const me=new THREE.Mesh(ig,m);me.frustumCulled=false;me.name='birds';me.userData.air=1;ctx.root.add(me);return me;}
import {UB} from './world_core.js';function UB_(){return UB;}
