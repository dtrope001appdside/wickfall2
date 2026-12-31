// The body of the guardian in the game: the sculpted half from form.js is mirrored, dressed for both times (shards, spines and chains now; a mane of light,
// a great cloth and bells then), hung on its bones, and painted by one material that knows stone, bronze, horn, hair, cloth and eyes.
import * as THREE from 'three';
import {mat} from '../../gfx/shade.js';
import {FORM} from './form.js';
import {J,NB,B,HEAD,JAW,NECK,CHEST,HIPS,TAIL,CHAIN,LID,LOW,HEART} from './bones.js';
const {sin,cos,PI,max,min,abs,sqrt,hypot,floor,sign}=Math,TAU=PI*2,V3=THREE.Vector3;
// what a corner is made of
export const STONE=0,METAL=1,HORN=2,SOFT=3,EYE=4,MANE=5,CLOTH=6,IRON=7,GEM=8,SHARD=9,LIDS=10;
// a point of the head as it was sculpted, before the head was enlarged
export const atHead=p=>p.map((x,i)=>J.HC[i]+(x-J.HC[i])*J.HS);
const MIRROR=(()=>{const m=Array.from({length:NB},(_,i)=>i);for(let i=0;i<4;i++){m[B.AR+i]=B.AL+i;m[B.AL+i]=B.AR+i;}for(let i=0;i<3;i++){m[B.LR+i]=B.LL+i;m[B.LL+i]=B.LR+i;}for(const k of[B.EAR,B.BROW,B.LID,B.LOW,B.CHAIN]){m[k]=k+1;m[k+1]=k;}return m;})();
let form=null;
function read(){if(form)return form;const s=atob(FORM),n=s.length,b=new Uint8Array(n);for(let i=0;i<n;i++)b[i]=s.charCodeAt(i);let o=0;const u16=()=>{const v=b[o]|b[o+1]<<8;o+=2;return v;},R=[],k=u16();for(let q=0;q<k;q++){const m=u16(),N=u16(),c=[],t=[];for(let i=0;i<3;i++){c.push(u16());t.push(u16());}const v=[];for(let i=0;i<N;i++){const p=[u16()/65535*8-.5,u16()/65535*8-1,u16()/65535*12-5];if(abs(p[0])<2e-4)p[0]=0;const nn=[b[o]/127.5-1,b[o+1]/127.5-1,b[o+2]/127.5-1];o+=3;const ao=b[o++]/255,w=[b[o],b[o+1],b[o+2]];o+=3;const a=b[o++]/255,c2=b[o++]/255,cv=b[o++]/127.5-1;v.push({p,n:nn,ao,b:w,w:[a,c2,max(0,1-a-c2)],cv});}
  const L=t.map(z=>{const l=new Uint16Array(z*3);for(let i=0;i<z*3;i++)l[i]=u16();return l;});R.push({m,v,c,L});}return form=R;}
// ---- a net that is put together by hand. Every corner: place, normal, shade, edge, a number of its own, three bones, stuff, time (0 both, 1 now, 2 then), how far along, seed
class Net{constructor(){this.p=[];this.n=[];this.c=[];this.b=[];this.w=[];this.m=[];this.u=[];this.i=[];this.k=STONE;this.ph=0;this.bone=[HEAD,HEAD,HEAD];this.ws=[1,0,0];this.seed=0;}
 v(p,n,{ao=1,cv=0,x=0,t=0,y=0}={}){const l=hypot(...n)||1;this.p.push(...p);this.n.push(n[0]/l,n[1]/l,n[2]/l);this.c.push(ao,cv,x);this.b.push(...this.bone);this.w.push(...this.ws);this.m.push(this.k,this.ph,t,this.seed);this.u.push(x,y);return this.p.length/3-1;}
 on(b,w=[1,0,0]){this.bone=typeof b==='number'?[b,b,b]:b;this.ws=w;return this;}
 t(...a){this.i.push(...a);}q(a,b,c,d){this.i.push(a,b,c,a,c,d);}
 // a lofted form: rings of n corners along a line; r(t) gives the two half widths; the line turns with its own direction
 loft(P,r,n,{x=0,up=[0,1,0],ao=()=>1,cap=true,turn=0,from=0}={}){const V=P.map(p=>new V3(...p)),N=V.length,U=new V3(...up),R=[];for(let i=0;i<N;i++){const d=new V3().subVectors(V[min(N-1,i+1)],V[max(0,i-1)]).normalize(),X=new V3().crossVectors(U,d);if(X.lengthSq()<1e-4)X.set(1,0,0);X.normalize();const Y=new V3().crossVectors(d,X).normalize(),t=i/(N-1),[a,b]=r(t),l=[];if(i===N-1&&max(a,b)<.004){l.push(this.v(P[i],d.toArray(),{t:from+(1-from)*t,x,ao:ao(t)}));R.push(l);continue;}for(let k=0;k<n;k++){const g=k/n*TAU+turn,c=cos(g),s=sin(g),nn=new V3().addScaledVector(X,c/max(a,.01)).addScaledVector(Y,s/max(b,.01));l.push(this.v([P[i][0]+X.x*c*a+Y.x*s*b,P[i][1]+X.y*c*a+Y.y*s*b,P[i][2]+X.z*c*a+Y.z*s*b],[nn.x,nn.y,nn.z],{t:from+(1-from)*t,x:k/n,ao:ao(t)}));}R.push(l);}
  for(let i=0;i<N-1;i++){const A=R[i],C=R[i+1];for(let k=0;k<n;k++){const j=(k+1)%n;if(C.length===1)this.t(A[k],A[j],C[0]);else this.q(A[k],A[j],C[j],C[k]);}}if(cap&&R[0].length>2)for(let k=1;k<n-1;k++)this.t(R[0][0],R[0][k+1],R[0][k]);return this;}
 ball(c,r,f,{a0=0,a1=PI,nu=10,nv=6,rx=null}={}){const R=[];for(let j=0;j<=nv;j++){const a=a0+(a1-a0)*j/nv,l=[];for(let i=0;i<=nu;i++){const g=i/nu*TAU,d=f([sin(a)*cos(g),cos(a),sin(a)*sin(g)]);l.push(this.v([c[0]+d[0]*r,c[1]+d[1]*r,c[2]+d[2]*r],d,{t:j/nv,x:i/nu}));}R.push(l);}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)this.q(R[j][i],R[j][i+1],R[j+1][i+1],R[j+1][i]);return this;}
 ring(c,ax,R,r,n=12,m=5,sq=1){const A=new V3(...ax).normalize(),X=new V3(0,1,0).cross(A);if(X.lengthSq()<.01)X.set(1,0,0).cross(A);X.normalize();const Y=new V3().crossVectors(A,X),L=[];for(let i=0;i<n;i++){const g=i/n*TAU,d=new V3().addScaledVector(X,cos(g)).addScaledVector(Y,sin(g)*sq),dn=new V3().addScaledVector(X,cos(g)).addScaledVector(Y,sin(g)),l=[];for(let k=0;k<m;k++){const h=k/m*TAU,nn=dn.clone().multiplyScalar(cos(h)).addScaledVector(A,sin(h));l.push(this.v([c[0]+d.x*R+nn.x*r,c[1]+d.y*R+nn.y*r,c[2]+d.z*R+nn.z*r],nn.toArray(),{t:i/n,cv:.3}));}L.push(l);}for(let i=0;i<n;i++)for(let k=0;k<m;k++){const a=L[i],b=L[(i+1)%n],j=(k+1)%m;this.q(a[k],a[j],b[j],b[k]);}return this;}
 lathe(c,prof,n,{y=[0,1,0]}={}){const Y=new V3(...y).normalize(),X=new V3(0,0,1).cross(Y);if(X.lengthSq()<.01)X.set(1,0,0);X.normalize();const Z=new V3().crossVectors(X,Y),R=[];prof.forEach(([r,h],j)=>{const a=prof[max(0,j-1)],b=prof[min(prof.length-1,j+1)],nr=b[1]-a[1],nh=a[0]-b[0],l=[];for(let i=0;i<=n;i++){const g=i/n*TAU,d=new V3().addScaledVector(X,cos(g)).addScaledVector(Z,sin(g)),nn=d.clone().multiplyScalar(nr).addScaledVector(Y,nh);l.push(this.v([c[0]+d.x*r+Y.x*h,c[1]+d.y*r+Y.y*h,c[2]+d.z*r+Y.z*h],nn.toArray(),{t:j/(prof.length-1),x:i/n,cv:.1}));}R.push(l);});for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++)this.q(R[j][i],R[j+1][i],R[j+1][i+1],R[j][i+1]);return this;}
 geo(){const g=new THREE.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new THREE.BufferAttribute(new Float32Array(a),k)),N=this.p.length/3;f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('aM',this.m,4);f('aW',this.w,3);f('uv',this.u,2);g.setAttribute('aB',new THREE.BufferAttribute(new Uint8Array(this.b),3));f('aS',new Float32Array(N),1);g.setIndex(this.i);g.boundingSphere=new THREE.Sphere(new V3(),1e4);return g;}}
