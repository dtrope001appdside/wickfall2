// What carries Ziki: a mine cart, a leaf or a shield on racing water, a sky ray. It waits at the start of its stretch, Ziki leaps on,
// and at the end it goes its own way. All of it stands in the scene (Ziki at the origin, -z ahead).
import * as THREE from 'three';
import {mat,raw,u} from '../../gfx/shade.js';
import {clamp,smooth,damp} from '../../core/util.js';
import {heightAt,fwd,right} from '../path.js';
import {Geo,C,M,mix,mul,noise,sat,sm,V,TAU,pts,poly,build,GOLD,CREAM,INK,chev,hoop} from './kit.js';
import {bk,both,stud,wing,lantern,IR,BL,WOOD,BRASS,MOSS,MOSD,PLUM} from './dangers.js';
import {BEND,pre,FOG} from './glow.js';
import {star,plate} from './items.js';
const {sin,cos,PI,max,min,abs}=Math;
const E1=[C('#38b6c8'),C('#14708c'),C('#08303f')];
// ---- the cart. Its floor is 0.5 m up, the back wall is low so that Ziki stays in sight
const cartGeo=()=>build(G=>{const ring=(w,l,y,c,k=1)=>{const o=[],n=[[-w,-l],[-w*.6,-l*1.1],[w*.6,-l*1.1],[w,-l],[w,l],[w*.6,l*1.06],[-w*.6,l*1.06],[-w,l]];for(const[x,z]of n)o.push(G.v(x,y-(z>0?.16*sm(0,l,z)*(y>.6?1:0):0)+(z<0&&y>.6?.16:0),z,x*k,.15,z*k,c,.5,.5));return o;},sew=(a,b)=>{for(let i=0;i<8;i++){const j=(i+1)%8;G.q(a[i],a[j],b[j],b[i]);}};
  const a=ring(.55,.85,.3,E1[2]),b=ring(.7,1.02,.62,E1[1]),c=ring(.84,1.2,1.0,E1[0]);sew(a,b);sew(b,c);const d=ring(.76,1.1,1.0,mul(WOOD[1],.7),-1),e=ring(.5,.8,.44,mul(WOOD[2],.6),-1);sew(d,e);const f=G.v(0,.44,0,0,1,0,WOOD[2]);for(let i=0;i<8;i++)G.t(f,e[i],e[(i+1)%8]);
  const rim=[[-.8,1.16,-1.15],[-.48,1.18,-1.28],[.48,1.18,-1.28],[.8,1.16,-1.15],[.8,.86,1.15],[.48,.84,1.24],[-.48,.84,1.24],[-.8,.86,1.15],[-.8,1.16,-1.15]];for(let i=0;i<8;i++)G.tube(pts([rim[i],rim[i+1]]),()=>.075,{rad:6,seg:1,c:(t,an,ny)=>mul(GOLD,.75+.4*sat(ny))});
  for(const y of[.5])both(s=>G.in(M(s*.68,y,0,0,0,-s*.42),q=>q.box(.07,.09,1.9,GOLD)));for(const z of[-.6,0,.6])both(s=>G.in(M(s*.75,.68,z,0,0,-s*.36),q=>q.box(.08,.6,.12,BRASS)));
  // the back: a gold sun; the prow: a horned head that looks ahead
  G.in(M(0,.62,1.2,-.16,0,0),q=>{plate(q,star(.27,.13),-.02,.05,[1.9,1.3,.4],GOLD,1);q.in(M(0,0,-.02,PI/2,0,0),z=>z.lathe([[.34,-.02],[.34,.03],[.28,.05]],{rad:16,c:()=>GOLD}));});both(s=>{poly(G.in(M(0,0,0),()=>{}),[[s*.38,.5],[s*.6,.5],[s*.66,.72],[s*.42,.72]],1.15,[1.9,.35,.2]);});
  G.in(M(0,.85,-1.42),q=>{q.lump({r:[.3,.28,.36],d:2,amp:.05,c:k=>mix(BRASS,GOLD,k)});both(s=>q.tube(pts([[s*.2,.16,0],[s*.48,.42,.02],[s*.44,.78,-.12]]),t=>.09*(1-t*.8),{rad:6,seg:6,c:t=>mix(BRASS,CREAM,t)}));});
  both(s=>{G.tube(pts([[s*.86,1.1,-1.0],[s*1.06,1.55,-1.02],[s*.98,1.72,-1.04]]),()=>.035,{rad:5,seg:5,c:()=>BRASS});lantern(G,s*.98,1.42,-1.04,.42,[2.2,1.35,.4],[2.2,1.1,.25],1,10);});for(const z of[-.62,.62])G.in(M(0,.27,z),q=>q.box(1.3,.12,.16,IR[1]));});
