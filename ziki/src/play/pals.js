// The friends: round toy animals made of one body and a list of parts. The same recipe serves the ready-made ones (FRIENDS) and those a child makes (maker.js).
//  recipe {b: body, c: colour, d: belly colour, parts:[{k, p:[x,y,z], n:[x,y,z], s, c, r}], paint: small picture of the finger paint}
//  makePal(ctx, recipe) -> {root, body, update(dt), hop(v), squash(v), spin(v), sing(on), wave(on), mood(name), look(vec3|null), h, w, dispose()}
import * as THREE from 'three';
import {Geo,C,M,mix,mul,sat,sm} from '../gfx/geo.js';
import {clamp,damp,lerp} from '../core/util.js';
const V=THREE.Vector3,TAU=Math.PI*2,{sin,cos,abs,max,min,pow,PI,hypot}=Math;
// bodies: half width, half height, half depth, and how the width changes with height (h: -1 foot, 1 crown)
export const BODIES={
 round:{r:[.56,.5,.5],f:h=>1},
 pear:{r:[.58,.6,.5],f:h=>1.02-.3*sm(-.3,1,h)},
 bean:{r:[.46,.72,.42],f:h=>1+.06*cos(h*4)},
 loaf:{r:[.72,.44,.5],f:h=>1.04-.06*h},
 egg:{r:[.52,.62,.47],f:h=>1.05-.16*h},
 drop:{r:[.58,.7,.5],f:h=>h<0?1.02:1.02-.62*pow(h,1.7)}};
const pt=(B,h,a)=>{const e=2.25,q=pow(max(0,1-pow(abs(h),e)),1/e)*B.f(h);return[cos(a)*q*B.r[0],(h+1)*B.r[1]+.06,sin(a)*q*B.r[2]];};
// a point on the skin that looks at the player: x -1..1 across, h -1..1 up
export function onSkin(b,x,h){const B=BODIES[b],a=PI/2-x*PI/2,p=pt(B,h,a),e=.02,u=pt(B,min(.99,h+e),a),d=pt(B,max(-.99,h-e),a),l=pt(B,h,a+e),r=pt(B,h,a-e);
 const t=new V(u[0]-d[0],u[1]-d[1],u[2]-d[2]),s=new V(r[0]-l[0],r[1]-l[1],r[2]-l[2]),n=s.cross(t).normalize();return{p,n:[n.x,n.y,n.z]};}
function ball(G,b,c,d){const B=BODIES[b],H=22,A=32,top=C(c),bel=C(d),rows=[];
 for(let i=0;i<=H;i++){const h=-cos(i/H*PI),row=[];for(let j=0;j<=A;j++){const a=j/A*TAU,p=pt(B,h,a),e=.03,q=pt(B,min(1,h+e),a),r=pt(B,max(-1,h-e),a),nx=cos(a)/B.r[0],nz=sin(a)/B.r[2],R=hypot(p[0]-0,p[2]),dr=hypot(q[0],q[2])-hypot(r[0],r[2]),dy=q[1]-r[1],l=hypot(nx,nz)||1;
   const front=sat(sin(a)*1.25-.12)*sm(.55,-.15,h+.45*abs(cos(a)))*(1-0);let k=mix(top,mul(top,1.18),sat(h*.6));k=mix(k,mul(top,.72),sm(-.35,-1,h)*.7);k=mix(k,bel,sm(.18,.52,front)*.96);
   row.push(G.v(p[0],p[1],p[2],nx/l*(dy||.01),-dr,nz/l*(dy||.01),k,p[0]/1.5+.5,p[1]/1.6,sin(a)));}rows.push(row);}
 for(let i=0;i<H;i++)for(let j=0;j<A;j++)G.q(rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]);}