const cat=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
const line=(P,n)=>Array.from({length:n+1},(_,i)=>{const u=i/n*(P.length-1),j=min(P.length-2,floor(u)),a=k=>P[max(0,min(P.length-1,k))];return[0,1,2].map(q=>cat(a(j-1)[q],a(j)[q],a(j+1)[q],a(j+2)[q],u-j));});
const rnd=k=>{const s=sin(k*127.1+3.7)*43758.5453;return s-floor(s);},add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
// lod 0 high, 1 mid, 2 low. Gives three nets: what is there in both times, only now, only then
export function shape(lod){const F=read(),A=new Net(),N=new Net(),T=new Net(),low=lod===2,mid=lod===1;N.ph=1;T.ph=2;
 const HL=line(J.HORN.map(atHead),24),along=p=>{let d=1e9,k=0;HL.forEach((q,i)=>{const e=hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(e<d){d=e;k=i;}});return k/24;};
 const half=(G,q,k,ph,ex)=>{const n=q.c[lod],l=q.L[lod],id=[new Int32Array(n),new Int32Array(n)];G.k=k;for(let s=0;s<2;s++){for(let i=0;i<n;i++){const v=q.v[i];if(s&&v.p[0]===0){id[1][i]=id[0][i];continue;}const e=ex?ex(v,i):{};G.on(s?v.b.map(b=>MIRROR[b]):v.b,v.w);id[s][i]=G.v([s?-v.p[0]:v.p[0],v.p[1],v.p[2]],[s?-v.n[0]:v.n[0],v.n[1],v.n[2]],{ao:v.ao,cv:v.cv,...e,...(s&&e.mx!==undefined?{x:-e.x}:{})});}for(let i=0;i<l.length;i+=3)s?G.t(id[1][l[i]],id[1][l[i+2]],id[1][l[i+1]]):G.t(id[0][l[i]],id[0][l[i+1]],id[0][l[i+2]]);}};
 let mane,back;for(const q of F){if(q.m===11)mane=q.v;else if(q.m===12)back=q.v;else if(q.m===10)half(T,q,CLOTH,2,(v,i)=>({x:i%11/10,y:floor(i/11)/20,t:floor(i/11)/20,mx:1}));else half(A,q,q.m,0,q.m===2?v=>({t:v.p[1]>3.9||v.p[1]>3.4&&v.p[0]>.9?along(v.p):.8}):null);}
 // ---- eyes and lids
 for(const e of[-1,1]){const c=atHead(J.EYE),r=J.ER*J.HS;c[0]*=e;const s=e>0?1:0;A.seed=e;A.k=EYE;A.on(HEAD).ball(c,r,d=>[d[0],d[1],d[2]],{nu:low?10:14,nv:low?6:8});
  A.k=LIDS;A.on(LID+s).ball(c,r*1.10,d=>[d[0],d[1],d[2]],{a0:0,a1:PI*.5,nu:low?10:mid?11:14,nv:low?3:4});A.on(LOW+s).ball(c,r*1.07,d=>[d[0],-d[1],d[2]],{a0:0,a1:PI*.5,nu:low?10:mid?11:14,nv:low?3:4});}A.seed=0;
 // the ring in its nose
 A.k=METAL;A.on(HEAD).ring(atHead([0,3.33,-3.74]),[0,.35,1],.215,.050,low?10:18,low?4:6);
 // the mouth: a tongue
 A.k=SOFT;A.on(JAW).loft(line([[0,3.22,-2.6],[0,3.31,-3.0],[0,3.27,-3.36]].map(atHead),low?2:4),t=>[.21*(1-.3*t*t),.06],6);
 // the heart it gets back
 A.k=GEM;A.on(HEART);{const O=[0,2.35,-2.02],R=[],n=low?14:22;for(let i=0;i<n;i++){const q=i/n*TAU;R.push([.0625*16*sin(q)**3*.55,.0625*(13*cos(q)-5*cos(2*q)-2*cos(3*q)-cos(4*q))*.55]);}for(const f of[-1,1]){const m=A.v(add(O,[0,.05,f*.24]),[0,0,f],{x:1}),a=R.map(([x,y])=>A.v(add(O,[x*.6,y*.6,f*.19]),[x,y,f],{x:.8})),b=R.map(([x,y])=>A.v(add(O,[x,y,0]),[x,y,0],{x:.5}));for(let i=0;i<n;i++){const j=(i+1)%n;A.t(m,a[i],a[j]);A.q(a[i],b[i],b[j],a[j]);}}}
 // ---- hair and shards leave the skin at the same places
 let k=0;for(const s of[1,-1])mane.forEach((v,i)=>{const r=floor(i/7),j=i%7;if(s<0&&v.p[0]<.02)return;k++;const p=[v.p[0]*s,v.p[1],v.p[2]],d=[v.n[0]*s,v.n[1],v.n[2]],b=s<0?v.b.map(x=>MIRROR[x]):v.b,q=rnd(k),top=max(0,v.n[1]),side=abs(v.n[0]);
  // now: a crown of broken blades, the greatest in the first row
  if(r<4&&(!low||r!==2)&&!(r>1&&j>4)){N.seed=q;N.k=q<.38?METAL:SHARD;N.on(b,v.w);const l=[1.5,1.25,.90,.66][r]*(.72+.5*rnd(k+40))*(1-.28*(1-top)*(side>.3?.7:1)),o=[d[0]*(r?.72:.92),d[1]*(r?.75:.95)+.05,d[2]*.6+(r?.75:.42)];const w=.20+.07*q;N.loft([add(p,d,-.12),add(p,o,l*.45),add(add(p,o,l),[0,-.05,.10*l])],t=>t<.2?[w*.62,.09]:t<.8?[w,.075]:[0,0],4,{up:[d[2],0,-d[0]].map((x,i)=>x+d[i]*.01),turn:0,cap:false});}
  // then: long locks of light, thrown back by the wind
  if(!low||i&1||r===0){T.seed=q;T.k=MANE;T.on(b,v.w);const l=(1.02+.55*top)*[1,1.05,1.08,1.0,.85][r]*(.85+.3*q)*(low?1.1:1),o=[d[0],d[1],d[2]],c=[p,add(p,o,.30*l),add(add(p,o,.50*l),[0,.02,.34*l]),add(add(p,o,.52*l),[0,.02-.10*side,.80*l]),add(add(p,o,.62*l),[0,.10-.12*side,1.22*l])];const w=(low?.25:.21)*(1-.12*r);T.loft(line([add(p,o,-.12),...c.slice(1)],low||mid||r>1?4:5),t=>t>.99?[0,0]:[w*(.55+1.25*t*(1-t)*1.7)*(1-t**3),.085*(1-.7*t)],4,{up:o,cap:false});}});
 // then: a crest between the horns, whiskers at the cheeks
 if(!low)for(let i=0;i<9;i++){if(mid&&i&1)continue;const q=rnd(i+30),x=(i-4)/4,cheek=i<2||i>6;T.k=MANE;T.seed=q;T.on(HEAD);const e=sign(x),p=cheek?atHead([e*.62,3.50-.12*(i===0||i===8),-2.42]):atHead([x*.42,4.18,-2.62]),d=cheek?[e*.75,-.55,.55]:[x*.35,.72,.45],l=(cheek?.75:.95)*(.8+.4*q);T.loft(line([add(p,d,-.1),add(p,d,.4*l),add(add(p,d,.65*l),[0,0,.35*l]),add(add(p,d,.75*l),[0,-.05,.85*l])],4),t=>t>.99?[0,0]:[.17*(.6+1.6*t*(1-t))*(1-t**3),.08*(1-.7*t)],4,{up:d,cap:false});}
 // the beard
 for(let i=0;i<(low?3:5);i++){const x=(i/(low?2:4)-.5),q=rnd(i+90),p=atHead([x*.36,3.04,-3.40+abs(x)*.25]),l=.52+.22*q-.4*abs(x);T.k=MANE;T.seed=q;T.on(JAW).loft(line([p,add(p,[x*.1,-.34*l,-.02]),add(p,[x*.25,-l*.8,.16]),add(p,[x*.3,-l*1.05,.42])],4),t=>t>.99?[0,0]:[.12*(1-t*t),.07*(1-t)],4,{up:[0,0,1],cap:false});N.k=q<.5?METAL:SHARD;N.seed=q;N.on(JAW).loft([p,add(p,[x*.1,-.26*l,-.02]),add(p,[x*.2,-l*.85,.08])],t=>t<.2?[.09,.07]:t<.8?[.10,.06]:[0,0],4,{up:[0,0,1],cap:false});}
 // the spines of an old dragon: great plates on the back now, small golden fins on the tail in both times
 back.forEach((v,i)=>{const b=v.b,p=v.p,tl=i>7,h=tl?.42-.045*(i-8):[.50,.66,.78,.82,.76,.66,.54,.44][i],G=tl?A:N,q=rnd(i+7);G.seed=q;G.k=tl?METAL:(i%3===1?METAL:SHARD);G.on(b,v.w);const w=tl?.15:.30-.015*abs(i-3);G.loft([add(p,[0,-.12,-.08]),add(p,[0,h*.42,.08*h]),add(p,[0,h*(.86+.2*q),.62*h])],t=>t<.2?[.09,w*1.1]:t<.8?[.075,w*.72]:[0,0],4,{up:[1,0,0],turn:0,cap:false});
  if(!tl&&!low)for(const e of[-1,1]){N.seed=rnd(i*3+e);N.k=SHARD;const x=e*.36,z=.18,s=add(p,[x,-.10,z]);N.loft([add(s,[0,-.12,0]),add(s,[e*.10,h*.24,.10]),add(s,[e*.20,h*.55,.32])],t=>t<.2?[.09,.17]:t<.8?[.075,.13]:[0,0],4,{up:[1,0,0],cap:false});}});
 // the end of the tail: a club of blades now, a torch of light then
 {const O=[0,2.92,5.05],n=low?6:9;for(let i=0;i<n;i++){const a=i/n*TAU,q=rnd(i+60),d=[sin(a)*.8,cos(a)*.8,0];N.k=i&1?METAL:SHARD;N.seed=q;N.on(TAIL+3).loft([add(O,d,.02),add(add(O,d,.30),[0,0,.22]),add(add(O,d,.42),[0,0,.75+.3*q])],t=>t<.2?[.08,.06]:t<.8?[.13,.06]:[0,0],4,{up:d,cap:false});
   T.k=MANE;T.seed=q;T.on(TAIL+3).loft(line([add(O,[0,0,-.1]),add(add(O,d,.34),[0,0,.25]),add(add(O,d,.40),[0,.05,.75]),add(add(O,d,.15),[0,.22,1.35+.35*q])],low?3:5),t=>t>.99?[0,0]:[.17*sin(PI*min(1,.25+t*.75)),.07*(1-t)],4,{up:d,cap:false});}
  T.k=METAL;T.seed=0;T.on(TAIL+3).ring([0,2.92,5.0],[0,0,1],.17,.06,low?8:12,5);}
 // now: chains torn from a wall hang from the collar
 for(const e of[-1,1]){N.k=IRON;N.on(CHAIN+(e>0?1:0));const o=[e*.52,2.36,-1.98];for(let i=0;i<(low?3:5);i++){const c=add(o,[e*.015*i,-.19*i,-.01*i]);N.seed=i;N.ring(c,i&1?[1,0,.2]:[.2,0,1],.092,.032,low?6:8,4,1.45);}}
 // then: bells on the collar, a jewel, a saddle
 {const f=(x,y,z,s,b)=>{T.k=METAL;T.on(b).lathe([x,y,z],[[0,.10*s],[.07*s,.09*s],[.11*s,-.02*s],[.20*s,-.18*s],[.17*s,-.21*s],[0,-.12*s]],low?6:10);T.ring([x,y+.13*s,z],[1,0,0],.05*s,.02*s,6,3);};f(-.52,2.30,-2.0,1,CHAIN);f(.52,2.30,-2.0,1,CHAIN+1);f(0,2.12,-2.10,1.35,CHEST);if(!low)for(const e of[-1,1])f(e*.27,2.17,-2.06,.8,CHEST);}
 T.k=CLOTH;T.on(CHEST).lathe([0,4.02,-.72],[[0,.13],[.34,.15],[.52,.12],[.60,.0],[.50,-.22]].reverse().map(([r,h])=>[r,h]),low?10:18);T.k=METAL;T.ring([0,4.03,-.72],[0,1,0],.585,.042,low?10:20,4);
 T.k=GEM;T.seed=2;T.on(HEAD).lathe(atHead([0,4.17,-2.93]),[[0,.10],[.075,.055],[.10,0],[0,-.05]],low?6:8,{y:[0,.75,-.65]});
 return[A.geo(),N.geo(),T.geo()];}
