// The Hush: a wall of grey that follows, and in front of it somebody. A body like a wave, two eyes that look for Ziki,
// and, at the very end, a small round friend who walks beside Ziki. Only a picture: the rules live in sim.js.
import * as THREE from 'three';
import {clamp,damp,lerp,smooth} from '../core/util.js';
import {shader,keepMark} from './paint.js';
import {FOUND} from '../core/colours.js';
const SIZE=16;
const BODY=`uniform float rear,friend,sad,happy,k,wob,shut,warm,hot;uniform float top,bot;uniform vec2 gaze;uniform vec3 tint,crown;
float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float mn(float a,float b,float s){float h=clamp(.5+.5*(b-a)/s,0.,1.);return mix(b,a,h)-s*h*(1.-h);}
void main(){vec2 p=(u-.5)*${SIZE}.;p.x+=wob*(sin(p.y*2.6+t*2.6)*.24+sin(p.y*6.1-t*4.)*.09);
 float n=fb(p*.38+vec2(t*.22,-t*.4)),n2=fb(p*.95+vec2(t*.55,t*.16));
 float d=length((p-vec2(0.,.1))*vec2(1.,.9))-2.35;vec2 c=p-vec2(1.4*rear,1.1+1.35*rear);d=mn(d,sg(p,vec2(0.,.6),vec2(1.3*rear,1.1+1.3*rear))-1.55,1.);d=mn(d,length(c)-(1.0+.55*rear),1.5);
 d=mn(d,sg(p,vec2(1.4*rear,1.3+1.5*rear),vec2(2.8*rear+.1,1.2+.95*rear))-.62*rear-.1,.9);
 d=mn(d,sg(p,vec2(-.9,-1.2),vec2(-4.2,-7.5))-(2.5+.4*rear),2.2);d+=(n-.5)*(1.5+smoothstep(1.,-5.,p.x)*2.2)+(n2-.5)*.7;
 float f=length((p-vec2(0.,.1))*vec2(1.,1.04))-1.5;vec2 b=abs(p-vec2(0.,-.95))-vec2(1.18,.55);f=mn(f,length(max(b,0.))+min(max(b.x,b.y),0.)-.34,.6);
 f+=.15*sin(p.x*4.6+t*3.2)*smoothstep(-1.,-1.8,p.y);f=mn(f,sg(vec2(abs(p.x),p.y),vec2(.5,1.3),vec2(.92+.08*sin(t*1.7),2.0))-.13,.35);f+=(n2-.5)*.26;
 d=mix(d,f,friend);float a=smoothstep(mix(.42,.16,friend),mix(-.75,-.2,friend),d);a*=smoothstep(7.9,5.,max(abs(p.x),-p.y))*smoothstep(7.9,7.2,p.y);a*=smoothstep(top,top-.9,wp.y)*smoothstep(bot,bot+.5,wp.y);if(a<.004)discard;
 float in1=clamp(-d*.42,0.,1.);vec3 col=mix(vec3(.20,.22,.34),vec3(.035,.038,.085),smoothstep(.0,.62,in1));col+=vec3(.16,.19,.32)*pow(n2,2.4)*1.1;
 float rim=smoothstep(-.8,.05,d);col+=vec3(.66,.76,1.)*rim*rim*(.22+.75*smoothstep(-1.,3.,p.x+p.y));
 vec3 fr=mix(tint,crown,smoothstep(-1.6,1.9,p.y+n*.8)*.72);fr=mix(fr,crown,smoothstep(.4,1.6,p.x+n2)*.3);fr*=.72+.5*smoothstep(-2.2,1.6,p.y);fr+=vec3(1.,.95,.85)*rim*.38;fr+=vec3(1.,.92,.7)*smoothstep(.80,.95,vn(p*5.+t*.4))*.4;
 col=mix(col,mix(vec3(dot(fr,vec3(.33)))*vec3(.92,.95,1.12),fr,warm),friend);
 // eyes
 float sx=p.x<gaze.x*.2?-1.:1.;vec2 e=p-gaze*vec2(.24,.2)-vec2(mix(.92,.6,friend)*sx,mix(.25,.18,friend));float R=mix(.56,.33,friend);
 float ey=e.y/max(.05,1.-shut);float ed=length(vec2(e.x,ey))-R;float lid=mix(1.,.10-e.x*sx*.75,sad);float open=smoothstep(.05,-.05,ed)*smoothstep(-.04,.04,lid*R*1.3-e.y);
 float hp=abs(length(e-vec2(0.,-.16))-.27)-.055;float hm=smoothstep(.03,-.03,hp)*step(-.1,e.y);
 vec2 e2=p-gaze*vec2(.24,.2)-vec2(-mix(.92,.6,friend)*sx,mix(.25,.18,friend));float ed2=length(vec2(e2.x,e2.y/max(.05,1.-shut)))-R;float g1=exp(-max(ed,0.)*2.1),g2=exp(-max(ed2,0.)*2.1);float glow=pow(g1*g1*g1+g2*g2*g2,.3333)*(1.-shut);vec3 ec=mix(mix(vec3(.93,.96,1.),vec3(1.,.70,.30),hot),vec3(1.,.99,.95),friend);glow*=1.+hot*1.1;
 vec2 pu=e-gaze*vec2(.16,.13);float pd=length(pu)-mix(.14,.215,friend);
 col+=ec*glow*mix(.62,.12,friend);vec3 eye=mix(ec,mix(vec3(.16,.18,.30),vec3(.13,.10,.22),friend),smoothstep(.05,-.05,pd));eye=mix(eye,vec3(1.),smoothstep(.03,-.03,length(pu-vec2(-.07,.08))-.06)*step(.001,1.-shut));
 col=mix(col,eye,open*(1.-happy));col=mix(col,vec3(.14,.10,.22),hm*happy);
 col+=vec3(1.,.45,.5)*friend*warm*.35*smoothstep(.34,.0,length((p-vec2(1.02*sx,-.28))*vec2(1.,1.5)));
 gl_FragColor=vec4(col,a*k);}`;
