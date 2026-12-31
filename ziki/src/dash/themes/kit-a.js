// Shared pieces for the green temple, the fire forge and the crystal deep: shapes, moving materials, the ground far below,
// and the laying of a way with its edges and corners. A theme asks kit(env) for one set and gives it back with dispose().
import * as THREE from 'three';
import {Geo,C,M,mix,mul,noise,sat,sm,V,fold} from '../../gfx/geo.js';
import {mat,raw,u,U,FOG} from '../../gfx/shade.js';
import {HALF,CELL,fwd,right} from '../path.js';
const {sin,cos,PI,abs,max,min,floor}=Math,TAU=PI*2;
export {Geo,C,M,mix,mul,noise,sat,sm,V,TAU};
export const P3=l=>l.map(p=>new V(p[0],p[1],p[2]||0));

// ---- shapes
// a block of stone with a lighter top and darker foot, a little out of true. Ten or twelve triangles
export function block(G,x,y,z,w,h,d,top,side,o={}){const{ry=0,rx=0,rz=0,taper=0,deep=mul(side,.55),jit=.03,seed=0,under=false,glow=0,bev=0}=o,T=1-taper;
 return G.in(M(x,y,z,rx,ry,rz),q=>{const j=(a,b)=>(noise(a*3.1+seed+x*1.7,b*3.7+y*1.3,z*1.9+seed)-.5)*2*jit*min(w,h,d);
  const K=[[-1,-1],[1,-1],[1,1],[-1,1]],lo=K.map(([a,b],i)=>[a*w/2+j(i,1),-h/2,b*d/2+j(i,2)]),hi=K.map(([a,b],i)=>[a*w/2*T+j(i,3),h/2+j(i,5)*.5,b*d/2*T+j(i,4)]),u0=glow?2.5:0;
  for(let i=0;i<4;i++){const k=(i+1)%4,A=lo[i],B=lo[k],D=hi[k],E=hi[i],nx=[0,1,0,-1][i],nz=[-1,0,1,0][i],n=[nx,taper*.8,nz];const v=(p,c)=>q.v(...p,...n,c,glow?u0:fold(p[0]*.3+p[2]*.3),p[1]*.3);
   if(bev){const b=[E,D].map(p=>[p[0]*(1-bev),p[1],p[2]*(1-bev)]),e=[E,D].map(p=>[p[0],p[1]-min(w,d)*bev*.6,p[2]]);q.q(v(A,deep),v(e[0],side),v(e[1],side),v(B,deep));q.q(q.v(...e[0],nx,1,nz,top),q.v(...b[0],nx,1,nz,top),q.v(...b[1],nx,1,nz,top),q.v(...e[1],nx,1,nz,top));hi['b'+i]=b;}
   else q.q(v(A,deep),v(E,side),v(D,side),v(B,deep));}
  const t=hi.map((p,i)=>bev?hi['b'+i][0]:p).map(p=>q.v(...p,0,1,0,top,glow?u0:fold(p[0]*.3),p[2]*.3));q.q(t[3],t[2],t[1],t[0]);
  if(under){const t=lo.map(p=>q.v(...p,0,-1,0,deep,u0,0));q.q(t[0],t[1],t[2],t[3]);}});}
// a sheet of points with smooth normals: at(i/nu,j/nv) -> [x,y,z]; col(p,n,s,t) -> colour, or [colour,1] when it glows
export function sheet(G,nu,nv,at,col,flip=false,sw=()=>0){const P=[],id=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(at(i/nu,j/nv));const p=(i,j)=>P[max(0,min(nv,j))*(nu+1)+max(0,min(nu,i))],k=flip?-1:1;
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=p(i+1,j),b=p(i-1,j),c=p(i,j+1),d=p(i,j-1),ux=a[0]-b[0],uy=a[1]-b[1],uz=a[2]-b[2],vx=c[0]-d[0],vy=c[1]-d[1],vz=c[2]-d[2];let n=[(uy*vz-uz*vy)*k,(uz*vx-ux*vz)*k,(ux*vy-uy*vx)*k];const l=Math.hypot(...n);n=l>1e-9?n.map(e=>e/l):[0,1,0];
  let q=col(p(i,j),n,i/nu,j/nv),g=0;if(q.length===2){g=q[1];q=q[0];}id.push(G.v(...p(i,j),...n,q,(g?2.5:0)+(g?0:i/nu*1.9),j/nv*4,sw(i/nu,j/nv)));}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;flip?G.q(id[a],id[a+nu+1],id[a+nu+2],id[a+1]):G.q(id[a],id[a+1],id[a+nu+2],id[a+nu+1]);}return G;}
// a great calm stone face, looking along +z, chin at y=0, about 1 wide each way and 2.3 high. o: {nu,nv,col(ny,y,n),eye,crown,smile}
export function face(G,{nu=30,nv=40,stone,eye=[2.2,1.7,.6],smile=1,crown=1,helm=0}={}){const g=(x,a,s)=>Math.exp(-(((x-a)/s)**2));
 const at=(s,t)=>{const th=(s-.5)*PI*1.15,y=t*2.3;const jaw=sm(-.1,.75,y),top=y>1.62?1+.1*crown*sm(1.62,1.66,y)-.42*sm(1.75,2.35,y):1,w=(.62+.38*jaw)*top,x=sin(th)*w,cz=cos(th)*(.62+.2*jaw)*top;let z=cz,ax=abs(x);
  const front=sat(cos(th)*1.6);let d=0;
  d+=.34*g(ax,0,.085+.075*sat(1.25-y))*sm(.78,.84,y)*(1-.55*sm(.86,1.36,y))*sm(1.52,1.2,y);d+=.1*g(ax,.13,.07)*g(y,.88,.08);              // nose and its wings
  d+=.17*g(y,1.38+.1*Math.sin(min(1,ax*1.4)*PI)-.08*ax,.075)*sm(.95,.6,ax)*(.6+.4*sm(.02,.2,ax));                          // brows
  d-=.15*g(ax,.38,.2)*g(y,1.17,.13);d+=.13*g(ax,.38,.17)*g(y,1.16,.075);                                       // sockets and eyes
  d+=.1*g(ax,.55,.2)*g(y,.82,.22);                                                                          // cheeks
  const my=.5+.1*smile*ax*ax*4;d+=.15*g(y,my+.075,.055)*sm(.46,.28,ax);d+=.17*g(y,my-.075,.06)*sm(.4,.2,ax);d-=.05*g(y,my,.02)*sm(.5,.3,ax);  // lips
  d+=.12*g(ax,0,.24)*g(y,.14,.13);if(y>1.62)d+=.05*crown*(sin(ax*26)>0?1:0)*sm(2.1,2.0,y);if(helm)d+=.12*g(ax,0,.05)*sm(1.2,1.4,y);
  return[x,y,z+d*front];};
 return sheet(G,nu,nv,at,(p,n,s,t)=>{const ax=abs(p[0]),y=p[1],e=((ax-.38)/.165)**2+((y-1.16)/.062)**2;if(eye&&e<1&&p[2]>.2)return[mul(eye,.75+.45*(1-e)),1];const dark=(1-.5*g(ax,.38,.22)*g(y,1.16,.13)*(p[2]>.2?1:0))*(1-.45*g(y,.5+.4*smile*ax*ax,.025)*sm(.5,.35,ax)*(p[2]>.2?1:0));return mul(stone(n,p),dark);});}
