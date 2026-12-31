// Ziki's own music, written for this game and re-arranged by chance every time it plays.
// One small tune (long, short, long, then a leap up and a slow fall) runs through the first five pieces; the sixth is Ziki's lullaby, the seventh is for dancing; the six finales come out of the chase, and the groove is for missions that need a beat.
// A tune is a list of bars; a note is [step, length, midi, rank]. Rank 0 is heard first; higher ranks arrive as the level rises.
const {random}=Math; const chance=p=>random()<p, pick=l=>l[random()*l.length|0], amid=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
export const HOME=[62,66,69,74];                         // D major, when no music plays
const near=(ch,m)=>{let b=ch[0],d=99;for(const c of ch)for(let o=-24;o<=36;o+=12){const e=Math.abs(c+o-m);if(e<d){d=e;b=c+o;}}return b;};

/* ---------- title: a slow swing in six ---------- */
const titleCh=[[50,57,64,66],[47,54,62,66],[43,59,62,64],[45,57,62,64],[42,57,62,66],[43,55,62,66],[40,55,62,67],[45,57,61,64]];
const titleTune=[[[0,2,69],[2,1,71],[3,3,74]],[[0,2,78],[2,1,76],[3,3,71]],[[0,2,71],[2,1,74],[3,2,76],[5,1,74]],[[0,5,76]],
 [[0,2,69],[2,1,71],[3,3,74]],[[0,2,79],[2,1,78],[3,3,74]],[[0,2,76],[2,1,74],[3,2,71],[5,1,69]],[[0,3,69],[3,2,73]]];
const title={scale:[62,64,66,69,71],bpm:138,steps:6,chords:titleCh,uses:['kalimba','pad','bass','flute','hum','pluck'],
 step(b,s,t,a){const c=a.chord,pass=b>>3,i=b&7;
  if(s===0){a.note('bass',c[0]<43?c[0]+12:c[0],t,.5,{len:2.4});c.slice(1).forEach((m,k)=>a.note('pad',m,t-.05,.125,{pan:[-.5,.1,.5][k],len:5}));}
  const shape=[0,2,1,3,2,1][s];if(chance(s===0?.95:s===3?.85:.62))a.note('kalimba',c[shape]+(shape?12:24),t,.3+(s===0?.12:0),{pan:-.35+s*.13});
  if(pass%3!==2)for(const [q,l,m] of titleTune[i])if(q===s){const who=pass%3?"hum":"flute";a.note(who,who==='hum'?m-12:m,t,who==='hum'?.27:.32,{len:l*a.beat*1.05,pan:who==='hum'?.12:-.12});}
  if(pass%3===2&&i===3&&s===2)[74,78,81].forEach((m,k)=>a.note('pluck',m,t+k*a.beat,.22,{pan:.4}));
  if(s===1&&chance(.13))a.hit('bird',t+random()*.4,.1,{pan:random()*1.6-.8});}};

/* ---------- little: a sunny morning, with room for a voice ---------- */
const litCh=[[43,59,62,67],[48,60,64,69],[43,59,62,67],[50,57,62,66],[40,59,64,67],[48,60,64,67],[50,59,62,67],[43,59,62,67]];
const litTune=[[[0,1,62],[1,1,64],[2,2,67],[4,3,71]],[[0,2,69],[2,1,67],[3,1,69],[4,3,64]],[[0,1,62],[1,1,64],[2,2,67],[4,2,71],[6,2,74]],[[0,4,69]],
 [[0,2,71],[2,1,69],[3,1,67],[4,3,64]],[[0,2,64],[2,2,67],[4,2,72],[6,1,69]],[[0,2,71],[2,2,67],[4,2,69],[6,1,66]],[[0,4,67]]];