const wheelGeo=()=>build(G=>both(s=>G.in(M(s*.62,0,0,0,0,PI/2),q=>{q.lathe([[.1,-.09],[.3,-.09],[.36,-.05*s],[.36,.05*s],[.3,.09],[.1,.09]],{rad:14,ribs:.0,c:(k,a,ny,j)=>mix(IR[0],BRASS,(j%4)<1?.9:.1)});q.lathe([[0,-.14],[.11,-.12],[.11,.12],[0,.14]],{rad:7,c:()=>GOLD});})));
// ---- the leaf and the shield
const leafGeo=()=>build(G=>{const N=14,W=8,rows=[];for(const under of[0,1]){for(let i=0;i<=N;i++){const t=i/N,z=1.35-2.9*t,w=.82*Math.pow(sin(PI*Math.min(1,t*.86+.1)),.7)*(1-.35*t*t)+.02,row=[];for(let j=0;j<=W;j++){const q=j/W*2-1,y=.06+.42*Math.pow(abs(q),2.4)*(.5+.5*sin(PI*t))+.75*Math.pow(t,3.2)+.14*Math.pow(1-t,3)-(under?.04:0);const v=abs(q)<.09?1:abs(fract((abs(q)*.8+t*6))-.5)<.09?.6:0;row.push(G.v(q*w,y,z,-q*.8,under?-1:1,.15,mul(mix(mix(mul(MOSD,.6),mul(MOSS,.8),.15+.85*q*q),C('#d8e070'),v*.55),under?.5:1),.5,.5));}rows.push(row);}}
  for(const b of[0,N+1])for(let i=0;i<N;i++)for(let j=0;j<W;j++)G.q(rows[b+i][j],rows[b+i][j+1],rows[b+i+1][j+1],rows[b+i+1][j]);const e=[];for(let i=0;i<=8;i++){const a=i/8*4.4;e.push([0,.8+.32*sin(a)+.08*i*.4,-1.52-.34*(1-cos(a))+.1*i*.3]);}G.tube(pts(e),t=>.09*(1-t*.6),{rad:6,seg:16,c:t=>mix(MOSS,GOLD,t)});for(const s of[-1,1])for(let i=0;i<3;i++)G.in(M(s*.12,.02,1.3,-1.9,s*(.2+.3*i),0),q=>q.leaf({len:.7-.1*i,wid:.24,seg:2,c0:MOSD,c1:MOSS,s1:.2}));});
