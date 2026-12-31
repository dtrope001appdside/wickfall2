// Everything in the world that Ziki can touch, catch, hide in or be seen by.
import * as THREE from 'three';
import {Geo,M,C,mix,mul,noise,sat,sm,rng,SHAPES} from './geo.js';
import {mat,raw,keepMask,u,U,AW} from './shade.js';
import {COLOURS,FOUND} from '../core/colours.js';
const V=THREE.Vector3,TAU=Math.PI*2;
const BARK=C('#6d4c3a'),BARKD=C('#3a2b2e'),BARKL=C('#a97a52'),MOSS=C('#7fae3c'),MOSSD=C('#3f7a3c'),LEAFC=C('#4fae4c'),LEAFD=C('#1f6a4a');
export const hexOf=c=>FOUND[c]||(String(c).startsWith('#')?c:COLOURS.green);
// each of the six colours has its own leaf, so a wall can be told apart without seeing colour at all
const WALL={green:'round',yellow:'fan',coral:'long',blue:'drop',pink:'heart',violet:'star'};
const near=hex=>{const a=C(hex);let b='green',m=9;for(const k in COLOURS){const c=C(COLOURS[k]),d=Math.hypot(a[0]-c[0],a[1]-c[1],a[2]-c[2]);if(d<m){m=d;b=k;}}return b;};
const cache=new Map(),keep=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k);};
let mats=null;const shared=()=>mats||(mats={bark:mat({BARK:1,shade:1,SWAY:1,one:1}),wet:mat({BARK:1,shade:1,SWAY:1,one:1,WET:1}),pale:mat({BARK:1,shade:1,SWAY:1,one:1,AWAKE:{u:AW,c:['#a5845c','#8f9c58','#9d8a5a']}}),leaf:mat({LEAF:1,SWAY:1,PIX:1,VEIN:1}),wall:mat({LEAF:1,SWAY:1,PIX:1,VEIN:1,shade:1,TRUE:1}),grow:t=>mat({LEAF:1,TRUE:1,SWAY:1,PIX:1,GROW:1,thru:t})});
const mesh=(g,m,layer=0,cast=false)=>{const o=new THREE.Mesh(g,m);o.layers.set(layer);o.castShadow=cast;o.receiveShadow=true;return o;};
const pal=hex=>{let c=C(hex);const L=c[0]*.3+c[1]*.56+c[2]*.14,k=Math.max(.94,Math.pow(.3/Math.max(.05,L),.42));c=mix(mul(c,k),[k*.3,k*.3,k*.3],k>1?.1:0);return{c,d:mul(mix(c,[c[2]*.5,c[1]*.45,c[2]*.9],.13),.46),l:mix(mul(c,1.45),[1,.96,.8],.24)};};

// the petals of a find: brown and black stay as dark as the real thing, and hardly any light shines through them
const dim=hex=>{const c=C(hex);return sat((.24-(c[0]*.3+c[1]*.56+c[2]*.14))/.1);};
const petals=hex=>{const q=dim(hex),p=pal(hex);if(!q)return p;const c=mul(C(hex),BROWN(hex)?1:2.1);return{c,d:mul(c,.55),l:mix(mul(c,1.35),[1,.92,.85],BROWN(hex)?.05:.10)};};
const BROWN=hex=>{const c=C(hex);return c[0]>c[2]*2;};
export const BARKS={wood:{d:BARKD,m:BARK,l:BARKL,moss:MOSS,mossD:MOSSD,leafD:LEAFD,leaf:LEAFC,mossK:1},pale:{cut:['#5f5d6e','#d9d8e4','#a5a4b6','#f4f3fa'],d:C('#6e6c7c'),m:C('#a9a8b6'),l:C('#e6e4ea'),moss:C('#d9d8e2'),mossD:C('#9a99a8'),leafD:C('#8f8f9f'),leaf:C('#dcdbe4'),mossK:.5},night:{cut:['#4c4168','#a99ad0','#7d6a94','#d6ccf4'],d:C('#2a2546'),m:C('#4c4168'),l:C('#7d6a94'),moss:C('#2fa58c'),mossD:C('#1b5b6e'),leafD:C('#17476a'),leaf:C('#2c8f86'),mossK:1},stone:{d:C('#3a3d55'),m:C('#6b6470'),l:C('#a08d86'),moss:C('#5fae52'),mossD:C('#2f7360'),leafD:C('#1f6658'),leaf:C('#4fae62'),mossK:1.2}};
let bark='wood';export const setBark=b=>{bark=BARKS[b]?b:'wood';};