// the long arm of the Hush. It reaches over Ziki and hangs three fingers down, or runs along under the bark and comes up. a: shoulder, b: where it snaps
const ARM=`uniform vec2 a,b;uniform float low,grow,snap,k,tag,hue,bot;uniform vec3 tint;
float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/max(.001,dot(d,d)),0.,1.));}
void main(){vec2 p=wp.xy;p+=vec2(sin(p.y*2.1+t*5.),sin(p.x*1.7-t*4.))*.07;float dir=low>.5?1.:-1.;vec2 w=b+vec2(0.,low>.5?-1.65:4.3);vec2 c=vec2(mix(a.x,w.x,.5),low>.5?min(a.y,w.y)-2.6:max(a.y,w.y)+2.0);
 float g=min(1.,grow*1.35),f=smoothstep(.62,1.,grow),d=9.,tp=9.;vec2 q=a;for(int i=1;i<10;i++){float s=g*float(i)/9.;vec2 r=mix(mix(a,c,s),mix(c,w,s),s);d=min(d,sg(p,q,r)-mix(.95,.40,s));q=r;}
 for(int i=-1;i<2;i++){float n=float(i);vec2 m=q+vec2(n*mix(.78,.42,snap),dir*1.25*f),e=q+vec2(n*mix(.62,.08,snap)+.1*sin(t*9.+n*2.),dir*(2.75+(n==0.?.12:0.)+snap*.75)*f);d=min(d,min(sg(p,q,m)-.33,sg(p,m,e)-.30+.17*clamp(dot(p-m,e-m)/max(.01,dot(e-m,e-m)),0.,1.)));tp=min(tp,length(p-e)+(1.-f)*3.);}
 float n1=fb(p*.9+vec2(t*.5,-t*.3));d+=(n1-.5)*.42;float sh=smoothstep(.3,2.6,length(p-a))*smoothstep(bot-.1,bot+.5,p.y);float al=smoothstep(.10,-.10,d)*sh;float gl=exp(-max(d,0.)*2.4)*.30*sh;if(max(al,gl)<.01)discard;
 vec3 col=mix(vec3(.09,.06,.17),vec3(.24,.16,.36),n1);col+=vec3(.70,.74,1.)*smoothstep(-.26,.04,d)*.75;col=mix(col,mix(vec3(1.,.40,.10),vec3(1.,.86,.45),smoothstep(.55,.05,tp)),smoothstep(1.35,.25,tp));vec3 ha=mix(vec3(.72,.70,1.),vec3(1.,.5,.2),smoothstep(2.4,.4,tp));
 col=mix(col,mix(tint*.75,tint*1.15,n1+smoothstep(-.3,.05,d)*.5),tag);ha=mix(ha,tint,tag);col=mix(col,mix(tint,vec3(1.),smoothstep(.5,.0,tp)*.5),hue*smoothstep(2.1,.5,tp));ha=mix(ha,tint*1.1,hue);gl_FragColor=vec4(mix(ha,col,al),max(al,gl)*k);}`;
