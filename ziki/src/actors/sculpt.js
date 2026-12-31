// Ziki's body. A smooth distance field (swept head and torso profiles, legs, mitten feet, crest) is turned into one
// continuous skin, then weighted to bones. The jaw is modelled open, so the mouth has a real inside and closes on a clean lip.
import * as THREE from 'three';
import {clamp,lerp} from '../core/util.js';
const {exp,sqrt,abs,min,max,sin,cos,PI}=Math,hypot=(a,b,c=0)=>sqrt(a*a+b*b+c*c);
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
export const HIP=0,CHEST=1,HEAD=2,JAW=3,EYE=4,LEG=6,TAIL=18,TAILS=16,SCARF=34,SC=7;

// profile rows: x, top, bottom, half width. Order from nose to tail.
export const STYLES={
 little:{
  h:.0234,
  head:[[.660,.360,.290,.034],[.645,.408,.246,.088],[.605,.462,.204,.134],[.53,.520,.172,.170],[.43,.585,.152,.190],[.33,.652,.148,.196],[.23,.706,.160,.200],[.15,.728,.190,.196],[.085,.716,.240,.170],[.040,.680,.310,.110],[.018,.640,.38,.05]],
  pinch:.40,
  body:[[.345,.46,.25,.05],[.31,.52,.200,.105],[.22,.560,.158,.150],[.10,.622,.128,.178],[-.04,.656,.118,.204],[-.17,.625,.134,.194],[-.27,.545,.185,.145],[-.345,.465,.240,.105],[-.40,.42,.27,.07]],
  lip:[.222,.85,.590,3.0], corner:.33, hinge:[.245,.305], jawOpen:.40,
  eye:{p:[.400,.440,.128],a:[.56,.20,.80],r:.124,mound:.120,push:.046},
  nose:[.618,.372,.052,.0085], cheek:[.345,.262,.046],
  neck:[.15,.40], c:[-.02,.37], hipP:[-.12,.36], chestP:[.10,.37],
  legs:{f:{hip:[.185,.265,.105],knee:[.150,.155,.158],foot:[.205,.036,.150]},b:{hip:[-.175,.265,.110],knee:[-.120,.155,.165],foot:[-.185,.036,.155]},r:[.066,.053,.046],toe:.041,toeLen:.052,k:.045},
  tail:{x:-.33,y:.350,r:.083,len:1.02,ratio:.90,tip:.021},
  crest:[[.045,.052],[-.030,.060],[-.112,.062],[-.192,.058],[-.262,.047],[-.318,.035]],
  belly:[.185,.20], bands:[.085,.082,.045], spots:[[.055,.545,.021],[-.030,.590,.025],[-.135,.560,.021],[-.225,.475,.020],[-.090,.475,.018],[.0,.445,.015],[-.170,.405,.015],[.07,.455,.012]],
  collar:[.135,.045], length:1.65},
 wild:{
  h:.0235,
  head:[[.762,.455,.415,.016],[.748,.480,.382,.046],[.71,.515,.352,.080],[.63,.560,.322,.112],[.54,.608,.305,.132],[.45,.655,.300,.142],[.36,.705,.310,.136],[.27,.755,.340,.114],[.185,.798,.400,.082],[.11,.822,.490,.052],[.045,.820,.62,.028],[.0,.805,.73,.012]],
  pinch:.62,
  body:[[.40,.54,.40,.04],[.36,.565,.360,.075],[.27,.605,.315,.108],[.14,.635,.275,.134],[-.02,.648,.258,.140],[-.17,.628,.268,.130],[-.30,.580,.300,.105],[-.40,.525,.345,.078],[-.46,.49,.37,.055]],
  lip:[.368,.62,.690,3.2], corner:.455, hinge:[.36,.440], jawOpen:.36,
  eye:{p:[.510,.500,.088],a:[.46,.16,.87],r:.096,mound:.092,push:.038},
  nose:[.728,.468,.036,.0065], cheek:[.40,.40,.03],
  neck:[.24,.50], c:[-.02,.46], hipP:[-.16,.45], chestP:[.13,.46],
  legs:{f:{hip:[.215,.365,.075],knee:[.165,.210,.130],foot:[.235,.032,.118]},b:{hip:[-.255,.380,.078],knee:[-.175,.215,.140],foot:[-.265,.032,.122]},r:[.056,.040,.033],toe:.033,toeLen:.052,k:.040},
  tail:{x:-.39,y:.440,r:.068,len:1.34,ratio:.895,tip:.013},
  spines:[[.075,.078],[.010,.088],[-.058,.088],[-.126,.082],[-.192,.073],[-.254,.062],[-.312,.050],[-.362,.038]],
  belly:[.330,.10], bands:[.075,.084,.045], spots:[[.04,.545,.014],[-.045,.570,.017],[-.135,.545,.015],[-.225,.515,.014],[-.09,.480,.012],[.0,.470,.010],[-.18,.455,.010],[.10,.500,.010]],
  collar:[.205,.026], length:2.15, scarf:true}
};

