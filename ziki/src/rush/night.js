// The night of the shadow chase: light that travels with those who still have colour, the floor of the garden, and the shadows themselves.
// Everything here is only picture. view.js calls it; the rules know nothing of it.
import * as THREE from 'three';
import {U} from '../gfx/shade.js';
import {Geo,C,M,mix,mul,sat,noise} from '../gfx/geo.js';
import {shader,NOISE} from '../wild/paint.js';
import {rng,clamp,damp} from '../core/util.js';
import {R0} from './arena.js';
const {sin,cos,PI,hypot,abs,max,min}=Math,TAU=PI*2;
// ---- light that moves: up to n round lights fall on whatever is painted with a material that went through lit()
export function createLights(low){const n=low?6:12,P=Array.from({length:n},()=>new THREE.Vector4(0,-99,0,1)),K=Array.from({length:n},()=>new THREE.Vector3());let i=0;const v=new THREE.Vector3();
 const code=`{vec3 L=vec3(0.),nn=normalize(vN);for(int i=0;i<${n};i++){vec3 d=uLp[i].xyz-vW;float r=uLp[i].w,q=dot(d,d)/(r*r);if(q<1.){float f=1.-q;L+=uLc[i]*f*f*(.4+.6*max(dot(nn,normalize(d)),0.));}}if(vE<.5)c+=vC*L;}/* what stands between the eye and Ziki lets Ziki through */{vec3 zp=uLp[0].xyz-vec3(0.,1.2,0.);vec3 rd=normalize(vW-uCam),zd=zp-uCam;float al_=dot(zd,rd);if(distance(vW,uCam)<al_-1.1&&vW.y>.45){float pd=length(zd-rd*al_);/* a clean round window with a thin bright rim, never a grain over Ziki */if(pd<1.35)discard;c=mix(c,uLc[0]*.9,smoothstep(1.52,1.36,pd)*.6);}}`;
 return{lit(m){m.uniforms.uLp={value:P};m.uniforms.uLc={value:K};m.fragmentShader=`uniform highp vec4 uLp[${n}];uniform vec3 uLc[${n}];\n`+m.fragmentShader.replace('c*=uTint;','c*=uTint;'+code);return m;},
  begin(){i=0;},put(root,x,y,z,r,c,k){if(i>=n||k<.02)return;v.set(x,y,z).applyMatrix4(root.matrixWorld);P[i].set(v.x,v.y,v.z,r);K[i++].set(c.r*k,c.g*k,c.b*k);},end(){for(;i<n;i++){P[i].set(0,-99,0,1);K[i].set(0,0,0);}}};}
