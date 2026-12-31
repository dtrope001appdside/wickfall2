// The way to bed: a room of quiet light (night/room.js). The child chooses what to touch first, sets the pace, and nothing can be done wrong.
// Then the phone is put down and the voice alone goes on: stretch and let go, stroke something soft, listen, breathe. The lamps go to sleep one by one, and the screen is dark.
//  {bed:true}  in the evening, from the hour a grown-up has set (core/bed.js): the whole way, and every door leads here until the morning
//  otherwise   a short one for whoever likes it: one light, three breaths, sleep
import * as THREE from 'three';
import {createKit,CREAM,al,mix,slide} from '../field/kit.js';
import {actor} from '../field/stage.js';
import {createRoom,COLOURS5,TUBE} from './room.js';
import {noises} from './sound.js';
import {COLOURS} from '../core/colours.js';
import {clamp,smooth,lerp,damp} from '../core/util.js';
import {zeds} from '../little/draw.js';
import {finish,awake,phone} from '../core/rest.js';
import {PIECES} from '../audio/score.js';
import {night,due,bedOf,evening,clock} from '../core/bed.js';
const VISIT=[42,60,75],KINDS=['bub','thr','sky'],TAU=Math.PI*2;
// a longer evening grows in the dark: the pauses of the body and the number of breaths
const SLOW=[1,1.5,2.1],HOLD=['tall','fist','curl'];
// the body, with the phone lying beside the child and the screen dark: [line, seconds of quiet after it]. Each age has its own words, and its own pace of breathing
const BODY={little:[['down',7],['tall',5],['let',6],['fist',4.5],['let',6],['soft',9],['smell',8],['ears',15]],wild:[['down',7],['tall',5],['let',6],['fist',4.5],['let',6],['curl',4.5],['let',7],['face',10],['soft',12],['mind',14],['ears',15]]},
 // every other evening another way to grow heavy
 NEXT={little:[['down',7],['tall',5],['let',6],['snow',9],['float',10],['soft',9],['smell',8],['ears',13]],wild:[['down',7],['tall',5],['let',6],['heavy',10],['arms',9],['place',12],['there',10],['under',12],['mind',13],['ears',13]]},
 PACE={little:[3,4,[5,9,12]],wild:[4,6,[5,10,18]]},CAP=['down','tall','let','fist','curl','face','mind','heavy','arms','place','there','under','snow','float','soft','smell','ears','breathe','own','in','out','lamps'];