function lut(rows){ // monotone cubic through the profile, sampled
 const x1=rows[0][0],x0=rows[rows.length-1][0],N=256,R=[...rows].reverse(),out=[new Float32Array(N+1),new Float32Array(N+1),new Float32Array(N+1)],n=R.length;
 for(let c=0;c<3;c++){const d=[],m=[];for(let i=0;i<n-1;i++)d.push((R[i+1][c+1]-R[i][c+1])/(R[i+1][0]-R[i][0]));
  for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  let k=0;for(let i=0;i<=N;i++){const x=lerp(x0,x1,i/N);while(k<n-2&&x>R[k+1][0])k++;const h=R[k+1][0]-R[k][0],t=(x-R[k][0])/h,t2=t*t,t3=t2*t;
   out[c][i]=(2*t3-3*t2+1)*R[k][c+1]+(t3-2*t2+t)*h*m[k]+(-2*t3+3*t2)*R[k+1][c+1]+(t3-t2)*h*m[k+1];}}
 const at=(a,x)=>{const f=clamp((x-x0)/(x1-x0))*N,i=min(N-1,f|0);return a[i]+(a[i+1]-a[i])*(f-i);};
 return{x0,x1,top:x=>at(out[0],x),bot:x=>at(out[1],x),hw:x=>at(out[2],x)};}
function loft(L,x,y,z,pinch){const cx=x<L.x0?L.x0:x>L.x1?L.x1:x,t=L.top(cx),b=L.bot(cx),w=L.hw(cx),yc=(t+b)/2,h=(t-b)/2;
 let dy=(y-yc)/h;if(pinch){const u=clamp(dy);z/=1-pinch*u*u;}
 const qy=dy,qz=z/w,k0=sqrt(qy*qy+qz*qz),r=min(h,w);let d=k0<.02?-r:k0*(k0-1)/hypot(qy/h,qz/w);const ex=x-cx;return ex===0?d:hypot(max(d,0),ex)+min(d,0)*.0;}
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25;};
const smax=(a,b,k)=>-smin(-a,-b,k);
function cone(px,py,pz,a,b,ra,rb){const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],ax=px-a[0],ay=py-a[1],az=pz-a[2],t=clamp((ax*bx+ay*by+az*bz)/(bx*bx+by*by+bz*bz));return hypot(ax-bx*t,ay-by*t,az-bz*t)-(ra+(rb-ra)*t);}

export function tailBones(S){const T=S.tail,L=[];let l=T.len*(1-T.ratio)/(1-T.ratio**TAILS);let x=T.x;const X=[x];for(let i=0;i<TAILS;i++){L.push(l);x-=l;X.push(x);l*=T.ratio;}return{L,X};}
const tailR=(S,u)=>lerp(S.tail.r,S.tail.tip,u**.86);

