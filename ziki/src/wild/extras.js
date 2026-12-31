// How the things on the way look: thorns, vines, moths, puffballs, fruits, moon gems, the golden beetle, and the powers at work on Ziki.
// Danger always has the same look, whatever it is: dark plum with burning tips. Nothing friendly has spikes.
import * as THREE from 'three';
import {Geo,M,C,mix,mul} from '../gfx/geo.js';
import {mat} from '../gfx/shade.js';
import {shader,keepMark} from './paint.js';
import {clamp,damp,smooth} from '../core/util.js';
const V=THREE.Vector3,TAU=Math.PI*2,PLUM=C('#3a1238'),MAUVE=C('#7a2a5c'),TIP=C('#ff7a1f'),HOT=C('#ffe08a');
export const POWER={bubble:'#8fdcff',wings:'#f4fbff',magnet:'#ffd04a',comet:'#ff9a3c'};
const cache=new Map(),keep=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k);};
let bright=false;   // in the dark the same shapes are lit from inside
const heat=t=>bright?(t<.35?mix(C('#8a1f5c'),C('#ff3d7a'),t/.35):mix(C('#ff3d7a'),[1.7,1.05,.35],(t-.35)/.65)):t<.55?mix(PLUM,MAUVE,t/.55):t<.85?mix(MAUVE,TIP,(t-.55)/.3):mix(TIP,HOT,(t-.85)/.15);
const spike=(G,m,h,r)=>G.in(m,q=>q.lathe([[r,0],[r*.72,h*.3],[r*.34,h*.7],[0,h]],{rad:6,c:k=>heat(k)}));
const G_={
 thorn:()=>{const G=new Geo();G.in(M(0,-.02,0,0,0,0,.62,.24,.42),q=>q.lump({d:1,amp:.12,c:()=>PLUM}));[[0,0,1.02,.17],[-.3,.32,.8,.14],[.3,-.32,.8,.14],[-.5,.72,.56,.11],[.5,-.72,.56,.11]].forEach(([x,a,h,r])=>spike(G,M(x,0,.08,.12,0,a),h,r));[[-.16,.18,.6],[.18,-.2,.62]].forEach(([x,a,h])=>spike(G,M(x,0,.3,.5,0,a),h,.11));return G.build();},
 vine:()=>{const G=new Geo();[[-.34,.2,1.15],[.05,0,.9],[.4,-.15,1.2]].forEach(([x,z,y0],i)=>{const p=[new V(x*1.6+.6,16,z-1.2),new V(x*1.4+.3,9.5,z-.6),new V(x+.18*Math.sin(i*2),5.6,z-.2),new V(x-.14,3.2,z),new V(x,y0,z)];G.tube(p,t=>.06+.05*t,{rad:6,seg:22,c:t=>mix(C('#27402f'),PLUM,t*t),cap:true});for(let k=0;k<7;k++){const y=y0+.25+k*.42,s=k%2?1:-1;spike(G,M(x-.03*k,y,z+.04,0,0,-s*1.75),.36,.07);}
   spike(G,M(x,y0+.12,z,0,0,Math.PI),.34,.1);});return G.build();},
 moth:()=>{const G=new Geo();G.in(M(0,0,0,0,0,0,.36,.31,.3),q=>q.lump({d:2,amp:.1,c:()=>PLUM}));for(let i=0;i<13;i++){const a=i*2.4,y=1-2*(i+.5)/13,r=Math.sqrt(1-y*y);const m=new THREE.Matrix4().compose(new V(Math.cos(a)*r*.27,y*.24,Math.sin(a)*r*.22),new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),new V(Math.cos(a)*r,y,Math.sin(a)*r)),new V(1,1,1));spike(G,m,.34,.075);}
  for(const z of[-.13,.13])G.in(M(-.27,.08,z+.12,0,0,0,.095),q=>q.lump({d:1,amp:0,c:()=>C('#fff1c0')}));for(const z of[-.13,.13])G.in(M(-.35,.08,z+.13,0,0,0,.045),q=>q.lump({d:1,amp:0,c:()=>C('#150716')}));return G.build();},
 lantern:()=>{const G=new Geo();G.tube([new V(.3,16,-1),new V(0,7,-.2),new V(0,2.75,0)],()=>.035,{rad:5,seg:8,c:()=>PLUM});G.in(M(0,1.05,0),q=>q.lathe([[0,-.1],[.2,0],[.42,.35],[.46,.8],[.36,1.2],[.14,1.42],[.1,1.7]],{rad:8,c:k=>k>.2&&k<.8?mix([1.6,.12,.2],[1.9,.75,.3],k):PLUM}));for(let i=0;i<6;i++){const a=i/6*TAU;spike(G,M(Math.cos(a)*.42,1.5,Math.sin(a)*.42,0,-a,-1.57),.42,.1);}spike(G,M(0,1.05,0,0,0,Math.PI),.42,.12);return G.build();},
 drop:()=>{const G=new Geo();G.in(M(0,.55,0,0,0,0,.52),q=>q.lump({d:2,amp:.05,c:k=>mix(C('#2b4bd0'),C('#9fd8ff'),k)}));for(let i=0;i<9;i++){const a=i/9*TAU;spike(G,M(Math.cos(a)*.42,.55+Math.sin(a)*.42,.05,0,0,a-1.57),.34,.1);}return G.build();},
 pike:()=>{const G=new Geo();G.in(M(0,0,0,0,0,0,.72,.27,.22),q=>q.lump({d:2,amp:.06,c:k=>mix(PLUM,MAUVE,k)}));G.in(M(.62,0,0,0,0,-1.1),q=>q.leaf({len:.6,wid:.36,seg:3,bend:.1,fold:.1,c0:MAUVE,c1:TIP}));G.in(M(.62,0,0,0,0,-2.0),q=>q.leaf({len:.6,wid:.36,seg:3,bend:.1,fold:.1,c0:MAUVE,c1:TIP}));for(let i=0;i<5;i++)spike(G,M(-.35+i*.2,.2,0,0,0,-.25),.42-Math.abs(i-2)*.05,.08);for(const z of[-.15,.15])G.in(M(-.5,.08,z,0,0,0,.08),q=>q.lump({d:1,amp:0,c:()=>C('#fff1c0')}));return G.build();},
 urchin:()=>{const G=new Geo();G.in(M(0,.18,0,0,0,0,.42,.3,.4),q=>q.lump({d:2,amp:.05,c:()=>C('#5c1f8f')}));for(let i=0;i<15;i++){const a=(i%5-2)*.42,b=(i/5|0)-1;spike(G,M(Math.sin(a)*.3,.25,b*.16,b*.5,0,-a),.72-Math.abs(a)*.18,.075);}return G.build();},
 wispL:()=>{const G=new Geo();[[-.35,.5,.62],[0,.05,1.05],[.35,-.45,.7]].forEach(([x,a,h])=>G.tube([new V(x*.6,-.1,0),new V(x,h*.45,.1),new V(x-a*.4,h*.8,.1),new V(x-a*1.1-.12,h,.1)],t=>.17*(1-t)+.02,{rad:6,seg:10,c:t=>mix(C('#2a2c33'),t>.7?TIP:C('#8d92a0'),t),cap:true}));return G.build();},
 wispH:()=>{const G=new Geo();[[-.4,.95],[0,.7],[.42,1.05]].forEach(([x,y],i)=>G.tube([new V(x*2+.8,16,-1.5),new V(x*1.6+.3,7,-.5),new V(x+.35*(i-1),3.4,0),new V(x-.2,1.9,.05),new V(x+.12,y,.05)],t=>.34*(1-t)+.04,{rad:6,seg:22,c:t=>mix(C('#23252c'),t>.86?TIP:C('#6d7282'),t),cap:true}));return G.build();},
 wing:()=>{const G=new Geo();G.in(M(0,0,0,0,0,-.5),q=>q.leaf({len:.95,wid:.55,seg:4,bend:.2,fold:.1,c0:MAUVE,c1:TIP}));G.in(M(0,-.02,0,0,0,-1.5),q=>q.leaf({len:.62,wid:.42,seg:3,bend:.2,fold:.1,c0:PLUM,c1:MAUVE}));return G.build();},
 puff:()=>{const G=new Geo();G.lathe([[.0,-.1],[.34,-.08],[.27,.16],[.3,.34]],{rad:12,c:k=>mix(C('#c9b690'),C('#fff3d8'),k)});G.lathe([[.3,.3],[.92,.27],[1.04,.36],[.98,.5],[.76,.68],[.42,.79],[0,.82]],{rad:20,wob:.02,c:(k,a)=>mix(C('#1f8f8a'),C('#6fe3c4'),k)});for(let i=0;i<9;i++){const a=i*2.4,r=.2+.62*((i*.618)%1),y=.80-.42*r*r;G.in(M(Math.cos(a)*r,y,Math.sin(a)*r,0,0,0,.13,.05,.13),q=>q.lump({d:1,amp:0,c:()=>C('#fffbe6')}));}return G.build();},
 gem:()=>{const g=new THREE.OctahedronGeometry(.42,0),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){p.setXYZ(i,p.getX(i)*.78,p.getY(i)*1.25+(Math.abs(p.getY(i))<.01?.1:0),p.getZ(i)*.78);}g.computeVertexNormals();const T=[C('#ffffff'),C('#cbb0ff'),C('#a486ff'),C('#ecdcff')];for(let i=0;i<p.count;i++)c.push(...T[(i/3|0)%4]);g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g;},
 bubble:()=>{const G=new Geo();G.in(M(0,0,0,0,0,0,.3),q=>q.lump({d:2,amp:0,c:(k)=>mix(C('#3aa6e8'),C('#c9f3ff'),k)}));G.in(M(-.1,.13,.25,0,0,0,.07),q=>q.lump({d:1,amp:0,c:()=>[1.2,1.2,1.2]}));return G.build();},
 wings:()=>{const G=new Geo();for(const s of[-1,1])for(const[a,l]of[[.5,.62],[1.0,.52],[1.5,.38]])G.in(M(s*.05,-.12,s*.02,0,0,-s*a),q=>q.leaf({len:l,wid:.24,seg:3,bend:.1,fold:.1,c0:C('#bfe6ff'),c1:C('#ffffff')}));return G.build();},
 magnet:()=>{const G=new Geo(),P=[];for(let i=0;i<=12;i++){const a=Math.PI+i/12*Math.PI;P.push(new V(Math.cos(a)*.24,Math.sin(a)*.24,0));}P.unshift(new V(-.24,.3,0));P.push(new V(.24,.3,0));G.tube(P,()=>.1,{rad:7,seg:22,c:t=>t<.14||t>.86?C('#ffffff'):C('#ffb21e')});return G.build();},
 comet:()=>{const G=new Geo();G.in(M(.1,-.05,0,0,0,0,.24),q=>q.lump({d:2,amp:0,c:k=>mix(C('#ff7a1f'),C('#fff0a0'),k)}));[[1.25,.62,.13],[1.0,.5,.1],[1.55,.5,.1]].forEach(([a,h,r])=>G.in(M(0,.02,0,0,0,a),q=>q.lathe([[r,0],[r*.6,h*.5],[0,h]],{rad:6,c:k=>mix(C('#ffd24a'),C('#ff5a2a'),k)})));return G.build();},
 bug:()=>{const G=new Geo();G.in(M(0,0,0,0,0,0,.3,.22,.24),q=>q.lump({d:2,amp:0,c:k=>mix(C('#d98a12'),C('#fff0a8'),k)}));G.in(M(-.27,.02,0,0,0,0,.13),q=>q.lump({d:1,amp:0,c:()=>C('#4a2a10')}));for(const z of[-.1,.1])G.tube([new V(-.34,.08,z),new V(-.48,.22,z*1.6)],()=>.018,{rad:4,seg:2,c:()=>C('#4a2a10')});return G.build();}};