// two sheets of smoke with a torn edge
const WALL=k=>`uniform float edge,k,calm;uniform vec3 tint;void main(){vec2 p=wp.xy;float n=fb(vec2(p.x*.16-t*.35,p.y*.2+t*.07))*6.5+fb(vec2(p.x*.5-t*.9,p.y*.6))*2.2;float d=edge-p.x+n-4.6;float a=smoothstep(0.,${k?'5.5':'3.2'},d);if(a<.004)discard;float w=fb(p*.33+vec2(t*.22,-t*.12));
 vec3 c=mix(vec3(.13,.14,.19),vec3(.50,.52,.60),w*w*1.7);c=mix(c,c*vec3(.62,.66,.74),smoothstep(1.,9.,d));c=mix(c,tint*(.6+w*.75),calm);c+=vec3(.8,.84,.95)*smoothstep(1.6,.0,abs(d-1.1))*.26;gl_FragColor=vec4(c,a*k);}`;
const body=()=>({top:{value:1e4},bot:{value:-1e4},rear:{value:0},friend:{value:0},sad:{value:0},happy:{value:0},k:{value:0},wob:{value:0},shut:{value:0},warm:{value:0},hot:{value:0},gaze:{value:new THREE.Vector2()},tint:{value:new THREE.Color('#a795ff')},crown:{value:new THREE.Color('#ffe0d0')}});
// whatever colour Ziki wears, the friend wears another one, so that the two are never one blot
const OTHER={green:'#ff86c2',yellow:'#7f63ff',coral:'#4f9dff',blue:'#ffae3d',pink:'#35c99a',violet:'#ffce3a',brown:'#5fc8e8',white:'#8f74ff',black:'#ffc24a'};
export const other=hex=>{const c=new THREE.Color(hex);let b='green',m=9;for(const k in FOUND){const q=new THREE.Color(FOUND[k]),d=Math.hypot(c.r-q.r,c.g-q.g,c.b-q.b);if(d<m){m=d;b=k;}}return OTHER[b];};