export function sculpt(S,coarse=1){
 const H=lut(S.head),B=lut(S.body),E=S.eye,J=S.jawOpen,cj=cos(J),sj=sin(J),[hx,hy]=S.hinge,G=S.legs,tb=tailBones(S),T=S.tail,cutX=T.x-.10;
 {const l=hypot(...E.a);E.in??=E.mound*.5/l;}const lip=(x,z)=>S.lip[0]+S.lip[1]*(x-S.lip[2])**2+S.lip[3]*z*z/(1+z*z/.03);
 const headAt=(x,y,z)=>loft(H,x,y,z,S.pinch);
 const crest=S.crest?S.crest.map(([x,r])=>({a:[x,B.top(x)+r*.22,0],r})):null;
 const spines=S.spines?S.spines.map(([x,l],i)=>({a:[x,B.top(x)-.012,0],b:[x-l*.70,B.top(x)-.012+l*1.02,0],r:.034-.0014*i})):null;
 // legs, mirrored in z
 const LD=[0,0,0],lp=q=>{const g=G,tl=g.toeLen,f=q.foot;return{hip:q.hip,knee:q.knee,an:[f[0]-.012,f[1]+.026,f[2]],o:[f[0]+tl*.85,f[1]-.002,f[2]+tl*.62],i:[f[0]+tl*.85,f[1]-.002,f[2]-tl*.50],hl:[f[0]-tl*.55,f[1]-.002,f[2]+.004]};},LG=[lp(G.f),lp(G.b)];
 const legD=(q,x,y,z)=>{const g=G,r=g.r;LD[0]=cone(x,y,z,q.hip,q.knee,r[0],r[1]);LD[1]=cone(x,y,z,q.knee,q.an,r[1],r[2]);
  const t=smin(cone(x,y,z,q.an,q.o,r[2]*.86,g.toe),cone(x,y,z,q.an,q.i,r[2]*.86,g.toe),.008);LD[2]=smax(smin(t,cone(x,y,z,q.an,q.hl,r[2]*.8,g.toe*.82),.02),-y,.012);};
 const F={},Ta=[T.x+.08,T.y+.01,0],Tb=[cutX,T.y,0],Tc=[cutX-.06,T.y,0],r1=tailR(S,(T.x-cutX)/T.len),r2=tailR(S,.1)*.9;
 function field(x,y,z){const az=abs(z);
  let body=loft(B,x,y,az,.18);const tl=cone(x,y,z,Ta,Tb,T.r*1.12,r1);
  // tail stub runs a little past the cut, thinner, so the swept tail tube covers it
  const st=cone(x,y,z,Tb,Tc,r2,.01);body=smin(smin(body,tl,.06),st,.004);
  // head: upper part, back part, and the jaw swung open around its hinge
  const up=smax(headAt(x,y,az),lip(x,az)-y-.010,.014),bk=smax(headAt(x,y,az),x-S.corner,.004),dx=x-hx,dy=y-hy,qx=hx+dx*cj-dy*sj,qy=hy+dx*sj+dy*cj;
  const hj=headAt(qx,qy,az),jw=smax(smax(hj,qy-lip(qx,az)-.010,.014),hx-.02-qx,.02);
  const mo=hypot(x-E.p[0]+E.a[0]*E.in,y-E.p[1]+E.a[1]*E.in,az-E.p[2]+E.a[2]*E.in)-E.mound;
  let hd=min(smin(up,mo,.035),bk);F.up=min(up,bk,mo);F.jaw=jw;hd=smin(hd,jw,x<S.corner?.03:.001);
  F.qx=qx;F.qy=qy;F.head=hd;F.body=body;let d=smin(body,hd,.035);
  let cr=9;if(crest)for(const c of crest){const ex=x-c.a[0],ey=y-c.a[1],q=hypot(ex,ey,z*1.75)-c.r;if(q<cr)cr=smin(cr,q,.004);}
  if(spines)for(const c of spines){const q=cone(x,y,z*1.25,c.a,c.b,c.r,.0065)*.9;cr=smin(cr,q,.006);}
  F.crest=cr;d=smin(d,cr,crest?.010:.012);
  let lg=9;for(let k=0;k<2;k++){legD(LG[k],x,y,az);const a=LD[0],b=LD[1],c=LD[2],l=smin(smin(a,b,.02),c,.022);if(l<lg){lg=l;F.k=k;F.a=a;F.b=b;F.c=c;}}
  F.leg=lg;return smin(d,lg,G.k);}

 // ---- polygonise (surface nets on a stretched grid, finer at the head)
 const h=S.h*coarse,axis=(a,b,f)=>{const l=[a];while(l[l.length-1]<b)l.push(l[l.length-1]+f(l[l.length-1]));return l;};
 const top=(S.crest?.78:.92),xs=axis(cutX-.13,S.head[0][0]+.03,x=>x>S.corner-.12?h*.84:x>0?h*lerp(1.3,.84,ss(0,S.corner-.12,x)):h*1.3),ys=axis(-.045,top,y=>h*(y<.09?.74:1)),zh=axis(h*.42,.262,z=>h*.92),zs=[...zh.map(v=>-v).reverse(),...zh];
 const nx=xs.length,ny=ys.length,nz=zs.length,hz=zh.length,D=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
 // blocks far from the skin are filled from one sample
 const BK=4;for(let k0=0;k0<hz;k0+=BK)for(let j0=0;j0<ny;j0+=BK)for(let i0=0;i0<nx;i0+=BK){const i1=min(nx-1,i0+BK-1),j1=min(ny-1,j0+BK-1),k1=min(hz-1,k0+BK-1),dx=(xs[i1]-xs[i0])/2,dy=(ys[j1]-ys[j0])/2,dz=(zh[k1]-zh[k0])/2,m=field(xs[i0]+dx,ys[j0]+dy,zh[k0]+dz),far=abs(m)>hypot(dx,dy,dz)*1.35+h;
  for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const v=far?m:field(xs[i],ys[j],zh[k]);D[id(i,j,hz+k)]=v;D[id(i,j,hz-1-k)]=v;}}
 const vid=new Int32Array(nx*ny*nz).fill(-1),P=[],Q=[];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let n=0,sx=0,sy=0,sz=0;const c=[];for(let m=0;m<8;m++)c.push(D[id(i+(m&1),j+(m>>1&1),k+(m>>2))]);
  const s=c.filter(v=>v<0).length;if(!s||s===8)continue;
  for(let a=0;a<8;a++)for(let b=1;b<8;b<<=1){if(a&b)continue;const e=a|b,va=c[a],vb=c[e];if((va<0)===(vb<0))continue;const t=va/(va-vb);sx+=(a&1)+(b===1?t:0);sy+=(a>>1&1)+(b===2?t:0);sz+=(a>>2)+(b===4?t:0);n++;}
  vid[id(i,j,k)]=P.length/3;P.push(lerp(xs[i],xs[i+1],sx/n),lerp(ys[j],ys[j+1],sy/n),lerp(zs[k],zs[k+1],sz/n));}
 const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;Q.push(f?[a,b,c,d]:[d,c,b,a]);};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const v=D[id(i,j,k)]<0;
  if(v!==D[id(i+1,j,k)]<0)quad(vid[id(i,j-1,k-1)],vid[id(i,j,k-1)],vid[id(i,j,k)],vid[id(i,j-1,k)],v);
  if(v!==D[id(i,j+1,k)]<0)quad(vid[id(i-1,j,k-1)],vid[id(i-1,j,k)],vid[id(i,j,k)],vid[id(i,j,k-1)],v);
  if(v!==D[id(i,j,k+1)]<0)quad(vid[id(i-1,j-1,k)],vid[id(i,j-1,k)],vid[id(i,j,k)],vid[id(i-1,j,k)],v);}
 const n=P.length/3,nb=Array.from({length:n},()=>[]);for(const q of Q)for(let e=0;e<4;e++){const a=q[e],b=q[(e+1)&3];nb[a].push(b);nb[b].push(a);}
 const g=[0,0,0],grad=(x,y,z,e=.0025)=>{const d1=field(x+e,y-e,z-e),d2=field(x-e,y-e,z+e),d3=field(x-e,y+e,z-e),d4=field(x+e,y+e,z+e);g[0]=(d1-d2-d3+d4)/(4*e);g[1]=(-d1-d2+d3+d4)/(4*e);g[2]=(-d1+d2-d3+d4)/(4*e);return g;};
 const snap=()=>{for(let i=0;i<n;i++)for(let r=0;r<2;r++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],d=field(x,y,z);grad(x,y,z);const l=g[0]*g[0]+g[1]*g[1]+g[2]*g[2]||1,m=clamp(d/max(l,.4),-h*.5,h*.5);P[i*3]-=g[0]*m;P[i*3+1]-=g[1]*m;P[i*3+2]-=g[2]*m;}};
 const relax=()=>{const O=P.slice();for(let i=0;i<n;i++){let a=0,b=0,c=0;const l=nb[i];for(const q of l){a+=O[q*3];b+=O[q*3+1];c+=O[q*3+2];}const m=l.length;if(!m)continue;const x=O[i*3],y=O[i*3+1],z=O[i*3+2];grad(x,y,z);const gl=hypot(...g)||1,nxx=g[0]/gl,nyy=g[1]/gl,nzz=g[2]/gl;let dx=a/m-x,dy=b/m-y,dz=c/m-z;const w=dx*nxx+dy*nyy+dz*nzz;P[i*3]+=(dx-w*nxx)*.5;P[i*3+1]+=(dy-w*nyy)*.5;P[i*3+2]+=(dz-w*nzz)*.5;}};
 snap();relax();snap();
 // ---- normals, occlusion, paint masks, weights
 const NB=S.scarf?SCARF+2*SC:SCARF,W=new Float32Array(n*NB),N=new Float32Array(n*3),A=new Float32Array(n*4),M=new Float32Array(n*4),RM=new Uint8Array(n);
 const sig=(x,k)=>1/(1+exp(-x/k));
 for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],o=i*NB;grad(x,y,z);const l=hypot(...g)||1,a=g[0]/l,b=g[1]/l,c=g[2]/l;N.set([a,b,c],i*3);
  let ao=0,w=1,tot=0;for(let s=1;s<=4;s++){const e=.018*s*s**.35;ao+=w*clamp((e-field(x+a*e,y+b*e,z+c*e))/e);tot+=w;w*=.72;}ao=1-clamp(ao/tot*1.05);
  field(x,y,z);const {head,body,leg,crest:cr,k,a:la,b:lb,c:lc,up,jaw,qx,qy}=F,side=z>0?0:1;
  const wl=sig(min(body,head)-leg,.022),wh=sig(body-head,.030)*(1-wl),wb=1-wl-wh;
  const c1=ss(-.13,.13,x);W[o+CHEST]+=wb*c1;let hp=wb*(1-c1);
  const t0=ss(T.x+.10,T.x-.06,x);W[o+HIP]+=hp*(1-t0);if(t0>0){const w3=tailW(tb,x);for(const[bi,bw]of w3)W[o+bi]+=hp*t0*bw;}
  let j=x>hx-.03?sig(up-jaw,.012):0;if(x<S.corner)j*=ss(hx-.05,S.corner-.01,x+(hy-y)*.25);W[o+JAW]+=wh*j;W[o+HEAD]+=wh*(1-j);
  const bL=LEG+(k*2+side)*3,m=min(la,lb,lc),e1=exp(-(la-m)/.014),e2=exp(-(lb-m)/.014),e3=exp(-(lc-m)/.010),es=e1+e2+e3;W[o+bL]+=wl*e1/es;W[o+bL+1]+=wl*e2/es;W[o+bL+2]+=wl*e3/es;
  {const ly=j>.5?qy-lip(qx,abs(z)):lip(x,abs(z))-y,ih=j>.5?headAt(qx,qy,abs(z)):headAt(x,y,abs(z));if(x>S.corner-.03&&wh>.3&&ly>-h*.75&&ih>-h*.85)RM[i]=1;}
  // masks: sweep place, crest edge, head edge, leg edge / inside of mouth, occlusion, jaw side
  const inHead=j>.5?headAt(qx,qy,abs(z)):headAt(x,y,abs(z));
  A.set([0,clamp((min(body,head)-cr)*20,-1,1),clamp((body-head)*12,-1,1),clamp((min(body,head)-leg)*14,-1,1)],i*4);
  M.set([0,x>S.corner-.03&&wh>.3?ss(-.004,-.020,inHead):0,ao,j],i*4);}
 for(let r=0;r<3;r++){const O=W.slice();for(let i=0;i<n;i++){const l=nb[i],m=l.length;if(!m)continue;for(let b=0;b<NB;b++){let s=0;for(const q of l)s+=O[q*NB+b];W[i*NB+b]=lerp(O[i*NB+b],s/m,.6);}}
  const Oa=M.slice();for(let i=0;i<n;i++){if(!nb[i].length)continue;let s=0;for(const q of nb[i])s+=Oa[q*4+2];M[i*4+2]=lerp(Oa[i*4+2],s/nb[i].length,.5);}}
 // lips must not lose their jaw weight to the smoothing
 for(let i=0;i<n;i++){const j=M[i*4+3],x=P[i*3];if(x>S.corner+.01){const o=i*NB,s=W[o+HEAD]+W[o+JAW];W[o+JAW]=s*(j>.5?1:0);W[o+HEAD]=s-W[o+JAW];}}

 // the lips: ease the rim into one clean curve and give it normals from its own faces
 for(let r=0;r<7;r++){const O=P.slice();for(let i=0;i<n;i++)if(RM[i]&&nb[i].length){let a=0,b=0,c=0,m=0;for(const q of nb[i]){const w=RM[q]?2:1;a+=O[q*3]*w;b+=O[q*3+1]*w;c+=O[q*3+2]*w;m+=w;}P[i*3]=lerp(O[i*3],a/m,.5);P[i*3+1]=lerp(O[i*3+1],b/m,.5);P[i*3+2]=lerp(O[i*3+2],c/m,.5);}}
 {const fn=new Float32Array(n*3);for(const[a,b,c,d]of Q){const ux=P[c*3]-P[a*3],uy=P[c*3+1]-P[a*3+1],uz=P[c*3+2]-P[a*3+2],vx=P[d*3]-P[b*3],vy=P[d*3+1]-P[b*3+1],vz=P[d*3+2]-P[b*3+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const q of[a,b,c,d]){fn[q*3]+=x;fn[q*3+1]+=y;fn[q*3+2]+=z;}}
  for(let i=0;i<n;i++)if(RM[i]){const l=hypot(fn[i*3],fn[i*3+1],fn[i*3+2])||1;for(let c=0;c<3;c++)N[i*3+c]=fn[i*3+c]/l;}}
 // ---- gather everything into one geometry
 const o={pos:[],nor:[],rest:[],a:[],m:[],si:[],sw:[],idx:[]};
 const len=S.length,sOf=x=>(S.head[0][0]-x)/len;
 const put=(p,nn,rest,a,m,ws)=>{const v=o.pos.length/3;o.pos.push(...p);o.nor.push(...nn);o.rest.push(...rest);o.a.push(...a);o.m.push(...m);ws.sort((u,v)=>v[1]-u[1]);let s=0;for(let i=0;i<4;i++)s+=ws[i]?ws[i][1]:0;for(let i=0;i<4;i++){o.si.push(ws[i]?ws[i][0]:0);o.sw.push(ws[i]?ws[i][1]/s:0);}return v;};
 for(let i=0;i<n;i++){const p=[P[i*3],P[i*3+1],P[i*3+2]],ws=[];for(let b=0;b<NB;b++)if(W[i*NB+b]>.004)ws.push([b,W[i*NB+b]]);
  // rest = where this point sits once the mouth is closed
  const jw=W[i*NB+JAW],an=J*jw,dx=p[0]-hx,dy=p[1]-hy,ca=cos(an),sa=sin(an),rest=[hx+dx*ca-dy*sa,hy+dx*sa+dy*ca,p[2]];
  A[i*4]=sOf(rest[0]);put(p,[N[i*3],N[i*3+1],N[i*3+2]],rest,[...A.subarray(i*4,i*4+4)],[...M.subarray(i*4,i*4+4)],ws);}
 for(const q of Q){const d=(a,b)=>(P[a*3]-P[b*3])**2+(P[a*3+1]-P[b*3+1])**2+(P[a*3+2]-P[b*3+2])**2;const[a,b,c,e]=q;if(d(a,c)<d(b,e))o.idx.push(a,b,c,a,c,e);else o.idx.push(b,c,e,b,e,a);}
 const bodyTris=o.idx.length/3;
 // ---- tail: swept tube that takes over from the stub
 {const R=coarse>1?34:46,K=12,u0=(T.x-cutX)/T.len,st=o.pos.length/3;for(let i=0;i<=R;i++){const u=lerp(u0,1,(i/R)**.92),x=T.x-u*T.len,r=tailR(S,u)+(i===0?-.0005:0);for(let j=0;j<=K;j++){const a=j/K*PI*2,cy=sin(a),cz=cos(a),rr=i===R?r*.75:r;
   const sl=(T.r-T.tip)/T.len*.9;put([x,T.y+cy*rr,cz*rr],[-sl,cy,cz],[x,T.y+cy*rr,cz*rr],[sOf(x),-1,-1,-1],[0,0,1,0],tailW(tb,x));}}
  for(let i=0;i<R;i++)for(let j=0;j<K;j++){const a=st+i*(K+1)+j,b=a+K+1;o.idx.push(a,a+1,b,b,a+1,b+1);}
  const x=T.x-T.len,r=T.tip,c0=o.pos.length/3;for(let i=1;i<=2;i++){const f=i===1?.42:.0,e=i===1?.62:.85;for(let j=0;j<=K;j++){const a=j/K*PI*2;put([x-r*e,T.y+sin(a)*r*f,cos(a)*r*f],[-(i===1?.7:1),sin(a)*f,cos(a)*f],[x-r*e,T.y,0],[sOf(x),-1,-1,-1],[0,0,1,0],tailW(tb,x));}}
  const last=st+R*(K+1);for(let j=0;j<K;j++){o.idx.push(last+j,last+j+1,c0+j,c0+j,last+j+1,c0+j+1);o.idx.push(c0+j,c0+j+1,c0+K+1+j);}}
 // ---- eyes: turning turrets, socket rim and ball in one lathe. rest = place on the eye in turret radii
 {const pr=[[1.04,-.55],[1.05,-.22],[1.02,.04],[.965,.22],[.90,.335],[.83,.395],[.765,.40],[.715,.365],[.69,.325],[.60,.455],[.46,.575],[.30,.655],[.15,.695],[0,.708]],K=coarse>1?18:24;
  for(let s=0;s<2;s++){const f=eyeFrame(S,s),st=o.pos.length/3;for(let i=0;i<pr.length;i++){const p0=pr[max(0,i-1)],p1=pr[min(pr.length-1,i+1)];let tr=p1[0]-p0[0],th=p1[1]-p0[1];if(i>=9){const q=pr[i];tr=-(q[1]+.13);th=q[0];/* ball centre below the rim */const L=hypot(tr,th);tr/=L;th/=L;}const L=hypot(tr,th)||1,nr=th/L,nh=-tr/L;
    for(let j=0;j<=K;j++){const a=j/K*PI*2,cu=cos(a),cv=sin(a),[r,hh]=pr[i],R=E.r,p=[0,0,0],nn=[0,0,0];for(let c=0;c<3;c++){p[c]=f.p[c]+R*(f.u[c]*cu*r+f.v[c]*cv*r+f.w[c]*hh);nn[c]=f.u[c]*cu*nr+f.v[c]*cv*nr+f.w[c]*nh;}
     put(p,nn,[cu*r,cv*r,hh],[sOf(f.p[0]),0,0,0],[1+s,0,i<2?.55:i===8?.42:i===7?.7:1,0],[[EYE+s,1]]);}}
   for(let i=0;i<pr.length-1;i++)for(let j=0;j<K;j++){const a=st+i*(K+1)+j,b=a+K+1;if(s===0)o.idx.push(a,a+1,b,b,a+1,b+1);else o.idx.push(a,b,a+1,b,b+1,a+1);}}}
 let scarf=null;if(S.scarf)scarf=addScarf(S,B,H,put,o);
 const geo=new THREE.BufferGeometry(),f=(k,a,s,C=THREE.Float32BufferAttribute)=>geo.setAttribute(k,new C(a,s));
 f('position',o.pos,3);f('normal',o.nor,3);f('aRest',o.rest,3);f('aA',o.a,4);f('aM',o.m,4);f('skinIndex',o.si,4,THREE.Uint8BufferAttribute);f('skinWeight',o.sw,4);geo.setIndex(o.idx);
 // bind positions of all bones
 const bind=[];bind[HIP]=[...S.hipP,0];bind[CHEST]=[...S.chestP,0];bind[HEAD]=[...S.neck,0];bind[JAW]=[hx,hy,0];for(let s=0;s<2;s++)bind[EYE+s]=eyeFrame(S,s).p;
 for(let k=0;k<4;k++){const q=k<2?G.f:G.b,z=k&1?-1:1;[q.hip,q.knee,[q.foot[0]-.012,q.foot[1]+.026,q.foot[2]]].forEach((p,i)=>bind[LEG+k*3+i]=[p[0],p[1],p[2]*z]);}
 for(let i=0;i<TAILS;i++)bind[TAIL+i]=[tb.X[i],T.y,0];if(scarf)scarf.bind.forEach((p,i)=>bind[SCARF+i]=p);
 return{geo,bind,tail:tb,scarf,tris:o.idx.length/3,bodyTris,top:B.top};}