const little={scale:[55,57,59,62,64],bpm:176,steps:8,swing:.09,chords:litCh,uses:['marimba','kalimba','bass','hum','pad'],
 step(b,s,t,a){const c=a.chord,pass=(b>>3)%4,i=b&7,rest=pass===2;           // every third time round, almost nothing: listening space
  if(s===0||(s===4&&!rest&&chance(.7)))a.note('bass',s?c[2]-12:c[0],t,s?.32:.46,{len:.9});
  if(s===0&&(rest||pass===3))c.slice(1).forEach((m,k)=>a.note('pad',m,t,.12,{pan:k*.4-.4,len:3.4}));
  if([2,5,7].includes(s)&&chance(rest?.3:s===7?.35:.75))a.note('marimba',c[1+((s+i)%3)]+(s===5?12:0),t,.2,{pan:.3});
  if(!rest)for(const [q,l,m] of litTune[i])if(q===s){if(pass===1)a.note('hum',m,t,.23,{len:l*a.beat*1.02,pan:-.1});else a.note('marimba',m+12,t,.42+(q===0?.06:0),{pan:-.2});
   if(pass===3&&q%4===0)a.note('kalimba',near(c,m+16),t+.012,.18,{pan:.45});}
  if(rest&&s===0&&chance(.6))a.note('kalimba',pick(c.slice(1))+24,t+a.beat*2,.2,{pan:.4});
  if(s%2===1&&!rest&&chance(.6))a.hit('shaker',t,.13,{pan:.35});if(s===4&&i%2&&chance(.6))a.hit('log',t,.1,{pan:-.4});
  if(chance(rest?.05:.018))a.hit('bird',t,.09,{pan:random()*1.6-.8});}};

/* ---------- wild: running through the tree tops. The tune comes together as the level rises ---------- */
const wildCh=[[38,57,62,65],[38,57,60,65],[41,57,60,65],[36,55,60,64],[38,57,62,65],[43,55,59,62],[45,55,60,64],[38,57,62,65]];
const wildTune=[[[0,3,69,1],[3,3,72,2],[6,2,74,1],[8,6,77,0]],[[0,3,76,0],[3,3,74,2],[6,8,69,1]],[[0,3,69,1],[3,3,72,2],[6,2,74,2],[8,4,77,0],[12,4,79,1]],[[0,6,76,0],[6,2,74,2],[8,6,72,1]],
 [[0,3,74,1],[3,3,77,2],[6,2,79,2],[8,7,81,0]],[[0,3,79,0],[3,3,77,2],[6,2,74,1],[8,6,71,1]],[[0,3,72,1],[3,3,74,2],[6,2,76,2],[8,4,79,0],[12,4,76,1]],[[0,8,74,0],[12,2,72,2],[14,2,69,2]]];