export default ctx=>{
 const{ui,t}=ctx,K=createKit(ctx),{gfx}=ctx,cam=gfx.camera,v=new THREE.Vector3(),w=new THREE.Vector3(),ray=new THREE.Vector3(),uv={x:0,y:0},mid={x:0,y:0};
 let room=null,z=null,st='wait',T=0,A=0,bed=false,young=false,rec=null,kind=null,first=null,spent=0,hue=0,going=false,off=null,said='',words='',wordT=0,talk=false,tok=0,b=0,step=0,sub=0,told=-1,lampN=0,dark=0,peek=0,peekAt=-99,idle=0,finger=null,last=null,pour=0,purr=0,thrAt=0,skyAt=0,W=0,H=0,yaw=-.5,yawTo=-.5,tense=0,tenseTo=0,wave=0,check=0,want='',visits=0,quiet=false,see=false,shot='all',key={x:.5,y:.5,on:false},ghost=0,moonAt=0,ready=false,later=null,body=BODY.little,IN=3,OUT=4,N=5,shade=0,kept=0,shotWas='',morning=false,lie=0,fin=0,slow=1,shown=-99;
 const move={vx:0,vy:0,ground:true,swing:null,aim:null},pos=new THREE.Vector3(0,1.7,7.2),aim=new THREE.Vector3(0,1.7,0),posTo=pos.clone(),aimTo=aim.clone();
 const play=(n,o)=>ctx.audio.play?.('n.'+n,o),id=k=>(young?'bed.':'late.')+k;
 // one short line, spoken; the same words stand on the screen for as long as it lasts
 const say=(k,wait=0)=>{said=k;const n=++tok;later={k,n,at:A+wait};talk=true;if(!wait)speak();};
 const speak=()=>{const{k,n}=later;later=null;const key=k==='end'?'dusk.end':id(k);words=t('say.'+key);wordT=0;Promise.resolve(ctx.audio.voice?.(key)).catch(()=>{}).then(()=>{if(n===tok)talk=false;});};
 const to=s=>{st=s;T=0;told=-1;},len=()=>VISIT[bed?bedOf(ctx.save.data).len:0]||85;
 const keep=o=>{if(!rec||ctx.preview)return;Object.assign(rec,{spent:Math.round(spent)},o);ctx.save.keepNight();};
 const leave=p=>{if(going)return;going=true;ctx.audio.stopVoice?.();awake(false);if(!bed&&want==='field')finish(ctx);ctx.go('start',p);};
 // ---- where the eye stands. Every move takes seconds, never a cut
 function frame(now){if(!now&&shotWas===shot)return;shotWas=shot;const a=ui.W/ui.H,k=room.wide,P=a<1;const S={
   all:[[0,1.7,P?7.3:ui.H<420?4.55:5.1],[0,P?2.02:ui.H<420?1.55:1.78,0]],
   bub:[[lerp(-.10,-.4,k),1.55,P?5.7:4.5],[lerp(-.30,-.7,k),P?1.72:1.66,-.3]],
   thr:[[lerp(.12,.4,k),1.65,P?6.0:4.6],[lerp(.38,.85,k),P?1.95:1.85,-.4]],
   sky:[[lerp(.0,-.2,k),1.3,P?6.3:4.6],[lerp(.0,-.2,k),P?2.46:ui.H<420?2.05:2.3,-2]],
   low:[[0,1.2,P?4.6:4.6],[0,P?1.54:1.12,0]]}[shot];posTo.set(...S[0]);aimTo.set(...S[1]);if(now){pos.copy(posTo);aim.copy(aimTo);}}
 const screen=(p,out)=>{w.copy(p).project(cam);out.x=(w.x+1)/2*ui.W;out.y=(1-w.y)/2*ui.H;return out;};
 const rayAt=(x,y)=>ray.set(x/ui.W*2-1,1-y/ui.H*2,.5).unproject(cam).sub(cam.position).normalize();
 const on=(x,y,depth,out)=>{rayAt(x,y);return out.copy(cam.position).addScaledVector(ray,(depth-cam.position.z)/(ray.z||-1e-4));};
 const where=k=>k==='bub'?v.set(room.L.uTP.value.x,1.75,room.L.uTP.value.z):k==='thr'?v.set(room.L.uQP.value.x,2.2,room.L.uQP.value.z):v.set(lerp(.12,.45,room.wide),room.L.uHY.value+.05-.3*room.wide,-4);
 // ---- the hand
 // without a voice the words have to be seen, so the screen only dims
 const mute=()=>!ctx.audio.ready||!!bedOf(ctx.save.data).words||ctx.save.data.voice===false||ctx.save.data.sound===false;
 const touching=()=>!!finger||key.on;
 function down(p){idle=0;finger={x:p.x,y:p.y,id:p.id};last={x:p.x,y:p.y};
  if(st==='wait'&&T>.3){hello();return;}
  if(st==='night'){look();return;}
  if(st==='hello'&&T>1){choose();return;}
  if(st==='visit')begin(p.x,p.y);else{peekAt=A;if(st!=='pick')aimInk(p.x,p.y,.25,.09);}}
 function begin(x,y){if(kind==='bub'){on(x,y,room.L.uTP.value.z,v);room.hold(v.y,1);play('bub',{at:v});}else if(kind==='sky')skyAt=0;else thread(x,x,y,0);}
 function up(p){if(p&&finger&&p.id!==undefined&&finger.id!==p.id)return;if(st==='visit'&&kind==='bub'){on(finger?.x??ui.W/2,finger?.y??ui.H/2,room.L.uTP.value.z,v);if(room.big.on&&!room.big.free)play('up',{at:room.L.uTP.value});room.hold(v.y,0);room.puff(v.y,3);}finger=null;last=null;}
 function aimInk(x,y,k,r){if(room.aim(cam.position,rayAt(x,y),uv))room.paint(uv,k,r);}
 function thread(x0,x1,y,speed){const zz=room.L.uQP.value.z+.2;on(x0,y,zz,v);const a=v.x;on(x1,y,zz,v);const hit=room.stroke(a,v.x,v.y,speed);if(hit.length&&A-thrAt>.13){thrAt=A;const i=hit[hit.length>>1];play('thread',{i:Math.round(i/room.NS*7),gain:.55+Math.min(.4,Math.abs(speed)*.1),at:v});}}
 function moved(p){if(!finger||finger.id!==p.id)return;finger.x=p.x;finger.y=p.y;idle=0;}
 // ---- the steps
 function hello(){ctx.audio.unlock?.();awake(true);gfx.rest?.(false);if(rec?.part>0){resume();return;}to('hello');shot='all';say('hello');}
 function resume(){shot='low';if(rec.part===1){to('body');step=clamp(rec.step|0,0,body.length-1);sub=0;say(body[step][0]);}else breathe();}
 // which light, and for how long, is the child's own choice. Only the time with all of them together is given
 function choose(){if(spent>=budget()||!bed&&visits>=1){calm();return;}const l=rest();if(!l.length){visit(KINDS[visits%3]);return;}to('pick');shot='all';say(visits?'pick2':'pick');}
 const budget=()=>bed?len()*3:len(),rest=()=>KINDS.filter(k=>!seen.includes(k));let seen=[];
 // from eight on the second half is a choice as well: the body, or a place that is loved
 const way=k=>{if(rec)rec.way=k;body=(k==='place'?NEXT:BODY).wild;keep({});down0();},down0=()=>{keep({part:1});to('body');shot='low';step=0;sub=0;say(body[0][0]);};
 function visit(k){if(kind)endVisit();kind=k;to('visit');shot=k;idle=0;ghost=0;play('pick',{at:where(k),gain:.6});say(k,1.3);yawTo=k==='bub'?-2.6:k==='thr'?-.55:-.6;}
 function endVisit(){if(finger||key.on)up();key.on=false;room.hold(1,0);if(!seen.includes(kind))seen.push(kind);visits++;keep({seen:seen.slice()});kind=null;yawTo=-.5;z.look(null);}
 function calm(){z.look(null);if(!bed)breathe();else if(young)down0();else{to('way');shot='low';yawTo=-.4;say('way');}}
 function breathe(){keep({part:2});to('settle');shot='low';tenseTo=0;z.pose('lie');yawTo=-.6;told=0;say('breathe');}
 function sleep(){to('sleep');lampN=0;z.pose('sleep');yawTo=-.7;say('lamps');}
 function toNight(fresh){if(fresh){keep({done:true,part:3});if(rec&&!ctx.preview)phone.bed(ctx);}to('night');ctx.audio.music?.(null,20);wave=2;dark=1;peek=0;peekAt=-99;if(!fresh){z.pose('sleep');yaw=yawTo=-.7;shot='low';frame(true);room.lamps.forEach(l=>l.on=l.to=0);}if(bed&&ctx.breaking){ctx.breaking=false;phone.free();}}
 // a touch in the night: Ziki is asleep too
 function look(){if(morning){leave();return;}if(A-peekAt<5)return;peekAt=A;peek=1;if(A-(look.at??-99)>50||ctx.time-(look.at||-99)>50){look.at=ctx.time;if(bed)say('asleep');}}
 const breaths=()=>bed?N:3,breath=()=>{const c=T%(IN+OUT);return c<IN?smooth(c/IN):1-smooth((c-IN)/OUT);};
 // 0..1: how far the evening has come. The moon in the window goes by it, and the light gets warmer and lower
 const long=()=>body.reduce((a,b)=>a+3+b[1]*(HOLD.includes(b[0])?1:slow),0);
 const total=()=>budget()+(bed?long():0)+breaths()*(IN+OUT)+20;
 const gone=()=>clamp(st==='night'?1:st==='body'?(budget()+step/body.length*long())/total():st==='settle'||st==='breathe'||st==='sleep'?1-((st==='sleep'?0:breaths()*(IN+OUT)-(st==='breathe'?T:0))+(st==='sleep'?Math.max(0,20-T):20))/total():spent/total());
 return{
  enter(p={}){const d=ctx.save.data;see=!!p.see;bed=see||!!p.bed&&due(d);young=d.age!=='wild';rec=bed&&!see?night(d):null;const odd=rec?.key?Math.round(Date.parse(rec.key)/864e5)%2:new Date().getDate()%2;body=(rec?.way?rec.way==='body':odd)?BODY[young?'little':'wild']:NEXT[young?'little':'wild'];{const l=clamp(bedOf(d).len|0,0,2),q=PACE[young?'little':'wild'];IN=q[0];OUT=q[1];N=q[2][l];slow=SLOW[l];}shade=kept=lie=fin=0;later=null;morning=false;shotWas='';peekAt=-99;want=p.from||'';T=A=0;b=dark=peek=0;going=false;visits=0;spent=0;step=sub=0;tense=tenseTo=0;finger=last=null;key.on=false;W=0;moonAt=0;words='';said='';check=0;look.at=-99;
   if(!ready){ready=true;ctx.audio.extend?.(noises);}
   gfx.setMood('dream',0);gfx.setGrey(0,0);gfx.sky.visible=false;room||(room=createRoom(ctx));gfx.scene.add(room.group);hue=clamp(rec?.hue??new Date().getDate()%2,0,4);room.hue(hue,true);room.layout(ui.W/ui.H);room.reset();room.onTop=()=>{play('top',{at:room.L.uTP.value});};
   z=actor(ctx,young?'little':'wild');gfx.scene.add(z.root);z.root.position.set(.02,.365,.1);z.root.scale.setScalar(.8);z.pose('rest');z.look(null);z.tongue(null);z.setBands([null,null,null,null,null]);z.setSkin(skin(),0);yaw=yawTo=-.5;gfx.setFocus(new THREE.Vector3(0,.7,0));
   seen=rec?KINDS.filter(k=>rec.seen.includes(k)):[];visits=seen.length;spent=Math.min(rec?.spent||0,budget());moonAt=gone();shot='all';frame(true);
   ctx.audio.preload?.(['hello','pick','pick2','bub','thr','sky',...(young?body:[['way'],...BODY.wild,...NEXT.wild]).map(b=>b[0]),'breathe','own','in','out','lamps','night'].map(id).concat(bed?[]:['dusk.end']));
   off=ctx.input.on((ty,e)=>{if(going)return;if(ty==='down')down(e);else if(ty==='move')moved(e);else if(ty==='up')up(e);
    else if(ty==='key'){const c=e.code;if(/^(Tab|Shift|Control|Alt|Meta|OS|Caps)/.test(c))return;if(st==='wait'){hello();return;}if(st==='night'){look();return;}if(st==='hello'&&T>1){choose();return;}if(/^Arrow/.test(c)){idle=0;const q=.09;if(c==='ArrowLeft')key.x=clamp(key.x-q,.05,.95);if(c==='ArrowRight')key.x=clamp(key.x+q,.05,.95);if(c==='ArrowUp')key.y=clamp(key.y-q,.1,.9);if(c==='ArrowDown')key.y=clamp(key.y+q,.1,.9);if(key.on&&finger){finger.x=key.x*ui.W;finger.y=key.y*ui.H;}if(st==='visit'){last=finger||last||{x:ui.W/2,y:ui.H/2};last={x:last.x,y:last.y};finger={x:key.x*ui.W,y:key.y*ui.H,id:'key'};key.on=true;}else if(st!=='visit')peekAt=A;}
     else if(c==='Space'&&st==='visit'){finger={x:key.x*ui.W,y:key.y*ui.H,id:'key'};last={...finger};key.on=true;begin(finger.x,finger.y);}}
    else if(ty==='keyup'&&key.on){key.on=false;up({id:'key'});}});
   if(rec?.done){toNight(false);return;}
   ctx.audio.music?.('dream',5);quiet=!ctx.audio.ready||!!p.quiet;to('wait');if(!quiet)T=-1;awake(true);},
  exit(){off?.();off=null;tok++;ctx.audio.stopVoice?.();awake(false);gfx.rest?.(false);gfx.sky.visible=true;gfx.scene.remove(room.group);z.look(null);z.root.rotation.set(0,0,0);z.root.scale.setScalar(1);z.root.position.set(0,0,0);gfx.scene.remove(z.root);},
  visible(v){if(v){check=9;shown=A;return;}if(!v){keep({});finger=null;key.on=false;room?.hold(1,0);}},
  update(dt){T+=dt;A+=dt;wordT+=dt;idle+=dt;if(going)return;PIECES.dream.still=st==='body'||st==='settle'||st==='breathe'||st==='sleep'||st==='night';PIECES.dream.hush=st==='breathe'||st==='body'&&body[step]?.[0]==='ears'; // no bells over the breathing
   if(later&&A>=later.at)speak();if(talk&&!later&&wordT>11)talk=false; // a call or an alarm cut the voice off
   if(ui.W!==W||ui.H!==H){const f=W===0;W=ui.W;H=ui.H;room.layout(W/H);shotWas='';frame(f||st==='night');}
   // the morning, or a grown-up who changed the hour
   if(rec&&(check+=dt)>2){check=0;const d=ctx.save.data;if(!due(d)){if(st==='night'){morning=true;if(A-shown<3){leave();return;}}else{leave();return;}}else if(rec.key!==evening(d)){going=true;ctx.go('dusk',{quiet:true});return;}}
   const g=gone();moonAt=damp(moonAt,g,.5,dt);let dim=lerp(1.02,.72,g),warm=g*.75,calm=0;
   if(st==='wait'){if(!quiet&&T>=0)hello();else{dim=.62*(1-smooth((T-60)/60));if(T>125){awake(false);gfx.rest?.(true);return;}}} // nobody there: the screen may lock
   else if(st==='hello'){if(!bed?T>2.2&&!talk||T>9:T>13)choose();} // time to fetch something soft; a touch goes on at once
   else if(st==='pick'){spent+=dt;if(T>25)visit(rest()[0]);} // whoever does not choose is led on
   else if(st==='visit'){spent+=dt;hands(dt);if((kept+=dt)>15){kept=0;keep({});}if(spent>=budget()&&!touching()||spent>budget()+10||T>len()&&idle>8&&!touching()&&rest().length>1){endVisit();choose();}}
   else if(st==='way'){calm=.4;dim=.58;warm=.8;if(T>16)way(body===BODY.wild?'body':'place');}
   else if(st==='body'){calm=.6;dim=.5;warm=.8;const[id,hold]=body[step];if(!talk)sub+=dt;const tight=step>=2&&!HOLD.includes(id)?'lie':id==='tall'?'tall':id==='fist'||id==='curl'?'squeeze':'calm';if(z.state!==tight)z.pose(tight);tenseTo=tight==='squeeze'?1:0;yawTo=tight==='tall'?-.9:-.45;b=damp(b,id==='let'?.55*(1-smooth(sub/5)):tight==='calm'?.05:.22,1.1,dt);
    if(sub>=hold*(HOLD.includes(id)?1:slow)){step++;sub=0;if(step>=body.length)breathe();else{keep({step});say(body[step][0]);}}}
   else if(st==='settle'){calm=.6;dim=.52;warm=.85;b=damp(b,.08+.08*Math.sin(A),2,dt);if(!talk&&told===0&&T>1){told=1;sub=T;}if(told===1&&T>sub+1.2){told=2;say('own');}else if(told===2&&!talk||T>16)to('breathe');}
   else if(st==='breathe'){calm=.6;dim=.52;warm=.85;b=breath();const c=T%(IN+OUT),n=Math.floor(T/(IN+OUT)),k=n*2+(c<IN?0:1);if(n>=breaths())sleep();else if(k!==told){told=k;play(k%2?'out':'in',{s:k%2?OUT:IN});if(n<3)say(k%2?'out':'in');else if(mute()){said=k%2?'out':'in';words=t('say.'+id(said));wordT=0;}else words='';}}
   else if(st==='sleep'){calm=.8;b=damp(b,0,1.2,dt);const k=Math.floor((T-2)/1.5);while(lampN<=k&&lampN<7){const l=room.lamps[[4,0,6,3,1,5,2][lampN]];l.to=0;play('lamp',{i:6-lampN,gain:.8-.07*lampN,at:l.at});lampN++;}dim=lerp(.5,.14,smooth((T-1)/12));warm=.95;dark=smooth((T-9)/7);if(T>11&&told!==99){told=99;say(bed?'night':'end');}if(T>17&&!talk||T>24)toNight(true);}
   else{ // the night: nothing to look at, the sea far away for three minutes, then nothing at all
    calm=1;warm=1;const seen=peek>0&&A-peekAt<7;peek=damp(peek,seen?1:0,1.4,dt);if(peek<.01)peek=0;dim=.16;dark=1-.72*smooth(clamp(peek*1.2-.1))*(seen||peek>.02?1:0);gfx.rest?.(!(peek>.01||T<.2));if((wave-=dt)<0&&T<190){wave=8.5+Math.random()*3;if(!morning)play('wave',{gain:.9*(1-T/210)});}if(T>200)awake(false);if(!bed&&ctx.breaking&&T>70)leave();if(peek<.01&&T>.5)return;}
   if(st!=='night'){const on=A-peekAt<5,to=st==='body'?(T<6?0:on?.25:mute()?.55:step<4?.72:.95):st==='settle'||st==='breathe'?(on?.2:mute()?.6:.92):st==='sleep'?Math.max(T<9?.62:0,dark):0;shade=damp(shade,to,on?2.2:.5,dt);gfx.rest?.(shade>.9&&!on&&st!=='sleep');} // nothing to draw under the dark
   // Ziki: sides that fill and empty, a look at the hand
   if(st==='visit'&&finger){on(finger.x,finger.y,1.2,v);v.y=Math.min(v.y,1.5);z.look(v);}else if(st==='visit'||st==='pick'||st==='hello'){if(kind&&idle<30){where(kind);v.z=1.1;v.x*=1.2;v.y=Math.min(v.y,1.5);z.look(v);}else z.look(null);}
   yaw=damp(yaw,yawTo,.9,dt);tense=damp(tense,tenseTo,2.4,dt);const s=lerp(.8,1,room.wide),q=ctx.reduced?0:Math.sin(A*31)*.004*tense;z.root.rotation.y=yaw;z.root.position.x=.02+q;lie=damp(lie,z.state==='lie'||st==='settle'||st==='breathe'?1:0,1.2,dt);z.root.scale.set(s*(1+b*.015-tense*.04),s*(1+b*(.05+.09*lie)-tense*.05),s*(1+b*(.13+.12*lie)-tense*.05));z.update(dt*(st==='night'||st==='sleep'?.8:1),move);
   // the lamps of the room fall on Ziki too
   {const L=gfx.lights,c=room.L.uTC.value,q=room.L.uQC.value,k=room.L.uDim.value*(st==='night'?.8:1),l=.45+.55*room.L.uLC.value.r;L.key.color.setRGB(lerp(1,c.r,.45),lerp(.76,c.g,.45),lerp(.56,c.b,.45));L.key.intensity=2.1*k*l+.4*b;L.rim.color.copy(q);L.rim.intensity=3.8*k;L.hemi.color.setRGB(.55,.46,.78);L.hemi.groundColor.setRGB(.5,.28,.24);L.hemi.intensity=1.5*k;}
   posTo&&frame(false);const e=1-Math.exp(-dt*.75);pos.lerp(posTo,e);aim.lerp(aimTo,e);const m=ctx.reduced?0:1;cam.position.set(pos.x+Math.sin(A*.13)*.10*m,pos.y+Math.sin(A*.17+1)*.05*m,pos.z);cam.up.set(0,1,0);cam.lookAt(aim);cam.updateMatrixWorld();
   fin=damp(fin,st==='visit'&&kind==='sky'?finger?1:ghost>0?.55:0:0,1.4,dt);room.W.uFin.value.z=fin;room.update(dt,{breath:st==='visit'||st==='pick'||st==='hello'||st==='wait'?0:b,moon:moonAt,dim,warm,calm,sky:st==='visit'&&kind==='sky',drift:st==='night'||st==='sleep'?.25:st==='body'||st==='breathe'?.5:st==='visit'&&kind==='sky'?.45:1});
   screen(v.set(0,.75,0),mid);},
  drawUI(){const g=ui.g,u=ui.u,s=K.safe(),port=ui.portrait;g.save();g.globalAlpha=1;
   const cover=st==='night'?dark:shade;if(cover>.004){g.fillStyle=al('#030205',cover);g.fillRect(0,0,ui.W,ui.H);}
   // which light first?
   const orb=(id,x,y,a,name)=>{const tint=id==='pick.sky'?'#c9d8ff':id==='pick.thr'?'#ffbfd6':'#ffd79a';const p=ctx.reduced?.5:.5+.5*Math.sin(A*.9+x*.02),r=(st==='pick'?13+3*p:9+2.5*p)*u*(ui.isDown(id)?.85:1),hal=g.createRadialGradient(x,y,0,x,y,r*5);hal.addColorStop(0,al('#ffd9a0',(.62+.12*p)*a));hal.addColorStop(.16,al('#ffbe78',.34*a));hal.addColorStop(.5,al('#ff9a50',.10*a));hal.addColorStop(1,al('#ff9a50',0));g.fillStyle=hal;g.fillRect(x-r*5,y-r*5,r*10,r*10);g.beginPath();{const R=r*(st==='pick'?1.15:.8),c=g.createRadialGradient(x,y,0,x,y,R);c.addColorStop(0,al('#fff8e6',a));c.addColorStop(.45,al(tint,.9*a));c.addColorStop(1,al(tint,0));g.arc(x,y,R,0,7);g.fillStyle=c;g.fill();}if(st==='pick'&&!ctx.reduced){const q=(A*.28+x*.003)%1;g.beginPath();g.arc(x,y,r*(1.1+1.7*q),0,7);g.lineWidth=1.8*u;g.strokeStyle=al('#ffd9a0',.55*a*Math.sin(q*Math.PI));g.stroke();}return ui.zone(id,x-46*u,y-46*u,92*u,92*u,name,{r:46*u});};
   // the other lights come back after a while: stay or go on, both are right
   const L=st==='pick'?rest():st==='visit'&&bed&&T>20&&!finger&&spent<budget()-8?KINDS.filter(k=>k!==kind):[];for(const k of L){const p=screen(where(k),mid),far=st==='visit',lx=s.l+(port?26:84)*u,x=clamp(p.x,lx,s.r-26*u),y=clamp(p.y,s.t+(port?130:60)*u,s.b-(port?120:40)*u);if(orb('pick.'+k,x,y,far?.42*slide(T-20,3):slide(T-.5,1.2),t('bed.'+k))){visit(k);break;}}
   if(st==='way'){const y=ui.H*(port?.40:.42),gap=Math.min(s.w*.25,120*u);for(const[k,i]of[['body',-1],['place',1]]){const x=ui.mx(ui.W/2+i*gap),a=slide(T-.6-(i>0?.3:0),1.4),n=t('way.'+k),q=22*u;{const r=46*u*(ui.isDown('way.'+k)?.94:1),q2=ctx.reduced?.5:.5+.5*Math.sin(A*.9+i);g.save();g.globalAlpha=a;g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle='rgba(22,11,18,.62)';g.fill();g.lineWidth=1.8*u;g.strokeStyle=al('#ffd9a0',.45+.3*q2);g.stroke();g.restore();if(ui.zone('way.'+k,x-r,y-r,r*2,r*2,n,{r})){way(k);break;}}
     g.save();g.globalAlpha=a;g.translate(x,y);g.strokeStyle='#ffe9c4';g.fillStyle='#ffe9c4';g.lineWidth=2.6*u;g.lineCap=g.lineJoin='round';g.beginPath();
     if(k==='body'){g.arc(-q*.95,q*.05,q*.26,0,TAU);g.fill();g.beginPath();g.moveTo(-q*.55,q*.2);g.quadraticCurveTo(q*.1,-q*.05,q*1.15,q*.25);g.moveTo(-q*1.35,q*.5);g.lineTo(q*1.35,q*.5);g.stroke();}
     else{g.moveTo(-q*1.3,q*.5);g.quadraticCurveTo(-q*.6,-q*.35,0,q*.3);g.quadraticCurveTo(q*.6,-q*.15,q*1.3,q*.5);g.stroke();g.beginPath();g.arc(q*.35,-q*.55,q*.24,0,TAU);g.fill();}
     g.restore();g.save();g.globalAlpha=a*.92;ui.text(n,x,y+66*u,{size:19*u,weight:600,align:'center',color:'#ffeccb',max:gap*1.9});g.restore();}}
   // for a hand that cannot stroke, and for a screen reader: the light can also be asked to move
   if(st==='visit'&&T>1.5&&!finger){const p=screen(where(kind),mid);if(ui.zone('touch',clamp(p.x,20,ui.W-20),clamp(p.y,20,ui.H-20),2,2,t('bed.touch')))idle=8;}
   if(st==='wait'&&quiet&&T>.8)orb('wake',ui.W/2,ui.H*(port?.60:.56),slide(T-.8,1.6),t(young?'say.bed.hello':'say.late.hello'))&&hello();
   // five soft stones: the room takes the colour that is touched
   if(st==='visit'||st==='pick'){const a=st==='visit'?slide(T-1.2,1.4):.9*slide(T,.8),n=5,r=15*u,gap=(port?Math.min(58*u,s.w/5.2):56*u);for(let i=0;i<n;i++){const x=port?ui.W/2+(i-2)*gap:ui.mx(s.l+r+6*u),y=port?s.b-r-8*u:ui.H/2+(i-2)*gap*.92,on=i===hue,R=r*(on?1.12:.86)*(ui.isDown('hue'+i)?.92:1),c=COLOURS5[i];g.save();g.globalAlpha=a*(on?1:.88);const l=g.createRadialGradient(x-R*.3,y-R*.4,R*.1,x,y,R*1.05);l.addColorStop(0,mix(c[1],'#fff4e0',.5));l.addColorStop(.55,c[1]);l.addColorStop(1,mix(c[2],'#1a1020',.35));g.beginPath();g.ellipse(x,y,R*1.06,R*.92,.2*(i-2),0,TAU);g.fillStyle=l;g.fill();if(on){g.lineWidth=1.8*u;g.strokeStyle=al('#fff0d0',.75);g.beginPath();g.ellipse(x,y,R*1.36,R*1.2,.2*(i-2),0,TAU);g.stroke();}g.restore();if(ui.zone('hue'+i,x-gap/2,y-gap*.46,gap,gap*.92,t('bed.c'+i),{r:gap*.4,on})&&!on){hue=i;idle=0;room.hue(i);keep({hue:i});z.setSkin(skin(),2.5);play('pick');}}}
   // the words that are being spoken, one line, never two
   const hush=CAP.includes(said)&&!mute()&&A-peekAt>5&&(st!=='body'||T>8),fade=(hush?0:1)*clamp(wordT/.9)*(talk?1:clamp((Math.max(3.2,1.4+words.length*.06)-wordT)/1.2));if(words&&fade>.05&&(st!=='night'||peek>.05)){const scr=g.createLinearGradient(0,0,0,s.t+(port?200:96)*u);scr.addColorStop(0,al('#0a0508',.44*fade));scr.addColorStop(.6,al('#0a0508',.28*fade));scr.addColorStop(1,al('#0a0508',0));g.fillStyle=scr;g.fillRect(0,0,ui.W,s.t+(port?170:96)*u);g.globalAlpha=fade*Math.sqrt(fade)*(shade>.5?.6:st==='night'?.6:1);const ww=Math.min(s.w-(port?0:130*u),560*u),y=s.t+(port?92:6)*u;K.block(words,ui.W/2-ww/2,y,ww,72*u,{size:(st==='breathe'?28:23)*u,min:15,weight:600,align:'center',lh:1.2,glow:true,fam:'Fredoka',color:'#ffeccb'});g.globalAlpha=1;}
   if(st==='sleep'||st==='night'&&peek>.05){const p=screen(v.set(.5,1.0,.1),{x:0,y:0});zeds(g,p.x,p.y,20*u,A*.7,st==='night'?peek*.4:.45*clamp((T-2)/2)*(1-dark*.8));}
   // small exit, only a hint of it: it goes back to the first page, and the way to bed goes on there
   {const r=Math.max(20,18*u),x=ui.mx(s.l+r),y=s.t+r,a=(st==='night'?.12+.4*peek:.42*(1-.5*shade))*(ui.isHot('skip')?1.4:1);g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=al('#1c0e12',.45*a);g.fill();g.lineWidth=1.3*u;g.strokeStyle=al('#ffd9a8',.45*a);g.stroke();const q=r*.3;g.beginPath();g.moveTo(x-q,y-q);g.lineTo(x+q,y+q);g.moveTo(x+q,y-q);g.lineTo(x-q,y+q);g.lineCap='round';g.lineWidth=2.4*u;g.strokeStyle=al('#ffd9a8',a);g.stroke();if(ui.zone('skip',x-r,y-r,r*2,r*2,t('f.exit'),{r,esc:true}))leave({doors:true});}
   g.restore();if(K.ribbon(st==='night'?.5:.85))leave();const till=st==='night'&&bed?' '+t('bed.until',{h:clock(bedOf(ctx.save.data).wake)}):'';if(till)ui.read(till);ui.read(words);ui.say(st==='night'?t('say.'+id('asleep'))+till:mute()?words:'');},
  get dozing(){return st==='night'&&T>8&&peek<.01&&A-peekAt>7?T>205?1:2:0;},
  get state(){return{st,T,kind,seen,step,bed,hue,shot,dark,talk,spent,shade,morning};},skip(n){T+=n;}
 };
 function skin(){return mix(COLOURS5[hue][1],COLOURS5[hue][2],.42);}
 // what a hand (or, after a while without one, the room itself) does with the light it is at
 function hands(dt){
  if(finger&&last){const dx=finger.x-last.x,dy=finger.y-last.y,sp=Math.hypot(dx,dy)/Math.max(dt,.008)/ui.H; // screens per second
   if(kind==='thr'){if(Math.abs(dx)>1)thread(last.x,finger.x,finger.y,dx/Math.max(dt,.008)/ui.H*4);aimInk(finger.x,finger.y,.10*dt*30,.05);}
   else if(kind==='sky'){room.finger(cam.position,rayAt(finger.x,finger.y),dt);const n=Math.min(6,1+Math.hypot(dx,dy)/(ui.H*.02)|0),slow=1/(1+sp*2.4);for(let i=1;i<=n;i++)aimInk(last.x+dx*i/n,last.y+dy*i/n,(.10+.16*slow)*dt*30/Math.sqrt(n),.045+.055*slow);if((skyAt-=dt)<0){skyAt=1.5+Math.random();play('sky',{gain:.5+.5*slow});}}
   else{on(finger.x,finger.y,room.L.uTP.value.z,v);room.hold(v.y,1,dt,v.x);aimInk(finger.x,finger.y,.05*dt*30,.07);if((purr-=dt)<0){purr=.9;play('bub',{gain:.6,at:v});if(!ctx.reduced)try{navigator.vibrate?.(7);}catch{}}}
   last.x=finger.x;last.y=finger.y;}
  else{ // nobody touches: the room goes on by itself, and shows how
   if(idle>7){ghost+=dt;if(kind==='bub'){const c=ghost%9;if(c<4.2)room.hold(1.0,1,dt);else room.hold(1.0,0);if(c<dt)play('bub',{gain:.5});if(Math.abs(c-4.2)<dt/2)play('up',{gain:.7});}
     else if(kind==='thr'){const c=ghost%8;if(c<3.4){const q=.12+.76*smooth(c/3.4),y=ui.H*.5;const x=ui.W*q,x0=ui.W*(.12+.76*smooth(Math.max(0,c-dt)/3.4));thread(x0,x,y,.8);}}
     else{const a=ghost*.35;room.finger(cam.position,rayAt(ui.W*(.5+.3*Math.sin(a)),ui.H*(.4+.16*Math.sin(a*1.7))),dt);aimInk(ui.W*(.5+.3*Math.sin(a)),ui.H*(.4+.16*Math.sin(a*1.7)),.16*dt*30,.09);}}
   else if(kind==='bub'&&ghost){ghost=0;room.hold(1,0);}}}
};