function tailW(tb,x){ // smooth weights along the tail
 const X=tb.X;let i=0;while(i<TAILS-1&&x<X[i+1])i++;const t=clamp((X[i]-x)/tb.L[i]),a=.5*(1-t)*(1-t),c=.5*t*t,b=1-a-c,w=[];w.push([TAIL+max(0,i-1),a],[TAIL+i,b],[TAIL+min(TAILS-1,i+1),c]);return x>=X[0]?[[TAIL,1]]:w.reduce((l,q)=>{const e=l.find(v=>v[0]===q[0]);e?e[1]+=q[1]:l.push(q);return l;},[]);}

export function eyeFrame(S,s){const z=s?-1:1,E=S.eye,w=new THREE.Vector3(E.a[0],E.a[1],E.a[2]*z).normalize(),u=new THREE.Vector3(1,0,0).addScaledVector(w,-w.x).normalize(),v=new THREE.Vector3().crossVectors(w,u);if(v.y<0)v.negate();
 // keep "up" as level as it can be
 const up=new THREE.Vector3(0,1,0).addScaledVector(w,-w.y).normalize();v.copy(up);u.crossVectors(v,w);if(u.x<0)u.negate();
 return{p:[E.p[0]+w.x*E.push,E.p[1]+w.y*E.push,E.p[2]*z+w.z*E.push],u:u.toArray(),v:v.toArray(),w:w.toArray()};}