const wild={scale:[62,65,67,69,72],bpm:448,steps:16,chords:wildCh,uses:['pluck','bass','flute','kalimba','pad'],perc:['low','mid','tak','shaker','wood','rattle'],
 step(b,s,t,a){const c=a.chord,L=a.level,i=b&7,B=a.beat,turn=i===7;
  // hands on skins: 3 + 3 + 2
  if(s===0||s===6)a.hit('low',t,s?.34:.44,{pan:-.08});if(s===10&&L>.3||s===14&&L>.6&&chance(.6))a.hit('low',t,.26,{pan:-.1});
  if(s===12||s===4&&L>.4)a.hit('mid',t,.28+.1*L,{pan:.22});if([3,7,9,11,15].includes(s)&&chance(.12+.4*L))a.hit(chance(.7)?'tak':'mid',t,.1+.08*random(),{pan:.3-.6*random()});
  if(s%2===0||L>.55)a.hit('shaker',t,(s%4===2?.26:.13)*(.6+.5*L),{pan:.42});
  if(L>.62&&[0,3,6,10,12].includes(s))a.hit('wood',t,.12,{pan:-.45});if(turn&&s>=12&&chance(.35+.5*L))a.hit(s<14?'mid':'low',t,.3,{pan:(s-13)*.3,rate:1+.06*(15-s)});
  if(b%4===3&&s===8&&chance(.5))a.hit('rattle',t,.13,{pan:-.5});
  if(s===0)a.note('bass',c[0],t,.46,{len:B*6});if(s===6&&chance(.5+L))a.note('bass',c[1]-(c[1]-c[0]>14?12:0),t,.4,{len:B*3});if(s===10&&L>.35)a.note('bass',c[0]+12,t,.44,{len:B*3});if(s===14&&L>.7)a.note('bass',c[0]+7,t,.3,{len:B*2});
  // plucked figure
  const k=[0,3,6,8,11,14].indexOf(s);if(k>=0&&chance(.6+.4*L))a.note('pluck',c[1+[0,2,1,2,1,0][k]]+(k===3?12:0),t,.27+(s===0?.08:0),{pan:-.3+.12*k});
  else if(L>.5&&s%2===1&&chance((L-.4)*.8))a.note('pluck',c[1+s%3]+12,t,.13,{pan:.5});
  if(s===0&&b%2===0)c.slice(1).forEach((m,j)=>a.note('pad',m,t,.1+.05*(1-L),{pan:j*.6-.6,len:B*30}));
  // the tune gathers: single notes, then phrases, then all of it, then two voices
  const show=L<.18?-1+(b%4<2&&chance(.8)?1:0):L<.4?0:L<.66?1:2, who=(b>>3)%2&&L>.3?'flute':'pluck';
  for(const [q,l,m,r] of wildTune[i])if(q===s&&r<=show){a.note(who,m,t,(who==='flute'?.36:.44)*(.75+.35*L),{len:l*B*1.05,pan:.1});
   if(L>.7&&who==='pluck')a.note('flute',m,t+.01,.26*L,{len:l*B*1.02,pan:.2});if(L>.8)a.note('kalimba',m+12,t+.008,.2,{pan:-.3});if(who==='flute'&&L>.72&&r===0)a.note('flute',near(c,m-5),t,.17,{len:l*B,pan:-.4});}}};

/* ---------- chase: quick feet, bright drums, never frightening ---------- */
const chaseCh=[[38,57,62,65],[38,57,62,65],[34,58,62,65],[36,55,60,64],[38,57,62,65],[41,57,60,65],[43,58,62,67],[45,57,61,64]];
const riff=[0,-1,0,1,-1,0,-1,2,1,-1,0,1,-1,2,3,2];
const chase={scale:[62,65,67,69,72],bpm:592,steps:16,chords:chaseCh,uses:['pluck','bass','flute','marimba'],perc:['low','mid','tak','shaker','wood','knock'],
 step(b,s,t,a){run(b,s,t,a);const c=a.chord,L=a.level,i=b&7,B=a.beat;
  const call=[[0,2,69],[2,1,72],[3,3,74],[6,4,77],[10,5,74]],ans=[[0,2,76],[2,1,74],[3,3,72],[6,8,69]];
  for(const [q,l,m] of i%4===0?call:i%4===1?ans:[])if(q===s)a.note('flute',near(c.concat([60,64]),m),t,.26+.12*L,{len:l*B*1.02,pan:.1});}};
// the engine of the chase, without a tune: the finales run on it as well, so that the snaps stay in step
function run(b,s,t,a){const c=a.chord,L=a.level,i=b&7,B=a.beat;
  if([0,3,6,10,12].includes(s))a.hit('low',t,s%6===0?.34:.24,{pan:-.1});if(s===4||s===12)a.hit('tak',t,.42,{pan:.2});if([2,7,9,14].includes(s)&&chance(.35+.5*L))a.hit('mid',t,.2,{pan:.3,rate:1.1});
  a.hit('shaker',t,s%4===0?.24:s%2?.1:.15,{pan:.45});if(s%4===2)a.hit('wood',t,.17+.06*L,{pan:-.4,rate:s===14?1.12:1});if(i%4===3&&s>11)a.hit('knock',t,.26,{pan:(s-13.5)*.4,rate:.8+.12*(s-12)});
  if([0,3,6,8,11,14].includes(s))a.note('bass',c[0]<38?c[0]+(s===8?12:0):c[0]+(s===8&&c[0]<43?12:0),t,s===0?.4:.28,{len:B*1.7});
  const r=riff[s];if(r>=0)a.note('pluck',(r===3?c[1]+12:c[1+r])+(L>.55&&s>7?12:0),t,.3+(s%8===0?.1:0),{len:B*2.4,pan:.25*Math.sin(s)});
  if(s%2===0&&L>.4)a.note('marimba',c[1+(s/2)%3]+12,t,.14+.12*L,{pan:-.35});}