// ---- parts. Drawn round the origin, growing along +z (away from the skin), up is +y
const blob=(G,x,y,z,r,c,o={})=>G.in(M(x,y,z,o.rx||0,o.ry||0,o.rz||0),q=>q.lump({r:Array.isArray(r)?r:[r,r,r],d:o.d??2,amp:o.amp||0,c:typeof c==='function'?c:()=>c}));
const horn=(G,pts,r,c,rad=9,seg=9)=>G.tube(pts.map(p=>new V(...p)),r,{rad,seg,c,uv:[0,0]});
const W=C('#ffffff'),K=C('#1c1826');
export const PARTS={
 ear:{up:1,make(G,c){const i=C('#ffb3c6');blob(G,0,.12,.02,[.17,.2,.09],c);blob(G,0,.12,.08,[.1,.13,.05],i);}},
 bunny:{up:1,make(G,c){const i=C('#ffb3c6');horn(G,[[0,-.05,0],[.01,.22,.02],[.03,.46,-.02],[.09,.62,-.02]],t=>.05+.085*sin(PI*min(1,t*.9+.08)),t=>c);horn(G,[[0,.06,.09],[.01,.25,.135],[.04,.45,.09]],t=>.058*sin(PI*min(1,t*.9+.08)),()=>i,7,7);}},
 cat:{up:1,make(G,c){G.lathe([[.19,-.04],[.16,.08],[.09,.22],[.02,.32],[0,.33]],{rad:14,c:()=>c});G.in(M(0,.03,.075,-.16),q=>q.lathe([[.1,0],[.08,.07],[.03,.17],[0,.19]],{rad:10,c:()=>C('#ffb3c6')}));}},
 horn:{up:1,make(G,c){horn(G,[[0,-.04,0],[0,.16,0],[0,.4,.05]],t=>.1*(1-t*.86)*(1+.09*sin(t*40)),t=>mix(c,W,t*.6),10,22);}},
 feeler:{up:1,make(G,c){horn(G,[[0,-.03,0],[.02,.2,.05],[.08,.36,.12]],()=>.026,()=>mul(c,.55),7);blob(G,.09,.4,.13,.085,c);}},
 tuft:{up:1,make(G,c){for(let i=0;i<5;i++){const a=(i-2)*.42;horn(G,[[0,-.04,0],[sin(a)*.12,.12,.02],[sin(a)*.3,.26+.05*cos(a*2),.05]],t=>.055*(1-t*.8),()=>mix(c,W,i%2*.18),6,6);}}},
 crest:{up:1,make(G,c){for(let i=0;i<4;i++)blob(G,0,.1-abs(i-1.2)*.045,.16-i*.13,[.05,.13,.085],mix(c,W,i%2*.2));}},
 leaf:{up:1,make(G,c){horn(G,[[0,-.03,0],[0,.1,0],[.02,.18,0]],()=>.026,()=>C('#7a5a34'),6);for(const s of[-1,1])G.in(M(.02,.16,0,.15,0,s*1.0),q=>q.leaf({len:.3,wid:.2,seg:5,bend:.3,c0:mul(c,.8),c1:mul(c,1.25)}));}},
 flower:{up:0,make(G,c){for(let i=0;i<6;i++){const a=i/6*TAU;blob(G,cos(a)*.12,sin(a)*.12,.035,[.085,.085,.04],c);}blob(G,0,0,.06,[.075,.075,.055],C('#ffc93a'));}},
 star:{up:0,make(G,c){const n=5,P=[];const m=G.v(0,0,.09,0,0,1,mul(c,1.25),0,0,0);for(let i=0;i<n*2;i++){const a=i/(n*2)*TAU+PI/2,r=i%2?.09:.19;P.push(G.v(cos(a)*r,sin(a)*r,.02,cos(a)*.6,sin(a)*.6,.7,c));}for(let i=0;i<n*2;i++)G.t(m,P[i],P[(i+1)%(n*2)]);}},
 heart:{up:0,make(G,c){blob(G,-.065,.04,.03,[.09,.09,.05],c,{rz:.5});blob(G,.065,.04,.03,[.09,.09,.05],c,{rz:-.5});G.in(M(0,-.045,.03,0,0,PI/4),q=>blob(q,0,0,0,[.085,.085,.045],c));}},
 spot:{up:0,make(G,c){blob(G,0,0,0,[.13,.13,.03],c);}},
 nose:{up:0,make(G,c){blob(G,0,0,.05,[.085,.062,.07],c);blob(G,-.025,.03,.1,[.022,.014,.012],W,{d:1});}},
 muzzle:{up:0,make(G,c){blob(G,0,0,.0,[.21,.15,.1],c,{d:3});}},
 snout:{up:0,make(G,c){blob(G,0,0,.05,[.17,.12,.12],mix(c,W,.25));for(const s of[-1,1])blob(G,s*.058,.01,.165,[.026,.036,.016],mul(c,.35),{d:1});}},
 beak:{up:0,make(G,c){blob(G,0,.018,.09,[.13,.058,.15],c);blob(G,0,-.045,.07,[.1,.042,.11],mul(c,.8));}},
 trunk:{up:0,make(G,c){horn(G,[[0,.04,-.03],[0,.0,.16],[0,-.16,.24],[.02,-.27,.3],[.04,-.25,.4]],t=>.115-.055*t+.008*sin(t*44),t=>mul(c,1-.12*(sin(t*44)>0?1:0)),11,26);}},
 tail:{up:0,make(G,c){horn(G,[[0,0,-.04],[0,-.02,.18],[.1,.1,.34],[.06,.3,.38]],t=>.075*(1-t*.45),()=>c);blob(G,.05,.33,.38,.075,mix(c,W,.4));}},
 pom:{up:0,make(G,c){for(let i=0;i<9;i++){const a=i*2.4,y=1-2*(i+.5)/9,q=Math.sqrt(1-y*y);blob(G,cos(a)*q*.08,y*.08,.07+sin(a)*q*.06,.075,mix(c,W,.35+.1*(i%3)),{d:1});}}},
 wing:{up:0,make(G,c){for(let i=0;i<4;i++)G.in(M(0,.05,.02,0,0,-1.1-i*.36),q=>blob(q,0,.2-.018*i,0,[.075,.21-.022*i,.035],mix(c,W,.22*i)));}},
 fin:{up:0,make(G,c){for(let i=0;i<3;i++)G.in(M(0,0,.02,.2,0,(i-1)*.55),q=>blob(q,0,.14,.02,[.06,.17,.03],mix(c,W,.12*i)));}},
 shell:{up:0,make(G,c){const n=34;for(let i=0;i<n;i++){const t=i/n,a=t*TAU*2.1,r=.31*(1-t*.94);blob(G,cos(a)*r,sin(a)*r,.05+t*.17,.125*(1-t*.55),mix(c,W,.32*(i%4===0)),{d:1});}}},
 mane:{up:0,make(G,c){for(let i=0;i<15;i++){const a=i/15*TAU;blob(G,cos(a)*.47,sin(a)*.43,-.06,[.15,.15,.12],mix(c,mul(c,1.3),i%2));}}},
 cheek:{up:0,make(G,c){blob(G,0,0,0,[.085,.06,.018],c);}},
 spike:{up:0,make(G,c){for(let i=0;i<7;i++){const a=i/6*TAU,r=i===6?0:.13;G.in(M(cos(a)*r,sin(a)*r,0,PI/2-sin(a)*.35*(r>0),0,-cos(a)*.35*(r>0)),q=>q.lathe([[.055,-.02],[.035,.1],[0,.2]],{rad:7,c:k=>mix(c,W,k*.55)}));}}},
 hat:{up:1,make(G,c){G.lathe([[.3,-.03],[.31,.0],[.18,.03],[.165,.26],[.14,.3],[0,.3]],{rad:20,c:(k,a,ny,j)=>k>.36&&k<.62?W:c});}},
 bow:{up:1,make(G,c){for(const s of[-1,1])blob(G,s*.13,.05,.02,[.13,.095,.06],mix(c,W,.08),{rz:s*.35});blob(G,0,.05,.05,.06,mul(c,.8));}}};