// ---- the floor: rings of stone round a star, four broad ways to the walls, a walk that goes round, and lawns between them
export function floor(B,G,L,p,{low,r,lamps,solids=[]}){const close=(x,z)=>{let d=9;for(const s of solids){const a=s.hw??s.r,b=s.hd??s.r;d=min(d,hypot(max(0,abs(x-s.x)-a),max(0,abs(z-s.z)-b)));}return d;};const top=C(p.top),side=C(p.side),deep=C(p.deep),trim=C(p.trim),glow=C(p.glow),leaf=C(p.leaf),leaf2=C(p.leaf2);
 const stone=(k,b=.2)=>mul(mix(top,side,b),k),E=R0+1;
 // a curved plate with a worn edge
 const arc=(r0,r1,a0,a1,c)=>{const g=.045,m=max(1,Math.ceil((a1-a0)*r1/1.1)),e=g/max(r0,.5);a0+=e;a1-=e;const row=(R,y,k,n)=>{const l=[];for(let i=0;i<=m;i++){const a=a0+(a1-a0)*i/m;l.push(B.v(cos(a)*R,y,sin(a)*R,cos(a)*n,1,sin(a)*n,mul(c,k),R*.3,a*2));}return l;};const f=[row(r0+g,-.1,.35,-1),row(r0+g+.05,0,1.12,-.5),row(r1-g-.05,0,1,.5),row(r1-g,-.1,.35,1)];for(let j=0;j<3;j++)for(let i=0;i<m;i++)B.q(f[j][i],f[j][i+1],f[j+1][i+1],f[j+1][i]);};
 const quad=(x0,z0,x1,z1,c)=>{const g=.05,f=[[g,-.1,.35],[g+.06,0,1.06]],o=f.map(([e,y,k])=>[[x0+e,z0+e],[x1-e,z0+e],[x1-e,z1-e],[x0+e,z1-e]].map(([x,z])=>B.v(x,y,z,sign(x-(x0+x1)/2)*.3*(y?1:0),1,sign(z-(z0+z1)/2)*.3*(y?1:0),mul(c,k),x*.3,z*.3)));B.q(o[1][0],o[1][3],o[1][2],o[1][1]);for(let i=0;i<4;i++){const j=(i+1)%4;B.q(o[0][i],o[1][i],o[1][j],o[0][j]);}},sign=Math.sign;
 const HALFW=2.7,IN=10.2,W0=16.6,W1=19.4;
 // rings: from the middle out the plates grow, every second ring in the second stone
 let R=1.1,j=0;while(R<IN-.2){const w=j===0?1.5:1.5+.12*j,n=[8,12,16,20,24,28][j],o=j%2*.5;for(let i=0;i<n;i++)arc(R,min(R+w,IN),(i+o)/n*TAU,(i+1+o)/n*TAU,stone((j%2?.62:.9)*(.88+.24*r()),j%2?.55:.1));R+=w;j++;}
 for(let i=0;i<40;i++)arc(IN,IN+.5,i/40*TAU,(i+1)/40*TAU,mul(mix(trim,side,.35),.8));
 for(let i=0;i<8;i++)arc(0,1.1,i/8*TAU,(i+1)/8*TAU,mul(mix(glow,side,.4),.9));
 // the four ways
 for(let d=0;d<4;d++){const f=(s,x)=>d===0?[s,x]:d===1?[-s,x]:d===2?[x,s]:[x,-s];for(let s=IN+.25;s<E;s+=1.8){const e=min(s+1.8,E),o=(Math.round(s/1.8)%2)*.9;const cuts=[-HALFW,-HALFW+1.35+o*.5,.45-o*.8+.3,HALFW];for(let i=0;i<3;i++){const a=f(s,cuts[i]),b=f(e,cuts[i+1]);quad(min(a[0],b[0]),min(a[1],b[1]),max(a[0],b[0]),max(a[1],b[1]),stone(.62+.3*r(),.2+.2*(i===1)));}}
  // lines of light along the ways
  for(const s of[-1,1]){const a=f(IN+.6,s*(HALFW+.06)),b=f(E,s*(HALFW+.18));const x0=min(a[0],b[0]),x1=max(a[0],b[0]),z0=min(a[1],b[1]),z1=max(a[1],b[1]);const q=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]].map(([x,z])=>G.v(x,.02,z,0,1,0,mul(glow,.85),2.5,.5));G.q(...q);}}
 // the walk that goes round, only over the lawns
 for(let i=0;i<72;i++){const a=(i+.5)/72*TAU,x=cos(a)*(W0+W1)/2,z=sin(a)*(W0+W1)/2;if(min(abs(x),abs(z))<HALFW+.75)continue;for(const[q,w]of[[W0,W0+1.4],[W0+1.4,W1]])arc(q,w,i/72*TAU,(i+1)/72*TAU,stone(.55+.28*r(),.5));}
 for(const l of lamps)for(const[a,b,n,k]of[[.5,1.5,7,.95],[1.5,2.5,12,.7]])for(let i=0;i<n;i++){const o=B.m;B.m=M(l.x,.004,l.z);arc(a,b,i/n*TAU,(i+1)/n*TAU,stone(k*(.85+.3*r()),.2));B.m=o;}
 // the star, laid in light
 for(let i=0;i<8;i++){const a=i/8*TAU+PI/8,q=i%2?3.4:6.3,v=(x,y,k)=>G.v(x,.022,y,0,1,0,mul(i%2?trim:glow,k),2.5,.5),c=cos(a),s=sin(a);G.q(v(c*1.3,s*1.3,1),v(c*q*.4-s*.34,s*q*.4+c*.34,.8),v(c*q,s*q,.35),v(c*q*.4+s*.34,s*q*.4-c*.34,.55));}
 for(let i=0;i<64;i++){if(i%4===3)continue;const a=i/64*TAU,b=(i+.86)/64*TAU,v=(t,e)=>G.v(cos(t)*(IN-.34+e),.022,sin(t)*(IN-.34+e),0,1,0,mul(trim,.95),2.5,.5);G.q(v(a,0),v(b,0),v(b,.13),v(a,.13));}
 // lawns: a soft carpet a hand below the stones, and tufts that stand up from it
 const paved=(x,z)=>{const q=hypot(x,z);return q<IN+.5||abs(x)<HALFW+.2||abs(z)<HALFW+.2||q>W0&&q<W1||lamps.some(l=>hypot(x-l.x,z-l.z)<2.5);};
 const N=low?34:76,s=2*E/N,id=[];for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=i*s-E,z=j*s-E,n=noise(x*.23+9,0,z*.23),m=noise(x*.9,3,z*.9);id.push(B.v(x,-.05,z,(m-.5)*.16,1,(n-.5)*.16,mul(mix(mix(leaf,leaf2,sat(n*1.1-.2)*.6),[.10,.20,.52],.58),(.36+.40*m)*(.42+.58*min(1,close(x,z)/1.5)))/* cool and dark, so that Ziki leads in any colour */,x*.2,z*.2));}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;B.q(id[a],id[a+N+1],id[a+N+2],id[a+1]);}
 for(let i=0,n=low?380:1250;i<n;i++){const x=(r()*2-1)*(R0+.3),z=(r()*2-1)*(R0+.3);if(paved(x,z)&&r()>.0)continue;const k=noise(x*.23+9,0,z*.23),h=.28+.34*r(),f=r()<.05;for(let q=0;q<4;q++){const a=r()*TAU;L.in(M(x+cos(a)*.13,-.05,z+sin(a)*.13,0,-a,.3+r()*.45),g=>g.leaf({len:h*(1+.4*r()),wid:.075,seg:2,c0:mul(mix(leaf,[.10,.2,.5],.5),.4+.2*k),c1:mul(mix(leaf2,[.3,.45,.8],.4),.6+.3*k),bend:.5}));}if(f)L.in(M(x,h*.9,z),g=>g.lump({r:[.1,.1,.1],d:1,c:()=>mul(C(r()<.6?p.bud:p.glow),1.25)}));}}