/* ---------- the six finales: the feet of the chase, and over them a motif of its own for every chapter. All of them are at home in D, where the chapters are ----------
   one bar asks, one bar answers. two: a second voice under it. extra: what the place adds to the drums */
const finale=(chords,ask,ans,who,two,extra)=>({scale:[62,65,67,69,72],bpm:592,steps:16,chords,lo:{flute:54},hi:{hum:81},uses:[...new Set(['pluck','bass','marimba',who,two])],perc:['low','mid','tak','shaker','wood','knock','boom','drop'],
 step(b,s,t,a){run(b,s,t,a);const c=a.chord,B=a.beat,up=b%8>5?12:0;if(s===0&&b%2===0)a.hit('boom',t,.4);
  for(const [q,l,m] of b%2?ans:ask)if(q===s){const j=c.includes(66)&&(m%12===5||m%12===0)?1:0,hi=(m+up>82?m:m+up)+j;a.note(who,hi,t,.5,{len:l*B*1.04,pan:.08});a.note(two,near(c,m-7),t+.006,.3,{len:l*B,pan:-.25});}
  extra?.(b,s,t,a,c,B);}});
const Dm=[38,57,62,65],Am=[45,57,60,64],Bb=[34,58,62,65],Cj=[36,55,60,64],Fj=[41,57,60,65],Gm=[43,58,62,67],A7=[45,57,61,64],Gj=[43,55,59,62],Eb=[39,58,63,67],Dj=[38,57,62,66];
// First Light: four steps up, like a branch after a branch
const fin0=finale([Dm,Dm,Gj,Am],[[0,2,62],[2,2,67],[4,2,69],[6,6,74]],[[0,2,72],[2,2,69],[4,2,67],[6,8,69]],'pluck','flute');
// Lantern Market: a turning street tune with a raised seventh
const fin1=finale([Dm,A7,Gm,A7],[[0,1,69],[1,1,70],[2,1,69],[3,3,73],[6,2,74],[8,6,69]],[[0,1,76],[1,1,77],[2,1,76],[3,3,73],[6,2,70],[8,6,69]],'marimba','pluck',(b,s,t,a)=>{if(s===4||s===10)a.hit('wood',t,.24,{pan:.4,rate:1.3});});
// Rain Canyon: it falls, and every step lands heavier
const fin2=finale([Dm,Cj,Bb,Am],[[0,3,81],[3,3,77],[6,3,74],[9,5,69]],[[0,3,79],[3,3,76],[6,3,72],[9,5,67]],'flute','pluck',(b,s,t,a)=>{if([0,3,6,9].includes(s))a.hit('boom',t,.2+.03*s,{rate:1.25-.05*s});});
// Mirror Lake: the answer is the question upside down
const fin3=finale([Dm,Fj,Bb,Cj],[[0,2,65],[2,2,69],[4,2,72],[6,2,76],[8,6,77]],[[0,2,77],[2,2,74],[4,2,70],[6,2,67],[8,6,65]],'kalimba','flute',(b,s,t,a)=>{if(s%6===4)a.hit('drop',t,.2,{pan:s%4?.5:-.5});});
// Night Roots: three low notes that come closer, half a step from home
const fin4=finale([Dm,Eb,Dm,A7],[[0,2,62],[3,2,63],[6,2,62],[10,4,69]],[[0,2,67],[3,2,63],[6,2,62],[10,4,57]],'hum','marimba',(b,s,t,a)=>{if(s===0||s===2)a.hit('low',t,.34,{rate:.8});});
// The Heart of the Hush: Ziki's own tune, long, short, long and a leap. At the very end it turns bright
const fin5=finale([Dm,Bb,Fj,Cj,Gm,A7,Dj,Dj],[[0,3,69],[3,1,72],[4,3,74],[8,6,81]],[[0,3,79],[3,1,77],[4,3,74],[8,6,76]],'flute','pluck',(b,s,t,a,c,B)=>{if(s%4===2)a.note('kalimba',c[1+(s>>2)%3]+12,t,.2,{pan:.4});if(b%8===7&&s>7)a.hit('mid',t,.16+.02*(s-8),{rate:.9+.04*(s-8)});});fin5.uses.push('kalimba');