// a toothed wheel round the z axis
export function gear(G,R,w,n,c,{hub=.24,spokes=6,tooth=.16,rim=.16,hole=true}={}){const lit=C(c.lit),m=C(c.mid),d=C(c.dark),r0=R*(1-rim-tooth),seg=n*2;const ring=(r,z,nz,k,o=0)=>Array.from({length:seg+1},(_,i)=>{const a=(i+.5)/seg*TAU+o;return G.v(cos(a)*r,sin(a)*r,z,cos(a)*(1-abs(nz)),sin(a)*(1-abs(nz)),nz,k,(i%8)*.2,r*.3);});
 const prof=i=>i%2?R:R*(1-tooth);const out=(z,nz,k)=>{const l=[];for(let i=0;i<seg;i++){for(const e of[0,1]){const a=(i+(e?.92:.08))/seg*TAU,r=prof(i);l.push(G.v(cos(a)*r,sin(a)*r,z,nz?0:cos(a),nz?0:sin(a),nz,k,(i%8)*.2,r*.3));}}l.push(l[0]);return l;};
 const F=out(w,1,m),B=out(-w,-1,d),So=out(w,0,lit),Si=out(-w,0,mul(m,.6));const N=seg*2;const fi=[],bi=[];for(let i=0;i<=N;i++){const a=(floor(i/2)+(i%2?.92:.08))/seg*TAU;fi.push(G.v(cos(a)*r0,sin(a)*r0,w,0,0,1,mul(m,.8)));bi.push(G.v(cos(a)*r0,sin(a)*r0,-w,0,0,-1,mul(d,.7)));}
 for(let i=0;i<N;i++){G.q(F[i],F[i+1],fi[i+1],fi[i]);G.q(B[i+1],B[i],bi[i],bi[i+1]);G.q(So[i],Si[i],Si[i+1],So[i+1]);}
 const ia=ring(r0,w,0,mul(m,.5)),ib=ring(r0,-w,0,mul(d,.5));for(let i=0;i<seg;i++)G.q(ia[i],ia[i+1],ib[i+1],ib[i]);
 for(let k=0;k<spokes;k++)G.in(M(0,0,0,0,0,k/spokes*TAU),q=>block(q,r0*.55,0,0,r0*1.05,R*.12,w*1.3,m,m,{deep:d,under:true,jit:0}));
 G.in(M(0,0,-w*1.25,PI/2),q=>q.lathe([[0,-w*.0],[R*hub,0],[R*hub,w*2.5],[R*hub*.6,w*2.9],[0,w*3]].map(p=>[p[0],-p[1]]).reverse(),{rad:10,c:k=>mix(lit,m,k)}));return G;}
// a six-sided crystal with a cut point: base at 0, along +y. uv.x runs 0..1 along it for the crystal light
export function gem(G,h,r,{n=6,tip=.24,skew=.12,seed=0,c=[1,1,1],c2=c}={}){const a0=seed*1.7,R=i=>r*(.86+.28*noise(seed*3.1+i,4)),k=i=>a0+(i%n)/n*TAU,b=[],t=[];for(let i=0;i<n;i++){b.push([cos(k(i))*R(i)*.72,0,sin(k(i))*R(i)*.72]);const e=1-tip*(.75+.6*noise(i+seed*5,9));t.push([cos(k(i))*R(i),h*e,sin(k(i))*R(i)]);}const p=[(noise(seed,3)-.5)*r*skew*8,h,(noise(seed,8)-.5)*r*skew*8];
 const tri=(q,U)=>{const[A,B,D]=q,x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2],X=D[0]-A[0],Y=D[1]-A[1],Z=D[2]-A[2],n=[y*Z-z*Y,z*X-x*Z,x*Y-y*X];return q.map((e,i)=>G.v(...e,...n,mix(c,c2,sat(e[1]/h)),sat(e[1]/h),U[i],0));};
 for(let i=0;i<n;i++){const j=(i+1)%n,q=tri([b[i],t[i],b[j]],[0,0,1]),w=G.v(...t[j],0,1,0,mix(c,c2,t[j][1]/h),sat(t[j][1]/h),1);for(let e=0;e<3;e++)G.n[w*3+e]=G.n[q[0]*3+e];G.t(...q);G.t(q[1],w,q[2]);G.t(...tri([t[i],p,t[j]],[0,.5,1]));}return G;}

