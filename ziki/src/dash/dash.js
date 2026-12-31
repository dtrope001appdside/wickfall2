// The temple run: the screen. It starts at a touch, hands the four moves to the rules (run.js), tells the picture, the sounds and the words
// what happened, and starts again at once.
import {createKit,CREAM,AMBER,slide as ease1} from '../field/kit.js';
import {FONT} from '../core/ui.js';
import {today} from '../core/save.js';
import {rtl} from '../core/i18n.js';
import {clamp,smooth,damp} from '../core/util.js';
import {phone} from '../core/rest.js';
import {STEP,FULL,createRun,gentle} from './run.js';
import {createQuest} from './quest.js';
import {createView} from './view.js';
import {createDashHud} from './hud.js';
import {createSheets,OPENS,ARMED} from './fx/sheets.js';
import {createSheets as realSheets} from '../rush/sheets.js';
import {createSound} from './sound.js';
import {WORLDS,ASK,bit,there,laneX} from './path.js';
import * as THREE from 'three';
import {U} from '../gfx/shade.js';
import {TRIP} from '../rush/rush.js';
import {care,used,spend as gifts} from '../care/state.js'; import {thought} from '../care/art.js';
const HUES=['green','pink','blue','violet','coral','yellow'];
export default ctx=>{const{ui,t,input,audio}=ctx,K=createKit(ctx),hud=createDashHud(ctx,K),SH=realSheets(ctx,K),sheets=createSheets(ctx,K,hud.ink,hud,SH);
 let bench=null,mode='off',R=null,view=null,snd=null,off=null,T=0,acc=0,slow=0,slowK=1,res=null,paused=false,I={},touch=new Map(),runs=0,still=0,seedNext=null,hint=null,intro=0,held=false,quest=null,beat=0,eased=-1,ease=0;
 // the sheets: what the keys have chosen, where the run starts (null: the newest world), what is left of 3-2-1, the picture moved up for a sheet
 let tale=false,showT=0,moment=null,snapIn=0,snapK=0,rode=0,sel='go',from=null,settle=0,count=0,leaving=false,lift=0,aims=[],M=null,page=0,paw1=0,gift=0,goOn=false;const spot=new THREE.Vector3();
 const D=()=>{const d=ctx.save.data;d.dash||={best:0,score:0,worlds:0,told:0};return d.dash;},Q=()=>ctx.save.data.rush,W=()=>ctx.save.data.wild,write=()=>{if(!ctx.preview)ctx.save.write();};
 // the same outings a day as the other running games
 const open=()=>ctx.preview||Q().day===today()&&Q().left>0,allowed=()=>open()||W().lastDay!==today()||(W().runsToday||0)<(ctx.save.data.grown.perDay||2);
 const spend=()=>{if(ctx.preview||open())return;const w=W(),d=today();if(w.lastDay!==d){w.lastDay=d;w.runsToday=0;}w.runsToday++;Q().day=d;Q().left=TRIP;write();};
 const seed=()=>seedNext??(Math.floor(Math.random()*1e9));
 let madeFor='';/* the quality the stage was built for: when the short look at the card chooses another one, it is built anew, behind the ready sheet or with the next run */
 function ready(p={}){keep();R=createRun(seed(),{world:+(p.world??home()),fresh:gentle(D().best,D().told),flips:D().flips||0,runs:(D().flips||0)<2?0:D().runs||0, /* mastery is for whoever knows the shift */relics:relics(),mems:D().mems,golden:D().gold===1,look:lookId(),trail:quest?.look?.trail,gift:!D().gift,missed:D().missed||0});quest?.start?.(R);if(view&&madeFor!==ctx.gfx.quality){view.dispose();view=null;}madeFor=ctx.gfx.quality;if(view)view.reset(R);else view=createView(ctx,R,{hue:HUES[runs%6]});wear();beat=0;eased=-1;ease=0;gift=0;madeAt=clock;snd||=createSound(ctx);hud.reset();mode='ready';T=0;tale=turned=false;showT=2.5;moment=null;snapIn=snapK=0;sel='go';settle=count=0;aims=[];touch.clear();M=null;res=null;paw1=0;paused=held=false;acc=0;slow=0;slowK=1;I={};ctx.gfx.setGrey(0,0);}
const leave=(n,p={})=>{if(leaving)return;leaving=true;ctx.go(n,p);};
 function go(){if(leaving)return;if(!allowed()){leave('rush');return;}spend();if(mode!=='ready'||settle>0)ready();const lit=turned||clock-shownAt<CALMLY;R.then=turned=false;if(lit)R.showed();view.dark=lit; /* it has just turned: no promise, and a breath before the next turn */R.mix=0;mode='run';T=0;intro=1;runs++;D().runs=(D().runs||0)+1;snd.start(R);view.beasts.event?.({k:'start'},R);view.fx.event?.({k:'start'},R,view);hud.say(t('d.w'+R.sec.world),{d:1.5,p:4});cared();}
 // what caring for Ziki is good for: washed, a shield; played with, a magnet; fed and watered, a fuller fire; rested, a better start. A run uses it up
 function cared(){if(ctx.preview)return;const l=gifts(ctx.save.data);if(!l.length)return;const has=w=>l.includes(w);if(has('muddy'))R.shield=1;if(has('bored'))R.magnet=12;R.charge=Math.min(FULL-20,(has('hungry')?55:0)+(has('thirsty')?55:0));if(has('sleepy')){R.mult=Math.max(R.mult,3);R.best=Math.max(R.best,R.mult);}write();}
 // and what the run does to Ziki: a tumble is muddy, a long way makes hungry, a very long one tired
 const tired=()=>{if(ctx.preview)return;const m=R.d;if(m<120&&!R.slips)return;used(ctx.save.data,...(R.slips?['muddy']:[]),...(m>1200?['sleepy']:[]),m>300?'hungry':'thirsty');};
 // a run that is stopped in the middle keeps what it has earned
 const best=()=>{const d=D();d.best=Math.max(d.best,Math.floor(R.d));d.score=Math.max(d.score,Math.floor(R.score));d.worlds=Math.max(d.worlds,R.worlds);},keep=()=>{if(mode==='off'||mode==='ready'||!R||R.over)return;best();quest?.leave?.();write();};
 // the chosen look on Ziki
 const wear=()=>{if(view.look2){view.look2(R);return;}const o=quest?.look;if(!o?.hex)return;view.Z.setSkin(o.hex,0);view.Z.setBands([0,1,2,3,4].map(i=>o.bands[i]||null));};
 const pause=()=>{if(mode!=='run'||R.over)return;count=0;goOn=false;held=false;touch.clear();I={};if(paused)return;paused=true;snd?.pause?.(true);write();},resume=()=>{if(!paused||count)return;goOn=clock-stopAt<CALMLY; /* the sheet never comes and goes faster than that: too early a wish waits a moment */if(!goOn){count=1;stopAt=clock;}};
 // the promise: while the sheet waits, the world behind it turns over now and then, and at once when X is pressed
 let turned=false,clock=0,shownAt=-9,madeAt=-9,taleAt=-9,stopAt=-9;const CALMLY=.6; /* seconds between two great changes of the picture that a hammered key could ask for */
 const show=loud=>{if(clock-shownAt<CALMLY)return;shownAt=clock;showT=0;turned=!turned;if(view?.flipShow)view.flipShow();else if(R)R.then=turned; /* the picture follows R by itself */if(loud)audio.play?.(turned?'d.flipup':'d.flipdn',{gain:.7});};
 const openTale=()=>{if(clock-taleAt<CALMLY)return;taleAt=clock;tale=true;page=quest?.second?1:0;};
 // the best moment: one small picture, taken right after it is drawn. k: how great the moment is
 const catchIt=(k,wait)=>{if(k>=snapK){snapK=k;snapIn=wait;}},grab=()=>{try{const w=document.getElementById('world'),W=Math.min(1280,w.width),c=moment||document.createElement('canvas');c.width=W;c.height=Math.round(W*w.height/w.width);const g=c.getContext('2d');g.drawImage(w,0,0,c.width,c.height);moment=g.getImageData(c.width>>1,c.height>>1,1,1).data[3]?c:null;if(moment)c.w=R.sec.world;}catch{moment=null;}};
 const lookId=()=>D().look??model().looks[0]?.id,know=()=>D().know||=(n=>({jump:n,slide:n,lane:n,turn:n}))(D().told>=3?3:0),relics=()=>D().relics||[0,0,0,0,0,0];
 // the worlds a run may start in, and the one that is chosen now
 const worlds=()=>{const l=quest?.worlds?.()||[];return l.length?l:[0];},home=()=>{const l=worlds();return l.includes(from)?from:l[l.length-1];};
 // a picture can be saved where the browser takes files: not in the app, and not in a frame that forbids it. A frame of somebody else tells nothing: there it is offered, and the words only say where to look
 const framed=()=>{try{return window.top!==window.self;}catch{return true;}},canSave=()=>{if(phone.app)return false;if(!framed())return true;if(window.origin==='null')return false;try{const b=window.frameElement?.sandbox;return!(b?.length&&!b.contains('allow-downloads'));}catch{return true;}};
 // what the sheets show; asked for once, and again when something has changed
 const model=()=>M||={goals:quest?.goals?.()||[],looks:quest?.looks?.()||[],relics:quest?.second?quest.mems:relics(),second:!!quest?.second,stars:quest?.stars||[],worlds:[...worlds()].sort((a,b)=>a-b),bank:Math.floor(D().bank||0),learn:know().jump<3||know().slide<3||(D().flips||0)<2,save:canSave()};
 function world(d){const l=[...worlds()].sort((a,b)=>a-b);if(l.length<2)return;from=l[(l.indexOf(home())+(rtl()?-d:d)+l.length)%l.length];settle=Math.max(.25,CALMLY-(clock-madeAt));audio.play?.('ui.down');}
 // what the arrow down steps through: Run, More games, the relics' story, the looks. On the looks left and right choose one
 const put=()=>model().looks.filter(o=>o.open),downs=()=>['go','more',...(ctx.preview?[]:['care']),...(model().relics.length===6?['story']:[]),...(put().length>1?['look']:[])];
 function look(d){const l=put();if(l.length>1)dress(l[(l.findIndex(o=>o.id===lookId())+(rtl()?-d:d)+l.length)%l.length].id);}
 function dress(id){if(!quest?.pick)return;quest.pick(id);M=null;R.look=lookId();R.trail=quest.look?.trail||'none';wear();audio.play?.('ui.tap');write();}
 function ask(k){if(mode==='ready'){if(T>.35)go();return;}if(mode==='run'&&!paused)I[k]=true;}
 // straight back into the run, as long as today has runs left. Without them the sheet says so, and the way leads to the kind end
 function again(){if(!allowed()){leave('rush');return;}mode='over';go();}
 function key(c){const k={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',Space:'jump',ArrowDown:'down',KeyX:'power',Enter:'ok',NumpadEnter:'ok'}[c];if(!k)return;if(c==='ArrowDown')held=true;
  if(mode==='ready'){if(tale&&!leaving&&(k==='left'||k==='right')&&quest?.second){page=1-page;audio.play?.('ui.down');return;}if(T<=.35||leaving||tale)return;if(k==='left'||k==='right')(sel==='look'?look:world)(k==='left'?-1:1);else if(k==='down'){const l=downs();sel=l[Math.min(l.indexOf(sel)+1,l.length-1)];}else if(k==='power')show(true);else if(sel!=='go'){if(c==='ArrowUp'){const l=downs();sel=l[Math.max(0,l.indexOf(sel)-1)];}else if(sel==='look')go();else if(sel==='story')openTale();else leave(sel==='care'?'care':'rush');}else go();return;}
  if(mode==='run'&&R.over){if(res.t>=OPENS+ARMED&&(c==='Space'||k==='ok'))again();return;}if(k!=='ok')ask(k==='power'?'flip':k);}
 // ---- a finger. One swipe is one move: after it the finger must rest, or clearly change its direction, before it counts again. A touch that has swiped is never a tap
 const way=(x,y)=>Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):y<0?'jump':'down',AX={right:[1,0],left:[-1,0],jump:[0,-1],down:[0,1]};
 function finger(type,e){if(type==='down'){touch.set(e.id,{x:e.x,y:e.y,sx:e.x,sy:e.y,px:e.x,py:e.y,t:T,far:0,dir:null,still:T,did:false});return;}const q=touch.get(e.id);if(!q)return;if(type==='up')touch.delete(e.id);if(e.cancel)return;
  const m=Math.max(22,Math.min(ui.W,ui.H)*.055),mx=e.x-q.px,my=e.y-q.py;q.far=Math.max(q.far,Math.hypot(e.x-q.sx,e.y-q.sy));
  if(q.dir){ // it has acted: resting a moment makes it ready again, going on in the same way carries the starting point along
   if(T-q.still>.09){q.dir=null;q.x=q.px;q.y=q.py;}else if((mx||my)&&way(mx,my)===q.dir){q.x=e.x;q.y=e.y;}}
  if(Math.hypot(e.x-(q.rx??q.px),e.y-(q.ry??q.py))>4){q.still=T;q.rx=e.x;q.ry=e.y;}q.px=e.x;q.py=e.y;
  const dx=e.x-q.x,dy=e.y-q.y,w=way(dx,dy),l=Math.max(Math.abs(dx),Math.abs(dy)),s=Math.min(Math.abs(dx),Math.abs(dy));let need=m;
  if(q.dir){const a=AX[q.dir],b=AX[w];if(w===q.dir)return;need=a[0]===-b[0]&&a[1]===-b[1]?m*1.2:s<l*.6?m*1.4:1e9;}
  else if(type==='up'&&!q.did&&T-q.t<.2)need=14; // a quick flick that ends before it is long
  if(l>=need){ask(w);q.dir=w;q.did=true;q.x=e.x;q.y=e.y;q.still=T;}
  else if(type==='up'&&!q.did&&q.far<10&&T-q.t<.35)ask('flip');}
 function listen(type,e){if(type==='keyup'){if(e.code==='ArrowDown')held=false;}else if(type==='key')key(e.code);else if(mode==='run'&&!paused&&!R.over)finger(type,e);else touch.delete(e.id);}
 // ---- short words for what is still new: until three of a kind have been passed
 const learn=k=>{const n=know();if(n[k]<3)n[k]++;};
 function teach(){hint=null;
  // a wall that only a stomp breaks: said until it has been done twice
  if(!R.over&&R.ride>0&&R.wall?.ready&&R.wall.sec<1.35&&(D().stomps||0)<2){hint={k:'up',stomp:true,s:t(ctx.touch?'d.s.stomp':'d.t.stomp')};aims=[];return;}
  // the shift: said by the lesson, by whoever has missed one, and for the first few times
  if(!R.over&&R.forced&&R.ride<=0&&R.grab<=0&&(R.teach||R.blaze<=0&&!R.forced.o.lesson&&R.forced.sec<1.1&&(R.miss>0||(D().flips||0)+R.flips<6))){hint={k:'x',flip:true,s:t(ctx.touch?'d.s.flip':'d.t.flip')};aims=[];return;}
  if(R.over||R.ride>0||R.blaze>0||R.rage>0||R.grab>0){aims=[];return;}for(const a of aims)if(a.o.done&&!a.o.hit&&(a.k==='lane'||a.o.lanes&bit(R.lane)))learn(a.k);aims=aims.filter(a=>!a.o.done&&!a.o.hit);const n=know(),say=(k,way,d)=>hint={k:way,s:t((ctx.touch?'d.s.':'d.t.')+k,{d:d?t('d.'+d):''})};if(n.jump+n.slide+n.lane+n.turn>=12)return;
  if(R.sec.turn&&R.sec.turn!==2&&R.open){if(!R.call&&n.turn<3){const d=R.sec.turn>0?'right':'left';say('turn',d,d);}return;}
  const o=R.sec.obs.find(o=>!o.done&&!o.hit&&there(o,R.then)&&o.d>R.d&&o.lanes&bit(R.lane));if(!o||o.force||o.paw||o.d-R.d>R.v*1.5)return; /* before a trap only X helps: no word of jumping */const a=ASK[o.kind],k=o.kind==='gap'?'jump':a==='dodge'?'lane':a;if(!aims.some(q=>q.o===o))aims.push({o,k});if(n[k]>=3)return;
  if(k!=='lane'){say(k,k==='jump'?'up':'down');return;}
  const shut=l=>R.sec.obs.some(q=>!q.done&&there(q,R.then)&&Math.abs(q.d-o.d)<2.5&&q.lanes&bit(l)&&(ASK[q.kind]==='dodge'||q.kind==='gap')),l=[0,1,2].filter(l=>!shut(l)).sort((x,y)=>Math.abs(x-R.lane)-Math.abs(y-R.lane))[0];if(l!=null&&l!==R.lane){const d=l>R.lane?'right':'left';say('lane',d,d);}}
 // the end as a picture file on this device: the scene as it stands, with the metres and the world. Nothing is sent
 function snap(){try{const w=moment||document.getElementById('world'),k=moment?1:Math.min(1,1920/Math.max(w.width,w.height)),c=document.createElement('canvas'),W=c.width=Math.round(w.width*k),H=c.height=Math.round(w.height*k),g=c.getContext('2d'),z=Math.min(W,H)*.13;g.drawImage(w,0,0,W,H);const l=g.createLinearGradient(0,H-z*2.6,0,H);l.addColorStop(0,'rgba(4,20,28,0)');l.addColorStop(1,'rgba(4,20,28,.85)');g.fillStyle=l;g.fillRect(0,H-z*2.6,W,z*2.6);g.textAlign='center';g.textBaseline='middle';g.direction=rtl()?'rtl':'ltr';const word=(s,y,q,h)=>{g.font=`700 ${q}px ${FONT.title}, sans-serif`;g.lineJoin='round';g.lineWidth=q*.2;g.strokeStyle='#10202c';g.strokeText(s,W/2,y);g.fillStyle=h;g.fillText(s,W/2,y);};word(t('d.m',{n:res.m}),H-z*1.25,z,'#ffd23f');word(t('d.title')+' · '+t('d.w'+(moment?.w??R.sec.world)),H-z*.42,z*.36,'#fff3d8');
  const mine=res;c.toBlob(b=>{if(!b)return;try{const a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=`guardian-run-${mine.m}m.png`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),9000);mine.saved=framed()?'d.look4':'d.saved';}catch{}},'image/png');}catch(e){}}
 const won=l=>{if(l)for(const q of l){M=null;happen({k:'goal',text:q.text});}};
 function happen(e){const g=ctx.gfx,done=e.k==='goal'?null:quest?.event?.(e,R);if(e.k==='relic'&&quest?.relicCount)hud.tell(e.text=t(e.mem?'d.me'+e.w:'d.st'+(quest.relicCount-1))); // the line of the story
  snd.event(e,R);view.fx.event?.(e,R,view);view.beasts.event?.(e,R,view);view.props.event?.(e,R,view);hud.event(e);
  if(e.k==='turn'){view.kick(.35);if(!e.late)learn('turn');}else if(e.k==='near'){hud.say(t('d.close'),{p:1,size:32,hex:'#8ff0ff',d:.5});view.kick(.3);} // no slowing down: a close call is a push forward
  else if(e.k==='mult'){hud.pop();}
  else if(e.k==='slip'){g.shake(.6);slow=Math.max(slow,.16);hud.say(t(R.wound?'d.wound':'d.slip'),{hex:R.wound?'#ff8a6a':'#ffb0a0',d:R.wound?1.5:.8,p:6});}
  else if(e.k==='blaze'){view.kick(1);g.shake(.3);hud.say(t('d.blaze'),{hex:'#ffb03a',d:.9,p:4});}else if(e.k==='smash')g.shake(e.ride?.4:.25);
  else if(e.k==='flip'){if(e.auto!=='ride')view.kick(.3);if(e.auto==='gift'){gift=1.5;D().gift=1;write();}}
  else if(e.k==='reachgone'){if((D().missed||0)!==e.lost){D().missed=e.lost;write();}}
  else if(e.k==='stomp')view.kick(.5);else if(e.k==='slam'){view.kick(1);g.shake(e.wall?.95:.7);if(e.wall){slow=Math.max(slow,.1);if((D().stomps||0)<2){D().stomps=(D().stomps||0)+1;write();}}}
  else if(e.k==='perfect'){slow=Math.max(slow,.2);view.kick(.7);}else if(e.k==='reach'){slow=Math.max(slow,.12);if(e.big||!D().paw){paw1=1;if(!D().paw){D().paw=1;write();}}}
  else if(e.k==='finale'){if(e.big){slow=Math.max(slow,.35);catchIt(4,.18);}view.kick(1);g.shake(e.big?.9:.5);}else if(e.k==='golden')view.kick(1);
  else if(e.k==='mount'){view.kick(1);g.shake(.5);}else if(e.k==='thud')g.shake(.6);else if(e.k==='unmount')g.shake(.5);
  else if(e.k==='learned'){D().flips=(D().flips||0)+1;write();}
  else if(e.k==='world'){view.kick(1);hud.say(t('d.w'+e.w),{d:1.5,p:4});for(const q of quest?.news?.()||[]){M=null;hud.say(t('d.star',{w:t('d.w'+q.w)})+' '+'★'.repeat(q.n),{keep:true,edge:true,size:26,hex:'#ffd23f',d:2,p:3});snd.event({k:'star'},R);}}else if(e.k==='enter'&&e.kind!=='run'&&e.kind!=='gate'){view.kick(.8);hud.say(t('d.r.'+e.kind),{hex:'#ffe27a',d:1.1,p:4});}
  else if(e.k==='over')finish(e);
  if(e.k==='perfect')catchIt(2,.12);else if(e.k==='mount'){catchIt(2.5,1.5);rode=0;}else if(e.k==='relic'||e.k==='grab'||e.k==='blaze')catchIt(1,.35);
  won(done);}
 // each world has another light once its memory is found (moods.js, `.fest`), and in the golden run the guardian never turns to stone
 function light(){const g=ctx.gfx,n=g.mood||'',w=R.sec.world;if(quest?.mems?.[w]&&n==='d.'+WORLDS[w])g.setMood(n+'.fest',T<.2?0:1.2);const A=view.beasts.guardian?.A;if(A)A.force=R.golden?1:undefined;}
 // the light of the best run, ahead of Ziki and never round a corner. The way bends far away, and so does it
 function echo(){if(R.over||mode!=='run'||R.ride>0||R.grab>0)return;const q=quest?.ghost?.(R.t+.6),S=R.sec; /* half a second ahead: otherwise it would hide in Ziki */ if(!q)return;const e=q.d-R.d;if(e<4||e>95||q.d>S.d0+S.len||q.d<S.d0)return;const c=ctx.gfx.camera,p=view.at(S,q.d-S.d0,laneX(q.lane),.75,spot),b=Math.max(c.position.z-p.z-6,0);p.x+=U.uBend.value.x*b*b;p.y+=U.uBend.value.y*b*b;const z=c.position.distanceTo(p);p.project(c);if(p.z>1)return;const h=ui.H*.62/(Math.tan(c.fov*Math.PI/360)*z);hud.ghost((p.x*.5+.5)*ui.W,(.5-p.y*.5)*ui.H,h,Math.min(1,(e-4)/6)*Math.min(1,(95-e)/30)*.75);}
 function finish(e){const d=D(),m=Math.floor(R.d);res={t:0,m,fell:R.over==='fell',fresh:m>d.best&&d.best>0,old:d.best};best();tired();res.quest=quest?.finish?.(R);res.goals=quest?.goals?.();write();M=null;ctx.gfx.shake(.9);slow=.8;}
 function play(dt){if(!R.over&&!ctx.preview)Q().left-=dt;intro=Math.max(0,intro-dt/1.6);slow=Math.max(0,slow-dt);gift=Math.max(0,gift-dt);ease=Math.max(0,ease-dt);
  // somebody new gets a breath at the first two corners, if nothing has been pressed yet
  if(D().told<3&&R.turns<2&&eased!==R.sec.i&&(R.sec.turn===1||R.sec.turn===-1)&&R.open&&!R.call&&R.sec.d0+R.sec.len-R.d<R.v*.75){eased=R.sec.i;ease=.5;}if(R.call)ease=0;
  // the lesson of the shift: time all but stands still until X is pressed. Whoever does not press for five seconds is carried over
  // the first paw of all: a whole second in slow motion, with a great X
  paw1=R.reach&&!R.then&&!R.over?Math.max(0,paw1-dt):0;still=R.teach&&!R.over?still+dt:0;slowK=damp(slowK,paw1>0?.3:gift>.4?.45:hint?.stomp&&R.wall?.sec<.8?.6:still>0?(still<5?clamp(R.teach.sec/.8,.05,.3)*.6:.8):slow>0?(R.over?.25:.42):ease>0?.7:1,14,dt);acc+=dt*slowK;let n=0;while(acc>=STEP&&n++<9){acc-=STEP;if(bench?.auto)Object.assign(I,bench.auto(R)||{});if(held)I.hold=true;R.step(I);I={};quest?.trace?.(R);for(const e of R.ev.splice(0))happen(e);if(R.over)break;}if(n>=9)acc=0;if(!R.over&&(beat+=dt)>.2){beat=0;won(quest?.step?.(R));}
  if(R.over)res.t+=dt;snd.update(dt,R);
  teach();if(!R.over&&R.d>400&&!R.taught){R.taught=true;D().told++;}}
 // Ziki's thought, a round button on both sheets: the way to the care place
 function wish(x,y,r){if(ctx.preview)return false;const w=care(ctx.save.data).wants[0]||'heart';thought(ui.g,w,x,y,r,x,y,{down:ui.isDown('d.care'),time:T,reduced:ctx.reduced});if(sel==='care'&&mode==='ready'&&!ctx.touch&&!ui.keyboard){const g=ui.g;g.beginPath();g.arc(x,y,r*1.16,0,7);g.lineWidth=5;g.strokeStyle='#14212b';g.stroke();g.lineWidth=3;g.strokeStyle='#fff';g.stroke();}return ui.zone('d.care',x-r,y-r,r*2,r*2,t('ca.name'),{r});}
 const api={
  enter(p={}){leaving=false;quest=createQuest(D(),{write});M=null;R=null;from=null;lift=0;off=input.on(listen);addEventListener('blur',pause);audio.unlock?.();if(!allowed()){leave('rush');return;}ready(p);ctx.gfx.probe?.();if(p.go)T=1;},
  exit(){keep();off?.();off=null;removeEventListener('blur',pause);write();ctx.gfx.camera.clearViewOffset();view?.dispose();view=null;snd?.stop();snd=null;mode='off';ctx.gfx.setGrey(0,.3);},visible(v){if(!v)pause();},resize(){if(view)view.cam.first=true;},
  update(dt){T+=dt;clock+=dt;if(!view)return;if(mode==='ready'&&!leaving&&!tale&&madeFor!==ctx.gfx.quality){const q=T,s=sel;ready();T=q;sel=s;}if(settle>0&&(settle-=dt)<=0){const q=T;ready();T=q;}
   // on a narrow screen the picture moves up a little, away from under the sheet
   const c=ctx.gfx.camera,up=!ui.portrait?0:mode==='ready'?.13:0;lift=mode==='ready'?up:damp(lift,up,3.4,dt);if(lift>.002)c.setViewOffset(ui.W,ui.H,0,lift*ui.H,ui.W,ui.H);else if(c.view?.enabled)c.clearViewOffset();
   if(goOn)resume();if(count>0&&(count-=dt/1.2)<=0){count=0;paused=false;snd?.pause?.(false);}
   if(mode==='run'&&!paused){play(dt);light();view.update(dt*slowK,{over:R.over,caught:R.over==='caught',intro});}else if(mode==='ready'){if(!ctx.reduced&&!tale&&(showT+=dt)>=6)show();light();if(!view.flipShow)R.mix=damp(R.mix||0,turned?1:0,8,dt);view.update(dt,{still:true,intro:1,wait:true});}},
  get homeAt(){return mode==='run'&&!R?.over?'low':'';},
  drawUI(u_,dt){const g=ui.g,u=ui.u,s=K.safe(),bar=Math.max(40,40*u);if(mode==='off'||!R)return;
   // the picture to keep is the ride: once when all is in view, and once more if Ziki turns round in it
   if(mode==='run'&&R.ride>0&&!paused){const q=view.beasts.guardian.ride.photo(R);if(q>rode&&3+q>snapK){const old=moment;moment=null;grab();if(moment){rode=q;snapK=3+q;snapIn=0;}else moment=old;}}
   if(mode==='ready'){const a=sheets.ready({...model(),then:turned,best:D().best,T,world:home(),sel,look:lookId(),allowed:true});if(tale){const two=!!quest?.second,a2=sheets.story(two&&page?quest.tales():quest?.story?.()||[],two&&page?quest.tail():quest?.end?.(),{two,page});if(a2==='page')page=1-page;else if(a2){tale=false;taleAt=clock;}return;}if(a==='go')go();else if(a==='story')openTale();else if(a==='more')leave('rush');else if(a==='home')leave('start');else if(a?.step)world(a.step);else if(a?.look)dress(a.look);else if(wish(ui.mx(s.r-bar*.62),s.t+bar*.62,bar*.62))leave('care');return;}
   if(R.over&&res.t>=OPENS){const a=sheets.end(res,R,runs,{...model(),moment,allowed:allowed(),real:res.real||=SH.real('dash',ctx.save.data)});if(a==='again')again();else if(a==='real')leave('field',{view:'choose',open:true,three:[res.real,...SH.reals('dash',ctx.save.data).filter(r=>r!==res.real)].slice(0,3)});else if(a==='more'||a==='done')leave('rush');else if(a==='save')snap();else if(res.t>=OPENS+ARMED&&wish(ui.portrait?ui.mx(s.r-bar*.8):s.l+bar*.8,s.t+bar*.8,bar*.8))leave('care');return;}
   if(!paused)echo();hud.draw(paused?0:dt,R,{intro:intro>.4,hint:!!hint||gift>0,firstPaw:paw1>0,over:R.over?res.t:0});
   if(snapIn>0&&!paused&&(snapIn-=dt)<=0)grab();
   if(gift>0&&!R.over&&!paused)sheets.flip(true,true);else if(hint&&!R.over&&!paused&&!R.reach){if(hint.flip)sheets.flip(!!R.teach,!!R.teach||(D().flips||0)+R.flips<2);else sheets.hint(hint);}
   if(!R.over&&(!paused||count)){if(K.round('d.pause',ui.mx(s.r-bar/2),s.t+bar/2,bar/2,null,{label:t('q.pause'),esc:true}))pause();g.save();g.translate(ui.mx(s.r-bar/2),s.t+bar/2);g.fillStyle=CREAM;g.fillRect(-7*u,-8*u,5*u,16*u);g.fillRect(2*u,-8*u,5*u,16*u);g.restore();}
   if(paused&&count)sheets.count(count);else if(paused){const a=sheets.pause(R,allowed());if(a==='on')resume();else if(a==='again')again();else if(a==='more')leave('rush');}}};
 if(typeof window!=='undefined'&&window.Z)bench=window.Z.dash={auto:null,get run(){return R;},get view(){return view;},get mode(){return mode;},get paused(){return paused;},get count(){return count;},get sel(){return sel;},get from(){return home();},get hint(){return hint;},get quest(){return quest;},set quest(q){quest=q;M=null;},get res(){return res;},ready,go,ask,set seed(v){seedNext=v;},hud,get snd(){return snd;}};
 return api;};