export const PARTCOL={nose:'#3a2430',beak:'#ff9d2e',cheek:'#ff8fa6',flower:'#ff7fb6',star:'#ffd23f',heart:'#ff5b7c',leaf:'#3fae4c',hat:'#7a5cff',bow:'#ff5b7c',horn:'#ffd98a'};
// eyes: a white ball, a big dark pupil with two lights in it. One mesh, squeezed to blink
const EYES={big:[.17,.62],wide:[.135,.66],tiny:[.075,1.2],sleepy:[.155,.6],spark:[.17,.74]};
export const EYEKINDS=Object.keys(EYES);
function eyeGeo(k,lid='#ffffff'){const[r,p]=EYES[k]||EYES.big,G=new Geo(),dot=k==='tiny';if(!dot)blob(G,0,0,0,[r,r,r*.62],W,{d:3});const z=dot?0:r*.36,q=r*p;blob(G,0,0,z,[q,q*1.06,r*.36],(t,ny,e)=>mix(K,C(k==='spark'?'#4a3aa8':'#4a3028'),sat(.75-t*1.5)),{d:3});
 blob(G,-q*.34,q*.38,z+r*.3,[q*.32,q*.32,q*.14],W,{d:1});blob(G,q*.34,-q*.36,z+r*.29,[q*.16,q*.16,q*.1],W,{d:1});if(k==='sleepy')blob(G,0,r*.52,r*.06,[r*1.08,r*.62,r*.74],C(lid),{d:2});return G.build();}