export function createHush(ctx,root,L,S,{under=false,pal=[]}={}){
 // after the story (L.tag) nothing here is dark any more: whatever shows itself, in the trees, under the water or behind Ziki, is the friend, in full colour
 const tag=!!L.tag,WARM=new THREE.Color('#fff1de'),paint=u=>{if(!tag)return;u.friend.value=1;u.warm.value=1;},own=m=>{if(tag){m.blendSrcAlpha=THREE.OneFactor;m.blendDstAlpha=THREE.OneMinusSrcAlphaFactor;}};
 const quad=new THREE.PlaneGeometry(1,1),mats=[],make=(fs,un,z,order,scale,cover)=>{const m=shader(fs,un);mats.push(m);const o=new THREE.Mesh(quad,m);o.scale.set(scale,scale,1);o.position.z=z;o.renderOrder=order;o.visible=false;o.frustumCulled=false;if(cover){o.layers.set(1);keepMark(m,true);}root.add(o);return o;};
 const wu=()=>({edge:{value:-99},k:{value:0},calm:{value:0},tint:{value:new THREE.Color('#9d8ff0')}});
 const back=make(WALL(0),wu(),-2.6,2,74),front=make(WALL(1),wu(),1.7,12,74,true),B=make(BODY,body(),-.85,3,SIZE,true);
 const arm=L.finale?make(ARM,{a:{value:new THREE.Vector2()},b:{value:new THREE.Vector2()},low:{value:0},grow:{value:0},snap:{value:0},k:{value:0},tag:{value:tag?1:0},hue:{value:0},bot:{value:-1e4},tint:{value:new THREE.Color('#a795ff')}},-.55,8,1,true):null;let ak=-1,at=9,hot=0,by='arm';
 const deep=under?make(BODY,body(),-3.2,82,SIZE*1.55,true):null;if(deep){deep.material.depthTest=false;deep.material.uniforms.wob.value=1;deep.material.uniforms.top.value=(L.water??0)-.35;}
 // long before it comes, it watches: far behind the first trees, seen only between the trunks
 const far=(L.events||[]).some(e=>e.kind==='peek')?make(BODY,body(),-21.5,40,SIZE*1.65,tag):null;let ft=0,fx=0;for(const o of [B,deep,far])if(o){paint(o.material.uniforms);own(o.material);}
 if(L.water!=null)B.material.uniforms.bot.value=L.water+.25;const U=B.material.uniforms,H={x:S.x-9,y:S.y+3,size:.7,k:0,face:B,near:0,ev:'',et:0,mode:'off',friend:tag?1:0,rearing:0,big:0};
 let lunge=0,edge=S.x-16,wall=0,calm=0,blink=0,next=2,rear=0,sad=0,happy=0,warm=tag?1:0,dt0=0,steps=0,dk=0,dx=0;const V=new THREE.Vector3();
 H.event=(kind)=>{if(kind==='storm'||kind==='dive'||kind==='stumble'||kind==='surge'){H.ev=kind;H.et=0;}else if(kind==='deep'){dk=.001;dx=0;}else if(kind==='peek'&&far){ft=.001;fx=0;}};
 // phase: 'chase' | 'ask' (it waits) | 'look' (Ziki sees it) | 'walk' | 'rest' | ''
 H.update=(dt,tm,{x,y,cam,up,phase,colour,bow=0})=>{dt0=dt;H.et+=dt;for(const m of mats)m.uniforms.t.value=tm;const chase=phase==='chase',on=!!phase;
  if(H.ev&&H.et>({storm:2.6,dive:3.3,stumble:4.6,surge:1.6}[H.ev]||0))H.ev='';
  const gap=x-S.hush,close=chase?clamp((7-gap)/4.2):0;H.near=damp(H.near,close,4,dt);
  if(on&&H.mode==='off'){H.x=cam.left-4;H.y=y+(tag?2.2:3);edge=x-22;H.mode=phase;}if(!on&&H.k<.01)H.mode='off';else if(on)H.mode=phase;
  // where it wants to be: always inside the frame, small and dim when far, tall and leaning when near
  let tx=H.x,ty=H.y,ts=H.size,tr=0,tk=on?1:0,sd=0,fr=0,wm=0,hp=0,rate=5;
  if(chase&&S.leap){tx=S.hush;ty=y*.35+L.floorTop*.65+3.2;ts=up?1.2:1.35;tr=1.25;rate=4;if(tag){tr=0;hp=1;}}
  else if(chase){const inX=cam.left+(up?lerp(1.75,2.3,close):2.9),c=close;tx=Math.min(Math.max(S.hush-.2,inX),x-2.4);ty=y+lerp(up?5.0:3.6,up?4.5:3.3,c);ts=lerp(up?.78:.72,up?1.42:1.3,c);tr=.12+.95*c;tk=lerp(.86,1,c);if(tag){hp=c>.75?1:0;tr=0;ts=lerp(up?.92:1.0,1.12,c);tk=1;ty=y+2.1+Math.abs(Math.sin(tm*5.2))*.75;}
   if(H.ev==='storm'&&!tag){const e=smooth(H.et*2.4)*smooth((2.6-H.et)*2);ts+=.28*e;ty+=1.5*e;tr=lerp(tr,1.25,e);}
   // every seven seconds or so it lunges into the picture, then falls back
   if(!tag&&!H.ev&&!S.fin()){lunge+=dt;if(lunge>7){lunge=0;H.event('surge');}}
   if(H.ev==='surge'&&!tag){const e=smooth(H.et*3)*smooth((1.6-H.et)*2.2);tx=Math.min(tx+(up?1.2:2.4)*e,x-2.2);ts+=.22*e;tr=Math.max(tr,1.2*e);tk=1;}
   if(S.snapK>=0&&!tag){const h=L.hazards[S.snapK],d=h.x-x,b=h.by||'arm';tr=Math.max(tr,1.15);ts+=.14;tk=1;
    // from behind it throws itself forward with every snap; a rock it lifts high and hurls
    if(b==='arm'){const e=smooth((5-d)/3.4);tx=Math.min(tx+(L.id===0?3.1:1.4)*e,x-2.1);ts+=(L.id===0?.24:.1)*e;rate=9;}else if(b==='rock'){const e=smooth((13-d)/2.5)*smooth((d-7)/2.5);ty+=1.7*e;ts+=.16*e;tr=1.35;rate=8;}}
   if(H.ev==='stumble'){const e=smooth(H.et*2)*smooth((4.6-H.et)*1.4);sd=e;tr*=1-e;ty-=1.7*e;ts*=1-.12*e;tx=Math.max(inX-.2,tx-1.5*e);}
   if(H.ev==='dive'){const q=H.et,w=(L.water??y-4)-5;if(q<1.75){ty=lerp(H.y,w,1);rate=3.4;tk=q>.75?0:1;}else{ty=y+3.4;rate=6;tr=tag?0:1.15;ts*=1.1;}}}
  else if(phase==='ask'){tx=x-(up?5.2:6.2);ty=y+2.5;ts=1.02;tr=.12;sd=.55;rate=1.6;}
  else if(phase==='look'){tx=x-(up?4.6:5.4);ty=y+2.5-bow*.5;ts=1.02;sd=.9-.9*bow;fr=smooth((bow-.25)*1.35);wm=smooth((bow-.45)*1.8);rate=1.6;}
  else if(phase==='walk'||phase==='rest'){fr=1;wm=1;ts=phase==='rest'?1.0:.98;const s=Math.abs(Math.sin(tm*(phase==='rest'?1.6:4.4)));tx=x-(phase==='rest'?2.75:up?2.9:3.3);ty=y+1.72+s*(phase==='rest'?.05:.16);hp=phase==='rest'&&H.et2>1.1||H.hello>0?1:0;H.hello-=dt;rate=phase==='rest'?4:7;}
  if(tag){fr=1;wm=1;sd=0;}
  H.et2=phase==='rest'?(H.et2||0)+dt:0;
  const flow=chase&&!S.leap||phase==='walk'?Math.max(0,S.vx)*dt:0;H.x+=flow;H.x=damp(H.x,tx,rate,dt);H.y=damp(H.y,ty,H.ev==='dive'?rate:Math.min(rate,4.5),dt);H.size=damp(H.size,ts,4,dt);H.k=damp(H.k,tk,H.ev==='dive'?9:on?3.2:1.6,dt);
  rear=damp(rear,tr,5,dt);sad=damp(sad,sd,3,dt);H.friend=damp(H.friend,fr,2.2,dt);warm=damp(warm,wm,1.6,dt);happy=damp(happy,hp,9,dt);
  next-=dt;if(next<0){blink=1;next=1.6+((tm*7.3)%1)*3.2;}blink=Math.max(0,blink-dt*6.5);
  B.visible=H.k>.01;B.position.x=H.x;B.position.y=H.y;B.position.z=lerp(-.85,-1.15,H.friend);B.scale.setScalar(SIZE*H.size*(phase==='walk'||phase==='rest'?1:1+.02*Math.sin(tm*2.1)));B.rotation.z=phase==='walk'?Math.sin(tm*4.4)*.045:lerp(0,-.06,H.near);
  U.rear.value=rear;U.sad.value=sad;U.friend.value=H.friend;U.warm.value=warm;U.happy.value=happy;U.k.value=H.k;U.shut.value=Math.min(.93,Math.sin(Math.min(1,blink)*Math.PI)*1.0);V.set(x-H.x,y+.5-H.y,0).normalize();const lk=phase==='rest'?.8:1;U.gaze.value.set(damp(U.gaze.value.x,V.x*lk,8,dt),damp(U.gaze.value.y,V.y*lk,8,dt));if(colour)U.tint.value.lerp(colour,Math.min(1,dt*(tag?2.4:.9))*warm);U.crown.value.copy(U.tint.value).lerp(WARM,.62);for(const o of [deep,far])if(o){o.material.uniforms.tint.value.copy(U.tint.value);o.material.uniforms.crown.value.copy(U.crown.value);}
  // the arm: it follows the rules of the snap (sim.js) and closes just behind Ziki. In the great leap it reaches once more, and gets only air
  hot=damp(hot,S.snapK>=0||S.leap?1:0,S.snapK>=0?12:4,dt);U.hot.value=tag?0:hot;
  if(arm){const q=arm.material.uniforms,h=S.snapK>=0?L.hazards[S.snapK]:null;if(h&&(h.by==='rock'||h.by==='urchin')){at=9;ak=-1;q.k.value=0;}
   else if(h){by=h.by;q.hue.value=h.hue!=null?1:0;if(h.hue!=null)q.tint.value.copy(pal[h.hue]);q.bot.value=by==='water'?L.water:-1e4;if(ak!==S.snapK){ak=S.snapK;at=0;q.low.value=h.kind==='low'?1:0;q.b.value.set(h.x,h.y);}const d=h.x-x,u=1-d/(L.finale.v*1.3);q.grow.value=Math.max(.02,smooth(u*2.3));q.snap.value=smooth((.25-d)/.8);q.k.value=1;at=0;}
   else if(S.leap&&S.vy>-6){if(ak!==-2){ak=-2;at=0;by='arm';q.hue.value=0;q.bot.value=-1e4;q.low.value=1;}at=0;q.b.value.set(x-1.9,y-1.5);q.grow.value=damp(q.grow.value,1,6,dt);q.snap.value=S.vy<7?1:0;q.k.value=1;}
   else{at+=dt;q.snap.value=1;q.k.value=Math.max(0,1-Math.max(0,at-.12)*4);if(at>.4)ak=-1;}
   arm.visible=q.k.value>.01&&chase;if(arm.visible){if(by==='water')q.a.value.set(q.b.value.x+(q.low.value?2.6:5.6),L.water-1.6);else{q.a.value.set(H.x+(q.low.value?.6:1.7),H.y-(q.low.value?3.2:-2.6));if(q.b.value.x-H.x>16)q.a.value.x=q.b.value.x-16;}arm.position.x=(q.a.value.x+q.b.value.x)/2;arm.position.y=(q.a.value.y+q.b.value.y)/2+1;arm.scale.set(Math.abs(q.b.value.x-q.a.value.x)+9,by==='water'?26:20,1);if(!q.hue.value)q.tint.value.copy(U.tint.value);}}
  // the smoke behind and before it
  const wl=tag?0:chase&&!(H.ev==='dive'&&H.et<2)?1:phase==='ask'?1:phase==='look'?1-.75*smooth(bow*1.6):0;wall=damp(wall,wl,chase?2.4:1.1,dt);calm=damp(calm,phase==='look'?bow:phase==='walk'||H.tag?1:0,1,dt);const te=chase?Math.max(S.hush-(H.ev==='stumble'?2.5:0),cam.left-3.2):on?x-(up?7.5:9):edge-9*dt;edge=chase&&edge<te-12?te-8:chase?damp(edge+flow,te,4,dt):damp(edge,te,1.6,dt);
  for(const o of [back,front]){const f=o===front,q=o.material.uniforms;o.visible=wall>.01;o.position.x=x-14;o.position.y=cam.y;q.edge.value=edge+(up?2.2:2.0)+(H.near*1.4)-(f?2.4:0);q.k.value=(f?.42+.18*H.near:.95)*wall;q.calm.value=calm;}
  if(far){if(chase&&!tag&&ft>0&&ft<5.5)ft=5.5;if(ft>0){ft+=dt;if(ft<dt*2+.002)fx=H.gap?H.gap(x+(up?19:23)):x+20;const e=smooth(ft*.9)*smooth((6.2-ft)*1.1),q=far.material.uniforms;far.visible=e>.01;if(ft>6.3)ft=0;q.k.value=.92*e;q.rear.value=.25;q.shut.value=ft<.9?1-smooth((ft-.45)*3):U.shut.value;q.gaze.value.set(clamp((x-fx)*.12,-1,1),-.35);far.position.x=fx;far.scale.setScalar(SIZE*(up?1.65:2.2));far.position.y=y+(up?4.6:3.4)+Math.sin(tm*.9)*.4;}else far.visible=false;}
  // something large and shy under the mirror of the lake
  if(deep){if(dk>0){dx+=dt;const q=deep.material.uniforms,e=smooth(dx*.7)*smooth((8.2-dx)*.7);dk=dx>8.2?0:.001;deep.visible=e>.01;q.k.value=.8*e;q.sad.value=tag?0:.35;q.rear.value=.1;if(dx<.05)deep.position.x=x+(up?2:-6);deep.position.x=damp(deep.position.x+Math.max(0,S.vx)*dt,x+(up?lerp(3.2,9.4,smooth(dx/6)):lerp(-4,11,smooth(dx/5.5))),2.2,dt);deep.position.z=up?-3.2:-12;deep.position.y=(L.water??-3)-(up?3.2:2.7)-.3*Math.sin(tm);deep.scale.set(SIZE*(up?1.3:1.5),-SIZE*(up?1.0:.95),1);q.gaze.value.set(.35,-.9);q.shut.value=U.shut.value;}
   else if(H.ev==='dive'&&H.et>.45&&H.et<2.1){const q=deep.material.uniforms,e=smooth((H.et-.45)*3)*smooth((2.1-H.et)*4);deep.visible=true;q.k.value=.8*e;{const w=Math.sin(Math.PI*Math.pow((H.et-.45)/1.65,.8));deep.position.x=x+(up?-1+6.2*w:-2+9*w);}   // out past the leaf buttons, where it can be seen, and back again
    deep.position.z=up?-3.2:-10;deep.position.y=(L.water??-3)-(up?3.3:2.4);deep.scale.set(SIZE*1.1,-SIZE*.95,1);q.gaze.value.set(.6,-.8);}
   else deep.visible=false;}
 };
 H.dispose=()=>{quad.dispose();for(const m of mats)m.dispose();};
 return H;
}