const fract=x=>x-Math.floor(x);
const discGeo=()=>build(G=>{G.lathe([[0,.1],[.7,.1],[1.0,.26],[1.12,.34],[1.16,.28],[.95,.04],[.5,-.1],[0,-.12]],{rad:24,c:(k,a,ny,j)=>k<.3?mul(BL[1],(j>>1)%2?.85:1.1):k<.45?mul(BL[0],1.05):mul(GOLD,.7+.4*sat(ny+.4))});G.in(M(0,.13,0,-PI/2,0,0),q=>plate(q,star(.62,.26),-.01,.02,[1.6,1.1,.3],GOLD,1));for(let i=0;i<8;i++){const a=i/8*TAU;G.in(M(cos(a)*1.02,.32,sin(a)*1.02),q=>q.lathe([[.09,0],[.06,.06],[0,.08]],{rad:7,u:2.02,c:()=>[2,.5,.3]}));}});
// ---- the sky ray: broad, soft, spotted with light, with a gold harness to hold on to
const T0=C('#101c5a'),T1=C('#2a62d8'),T2=C('#63e0f0');
const bodyGeo=()=>build(G=>{const N=16,Rr=12,rows=[];for(let i=0;i<=N;i++){const t=i/N,z=-1.75+3.3*t,w=.62*Math.pow(sin(PI*Math.min(1,.12+t*.86)),.75)+.03,h=.3*Math.pow(sin(PI*Math.min(1,.1+t*.88)),.7)+.02,row=[];for(let j=0;j<=Rr;j++){const a=j/Rr*TAU,x=cos(a),y=sin(a);const sp=y>.3&&noise(x*4+9,z*3.2)>.74?1:0;row.push(G.v(x*w,y*h*(y<0?.6:1),z,x,y*1.6,0,sp?mul(T2,1.7):mix(mix(T0,T1,sat(y*.6+.5)),CREAM,sm(-.2,-.9,y)*.7),sp?2.5:.5,.5));}rows.push(row);}for(let i=0;i<N;i++)for(let j=0;j<Rr;j++)G.q(rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]);
  both(s=>{G.tube(pts([[s*.34,.02,-1.55],[s*.42,.06,-2.05],[s*.24,.02,-2.35]]),t=>.11*(1-t*.5),{rad:6,seg:6,c:t=>mix(T1,T2,t)});G.in(M(s*.46,.18,-1.2),q=>q.lump({r:[.12,.11,.14],d:1,amp:0,c:()=>CREAM}));G.in(M(s*.52,.2,-1.26),q=>q.lump({r:[.07,.07,.08],d:1,amp:0,c:()=>INK}));});
  for(const z of[-.72,.5])G.in(M(0,0,z),q=>{const p=[];for(let i=0;i<=12;i++){const a=-.3+i/12*(PI+.6);p.push([cos(a)*.66,sin(a)*.34,0]);}q.tube(pts(p),()=>.05,{rad:5,seg:14,c:()=>GOLD});});G.in(M(0,.31,-.1,-PI/2+.02,0,0),q=>{q.lathe;plate(q,[[-.34,-.55],[.34,-.55],[.38,.45],[0,.62],[-.38,.45]],-.03,.03,C('#d8482c'),GOLD);});both(s=>G.tube(pts([[s*.5,.24,-.7],[s*.3,.42,-.5],[s*.12,.44,-.42]]),()=>.03,{rad:4,seg:5,c:()=>GOLD}));
  G.tube(pts([[0,.05,1.4],[0,.12,2.4],[.05,.02,3.5],[0,.1,4.6]]),t=>.12*(1-t*.88),{rad:6,seg:14,c:t=>mix(T1,T2,t),s:t=>t*.8});for(const e of[-1,1])G.in(M(0,.08,1.75,-1.3,e*.8,0),q=>q.leaf({len:.8,wid:.36,seg:2,c0:T1,c1:T2,s1:.2}));});