// water gathers under wet bark, lets go and falls
let dripM=null;function drips(g,cu,r0,wet,len,r){const L=[],p=new V(),n=Math.round(len*2.6);for(let i=0;i<n;i++){cu.getPointAt((i+r())/n,p);if(wet.some(([a,b])=>p.x>a+.3&&p.x<b-.3))L.push(p.x,p.y-r0*(.9+r()*.12),p.z+(r()-.3)*r0*1.3,r()*50);}if(!L.length)return;const q=new THREE.InstancedBufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));q.setIndex([0,1,2,0,2,3]);q.setAttribute('a',new THREE.InstancedBufferAttribute(new Float32Array(L),4));q.instanceCount=L.length/4;
 dripM||(dripM=raw(`attribute vec4 a;uniform float uT;varying vec2 v;varying float f;void main(){v=position.xy;float t=fract(uT*(.42+.2*fract(a.w*7.))+a.w);float hang=smoothstep(0.,.45,t),fall=max(0.,t-.45);vec3 p=a.xyz+vec3(0.,-.05*hang-fall*fall*20.,0.);f=smoothstep(1.,.8,t);vec4 m=viewMatrix*vec4(p,1.);m.xy+=position.xy*vec2(.034,.045+min(fall*1.1,.32))*(.5+.5*hang);gl_Position=projectionMatrix*m;}`,`uniform vec3 uSkyL;varying vec2 v;varying float f;void main(){float r=length(v*vec2(1.,v.y>0.?1.:1.15));float a=smoothstep(1.,.55,r)*f;vec3 c=uSkyL*.9+vec3(.42,.55,.62);c+=smoothstep(.45,.1,length(v-vec2(-.25,-.25)))*.6;gl_FragColor=vec4(c,a*.85);}`,{},{transparent:true,depthWrite:false}));
 const m=new THREE.Mesh(q,dripM);m.frustumCulled=false;m.renderOrder=4;g.add(m);}