// ---- a tile of cut stone: r, g the slope of its planes, b how near a crack is, a soft mottling
let tile=null,users=0;
function stoneTile(){if(tile)return tile;const S=256,d=new Uint8Array(S*S*4),n=7,m=n*n,px=new Float32Array(m),py=new Float32Array(m),h=new Float32Array(m),sx=new Float32Array(m),sy=new Float32Array(m);for(let i=0;i<m;i++){px[i]=(i%n+.12+.76*rnd(i+1))/n;py[i]=(floor(i/n)+.12+.76*rnd(i+101))/n;sx[i]=(rnd(i+201)-.5);sy[i]=(rnd(i+301)-.5);h[i]=rnd(i+401);}
 const wv=(x,y)=>sin(TAU*(3*x+2*y+.3*sin(TAU*2*y)))*.5+sin(TAU*(5*y-4*x+.2))*.3+sin(TAU*(11*x+7*y))*.2;
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const a=x/S+.010*wv(y/S,x/S),b=y/S+.010*wv(x/S,y/S),ci=floor(a*n),cj=floor(b*n);let d1=9,d2=9,k=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const I=((ci+i)%n+n)%n,K=((cj+j)%n+n)%n,q=K*n+I;let dx=px[q]+floor((ci+i)/n)-a,dy=py[q]+floor((cj+j)/n)-b;const e=dx*dx+dy*dy;if(e<d1){d2=d1;d1=e;k=q;}else if(e<d2)d2=e;}const e=(sqrt(d2)-sqrt(d1))*n,i=(y*S+x)*4,f=rnd(x*3.7+y*91.3)-.5;d[i]=(.5+sx[k]*.8+f*.10)*255;d[i+1]=(.5+sy[k]*.8-f*.10)*255;d[i+2]=max(0,1-e/.32)*255;d[i+3]=min(255,max(0,(.5+.28*wv(x/S,y/S)+(h[k]-.5)*.35+f*.12)*255));}
 tile=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);tile.wrapS=tile.wrapT=THREE.RepeatWrapping;tile.magFilter=THREE.LinearFilter;tile.minFilter=THREE.LinearMipmapLinearFilter;tile.generateMipmaps=true;tile.anisotropy=4;tile.needsUpdate=true;return tile;}
