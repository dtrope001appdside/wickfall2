// What lasts from one run to the next: three goals at a time, the six pieces of the story, the bank of sparks with its looks, and the worlds seen.
// Everything is earned by running. There is no clock and no streak, nothing to buy, and stopping never costs anything: sparks and pieces are kept at once.
// createQuest(save.data.dash,{write}): start(R), event(e,R) and step(R) (both give back the goals just done: [{text}] or null), finish(R)
// -> {doneGoals:[text], newLook, relics:[w], next:{kind,text}, bank, gained}, goals(), looks(), pick(id), story(), end(), worlds() (newest last), relics, relicCount.
import {add,t} from '../core/i18n.js';
add({'d.l.leaf':'Leaf','d.l.ember':'Ember','d.l.frost':'Frost','d.l.petal':'Blossom','d.l.bolt':'Lightning','d.l.star':'Night Star','d.l.gold':'Golden Heart',
'd.g.metres':'Run {n} m in one run','d.g.clean':'Run {n} m without a slip','d.g.sparks':'Collect {n} sparks in one run','d.g.allsparks':'Collect {n} sparks','d.g.score':'Score {n} points in one run',
'd.g.jump':'Jump {n} times','d.g.slide':'Slide {n} times','d.g.turn':'Take {n} corners','d.g.near':'{n} close calls','d.g.near.1':'Dodge at the very last moment','d.g.escape':'Shake off {n} ambushes','d.g.escape.1':'Shake off an ambush',
'd.g.grab':'Grab the flying tail {n} times','d.g.grab.1':'Jump and grab the flying tail','d.g.ring':'Fly through {n} rings in one run','d.g.mult':'Reach ×{n}','d.g.rage':'Reach double points {n} times','d.g.rage.1':'Reach double points',
'd.g.gate':'Run through {n} world gates','d.g.gate.1':'Run through a world gate','d.g.worlds':'See {n} worlds in one run','d.g.cart':'Ride {n} carts to the end','d.g.cart.1':'Ride a cart to the end','d.g.chute':'Ride down {n} falls','d.g.chute.1':'Ride down the falls','d.g.flight':'Finish {n} flights','d.g.flight.1':'Finish a flight',
'd.g.item':'Pick up {n} powers','d.g.item.1':'Pick up a power','d.g.blaze':'Blaze {n} times','d.g.blaze.1':'Fill the ring and blaze','d.g.smash':'Smash {n} dangers','d.g.relic':'Find a relic','d.g.calm':'Slip and still get away {n} times','d.g.calm.1':'Slip and still get away',
'd.g.flip':'Turn the world {n} times','d.g.perfect':'{n} perfect turns','d.g.perfect.1':'Turn the world at the very last moment','d.g.mount':'Ride the guardian {n} times','d.g.mount.1':'Ride the guardian','d.g.chain':'Turn the world {n} times in one rhythm','d.g.star':'Collect {n} stars of the past','d.g.stomp':'Smash {n} dangers in one guardian ride',
'd.n.look':'Only {n} sparks to the look: {a}','d.n.look.1':'Only one spark to the look: {a}','d.n.look.far':'{n} sparks to the look: {a}','d.n.gate':'The gate was only {n} m away: {w}','d.n.goal':'Almost: {a} ({b}/{n})','d.n.goal0':'Next goal: {a}','d.n.relic':'A relic waits in the past: {w}','d.n.best':'{n} m more is a new best','d.n.fresh':'Three new goals are waiting','d.n.world':'A new world waits behind the next gate',
'd.st0':'A small chameleon is carved here, on the shoulder of the guardian.','d.st1':'The guardian was no hunter. It kept the lights of the great festival.','d.st2':'It had one friend: a chameleon who could turn the whole world.','d.st3':'One night its heart was stolen. The lights went out, and it forgot.','d.st4':'It does not chase Ziki. It follows a sound it knows. Boom. Boom.','d.st5':'The heart of the guardian beats inside Ziki. It was looking for its friend.',
'd.t.flip':'X: turn the world','d.s.flip':'Tap: turn the world',
'd.end':'The guardian kneels. It hears its heart, and it remembers.','d.end2':'But who stole it? Behind the last gate, something woke up.'},
{'d.l.leaf':'עלה','d.l.ember':'גחלת','d.l.frost':'כפור','d.l.petal':'פריחה','d.l.bolt':'ברק','d.l.star':'כוכב לילה','d.l.gold':'לב הזהב',
'd.g.metres':'לרוץ {n} מטר בריצה אחת','d.g.clean':'לרוץ {n} מטר בלי למעוד','d.g.sparks':'לאסוף {n} ניצוצות בריצה אחת','d.g.allsparks':'לאסוף {n} ניצוצות','d.g.score':'להגיע ל־{n} נקודות בריצה אחת',
'd.g.jump':'לקפוץ {n} פעמים','d.g.slide':'להחליק {n} פעמים','d.g.turn':'לעבור {n} פניות','d.g.near':'להתחמק {n} פעמים ברגע האחרון','d.g.near.1':'להתחמק ברגע האחרון','d.g.escape':'להתחמק מ־{n} מארבים','d.g.escape.1':'להתחמק ממארב',
'd.g.grab':'לתפוס {n} פעמים את הזנב המעופף','d.g.grab.1':'לקפוץ ולתפוס את הזנב המעופף','d.g.ring':'לעוף דרך {n} טבעות בריצה אחת','d.g.mult':'להגיע ל־×{n}','d.g.rage':'להגיע {n} פעמים לניקוד כפול','d.g.rage.1':'להגיע לניקוד כפול',
'd.g.gate':'לעבור {n} שערים בין עולמות','d.g.gate.1':'לעבור בשער לעולם אחר','d.g.worlds':'לראות {n} עולמות בריצה אחת','d.g.cart':'לסיים {n} נסיעות בקרונית','d.g.cart.1':'לסיים נסיעה בקרונית','d.g.chute':'לרדת {n} פעמים במפלים','d.g.chute.1':'לרדת במפלים עד הסוף','d.g.flight':'לסיים {n} טיסות','d.g.flight.1':'לסיים טיסה',
'd.g.item':'לאסוף {n} כוחות','d.g.item.1':'לאסוף כוח','d.g.blaze':'להפעיל להבה {n} פעמים','d.g.blaze.1':'למלא את הטבעת ולהצית להבה','d.g.smash':'לנפץ {n} מכשולים','d.g.relic':'למצוא שריד','d.g.calm':'למעוד ובכל זאת לברוח {n} פעמים','d.g.calm.1':'למעוד ובכל זאת לברוח',
'd.g.flip':'להפוך את העולם {n} פעמים','d.g.perfect':'{n} היפוכים מושלמים','d.g.perfect.1':'להפוך את העולם ממש ברגע האחרון','d.g.mount':'לרכוב על השומר {n} פעמים','d.g.mount.1':'לרכוב על השומר','d.g.chain':'להפוך את העולם {n} פעמים בקצב אחד','d.g.star':'לאסוף {n} כוכבים מהעבר','d.g.stomp':'לנפץ {n} מכשולים ברכיבה אחת על השומר',
'd.n.look':'רק עוד {n} ניצוצות למראה: {a}','d.n.look.1':'עוד ניצוץ אחד למראה: {a}','d.n.look.far':'{n} ניצוצות למראה: {a}','d.n.gate':'רק {n} מטר חסרו עד השער: {w}','d.n.goal':'כמעט: {a} ({b}/{n})','d.n.goal0':'היעד הבא: {a}','d.n.relic':'שריד מחכה בעבר: {w}','d.n.best':'עוד {n} מטר וזה שיא חדש','d.n.fresh':'שלושה יעדים חדשים מחכים','d.n.world':'עולם חדש מחכה מאחורי השער הבא',
'd.st0':'מישהו חרט כאן זיקית קטנה, על הכתף של השומר.','d.st1':'השומר לא היה צייד. הוא שמר על אורות החג הגדול.','d.st2':'הייתה לו חברות אחת: עם זיקית שידעה להפוך את כל העולם.','d.st3':'לילה אחד נגנב הלב שלו. האורות כבו, והוא שכח הכול.','d.st4':'השומר לא רודף אחרי זיקי. הוא הולך אחרי צליל מוכר. בום. בום.','d.st5':'לב השומר פועם בתוך זיקי. כל הזמן הזה הוא חיפש חברות ישנה.',
'd.t.flip':'X: להפוך את העולם','d.s.flip':'נגיעה: להפוך את העולם',
'd.end':'השומר כורע ברך. הוא שומע את הלב שלו, ונזכר.','d.end2':'אבל מי גנב אותו? מאחורי השער האחרון משהו התעורר.'});
// the second chapter, the stars of a world, and the goals of whoever has run for long
add({'d.me0':'They hung the jungle lanterns by hand, one for every home.','d.me1':'In the forge they cast a bell. The guardian rang it every morning.','d.me2':'The crystals could sing, and everybody knew the second verse.','d.me3':'From the white towers, paper birds flew down to the feast.','d.me4':'The ships came home for one night, and the sea lay still.','d.me5':'A chameleon rode at the head of the parade, high on its shoulder.',
'd.mall':'Six memories. Now it knows who it is. In the next run the guardian stays golden.','d.mend':'A whole run without fear. The guardian walks home, and no longer alone.',
'd.g.late':'{n} perfect turns in a row and no other turn','d.g.pure':'Cross {n} worlds without a slip','d.g.pure.1':'Cross a whole world without a slip',
'd.st.1':'Reach the next gate','d.st.2':'Reach the gate without a slip','d.st.3':'No slip and 5 perfect turns','d.st.all':'All three stars'},
{'d.me0':'את פנסי הג׳ונגל תלו ביד, פנס אחד לכל בית.','d.me1':'בנפחייה יצקו פעמון. השומר צלצל בו בכל בוקר.','d.me2':'הבדולחים ידעו לשיר, וכולם הכירו את הבית השני.','d.me3':'מהמגדלים הלבנים עפו ציפורי נייר אל החגיגה.','d.me4':'הספינות חזרו הביתה ללילה אחד, והים היה שקט.','d.me5':'זיקית אחת רכבה בראש התהלוכה, גבוה על הכתף שלו.',
'd.mall':'שישה זיכרונות. עכשיו הוא יודע מי הוא. בריצה הבאה השומר נשאר זהוב.','d.mend':'ריצה שלמה בלי פחד. השומר הולך הביתה, וכבר לא לבד.',
'd.g.late':'{n} היפוכים מושלמים ברצף, בלי אף היפוך אחר','d.g.pure':'לעבור {n} עולמות בלי למעוד','d.g.pure.1':'לעבור עולם שלם בלי למעוד',
'd.st.1':'להגיע לשער הבא','d.st.2':'להגיע לשער בלי למעוד','d.st.3':'בלי למעוד, ועם 5 היפוכים מושלמים','d.st.all':'כל שלושת הכוכבים'});
// need: sparks earned in all runs together. hex: the body, bands: five stripes, trail: see fx
export const LOOKS=[['leaf',0,'#2fc07a',[],'none'],['ember',150,'#ff6a2b',['#ffd23f',null,'#ffd23f',null,'#ffd23f'],'ember'],['frost',700,'#5fd0ff',['#ffffff',null,'#ffffff',null,'#ffffff'],'frost'],['petal',2000,'#ff7fb6',['#fff0f6','#ff4f8f','#fff0f6','#ff4f8f','#fff0f6'],'petal'],['bolt',5000,'#ffdc2e',['#3d46ff',null,'#3d46ff',null,'#3d46ff'],'bolt'],['star',11000,'#6a4cff',['#8ff0ff','#ffffff','#8ff0ff','#ffffff','#8ff0ff'],'star'],['gold',22000,'#ffb81f',['#fff6c8','#ff5a3c','#fff6c8','#ff5a3c','#fff6c8'],'gold']].map(([id,need,hex,bands,trail])=>({id,need,hex,bands,trail}));
// the goals, easy ones first: what is counted, and how much of it. ONE: within one run, the others add up over all runs
const WERE=[0,150,400,900,1800,3500,6000]; // what they needed before: whoever had one keeps it (D.had: so many are open whatever the bank says)
const ONE=new Set(['metres','clean','sparks','score','ring','mult','worlds','chain','stomp','late']);
// goals that need the shift: one at a time, so that somebody who has not found it yet still gets on
const TURN=new Set(['flip','perfect','mount','chain','star','stomp','relic','late']);
export const GOALS=`metres 300|jump 8|flip 5|sparks 40|mount 1|slide 8|turn 6|perfect 1|near 1|allsparks 150|metres 600|clean 200|star 30|escape 1|item 2|mult 3|cart 1|blaze 1|gate 1|chain 3|sparks 120|jump 40|flip 40|chute 1|flight 1|relic 1|stomp 8|near 8|score 5000|calm 2|perfect 10|mount 3|grab 1|metres 1200|ring 3|slide 40|star 200|turn 40|mult 5|smash 25|chain 5|pure 1|stomp 10|late 4|escape 4|clean 700|allsparks 800|item 10|gate 4|flip 150|worlds 3|sparks 300|grab 4|near 25|perfect 40|mount 10|chain 8|late 8|score 25000|rage 1|metres 2500|ring 8|blaze 10|mult 9|chain 12|pure 3|clean 1500|worlds 4|escape 12|smash 100|rage 4|score 80000|metres 4000`.split('|').map(s=>{const[k,n]=s.split(' ');return{id:k+n,k,n:+n};});
const six=a=>[0,1,2,3,4,5].map(i=>Array.isArray(a)&&+a[i]>0?+a[i]:0),num=v=>Number.isFinite(+v)&&+v>0?+v:0;
export function createQuest(D,{write=()=>{}}={}){
 // an older notebook has none of this, and a damaged one must not stop a run
 D.relics=six(D.relics).map(v=>v?1:0);D.mems=six(D.mems).map(v=>v?1:0);D.stars=six(D.stars).map(v=>Math.min(3,v|0));D.gold=Math.min(2,num(D.gold)|0);D.runs=num(D.runs)||(num(D.told)>=3?6:num(D.told));if(!Array.isArray(D.ghost)||!D.ghost.every(Number.isFinite))D.ghost=[];D.seen=six(D.seen);if(!D.seen.some(Boolean))D.seen[0]=1;D.bank=num(D.bank);D.told=num(D.told);D.gone=Array.isArray(D.gone)?D.gone.filter(x=>typeof x==='string'):[];D.round=num(D.round);
 D.goals=(Array.isArray(D.goals)?D.goals:[]).filter(g=>g&&num(g.n)&&GOALS.some(q=>q.id===g.id)).slice(0,3).map(g=>({id:g.id,n:num(g.n),have:num(g.have)}));
 if(!Number.isFinite(D.had))D.had=WERE.filter(n=>D.bank>=n).length;
 const open=o=>D.bank>=o.need||LOOKS.indexOf(o)<D.had,look=id=>LOOKS.find(o=>o.id===id);if(!look(D.look)||!open(look(D.look)))D.look='leaf';
 if(!Number.isFinite(D.shown))D.shown=LOOKS.filter(open).length; // so many looks have been announced
 const def=g=>GOALS.find(q=>q.id===g.id),done=g=>g.have>=g.n,text=g=>{const k='d.g.'+def(g).k,one=t(k+'.1');return g.n===1&&one!==k+'.1'?one:t(k,{n:g.n});};
 let run=null,sparks=0,gained=0,cleanFrom=0,found=[],worlds=1,rings=0,late=0,turned=false,here=0,neat=true,exact=0,news=[],trace=[],ends=null;
 // the best run once more: where it was every half second, metres*4+lane. A new best takes its place
 const remember=()=>{if(run&&trace.length>16&&trace[trace.length-1]>>2>(D.ghost.length?D.ghost[D.ghost.length-1]>>2:0))D.ghost=trace.slice(0,1200);};
 // three goals of three different kinds. After the last one it starts again with greater numbers
 function fill(){D.goals=D.goals.filter(g=>!done(g)&&!(def(g).k==='relic'&&Q.relicCount===6));for(let guard=0;D.goals.length<3&&guard<9;guard++){const full=D.goals.filter(g=>TURN.has(def(g).k)).length>0,q=GOALS.find(q=>!D.gone.includes(q.id)&&!(full&&TURN.has(q.k))&&!D.goals.some(g=>def(g).k===q.k)&&!(q.k==='relic'&&Q.relicCount===6));
   if(q)D.goals.push({id:q.id,n:['mult','relic','worlds','chain','stomp','late','pure'].includes(q.k)?q.n:Math.round(q.n*(1+D.round*.5)),have:0});else{D.gone=D.goals.map(g=>g.id);D.round++;}}}
 // k: what happened. add: so much more; or to: so much in this run
 function count(k,add,to){let out=null;for(const g of D.goals){if(def(g).k!==k||done(g))continue;g.have=Math.min(g.n,to!=null?Math.max(g.have,Math.floor(to)):g.have+add);if(done(g)){D.gone.push(g.id);(out||=[]).push({text:text(g)});}}if(out)write();return out;}
 const both=(...l)=>{const a=l.filter(Boolean).flat();return a.length?a:null;};
 const bank=R=>{const n=R.sparks-sparks;if(n<=0)return null;sparks=R.sparks;gained+=n;D.bank+=n;return count('allsparks',n);};
 const see=w=>{if(!D.seen[w]){D.seen[w]=Math.max(...D.seen)+1;write();}};
 const near=()=>{const l=[];
  if(ends)return{kind:'end',text:ends};if(found.length&&Q.second&&D.mems.some(Boolean)&&found[found.length-1]>5)return{kind:'story',text:t(D.mems.every(Boolean)?'d.mall':'d.me'+(found[found.length-1]-6))};
  if(found.length)return Q.end()?{kind:'end',text:Q.end().join(' ')}:{kind:'story',text:t('d.st'+(Q.relicCount-1))};
  const c=LOOKS.find(o=>!open(o));if(c){const n=c.need-D.bank;l.push({kind:'look',k:Math.max(gained/(gained+n),D.bank/c.need*.7),text:t(n===1?'d.n.look.1':n>gained&&n>60?'d.n.look.far':'d.n.look',{n,a:t('d.l.'+c.id)})});} /* near is what another run like this one brings */
  // the gate that this run nearly reached, and a world behind it, rather one that has never been seen
  const e=run?.P?.list.find(S=>S.turn===2&&!S.took),m=e?Math.ceil(e.d0+e.len-run.d):999;if(m>1&&m<=150)l.push({kind:'gate',k:1-m/400,text:t('d.n.gate',{n:m,w:t('d.w'+(e.ways.find(w=>!D.seen[w])??e.ways[0]))})});
  for(const g of D.goals)if(!done(g))l.push({kind:'goal',k:g.have/g.n,text:g.n>1&&g.have/g.n>=.5?t('d.n.goal',{a:text(g),b:g.have,n:g.n}):t('d.n.goal0',{a:text(g)})});
  if(run&&D.best>run.d&&run.d>D.best*.8)l.push({kind:'best',k:run.d/D.best*.6, /* the line above says it already */text:t('d.n.best',{n:Math.max(1,Math.floor(D.best)-Math.floor(run.d)+1)})});
  const w=Q.worlds().reverse().find(w=>!D.relics[w]);if(w!=null)l.push({kind:'relic',k:.45,text:t('d.n.relic',{w:t('d.w'+w)})});else if(Q.relicCount<6)l.push({kind:'world',k:.45,text:t('d.n.world')});
  l.sort((a,b)=>b.k-a.k);return l[0]?{kind:l[0].kind,text:l[0].text}:{kind:'goal',text:t('d.n.fresh')};};
 const Q={
  start(R){if(run&&run!==R)Q.leave();fill();for(const g of D.goals)if(ONE.has(def(g).k)&&!done(g))g.have=0;run=R;sparks=gained=cleanFrom=0;found=[];worlds=1;rings=0;late=0;turned=false;here=R.sec?.world||0;neat=true;exact=0;news=[];trace=[];ends=null;},
  event(e,R){switch(e.k){
   case'jump':case'slide':case'near':case'escape':case'grab':case'rage':case'item':case'blaze':case'calm':case'mount':
    if(e.k==='calm'&&!R.slips)return null; /* the guardian at the start of a run */return count(e.k,1);
   // a flip that is followed by no `perfect` was not in the last moment
   case'flip':if(e.auto)return null;if(turned)late=0;turned=true;return count('flip',1);
   case'perfect':turned=false;exact++;return both(count('perfect',1),count('late',0,++late));
   case'chain':return count('chain',0,e.n);
   case'spark':return e.c?.phase===2?count('star',1):null;
   case'smash':return both(count('smash',1),e.ride?count('stomp',0,e.ride):null);
   case'level':return count(e.up?'jump':'slide',1);
   case'turn':return e.late?null:count('turn',1);
   case'ring':return count('ring',0,++rings);
   case'mult':return count('mult',0,e.n);
   case'leave':return count(e.kind,1);
   case'world':{see(e.w);const n=neat?exact>=5?3:2:1,w=here,pure=neat;if(n>D.stars[w]){D.stars[w]=n;news.push({w,n});write();}here=e.w;neat=true;exact=0;return both(count('gate',1),count('worlds',0,++worlds),pure?count('pure',1):null);}
   case'relic':if(e.mem){D.mems[e.w]=1;found.push(e.w+6);if(D.mems.every(Boolean)&&!D.gold)D.gold=1;write();return null;}D.relics[e.w]=1;found.push(e.w);write();return count('relic',1);
   case'slip':neat=false;cleanFrom=R.d;return null;}return null;},
  step(R){return both(bank(R),count('metres',0,R.d),count('clean',0,R.d-cleanFrom),count('sparks',0,R.sparks),count('score',0,R.score));},
  // a run that is left in the middle has earned what it has earned
  leave(){if(run){Q.step(run);remember();}run=null;write();},
  // every step of the rules: where the run is now
  trace(R){while(run===R&&!R.over&&R.t>=trace.length*.5)trace.push(Math.round(R.d)*4+R.lane);},
  // where the best run was after t seconds: {d,lane}, or nothing when there is none, or when it had ended
  ghost(t){const g=D.ghost,i=Math.floor(t*2);if(i+1>=g.length)return null;const a=g[i]>>2,b=g[i+1]>>2;return{d:a+(b-a)*(t*2-i),lane:g[i+(t*2-i>.5?1:0)]&3};},
  // stars that have just been earned: [{w,n}]
  news(){const l=news;news=[];return l;},
  finish(R){if(run!==R)return{doneGoals:[],newLook:null,relics:[],next:null,bank:D.bank,gained:0};Q.step(R);remember();if(R.golden){D.gold=2;ends=t('d.mend');}
   const n=LOOKS.filter(open).length,newLook=n>D.shown?Q.looks()[D.shown++]:null; /* one at a time: the next one waits for the next run */const out={doneGoals:D.goals.filter(done).map(text),newLook,relics:found.map(w=>w%6),next:near(),bank:D.bank,gained};run=null;write();return out;},
  goals:()=>D.goals.map(g=>({text:text(g),have:g.have,n:g.n,done:done(g)})),
  looks:()=>LOOKS.map(o=>({...o,open:open(o),on:o.id===D.look,name:t('d.l.'+o.id)})),
  pick(id){const o=look(id);if(o&&open(o)){D.look=id;write();}return D.look;},
  get look(){return look(D.look);},get relics(){return[...D.relics];},get relicCount(){return D.relics.filter(Boolean).length;},
  get second(){return D.relics.every(Boolean);},get mems(){return[...D.mems];},get stars(){return[...D.stars];},
  // the second chapter: what the memories say, each from its own world
  tales:()=>[0,1,2,3,4,5].map(i=>({text:t('d.me'+i),open:!!D.mems[i]})),tail:()=>D.gold?[t(D.gold>1?'d.mend':'d.mall')]:null,
  story:()=>[0,1,2,3,4,5].map(i=>({text:t('d.st'+i),open:i<Q.relicCount})),
  end:()=>Q.relicCount===6?[t('d.end'),t('d.end2')]:null,
  worlds:()=>[0,1,2,3,4,5].filter(w=>D.seen[w]).sort((a,b)=>D.seen[a]-D.seen[b])};
 fill();return Q;}
