// Ziki. createZiki(ctx,{style}) -> the contract in docs/CONTRACT.md, plus:
//  root.userData.ziki = this. dispose() frees everything. cast(bool) turns shadows on or off. state = current pose name.
//  update(dt,{vx,vy,ground,swing,aim}): vx,vy metres a second in the way Ziki faces (+x) and up. ground: false lets the feet hang.
//   swing: truthy while hanging from the tongue. aim: a Vector3 (world) to turn the head toward when look() is empty.
//  pour(colour,band): see below. 'cling' and 'hide' light the eye rims and the scarf, so the player never loses Ziki in the leaves. pose('slide'): on the belly.
//  swallow(colour): a glowing lump goes down from the throat to the belly (1.2 s), then a hiccup.
//  tongue(v) keeps the vector you give it and reads it again every frame, so move that vector and the tongue follows.
import * as THREE from 'three';
import {clamp,lerp,smooth,damp} from '../core/util.js';
import {STYLES,sculpt,eyeFrame,HIP,CHEST,HEAD,JAW,EYE,LEG,TAIL,TAILS,SCARF,SC} from './sculpt.js';
import {skinMaterial,palette} from './skin.js';
import {FOUND} from '../core/colours.js';
import {createForm} from '../care/form.js';
const {sin,cos,PI,min,max,abs,exp,sqrt,atan2}=Math,TAU=PI*2,hypot=(a,b,c=0)=>sqrt(a*a+b*b+c*c);
const V=()=>new THREE.Vector3(),Qn=()=>new THREE.Quaternion(),X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
// everything a pose can say, as one row of numbers
let n=0;const BY=n++,BX=n++,PITCH=n++,YAW=n++,ROLL=n++,CHP=n++,HIPP=n++,CHY=n++,HDP=n++,HDY=n++,HDR=n++,JW=n++,LU=n++,LL=n++,ARC=n++,TILT=n++,PUP=n++,TLIFT=n++,TCURL=n++,TTIP=n++,TSIDE=n++,TWAVE=n++,FSP=n++,STR=n++,BRE=n++,BRR=n++,GRIP=n++,FLAT=n++,WRAP=n++,HIDE=n++,FT=n;n+=12;const FP=n;n+=4;const NP=n;
const geoCache={};