const wingGeo=(x0,x1,tip)=>build(G=>{const N=6,W=8,rows=[];for(const un of[0,1])for(let i=0;i<=N;i++){const x=x0+(x1-x0)*i/N,k=x/2.7,ch0=-1.25+1.15*k*k*.9+.25*k,ch1=1.05-.95*Math.pow(k,1.3)+.12*sin(k*9),row=[];for(let j=0;j<=W;j++){const q=j/W,z=ch0+(ch1-ch0)*q,y=(.14*(1-k)*sin(PI*Math.min(1,q+.12))+.03)*(un?-.6:1);const sp=!un&&noise(x*3.1,z*3.1)>.72&&q>.12&&q<.85;const ed=q<.07||q>.95||(tip&&i===N);row.push(G.v(x-x0,y,z,0,un?-1:1,0,ed?mul(T2,1.35):sp?mul(T2,1.6):un?mix(CREAM,T2,.5):mix(mix(T1,T0,sm(0,.8,1-q)*.65),T2,sm(.6,1,k)*.5),ed||sp?2.5:.5,.5));}rows.push(row);}for(const b of[0,N+1])for(let i=0;i<N;i++)for(let j=0;j<W;j++)G.q(rows[b+i][j],rows[b+i][j+1],rows[b+i+1][j+1],rows[b+i+1][j]);});
// ---- water of the chute: a skin over the whole stretch. aP: x across, metres along
const WAT=[['#0c6f78','#25c2b0','#e8fff4',0],['#8a1404','#ff5a0c','#ffe27a',1],['#2a2aa0','#28a8f0','#d8f4ff',.35],['#0a78c8','#35c8f0','#ffffff',0],['#123c50','#2f8ea0','#e2f6f8',0],['#2c1470','#8a48d8','#ffd6a0',.25]].map(a=>[...a.slice(0,3).map(h=>new THREE.Color(h)),a[3]]);
const waterMat=()=>raw(`attribute vec2 aP;uniform vec3 uCam;uniform vec2 uBend;uniform float uT;varying vec2 q;varying vec3 vW;void main(){q=aP;vec4 w=modelMatrix*vec4(position,1.);w.y+=.05*sin(aP.y*1.7+uT*9.)*(1.-abs(aP.x)*.2)+.04*sin(aP.y*.8+aP.x*2.+uT*6.);${BEND}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
`uniform sampler2D uPaint;uniform float uT,uHot;uniform vec3 a,b,f,uCam,uSkyL,uKeyC,uRimC;varying vec2 q;varying vec3 vW;${FOG}void main(){float D=uCam.z-vW.z;float s=q.y-uT*7.;float n=texture2D(uPaint,vec2(q.x*.13,s*.045)).g;float n2=texture2D(uPaint,vec2(q.x*.3+.4,s*.09-uT*.2)).r;float n3=texture2D(uPaint,vec2(q.x*.07+n*.12,q.y*.03-uT*.33)).r;
 float st=smoothstep(.5,.72,n*.55+n2*.5);float side=smoothstep(2.6,3.75,abs(q.x)+(n2-.5)*1.1);float foam=clamp(st*.85+side,0.,1.);vec3 c=mix(a,b,smoothstep(.3,.75,n3)*.75+.25*n2);
 if(uHot>.9){c=mix(a*.5,b*1.5,smoothstep(.34,.6,n3*.6+n*.45));c=mix(c,f*1.6,smoothstep(.6,.74,n*.5+n2*.5));c=mix(c,vec3(.12,.03,.03),smoothstep(.56,.66,n2*.6+n3*.4)*.75);}
 else{vec3 l=uSkyL*.8+uKeyC*.35+.12;c*=l*1.15;float g=smoothstep(.62,.7,n2*.6+n*.4);c=mix(c,f*(l+.2),foam);c+=uRimC*g*.55+b*uHot*.8;}
 vec4 fg=fogOf(vW,uCam);c=mix(c,fg.rgb,fg.a*(uHot>.9?.5:.9));gl_FragColor=vec4(c,1.);}`,{uHot:u(0),a:u(new THREE.Color()),b:u(new THREE.Color()),f:u(new THREE.Color())},{side:THREE.DoubleSide});
// ---- sheets of thrown water at the bow and the wake behind; also the light behind the ray's wings. uv.x across 0..1, uv.y along 0..1
const sheetMat=()=>raw(`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`uniform sampler2D uPaint;uniform float uT,uK;uniform vec3 uC;varying vec2 v;void main(){float n=texture2D(uPaint,vec2(v.x*.55,v.y*.7-uT*1.9)).g,n2=texture2D(uPaint,vec2(v.x*1.3+.3,v.y*1.4-uT*2.8)).r;float a=smoothstep(.35,.62,n*.55+n2*.55+(1.-v.x)*.32-.1)*smoothstep(1.,.55,v.y+ (n-.5)*.4)*smoothstep(0.,.06,v.y)*smoothstep(1.,.75,v.x+(n2-.5)*.5);gl_FragColor=vec4(uC*(.75+.6*n2)*a*uK,a*uK*.85);}`,{uK:u(1),uC:u(new THREE.Color('#ffffff'))},{...pre});
const bowGeo=()=>{const p=[],uv=[],ix=[],N=14,K=5;for(const s of[-1,1])for(let i=0;i<=N;i++)for(let j=0;j<=K;j++){const t=i/N,h=j/K,o=.12+1.0*Math.pow(t,.75),up=.75*sin(PI*Math.min(1,.18+t*.8))*h;p.push(s*(o+.55*h*h+.1*h),.05+up*(1-.25*h),-1.5+3.4*t+.2*h);uv.push(h,t);}const R=(N+1)*(K+1);for(const b of[0,R])for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=b+i*(K+1)+j;ix.push(a,a+1,a+K+2,a,a+K+2,a+K+1);}
 const b0=p.length/3;for(let i=0;i<=N;i++)for(let j=0;j<=6;j++){const t=i/N,x=(j/6*2-1);p.push(x*(.5+1.5*t),.07,.9+4.2*t);uv.push(min(1,abs(abs(x)-.55)/.45),t);}for(let i=0;i<N;i++)for(let j=0;j<6;j++){const a=b0+i*7+j;ix.push(a,a+1,a+8,a,a+8,a+7);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;};
