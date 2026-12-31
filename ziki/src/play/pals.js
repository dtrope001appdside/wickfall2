// The friends: round toy animals made of one body and a list of parts. The same recipe serves the ready-made ones (FRIENDS) and those a child makes (maker.js).
//  recipe {b: body, c: colour, d: belly colour, parts:[{k, p:[x,y,z], n:[x,y,z], s, c, r}], paint: small picture of the finger paint}
//  makePal(ctx, recipe) -> {root, body, update(dt), hop(v), squash(v), spin(v), sing(on), wave(on), mood(name), look(vec3|null), h, w, dispose()}
import * as THREE from 'three';
import {Geo,C,M,mix,mul,sat,sm} from '../gfx/geo.js';
import {clamp,damp,lerp} from '../core/util.js';
import {OWN} from './shapes.js';
const V=THREE.Vector3,TAU=Math.PI*2,{sin,cos,abs,max,min,pow,PI,hypot}=Math;
// bodies: half width, half height, half depth, and how the width changes with height (h: -1 foot, 1 crown)
export const BODIES={
 round:{r:[.56,.5,.5],f:h=>1},
 pear:{r:[.58,.6,.5],f:h=>1.02-.3*sm(-.3,1,h)},
 bean:{r:[.46,.72,.42],f:h=>1+.06*cos(h*4)},
 loaf:{r:[.72,.44,.5],f:h=>1.04-.06*h},
 egg:{r:[.52,.62,.47],f:h=>1.05-.16*h},
 drop:{r:[.58,.7,.5],f:h=>h<0?1.02:1.02-.62*pow(h,1.7)}};
export const shape=b=>BODIES[b]||OWN[b]||BODIES.round;
const pt=(B,h,a)=>{const e=2.25,q=pow(max(0,1-pow(abs(h),e)),1/e)*B.f(h);return[cos(a)*q*B.r[0],(h+1)*B.r[1]+(B.y??.06),sin(a)*q*B.r[2]+(B.z?B.z(h):0)];};
// a point on the skin that looks at the player: x -1..1 across, h -1..1 up
export function onSkin(b,x,h){const B=shape(b),a=PI/2-x*PI/2,p=pt(B,h,a),e=.02,u=pt(B,min(.99,h+e),a),d=pt(B,max(-.99,h-e),a),l=pt(B,h,a+e),r=pt(B,h,a-e);
 const t=new V(u[0]-d[0],u[1]-d[1],u[2]-d[2]),s=new V(r[0]-l[0],r[1]-l[1],r[2]-l[2]),n=s.cross(t).normalize();return{p,n:[n.x,n.y,n.z]};}
function ball(G,b,c,d){const B=shape(b),own=!BODIES[b],H=own?34:22,A=own?48:32,top=C(c),bel=C(d),rows=[];
 for(let i=0;i<=H;i++){const h=-cos(i/H*PI),row=[];for(let j=0;j<=A;j++){const a=j/A*TAU,p=pt(B,h,a),e=.03,q=pt(B,min(1,h+e),a),r=pt(B,max(-1,h-e),a),nx=cos(a)/B.r[0],nz=sin(a)/B.r[2],R=hypot(p[0]-0,p[2]),dr=hypot(q[0],q[2])-hypot(r[0],r[2]),dy=q[1]-r[1],l=hypot(nx,nz)||1;
   const front=sat(sin(a)*1.25-.12)*sm(.55,-.15,h+.45*abs(cos(a)))*(1-0);let k=mix(top,mul(top,1.18),sat(h*.6));k=mix(k,mul(top,.72),sm(-.35,-1,h)*.7);k=mix(k,bel,sm(.18,.52,front)*.96);{const q=B.tint?.(h,a,top);if(q)k=mul(q,1-.22*sm(-.35,-1,h));}
   let N=[nx/l*(dy||.01),-dr,nz/l*(dy||.01)];if(B.z&&abs(h)<.96){const u=pt(B,h,a+.03),v=pt(B,h,a-.03),t=[q[0]-r[0],q[1]-r[1],q[2]-r[2]],s=[u[0]-v[0],u[1]-v[1],u[2]-v[2]];N=[t[1]*s[2]-t[2]*s[1],t[2]*s[0]-t[0]*s[2],t[0]*s[1]-t[1]*s[0]];}
   row.push(G.v(p[0],p[1],p[2],N[0],N[1],N[2],k,p[0]/1.5+.5,p[1]/1.6,sin(a)));}rows.push(row);}
 for(let i=0;i<H;i++)for(let j=0;j<A;j++)G.q(rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]);}
