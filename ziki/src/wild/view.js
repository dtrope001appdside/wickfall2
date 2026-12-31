// The picture of a run. It only reads the sim; nothing here changes how the game plays.
import {plantOf} from '../field/plant3d.js';
import * as THREE from 'three';
import {createWorld} from '../gfx/world.js';
import {createZiki} from '../actors/ziki.js';
import {COLOURS,PALE} from '../core/colours.js';
import {clamp,damp,lerp,smooth,rng} from '../core/util.js';
import {surf,K} from './sim.js';
import {leafPath,SHAPE} from './marks.js';
import {shader,keepMark} from './paint.js';
import {createCam,fovFor} from './cam.js';
import {createHush,other} from './hush.js';
import {createScenes} from './scenes.js';
import {createExtras} from './extras.js';
import {SINK} from '../gfx/landmarks.js';
const GOLD='#ffd362';
const PEARL='#fff1c4',AIR=['#d9ecff','#ffffff'];

export function createView(ctx,L,chap,sim){
 const {scene,camera}=ctx.gfx,gfx=ctx.gfx,W=createWorld(ctx),pal=chap.p.map(id=>COLOURS[id]);
 const root=new THREE.Group();scene.add(root);const own=[];const keep=o=>{own.push(o);return o;};
 const journal=ctx.save.data.field.journal||[],garden=journal.slice(-24).map(plantOf);
 const world=W.build({biome:chap.biome,seed:chap.seed,length:L.length+30,garden});
 // The canyon had too much in its middle ground: the ferns and vines on the arches and the near cliffs step out of the picture
 const HAZE={canopy:['#dff0c4',.13],canyon:['#bcdde2',.42],roots:['#2c7f9c',.26],market:['#9a94cc',.27],lake:['#f0e8ec',.10],heart:['#e6e4ee',.16]}[chap.biome];
 if(chap.biome==='canyon'){const by={};for(const s of world.strips)if(!s.geo)(by[s.gr.near+','+s.gr.far]||=[]).push(s.m);for(const m of [...(by['-15,-19']||[]).slice(1),...(by['-9,-13']||[]),...(by['-4.5,-8']||[])])m.userData.off=true;world.bloom(0);}
 // a breath of pale air between the run and the forest, so that bark, Ziki and every danger stand out
 const hazeM=HAZE?keep(shader(`uniform vec3 c;uniform float k;void main(){float y=(u.y-.5)*2.;float a=smoothstep(1.,.25,abs(y))*(.72+.28*vn(vec2(wp.x*.16-t*.12,wp.y*.3)));gl_FragColor=vec4(c,a*k);}`,{c:{value:new THREE.Color(HAZE[0])},k:{value:HAZE[1]}})):null;
 const haze=hazeM?new THREE.Mesh(new THREE.PlaneGeometry(1,1),hazeM):null;if(haze){haze.scale.set(110,26,1);haze.position.z=-6.6;haze.renderOrder=140;haze.frustumCulled=false;root.add(haze);own.push(haze.geometry);}
 // --- bark: runs that touch become one long branch
 const barks=[];{let cur=null;const flush=()=>{if(!cur)return;const pts=[],p0=cur[0].x0,p1=cur[cur.length-1].x1,joined=(q,e)=>!cur[0].bridge&&L.branches.some(b=>!b.bridge&&Math.abs((e?b.x0:b.x1)-q)<.3),A=p0+(joined(p0,0)?-.6:.55),Z1=p1+(joined(p1,1)?.6:-.55);for(const b of cur){const n=Math.max(2,Math.round((b.x1-b.x0)/1.6));for(let i=pts.length?1:0;i<=n;i++){let x=b.x0+(b.x1-b.x0)*i/n;if(i===0&&b===cur[0])x=A;else if(i===n&&b===cur[cur.length-1])x=Z1;pts.push(new THREE.Vector3(x,surf(b,x),0));}}
   const g=W.branch(pts,.42,{wet:cur.filter(b=>b.slip).map(b=>[b.x0,b.x1])});g.userData.a=cur[0].x0;g.userData.b=cur[cur.length-1].x1;g.userData.last=cur[cur.length-1];g.userData.solid=true;if(cur[0].bridge)g.userData.bridge=cur[0];root.add(g);barks.push(g);};
  for(const b of L.branches){if(cur&&!b.bridge&&!cur[0].bridge&&Math.abs(cur[cur.length-1].x1-b.x0)<.3&&b.x1-cur[0].x0<46)cur.push(b);else{flush();cur=[b];}}flush();}
 // wet bark: a ribbon of running light
 const wetM=keep(shader(`void main(){float s=fb(vec2(wp.x*1.3-t*7.5,u.y*4.));float e=smoothstep(0.,.08,u.y)*smoothstep(1.,.45,u.y)*smoothstep(0.,.05,u.x)*smoothstep(1.,.95,u.x);float l=smoothstep(.52,.8,s);gl_FragColor=vec4(mix(vec3(.45,.75,.95),vec3(1.),l),(.42+l*.55)*e);}`,{},{m:{side:THREE.DoubleSide}}));
 for(const b of L.branches)if(b.slip){const n=16,p=[],uv=[],ix=[];for(let i=0;i<=n;i++){const x=lerp(b.x0,b.x1,i/n),y=surf(b,x);p.push(x,y+.06,-.15,x,y-.06,.40,x,y-.62,.58);uv.push(i/n,0,i/n,.4,i/n,1);if(i<n){const a=i*3;ix.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);const m=new THREE.Mesh(g,wetM);m.userData={a:b.x0,b:b.x1};m.renderOrder=3;root.add(m);barks.push(m);}
 // --- pools: a few objects that move along with the run
 const owned=[];const pool=(n,make)=>{const a=[];for(let i=0;i<n;i++){const o=make(i);owned.push(o);o.visible=false;root.add(o);a.push({o,i:-1,v:0});}return a;};
 const noShadow=o=>{if(gfx.quality!=='high')o.traverse(m=>{m.castShadow=false;});return o;},fine=gfx.quality==='high',kindOf=b=>b.shy?-2:b.need??-1,kinds=new Set(L.blossoms.map(kindOf)),blooms={};for(const k of kinds){blooms[k]=pool(5,()=>{return noShadow(W.blossom(k===-2?'#dccbff':k<0?GOLD:pal[k]));});}
 const walls=pal.map(h=>L.walls.length?pool(2,()=>{const o=W.leafWall(h,fine?10:7.4,fine?6.4:4.5);o.traverse(m=>{const t=m.material?.uniforms?.uTint;if(t){own.push({dispose(){t.value.set(1,1,1);}});if(chap.dark)t.value.setRGB(1.9,1.15,.72);}});return o;}):[]),lamps=L.walls.length?pool(3,()=>{return noShadow(W.lantern());}):[];
 const echoes=L.echoes.map(e=>{const o=W.echo();o.position.set(e.x,e.y,.1);o.visible=false;root.add(o);return o;});
 const rests=L.perches.filter(p=>p.rest!==false);
 const perches=pool(3,()=>W.perch());
 const plants=garden.slice(-9).map(p=>{const o=W.plant(p);owned.push(o);o.visible=false;root.add(o);return o;});
 const spots=[];{const r=rng(chap.seed+5);L.vistas.forEach(v=>{const n=plants.length;for(let i=0;i<n;i++)spots.push({x:lerp(v.x0+2.5,v.x1-2,(i+.5)/n)+r.range(-.5,.5),z:(i%2?-.62:-.95)-r()*.3,k:i,s:r.range(.95,1.35)});});
  if(plants.length)for(let i=3,n=0;i<L.perches.length-2&&n<(L.v?18:10);i+=L.v?2:3,n++){const p=L.perches[i];if(!L.vistas.some(v=>p.x>v.x0-30&&p.x<v.x1+30))spots.push({x:p.x+1.6,z:-.5,k:n%plants.length,s:1});}
  for(const s of spots){let y=null;for(const b of L.branches)if(s.x>=b.x0&&s.x<=b.x1)y=surf(b,s.x);s.y=y??0;}}
 // --- sparks: one drawing for all of them, made from the shared mote
 const proto=W.mote('#ffe27a');proto.updateMatrixWorld(true);const parts=[];proto.traverse(m=>{if(m.isMesh||m.isSprite)parts.push(m);});
 const MM=26,motes=parts.filter(m=>m.isMesh).map(m=>{const i=new THREE.InstancedMesh(m.geometry,m.material,MM);i.frustumCulled=false;i.layers.mask=m.layers.mask;i.renderOrder=m.renderOrder;i.userData.base=m.matrixWorld.clone();root.add(i);return i;});
 // --- soft halos, all in one drawing
 const HN=240,haloG=new THREE.InstancedBufferGeometry();{const p=new THREE.PlaneGeometry(1,1);haloG.index=p.index;haloG.setAttribute('position',p.attributes.position);haloG.setAttribute('uv',p.attributes.uv);}
 const hp=new THREE.InstancedBufferAttribute(new Float32Array(HN*4),4),hc=new THREE.InstancedBufferAttribute(new Float32Array(HN*4),4);hp.setUsage(THREE.DynamicDrawUsage);hc.setUsage(THREE.DynamicDrawUsage);haloG.setAttribute('ip',hp);haloG.setAttribute('ic',hc);haloG.instanceCount=0;
 const haloM=keep(shader(`varying vec4 c;void main(){vec2 q=u*2.-1.;float d=length(q);float a;if(c.a<0.){float r=smoothstep(.13,.0,abs(d-.8));a=r*-c.a;}else{a=pow(max(0.,1.-d),2.2)*c.a;}if(a<.004)discard;gl_FragColor=vec4(c.rgb,a);}`,{},{vs:`attribute vec4 ip;attribute vec4 ic;varying vec2 u;varying vec3 wp;varying vec4 c;void main(){u=uv;c=ic;wp=ip.xyz;vec4 v=viewMatrix*vec4(ip.xyz,1.);v.xy+=position.xy*ip.w;gl_Position=projectionMatrix*v;}`,m:{depthTest:false}}));keepMark(haloM,false,true);
 const halo=new THREE.Mesh(haloG,haloM);halo.frustumCulled=false;halo.renderOrder=20;halo.layers.set(1);root.add(halo);
 let hn=0;const addHalo=(x,y,z,s,c,a)=>{if(hn>=HN)return;hp.setXYZW(hn,x,y,z,s);hc.setXYZW(hn,c.r,c.g,c.b,a);hn++;};
 const C=h=>new THREE.Color(h),cG=C('#ffd98a'),cW=C('#ffffff'),cP=pal.map(C),cE=C('#bfe9ff'),cM=C('#ffcf66'),cSh=C('#e9dcff'),cEdge=C('#ffe9b0');
 // --- a soft patch behind Ziki, darker or lighter than the skin, and in the last chapter behind every blossom. It lies between the run and the forest
 const SN2=10,shG=new THREE.InstancedBufferGeometry();shG.index=haloG.index;shG.setAttribute('position',haloG.attributes.position);shG.setAttribute('uv',haloG.attributes.uv);const sp=new THREE.InstancedBufferAttribute(new Float32Array(SN2*4),4),sc=new THREE.InstancedBufferAttribute(new Float32Array(SN2*4),4);sp.setUsage(THREE.DynamicDrawUsage);sc.setUsage(THREE.DynamicDrawUsage);shG.setAttribute('ip',sp);shG.setAttribute('ic',sc);shG.instanceCount=0;
 const shadeM=keep(shader(`varying vec4 c;void main(){float d=length(u*2.-1.);float a=smoothstep(1.,.0,d)*c.a;if(a<.004)discard;gl_FragColor=vec4(c.rgb,a);}`,{},{vs:`attribute vec4 ip;attribute vec4 ic;varying vec2 u;varying vec3 wp;varying vec4 c;void main(){u=uv;c=ic;wp=ip.xyz;vec4 v=viewMatrix*vec4(ip.xyz,1.);v.xy+=position.xy*ip.w*vec2(1.15,1.);gl_Position=projectionMatrix*v;}`}));
 const shadow=new THREE.Mesh(shG,shadeM);shadow.frustumCulled=false;shadow.renderOrder=160;root.add(shadow);let sn=0;const addShade=(x,y,s,c,a)=>{if(sn>=SN2||a<.01)return;sp.setXYZW(sn,x,y,-1.4,s);sc.setXYZW(sn,c.r,c.g,c.b,a);sn++;};
 const shDark=new THREE.Color({canopy:'#0c2b30',market:'#16183c',canyon:'#0f2136',lake:'#1d3a66',roots:'#03051a',heart:'#1c1c30'}[chap.biome]||'#0c2b30'),shPale=new THREE.Color({canopy:'#eaf3c8',market:'#dbe6f4',canyon:'#dbe8ea',lake:'#fbeae4',roots:'#2f4f80',heart:'#eeecf6'}[chap.biome]||'#eaf3c8'),shC=shDark.clone(),skinC=new THREE.Color();let shA=0,clearK=1,wallK=0;const rimC=new THREE.Color(),rimP=new THREE.Color('#fff4d8'),rimN=new THREE.Color('#d9f4ff'),rimD=shDark.clone().multiplyScalar(.8);
 // --- the great things far behind the run: two in every chapter
 const lands=(L.marks||[]).map(m=>{const g=W.landmark(m.name),far=L.water!=null?-30:-33;g.position.set(m.x+3,(L.water!=null?0:m.y*.72+.4)-(ctx.ui.portrait?0:SINK[m.name]||0),far);g.scale.setScalar(ctx.ui.portrait?1:.8);g.visible=false;root.add(g);owned.push(g);return{g,x:m.x,far,seen:sim.x>m.x};});let landOn=null;
 // --- wind
 const windM=keep(shader(`uniform float on;void main(){vec2 p=vec2(u.x*7.,u.y*2.2-t*1.7);float s=vn(vec2(p.x*2.,p.y*1.1+vn(p)*1.2));float l=smoothstep(.62,.92,s);float e=smoothstep(0.,.18,u.x)*smoothstep(1.,.82,u.x)*smoothstep(0.,.25,u.y)*smoothstep(1.,.55,u.y);gl_FragColor=vec4(vec3(.86,.97,1.),(l*.85+.1)*e);}`,{on:{value:1}}));
 const quad=new THREE.PlaneGeometry(1,1),winds=L.drafts.length?pool(2,()=>{const m=new THREE.Mesh(quad,windM);m.renderOrder=6;return m;}):[];
 const petals=L.drafts.length?new THREE.InstancedMesh(new THREE.PlaneGeometry(.22,.12),new THREE.MeshBasicMaterial({color:'#eafff2',side:THREE.DoubleSide,transparent:true,opacity:.8}),26):null;if(petals){petals.frustumCulled=false;root.add(petals);}
 // --- the dark of chapter five: a pool of light around Ziki, fed by sparks
 const darkM=chap.dark?keep(shader(`uniform vec2 at;uniform float r,deep;void main(){float d=length((wp.xy-at)*vec2(.92,1.));float a=smoothstep(r*.45,r*1.55,d);gl_FragColor=vec4(.012,.02,.06,a*deep);}`,{deep:{value:.76},at:{value:new THREE.Vector2()},r:{value:7}})):null;
 const dark=darkM?new THREE.Mesh(quad,darkM):null;if(dark){dark.scale.set(90,90,1);dark.position.z=1.3;dark.renderOrder=10;dark.frustumCulled=false;root.add(dark);}
 // --- gaps, and the spray of wet bark
 const gaps=[];for(let i=0;i<L.branches.length-1;i++){const p=L.branches[i],q=L.branches[i+1],w=q.x0-p.x1;if(w<1||w>14)continue;gaps.push({x:(p.x1+q.x0)/2,w:w+.9,y:Math.min(p.y1,q.y0)+.1,k:w<9?1:.55,a:p.x1,b:q.x0,ya:p.y1,yb:q.y0});}
 const lips=[];for(let i=0;i<L.branches.length-1;i++){const p=L.branches[i],q=L.branches[i+1];if(q.x0-p.x1>1&&!q.bridge&&!p.bridge)lips.push({x:p.x1-.35,y:p.y1+.02},{x:q.x0+.35,y:q.y0+.02});}
 const pitCol={canopy:'#0f3a3c',market:'#173a55',canyon:'#122a3f',lake:'#24466e',roots:'#04071c',heart:'#2b2c40'}[chap.biome]||'#0f3038',pitM=keep(shader(`uniform vec3 c;void main(){float q=abs(u.x*2.-1.)+(vn(wp.xy*.7)-.5)*.35+(1.-u.y)*.55;float a=smoothstep(1.,.66,u.y+(vn(vec2(wp.x*.55,wp.y*.4))-.5)*.16)*smoothstep(1.,.9,u.y)*smoothstep(.12,.72,u.y);gl_FragColor=vec4(c,a*smoothstep(1.12,.55,q)*.62);}`,{c:{value:new THREE.Color(pitCol)}})),pits=pool(4,()=>{const m=new THREE.Mesh(quad,pitM);m.renderOrder=1;return m;});
 const SN=30,spray=L.branches.some(b=>b.slip)?new THREE.InstancedMesh(new THREE.CircleGeometry(.12,6),new THREE.MeshBasicMaterial({color:'#e9f8ff',transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}),SN):null;if(spray){spray.frustumCulled=false;spray.visible=false;spray.renderOrder=7;root.add(spray);}
 // --- the line a release would take
 const AN=12,arc=new THREE.InstancedMesh(new THREE.CircleGeometry(.13,10),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.75,depthTest:false,fog:false}),AN);arc.frustumCulled=false;arc.renderOrder=15;arc.layers.set(1);keepMark(arc.material);root.add(arc);
 // --- a small leaf over each blossom that waits for a colour
 const marks=[...kinds].some(k=>k>=0)?chap.p.map(id=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.translate(32,33);g.lineWidth=5;g.lineJoin='round';leafPath(g,SHAPE[id],22);g.fillStyle=COLOURS[id];g.fill();g.strokeStyle='#fff';g.stroke();const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),keepMark(new THREE.MeshBasicMaterial({map:keep(new THREE.CanvasTexture(c)),depthTest:false,fog:false})),6);m.frustumCulled=false;m.renderOrder=16;m.layers.set(1);root.add(m);return m;}):[];

 const Z=createZiki(ctx,{style:'wild'});scene.add(Z.root);Z.setSkin(PALE,0);
 // a small lamp that travels with Ziki, so that the skin always reads against the forest
 const lamp=new THREE.PointLight('#fff1d6',chap.dark?46:14,9,1.6);lamp.layers.enable(1);root.add(lamp);
 const extras=createExtras(ctx,root,L,sim,{addHalo,upright:()=>camera.aspect<.8,pal});let zs=1.6,roll=0,pulse=0;const H=createHush(ctx,root,L,sim,{under:L.water!=null,pal:pal.map(h=>new THREE.Color(h))}),scenes=createScenes(ctx,root,L,sim,chap,barks,H),cPq=pal.map(h=>C(other(h))),cPb=C(other(COLOURS.green)),flare={v:0},FLOWERS=[COLOURS.pink,COLOURS.yellow,COLOURS.blue,COLOURS.coral];
 extras.sound=n=>scenes.sound?.(n);
 const skinNow=()=>sim.skin>=0?pal[sim.skin]:view.base||PALE,nearWall=()=>{for(let k=0;k<L.walls.length;k++){const w=L.walls[k];if(!sim.judged[k]&&w.xh>sim.x&&w.xh-sim.x<12)return true;}return false;};
 const trail=Array.from({length:14},()=>({x:0,y:0,t:0}));let tq=0,trailT=0,tr=0;
 const V=new THREE.Vector3(),V2=new THREE.Vector3(),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),SC=new THREE.Vector3(),Z0=new THREE.Vector3(0,0,1);
 const TG=new THREE.Vector3(),LK=new THREE.Vector3(),LG=new THREE.Vector3();
 const cam=createCam(L,sim);let pose='',tm=0,first=true,near=0,burstT=0;
 const setPose=p=>{if(p!==pose){pose=p;Z.pose(p);if(p==='slide'&&Z.state!=='slide')Z.pose('run');}};
 const st={px:sim.x,py:sim.y,x:sim.x,y:sim.y,look:0,cheer:0,shiver:0,flood:0,blink:0,pale:0,pT:0,gl:0,drain:0};
 const place=(P,list,x0,x1,put)=>{ // give pool objects to the list entries in view
  for(const s of P)if(s.i>=0){const e=list[s.i];const X=e.x??e.xh;if(X<x0||X>x1){s.i=-1;s.o.visible=false;}}
  for(let i=0;i<list.length;i++){const X=list[i].x??list[i].xh;if(X<x0)continue;if(X>x1)break;let has=false;for(const s of P)if(s.i===i)has=true;if(has)continue;const f=P.find(s=>s.i<0);if(!f)break;f.i=i;f.v=0;f.o.visible=true;put(f.o,list[i],i);}};
 const byKind={};for(const k of kinds)byKind[k]=L.blossoms.map((b,i)=>({...b,idx:i})).filter(b=>kindOf(b)===k);
 const byWall=pal.map((h,c)=>L.walls.map((w,i)=>({...w,idx:i})).filter(w=>w.colour===c));

 // a place between two of the near trunks, as it will be seen a second or two from now: there the Hush can look out
 H.gap=X=>{const s=world.strips.find(q=>q.gr.near===-11&&q.gr.far===-19);if(!s)return X;const P=s.p.value,n=Math.round(P/s.gr.every),d=cam.d,c=X-3,l=s.gr.l.slice(0,n).map(q=>{const w=q.x+Math.round((X-q.x)/P)*P;return c+(w-c)*(d+21.5)/(d-q.z);}).sort((a,b)=>a-b);let b=X,m=1e9;for(let i=0;i+1<l.length;i++){const g=l[i+1]-l[i],q=(l[i]+l[i+1])/2,e=Math.abs(q-X)+(g<7?12:0);if(e<m){m=e;b=q;}}return b;};
 const view={Z,cam,st,world,colours:pal,root,H,scenes,base:null,
  mark(){st.px=sim.x;st.py=sim.y;},                 // called before each sim step, to blend between steps
  event(type,a,b){const hex=sim.skin>=0?pal[sim.skin]:'#ffffff';V.set(sim.x,sim.y+.4,0);extras.event(type,a,b);
   if(type==='latch'){const q=L.blossoms[a];V2.set(q.x,q.y-.2,0);gfx.burst('pollen',V2,q.need==null?GOLD:pal[q.need]);}
   else if(type==='release'){if(b){gfx.burst('petal',V,GOLD);trailT=.55;}}
   else if(type==='near')st.blink=.5;
   else if(type==='dodge'){st.blink=.22;trailT=.3;}else if(type==='tell'){const h=L.hazards[a];if(!L.tag)gfx.shake(.16);flare.v=1;if(h.by==='water'){V2.set(h.x+(h.kind==='low'?2.6:5.6),L.water+.4,-.3);gfx.burst('splash',V2,'#eaf6ff');gfx.burst('splash',V2,'#bcd8ff');gfx.burst('drop',V2,'#eaf6ff');}else if(h.by==='urchin'){V2.set(h.x,h.y+.7,.2);gfx.burst('spark',V2,'#ff4fa0');}}else if(type==='leap'){trailT=1.6;st.blink=.4;gfx.shake(.5);}else if(type==='leapt'){gfx.shake(.35);cam.kick=.6;pulse=1;}
   else if(type==='breath'){pulse=1;Z.setBands(Array.from({length:5},(_,i)=>i<Math.min(5,a)?(chap.leaves?PEARL:pal[i%3]):null));gfx.burst('spark',V,'#ffe27a');gfx.burst('pollen',V,'#fff0b0');}
   else if(type==='moment')scenes.event(a,b);
   else if(type==='land'){V.y-=.35;gfx.burst('leaf',V,'#7fd48a');if(a){cam.kick=.5;}}
   else if(type==='mote'){V2.set(L.motes[a].x,L.motes[a].y,0);if(burstT<=0){gfx.burst('spark',V2,'#ffe27a');burstT=.09;}pulse=Math.max(pulse,.35);}
   else if(type==='wear'){st.pale=0;Z.setSkin(pal[a],.16);gfx.burst('drop',V,pal[a]);st.shiver=.35;}
   else if(type==='blend'){st.shiver=1;gfx.burst('leaf',V,hex);gfx.burst('spark',V,hex);}
   else if(type==='seen'){gfx.shake(.35);gfx.burst('splash',V,'#ffffff');}
   else if(type==='fall'){gfx.shake(.18);if(L.water!=null&&a==='fell'){V.y=L.water+.4;gfx.burst('splash',V,'#eaf6ff');gfx.burst('splash',V,'#ffd9e8');}}
   else if(type==='echo'){V2.set(L.echoes[a].x,L.echoes[a].y,0);gfx.burst('spark',V2,'#bfe9ff');gfx.burst('petal',V2,'#bfe9ff');}
   else if(type==='draft')gfx.burst('leaf',V,'#dffbff');
   else if(type==='chase')gfx.shake(.6);
   else if(type==='scare')gfx.shake(.45);
   else if(type==='gone')gfx.burst('leaf',V,'#cfe6a0');
   else if(type==='done'){st.cheer=1;}},
  flood(sec){V.set(st.x,st.y+.5,0);gfx.flood(V,sim.skin>=0?pal[sim.skin]:COLOURS.yellow,sec);st.flood=1;gfx.burst('petal',V,COLOURS.pink);gfx.burst('petal',V,COLOURS.yellow);gfx.burst('spark',V,COLOURS.blue);},
  // the grey pulls the colour out of Ziki, and one can see it go
  drain(hex){view.drainC=hex;st.drain=1.6;st.shiver=.9;Z.blink();},
  // the end of the story: every colour of the way settles on Ziki's back
  greet(){H.hello=3.2;V.set(st.x-2.6,st.y+1.6,.2);gfx.burst('petal',V,COLOURS.pink);gfx.burst('spark',V,'#ffe27a');},
  setBase(hex){view.base=hex;cPb.set(other(hex));},
  colourful(){if(sim.skin<0){view.setBase(COLOURS.coral);Z.setSkin(COLOURS.coral,1.6);}Z.setBands([COLOURS.pink,COLOURS.yellow,COLOURS.green,COLOURS.blue,COLOURS.violet]);},
  // where a point of the world is on the screen, in interface pixels
  screen(x,y,out){V.set(x,y,0).project(camera);out.x=(V.x*.5+.5)*ctx.ui.W;out.y=(.5-V.y*.5)*ctx.ui.H;return out;},
  update(dt,alpha,scale){tm+=dt;const S=sim,x=st.x=lerp(st.px,S.x,alpha),y=st.y=lerp(st.py,S.y,alpha);burstT-=dt;
   for(const m of own)if(m.uniforms?.t)m.uniforms.t.value=tm;
   // Ziki
   const sw=S.mode==='swing',bl=sw?L.blossoms[S.bl]:null;
   setPose(S.mode==='tumble'?'fall':S.mode==='cling'?'cling':S.waitLook||view.lookNow?'idle':S.done?(S.walk?(S.endT<1.4?'idle':'cheer'):S.endT<.5?'land':'cheer'):sw?'swing':S.mode==='run'?(S.slip||S.skid>.12||S.slideT>0?'slide':'run'):S.vy>-3||S.draft?'leap':'fall');
   Z.root.position.set(x,y,0);lamp.position.set(x+.9,y+2,3.1);
   if(bl){TG.set(bl.x,bl.y-.25,0);Z.tongue(TG);}else Z.tongue(null);
   const asks=S.waitLook&&!view.lookNow,turn=view.lookNow?1:0;st.look=damp(st.look,turn,5,dt);Z.root.rotation.y=st.look*Math.PI*.8;
   if(S.mode==='tumble')Z.root.rotation.z=(S.carry?0:-1)*S.tT/(S.carry?K.carry:K.tumble)*Math.PI*2;else if(!Z.ownsRoll)Z.root.rotation.z=0;
   st.shiver=Math.max(0,st.shiver-dt*1.8);if(!ctx.reduced&&st.shiver>0){Z.root.position.x+=Math.sin(tm*70)*.03*st.shiver;}
   st.shiver=Math.max(st.shiver,S.slip?.12:0);const aim=S.aim>=0?L.blossoms[S.aim]:null;
   // the end of the run: Ziki stands and faces on. Only the eye goes back, again and again, until the child decides
   if(asks){st.gl+=dt;const q=(st.gl%2.3);if(q>.55&&q<1.75){LG.set(H.x,H.y+.4,.6);Z.glance(LG);}else{LG.set(x+3.5,y+1.1,5);Z.glance(LG);}}else{if(st.gl)Z.glance(null);st.gl=0;}
   if(asks)Z.look(null);else if(aim&&!turn&&!S.walk){LK.set(aim.x,aim.y,0);Z.look(LK);}else if(turn||S.walk){LK.set(turn?H.x:Math.sin(tm*.7)>.1?H.x:x+6,turn?H.y+.3:y+1.4,turn?1:.5);Z.look(LK);}else Z.look(null);
   Z.update(dt*scale,{vx:S.vx*(S.mode==='cling'?0:1),vy:S.vy,ground:S.mode==='run'||S.mode==='cling'||S.done,swing:sw?S.th:0,aim:aim?LK:null});
   // --- camera (cam.js): leaves room ahead, opens with speed, always holds the next blossom
   const upright=camera.aspect<.8,fov=fovFor(camera.aspect);if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
   cam.update(dt,x,y,{a:camera.aspect,t:Math.tan(fov*Math.PI/360),turn:!!turn||asks,walk:S.walk&&!turn&&!S.done,still:view.still,breathe:(view.breathe||0)+(S.cometT>0?3:0)+(S.leap?3.5:0)});
   zs=damp(zs,(upright?2.45:1.86)*(view.still?(upright?.75:.84):1)*(S.race?1.16:1),first?1e3:4,dt);Z.root.scale.setScalar(zs);const hw=cam.w/2;
   first=false;near=damp(near,Math.max(st.shiver>.4?1:0,st.blink>0?1.6:0),st.blink>0?14:6,dt);st.blink-=dt;roll=damp(roll,ctx.reduced?0:H.near*.028*Math.sin(tm*1.7)+(sw&&!S.chasing?-S.w*.0022:0),4,dt);
   camera.position.set(cam.x-(upright?0:.3),cam.y+.9-cam.kick*.4,cam.d*(1-near*(ctx.reduced?0:.035)));camera.lookAt(cam.x,cam.y,0);if(Math.abs(roll)>1e-4)camera.rotateZ(roll);
   V.set(x,y+.5,0);gfx.setFocus(V);
   // --- what is in view
   const X0=cam.x-hw-7,X1=cam.x+hw+7,add=addHalo;for(const b of barks)b.visible=b.userData.b>X0+(b.userData.v?0:4.4)&&b.userData.a<X1-(b.userData.bridge?0:4.4);
   {let b=null;for(const l of lands){const on=Math.abs(cam.x-l.x)<(upright?44:66);l.g.visible=on;if(!b||Math.abs(cam.x-l.x)<Math.abs(cam.x-b.x))b=l;if(on)l.g.userData.update(dt,tm,Math.abs(x-l.x)<20);if(!l.seen&&x>l.x-(upright?13:17)){l.seen=true;if(x<l.x+12){scenes.open=Math.max(scenes.open,.95);scenes.sound?.('wonder');}}}
    if(b!==landOn){landOn=b;b?world.clear(b.g.position.x,upright?10:15,b.far):world.clear();}}
   world.update(dt,x);if(chap.look)world.wake?.(S.walk?x+4:x+3);if(haze)haze.position.set(cam.x,y+1.6,-6.6);hn=0;sn=0;scenes.update(dt,tm,x,y,cam,add);
   for(const k2 in blooms){const l=byKind[k2];place(blooms[k2],l,X0,X1,(o,b)=>{o.position.set(b.x,b.y,0);});
    for(const s of blooms[k2])if(s.i>=0){const b=l[s.i],isAim=S.aim===b.idx||S.bl===b.idx,open=S.open(b.idx)||S.bl===b.idx,shy=b.shy;s.v=damp(s.v,open?(isAim?1:.72):shy?.14+.3*clamp(S.quiet/K.quiet):.06,shy&&!open?16:9,dt);s.o.userData.open?.(s.v);const pul=isAim?1+Math.sin(tm*7)*.05:1;s.o.scale.setScalar((open?1.12:.95)*pul*(upright?1.2:1.05)*(b.big?1.5:1));if(shy&&!open)s.o.position.x=b.x+Math.sin(tm*38)*.05*(1-clamp(S.quiet*2));
      s.o.rotation.z=S.bl===b.idx?S.th*.35:Math.sin(tm*1.3+b.x)*.07;const c=shy?cSh:b.need==null?cG:cP[b.need];if(shy&&!sw&&b.x>x-1&&b.x-x<15){const q=clamp(S.quiet/K.quiet);addHalo(b.x,b.y,.5,5.4-2.2*q,cSh,q<1?-.75:-.35);}if(chap.look&&open)addShade(b.x,b.y,isAim?6.4:5.2,shDark,isAim?.62:.44);addHalo(b.x,b.y,-.2,chap.dark?5:3.6,c,(chap.dark?.6:.16)*(open?1:.45));
      if(S.aim===b.idx&&open&&!sw){const q=S.pick()===b.idx?1:.4;addHalo(b.x,b.y,.6,3.1+Math.sin(tm*8)*.2,cW,-.85*q);}}}
   for(let c=0;c<pal.length;c++){place(walls[c],byWall[c],X0+1.2,X1-1.2,(o,w2)=>{o.position.set((w2.x0+w2.x1)/2,w2.y+2.05,fine?-.1:.25);o.scale.setScalar(fine?1:1.3);});}
   place(lamps,L.walls,X0+1,X1+1,(o,w2)=>{o.position.set(w2.xh+3.2,w2.y+6.2,-.4);});
   for(const s of lamps)if(s.i>=0&&L.walls[s.i].snap)s.o.visible=false;else if(s.i>=0){const w2=L.walls[s.i],u=clamp((S.x-w2.xs)/(w2.xh-w2.xs),0,1.35);const tx=lerp(w2.xh+9,w2.xh-1.5,Math.min(1.25,u*u*.55+u*.45)),lx=w2.xh+3.2,ly=w2.y+6.2;const on=S.judged[s.i]&&!S.missed[s.i];
     const tgt=on&&S.chasing?H.x:on?w2.xh-9:u>.86?Math.min(tx,x):tx;s.v=s.v?damp(s.v,tgt,on?3:14,dt):tgt;const dx=s.v-lx,dy=(on&&S.chasing?H.y:w2.y+.3)-ly;s.o.userData.setBeam?.(Math.atan2(dx,-dy),Math.hypot(dx,dy)+.6,on?(S.chasing?.0:.05):clamp(u*1.1,0,1));if(chap.dark)addHalo(lx,ly,0,5,cW,.5);}
   if(marks.length){MC[0]=MC[1]=MC[2]=0;for(const b of L.blossoms){if(b.need==null||b.x<X0||b.x>X1)continue;const c=b.need;if(MC[c]>5)continue;const q=b.need===S.skin?.8:1.1+Math.sin(tm*4)*.06;M4.makeScale(q,q,1);M4.setPosition(b.x,b.y+1.5,.4);marks[c].setMatrixAt(MC[c]++,M4);}
    marks.forEach((m,i)=>{m.count=MC[i];m.instanceMatrix.needsUpdate=true;});}
   echoes.forEach((o,i)=>{const e=L.echoes[i],on=!S.echo[i]&&e.x>X0&&e.x<X1;o.visible=on;if(on){o.position.y=e.y+Math.sin(tm*1.7)*.15;o.userData.update?.(dt);addHalo(e.x,e.y,0,4.4+Math.sin(tm*2)*.4,cE,.55);addHalo(e.x,e.y,0,2+((tm*.8)%1)*2.4,cE,-.5*(1-(tm*.8)%1));}});
   place(perches,rests,X0+5,X1-5,(o,p)=>{o.position.set(p.x+.4,p.y+.05,-1.25);});
   for(const s of perches)if(s.i>=0&&rests[s.i].x<=S.x)addHalo(rests[s.i].x,rests[s.i].y+.4,-1,3,cG,.3);
   for(const p of plants)p.visible=false;for(const s of spots)if(s.x>X0+5.5&&s.x<X1-5.5){const p=plants[s.k];const g=smooth(clamp((x+13-s.x)/5,0,1));p.visible=true;p.position.set(s.x,s.y-.05,s.z);p.scale.setScalar(Math.max(.02,s.s*g));p.rotation.z=Math.sin(tm*1.1+s.x)*.04;}
   // sparks
   let n=0;for(let i=S.m0;i<L.motes.length&&n<MM;i++){const m=L.motes[i];if(m.x>X1-2)break;if(S.got[i]||m.x<X0+3)continue;const b=1+Math.sin(tm*4+m.x)*.12;let mx=m.x,my=m.y+Math.sin(tm*2.4+m.x*.8)*.06;const dx=x-mx,dy=y+.4-my,q=dx*dx+dy*dy;const far=S.magT>0?30:7;if(q<far){const f=(1-q/far)*(S.magT>0?.85:.45);mx+=dx*f;my+=dy*f;}
     E.set(0,tm*1.6+m.x,0);Q.setFromEuler(E);SC.setScalar(b);V.set(mx,my,0);M4.compose(V,Q,SC);for(const p of motes){V2.setScalar(0);p.setMatrixAt(n,TM.multiplyMatrices(M4,p.userData.base));}if(chap.dark)addHalo(mx,my,0,2.6,cM,.42);else if(hn<30)addHalo(mx,my,0,.95,cM,.5);n++;}
   for(const p of motes){p.count=n;p.instanceMatrix.needsUpdate=true;}
   extras.update(dt,tm,x,y,X0+3,X1-1,zs);
   // wind
   if(winds.length){place(winds,view.dr||(view.dr=L.drafts.map(q=>({x:(q.x0+q.x1)/2,q}))),X0-6,X1+6,(o,e)=>{const h=e.q.top-e.q.y0+5;o.scale.set(e.q.x1-e.q.x0+2.5,h,1);o.position.set(e.x,e.q.y0+h/2,-.5);});
    let k3=0;for(const s of winds)if(s.i>=0){const q=L.drafts[s.i];for(let i=0;i<13&&k3<26;i++,k3++){const f=(i*.6180+tm*.42*(1+(i%4)*.22))%1;V.set(lerp(q.x0,q.x1,(i*.383)%1)+Math.sin(tm*2+i)*.5,lerp(q.y0+3,q.top+4,f),(i%5)*.4-1);E.set(tm*3+i,i,tm*2+i*2);Q.setFromEuler(E);SC.setScalar(Math.sin(f*Math.PI)*1.2+.01);M4.compose(V,Q,SC);petals.setMatrixAt(k3,M4);}}petals.count=k3;petals.instanceMatrix.needsUpdate=true;}
   // the Hush
   H.update(dt,tm,{x,y,cam,up:upright,phase:view.lookNow?'look':S.done&&S.walk?'rest':S.walk?'walk':S.waitLook?'ask':S.chasing?'chase':'',colour:sim.skin>=0?cPq[sim.skin]:cPb,bow:view.bow||0});
   if(S.walk&&!turn&&(S.done?st.pT>0:true)){st.pT=(st.pT||0)-dt;if(st.pT<0){st.pT=.42;V.set(H.x+(tm*3.7%1-.5)*2,y+.1,-.7);gfx.burst('petal',V,FLOWERS[(tm*2.3|0)%4]);}}
   // its edge takes Ziki's colour for a moment; a clean move gives it back
   if(S.chasing&&!L.tag&&!st.pale&&x-S.hush<3.5&&S.mode!=='tumble'&&!nearWall()){st.pale=1;Z.setSkin(PALE,.4);}else if(st.pale){st.pale+=dt;if(!S.chasing||x-S.hush>3.9||st.pale>2.1||nearWall()){st.pale=x-S.hush<3.9?-1.6:0;Z.setSkin(skinNow(),.35);}}
   if(dark){darkM.uniforms.at.value.set(x+1.6,y+1.4);flare.v=Math.max(0,flare.v-dt*1.25);{const f=S.fin()&&!S.leap;R=damp(R,f?3.7+flare.v*13:4.3+S.glow*8.6+pulse*2.2+(S.done?22:0)+(S.leap?20:0)+scenes.open*26,f?(flare.v>.75?16:3.2):scenes.open>.5?4:2.8,dt);}darkM.uniforms.r.value=R;darkM.uniforms.deep.value=damp(darkM.uniforms.deep.value,S.fin()&&!S.leap?.93:.76,3,dt);dark.position.x=cam.x;dark.position.y=cam.y;}
   // the arc
   let an=0;if(sw&&S.w>0&&S.th>-.5&&!S.done){const v2=S.w*S.len;let vx=v2*Math.cos(S.th),vy=v2*Math.sin(S.th);const good=S.th>K.cleanLo;if(S.th>0){vx=Math.max(vx,K.minVx);if(good)vy=clamp(vy,K.minVy,8.6);const f=smooth((S.th+.05)/.45);for(let i=1;i<=AN;i++){const q=i*.062;const e=f*(1-i*.05)*(view.teach?2.1+.8*Math.max(0,Math.cos(tm*10-i*.8)):1.35);M4.makeScale(e,e,1);M4.setPosition(x+vx*q,y+.45+vy*q-K.g*q*q/2,.3);arc.setMatrixAt(an++,M4);}arc.material.opacity=good?.95:.4;arc.material.color.set(good?'#ffd21f':'#ffffff');
    // where the throw would land: a ring that waits there, and a light that runs to it
    if(view.teach&&S.th>0){const q=(tm*1.6%1)*AN*.062,e=AN*.062;addHalo(x+vx*q,y+.45+vy*q-K.g*q*q/2,.4,2.2,cG,.9);const n=L.next[S.bl];if(good&&n)addHalo(x+vx*e,y+.45+vy*e-K.g*e*e/2,.4,2.4+.4*Math.sin(tm*9),cG,-1);}}}
   arc.count=an;if(an)arc.instanceMatrix.needsUpdate=true;
   // Ziki stays in sight: a pale line round the figure and a quiet patch behind it, except among the leaves that should hide it
   {let hide=0;for(let k=0;k<L.walls.length;k++){const w=L.walls[k];if(x<w.x0-3)break;if(x<w.x1+2)hide=1;}clearK=damp(clearK,hide||S.done||turn||S.walk?0:1,6,dt);wallK=damp(wallK,hide?1:0,7,dt);
    skinC.set(skinNow());const l=skinC.r*.3+skinC.g*.56+skinC.b*.14,pale=l<.24&&!chap.dark;shC.lerp(pale?shPale:shDark,Math.min(1,dt*5));shA=damp(shA,(pale?.6:chap.dark?.78:l>.45?.56:.66)*clearK,5,dt);addShade(x+.25*zs,y+.42*zs,(upright?8.4:6.8)*(chap.dark?1.15:1),shC,shA);
    if(chap.dark)rimC.copy(rimN);else rimC.copy(skinC).multiplyScalar(.2).lerp(rimD,.35).lerp(rimP,wallK);Z.rim(cam.w/ctx.ui.W*lerp(upright?1.4:1.1,1.6,wallK),rimC);if(wallK>.05)addHalo(x+.1,y+.5,-.25,3.4,cW,.38*wallK);}
   if(st.drain>0){st.drain-=dt;st.dT=(st.dT||0)-dt;if(st.dT<0){st.dT=.11;V.set(x-.3,y+.6,.2);gfx.burst('petal',V,view.drainC);gfx.burst('spark',V,view.drainC);}addHalo(x-1.2*(1.6-st.drain),y+.6,-.2,4.5,C2.set(view.drainC),.5*Math.min(1,st.drain*2));}
   addHalo(x+.1,y+.55,-.6,4.2,cW,chap.dark?.3:.12);
   // the streak behind a clean throw
   trailT-=dt;tr-=dt;if(trailT>0&&tr<0){tr=.035;const q=trail[tq++%trail.length];q.x=x;q.y=y+.5;q.t=.5;}for(const q of trail)if(q.t>0){q.t-=dt;addHalo(q.x,q.y,-.3,2.6*q.t+.35,cG,q.t*1.2);}
   pulse=Math.max(0,pulse-dt*1.5);if(pulse>.02)addHalo(x,y+.5,.2,2+(1-pulse)*9,cM,-pulse*.8);
   // in the dark: the sparks Ziki has caught circle it, and burn out one by one
   if(chap.dark&&!S.done){const n=Math.min(9,Math.round(S.glow*9.4));for(let i=0;i<n;i++){const q=tm*(1.5+i*.07)+i*2.4,rr=1.25+.35*Math.sin(tm+i*1.7);addHalo(x+Math.cos(q)*rr,y+.6+Math.sin(q*1.0)*rr*.72,Math.sin(q)*.6,i===n-1?.6+.5*((S.glow*9.4)%1):1.0,cM,.75);}addHalo(x,y+.5,-.5,4+S.glow*7,cM,.08+.14*S.glow);}
   // both lips of every gap catch the light, and the gap itself falls away into the deep
   place(pits,gaps,X0-4,X1+4,(o,q)=>{o.position.set(q.x,q.y-5.2,-1.45);o.scale.set(q.w+.8,10.6,1);o.userData.k=q.k;});for(const e of lips)if(e.x>X0&&e.x<X1)addHalo(e.x,e.y,.35,1.5,cEdge,.4);
   // water thrown up by the belly slide
   if(spray){const k=clamp(S.skid*3,0,1);spray.visible=k>.02;if(spray.visible){for(let i=0;i<SN;i++){const f=(tm*1.7+i*.6180)%1,h1=(i*.7548)%1,h2=(i*.5698)%1,g=f*.62;V.set(x-.25-S.vx*g*(.2+h1*.42),y+.05+(1.6+h2*3.6)*g-7.5*g*g,(h1-.5)*1.5*f+.3);Q.identity();E.set(0,0,Math.atan2(3-15*g,-S.vx));Q.setFromEuler(E);SC.set((2.3-f)*k,(1.7-f)*k,1);M4.compose(V,Q,SC);spray.setMatrixAt(i,M4);}spray.instanceMatrix.needsUpdate=true;}}
   if(sim.skin>=0&&st.shiver>.3)addHalo(x,y+.5,.3,4*st.shiver+1,cP[sim.skin],.7*st.shiver);
   shG.instanceCount=sn;sp.needsUpdate=true;sc.needsUpdate=true;haloG.instanceCount=hn;hp.needsUpdate=true;hc.needsUpdate=true;},
  dispose(){camera.fov=42;camera.updateProjectionMatrix();H.dispose();scenes.dispose();extras.dispose();for(const m of [arc,petals,spray,...marks])if(m){m.geometry.dispose();m.material.dispose();}scene.remove(root);scene.remove(Z.root);Z.tongue(null);Z.dispose?.();world.dispose();for(const m of own)m.dispose();
   root.traverse(o=>{if(o.isInstancedMesh)o.dispose();});for(const b of barks)b.isMesh?b.geometry.dispose():b.userData.dispose?.();for(const o of owned)o.userData.dispose?.();haloG.dispose();shG.dispose();quad.dispose();}
 };
 const C2=new THREE.Color(),TM=new THREE.Matrix4(),MC=[0,0,0];let R=8;
 return view;
}