// ---- light and moving matter
const BEND=`uniform vec2 uBend;uniform vec4 uWay;uniform float uWayY;`,bendAt=(y='1.')=>`{float bz=max(uCam.z-w.z-6.,0.);w.xy+=uBend*vec2(1.,${y})*bz*bz;}`;
const INST=`
#ifdef USE_INSTANCING
 mat4 m4=modelMatrix*instanceMatrix;
#else
 mat4 m4=modelMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
 vC=instanceColor;
#else
 vC=vec3(1.);
#endif
`;
const see={transparent:true,depthWrite:false,side:THREE.DoubleSide},add={...see,blending:THREE.AdditiveBlending};
export function kit(env,ctx){const skyU=ctx.gfx.sky.material.uniforms;const q=env.quality==='low'?0:env.quality==='mid'?1:2,own=[],keep=o=>(own.push(o),o),still={uBend:u(new THREE.Vector2()),uWay:u(new THREE.Vector4(1,0,0,0)),uWayY:u(0)};
 const K={q,lod:q,low:!q,own,keep,still,
  geo:f=>keep((()=>{const G=new Geo();f(G);return G.build();})()),
  // geometry made when first asked for; the pool calls this once
  later:f=>{const g=()=>K.geo(f);g.lo=()=>{K.lod=0;try{const G=new Geo();f(G);return G.build();}finally{K.lod=q;}};return g;}, // lo: the same thing with fewest triangles, for far away
  // near things take shadows and light on every point, except on weak phones
  mat:(o={},way=true)=>{if(o.ROCK)o={HEWN:1,LITE:q?0:1,DUO:q===1,...o};const m=mat(q?o:{...o,shade:0,PIX:o.floor||o.ROCK?1:0});if(!way)Object.assign(m.uniforms,still);return keep(m);},
  // a material whose points move by themselves. code may change p and n; it knows uT, m4 and aS
  moving:(o,code,way=true)=>{const m=K.mat({...o,shade:0},way);m.vertexShader=m.vertexShader.replace('#ifdef WRAP\n float wr',`{${code}}\n#ifdef WRAP\n float wr`);return m;},
  raw:(v,f,un={},o={})=>keep(raw(v,f,un,o)),
  // far things: no bend, own grain
  far:(o={})=>K.mat({THIN:1,...o},false),
  mesh(geo,m,{layer=0,order=0,parent=null,cull=false}={}){const e=new THREE.Mesh(geo,m);e.frustumCulled=cull;e.layers.set(layer);e.renderOrder=order;parent?.add(e);return e;},
  many(geo,m,list,{parent=null,order=0,tint=false}={}){const e=new THREE.InstancedMesh(geo,m,list.length),t=new THREE.Color();list.forEach((l,i)=>{e.setMatrixAt(i,M(l[0],l[1],l[2],l.rx||0,l.ry||0,l.rz||0,l.sx??l[3]??1,l.sy??l[3]??1,l.sz??l[3]??1));if(tint)e.setColorAt(i,t.set(l.c||'#fff'));});e.frustumCulled=false;e.renderOrder=order;parent?.add(e);own.push(e);return e;},
  // the floor: code may change c; it knows wp (the place on the map), b and b2 (soft and fine paint), vU
  floorMat(code='',o={}){const m=K.mat({shade:1,floor:1,...o});m.fragmentShader=m.fragmentShader.replace('vec3 b=texture2D(uPaint,vU*.5+vW.xy*.05).rgb;c*=.78+.44*b.r;',`vec3 wp=vec3(vW.x*uWay.x-vW.z*uWay.y+uWay.z,vW.y-uWayY,vW.x*uWay.y+vW.z*uWay.x+uWay.w);vec2 fq=wp.xz+wp.y*.7;vec3 b=texture2D(uPaint,fq*.23).rgb,b2=texture2D(uPaint,fq*.71).rgb;c*=(.80+.40*b.r)*(.88+.24*b2.r);bump=vec3((b2.r-.5)*.35,0.,(b.r-.5)*.3)*smoothstep(30.,4.,uCam.z-vW.z);${code}`);return m;},
  // mountains: streaked walls, green or ash where it is flat. code may change c at the end; N, wp, D are known
  farRock(code='',o={}){const m=K.raw(`attribute vec3 color;varying vec3 vC,vN,vW,vP;varying float vE;void main(){vP=position;vN=normalize(mat3(modelMatrix)*normal);vC=color;vE=uv.x>=1.99?1.:0.;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   `uniform sampler2D uPaint;uniform float uT,uGlow;uniform vec3 uCam,uKey,uRim,uKeyC,uRimC,uSkyL,uGnd,uLow,uTop;${FOG}varying vec3 vC,vN,vW,vP;varying float vE;void main(){vec3 n=normalize(vN+1e-5),wp=vP,V=normalize(uCam-vW);float D=length(uCam-vW);if(vE>.5){vec4 f=fogOf(vW,uCam);gl_FragColor=vec4(mix(vC*uGlow,f.rgb,f.a*.2),1.);return;}float ax=wp.x+wp.z*.83;vec4 a=texture2D(uPaint,vec2(ax*.021,wp.y*.0045)),b=texture2D(uPaint,vec2(ax*.055+.3,wp.y*.02)),e=texture2D(uPaint,vec2(ax*.006,wp.y*.026));float st=a.g*.55+b.r*.45;
    vec3 c=vC*(.42+1.05*smoothstep(.25,.72,st))*(.72+.5*smoothstep(.4,.6,e.r));float up=n.y+(b.r-.5)*.9+(a.r-.5)*.8;float gr=smoothstep(.18,.42,up)*${(o.cover??1).toFixed(2)};c=mix(c,mix(uLow,uTop,smoothstep(.35,.65,b.r*.5+texture2D(uPaint,vec2(ax*.13,(wp.y+wp.z*.5)*.13)).r*.5)),gr);n=normalize(n+vec3((a.g-.5)*.9,(b.r-.5)*.6,(st-.5)*.7)*(1.-gr*.4));
    float k=clamp(dot(n,uKey)*.62+.38,0.,1.);k=k*k*(3.-2.*k);vec3 l=c*(mix(uGnd,uSkyL,n.y*.5+.5)+uKeyC*k);l+=c*uRimC*pow(1.-clamp(dot(n,V),0.,1.),3.)*.8;c=l;${code}vec4 f=fogOf(vW,uCam);c=mix(c,f.rgb,f.a*${(o.fog??.66).toFixed(2)});gl_FragColor=vec4(c,1.);}`,{uLow:u(new THREE.Color(o.low||'#2f5a34')),uTop:u(new THREE.Color(o.top||'#7fa548')),...(o.un||{})},{side:THREE.DoubleSide});return m;},
  // leaves cut from the leaf sheet
  leaves:(way=true)=>{const m=K.raw(LEAFV,LEAFF,{uLeaf:u(keep(leafTexture(q?256:128))),uFk:u(way?1:.62)},{side:THREE.DoubleSide,vertexColors:false});if(!way)Object.assign(m.uniforms,still);return m;},
  // air: soft cards that face the viewer. kind: halo (light), mist (cover), shaft (light, stands upright)
  card(kind,o={}){const sh=kind==='shaft',ms=kind==='mist';const m=K.raw(`varying vec2 v;varying vec3 vC,vW;varying float vS,vD;uniform float uT;uniform vec3 uCam;${BEND}void main(){v=position.xy;${INST}
   vec4 w=vec4(m4[3].xyz,1.);vS=fract(w.y*.37+m4[0].x*3.1+m4[1].y*1.7);vec2 z=vec2(length(m4[0].xyz),length(m4[1].xyz));vec3 f=uCam-w.xyz;f.y=0.;f=normalize(f+vec3(0.,0.,1e-4));vec3 r=vec3(f.z,0.,-f.x);
   ${sh?'w.xyz+=r*position.x*z.x*(1.1-.35*position.y)+vec3(0.,1.,0.)*position.y*z.y+r*position.y*z.y*.28;':'vec3 up=normalize(cross(uCam-w.xyz,r));up*=sign(up.y+.0001);w.xyz+=r*position.x*z.x+up*position.y*z.y;'}
   vD=length(uCam-w.xyz);${bendAt()}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   `uniform sampler2D uPaint;uniform float uT;uniform vec3 uCam,uRimC;${FOG}varying vec2 v;varying vec3 vC,vW;varying float vS,vD;void main(){${ms?`float n=texture2D(uPaint,v*.16+vec2(vS+uT*.012,vS*3.-uT*.02)).r*.6+texture2D(uPaint,v*.33+vec2(vS-uT*.02,uT*.013)).r*.4;float r=length(v);float a=smoothstep(1.,.15,r+(n-.5)*.9)*smoothstep(2.,9.,vD);vec4 f=fogOf(vW,uCam);gl_FragColor=vec4(mix(vC,f.rgb,f.a*.8),a*${(o.a??.5).toFixed(2)});`
    :sh?`float x=v.x;float a=pow(max(0.,1.-x*x),1.5)*(.62+.38*sin(x*8.+vS*20.+uT*.3));a*=smoothstep(-1.,.1,v.y)*smoothstep(1.,.75,v.y)*(.6+.4*sin(uT*.4+vS*30.))*smoothstep(3.,14.,vD);gl_FragColor=vec4(vC*a*exp(-vD*.006),1.);`
    :`float r=length(v),a=max(0.,1.-r);gl_FragColor=vec4(vC*(a*a*.6+pow(a,7.)*.8)*(.86+.14*sin(uT*(1.+vS*2.)+vS*40.))*exp(-vD*.0045)*smoothstep(1.,5.,vD),1.);`}}`,{},ms?see:add);if(o.still)Object.assign(m.uniforms,still);return m;},
  quad:()=>K._q||(K._q=keep((()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);return g;})())),
  // a falling sheet: x -1..1, from y=0 down to -1; scale it. It leaps out at the lip
  sheetGeo:(nx=4,ny=10)=>keep((()=>{const g=new THREE.PlaneGeometry(2,1,nx,ny);g.translate(0,-.5,0);return g;})()),
  fall({hot=false,way=true,a='#8fd8e8',b='#ffffff',speed=1}={}){const m=K.raw(`varying vec2 v;varying vec3 vC,vW;varying vec2 vB;varying float vS;uniform float uT;uniform vec3 uCam;${BEND}void main(){v=vec2(position.x,-position.y);${INST}vB=vec2(length(m4[0].xyz),length(m4[1].xyz));vS=fract(m4[3].y*.13+vB.x*.71);vec3 p=position;float t=v.y;p.x*=1.+.25*t+.06*sin(t*9.+vS*30.);vec4 w=m4*vec4(p,1.);w.xyz+=normalize(m4[2].xyz)*(sin(min(t*8.,1.57))*vB.x*.28+(1.-v.x*v.x)*vB.x*.22);${bendAt()}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   `uniform sampler2D uPaint;uniform float uT;uniform vec3 uCam,uSkyL,uKeyC,uA,uB;${FOG}varying vec2 v,vB;varying vec3 vC,vW;varying float vS;void main(){float t=v.y,y=t*vB.y,x=v.x*vB.x;float sp=pow(t+.05,.6);
   float a1=texture2D(uPaint,vec2(x*.05+vS,y*.012-uT*${(.3*speed).toFixed(3)}+sp)).g,a2=texture2D(uPaint,vec2(x*.13+vS*3.,y*.03-uT*${(.55*speed).toFixed(3)})).g,a3=texture2D(uPaint,vec2(x*.02+vS*5.,y*.006-uT*${(.22*speed).toFixed(3)})).r;float n=a1*.55+a2*.45;float ed=1.-abs(v.x);
   ${hot?`float k=smoothstep(.34,.68,n*.7+a3*.35+.12*(1.-t));vec3 c=mix(vec3(.32,.03,.01),uA*1.25,smoothstep(0.,.55,k));c=mix(c,uB*2.1,smoothstep(.5,1.,k));c*=vC;float a=smoothstep(0.,.22,ed+(n-.5)*.4);vec4 f=fogOf(vW,uCam);c=mix(c,f.rgb,f.a*.5);gl_FragColor=vec4(c,a);`
    :`float foam=smoothstep(.40,.68,n+a3*.12)+smoothstep(.55,1.,t)*.7+smoothstep(.06,.0,t)*.6;vec3 c=mix(uA*(uSkyL*1.0+uKeyC*.22),uB*(uSkyL*.9+uKeyC*.5),clamp(foam,0.,1.))*vC;float a=smoothstep(0.,.3,ed+(n-.55)*.8)*smoothstep(1.02,.72,t+(n-.5)*.3);vec4 f=fogOf(vW,uCam);c=mix(c,f.rgb,f.a*.6);gl_FragColor=vec4(c,a*.96);`}}`,{uA:u(new THREE.Color(a)),uB:u(new THREE.Color(b))},see);if(!way)Object.assign(m.uniforms,still);return m;},
  // a stream along a channel: body sets c; vX across, vS along, n fast streaks, m slow mottling
  stream(body,un={},wave=.05){return K.raw(`varying vec3 vW;varying float vX,vS;uniform float uT;uniform vec3 uCam;${BEND}void main(){vec3 p=position;vX=p.x;vec4 l=instanceMatrix*vec4(p,1.);vS=-dot(l.xyz,instanceMatrix[2].xyz);l.y+=${wave.toFixed(3)}*(sin(vX*2.1+vS*.9-uT*7.)+sin(vS*1.7-uT*9.));vec4 w=modelMatrix*l;${bendAt()}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   `uniform sampler2D uPaint;uniform float uT;uniform vec3 uCam,uSkyL,uKeyC,uRimC;${FOG}varying vec3 vW;varying float vX,vS;void main(){float n=texture2D(uPaint,vec2(vX*.11,vS*.012-uT*.32)).g*.6+texture2D(uPaint,vec2(vX*.25+.3,vS*.03-uT*.62)).g*.4,m=texture2D(uPaint,vec2(vX*.06,vS*.04-uT*.12)).r;vec3 V=normalize(uCam-vW);float fr=pow(1.-max(V.y,0.),3.);vec3 c=vec3(0.);float fk=1.;${body}vec4 f=fogOf(vW,uCam);gl_FragColor=vec4(mix(c,f.rgb,f.a*fk),1.);}`,un,{side:THREE.DoubleSide});},
  // bronze among stone: whatever is much redder than blue shines like metal
  metal(o={},way=true){const m=K.mat({shade:1,PIX:1,...o},way);m.fragmentShader=m.fragmentShader.replace('vec3 n=normalize(vN+bump+vec3(0.,1e-5,0.)),V=normalize(uCam-vW);c=lit(n,V,c,sh);',`vec3 n=normalize(vN+1e-5+bump),V=normalize(uCam-vW);float mt=smoothstep(1.5,2.2,vC.r/(vC.b+.01));vec3 alb=vC;${o.brick?'{vec3 wq=vec3(vW.x*uWay.x-vW.z*uWay.y+uWay.z,vW.y-uWayY,vW.x*uWay.y+vW.z*uWay.x+uWay.w);float ry=wq.y*.62,fl=floor(ry),fx=(wq.x+wq.z)*.36+fl*.5;vec2 g=abs(fract(vec2(fx,ry))-.5);float ed=smoothstep(.47,.5,max(g.x,g.y*.99))*smoothstep(70.,20.,length(uCam-vW));float cell=fract(sin(floor(fx)*12.9+fl*78.2)*437.5);c*=mix(1.,(.82+.32*cell)*(1.-.62*ed),(1.-mt)*step(abs(vN.y),.5));}':''}c=lit(n,V,c,sh);{vec3 R=reflect(-V,n);float y=R.y+(b.r-.5)*.25;vec3 ev=mix(uGnd*1.7,uSkyL*1.3+uKeyC*.18,smoothstep(-.35,.45,y))*(.45+.8*smoothstep(-.1,.12,abs(y-.18)));ev+=uRimC*(pow(max(dot(R,uSunD),0.),7.)*1.1+pow(max(dot(R,uKey),0.),24.)*1.6*sh);c=mix(c,c*.42+alb*ev*1.25,mt);}`);return m;},
  // light in cut crystal: a bright heart, hard edges, a colour that runs from foot to point
  gems({way=true,glow=1}={}){const m=K.raw(`attribute vec3 color;varying vec3 vC,vN,vW;varying vec2 vU;varying float vG;uniform float uT;uniform vec3 uCam;${BEND}void main(){vU=uv;${INST}vC*=color;vec4 w=m4*vec4(position,1.);vN=normalize(mat3(m4)*normal);vG=fract(dot(
#ifdef USE_INSTANCING
 instanceMatrix[3].xz
#else
 position.xz*.02
#endif
,vec2(.137,.311)));${bendAt()}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   `uniform vec3 uCam,uKey,uKeyC,uSkyL,uRimC;uniform float uT,uGlow;uniform sampler2D uPaint;${FOG}varying vec3 vC,vN,vW;varying vec2 vU;varying float vG;uniform vec3 uNear;void main(){{float nz=smoothstep(uNear.x-3.5,uNear.y-2.5,vW.z)*smoothstep(8.5,6.,abs(vW.x-uCam.x))*uNear.z;nz=max(nz,smoothstep(7.,4.4,distance(vW,uCam))*uNear.z);if(nz>.01&&nz>fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))*.98+.01)discard;} // what stands between Ziki and the eye melts
 vec3 n=normalize(vN+1e-5),V=normalize(uCam-vW),R=reflect(-V,n);float nv=abs(dot(n,V)),up=vU.x,D=length(uCam-vW);float fh=fract(sin(dot(floor(n*7.+.5),vec3(12.9,78.2,37.7)))*437.5);float ed=min(vU.y,1.-vU.y);
    float ve=texture2D(uPaint,vec2(vU.y*.35+vG*3.+up*.2,up*.9+n.x*.5)).r,v2=texture2D(uPaint,vec2(vU.y*.12+up*.35+vG,up*.25-vU.y*.3)).g;float pulse=.85+.15*sin(uT*1.3+vG*40.-up*4.);
    vec3 deep=vC*vC*vec3(.55,.5,.75)+vec3(.015,.01,.05);vec3 c=deep*(.35+.9*fh)*(uSkyL+uKeyC*.45*(.5+.5*dot(n,uKey)));float core=pow(nv,1.4)*(.30+.9*smoothstep(.1,1.,up))*(.6+.85*smoothstep(.36,.66,ve))*(.45+.8*fh);c+=vC*core*pulse*${(1.15*glow).toFixed(2)};c+=mix(vC,vec3(1.),.35)*smoothstep(.56,.74,v2)*.35;
    c+=mix(vC,vec3(1.),.45)*smoothstep(.055,.0,ed)*.75*smoothstep(90.,12.,D${way?'':'*.22'});c+=mix(vC,vec3(1.),.4)*pow(1.-nv,3.)*.6;c+=vec3(.95,.98,1.)*(pow(max(dot(R,uKey),0.),26.)*1.3+pow(max(dot(R,uSunD),0.),12.)*.55);vec4 f=fogOf(vW,uCam);c=mix(c,f.rgb,f.a*${way?'.72':'.5'});gl_FragColor=vec4(c,1.);}`,{},{side:THREE.DoubleSide});if(!way)Object.assign(m.uniforms,still);return m;},
  // sparks, spores, embers: a box of rising specks. The copy's scale is the half size of the box
  motes(n,{size=.07,rise=1,sway=.5,long=1}={}){const g=new THREE.BufferGeometry(),p=[],r=[],ix=[];for(let i=0;i<n;i++){const a=(i*.618034)%1,b=(i*.754877)%1,c=(i*.569840)%1;for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(x,y,i);r.push(a*2-1,b,c*2-1);}const k=i*4;ix.push(k,k+1,k+2,k,k+2,k+3);}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('r',new THREE.BufferAttribute(new Float32Array(r),3));g.setIndex(ix);keep(g);
   const mat=K.raw(`attribute vec3 r;varying vec2 v;varying vec3 vC;varying float vA;uniform float uT;uniform vec3 uCam;${BEND}void main(){v=position.xy;${INST}float h=fract(position.z*.371+m4[3].x*.01),t=fract(r.y+uT*${rise.toFixed(3)}*(.6+.8*h)*.12);vec3 p=vec3(r.x+sin(uT*(.6+h)+position.z*2.4)*${sway.toFixed(2)}*.12,t*2.-1.,r.z+cos(uT*(.5+h)+position.z*1.7)*${sway.toFixed(2)}*.12);vec4 w=m4*vec4(p,1.);vA=smoothstep(0.,.15,t)*smoothstep(1.,.6,t)*(.5+.5*sin(uT*(3.+4.*h)+position.z*3.));${bendAt()}vec4 e=viewMatrix*w;e.xy+=position.xy*vec2(1.,${long.toFixed(1)})*${size.toFixed(3)}*(.5+h);vA*=smoothstep(1.,4.,-e.z);gl_Position=projectionMatrix*e;}`,
    `varying vec2 v;varying vec3 vC;varying float vA;void main(){float a=max(0.,1.-length(v));gl_FragColor=vec4(vC*(a*a*2.2)*vA,1.);}`,{},add);return{geo:g,mat};},
  // the ground far below: a round sheet round the viewer that knows where it is on the map. shade: glsl that sets c (and may use p, D, n1, n2)
  ground(y,body,un={},{R=400,rise=.35,extra=''}={}){const g=keep(new THREE.RingGeometry(.5,R,q?56:36,q?14:9,0,TAU));{const a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getY(i),r=Math.hypot(x,z)/R,k=r;a.setXYZ(i,x*k,0,z*k);}}
   const m=K.raw(`varying vec3 vW;varying vec2 vP;uniform float uY;uniform vec3 uCam;${BEND}void main(){vec4 w=vec4(position.x,uY,position.z,1.);vP=vec2(w.x*uWay.x-w.z*uWay.y+uWay.z,w.x*uWay.y+w.z*uWay.x+uWay.w);${bendAt(rise.toFixed(2))}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `uniform sampler2D uPaint;uniform float uT;uniform vec3 uCam,uKeyC,uSkyL,uRimC;uniform vec3 hor,mid,top;${FOG}varying vec3 vW;varying vec2 vP;${extra}void main(){vec2 p=vP;vec3 d=vW-uCam;float D=length(d);d/=D;vec4 n1=texture2D(uPaint,p*.011),n2=texture2D(uPaint,p*.047);vec3 c=vec3(0.);float fk=1.;${body} vec4 f=fogOf(vW,uCam);c=mix(c,f.rgb,f.a*fk);gl_FragColor=vec4(c,1.);}`,{uY:u(y),hor:skyU.hor,mid:skyU.mid,top:skyU.top,...un},{side:THREE.DoubleSide});const e=K.mesh(g,m);e.renderOrder=400;return e;},
  // a field of one shape that goes on for ever below the way: S metres of it, wrapped round the viewer
  field(geo,n,S,put,m){const g=new THREE.InstancedBufferGeometry();g.index=geo.index;for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);const A=new Float32Array(n*4),B=new Float32Array(n*4);for(let i=0;i<n;i++)put(i,A,i*4,B,i*4);g.setAttribute('a',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('b',new THREE.InstancedBufferAttribute(B,4));g.instanceCount=n;keep(g);m.uniforms.uS=u(S);const e=K.mesh(g,m);
   // only those in the picture: the same sum as in the shader below
   geo.computeBoundingSphere();const R=geo.boundingSphere.radius+geo.boundingSphere.center.length(),A0=A.slice(),B0=B.slice(),l=new Int32Array(n).fill(-1),md=v=>v-S*Math.floor(v/S);let was=n;e.userData.look=y=>{const w=U.uWay.value;let k=0,d=false;for(let i=0;i<n;i++){const j=i*4,x=md(A0[j]-w.z+S/2)-S/2,z=md(A0[j+2]-w.w+S/2)-S/2,r=A0[j+3]*R*1.2+5;if(!y.sees(x*w.x+z*w.y,A0[j+1],-x*w.y+z*w.x,r))continue;if(l[k]!==i){l[k]=i;d=true;}k++;}
    if(d||k!==was){for(let q=0;q<k;q++)for(let c=0;c<4;c++){A[q*4+c]=A0[l[q]*4+c];B[q*4+c]=B0[l[q]*4+c];}for(const a of[g.attributes.a,g.attributes.b]){a.clearUpdateRanges();a.addUpdateRange(0,k*4);a.needsUpdate=true;}was=g.instanceCount=k;e.visible=k>0;}};return e;},
  // a: map x, height, map z, size; b: colour, turn. The light is soft and simple: these are far away
  fieldMat(o={}){return K.raw(`attribute vec4 a,b;attribute vec3 color;varying vec3 vC;varying vec3 vN,vW,vQ;varying float vE;uniform float uT,uS;uniform vec3 uCam;${BEND}void main(){vec2 r=a.xz-uWay.zw;r=mod(r+uS*.5,uS)-uS*.5;float k=smoothstep(uS*.5,uS*.41,max(abs(r.x),abs(r.y)));float cs=cos(b.w),sn=sin(b.w);vec3 p=position*a.w*k;p.xz=mat2(cs,sn,-sn,cs)*p.xz;vec3 n=normal;n.xz=mat2(cs,sn,-sn,cs)*n.xz;${o.code||''}
   vec3 q=vec3(r.x+p.x,a.y+p.y,r.y+p.z);vQ=p+a.xyz;vec4 w=vec4(q.x*uWay.x+q.z*uWay.y,q.y,-q.x*uWay.y+q.z*uWay.x,1.);vN=vec3(n.x*uWay.x+n.z*uWay.y,n.y,-n.x*uWay.y+n.z*uWay.x);${bendAt((o.rise??.35).toFixed(2))}vW=w.xyz;vC=color*b.rgb;vE=uv.x>=1.99?1.:0.;gl_Position=projectionMatrix*viewMatrix*w;}`,
   `uniform sampler2D uPaint;uniform vec4 uWay;uniform vec3 uCam,uKey,uKeyC,uSkyL,uGnd,uRim,uRimC;uniform float uT;${FOG}varying vec3 vC,vN,vW,vQ;varying float vE;void main(){vec3 n=normalize(vN+1e-5),V=normalize(uCam-vW);float tx=texture2D(uPaint,vQ.xz*.05+vQ.y*.03).b;${o.leafy?'vec4 l1=texture2D(uPaint,vQ.xz*.045+vQ.yy*vec2(.037,-.029)),l2=texture2D(uPaint,vQ.zx*.13+vQ.yy*vec2(-.09,.11));n=normalize(n+vec3(l1.r-.5,(l2.g-.5)*.6,l1.g-.5)*1.5+vec3(l2.r-.5,0.,l2.b-.5)*.8);tx=l1.b*.35+smoothstep(.35,.65,l2.g)*.65;':''}float w=clamp(dot(n,uKey)*.6+.4,0.,1.);vec3 l=vC*(.62+.7*tx)*(mix(uGnd,uSkyL,n.y*.5+.5)+uKeyC*w*w);l+=vC*uRimC*pow(1.-clamp(dot(n,V),0.,1.),3.)*clamp(dot(n,uRim)*.7+.4,0.,1.)*1.2;vec4 f=fogOf(vW,uCam);vec3 c=mix(l,f.rgb,f.a*${(o.fog??.85).toFixed(2)});c=mix(c,mix(vC,f.rgb,f.a*.4),vE);gl_FragColor=vec4(c,1.);}`,{},{side:THREE.DoubleSide});},
  // a flock that wheels in the air: n birds, each a folded wing pair. path: glsl that gives vec3 c from float t (and seed s)
  flock(n,path,col,size,{glow=0,way=false,parent=null}={}){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,-.5,0,0,.55,1.,0,.12,.45,0,-.12,-1.,0,.12,-.45,0,-.12]),3));g.setIndex([0,3,1,3,2,1,0,1,5,5,1,4]);const s=new Float32Array(n);for(let i=0;i<n;i++)s[i]=i+.37;g.setAttribute('s',new THREE.InstancedBufferAttribute(s,1));g.instanceCount=n;keep(g);
   const m=K.raw(`attribute float s;uniform float uT;uniform vec3 uCam;varying vec3 vW;varying float vK;vec3 at(float t){vec3 c;${path} return c;}void main(){float h=fract(sin(s*12.98)*437.58);vec3 c=at(uT),e=at(uT+.12)-c;vec3 f=normalize(e+vec3(1e-4)),r=normalize(cross(f,vec3(0.,1.,0.)));float fl=sin(uT*(7.+3.*h)+h*40.);float a=abs(position.x);vec3 p=(r*position.x-f*position.z+vec3(0.,1.,0.)*a*fl*.75)*float(${size});vec4 w=modelMatrix*vec4(c+p,1.);vW=w.xyz;vK=.75+.25*fl*step(.1,a);gl_Position=projectionMatrix*viewMatrix*w;}`,
    `uniform vec3 uCam,uC;${FOG}varying vec3 vW;varying float vK;void main(){vec4 f=fogOf(vW,uCam);gl_FragColor=vec4(mix(uC*vK,f.rgb,f.a*${glow?'.3':'.6'}),1.);}`,{uC:u(new THREE.Color(col).multiplyScalar(glow||1))},{side:THREE.DoubleSide});return K.mesh(g,m,{parent});},
  // the ground and the backdrop keep their grain when the view turns
  turn(yaw){still.uWay.value.set(cos(yaw),sin(yaw),0,0);},
  dispose(){for(const o of own)o.dispose?.();own.length=0;}};
 return K;}

