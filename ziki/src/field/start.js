// The front door. First visit: one touch on a door and you are playing. Later: one big button, and the open mission beside it.
import {createKit,draw,CREAM,DEEP,AMBER,INK,INK2,al,lt,slide,pop} from './kit.js';
import {createStage} from './stage.js';
import {COLOURS} from '../core/colours.js';
import {FONT} from '../core/ui.js';
import {rtl} from '../core/i18n.js';
import {clamp,ease} from '../core/util.js';
import {mission} from './missions.js';
import {today} from '../core/save.js';
import {left,mins,phone} from '../core/rest.js';
import {due,finished,picked,near} from '../core/bed.js';
import {zeds} from '../little/draw.js';
import {MOODS} from '../gfx/moods.js';
import {thought} from '../care/art.js'; import {snap} from '../care/props.js'; import {morning} from '../care/state.js';
import {gamesOpen} from '../play/day.js';
import {carry} from '../core/share.js';
// nothing has been kept in this notebook yet, so another age can still be chosen without losing anything
const untouched=d=>!d.field.journal.length&&!d.field.active&&!d.little.lastDay&&!d.little.mission&&!(d.little.skins||[]).length&&!(d.little.bands||[]).some(Boolean)&&!d.wild.lastDay&&!d.wild.chapter&&!d.wild.resume&&!d.play?.used&&!d.play?.stars&&!d.dash?.best;
// ages 4 to 7, one colour a day: after it, and when today's minutes of games are used up, Ziki sleeps until tomorrow, here too
const done=d=>d.age==='little'&&!gamesOpen(d)&&d.little.lastDay===today()&&!d.little.mission,EVENING='dusk' in MOODS?'dusk':'night';
const HUES=['green','yellow','coral','pink','violet','blue'];
export default ctx=>{
 const {ui,t}=ctx,K=createKit(ctx),S=createStage(ctx);const sub=ctx.touch?'st.sub':'st.subc';let T=0,low=0,hue=0,hueT=0,age=null,talk=0,say=null,asleep=false,going=false,W=0,H=0,dots=null,side=false,rests=0,bed=false,spoke=false,off=null,head=null,wish=null;
 // the name, letter by letter: warm wood-cut letters with a leaf for each dot
 function title(cx,cy,size,a=1){const g=ui.g,s=t('st.name'),R=rtl();ui.font(size,700);g.save();g.globalAlpha*=a;g.direction='ltr';g.textAlign='left';g.textBaseline='alphabetic';const L=R?[...s].reverse():[...s].map(c=>c==='i'?'\u0131':c),w=L.map(c=>g.measureText(c).width),sp=size*.012,tot=w.reduce((x,y)=>x+y+sp,-sp);let x=cx-tot/2;const base=cy+size*(R?.25:.34),xh=size*.5;
  const each=f=>{let X=x;L.forEach((c,i)=>{const n=R?L.length-1-i:i,b=ctx.reduced?0:Math.sin(T*1.5-n*.7)*size*.012,k=pop(T-.15-n*.09,.7);g.save();g.translate(X+w[i]/2,base+b+(1-k)*size*.4);g.globalAlpha*=clamp((T-.15-n*.09)*4);g.rotate((i%2?1:-1)*.018);f(c,-w[i]/2,n,w[i]);g.restore();X+=w[i]+sp;});};
  g.lineJoin='round';each((c,X)=>{g.shadowColor='rgba(3,24,30,.6)';g.shadowBlur=size*.22*(g.getTransform().a||1);g.lineWidth=size*.13;g.strokeStyle='#0c3a40';g.strokeText(c,X,size*.035);});
  each((c,X)=>{g.lineWidth=size*.12;g.strokeStyle='#0f4a4c';g.strokeText(c,X,0);g.fillStyle='#a5541f';g.fillText(c,X,size*.035);const l=g.createLinearGradient(0,-size*.72,0,size*.06);l.addColorStop(0,'#fff6d6');l.addColorStop(.42,'#ffd978');l.addColorStop(1,'#f59a3c');g.fillStyle=l;g.fillText(c,X,0);});
  if(!R)each((c,X,n,wi)=>{if(c!=='\u0131')return;const col=COLOURS[HUES[(hue+n)%6]],q=size*.012;g.translate(0,-size*.62);g.rotate(.5+(ctx.reduced?0:Math.sin(T*1.2+n)*.08));const p=new Path2D('M0 9C-9 5 -9 -6 0 -13C9 -6 9 5 0 9Z');g.scale(q,q);g.lineWidth=7;g.strokeStyle='#0f4a4c';g.stroke(p);const l=g.createLinearGradient(-6,-10,6,8);l.addColorStop(0,lt(col,.45));l.addColorStop(1,col);g.fillStyle=l;g.fill(p);g.lineWidth=1.1;g.strokeStyle=al('#fff8dc',.7);g.stroke(new Path2D('M0 7L0 -10M0 2L-3.6 -2M0 2L3.6 -2'));});
  g.restore();}
 // an arched door with a painted world behind it
 function door(id,x,y,w,h,name,line,delay){const g=ui.g,k=slide(T-delay,.6),dn=ui.isDown(id),hot=ui.isHot(id)&&!ctx.touch;g.save();g.globalAlpha*=clamp(k*1.4);g.translate(x+w/2,y+h/2+(1-k)*50);const s=dn?.965:hot?1.02:1;g.scale(s,s);g.translate(-w/2,-h/2);
  const arch=(i,b=0)=>{const r=(w-i*2)/2,hy=Math.min(r,h*.34);g.beginPath();g.moveTo(i,h-i-14);g.lineTo(i,i+hy);g.bezierCurveTo(i,i+hy*.45,i+r*.45,i,i+r,i);g.bezierCurveTo(w-i-r*.45,i,w-i,i+hy*.45,w-i,i+hy);g.lineTo(w-i,h-i-14);g.quadraticCurveTo(w-i,h-i,w-i-14,h-i);g.lineTo(i+14,h-i);g.quadraticCurveTo(i,h-i,i,h-i-14);g.closePath();};
  const f=Math.max(6,w*.04);g.save();g.translate(0,h*.02+4);arch(-2);g.fillStyle='rgba(3,16,22,.35)';g.fill();g.restore();arch(0);let l=g.createLinearGradient(0,0,w,h);l.addColorStop(0,'#ffe9b4');l.addColorStop(.35,'#d99c55');l.addColorStop(1,'#7c4a2a');g.fillStyle=l;g.fill();arch(f*.55);g.fillStyle='#4e2f1e';g.fill();
  g.save();arch(f);g.clip();const z=ctx.reduced?1.03:1.05+Math.sin(T*.35+(id==='wild'?2:0))*.02;g.translate(w/2,h/2);g.scale(z,z);draw(g,'door.'+id,0,0,Math.min(w,h),{w,h,fy:id==='wild'?.3:-.35,d:K.density});g.restore();
  g.save();arch(f);g.clip();const ph=Math.min(h*.34,84*ui.u);l=g.createLinearGradient(0,h-ph*1.6,0,h);l.addColorStop(0,'rgba(5,28,36,0)');l.addColorStop(.5,'rgba(5,28,36,.72)');l.addColorStop(1,'rgba(5,28,36,.94)');g.fillStyle=l;g.fillRect(0,h-ph*1.6,w,ph*1.6);g.restore();
  const z1=Math.min(w*.16,ph*.4);ui.text(name,w/2,h-f-ph*.6,{size:z1,weight:700,align:'center',color:'#fff',max:w-f*2-22*ui.u});ui.text(line,w/2,h-f-ph*.24,{size:Math.max(13,z1*.56),weight:500,fam:FONT.text,align:'center',color:CREAM,max:w-f*2-22*ui.u});arch(f*1.02);g.lineWidth=1.4;g.strokeStyle='rgba(255,240,205,.5)';g.stroke();g.restore();
  return ui.zone(id,x,y,w,h,name+', '+line,{r:w*.3});}
 function lang(x,y,h){const g=ui.g,L=ctx.i18n.getLang(),w=h*3.5;const X=ui.mx(x,w);K.glass(X,y,w,h,{r:h/2,a:.62});let hit=null;[['en','English'],['he','עברית']].forEach(([k,n],i)=>{const bx=X+3+i*(w-6)/2,bw=(w-6)/2;if(L===k){ui.path(bx,y+3,bw,h-6,h/2);g.fillStyle=CREAM;g.fill();}const d=g.direction;ui.text(n,bx+bw/2,y+h*.53,{size:h*.4,align:'center',color:L===k?DEEP:CREAM,max:bw*.84});if(ui.zone('lang.'+k,bx,y-3,bw,h+6,n,{r:h/2,on:L===k}))hit=k;});if(hit)K.lang(hit);return w;}
 // what this is, in two pictures: a short game, then something real
 function hint(x,y,w,h){const g=ui.g,R=rtl(),k=slide(T-.7,.6),z=h-8,u=ui.u;g.save();g.globalAlpha*=k;K.glass(x,y,w,h,{r:h/2,a:.72,shadow:false});const px=q=>R?x+w-q:x+q,pic=(n,cx,f)=>{g.save();g.beginPath();g.arc(cx,y+h/2,z/2,0,7);g.clip();draw(g,n,cx,y+h/2,z*f,{d:K.density});g.restore();g.beginPath();g.arc(cx,y+h/2,z/2,0,7);g.lineWidth=1.6;g.strokeStyle='rgba(255,243,216,.7)';g.stroke();};
  const half=(w-z*.2)/2,tw=half-z-14*u,line=(s,q,first)=>K.block(s,R?x+w-q-tw:x+q,y+2,tw,h-4,{size:14.5*u,min:12,weight:600,fam:FONT.title,lh:1.08,even:true,valign:'middle',color:first?CREAM:'#ffd98a'});
  pic('door.wild',px(z/2+4),1.5);line(t('st.hint1'),z+10*u,true);const q=half+6*u;pic('leaves',px(q+z/2),1.15);line(t('st.hint2'),q+z+6*u,false);g.restore();}
 // the open mission: a paper note with its picture. The big button stays the big button.
 function note(x,y,w,h,m){const g=ui.g,R=rtl(),dn=ui.isDown('mission'),s=dn?.97:ui.isHot('mission')&&!ctx.touch?1.015:1;g.save();g.translate(x+w/2,y+h/2);g.scale(s,s);g.translate(-w/2,-h/2);K.paper(0,0,w,h,{r:14*ui.u,seed:'note'});const pw=h*(ui.H<420?.92:1.12),px=R?w-pw:0;g.save();ui.path(0,0,w,h,14*ui.u);g.clip();draw(g,m.pic,px+pw/2,h/2,Math.min(pw,h),{w:pw,h,d:K.density});g.restore();const tx=R?10*ui.u:pw+10*ui.u,tw=w-pw-18*ui.u,z=Math.max(14,Math.min(19*ui.u,h*.34));
  const z2=Math.max(12,z*.76),two=K.measure(t(m.title),z2,500,FONT.text)*12/z2<=tw;   // no room for its name on a very small screen: the picture says it
  ui.text(t('st.back'),R?tx+tw:tx,h*(two?.34:.52),{size:z,weight:700,color:INK,max:tw});if(two)ui.text(t(m.title),R?tx+tw:tx,h*.7,{size:z2,weight:500,fam:FONT.text,color:INK2,max:tw});g.restore();return ui.zone('mission',x,y,w,h,t('st.back')+', '+t(m.title),{r:14*ui.u});}
 // how to play, in one or two spoken sentences: on the page of the two ages about the whole game, later about the games of this age. Without sound they stand on the screen
 const HOW=()=>!age?'st.how':age==='little'?'st.how1':ctx.touch?'st.how2':'st.how3',mute=()=>ctx.save.data.sound===false||ctx.save.data.voice===false;
 function how(){const n=++talk,k=say=HOW(),end=()=>{if(n===talk)say=null;};spoke=true;if(mute()){setTimeout(end,7000);return;}Promise.resolve(ctx.audio.voice?.(k)).then(end,end);}
 const hush=()=>{talk++;say=null;ctx.audio.stopVoice?.();};
 const go=(n,p)=>{if(going)return;going=true;ctx.audio.unlock?.();ctx.audio.play?.('chime');ctx.go(n,p);};
 return{
  // doors: the exit of the sleeping screens leads to the choice of the age group, also for a child who is known here
  enter({doors=false}={}){ctx.preview=false; // a tour ends here
   const d=ctx.save.data;age=doors?null:d.age;asleep=!doors&&done(d);bed=due(d);T=0;going=false;const wild=age==='wild';S.enter({biome:wild&&!bed?'canopy':'nest',style:wild?'wild':'little',mood:asleep||bed?EVENING:wild?'golden':'morning'});ctx.audio.music?.(asleep||bed?'sleep':'title',2); // no bright morning at bedtime
   rests=left(d);spoke=false;phone.bed(ctx);if(ctx.breaking&&phone.app&&phone.info()?.blocked===false)ctx.breaking=false;if(phone.app&&age){phone.age(age);phone.lang(ctx.i18n.getLang());}
   // ages 4 to 7 hear what to press, as soon as the phone lets a page speak: at the first touch that is not already the button
   const tell=()=>{if(spoke||going||bed||mute()||age==='wild')return;if(!age){how();return;}spoke=true;ctx.audio.voice?.(asleep?'again':rests>0?'st.rest':'st.play');};say=null;ctx.audio.preload?.(age==='little'&&!asleep?['st.play','st.rest','st.how1']:[HOW()]);off=ctx.input.on(ty=>{if(ty==='down')setTimeout(tell,350);});if(ctx.audio.ready)setTimeout(tell,900);if(asleep){S.ziki.pose('sleep');S.turn(-.3,true);}
   wish=age&&!asleep&&!rests&&!bed&&!ctx.breaking?morning(d).wants[0]||'heart':null; // what Ziki thinks of: the door to the care place
   dots=[];for(let i=0;i<26;i++)dots.push([Math.random(),Math.random(),Math.random()]);hue=0;hueT=0;W=0;},
  exit(){off?.();off=null;talk++;say=null;ctx.audio.stopVoice?.();S.exit();},
  visible(on){if(on&&asleep&&!done(ctx.save.data))go('start');}, // left open until the next day
  update(dt){T+=dt;rests=left(ctx.save.data);{const b=due(ctx.save.data);if(b!==bed&&!going&&T>.5){going=true;ctx.go('start',{doors:!age});}}if(ui.W!==W||ui.H!==H||rtl()!==side){const f=W===0;W=ui.W;H=ui.H;side=rtl();const port=H>=W;
    S.shot(age?(port?{x:.1,y:.72,w:3,h:2.3,ry:.52,rx:.5,rw:.96,rh:.42,pitch:4,yaw:4}:{x:.1,y:.75,w:3.2,h:2.2,rx:.5,ry:.54,rw:.6,rh:.46,pitch:4,yaw:4}):(port?{x:.05,y:.68,w:2.9,h:1.9,rx:.5,ry:.355,rw:.92,rh:.27,pitch:3,yaw:4}:{x:0,y:.7,w:2.9,h:2,rx:side?.77:.23,ry:.6,rw:.4,rh:.52,pitch:4,yaw:4}),f?0:.8);}
   // the colour wanders through Ziki, as it will all through the game
   hueT+=dt;if(!age&&hueT>4){hueT=0;hue=(hue+1)%6;S.ziki?.setSkin(COLOURS[HUES[hue]],1.6);}else if(age&&hueT>5){hueT=0;hue=(hue+1)%6;}
   S.update(dt);},
  drawUI(ui){ui.nav('start',age?'play':'wild',!ctx.touch);const g=ui.g,u=ui.u,s=K.safe(),port=ui.portrait,d=ctx.save.data,bar=Math.max(40,42*u);
   K.scrim(0,ui.H*(port?.36:.42),.46,0);K.scrim(ui.H,ui.H*(port?.5:.55),.66,0);
   // top bar
   const lw=lang(s.l,s.t,bar);const snd=d.sound!==false;if(K.round('sound',ui.mx(s.r-bar/2),s.t+bar/2,bar/2,snd?'sound':'mute',{label:t(snd?'st.sound.on':'st.sound.off')}))K.sound(!snd);
   const gx=s.r-bar*1.5-10*u,quiet=ctx.save.ok===false;if(K.round('grown',ui.mx(gx),s.t+bar/2,bar/2,'grown',{label:t(quiet?'st.grownnote':'st.grown')}))go('grown',{from:'start'});
   if(quiet){const x=ui.mx(gx-bar*.4);g.beginPath();g.arc(x,s.t+bar*.14,bar*.17,0,7);g.fillStyle=AMBER;g.fill();g.lineWidth=2;g.strokeStyle=DEEP;g.stroke();}
   // how to play, to hear: again and again if they like. Not at bedtime and not while Ziki sleeps
   if(!bed&&!asleep&&!(rests>0)){const hx=ui.mx(gx-bar-10*u);if(!say&&!ctx.reduced&&!age){const q=(T*.5)%1;g.save();g.globalAlpha=.55*(1-q);g.beginPath();g.arc(hx,s.t+bar/2,bar*(.5+q*.28),0,7);g.lineWidth=2.5*u;g.strokeStyle=AMBER;g.stroke();g.restore();}
    if(K.round('how',hx,s.t+bar/2,bar/2,null,{tone:'amber',text:'?',big:true,label:t('st.howto'),on:!!say}))say?hush():how();}
   // two notebooks, once a grown-up has asked for them
   let row=0;if(ctx.save.two&&!near(d)){ // at bedtime only a grown-up opens the other notebook, in their corner
    const ph=port?46*u:bar,pw=ph*2.5,px=port?(ui.W-pw)/2:ui.mx(s.l+lw+10*u,pw),py=port?s.t+bar+8*u:s.t;if(port)row=ph+8*u;const hit=K.whose('who.',px,py,ph);if(hit&&!going){ctx.save.choose(hit);go('start');}}
   if(!age){
    if(port){const ts=Math.min(ui.W*.34,ui.H*(row?.135:.17));title(ui.W/2,s.t+bar+row+ts*.52,ts);const hh=Math.max(44,46*u),gap=12*u,top=ui.H*.47,dw=Math.min((s.w-gap)/2,300*u),dh=Math.min(s.b-top-34*u-hh-10*u,dw*1.62),x0=ui.W/2-dw-gap/2,y0=s.b-dh-hh-12*u;
     K.shadowText(t('st.who'),ui.W/2,y0-22*u,{size:25*u,align:'center'});const hw=dw*2+gap;hint(ui.W/2-hw/2,s.b-hh,hw,hh);
     if(door('little',rtl()?x0+dw+gap:x0,y0,dw,dh,t('st.little'),t('st.little2'),.35))choose('little');if(door('wild',rtl()?x0:x0+dw+gap,y0,dw,dh,t('st.wild'),t('st.wild2'),.47))choose('wild');}
    else{const dh=Math.min(s.b-(s.t+bar+42*u),560*u),dw=Math.min(dh*.86,(ui.W*.56-24*u)/2),gap=16*u,x0=s.r-dw*2-gap,y0=s.b-dh;const lx=ui.mx(ui.W*.23),ts=Math.min(ui.W*.13,ui.H*.27);title(lx,s.t+bar+ts*.6,ts);const hh=Math.max(42,46*u),hw=Math.min(x0-s.l-20*u,400*u);hint(ui.mx(s.l+(x0-20*u-s.l-hw)/2,hw),s.b-hh,hw,hh);
     K.shadowText(t('st.who'),ui.mx(x0+dw+gap/2),y0-23*u,{size:25*u,align:'center'});if(door('little',ui.mx(x0,dw),y0,dw,dh,t('st.little'),t('st.little2'),.35))choose('little');if(door('wild',ui.mx(x0+dw+gap,dw),y0,dw,dh,t('st.wild'),t('st.wild2'),.47))choose('wild');}
   }else{const wild=age==='wild',ts=port?Math.min(ui.W*.37,ui.H*(row?.165:.2)):Math.min(ui.W*.17,ui.H*.34),ty=port?s.t+bar+row+ts*.62:s.t+ts*.56;title(ui.W/2,ty,ts);low=ty+ts*(rtl()?.6:.52)+44*u;if(port||ui.H>520||asleep)K.block(bed?t('bed.now'):rests>0?t('r.rests',{n:mins(rests)}):t(asleep?'st.asleep':sub),ui.W/2-Math.min(s.w*.86,420*u)/2,ty+ts*(rtl()?.6:.52),Math.min(s.w*.86,420*u),50*u,{size:16.5*u,align:'center',glow:true});
    const act=wild&&!rests&&!bed&&d.field.active&&mission(d.field.active.id),bh=(port?(act?70:82):70)*u,k=slide(T-.3,.6),r=(port?27:25)*u,cap=true,base=port?s.b-r*2-48*u:s.b-(ui.H>420?18*u:10),wide=act&&!port,bw=Math.min(wide?(s.w-r*9.6-14*u)/2:s.w*.76,330*u),by=base-bh,all=wide?bw*2+14*u:bw;
    g.save();g.globalAlpha=k;g.translate(0,(1-k)*30);const px=wide?ui.mx(ui.W/2-all/2,bw):ui.W/2-bw/2,mh=wide?bh:64*u;
    // the visit of today is over: nothing here asks for another one
    if(asleep&&!bed){const h=Math.max(40,42*u),z=16*u,l=t('st.peek'),w=Math.min(s.w,K.measure(l,z,700)+h*2.1);if(K.pill('play',ui.W/2-w/2,by+bh-h,w,h,l,{tone:'glass',icon:'eye',size:z}))go(age,{from:'start'});}
    else if(bed){if(K.pill('play',px,by,bw,bh,t(finished(d)?'bed.night':'bed.go'),{icon:'moon',size:22*u,tone:'glass'}))go('dusk',{from:'start'});}
    else if(K.pill('play',px,by,bw,bh,rests>0?t('r.look'):t('st.play'),{icon:rests>0?'moon':'play',size:(rests>0?21:27)*u,tone:rests>0?'glass':'amber'}))go((rests>0||ctx.breaking)&&wild?'field':wild?'dash':!ctx.breaking&&gamesOpen(d)?'play':age,{from:'start'});
    if(act&&note(wide?ui.mx(ui.W/2+all/2-bw,bw):px,wide?by:by-mh-12*u,bw,mh,act))go('field',{from:'start'});
    // the wrong age was tapped: back to the doors, no grown-up needed, as long as nothing is lost by it
    if(!rests&&!bed&&(untouched(d)||ctx.time-(ctx.picked??-99)<60)){const ph=Math.max(32,34*u),pz=15*u,pw=Math.min(s.w,K.measure(t('st.undo'),pz,700)+ph*2.1),y0=(act&&!wide?by-64*u-12*u:by)-ph-12*u;if(K.pill('undo',port?ui.W/2-pw/2:ui.mx(s.l,pw),port?y0:s.t+bar+10*u,pw,ph,t('st.undo'),{tone:'glass',icon:'swap',size:pz})&&!going){d.was=d.age;d.age=null;if(untouched(d)&&!d.bed?.on)d.bedAge=null;ctx.picked=-99;ctx.save.write();go('start');}}
    const small=[['dusk','moon',t('st.dusk')]];if(bed)small.length=0;if(wild&&!rests&&!bed)small.unshift(...(act&&!port?[]:[['missions','move',t('st.missions')]]),['journal','journal',t('st.journal')]);
    small.forEach(([id,ic,l],i)=>{let x,y;if(port){x=ui.W/2+(i-(small.length-1)/2)*r*(small.length>2?4.4:4.9);y=s.b-r-(cap?20*u:0);}else{const off=all/2+r*2.1;x=ui.W/2+(id==='dusk'?off:id==='journal'?-off:-off-r*4.2);y=by+bh/2-(cap?6*u:0);}if(K.round(id,ui.mx(x),y,r,ic,{label:l,caption:cap?l:''}))id!=='dusk'?go('field',{view:id==='journal'?id:'choose'}):go('dusk',{from:'start'});});g.restore();
   }
   if(wish&&S.ziki){snap(ctx,wish);head||=new ctx.THREE.Vector3();const p=S.screen(head.set(.62,age==='wild'?1:1.12,0),{x:0,y:0}),r=(port?45:41)*u,k=slide(T-.6,.5),x=Math.min(s.r-r,p.x+r*(port?1.7:2.5)),T0=T-2.6,hop=ctx.reduced||T0<0||T0>1.7?0:Math.abs(Math.sin(T0*Math.PI/.85)),/* never over the sentence under the name */y=Math.max(p.y-r*(port?1.1:.6),port?low+r+4*u:0)-hop*r*.22;g.save();g.globalAlpha=k;thought(g,wish,x,y,r*k*(1+.14*hop),p.x,p.y,{down:ui.isDown('care'),time:T,reduced:ctx.reduced});g.restore();if(ui.zone('care',x-r,y-r,r*2,r*2,t('ca.name'),{r}))go('care');}
   if(asleep&&S.ziki){head||=new ctx.THREE.Vector3();const p=S.screen(head.set(.45,.55,0),{x:0,y:0}),z=Math.min(ui.W,ui.H)*.07;zeds(g,p.x,p.y-z,z,T,clamp(T-.6));}
   if(!ctx.reduced&&dots)for(const p of dots){const x=((p[0]+T*.008*(.4+p[2]))%1)*ui.W,y=ui.H*(.2+((p[1]-T*.01*(.5+p[2]))%1+1)%1*.75),r=(1+p[2]*2.2)*u;g.globalAlpha=.25+.35*Math.sin(T*1.4+p[0]*20)**2;g.fillStyle='#ffeab0';g.beginPath();g.arc(x,y,r,0,7);g.fill();}g.globalAlpha=1;
   if(say&&mute()){const w=Math.min(s.w,440*u),h=104*u,y=s.t+bar+12*u,x=(ui.W-w)/2;K.glass(x,y,w,h,{r:24*u,a:.94});K.block(t('say.'+say),x+16*u,y+8*u,w-32*u,h-16*u,{size:18*u,min:13,align:'center',valign:'middle',color:CREAM});}
   const line=t(bed?'bed.now':asleep?'st.asleep':sub);ui.read(line);if(!age){ui.read(t('st.hint1')+', '+t('st.hint2'));}ui.say(t('st.name')+'. '+line+(age?'':' '+t('st.who')));
  }};
 // while the phone rests, both doors lead to the sleeping Ziki: another age is no way round the rest
 function choose(a){if(going)return;const d=ctx.save.data;if(due(d)){go('dusk',{from:'start'});return;}if(left(d)>0){go(d.age==='little'?'little':'field',{from:'start'});return;}picked(d,a);carry(d,a);d.age=a;ctx.picked=ctx.time;if(!d.lang)d.lang=ctx.i18n.getLang();ctx.save.write();phone.age(a);phone.bed(ctx);go(a==='wild'?ctx.breaking?'field':'dash':!ctx.breaking&&gamesOpen(d)?'play':a,{from:'start',first:true});}
};