/* ---------- dusk: the same tune at half the pace; every bar holds a little less, then nothing ---------- */
const duskCh=[[50,57,62,66],[43,59,62,66],[47,54,62,66],[45,57,62,64],[50,57,62,66],[43,55,62,66],[40,55,59,67],[45,57,61,64],[43,59,62,66],[42,57,62,66],[45,57,62,64],[50,57,62,66]];
const duskTune={0:[[0,3,69],[3,1,71],[4,4,74]],1:[[0,3,78],[3,1,76],[4,4,71]],4:[[0,3,69],[3,1,71],[4,4,74]],5:[[0,3,79],[3,1,78],[4,4,74]],8:[[0,3,71],[3,1,69],[4,4,66]],10:[[0,4,64]],11:[[0,6,62]]};
const dusk={scale:[62,64,66,69,71],bpm:108,steps:8,chords:duskCh,bars:12,uses:['kalimba','pad','hum','flute','bass'],
 step(b,s,t,a){const c=a.chord,f=1-b/12;if(s===0)a.fade(.25+.75*f,4);
  if(s===0&&b<11)c.slice(1).forEach((m,k)=>a.note('pad',m,t,.2*(.5+.5*f),{pan:k*.5-.5,len:6}));if(s===0&&b<10)a.note('bass',c[0]<43?c[0]+12:c[0],t,.36,{len:3});
  for(const [q,l,m] of duskTune[b]||[])if(q===s)a.note(b>3&&b<8?'flute':'hum',b>3&&b<8?m:m-(m>74?12:0),t,b>3&&b<8?.3:.25,{len:l*a.beat*1.1,pan:.08});
  const k=[0,2,1,3,2,1,3,2][s];if(b<11&&chance(s===0?.9:.72*f))a.note('kalimba',c[k]+(k?12:24),t+random()*.03,.24+.08*f,{pan:.5*Math.sin(b+s)});if(b===11&&s===0)a.note('kalimba',74,t+.05,.26,{pan:0});
  if(b>1&&b<11&&s%3===1&&chance(.45))a.hit('cricket',t+random()*.3,.035+.02*random(),{pan:chance(.5)?-.75:.7});}};
/* ---------- sleep: a lullaby in three, for Ziki's nap. A warm bed of chords, one soft voice, a rocking bass. It grows quieter for three minutes, then stops ---------- */
const sleepCh=[[50,57,62,66],[43,59,62,67],[50,57,62,66],[45,57,61,64],[47,54,62,66],[43,55,59,62],[45,57,62,64],[50,57,62,66]];
const sleepTune=[[[0,4,69],[4,2,66]],[[0,6,71]],[[0,4,69],[4,2,66]],[[0,6,64]],[[0,4,66],[4,2,69]],[[0,3,71],[3,3,67]],[[0,4,66],[4,2,64]],[[0,6,62]]];
const sleep={scale:[62,64,66,69,71],bpm:92,steps:6,chords:sleepCh,bars:48,uses:['kalimba','pad','hum','bass'],
 step(b,s,t,a){const c=a.chord,i=b&7,pass=b>>3,f=1-b/48;if(s===0)a.fade(.18+.62*f,5);
  if(s===0){c.slice(1).forEach((m,k)=>a.note('pad',m,t,.17,{pan:k*.5-.5,len:5}));a.note('bass',c[0]<43?c[0]+12:c[0],t,.26,{len:3});}
  if(s===3&&chance(.6))a.note('bass',c[2]-12,t,.15,{len:2});
  if(pass!==2&&pass<5)for(const [q,l,m] of sleepTune[i])if(q===s)a.note('hum',m,t,.24*(.6+.4*f),{len:l*a.beat*1.12,pan:.05});
  const k=[0,2,1,3,1,2][s];if(chance(s===0?.9:.55*(.4+.6*f)))a.note('kalimba',c[k]+(k?12:24),t+random()*.04,.16+.07*f,{pan:.45*Math.sin(b*1.3+s)});}};