// ---- parts. Drawn round the origin, growing along +z (away from the skin), up is +y
const blob=(G,x,y,z,r,c,o={})=>G.in(M(x,y,z,o.rx||0,o.ry||0,o.rz||0),q=>q.lump({r:Array.isArray(r)?r:[r,r,r],d:o.d??2,amp:o.amp||0,c:typeof c==='function'?c:()=>c}));
const horn=(G,pts,r,c,rad=9,seg=9)=>G.tube(pts.map(p=>new V(...p)),r,{rad,seg,c,uv:[0,0]});
const W=C('#ffffff'),K=C('#1c1826');
export const PARTS={
 brow:{up:0,make(G,c){horn(G,[[-.11,-.02,.03],[0,.035,.05],[.11,.0,.03]],t=>.026*sin(PI*(.12+.76*t)),()=>c,7,8);}},
 lash:{up:0,make(G,c){for(const i of[-1,0,1])horn(G,[[i*.05,0,.0],[i*.085,.07,.04]],t=>.013*(1-t*.6),()=>C('#2a1c34'),5,3);}},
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
const MORE={tall:[.15,.74,1.32],dot:[.1,1.1,1.25],huge:[.2,.6,1]},EYES={big:[.17,.62],wide:[.135,.66],tiny:[.075,1.2],sleepy:[.155,.6],spark:[.17,.74]};
export const EYEKINDS=Object.keys(EYES);
function eyeGeo(k,lid='#ffffff',iris){const[r,p]=EYES[k]||MORE[k]||EYES.big,G=new Geo(),dot=k==='tiny'||k==='dot';if(!dot)blob(G,0,0,0,[r,r,r*.62],W,{d:3});const z=dot?0:r*.36,q=r*p;blob(G,0,0,z,[q,q*1.06,r*.36],(t,ny,e)=>mix(K,C(iris||(k==='spark'?'#4a3aa8':'#4a3028')),sat((iris?1.15:.75)-t*1.5)),{d:3});
 blob(G,-q*.34,q*.38,z+r*.3,[q*.32,q*.32,q*.14],W,{d:1});blob(G,q*.34,-q*.36,z+r*.29,[q*.16,q*.16,q*.1],W,{d:1});if(k==='sleepy')blob(G,0,r*.52,r*.06,[r*1.08,r*.62,r*.74],C(lid),{d:2});return G.build();}
// closed mouths: a smile, a wide one, a cat's, one with two front teeth, a laughing one full of teeth, a side smile
function mouthGeo(k){const G=new Geo(),ink=C('#4a2030'),arc=(w,h,x=0,y=0,r=.0155,z=.012)=>{const P=[];for(let i=0;i<=8;i++){const a=-.95+i/8*1.9;P.push([x+sin(a)*w,y-cos(a)*h+h*.6,z-.25*Math.pow(sin(a)*w,2)]);}horn(G,P,()=>r,()=>ink,7,16);};
 if(k==='cat'){arc(.062,.06,-.05,.02);arc(.062,.06,.05,.02);}
 else if(k==='wide'){arc(.36,.17,0,0,.02,.03);for(const s of[-1,1])blob(G,s*.3,.03,.0,[.03,.022,.02],ink,{d:1});}
 else if(k==='buck'){arc(.115,.08);for(const s of[-1,1])blob(G,s*.027,-.065,.018,[.026,.04,.014],W);}
 else if(k==='side'){arc(.13,.09,.03);blob(G,.14,.025,.0,[.02,.014,.014],ink,{d:1});}
 else if(k==='tongue'){arc(.12,.085);blob(G,.03,-.07,.014,[.045,.055,.02],C('#ff7d93'));}
 else if(k==='grin'){const P=n=>{const a=[];for(let i=0;i<=16;i++){const t=-1+i/8;a.push([t*.2,n?-.13*(1-t*t)-.0:.02*(1-t*t)]);}return a;},t=P(0),b=P(1);for(let i=0;i<16;i++){const c=C('#5a1828');const v=(p)=>G.v(p[0],p[1],.014-.3*p[0]*p[0],0,0,1,c);G.q(v(b[i]),v(b[i+1]),v(t[i+1]),v(t[i]));}for(const x of[-.12,-.04,.04,.12])blob(G,x,-.006,.018-.3*x*x,[.034,.034,.012],W);for(const x of[-.07,.07])blob(G,x,-.085,.016-.3*x*x,[.026,.022,.01],W);horn(G,t.map(p=>[p[0],p[1]+.004,.016-.3*p[0]*p[0]]),()=>.012,()=>ink,6,16);horn(G,b.map(p=>[p[0],p[1],.016-.3*p[0]*p[0]]),()=>.012,()=>ink,6,16);}
 else arc(.115,.085);return G.build();}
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
const limbs=G=>({blob:(x,y,z,r,c,o)=>{const m=max(...[].concat(r));blob(G,x,y,z,r,c,{d:m<.07?1:m<.21?2:3,...o});},tube:(p,r,c,seg=10)=>horn(G,p,typeof r==='function'?r:()=>r,typeof c==='function'?c:()=>c,p.length>2?10:9,p.length>2?seg:3),
 cone(p,n,r,l,c0,c1){const q=new THREE.Quaternion().setFromUnitVectors(up,new V(...n).normalize());G.in(new THREE.Matrix4().compose(new V(...p),q,new V(1,1,1)),g=>g.lathe([[r,-.03],[r*.62,l*.45],[0,l]],{rad:8,c:k=>mix(c0,c1,k)}));},
 web(o,l,c){for(let i=0;i<l.length-1;i++){const a=l[i],b=l[i+1],m=[0,1,2].map(k=>(a[k]+b[k])/2*.86+o[k]*.14);for(const z of[-1,1]){const v=p=>G.v(p[0],p[1],p[2]+z*.012,0,.1,z,mix(c,W,.2*(i%2)));for(const[p,q]of[[a,m],[m,b]]){const t=[v(o),v(p),v(q)],w=((p[0]-o[0])*(q[1]-o[1])-(p[1]-o[1])*(q[0]-o[0]))*z>0;w?G.t(t[0],t[1],t[2]):G.t(t[0],t[2],t[1]);}}}}});
export function bodyGeo(r,withParts=true){const G=new Geo(),c=C(r.c);ball(G,r.b,r.c,r.d||'#fff1d8');const nb=G.s.length,B=shape(r.b),fx=B.r[0]*.46,dk=mul(c,.8);
 if(B.x)B.x(limbs(G),c);else{
 for(const s of[-1,1]){blob(G,s*fx,.05,.16,[.15,.075,.2],r.f?C(r.f):dk);}
 if(!r.noarm)for(const s of[-1,1])blob(G,s*B.r[0]*.98,B.r[1]*.82,.12,[.09,.17,.1],dk,{rz:s*.45});}
 if(withParts)for(const p of r.parts||[]){if(p.k==='eye')continue;const m=seat(p),i=G.i.length;G.in(m,q=>PARTS[p.k].make(q,C(p.c||PARTCOL[p.k]||r.c)));flipFix(G,i,m);}
 // only the round body takes paint; feet and parts stay outside it
 const g=G.build(),n=nb,u=g.attributes.uv,a=g.attributes.aS;for(let i=n;i<u.count;i++){u.setXY(i,0,0);a.setX(i,-1);}return g;}
const keyOf=r=>JSON.stringify([r.b,r.c,r.d,r.f,r.noarm,r.parts]);
export function makePal(ctx,r,o={}){const root=new THREE.Group(),rig=new THREE.Group(),B=shape(r.b);root.add(rig);let own=null,tex=null;
 const shared=o.live?null:keyOf(r),geo=o.live?(own=bodyGeo(r,false)):keep(shared,()=>bodyGeo(r));let m=plain();
 if(o.canvas||r.paint){const cv=o.canvas||document.createElement('canvas');tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.premultiplyAlpha=false;if(!o.canvas){cv.width=cv.height=192;const im=new Image();im.onload=()=>{cv.getContext('2d').drawImage(im,0,0,192,192);tex.needsUpdate=true;};im.src=r.paint;}m=skin(tex);}
 const body=layer(new THREE.Mesh(geo,m));rig.add(body);
 const eyes=[],E=(r.parts||[]).filter(p=>p.k==='eye'),addEye=p=>{const g=new THREE.Group(),e=layer(new THREE.Mesh(keep('eye'+(p.e||'big')+(p.e==='sleepy'?r.c:'')+(p.i||''),()=>eyeGeo(p.e||'big',r.c,p.i)),plain()),false);g.add(e);rig.add(g);const q={g,e,p};eyes.push(q);seatEye(q);return q;},seatEye=({g,p})=>{const n=new V(...p.n);n.y*=.5;n.x*=.55;n.normalize();g.quaternion.setFromUnitVectors(fw,n);g.position.set(...p.p).addScaledVector(n,-.02);{const s=p.s||1,t=MORE[p.e]?.[2]||1;g.scale.set(s,s*t,s);}};
 E.forEach(addEye);
 // the mouth: a smile that opens into a round singing mouth
 const mp=onSkin(r.b,0,r.m??(r.b==='loaf'?-.02:.0)),mo=new THREE.Group();mo.position.set(...mp.p);mo.quaternion.setFromUnitVectors(fw,new V(mp.n[0],mp.n[1]*.6,mp.n[2]).normalize());
 const mk=r.mk||'smile',smile=layer(new THREE.Mesh(keep('m.'+mk,()=>mouthGeo(mk)),plain()),false),open=layer(new THREE.Mesh(keep('open',()=>{const G=new Geo();blob(G,0,-.03,0,[.1,.1,.028],C('#5a1828'));blob(G,0,-.075,.014,[.066,.045,.022],C('#ff7d93'));return G.build();}),plain()),false);
 mo.scale.setScalar(r.ms||1.3);mo.add(smile,open);open.visible=false;mo.visible=!r.nomouth;rig.add(mo);
 let T=Math.random()*9,bl=1+Math.random()*3,sq=[0,0],sp=[0,0],jy=0,jv=0,singT=0,singOn=false,waveOn=false,mood='idle',lx=0,ly=0,tilt=[0,0],gone=false;const tv=new V();let target=null;
 const spring=(a,k,c,dt,to=0)=>{a[1]+=((to-a[0])*k-a[1]*c)*dt;a[0]+=a[1]*dt;};
 const api={root,rig,body,eyes,addEye,seatEye,recipe:r,h:B.r[1]*2+(B.y??.06),w:B.r[0],yaw:0,lean:0,mouth:mo,get air(){return jy;},
  hop(v=3.2){if(jy<=.001){jv=v;sq[1]-=3;}},squash(v){sq[1]+=v;},spin(v){sp[1]+=v;},tip(v){tilt[1]+=v;},sing(s=.4){singT=s;},hold(on){singOn=on;},mood(m){mood=m;},look(v){target=v;},blink(){bl=.12;},
  update(dt){T+=dt;bl-=dt;if(bl<0)bl=1.6+Math.random()*3.4;spring(sq,230,10,dt);spring(sp,42,6.5,dt);spring(tilt,90,6,dt);
   if(jv||jy>0){jv-=17*dt;jy+=jv*dt;if(jy<=0){jy=0;if(jv<-1)sq[1]-=abs(jv)*1.15;jv=0;}}
   singT=max(0,singT-dt);const s=clamp(sq[0],-.36,.4),br=.014*sin(T*2.3),st=clamp(jv*.018,-.1,.12);rig.scale.set(1-s*.5-br*.5-st*.5,1+s+br+st,1-s*.5-br*.5-st*.5);rig.position.y=jy;
   const joy=mood==='joy'?1:0,scare=mood==='scared'?1:0;rig.rotation.set(0,api.yaw+sp[0],tilt[0]+api.lean+(joy*.09*sin(T*9))+(scare*.03*sin(T*46)));
   const o=singOn||singT>0||scare,k=open.visible=!!(o||joy);smile.visible=!k;if(k){const w=scare?.8:joy&&!o?1.15:1,h=scare?.8:joy&&!o?.8:1.05+.25*sin(T*17);open.scale.set(w,h,1);}
   if(target){tv.copy(target);root.worldToLocal(tv);lx=damp(lx,clamp(tv.x*.5,-1,1),9,dt);ly=damp(ly,clamp((tv.y-.7)*.5,-1,1),9,dt);}else{lx=damp(lx,.45*sin(T*.7),3,dt);ly=damp(ly,.1*sin(T*.43),3,dt);}
   const lid=mood==='sleep'?.08:bl<.13?max(.08,abs(bl-.065)/.065):scare?1.15:joy?.94:1;for(const q of eyes){q.e.scale.y=lid;q.e.rotation.set(-ly*.3,lx*.42,0);}},
  // while a child works on it: a new body, or parts as they are now
  rebuild(){if(!o.live)return;body.geometry.dispose();body.geometry=own=bodyGeo(r,false);const B2=shape(r.b);api.h=B2.r[1]*2+.06;api.w=B2.r[0];const q=onSkin(r.b,0,r.m??0);mo.position.set(...q.p);mo.quaternion.setFromUnitVectors(fw,new V(q.n[0],q.n[1]*.6,q.n[2]).normalize());},
  painted(){if(tex)tex.needsUpdate=true;},
  dispose(){if(gone)return;gone=true;own?.dispose();if(tex){tex.dispose();m.dispose();}root.removeFromParent();}};
 return api;}
// ---- the ready-made friends. at(x,h): across and up on the skin
const P=(b,k,x,h,o={})=>({k,...onSkin(b,x,h),...o}),two=(b,k,x,h,o={})=>[P(b,k,-x,h,o),P(b,k,x,h,o)],ey=(b,x,h,e='big',s=1)=>two(b,'eye',x,h,{e,s});
const F=(id,b,c,d,parts,o={})=>({id,b,c,d,parts,...o});
// i: the colour of the eyes; mk: the kind of mouth; ms: how big it is
const br=(b,x,h,c,t=.18,s=1)=>[P(b,'brow',-x,h,{c,s,r:-t}),P(b,'brow',x,h,{c,s,r:t})];
export const FRIENDS=[
 F('bunny','bunny','#f7b7cf','#fff3ee',[...ey('bunny',.36,.42,'tall').map(e=>({...e,i:'#b0407a'})),...two('bunny','lash',.5,.66),...two('bunny','bunny',.42,.88,{s:1.5}),P('bunny','nose',0,.3,{c:'#ff6f91',s:.8}),...two('bunny','cheek',.62,.22,{s:1.15}),P('bunny','pom',1.95,-.55,{c:'#ffffff',s:1.3})],{m:.13,mk:'buck',ms:1.35}),
 F('bear','bear','#b8743e','#ffe2b8',[...ey('bear',.32,.62,'tiny',1.15),...two('bear','ear',.86,.82,{s:1.05}),P('bear','muzzle',0,.4,{c:'#ffe2b8',s:1.15}),P('bear','nose',0,.52,{s:1.35,c:'#4a2c2a'}),...br('bear',.32,.78,'#6a3c20',-.1,1.1)],{m:.3,mk:'side',ms:1.25}),
 F('frog','frog','#5ecb4e','#f2f7b0',[{k:'eye',e:'big',s:1.05,i:'#c87a1a',p:[-.37,.88,.27],n:[-.15,.1,1]},{k:'eye',e:'big',s:1.05,i:'#c87a1a',p:[.37,.88,.27],n:[.15,.1,1]},...two('frog','cheek',.72,.1,{c:'#ffa35e',s:1.2}),P('frog','spot',1.3,.5,{c:'#3fae4c',s:.8}),P('frog','spot',-1.3,.2,{c:'#3fae4c',s:.9})],{m:.18,mk:'wide',ms:1.15}),
 F('chick','chick','#ffd43c','#fff3b0',[...ey('chick',.36,.36,'dot',1.1),P('chick','beak',0,.12,{s:1.15}),P('chick','tuft',0,.97,{c:'#ff9d2e',s:1}),...two('chick','wing',.9,.05,{c:'#ffb52e',s:.95}),...two('chick','cheek',.66,.1,{s:.9})],{nomouth:1}),
 F('elephant','elephant','#8fb3e8','#d8e6ff',[...ey('elephant',.32,.5,'tiny',1.25),P('elephant','trunk',0,.22,{s:1.5}),...two('elephant','ear',.92,.5,{s:2.35}),...br('elephant',.32,.72,'#5a7ab8',.25,1.1),P('elephant','tuft',0,.97,{c:'#5a7ab8',s:.7})],{nomouth:1}),
 F('cat','cat','#ff9b4a','#fff0d8',[...ey('cat',.37,.5,'spark',1.05).map(e=>({...e,i:'#2f9a5a'})),...two('cat','cat',.66,.86,{s:1.15}),P('cat','nose',0,.32,{c:'#ff6f91',s:.62}),...two('cat','lash',.52,.72,{s:.8})],{m:.2,mk:'cat',ms:1.35}),
 F('dino','dino','#46c3a3','#e8f8c8',[...ey('dino',.5,.72,'wide',.95).map(e=>({...e,i:'#d8702a'})),...[[.97,1.05],[.9,.9]].map(([h,s],i)=>P('dino','crest',0,h,{c:'#ff8a4a',s:s})).slice(0,1),P('dino','spot',.9,-.4,{c:'#2a9a86',s:.8}),P('dino','spot',-.95,-.3,{c:'#2a9a86',s:.6}),P('dino','spot',-.8,-.62,{c:'#2a9a86',s:.85})],{m:.46,mk:'tongue',ms:1.35}),
 F('pig','pig','#ff9fbc','#ffd6e2',[...ey('pig',.36,.42,'dot',1),P('pig','snout',0,.12,{c:'#ff7ba2',s:1.45}),...two('pig','cat',.62,.86,{s:.95,c:'#ff7ba2'}),...two('pig','cheek',.66,.1,{s:1.3})],{m:-.24,mk:'side',ms:1.3}),
 F('owl','owl','#8a6be0','#e6dcff',[...ey('owl',.33,.44,'huge',1.05).map(e=>({...e,i:'#e8901e'})),P('owl','beak',0,.2,{s:.85}),...two('owl','cat',.6,.9,{s:.95}),...two('owl','wing',.98,.0,{c:'#6a4cc0',s:1.25})],{nomouth:1}),
 F('snail','snail','#ffcf6a','#fff2cc',[...ey('snail',.42,.44,'big',.95),...two('snail','feeler',.42,.9,{c:'#ff8a4a',s:1.15}),...two('snail','cheek',.74,.16,{s:.9})],{m:.06,mk:'smile',ms:1.3}),
 F('lion','lion','#ffc34d','#fff0c4',[...ey('lion',.36,.42,'wide',1.1).map(e=>({...e,i:'#9a5a1a'})),P('lion','muzzle',0,.12,{c:'#fff0c4',s:.95}),P('lion','nose',0,.26,{s:1.2}),...two('lion','ear',.62,.9,{s:.85}),...br('lion',.36,.68,'#b8561e',.1,1.25)],{m:.06,mk:'cat',ms:1.35}),
 F('penguin','penguin','#3c4a78','#ffffff',[...ey('penguin',.33,.5,'tiny',1.15),P('penguin','beak',0,.36,{s:.95}),...two('penguin','cheek',.56,.34)],{nomouth:1}),
 F('hedgehog','hedgehog','#c99260','#ffe8c8',[...ey('hedgehog',.3,.36,'dot',1.05),{k:'nose',p:[0,.44,.68],n:[0,.1,1],s:1.05},...two('hedgehog','cheek',.52,.0),...two('hedgehog','ear',.62,.62,{s:.6})],{m:-.3,mk:'smile',ms:1.05}),
 F('unicorn','unicorn','#fdf3ff','#ffffff',[...ey('unicorn',.52,.56,'spark',.95).map(e=>({...e,i:'#7a4ad8'})),...two('unicorn','lash',.72,.72,{s:1}),P('unicorn','horn',0,.96,{s:1.35}),...two('unicorn','cat',.72,.84,{s:.72})],{m:.5,nomouth:1}),
 F('octopus','octopus','#ff6f8e','#ff9fb2',[...ey('octopus',.34,.2,'huge',.95).map(e=>({...e,i:'#3a5ac8'})),P('octopus','hat',.2,.92,{c:'#3d7bff',s:1.05}),P('octopus','spot',.86,.5,{c:'#ffd0da',s:.8}),P('octopus','spot',-.8,.62,{c:'#ffd0da',s:1}),P('octopus','spot',-1.05,.2,{c:'#ffd0da',s:.6})],{m:-.16,mk:'smile',ms:1.2}),
 F('sheep','sheep','#fffaf0','#5a4a62',[...ey('sheep',.32,.22,'wide',1),P('sheep','nose',0,-.02,{c:'#ff9fb4',s:.9}),P('sheep','flower',.34,.86,{s:1.1})],{m:-.2,mk:'smile',ms:1.1}),
 F('monster','monster','#7bd66a','#d8ffc0',[P('monster','eye',0,.5,{e:'huge',s:1.45,i:'#c83a8a'}),...two('monster','horn',.6,.88,{s:1.05}),P('monster','tuft',0,.98,{c:'#c83a8a',s:1.1}),P('monster','brow',0,.86,{c:'#2f7a4a',s:2,r:.12})],{m:.0,mk:'grin',ms:1.6}),
 F('mouse','mouse','#a9b4c8','#f2f4fa',[...ey('mouse',.36,.3,'dot',.95),...two('mouse','ear',.74,.72,{s:1.75}),P('mouse','nose',0,.12,{c:'#ff6f91',s:.8}),P('mouse','bow',0,.97,{s:.95})],{m:-.1,mk:'buck',ms:1}),
 F('bee','bee','#ffd02e','#ffe278',[...ey('bee',.34,.46,'tall',.95),...two('bee','feeler',.34,.92,{c:'#ff8a2a',s:.95}),...two('bee','cheek',.62,.26)],{m:.2,mk:'smile',ms:1.25}),
 F('dragon','dragon','#ff6a4d','#ffe0a0',[...ey('dragon',.36,.56,'big',.95).map(e=>({...e,i:'#d89a10'})),...two('dragon','horn',.52,.9,{s:1}),P('dragon','snout',0,.32,{c:'#ff8a5c',s:1.15}),P('dragon','crest',0,.96,{c:'#ffc93a',s:.9}),...br('dragon',.36,.8,'#b83a24',-.3,1.2)],{m:.13,mk:'grin',ms:.95})];
export const friend=id=>FRIENDS.find(f=>f.id===id)||FRIENDS[0];