// ---- a shadow: a cloak of night with horns, long arms and eyes that burn. It turns, leans, stretches and trails
let made=null;
function body(){if(made)return made;const P=[],N=[],K=[],I=[];const v=(x,y,z,nx,ny,nz,a,b,c)=>{P.push(x,y,z);N.push(nx,ny,nz);K.push(a,b,c);return P.length/3-1;};
 // the cloak. K: part, side, how far along
 const prof=[[.98,0],[1.02,.22],[.92,.55],[.86,.95],[.98,1.35],[1.1,1.72],[1.05,2.1],[.86,2.42],[.52,2.66],[0,2.74]],A=30,S=[];const cr=new THREE.CatmullRomCurve3(prof.map(q=>new THREE.Vector3(q[0],q[1],0)),false,'centripetal');const rows=26;
 for(let i=0;i<=rows;i++){const q=cr.getPoint(i/rows),t=cr.getTangent(i/rows),row=[];for(let j=0;j<=A;j++){const a=j/A*TAU;row.push(v(cos(a)*q.x*1.04,q.y,sin(a)*q.x*.86,cos(a)*t.y,-t.x,sin(a)*t.y,0,0,q.y/2.74));}S.push(row);}
 for(let i=0;i<rows;i++)for(let j=0;j<A;j++)I.push(S[i][j],S[i+1][j],S[i+1][j+1],S[i][j],S[i+1][j+1],S[i][j+1]);
 const tube=(pts,rad,part,side)=>{const c=new THREE.CatmullRomCurve3(pts.map(q=>new THREE.Vector3(...q))),n=12,m=9,fr=c.computeFrenetFrames(n),l=[];for(let i=0;i<=n;i++){const q=c.getPoint(i/n),R=rad(i/n),w=[];for(let j=0;j<=m;j++){const a=j/m*TAU,d=fr.normals[i].clone().multiplyScalar(cos(a)).addScaledVector(fr.binormals[i],sin(a));w.push(v(q.x+d.x*R,q.y+d.y*R,q.z+d.z*R,d.x,d.y,d.z,part,side,i/n));}l.push(w);}for(let i=0;i<n;i++)for(let j=0;j<m;j++)I.push(l[i][j],l[i+1][j],l[i+1][j+1],l[i][j],l[i+1][j+1],l[i][j+1]);};
 for(const e of[-1,1]){tube([[e*.5,2.3,0],[e*.85,2.85,-.05],[e*1.25,3.2,.1],[e*1.2,3.65,.35]],k=>.24*(1-k)+.015,1,e);
  // an arm, and three claws at its end
  tube([[e*.85,1.75,.1],[e*1.35,1.4,.35],[e*1.5,1.05,.85],[e*1.3,1.0,1.3]],k=>.26*(1-k*.35),2,e);for(const f of[-1,0,1])tube([[e*1.32+f*.13,1.0,1.25],[e*1.28+f*.24,1.02,1.52],[e*1.2+f*.26,.86,1.78]],k=>.1*(1-k)+.008,3,e);
  // an eye
  const c=[e*.42,2.05,.70],R=.31,l=[];for(let i=0;i<=10;i++){const b=-PI/2+i/10*PI,w=[];for(let j=0;j<=14;j++){const a=j/14*TAU,n=[cos(b)*cos(a),sin(b),cos(b)*sin(a)];w.push(v(c[0]+n[0]*R,c[1]+n[1]*R*1.12,c[2]+n[2]*R,...n,4,e,0));}l.push(w);}for(let i=0;i<10;i++)for(let j=0;j<14;j++)I.push(l[i][j],l[i+1][j],l[i+1][j+1],l[i][j],l[i+1][j+1],l[i][j+1]);}
 made=new THREE.BufferGeometry();made.setAttribute('position',new THREE.Float32BufferAttribute(P,3));made.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));made.setAttribute('part',new THREE.Float32BufferAttribute(K,3));made.setIndex(I);return made;}