/* ---------- dance: a bright, bouncy tune for real dancing. Clap, stamp, and stop when it stops ---------- */
const danceCh=[[43,59,62,67],[43,59,62,67],[48,60,64,67],[50,57,62,66],[40,59,64,67],[48,60,64,67],[50,57,62,66],[43,59,62,67]];
const danceTune=[[[0,2,67],[3,1,69],[4,2,71],[8,2,74],[11,1,71],[12,3,67]],[[0,2,67],[3,1,69],[4,2,71],[8,5,74]],[[0,2,76],[3,1,74],[4,2,72],[8,2,76],[11,1,74],[12,3,72]],[[0,2,74],[3,1,72],[4,2,69],[8,5,66]],
 [[0,2,71],[3,1,69],[4,2,67],[8,2,71],[11,1,72],[12,3,71]],[[0,2,72],[3,1,71],[4,2,69],[8,2,72],[11,1,74],[12,3,76]],[[0,2,78],[3,1,76],[4,2,74],[8,2,72],[10,2,71],[12,3,69]],[[0,3,67],[4,3,71],[8,3,74],[12,2,79]]];
const dance={scale:[62,64,67,69,71],bpm:472,steps:16,chords:danceCh,uses:['marimba','pluck','bass','flute','kalimba'],perc:['low','mid','tak','shaker','wood','knock'],
 step(b,s,t,a){const c=a.chord,B=a.beat,i=b&7,pass=(b>>3)%3;
  if(s%4===0)a.hit('low',t,s%8?.36:.46,{pan:-.08});if(s===4||s===12)a.hit('tak',t,.46,{pan:.18});if(s%4===2)a.hit('shaker',t,.26,{pan:.42});else if(s%2)a.hit('shaker',t,.1,{pan:.42});
  if([3,6,11,14].includes(s))a.hit('wood',t,.2,{pan:-.42});if(i%4===3&&s>11)a.hit(s%2?'mid':'knock',t,.3,{pan:(s-13.5)*.4,rate:.9+.1*(s-12)});
  if([0,3,6,8,11,14].includes(s))a.note('bass',(s===6||s===14?c[2]-12:c[0])+(c[0]<42&&s!==6&&s!==14?12:0),t,s===0?.46:.34,{len:B*2});
  if(s%4===2)c.slice(1).forEach((m,k)=>a.note('pluck',m,t+k*.008,.2,{len:B*1.6,pan:.3-.3*k}));
  for(const [q,l,m] of danceTune[i])if(q===s){a.note(pass===1?'flute':'marimba',m+(pass===1?0:12),t,pass===1?.4:.46,{len:l*B,pan:-.12});if(pass===2)a.note('kalimba',near(c,m+16),t+.01,.24,{pan:.4});}}};
/* ---------- hero: a proud little march for superhero moves. Drums that stride, a call that leaps up, and an answer ---------- */
const heroCh=[[38,57,62,66],[38,57,62,66],[43,59,62,67],[45,57,61,64],[47,54,62,66],[43,55,59,62],[45,57,62,64],[38,57,62,66]];
const heroTune=[[[0,3,62],[3,1,62],[4,4,69],[8,3,66],[11,1,69],[12,4,74]],[[0,6,78],[6,2,76],[8,8,74]],[[0,3,71],[3,1,71],[4,4,74],[8,3,71],[11,1,74],[12,4,79]],[[0,6,76],[6,2,73],[8,8,69]],
 [[0,3,66],[3,1,69],[4,4,74],[8,3,78],[11,1,76],[12,4,74]],[[0,3,79],[3,1,78],[4,4,74],[8,8,71]],[[0,3,73],[3,1,74],[4,4,76],[8,3,69],[11,1,73],[12,4,76]],[[0,4,74],[4,2,69],[6,2,74],[8,8,78]]];