const cache=new Map(),keep=(k,f)=>{let v=cache.get(k);if(!v)cache.set(k,v=f());return v;};
// a toy skin: soft, a little shiny, light round the edge. The finger paint lies over the colours of the body
function skin(map){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:0});const pm={value:map||null};m.onBeforeCompile=s=>{s.uniforms.pm=pm;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aS;varying vec3 vPm;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPm=vec3(uv,aS);');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vPm;${map?'uniform sampler2D pm;':''}`).replace('#include <color_fragment>',`#include <color_fragment>\n${map?'{vec4 q=texture2D(pm,vPm.xy);diffuseColor.rgb=mix(diffuseColor.rgb,q.rgb/max(q.a,.01),q.a);}':''}`).replace('#include <opaque_fragment>','float rf=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=(diffuseColor.rgb*.55+.12)*rf;\n#include <opaque_fragment>');};
 m.defines={...m.defines,USE_UV:'',...(map?{PAINT:1}:{})};m.customProgramCacheKey=()=>'pal'+(map?1:0);return m;}
export const plain=()=>keep('plain',()=>skin(null));
const layer=(o,cast=true)=>{o.layers.set(1);o.castShadow=cast;return o;};
const up=new V(0,1,0),fw=new V(0,0,1);
// how a part sits on the skin: decorations look away from it; ears and hats stand up straight, leaning out a little
export function seat(part,out=new THREE.Matrix4()){const P=PARTS[part.k],n=new V(...part.n),q=new THREE.Quaternion(),p=new V(...part.p),s=part.s||1;if(P?.up){const a=clamp(-n.x*.75,-.9,.9)+(part.r||0);q.setFromEuler(new THREE.Euler(clamp(n.z*.25,-.3,.3),0,a));p.addScaledVector(n,-.03);}
 else{if(part.k==='wing'||part.k==='fin'){n.z+=1.1;n.normalize();}q.setFromUnitVectors(fw,n);if(part.r)q.multiply(new THREE.Quaternion().setFromAxisAngle(fw,part.r));}const flip=part.p[0]<-.02&&P&&!P.up&&part.k!=='shell'?-1:1;return out.compose(p,q,new V(s*(P?.up&&part.p[0]<-.02?-1:flip),s,s));}