export function createZiki(ctx,{style='little',plain=false}={}){
 const S=STYLES[style]||STYLES.little,wild=!!S.scarf,q=ctx?.gfx?.quality||'mid',key=style+(q==='low'?1.28:1),B=geoCache[key]||(geoCache[key]=sculpt(S,q==='low'?1.28:1));
 const own1=o=>ctx?.gfx?.scene?o.layers.set(1):o.layers.enable(1); // in the game Ziki is drawn once, with the things that keep their colour
 const root=new THREE.Group(),rig=new THREE.Group();root.name='ziki';root.add(rig);
 const mat=skinMaterial(S,q),U=mat.userData.u,bones=B.bind.map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=true;rig.add(b);return b;});
 const inv=B.bind.map(p=>new THREE.Matrix4().makeTranslation(-p[0],-p[1],-p[2])),mesh=new THREE.SkinnedMesh(B.geo,mat);mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=q==='high';own1(mesh);rig.add(mesh);mesh.bind(new THREE.Skeleton(bones,inv),new THREE.Matrix4());
 B.bind.forEach((p,i)=>bones[i].position.fromArray(p));

 // ---- tongue: a tapering tube, rebuilt in place each frame it shows
 const TR=16,TK=9,tp=new Float32Array((TR+1)*(TK+1)*3),tn=new Float32Array(tp.length),tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(tp,3).setUsage(THREE.DynamicDrawUsage));tg.setAttribute('normal',new THREE.BufferAttribute(tn,3).setUsage(THREE.DynamicDrawUsage));
 {const ix=[];for(let i=0;i<TR;i++)for(let j=0;j<TK;j++){const a=i*(TK+1)+j,b=a+TK+1;ix.push(a,b,a+1,b,b+1,a+1);}tg.setIndex(ix);}
 const tm=new THREE.MeshStandardMaterial({color:'#ff4f6e',roughness:.24,emissive:'#a01838',emissiveIntensity:.42}),tong=new THREE.Mesh(tg,tm);tong.frustumCulled=false;tong.visible=false;tong.castShadow=true;own1(tong);root.add(tong);
 const TT={on:false,target:null,ext:0,vel:0,phase:0,t:0,tip:V(),last:V(),fat:0,wob:0};

 // ---- state
 const P=new Float32Array(NP),A=new Float32Array(NP),G=new Float32Array(NP);let name='idle',pt=0,mixT=1,T=Math.random()*9,phase=0,first=true;
 const sp=k=>({x:0,v:0,k}),step=(s,to,k,c,dt)=>{s.v+=((to-s.x)*k-s.v*c)*dt;s.x+=s.v*dt;return s.x;};
 const sq=sp(),hd=sp(),hy=sp(),legX=sp(),legY=sp(),jawK=sp(),tw=Array.from({length:TAILS},sp),tz=Array.from({length:TAILS},sp);
 const eye=[eyeFrame(S,0),eyeFrame(S,1)].map(f=>({u:V().fromArray(f.u),v:V().fromArray(f.v),w:V().fromArray(f.w),yaw:0,pit:0,ty:0,tp:0,next:0}));
 let blinkT=-1,nextBlink=1.5,lookV=null,pvx=0,pvy=0,ax=0,ay=0,py=0,gaitA=0;
 const mouth=V(),a=V(),b=V(),c=V(),d=V(),e=V(),h=V(),k1=V(),qb=Qn(),qh=Qn(),qc=Qn(),qd=Qn(),q1=Qn(),q2=Qn(),C=V(),M=new THREE.Matrix4(),O=V(),tl=V();
 const C0=new THREE.Vector3(S.c[0],S.c[1],0),mouthB=new THREE.Vector3(S.head[1][0]-.01,S.lip[0]+S.lip[1]*(S.head[1][0]-S.lip[2])**2-.004,0),tongB=new THREE.Vector3(S.corner+.03,S.lip[0]+.012,0);
 const bindV=B.bind.map(p=>V().fromArray(p)),K=wild?1.28:1;
 const L1=[],L2=[],D1=[],D2=[],PO=[],F0=[];for(let k=0;k<4;k++){const i=LEG+k*3,u=V().subVectors(bindV[i+1],bindV[i]),w=V().subVectors(bindV[i+2],bindV[i+1]),f=V().subVectors(bindV[i+2],bindV[i]).normalize();L1.push(u.length());L2.push(w.length());PO.push(u.clone().addScaledVector(f,-u.dot(f)).normalize());D1.push(u.normalize());D2.push(w.normalize());F0.push(bindV[i+2].clone());}

 // ---- poses. G starts from a relaxed stand; each pose moves what it needs. k: 0,1 front (+z,-z), 2,3 back
 const foot=(k,x,y,z)=>{G[FT+k*3]+=x*K;G[FT+k*3+1]+=y*K;G[FT+k*3+2]+=z*(k&1?-1:1)*K;};
 function base(){G.fill(0);G[LU]=wild?.70:.94;G[LL]=1;G[ARC]=-.5;G[TILT]=wild?.20:0;G[PUP]=1;G[TLIFT]=wild?-.42:-.34;G[TCURL]=wild?.36:.44;G[TTIP]=wild?.34:.22;G[TWAVE]=.03;G[BRE]=.016;G[BRR]=1.9;}
 const poses={
  idle(t){const s=sin(T*1.25),r=sin(T*.63+.6);G[BY]=.004*s-.006;G[BX]=.012*r;G[PITCH]=.018*s;G[CHP]=.02*sin(T*1.25-.5);G[HDP]=.03*sin(T*1.25-1)+.02;G[HDR]=.05*r;G[CHY]=.05*r;G[TCURL]+=.035*sin(T*.9);G[TTIP]+=.06*sin(T*.9-1.2);G[TSIDE]=.10*sin(T*.7);
   // now and then one front foot pats the ground
   const w=(T%7.3)-5.6;if(w>0&&w<1){foot(0,.02*sin(w*PI),.035*max(0,sin(w*PI*3))*(1-w*.3),0);G[HDY]=-.12*sin(w*PI);}},
  run(t,v){const sp1=max(v.sp,.35),g=smooth((sp1-1.2)/2.2);gaitA=lerp(.085,wild?.19:.125,smooth(sp1/3.2))*K;const duty=lerp(.60,.40,g);phase=(phase+v.dt*sp1*duty/(2*gaitA)*(v.vx<-.1?-1:1)+1)%1;
   const o0=0,o1=lerp(.5,.13,g),o2=lerp(.5,.52,g),o3=lerp(0,.65,g),lift=lerp(.05,.085,g);
   for(let k=0;k<4;k++){const f=(phase+(k===0?o0:k===1?o1:k===2?o2:o3))%1;let x,y=0,p=0;if(f<duty){x=lerp(gaitA,-gaitA,f/duty);p=-.5*smooth((f/duty-.72)/.28);}else{const u=(f-duty)/(1-duty),m=smooth(u);x=lerp(-gaitA,gaitA*1.06,m)-gaitA*.06*0;y=lift*sin(PI*Math.pow(u,.8))*(k<2?1:1.12);p=lerp(-.9,.35,m)*(1-smooth((u-.85)/.15));}
    foot(k,x/K,y,g*(k<2?-.012:.012));G[FP+k]=p;}
   const w=phase*TAU;G[BY]=lerp(.010*cos(w*2)-.012,.030*sin(w-.9)+.006,g);G[PITCH]=lerp(.02*sin(w*2),.10*sin(w+.55),g)-.02*g;G[CHP]=g*.17*sin(w+.1);G[HIPP]=g*-.19*sin(w+.1);G[ROLL]=(1-g)*.05*sin(w);G[CHY]=(1-g)*.10*sin(w);G[STR]=g*.035*sin(w+.1);
   G[HDP]=-G[PITCH]*.75-G[CHP]*.8+.05+.03*sin(w-1);G[HDR]=(1-g)*-.05*sin(w);G[TLIFT]=lerp(-.40,wild?-.60:-.62,g)+.12*sin(w-1.2);G[TCURL]=lerp(.30,.15,g);G[TTIP]=lerp(.45,.70,g);G[TWAVE]=.05+.10*g;G[LU]=wild?.70:.98;G[TILT]=wild?.24:0;G[JW]=wild?0:.10*g;G[BRR]=6;},
  leap(t,v){const up=clamp(v.vy/5,-1,1),s=smooth(t/.16),c=1-s;G[BY]=-.045*c*K;G[STR]=.085*s-.05*c;G[PITCH]=.34*up*s+.10*s;G[HDP]=-.10*up;G[CHP]=.10*s;G[HIPP]=-.14*s;G[FSP]=s;
   foot(0,.085*s,.10*s,.01);foot(1,.055*s,.125*s,.01);foot(2,-.135*s,.035*s,.0);foot(3,-.155*s,.055*s,.0);G[FP]=.35*s;G[FP+1]=.35*s;G[FP+2]=-1.15*s;G[FP+3]=-1.15*s;G[TLIFT]=.02-.15*up;G[TCURL]=.05;G[TTIP]=.62;G[TWAVE]=.06;G[LU]=wild?.88:1;G[JW]=wild?.12:.35;G[PUP]=1.05;},
  // three other leaps for the temple run: paws far ahead with a hooked tail, rolled up small, and all fours flung wide
  bound(t,v){poses.leap(t,v);const s=smooth(t/.16),w=sin(t*9);foot(0,.05*s,.03*s,.01);foot(1,.075*s,.0,.01);foot(2,-.02*s,.05*s,.02);G[TLIFT]=-.62-.05*v.vy*.2;G[TCURL]=.17;G[TTIP]=.55;G[TWAVE]=.13;G[TSIDE]=.16*w;G[JW]=.35;G[LU]=.95;},
  tuck(t,v){const s=smooth(t/.12),up=clamp(v.vy/5,-1,1);G[STR]=-.06*s;G[PITCH]=.22*up*s;G[FSP]=s;G[CHP]=-.22*s;G[HIPP]=.26*s;G[HDP]=.10;foot(0,-.02*s,.15*s,.03);foot(1,.03*s,.16*s,.03);foot(2,.07*s,.13*s,.03);foot(3,.03*s,.14*s,.03);for(let i=0;i<4;i++)G[FP+i]=-.7*s;G[TLIFT]=-.75;G[TCURL]=.30;G[TTIP]=.5;G[TWAVE]=.10;G[LU]=1;G[JW]=.2;},
  star(t,v){const s=smooth(t/.14),up=clamp(v.vy/5,-1,1),w=sin(t*17)*.02;G[STR]=.05*s;G[PITCH]=.26*up*s+.12*s;G[FSP]=s;G[CHP]=.16*s;G[HIPP]=-.16*s;G[HDP]=.12;foot(0,.06*s,(.13+w)*s,.13*s);foot(1,.06*s,(.13-w)*s,.13*s);foot(2,-.10*s,(.08-w)*s,.12*s);foot(3,-.10*s,(.08+w)*s,.12*s);G[FP]=G[FP+1]=.5*s;G[FP+2]=G[FP+3]=-1*s;G[TLIFT]=-.45;G[TCURL]=.13;G[TTIP]=.75;G[TWAVE]=.2;G[TSIDE]=.22*sin(t*7);G[LU]=1.05;G[JW]=.7;},
  // coming down: paws reach for the ground, the tail trails above in a hook
  dive(t,v){poses.fall(t);const w=sin(t*8),s=smooth(t/.12);G[PITCH]=-.16*s;G[TLIFT]=-.50-.06*w;G[TCURL]=.24;G[TTIP]=.85;G[TWAVE]=.16;G[TSIDE]=.24*w;G[PUP]=.95;G[JW]=.4;foot(0,.085,.03+.02*w,.05);foot(1,.085,.03-.02*w,.05);},
  // flat on the belly, the tail held up in a loose hook and never in the way
  skid(t,v){poses.slide(t,v);G[TLIFT]=-.62+.05*sin(t*19);G[TCURL]=.27;G[TTIP]=.6;G[TWAVE]=.14;G[TSIDE]=.30*sin(t*10+1);},
  // the feet run faster than the body goes
  scramble(t,v){v.sp=abs(v.vx)*1.9+3;poses.run(t,v);const k=1-smooth(t/.75);G[ROLL]+=.30*k*sin(t*21);G[YAW]+=.34*k*sin(t*14);G[BY]-=.035*k;G[PITCH]-=.16*k;G[HDP]+=.22*k;G[TLIFT]-=.35*k;G[TSIDE]+=.6*k*sin(t*16);G[TWAVE]+=.2*k;G[LU]=1.1;G[PUP]=.75;G[JW]=.6*k;},
  swing(t,v){G[FSP]=.92;G[STR]=.05;G[CHP]=.10;G[HIPP]=-.10-.06*sin(T*2.1);G[HDP]=.10;const k=sin(T*2.6),k2=sin(T*2.6+1.3);foot(0,-.020,.030+.012*k,.012);foot(1,.020,.050+.012*k2,.012);foot(2,-.075+.018*k2,.012,.0);foot(3,-.100+.018*k,-.004,.0);for(let i=0;i<4;i++)G[FP+i]=i<2?-.5:-.95;G[TLIFT]=.10;G[TCURL]=.03;G[TTIP]=.60;G[TWAVE]=.10;G[LU]=wild?.86:1;G[JW]=.75;G[TILT]=wild?.14:0;},
  fall(t){const w=T*15;G[PITCH]=-.10+.06*sin(T*5);G[STR]=-.03;G[FSP]=1;foot(0,.075,.105+.030*sin(w),.045);foot(1,.075,.105+.030*sin(w+2.2),.045);foot(2,-.065,.085+.030*sin(w+4),.040);foot(3,-.065,.085+.030*sin(w+5.4),.040);for(let i=0;i<4;i++)G[FP+i]=.35;G[TLIFT]=-.78;G[TCURL]=-.055;G[TTIP]=.62;G[TWAVE]=.26;G[LU]=1.06;G[TILT]=-.10;G[PUP]=.72;G[JW]=.62;G[HDP]=.18;},
  land(t){const u=t/.46,s=u<.22?smooth(u/.22):1-smooth((u-.22)/.6),r=u>.5?sin((u-.5)*9)*.25*exp(-(u-.5)*5):0;G[BY]=(-.115*s+.03*r)*K;G[PITCH]=-.06*s;G[HDP]=-.16*s+.06;G[CHP]=.10*s;G[HIPP]=-.08*s;for(let k=0;k<4;k++)foot(k,(k<2?.035:-.035)*s,0,.030*s);G[LU]=lerp(G[LU],.45,s);G[LL]=lerp(1,.75,s);G[TLIFT]=-.40-.35*s;G[TCURL]-=.12*s;},
  cling(t){const s=sin(T*1.6);G[HIDE]=1;G[BY]=-.098*K;G[BRE]=.008;G[HDP]=-.03;G[CHP]=.05;foot(0,.065,0,-.012);foot(1,.025,0,-.012);foot(2,-.040,0,-.008);foot(3,-.075,0,-.008);G[GRIP]=1;G[TLIFT]=.60;G[TCURL]=.38;G[TTIP]=.26;G[FLAT]=1;G[LU]=wild?.62:.8;G[TILT]=wild?.10:0;G[PUP]=.86;G[BX]=.006*s;},
  // curled like a real one: the tail comes round the near side to the chin, the head rests turned out, the back with its bands stays in view
  sleep(t){const s=sin(T*.95);G[BY]=-.118*K;G[YAW]=.52;G[CHY]=-.20;G[ROLL]=-.10;G[PITCH]=0;G[HDY]=-.62;G[HDP]=(wild?-.30:-.16)+.018*s;G[HDR]=.10;foot(0,.05,0,.02);foot(1,.05,0,.012);foot(2,.03,0,.030);foot(3,-.02,0,.020);G[LU]=0;G[LL]=0;G[ARC]=-.85;G[TILT]=0;G[TLIFT]=.35;G[TSIDE]=.30;G[WRAP]=wild?2.75:2.7;G[TCURL]=.03;G[TTIP]=wild?.62:.55;G[FLAT]=1;G[TWAVE]=0;G[BRE]=.034;G[BRR]=.95;},
  // pressed flat against the bark and holding its breath; the rims of the eyes and the scarf stay bright for the one who plays
  hide(t){poses.cling(t);G[LU]=wild?.72:.9;G[LL]=.95;G[PUP]=1.05;},
  // belly down, front feet out, hind feet trailing
  slide(t){const w=sin(T*9),w2=sin(T*6.1+1);G[BY]=(-.128+.006*w)*K;G[PITCH]=.05+.025*w2;G[ROLL]=.07*w2;G[CHP]=.12;G[HIPP]=-.10;G[HDP]=.16+.03*w;G[STR]=.09;G[FSP]=1;foot(0,.150,.085+.012*w,.055);foot(1,.165,.125-.012*w,.055);foot(2,-.155,.055+.010*w2,.045);foot(3,-.175,.075-.010*w2,.045);G[FP]=G[FP+1]=.75;G[FP+2]=G[FP+3]=-1.25;G[TLIFT]=-.22+.08*w;G[TCURL]=.05;G[TTIP]=.55;G[TWAVE]=.16;G[LU]=wild?.92:1.04;G[TILT]=wild?.05:0;G[JW]=wild?.45:.75;G[PUP]=1.05;},
  cheer(t){const f=(t%.92)/.92,cr=f<.20?smooth(f/.2):f<.32?1-smooth((f-.2)/.12):f>.76?.75*sin((f-.76)/.24*PI):0,air=f>.26&&f<.78?sin((f-.26)/.52*PI):0,wv=sin(t*13);G[BY]=(-.055*cr+.17*air+.045)*K;G[STR]=-.05*cr;G[PITCH]=.80-.12*cr;G[CHP]=.14;G[HDP]=-.42;G[HDR]=.10*wv*.6;
   for(let k=0;k<2;k++)foot(k,.030,.455+.045*(k?-wv:wv)+.13*air,.095);for(let k=2;k<4;k++){foot(k,.045,.15*air,.018);G[FP+k]=-.5*air;}G[FP]=G[FP+1]=1.25;G[BX]=-.045*K;G[LU]=0;G[LL]=0;G[ARC]=1;G[TILT]=0;G[JW]=.85;G[TLIFT]=-1.02+.25*air;G[TCURL]=.13;G[TTIP]=.60;G[TWAVE]=.12;},
  talk(t){poses.idle(t);const s=sin(T*3.1)*.5+sin(T*4.7+1)*.5,sy=abs(sin(T*9.5))*(.45+.55*abs(sin(T*2.3+.4)));G[JW]=.10+.62*sy*(sin(T*1.35)>-.82?1:.1);G[HDP]+=.05*s+.03*sy;G[HDY]+=.07*sin(T*1.7);G[HDR]+=.05*sin(T*2.2);G[BY]+=.006*sy;G[LL]=.86;},
  // the quiet room: heavy lids and slow; and up on the hind feet, as tall as a tree, without a jump
  calm(t){poses.idle(t);G[LU]=wild?.60:.56;G[LL]=.62;G[ARC]=.45;G[TILT]=-.22;G[HDP]+=.03;G[BRR]=1.2;},
  rest(t){poses.idle(t);G[LU]=wild?.70:.74;G[ARC]=-.1;G[TILT]=-.06;G[BRR]=1.4;},
  tall(t){poses.cheer(0);G[JW]=.08;G[HDP]=-.30;G[HDR]=.05*sin(T*1.1);},
  lie(t){poses.sleep(t);G[LU]=.28;G[LL]=.6;G[ARC]=.45;G[TILT]=-.22;G[HDP]+=.05;G[BRE]=.03;},
  squeeze(t){poses.cling(t);G[HIDE]=0;G[LU]=.05;G[LL]=.2;G[HDP]=-.12;},
  sad(t){G[BY]=-.030*K;G[PITCH]=-.03;G[CHP]=-.05;G[HDP]=-.25+.02*sin(T*1.1);G[LU]=.44;G[LL]=.92;G[TILT]=-.36;G[TLIFT]=.55;G[TCURL]=.20;G[TTIP]=.16;G[FLAT]=1;G[TWAVE]=0;G[BRR]=1.2;G[BRE]=.022;G[ARC]=-.8;}
 };
 function pose(p){if(!poses[p]||p===name)return api;const was=name;name=api.state=p;pt=0;mixT=0;A.set(P);
  if(p==='land'){sq.v-=wild?5.2:6.2;hd.v-=5;}else if(p==='leap'||p==='bound'||p==='tuck'||p==='star'){sq.v+=2.6;hd.v+=1.5;blinkT=-1;}else if(p==='swing'){sq.v+=1.6;}else if(p==='cheer'){sq.v-=2.2;}else if(p==='run'&&was!=='leap'&&was!=='land'){sq.v-=1.4;}else if(p==='cling'||p==='hide'){sq.v-=2;}else if(p==='slide'||p==='skid'){sq.v-=3.4;hd.v+=1.5;}
  if(was==='sleep'&&p!=='sleep')nextBlink=.25;return api;}

 // ---- colour
 const now=[0,1,2,3].map(()=>({skin:new THREE.Color('#cfd6df'),belly:new THREE.Color('#eef1f5'),crest:new THREE.Color('#a9b4c4')})),sw=[1,0,0,0],spd=[0,0,0,0];let cur='#cfd6df',used=0;const cc=new THREE.Color();
 const show=()=>{for(let i=0;i<4;i++){U.uSk.value[i].copy(now[i].skin);U.uBe.value[i].copy(now[i].belly);U.uCr.value[i].copy(now[i].crest);}};
 const cp=(to,fr)=>{to.skin.copy(fr.skin);to.belly.copy(fr.belly);to.crest.copy(fr.crest);};
 const drop=()=>{for(let i=0;i<used;i++){cp(now[i],now[i+1]);sw[i]=sw[i+1];spd[i]=spd[i+1];}sw[used]=0;used--;sw[0]=1;}; // oldest layer has covered everything below it
 function setSkin(hex,seconds=.8){cc.set(hex||'#cfd6df');const s='#'+cc.getHexString();if(s===cur&&seconds>0)return api;cur=s;if(seconds<=0){used=0;sw[1]=sw[2]=sw[3]=0;palette(s,now[0]);show();return api;}
  if(used===3)drop();used++;palette(s,now[used]);sw[used]=.0001;spd[used]=1/seconds;show();return api;}
 const band=[0,1,2,3,4].map(()=>({hex:null,f:1,to:0}));let bandWait=0;
 function setBands(list=[]){bandWait=0;let k=0;for(let i=0;i<5;i++){const w=list[i]||null,B1=band[i],F=U.uFill.value[i];if(w===B1.hex)continue;U.uOld.value[i].copy(U.uBand.value[i]);F.z=F.y;if(w)U.uBand.value[i].set(w);F.y=w?1:0;B1.hex=w;B1.f=-.22*k++;F.x=0;F.w=1;}return api;}

 // one colour runs over the whole body for about a second and then stays as that band only
 const PR={t:-1,i:0,hex:null,base:'#cfd6df'};
 function setBand(i,hex){setBands(band.map((b,k)=>k===i?hex:b.hex));}
 function endPour(){if(PR.t<0)return;PR.t=-1;setSkin(PR.base,.55);setBand(PR.i,PR.hex);}
 function pour(colour,i=0){endPour();const hex=FOUND[colour]||colour;PR.base=cur;PR.i=clamp(i|0,0,4);PR.hex=hex;PR.t=0;setSkin(hex,.6);sq.v-=2.6;hd.v+=2;blinkT=0;return api;}

 // swallow(colour): something bright slides from the throat to the belly in 1.2 s, the body wriggles after it, then one hiccup
 const GU={t:-1,hic:false},GP=wild?[[.36,.43],[.24,.46],[.10,.45],[-.03,.44]]:[[.37,.265],[.25,.285],[.10,.31],[-.05,.32]];
 function swallow(colour){U.uGulpC.value.set(FOUND[colour]||colour||'#ffd362');GU.t=0;GU.hic=false;hd.v+=2.4;jawK.v-=4;blinkT=0;return api;}
 function gulp(dt){GU.t+=dt;const t=GU.t,T1=1.2,u=smooth((t-.06)/(T1-.06))*2.999,i=min(2,u|0),f=u-i,a0=GP[i],b0=GP[i+1],late=max(0,t-T1),k=smooth(t/.14)*(1-smooth(late/.75)),g=U.uGulp.value;
  g.set(lerp(a0[0],b0[0],f),lerp(a0[1],b0[1],f),k*(1+.18*sin(t*16)*(late?0:1)),(wild?.095:.128)*(1+1.1*smooth(late/.7)));
  const w=smooth((t-.12)/.2)*(1-smooth((t-T1+.1)/.25))*(ctx?.reduced?.3:1),s1=sin(t*21),s2=sin(t*21-1.3);P[CHY]+=.17*w*s1;P[ROLL]+=.10*w*s2;P[HDY]-=.14*w*s1;P[BX]+=.012*w*s2;P[TWAVE]+=.10*w;P[HDP]+=.20*smooth(t/.12)*(1-smooth((t-.3)/.4));
  if(late>.10&&!GU.hic){GU.hic=true;sq.v+=4.4;hd.v+=6;jawK.v+=15;blinkT=0;}if(GU.hic){const h1=clamp((late-.10)/.24);P[BY]+=.055*K*sin(h1*PI)*(ctx?.reduced?.4:1);P[JW]=max(P[JW],.55*(1-smooth((late-.12)/.22)));P[LU]=lerp(P[LU],1.05,1-smooth((late-.1)/.5));}
  if(late>.8){GU.t=-1;g.z=0;}}

 // ---- moving parts
 function tongue(v){if(v){TT.target=v;if(!TT.on){TT.on=true;TT.phase=1;TT.t=0;TT.ext=0;TT.vel=0;TT.fat=.6;hd.v+=2.2;jawK.v+=6;}}else if(TT.on){TT.on=false;TT.phase=2;TT.t=0;TT.vel=0;TT.target=null;hd.v-=3.2;}return api;}
 function look(v){lookV=v||null;return api;}
 // only the eyes go there; the head and the body stay as they are
 let glanceV=null;function glance(v){glanceV=v||null;return api;}
 // a thin pale line round the whole figure, so that it stands clear of a busy forest. w in metres of the root, 0 takes it away
 let rimM=null,rimO=null;function rim(w=0,hex='#fff6dc'){w=max(w,rimO?.0005:0);if(w>0&&!rimO){rimM=new THREE.MeshBasicMaterial({color:hex,side:THREE.BackSide,fog:false});rimM.userData.w={value:w};rimM.onBeforeCompile=s=>{s.uniforms.uRimW=rimM.userData.w;s.vertexShader='uniform float uRimW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec3 e=normalize(transformedNormal);mvPosition.xyz-=e*uRimW;mvPosition.z-=.05;gl_Position=projectionMatrix*mvPosition;}');};
   // a coarser body is enough for the line and for the shadow on the ground, and it is far cheaper to draw twice than the fine one
   const g=(geoCache[style+'rim']||(geoCache[style+'rim']=sculpt(S,1.9))).geo;rimO=new THREE.SkinnedMesh(g,rimM);rimO.frustumCulled=false;rimO.castShadow=true;mesh.castShadow=q==='high';own1(rimO);rig.add(rimO);rimO.bind(mesh.skeleton,new THREE.Matrix4());}
  if(rimO){rimM.userData.w.value=w;rimM.color.set(hex);}return api;}
 function blink(){if(blinkT<0)blinkT=0;return api;}

 // scarf ends: a little rope each, in root space, pushed by the air
 const rope=wild?[0,1].map(e=>({p:Array.from({length:SC+1},(_,i)=>V().set(bindV[SCARF+e*SC].x-i*B.scarf.seg[e],bindV[SCARF+e*SC].y,bindV[SCARF+e*SC].z)),o:null,e})):null;if(rope)for(const r of rope)r.o=r.p.map(p=>p.clone());
 const knot=V();let acc=0;
 function scarfStep(dt,vx,vy){const w=T;for(const r of rope){const sg=B.scarf.seg[r.e],i0=SCARF+r.e*SC;for(let i=1;i<=SC;i++){const p=r.p[i],o=r.o[i],x=p.x,y=p.y,z=p.z,sp1=hypot(vx,vy),fl=(api.hush?.12:.6+sp1*1.5)*(i/SC),ph=w*(4+min(sp1,7)*2.0)-i*.95+r.e*1.9;
    let fx=-vx*5.2-ax*.55,fy=-(api.hush?16:6.2)-vy*4.6-ay*.5+fl*2.6*sin(ph),fz=fl*3.2*sin(ph*.83+1)+.8;const dr=exp(-5.5*dt);p.x+=(x-o.x)*dr+fx*dt*dt;p.y+=(y-o.y)*dr+fy*dt*dt;p.z+=(z-o.z)*dr+fz*dt*dt;o.set(x,y,z);}
   for(let it=0;it<4;it++){r.p[0].copy(knot);r.p[0].z-=r.e*.012;r.p[0].y-=r.e*.012;for(let i=1;i<=SC;i++){const p=r.p[i],u=r.p[i-1];a.subVectors(p,u);const l=a.length()||1e-4;if(i===1)p.copy(u).addScaledVector(a,sg/l);else{a.multiplyScalar((l-sg)/l*.5);p.sub(a);u.add(a);}}
    // keep clear of the flank and off the ground
    for(let i=1;i<=SC;i++){const p=r.p[i];b.subVectors(p,C);b.applyQuaternion(qd);const ex=b.x/.44,ey=(b.y-.01)/.225,ez=b.z/.165,m=hypot(ex,ey,ez);if(m<1){b.z+=(b.z>=0?1:-1)*(1-m)*.165;b.y+=(1-m)*.03;b.applyQuaternion(qb).add(C);p.lerp(b,.8);}if(p.y<.02)p.y=.02;}}}}

 function update(dt,st){dt=min(dt||0,.05);if(dt<=0)return;T+=dt;pt+=dt;const vx=st?.vx||0,vy=st?.vy||0,air=st?.ground===false;sway=st?.sway||0;
  ax=damp(ax,clamp((vx-pvx)/dt,-60,60),14,dt);ay=damp(ay,clamp((vy-pvy)/dt,-90,90),14,dt);pvx=vx;pvy=vy;
  // pose row, blended in 0.15 s
  base();ev.vx=vx;ev.vy=vy;ev.dt=dt;ev.sp=abs(vx)||(st?.vx===undefined?2.4:0);poses[name](pt,ev);mixT=min(1,mixT+dt/.15);const mk=first?1:smooth(mixT);first=false;for(let i=0;i<NP;i++)P[i]=A[i]+(G[i]-A[i])*mk;
  if(GU.t>=0)gulp(dt);
  if(ctx?.reduced){P[TWAVE]*=.4;}
  // where the tongue holds, in root space
  root.updateWorldMatrix(true,false);M.copy(root.matrixWorld).invert();let hold=false;if(TT.on&&TT.target){tl.copy(TT.target).applyMatrix4(M);hold=true;}
  // ---- weight: squash, stretch, lag
  step(sq,0,330,17,dt);const s=clamp(1+sq.x,.70,1.28),str=P[STR]+clamp(hypot(vx,vy)*.0045,0,.05)*(air?1:.4);rig.scale.set((1+str)/Math.sqrt(s),s*(1-str*.45),(1-str*.45)/Math.sqrt(s));
  const swing=name==='swing'||st?.swing;let pitch=P[PITCH];
  if(swing&&hold){a.subVectors(tl,C0);const r=atan2(a.y,a.x),k=name==='swing'?mk:1;py=damp(py,clamp(r*.80-.12,-.2,1.75)*k,16,dt);}else py=damp(py,0,name==='leap'?7:11,dt);pitch+=py;
  C.set(C0.x+P[BX],C0.y+P[BY],0);qb.setFromAxisAngle(Y,P[YAW]);q1.setFromAxisAngle(Z,pitch);qb.multiply(q1);q1.setFromAxisAngle(X,P[ROLL]);qb.multiply(q1);qd.copy(qb).invert();
  const br=sin(T*P[BRR]*TAU*.35)*P[BRE];
  // hips, chest
  q1.setFromAxisAngle(Z,P[HIPP]);qh.copy(qb).multiply(q1);q1.setFromAxisAngle(Y,-P[CHY]);qh.multiply(q1);a.subVectors(bindV[HIP],C0).applyQuaternion(qb).add(C);bones[HIP].position.copy(a);bones[HIP].quaternion.copy(qh);bones[HIP].scale.set(1,1+br*.6,1+br);
  q1.setFromAxisAngle(Z,P[CHP]);qc.copy(qb).multiply(q1);q1.setFromAxisAngle(Y,P[CHY]);qc.multiply(q1);b.subVectors(bindV[CHEST],C0).applyQuaternion(qb).add(C);bones[CHEST].position.copy(b);bones[CHEST].quaternion.copy(qc);bones[CHEST].scale.set(1,1+br*.8,1+br*1.2);
  // ---- head: pose, lag, and turning toward what it looks at
  const tgt=hold?TT.target:lookV||st?.aim||null;let yw=P[HDY],pi=P[HDP];step(hd,clamp(-ay*.0035,-.22,.22),210,15,dt);pi+=hd.x*.5;
  e.subVectors(bindV[HEAD],bindV[CHEST]).applyQuaternion(qc).add(b);let gz=0;
  if(tgt){d.copy(tgt).applyMatrix4(M);if(rig.scale.y)d.y/=rig.scale.y;d.sub(e);d.applyQuaternion(q2.copy(qc).invert());d.y-=.05;const ty=atan2(-d.z,d.x),tpi=atan2(d.y,hypot(d.x,d.z)),f=hold?1:.62;ywT=clamp(ty*f,-.85,.85);piT=clamp(tpi*(hold?.95:.6),-.55,hold?1.25:.6);if(abs(ty)>2.4&&!hold){ywT*=.3;}gz=1;}else{ywT=0;piT=0;}
  hYaw=damp(hYaw,ywT,hold?26:7,dt);hPit=damp(hPit,piT,hold?26:7,dt);if(name==='sleep'){hYaw*=.8;hPit*=.8;}
  yw+=hYaw;pi=pi*(1-.5*gz*(hold?1:0))+hPit;q1.setFromAxisAngle(Y,yw);q2.copy(qc).multiply(q1);q1.setFromAxisAngle(Z,pi);q2.multiply(q1);q1.setFromAxisAngle(X,P[HDR]);q2.multiply(q1);const qHead=bones[HEAD].quaternion.copy(q2);bones[HEAD].position.copy(e);
  // jaw
  step(jawK,0,260,18,dt);let jw=P[JW];if(TT.phase===1)jw=max(jw,.95);else if(TT.phase===2)jw=max(jw,TT.ext>.02?.9:.0);jw=max(-.04,jw+jawK.x*.5);jawN=damp(jawN,jw,TT.phase?45:28,dt);const J=S.jawOpen;
  a.subVectors(bindV[JAW],bindV[HEAD]).applyQuaternion(qHead).add(e);bones[JAW].position.copy(a);q1.setFromAxisAngle(Z,J*(1-jawN)+.030);bones[JAW].quaternion.copy(qHead).multiply(q1);
  eyes(dt,tgt,qHead,e);
  legs(dt,vx,vy,air,mk);tail(dt,vy,pitch,vx,air);
  if(rope){knot.set(B.scarf.root[0],B.scarf.root[1],B.scarf.root[2]);a.copy(knot).sub(bindV[CHEST]).applyQuaternion(qc).add(b);knot.sub(bindV[HEAD]).applyQuaternion(qHead).add(e).lerp(a,.55);if(fresh){fresh=false;for(const r of rope)r.p.forEach((p,i)=>{p.set(knot.x-i*.03,knot.y-i*.06,knot.z+.02);r.o[i].copy(p);});for(let i=0;i<60;i++)scarfStep(1/60,vx,vy);}
   acc+=dt;let g=0;while(acc>0&&g++<4){scarfStep(1/60,vx,vy);acc-=1/60;}for(const r of rope)for(let i=0;i<SC;i++){const o=bones[SCARF+r.e*SC+i];o.position.copy(r.p[i]);a.subVectors(r.p[i+1],r.p[i]).normalize();
     // the ribbon's flat face stays out toward the viewer
     h.crossVectors(Z,a).normalize();k1.crossVectors(a,h);MB.makeBasis(d.copy(a).negate(),c.copy(h).negate(),k1);o.quaternion.setFromRotationMatrix(MB);}}
  // ---- mouth and tongue
  rig.updateMatrix();O.copy(tongB).sub(bindV[HEAD]).applyQuaternion(qHead).add(e).applyMatrix4(rig.matrix);mouth.copy(mouthB).sub(bindV[HEAD]).applyQuaternion(qHead).add(e).applyMatrix4(rig.matrix);
  if(TT.phase)drawTongue(dt);mouth.applyMatrix4(root.matrixWorld);
  // ---- colour running over the skin
  if(PR.t>=0){PR.t+=dt;if(PR.t>.8){endPour();sq.v+=1.8;}}U.uHide.value=damp(U.uHide.value,P[HIDE],9,dt);
  if(used){let ch=false;for(let i=1;i<=used;i++){sw[i]=min(1,sw[i]+dt*spd[i]);}while(used&&sw[1]>=1){drop();ch=true;}if(ch)show();}U.uSw.value.set(1,sw[1],sw[2],sw[3]);
  for(let i=0;i<5;i++){const B1=band[i],F=U.uFill.value[i];if(B1.f<1){B1.f=min(1,B1.f+dt*1.05);const v=clamp(B1.f);F.x=v*v*(3-2*v)*.55+v*.45;}else if(F.w>0)F.w=max(0,F.w-dt*.7);if(B1.f>=1){F.x=1;F.z=0;}}
  U.uT.value=T;api.form?.update(dt);}
 const ev={vx:0,vy:0,dt:0,sp:0},MB=new THREE.Matrix4();let ywT=0,piT=0,hYaw=0,hPit=0,jawN=0,fresh=true;

 function eyes(dt,tgt,qHead,hp){const asleep=P[LU]<.12,mild=name==='calm'||name==='lie'||name==='rest',bq=mild?2.2:1;
  if(blinkT>=0){blinkT+=dt;if(blinkT>.26*bq)blinkT=-1;}else{nextBlink-=dt;if(nextBlink<0){nextBlink=1.8+Math.random()*3.6;if(Math.random()<.18)nextBlink=.32;if(!TT.phase&&name!=='fall')blinkT=0;}}
  const bk=blinkT<0?0:blinkT<.08*bq?smooth(blinkT/.08/bq):blinkT<.12*bq?1:1-smooth((blinkT/bq-.12)/.14);
  const gl=glanceV;if(gl)tgt=gl;
  for(let i=0;i<2;i++){const E=eye[i];
   if(tgt){d.copy(tgt).applyMatrix4(M).sub(hp).applyQuaternion(q1.copy(qHead).invert());a.fromArray(B.bind[EYE+i]).sub(bindV[HEAD]);d.sub(a);const w=d.dot(E.w),u=d.dot(E.u);E.ty=clamp(atan2(u,w),gl?-1.3:-.95,.95);E.tp=clamp(atan2(d.dot(E.v),hypot(u,w)),-.7,.7);if(!gl&&w<-.3&&abs(u)<.2)E.ty=.4;}
   else if(name==='run'||name==='leap'||name==='swing'||name==='bound'||name==='star'||name==='tuck'||name==='dive'){E.ty=.42;E.tp=name==='leap'?.18:.04;E.next=0;}
   else{E.next-=dt;if(E.next<0){E.next=mild?3+Math.random()*3:.7+Math.random()*2.4;const both=i===1&&Math.random()<.55;E.ty=both?eye[0].ty:-.25+Math.random()*.95;E.tp=both?eye[0].tp:-.3+Math.random()*.6;if(both)E.next=eye[0].next;}}
   if(asleep){E.ty=.1;E.tp=0;}else if(name==='sad'&&!tgt){E.ty=.30;E.tp=-.42;}
   {const q=mild?5:tgt?20:15;E.yaw=damp(E.yaw,E.ty,q,dt);E.pit=damp(E.pit,E.tp,q,dt);}
   // the turret turns part of the way, the pupil does the rest
   const o=bones[EYE+i];a.fromArray(B.bind[EYE+i]).sub(bindV[HEAD]).applyQuaternion(qHead).add(hp);o.position.copy(a);q1.setFromAxisAngle(E.v,(i?-1:1)*E.yaw*.42);h.copy(E.u);qE.setFromAxisAngle(h,(i?1:-1)*E.pit*.42);q1.multiply(qE);o.quaternion.copy(qHead).multiply(q1);
   U.uPup.value[i].set(sin(E.yaw)*.30,sin(E.pit)*.30,P[PUP],0);const sm=TT.phase===1&&TT.t<.12?.75:1;U.uLid.value[i].set(P[LU]*(1-bk)*sm,P[LL]*(1-bk),lerp(P[ARC],-.4,bk),P[TILT]*(1-bk*.7));}}
 const qE=Qn();

 function legs(dt,vx,vy,air,mk){const fs=P[FSP];step(legX,clamp(-vx*.012-ax*.0012,-.09,.09)*fs,90,9,dt);step(legY,clamp(-vy*.012-ay*.0010,-.08,.08)*fs,90,9,dt);q2.setFromAxisAngle(Y,P[YAW]).slerp(qb,fs);
  for(let k=0;k<4;k++){const i=LEG+k*3,par=k<2?CHEST:HIP,fk=FT+k*3;
   h.subVectors(bindV[i],bindV[par]).applyQuaternion(bones[par].quaternion).add(bones[par].position); // hip joint
   const by=fs>0?1:0;a.set(F0[k].x+P[fk]-C0.x,F0[k].y+P[fk+1]-C0.y,F0[k].z+P[fk+2]);a.applyQuaternion(q2);a.x+=C0.x+P[BX]*fs;a.y+=C0.y+P[BY]*fs;const lag=k&1?1.15:.9;a.x+=legX.x*lag;a.y+=legY.x*lag;
   d.subVectors(a,h);let D=d.length(),l1=L1[k],l2=L2[k];const st=clamp(D/((l1+l2)*.985),.82,1.30);if(st>1){l1*=st;l2*=st;}const mxx=(l1+l2)*.995;if(D>mxx){a.copy(h).addScaledVector(d,mxx/D);D=mxx;d.subVectors(a,h);}d.multiplyScalar(1/D);
   const ca=clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1),x=l1*ca,y=l1*Math.sqrt(max(0,1-ca*ca));k1.copy(PO[k]).applyQuaternion(bones[par].quaternion);k1.addScaledVector(d,-k1.dot(d)).normalize();
   e2.copy(h).addScaledVector(d,x).addScaledVector(k1,y); // knee
   const u=bones[i],w=bones[i+1],f=bones[i+2],qp=bones[par].quaternion;u.position.copy(h);b2.subVectors(e2,h).normalize();c2.copy(D1[k]).applyQuaternion(qp);u.quaternion.setFromUnitVectors(c2,b2).multiply(qp);
   w.position.copy(e2);b2.subVectors(a,e2).normalize();c2.copy(D2[k]).applyQuaternion(qp);w.quaternion.setFromUnitVectors(c2,b2).multiply(qp);f.position.copy(a);f.quaternion.copy(q2);q1.setFromAxisAngle(Z,P[FP+k]);f.quaternion.multiply(q1);if(P[GRIP]>.01){q1.setFromAxisAngle(Y,(k&1?1:-1)*-.18*P[GRIP]);f.quaternion.multiply(q1);}}}
 const e2=V(),b2=V(),c2=V(),bR=V(),cR=V();

 const drag=new Float32Array(TAILS);let sway=0; // the temple run: the tail is dragged along sideways, each link a little later than the one before
 function tail(dt,vy,pitch,vx,air){const drive=clamp(vy*.035,-.35,.35)+clamp(ay*.002,-.2,.2)-hd.x*.6-sq.x*1.2;let ang=P[TLIFT],yaw=P[TSIDE];
  a.subVectors(bindV[TAIL],bindV[HIP]).applyQuaternion(qh).add(bones[HIP].position);const hang=name==='swing'?mk0():0,floor=!air&&P[FSP]<.3,qp=pitch+P[HIPP];
  for(let i=0;i<TAILS;i++){const u=i/(TAILS-1),o=bones[TAIL+i],pr=i?tw[i-1].x:drive;step(tw[i],pr*(i?1.03:1),lerp(520,300,u),lerp(26,17,u),dt);
   const w=P[TWAVE]*sin(T*(3.2+min(abs(vx),6)*1.1)-i*.55)*(.35+u);const cu=i?P[TCURL]*(.62+.55*u)+P[TTIP]*u*u:0;yaw+=cu*P[FLAT]+(i>0&&i<8?P[WRAP]*.0238*i*(8-i)*.5:0);ang+=cu*(1-P[FLAT])+(tw[i].x-pr*0)*.16*(i?1:.8)+w;{const e=1-Math.exp(-dt*lerp(26,11,u));drag[i]+=((i?drag[i-1]:sway)-drag[i])*e;yaw+=drag[i]*(.05+.09*u);}yaw+=.012+.03*sin(T*.8-i*.4)*(1-u*.6)*(P[TWAVE]>0?1:.2);
   let A1=ang;if(hang>0&&i<11){const g=PI*.5-pitch+clamp(vx*.10,-.7,.7);A1=lerp(ang,g*(.25+.75*min(1,i/6)),hang*.72);ang=lerp(ang,A1,.35);} // hanging: gravity and speed decide
   if(floor&&i){const L=B.tail.L[i],th=qp+A1,lim=(a.y-S.tail.r*(1-.6*u)*.95)/L,sn=sin(th);if(sn>lim){const m=Math.asin(clamp(lim,-1,1)),t2=cos(th)>0?m:PI-m,dl=t2-Math.atan2(sn,cos(th));A1+=dl;ang+=dl;}}
   q1.setFromAxisAngle(Y,yaw);qT.copy(qh).multiply(q1);q1.setFromAxisAngle(Z,A1);qT.multiply(q1);o.position.copy(a);o.quaternion.copy(qT);b2.set(-B.tail.L[i],0,0).applyQuaternion(qT);a.add(b2);}}
 const qT=Qn(),mk0=()=>smooth(mixT);

 function drawTongue(dt){TT.t+=dt;const tip=TT.tip;let base=.027,mid=.0175,bulb=.043,sag=0,wave=0,poke=0;
  if(TT.phase===1){tl.copy(TT.target).applyMatrix4(M);const u=min(1,TT.t/.085);TT.ext=u<1?1-(1-u)*(1-u):1+.045*sin((TT.t-.085)*46)*exp(-(TT.t-.085)*13);tip.lerpVectors(mouth,tl,TT.ext);TT.last.copy(tl);bulb*=1+.55*exp(-abs(TT.t-.10)*16);wave=.05*exp(-(TT.t)*9);}
  else{const R=.15,u=TT.t/R;if(u<1){TT.ext=1-u*u*(3-2*u);wave=.20*sin(u*PI);tip.lerpVectors(mouth,TT.last,TT.ext);tip.y+=.10*sin(u*PI);bulb*=1.15;}
   else{const w=(TT.t-R);if(w>.30){TT.phase=0;TT.ext=0;tong.visible=false;jawK.v-=3;return;}if(!TT.gulp){TT.gulp=true;sq.v-=1.1;hd.v+=2.6;}poke=.20*exp(-w*11)*abs(cos(w*21));TT.ext=poke;c2.subVectors(mouth,O).normalize();tip.copy(mouth).addScaledVector(c2,poke-.02);tip.y-=poke*.35;sag=poke*.2;}}
  if(TT.phase===1)TT.gulp=false;tong.visible=true;
  d.subVectors(tip,mouth);const len=d.length()||1e-4;d.multiplyScalar(1/len);mid*=clamp(1.25-len*.10,.62,1.25);b.crossVectors(d,abs(d.z)<.9?Z:Y).normalize();c.crossVectors(b,d);
  let v=0;for(let i=0;i<=TR;i++){const u=i/TR;let s1,r,nx=0;if(i<=9){s1=i/9;r=lerp(base,mid,smooth(s1*2.4));}else{const g=(i-9)/(TR-9),th=g*PI*.98;const st=1-min(.5,bulb*1.7/len);s1=lerp(st,1+bulb*.35/len,.5-.5*cos(th));r=max(mid*(1-g)*(g<.3?1:0),bulb*Math.pow(sin(th),.75));nx=-cos(th);if(i===TR)r=0;}
   const bow=sin(min(1,s1)*PI),wx=bow*(wave*sin(s1*11-TT.t*60)*min(1,len*.5)-sag);const bend=min(.12,len*.3),end=1-min(.5,bulb*1.7/len);if(i<=4){const q=i/4,q0=(1-q)*(1-q),q3=2*q*(1-q)+q*q;a.set(O.x*q0+mouth.x*q3,O.y*q0+mouth.y*q3,O.z*q0+mouth.z*q3).addScaledVector(d,q*q*bend);}else a.copy(mouth).addScaledVector(d,i<=9?lerp(bend,end*len,(i-4)/5):s1*len);a.addScaledVector(c,i<3?0:wx);if(i<=4){c2.subVectors(mouth,O).normalize().lerp(d,smooth(i/4)).normalize();}else c2.copy(d);bR.crossVectors(c2,abs(c2.z)<.9?Z:Y).normalize();cR.crossVectors(bR,c2);
   for(let j=0;j<=TK;j++){const an=j/TK*TAU,cb=cos(an),cc2=sin(an);tp[v]=a.x+(bR.x*cb+cR.x*cc2)*r;tp[v+1]=a.y+(bR.y*cb+cR.y*cc2)*r;tp[v+2]=a.z+(bR.z*cb+cR.z*cc2)*r;const q=Math.sqrt(max(0,1-nx*nx));tn[v]=(bR.x*cb+cR.x*cc2)*q+c2.x*nx;tn[v+1]=(bR.y*cb+cR.y*cc2)*q+c2.y*nx;tn[v+2]=(bR.z*cb+cR.z*cc2)*q+c2.z*nx;v+=3;}}
  tg.attributes.position.needsUpdate=true;tg.attributes.normal.needsUpdate=true;}

 const api={root,mouth,update,pose,setSkin,setBands,pour,swallow,tongue,look,glance,rim,blink,state:'idle',style,tris:B.tris,material:mat,cast(on){mesh.castShadow=tong.castShadow=!!on;},dispose(){ctx.gfx?.feet?.delete(root);root.removeFromParent();mat.dispose();rimM?.dispose();tm.dispose();tg.dispose();mesh.skeleton.dispose();}};
 root.userData.ziki=api;if(!plain)ctx.gfx?.feet?.add(root);palette(cur,now[0]);show();if(!plain)api.form=createForm(api,ctx,S.scarf?'wild':'little',bones,B.bind); /* what the care has changed; plain: a friend, not Ziki */update(1/60,null);return api;}