const hero={vol:.71,scale:[62,64,66,69,71],bpm:504,steps:16,chords:heroCh,uses:['pluck','bass','flute','kalimba','marimba'],perc:['low','mid','tak','shaker','boom','knock'],
 step(b,s,t,a){const c=a.chord,B=a.beat,i=b&7,pass=(b>>3)%2;
  if(s===0)a.hit('boom',t,.42);if(s===0||s===8)a.hit('low',t,.44,{pan:-.1});if([4,12].includes(s))a.hit('mid',t,.36,{pan:.15});if([6,7,14,15].includes(s))a.hit('tak',t,s%2?.3:.22,{pan:.25});if(s%4===0)a.hit('shaker',t,.2,{pan:.4});
  if(i%4===3&&s>7&&s%2===0)a.hit(s>11?'mid':'knock',t,.34,{pan:(s-11)*.12,rate:.9+.06*(s-8)});
  if([0,3,4,8,11,12].includes(s))a.note('bass',c[0]+(s===4||s===12?12:0)+(c[0]<40&&s%8?0:0),t,s%8?.34:.48,{len:B*2});
  if([2,6,10,14].includes(s))c.slice(1).forEach((m,k)=>a.note('marimba',m,t+k*.006,.17,{pan:.35-.3*k}));
  for(const [q,l,m] of heroTune[i])if(q===s){a.note('pluck',m,t,.42,{len:l*B,pan:-.1});a.note('flute',pass?m:near(c,m),t+.008,.36,{len:l*B*1.02,pan:.1});if(pass)a.note('kalimba',near(c,m+12),t+.012,.22,{pan:.4});}}};
/* ---------- groove: a beat to move to. A minor, 118 to the minute. Thirty-two bars: it comes in, the hook joins, it holds its breath, and drops ---------- */
const grooveCh=[[45,64,67,72],[41,64,69,72],[36,64,67,71],[43,62,67,71]];            // Am7, Fmaj7, Cmaj7, G
const HOOK=[[[0,2,76],[3,2,79],[6,2,76],[8,2,74],[11,3,72]],[[0,2,72],[3,2,76],[6,4,81],[12,2,79],[14,2,76]],[[0,2,79],[3,2,76],[6,2,74],[8,2,76],[11,4,71]],[[2,2,71],[4,2,74],[6,5,79],[12,3,74]]];
const LOW={a:[[0,2,0],[3,1,0],[6,2,12],[10,2,0],[13,1,7],[14,2,12]],b:[[0,3,0],[6,2,0],[11,2,12],[14,2,7]],d:[[2,1,0],[3,1,12],[6,2,0],[7,1,12],[10,2,0],[11,1,12],[14,2,7]]};
const groove={vol:.8,scale:[69,72,74,76,79],bpm:472,steps:16,swing:.09,chords:grooveCh,uses:['sub','stab','lead','kalimba'],perc:['kick','clap','hat','ohat','snap'],
 step(b,s,t,a){const c=a.chord,B=a.beat,b32=b&31,part=b32>>3,i=b&7,last=i===7,drop=part===3,hush=part===2,open=hush&&i<4,stop=b32===23&&s>11;
  // drums: the clap never leaves two and four, so the feet always know where they are
  const kicks=drop?[0,4,8,12]:part===1?[0,7,8,11]:[0,8,10];if(!open&&!stop&&kicks.includes(s)||open&&s===0)a.hit('kick',t,s%4===0?.64:.44);
  if((s===4||s===12)&&!stop){a.hit('clap',t,open?.4:.62,{pan:.05});if(drop)a.hit('snap',t,.22,{pan:-.2});}
  if(last&&!hush&&[10,13,15].includes(s))a.hit('clap',t,.2+.04*(s-10),{pan:-.15});
  if(!stop){if(s%2===0)a.hit('hat',t,s%4===2?.62:.38,{pan:.3});else if(part&&!open||s%4===3)a.hit('hat',t,.2+.08*(s%4===3),{pan:.3});if(!open&&(drop?s%4===2:s===14&&i%2))a.hit('ohat',t,drop?.36:.3,{pan:.24});}
  // the breath before the drop: the claps run closer together, then nothing at all for one beat
  if(hush&&i>5&&!stop&&(i===6?s%4===0:s%2===0))a.hit('snap',t,.16+.02*s+(i===7?.1:0),{rate:1+.02*s+(i===7?.25:0)});
  if(drop&&i===0&&s===0){a.hit('ohat',t,.4,{rate:.7});a.hit('kick',t,.3,{rate:.8});}
  // bass: round and low; in the drop it steps aside for every kick
  if(!open&&!stop)for(const [q,l,m] of LOW[drop?'d':hush?'b':last?'b':'a'])if(q===s){const r=c[0]>42?c[0]-12:c[0];a.note('sub',(r<36?r+12:r)+(m===7?7:m),t,s%4===0?.4:.34,{len:l*B*.92,tail:.05});}
  // short chords, off the beat
  const st=drop?[2,6,10,14]:part===1?[3,6,11]:hush?[0]:[6,11];if(st.includes(s)&&!stop)c.slice(1).forEach((m,k)=>a.note('stab',m,t,(drop?.33:.32)*(hush?.8:1),{pan:.45*(k-1),len:hush?.5:.2,tail:.09}));
  if(open||hush)for(const q of [0,3,6,9,12])if(q===s&&!stop)a.note('kalimba',c[1+(q/3)%3]+12,t,.26,{pan:q%2?.4:-.35});
  // the hook: in the second part alone, in the drop with a sparkle on top. Its last bar answers differently
  if(part===1||drop)for(const [q,l,m] of HOOK[b&3])if(q===s){const n=drop&&last&&q>5?m+(m<76?5:0):m;a.note('lead',n===m?m:near(c,n),t,drop?.46:.42,{len:l*B*.9,tail:.08,pan:-.08});if(drop)a.note('kalimba',m+12>93?m:m+12,t,.2,{pan:.35});}}};