export function partGeo(k,c){return keep('part'+k+c,()=>{const G=new Geo();PARTS[k].make(G,C(c));return G.build();});}
const flipFix=(G,from,m)=>{if(m.determinant()<0)for(let i=from;i<G.i.length;i+=3){const t=G.i[i];G.i[i]=G.i[i+1];G.i[i+1]=t;}};
export function bodyGeo(r,withParts=true){const G=new Geo(),c=C(r.c);ball(G,r.b,r.c,r.d||'#fff1d8');const B=BODIES[r.b],fx=B.r[0]*.46,dk=mul(c,.8);
 for(const s of[-1,1]){blob(G,s*fx,.05,.16,[.15,.075,.2],r.f?C(r.f):dk);}
 if(!r.noarm)for(const s of[-1,1])blob(G,s*B.r[0]*.98,B.r[1]*.82,.12,[.09,.17,.1],dk,{rz:s*.45});
 if(withParts)for(const p of r.parts||[]){if(p.k==='eye')continue;const m=seat(p),i=G.i.length;G.in(m,q=>PARTS[p.k].make(q,C(p.c||PARTCOL[p.k]||r.c)));flipFix(G,i,m);}
 // only the round body takes paint; feet and parts stay outside it
 const g=G.build(),n=(22+1)*(32+1),u=g.attributes.uv,a=g.attributes.aS;for(let i=n;i<u.count;i++){u.setXY(i,0,0);a.setX(i,-1);}return g;}