// a boulder the Hush throws: cold stone, and the same burning tips as everything that hurts
G_.rock=()=>{const G=new Geo();G.in(M(0,0,0,0,0,0,.62,.56,.56),q=>q.lump({d:2,amp:.16,c:k=>mix(PLUM,C('#7f7fa6'),k)}));for(let i=0;i<8;i++){const a=i/8*TAU+.2;spike(G,M(Math.cos(a)*.46,Math.sin(a)*.44,.1*(i%2?1:-1),0,0,a-1.57),.34,.13);}return G.build();};
const HOT_=['thorn','vine','moth','wing','lantern','drop','urchin'];
const geo=(k,dark)=>{const d=dark&&HOT_.includes(k);return keep(k+(d?'*':''),()=>{bright=d;const g=G_[k]();bright=false;return g;});};
export function createExtras(ctx,root,L,S,{addHalo,upright,pal=[]}){
 const gfx=ctx.gfx,own=[],solid=keep('solid',()=>mat({PIX:1})),gemM=new THREE.MeshBasicMaterial({vertexColors:true,fog:false}),C3=h=>new THREE.Color(h);own.push(gemM);
 const pool=(n,make)=>Array.from({length:n},()=>{const o=make();o.visible=false;root.add(o);return{o,i:-1};});
 const mesh=(k,m=solid)=>{const o=new THREE.Mesh(geo(k,L.dark||(k==='vine'&&L.ch===2)),m);o.layers.set(1);o.renderOrder=9;return o;};
 const has=(l,f=()=>true)=>l.some(f),H=L.hazards||[],F=L.fruits||[],B=L.bouncers||[],Gm=L.gems||[];
 const P={thorn:pool(has(H,h=>h.kind==='low'&&!h.fly&&!h.sig)?4:0,()=>mesh('thorn')),vine:pool(has(H,h=>h.kind==='high'&&!h.fly&&!h.sig)?4:0,()=>mesh('vine')),sig:{},
  moth:pool(has(H,h=>h.fly)?3:0,()=>{const g=new THREE.Group(),b=mesh('moth');const w=[mesh('wing'),mesh('wing')];w[0].position.set(.05,.12,.16);w[1].position.set(.05,.12,-.16);g.add(b,...w);g.userData.w=w;return g;}),
  puff:pool(B.length?2:0,()=>mesh('puff')),gem:pool(Gm.length?2:0,()=>mesh('gem',gemM)),fruit:{}};
 for(const k of Object.keys(POWER))P.fruit[k]=pool(F.some(f=>f.kind===k)?1:0,()=>mesh(k));
 const look=h=>h.sig==='wisp'?h.kind==='low'?'wispL':'wispH':h.sig;for(const h of H)if(h.sig&&h.sig!=='snap'&&!P.sig[look(h)])P.sig[look(h)]=pool(3,()=>mesh(look(h)));
 const bug=mesh('bug');bug.visible=false;root.add(bug);
 // the powers on Ziki: a bubble all round, and two leaf wings
 const ballM=keepMark(shader(`varying vec3 n;varying vec3 e;uniform float a;void main(){float f=1.-abs(dot(normalize(n),normalize(e)));vec3 c=.55+.45*cos(6.283*(f*1.1+vec3(0.,.33,.62))+t*.8);float q=pow(f,2.2);gl_FragColor=vec4(mix(vec3(.6,.9,1.),c,.45),(q*.85+.09)*a);}`,{a:{value:1}},{vs:`varying vec2 u;varying vec3 wp;varying vec3 n;varying vec3 e;uniform float t;void main(){u=uv;vec3 p=position*(1.+.03*sin(t*3.+position.y*4.));vec4 w=modelMatrix*vec4(p,1.);wp=w.xyz;n=normalize(mat3(modelMatrix)*normal);e=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`})),ballG=new THREE.SphereGeometry(1,24,16),ball=new THREE.Mesh(ballG,ballM);ball.layers.set(1);ball.renderOrder=17;ball.visible=false;root.add(ball);own.push(ballG,ballM);
 const zw=[mesh('wings'),mesh('wings')].slice(0,1);zw[0].visible=false;root.add(zw[0]);
 const cTip=C3('#ff8a2a'),cUr=C3('#ff4fa0'),cGem=C3('#cdb4ff'),cBug=C3('#ffd24a'),cP={};for(const k in POWER)cP[k]=C3(POWER[k]);
 const V1=new V(),squash=new Map(),thud=new Set(),cHue=pal.map(C3),flapT={v:0};let flash=0,ballK=0,tm=0,tail=[],tailT=0;
 const each=(p,list,ok,x0,x1,put)=>{for(const s of p)if(s.i>=0&&(!ok(list[s.i],s.i)||list[s.i].x<x0||list[s.i].x>x1)){s.i=-1;s.o.visible=false;}
  for(let i=0;i<list.length;i++){const e=list[i];if(e.x<x0)continue;if(e.x>x1)break;if(!ok(e,i)||p.some(s=>s.i===i))continue;const f=p.find(s=>s.i<0);if(!f)break;f.i=i;f.o.visible=true;}
  for(const s of p)if(s.i>=0)put(s.o,list[s.i],s.i);};
 const api={sound:null,
  event(type,a,b){
   if(type==='bounce')squash.set(a,1);else if(type==='flap'){flapT.v=1;V1.set(S.x,S.y+.3,0);gfx.burst('pollen',V1,'#eaf8ff');}
   else if(type==='dodge'){const h=L.hazards[a];V1.set(h.x,h.y+(h.kind==='low'?1.6:.5),.2);if(h.hue!=null)gfx.burst('leaf',V1,pal[h.hue]);gfx.burst('spark',V1,'#ffe27a');gfx.burst('petal',V1,'#ffd362');}
   else if(type==='leap'){V1.set(S.x,S.y+.3,.2);gfx.burst('leaf',V1,'#cfe6a0');gfx.burst('spark',V1,'#ffe27a');gfx.burst('petal',V1,'#ffd362');}
   else if(type==='leapt'){V1.set(S.x,S.y+.4,.2);for(const c of['#ffd362','#ff86c2','#6fd3ff'])gfx.burst('petal',V1,c);gfx.burst('spark',V1,'#fff0b0');gfx.burst('pollen',V1,'#ffe27a');}
   else if(type==='pop'){V1.set(S.x,S.y+.5,.3);gfx.burst('splash',V1,'#c9f3ff');gfx.burst('spark',V1,'#ffffff');}
   else if(type==='smash'||type==='hit'){if(type==='hit')flash=1;const h=L.hazards[a];V1.set(h.x,h.y+(h.kind==='low'?.5:1.5),.2);gfx.burst('leaf',V1,'#7a2a5c');gfx.burst('spark',V1,'#ff8a2a');if(type==='smash')gfx.shake(.3);}
   else if(type==='fruit'){V1.set(L.fruits[a].x,L.fruits[a].y,0);gfx.burst('spark',V1,POWER[b]);gfx.burst('petal',V1,POWER[b]);}
   else if(type==='gem'){V1.set(L.gems[a].x,L.gems[a].y,0);gfx.burst('spark',V1,'#e6d6ff');gfx.burst('petal',V1,'#cdb4ff');gfx.burst('pollen',V1,'#ffffff');}
   else if(type==='bugged'){V1.set(S.bug.x,S.bug.y,0);gfx.burst('spark',V1,'#ffe27a');gfx.burst('pollen',V1,'#ffd24a');}
   else if(type==='slide'||type==='dive'){V1.set(S.x,S.y+.1,0);gfx.burst('leaf',V1,'#cfe6a0');}},
  update(dt,t,x,y,X0,X1,zs){tm=t;ballM.uniforms.t.value=t;const up=upright()?1.16:1;
   // a thing that was hit or smashed is gone; one that was passed stays where it is
   flash=Math.max(0,flash-dt*2.2);const struck=i=>S.mode==='tumble'&&S.hitK===i&&flash>0,there=(h,i)=>!(S.gone[i]&&h.x>S.x-.5)||struck(i),HK=L.dark?2.1:1;const hit=(o,i,s)=>{if(struck(i)){o.scale.setScalar(s*(1+.5*flash));addHalo(o.position.x,o.position.y+.6,.4,5*flash+1,cTip,1.4*flash);}};
   each(P.thorn,H,(h,i)=>h.kind==='low'&&!h.fly&&!h.sig&&there(h,i),X0,X1,(o,h,i)=>{o.position.set(h.x,h.y,.05);o.scale.setScalar(1+.03*Math.sin(t*3+h.x));addHalo(h.x,h.y+.75,.3,2.1,cTip,.34*HK);hit(o,i,1);});
   each(P.vine,H,(h,i)=>h.kind==='high'&&!h.fly&&!h.sig&&there(h,i),X0,X1,(o,h)=>{o.position.set(h.x,h.y,.05);o.rotation.z=Math.sin(t*1.5+h.x)*.012;addHalo(h.x,h.y+1.15,.3,2.3,cTip,.4*HK);});
   // each place has a danger of its own: swinging lanterns, rolling drops, urchins that light up, the fingers of the Hush
   for(const k in P.sig)each(P.sig[k],H,(h,i)=>h.sig&&look(h)===k&&there(h,i),X0,X1,(o,h,i)=>{const d=h.x-x;o.position.set(h.x,h.y,.05);if(k==='lantern'){const a=Math.sin(d*.42)*.17;o.rotation.z=a;o.position.x=h.x+Math.sin(a)*9;o.position.y=h.y+9*(1-Math.cos(a));const lx=h.x+Math.sin(a)*7.2;addHalo(lx,h.y+1.75,-.1,4.6,cUr,.8);addHalo(lx,h.y+1.75,.3,2.6,cUr,-.7);}
    else if(k==='pike'){const q=clamp(d/13),up=d>0?2.6*Math.sin(q*Math.PI):d*.7;o.position.x=h.x+Math.max(0,d)*.12;o.position.y=h.y+.45+up;o.rotation.z=d>0?-.75*Math.cos(q*Math.PI):.6;o.visible=d<13;addHalo(o.position.x,o.position.y,.2,2.6,cTip,.5);addHalo(o.position.x+.5,o.position.y+.3,.2,1.2,cP.bubble,.4);}
    else if(k==='drop'){o.position.x=h.x+clamp(d,-6,12)*.34;const r=o.position.x-h.x;o.position.y=h.y+.55-.55*Math.cos(r*1.6);o.position.x+=.55*Math.sin(r*1.6);o.rotation.z=r*1.6;addHalo(h.x+r,h.y+.55,.2,2.4,cP.bubble,.5);}
    else if(k==='rock'){const u=clamp((13.5-d)/7.2),v=1-u,hit1=u>=1;if(hit1&&d>-1&&!thud.has(i)){thud.add(i);V1.set(h.x,h.y+.2,.2);gfx.burst('leaf',V1,'#7f7fa6');gfx.burst('spark',V1,'#ff8a2a');gfx.shake(.35);api.sound?.('thud');}else if(d>14)thud.delete(i);const q=clamp((6.3-d)/1.6);o.position.set(h.x-19*v+(hit1?-.35*(1-q):0),h.y+.5+(hit1?.5*Math.abs(Math.sin(q*Math.PI))*(1-q):6*v+3.4*4*u*v),.1);o.rotation.z=hit1?.5*(1-q):v*11;o.visible=d<13.5;if(o.visible){addHalo(o.position.x,o.position.y,.2,2.8,cTip,.55);if(!hit1)for(let j=1;j<4;j++){const w=v+j*.045;addHalo(h.x-19*w,h.y+.5+6*w+13.6*(1-w)*w,.1,1.7-.35*j,cTip,.4-.08*j);}}}
    else if(k==='urchin'&&h.snap){const q=smooth((13-d)/2.2),f=.5+.5*Math.sin(t*22);o.scale.set(.7+.55*q,.35+.95*q,1.1);addHalo(h.x,h.y+.55,.2,1.4+3.2*q,cUr,.25+.4*q);addHalo(h.x,h.y+.55,.3,1.2+1.1*q,cBug,.42*q*(.6+.4*f));}
    else if(k==='urchin'){const q=smooth((13-d)/5);o.scale.set(.75+.35*q,.45+.7*q,1);addHalo(h.x,h.y+.5,.2,1.4+2*q,cUr,.35+.75*q);}
    else{o.scale.x=1+.12*Math.sin(t*2.3+h.x);addHalo(h.x,h.y+(k==='wispL'?.8:1.2),.3,2.2,cTip,.4);}hit(o,i,1);});
   // where the Hush will snap: a ring that closes, in time with the move that gets away
   if(S.snapK>=0){const h=H[S.snapK],d=h.x-x,q=clamp(d/12),yy=h.y+(h.kind==='low'?.75:h.kind==='hue'?1.2:1.7),cc=h.hue!=null?cHue[h.hue]:L.tag?cP.bubble:cTip;addHalo(h.x,yy,.4,2.2+5.5*q,cc,-(.95-.45*q));addHalo(h.x,yy,.35,h.hue!=null?4.6:3.0,cc,(h.hue!=null?.5:.22)*(1-q));}
   each(P.moth,H,(h,i)=>h.fly&&there(h,i),X0,X1,(o,h)=>{const d=h.x-x,mx=h.x+clamp(d,-9,16)*.3,my=h.y+(h.kind==='low'?.42:1.42)+Math.sin(t*5+h.x)*.05;o.position.set(mx,my,.1);o.scale.setScalar(1.12*up);const f=Math.sin(t*26+h.x)*.75;o.userData.w[0].rotation.x=.5+f;o.userData.w[1].rotation.x=-.5-f;addHalo(mx,my,.3,2.5,cTip,.42*HK);if(d>0)addHalo(mx+1.1,my,.2,1.3,cTip,.2);});
   each(P.puff,B,()=>true,X0,X1,(o,b,i)=>{let q=squash.get(i)||0;if(q>0){q=Math.max(0,q-dt*1.9);squash.set(i,q);}const k=q>0?Math.sin(q*19)*q*.38:Math.sin(t*2+b.x)*.02;o.position.set(b.x,b.y,.05);o.scale.set(1.05*(1+k),1.05*(1-k),1.05*(1+k));addHalo(b.x,b.y+.5,-.3,3.2,cP.bubble,.25);});
   each(P.gem,Gm,(g,i)=>!S.gem[i],X0,X1,(o,g,i)=>{const old=S.gemsKnown?.includes(i),yy=g.y+Math.sin(t*1.9+g.x)*.12;o.position.set(g.x,yy,.1);o.rotation.y=t*1.7;o.scale.setScalar((old?.8:1.1)*up);addHalo(g.x,yy,0,old?2.2:4.2+Math.sin(t*3)*.4,cGem,old?.25:.7);if(!old)addHalo(g.x,yy,.2,2+((t*.7)%1)*2.6,cGem,-.7*(1-(t*.7)%1));});
   for(const k in P.fruit)each(P.fruit[k],F,(f,i)=>f.kind===k&&!S.ate[i],X0,X1,(o,f)=>{const yy=f.y+Math.sin(t*2.3+f.x)*.14;o.position.set(f.x,yy,.15);o.rotation.y=Math.sin(t*1.4)*.5;o.scale.setScalar(1.35*up);addHalo(f.x,yy,-.1,3.1,cP[k],.5);addHalo(f.x,yy,.2,2.5,cP[k],-.8);});
   bug.visible=S.bugK>=0;if(bug.visible){bug.position.set(S.bug.x,S.bug.y,.2);bug.scale.setScalar(1.2*up);bug.rotation.z=Math.sin(t*9)*.15;addHalo(S.bug.x,S.bug.y,0,3.2,cBug,.75);addHalo(S.bug.x+.2,S.bug.y+.25,.2,.9+.35*Math.sin(t*60),cBug,.6);addHalo(S.bug.x,S.bug.y,.2,1.7+((t*1.6)%1)*1.5,cBug,-.7*(1-(t*1.6)%1));}
   ballK=damp(ballK,S.bubble?1:0,S.bubble?7:16,dt);ball.visible=ballK>.03;if(ball.visible){ball.position.set(x+.1,y+.42*zs,.1);ball.scale.setScalar(zs*(.62+.12*ballK));ballM.uniforms.a.value=ballK;}
   flapT.v=Math.max(0,flapT.v-dt*2.6);const w=zw[0];w.visible=S.wings>0||flapT.v>0;if(w.visible){w.position.set(x-.12,y+.62*zs,-.12);w.scale.set(zs*(1.05-.3*Math.sin(flapT.v*9)*flapT.v),zs*(1+.35*Math.sin(flapT.v*14)*flapT.v+.05*Math.sin(t*6)),zs);addHalo(x,y+.6*zs,-.3,3.2,cP.wings,.16+.5*flapT.v);}
   if(S.magT>0){const q=(t*1.2)%1;addHalo(x,y+.5,.1,11*(1-q)+1,cP.magnet,-.45*q);}
   if(S.cometT>0){tailT-=dt;if(tailT<0){tailT=.03;tail.push({x,y:y+.5,t:.8});}addHalo(x+.3,y+.5,.2,5.6+.6*Math.sin(t*30),cP.comet,1.05);for(let i=0;i<7;i++){const q=(t*(2.1+i*.13)+i*.37)%1,yy=y+.5+((i*2.4)%5-2.2)*1.25;for(let j=0;j<3;j++)addHalo(x+11-q*24-j*.45,yy,.1,1.15-.2*j,cBug,.8);}addHalo(x+.5,y+.5,.25,2.2,cBug,.7);}
   for(const q of tail){q.t-=dt;if(q.t>0)addHalo(q.x,q.y,-.1,.8+4.4*q.t,cP.comet,q.t*1.1);}tail=tail.filter(q=>q.t>0);
   if(S.dive)for(let i=1;i<4;i++)addHalo(x-.12*i,y+.5+i*.55,0,1.5-i*.3,cP.wings,.35);},
  dispose(){for(const o of own)o.dispose();}};
 return api;
}
