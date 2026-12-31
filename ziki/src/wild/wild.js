// Wild: one expedition through the treetops. This file is the screen: input, time, sound, and what comes before and after.
import {createSim,STEP,K,surf} from './sim.js';
import {CHAPTERS,level,lights} from './levels.js';
import {scene} from './cards.js';
import {createView} from './view.js';
import {createHud} from './hud.js';
import {createStory,nextChapter} from './story.js';
import {TRIP} from '../rush/rush.js';
import {COLOURS,FOUND,PALE} from '../core/colours.js';
import {today} from '../core/save.js';
import {clamp,damp,lerp,smooth} from '../core/util.js';
import {FONT} from '../core/ui.js';
import {recorder,passed,createGhost,drawGhost,drawClock,clock,times,medalOf,MEDALS,LEGS,RIVALS,legTimes,legMedal,rival,createSplits,drawSplits} from './race.js';
import {settle,measure,levelOf,pack,unpack} from './feats.js';

export default ctx=>{
 const {ui,input,audio}=ctx,t=ctx.t,W=()=>ctx.save.data.wild;
 let mode='off',ch=0,chap,L,sim,view,hud,story,acc=0,slow=1,slowT=0,time=0,note=null,noteT=0,grey=-1,off=null,mainId=null,hintI=0,end=0,flooded=false,look=0,first=null,moteRun=0,moteT=0,coach='',want=-1,seen={},res=null,sleeper=null,paused=false,runT=0,dawn=0,nearN=0,threat=0,teachT=0,roar=0,walkT=0;
 let fruits={},slHeld=false;let slowTo=.34,greyHold=0,walkT2=false,vr=0,wideT=0,own=false;const P={x:0,y:0};
 // a race against the own best trip: the light of that trip, and what is written down of this one
 const ends={};let ghost=null,rec=null,raced=0;const races=()=>W().race||(W().race={}),sprints=c=>{const s=W().sprint||(W().sprint={});return s[c]||(s[c]=[null,null,null]);};let leg=null,splits=null,ready=0,sheet=null;
 const sprintGo=(c,k)=>{const own=sprints(c)[k],q=own?RIVALS.find(m=>LEGS[c][k][2]*m<own.t/(own.a||1)):RIVALS[0];sheet=null;begin(c,null,{...(q&&!(own&&own.t/(own.a||1)<LEGS[c][k][2]*RIVALS[2])?rival(c,k,q):own),g:(W().chapter||0)>=6},k);},won=c=>sprints(c).reduce((a,r,k)=>a+(r?legMedal(c,k,r.t/(r.a||1)):0),0),known2=c=>ctx.preview||c<(W().chapter||0)||!!races()[c];
 const chasing=()=>sim.chasing;let lesson=0,frozen=0,since=9,beat=0,eyed=false,word='',mothK=-1,first1=true;
 // what the hands already know is kept, so that a lesson is given only until it has worked a few times
 const learn=k=>{const s=W().skill||(W().skill={});if((s[k]=(s[k]||0)+1)===3)ctx.save.write();},knows=(k,n=2)=>(W().skill?.[k]||0)>=n;
 // moon gems are kept for good; so many of them make Ziki stronger from then on
 const PERKS=[['bubble',3],['magnet',8],['wings',14],['comet',20],['gold',30]],gemCount=()=>Object.values(W().gems||{}).reduce((a,l)=>a+l.length,0);
 // the big moments speak through the same few sounds, lower or higher
 const SOUND={thud:()=>{audio.play('land',{pitch:.45,gain:1.3});audio.play('smash',{pitch:.7,gain:.35});},creak:()=>{audio.play('wind',{pitch:.7});audio.play('leaf',{pitch:.5});if(!ctx.reduced){slowT=.45;slowTo=.55;}},crash:()=>{audio.play('land',{pitch:.5,gain:1.4});audio.play('leaf',{pitch:.6});},crack:()=>{audio.play('land',{pitch:.7,gain:.7});},release:()=>{audio.play('flood',{gain:.8});audio.play('chime');},roar:()=>{audio.play('wind',{gain:1.2,pitch:.6});roar=6;},storm:()=>{audio.play('land',{pitch:.35,gain:1.6});audio.play('seen',{pitch:.5,gain:.6});},flock:()=>{audio.play('moth',{pitch:1.1,gain:1.3});audio.play('leaf',{pitch:1.4});audio.play('wind',{pitch:1.4,gain:.8});audio.play('chime',{pitch:1.3,gain:.35});},surge:()=>{audio.play('seen',{pitch:.55,gain:.7});audio.play('wind',{pitch:.7});},hush:()=>{audio.play('wind',{pitch:.5});},soft:()=>{audio.play('echo',{pitch:.6,gain:.6});},deep:()=>{audio.play('echo',{pitch:.5,gain:.8});},watch:()=>{if(L?.tag){audio.play('echo',{pitch:1.1,gain:.6});return;}audio.play('echo',{pitch:.45,gain:.55});audio.play('wind',{pitch:.5,gain:.8});},dawn:()=>{audio.play('flood',{gain:.5,pitch:1.2});audio.play('chime',{pitch:.75});},wonder:()=>{audio.play('chime',{pitch:.8,gain:.6});audio.play('echo',{pitch:1.2,gain:.35});}};
 const sound=n=>SOUND[n]?.(),featName=(c,l)=>t(`w.ft.${c}${l}`);let finM=false,featMid=false,medal0=null;
 // how many metres until something has to be done
 const free=()=>{const S=sim;if(S.mode!=='run'||S.chasing)return 0;let e=1e9;for(let i=S.branch;i<L.branches.length-1;i++)if(L.branches[i+1].x0-L.branches[i].x1>.3){e=L.branches[i].x1;break;}for(const b of L.blossoms)if(b.x>S.x&&!b.free){e=Math.min(e,b.x-4);break;}for(let k=0;k<L.walls.length;k++)if(!S.judged[k]&&L.walls[k].xh>S.x){e=Math.min(e,L.walls[k].xs+3);break;}return e-S.x;};
 // seconds until something has to be done, whatever it is
 const ahead=()=>{const S=sim;if(S.mode!=='run'||S.slip||S.snapK>=0)return 0;let e=free();for(let k=0;k<L.hazards.length;k++){const d=L.hazards[k].x-S.x;if(d>-.6&&!S.gone[k]){e=Math.min(e,d-2);break;}}return e/Math.max(5,S.vx);};
 const atWall=()=>{for(let k=0;k<L.walls.length;k++){const w=L.walls[k];if(!sim.judged[k]&&w.xh>sim.x)return sim.x>w.xs-1;}return false;};
 // the way of this visit: 0 the first time, then another one each time
 const way=c=>{const w=W();return c<(w.chapter||0)?1+(w.again?.[c]||0):0;};
 const setGrey=(v,s)=>{if(Math.abs(v-grey)>.025||(v===0&&grey!==0)){grey=v;ctx.gfx.setGrey(v,s);}};

 function on(type,a,b){view.event(type,a,b);
  switch(type){
   case 'latch':if(L.blossoms[a].shy)seen.shy=(seen.shy||0)+1;audio.play('tongue');audio.play('catch',{pitch:1+Math.min(12,sim.chain)*.03});if(!seen.swing)seen.swing=0;first??=runT;break;
   case 'release':audio.play('release',{pitch:b?1.08:.92,gain:b?1:.6});if(b)seen.swing=(seen.swing||0)+1;break;
   case 'jump':audio.play('jump');seen.jump=(seen.jump||0)+1;break;
   case 'land':audio.play('land',{gain:a?1:.55});break;
   case 'wear':audio.play('leaf',{pitch:[1,1.18,1.36][a]});break;
   case 'blend':audio.play('blend');seen.blend=(seen.blend||0)+1;if(!ctx.reduced){slowT=.42;slowTo=.34;}break;
   case 'seen':audio.play('blend.bad');audio.play('seen');break;
   case 'tell':{const h=L.hazards[a],up=h.kind==='high';if(h.by==='rock'){audio.play('wind',{pitch:.8,gain:1.1});audio.play('swing',{pitch:.6,gain:.7});break;}if(h.by==='urchin'){audio.play('moth',{pitch:1.5,gain:.9});audio.play('seen',{pitch:1.3,gain:.35});break;}if(h.by==='water'){audio.play('drop',{pitch:.45,gain:1.5});audio.play('wind',{pitch:up?1.2:.7,gain:.7});break;}if(h.hue!=null){audio.play('echo',{pitch:.9+.15*h.hue,gain:.6});audio.play('leaf',{pitch:.7+.2*h.hue,gain:1.1});break;}if(L.tag)audio.play('echo',{pitch:up?1.3:.9,gain:.4});else{audio.play('wind',{pitch:up?1.5:.65,gain:.95});audio.play(up?'leaf':'land',{pitch:up?.6:.5,gain:.8});}break;}
   // every escape sounds one step higher than the one before, and the leap is where the steps lead
   case 'dodge':audio.play('land',{pitch:.6,gain:.7});audio.play('gem',{pitch:2**([0,2,4,7,9,12,14,16,19,21][Math.min(b-1,9)]/12),gain:.75});audio.play('catch',{pitch:1+b*.06,gain:.5});if(L.hazards[a])learn(L.hazards[a].kind);break;
   case 'leap':audio.play('release',{pitch:.8,gain:1.1});audio.play('swing',{pitch:.8});audio.play('wind',{gain:.9,pitch:1.2});audio.level(0);if(!ctx.reduced){slowT=1.25;slowTo=.36;}else{slowT=.5;slowTo=.7;}break;
   case 'leapt':audio.play('land',{gain:1.2});audio.play('flood',{gain:.75});audio.play('power.new',{gain:.55});setGrey(0,.5);greyHold=2.6;break;
   case 'fall':audio.play('fail',{gain:.7});break;
   case 'carry':audio.play('wind');break;
   case 'back':audio.play('leaf',{pitch:.8});break;
   case 'slide':case 'dive':audio.play('swing',{pitch:type==='dive'?.7:1.3,gain:.8});break;
   case 'flap':audio.play('wind',{pitch:1.6});audio.play('jump',{pitch:1.35});break;
   case 'bounce':audio.play('catch',{pitch:b?.8:1.1});audio.play('jump',{pitch:b?.7:1});if(b)learn('dive');break;
   case 'clear':learn(L.hazards[a].kind);audio.play('drop',{pitch:1.4,gain:.35});break;
   case 'smash':audio.play('smash',{pitch:1+Math.min(b,8)*.07});if(b>1){note='';word='×'+b;noteT=.9;}break;
   case 'grab':audio.play('seen',{pitch:.6});audio.play('power.end',{pitch:.6});ctx.gfx.shake(.5);setGrey(.85,.2);greyHold=1;view.drain(COLOURS.green);note='w.grab';noteT=1.8;break;
   case 'spent':audio.play('power.end');break;
   case 'hit':audio.play('blend.bad');audio.play('land',{pitch:.7,gain:1.2});ctx.gfx.shake(.45);if(!ctx.reduced){slow=.03;slowT=.1;slowTo=.03;}break;
   case 'pop':audio.play('drop',{pitch:.6,gain:1.3});audio.play('chime',{pitch:1.4,gain:.5});if(!ctx.reduced){slowT=.35;slowTo=.35;}break;
   case 'fruit':audio.play('power.'+b);if((fruits[b]=(fruits[b]||0)+1)<=2){note='w.f.'+b;noteT=2.2;}break;
   case 'top':audio.play('chime',{pitch:1.2,gain:.6});break;
   case 'gem':audio.play('gem');view.screen(L.gems[a].x,L.gems[a].y,P);hud.gemFound(a,P.x,P.y);if(!ctx.reduced){slowT=.4;slowTo=.4;}keep();break;
   case 'bug':audio.play('leaf',{pitch:1.7});break;
   case 'bugged':audio.play('chime',{pitch:1.6});audio.play('catch',{pitch:1.4});view.screen(sim.bug.x,sim.bug.y,P);for(let i=0;i<4;i++)hud.spark(P.x+(i-2)*9,P.y+(i%2)*9);break;
   case 'draft':audio.play('wind',{gain:.7});seen.draft=(seen.draft||0)+1;break;
   case 'mote':moteRun=moteT>0?Math.min(moteRun+1,14):0;moteT=.7;seen.mote=(seen.mote||0)+1;audio.play('mote',{pitch:2**(([0,2,4,7,9,12,14,16,19,21,24,26,28,31,33][moteRun])/12),gain:.5});view.screen(L.motes[a].x,L.motes[a].y,P);hud.spark(P.x,P.y);break;
   case 'echo':audio.play('echo');story.echo(a);view.screen(L.echoes[a].x,L.echoes[a].y,P);hud.echoFound(a,P.x,P.y);ctx.save.write();break;
   case 'chase':if(L.tag){story.clear();story.say('w.r.tag',2.6,'now');}audio.music('chase',1.2);audio.play('seen',{gain:.6,pitch:.6});audio.play('wind',{pitch:.6});break;
   case 'scare':audio.music('chase',.5);audio.play('seen',{gain:.7,pitch:.5});audio.play('wind',{pitch:.6});if(!ctx.reduced){slowT=.35;slowTo=.4;}break;
   case 'gone':audio.music('wild',1.8);audio.play('wind',{pitch:1.2,gain:.7});break;
   case 'moment':if(a==='light'){ctx.gfx.setMood(lights(ch,vr)[1],5);wideT=5;}break;
   case 'near':if(!ctx.reduced){slowT=.3;slowTo=.24;}audio.play('chime',{pitch:1.5,gain:.7});audio.play('wind',{gain:.5,pitch:1.5});break;
   case 'breath':audio.play('chime',{pitch:1+Math.min(a,8)*.06});hud.breath();if(!flooded)setGrey(Math.max(0,grey-.2),.25);greyHold=.8;break;
   case 'safe':if(L.greet){sim.walk=true;look=99;flooded=true;grey=0;view.flood(4.5);view.greet();view.colourful();story.clear();story.say('w.r.hi',4.2,'now');audio.play('flood');audio.play('chime');audio.music('title',2.5);}else audio.music('wild',2.5);break;
   case 'perch':keep();break;
   case 'ask':audio.music('wild',3);break;
   case 'look':view.lookNow=true;look=.001;story.clear();story.say('w.5.l0',2,'now');story.say('w.5.l1',3.4,'echo');audio.play('echo');audio.music(null,1.2);break;
   case 'done':finish();break;}
 }
 function keep(){if(ghost)return; /* a race leaves the place in the story alone */W().resume={ch,v:vr,perch:sim.perch,motes:sim.motes,best:sim.best,stat:pack(sim.feat),echo:[...sim.echo],skin:sim.skin,gem:[...sim.gem],hard:1,...(rec&&!raced?{t:+sim.t.toFixed(2),p:rec.p}:{})};ctx.save.write();}
 function begin(c,resume,race=null,k=null){clean();spend();sheet=null;leg=k;ready=k==null?0:2.1;ghost=race&&createGhost(race);raced=0;ch=c;chap=CHAPTERS[c];if(resume&&(resume.ch!==c||!resume.hard))resume=null;fruits={};word='';mothK=-1;first1=!resume;vr=race?race.v:resume?resume.v||0:way(c);finM=featMid=false;L=level(c,vr);L.tag=race?race.g:vr>0&&(W().chapter||0)>=6;if(L.tag&&c===5){L.events=L.events.filter(e=>e.kind!=='stumble');L.look=false;L.greet=true;L.end=Math.min(L.end,L.calm+34);}/* rescued long ago: at the end the two only say hello */
  if(leg!=null){const[a,z]=LEGS[c][leg];L.x0=L.perches[a].x;L.end=L.perches[z].x;L.look=false;}splits=race?createSplits(L.x0||L.perches[0].x,L.end):null;
  {const n=gemCount(),l=PERKS.filter(p=>n>=p[1]);sim=createSim(L,{on,assist:!!W().assist,perk:Object.fromEntries(l.map(p=>[p[0],true])),gemsKnown:W().gems?.[c]||[]});}view=createView(ctx,L,chap,sim);view.scenes.sound=sound;hud=createHud(ctx,chap,L);story=race?{say(){},clear(){},promote(){},update(){},echo(){},alpha:()=>0,line:null,time:9}:createStory(ctx,c);hud.race=!!race;sim.race=!!race;sim.leg=leg!=null;rec=resume?resume.p?recorder(resume.p):null:recorder();if(resume?.p&&resume.perch>0)sim.t=resume.t;wideT=0;own=false;
  acc=0;slow=1;slowT=0;runT=0;time=0;frozen=0;since=9;beat=0;eyed=false;note=null;end=0;flooded=false;walkT2=false;look=0;first=null;hintI=0;coach='';want=-1;seen={};res=null;paused=false;dawn=0;nearN=0;threat=0;greyHold=0;roar=0;walkT=0;slowTo=.34;mainId=null;grey=-1;mode='play';
  if(sim.perk.gold)view.Z.setBands(['#ffd24a','#fff0b0','#ffd24a','#fff0b0','#ffd24a']);
  // Ziki sets out in the last colour the child brought home
  const j=ctx.save.data.field.journal,l=j&&j[j.length-1];if(!chap.leaves&&l&&FOUND[l.colour]){view.setBase(FOUND[l.colour]);view.Z.setSkin(view.base,0);}else if(!chap.leaves&&!resume){view.Z.setSkin(COLOURS.green,0);}
  // in a race Ziki wears a full, warm colour from the start, so that nobody is mistaken for the light
  if(race&&!chap.leaves){const h=l&&COLOURS[l.colour]&&!['green','blue'].includes(l.colour)?COLOURS[l.colour]:COLOURS.coral;view.setBase(h);view.Z.setSkin(h,0);}
  if(resume&&resume.ch===c&&resume.perch>0&&resume.perch<L.perches.length){sim.goPerch(resume.perch);sim.motes=resume.motes||0;sim.best=resume.best||0;unpack(sim.feat,resume.stat);for(let i=0;i<L.motes.length;i++)if(L.motes[i].x<sim.x)sim.got[i]=1;(resume.gem||[]).forEach((v,i)=>{if(i<sim.gem.length)sim.gem[i]=v;});for(let i=0;i<L.fruits.length;i++)if(L.fruits[i].x<sim.x)sim.ate[i]=1;(resume.echo||[]).forEach((v,i)=>{sim.echo[i]=!!v;});if(resume.skin>=0){sim.skin=resume.skin;view.Z.setSkin(COLOURS[chap.p[resume.skin]],0);}note='w.back';noteT=3;view.mark();while(hintI<L.hints.length&&L.hints[hintI].x<sim.x)hintI++;}
  else if(race){note='w.race.i';noteT=3.4;ui.say(t(note));dawn=.01;grey=0;}
  else{if(vr)story.say((W().echoes[c]||[]).length<3?'w.r.i':'w.r.i2',3.6);else{story.say(`w.${c}.i`,c===0?4:3.5);}dawn=2.2;}
  if(leg!=null){sim.goPerch(LEGS[c][leg][0]);sim.t=0;for(let i=0;i<L.motes.length;i++)if(L.motes[i].x<sim.x)sim.got[i]=1;for(let i=0;i<L.fruits.length;i++)if(L.fruits[i].x<sim.x)sim.ate[i]=1;while(hintI<L.hints.length&&L.hints[hintI].x<sim.x)hintI++;note=race.bot?'w.sp.i':'w.race.i';noteT=3.6;ui.say(t(note));}
  view.st.x=sim.x;view.st.y=sim.y;view.mark();if(vr&&c===5)view.world.bloom?.(1);ctx.gfx.setMood(lights(c,vr)[L.light!=null&&sim.x>=L.light?1:0],0);setGrey(dawn>0?0:.5,0);audio.music('wild',1.5);audio.level(0);view.update(.016,1,1);}
 function clean(){if(view){view.dispose();view=null;}if(sleeper){sleeper.dispose();sleeper=null;}sim=null;}
 function finish(){audio.play('land');if(!flooded)setGrey(.88,.45);}   // one last grey breath, then the flood
 /* the end of a sprint: only the clock and the light count here, the story is left alone */
 function legResults(){aid=W().assist?1.15:1;const l=sprints(ch),old=l[leg],bot=ghost.r.bot,m=legMedal(ch,leg,raced/aid);splits.at[3]=raced-ghost.r.t;res={leg,race:{t:raced,old:ghost.r.t,bot,m,was:old?legMedal(ch,leg,old.t/(old.a||1)):0},at:splits.at,t:0,bits:[]};if(!old||raced<old.t)l[leg]={v:vr,t:+raced.toFixed(2),p:rec.p,...(aid>1?{a:aid}:{})};ctx.save.write();mode='card';sim.card=1;story.clear();ui.say(raceLine(res.race)+'. '+clock(raced));}
 function results(){if(leg!=null){legResults();return;}const w=W(),b=w.best[ch]||(w.best[ch]={motes:0,flow:0});const bm=b.motes,bf=b.flow;b.motes=Math.max(b.motes,sim.motes);b.flow=Math.max(b.flow,sim.best);
  const g0=gemCount(),G=w.gems||(w.gems={}),gl=G[ch]||(G[ch]=[]);sim.gem.forEach((v,i)=>{if(v&&!gl.includes(i))gl.push(i);});const g1=gemCount(),perk=PERKS.filter(p=>g0<p[1]&&g1>=p[1]).pop();
  if(!ctx.preview){if(ghost);else if(ch===w.chapter&&w.chapter<6)w.chapter++;else if(w.chapter>=6){(w.again||(w.again={}))[ch]=(w.again?.[ch]||0)+1;}w.story=Math.max(w.story||0,ch+1);}
  const feat=settle(w,ch,sim,L);if(!ghost)w.resume=null;
  // the first whole trip through a chapter lays down the course of its race; from then on only a faster one takes its place
  aid=w.assist?1.15:1;const old=races()[ch],same=old&&old.v===vr&&!!old.g===!!L.tag,R0=ghost?{t:raced,old:ghost.r.t,m:medalOf(ch,L.end,raced/aid),was:medalOf(ch,L.end,ghost.r.t/(ghost.r.a||1))}:null;if(rec&&raced&&(!old||same&&raced<old.t))races()[ch]={v:vr,g:!!L.tag,t:+raced.toFixed(2),p:rec.p,end:L.end,...(aid>1?{a:aid}:{})};
  ctx.save.write();if(splits)splits.at[3]=raced-ghost.r.t;res={race:R0,at:splits?.at,feat,rang:false,bits:[],motes:sim.motes,of:L.sparks,gems:gl.length,perk:perk?.[0],echo:[...sim.echo],known:(w.echoes[ch]||[]),flow:sim.best,bm,bf,hear:-1,ht:9,t:0};mode='card';sim.card=1;if(perk)audio.play('power.new');story.clear();ui.say(R0?raceLine(R0)+'. '+clock(R0.t):t(lastLine()));}
 const raceLine=r=>{const d=Math.abs(r.t-r.old);if(r.bot)return t(r.t<r.old?'w.sp.won':'w.sp.late',{n:d.toFixed(1)});return d<.05?t('w.race.same'):t(r.t<r.old?'w.race.new':'w.race.late',{n:d.toFixed(1)});};
 // the riddle of a chapter; after the story, how the place is now
 let aid=1;/* with the parent's or the child's help switched on, the world runs slower by itself: the medals allow for it */const lastLine=()=>L.tag?`w.r.z${ch}`:`w.${ch}.z`;
 // an outing is six minutes of play in any of the games for this age, and the trip that is open is always finished
 const Q=()=>ctx.save.data.rush||(ctx.save.data.rush={}),pool=()=>ctx.preview||Q().day===today()&&Q().left>0,spend=()=>{if(pool())return;const w=W(),d=today();if(w.lastDay!==d){w.lastDay=d;w.runsToday=0;}w.runsToday++;Q().day=d;Q().left=TRIP;ctx.save.write();};
 const allowed=()=>{const w=W();return pool()||w.lastDay!==today()||(w.runsToday||0)<(ctx.save.data.grown.perDay||2);};
 function sleep(){clean();mode='asleep';time=0;grey=-1;ch=Math.max(0,Math.min(5,(W().chapter||1)-1));chap=CHAPTERS[ch];
  const M={branches:[{x0:-30,x1:40,y0:0,y1:.6,amp:.4}],blossoms:[],walls:[],motes:[],echoes:[],drafts:[],perches:[{x:6,y:.2,branch:0}],vistas:[{x0:-2,x1:16}],hints:[],next:[],chase:null,calm:1e9,end:1e9,length:60,floor:()=>-20};
  const S=createSim(M,{});S.x=6;S.y=surf(M.branches[0],6);view=createView(ctx,M,{...chap,biome:'canopy',dark:false},S);sleeper=view;view=null;{const j=ctx.save.data.field.journal,l=j&&j[j.length-1];sleeper.Z.setSkin(FOUND[l?.colour]||COLOURS.green,0);}sleeper.still=ui.portrait?{w:9.5,up:-.16}:{w:19,up:-.02};ctx.gfx.setMood('bedtime',0);setGrey(0,0);audio.music('dusk',2);}
 // --- input
 function press(){if(mode!=='play'||paused)return;sim.press();}
 function release(){if(mode==='play'&&sim)sim.release();}
 function wear(i){if(mode!=='play'||paused||!chap.leaves||sim.waitLook)return;if(sim.skin!==i)sim.wear(i);else audio.play('leaf',{gain:.3});}
 
 const down=()=>{if(mode==='play'&&!paused)sim.down();},up=()=>{if(mode==='play'&&sim)sim.up();};
 function listen(type,e){
  if(type==='key'){if(e.code==='Escape'&&sheet!=null){sheet=null;ui.refocus?.();return;}if(e.code==='Escape'||e.code==='KeyP'){if(mode==='play'&&!sim.done)paused?resumeRun():pause();return;}if(e.code==='Space'||e.code==='ArrowUp'){if(mode==='card'){if(!res.race&&res.t>1.2&&(e.code==='Space')&&!races()[ch])leave();return;}press();}else if(e.code==='ArrowDown')down();else if(e.code==='KeyX'&&sim)wear(((sim.skin??-1)+1)%3);}
  else if(type==='keyup'){if(e.code==='Space'||e.code==='ArrowUp')release();else if(e.code==='ArrowDown')up();}
  else if(type==='down'){// the left corner belongs to the leaves; a slip there never jumps
   if(chap?.leaves&&ctx.touch&&hud?.nearLeaf(e.x,e.y))return;mainId=e.id;press();}
  else if(type==='up'&&e.id===mainId){mainId=null;release();}}
 function pause(){paused=true;sim.release();mainId=null;audio.level(0);ui.say(t('w.pause'));}
 function resumeRun(){paused=false;slowT=0;slow=.15;}
 function leave(){ctx.go('field',{from:'wild'});}

 // Time bends for three reasons: to teach, to enjoy a near miss, to be kind.
 function teach(dt){let nv=false;coach='';want=-1;let s=1;const S=sim,c0=ch===0&&!vr;if(S.done||S.mode==='tumble'||S.mode==='cling')return 1;const again=S.here>=2;
  const learnt=seen.swing||0,need=c0&&!(W().story>0)?2:0;if(learnt<need)nv=true;
  teachT=0;if(S.waitLook){coach=S.askT>K.ask?'lookback':'';return 1;}
  if(S.mode==='swing'){if((learnt<need||again)&&S.held&&S.w>0&&S.th>.42){coach='letgo';if(S.th>K.good-.06)s=.1;}else if(learnt<need&&S.held&&S.th<.42)coach='hold';}
  else if(!S.held&&(learnt<need||again||(c0&&learnt<4))){const i=S.pick(),b=i>=0?L.blossoms[i]:null;if(b&&!b.free&&b.x-S.x<4.1){coach='hold';s=learnt<need||again?.1:.6;}}
  const br=L.branches[S.branch],nx=L.branches[S.branch+1];
  if(!coach&&S.mode==='run'&&!S.held&&((seen.jump||0)<(need?1:0)||again)&&nx&&nx.x0-br.x1>1&&nx.x0-br.x1<9&&br.x1-S.x<1.1&&S.aim<0&&!L.drafts.some(d=>d.x0>br.x1-2&&d.x0<br.x1+1)){coach='press';s=.1;}
  // thorns and vines: the first of each stops time for a moment and shows what to do
  if(!coach&&S.cometT<=0)for(let k=0;k<L.hazards.length;k++){const h=L.hazards[k],d=h.x-S.x;if(d<0||S.gone[k]||h.kind==='hue')continue;const nov=!knows(h.kind);if(d>(nov?6:4.6))break;if(S.mode!=='run'){if(nov&&h.kind==='high'&&S.mode==='air')coach='slideit';break;}if(h.snap){if(sim.dodged<2||again)coach=h.kind==='low'?'press':S.slideT<=0?'slideit':'';break;}if(!nov&&!again)break;nv=nv||nov;if(h.kind==='low'){coach='press';if(d<2.4&&!S.held)s=.1;}else if(S.slideT<=0){coach='slideit';if(d<3.2)s=.1;}break;}
  // a puffball: jump, then dive onto it
  if(!coach&&!knows('dive')&&!S.dive)for(let k=0;k<L.bouncers.length;k++){const q=L.bouncers[k],d=q.x-S.x;if(d<.2)continue;if(d>7)break;if(S.mode==='run'&&d<5.4&&d>3.6){coach='press';nv=true;if(d<4.6&&!S.held)s=.1;}else if(S.mode==='air'&&S.vy<5){coach='diveit';nv=true;if(d<Math.max(.7,(S.y-q.y)/14.5*S.vx+.35))s=.08;}break;}
  if(S.draft&&(seen.draft||0)<=2)coach=S.held?'':'ride';
  if(chap.leaves){for(let i=0;i<L.walls.length;i++){const w=L.walls[i];if(S.judged[i])continue;if(w.xs>S.x+1)break;if(S.skin!==w.colour){const u=(S.x-w.xs)/(w.xh-w.xs);const novice=(seen.blend||0)<2&&(ch===1||(W().story||0)<2);if(novice||again||w.snap||u>.45)want=w.colour;if(novice)nv=true;if((novice||again)&&u>.4){s=Math.min(s,.12);coach='match';}}break;}
   if(want<0)for(const b of L.blossoms){if(b.x<S.x+1)continue;if(b.x>S.x+13)break;if(b.need==null||b.free||b.need===S.skin)continue;const nov=ch===3&&(seen.need||0)<3;if(nov||again||b.x-S.x<8)want=b.need;if(nov)nv=true;if((nov||again)&&b.x-S.x<7.2&&S.mode!=='swing'){s=Math.min(s,.12);coach='wearit';}break;}}
  // the second shell of a chapter hangs above a jump, or above the wind: a longer press reaches it. Shown until it has been heard once
  {const e=L.echoes[1],d=e?e.x-S.x:99;if(e&&!S.echo[1]&&!known().includes(1)&&d>.4&&(S.draft?d<12:S.mode==='run'?d<8:S.held&&d<3.4)&&(!coach||coach==='ride'||coach==='press')){coach='higher';if(S.mode==='run'&&!S.held&&d>1.9&&d<3)s=Math.min(s,.22);}}
  // help after two slips is a little time, not a stop. In a chase there is hardly any
  if(!nv)s=Math.max(s,S.chasing?.75:.5);
  // never two frozen lessons in a row: after one of them the world only slows down until four seconds of running have gone by
  if(s<.3){if(since<4&&frozen<=0)s=.34;else{frozen=.3;since=0;}}if(frozen>0)frozen-=dt;else since+=dt*slow;
  // a colour lesson lasts two seconds at most; then Ziki shows how it is done
  if((coach==='wearit'||coach==='match')&&nv){lesson+=dt;if(lesson>2.2){lesson=0;wear(want);}}else if(!coach)lesson=0;
  return s;}
 const known=()=>W().echoes[ch]||[];
 // a blossom that is still shy: the words hang right under it
 function shyTip(){const S=sim;if(S.done||S.waitLook||S.mode==='tumble'||((seen.shy||0)>2&&S.here<1))return;for(const b of L.blossoms){if(b.x<S.x+.3||L.blossoms[S.bl]===b)continue;if(b.x-S.x>11)return;if(!b.shy)return;view.screen(b.x,b.y-1.5,P);hud.tip(t('w.shy'),P.x,P.y);return;}}

 function play(dt){if(ready>0){/* three, two, one: the clock of the rules has not begun */const q=Math.ceil(ready/.7);ready-=dt;const n=Math.ceil(ready/.7);if(n!==q||ready>2.05)audio.play(n>0?'flick':'chime',{gain:.8});if(ready>0){sim.release();view.mark();view.update(dt,1,1);return;}grey=-1;setGrey(0,.2);}
  runT+=dt;if(!sim.done&&!ctx.preview)Q().left-=dt;const base=(W().assist?.8:1)*(story.line&&story.line.kind!=='now'&&!sim.chasing&&!sim.done&&look<=0?.86:1);let target=base*teach(dt);if(slowT>0){slowT-=dt;target=Math.min(target,slowTo);}if(sim.waitLook)target=1;slow=damp(slow,target,target<slow?16:9,dt);
  if(!sim.done){while(hintI<L.hints.length&&sim.x>=L.hints[hintI].x){const h=L.hints[hintI++];if(h.kind==='slide'||h.kind==='dark'){note='w.'+h.kind;noteT=2.8;}}}
  acc+=dt*slow;let n=0;while(acc>=STEP&&n++<14){acc-=STEP;const sk=sim.skin;view.mark();sim.step();if(!sim)return;if(!raced){rec?.step(sim);if(sim.done)raced=sim.t+(ghost?0:3*(sim.bubs||0));/* a bubble that carried Ziki on costs three seconds */}if(sk!==sim.skin&&ch===3)seen.need=(seen.need||0)+1;}if(n>=14)acc=0;
  moteT-=dt;if(noteT>0){noteT-=dt;if(noteT<=0){note=null;word='';}}
  {const h=L.hazards.findIndex((h,i)=>h.fly&&i>mothK&&h.x>sim.x);if(h>=0&&L.hazards[h].x-sim.x<sim.vx*1.7){mothK=h;audio.play('moth');}}
  // the first breath of a chapter still has its colours. Then the grey comes through and takes them.
  if(dawn>0){dawn-=dt;if(dawn<1.35&&grey<=0){setGrey(.55,1.15);audio.play('seen',{pitch:.5,gain:.5});audio.play('wind',{pitch:.6});if(!chap.leaves){view.Z.setSkin(view.base||PALE,1.1);if(!view.base)view.drain(COLOURS.green);if(!vr)story.promote('late');if(ch===0&&!vr&&!eyed){eyed=true;view.scenes.event('peek',{});}}}}
  greyHold-=dt;view.teach=ch===0&&(seen.swing||0)<4||sim.here>=2;threat=damp(threat,chasing()?clamp(.35+sim.threat*.65):0,3,dt);
  // the brighter the flow, the more of the world comes back
  if(look>0&&!sim.done){if(look<90)look+=dt;view.bow=smooth((look-1.5)/2.6);if(look<90&&look>3.0&&!flooded){flooded=true;view.flood(5.5);audio.play('flood');grey=0;if(!view.world.bloom)ctx.gfx.setMood('lake',6);else if(vr)ctx.gfx.setMood('awake',5);view.colourful();audio.music('title',2.5);}
   if(flooded){walkT+=dt;if(!vr)view.world.bloom?.(smooth(walkT/6));}
   if(look>7.6&&view.lookNow){view.lookNow=false;sim.waitLook=false;look=99;story.say('w.5.l2',4,'echo');}}
  else if(sim.done){end+=dt;if(own===true&&end>1.9){own=2;story.clear();story.say('w.own',5.2,'now');}if(!flooded&&end>.55){flooded=true;view.flood(3.2);if(ch===0&&!vr&&!view.base&&!chap.leaves)own=true;audio.play('flood');audio.music('wild',2);grey=0;}else if(sim.walk&&end>1.5&&!walkT2){walkT2=true;view.flood(4);audio.play('flood');audio.play('chime');}}
  else if(!flooded&&dawn<=0&&greyHold<=0)setGrey(look>0?.8:clamp(.5-sim.flow*.52+(chasing()?.1+threat*.3:0)+(sim.waitLook?.3:0)-(chap.look&&!chasing()?clamp(sim.quiet-1)*.12:0)-view.scenes.open*.5,0,sim.fin()||sim.leap?.3:.8),.7);
  if(end>(leg!=null?1.9:sim.walk?6:own?7.4:4.4)&&mode==='play'){results();}
  view.breathe=(L.vistas.some(v=>sim.x>v.x0&&sim.x<v.x1)?(ui.portrait?2:3.2):0)+(wideT>0?(ui.portrait?1.5:2.5):0);wideT-=dt;
  if(!finM&&chasing()&&sim.fin()){finM=true;audio.music('fin'+ch,.25);}
  // a feat that is reached on the way is told on the way. It is kept, and stamped, at the end of the trip
  if(!featMid&&!sim.done){const l=levelOf(W(),ch);if(l<2){const m=measure(ch,l,sim,L);if(m.won&&['chain','late','wind','row','gold','gems','all'].includes(m.kind)){featMid=true;audio.play('chime',{pitch:1.3});note='w.ft.won';noteT=2.2;}}}
  audio.level(clamp(chasing()?.3+threat*.6+sim.flow*.15:sim.flow*.65));roar-=dt;
  // a soft heart under the chase: the nearer the Hush, the quicker it beats
  if(chasing()&&!L.tag&&!sim.leap){beat-=dt;if(beat<=0){beat=lerp(1.05,.405,clamp(threat));audio.play('land',{pitch:.42,gain:.2+.3*threat});}}
  // a line of the story waits for a stretch where nothing has to be done
  const sec=ahead(),calmNow=look>0||sim.done||(runT>2.9&&!coach&&!sim.chasing&&noteT<=0&&sec>4.3);story.update(dt,calmNow,!(look>0||sim.done)&&(sim.chasing||sec<1.9));if(story.line?.key==='w.0.i'&&story.time<.1)hud.callShells(3.6);view.update(dt,clamp(acc/STEP),slow);}

 if(typeof window!=='undefined'&&window.Z)window.Z.wild={keep,sprint:sprintGo,race:(c,r)=>begin(c,null,r),get sim(){return sim;},get L(){return L;},get mode(){return mode;},get view(){return view||sleeper;}};   // read by the test bench
 return {
  enter(p={}){off=input.on(listen);audio.unlock?.();const w=W();
   const c=p.chapter!=null?clamp(+p.chapter|0,0,5):null;
   if(!allowed()&&c==null){sleep();return;}
   if(c!=null&&(ctx.preview||p.go||c<=w.chapter&&allowed())){begin(c,null);return;}
   if(!allowed()){sleep();return;}
   if((ctx.preview||w.chapter>=6)&&!w.resume||w.chapter>=1&&p.from==='rush'){mode='pick';sheet=null;time=0;sleeperless();return;}
   const r=w.resume;begin(r?r.ch:nextChapter(w),r);},
  exit(){off?.();off=null;if(mode==='play'&&sim&&!sim.done&&sim.perch>0)keep();clean();mode='off';audio.level(0);ctx.gfx.setGrey(0,.3);},
  visible(v){if(!v&&mode==='play'&&!sim.done&&!paused)pause();},
  resize(){if(sleeper)sleeper.still=ui.portrait?{w:9.5,up:-.16}:{w:19,up:-.02};},
  update(dt){time+=dt;
   if(mode==='play'){if(paused){return;}play(dt);}
   else if(mode==='card'){res.t+=dt;view.update(dt,1,1);sim.endT+=dt;}
   else if((mode==='asleep'||mode==='pick')&&sleeper){sleeper.Z.pose(mode==='asleep'?'sleep':'idle');sleeper.update(dt,1,1);if(mode==='asleep')sleeper.Z.pose('sleep');}},
  get homeAt(){return mode==='play'&&!paused?'low':'';},
  drawUI(ui,dt){
   if(mode==='play'){
    if(sim.done||look>0){story&&hud.line(story.line,story.alpha());return;}
    hud.top(dt,sim,L.tag||vr?known():null);if(!paused)shyTip();const L1=story.line,titleOn=first1&&runT<(ch===0&&!vr?2.5:3.1)&&!note;hud.title(titleOn&&!paused&&!coach?smooth(runT*1.6)*smooth(((ch===0&&!vr?2.5:3.1)-runT)*2):0,(ch>0||vr>0)&&levelOf(W(),ch)<2?t('w.ft',{f:featName(ch,levelOf(W(),ch))}):'');if((!titleOn||L1?.kind==='now'||L1?.kind==='echo')&&!(coach==='hold'||coach==='letgo'))hud.line(L1,story.alpha());
    if(word&&noteT>0)hud.note(word,smooth(noteT*3),{y:ui.portrait?.3:.32});
    if(ghost){const s=sim.t;{const n=splits.pass(ghost,s,sim.x);if(n&&n<4){audio.play(splits.gap<=0?'gem':'mote',{pitch:splits.gap<=0?1+.12*n:.7});view.kick?.(.5);}drawSplits(ui,splits,ghost,view.screen,paused?0:dt,ctx.reduced);}if(ready>0&&!paused){const q=ready/.7,z=1+.4*(ctx.reduced?0:q%1);ui.g.save();ui.g.translate(ui.W/2,ui.H*.46);ui.g.scale(z,z);ui.text(String(Math.ceil(q)),0,0,{size:120*ui.u,weight:700,align:'center',color:'#ffe27a',shadow:'rgba(4,16,22,.8)'});ui.g.restore();}drawGhost(ui,ghost,s,view.screen,ctx.reduced,sim);if(!paused)drawClock(ui,s,ghost.gap(s,sim.x),ui.safe.t+53*Math.min(1.25,ui.u),dt);if(!paused&&passed()&&splits.flash<=0){word=t('w.race.pass');noteT=1.3;audio.play('gem',{pitch:1.3});audio.play('wind',{pitch:1.7});view.kick?.(1);}}
    if(note)hud.note(t(note),smooth(noteT*2)*smooth((2.8-noteT+.2)*4),{y:ui.portrait?.33:.36});
    if(chap.leaves&&!sim.waitLook){const k=hud.leaves(paused?0:dt,sim.skin,paused?-1:want);if(k>=0)wear(k);}
    {const h=hud.slideButton(paused?0:dt,sim.slideT>0||sim.dive);if(h)down();else if(!hud.slideHeld&&slHeld)up();slHeld=hud.slideHeld;}
    hud.coach(dt,paused?'':coach,coach!=='match'&&coach!=='wearit',want,ch===0&&!vr&&(seen.swing||0)<3);if(view.scenes.flash>0&&!ctx.reduced){ui.g.fillStyle=`rgba(226,238,255,${.34*view.scenes.flash**2})`;ui.g.fillRect(0,0,ui.W,ui.H);}
    {let e=-1;for(let k=0;k<3;k++){const q=L.echoes[k];if(q&&!sim.echo[k]&&q.x>sim.x-2&&q.x-sim.x<16)e=k;}hud.echoNear(e);}
    if(hud.pauseButton()&&!paused)pause();
    if(paused)drawPause(dt);return;}
   if(mode==='card')res.race?drawRace():drawCard();else if(mode==='asleep')drawAsleep();else if(mode==='pick')drawPick();}
 };
 function sleeperless(){sleep();mode='pick';ctx.gfx.setMood('golden',0);audio.music('title',1);}
 function dim(a){const g=ui.g;g.fillStyle=`rgba(6,20,26,${a})`;g.fillRect(0,0,ui.W,ui.H);}
 function drawPause(){ui.nav('wpause','wild.go',!ctx.touch);dim(.5);ui.zone('wild.veil',0,0,ui.W,ui.H,t('w.pause'),{modal:true});const u=ui.u,w=Math.min(ui.W-40,360*u),flat=ui.H<460,bh=(flat?50:60)*u,h=(flat?292:352)*u,x=(ui.W-w)/2,y=Math.max(8,(ui.H-h)/2);ui.panel(x,y,w,h,{bg:'rgba(12,34,42,.95)',r:30*u});
  let q=y+34*u;ui.text(t('w.pause'),ui.W/2,q,{size:30*u,weight:700,align:'center'});q+=30*u;const p=22*u,gap=(flat?10:14)*u;
  if(ui.button('wild.go',{x:x+p,y:q,w:w-p*2,h:bh,label:t('w.go')}))resumeRun();q+=bh+gap;
  const a=!!W().assist;if(ghost){if(ui.button('wild.re',{x:x+p,y:q,w:w-p*2,h:bh,label:t('w.re'),bg:'#9be8ff'})){leg!=null?sprintGo(ch,leg):begin(ch,null,ghost.r);return;}}else if(ui.button('wild.slow',{x:x+p,y:q,w:w-p*2,h:bh,label:`${t('w.slow')}: ${t(a?'w.on':'w.off')}`,bg:a?'#8fe6a4':'#dfe7ea'})){W().assist=!a;sim.setAssist(!a);ctx.save.write();}q+=bh+gap;
  if(ui.button('wild.stop',{x:x+p,y:q,w:w-p*2,h:bh,label:t('w.stop'),bg:'#31525c',fg:'#fff'})){if(sim.perch>0)keep();ctx.go('start');}q+=bh+20*u;
  ui.text(t(ghost?'w.race.lost':'w.kept'),ui.W/2,q,{size:15*u,weight:500,fam:FONT.text,align:'center',color:'#bcd3d8',max:w-40});}
 function drawCard(){const g=ui.g,k=smooth(res.t*1.8),u=ui.u,flat=!ui.portrait&&ui.H<520;g.save();dim(.3*k);const w=Math.min(ui.W-32,(flat?620:376)*u),fh=(flat?31:50)*u,rc=allowed()&&known2(ch)&&(races()[ch]||{t:0}),rh=rc&&!flat?50*u:0,h=Math.min(ui.H-16,(flat?372:508)*u+(rh?rh+10*u:0)),x=(ui.W-w)/2,y=(ui.portrait?ui.H-h-ui.safe.b-14*u:(ui.H-h)/2)+(1-k)*40;g.globalAlpha=k;ui.panel(x,y,w,h,{bg:'rgba(12,34,42,.93)',r:32*u});
  let q=y+(flat?30:36)*u;ui.text(t('w.c'+ch),ui.W/2,q,{size:29*u,weight:700,align:'center',max:w-40});q+=24*u;const nx=PERKS.find(p=>p[1]>gemCount());ui.text(res.perk?t('w.p.'+res.perk):nx?t('w.goal',{p:t('w.g.'+nx[0]),n:nx[1]-gemCount()}):t('w.done'),ui.W/2,q,{size:(res.perk?17:15)*u,weight:res.perk?700:500,fam:FONT.text,align:'center',color:res.perk?'#ffe27a':'#9fd9c0',max:w-36});q+=(flat?14:22)*u;
  const four=!ui.portrait&&res.flow>1,nI=four?4:3,cw=(w-32*u)/nI,ih=(flat?96:118)*u,items=['motes','echoes','gems',...(four?['flow']:[])],R=document.documentElement.lang==='he';
  items.forEach((it,i0)=>{const i=R?nI-1-i0:i0,cx=x+16*u+cw*(i+.5),a=smooth((res.t-.35-i0*.22)*2.4);g.globalAlpha=k*a;const cy=q+(flat?27:32)*u,l1=q+ih-(flat?31:36)*u,l2=q+ih-13*u,o1={size:16*u,weight:600,align:'center',max:cw-6},o2={size:13*u,weight:500,fam:FONT.text,align:'center',color:'#a9c6cc',max:cw-6};
   if(it==='motes'){const e=smooth((res.t-.5)*1.1);ring(g,cx,cy,23*u,clamp(res.motes/res.of)*e,'#ffcf5a');g.save();g.translate(cx,cy);g.rotate(Math.PI/4);const s=8.5*u;g.fillStyle='#ffd976';g.fillRect(-s*.72,-s*.72,s*1.44,s*1.44);g.fillStyle='rgba(255,255,255,.6)';g.fillRect(-s*.72,-s*.72,s*.7,s*.7);g.restore();ui.text(t('w.of',{a:Math.round(res.motes*e),b:res.of}),cx,l1,o1);ui.text(res.bm?t('w.best',{n:Math.max(res.bm,res.motes)}):t('w.motes'),cx,l2,o2);}
   else if(it==='echoes'){let any=false;for(let e0=0;e0<3;e0++){const e=R?2-e0:e0,sp=Math.min(48*u,cw*.32),ex=cx+(e0-1)*sp,ey=cy-(e0===1?4*u:0),on=res.echo[e],kn=on||res.known.includes(e),sel=res.hear===e;any=any||kn;if(sel){g.fillStyle='rgba(255,211,234,.2)';g.beginPath();g.arc(ex,ey,17*u,0,7);g.fill();}
      g.lineWidth=(kn?3.6:2.2)*u;g.lineCap='round';g.strokeStyle=on?'#ffd3ea':kn?'#c9ecff':'rgba(255,255,255,.26)';hud.shell(g,ex,ey,(sel?13:11.5)*u,.4);g.stroke();
      if(kn&&res.t>.9&&ui.zone('wild.shell'+e,ex-sp/2,ey-24*u,sp,48*u,`${t('w.hear')}: ${t('w.shell',{n:e+1})}`,{r:16*u,on:sel})){res.hear=sel?-1:e;res.ht=0;audio.play('echo',{pitch:1+.1*e});if(!sel)ui.say(t(`w.${ch}.e${e}`));}}
     ui.text(`${[0,1,2].filter(e=>res.echo[e]||res.known.includes(e)).length}/3`,cx,l1,o1);if(!any)ui.text(t('w.echoes'),cx,l2,o2);if(any)ui.text(t('w.hear'),cx,l2,{...o2,color:'#ffd3ea'});}
   else if(it==='gems'){for(let e=0;e<5;e++){const on=e<res.gems;hud.gemPath(g,cx+(e-2)*Math.min(19*u,cw*.18),cy+(e%2?4:-4)*u,8.5*u);g.fillStyle=on?'#d9c4ff':'rgba(255,255,255,.08)';g.fill();g.lineWidth=1.8*u;g.lineJoin='round';g.strokeStyle=on?'#fff':'rgba(255,255,255,.3)';g.stroke();}ui.text(`${res.gems}/5`,cx,l1,o1);ui.text(t('w.gems'),cx,l2,o2);}
   else{num(g,'×'+res.flow,cx,cy,30*u,'#ffe9a8');ui.text(t('w.flow'),cx,l1,o1);if(res.bf)ui.text(t('w.best',{n:Math.max(res.bf,res.flow)}),cx,l2,o2);}});
  res.ht+=1/60;const hr=res.hear>=0;g.globalAlpha=k*smooth((res.t-1)*2)*(hr||res.ht<1?smooth(res.ht*4):1);q+=ih+(flat?4:12)*u;const key=hr?`w.${ch}.e${res.hear}`:lastLine(),lw=w-52*u,s=(flat?16.5:18)*u,hh=ui.para(t(key),x+26*u,q,lw,{size:s,align:'center',draw:false}),bh=(flat?52:60)*u,by0=y+h-bh-(flat?14:20)*u-(rh?rh+10*u:0),by=by0-fh-(flat?9:13)*u;const ask=!hr&&!L.tag,hq=ask?s*1.45:0,q0=q+Math.max(0,(by-q-hh-hq)/2-4*u);ui.para(t(key),x+26*u,q0,lw,{size:s,align:'center',color:hr?'#e4f5ff':'#fff'});if(ask)ui.text(t(`w.${ch}.q`),ui.W/2,q0+hh+hq*.55,{size:s*1.08,weight:700,align:'center',color:'#ffe27a',max:lw});
  g.globalAlpha=k*smooth((res.t-1)*2);const two=allowed(),al0=Math.min(w-44*u,(two?rc&&flat?600:420:330)*u),r2=rc&&flat?al0*.34:0,all=al0-(r2?r2+10*u:0),b2=two?all*.4:0,bw=two?all-b2-10*u:all,x0=ui.W/2-al0/2+(R&&r2?r2+10*u:0),go=W().chapter<6?W().chapter:ch;if(res.t>1.4)ui.nav('wcard','wild.next',!ctx.touch);if(res.t>.9&&ui.button('wild.next',{x:R&&two?x0+b2+10*u:x0,y:by0,w:bw,h:bh,label:t('w.next')})){leave();return g.restore();}if(two&&res.t>.9&&ui.button('wild.more',{x:R?x0:x0+bw+10*u,y:by0,w:b2,h:bh,label:t(go===ch?'w.once':'w.onward'),bg:'#31525c',fg:'#fff'})){g.restore();begin(go,null);return;}
  if(rc&&res.t>.9&&ui.button('wild.race',{x:r2?(R?x0-r2-10*u:x0+all+10*u):x0,y:r2?by0:by0+bh+10*u,w:r2||all,h:r2?bh:rh,label:t(r2?'w.races':'w.races2'),bg:'#9be8ff'})&&sheet==null){sheet=ch;ui.refocus?.();audio.play('leaf');}if(rc&&res.t>.9&&!r2){const m=3,X=x0+(R?all-24*u:24*u),Y=by0+bh+10*u+rh/2;g.beginPath();g.arc(X,Y,12*u,0,7);g.fillStyle=m?MEDALS[m-1][1]:'rgba(13,53,80,.2)';g.fill();g.lineWidth=2*u;g.strokeStyle='#fff';g.stroke();g.fillStyle='rgba(13,53,80,.7)';star(g,X,Y,6.5*u);g.fill();}g.globalAlpha=k*smooth((res.t-1.1)*2.4);drawFeat(x+18*u,by,w-36*u,fh,flat);g.restore();if(sheet!=null)drawSheet();}
 // the end of a race: the time, how far from the best, and the three medals
 function drawRace(){const g=ui.g,u=ui.u,r=res.race,k=smooth(res.t*1.8),flat=!ui.portrait&&ui.H<520,R=document.documentElement.lang==='he',w=Math.min(ui.W-32,(flat?560:376)*u),h=Math.min(ui.H-16,(flat?330:res.at?476:452)*u),x=(ui.W-w)/2,y=(ui.portrait?ui.H-h-ui.safe.b-14*u:(ui.H-h)/2)+(1-k)*40,cx=ui.W/2,fast=r.t<r.old-.05,two=allowed();g.save();dim(.3*k);g.globalAlpha=k;ui.panel(x,y,w,h,{bg:'rgba(12,34,42,.97)',r:32*u});if(fast&&!ctx.reduced&&res.t<6){for(let i=0;i<46;i++){const p=res.t*(.17+.07*(i%5))-(i%9)*.05;if(p<0||p>1.1)continue;const z=(5+i%4)*u;g.save();g.translate(((i*.618)%1)*ui.W+Math.sin(res.t*2+i)*18,-20+p*ui.H*1.05);g.rotate(res.t*3+i);g.scale(1,Math.sin(res.t*6+i));g.fillStyle=['#ffd23f','#ff7fb6','#9be8ff','#8ff0a4','#fff1c8'][i%5];g.fillRect(-z/2,-z*.8,z,z*1.6);g.restore();}}
  let q=y+(flat?26:36)*u;ui.text(res.leg!=null?t('w.sp'+res.leg)+' · '+t('w.c'+ch):t('w.c'+ch),cx,q,{size:(flat?20:23)*u,weight:700,align:'center',max:w-40});q+=(flat?44:62)*u;const e=1-(1-clamp(res.t/1.1))**3;num(g,clock(r.t*e),cx,q,(flat?48:64)*u,fast?'#8ff0a4':'#ffe9a8');q+=(flat?36:50)*u;g.globalAlpha=k*smooth((res.t-1)*3);ui.text(raceLine(r),cx,q,{size:(flat?17:20)*u,weight:700,align:'center',color:fast?'#8ff0a4':'#ffd0b8',max:w-40});q+=(flat?42:62)*u;
  const l=(res.leg!=null?legTimes(ch,res.leg):times(ch,L.end)).map(v=>v*aid),best=Math.max(r.m,r.was),sp=w/4.5;for(let i0=0;i0<4;i0++){const i=R?3-i0:i0,mx=cx+(i0-1.5)*sp,on=i<best,z=clamp((res.t-1.2-i*.25)*4),pop=on&&i>=r.was?1+(ctx.reduced?0:1.6*(1-z)**2):1;g.save();g.globalAlpha=k*(on?z:1);g.translate(mx,q);g.scale(pop,pop);g.beginPath();g.arc(0,0,(flat?19:29)*u,0,7);g.fillStyle=on?MEDALS[i][1]:'rgba(255,255,255,.07)';g.fill();g.lineWidth=2.6*u;g.strokeStyle=on?'rgba(255,255,255,.85)':'rgba(255,255,255,.3)';g.stroke();if(on){g.fillStyle='rgba(20,40,50,.55)';star(g,0,0,(flat?10:15)*u);g.fill();}g.restore();g.globalAlpha=k;ui.text(clock(l[i]).slice(0,-2),mx,q+(flat?28:38)*u,{size:15*u,weight:600,align:'center',color:on?'#fff':'#a9c6cc'});}q+=(flat?52:72)*u;
  ui.text(best>3?t('w.race.all'):t('w.race.go',{t:clock(l[best]).slice(0,-2)}),cx,q,{size:15.5*u,weight:600,fam:FONT.text,align:'center',color:'#9fd9c0',max:w-40});
  const bh=(flat?50:60)*u,all=w-44*u,b2=two?all*.47:0,x0=cx-all/2,bw=all-(two?b2+10*u:0),by=y+h-bh-(flat?14:20)*u;
  if(res.at&&!flat){/* the quarters, so that a child sees where the time went */const qy=by-28*u,n=Math.min(4,res.at.length),sw=w/4.6;for(let i0=0;i0<n;i0++){const i=R?n-1-i0:i0,a=res.at[i],X=cx+(i0-(n-1)/2)*sw;ui.path(X-sw*.44,qy-11*u,sw*.88,22*u,11*u);g.fillStyle=a<=0?'rgba(16,110,72,.9)':'rgba(150,56,30,.9)';g.fill();ui.text('\u2066'+(a<=0?'−':'+')+Math.abs(a).toFixed(1)+'\u2069',X,qy+1,{size:14.5*u,weight:700,align:'center'});}}
  if(res.t>1.4)ui.nav('wrace',two?'wild.again':'wild.next',!ctx.touch);if(res.t>.9){if(two&&ui.button('wild.again',{x:R?x0+bw+10*u:x0,y:by,w:b2,h:bh,label:t('w.race2'),...(best>2&&res.leg<2&&res.leg!=null?{bg:'#31525c',fg:'#fff'}:{})})){g.restore();res.leg!=null?sprintGo(ch,res.leg):begin(ch,null,races()[ch]);return;}if(ui.button('wild.next',{x:two&&!R?x0+b2+10*u:x0,y:by,w:bw,h:bh,label:t(res.leg!=null&&two?(best>0&&res.leg<2?'w.sp.next':'w.races'):'w.next'),...(two&&!(best>2&&res.leg<2&&res.leg!=null)?{bg:'#31525c',fg:'#fff'}:{})})){if(res.leg!=null&&two){if(best>0&&res.leg<2){g.restore();sprintGo(ch,res.leg+1);return;}const c=ch;sheet=null;sleeperless();sheet=c;}else leave();}}g.restore();}
 function star(g,x,y,r){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;g[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q);}g.closePath();}
 // the feat of this chapter: a stamp comes down on it when it is won. If not: how far it went, and the way is open
 function drawFeat(x,y,w,h,flat){const g=ui.g,u=ui.u,F=res.feat,R=document.documentElement.lang==='he',T0=1.7,q=res.t-T0,on=F.both||F.won&&q>0,s=(flat?14.5:16)*u,mx=R?x+w-24*u:x+24*u,my=y+h/2,k=F.both?2:F.won?F.lv+1:F.lv;
  ui.path(x,y,w,h,Math.min(h/2,18*u));g.fillStyle=on?'rgba(255,210,90,.17)':'rgba(255,255,255,.07)';g.fill();g.lineWidth=1.6*u;g.strokeStyle=on?'rgba(255,214,110,.75)':'rgba(255,255,255,.16)';g.stroke();
  if(F.won&&q>0&&!res.rang){res.rang=true;audio.play('land',{pitch:.8,gain:1.2});audio.play('power.new');audio.play('chime',{pitch:1.2});ui.say(t('w.ft.won')+' '+featName(ch,F.lv));if(!ctx.reduced)for(let i=0;i<26;i++){const a=i*2.4,v=60+((i*37)%90);res.bits.push([Math.cos(a)*v,Math.sin(a)*v-50,['#ffe27a','#ff86c2','#8fe6a4','#8fdcff'][i%4],2.4+(i%3)]);}}
  const name=F.both?t('w.ft.both'):featName(ch,F.lv),side=F.both?'':F.won?(F.lv?t('w.ft.both'):t('w.ft.next',{f:featName(ch,1)})):(F.kind==='row'||F.kind==='gold')&&res.t%8>4.5?t('w.ft.h30'):t(F.kind==='chain'?'w.ft.x':F.kind==='whole'?'w.ft.m':'w.ft.n',{a:F.n,b:F.of}),main=F.won&&q>0?`${t('w.ft.won')} ${name}`:F.both?name:t('w.ft',{f:name});
  const l=x+44*u,r=x+w-14*u,W1=w-58*u,o={weight:700,color:on?'#ffe9a8':'#fff'},o2={size:s*.9,weight:500,fam:FONT.text,color:on?'#ffe9c8':'#bfe6d2'};
  if(flat&&side){ui.text(main,R?x+w-44*u:l,my,{...o,size:s,max:W1*.55});ui.text(side,R?x+14*u:r,my,{...o2,align:'end',max:W1*.43});}
  else{const a={max:W1},X=R?x+w-44*u:l;ui.text(main,X,side?y+h*.32:my,{...o,...a,size:s});if(side)ui.text(side,X,y+h*.71,{...o2,...a});}
  const big=F.won&&q>0?1+(ctx.reduced?0:1.9*Math.pow(1-clamp(q*4.2),2)):1;g.save();g.translate(mx,my);if(F.won&&q>0){const e=clamp(q*1.6);if(e<1){g.globalAlpha*=1-e;g.lineWidth=4*u;g.strokeStyle='#ffe27a';g.beginPath();g.arc(0,0,(12+46*e)*u,0,7);g.stroke();g.globalAlpha/=1-e;}g.rotate(-.16);}hud.medal(g,0,0,(flat?12.5:16)*u*big,F.won&&q<=0?F.lv:k);g.restore();
  if(q>0&&q<1.3)for(const[vx,vy,c,z]of res.bits){g.globalAlpha=clamp(1.3-q);g.fillStyle=c;g.beginPath();g.arc(mx+vx*q*u*1.5,my+(vy*q*1.5+150*q*q)*u,z*u,0,7);g.fill();}g.globalAlpha=1;}
 function ring(g,x,y,r,f,c){g.lineCap='round';g.lineWidth=r*.2;g.strokeStyle='rgba(255,255,255,.16)';g.beginPath();g.arc(x,y,r,0,7);g.stroke();if(f>0){g.strokeStyle=c;g.beginPath();g.arc(x,y,r,-Math.PI/2,-Math.PI/2+f*Math.PI*2);g.stroke();}}
 function num(g,s,x,y,size,c='#fff'){ui.font(size,700);g.direction='ltr';g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y+size*.04);}
 function drawAsleep(){ui.nav('wrest','wild.field',!ctx.touch);const u=ui.u,k=smooth(time*1.2),g=ui.g,flat=ui.H<460,w=Math.min(ui.W-36,(flat?560:370)*u),bh=(flat?50:58)*u,gap=12*u;g.save();g.globalAlpha=k;
  const h1=ui.para(t('w.asleep'),0,0,w-48*u,{size:24*u,weight:600,fam:FONT.title,draw:false}),h2=ui.para(t('w.asleep2'),0,0,w-48*u,{size:16*u,draw:false}),bt=flat?bh:bh*2+gap,h=h1+h2+bt+62*u,x=(ui.W-w)/2,y=flat?ui.H-h-10:ui.H-ui.safe.b-h-26*u;ui.panel(x,y,w,h,{r:30*u});let q=y+20*u;
  ui.para(t('w.asleep'),x+24*u,q,w-48*u,{size:24*u,weight:600,fam:FONT.title,align:'center'});q+=h1+8*u;ui.para(t('w.asleep2'),x+24*u,q,w-48*u,{size:16*u,align:'center',color:'#cfe2e6'});q+=h2+16*u;
  const p=22*u,bw=flat?(w-p*2-gap)/2:w-p*2;const R=document.documentElement.lang==='he'&&flat;if(ui.button('wild.field',{x:R?x+p+bw+gap:x+p,y:q,w:bw,h:bh,label:t('w.next')}))leave();if(ui.button('wild.home',{x:flat&&!R?x+p+bw+gap:x+p,y:flat?q:q+bh+gap,w:bw,h:bh,label:t('w.home'),bg:'#31525c',fg:'#fff'}))ctx.go('start');g.restore();}
 // six painted places. After the story each one waits with another way and another light, and shows which shells are still silent
 function endOf(i,r){const k=i+'.'+r.v+r.g;if(!ends[k]){const l=level(i,r.v);ends[k]=r.g&&i===5?Math.min(l.end,l.calm+34):l.end;}return ends[k];}
 function drawPick(){const u=ui.u,g=ui.g,wide=!ui.portrait,n=wide?3:1,rows=6/n,flat=ui.H<460,R=document.documentElement.lang==='he',plants=(ctx.save.data.field.journal||[]).length,foot=(plants?(flat?70:94):(flat?62:78))*u;const again=(W().chapter||0)>=6,top=ui.safe.t+(flat?(again?54:44):again?92:72)*u,w=Math.min(ui.W-28,(wide?900:384)*u),gap=(flat?10:11)*u,bh=Math.min((flat?140:wide?190:92)*u,(ui.H-top-foot-ui.safe.b-gap*(rows-1))/rows),x=(ui.W-w)/2,bw=(w-gap*(n-1))/n;dim(.42);
  ui.text(t('w.pick'),ui.W/2,top-(flat?(again?36:22):again?56:32)*u,{size:(flat?24:28)*u,weight:700,align:'center',shadow:'rgba(0,0,0,.5)'});const nx=PERKS.find(p=>p[1]>gemCount());if(again)ui.text(nx?t('w.goal',{p:t('w.g.'+nx[0]),n:nx[1]-gemCount()}):t('w.other'),ui.W/2,top-(flat?14:26)*u,{size:(flat?14:15.5)*u,weight:500,fam:FONT.text,align:'center',color:'#ffe9b8',max:ui.W-30,shadow:'rgba(0,0,0,.5)'});
  for(let i=0;i<6;i++){const c=i%n,r=i/n|0,X=x+(R?n-1-c:c)*(bw+gap),Y=top+r*(bh+gap),E=W().echoes[i]||[],open=ctx.preview||i<=W().chapter,v=way(i),id='wild.ch'+i,dn=open&&ui.isDown(id),dy=dn?3:0,rr=Math.min(20*u,bh*.24),img=scene(i,lights(i,v)[0],bw,bh);
   g.save();ui.path(X,Y+4,bw,bh,rr);g.fillStyle='rgba(4,14,20,.55)';g.fill();ui.path(X,Y+dy,bw,bh,rr);g.save();g.clip();if(!open)g.globalAlpha=.35;if(R){g.translate(X+bw,Y+dy);g.scale(-1,1);g.drawImage(img,0,0,bw,bh);}else g.drawImage(img,X,Y+dy,bw,bh);g.restore();
   g.save();ui.path(X,Y+dy,bw,bh,rr);g.clip();const gr=wide?g.createLinearGradient(0,Y+bh*.28,0,Y+bh):g.createLinearGradient(R?X+bw:X,0,R?X+bw*.3:X+bw*.7,0);gr.addColorStop(wide?1:0,'rgba(6,18,26,.86)');gr.addColorStop(wide?0:1,'rgba(6,18,26,0)');g.fillStyle=gr;g.fillRect(X,Y+dy,bw,bh);g.restore();
   ui.path(X+1,Y+dy+1,bw-2,bh-2,rr-1);g.lineWidth=2;g.strokeStyle=dn?'#ffe27a':'rgba(255,255,255,.3)';g.stroke();if(!open)g.globalAlpha=.5;
   const pad=14*u,tx=R?X+bw-pad:X+pad,s1=Math.min(22*u,bh*.27),s2=Math.min(13.5*u,bh*.165),mw=wide?bw-pad*2-(open?64*u:0):bw*.62,y2=wide?Y+dy+bh-pad*.7-s2*.6:Y+dy+bh*.70,y1=y2-s1*.62-s2*.75;
   ui.text(t('w.c'+i),tx,y1,{size:s1,weight:700,max:wide?bw-pad*2-(open?66*u:0):mw,shadow:'rgba(0,0,0,.45)'});ui.text(t('w.chapter',{n:i+1}),tx,y2,{size:s2,weight:500,fam:FONT.text,color:'#d8e8ec',max:mw,shadow:'rgba(0,0,0,.45)'});
   // a dark pill behind the gems and the shells, so that they never sink into the painting
   if(open){const pw=74*u,px=R?X+pad-8*u:X+bw-pad+8*u-pw,sy=wide?y2:Y+dy+bh-15*u;ui.path(px,sy-31*u,pw,42*u,11*u);g.fillStyle='rgba(6,18,26,.62)';g.fill();}
   if(open)for(let e=0;e<3;e++){const q=E.includes(e),sx=wide?(R?X+pad+(2-e)*19*u+6*u:X+bw-pad-(2-e)*19*u-6*u):(R?X+pad+(2-e)*20*u+4*u:X+bw-pad-(2-e)*20*u-4*u),sy=wide?y2:Y+dy+bh-15*u;g.lineCap='round';g.lineWidth=4.4*u;g.strokeStyle='rgba(6,18,26,.55)';hudShell(g,sx,sy,7*u);g.stroke();g.lineWidth=(q?2.8:1.7)*u;g.strokeStyle=q?'#ffd3ea':'rgba(255,255,255,.55)';hudShell(g,sx,sy,7*u);g.stroke();}
   // the feat that waits here, or the stamps already won
   if(open){const l=levelOf(W(),i),fs=Math.min(12.5*u,bh*.15),tl=l>1?'':featName(i,l),mr=8*u;ui.font(fs,600);const n=l>1?2:l+1,rc=races()[i]&&allowed()?races()[i]:null,tw=tl?Math.min(g.measureText(tl).width,bw*(rc?.42:.66)):0,pw=mr*2*n+tw+(tl?20:14)*u,ph=mr*2+6*u,px=R?X+bw-pw-7*u:X+7*u,py=Y+dy+7*u;ui.path(px,py,pw,ph,ph/2);g.fillStyle='rgba(6,18,26,.66)';g.fill();for(let e=0;e<n;e++){const d=(5*u+mr)+e*mr*2.05;medalAt(g,R?px+pw-d:px+d,py+ph/2,mr*.92,e<l?e+1:0);}if(tl)ui.text(tl,R?px+10*u:px+pw-10*u,py+ph/2+.5,{size:fs,weight:600,align:'end',max:tw+1,color:'#ffe9b8'});}
   // the moon gems of this place, above its shells
   if(open){const G=W().gems?.[i]||[];for(let e=0;e<5;e++){const q=G.includes(e),k=4-e,sx=R?X+pad+k*13*u+4*u:X+bw-pad-k*13*u-4*u,sy=(wide?y2:Y+dy+bh-15*u)-21*u;hud0gem(g,sx,sy,5.2*u);g.fillStyle=q?'#d9c4ff':'rgba(6,18,26,.5)';g.fill();g.lineWidth=1.3*u;g.strokeStyle=q?'#fff':'rgba(255,255,255,.5)';g.stroke();}}
   g.restore();if(ui.zone(id,X,Y,bw,bh,`${t('w.chapter',{n:i+1})}: ${t('w.c'+i)}. ${E.length}/3 ${t('w.echoes')}`,{r:rr,off:!open})&&open&&sheet==null)begin(i,W().resume?.ch===i?W().resume:null);
   // the own best trip of this place: time, medal, and straight into the race
   if(open&&known2(i)&&allowed()){const fs=Math.min(14.5*u,bh*.17),ph=Math.max(28*u,fs*2),lb=t('w.races'),m=won(i);ui.font(fs,700);const pw=g.measureText(lb).width+ph*1.05+(m?34*u:12*u),px=R?X+7*u:X+bw-pw-7*u,py=Y+dy+6*u;ui.path(px,py,pw,ph,ph/2);g.fillStyle=ui.isDown('wild.rc'+i)?'#d8f7ff':'#9be8ff';g.fill();const mx=R?px+pw-ph*.56:px+ph*.56;g.fillStyle=m?'#ffb52e':'#0d3550';star(g,mx,py+ph/2,ph*.32);g.fill();ui.text(lb+(m?'  '+m+'/12':''),px+pw/2+(R?-1:1)*ph*.36,py+ph/2+.5,{size:fs,weight:700,align:'center',color:'#0d3550',max:pw-ph});if(ui.zone('wild.rc'+i,px-6*u,Y,pw+13*u,Math.max(44*u,ph+12*u),t('w.races2')+'. '+t('w.c'+i),{r:ph/2})&&sheet==null){sheet=i;audio.play('leaf');ui.refocus?.();}}}
  if(sheet!=null){drawSheet();return;}
  ui.nav('wmap','wild.home',false);
  const hb=(flat?44:52)*u,hy=ui.H-ui.safe.b-hb-(flat?8:12)*u;if(plants)ui.text(t('w.grow'),ui.W/2,hy-(flat?11:17)*u,{size:14*u,weight:500,fam:FONT.text,align:'center',color:'#cfe9d8',max:ui.W-40});if(ui.button('wild.home',{x:ui.W/2-110*u,y:hy,w:220*u,h:hb,label:t('w.home'),bg:'#31525c',fg:'#fff'}))ctx.go('start');}
 // the races of one chapter: three sprints, and the whole way against the own best trip
 function drawSheet(){const c=sheet,g=ui.g,u=ui.u,flat=ui.H<460,R=document.documentElement.lang==='he',whole=races()[c],n=whole?4:3,w=Math.min(ui.W-28,(flat?620:384)*u),rh=(flat?58:74)*u,cols=flat?2:1,rows=Math.ceil(n/cols),gap=10*u,h=(flat?58:76)*u+rows*(rh+gap)+(flat?56:74)*u,x=(ui.W-w)/2,y=(ui.H-h)/2;dim(.72);ui.nav('wsheet','wild.sp0',!ctx.touch);ui.zone('wild.veil',0,0,ui.W,ui.H,t('w.races2'),{modal:true});ui.panel(x,y,w,h,{bg:'rgba(12,34,42,.97)',r:30*u});ui.text(t('w.races2'),ui.W/2,y+(flat?22:28)*u,{size:(flat?21:25)*u,weight:700,align:'center',max:w-40});ui.text(t('w.c'+c),ui.W/2,y+(flat?43:54)*u,{size:14.5*u,weight:500,fam:FONT.text,align:'center',color:'#9fd9c0',max:w-40});
  const y0=y+(flat?58:74)*u,cw=(w-28*u-(cols-1)*gap)/cols;for(let i=0;i<n;i++){const r=i<3?sprints(c)[i]:whole,X=x+14*u+(R?cols-1-i%cols:i%cols)*(cw+gap),Y=y0+Math.floor(i/cols)*(rh+gap),id='wild.sp'+i,dn=ui.isDown(id),m=!r?0:i<3?legMedal(c,i,r.t/(r.a||1)):medalOf(c,r.end||endOf(c,r),r.t/(r.a||1)),tx=R?X+cw-16*u:X+16*u;ui.path(X,Y+(dn?2:0),cw,rh,18*u);g.fillStyle=i<3?'#9be8ff':'#ffe3a6';g.fill();ui.text(t(i<3?'w.sp'+i:'w.sp3'),tx,Y+rh*.34,{size:19*u,weight:700,color:'#0d3550',max:cw*.55});ui.text(r?t('w.sp.best',{t:'\u2066'+clock(r.t)+'\u2069'}):t('w.sp.new'),tx,Y+rh*.70,{size:14.5*u,weight:600,color:'#0d3550',max:cw*.55});
   for(let e0=0;e0<4;e0++){const e=e0,z=10.5*u,X1=R?X+18*u+(3-e)*z*2.25:X+cw-18*u-(3-e)*z*2.25;g.beginPath();g.arc(X1,Y+rh/2,z,0,7);g.fillStyle=e<m?MEDALS[e][1]:'rgba(13,53,80,.16)';g.fill();g.lineWidth=1.8*u;g.strokeStyle=e<m?'#fff':'rgba(13,53,80,.35)';g.stroke();if(e<m){g.fillStyle='rgba(13,53,80,.75)';star(g,X1,Y+rh/2,z*.58);g.fill();}}
   if(ui.zone(id,X,Y,cw,rh,t(i<3?'w.sp'+i:'w.sp3')+'. '+(r?clock(r.t):t('w.sp.new')),{r:18*u})){if(i<3)sprintGo(c,i);else{sheet=null;begin(c,null,whole);}return;}}
  const bh=(flat?42:50)*u;if(ui.button('wild.back',{x:ui.W/2-90*u,y:y+h-bh-12*u,w:180*u,h:bh,label:t('w.sp.back'),bg:'#31525c',fg:'#fff',esc:true})){sheet=null;ui.refocus?.();}}
 function medalAt(...a){medal0||=createHud(ctx,CHAPTERS[0],{end:1,chase:1}).medal;medal0(...a);}
 function hud0gem(g,x,y,r){g.beginPath();g.moveTo(x,y-r*1.15);g.lineTo(x+r*.8,y-r*.25);g.lineTo(x,y+r*1.15);g.lineTo(x-r*.8,y-r*.25);g.closePath();}
 function hudShell(g,x,y,r){g.beginPath();for(let i=0;i<=22;i++){const q=i/22,an=q*Math.PI*3.9+.4,Q=r*(.12+.88*Math.pow(q,1.25));g[i?'lineTo':'moveTo'](x+Math.cos(an)*Q,y+Math.sin(an)*Q);}}
};