// ---- leaves: one small sheet drawn here in code. Four pictures: 0 a cluster, 1 hanging ivy, 2 a tuft of fern, 3 a fan of great leaves
let sheetT=null;
export function leafTexture(S=256){if(sheetT)return sheetT;const W=S*2,d=new Uint8Array(W*W*4);let seed=9;const r=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 // one pointed leaf: root at x,y (0..1 in the cell), angle, length, half width, light
 const leaf=(cell,x,y,an,len,wid,li,slit=0)=>{const ox=(cell%2)*S,oy=(cell>>1)*S,ca=cos(an),sa=sin(an),b=len+wid,x0=max(1,floor((x-b)*S)),x1=min(S-2,floor((x+b)*S)),y0=max(1,floor((y-b)*S)),y1=min(S-2,floor((y+b)*S));
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const X=i/S-x,Y=j/S-y,t=(X*ca+Y*sa)/len;if(t<0||t>1)continue;const v=-X*sa+Y*ca,w=wid*sin(PI*Math.pow(t,.72))*(1-.12*t);let a=abs(v);if(a>w)continue;if(slit&&a>w*.3&&sin((t*1.1-a/wid*.35)*slit)>.72)continue;const rib=a<wid*.09?.2:0,ve=abs(sin((t-a/wid*.4)*22))<.16?.05:0;const L=li*(.72+.28*t+(v>0?.14:-.05))+rib*li+ve;const k=((oy+j)*W+ox+i)*4;d[k]=min(255,L*255);d[k+1]=min(255,(.3+.7*t)*255);d[k+2]=0;d[k+3]=255;}};
 const n0=S>200?74:44;for(let i=0;i<n0;i++){const e=i/n0,q=.36*(1-e*.75)*Math.sqrt(r()+.15),a=r()*TAU;leaf(0,.5+cos(a)*q,.5+sin(a)*q,a+(r()-.5)*1.3,.15+.05*r(),.042+.014*r(),.38+.5*e+.12*r());}
 for(let k=0;k<6;k++){const x=.1+k*.16+(r()-.5)*.05,L=.45+.5*((k*.618+.3)%1);for(let i=0;i<120;i++){const t=i/120;leaf(1,x+.02*sin(t*9+k),1-t*L,-PI/2,.03,.006,.35);}const m=Math.round(L*(S>200?20:12));for(let i=0;i<m;i++){const t=(i+.5)/m;leaf(1,x+.02*sin(t*9+k),.985-t*L,-PI/2+(i%2?1:-1)*(.9+r()*.5),.1*(1.1-.5*t),.03*(1.1-.4*t),.5+.5*r());}}
 for(let k=0;k<9;k++){const u=k/8*2-1,a0=PI/2-u*1.25,L=.74-.22*abs(u)+.1*r();let x=.5+u*.03,y=.02,a=a0;const N=S>200?17:11;for(let i=0;i<N;i++){const t=i/N,st=L/N;for(let e=0;e<4;e++)leaf(2,x+cos(a)*st*e/4,y+sin(a)*st*e/4,a,.03,.006,.4);const li=.45+.35*t+.2*r()*(1-abs(u)*.4);for(const s of[-1,1])leaf(2,x,y,a+s*(1.0-.35*t),.17*sin(PI*min(1,t*.85+.16))+.02,.021,li);x+=cos(a)*st;y+=sin(a)*st;a-=u*.075*(1+t);}}
 for(const k of[-3,3,-2,2,-1,1,0]){const a=PI/2-k*.4,l=.62+.2*(1-abs(k)/3);leaf(3,.5+k*.012,.03,a,l*.9,.105,.55+.12*(3-abs(k))+.1*r(),24);}
 sheetT=new THREE.DataTexture(d,W,W,THREE.RGBAFormat);
 // colour bleeds a little past the edge so that small copies do not darken
 for(let p=0;p<3;p++)for(let y=1;y<W-1;y++)for(let x=1;x<W-1;x++){const k=(y*W+x)*4;if(d[k+3]||d[k])continue;let n=0,a=0,b=0;for(const o of[-4,4,-W*4,W*4])if(d[k+o]){n++;a+=d[k+o];b+=d[k+o+1];}if(n){d[k]=a/n;d[k+1]=b/n;}}
 sheetT.magFilter=THREE.LinearFilter;sheetT.minFilter=THREE.LinearMipmapLinearFilter;sheetT.generateMipmaps=true;sheetT.anisotropy=4;sheetT.needsUpdate=true;return sheetT;}
