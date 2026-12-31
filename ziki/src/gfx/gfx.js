// The picture: renderer, sky, light, moods, the Hush, the flood. See docs/CONTRACT.md for what others rely on.
import * as THREE from 'three';
import {U,paintTexture,raw,keepMask,WAVE,pack} from './shade.js';
import {MOODS} from './moods.js';
import {createPost} from './post.js';
import {createParticles} from './particles.js';
// The page itself always has the screen's own points (`out`, up to 3 per css point). The 3D picture is made at `scale` of that and brought up by a sharpening
// filter in post.js. When a card is too slow the smoothing and the extras go first; the size never falls to where a phone looks blurred.
const Q={low:{out:2.6e6,most:1.5e6,samples:4,hdr:false,bloom:false,shadow:0,rays:0},mid:{out:3.4e6,most:2.3e6,samples:4,hdr:true,bloom:true,shadow:2048,rays:9},high:{out:5.2e6,most:4.2e6,samples:4,hdr:true,bloom:true,shadow:2048,rays:12}};
// the sizes a quality may step through, best first: share of the page's points along a side, and whether edges get less smoothing
const STEPS={high:[[1],[.9],[.8],[.8,1],[.7,1]],mid:[[1],[.9],[.8],[.8,1],[.7,1],[.62,1]],low:[[.8],[.7],[.62],[.62,1],[.54,1],[.46,1]]};
const DOWN={high:'mid',mid:'low'};
// shadows are thrown with one plain material; one for each kind of thing, or three.js looks its program up again at every change from one kind to the next
const CAST=[0,1,2,3].map(()=>new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}));
export const castOf=o=>CAST[o.isInstancedMesh?o.instanceColor?2:1:o.isSkinnedMesh?3:0];
export function createGfx(ctx,canvas){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,stencil:false,depth:false,powerPreference:'high-performance'});renderer.info.autoReset=false;renderer.toneMapping=THREE.NoToneMapping;
 const gl=renderer.getContext(),hdrOK=!!(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float'));
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,240);camera.position.set(0,3,15);camera.lookAt(0,2.4,0);scene.fog=new THREE.Fog('#a3cd9e',24,120);
 U.uPaint.value=paintTexture();
 const key=new THREE.DirectionalLight('#fff',2),rim=new THREE.DirectionalLight('#fff',1),hemi=new THREE.HemisphereLight('#fff','#888',1);for(const l of[key,rim,hemi])l.layers.enable(1);
 scene.add(key,key.target,rim,rim.target,hemi);const sc=key.shadow.camera;sc.left=-9;sc.right=9;sc.top=9;sc.bottom=-9;sc.near=1;sc.far=50;key.shadow.bias=-.0006;key.shadow.normalBias=.03;key.shadow.radius=3.2;
 // who may colour what: shadows see both layers, though the world is drawn first and layer 1 after it
 const shadowRender=renderer.shadowMap.render;renderer.shadowMap.render=(a,b,cam)=>{const m=cam.layers.mask,s=rt.samples;cam.layers.mask=3;rt.samples=keepN;shadowRender.call(renderer.shadowMap,a,b,cam);rt.samples=s;cam.layers.mask=m;};let keepN=0;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=THREE.PCFShadowMap;
 // sky
 const S={top:{value:new THREE.Color()},mid:{value:new THREE.Color()},hor:{value:new THREE.Color()},sun:{value:new THREE.Color()},p:{value:new THREE.Vector4()}};
 // the same for the other time (temple run), and its northern lights
 const S2={top2:{value:new THREE.Color()},mid2:{value:new THREE.Color()},hor2:{value:new THREE.Color()},sun2:{value:new THREE.Color()},p2:{value:new THREE.Vector4()},aur:{value:new THREE.Vector4(0,0,0,0)},aurB:{value:new THREE.Color()}};
 const skyM=raw(`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;gl_Position.z=p.w*.99999;}`,
 `${WAVE}uniform vec3 top,mid,hor,sun,top2,mid2,hor2,sun2,uSunDA,uSunDB,uFogCA,uFogCB,uFogLA,uFogLB,aurB;uniform vec4 p,p2,aur;uniform float uT;uniform sampler2D uPaint;varying vec3 d;
 vec3 skyOf(vec3 v,vec3 top,vec3 mid,vec3 hor,vec3 sun,vec4 p,vec3 sd,vec3 fog,float A){float y=v.y;vec3 c=mix(hor,mid,smoothstep(.0,.3,y));c=mix(c,top,smoothstep(.2,.75,y));float s=max(dot(v,sd),0.);
  vec2 q=v.xz/(abs(y)+.16);vec4 n=texture2D(uPaint,q*.055+uT*.0011),n2=texture2D(uPaint,q*.11-uT*.0016);float cl=smoothstep(.47,.6,n.r*.62+n2.r*.42)*p.z*smoothstep(.015,.2,y);float ed=smoothstep(.56,.7,n.r*.62+n2.r*.42);
  c=mix(c,mix(mix(hor,vec3(1.),.45)+sun*.08,mix(mid,hor,.45),ed),cl*.8);
  c+=sun*p.x*(pow(s,6.)*.16+pow(s,40.)*.34);if(p.y>0.){float k=smoothstep(1.-p.y*p.y*.5-.0006*p.y*20.,1.-p.y*p.y*.42,s);c=mix(c,sun*(1.+p.x*.9),k);}
  if(p.w>0.){vec2 g=vec2(atan(v.x,-v.z)*26.,y*30.);vec2 i=floor(g),f=fract(g)-.5;float h=fract(sin(dot(i,vec2(12.9,78.2)))*43758.5);vec2 o=vec2(fract(h*17.),fract(h*91.))-.5;float st=step(mix(.8,.45,clamp(p.w-1.,0.,1.)),h)*smoothstep(.09,.0,length(f-o*.6))*(.55+.45*sin(uT*(1.+h*2.)+h*40.));c+=vec3(.8,.9,1.)*st*p.w*smoothstep(.06,.35,y)*(1.-cl);
   if(p.w>1.){vec2 m=q*.021;float mw=smoothstep(.5,.75,texture2D(uPaint,m+.3).r*.6+texture2D(uPaint,m*3.).r*.4);c+=mix(mid,vec3(.7,.75,1.),.5)*mw*.35*(p.w-1.)*smoothstep(.1,.5,y);}}
  // northern lights: folded curtains with a hard lower hem
  if(A>.001){float a=atan(v.x,-v.z);for(int i=0;i<3;i++){float e=float(i),w=a*(.32+.07*e)+e*.37;float y0=.16+.13*e+.16*(texture2D(uPaint,vec2(w+uT*.0035*(1.+e*.4),.13+e*.3)).r-.45)+.03*sin(a*7.+uT*.35+e*2.);float h=y-y0;float ry=texture2D(uPaint,vec2(w*4.5+uT*.006,.4+e*.2)).r*.5+texture2D(uPaint,vec2(w*17.-uT*.01,.7)).g*.5;float k=smoothstep(-.004,.022,h)*exp(-max(h,0.)*(6.5-e))*(.25+1.5*smoothstep(.3,.7,ry));c+=mix(aur.rgb,aurB,smoothstep(.02,.24,h+.1*(ry-.5)))*k*A*(1.-.22*e);}}
  return mix(c,fog,smoothstep(.04,-.14,y));}
 void main(){vec3 v=normalize(d);float D=95.+340.*pow(max(v.y,0.),.8);bool wv=uWe.x+uWe.y+uWe.z>.001;if(wv)D+=(texture2D(uPaint,vec2(atan(v.x,-v.z)*.9,v.y)).r-.5)*46.;float k=wavK(D);vec3 c;
  if(k<.999)c=skyOf(v,top,mid,hor,sun,p,normalize(uSunDA),mix(uFogCA,uFogLA,.5),0.);if(k>.001){vec3 e=skyOf(v,top2,mid2,hor2,sun2,p2,normalize(uSunDB),mix(uFogCB,uFogLB,.5),aur.w);c=k<.999?mix(c,e,k):e;}
  if(wv)c+=wavE(D)*.8;gl_FragColor=vec4(c,1.);}`,{top:S.top,mid:S.mid,hor:S.hor,sun:S.sun,p:S.p,...S2},{side:THREE.BackSide,depthWrite:false});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),skyM);sky.frustumCulled=false;sky.renderOrder=900;scene.add(sky);
 const parts=createParticles(scene),post=createPost();
 const card=()=>{try{const e=gl.getExtension('WEBGL_debug_renderer_info');return String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER));}catch{return'';}};
 let q=ctx.save?.data?.quality,locked=!!Q[q];if(!Q[q]){const n=navigator.hardwareConcurrency||4,m=navigator.deviceMemory||4;q=ctx.touch?(n<=4||m<=3?'low':'mid'):(n<=2?'low':n>=8?'high':'mid');if(q==='high'&&/Intel.*\bU?HD Graphics|Basic Render|SwiftShader|llvmpipe/i.test(card()))q='mid';}
 let lite=false,rt=null,W=2,H=2,at=0,scale=1,resting=false,stale=true;
 // moods: keep numbers and colours in flat arrays and blend those
 const COLS=['top','mid','hor','sun','key','rim','skyL','gnd','fog','fogS','fogL','lift','gain'],NUMS=['sunK','disc','cloud','star','keyK','rimK','skyK','gndK','exp','sat','con','vig','bloom','shaft','wind'];
 const flat={},tc=new THREE.Color();for(const k in MOODS){const m=MOODS[k],a=[];for(const c of COLS){tc.set(m[c]);a.push(tc.r,tc.g,tc.b);}for(const n of NUMS)a.push(m[n]);a.push(...m.sunD,...m.fp);flat[k]=Float32Array.from(a);}
 const cur=Float32Array.from(flat.golden),from=Float32Array.from(cur);
 // the other time of the same place: its own set of numbers, blended in the same way. What cannot be both at once (Ziki's light, the grading) follows mixK
 const curB=Float32Array.from(cur),fromB=Float32Array.from(cur),one=Float32Array.from(cur),other=n=>flat[n+'.then']||flat[n.replace('.rage','')+'.then']||flat[n];let toB=curB,mixK=0;
 const pairs=['uKeyC','uRimC','uSkyL','uGnd','uFogC','uFogS','uFogL'].map((n,i)=>[n,['key','rim','skyL','gnd','fog','fogS','fogL'][i],['keyK','rimK','skyK','gndK'][i]]);
 let to=flat.golden,mt=1,md=1,moodName='golden';const iN=COLS.length*3,iD=iN+NUMS.length,num={};NUMS.forEach((n,i)=>num[n]=iN+i);
 const set=(col,name,k=1)=>{const i=COLS.indexOf(name)*3,c=src;col.setRGB(c[i]*k,c[i+1]*k,c[i+2]*k,THREE.LinearSRGBColorSpace);};let src=cur;
 const v3=(v,c)=>v.set(c[iD],c[iD+1],c[iD+2]).normalize(),v4=(v,c)=>v.set(c[iD+3],c[iD+4],c[iD+5],c[iD+6]);
 let bloomK=.5,shaftK=.5,windK=1;
 const fair=(o,c,k,least,white)=>{const l=c.r*.3+c.g*.56+c.b*.14,m=Math.max(k,least/Math.max(l,.01));o.setRGB((c.r+(l-c.r)*white)*m,(c.g+(l-c.g)*white)*m,(c.b+(l-c.b)*white)*m);};
 function apply(){const c=one,P=post.un;for(const[a,sf]of[[cur,'A'],[curB,'B']]){src=a;for(const[n,col,k]of pairs)set(U[n+sf].value,col,k?a[num[k]]:1);v3(U['uSunD'+sf].value,a);v4(U['uFog'+sf].value,a);const q=sf==='A'?S:null;for(const n of['top','mid','hor','sun'])set(q?S[n].value:S2[n+'2'].value,n);(q?S.p:S2.p2).value.set(a[num.sunK],a[num.disc],a[num.cloud],a[num.star]);}
  for(let i=0;i<one.length;i++)one[i]=cur[i]+(curB[i]-cur[i])*mixK;src=one;set(U.uKeyC.value,'key',c[num.keyK]);set(U.uRimC.value,'rim',c[num.rimK]);set(U.uSkyL.value,'skyL',c[num.skyK]);set(U.uGnd.value,'gnd',c[num.gndK]);set(U.uFogC.value,'fog');set(U.uFogS.value,'fogS');set(U.uFogL.value,'fogL');U.uSunD.value.set(c[iD],c[iD+1],c[iD+2]).normalize();U.uFog.value.set(c[iD+3],c[iD+4],c[iD+5],c[iD+6]);
  // these three lights fall only on Ziki, the drop and other things whose colour matters: nearly white, never too dim
  fair(key.color,U.uKeyC.value,2.7,2.9,.86);key.intensity=1;fair(rim.color,U.uRimC.value,1.5,1.2,.5);rim.intensity=1;fair(hemi.color,U.uSkyL.value,5,2.1,.88);fair(hemi.groundColor,U.uGnd.value,5.4,1.5,.8);hemi.intensity=1;set(scene.fog.color,'fog');
  P.uExp.value=c[num.exp];P.uSat.value=c[num.sat];P.uCon.value=c[num.con];P.uVig.value=c[num.vig];set(P.uLift.value,'lift');set(P.uGain.value,'gain');set(P.uSunC.value,'sun');bloomK=c[num.bloom];shaftK=c[num.shaft];windK=c[num.wind];}
 apply();
 let grey=0,greyFrom=0,greyTo=0,gt=1,gd=1;const fl={on:false,t:0,d:1,p:new THREE.Vector3()},focus=new THREE.Vector3(),v=new THREE.Vector3(),v2=new THREE.Vector3();let shake=0,T=0;
 function target(){rt?.dispose();rt?.depthTexture?.dispose();const o=Q[q],k=renderer.getPixelRatio()*fine();const w=Math.max(2,Math.floor(W*k)),h=Math.max(2,Math.floor(H*k)),hdr=o.hdr&&hdrOK,bloom=o.bloom&&hdr;
  rt=new THREE.WebGLRenderTarget(w,h,{type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,colorSpace:hdr?THREE.NoColorSpace:THREE.SRGBColorSpace,samples:lite?o.samples>>1&2:o.samples,minFilter:bloom?THREE.LinearMipmapLinearFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:bloom,stencilBuffer:false});
  rt.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);rt.resolveDepthBuffer=false;post.un.tS.value=rt.texture;post.un.tD.value=rt.depthTexture;post.un.uPx.value.set(1/w,1/h);post.set('BLOOM',bloom);post.set('RAYS',Math.max(1,o.rays));for(const f of[true,false]){post.use(f);renderer.compile(post.scene,post.cam);}}
 const dense=()=>{const o=Q[q],k=Math.min(3,Math.max(1,globalThis.devicePixelRatio||1));return Math.min(k,Math.sqrt(o.out/Math.max(1,W*H)));};
 // the share that is really used: a very large screen starts below 1, before anything is slow
 const fine=()=>{const o=Q[q],d=dense(),n=W*H*d*d;return Math.max(Math.min(1,1.3/d),Math.min(scale,Math.sqrt(o.most*(locked?1.4:1)/Math.max(1,n))));};
 const step=i=>{const l=STEPS[q];at=Math.max(0,Math.min(l.length-1,i));scale=l[at][0];lite=!!l[at][1];};
 function layout(){renderer.setPixelRatio(dense());renderer.setSize(W,H,false);target();stale=true;}
 // slow frames: one step down at a time (two when it is very slow), then a simpler quality. Who chose a quality by hand keeps it. `roof` is the best step
 // that has not yet been found too slow: the short look before each run (fit) may climb back up to it, so that one bad moment does not blur a whole day.
 const PACE='ziki.pace2',slow={n:0,sum:0,last:0,wait:1500,bad:0,before:0,all:[],done:false,step:0,roof:0};
 const keep=()=>{try{localStorage.setItem(PACE,JSON.stringify({t:Date.now(),q,at}));}catch{}};
 function ease(big){slow.step++;const l=STEPS[q],n=at+(big?2:1);if(n<l.length){step(n);slow.roof=at;layout();return;}if(at<l.length-1){step(l.length-1);slow.roof=at;layout();return;}if(!locked&&DOWN[q]){slow.roof=0;api.setQuality(DOWN[q],true,DOWN[q]==='low'?1:3);return;}slow.done=true;}
 function watch(){const now=performance.now(),d=now-slow.last;slow.last=now;if(slow.done||!(d>0)||d>1500)return;if(slow.wait>0){slow.wait-=d;return;}slow.sum+=d;slow.all.push(d);if(++slow.n<8||slow.sum<700)return;
  const l=slow.all.sort((a,b)=>a-b),a=slow.sum/slow.n,beat=l[l.length>>3],miss=l.filter(x=>x>beat*1.5).length/slow.n;slow.n=slow.sum=0;slow.all=[];
  // a screen or a battery saver that is held at 30: a smaller picture does not help, so give it back and leave it alone
  if(slow.before&&slow.step>1&&a>slow.before*.93&&a>30&&a<36&&miss<.1){slow.done=true;if(slow.back!=null){step(slow.back);slow.roof=at;layout();keep();}return;}
  if(!(a>20.8||a>17.8&&miss>.1)){slow.bad=0;slow.before=0;return;}if(a<27&&++slow.bad<2)return;
  if(!slow.before)slow.back=at;slow.bad=0;slow.before=slow.before||a;const was=q;ease(a>40);if(was!==q)slow.back=null;keep();slow.wait=450;}
 // the short look before a run: a few pictures are timed to their very end on the card, however slowly or fast the screen turns, and the step (or the quality) that will hold
 // is chosen at once instead of after seconds of stutter. What a step costs, as a share of the full picture:
 const probe={n:0,l:[],on:true},px1=new Uint8Array(4),FITS=14,sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px1);
 function fit(){const c=Math.min(...probe.l)*1.12,cost=(e,d)=>(.3+.7*e[0]*e[0])*(e[1]?.85:1),S=STEPS[q];probe.on=false;if(!(c>0)||c>4000)return;const full=c/cost(S[at]);
  let i=S.findIndex((e,i)=>i>=slow.roof&&full*cost(e)<=(i<at?FITS*.8:FITS));if(i===at||c<=FITS&&i<0)return;slow.wait=900;slow.n=slow.sum=0;slow.all=[];
  if(i<0){if(locked||!DOWN[q]){step(S.length-1);layout();}else{const k=q==='high'?.8:.45,n=DOWN[q],s=STEPS[n],j=s.findIndex(e=>full*k*cost(e)<=FITS);slow.roof=0;api.setQuality(n,true,j<0?s.length-1:j);}}else{step(i);layout();}keep();}
 // things that will be needed soon are drawn once into nothing, one in a picture, as soon as their program is ready: then their points already lie on the card
 const dock=new THREE.Group(),soon=[];scene.add(dock);
 const seen=o=>{for(let p=o;p;p=p.parent){if(!p.visible)return 1;if(p===scene)return o.isInstancedMesh&&!o.count?1:0;}return 2;};// 0 it is drawn anyway, 1 out of sight, 2 no longer there
 function touch(){let o=null;for(let i=0;i<4&&soon.length;i++){const c=soon.shift(),k=seen(c);if(k!==1)continue;const p=renderer.properties.get(c.material).currentProgram;if(!p||!p.isReady()){if(p)soon.push(c);continue;}o=c;break;}if(!o)return null;
  const g=o.geometry,d=g.drawRange,k={v:o.visible,l:o.layers.mask,n:o.count,s:d.start,c:d.count,i:g.instanceCount,a:o.onBeforeRender,b:o.onAfterRender,f:o.frustumCulled,h:o.castShadow};o.visible=true;o.layers.mask=1;o.frustumCulled=o.castShadow=false;if(o.isInstancedMesh)o.count=1;d.start=0;d.count=3;if(g.isInstancedBufferGeometry)g.instanceCount=1;
  o.onBeforeRender=(...a)=>{k.a.apply(o,a);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,0,0);};o.onAfterRender=(...a)=>{const v=renderer.getScissorTest();if(!v)gl.disable(gl.SCISSOR_TEST);renderer.state.scissor(whole.set(0,0,rt.width,rt.height));k.b.apply(o,a);};dock.children=[o];
  return()=>{dock.children=[];o.visible=k.v;o.layers.mask=k.l;o.frustumCulled=k.f;o.castShadow=k.h;if(o.isInstancedMesh)o.count=k.n;d.start=k.s;d.count=k.c;if(g.isInstancedBufferGeometry)g.instanceCount=k.i;o.onBeforeRender=k.a;o.onAfterRender=k.b;};}
 const whole=new THREE.Vector4();
 const Z_lost=()=>gl.isContextLost?.();
 const api={tear:post.un.uTear.value,drain:1,/* how readily the place gives up its colour: 1 as asked, 2 much sooner (the bright nest) */scene,camera,renderer,sky,lights:{key,rim,hemi}/* on Ziki; every mood sets them anew */,post:post.un,get quality(){return q;},get pace(){return{q,at,scale,lite,done:slow.done,out:renderer.getPixelRatio(),px:renderer.getPixelRatio()*fine(),w:rt?.width,h:rt?.height};},get mood(){return moodName;},get grey(){return grey;},U,feet:new Set(),onQuality:new Set(),
  setQuality(n,auto,i=0){if(!Q[n])return;q=n;if(!auto){locked=true;slow.done=false;slow.before=slow.roof=0;}step(i);const s=Q[q].shadow,flip=renderer.shadowMap.enabled!==!!s;key.castShadow=!!s;renderer.shadowMap.enabled=!!s;if(s){key.shadow.mapSize.set(s,s);key.shadow.map?.dispose();key.shadow.map=null;}if(flip)scene.traverse(o=>{if(o.material)for(const m of[].concat(o.material))m.needsUpdate=true;});layout();for(const f of api.onQuality)f(q);},
  resize(w,h){W=w;H=h;camera.aspect=w/h;camera.updateProjectionMatrix();post.un.uAsp.value=w/h;layout();},
  setMood(n,s=0){if(!flat[n])return;moodName=n;to=flat[n];from.set(cur);md=Math.max(.001,s);toB=other(n);fromB.set(curB);mt=s>0?0:1;if(mt===1){cur.set(to);curB.set(toB);apply();}},
  // how far the other time has taken over (0 now, 1 then), for all that has only one light; and its northern lights
  mixTimes(k){if(Math.abs(k-mixK)<.002&&k!==0&&k!==1||k===mixK)return;mixK=k;U.uMx.value=k;apply();},aurora(a,b,k){S2.aur.value.set(0,0,0,k);if(k>0){tc.set(a);S2.aur.value.set(tc.r,tc.g,tc.b,k);S2.aurB.value.set(b);}},
  // a place between two moods; it stays there until the next setMood or mixMood
  mixMood(a,b,k){const A=flat[a],B=flat[b];if(!A||!B)return;k=Math.max(0,Math.min(1,k));moodName=k<.5?a:b;mt=1;for(let i=0;i<cur.length;i++)curB[i]=cur[i]=A[i]+(B[i]-A[i])*k;apply();},
  // rest: time goes on, but the 3D picture is no longer drawn and the last one stays
  rest(on){on=!!on;if(resting===on)return;resting=on;slow.n=slow.sum=0;slow.all=[];slow.wait=400;stale=!on;},get resting(){return resting;},
  setGrey(a,s=0){if(fl.on)fl.on=false;greyFrom=grey;greyTo=Math.max(0,Math.min(1,a));gd=Math.max(.001,s);gt=s>0?0:1;if(gt===1)grey=greyTo;},
  flood(p,hex,s=2.4){fl.p.copy(p);fl.d=Math.max(.4,s);fl.t=0;fl.on=true;post.un.uFlC.value.set(hex||'#ffffff').convertLinearToSRGB();if(gt<1){greyTo=grey;gt=1;}api.burst('petal',p,hex);api.burst('spark',p,hex);api.shake(.12);},
  shake(a){if(!ctx.reduced)shake=Math.min(1,Math.max(shake,a));},burst(k,p,hex){parts.burst(k,p,hex,T,ctx.reduced?.6:q==='low'?.7:1);},setFocus(p){focus.copy(p);},
  /* where the bursts live: a world that slides under the camera takes them along */get bursts(){return parts.mesh;},
  // whoever is busy making things says so: those frames do not count as a slow machine
  busy(){slow.n=slow.sum=0;slow.all.length=0;slow.wait=Math.max(slow.wait,250);},
  // shaders ahead of need: the card's driver translates them beside the game, so that nothing stands still when these are first drawn
  warm(list){if(!list.length||Z_lost())return;const g=new THREE.Group();g.children=list;const m=camera.layers.mask;camera.layers.set(0);renderer.setRenderTarget(rt);try{renderer.compile(g,camera,scene);}finally{renderer.setRenderTarget(null);camera.layers.mask=m;}},
  // draw these once unseen, when their programs are ready
  touch(o){soon.push(o);},get soon(){return soon.length;},
  // look again how fast the card is (another place, or the first picture of a run)
  probe(){probe.on=true;probe.n=0;probe.l.length=0;},
  render(dt=0){if(probe.ready){probe.ready=false;fit();} // a new size empties the picture, so it is chosen before drawing and never after
   if(!resting)watch();T+=dt;U.uT.value=T;U.uWind.value=windK*(ctx.reduced?.25:1);parts.tick(T);
   if(mt<1){mt=Math.min(1,mt+dt/md);const e=mt*mt*(3-2*mt);for(let i=0;i<cur.length;i++){cur[i]=from[i]+(to[i]-from[i])*e;curB[i]=fromB[i]+(toB[i]-fromB[i])*e;}apply();}
   if(gt<1){gt=Math.min(1,gt+dt/gd);const e=gt*gt*(3-2*gt);grey=greyFrom+(greyTo-greyFrom)*e;}
   {let f=0;if(!renderer.shadowMap.enabled)for(const o of api.feet){if(seen(o)===2)continue;let on=true;for(let p=o;p&&on;p=p.parent)on=p.visible;if(on){o.getWorldPosition(v);U.uFoot.value.set(v.x,v.y,v.z,.72*o.scale.x);f=1;break;}}if(!f)U.uFoot.value.w=0;}
   const P=post.un;P.uT.value=T;
   if(fl.on){fl.t+=dt/fl.d;const k=Math.min(1,fl.t),r=1.5*(1-Math.exp(-k*22))+1.5*k+68*k*k*k+10*k*k;P.uFl.value.set(fl.p.x,fl.p.y,fl.p.z,r);P.uFlE.value=Math.min(1,k*8)*(1-Math.max(0,(k-.72)/.28));if(k>=1){fl.on=false;grey=greyTo=0;gt=1;}}
   if(resting&&!stale)return;stale=false;const timed=probe.on&&!Z_lost()&&++probe.n>=20&&probe.n%3===0;let at=0;if(timed){sync();at=performance.now();}P.uGrey.value=api.drain!==1&&moodName!=='dusk'?1-Math.pow(1-grey,api.drain):grey;P.uBloom.value=bloomK;
   key.position.copy(focus).addScaledVector(U.uKey.value,24);key.target.position.copy(focus);rim.position.copy(focus).addScaledVector(U.uRim.value,20);rim.target.position.copy(focus);
   let sx=0,sy=0;if(shake>.002){const a=shake*shake*.9+shake*.08;sx=Math.sin(T*61)*a*.35;sy=Math.sin(T*47+2)*a*.35;shake*=Math.exp(-dt*5.5);camera.position.x+=sx;camera.position.y+=sy;}
   camera.updateMatrixWorld();U.uCam.value.setFromMatrixPosition(camera.matrixWorld);U.uWcv.value.copy(U.uWc.value).applyMatrix4(camera.matrixWorldInverse);{const e=camera.projectionMatrix.elements;U.uRay.value.set(2/(rt.width*e[0]),2/(rt.height*e[5]),(e[8]-1)/e[0],(e[9]-1)/e[5]);}U.uX.value=U.uCam.value.x;pack();
   v.copy(U.uSunD.value).multiplyScalar(100).add(U.uCam.value).project(camera);const vis=v.z<1?Math.max(0,1-Math.max(0,Math.hypot(v.x,v.y)-1)*1.5):0;P.uSun.value.set(v.x*.5+.5,v.y*.5+.5,vis*shaftK);
   if(fl.on){P.uEye.value.copy(U.uCam.value);P.uInv.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);}rt.resolveDepthBuffer=fl.on;
   const mask=camera.layers.mask;renderer.info.reset();renderer.shadowMap.needsUpdate=renderer.shadowMap.enabled;
   renderer.setRenderTarget(rt);renderer.autoClear=true;const gm=rt.texture.generateMipmaps;
   // 1: the world. 2: wipe alpha. 3: what keeps its colour.
   // (samples is 0 while the first part draws, so that the picture is resolved once and not twice)
   keepN=rt.samples;rt.samples=0;rt.texture.generateMipmaps=false;camera.layers.set(0);{const back=soon.length?touch():null;renderer.render(scene,camera);back?.();}rt.samples=keepN;
   renderer.autoClear=false;gl.colorMask(false,false,false,true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.colorMask(true,true,true,true);renderer.state.buffers.color.reset();
   rt.texture.generateMipmaps=gm;camera.layers.set(1);scene.matrixWorldAutoUpdate=false;renderer.render(scene,camera);scene.matrixWorldAutoUpdate=true;camera.layers.mask=mask;renderer.autoClear=true;
   renderer.setRenderTarget(null);post.use(fl.on);renderer.render(post.scene,post.cam);
   if(sx||sy){camera.position.x-=sx;camera.position.y-=sy;}
   if(timed){sync();probe.l.push(performance.now()-at);if(probe.l.length>=4)probe.ready=true;}}};
 // where the last visit of today ended. A tablet or phone begins one step below its best and climbs when the first look says that it can
 let first=ctx.touch&&!locked?1:0;try{const p=JSON.parse(localStorage.getItem(PACE)||'null');if(p&&Date.now()-p.t<864e5&&(locked?p.q===q:Q[p.q])){if(!locked&&!(q==='low'||q==='mid'&&p.q==='high'))q=p.q;first=p.at|0;}}catch{}
 api.setQuality(q,true,first);return api;}