export function branch(points,radius=.35,o={}){const g=new THREE.Group(),B=BARKS[o.bark||bark],r0=radius,P=points.map(p=>new V(p.x,p.y-r0,p.z||0));const r=rng(Math.round(P[0].x*31+P[0].y*17+P.length*7)+3);
 if(P.length<2)P.push(P[0].clone().add(new V(1,0,0)));
 const a=P[0],b=P[P.length-1],L0=P[1].clone().sub(a).normalize(),L1=b.clone().sub(P[P.length-2]).normalize();const ext=.5;
 const all=[a.clone().addScaledVector(L0,-ext).add(new V(0,-.07,0)),...P,b.clone().addScaledVector(L1,ext).add(new V(0,-.05,0))];const cu=new THREE.CatmullRomCurve3(all,false,'centripetal'),len=cu.getLength(),e0=ext/len;
 const G=new Geo(),sd=r()*40;const R=(t,an)=>{const e=Math.min(sm(0,e0*1.25,t),sm(0,e0*1.25,1-t));const top=Math.max(0,Math.cos(an));const kn=noise(t*len*.9+sd,Math.cos(an)*1.3+5,Math.sin(an)*1.3)*.34*(1-top)+Math.max(0,noise(t*len*.45+sd,7,3)-.62)*.9*(1-top);return r0*(.80+.2*e)*(1+kn);};
 const cm=(t,an,ny,p)=>{const n=noise(p.x*1.1+sd,p.z*2+an,p.y);let c=mix(B.d,B.m,sat(.35+ny*.6+n*.4));c=mix(c,B.l,sat((n-.45)*1.3)*sat(.4+ny));const m=sm(.18,.75,ny+(n-.5)*1.1)*B.mossK;return mix(c,mix(B.mossD,B.moss,sat(ny*.8+n*.5-.1)),Math.min(1,m));};
 const seg=Math.min(48,Math.max(10,Math.round(len*2.2)));G.tube(all,R,{rad:10,seg,c:cm,curve:cu,uv:[2,1],cap:false});
 // both ends are sawn on a slant that faces the light and the player: pale wood with rings, so a gap reads as a gap
 const N0=G.s.length;for(const e of[0,1]){const k=e?1:-1,D=new V(k*.62,.16,.77).normalize(),c0=cu.getPointAt(e),q=new V(),at=e?N0-11:0;for(let i=0;i<N0;i++){if(Math.abs(G.p[i*3]-c0.x)>r0*2.2)continue;q.set(G.p[i*3],G.p[i*3+1],G.p[i*3+2]).sub(c0);const d=q.dot(D);if(d>0)G.p[i*3]-=d/D.x;else if(i>=at&&i<at+11)G.p[i*3]-=d/D.x;}
  const rim=[];for(let j=0;j<=10;j++){const i=at+j;rim.push(new V(G.p[i*3],G.p[i*3+1],G.p[i*3+2]));}const ce=rim.slice(0,10).reduce((s,v)=>s.add(v),new V()).multiplyScalar(.1).addScaledVector(D,.02),ring=(f,c)=>rim.map(v=>{q.lerpVectors(ce,v,f);return G.v(q.x,q.y,q.z,D.x,D.y,D.z,c,2.5,.5);}),cut=B.cut||['#7d5638','#f2cf96','#c99a62','#ffe3b0'],K=cut.map(C);
  const O=[ring(1.02,K[0]),ring(.9,K[1]),ring(.66,K[1]),ring(.6,K[2]),ring(.38,K[1]),ring(.32,K[2])],m=G.v(ce.x,ce.y,ce.z,D.x,D.y,D.z,K[3],2.5,.5);for(let i=0;i<10;i++){for(let o=0;o<O.length-1;o++)e?G.q(O[o][i],O[o][i+1],O[o+1][i+1],O[o+1][i]):G.q(O[o][i+1],O[o][i],O[o+1][i],O[o+1][i+1]);e?G.t(O[5][i],O[5][i+1],m):G.t(O[5][i+1],O[5][i],m);}}
 // limbs that go back into the trees, so that no branch hangs in the air
 const lim=(t,dx)=>{const p=cu.getPointAt(t);G.tube([p.clone().add(new V(0,-r0*.25,-.1)),p.clone().add(new V(dx*.35,-1.5-r0,-1.9)),p.clone().add(new V(dx,-6,-4)),p.clone().add(new V(dx*1.3,-19,-6))],(q)=>r0*(.66+1.5*q),{rad:8,seg:10,c:(q,an,ny)=>mix(mix(B.d,B.m,sat(.4+ny*.6)),B.mossD,sat(ny*.7)*.7),uv:[2,1],cap:false});};
 lim(.36,-1.6);if(len>11)lim(.74,1.8);
 // tufts of moss and grass, sprigs, hanging moss
 const p=new V(),T=new V(),n=Math.round(len*2.1);
 for(let i=0;i<n;i++){const t=(i+r())/n;cu.getPointAt(t,p);const back=r()<.62,z=(back?-1:1)*(r0*(.35+r()*.5)),y=Math.sqrt(Math.max(0,r0*r0-z*z))*(Math.min(1,Math.min(t,1-t)/e0*.8+.2))-.03,s=(.13+r()*.16)*(back?1.25:.8);const c0=mix(B.mossD,B.leafD,r()),c1=mix(B.moss,B.leaf,r());
  for(let k=0;k<4;k++)G.in(M(p.x+(r()-.5)*.25,p.y+y,p.z+z,-.35+r()*.7,r()*TAU,(r()-.5)*1.1),q=>q.leaf({len:s*(1+r()*.6),wid:s*.42,seg:2,bend:.5,c0,c1:mul(c1,1.1),s1:.35}));}
 const hang=Math.round(len*.55);for(let i=0;i<hang;i++){const t=.06+.88*(i+r())/hang;cu.getPointAt(t,p);const l=.35+r()*1.1,z=(r()-.6)*r0;G.tube([new V(p.x,p.y-r0*.8,p.z+z),new V(p.x+(r()-.5)*.15,p.y-r0-l*.5,p.z+z*1.2),new V(p.x+(r()-.5)*.25,p.y-r0-l,p.z+z*1.2)],q=>.022*(1-q*.6),{rad:3,seg:3,c:()=>B.mossD,s:q=>q*.8,cap:false});
  for(let k=0;k<5;k++){const q=(k+.6)/5;G.in(M(p.x,p.y-r0*.8-l*q,p.z+z*1.2,.4,k*2.4,Math.PI-.7),x=>x.leaf({len:.17+r()*.08,wid:.12,seg:2,c0:B.leafD,c1:B.leaf,s0:q*.8,s1:q*.9}));}}
 for(const[t,sx]of[[Math.min(.3,1/len),-1],[1-Math.min(.3,1/len),1]]){cu.getPointAt(t,p);for(let k=0;k<2;k++){const L=.34+r()*.2,up=[.75,1.05][k]+(r()-.5)*.2,zz=-.5-r()*.4,tw=new THREE.CatmullRomCurve3([new V(p.x-sx*(.3+k*.5),p.y+r0*.4,p.z-r0*.5),new V(p.x-sx*(.2+k*.5),p.y+r0+up*L*.6,p.z+zz*.4-r0*.4),new V(p.x+sx*(L*.3-k*.5),p.y+r0+up*L,p.z+zz)]),q0=new V(),q1=new V();G.tube([],q=>.05*(1-q*.75),{rad:4,seg:4,c:()=>B.d,cap:false,curve:tw,s:q=>q*.25});
  for(let j=0;j<5;j++){const q=.35+.65*j/4,s=j===4?0:j%2?1:-1;tw.getPointAt(q,q0);tw.getTangentAt(q,q1);const an=Math.atan2(-q1.x,q1.y);G.in(M(q0.x,q0.y,q0.z,(r()-.5)*.9,(r()-.5)*.8,an+s*(.8+r()*.3)),x=>x.leaf({len:.2+r()*.1,wid:.13,seg:3,bend:.5,c0:mix(B.leafD,B.leaf,.8),c1:mul(mix(B.leaf,B.moss,.3+r()*.7),1.35),s0:q*.25,s1:.4}));}}}
 const geo=G.build(),pale=(o.bark||bark)==='pale',wet=o.wet===true?[[-1e9,1e9]]:o.wet?.length?(Array.isArray(o.wet[0])?o.wet:[o.wet]):null;
 if(wet){const n=G.s.length,w=new Float32Array(n);for(let i=0;i<n;i++)for(const[x0,x1]of wet)w[i]=Math.max(w[i],sm(x0-.2,x0+.9,G.p[i*3])*sm(x1+.2,x1-.9,G.p[i*3]));geo.setAttribute('aW',new THREE.BufferAttribute(w,1));drips(g,cu,r0,wet,len,r);}
 const m=mesh(geo,wet?shared().wet:pale?shared().pale:shared().bark,0,true);g.add(m);g.userData.dispose=()=>{geo.dispose();g.children.forEach(c=>c.geometry.dispose());};g.userData.curve=cu;return g;}