// one leaf picture as a card: foot in the middle at 0, growing along +y, bent back over its length
export function leafCard(G,cell,w,h,{seg=1,bend=0,c0=[1,1,1],c1=c0,n=[0,.4,1],s0=0,s1=0,mid=false}={}){const u0=(cell%2)*.5+.004,v0=(cell>>1)*.5+.004,R=[];for(let i=0;i<=seg;i++){const t=i/seg,y=(mid?t-.5:t)*h*(1-.15*bend*t),z=-bend*t*t*h;R.push([0,1].map(e=>G.v((e-.5)*w,y,z,n[0],n[1],n[2],mix(c0,c1,t),u0+e*.492,v0+t*.492,s0+(s1-s0)*t)));}for(let i=0;i<seg;i++)G.q(R[i][0],R[i][1],R[i+1][1],R[i+1][0]);return G;}
// a tree crown or a bush: clusters over a few dark hearts. About 1 across
export function crownGeo(G,n=60,{flat=.72,seed=3,size=.62}={}){const lobes=[[0,.1,0,.6],[-.62,-.08,.12,.46],[.6,-.04,.05,.48],[.1,.02,-.6,.45],[-.05,-.1,.58,.46],[.16,.44,-.05,.4]],tot=lobes.reduce((s,l)=>s+l[3]*l[3],0);let sd=seed;const r=()=>{sd=(sd*9301+49297)%233280;return sd/233280;};const s0=G.s.length;
 for(const[x,y,z,R]of lobes)G.in(M(x,y*flat,z),g=>g.lump({r:[R*.72,R*.6,R*.72],d:0,amp:.1,seed:x*9,c:k=>mul([.5,.56,.5],.35+.5*k)}));for(let i=s0;i<G.s.length;i++){G.u[i*2]=.25;G.u[i*2+1]=.25;}
 for(const[lx,ly,lz,R]of lobes){const m=Math.round(n*R*R/tot);for(let i=0;i<m;i++){const y=1-1.8*(i+.5)/m,a=i*2.39996+lx*7+seed,q=Math.sqrt(max(0,1-y*y)),dx=cos(a)*q,dz=sin(a)*q,X=lx+dx*R*.82,Y=(ly+y*R*.82)*flat,Z=lz+dz*R*.82,l=Math.hypot(X,Y*1.6+.25,Z)||1,e=sat(.52+Y*.75+y*.22);const nn=[X/l*.6+dx*.4,(Y*1.6+.25)/l*.6+y*.4+.12,Z/l*.6+dz*.4];
  G.in(M(X,Y,Z,-Math.asin(y)*.75+(r()-.5)*.5,Math.atan2(dx,dz)+(r()-.5)*.6,0),g=>{const m0=g.m;leafCard(g,0,size*(.85+.4*r()),size*(.85+.4*r()),{mid:true,c0:mul([.62,.72,.66],.5+.6*e),c1:mix([.7,.8,.7],[1.25,1.2,.8],e),s0:.1,s1:.18});void m0;const N=g.s.length;for(let v=N-4;v<N;v++){G.n[v*3]=nn[0];G.n[v*3+1]=nn[1];G.n[v*3+2]=nn[2];}});}}return G;}