const VS=NOISE+`attribute vec3 part;uniform float t,st,seed,run,up;uniform vec3 kd;varying vec3 o,n,w,q;varying float hem;void main(){vec3 p=position,m=normal;float y=p.y;q=part;o=p;
 float h=clamp(y/2.74,0.,1.),low=(1.-h)*(1.-h);
 if(part.x<.5){float a=atan(p.z,p.x);float f=fb(vec2(a*2.2+seed,y*1.3-t*1.7));p+=m*(f-.45)*(.34+.25*low);p.y+=low*low*.55*abs(sin(a*4.+seed+t*1.3));p.xz*=1.+.16*low*sin(a*7.+t*4.+seed);}
 if(part.x>.5&&part.x<1.5){p.y+=.35*st*part.z+kd.x*part.z;p.x+=part.y*kd.y*part.z*(1.3-part.z*.3);p.z+=kd.z*part.z*part.z;p.x+=part.y*.12*sin(t*3.+seed)*part.z;}
 // the arms: they swing on the run and rise wide open before a leap
 if(part.x>1.5&&part.x<3.5){float k=part.x>2.5?1.:part.z;float sw=sin(t*7.+part.y*1.6+seed)*run;p.y+=k*(.22*sw+1.75*st)+.1*k*sin(t*2.+part.y);p.x+=part.y*k*(.35+.0*st)*st;p.z+=k*(.25*sw+.15*st);}
 p.y*=1.+.14*st+.03*sin(t*4.+seed);
 // it leans into the run and its hem stays behind
 p.z+=run*(h*h*.55-low*1.25);p.x+=low*.25*sin(t*5.+seed)*run;p.y=mix(-.35,p.y,up);hem=low;
 vec4 W=modelMatrix*vec4(p,1.);w=W.xyz;n=normalize(mat3(modelMatrix)*m);gl_Position=projectionMatrix*viewMatrix*W;}`;