const keyOf=r=>JSON.stringify([r.b,r.c,r.d,r.f,r.noarm,r.parts]);
export function makePal(ctx,r,o={}){const root=new THREE.Group(),rig=new THREE.Group(),B=BODIES[r.b];root.add(rig);let own=null,tex=null;
 const shared=o.live?null:keyOf(r),geo=o.live?(own=bodyGeo(r,false)):keep(shared,()=>bodyGeo(r));let m=plain();
 if(o.canvas||r.paint){const cv=o.canvas||document.createElement('canvas');tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.premultiplyAlpha=false;if(!o.canvas){cv.width=cv.height=192;const im=new Image();im.onload=()=>{cv.getContext('2d').drawImage(im,0,0,192,192);tex.needsUpdate=true;};im.src=r.paint;}m=skin(tex);}
 const body=layer(new THREE.Mesh(geo,m));rig.add(body);
 const eyes=[],E=(r.parts||[]).filter(p=>p.k==='eye'),addEye=p=>{const g=new THREE.Group(),e=layer(new THREE.Mesh(keep('eye'+(p.e||'big')+(p.e==='sleepy'?r.c:''),()=>eyeGeo(p.e||'big',r.c)),plain()),false);g.add(e);rig.add(g);const q={g,e,p};eyes.push(q);seatEye(q);return q;},seatEye=({g,p})=>{const n=new V(...p.n);n.y*=.5;n.x*=.55;n.normalize();g.quaternion.setFromUnitVectors(fw,n);g.position.set(...p.p).addScaledVector(n,-.02);g.scale.setScalar(p.s||1);};
 E.forEach(addEye);
 // the mouth: a smile that opens into a round singing mouth
 const mp=onSkin(r.b,0,r.m??(r.b==='loaf'?-.02:.0)),mo=new THREE.Group();mo.position.set(...mp.p);mo.quaternion.setFromUnitVectors(fw,new V(mp.n[0],mp.n[1]*.6,mp.n[2]).normalize());
 const smile=layer(new THREE.Mesh(keep('smile',()=>{const G=new Geo(),P=[];for(let i=0;i<=8;i++){const a=-.95+i/8*1.9;P.push([sin(a)*.115,-cos(a)*.085+.05,.012]);}horn(G,P,t=>.0155,()=>C('#4a2030'),7,14);return G.build();}),plain()),false),open=layer(new THREE.Mesh(keep('open',()=>{const G=new Geo();blob(G,0,-.03,0,[.1,.1,.028],C('#5a1828'));blob(G,0,-.075,.014,[.066,.045,.022],C('#ff7d93'));return G.build();}),plain()),false);
 mo.add(smile,open);open.visible=false;mo.visible=!r.nomouth;rig.add(mo);
 let T=Math.random()*9,bl=1+Math.random()*3,sq=[0,0],sp=[0,0],jy=0,jv=0,singT=0,singOn=false,waveOn=false,mood='idle',lx=0,ly=0,tilt=[0,0],gone=false;const tv=new V();let target=null;
 const spring=(a,k,c,dt,to=0)=>{a[1]+=((to-a[0])*k-a[1]*c)*dt;a[0]+=a[1]*dt;};
 const api={root,rig,body,eyes,addEye,seatEye,recipe:r,h:B.r[1]*2+.06,w:B.r[0],yaw:0,lean:0,mouth:mo,get air(){return jy;},
  hop(v=3.2){if(jy<=.001){jv=v;sq[1]-=3;}},squash(v){sq[1]+=v;},spin(v){sp[1]+=v;},tip(v){tilt[1]+=v;},sing(s=.4){singT=s;},hold(on){singOn=on;},mood(m){mood=m;},look(v){target=v;},blink(){bl=.12;},
  update(dt){T+=dt;bl-=dt;if(bl<0)bl=1.6+Math.random()*3.4;spring(sq,230,10,dt);spring(sp,42,6.5,dt);spring(tilt,90,6,dt);
   if(jv||jy>0){jv-=17*dt;jy+=jv*dt;if(jy<=0){jy=0;if(jv<-1)sq[1]-=abs(jv)*1.15;jv=0;}}
   singT=max(0,singT-dt);const s=clamp(sq[0],-.36,.4),br=.014*sin(T*2.3),st=clamp(jv*.018,-.1,.12);rig.scale.set(1-s*.5-br*.5-st*.5,1+s+br+st,1-s*.5-br*.5-st*.5);rig.position.y=jy;
   const joy=mood==='joy'?1:0,scare=mood==='scared'?1:0;rig.rotation.set(0,api.yaw+sp[0],tilt[0]+api.lean+(joy*.09*sin(T*9))+(scare*.03*sin(T*46)));
   const o=singOn||singT>0||scare,k=open.visible=!!(o||joy);smile.visible=!k;if(k){const w=scare?.8:joy&&!o?1.15:1,h=scare?.8:joy&&!o?.8:1.05+.25*sin(T*17);open.scale.set(w,h,1);}
   if(target){tv.copy(target);root.worldToLocal(tv);lx=damp(lx,clamp(tv.x*.5,-1,1),9,dt);ly=damp(ly,clamp((tv.y-.7)*.5,-1,1),9,dt);}else{lx=damp(lx,.45*sin(T*.7),3,dt);ly=damp(ly,.1*sin(T*.43),3,dt);}
   const lid=mood==='sleep'?.08:bl<.13?max(.08,abs(bl-.065)/.065):scare?1.15:joy?.94:1;for(const q of eyes){q.e.scale.y=lid;q.e.rotation.set(-ly*.3,lx*.42,0);}},
  // while a child works on it: a new body, or parts as they are now
  rebuild(){if(!o.live)return;body.geometry.dispose();body.geometry=own=bodyGeo(r,false);const B2=BODIES[r.b];api.h=B2.r[1]*2+.06;api.w=B2.r[0];const q=onSkin(r.b,0,r.m??0);mo.position.set(...q.p);mo.quaternion.setFromUnitVectors(fw,new V(q.n[0],q.n[1]*.6,q.n[2]).normalize());},
  painted(){if(tex)tex.needsUpdate=true;},
  dispose(){if(gone)return;gone=true;own?.dispose();if(tex){tex.dispose();m.dispose();}root.removeFromParent();}};
 return api;}
