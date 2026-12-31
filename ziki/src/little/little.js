// Little, ages 4 to 7. One short visit: meet, choose, leave the phone, come back, catch one colour, goodbye.
// Each moment is a small script (a generator) that waits for time, for a voice or for a hand.
import {COLOURS} from '../core/colours.js';
import {clamp,smooth,damp,lerp,ease,rng} from '../core/util.js';
import {today,week} from '../core/save.js';
import {createStage} from './stage.js';
import {three,deed,short} from './deeds.js';
import {MOODS} from '../gfx/moods.js';
import {mix,card,tick,pad,phone,finger,pointLine,caption,night,paintDrop,shade,ember,paw,splats,aside,mark,more,deckIcon,doneIcon,note,backBadge,wish,twinkle,zeds} from './draw.js';
import {recipe,stepPic} from './recipe.js';
import {left,share,over,mins,minutes,phone as device,awake,finish} from '../core/rest.js';

const DOZE=60,ALL=['green','yellow','coral','blue','pink','violet'],EVENING='dusk' in MOODS?'dusk':'night';
export default ctx=>{
 const LAY={x:[0,0,0],y:[0,0,0],s:0,bx:0,by:0,w:0,h:0,tx:0,ty:0,r:48,sx:[0,0],sy:[0,0]};
 const {ui,audio,gfx,t}=ctx;let st=null,co=null,L=null,name='',tm=0,off=null,unhover=null;
 const save=()=>{if(!ctx.preview)ctx.save.write();};
 const BED=-.25;
 // ---------- waiting
 function* wait(s){let a=0;while(a<s)a+=yield;}
 function* until(f,max=1e9){let a=0;while(!f()&&a<max)a+=yield;}
 let talk={on:false,id:0,s:'',a:0};
 function line(id){const n=++talk.id;talk.on=true;talk.s=t('say.'+id);talk.min=.7+talk.s.length*.062;talk.max=talk.min*2+5;ui.say(talk.s);let v;try{v=audio.voice(id);}catch{}
  talk.done=false;Promise.resolve(v).then(()=>{if(talk.id===n)talk.done=true;},()=>{if(talk.id===n)talk.done=true;});}
 function* say(id,mood='talk'){line(id);if(mood)st.ziki.pose(mood);yield* until(()=>!talk.on);if(mood)st.ziki.pose('idle');}
 const mute=()=>ctx.save.data.sound===false||ctx.save.data.voice===false;
 const hush=()=>{talk.id++;talk.on=false;audio.stopVoice?.();};
 // ---------- what the flat layer shows; every value eases to its goal
 const v={dim:0,cards:0,tick:0,phone:0,pads:0,night:0,aim:0,hand:0,badge:0,deed:0,back:0,glass:0,wish:0,go:0},g={...v},rate={dim:.17,night:.5};
 let ready=false,round=0,phoneT=0,cards=[],last=-1,pick=-1,pickT=0,cardT=0,chosen=null,pokes=0,lastPoke=-9;
 // time away is real time: the page hidden, or the glass untouched. It lives in the save, so closing the game loses none of it.
 let wakeBy=null,answer=0,answers=0,lastTouch=-9,lastBreath=-99,stateAt=0,stateWas='',doze=false,dozeT=0,dozeDim=0,dozePose='idle',calm=false,resting=false,stillT=0,recent0=null,seventh=false;
 // blush: seconds that Ziki still tries on the colour of a picture. swap: the child wants three others. move: the superhero call of now
 let blush=0,swap=0,move=0,moveAt=0,moveFor=8,actAt=-9,worn0=null;
 const did={t:0},deck={t:0},again3={t:0},splash={t:9,c:'green',l:[]};
 // the phone rests for as long as the grown-up has set. The clock on the wall counts, whether the game is open, closed or the phone is locked
 const D=()=>ctx.preview?{...ctx.save.data,little:L}:ctx.save.data,todo=()=>left(D()),enough=()=>!!L.mission&&(L.mission.over||!!L.mission.left&&todo()<=0);
 const putDown=()=>{const M=L?.mission;if(!M||M.left)return;M.left=Date.now();save();device.rest(ctx);};
 let part=-1,heard=false,toldAt=0,saidOnce=new Set(),early={t:0},called=0,lull=0;
 const setRest=on=>{if(on===resting)return;resting=on;if(gfx.rest)gfx.rest(on);else if(!on||v.dim>.8)gfx.scene.visible=!on;};
 const alive=()=>{stillT=0;setRest(false);};
 const newDay=()=>!ctx.preview&&L.lastDay&&L.lastDay!==today();
 const waits=()=>name==='choose'||name==='tell'||name==='catch';
 function lieDown(){doze=true;dozeT=0;dozeDim=g.dim;dozePose=name==='catch'?'idle':'idle';hush();g.dim=.6;rate.dim=.22;st.ziki.pose('sleep');audio.music?.(null,4);}
 function getUp(){doze=false;alive();v.dim=Math.min(v.dim,.7);g.dim=dozeDim;rate.dim=2;st.ziki.pose(dozePose);st.squash(3);audio.music?.('little',2);line('there');}
 // asleep for the night: one quiet breath, no sound, nothing to win
 function breath(){if(newDay()){ctx.go('little');return;}alive();if(tm-lastBreath<6)return;lastBreath=tm;st.squash(1.5);}
 const latch={big:0,small:0},held={t:0};
 // ---------- fingers
 const ptr={on:false,id:null,x:0,y:0,x0:0,y0:0,seen:-9};
 const pull={on:false,k:0,ang:0,dx:0,dy:0,good:false,shot:null,miss:0,pulls:0,at:0,cut:false,onDrop:false,taps:0,call:-9};
 const A={x:0,y:0},B={x:0,y:0};
 function input(type,e){
  if(type==='key'||type==='down'){lastTouch=tm;if(doze){getUp();return;}
   if(name==='nap'||name==='call'){wakeBy='touch';return;}if(name==='sleepy'){if(!talk.on)wakeBy='touch';st.squash(.8);return;}if(name==='end'||name==='again'){breath();return;}}
  if(type==='key'){if((name==='catch')&&(e.code==='Space'||e.code==='Enter'))shoot(true);else if(name==='meet'&&e.code==='Space')poke();return;}
  if(e.x==null)return;
  // while one finger pulls, another changes nothing; only a thumb that merely rests there gives way
  if(type==='down'&&name==='catch'&&ptr.on&&(pull.on?pull.k>.1:false))return;
  if(type==='down'){ptr.on=true;ptr.id=e.id;ptr.x=ptr.x0=e.x;ptr.y=ptr.y0=e.y;ptr.seen=tm;
   if(name==='catch')beginPull();else if(st.hit(e.x,e.y)||v.glass>.3&&Math.hypot(e.x-GP.x,e.y-GP.y)<GP.s*.9)poke();else if(v.night<.1&&v.dim<.3)gfx.burst?.('pollen',st.at(e.x,e.y,.6,pt),'#ffe9a8');}
  else if(e.id===ptr.id&&type==='move'){ptr.x=e.x;ptr.y=e.y;ptr.seen=tm;}
  else if(e.id===ptr.id&&type==='up'){ptr.on=false;ptr.seen=tm;if(pull.on){if(e.cancel)slack();else shoot(false);}}}
 // the finger was taken away by the phone, not by the child: the tongue just goes back in
 const slack=()=>{pull.on=false;pull.k=0;tongueOn=false;st.tongue(null);st.goal.l=0;g.hand=1;};
 const touched=()=>{lastTouch=tm;};
 const hover=e=>{if(ptr.on||e.pointerType==='touch')return;ptr.x=e.clientX;ptr.y=e.clientY;ptr.seen=tm;};
 const GP={x:0,y:0,s:90};let pt=null,tip=null,goalP=null,pickAt=0,chT=0,pa=false,pb=false;const out={t:0};
 function poke(){if(tm-lastPoke<.18)return;lastPoke=tm;
  if(name==='leave'||name==='bye'){st.squash(.9);return;}if(name==='hero'&&move){act();return;}g.glass=0;
  pokes++;st.squash(pokes%2?-3.4:3);st.spin((pokes%2?1:-1)*3.2);st.nod(-2.4);audio.play('chime',{gain:.5,pitch:1+.12*(pokes%5)});gfx.burst?.('pollen',st.mouth,'#ffd86b');
  if(pokes===1&&!talk.on)line('poke1');else if(pokes===5&&!talk.on)line('poke2');}
 // ---------- framing: where Ziki stands on each shape of screen
 const wide=()=>ui.W>ui.H*1.12;
 const shots={
  far:()=>({x:0,y:1.9,z:0,w:7,h:5.4,yaw:8,pitch:10,rx:.5,ry:.5,rw:1,rh:1}),
  meet:()=>wide()?{x:.08,y:.42,z:0,w:1.9,h:1.05,yaw:0,pitch:7,rx:.5,ry:.56,rw:.8,rh:.68}:{x:.05,y:.42,z:0,w:1.5,h:1.2,yaw:0,pitch:7,rx:.47,ry:.545,rw:.88,rh:.48},
  choose:()=>wide()?{x:0,y:.4,z:0,w:1.5,h:1.1,yaw:5,pitch:6,rx:.17,ry:.57,rw:.32,rh:.7}:{x:0,y:.42,z:0,w:1.4,h:1,yaw:0,pitch:5,rx:.5,ry:.26,rw:.9,rh:.29},
  dream:()=>wide()?{x:0,y:.3,z:0,w:1.7,h:.9,yaw:0,pitch:22,rx:.24,ry:.62,rw:.4,rh:.5}:{x:0,y:.3,z:0,w:1.45,h:.8,yaw:0,pitch:24,rx:.5,ry:.78,rw:.8,rh:.23},
  show:()=>wide()?{x:0,y:.36,z:0,w:1.6,h:1,yaw:0,pitch:12,rx:.17,ry:.45,rw:.33,rh:.4}:{x:0,y:.3,z:0,w:1.45,h:.8,yaw:0,pitch:20,rx:.36,ry:.79,rw:.72,rh:.23},
  night:()=>wide()?{x:0,y:.3,z:0,w:1.8,h:.95,yaw:0,pitch:21,rx:.46,ry:.6,rw:.56,rh:.54}:{x:0,y:.3,z:0,w:1.4,h:.9,yaw:0,pitch:21,rx:.5,ry:.6,rw:.86,rh:.3},
  leave:()=>wide()?{x:0,y:.36,z:0,w:1.6,h:1,yaw:-4,pitch:8,rx:.27,ry:.6,rw:.44,rh:.6}:{x:0,y:.36,z:0,w:1.6,h:1,yaw:0,pitch:24,rx:.5,ry:.74,rw:.9,rh:.32},
  tell:()=>wide()?{x:.06,y:.42,z:0,w:1.5,h:1.1,yaw:0,pitch:5,rx:.5,ry:.52,rw:.42,rh:.72}:{x:.05,y:.44,z:0,w:1.45,h:1.15,yaw:0,pitch:5,rx:.5,ry:.34,rw:.92,rh:.36},
  skin:()=>wide()?{x:-.06,y:.4,z:0,w:1.75,h:1,yaw:0,pitch:6,rx:.5,ry:.55,rw:.8,rh:.72}:{x:-.06,y:.42,z:0,w:1.55,h:1,yaw:0,pitch:6,rx:.5,ry:.54,rw:.96,rh:.4},
  band:()=>wide()?{x:-.13,y:.36,z:0,w:1.35,h:.78,yaw:-5,pitch:7,rx:.5,ry:.52,rw:.8,rh:.78}:{x:.06,y:.38,z:0,w:1.8,h:.85,yaw:-5,pitch:7,rx:.5,ry:.52,rw:.98,rh:.4},
  aim:()=>wide()?{x:.62,y:.52,z:0,w:4,h:2.75,yaw:-3,pitch:4,rx:.5,ry:.5,rw:.95,rh:.95}:{x:.42,y:1.02,z:0,w:2.6,h:3.6,yaw:-3,pitch:4,rx:.5,ry:.5,rw:1,rh:.96},
  pour:()=>wide()?{x:.05,y:.5,z:0,w:2.1,h:1.3,yaw:6,pitch:6,rx:.5,ry:.56,rw:.8,rh:.78}:{x:.05,y:.5,z:0,w:1.5,h:1.6,yaw:6,pitch:6,rx:.5,ry:.55,rw:.94,rh:.5},
  line:()=>{const top=st.line.top+.25;return wide()?{x:0,y:top/2,z:-.6,w:6,h:top+.3,yaw:-4,pitch:1,rx:.5,ry:.45,rw:.94,rh:.82}:{x:0,y:top/2,z:-.8,w:3.5,h:top+.2,yaw:-3,pitch:1,rx:.5,ry:.47,rw:.97,rh:.8};}};
 const skyAt=()=>wide()?[1.7,1.38]:[.98,1.98];
 let shotName='meet';const look=(n,s)=>{shotName=n;st.line.group.visible=n!=='aim'&&n!=='pour';st.shot(shots[n](),s);};
 // ---------- the moments
 const go=f=>{co=f;};
 function* meet(){name='meet';gfx.setMood?.('morning',.1);gfx.setGrey?.(.34,.1);audio.music?.('little',2);look('far',0);look('meet',1.7);
  st.walk.x=-2.3;st.walk.vx=1.9;st.turn(-.1,true);st.move.vx=1.9;st.ziki.pose('run');yield* until(()=>st.walk.x>=0,4);st.walk.x=0;st.walk.vx=0;st.move.vx=0;st.squash(-2.6);audio.play('land',{gain:.4});
  // straight to the glass, a foot held up against it: touch me
  st.turn(-1.25);st.ziki.pose('cheer');audio.play('chime',{gain:.5});yield* wait(.25);g.glass=1;audio.play('blend',{gain:.4,pitch:1.2});yield* say('hello','cheer');
  if(!pokes)yield* say('touch');yield* until(()=>pokes>0,2.6);
  if(ctx.isNewWeek){g.glass=0;st.turn(-1);yield* shed();}
  // pale, and dreaming of a colour: a drop falls, and there it is
  wishT=0;wishes=three(today(),L.bands,L.recent||[],0).map(m=>m.colour);g.wish=1;st.turn(L.bands.length?-.45:-1);yield* say(L.bands.length?'skin':'skin0');
  // the first two visits: what the whole game is
  if(L.skins.reduce((n,k)=>n+(k.bands?.length||0),L.bands.length)<2)for(const i of[1,2,3])yield* say('plan'+i);yield* until(()=>wishT>4.4);st.turn(-1);
  const n=pokes;yield* until(()=>pokes>=n+3,pokes?1.6:3.4);g.glass=g.wish=0;yield* until(()=>!talk.on);go(choose());}
  function* shed(){ctx.isNewWeek=false;if(!L.bands.length){L.week=week();save();return;}name='shed';st.ziki.pose('sad');line('shed1');
  for(let i=0;i<7;i++){st.spin(i%2?7:-7);st.squash(i%2?2.4:-2.4);audio.play('leaf',{gain:.35,pitch:.9+.06*i});if(i%3===0)gfx.burst?.('pollen',goalP.set(st.mouth.x-.5,.7,-.5),'#ffffff');yield* wait(.27);}
  yield* until(()=>!talk.on);look('line',1);st.squash(5);yield* wait(.45);const old={week:L.week,bands:[...L.bands]};L.skins.push(old);L.bands=[];L.week=week();save();
  st.line.hang(old,0,1);st.bare();audio.play('release',{pitch:1.2});gfx.burst?.('spark',st.mouth,'#fff3c4');st.ziki.pose('cheer');st.spin(9);line('shed2');yield* until(()=>!st.line.flying);audio.play('land',{gain:.5,pitch:1.5});gfx.burst?.('petal',st.line.last,'#ffd86b');yield* until(()=>!talk.on);yield* wait(.5);st.ziki.pose('idle');}
 function* choose(first='choose'){name='choose';chosen=null;swap=0;g.deed=g.back=g.badge=g.phone=0;cards=three(today(),L.bands,L.recent||[],round);pick=last=-1;pickT=0;cardT=0;g.cards=1;g.tick=0;look('choose',1.3);st.turn(wide()?-.45:-1.1);st.lookV(null);
  for(let i=0;i<3;i++){yield* wait(.17);audio.play('swing',{gain:.35,pitch:1+.15*i});}audio.preload?.([...cards.map(m=>'do.'+short(m.id)),'more']);line(first);
  let idle=-3,asked=1,was=-1,more=1;while(!chosen){const q=yield;idle+=q;if(swap){swap+=q*3;if(swap>2){round=(round+1)%4;go(choose('more'));return;}continue;}st.ziki.pose(talk.on?'talk':'idle');if(pick!==was||talk.on){was=pick;idle=0;}
   if(pick<0){if(idle>7&&asked<2){asked++;line('choose2');}}else if(idle>.35&&!saidOnce.has('tick')){saidOnce.add('tick');line('tick');}else if(idle>9&&more){more=0;line('tick2');}}
  name='chosen';g.tick=0;hush();audio.play('catch',{});st.squash(-3);st.ziki.pose('cheer');L.mission={id:chosen.id,colour:chosen.colour,day:today(),left:0,away:0};recent0=L.recent||[];L.recent=[...(L.recent||[]),chosen.id].slice(-12);save();audio.preload?.(['do.'+short(chosen.id),...(dances()?['ready.dance','dance.go','dance.stop','dance.more']:plays()?['ready','hero.go','hero.end']:['ready','leave',goLine()])]);yield* say('yes','cheer');go(show());}
 const doing=()=>L.mission?short(L.mission.id):'',dances=()=>doing()==='dance',plays=()=>dances()||doing()==='hero',ROUND=[20,16,16],BEAT=60/118;
 // the small way out of the sleeping screens. The phone goes on resting: the time is in the save
 function wayOut(ui){const g=ui.g,S=ui.safe,r=20,x=S.l+r+4,y=S.t+r+4,k=r*.3;g.save();g.globalAlpha=ui.isDown('exit')?1:.7;g.beginPath();g.arc(x,y,r-2,0,7);g.fillStyle='rgba(16,14,40,.6)';g.fill();g.lineWidth=1.6;g.strokeStyle='rgba(255,250,240,.7)';g.stroke();g.lineWidth=2.6;g.lineCap='round';g.beginPath();g.moveTo(x-k,y-k);g.lineTo(x+k,y+k);g.moveTo(x+k,y-k);g.lineTo(x-k,y+k);g.stroke();g.restore();if(ui.zone('exit',x-r-2,y-r-2,r*2+4,r*2+4,t('f.exit'),{r:r+2,esc:true})){hush();if(L.mission)putDown();ctx.go('start',{doors:true});}}
 // what Ziki says before the nap: go and make it, go and do it, or go on playing after the dance. Always: then come back to me
 const MAKES=['banana','stir','tower','boat','draw','den','bed','crown','ramp'],goLine=()=>plays()?'leave2.rest':MAKES.includes(doing())?'leave2.make':'leave2';
 // one big picture and one short spoken line. A touch on the picture says it again; the green button goes on
 function tellDeed(){part=0;toldAt=tm;line('do.'+doing());st.nod(-2);audio.play('mote',{gain:.3});}
 function* show(){name='show';const READY=dances()?'ready.dance':'ready';chosen=null;ready=false;part=-1;g.cards=g.badge=0;g.deed=1;g.go=0;again3.t=0;look('show',1.1);st.turn(wide()?-.5:-1);st.lookV(null);st.ziki.pose('idle');yield* wait(.4);g.back=g.go=1;
  tellDeed();
  toldAt=tm;let asked=0;while(!ready){yield;st.ziki.pose(talk.on?'talk':'idle');if(talk.on)toldAt=tm;else if(part>=0&&tm-toldAt>.4)part=-1;if(again3.t>0)toldAt=tm;if(tm-toldAt>9&&!asked){asked=1;line(READY);}if(tm-toldAt>24)ready=true;}
  hush();part=-1;g.go=0;g.deed=g.back=0;audio.play('catch',{});go(dances()?dance():plays()?hero():leave());}
 // dancing needs the phone: it plays, Ziki dances along, and three times the music stops and everybody freezes. Then the phone rests as after any other activity
 function* dance(){name='dance';g.badge=1;putDown();awake(true);look('meet',1.2);st.turn(-1);st.ziki.pose('cheer');yield* say('dance.go','cheer');
  for(let i=0;i<3;i++){audio.music?.('dance',.3);if(i)line('dance.more');st.ziki.pose('cheer');let a=0,n=0;while(a<ROUND[i]){a+=yield;if(a>n*BEAT){st.spin(n%2?4.2:-4.2);st.squash(n%2?2.6:-2.6);if(n%8===7)gfx.burst?.('petal',goalP.set(st.mouth.x+(n&8?1.1:-1.5),1.5,-1.2),COLOURS[ALL[(n>>3)%ALL.length]]);n++;}}
   audio.music?.(null,.15);st.ziki.pose('idle');line('dance.stop');audio.play('chime',{gain:.5,pitch:.8});yield* until(()=>!talk.on);yield* wait(2.2);}
  yield* say('dance.end','cheer');go(enough()?back():leave());}
 // a touch on Ziki or on the picture: Ziki does the move once more, big, with a sound of its own
 function act(){if(tm-actAt<.3)return;actAt=tm;if(move===1){st.spin(11);st.squash(4);audio.play('swing',{gain:.8,pitch:1.2});gfx.burst?.('pollen',st.mouth,'#ffffff');}else if(move===2){st.squash(-8);audio.play('land',{gain:.8,pitch:1.3});gfx.burst?.('spark',st.mouth,'#ffd86b');}else{st.squash(-6);st.nod(-4);audio.play('leaf',{gain:.9,pitch:1.3});gfx.burst?.('leaf',st.mouth,'#58b04a');}}
 // superheroes: the music does not stop, the moves change. Ziki calls each one, shows its picture and does it too; for hiding all goes quiet, and Ziki turns green as a leaf
 function* hero(){name='hero';move=0;g.badge=1;putDown();awake(true);look('tell',1.2);st.turn(-1);st.ziki.pose('cheer');audio.music?.('hero',.3);yield* say('hero.go','cheer');
  const calls=[1,2,3,1,3,2];for(let i=0;i<calls.length;i++){move=calls[i];moveAt=tm;const hide=move===3;audio.music?.(hide?null:'hero',.3);st.squash(-3);line('step.hero'+move);audio.play(hide?'leaf':'catch',{gain:.5});const own=hide?'hide':move===1?'slide':'cheer';st.ziki.pose(own);st.turn(move===1?-.6:-1);st.goal.size=move===1?.66:move===2?1.1:1;st.walk.x=move===1?-.2:0;if(hide)st.ziki.setSkin('#5fa545',.5);
   let a=0,n=0;const len=i<3?8:6;moveFor=len;while(a<len){a+=yield;const j=clamp((tm-actAt)/.6);st.ziki.pose(own);st.walk.y=(hide?0:(move===1?.07:.3)*Math.sin(j*Math.PI))+(move===1?.5*smooth(clamp(a*2))*smooth(clamp((len-a)*2))*(1+.25*Math.sin(tm*3)):0);st.goal.l=move===1?.1+.13*Math.sin(tm*2.4):0;st.goal.roll=move===1&&a<len-.6?.42+.2*Math.sin(tm*1.6):0;
    if(a>n*BEAT*(hide?2:1)){if(move===2){st.squash(n%2?3.4:-3.4);if(n%4===3)gfx.burst?.('petal',goalP.set(st.mouth.x+(n&4?1.1:-1.5),1.4,-1.2),'#ffd86b');}else if(move===1){if(n%2)gfx.burst?.('pollen',goalP.set(st.mouth.x-1.2,.8,-.3),'#ffffff');}else audio.play('mote',{gain:.22,pitch:.7});n++;}}
   st.walk.x=st.walk.y=st.goal.l=st.goal.roll=0;st.goal.size=1;if(hide)st.wear(L.bands,.4,worn0);}
  move=0;audio.music?.('hero',.2);st.ziki.pose('cheer');st.squash(5);st.spin(9);for(let i=0;i<4;i++)gfx.burst?.('spark',goalP.set(-1.2+.8*i,1.5,-.8),COLOURS[ALL[i]]);yield* say('hero.end','cheer');audio.music?.(null,.8);go(enough()?back():leave());}
 // a change of mind before the nap: the same three again
 function undo(){L.recent=recent0||L.recent;L.mission=null;g.wish=0;save();device.rest(ctx);hush();audio.music?.('little',2);st.squash(2);go(choose());}
 function* leave(){name='leave';g.cards=g.back=0;g.badge=1;again3.t=0;wishT=0;wishes=[L.mission.colour];look('leave',1.4);st.turn(-.7);phoneT=0;yield* wait(.6);g.phone=1;audio.music?.(null,3);audio.preload?.(['call','call2']);yield* say('leave');st.ziki.pose('sleep');g.wish=1;audio.music?.('sleep',4);yield* say(goLine(),null);g.back=1;let a=0;while(a<5){const q=yield;a+=again3.t>0?0:q;}go(nap());}
 function* nap(){name='nap';wakeBy=null;st.ziki.pose('sleep');putDown();awake(true);lull=lull||tm;rate.dim=v.dim>.3?.4:1/6;g.dim=1;g.phone=g.badge=g.back=g.deed=g.wish=0;gfx.setGrey?.(.6,5);if(tm-lull<200)audio.music?.('sleep',2);
  yield* until(()=>{if(device.app&&tm-lull>200)awake(false);return wakeBy||enough();});go(wakeBy?stir(wakeBy):calling());}
 // the time is over and nobody is looking: it gets light, a chime, and Ziki calls. Three times, then quietly there
 function* calling(){name='call';wakeBy=null;called=tm;alive();gfx.setGrey?.(.5,2);audio.music?.(null,2);rate.dim=.5;g.dim=.12;look('dream',1);st.turn(-.8);st.squash(4);st.ziki.pose('cheer');const quiet=!!device.info()?.calling;
  for(let i=0;i<3&&!wakeBy;i++){if(!quiet){for(let j=0;j<3;j++){audio.play('chime',{gain:.75,pitch:[1,1.25,1.5][j]});yield* wait(.32);}try{navigator.vibrate?.([200,120,200]);}catch{}line(i?'call2':'call');}yield* until(()=>wakeBy||!talk.on);st.ziki.pose('idle');yield* until(()=>wakeBy,18);}
  awake(false);if(!wakeBy){g.dim=.7;yield* until(()=>wakeBy);}go(stir(wakeBy));}
 // whatever wakes the screen, the first thing there is Ziki, breathing
 function* stir(by){hush();awake(false);alive();v.dim=Math.min(v.dim,.86);rate.dim=2.6;yield;go(enough()?back():sleepy(by));}
 // too early: a drowsy, kind answer, another one each time, and the chosen thing to do, large
 function* sleepy(by){name='sleepy';wakeBy=null;did.t=deck.t=0;answer=answers++%4;g.dim=.42;g.deed=1;st.ziki.pose('sleep');st.turn(answer%2?.35:-.35);look(wide()?'show':'dream',.8);st.squash(1.6);yield* wait(.3);
  part=-1;if(by==='touch')yield* say('sleepy'+(answer?answer+1:''),null);
  let a=0;while(a<6){a+=yield;if(did.t>0||deck.t>0||talk.on)a=0;else part=-1;if(wakeBy){go(stir('touch'));return;}}
  go(nap());}
 // a grown-up may end it early, behind the sum in their corner
 function already(){did.t=0;if(!ctx.preview){hush();ctx.go('grown',{early:true});return;}L.mission.over=true;go(back());}
 function* other(){name='other';chosen=null;hush();L.recent=(L.recent||[]).slice(0,-1);L.mission=null;round=round%3+1;save();device.rest(ctx);g.pads=g.badge=g.deed=g.dim=0;rate.dim=2;st.goal.l=0;st.hat(null);gfx.setGrey?.(.34,1);look('tell',.8);st.turn(-.95);audio.music?.('little',3);yield* say('other');go(choose());}
 function* back(){name='wake';awake(false);lull=0;L.mission.over=true;save();ctx.isNewWeek=!!L.week&&L.week!==week();g.deed=0;alive();audio.preload?.(['wake','tell','ask.'+short(L.mission.id),'mm1','mm2','pads','drop','sling','miss1','miss2','miss3','sling2','gulp','got.'+L.mission.colour,'byeline','byeskin','bye']);gfx.setGrey?.(.55,.4);rate.dim=.9;g.dim=0;g.phone=0;look('tell',2);st.turn(-.95);audio.music?.('little',3);yield* wait(.7);st.hat(short(L.mission.id));st.squash(4);   // Ziki has played along
  st.ziki.pose('cheer');audio.play('chime',{gain:.5});yield* say('wake','cheer');
  if(ctx.isNewWeek){yield* shed();look('tell',1.2);}
  go(tell());}
 function* tell(){name='tell';g.badge=1;held.t=deck.t=0;latch.big=latch.small=0;yield* say('tell');if(deed(L.mission.id))yield* say('ask.'+short(L.mission.id));
  // the child talks now. Nothing is asked for twelve seconds: Ziki nods, hums, tilts the head, and every nod is worth a small drop of colour
  let a=0,n=0,next=.9,said=0,pads=false,p=0,asked=0;tale.length=0;const hum=[[2.6,'mm1'],[6.4,'mm2'],[10,'mm3']];
  while(held.t<2){const q=yield;a+=q;
   if(a>next){n++;next=a+[1.25,1.7,1.4][n%3];st.nod(n%3===2?-4.4:-2.9);st.goal.l=[-.13,.11,0,-.07][n%4];if(tale.length<8){tale.push(tm);audio.play('mote',{gain:.16,pitch:.9+.07*n});}}
   if(said<3&&a>hum[said][0]&&!talk.on&&!pads)line(hum[said++][1]);
   if(!pads&&a>12.6&&!talk.on){pads=true;g.pads=1;}
   if(pads&&!talk.on&&held.t===0){p+=q;if(p>4.3&&asked===0||p>14&&asked===1)line(asked++?'pads2':'pads');}}
  st.goal.l=0;name='bloom';hush();st.hat(null);audio.play('flood',{gain:.5,pitch:1.3});g.badge=0;st.squash(4);st.ziki.pose('cheer');bloom=0;yield* wait(.55);g.pads=0;yield* wait(.5);if(L.lastDay===today()&&!ctx.preview){L.mission=null;save();go(free());return;}go(aim());}
 // the phone called this break: once it is done, the child may go back to where they were
 function* free(){name='free';g.badge=g.pads=0;look('meet',1.2);st.turn(-1);st.ziki.pose('cheer');yield* say('free','cheer');yield* wait(.4);finish(ctx);ctx.go('start');}
 function* breaks(){name='meet';gfx.setMood?.('morning',.1);gfx.setGrey?.(.34,.1);audio.music?.('little',2);look('meet',0);st.walk.x=0;st.turn(-1.1,true);st.squash(4);st.ziki.pose('cheer');audio.play('chime',{gain:.5});yield* wait(.4);yield* say('break','cheer');
  if(ctx.isNewWeek)yield* shed();const n=L.breaks?.day===today()?L.breaks.n:0;L.breaks={day:today(),n:n+1};round=n%4;save();if(L.lastDay===today()&&!n)yield* say('once');go(choose());}
 let newBand=9;let bandP=null;let bloom=9,wishT=0,wishes=['green'];const tale=[];                    // tale: when each little drop of what the child tells was born
 function* aim(){name='sky';gfx.setGrey?.(.85,1.5);const c=L.mission.colour,hex=COLOURS[c],d=st.dp;look('aim',1.7);st.turn(-.22);st.ziki.pose('idle');st.dropColour(hex);d.home.set(...skyAt(),0);d.p.set(d.home.x-.1,5.4,0);d.scale=1;d.free=true;st.drop.visible=true;audio.play('drop',{});st.lookV(d.p);
  yield* say('drop');name='catch';pull.miss=0;pull.pulls=0;pull.taps=0;pull.call=-9;pull.shot=null;g.hand=1;line('sling');let idle=0,asked=1;
  while(true){idle+=yield;if(pull.on||pull.shot)idle=0;if(idle>7&&!talk.on&&asked<2){asked++;g.hand=1;line('sling2');}
   if(pull.shot==='hit'){go(swallow());return;}
   if(pull.shot&&pull.shot!=='fly'){const m=missed(pull.shot);pull.shot='fly';pull.cut=false;let r=m.next();while(!r.done&&!pull.cut){const q=yield;if(!pull.cut)r=m.next(q);}if(!pull.cut){pull.shot=null;g.hand=1;}}}}
 // a new touch cuts any gag short
 function untangle(){pull.cut=true;pull.shot=null;st.leaf.visible=false;st.goal.n=st.goal.l=0;tongueOn=false;st.tongue(null);tip.copy(st.mouth);st.lookV(st.dp.p);}
 const nearer=()=>{const h=st.dp.home;h.y=Math.max(1.35,h.y-.18);h.x=Math.max(.8,h.x-.06);};
 function* fly(to,secs,bow=0){const x=tip.x,y=tip.y,z=tip.z;let a=0;while(a<secs){a+=yield;const k=clamp(a/secs),e=1-(1-k)**2.2;tip.set(lerp(x,to.x,e),lerp(y,to.y,e)+Math.sin(k*Math.PI)*bow,lerp(z,to.z,e));}}
 function* missed(kind){const d=st.dp;st.squash(-3);audio.play('tongue',{});
  // a tap on the drop: the tongue all but gets there, and the drop beckons
  if(kind==='reach'){goalP.copy(st.mouth).lerp(d.p,.8);yield* fly(goalP,.15,.08);d.wob[1]+=8;pull.call=tm;audio.play('mote',{gain:.6,pitch:1.5});yield* wait(.1);yield* slurp(.3);return;}
  pull.miss++;nearer();
  if(kind==='short'){goalP.copy(st.mouth);goalP.x+=.75;goalP.y+=.15;yield* fly(goalP,.13);for(let a=0;a<.5;){const q=yield;a+=q;tip.y-=1.8*q;}line('miss3');yield* slurp(.7);return;}
  goalP.copy(st.mouth);goalP.x+=Math.cos(pull.ang)*2.7;goalP.y+=Math.sin(pull.ang)*2.7;goalP.y=Math.max(goalP.y,.1);goalP.z=.45;d.wob[1]+=6;d.p.y+=.35;yield* fly(goalP,.2,.1);
  const n=(pull.miss-1)%3;
  if(n===0){st.leaf.visible=true;gfx.burst?.('leaf',tip,'#58b04a');audio.play('leaf',{});let a=0;const x=tip.x,y=tip.y;while(a<.42){a+=yield;const k=smooth(a/.42);tip.set(lerp(x,st.mouth.x+.05,k),lerp(y,st.mouth.y,k),st.mouth.z);st.leaf.position.copy(tip);st.leaf.rotation.set(.3,-.4,a*14);}
   st.tongue(null);tongueOn=false;st.lookV(st.leaf.position);line('miss1');for(a=0;a<1.35;){a+=yield;st.goal.n=.34*smooth(a/1.2);st.leaf.position.copy(st.mouth);st.leaf.position.z+=.12;st.leaf.position.y+=.08;st.leaf.rotation.set(0,-.3,.5+Math.sin(a*9)*.12);}
   st.goal.n=0;st.nod(-9);st.squash(-6);gfx.shake?.(.12);audio.play('release',{pitch:.8});gfx.burst?.('leaf',st.leaf.position,'#8fd35f');for(a=0;a<.6;){const q=yield;a+=q;st.leaf.position.x+=5*q;st.leaf.position.y+=(2.4-a*9)*q;st.leaf.rotation.z+=16*q;}st.leaf.visible=false;}
  else if(n===1){audio.play('swing',{pitch:1.6});line('miss2');let a=0;const x=goalP.x-st.mouth.x,y=goalP.y-st.mouth.y;while(a<1.5){a+=yield;const k=Math.exp(-a*2.1),c=Math.cos(a*17)*k,s=Math.sin(a*11)*k;tip.set(st.mouth.x+.25+x*.55*(k*.6+c*.4),st.mouth.y+.25*k+Math.abs(y)*.3*(k*.6+c*.4)+s*.7,.45*k+.12*s);st.goal.l=s*.35;st.lookV(tip);}st.goal.l=0;st.spin(8);yield* slurp(.3);}
  else{audio.play('land',{gain:.4});let a=0;const x=tip.x;while(a<.7){const q=yield;a+=q;tip.x=damp(tip.x,x*.72+.1,4,q);tip.y=damp(tip.y,-1.1,4.5,q);}line('miss3');yield* slurp(1.1);}
  st.lookV(d.p);yield* until(()=>!talk.on,2.4);}
 function* slurp(secs){const x=tip.x-st.mouth.x,y=tip.y-st.mouth.y;let a=0;while(a<secs){a+=yield;const k=1-smooth(a/secs);tip.set(st.mouth.x+x*k+Math.sin(a*26)*.07*k,st.mouth.y+y*k+Math.sin(a*19)*.08*k,st.mouth.z);}tongueOn=false;st.tongue(null);st.squash(-2.4);}
 function* swallow(){name='gulp';g.hand=0;const d=st.dp,c=L.mission.colour,hex=COLOURS[c];hush();d.free=false;audio.play('tongue',{});st.squash(-4);const x=tip.x,y=tip.y;let a=0;
  while(a<.17){a+=yield;const k=clamp(a/.17),e=k*k*(3-2*k);tip.set(lerp(x,d.p.x,e),lerp(y,d.p.y,e)+Math.sin(k*3.1)*.2,0);}
  audio.play('catch',{});gfx.shake?.(.22);gfx.burst?.('splash',d.p,hex);gfx.burst?.('drop',d.p,hex);d.wob[0]=.5;d.wob[1]=-9;d.hot=0;
  for(a=0;a<.13;){a+=yield;tip.copy(d.p);}                       // it sticks for a heartbeat
  const px=d.p.x,py=d.p.y;for(a=0;a<.36;){a+=yield;const k=clamp(a/.36),e=k*k*k;d.p.set(lerp(px,st.mouth.x,e),lerp(py,st.mouth.y,e)+Math.sin(k*3.1)*.35,0);d.scale=1-.45*e;d.wob[0]=.3*Math.sin(a*40);tip.copy(d.p);}
  st.drop.visible=false;tongueOn=false;st.tongue(null);audio.play('land',{gain:.6,pitch:1.2});st.squash(-7);st.nod(3);look('pour',1.1);st.turn(-.55);st.lookV(null);
  const visits=L.skins.reduce((n,k)=>n+(k.bands?.length||0),L.bands.length)+1;seventh=visits%7===0;                 // every seventh visit, however many days lie between
  L.bands.push(c);L.lastDay=today();L.mission=null;save();                                                   // safe from here on
  // it goes down: a lump, a wriggle, eyes that meet over the nose, and the hiccup sets the colour free. The words run on over it
  st.ziki.swallow?.(c);line('gulp');for(let i=0,b=0;b<1.2;){const q=yield;b+=q;st.cross(b<1.12);st.goal.l=Math.sin(b*21)*.085*Math.min(1,b*3);if(b>i*.17+.08){st.squash(i%2?3.2:-3);st.spin(i%2?2.6:-2.6);audio.play('mote',{gain:.6,pitch:.8+.13*i});i++;}}
  st.goal.l=0;st.cross(false);if(!st.ziki.swallow){st.nod(5);}
  st.ziki.pose('cheer');st.wear(L.bands,.6,c);audio.play('flood',{});gfx.setMood?.('golden',3);gush(c,3.2);st.squash(8);st.spin(10);
  for(let i=0;i<6;i++){gfx.burst?.(i%2?'petal':'splash',goalP.set(st.mouth.x-1.4+.6*i,1.5+.15*(i%2),-.9),hex);yield* wait(.19);}
  yield* until(()=>!talk.on,3.5);yield* say('got.'+c,'cheer');
  if(seventh)yield* rainbow(c);else yield* wait(.8);go(bye());}
 function gush(c,secs){gfx.flood?.(goalP.set(st.mouth.x-.35,st.mouth.y+.1,-.95),COLOURS[c],secs);gfx.shake?.(.3);ring=0;ringC=c;splash.t=0;splash.c=c;const W=ui.W,H=ui.H,m=Math.min(W,H);splash.l=ctx.reduced?[]:[[.13,.2],[.88,.13],[.8,.8],[.16,.76],[.5,.09],[.95,.46],[.04,.48]].map(([x,y],i)=>({x:x*W,y:y*H,r:m*(.085+.05*((i*7)%4)/3),t0:.12+.06*i,seed:i*1.7+secs}));}
 // the big surprise: all the colours, one wave after another, and then Ziki is Ziki again
 function* rainbow(c){name='seventh';look('meet',1);line('seven');const order=[...ALL.filter(k=>k!==c),c];
  for(let i=0;i<order.length;i++){const k=order[i];st.ziki.pose('cheer');st.pour(k);gush(k,1.5);audio.play('chime',{gain:.6,pitch:1+.13*i});st.spin(i%2?9:-9);st.squash(6);for(let j=0;j<3;j++){gfx.burst?.(j%2?'petal':'drop',goalP.set(-1.2+1.2*j,1.5+.2*j,-.7),COLOURS[k]);yield* wait(.2);}}
  st.wear(L.bands,1,c);audio.play('flood',{pitch:1.2});for(let i=0;i<9;i++){gfx.burst?.('petal',goalP.set(-1.6+.4*i,2.1,-.6),COLOURS[ALL[i%6]]);yield* wait(.12);}yield* until(()=>!talk.on);yield* wait(1);}
 let ring=9,ringC='green';
 function* bye(){name='bye';look('skin',1);st.lookV(null);st.turn(.16);st.ziki.pose('idle');const c=L.bands[L.bands.length-1];yield* wait(.35);
  // the body goes back to cream, so that the new band can be seen beside the others
  st.wear(L.bands,.9,null,true);st.squash(2);audio.play('blend',{gain:.5,pitch:1.1});line('byeskin');look('band',1.5);st.ziki.pose('talk');yield* wait(.85);newBand=0;st.bandAt(L.bands.length,bandP);audio.play('chime',{gain:.6,pitch:1.25});st.squash(3);yield* until(()=>!talk.on);st.ziki.pose('idle');yield* until(()=>newBand>2.3);
  if(L.skins.length){look('line',1.9);st.turn(-.7);st.lookV(st.line.last.clone());yield* say('byeline');st.lookV(null);yield* wait(.5);}
  look('meet',1.5);st.turn(-1.1);line('bye');st.wear(L.bands,1.6,c);audio.play('blend',{gain:.4,pitch:.9});   // and Ziki takes the colour of the day to bed
  st.ziki.pose('cheer');for(let i=0;i<5;i++){st.spin(i%2?-3.4:3.4);yield* wait(.34);}yield* until(()=>!talk.on);go(ctx.breaking?free():bed());}
 // the visit ends where Ziki does: curled up on the branch in this week's skin. After this there is nothing to win.
 function* bed(){name='end';calm=false;g.glass=0;audio.play('goodbye',{});audio.music?.('sleep',4);gfx.setGrey?.(0,.5);gfx.setMood?.(EVENING,4);look('night',4);st.lookV(null);st.turn(BED);st.ziki.pose('idle');st.nod(-2.4);yield* wait(.7);st.ziki.pose('sleep');rate.night=.34;g.night=1;ui.say(t('l.end'));yield* until(()=>v.night>=1);yield* settle();}
 function* settle(){yield* wait(16);rate.dim=.05;g.dim=.34;yield* wait(9);calm=true;while(true)yield;}
 function* again(){name='again';calm=false;audio.music?.('sleep',3);gfx.setMood?.(EVENING,.1);gfx.setGrey?.(0,.1);look('night',0);st.turn(BED,true);st.ziki.pose('sleep');v.night=g.night=1;yield* wait(1);yield* say('again',null);name='end';yield* settle();}
 // ---------- the sling
 let tongueOn=false;
 function beginPull(){if(pull.on||pull.shot==='hit'||pull.shot&&tm-pull.at<.12)return;if(pull.shot)untangle();
  st.screen(st.dp.p,B);st.screen(goalP.copy(st.dp.p).setX(st.dp.p.x+.34),A);pull.onDrop=Math.hypot(ptr.x-B.x,ptr.y-B.y)<Math.max(58,Math.abs(A.x-B.x)*1.7);pull.on=true;pull.good=false;pull.k=0;g.hand=0;pull.pulls++;hush();}
 function steer(dt){const d=st.dp;
  if(pull.on){st.at(ptr.x,ptr.y,0,pt);st.at(ptr.x0,ptr.y0,0,goalP);let dx=pt.x-goalP.x,dy=pt.y-goalP.y;const len=Math.hypot(dx,dy),max=1.25,s=len>0?max*(1-Math.exp(-len/max*1.25))/len:0;dx*=s;dy*=s;pull.dx=dx;pull.dy=dy;const k=Math.hypot(dx,dy)/max;
   if(Math.floor(k*7)!==Math.floor(pull.k*7))audio.play('mote',{gain:.25,pitch:.7+k});pull.k=k;
   const tx=d.p.x-st.mouth.x,ty=d.p.y-st.mouth.y,tl=Math.hypot(tx,ty),dot=len?(dx*tx+dy*ty)/(Math.hypot(dx,dy)*tl):0;const sg=dot>.25?1:-1;   // pulling back or pointing at it: both are right
   const want=Math.atan2(ty,tx);let a=len?Math.atan2(sg*dy,sg*dx):want,df=Math.atan2(Math.sin(a-want),Math.cos(a-want));const mag=.62+.25*pull.miss;pull.good=k>.2&&(Math.abs(df)<mag||pull.miss>=3);if(pull.good)a=want+df*.25;pull.ang=a;
   goalP.set(st.mouth.x+dx,st.mouth.y+dy,st.mouth.z+.42*Math.min(1,k*2.5));tip.lerp(goalP,1-Math.exp(-22*dt));tip.x+=Math.sin(tm*47)*.012*k;tip.y+=Math.cos(tm*41)*.012*k;tongueOn=true;st.goal.l=clamp(-dx*.2,-.3,.3);st.lookV(d.p);}
  else if(!pull.shot){tip.copy(st.mouth);if(name==='catch')st.goal.l=0;}
  d.hot=damp(d.hot,pull.on&&pull.good?1:tm-pull.call<2.5?.7:0,8,dt);g.aim=pull.on&&pull.k>.12?1:0;if(tongueOn)st.tongue(tip);}
 function shoot(auto){if(name!=='catch')return;if(auto&&pull.shot&&pull.shot!=='hit'&&tm-pull.at>.12)untangle();if(pull.shot)return;pull.at=tm;pull.on=false;st.goal.l=0;tongueOn=true;tip.copy(auto?st.mouth:tip);
  if(auto||pull.good)pull.shot='hit';else if(pull.k<=.2&&pull.onDrop)pull.shot=++pull.taps>1?'hit':'reach';else if(pull.k<=.2){pull.shot=pull.miss>=2?'hit':'short';}else pull.shot='miss';audio.play('release',{pitch:.9+.4*pull.k});}
 // ---------- the screen
 const pokeless=()=>tm-lastPoke>DOZE;
 return{
  get state(){return name;},get stage(){return st;},get data(){return L;},get v(){return v;},get doze(){return doze;},get resting(){return resting;},get ribbon(){return 1-.6*v.dim;},get left(){return L?.mission?todo():0;},get part(){return part;},get boxes(){return boxes;},pull,
  enter(q={}){if(!st){st=createStage(ctx);const V=ctx.THREE.Vector3;pt=new V();tip=new V();goalP=new V();bandP=new V();}
   const S=ctx.save.data;L=ctx.preview?structuredClone(S.little):S.little;L.skins||=[];L.bands||=[];
   round=0;for(const k in v){v[k]=g[k]=0;}rate.dim=.6;rate.night=.5;tm=0;pokes=0;lastPoke=-9;wakeBy=null;answers=0;lastTouch=stateAt=0;lastBreath=-99;stateWas='';doze=calm=false;resting=false;stillT=0;splash.t=9;did.t=deck.t=again3.t=0;tale.length=0;wishT=0;cards=[];pick=-1;chosen=null;ptr.on=false;ptr.seen=-9;pull.on=false;pull.shot=null;tongueOn=false;ring=bloom=newBand=9;talk.on=false;talk.a=0;st.goal.n=st.goal.l=0;st.move.vx=0;
   const now=week();ctx.isNewWeek=!!L.week&&L.week!==now;if(!L.week){L.week=now;save();}
   audio.preload?.(ctx.breaking?['break','once','choose','yes']:['hello','touch','skin','skin0','choose','yes','tick']);gfx.scene.visible=true;st.resize(ui.W,ui.H);st.enter(L.skins);st.line.group.visible=true;worn0=L.lastDay===today()&&!ctx.preview&&!L.mission?L.bands[L.bands.length-1]:null;blush=swap=move=0;st.wear(L.bands,0,worn0);off=ctx.input.on(input);addEventListener('pointermove',hover);addEventListener('pointerdown',touched,true);
   part=-1;lull=0;called=0;ready=false;saidOnce.clear();early.t=0;
   if(L.mission&&!L.mission.left&&!L.mission.over){look('dream',0);st.turn(-1,true);gfx.setMood?.('morning',.1);gfx.setGrey?.(.34,.1);audio.music?.('little',2);go(show());}
   else if(L.mission){look('dream',0);st.turn(-.35,true);st.ziki.pose('sleep');v.dim=g.dim=.6;gfx.setMood?.('morning',.1);gfx.setGrey?.(.6,.1);go((function*(){name='wake';yield* wait(1);go(stir('touch'));})());}
   else if(ctx.breaking&&!ctx.preview)go(breaks());else if(L.lastDay===today()&&!ctx.preview)go(again());else go(meet());},
  exit(){hush();awake(false);off?.();removeEventListener('pointermove',hover);removeEventListener('pointerdown',touched,true);co=null;if(name==='leave')putDown();setRest(false);gfx.scene.visible=true;gfx.setGrey?.(0,.3);st.exit();},
  resize(w,h){if(!st)return;alive();ptr.on=false;if(pull.on)slack();st.resize(w,h);if(shots[shotName])st.shot(shots[shotName](),0);if(st.drop.visible)st.dp.home.set(...skyAt(),0);},
  visible(on){if(!st||!L)return;if(!on){ptr.on=false;if(pull.on)slack();if(name==='leave')putDown();return;}
   lastTouch=tm;alive();
   if(name==='nap'||name==='call'){v.dim=Math.min(v.dim,.86);wakeBy='seen';}else if(name==='leave'&&enough())go(stir('seen'));else if(doze){v.dim=Math.min(v.dim,.62);g.dim=.5;dozeT=0;}else if(name==='end'&&newDay())ctx.go('little');else if(name==='end')lastBreath=tm;},
  update(dt){if(!st)return;tm+=dt;splash.t+=dt;if(blush>0&&(blush-=dt)<=0&&(name==='choose'||name==='chosen'||name==='show'))st.wear(L.bands,.8,worn0);if(name!==stateWas){stateWas=name;stateAt=tm;}
   if(!doze&&waits()&&!talk.on&&!pull.on&&!pull.shot&&(name!=='tell'||held.t===0)&&pokeless()&&tm-Math.max(lastTouch,stateAt)>DOZE)lieDown();if(doze){dozeT+=dt;if(dozeT>30)g.dim=.82;}
   if(talk.on){talk.min-=dt;talk.max-=dt;if(talk.min<=0&&talk.done||talk.max<=0)talk.on=false;}talk.a=clamp(talk.a+(talk.on?dt*5:-dt*3));
   for(const k in v){const r=rate[k]||(k==='cards'||k==='pads'?1.6:2.6);v[k]+=clamp(g[k]-v[k],-dt*r,dt*r);}
   if(!g.phone&&!v.phone)phoneT=0;else phoneT=(phoneT+dt/4.2);cardT+=dt;ring+=dt;bloom+=dt;newBand+=dt;latch.big=Math.max(0,latch.big-dt);latch.small=Math.max(0,latch.small-dt);
   if(!doze&&(name==='meet'||name==='choose'||name==='tell')){if(tm-ptr.seen<2.5)st.lookAt(ptr.x,ptr.y);else st.lookV(null);}
   if(co&&!doze){const c=co,r=c.next(dt);if(r.done&&co===c)co=null;}
   steer(dt);
   // nothing to see or nothing moving: the 3D picture rests and the phone stays cool
   const still=name==='nap'&&v.dim>=1||doze&&dozeT>30&&v.dim>=.82||calm&&tm-lastBreath>6&&v.dim>=g.dim;stillT=still?stillT+dt:0;setRest(still&&stillT>.4);
   if(resting)return;
   st.update(dt);},
  homeAt:'left',homeGo(){if(name==='free')finish(ctx);},
  drawUI(ui,dt){if(!st)return;const G=ui.g,W=ui.W,H=ui.H,u=ui.u,S=ui.safe,w=wide();
   if(v.glass>0)drawGlass(ui);
   if(v.cards>0)drawCards(ui,dt);
   if(v.phone>0){const s=w?Math.min(H*.42,W*.2):Math.min(W*.4,H*.21),a=ease.out(v.phone);G.save();G.globalAlpha=v.phone;phone(ui,w?W*.73:W*.5,(w?H*.42:H*.27)+(1-a)*40,s,phoneT%1,tm);G.restore();}
   if(v.badge>0&&L.mission){const m=deed(L.mission.id);if(m){const o=layout(),s=w?Math.min(H*.3,170):Math.min(W*.27,H*.17),k=s/o.h;card(ui,m,W-S.r-16-o.w*k/2,S.t+16+s/2,o.w,o.h,{rot:.06,scale:k,alpha:v.badge,time:tm,seed:2});}}
   if(v.back>0&&mark(ui,'undo',S.l+(name==='leave'?110:50),S.t+50,deckIcon,t('l.undo'),t('l.other2'),again3,dt,name==='leave'||name==='show'?v.back:Math.min(.7,v.back))){again3.t=0;undo();}
   if(v.wish>0)drawWish(ui,dt);
   if(tale.length&&(name==='tell'||name==='bloom'))drawTale(ui);
   if(v.pads>0)drawPads(ui,dt);
   if(name==='catch')drawAim(ui,dt);
   if(name==='hero'&&move)drawMove(ui);
   if(ring<1.6)rings(ui);
   if(newBand<2.6){st.bandAt(L.bands.length,bandP);st.screen(bandP,A);twinkle(G,A.x,A.y,Math.min(W,H)*.13,newBand,ringC);}
   if(splash.t<3)splats(G,splash.l,splash.t,splash.c);
   if(v.dim>0){G.fillStyle=`rgba(6,6,20,${(.965*smooth(v.dim)).toFixed(3)})`;G.fillRect(0,0,W,H);}
   if(name==='nap'&&v.dim>.55)drawNap(ui);
   if((name==='nap'||doze)&&v.dim>.7){const q=shots[name==='nap'?'dream':shotName]();ember(ui,W*q.rx,H*q.ry,Math.min(W,H)*.42,(v.dim-.7)/.3*.75,tm,L.mission?.colour||'yellow');}
   if(v.deed>0&&L.mission)drawDeed(ui,dt);
   const cy=H-S.b-26*u;if(v.night<.05)caption(ui,talk.s,talk.a*(v.deed>.3&&part>=0&&!mute()?0:name==='sleepy'||name==='call'?1:1-smooth(v.dim*1.2-.2)),(name==='choose'||name==='chosen')&&!w?S.t+34*u:cy);
   if(asleep()&&name!=='nap'){st.screen(st.mouth,A);const z=Math.min(W,H)*.075;zeds(G,A.x+z*.4,A.y-z*.6,z,tm,(name==='end'||name==='again'?smooth(v.night)*(1-.45*v.dim):1));}
   if(v.night>0){night(ui,smooth(v.night)*(1-.5*v.dim),tm,t('l.end'));}
   if(asleep()||name==='call'||name==='again')wayOut(ui);
  }};
 // the call of the moment, large enough to follow from across the room
 // it moves the way the child should; the ring round it closes as the time runs out, and a touch makes Ziki do it too
 function drawMove(ui){const G=ui.g,W=ui.W,H=ui.H,w=wide(),R=w?H*.27:Math.min(W*.36,H*.17),q=tm-moveAt,hit=1-clamp((tm-actAt)/.4),r=R*ease.back(clamp(q/.35))*(1+.035*Math.abs(Math.sin(tm*Math.PI/BEAT/2))+.12*hit),x=w?W*.8:W*.5,y=w?H*.6:H*.735,b=q*Math.PI/BEAT,c=COLOURS[['pink','blue','green'][move-1]];if(r<4)return;
  G.fillStyle='rgba(20,16,40,.3)';G.beginPath();G.arc(x,y+r*.08,r*1.04,0,7);G.fill();G.fillStyle='#fffaf0';G.beginPath();G.arc(x,y,r*1.04,0,7);G.fill();G.lineWidth=r*.12;G.lineCap='round';G.strokeStyle=mix(c,'#ffffff',.7);G.beginPath();G.arc(x,y,r*.98,0,7);G.stroke();const left=1-clamp(q/moveFor);if(left>0){G.strokeStyle=c;G.beginPath();G.arc(x,y,r*.98,-Math.PI/2,-Math.PI/2+Math.PI*2*left);G.stroke();}
  const s=R*1.36,k=r/R,[dx,dy,rot,sx,sy]=ctx.reduced?[0,0,0,1,1]:move===1?[.13*Math.sin(b/4),.07*Math.sin(b/2),.2*Math.sin(b/4),1,1]:move===2?[0,-.05*Math.abs(Math.sin(b/2)),0,1+.07*Math.sin(b),1-.07*Math.sin(b)]:[.02*Math.sin(tm*30)*(Math.sin(tm*2)>.4?1:0),.1*(.5+.5*Math.sin(b/4)),0,1,1];
  G.save();G.translate(x,y);G.beginPath();G.arc(0,0,r*.9,0,7);G.clip();G.scale(k,k);G.translate(dx*s,dy*s);G.rotate(rot);G.scale(sx,sy);stepPic(G,'hero'+move,0,0,s,Math.min(3,Math.ceil(G.canvas.width/W)));G.restore();if(ui.zone('move',x-r,y-r,r*2,r*2,t('say.step.hero'+move),{r}))act();}
 // Ziki's foot on the glass, and now and then a small finger that comes to meet it
 function drawGlass(ui){const w=wide(),W=ui.W,H=ui.H;GP.s=w?H*.27:Math.min(W*.3,H*.18);GP.x=w?W*.74:W*.66;GP.y=w?H*.54:H*.775;const q=(tm*.5)%1,near=smooth(clamp((q-.1)/.35))*(1-smooth(clamp((q-.72)/.2))),hit=q>.42&&q<.72?Math.sin((q-.42)/.3*Math.PI):0,a=ease.out(v.glass);
  paw(ui.g,GP.x,GP.y,GP.s*(.6+.4*ease.back(v.glass)),tm,a,hit);if(tm>2.2)finger((ui.g.save(),ui.g.globalAlpha=a*smooth(clamp(q/.12))*(1-smooth(clamp((q-.8)/.15))),ui.g),GP.x+(1-near)*GP.s*(w?.55:.4),GP.y+(1-near)*GP.s*(w?.75:.22),GP.s*.72,hit),ui.g.restore();}
 // why so pale? In the bubble a drop falls on a pale Ziki, and Ziki is full of colour
 function drawWish(ui,dt){const W=ui.W,H=ui.H,w=wide(),lie=name!=='meet';wishT+=dt;let x,y,r;if(!lie){r=w?H*.2:Math.min(H*.115,W*.24);x=w?W*.235:W*.5;y=w?H*.36:Math.max(ui.safe.t+r+14,H*.205);}else{r=w?H*.15:Math.min(H*.078,W*.17);x=w?W*.46:W*.235;y=w?H*.27:H*.535;}
  const k=ease.back(v.wish);st.screen(st.mouth,A);wish(ui,x,y,r*k,w&&!lie?A.x-W*.09:A.x-(lie?20:0),A.y-(w?H*(lie?.2:.3):H*(lie?.17:.09)),wishT,wishes,v.wish);}
 // what the child tells turns into little drops round Ziki; the two hands gather them
 function drawTale(ui){const G=ui.g,W=ui.W,H=ui.H,w=wide(),p=name==='bloom'?1:held.t/2,mx=W/2,my=w?H*.86:H*.71-Math.min(W*.225,H*.135)*1.12,R=(w?H*.03:W*.034);if(name==='bloom')return;G.save();for(let i=0;i<tale.length;i++){const q=clamp((tm-tale[i])/.5),a=-Math.PI*(1.06-.1625*((i*3)%8)),e=smooth(clamp(p*1.5-.06*i)),x=lerp(W/2+Math.cos(a)*(w?W*.2:W*.41),mx,e),y=lerp((w?H*.47:H*.385)+Math.sin(a)*(w?H*.33:H*.2)+Math.sin(tm*1.7+i*2)*5,my,e);G.globalAlpha=q*(1-smooth(e*1.6-.6));if(q>.02)paintDrop(G,x,y,R*Math.max(.05,ease.back(q))*(1+.12*Math.sin(tm*3+i)),L.mission?.colour||'green',.7);}G.restore();}
 function asleep(){return name==='sleepy'||name==='end'||name==='again'||name==='leave'&&g.wish>0||name==='nap';}
 // the dark: z z z, and a quiet circle that fills with colour while the phone rests. Enough for whoever peeks, nothing to watch
 function drawNap(ui){const G=ui.g,W=ui.W,H=ui.H,c=shade(L.mission?.colour||'yellow'),q=shots.dream(),z=Math.min(W,H),x=W*.5,y=H*(wide()?.4:.4),R=z*.17,a=smooth((v.dim-.55)/.45)*(1-.55*smooth((tm-stateAt-60)/60)),k=share(D());
  G.save();G.lineCap='round';G.lineWidth=z*.022;G.globalAlpha=a*.2;G.strokeStyle='#fff3d8';G.beginPath();G.arc(x,y,R,0,7);G.stroke();if(k>0){G.globalAlpha=a*.7;G.strokeStyle=c.hex;G.beginPath();G.arc(x,y,R,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,k));G.stroke();}G.globalAlpha=a*.75;ui.text(t('l.min',{n:mins(todo())}),x,y+1,{size:z*.052,weight:600,align:'center',color:'#fff3d8',max:R*1.6});G.restore();
  zeds(G,W*q.rx+z*.08,H*q.ry-z*.1,z*.095,tm,a*.9);}
 // the recipe card over Ziki; asleep it shows the way until the end of the nap, with two small marks for the grown-up
 function drawDeed(ui,dt){const W=ui.W,H=ui.H,S=ui.safe,w=wide(),a=v.deed,nap=name==='sleepy'||name==='nap',x=w?S.l+(W-S.l-S.r)*.35:Math.max(S.l,(W-560)/2,0)+9,pw=w?Math.min(W-S.r-12-x,780):Math.min(W-S.l-S.r-18,560),top=S.t+(w?10:92),ph=(w?H-S.b-(H<460?44:60)*Math.min(1.2,ui.u):H*.66)-top;
  const box=recipe(ui,t,{id:L.mission.id,x,y:top,w:pw,h:ph,on:part===0&&talk.on,time:tm,alpha:a,ring:nap?share(D()):null,colour:L.mission.colour,label:nap?t('l.minute',{n:mins(todo())}):''});
  if(a>.9&&(name==='show'||name==='sleepy'))if(ui.zone('hear',...box,t('l.hear')+'. '+t('say.do.'+doing()),{r:24}))tellDeed();
  if(v.go>0){const r=Math.min(w?H*.15:W*.14,64)*ease.back(v.go),tx=w?S.l+(x-S.l)*.5:W-S.r-r-16,ty=w?H-S.b-r-22*ui.u:H-S.b-r-58*ui.u;if(r>4){tick(ui,tx,ty,r,ui.isDown('go'),tm);if(name==='show'&&v.go>.8&&ui.zone('go',tx-r,ty-r,r*2,r*2,t('l.ready')))ready=true;}}
  const l=name==='sleepy'?a:0,y=S.t+50;if(mark(ui,'other',S.l+110,y,deckIcon,t('l.other'),t('l.other2'),deck,dt,l)){deck.t=0;go(other());}else if(mark(ui,'did',w?S.l+205:W-S.r-50,y,doneIcon,t('l.early'),t('l.early2'),did,dt,l))already();}
 // upright: two cards above and one below, so each picture is as big as a hand. sideways: three in a row beside Ziki
 // the one being listened to grows, its two neighbours fold into a small fan: that fan is the way back
 function layout(){const W=ui.W,H=ui.H,S=ui.safe,w=wide(),o=LAY;
  if(w){const x0=Math.max(W*.335,S.l+W*.3),x1=W-S.r-W*.025,y0=S.t+H*.065,y1=H-S.b-56*ui.u-H*.04,g=W*.016,cw=Math.min((x1-x0-2*g)/3,(y1-y0)*.8),ch=Math.min(cw*1.3,y1-y0),mx=(x0+x1)/2,my=(y0+y1)/2;o.h=Math.min(y1-y0,(x1-x0)*.54*ch/cw);o.w=o.h*cw/ch;o.s=ch/o.h;for(let i=0;i<3;i++){o.x[i]=mx+(i-1)*(cw+g);o.y[i]=my;}
   o.r=Math.max(46,Math.min(66,H*.12));o.bx=x0+o.w/2;o.by=my;o.nx=o.bx+o.w/2+16;o.nw=x1-o.nx;o.tx=x1-o.r-2;o.ty=y1-o.r-2;o.z=Math.max(92,Math.min(132,H*.24));o.fx=Math.min(o.nx+o.z/2,o.tx-o.r-o.z/2-4);o.fy=o.ty;o.ny=my-o.h/2;o.nh=o.ty-o.r-14-o.ny;}
  else{const x0=S.l+W*.03,x1=W-S.r-W*.03,y0=H*.425,y1=H-S.b-12,g=Math.min(16,W*.03),c=Math.min((x1-x0-g)/2,(y1-y0-g)/2),mx=W/2,yb=H*.37;o.r=Math.max(48,Math.min(70,W*.12));o.nh=Math.max(58,66*ui.u);o.w=o.h=Math.min((x1-x0)*.8,y1-yb-o.r*.9-o.nh);o.s=c/o.w;const my=(y0+y1)/2;o.x[0]=mx-(c+g)/2;o.x[1]=mx+(c+g)/2;o.x[2]=mx;o.y[0]=o.y[1]=my-(c+g)/2;o.y[2]=my+(c+g)/2;
   o.bx=mx;o.by=yb+o.h/2;o.tx=Math.min(x1-o.r+4,mx+o.w/2-o.r*.3);o.ty=yb+o.h-o.r*.2;o.z=Math.max(94,Math.min(140,W*.25));o.fx=Math.max(x0+o.z/2-6,mx-o.w/2+o.z*.24);o.fy=o.ty;o.nw=Math.min(x1-x0,560);o.nx=mx-o.nw/2;o.ny=Math.min(y1-o.nh,yb+o.h+o.r*.9);}
  return o;}
 function drawCards(ui,dt){const H=ui.H,o=layout(),w=wide(),live=name==='choose'&&!doze&&!swap;pickT=clamp(pickT+dt*(pick>=0&&name!=='back'?3.3:-4));const pk=smooth(pickT),show=pick>=0?pick:last,small=o.z*.62/Math.max(o.w,o.h);
  if(name==='chosen')chT=Math.min(1,chT+dt*1.6);else if(name==='choose')chT=0;const gone=1-v.cards,away=(gone+chT*2)*H*.7;
  const one=i=>{const m=cards[i],k=ease.back(clamp((cardT-.17*(i+1))/.55));let x=o.x[i],y=o.y[i]+(1-k+smooth(swap&&(swap-1)*1.2))*H*.7+Math.sin(tm*1.5+i*2)*3,sc=o.s,rot=(i-1)*(w?.035:.05)+Math.sin(tm*.9+i)*.008,on=0,al=1;const big=i===show;
   if(pk>0&&big){x=lerp(x,o.bx,pk);y=lerp(y,o.by,pk);sc=lerp(sc,1,pick>=0?ease.back(pickT):pk);rot*=1-pk;on=pk;}
   else if(pk>0){const e=i>show?i-1:i;x=lerp(x,o.fx+(e-.5)*o.z*.34,pk);y=lerp(y,o.fy-o.z*.05+e*o.z*.05,pk);sc=lerp(sc,small*(ui.isDown('back')?.94:1),pk);rot=lerp(rot,(e-.5)*.32,pk);}
   if(name==='chosen'||name==='leave'){if(big){y-=gone*H*.1;al=v.cards;sc*=1+.12*Math.sin(gone*Math.PI);}else y+=away;}
   card(ui,m,x,y,o.w,o.h,{rot,time:tm,seed:i*2+1,on,alpha:al,scale:sc*(ui.isDown('card'+i)?.95:1)});const W2=o.w*sc,H2=o.h*sc;
   if(live&&pick<0&&pickT<=.02&&k>.8&&ui.zone('card'+i,x-W2/2,y-H2/2,W2,H2,t(m.title)))hear(i);
   if(live&&pick===i&&pickT>=1&&ui.zone('card'+i,x-W2/2,y-H2/2,W2,H2,t(m.title)+'. '+t('l.again'))&&cardT-pickAt>.5){pickAt=cardT;st.nod(-2);audio.play('chime',{gain:.35,pitch:1.2});mline(m);}};
  const low=pk>.5;if(low&&show>=0)one(show);for(let i=0;i<3;i++)if(!(low&&i===show))one(i);
  if(show>=0&&pk>0){const G=ui.g,b=smooth(pk*2-1)*v.cards*(name==='chosen'?1-chT:1);if(b>0){G.save();G.globalAlpha=b;backBadge(G,o.fx-o.z*.27,o.fy+o.z*.3,o.z*.2,ctx.i18n.rtl());G.restore();note(ui,t(cards[show].line),t('l.grown'),o.nx,o.ny,o.nw,o.nh,b);}
   if(live&&pick>=0&&pickT>=1&&ui.zone('back',o.fx-o.z/2,o.fy-o.z/2,o.z,o.z,t('l.back'))){last=pick;pick=-1;g.tick=0;hush();audio.play('swing',{gain:.35});st.nod(-1.5);}}
  // three others: only while nothing is picked, so it is never in the way of the green button
  const mk=(1-pk)*v.cards*(name==='choose'?1-clamp(swap-1):0)*smooth(clamp((cardT-.8)*2));if(mk>.02){const S=ui.safe,r=w?Math.min(44,H*.115):Math.min(40,ui.W*.1),x=w?S.l+r+16:Math.min(ui.W-S.r-46,(o.x[2]+o.w*o.s/2+ui.W-S.r)/2+2),y=w?H-S.b-r-14:o.y[2]+o.h*o.s*.16;ui.g.save();ui.g.globalAlpha=mk;more(ui.g,x,y,r,tm,ui.isDown('more'));ui.g.restore();
   if(live&&pick<0&&mk>.9&&ui.zone('more',x-44,y-44,88,88,t('l.more'))){swap=1;hush();audio.play('swing',{gain:.45,pitch:1.2});st.squash(-3);st.spin(5);}}
  if(v.tick>0&&show>=0){const r=o.r*ease.back(v.tick);if(r>4){tick(ui,o.tx,o.ty,r,ui.isDown('tick'),tm);if(live&&pick>=0&&ui.zone('tick',o.tx-o.r,o.ty-o.r,o.r*2,o.r*2,t('l.tick'))&&cardT-pickAt>.6)chosen=cards[pick];}}}
 function hear(i){st.wear(L.bands,.35,cards[i].colour);blush=1.5;pick=last=i;pickT=.05;pickAt=cardT;g.tick=1;st.nod(-2.5);st.squash(-1.8);audio.play('chime',{gain:.5,pitch:1+.15*i});mline(cards[i]);}
 function mline(m){hush();line('do.'+short(m.id));}
 function drawPads(ui,dt){const W=ui.W,H=ui.H,S=ui.safe,w=wide(),c=L.mission?.colour||ringC,k=ease.back(v.pads),r=w?Math.min(H*.27,W*.14):Math.min(W*.225,H*.135),yy=w?H*.52:H*.71,xl=w?S.l+r+W*.045:W*.27,xr=w?W-S.r-r-W*.045:W*.73,rs=r*.9;
  const live=name==='tell'&&v.pads>.7&&!doze;let a=false,b=false;
  if(live){if(ui.zone('big',xl-r,yy-r,r*2,r*2,t('l.big'),{hold:true,r}))latch.big=6;if(ui.zone('small',xr-r,yy-r,r*2,r*2,t('l.small'),{hold:true,r}))latch.small=6;
   const da=ui.isDown('big'),db=ui.isDown('small');if(!ctx.touch){if(da)latch.big=6;if(db)latch.small=6;}a=da||latch.big>0;b=db||latch.small>0;
   if(a&&!pa){audio.play('blend',{pitch:.8});st.squash(-1.5);}if(b&&!pb){audio.play('blend',{pitch:1.2});st.squash(-1.5);}pa=a;pb=b;
   const was=held.t;held.t=clamp(held.t+(a&&b?dt:-dt*1.6),0,2);if(Math.floor(held.t*4)>Math.floor(was*4))audio.play('mote',{gain:.4,pitch:.8+held.t*.4});
   if(mark(ui,'other',S.l+50,S.t+50,deckIcon,t('l.other'),t('l.other2'),deck,dt,v.pads)){deck.t=0;go(other());return;}}
  const p=held.t/2,G=ui.g;
  if(p>0&&name==='tell'){const mx=W/2,my=w?H*.86:yy-r*1.12;G.save();G.globalAlpha=.9;for(const [x,sg] of [[xl+r*.8,1],[xr-r*.8,-1]])for(let i=0;i<7;i++){const q=((tm*1.1+i/7)%1);if(q<p*1.3)paintDrop(G,lerp(x,mx,q),lerp(yy,my,q)-Math.sin(q*Math.PI)*r*.5,r*.07*(1+q),c);}paintDrop(G,mx,my,r*.34*p*(1+.06*Math.sin(tm*12)),c,p);G.restore();}
  if(name==='bloom'){const mx=W/2,my=w?H*.86:yy-r*1.12,q=clamp(bloom/.7);paintDrop(G,mx,my-ease.inOut(q)*H*1.1,r*.34*(1+q*.4),c,1);}
  const pop=name==='bloom'?1+.12*Math.sin(clamp(bloom/.3)*Math.PI):1;pad(ui,xl,yy+(1-k)*H*.3,r*k*pop,r*1.55,c,{on:a||name==='bloom',p,time:tm,flip:-1,seed:1});pad(ui,xr,yy+(1-k)*H*.3,rs*k*pop,r*.98,c,{on:b||name==='bloom',p,time:tm,flip:1,seed:3});}
 function drawAim(ui,dt){const G=ui.g,c=L.mission?.colour||'green',hex=COLOURS[c];st.screen(st.mouth,A);st.screen(st.dp.p,B);const u=ui.u;
  if(v.aim>0){st.screen(tip,ptA);const dx=Math.cos(pull.ang),dy=-Math.sin(pull.ang),far=Math.hypot(B.x-A.x,B.y-A.y);pointLine(G,A.x+dx*18,A.y+dy*18,A.x+dx*(pull.good?far-30*u:far*.75),A.y+dy*(pull.good?far-30*u:far*.75),7,tm,pull.good?hex:'#b9b4cc',v.aim);
   G.globalAlpha=.55*v.aim;G.lineWidth=4;G.strokeStyle='#fff';G.beginPath();G.arc(ptA.x,ptA.y,(30+6*Math.sin(tm*9))*u,0,7);G.stroke();G.globalAlpha=1;}
  if(v.hand>.02&&!pull.on&&!pull.shot){const q=(tm*.42)%1,pl=smooth(clamp((q-.15)/.45)),go=q>.66;let dx=A.x-B.x,dy=A.y-B.y;const l=Math.hypot(dx,dy)||1,R=Math.min(120*u,Math.min(ui.W-30-A.x,A.x-26)/(Math.abs(dx/l)||1),Math.max(40,(ui.H-70*u-A.y)/(Math.abs(dy/l)||1)));dx=dx/l*R;dy=dy/l*R;const a=v.hand*smooth(clamp(q/.1))*(go?1-smooth((q-.66)/.16):1);
   G.save();G.globalAlpha=a;const x=A.x+dx*pl,y=A.y+dy*pl;if(!go){G.lineCap='round';G.lineWidth=15*u;G.strokeStyle='#ff7d92';G.beginPath();G.moveTo(A.x,A.y);G.lineTo(x,y);G.stroke();G.fillStyle='#ff9bab';G.beginPath();G.arc(x,y,12*u,0,7);G.fill();}else{const f=smooth(clamp((q-.66)/.09));G.globalAlpha=v.hand*(1-smooth((q-.76)/.14));G.lineCap='round';G.lineWidth=11*u;G.strokeStyle='#ff7d92';G.setLineDash([2,16*u]);G.beginPath();G.moveTo(A.x,A.y);G.lineTo(lerp(A.x,B.x,f),lerp(A.y,B.y,f));G.stroke();G.setLineDash([]);G.globalAlpha=a;}
   finger(G,x,y,92*u,go?0:1);G.restore();}}
 function rings(ui){const G=ui.g;st.screen(st.mouth,A);const s=shade(ringC),R=Math.hypot(ui.W,ui.H);for(let i=0;i<3;i++){const q=clamp((ring-i*.16)/1.1);if(q<=0||q>=1)continue;G.globalAlpha=(1-q)*.55;G.lineWidth=(1-q)*46*ui.u+2;G.strokeStyle=i%2?s.deep:s.hex;G.beginPath();G.arc(A.x,A.y,ease.out(q)*R*.8,0,7);G.stroke();}G.globalAlpha=1;}
};
const ptA={x:0,y:0};