const FS=`uniform vec3 rim,cam,gaze,lamp;uniform float st,open,k,seed,fr;varying vec3 o,n,w,q;varying float hem;
void main(){float wd=9.;if(k<.99&&fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))>k)discard;{vec3 zp=lamp-vec3(0.,.6,0.);vec3 rd=normalize(w-cam),zd=zp-cam;float al_=dot(zd,rd);if(distance(w,cam)<al_-1.1){float pd=length(zd-rd*al_);wd=pd;if(pd<(q.x>3.5?.85:1.3))discard;}}vec3 V=normalize(cam-w),N=normalize(n);float f=1.-abs(dot(N,V));
 vec3 hot=mix(rim,vec3(2.1,.55,.16),st*.75);float nz=fb(vec2(o.x*1.1+seed,o.y*1.1-t*.55)+o.z*.7),n2=fb(vec2(o.x*2.6-seed,o.y*2.2-t*1.1)+o.z);
 vec3 c=mix(vec3(.018,.014,.045),vec3(.075,.05,.15),smoothstep(.35,.75,nz)*(.4+.6*N.y*.5+.3));
 // veins of light deep in the cloak
 c+=hot*(.16+.5*st)*smoothstep(.075,.0,abs(n2-.5))*smoothstep(.0,.5,1.-f)*(q.x<.5?1.:.3);
 {float lo=mix(1.,.42,smoothstep(1.3,.3,o.y)*step(q.x,.5));c+=hot*(pow(f,3.2)*.95+pow(f,8.)*1.1)*lo;c+=hot*hem*hem*.10;}
 // the light of those it hunts falls on it
 {vec3 d=lamp-w;float l=length(d);c+=vec3(1.,.8,.5)*.20*max(dot(N,d/l),0.)*smoothstep(7.,1.5,l);}
 if(q.x>.5&&q.x<1.5)c=mix(c,hot*1.1,smoothstep(.35,1.,q.z)*.75);if(q.x>2.5&&q.x<3.5)c=mix(c,mix(vec3(.9,.9,1.),hot*1.4,.55),smoothstep(.1,.9,q.z)*.8);
 vec3 ec=mix(vec3(.96,.98,1.),vec3(1.,.72,.2),st);
 if(q.x<.5&&o.z>0.){// the glow of the eyes on the face, and a mouth that tears open
  float e=length(vec2(abs(o.x)-.42,(o.y-2.05)*.95));c+=ec*open*.32*exp(-max(e-.3,0.)*4.5);
  vec2 m=vec2(o.x,o.y-1.36-.10*o.x*o.x);float W=.42+.16*st,H=.07+.27*st,a=abs(m.x)/W;float tooth=.32*abs(fract(m.x*4.2)-.5)*2.;float y=abs(m.y)/(H*sqrt(max(1.-a*a,.001)));float in_=step(a,1.)*smoothstep(1.02,.94,y+tooth);c=mix(c,vec3(1.5,.5,.12)*(.8+.5*st),in_*open);}
 if(q.x>3.5){vec3 g=normalize(gaze+vec3(-q.y*.10,0.,0.));float d=dot(N0,g);float lid=mix(-1.1,.62,open),br=lid+q.y*N0.x*(.35+.45*st);
  c=ec*(.95+.35*max(N0.y,0.));c=mix(c,rim*.8+vec3(.1),smoothstep(.86,.90,d)*(1.-smoothstep(.93,.95,d)));c=mix(c,vec3(.02,.01,.05),smoothstep(.90,.925,d));c=mix(c,vec3(1.),smoothstep(.975,.985,dot(N0,normalize(g+vec3(.22,.25,0.)))));
  if(N0.y>br)c=mix(vec3(.05,.035,.12),hot,.18)+hot*.55*smoothstep(.14,.0,N0.y-br);}
 if(fr>.01&&q.x<3.5){/* stone, with the cold light deep in its cracks */float g=fb(o.xy*3.1+seed)*.5+fb(vec2(o.z*5.,o.y*4.)+seed)*.5;vec3 s=vec3(.40,.47,.60)*(.28+.62*clamp(N.y*.55+.5,0.,1.)+.35*pow(f,2.))*(.62+.7*g);{vec3 d=lamp-w;float l=length(d);s+=vec3(1.,.8,.5)*.35*max(dot(N,d/l),0.)*smoothstep(11.,2.,l);}s+=rim*1.1*smoothstep(.028,.0,abs(n2-.5));c=mix(c,s,fr);}
 if(q.x<3.5)c+=hot*.8*smoothstep(1.5,1.32,wd);
 gl_FragColor=vec4(c,1.);}`;