export const LEAFV=`attribute vec3 color;attribute float aS;varying vec2 vU;varying vec3 vL;varying vec4 vF;uniform float uT,uWind;uniform vec3 uCam,uKey,uRim,uKeyC,uRimC,uSkyL,uGnd;${BEND}${FOG}void main(){vU=uv;vec3 vC;${INST}vec4 w=m4*vec4(position,1.);float ph=m4[3].x*.7+m4[3].z*.41+m4[3].y*.3;float g=sin(uT*.9+ph)+.5*sin(uT*2.1+ph*1.7+position.y*.6),f=sin(uT*3.1+ph*2.+position.x*2.3+position.y*1.7);w.xyz+=aS*uWind*min(1.,dot(m4[1].xyz,m4[1].xyz)*1e4)*vec3(g*.16+f*.05,f*.06,cos(uT*1.3+ph)*.08);${bendAt()}
#ifdef SHIFT
 {float D=distance(w.xyz,uWc);w.y+=wavB(D)*(.12+.02*min(D,90.))*smoothstep(1.5,6.,D);gK=wavK(D);lightOf(gK);}
#endif
 vec3 n=normalize(mat3(m4)*normal+vec3(0.,1e-6,0.)),V=normalize(uCam-w.xyz);float k=clamp(dot(n,uKey)*.62+.38,0.,1.);k*=k;float th=pow(clamp(dot(-V,uSunD),0.,1.),6.);vL=vC*color*(mix(uGnd,uSkyL,n.y*.5+.5)+uKeyC*k*.95+uRimC*vec3(1.1,1.15,.55)*(th*.85+.12)*clamp(.8-dot(n,uKey)*.6,0.,1.));vF=fogOf(w.xyz,uCam);gl_Position=projectionMatrix*viewMatrix*w;}`;