export function blossom(hex){const g=new THREE.Group(),p=pal(hex),tilt=1.42;
 const geo=keep('blossom'+hex,()=>{const G=new Geo(),ap=[];const mark=(a,b,c)=>{while(ap.length/2<G.s.length)ap.push(a,b);};const inv=M(0,0,0,tilt).invert();
  const petal=(az,ring,len,wid)=>{G.leaf({len,wid,seg:5,fold:.12,bend:0,c0:ring?mix(p.l,[1.0,.8,.4],.6):mix(p.c,p.d,.55),c1:ring?mix(p.c,p.l,.6):mul(p.c,1.02),wf:t=>Math.pow(Math.sin(Math.PI*Math.min(1,.08+.88*Math.pow(t,.72))),.62)*(t>.96?.75:1),rib:1.2});mark(az,ring);};
  for(let i=0;i<7;i++)petal(i/7*TAU,0,.98,.68);for(let i=0;i<6;i++)petal((i+.5)/6*TAU,1,.62,.42);
  // heart of the flower: a glowing cushion and stamens
  G.lump({r:[.15,.11,.15],d:1,amp:.1,c:k=>mul(mix(C('#ffb42e'),C('#fff3b0'),k),1.25)});for(let i=0;i<G.u.length/2;i++)if(ap.length/2<=i)G.u[i*2]=2.5;
  for(let i=0;i<9;i++){const a=i*2.4,l=.34+.12*(i%3),x=Math.cos(a)*.16,z=Math.sin(a)*.16;const s=G.s.length;G.tube([new V(x*.3,0,z*.3),new V(x,l*.7,z),new V(x*1.7,l,z*1.7)],()=>.012,{rad:3,seg:2,c:()=>mul(p.l,1.1),cap:false});G.in(M(x*1.7,l,z*1.7,0,0,0,.04),q=>q.lump({d:0,amp:0,c:()=>C('#ffd45a')}));for(let k=s;k<G.s.length;k++)G.u[k*2]=2.5;}
  // sepals and the vine it hangs from, in upright space
  for(let i=0;i<5;i++)G.in(M(0,-.06,0,0,i/5*TAU,0).multiply(M(0,0,.05,1.9)),q=>q.leaf({len:.42,wid:.2,seg:2,c0:LEAFD,c1:LEAFC}));
  G.in(inv,q=>{q.tube([new V(0,0,-.1),new V(.02,.22,-.34),new V(-.12,1.1,-.42),new V(.1,2.2,-.3),new V(-.05,3.6,-.35)],t=>.05-.015*t,{rad:5,seg:9,c:t=>mix(LEAFC,MOSSD,t),cap:false});
   for(const[y,s,k]of[[.55,1,.5],[.9,-1,.62],[1.6,1,.5],[2.3,-1,.45],[3,1,.4]])q.in(M(-.06,y,-.4,.5,s*.5,-s*1.25),z=>z.leaf({len:k,wid:k*.55,seg:3,bend:.5,c0:LEAFD,c1:mul(LEAFC,1.15),s1:.2}));});
  mark(-1,0);const b=G.build();b.setAttribute('aP',new THREE.BufferAttribute(new Float32Array(ap),2));b.boundingSphere.radius=4;return b;});
 const m=mat({OPEN:1,LEAF:1,TRUE:1,PIX:1,VEIN:1,SWAY:1});const o=mesh(geo,m,1,true);o.rotation.x=tilt;g.add(o);let v=0;const set=x=>{v=x;m.uniforms.uOpen.value=x;};set(0);g.userData.open=set;Object.defineProperty(g.userData,'opened',{get:()=>v});g.userData.colour=hex;g.userData.dispose=()=>m.dispose();return g;}

export function leafWall(hex,w=3,h=3){const g=new THREE.Group(),p=pal(hex),nm=near(hex),sh=WALL[nm],r=rng(Math.round(w*97+h*31)+nm.length*7),G=new Geo();
 const inside=(x,y,k=1)=>{const a=Math.abs(x)/(w*.5*k),b=Math.abs(y)/(h*.5*k);return Math.pow(a,3.2)+Math.pow(b,3.2)<1;};
 // three curtains: deep and dark, the colour itself, and bright leaves in front
 const rows=[{z:-1.85,s:1.24,step:.74,c0:mul(p.d,.9),c1:mul(p.d,1.2),full:false,k:1.02},{z:-1.45,s:.86,step:.52,c0:mix(p.d,p.c,.55),c1:mul(p.c,1.15),full:false,k:1},{z:-1.08,s:.7,step:.6,c0:mix(p.d,p.c,.85),c1:mix(p.c,p.l,.4),full:true,k:.93}];
 for(const R of rows)for(let y=h*.5+.3,j=0;y>-h*.5-.1;y-=R.step*.82,j++)for(let x=-w*.5-.2+(j%2)*R.step*.5;x<w*.5+.2;x+=R.step){const X=x+(r()-.5)*R.step*.55,Y=y+(r()-.5)*R.step*.5;if(!inside(X,Y,R.k))continue;const k=.75+r()*.5,sz=R.s*k,lum=.84+.26*(Y/h+.5)+r()*.14;
  G.in(M(X,Y+sz*.35,R.z+(r()-.5)*.24,.25+r()*.4,(r()-.5)*.9,Math.PI+(r()-.5)*1.1-X/w*.7),q=>q.shape(sh,{size:sz,c0:mul(R.c0,lum),c1:mul(R.c1,lum),full:R.full,cup:.2,bend:.25,s0:.06,s1:.4}));}
 // what it grows on
 const wood=t=>mix(p.d,BARK,.6);G.tube([new V(-w*.56,h*.42,-1.7),new V(-w*.2,h*.53,-1.5),new V(w*.2,h*.5,-1.55),new V(w*.56,h*.44,-1.8)],t=>.09+.03*Math.sin(t*9),{rad:5,seg:10,c:wood});
 for(let i=0;i<Math.max(2,Math.round(w/1.3));i++){const x=(-.4+.8*(i+.5)/Math.max(2,Math.round(w/1.3)))*w;G.tube([new V(x,h*.5,-1.6),new V(x+.2,h*.5+1.6,-1.9),new V(x-.1,h*.5+4.5,-2.6)],()=>.045,{rad:4,seg:5,c:()=>mix(p.d,MOSSD,.6),cap:false});}
 const geo=G.build();g.add(mesh(geo,shared().wall,1,false));g.userData.colour=hex;g.userData.shape=sh;g.userData.dispose=()=>geo.dispose();return g;}

