// The big moments: a bough that becomes a bridge, boughs that break behind, lanterns let go, the falls, sparks in a swarm.
// Each is a few objects that sleep until their moment comes. gfx, sound and the run itself are only told about it.
import * as THREE from 'three';
import {COLOURS} from '../core/colours.js';
import {clamp,damp,lerp,smooth,rng} from '../core/util.js';
import {surf} from './sim.js';
import {shader,keepMark} from './paint.js';
export function createScenes(ctx,root,L,S,chap,barks,H){
 const gfx=ctx.gfx,V=new THREE.Vector3(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),SC=new THREE.Vector3(),own=[],C=h=>new THREE.Color(h);let tm=0;
 const kinds=new Set((L.events||[]).map(e=>e.kind)),X={flash:0,open:0,eyes:0,sound:null,slow:0};
 // --- boughs
 const drops=barks.filter(b=>b.userData.bridge).map(o=>({o,b:o.userData.bridge,t:-1,hit:false,x:0}));for(const d of drops){if(S.x>d.b.x0-6)d.t=9,d.hit=true;else d.o.position.y=40;}
 const breaks=chap.breaks?barks.filter(b=>!b.userData.bridge&&b.userData.solid):[];for(const b of breaks)b.userData.v=0;
 const boughs=(dt,x,chase)=>{for(const d of drops){const o=d.o,b=d.b;if(d.t<0){o.visible=false;continue;}if(d.t>3)continue;d.t+=dt;const T=.78,u=clamp(d.t/T);const cx=(b.x0+b.x1)/2,cy=b.y0;let ang=0,oy=0,ox=0;
   if(u<1){const k=1-u*u;oy=15*k;ang=-.95*Math.pow(k,.8);ox=4.2*k;}else{const q=d.t-T;const e=Math.exp(-q*5);oy=-.42*Math.sin(q*17)*e;ang=.05*Math.sin(q*14)*e;if(!d.hit){d.hit=true;gfx.shake(.85);for(const f of [.12,.5,.88]){V.set(lerp(b.x0,b.x1,f),b.y0-.2,.2);gfx.burst('leaf',V,f===.5?'#9ad46a':'#5fae5a');}X.sound?.('crash');}}
   // turn about the middle of the bough
   o.rotation.z=ang;const c=Math.cos(ang),s=Math.sin(ang);o.position.set(cx+ox-(cx*c-cy*s),cy+oy-(cx*s+cy*c),0);}
  for(const o of breaks){const a=o.userData,gone=L.chase!=null&&a.a>=L.chase-6&&a.b<x-1.1&&S.mode!=='tumble'&&S.mode!=='cling'&&S.x<L.calm;if(gone){if(!a.v){a.v=.01;a.o0=0;V.set(a.b-1.2,surf(a.last,a.b)-.2,0);gfx.burst('leaf',V,'#8fae6a');gfx.shake(.3);X.sound?.('crack');}a.v+=dt;}
    else if(a.v){a.v=0;o.position.set(0,0,0);o.rotation.z=0;}
    if(a.v){const q=a.v,ang=-.22*q*q-.05*q,oy=-1.2*q-7*q*q,cx=a.a,cy=a.last.y1,c=Math.cos(ang),s=Math.sin(ang);o.rotation.z=ang;o.position.set(cx-(cx*c-cy*s),cy+oy-(cx*s+cy*c),0);}}};
 // --- things that rise: paper lanterns, or a swarm of sparks
 const N=40,R=rng(chap.seed+9);let rise=null;
 if(kinds.has('lanterns')||kinds.has('swarm')){const lan=kinds.has('lanterns');const g=lan?new THREE.LatheGeometry([[.0,-.42],[.24,-.4],[.36,-.16],[.38,.1],[.3,.34],[.12,.44],[.0,.45]].map(p=>new THREE.Vector2(p[0],p[1])),9):new THREE.OctahedronGeometry(.13,0);
  if(lan){const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const k=smooth((.5-p.getY(i))/.95);c.push(1.15,.52+.42*k,.2+.3*k);}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));}
  const m=new THREE.MeshBasicMaterial({vertexColors:lan,color:lan?'#ffffff':'#ffe27a',fog:false}),im=new THREE.InstancedMesh(g,m,N);im.frustumCulled=false;im.visible=false;im.layers.set(1);root.add(im);own.push(g,m,{dispose(){im.dispose();}});
  rise={im,lan,t:-1,x:0,y:0,p:Array.from({length:N},(_,i)=>({x:(i+.5)/N*46-14+R.range(-1,1),z:i%4===0?R.range(.8,2.2):R.range(-13,-1.6),d:R.range(0,1.5),v:R.range(2.0,3.6),s:R.range(.75,1.3)*(lan?1.7:1),a:R()*6}))};}
 const riseAt=(dt,add,x,y)=>{if(!rise||rise.t<0)return;rise.t+=dt;const T=rise.t,L2=rise.lan?8.5:7;if(T>L2){rise.t=-1;rise.im.visible=false;return;}rise.im.visible=true;let n=0;for(const p of rise.p){const q=T-p.d;let X1,Y1,k=smooth(q*2)*smooth((L2-T)*1.2);if(rise.lan){X1=rise.x+p.x+Math.sin(tm*.9+p.a)*.4;Y1=rise.y-6.5+Math.max(0,q)*p.v+Math.max(0,q)**2*.16;}
    else{const w=q*2.2+p.a;X1=x+3+p.x*.42+Math.cos(w)*1.4;Y1=y+2.5+Math.sin(w*1.3+p.a)*(1.5+p.v);p.z=Math.sin(w)*2.2-1.4;}
    const s=p.s*Math.max(.001,k);E.set(rise.lan?Math.sin(tm+p.a)*.14:tm*2+p.a,p.a+tm*.3,Math.sin(tm*1.1+p.a)*.16);Q.setFromEuler(E);M.compose(V.set(X1,Y1,p.z),Q,SC.setScalar(s));rise.im.setMatrixAt(n++,M);if(n%2)add(X1,Y1,p.z,(rise.lan?2.4:1.7)*s,rise.lan?warm:gold,rise.lan?.6:.55);}
  rise.im.count=n;rise.im.instanceMatrix.needsUpdate=true;};
 const warm=C('#ff9a4a'),gold=C('#ffd766'),eyeC=C('#9fe6ff');
 // --- the falls
 let fall=null;if(L.falls){const w=L.falls.x1-L.falls.x0+3,h=76,g=new THREE.PlaneGeometry(w,h),m=shader(`void main(){vec2 p=vec2(wp.x,wp.y);float s=fb(vec2(p.x*1.35+vn(vec2(p.x*.4,p.y*.12))*1.1,p.y*.17+t*2.1));float s2=vn(vec2(p.x*4.2,p.y*.42+t*4.6));float l=smoothstep(.38,.78,s)+.35*smoothstep(.6,.95,s2);
   float e=smoothstep(0.,.13,u.x+(vn(vec2(p.y*.35+t*.8,3.))-.5)*.05)*smoothstep(1.,.87,u.x+(vn(vec2(p.y*.35+t*.8,9.))-.5)*.05);float mist=smoothstep(.29,.12,u.y+(fb(vec2(p.x*.22+t*.1,p.y*.16-t*.25))-.5)*.2);
   vec3 c=mix(vec3(.17,.35,.48),vec3(.70,.86,.94),clamp(l*.85,0.,1.));c=mix(c,vec3(.80,.92,.95),mist);gl_FragColor=vec4(c,e*(.66+.3*l)*smoothstep(0.,.1,u.y)*mix(1.,.8,mist));}`,{});own.push(g,m);fall=new THREE.Mesh(g,m);fall.position.set((L.falls.x0+L.falls.x1)/2,L.falls.y+13,-3.4);fall.renderOrder=4;fall.visible=false;root.add(fall);fall.userData.m=m;}
 // --- a flock that was asleep under the bough, and leaves it all at once
 const FN=26;let flock=null;if(kinds.has('flock')){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.10, .62,0,.02, .05,0,-.24,  0,0,.10, .05,0,-.24, -.05,.02,-.46],3));const m=new THREE.MeshBasicMaterial({color:'#ffffff',side:THREE.DoubleSide,fog:false}),im=new THREE.InstancedMesh(g,m,FN*2);for(let i=0;i<FN;i++)for(const k of[0,1])im.setColorAt(i*2+k,C(['#fff6e0','#ff9c86','#ffd766'][i%3]).multiplyScalar(k?.86:1));im.frustumCulled=false;im.visible=false;im.layers.set(1);root.add(im);own.push(g,m,{dispose(){im.dispose();}});
  flock={im,t:-1,x:0,y:0,p:Array.from({length:FN},(_,i)=>({x:3+i*.62+R.range(-1,1),z:i%5===0?R.range(1,3.4):R.range(-7,-.8),d:i*.028+R.range(0,.16),vx:R.range(2.5,8),vy:R.range(2.6,5),s:R.range(1.5,2.5),a:R()*6}))};}
 const fly=dt=>{if(!flock||flock.t<0)return;flock.t+=dt;if(flock.t>4.2){flock.t=-1;flock.im.visible=false;return;}flock.im.visible=true;flock.p.forEach((p,i)=>{const q=Math.max(0,flock.t-p.d),X1=flock.x+p.x+p.vx*q,Y1=flock.y-1.6+p.vy*q+1.1*q*q+Math.sin(tm*3+p.a)*.15,f=Math.sin(tm*19+p.a)*.85+.25;for(const k of[0,1]){E.set(-.95,k?Math.PI:0,0);M.identity();E.set(.55,1.15,(k?-1:1)*f,'YXZ');Q.setFromEuler(E);M.compose(V.set(X1,Y1,p.z),Q,SC.set((k?-1:1)*p.s,p.s,p.s*1.15));flock.im.setMatrixAt(i*2+k,M);}});flock.im.instanceMatrix.needsUpdate=true;};
 // --- many small eyes in the dark
 const EN=12,eyes=kinds.has('eyes')?Array.from({length:EN},(_,i)=>({x:(i%2?-1:1)*(2.4+R()*7)-.6,y:-3.4+(i*.618%1)*11.6,z:R.range(-2.4,-1.3),s:R.range(1.0,1.75),b:R()*4,d:R()*1.4})):[];
 // each pair is one quad: two round eyes, wet and pale, with pupils that never leave Ziki
 let eyeI=null,eyeA=null,eyeM=null;if(eyes.length){const g=new THREE.InstancedBufferGeometry(),p=new THREE.PlaneGeometry(2,1.2);g.index=p.index;g.setAttribute('position',p.attributes.position);g.setAttribute('uv',p.attributes.uv);eyeA=new THREE.InstancedBufferAttribute(new Float32Array(EN*4),4);eyeA.setUsage(THREE.DynamicDrawUsage);const eb=eyeI=new THREE.InstancedBufferAttribute(new Float32Array(EN*2),2);eb.setUsage(THREE.DynamicDrawUsage);g.setAttribute('ip',eyeA);g.setAttribute('ib',eb);
  eyeM=keepMark(shader(`uniform vec2 at;varying vec2 k;varying vec2 lk;void main(){vec2 p=(u-.5)*vec2(2.,1.2);float sx=p.x<0.?-1.:1.;vec2 e=p-vec2(.47*sx,0.);float tl=e.x*sx;float ey=e.y/max(.04,k.y);float d=length(vec2(e.x,ey))-.31;float a=smoothstep(.02,-.02,d);float gl=exp(-max(d,0.)*7.)*.42*smoothstep(.62,.3,abs(p.y))*smoothstep(1.,.7,abs(p.x));
   vec2 q=vec2(e.x,ey);vec3 ir=mix(vec3(.80,1.,.94),vec3(.35,.72,.95),smoothstep(.05,.31,length(q)));float pu=length((q-lk*.125)*vec2(1.18,.92))-.155;ir=mix(ir,vec3(.02,.03,.10),smoothstep(.02,-.02,pu));ir=mix(ir,vec3(1.),smoothstep(.02,-.015,length(q-lk*.125-vec2(-.05,.07))-.045));ir*=.72+.4*smoothstep(-.3,.25,ey);ir=mix(ir,vec3(.05,.08,.2),smoothstep(.09,-.02,.31-ey*.9+tl*.35-.18)*.8);
   vec3 c=mix(vec3(.55,.9,1.),ir,a);float o=max(a,gl)*k.x;if(o<.004)discard;gl_FragColor=vec4(c,o);}`,{at:{value:new THREE.Vector2()}},{vs:`attribute vec4 ip;attribute vec2 ib;uniform vec2 at;varying vec2 u;varying vec3 wp;varying vec2 k;varying vec2 lk;void main(){u=uv;k=ib;wp=ip.xyz;vec2 d=at-ip.xy;lk=d/max(1.4,length(d));vec4 v=viewMatrix*vec4(ip.xyz,1.);v.xy+=position.xy*ip.w;gl_Position=projectionMatrix*v;}`,m:{}}),true);
  const m=new THREE.Mesh(g,eyeM);m.frustumCulled=false;m.renderOrder=11;m.layers.set(1);m.visible=false;root.add(m);own.push(g,eyeM);eyes.mesh=m;}
 X.event=(kind,e)=>{H.event(kind);
  if(kind==='bough'){for(const d of drops)if(Math.abs(d.b.x0-e.at)<.1&&d.t<0){d.t=0;d.o.visible=true;X.sound?.('creak');}}
  else if(kind==='break'){gfx.shake(.6);X.sound?.('crash');}
  else if(kind==='lanterns'){rise.t=0;rise.x=S.x+9;rise.y=S.y;X.open=1;X.sound?.('release');}
  else if(kind==='swarm'){rise.t=0;X.open=1;X.sound?.('release');}
  else if(kind==='flock'){flock.t=0;flock.x=S.x+3;flock.y=surf(L.branches[S.branch],S.x);X.sound?.('flock');}
  else if(kind==='falls')X.sound?.('roar');
  else if(kind==='storm'){X.flash=1;gfx.shake(.7);X.sound?.('storm');}
  else if(kind==='dive')X.sound?.('hush');
  else if(kind==='surge'){gfx.shake(.45);X.sound?.('surge');}
  else if(kind==='stumble')X.sound?.('soft');
  else if(kind==='deep')X.sound?.('deep');
  else if(kind==='eyes'){X.eyes=5.2;X.sound?.('hush');}
  else if(kind==='peek'){X.sound?.('watch');}
  else if(kind==='light'){X.open=1;X.sound?.('dawn');}
  else if(kind==='wake'){X.open=1;X.sound?.('release');}};
 let sp=0;
 X.update=(dt,t,x,y,cam,add)=>{tm=t;X.flash=Math.max(0,X.flash-dt*1.9);X.open=Math.max(0,X.open-dt/6.5);boughs(dt,x);riseAt(dt,add,x,y);fly(dt);
  if(fall){fall.visible=L.falls.x0-4<cam.right+3&&L.falls.x1+4>cam.left-3;fall.userData.m.uniforms.t.value=tm;if(fall.visible&&x>L.falls.x0-6&&x<L.falls.x1){sp-=dt;if(sp<0){sp=.34;V.set(x+Math.sin(tm*5)*3,y-3.4,-1.2);gfx.burst('splash',V,'#e8fbff');}}}
  if(eyes.mesh){eyes.mesh.visible=X.eyes>0;if(X.eyes>0){X.eyes-=dt;const T=5.2-X.eyes,lit=S.glow;eyeM.uniforms.at.value.set(x,y+.5);eyeM.uniforms.t.value=tm;eyes.forEach((e,i)=>{const k=smooth((T-e.d)*3)*smooth(X.eyes*1.6)*clamp(1.45-lit*.6),q=((tm+e.b)%3.1)/.22,open=q<1?Math.abs(1-q*2):1,ex=x+e.x+Math.sin(tm*.6+e.b)*.3+(e.x>0?1.6:-.6),ey=y+e.y;eyeA.setXYZW(i,ex,ey,e.z,e.s*(cam.w<18?1.15:1.0));eyeI.setXY(i,k,Math.max(.06,open*smooth((T-e.d)*2.2)));if(k>.03)add(ex,ey,e.z-.1,3.4*e.s,eyeC,.16*k);});eyeA.needsUpdate=eyeI.needsUpdate=true;}}
  // sprays at the waterline when the Hush goes under or comes up
  if(H.ev==='dive'){const w=(L.water??y-3);if(H.et>.35&&!X.s1){X.s1=1;X.s2=0;V.set(H.x,w+.3,-.4);gfx.burst('splash',V,'#eaf6ff');gfx.burst('splash',V,'#bcd8ff');}if(H.et>1.85&&!X.s2){X.s2=1;V.set(H.x,w+1,-.4);gfx.burst('splash',V,'#eaf6ff');V.y+=1.6;gfx.burst('splash',V,'#cfe4ff');gfx.shake(.75);X.sound?.('surge');}}else X.s1=X.s2=0;};
 X.dispose=()=>{for(const o of own)o.dispose();};
 return X;
}