/* ---------- dream: the quiet room before bed. Wide chords that hardly move, a few bells far apart, no beat. It begins at the pace of a calm heart (60) and slows to 44 within five minutes ---------- */
const dreamCh=[[38,57,62,66],[43,59,62,66],[38,57,64,66],[40,55,59,66],[43,57,62,67],[42,57,61,66],[47,54,62,69],[45,57,62,64]];
const dream={vol:.8,scale:[62,64,66,69,71],bpm:120,steps:8,chords:dreamCh,uses:['kalimba','pad','hum','bass'],
 step(b,s,t,a){const c=a.chord,k=Math.min(1,b/64);a.beat=.5+.18*k;const f=1-.45*k;if(s===0)a.fade((.62*f+.2)*(dream.hush?.35:1),dream.hush?3:6);
  if(s===0){c.slice(1).forEach((m,i)=>a.note('pad',m,t+i*.12,.19,{pan:i*.6-.6,len:a.beat*8.4}));a.note('bass',c[0]<43?c[0]+12:c[0],t,.20,{len:3.4});}
  if(s===4&&chance(.5))a.note('pad',c[2]+12>69?c[2]:c[2]+12,t,.09,{pan:.4,len:a.beat*5});
  if(b%4===1&&s===2)a.note('hum',near(c,66),t,.13*f,{len:a.beat*4,pan:-.15});if(b%4===3&&s===0)a.note('hum',near(c,62),t,.12*f,{len:a.beat*5,pan:.15});
  if(!dream.still&&chance((s===0?.55:s===3?.4:s===5?.3:.06)*f*.6)){const m=c[1+(random()*3|0)]+12;a.note('kalimba',m>81?m-12:m,t+random()*.09,.15*f+.05,{pan:.6*Math.sin(b*2.1+s)});}}};
export const PIECES={dream,fin0,fin1,fin2,fin3,fin4,fin5,groove,title,little,wild,chase,dusk,sleep,dance,hero};
export {near};