// The Glare: a cold lamp that looks around. setBeam(angle, length, alert, spread): angle 0 is straight down, + swings toward +x (radians)
export function lantern(){const g=new THREE.Group(),head=new THREE.Group();
 const body=keep('glare',()=>{const G=new Geo(),a=C('#3b4160'),b=C('#8d96b4'),l=C('#dfe6f5');
  const pet=(k,an,ny,j)=>mix(mix(a,b,sat(.35+ny*.5+k*.2)),l,sat((ny-.4)*1.2)*.7);
  G.lathe([[.0,.62],[.1,.6],[.2,.5],[.26,.36],[.42,.2],[.56,-.02],[.6,-.2],[.56,-.24],[.5,-.16]],{rad:18,c:pet,ribs:.035});
  for(let i=0;i<6;i++)G.in(M(0,.18,0,0,i/6*TAU,0).multiply(M(0,0,.36,.95)),q=>q.leaf({len:.62,wid:.4,seg:3,bend:-.5,c0:a,c1:b}));
  G.lathe([[.0,.98],[.07,.9],[.09,.74],[.13,.6]],{rad:8,c:pet});return G.build();});
 const cord=keep('cord',()=>{const G=new Geo();G.tube([new V(0,.9,0),new V(.12,2,-.2),new V(-.15,3.6,-.6),new V(.2,6,-1.4)],t=>.045,{rad:5,seg:12,c:t=>mix(C('#3b4160'),C('#5d6684'),t),cap:false});for(let i=0;i<5;i++)G.in(M(0,1.2+i*.85,-.1*i,0,i,0,.09,.06,.09),q=>q.lump({d:1,amp:0,c:()=>C('#8d96b4')}));return G.build();});
 const m=keep('glareMat',()=>mat({PIX:1,one:0,ROCK:0}));head.add(mesh(body,m,1,true));g.add(mesh(cord,m,1),head);
 const cone=keep('cone',()=>{const p=[],k=[],ix=[],R=30,H=7;for(let i=0;i<=H;i++)for(let j=0;j<=R;j++){const a=j/R*TAU;p.push(Math.cos(a),-i/H,Math.sin(a));k.push(0);}for(let i=0;i<H;i++)for(let j=0;j<R;j++){const a=i*(R+1)+j;ix.push(a,a+1,a+R+2,a,a+R+2,a+R+1);}
  const base=p.length/3;p.push(0,0,0);k.push(1);for(let j=0;j<=R;j++){const a=j/R*TAU;p.push(Math.cos(a),0,Math.sin(a));k.push(1);}for(let j=0;j<R;j++)ix.push(base,base+1+j,base+2+j);
  const q=p.length/3;p.push(-1,-1,0,1,-1,0,1,1,0,-1,1,0);k.push(2,2,2,2);ix.push(q,q+1,q+2,q,q+2,q+3);const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));b.setAttribute('k',new THREE.Float32BufferAttribute(k,1));b.setIndex(ix);return b;});
 const un={uB:u(new THREE.Vector4(6,.3,0,1))};
 const bm=raw(`attribute float k;uniform vec4 uB;varying float vK,vT;varying vec3 vW,vN;varying vec2 vQ;void main(){vK=k;vec3 p=position;vT=-p.y;vQ=p.xy;float t=uB.y;if(k<.5){float r=.42+vT*uB.x*t;vN=normalize(mat3(modelMatrix)*vec3(p.x,t,p.z));p=vec3(p.x*r,-.18+p.y*uB.x,p.z*r);}else if(k<1.5){vT=length(p.xz);p=vec3(p.x*.52,-.2,p.z*.52);vN=vec3(0.,1.,0.);}
  vec4 w=modelMatrix*vec4(p,1.);if(k>1.5){w=modelMatrix*vec4(0.,-.12,0.,1.);vec4 mv=viewMatrix*w;mv.xy+=position.xy*(1.25+uB.z*.35);mv.z+=.5;vW=w.xyz;gl_Position=projectionMatrix*mv;return;}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 `uniform vec4 uB;uniform float uT;uniform vec3 uCam;uniform sampler2D uPaint;varying float vK,vT;varying vec3 vW,vN;varying vec2 vQ;void main(){vec3 cold=mix(vec3(.62,.86,1.15),vec3(1.5,.42,.2),uB.z);float a;
  if(vK>1.5){float r=length(vQ);float f=max(0.,1.-r);a=f*f*f*(.75+uB.z*.5);gl_FragColor=vec4(mix(cold,vec3(1.3),f*f*.7),a*uB.w);return;}
  if(vK>.5){a=1.-smoothstep(.75,1.,vT)*.4;gl_FragColor=vec4(mix(cold*1.6,vec3(2.2),1.-vT),a*uB.w);return;}
  vec3 V=normalize(uCam-vW);float f=abs(dot(normalize(vN),V));float soft=smoothstep(0.,.62,f);float edge=smoothstep(.0,.1,f)*smoothstep(.42,.1,f);
  float n=texture2D(uPaint,vW.xy*.09+vec2(uT*.02,-uT*.035)).r*.65+texture2D(uPaint,vW.xy*.23-uT*.03).r*.45;
  float len=pow(max(1.-vT,0.),.85)*smoothstep(1.,.86,vT);a=(soft*(.17+.5*(1.-vT)*(1.-vT))+edge*.2)*len*(.55+.8*n);a*=1.+uB.z*(.35+.2*sin(uT*9.));gl_FragColor=vec4(cold,a*uB.w);}`,un,{side:THREE.DoubleSide,depthWrite:false});keepMask(bm,false,true);
 const beam=mesh(cone,bm,1);beam.frustumCulled=false;beam.renderOrder=12;head.add(beam);
 g.userData.setBeam=(angle=0,length=6,alert=0,spread=.3)=>{head.rotation.z=angle;un.uB.value.set(length,Math.tan(spread),alert,length>.05?1:0);};g.userData.head=head;g.userData.setBeam(0,6,0);g.userData.dispose=()=>bm.dispose();return g;}

// glow and solid in one draw: solid parts write alpha 1, glow writes none
const GLOWV=`attribute float k;uniform float uT;uniform vec3 uCam;varying float vK;varying vec2 vQ;varying vec3 vN,vW,vC;varying float vS;uniform float uBig;void main(){
#ifdef USE_INSTANCING
 mat4 m4=modelMatrix*instanceMatrix;
#else
 mat4 m4=modelMatrix;
#endif
 vK=k;vC=color;vQ=uv;float ph=m4[3].x*.9+m4[3].y;vS=ph;vec3 o=m4[3].xyz;if(k<.5){vec3 q=position*(1.+.06*sin(uT*2.4+ph));float a=uT*.8+ph;float c=cos(a),s=sin(a);q.xz=mat2(c,s,-s,c)*q.xz;vec3 n=normal;n.xz=mat2(c,s,-s,c)*n.xz;q.y+=sin(uT*1.7+ph)*.06;vN=normalize(mat3(m4)*n);vec4 w=m4*vec4(q,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}
 else{vec4 mv=viewMatrix*vec4(o,1.);float sc=length(m4[0].xyz);vec2 e=position.xy*uBig*sc;if(k>1.5){float a=uT*(1.1+k*.13)+k*2.1+ph;mv.xyz+=vec3(cos(a)*.34,sin(a*1.3)*.22,sin(a)*.34)*uBig*.62*sc;e*=.12;}mv.xy+=e;mv.y+=sin(uT*1.7+ph)*.06;gl_Position=projectionMatrix*mv;}}`;
const premult={transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexColors:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor};
function glowGeo(solid,sats=3){const G=new Geo(),k=[];const quad=(id)=>{const a=G.v(-1,-1,0,0,0,1,[1,1,1],0,0),b=G.v(1,-1,0,0,0,1,[1,1,1],1,0),c=G.v(1,1,0,0,0,1,[1,1,1],1,1),d=G.v(-1,1,0,0,0,1,[1,1,1],0,1);G.q(a,b,c,d);while(k.length<G.s.length)k.push(id);};quad(1);solid(G);while(k.length<G.s.length)k.push(0);for(let i=0;i<sats;i++)quad(2+i);const b=G.build();b.setAttribute('k',new THREE.Float32BufferAttribute(k,1));b.boundingSphere.radius=1.2;return b;}
export function mote(hex){const g=new THREE.Group();const geo=keep('mote',()=>glowGeo(G=>G.lathe([[0,-.15],[.1,-.09],[.135,.0],[.11,.09],[.05,.18],[0,.27]],{rad:7,c:k=>mul([1,1,1],.7+.5*k)})));
 const m=keep('moteM'+hex,()=>raw(GLOWV,`uniform vec3 uCam,uCol;uniform float uT;varying float vK,vS;varying vec2 vQ;varying vec3 vN,vW,vC;void main(){if(vK<.5){vec3 V=normalize(uCam-vW),n=normalize(vN);float f=clamp(dot(n,V),0.,1.);vec3 c=uCol*vC*(.75+.6*max(n.y,0.));c+=vec3(1.,.97,.85)*pow(max(dot(n,normalize(V+vec3(-.4,.8,.2))),0.),22.)*.8;c+=mix(uCol,vec3(1.),.15)*pow(1.-f,2.5)*.7;gl_FragColor=vec4(c,1.);return;}float r=length(vQ-.5)*2.;float a=max(0.,1.-r);if(vK>1.5){a=a*a*1.6;gl_FragColor=vec4(mix(uCol,vec3(1.),.6)*a,0.);return;}a=a*a*(.62+.12*sin(uT*2.4+vS));float ring=smoothstep(.05,.0,abs(r-.62))*.12;gl_FragColor=vec4(uCol*(a+ring),0.);}`,{uCol:u(new THREE.Color(hex)),uBig:u(.52)},premult));
 const o=mesh(geo,m,1);o.renderOrder=10;g.add(o);g.userData.colour=hex;return g;}
// an echo: a small shell that still holds a sound
export function echo(){const g=new THREE.Group();const geo=keep('echo',()=>glowGeo(G=>{const pts=[],N=30;for(let i=0;i<=N;i++){const t=i/N,a=t*TAU*2.15,r=.05+.3*Math.pow(t,1.35);pts.push(new V(Math.cos(a)*r,Math.sin(a)*r,(1-t)*.1));}
   const pearl=t=>mix(mix(C('#fff4e6'),C('#ffb9d6'),sat(t*1.6)),C('#8fd8ff'),sat(t*1.7-.8));G.tube(pts,(t,a)=>(.03+.125*Math.pow(t,1.2))*(1+.09*Math.sin(t*70)),{rad:7,seg:34,c:(t,a,ny)=>mul(pearl(t),.78+.3*ny),cap:false});G.in(M(.35,.0,0,0,0,-.3),()=>{});},5));
 const m=keep('echoM',()=>raw(GLOWV.replace('uT*.8+ph','sin(uT*.8+ph)*.55'),`uniform vec3 uCam;uniform float uT;varying float vK,vS;varying vec2 vQ;varying vec3 vN,vW,vC;void main(){if(vK<.5){vec3 V=normalize(uCam-vW),n=normalize(vN);float f=clamp(dot(n,V),0.,1.);vec3 ir=.5+.5*cos(6.283*(f*.9+vec3(0.,.33,.67))+uT*.6);vec3 c=vC*(.75+.45*max(n.y,0.))+ir*.22+vec3(1.)*pow(1.-f,3.)*.7;c+=vec3(1.)*pow(max(dot(n,normalize(V+vec3(-.4,.8,.2))),0.),20.);gl_FragColor=vec4(c,1.);return;}float r=length(vQ-.5)*2.;float a=max(0.,1.-r);if(vK>1.5){gl_FragColor=vec4(vec3(.85,.95,1.)*a*a*1.5,0.);return;}float q=0.;for(int i=0;i<3;i++){float t=fract(uT*.33+float(i)/3.);q+=smoothstep(.045,.0,abs(r-.25-t*.72))*(1.-t)*.55;}gl_FragColor=vec4(vec3(.62,.86,1.)*(a*a*.6)+vec3(.9,.95,1.)*q,0.);}`,{uBig:u(1.0)},premult));
 const o=mesh(geo,m,1);o.renderOrder=10;g.add(o);return g;}

// a bud, tip up, .5 tall: petals wound tightly round each other, held by three green leaves
function closed(G,p,gl,gm){const R=[.0,.075,.125,.145,.135,.105,.06,.022,0],Y=[0,.03,.09,.17,.26,.35,.43,.48,.51],K=15,rows=[];
 for(let i=0;i<R.length;i++){const row=[],t=i/(R.length-1);for(let j=0;j<=K;j++){const a=j/K*TAU+t*1.5,q=(j%5)/5,r=R[i]*(1.12-.2*q),lip=j%5===0?.5:j%5===1?1.22:1;row.push(G.v(Math.cos(a)*r,Y[i],Math.sin(a)*r,Math.cos(a+.5*(q-.4)),.25+t*.5-(i<2?1:0),Math.sin(a+.5*(q-.4)),mul(mix(p.d,p.c,.35+.65*t),lip*(.9+.25*t)),.5,t,.35));}rows.push(row);}
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<K;j++)G.q(rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]);
 for(let i=0;i<3;i++)G.in(M(0,-.02,0,0,i/3*TAU+.5,0).multiply(M(0,0,.05,.42)),q=>q.leaf({len:.36,wid:.19,seg:4,bend:.62,fold:.3,c0:gl,c1:mul(gm,1.2),s0:.35,s1:.4}));}
// what a child noticed, grown: colour, one of eleven shapes, and exactly as many of them as were counted. None at all is one closed bud
export function plant({colour='green',shape='round',count=5}={}){const g=new THREE.Group(),hex=hexOf(colour);shape=SHAPES.includes(shape)?shape:'round';const n=Math.max(0,Math.min(24,Math.round(count??5)||0)),p=petals(hex);if(!n)shape='round';
 const geo=keep(`plant${hex}${shape}${n}`,()=>{const G=new Geo(),r=rng(shape+n);const gl=LEAFD,gm=LEAFC;const pet={c0:mix(p.d,p.c,.6),c1:mix(p.c,p.l,.35),ce:mul(p.c,.82),full:true};
  const H=n<=8?1.15:1.0+Math.min(1.1,n*.075);const top=new V(.1,H,.05);const stem=new THREE.CatmullRomCurve3([new V(0,-.05,0),new V(-.06,H*.35,0),new V(.03,H*.72,.02),top]);G.tube([],t=>.05-.02*t,{rad:6,seg:9,c:t=>mix(gl,gm,.3+t*.6),s:t=>t*.35,curve:stem});
  for(let i=0;i<6;i++)G.in(M(0,.02,0,0,i/6*TAU+.3,0).multiply(M(0,0,.02,.75+r()*.35)),q=>q.leaf({len:.5+r()*.18,wid:.22,seg:3,bend:.9,c0:gl,c1:mul(gm,1.12),s1:.12}));
  const P=new V();
  const own=shape==='bell'?'hang':shape==='star'||shape==='square'||shape==='zigzag'?'stalks':'ring',thin=(x,y,z,k=.022)=>G.tube([top.clone(),new V((top.x+x)/2,top.y+(y-top.y)*.6+.05,(top.z+z)/2),new V(x,y,z)],()=>k,{rad:4,seg:3,c:()=>gm,s:()=>.4,cap:false});
  if(!n)G.in(M(top.x,H-.05,top.z,.06,0,-.09,1.3),q=>closed(q,p,gl,gm));
  if(n<=8&&n>1&&own==='hang'){ // bells hang, each from its own little arch
   for(let i=0;i<n;i++){const two=n>4,row=two?i%2:0,m=two?(row?n>>1:(n+1)>>1):n,j=two?i>>1:i,q=m>1?j/(m-1)*2-1:0,x=top.x+q*(row?.42:.72)*(m>1?1:0),y=top.y+(row?.62:.26)-q*q*.16,z=top.z+(row?-.04:.1);thin(x,y,z);G.in(M(x,y,z,.12,0,Math.PI+q*.16),e=>e.shape(shape,{...pet,size:n<4?.56:.46,cup:.3,bend:-.1,s0:.35,s1:.5}));}}
  else if(n<=8&&n>1&&own==='stalks'){ // a loose head: every one stands clear of the next
   const sz=n<4?.54:n<6?.46:.4,R=n<4?.36:n<6?.44:.52;for(let i=0;i<n;i++){const a=n<4?(i/(n-1)-.5)*1.9:i/n*TAU,x=top.x+Math.sin(a)*(R+sz*.5),y=top.y+Math.cos(a)*(R+sz*.5),z=top.z+.05;thin(x,y,z-.03);G.in(M(x,y,z,.2,0,-a*(n<4?.4:shape==='zigzag'?0:shape==='square'?0:1)).multiply(M(0,-sz*.5,0)),q=>q.shape(shape,{...pet,size:sz,cup:.16,bend:-.05,s0:.4,s1:.5}));}}
  else if(n&&n<=8){const sz=n===1?.85:n<4?.62:.56;for(let i=0;i<n;i++){const a=n===1?0:i/n*TAU;G.in(M(top.x,top.y,top.z,.35).multiply(M(0,n===1?-.1:0,0,0,0,-a)).multiply(M(0,n===1?0:.1,.02*(i%2),-.22)),q=>q.shape(shape,{...pet,size:sz,cup:.22,bend:-.18,s0:.35,s1:.5}));}}
  if(n<=8){
   if(n>1&&own!=='hang')G.in(M(top.x,top.y,top.z+.06,.35,0,0,.15,.15,.09),q=>q.lump({d:1,amp:.08,c:k=>mix(C('#f09a24'),C('#ffe27a'),k),s:.35}));}
  else for(let i=0;i<n;i++){const t=.3+.7*(i/(n-1));stem.getPointAt(Math.min(1,t),P);const a=i*2.4,sz=(own==='ring'?.5:own==='hang'?.44:.4)-.17*(i/n);G.in(M(P.x,P.y,P.z,0,0,0).multiply(M(0,0,0,.25,Math.sin(a)*.5,i===n-1?0:(i%2?1:-1)*(1.45-.5*i/n))).multiply(M(0,own==='ring'?.05:.12,.06+Math.cos(a)*.08)),q=>q.shape(shape,{...pet,size:sz,cup:.2,bend:.1,s0:t*.35,s1:t*.5}));}
  return G.build();});
 const m=shared().grow(1-(BROWN(hex)?.85:.55)*dim(hex));const o=mesh(geo,m,1,true);g.add(o);g.userData.grow=k=>{m.uniforms.uGrow.value=k;};g.userData.dispose=()=>m.dispose();g.userData.note={colour,shape,count};return g;}

// a place to rest: a broad mossy cup of woven twigs on a bough; its top is y=0
export function perch(){const g=new THREE.Group();const geo=keep('perch'+bark,()=>{const G=new Geo(),r=rng(5),B=BARKS[bark];
  G.lathe([[.0,-.95],[.22,-.9],[.5,-.66],[.82,-.36],[1.0,-.12],[.98,.02],[.86,.05],[.7,-.02],[.0,-.0]],{rad:16,wob:.035,c:(k,a,ny)=>k>.62?mix(B.mossD,B.moss,.45+.5*noise(a*2,k*9)):mix(B.d,B.l,.25+.5*noise(a*4,k*8))});
  for(let i=0;i<30;i++){const a=r()*TAU,y=-.62+r()*.62,R=.62+.44*sm(-.7,0,y),d=.5+r()*.5;const pt=q=>new V(Math.cos(a+q)*R*1.02,y+Math.sin(q*5+i)*.05,Math.sin(a+q)*R*1.02);G.tube([pt(-d*.5),pt(0),pt(d*.5)],()=>.034,{rad:3,seg:3,c:()=>mix(B.m,B.l,r()),cap:false});}
  for(let i=0;i<26;i++){const a=r()*TAU;G.in(M(Math.cos(a)*.94,-.0,Math.sin(a)*.94,0,-a+Math.PI/2,0).multiply(M(0,0,0,.9+r()*.8)),q=>q.leaf({len:.3+r()*.24,wid:.18,seg:2,bend:.7,c0:B.leafD,c1:mix(B.leaf,B.moss,r()),s1:.2}));}
  for(let i=0;i<5;i++){const a=i*1.26+.4;G.in(M(Math.cos(a)*.98,.04,Math.sin(a)*.98,-.2+.5*Math.sin(a),0,0,.17),q=>{for(let k=0;k<5;k++)q.in(M(0,0,0,0,0,k/5*TAU),z=>z.shape('round',{size:.7,c0:C('#fff1b8'),c1:C('#ffffff'),full:false}));q.in(M(0,0,.12,0,0,0,.2),z=>z.lump({d:0,amp:0,c:()=>C('#ffc531')}));});}
  G.tube([new V(0,-.85,0),new V(.2,-1.7,-1.2),new V(-.3,-3.4,-6)],t=>.24+.2*t,{rad:7,seg:7,c:(t,a,ny)=>mix(B.d,mix(B.m,B.mossD,sat(ny)),sat(.4+ny*.6)),cap:false});return G.build();});
 g.add(mesh(geo,bark==='pale'?shared().pale:shared().bark,0,true));return g;}