const trailMat=()=>raw(`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`uniform float uT;varying vec2 v;void main(){float a=pow(max(0.,1.-abs(v.x-.5)*2.),2.)*pow(max(0.,1.-v.y),1.6)*(.7+.3*sin(v.y*30.-uT*30.));gl_FragColor=vec4(vec3(.45,1.2,1.5)*a,0.);}`,{},{...pre});

export function createRides(ctx,env,lights){const {scene,quality:q}=env,low=q==='low',own=[],mats=[];
 const M2=mat({shade:1,TRUE:1}),SW=mat({TRUE:1,SWAY:1,shade:1}),sheet=sheetMat(),wm=waterMat(),tr=trailMat();mats.push(M2,SW,sheet,wm,tr);
 const mesh=(g,m,p,cast=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=cast&&!low;o.receiveShadow=true;o.frustumCulled=false;own.push(g);p.add(o);return o;};
 const mk={cart(){const g=new THREE.Group();mesh(cartGeo(),M2,g);const wg=wheelGeo();g.userData.w=[-.62,.62].map(z=>{const w=mesh(wg,M2,g);w.position.set(0,.36,z);return w;});return g;},
  leaf(){const g=new THREE.Group();mesh(leafGeo(),M2,g);return g;},disc(){const g=new THREE.Group();const d=mesh(discGeo(),M2,g);d.scale.set(1,1,1.1);g.userData.d=d;return g;},
  flight(){const g=new THREE.Group();mesh(bodyGeo(),SW,g);const a=wingGeo(.35,1.55,false),b=wingGeo(1.55,2.75,true),tg=new THREE.PlaneGeometry(.22,5);tg.rotateX(-PI/2);tg.translate(1.15,0,2.6);{const uv=tg.attributes.uv,p=tg.attributes.position;for(let i=0;i<p.count;i++)uv.setY(i,(p.getZ(i)-.1)/5);}g.userData.w=[1,-1].map(s=>{const o=new THREE.Group(),i=new THREE.Group();o.scale.x=s;const r=new THREE.Group();r.position.x=.35;o.add(r);mesh(a,M2,r);i.position.x=1.2;r.add(i);mesh(b,M2,i);mesh(tg,tr,i,false);g.add(o);return[r,i];});return g;}};
 const have={},get=n=>have[n]||(have[n]=(()=>{const g=mk[n]();g.visible=false;scene.add(g);return g;})());
 // made before they are needed, one at a time, and drawn once deep below the picture, so that their shaders (shadow too) are ready. Gives back whether there is more to do
 let dry=null;const warm=()=>{if(dry){if(dry.position.y===-300)dry.visible=false;dry=null;}for(const n in mk)if(!have[n]){dry=get(n);dry.position.set(0,-300,0);dry.visible=true;return true;}if(!bow){bow=mesh(bowGeo(),sheet,scene,false);bow.renderOrder=5;bow.visible=false;}return false;};
 let bow=null;const waters=new Map();
 // the skin of water, made once for each chute
 function flow(S,root){const f=fwd(S.h),r=right(S.h),st=low?3:1.6,n=Math.ceil((S.len+6)/st),X=[-3.95,-3.2,-1.6,0,1.6,3.2,3.95],p=[],a=[],ix=[];for(let i=0;i<=n;i++){const s=-.4+i*st,y=heightAt(S,S.d0+max(0,min(S.len,s)));for(const x of X){const e=max(0,abs(x)-3.1);p.push(S.ox+f[0]*s+r[0]*x,y+.07+e*e*.35,S.oz+f[1]*s+r[1]*x);a.push(x,s);}}const W=X.length;for(let i=0;i<n;i++)for(let j=0;j<W-1;j++){const k=i*W+j;ix.push(k,k+1,k+W+1,k,k+W+1,k+W);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aP',new THREE.Float32BufferAttribute(a,2));g.setIndex(ix);const m=wm.clone();for(const k in wm.uniforms)if(!['a','b','f','uHot'].includes(k))m.uniforms[k]=wm.uniforms[k];const w=WAT[S.world];m.uniforms.a.value=w[0];m.uniforms.b.value=w[1];m.uniforms.f.value=w[2];m.uniforms.uHot.value=w[3];const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=false;root.add(o);waters.set(S,{o,dispose(){root.remove(o);g.dispose();m.dispose();}});}
 const craft=S=>S.kind==='chute'?(S.world%2?'disc':'leaf'):S.kind,RIDE=k=>k==='cart'||k==='chute'||k==='flight',SEAT={cart:.5,chute:.2,flight:.34};
 let cur=null,gone=null,flap=0,bank=0,hop=0,hopV=0,yaw=0,wasAir=false,fresh=9;
 const API={flow:(built,root)=>{for(const S of built.keys())if(S.kind==='chute'&&!waters.has(S))flow(S,root);for(const S of waters.keys())if(!built.has(S)){waters.get(S).dispose();waters.delete(S);}},
  WAT,seat:0,on:false,
  // called once a frame before Ziki is placed. Gives back where Ziki sits
  ride(kind,{T,dt,R,lean}){const S=R.sec,L=R.P.list,s=R.d-S.d0,i=L.indexOf(S);let out=null;API.on=false;
   let to=null,z=0,x=0,dy=0;
   if(RIDE(kind)){to=S;z=s<2.2?-(2.2-s):0;}else{const n=L[i+1],e=S.d0+S.len-R.d;if(n&&RIDE(n.kind)&&!S.turn&&e<85){to=n;z=-(e+2.2);x=-R.x*smooth((e-8)/22);dy=heightAt(n,n.d0+2.2)-heightAt(S,R.d);}}
   const name=to&&craft(to);if(cur&&cur!==name){if(!to){gone={n:cur,t:0,k:kind};}else get(cur).visible=false;cur=null;}
   if(to){const g=get(name);cur=name;if(gone&&gone.n===name)gone=null;const aboard=z===0,k=to.kind,air=aboard&&R.air,seat=SEAT[k];
    if(aboard&&!wasAir&&fresh>5){hopV=-3.2;fresh=0;}fresh+=dt;if(!aboard)fresh=9;
    if(aboard&&wasAir==='air'&&!R.air)hopV=-2.4;wasAir=aboard?(R.air?'air':'on'):false;hopV+=(-hop*190-hopV*13)*dt;hop+=hopV*dt;
    bank=damp(bank,aboard?lean:0,10,dt);const sl=aboard?Math.atan2(heightAt(S,min(R.d+1.4,S.d0+S.len))-heightAt(S,max(S.d0,R.d-1)),2.4):0;const duck=aboard&&R.slide>0;
    g.visible=true;g.position.set(x,(aboard?R.y:dy)+hop*.35,z);g.rotation.set(0,0,0,'YXZ');
    if(k==='cart'){const w=g.userData.w,rum=aboard&&!air?sin(T*47)*.008+sin(T*31)*.006:0;g.position.y+=rum;g.rotation.set(sl+(air?clamp(R.vy*.03,-.25,.3):0),-bank*.55,-bank*.75);for(const o of w)o.rotation.x-=(aboard?R.v*R.dip:0)*dt/.36;if(R.over==='fell'){const f=g.userData.f=(g.userData.f||0)+dt*2.2;g.position.y-=5*f*f;g.position.z-=min(1.4,f*2);g.rotation.x-=1.5*f;g.rotation.z+=.5*f;}else g.userData.f=0;/* the cart tips over the edge too */out={y:seat+hop*.35+rum-(duck?.04:0),pose:duck?'hide':air?'cheer':'idle'};}
    else if(k==='chute'){const bob=sin(T*7)*.035+sin(T*4.3)*.03;g.position.y+=.1+(air?0:bob);g.rotation.set(sl+(air?clamp(R.vy*.03,-.25,.35):.05*sin(T*5)),-bank*.8,-bank*.9+.05*sin(T*3.7));if(g.userData.d)g.userData.d.rotation.y=T*1.6;out={y:seat+.1+hop*.35+(air?0:bob),pose:duck?'slide':air?'leap':'cling'};
     if(!bow){bow=mesh(bowGeo(),sheet,scene,false);bow.renderOrder=5;}bow.visible=aboard;const c=WAT[to.world];sheet.uniforms.uC.value.copy(c[2]);sheet.uniforms.uK.value=aboard?(air?max(0,1-R.y*2):1):0;bow.position.set(0,.1,0);bow.rotation.set(sl,-bank*.6,-bank*.35);bow.scale.set(1+abs(bank)*.5,.85+abs(bank)*1.4+.1*sin(T*11)+max(0,-hop)*3,1);}
    else{const up=air&&R.vy>0?1:0;flap+=dt*(3.4+up*9+abs(bank)*5+(aboard?0:1.5));const a=sin(flap),b=sin(flap-1);g.userData.w.forEach(([r,o],j)=>{const e=(j?-1:1)*bank;r.rotation.z=.10+.30*a+e*.25;o.rotation.z=.06+.42*b+e*.3;r.rotation.x=-.1*cos(flap);});g.position.y+=-.06-.05*a;g.rotation.set(-.02+(air?clamp(R.vy*.03,-.3,.3):0)+sl*.6,-bank*.5,-bank*1.5);out={y:seat-.06-.05*a+hop*.35,pose:duck?'slide':air?'leap':'cling'};}
    API.on=aboard;
    // the leap aboard
    const from=5.4;if(!aboard){out=null;if(z>-from){const u1=1+z/from;out={y:sin(PI*(.08+u1*.92))*1.35+seat*u1+dy*u1,pose:'leap'};if(R.y>out.y)out.y=0;}}
    else if(s<2.2)out.y+=0;API.seat=out&&aboard?out.y:0;}
   else{API.seat=0;wasAir=false;if(bow)bow.visible=false;}
   if(to&&to.kind!=='chute'&&bow)bow.visible=false;
   // the ride goes its own way and Ziki lands on the feet again
   if(gone){gone.t+=dt;const t=gone.t,g=get(gone.n);g.visible=t<1.5;if(gone.n==='cart'){g.position.set(t*7.5,.9*sin(min(1,t*1.4)*PI)*1.6-t*t*2.2,-2-t*9);g.rotation.set(t*1.3,-t*1.7,-t*2.2);for(const o of g.userData.w)o.rotation.x-=dt*30;}else if(gone.n==='flight'){g.position.set(t*t*7,.2+t*t*6,-2-t*11);g.rotation.set(.5*smooth(t*2),-t*.8,-smooth(t*1.6)*1.0);flap+=dt*12;g.userData.w.forEach(([r,o])=>{r.rotation.z=.1+.5*sin(flap);o.rotation.z=.6*sin(flap-1);});}else{g.position.set(-t*7.5,1.9*sin(min(1,t*1.2)*PI),-1.5-t*7);g.rotation.set(t*5,t*3,t*4);}
    if(t<.5)out={y:sin(PI*min(1,.25+t*1.5))*1.0*(1-t*.6),pose:'leap'};if(t>=1.5){g.visible=false;gone=null;}}
   return out;},
  // little lights on the ride, drawn by the shared glow
  warm,
  shine(add,T,R){if(!cur)return;const g=get(cur);if(!g.visible)return;const p=g.position;if(cur==='cart'){for(const s of[-1,1])add(p.x+s*.98,p.y+1.42,p.z-1.04,1.5+.2*sin(T*13+s),0,.5,0,[1.7,.85,.2]);if(API.on&&!R.air)for(let i=0;i<(low?6:14);i++){const s=i%2?1:-1,t=fract(T*(2.6+(i%5)*.3)+i*.37),r=fract(i*.618);add(p.x+s*(.62+t*(.25+r*.9)),.06+t*(1-t)*(1.2+r*1.4),.62+t*(1.6+r*1.8),.1+.2*(1-t),2,1.5*(1-t),i+T*3,[2.4,1.3,.35]);}}
   else if((cur==='leaf'||cur==='disc')&&API.on&&!R.air){const c=WAT[R.sec.world][2],hot=WAT[R.sec.world][3]>.9;for(let i=0;i<(low?7:18);i++){const s=i%2?1:-1,t=fract(T*(1.9+(i%5)*.22)+i*.37),r=fract(i*.618);add(p.x+s*(.5+t*(1.1+r*.9)),.15+t*(1-t)*(2.4+r*1.8),-1.1+t*(2.6+r*1.6),.14+.34*t,hot?2:1,(1-t)*(hot?1.6:.75),i*1.7,hot?[2.4,1,.2]:[c.r,c.g,c.b]);}}},
  dispose(){for(const k in have)scene.remove(have[k]);if(bow)scene.remove(bow);for(const w of waters.values())w.dispose();for(const g of own)g.dispose();for(const m of mats)m.dispose();}};
 return API;}