// each kind has a shape and a light of its own: s wide, high, deep; kd how the horns grow (up, out, back)
export const LOOK={shade:{s:[.92,.92,.92]},statue:{s:[.86,1.10,.86],rim:[.5,.95,1.6],kd:[-.25,.75,.1]},hopper:{s:[1.12,.74,1.05],rim:[.45,1.65,.35],kd:[2.1,-.35,-.9]},giant:{s:[1.62,1.55,1.62],rim:[1.7,.42,.16],kd:[.5,.6,.2]},thief:{s:[.60,.56,.60],rim:[1.7,1.25,.25],kd:[.9,.9,-.5]},echo:{s:[.01,.01,.01],rim:[.3,1.3,1.6]}};
export function createShadow(h,i,rim){rim=LOOK[h.kind]?.rim||rim;const un={rim:{value:new THREE.Vector3(...rim)},cam:U.uCam,gaze:{value:new THREE.Vector3(0,0,1)},lamp:{value:new THREE.Vector3()},st:{value:0},open:{value:0},k:{value:1},seed:{value:i*7.3},run:{value:0},up:{value:0},fr:{value:0},kd:{value:new THREE.Vector3(...(LOOK[h.kind]?.kd||[0,0,0]))}};
 const m=shader(FS.replace('void main(){','varying vec3 e0;\n#define N0 normalize(e0)\nvoid main(){'),un,{vs:VS.replace('varying float hem;','varying float hem;varying vec3 e0;').replace('q=part;','q=part;e0=normal;'),m:{transparent:false,depthWrite:true,side:THREE.DoubleSide}});
 const o=new THREE.Mesh(body(),m);o.layers.set(1);o.frustumCulled=false;return{o,m,un,yaw:0,y:0};}
// the black trail it leaves: ink that shrinks away
export function createInk(count){const n=count*9,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,-1,-1,0,1,1,0,1,1,0,-1]),3));g.setIndex([0,1,2,0,2,3]);const a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('a',a);g.instanceCount=n;
 const m=shader(`uniform vec3 rim;varying vec3 q;void main(){vec2 p=u;float r=length(p)+(fb(p*2.+q.xy*3.)-.5)*.7;float e=smoothstep(.86,.70,r)*q.z;if(e<.01)discard;vec3 c=mix(vec3(.02,.015,.05),rim*.8,smoothstep(.45,.8,r)*.5);gl_FragColor=vec4(c,e*.8);}`,{rim:{value:new THREE.Vector3(1,1,1)}},{vs:`attribute vec4 a;varying vec2 u;varying vec3 wp,q;void main(){u=position.xz;q=vec3(a.x,a.y,a.w);vec4 w=modelMatrix*vec4(a.x+position.x*a.z,.03,a.y+position.z*a.z,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;if(a.w<.01)gl_Position=vec4(2.,2.,2.,1.);}`});
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=4;o.layers.set(1);const D=Array.from({length:n},()=>({x:0,z:0,s:0,t:9}));const at=Array(count).fill(0),last=Array.from({length:count},()=>[0,0]);
 return{o,m,step(dt,i,x,z,big,on){const l=last[i];if(on&&hypot(l[0]-x,l[1]-z)>.75){l[0]=x;l[1]=z;const d=D[i*9+at[i]++%9];d.x=x;d.z=z;d.s=big?2.2:1.35;d.t=0;}},end(dt){for(let i=0;i<n;i++){const d=D[i];d.t+=dt;const k=clamp(1-d.t/1.5);a.setXYZW(i,d.x,d.z,d.s*(.45+.55*k),k);}a.needsUpdate=true;}};}