const swap=(s,a,b)=>{const o=s.replace(a,()=>b);if(o===s)console.warn('guardian: shader piece missing: '+String(a).slice(0,50));return o;};
const gl=v=>`vec3(${v.map(x=>x.toFixed(4)).join()})`,EC=atHead(J.EYE);
const SKIN=`attribute vec3 aB,aW;uniform vec4 uB[${NB*3}];mat4 boneOf(){vec4 a=vec4(0.),b=a,c=a;for(int i=0;i<3;i++){int k=int(aB[i]+.5)*3;a+=uB[k]*aW[i];b+=uB[k+1]*aW[i];c+=uB[k+2]*aW[i];}return transpose(mat4(a,b,c,vec4(0.,0.,0.,1.)));}\n`;
// hair and cloth move in the measures of the standing body. uFlow: sideways, upwards, how fast it runs, how much it flutters
const MOVE=`uniform vec4 uFlow,uFlex;uniform float uT;
vec3 live(vec3 p,vec3 n){float t=aM.z,s=aM.w*6.28;if(aM.x>4.5&&aM.x<5.5){float k=t*t;p+=vec3(uFlow.x,uFlow.y,0.)*k+vec3(sin(uT*7.-t*4.5+s)*.13+sin(uT*3.1+s*2.)*.08,sin(uT*8.3-t*5.+s*1.7)*.12,0.)*k*uFlow.w;}
 else if(aM.x>5.5&&aM.x<6.5&&uv.y>0.){float x=abs(color.z),d=smoothstep(.55,1.,x),e=smoothstep(.68,1.,t);p+=n*(sin(uT*9.-t*11.+x*2.)*.5+.5)*(d*.10+e*.10)*uFlow.w;p.y+=(sin(uT*8.-t*9.+p.x*1.2)*.16+uFlow.y*.6)*e;p.x+=(uFlow.x*.7+sin(uT*6.1-t*7.)*.10)*e;}
 vec4 f=vec4(0.);for(int i=0;i<3;i++){float b=aB[i];if(b==7.)f.x+=aW[i];else if(b==11.)f.y+=aW[i];else if(b==15.)f.z+=aW[i];else if(b==18.)f.w+=aW[i];}return p+n*dot(f,uFlex)*.075*step(aM.x,.5);}
`;
const PAINT=`uniform sampler2D uHide;uniform vec4 uTw,uGaze;uniform float uFlick,uEyeT,uEyeL,uFill;uniform vec3 uHand,uGl;varying vec4 vO,vX,vM;varying vec3 vZ;float gM,gA,gS;vec3 gE,gEdge;
float twoK(out float e){float n=texture2D(uPaint,vO.xy*.21+vO.z*.17).r;float d=vO.w+(n-.5)*1.7;float k=mix(uTw.y,uTw.x,smoothstep(uTw.z-.06,uTw.z+.06,d));float q=(d-uTw.z)*3.2;e=uTw.w*exp(-q*q);
 if(abs(uFlick)>.01){float F=abs(uFlick);float m=texture2D(uPaint,vO.xy*.13+vec2(uT*.11,vO.z*.12-uT*.07)).r,h=.66-.26*F;float a=smoothstep(h,h+.02,m);k=uFlick>0.?max(k,a):min(k,1.-a);float r=(m-h)*38.;e+=F*.55*exp(-r*r);}
 if(vM.x>3.5&&vM.x<4.5)k=max(k,uEyeT);if(vX.w>.5&&uHand.y>.5)k=1.;if(vM.y>.5&&(vM.y<1.5?1.-k:k)<.5)discard;return k;}
vec3 fest(float x,float t){float w=max(fwidth(t),.003);vec3 CO=vec3(.72,.05,.03),GO=vec3(.95,.50,.07),IN=vec3(.02,.10,.62),PE=vec3(.92,.87,.76);
 // the great sun on deep blue, stars round it, a broad hem
 vec2 q=vec2(x*1.25,(t-.50)*2.9);float r=length(q),an=atan(q.x,q.y),W=max(fwidth(q.y),.004);vec3 c=mix(IN,vec3(.04,.34,1.),smoothstep(1.5,.2,r)*.85);
 float n=16.,u=an*n/6.2832,ry=abs(fract(u)-.5)*2.,lg=mix(1.,.80,step(1.,mod(floor(u)+32.,2.)));c=mix(c,GO,smoothstep(W,-W,r-(.52+(lg-.52)*(1.-ry)*1.15))*smoothstep(-W,W,r-.5));
 c=mix(c,PE,smoothstep(W,-W,abs(r-.47)-.035));c=mix(c,GO,smoothstep(W,-W,r-.40));c=mix(c,CO,smoothstep(W,-W,abs(r-.29)-.045));{float sp=fract(an/6.2832+r*2.6);c=mix(c,CO,smoothstep(.07,.03,abs(sp-.5)*r*2.)*smoothstep(W,-W,r-.22));}
 {vec2 g=vec2(abs(x)*5.,t*9.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;float d=abs(f.x)+abs(f.y);c=mix(c,PE,smoothstep(.17,.13,d)*step(1.12,r));}
 float e=min(1.-abs(x),min((1.-t)*1.6,t*3.));c=mix(c,PE,step(e,.215));c=mix(c,CO,step(e,.19));{float z=abs(fract((abs(x)>.8?t*9.:x*5.))-.5)*2.;c=mix(c,PE,step(e,.19)*step(.075,e)*step(abs(e-.13)*16.+z,.95));}c=mix(c,GO,step(e,.075));return c;}
void eye(inout vec3 c,float k){vec3 o=vO.xyz;float s=sign(o.x);vec3 C=${gl(EC)};C.x*=s;vec3 d=normalize(o-C),f=normalize(vec3(s*.34+uGaze.x,.02+uGaze.y,-.92)),r=normalize(cross(f,vec3(0.,1.,0.))),u=cross(r,f);vec2 q=vec2(dot(d,r),dot(d,u));float a=acos(clamp(dot(d,f),-1.,1.)),g=atan(q.y,q.x);
 float fi=.75+.25*sin(g*23.)*sin(g*7.+1.);
 // now: a coal with a slit; then: a great clear eye
 vec3 A=mix(vec3(.10,.02,.01),uGl*1.25*fi,smoothstep(.66,.56,a));A=mix(A,vec3(2.3,1.5,.7),smoothstep(.36,.05,a)*.6);float sl=abs(q.x)/(.11*(1.05-min(1.,abs(q.y)*1.9))+.004);A=mix(A,vec3(.03,.0,.0),smoothstep(1.2,.8,sl)*step(abs(q.y),.52));
 float R=.72;vec3 E=vec3(.98,.95,.90)*(1.-.25*smoothstep(.8,1.5,a));vec3 I=mix(vec3(.02,.16,.42),vec3(.10,.75,.95),smoothstep(.35,-.55,q.y+.1))*(.8+.35*fi);E=mix(E,I,smoothstep(R+.03,R-.03,a));E=mix(E,vec3(.01,.05,.16),smoothstep(.07,.03,abs(a-R)));E=mix(E,vec3(.005,.012,.04),smoothstep(uGaze.z+.03,uGaze.z-.03,a));
 float hl=smoothstep(.23,.17,length(q-vec2(-.24*1.,.30)))+.7*smoothstep(.12,.07,length(q-vec2(.24,-.26)));E=mix(E,vec3(1.),min(hl,1.));E*=uEyeL;
 c=mix(A,E*1.05,k);}
void hide(inout vec3 c,inout vec3 bump,float k){float ao=vC.r,cv=vC.g,m=vM.x;vec3 o=vO.xyz,X=normalize(vX.xyz),Z=normalize(vZ),Y=cross(Z,X),N=normalize(vN);if(!gl_FrontFacing&&m>4.5&&m<6.5)N=-N;vec3 bn=normalize(vec3(dot(N,X),dot(N,Y),dot(N,Z))),w=abs(bn);
 gM=0.;gE=vec3(0.);gA=ao;gS=.12;gEdge=vec3(0.);
 #ifdef LITE
 vec3 sg=vec3(0.);vec4 a;if(w.x>w.y&&w.x>w.z){a=texture2D(uHide,o.zy*.36);sg.zy=a.rg-.5;}else if(w.y>w.z){a=texture2D(uHide,o.xz*.36);sg.xz=a.rg-.5;}else{a=texture2D(uHide,o.xy*.36);sg.xy=a.rg-.5;}
 #else
 w=w*w*w;w/=w.x+w.y+w.z;vec4 a1=texture2D(uHide,o.zy*.36),a2=texture2D(uHide,o.xz*.36),a3=texture2D(uHide,o.xy*.36),a=a1*w.x+a2*w.y+a3*w.z;vec3 sg=vec3(0.,a1.g-.5,a1.r-.5)*w.x+vec3(a2.r-.5,0.,a2.g-.5)*w.y+vec3(a3.r-.5,a3.g-.5,0.)*w.z;
 #endif
 float big=texture2D(uPaint,vec2(o.x*.7+o.z,o.y+o.z*.3)*.11).r,crack=smoothstep(.78,.97,a.b),edge=smoothstep(.10,.45,cv),hol=smoothstep(-.02,-.30,cv);vec3 fl=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(fl,N)<0.)fl=-fl;
 vec3 sb=X*sg.x+Y*sg.y+Z*sg.z;float fine=smoothstep(34.,9.,length(uCam-vW));
 if(m<.5||m>9.5){ // stone: basalt with embers in its cracks now; white marble, the same cracks mended with gold, then
  vec3 S=mix(vec3(.11,.122,.16),vec3(.29,.305,.35),a.a);S*=.75+.5*big;S=mix(S,vec3(.50,.51,.52),edge*.6);float up=smoothstep(.45,.85,N.y+(big-.5)*.9)*smoothstep(1.2,2.6,o.y)*smoothstep(-2.6,-1.6,o.z);S=mix(S,mix(vec3(.07,.14,.02),vec3(.25,.36,.05),a.a),up*.9*step(m,1.));S*=1.-.75*crack;
  float heat=smoothstep(.50,.66,big+.16*hol+.10*smoothstep(1.2,.2,o.y))*(1.-up)*step(m,1.),fk=.65+.35*sin(uT*2.3+o.z*1.7+o.y*2.);vec3 em=uGl*(crack*2.1+smoothstep(.45,1.,a.b)*.22)*heat*fk;
  vec3 M=mix(vec3(.78,.74,.76),vec3(1.05,1.0,.90),smoothstep(.2,.75,a.a*.5+big*.5));M=mix(M,vec3(.60,.46,.46),hol*.8)*mix(vec3(.60,.60,.86),vec3(1.),smoothstep(.25,.95,ao))*(.88+.24*smoothstep(.2,.8,a.a));
  float seam=smoothstep(.78,.92,a.b)*smoothstep(.36,.46,big+.08),gold=max(seam,smoothstep(.34,.12,o.y)*step(m,1.)*smoothstep(.25,.45,a.a));
  // the festival is painted on it: a great sign on each haunch, two rings round each limb
  vec2 q=vec2(o.z-1.52,o.y-2.36)*vec2(1.7,1.7);float r=length(q),sd=smoothstep(.80,.95,abs(o.x)),an=atan(q.y,q.x);float wq=max(fwidth(r),.008);vec3 BL=vec3(.02,.10,.55);float in_=smoothstep(wq,-wq,r-.92)*sd;M=mix(M,BL,in_);gold=mix(gold,0.,in_);float sp=abs(fract(an/6.2832+r*1.55)-.5)*2.,ink=smoothstep(.30,.14,sp)*smoothstep(.86,.78,r)*in_;float rim=smoothstep(wq,-wq,abs(r-.96)-.06)*sd;float ry=abs(fract(an*14./6.2832)-.5)*2.,rays=smoothstep(wq,-wq,r-1.05-.26*(1.-ry))*step(1.02,r)*sd;gold=max(gold,max(rim,rays));
  float arm=step(o.z,.4)*smoothstep(.75,.85,abs(o.x)),b1=smoothstep(.10,.08,abs(o.y-1.92+.25*(o.z+.8)))*arm,b2=smoothstep(.14,.12,abs(o.y-1.92+.25*(o.z+.8)))*arm;M=mix(M,BL,b1);gold=mix(max(gold,b2),0.,b1);
  { // the face: a line of blue round the eye that runs back to the ear, a golden nose bridge, a dark warm nose
   vec3 ec=${gl(EC)};vec3 e=vec3(abs(o.x),o.yz)-ec;float hd=step(o.z,-2.2)*step(3.,o.y)*step(m,1.),er=length(e*vec3(1.,1.15,.8)),wz=.012,kl=smoothstep(wz,-wz,abs(er-.375)-.04)*smoothstep(-.30,-.10,-abs(e.y+.02)+.0*er);kl=max(kl,smoothstep(wz,-wz,abs(e.y+.10+.25*(e.z-.3))-.045*smoothstep(1.,.2,e.z))*step(.28,e.z)*step(e.z,.95)*step(.35,abs(o.x)));M=mix(M,BL*1.2,kl*hd);gold=mix(gold,0.,kl*hd);
   float ns=smoothstep(-3.98,-4.06,o.z)*smoothstep(3.34,3.40,o.y)*hd;M=mix(M,vec3(.16,.15,.24),ns);S=mix(S,vec3(.03),ns*.7);gold*=1.-ns;}
  gE=mix(em,vec3(.10,.95,1.)*ink*1.5,k);vec3 G=vec3(.95,.56,.13)*(.75+.4*a.a);M=mix(M,G,gold);gM=gold*k*.85;gS=mix(.22,.35,k);c=mix(S,M,k);
  bump=sb*mix(1.15,.24+.4*gold,k)*fine+(fl-N)*mix(.62,.30,k);if(m>9.5)c=mix(vec3(.10,.085,.09),vec3(.90,.66,.40),k)*(.8+.4*a.a);
 }else if(m<1.5||m>6.5&&m<7.5||m>8.5){ // bronze, iron, obsidian
  float t=step(8.5,m),ir=step(6.5,m)*(1.-t);vec3 Bz=mix(vec3(.30,.145,.045),vec3(.62,.36,.12),a.a*.6+edge*.6);float pt=smoothstep(.44,.60,big+.20*hol-.15*edge);Bz=mix(Bz,vec3(.07,.27,.22)*(.6+.8*a.a),pt*.85);Bz=mix(Bz,vec3(.13,.11,.10)*(.7+.6*a.a),ir);
  vec3 Ob=mix(vec3(.030,.034,.050),vec3(.11,.12,.155),a.a)+uGl*.55*smoothstep(.42,.0,vM.z)*(.6+.4*sin(uT*3.+vM.w*30.));vec3 Go=mix(vec3(.86,.46,.09),vec3(1.,.70,.24),a.a*.6+edge*.6);
  Go*=1.-.45*hol;c=mix(mix(Bz,Ob,t),Go,k*(1.-t));gM=mix(mix(.55*(1.-pt*.8),.25,t),.95,k);bump=sb*mix(.75,.20,k)*fine+(fl-N)*mix(.55,.35,k)+0.*c;
  // it is broken now: bites out of the rim
  if(t+ir<.5&&k<.5&&vM.y<.5&&big+a.a*.25+max(cv,0.)*.3>.86)discard;
 }else if(m<2.5){float t=vM.z;vec3 H=mix(vec3(.075,.065,.07),vec3(.62,.55,.44),smoothstep(.25,.95,t+(a.a-.5)*.25));H*=.75+.4*a.a;float rg=smoothstep(.05,.03,abs(fract(t*4.6)-.5))*step(.12,t)*step(t,.80);vec3 I=mix(vec3(.80,.62,.40),vec3(1.,.96,.86),smoothstep(0.,.5,t));float g=max(smoothstep(.13,.09,abs(fract(t*4.2+.3)-.5))*step(.1,t),step(.86,t));g*=step(.0,vM.z)*step(vM.z,1.)*step(3.7,o.y);I=mix(I,vec3(.96,.56,.12),g);c=mix(H,I,k);gM=g*k*.9;gS=.55;bump=sb*.35*fine*(1.-k)+(fl-N)*.25;
 }else if(m<3.5){c=mix(vec3(.13,.022,.02),vec3(.80,.24,.24),k)*(.6+.7*a.a);gE=uGl*.42*crack*(1.-k);gS=.4;
 }else if(m<4.5){eye(c,k);gE=c;c=vec3(0.);gA=1.;
 }else if(m<5.5){float t=vM.z,st=.72+.5*texture2D(uPaint,vec2(vC.b*1.3+vM.w*3.,t*.35)).g;vec3 H=mix(mix(vec3(.38,.05,.01),vec3(.95,.36,.03),smoothstep(0.,.42,t)),vec3(1.,.74,.24),smoothstep(.42,.95,t))*mix(1.,.62,step(.62,fract(vM.w*7.3)));c=H*st;gE=H*(.05+.62*t*t*t)*st*(.85+.15*sin(uT*5.-t*8.+vM.w*20.));gA=mix(.45,1.,smoothstep(0.,.4,t));gS=.3;
 }else if(m<6.5){c=vU.y>0.?fest(vC.b,vU.y):mix(vec3(.92,.86,.74),vec3(.72,.05,.03),step(.62,vM.z)*step(vM.z,.9));c*=.86+.22*texture2D(uPaint,vec2(vU.x*4.,vU.y*7.)).g;gS=.05;if(!gl_FrontFacing)c*=vec3(.55,.5,.6);
 }else{float p=vC.b;c=vM.w>1.5?vec3(.05,.5,.8):vec3(.9,.08,.35);gE=(vM.w>1.5?vec3(.15,1.1,1.5):vec3(.85,.05,.24)*(.25+.9*p*p)*(.45+.75*max(dot(N,normalize(uCam-vW)),0.)));gS=.6;}}
vec3 shine(vec3 n,vec3 V,vec3 c,float sh,float k){float ao=mix(.42,1.,gA);vec3 a=mix(lit(n,V,c,sh),litT(n,V,c,sh),k*.8);a+=c*(uRimC*.8+.12)*max(dot(n,normalize(uSunD+vec3(.25,.35,0.))),0.)*uFill*(1.-.5*k);
 a+=c*k*vec3(1.05,.92,.78)*(.20+.30*max(dot(n,normalize(vec3(0.,.8,1.))),0.));a*=ao;vec3 rf=reflect(-V,n);float nv=max(dot(n,V),0.),fr=pow(1.-nv,3.);
 if(gM>.01){vec3 ev=mix(uGnd*.55,uSkyL*1.05,smoothstep(-.25,.35,rf.y))+uFogS*.7*exp(-rf.y*rf.y*14.)+vec3(1.,.75,.4)*k*.35;ev+=(uRimC*2.+.4)*pow(max(dot(rf,uRim),0.),14.)+uKeyC*pow(max(dot(rf,uKey),0.),22.)*1.6;a=mix(a,(a*.42+c*ev*1.15)*mix(.6,1.,gA),gM);}
 a+=gS*(uRimC*pow(max(dot(rf,uRim),0.),18.)*1.2+uKeyC*pow(max(dot(rf,uKey),0.),30.)*.8)*gA;
 // a line of light along its upper edge, cool now, golden then
 a+=mix(uRimC*.75+uSkyL*.35,vec3(1.1,.72,.30),k*.7)*fr*smoothstep(-.35,.7,n.y)*(.30+.5*dot(c,vec3(.33))+.15*k)*gA;return a;}
`;
export function hideMat({lite=false}={}){users++;const m=mat({shade:1,ROCK:1});if(lite)m.defines.LITE='';Object.assign(m.uniforms,{uHide:{value:stoneTile()},uB:{value:new Float32Array(NB*12)},uGl:{value:new THREE.Color(1,1,1)},uFill:{value:.6},uNear:{value:0},uTw:{value:new THREE.Vector4(0,0,99,0)},uTwC:{value:new V3()},uFlick:{value:0},uEyeT:{value:0},uEyeL:{value:1},uFlex:{value:new THREE.Vector4()},uHand:{value:new V3(-9,0,0)},uGaze:{value:new THREE.Vector4(0,0,.34,0)},uFlow:{value:new THREE.Vector4(0,0,1,1)}});
 let v=m.vertexShader,f=m.fragmentShader;
 v=swap(v,'attribute float aS;','attribute float aS;attribute vec4 aM;uniform vec3 uTwC,uHand;uniform float uNear;varying vec4 vO,vX,vM;varying vec3 vZ;\n'+SKIN+MOVE.replace('uniform float uT;',''));v=swap(v,'uniform float uT,uX','uniform float uX');v=swap(v,'attribute float aS;','uniform float uT;attribute float aS;');
 v=swap(v,'vec3 p=position,n=normal;','vec3 p=position,n=normal;vM=aM;vO.xyz=p;{p=live(p,n);mat4 b=boneOf();p=(b*vec4(p,1.)).xyz;n=normalize(mat3(b)*n);vX.xyz=normalize(b[0].xyz);vZ=normalize(b[2].xyz);vO.w=length(p-uTwC);float h=0.;for(int i=0;i<3;i++)if(abs(aB[i]-uHand.x)<1.1)h+=aW[i];vX.w=h;}');
 v=v.replace(/\}\s*$/,'gl_Position.z-=uNear;}');
 {const i=f.indexOf('vec3 lit('),j=f.indexOf('return l;}',i)+10;f=f.slice(0,j)+'\n'+f.slice(i,j).replace('vec3 lit(','vec3 litT(').replace('#ifdef TRUE','#if 1')+'\n'+PAINT+f.slice(j);}
 f=swap(f,'vec3 c=vC,','float tE;float tk=twoK(tE);vec3 c=vC,');
 f=swap(f,/(#elif defined\(ROCK\)\n)[^\n]*\n/,'#elif defined(ROCK)\n vec3 b=vec3(.5);hide(c,bump,tk);\n');
 f=swap(f,'vec3 n=normalize(vN+bump+vec3(0.,1e-5,0.))','vec3 n0=normalize(vN);if(!gl_FrontFacing&&vM.x>4.5&&vM.x<6.5)n0=-n0;vec3 n=normalize(n0+bump+vec3(0.,1e-5,0.))');
 f=swap(f,'c=lit(n,V,c,sh);','c=shine(n,V,c,sh,tk);');
 f=swap(f,'c*=uTint;',`c*=uTint;{float l=max(c.r,max(c.g,c.b));c*=mix(1.,1.12/(1.+l*.42),tk);}c+=gE*uGlow;c+=mix(vec3(2.6,1.05,.25),vec3(1.9,2.2,2.5),step(.5,uTw.y))*tE;if(uHand.z>.01){if(vX.w>.5)c=c*vec3(1.05,.92,.70)+vec3(1.,.66,.24)*uHand.z*(.02+.9*pow(1.-max(dot(normalize(vN),normalize(uCam-vW)),0.),2.));}`);
 m.vertexShader=v;m.fragmentShader=f;return m;}
const depthOf=m=>{const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});d.onBeforeCompile=s=>{for(const k of['uB','uFlow','uFlex','uT'])s.uniforms[k]=m.uniforms[k];s.vertexShader='attribute vec4 aM;attribute vec3 color;\n'+SKIN+MOVE+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=(boneOf()*vec4(live(position,normal),1.)).xyz;');};d.customProgramCacheKey=()=>'dash-guardian';return d;};
// ---- the rig: bones are plain nodes; what the skin needs of them goes to the card once a picture
export function createHide(scene,lod,{cast=true}={}){const m=hideMat({lite:lod===2}),geos=shape(lod),o=new THREE.Object3D(),nodes=[],inv=[],dm=cast?depthOf(m):null,X=new THREE.Matrix4(),U=m.uniforms.uB.value;
 const meshes=geos.map((g,i)=>{const s=new THREE.Mesh(g,m);s.frustumCulled=false;s.castShadow=s.receiveShadow=cast;if(cast)s.customDepthMaterial=dm;scene.add(s);return s;});let vis=true,lo=0,hi=1;const see=()=>{meshes[0].visible=vis;meshes[1].visible=vis&&lo<1;meshes[2].visible=vis&&hi>0;};
 return{o,m,mesh:meshes[0],meshes,nodes,geo:geos[0],tris:geos.map(g=>g.index.count/3),bone(i,parent,x=0,y=0,z=0){const n=new THREE.Object3D();n.rotation.order='YXZ';n.position.set(x,y,z);(parent==null?o:nodes[parent]).add(n);nodes[i]=n;return n;},
  // the bones stand as the body was sculpted: from now on every move is reckoned from here
  bind(){o.updateMatrixWorld(true);for(let i=0;i<NB;i++)if(nodes[i])inv[i]=nodes[i].matrixWorld.clone().invert();},
  pack(){for(let i=0;i<NB;i++){const n=nodes[i];if(!n)continue;const e=X.multiplyMatrices(n.matrixWorld,inv[i]).elements,k=i*12;for(let r=0;r<3;r++){U[k+r*4]=e[r];U[k+r*4+1]=e[r+4];U[k+r*4+2]=e[r+8];U[k+r*4+3]=e[r+12];}}},
  // which of the two times can be seen: from (0 now) to (1 then)
  times(a,b){lo=a;hi=b;see();},set visible(v){vis=v;see();},get visible(){return vis;},
  dispose(){o.removeFromParent();for(const s of meshes)scene.remove(s);for(const g of geos)g.dispose();m.dispose();dm?.dispose();if(--users<=0&&tile){tile.dispose();tile=null;users=0;}}};}