export const LEAFF=`uniform sampler2D uLeaf;varying vec2 vU;varying vec3 vL;varying vec4 vF;uniform float uFk;void main(){vec4 t=texture2D(uLeaf,vU);if(t.a<.42)discard;float l=t.r;vec3 c=vL*mix(vec3(.12,.2,.24),vec3(1.25,1.2,.95),l*l*.55+l*.45);
#ifdef SHIFT
 // then the trees are in bloom, and small lights hang in them
 {vec2 q=vU*vec2(5.,5.)+vF.a,i=floor(q);float h=fract(sin(dot(i,vec2(12.9,78.2)))*437.5);float y=dot(vL,vec3(.3,.56,.14));c=mix(c,uT6*(y*1.5+.06)*(.45+.8*l),gK*step(.52,h));vec2 f=fract(vU*4.+.5)-.5;c+=uT5*gK*uTs.w*exp(-dot(f,f)*150.)*step(.6,fract(h*7.))*1.4;}
#endif
gl_FragColor=vec4(mix(c,vF.rgb,vF.a*uFk),1.);}`;

// ---- the plan: what may stand where
// ok(x,s,rad): is there room beside this section, clear of the ways that come before and after?
export function room(S,run){const L=run.P.list,i=L.indexOf(S),p=L[i-1],back=p&&p.turn?Math.sign(p.turn===2?(p.took||1):p.turn):0;return(x,s,rad=0)=>{const e=5.2+rad;if(abs(x)<e&&s>-3&&s<S.len+3)return false;
  if(S.turn&&s+rad>S.len-HALF-1.6&&s-rad<S.len+HALF+1.6&&(S.turn===2||x*S.turn+rad>-HALF-1))return false; // the way after the corner
  if(back&&s-rad<HALF+1.6&&s+rad>-HALF-1.6&&x*back+rad>-HALF-1)return false;return true;};}
// every two metres of edge, round the corners too: f(x,s,ry,side,end)
export function edges(S,run,K,f){const[a]=K.span(S,run),L=S.len;for(const e of[-1,1]){const stop=S.turn===2||S.turn===e?L-HALF:S.turn?L+HALF:L;for(let s=a+1;s<stop-.4;s+=CELL)if(!K.gap(S,s,e<0?0:2))f(e*(HALF+.1),s,0,e,false);}
 if(S.turn)for(const x of[-2.85,-.95,.95,2.85])f(x,L+HALF+.1,PI/2,x<0?-1:1,true);}
// long pieces under the way; none where the way is broken
export function spans(S,run,K,step,f){const[a,b]=K.span(S,run);for(let s=a+step/2;s<b;s+=step){let hole=false;for(let d=-step/2;d<=step/2;d+=1)for(let l=0;l<3;l++)if(K.gap(S,s+d,l))hole=true;f(s,hole);}}