// the leaf-fibre scarf: a rolled wrap round the neck and two frayed ends on their own bones
function addScarf(S,B,H,put,o){const cx=.262,cy=.475,ry=.168,rz=.128,K=26,Q=10,st=o.pos.length/3,rows=[];
 const cen=a=>[cx-.045*sin(a)+.008*sin(a*3+1),cy+ry*sin(a),rz*cos(a)*(1+.05*sin(a*2))];
 for(let i=0;i<=K;i++){const a=i/K*PI*2,c=cen(a),c2=cen(a+.01),tx=c2[0]-c[0],ty=c2[1]-c[1],tz=c2[2]-c[2],L=hypot(tx,ty,tz),t=[tx/L,ty/L,tz/L],out=[0,sin(a)*rz,cos(a)*ry],ol=hypot(...out);out[1]/=ol;out[2]/=ol;
  const sd=[t[1]*out[2]-t[2]*out[1],t[2]*out[0]-t[0]*out[2],t[0]*out[1]-t[1]*out[0]];
  for(let j=0;j<=Q;j++){const b=j/Q*PI*2,wd=.058+.008*sin(a*2+.5),th=.034+.006*sin(a*5),fold=1+.22*sin(b*3+a*2),x=cos(b)*wd,y=sin(b)*th*fold,p=[0,1,2].map(q=>c[q]+sd[q]*x+out[q]*y),nl=[cos(b)*th,sin(b)*wd],nn=[0,1,2].map(q=>sd[q]*nl[0]+out[q]*nl[1]),l=hypot(...nn)||1;
   put(p,nn.map(v=>v/l),[a*.16,cos(b)*.5,0],[.24,0,0,0],[3,0,.8+.2*sin(b),0],[[CHEST,.55],[HEAD,.45]]);}}
 for(let i=0;i<K;i++)for(let j=0;j<Q;j++){const a=st+i*(Q+1)+j,b=a+Q+1;o.idx.push(a,b,a+1,b,b+1,a+1);}
 const bind=[],seg=.056,root=[.165,.640,.070];
 // knot
 {const s=o.pos.length/3,U=8,V=6;for(let i=0;i<=V;i++)for(let j=0;j<=U;j++){const a=i/V*PI,b=j/U*PI*2,n=[sin(a)*cos(b),cos(a),sin(a)*sin(b)];put([root[0]+.008+n[0]*.040,root[1]+n[1]*.034,root[2]-.004+n[2]*.032],n,[.1+a*.1,n[0]*.5,0],[.24,0,0,0],[3,0,.95,0],[[CHEST,.55],[HEAD,.45]]);}
  for(let i=0;i<V;i++)for(let j=0;j<U;j++){const a=s+i*(U+1)+j,b=a+U+1;o.idx.push(a,b,a+1,b,b+1,a+1);}}
 for(let e=0;e<2;e++){const n=SC*2,L=seg*SC*(e?.80:1),z0=root[2]-e*.012,y0=root[1]-e*.012;for(let i=0;i<SC;i++)bind.push([root[0]-i*L/SC,y0,z0]);const s=o.pos.length/3;
  // a flat ribbon with rounded edges: 6 points round
  const sec=[[-1,0],[-.75,1],[.75,1],[1,0],[.75,-1],[-.75,-1]];
  for(let i=0;i<=n;i++){const u=i/n,x=root[0]-u*L,w=lerp(.022,.046,ss(0,.45,u))*(1-.86*ss(.72,1,u)**1.4),th=.0075;for(let j=0;j<=6;j++){const q=sec[j%6],jag=0;const f=u*SC,bi=min(SC-1,f|0),t=f-bi,b0=SCARF+e*SC;
    const ws=[[b0+bi,t<.5?.5+t:1.5-t]];const ot=t<.5?bi-1:bi+1,ov=1-ws[0][1];if(ot>=0&&ot<SC)ws.push([b0+ot,ov]);
    put([x+jag,y0+q[0]*w,z0+q[1]*th],[0,q[0]*.5*(q[1]?.3:1),q[1]||.01],[u*(e?.8:1),q[0]*.5,1],[.24,0,0,0],[3,0,1,0],ws);}}
  for(let i=0;i<n;i++)for(let j=0;j<6;j++){const a=s+i*7+j,b=a+7;o.idx.push(a,a+1,b,b,a+1,b+1);}}
 return{bind,seg:[seg,seg*.8],root};}