// ---- the ready-made friends. at(x,h): across and up on the skin
const P=(b,k,x,h,o={})=>({k,...onSkin(b,x,h),...o}),two=(b,k,x,h,o={})=>[P(b,k,-x,h,o),P(b,k,x,h,o)],ey=(b,x,h,e='big',s=1)=>two(b,'eye',x,h,{e,s});
const F=(id,b,c,d,parts,o={})=>({id,b,c,d,parts,...o});
export const FRIENDS=[
 F('bunny','egg','#f7b7cf','#fff3ee',[...ey('egg',.3,.3),...two('egg','bunny',.42,.86),P('egg','nose',0,.12,{c:'#ff6f91',s:.8}),...two('egg','cheek',.52,.02),P('egg','pom',2,-.5)],{m:-.12}),
 F('bear','pear','#c98a52','#ffe2b8',[...ey('pear',.28,.32,'wide'),...two('pear','ear',.72,.72),P('pear','muzzle',0,.02,{c:'#ffe2b8',s:1}),P('pear','nose',0,.16,{s:1.05,c:'#4a2c2a'})],{m:-.2}),
 F('frog','loaf','#5ecb4e','#f2f7b0',[...two('loaf','eye',.42,.74,{e:'big',s:1.28}),...two('loaf','cheek',.6,.12,{c:'#ffa35e'})],{m:.12}),
 F('chick','round','#ffd43c','#fff3b0',[...ey('round',.3,.28,'wide'),P('round','beak',0,.02),P('round','tuft',0,.97,{c:'#ff9d2e',s:.8}),...two('round','wing',.86,.0,{c:'#ffb52e',s:.8})],{noarm:1,f:'#ff9d2e',nomouth:1}),
 F('elephant','loaf','#8fb3e8','#d8e6ff',[...ey('loaf',.34,.34,'wide'),P('loaf','trunk',0,.08),...two('loaf','ear',.84,.35,{s:1.9})],{m:-.5,nomouth:1}),
 F('cat','pear','#ff9b4a','#fff0d8',[...ey('pear',.32,.26,'spark'),...two('pear','cat',.62,.84),P('pear','nose',0,.06,{c:'#ff6f91',s:.62}),P('pear','spot',0,.72,{c:'#d9682a',s:.55}),P('pear','spot',.26,.68,{c:'#d9682a',s:.42}),P('pear','spot',-.26,.68,{c:'#d9682a',s:.42}),P('pear','tail',1.7,-.35)],{m:-.1}),
 F('dino','bean','#46c3a3','#e8f8c8',[...ey('bean',.34,.44),P('bean','crest',0,.97,{c:'#ff8a4a',s:1.15}),P('bean','spot',.62,-.1,{c:'#2a9a86',s:.7}),P('bean','spot',-.66,.12,{c:'#2a9a86',s:.55}),P('bean','spot',-.58,-.35,{c:'#2a9a86',s:.8})],{m:.12}),
 F('pig','round','#ff9fbc','#ffd6e2',[...ey('round',.34,.34,'wide'),P('round','snout',0,.02,{c:'#ff7ba2',s:1.05}),...two('round','cat',.6,.82,{s:.75,c:'#ff7ba2'})],{m:-.34}),
 F('owl','egg','#8a6be0','#e6dcff',[...ey('egg',.3,.34,'big',1.35),P('egg','beak',0,.12,{s:.62}),...two('egg','cat',.52,.9,{s:.7}),...two('egg','wing',.88,-.05,{c:'#6a4cc0'})],{noarm:1,f:'#ff9d2e',nomouth:1}),
 F('snail','loaf','#ffcf6a','#fff2cc',[...ey('loaf',.3,.5,'wide'),...two('loaf','feeler',.3,.94,{c:'#ff8a4a'}),P('loaf','shell',1.02,.35,{c:'#ff6f61',s:1.2})],{m:.1}),
 F('lion','round','#ffc34d','#fff0c4',[P('round','mane',0,.2,{c:'#e8702a',s:1.18}),...ey('round',.3,.3,'wide'),P('round','nose',0,.08,{s:.9}),...two('round','ear',.66,.82,{s:.62})],{m:-.14}),
 F('penguin','egg','#3c4a78','#ffffff',[...ey('egg',.27,.36,'wide'),P('egg','beak',0,.14,{s:.72}),...two('egg','fin',.92,.05,{c:'#2f3a62',s:1.1}),...two('egg','cheek',.5,.14)],{noarm:1,f:'#ff9d2e',nomouth:1}),
 F('hedgehog','loaf','#b98256','#ffe8c8',[...ey('loaf',.24,.2,'wide'),P('loaf','nose',0,.02),P('loaf','spike',0,.93,{c:'#7a4a34',s:1.25}),P('loaf','spike',.55,.72,{c:'#7a4a34',s:1.2}),P('loaf','spike',-.55,.72,{c:'#7a4a34',s:1.2}),P('loaf','spike',.92,.35,{c:'#7a4a34'}),P('loaf','spike',-.92,.35,{c:'#7a4a34'})],{m:-.22}),
 F('unicorn','pear','#fdf3ff','#ffffff',[...ey('pear',.32,.24,'spark'),P('pear','horn',0,.95),P('pear','tuft',.36,.9,{c:'#ff7fb6'}),P('pear','tuft',-.36,.9,{c:'#7ab8ff'}),...two('pear','cheek',.52,-.02)],{m:-.02}),
 F('octopus','round','#ff6f8e','#ffc2cf',[...ey('round',.36,.26,'big',1.12),P('round','hat',0,.97,{c:'#3d7bff',s:.8}),...two('round','spot',.75,-.3,{c:'#ffd0da',s:.6}),...two('round','spot',.6,.7,{c:'#ffd0da',s:.45})],{m:-.05}),
 F('sheep','round','#fffaf0','#ffe9d8',[...ey('round',.27,.2,'sleepy'),P('round','pom',0,.92,{c:'#fffaf0',s:1.9}),P('round','pom',.5,.72,{c:'#fffaf0',s:1.6}),P('round','pom',-.5,.72,{c:'#fffaf0',s:1.6}),P('round','pom',.95,.2,{c:'#fffaf0',s:1.5}),P('round','pom',-.95,.2,{c:'#fffaf0',s:1.5}),P('round','nose',0,.02,{c:'#ff9fb4',s:.7})],{m:-.14,f:'#4a3f52'}),
 F('monster','bean','#7bd66a','#d8ffc0',[P('bean','eye',0,.42,{e:'big',s:1.7}),...two('bean','horn',.5,.88,{s:.72}),P('bean','spot',.6,-.4,{c:'#ffd23f',s:.6}),P('bean','spot',-.5,-.55,{c:'#ffd23f',s:.75})],{m:-.05}),
 F('mouse','pear','#a9b4c8','#f2f4fa',[...ey('pear',.28,.22,'wide'),...two('pear','ear',.68,.74,{s:1.6}),P('pear','nose',0,.06,{c:'#ff6f91',s:.72}),P('pear','bow',.42,.94,{s:.8})],{m:-.12}),
 F('bee','round','#ffd02e','#fff1a8',[...ey('round',.32,.26,'big'),...two('round','feeler',.34,.92,{c:'#3a2430',s:.9}),...two('round','wing',1.35,.45,{c:'#dff4ff',s:1.3}),...two('round','spot',.85,-.05,{c:'#3a2430',s:.9}),...two('round','spot',.85,.55,{c:'#3a2430',s:.6})],{m:-.04}),
 F('dragon','pear','#ff6a4d','#ffe0a0',[...ey('pear',.32,.3,'spark'),...two('pear','horn',.5,.9,{s:.7}),P('pear','snout',0,.06,{c:'#ff8a5c',s:.8}),...two('pear','wing',1.2,.3,{c:'#ffb03a',s:1.35}),P('pear','crest',0,.96,{c:'#ffc93a',s:.7})],{m:-.2})];
export const friend=id=>FRIENDS.find(f=>f.id===id)||FRIENDS[0];
