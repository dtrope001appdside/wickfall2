// The ears of the game. unlock, play, music, level, voice, stopVoice, update, visible (see docs/CONTRACT.md).
// Extra, optional: voiceLevel() 0..1 while a line is spoken (for a mouth), preload([line ids]), ready (true once sound runs).
// play(name,{at,gain,pitch}): `at` is a world position {x,y,z} or a number -1 (left) to 1 (right); `pitch` is a ratio, 1 = as made.
// Noises change speed by `pitch`; notes move by it to the nearest note of the chord that is sounding, so nothing can be out of tune.
import {PACK} from './pack.js';
import {LINES as MORE,PACK as CARE} from '../care/voice.js'; // the care place has its lines and its pack of clips to itself
import {forge,room} from './instruments.js';
import {PIECES,HOME,near} from './score.js';
import {LINES as BASE} from './lines.js';
const LINES={...BASE,...MORE};
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, R=Math.random, rr=(a,b)=>a+R()*(b-a), nil=()=>{};
const SPREAD=3;                                          // one worked-out note serves its neighbours a semitone away
const made=new Map(); let jobs=[];
const RR={pluck:2,shaker:4,tak:3,low:3,mid:3,wood:3,rattle:3,bird:6,cricket:3};
const keep=(k,r)=>{r.b=null;made.set(k,r);return r;}, raw=k=>made.get(k)||keep(k,forge(k));
const want=k=>{if(!made.has(k)&&!jobs.includes(k)&&!sent.has(k))jobs.push(k);};
// The notes are worked out by a helper thread where there is one, so no frame ever waits for them. Without it: a few at a time.
let hand,handAt=0;const sent=new Set();
function helper(){if(hand!==undefined)return hand;hand=null;try{if(typeof Worker==='function'&&typeof window!=='undefined'){const w=new Worker(new URL('./forge.js',import.meta.url),{type:'module'});
 const lost=()=>{if(hand){hand=null;for(const k of sent)if(!made.has(k))jobs.unshift(k);sent.clear();try{w.terminate();}catch{}}};
 w.onmessage=e=>{handAt=0;const {k,d,sr}=e.data;sent.delete(k);if(!made.has(k))keep(k,{d,sr});if(!sent.size)handAt=0;else handAt=Date.now();};w.onerror=lost;w.lost=lost;hand=w;}}catch{hand=null;}return hand;}
function work(ms){const h=helper();if(h){if(jobs.length){h.postMessage(jobs);jobs.forEach(k=>sent.add(k));jobs=[];handAt=Date.now();}else if(sent.size&&handAt&&Date.now()-handAt>5000)h.lost();return;}
 const t0=globalThis.performance?.now?.()??0;while(jobs.length){raw(jobs.shift());if((globalThis.performance?.now?.()??99)-t0>ms)break;}}

export function createAudio({save,i18n}={}){
 const W=globalThis, data=()=>save?.data||{}, soundOn=()=>data().sound!==false;
 let C=null,out,musicBus,duck,fxBus,wet,talk,ear,earData,vol,alive=0,dead=false,hidden=false,pressAt=-9,lv=0,lvTo=0,muted=false;
 let cur=null,next=undefined,nextSec=1.6,wanted=null; const harmony=[{t:-1,c:HOME}], old=[], last=new Map(); let moteAt=-9,moteN=0;
 let vo=null,voTok=0,idle=0; const warm=['title','little','wild','chase','dusk','dance','hero','groove']; const heard=new Map(),bytes=new Map();
 const safe=f=>(...a)=>{try{return f(...a);}catch(e){if(W.AUDIO_DEBUG)console.error(e);}};
 const g=v=>{const n=C.createGain();n.gain.value=v;return n;};
 const now=()=>C?C.currentTime:0, running=()=>C&&C.state==='running';

 function build(){const A=W.AudioContext||W.webkitAudioContext;if(!A||dead)return false;try{C=new A({latencyHint:'interactive'});}catch{try{C=new A();}catch{dead=true;return false;}}
  // the chain: sources -> three buses -> low cut -> gentle limiter -> soft ceiling -> speaker
  vol=g(muted?0:1);const cut=C.createBiquadFilter();cut.type='highpass';cut.frequency.value=48;cut.Q.value=.6;
  const lim=C.createDynamicsCompressor();lim.threshold.value=-11;lim.knee.value=10;lim.ratio.value=7;lim.attack.value=.004;lim.release.value=.22;
  const ceil=C.createWaveShaper(),n=2049,cv=new Float32Array(n);for(let i=0;i<n;i++){const x=i/1024-1,a=Math.abs(x);cv[i]=Math.sign(x)*(a<.7?a:.7+.24*Math.tanh((a-.7)/.24));}ceil.curve=cv;
  out=g(1);out.connect(cut);cut.connect(lim);lim.connect(ceil);ceil.connect(vol);vol.connect(C.destination);
  duck=g(1);duck.connect(out);musicBus=g(.47);musicBus.connect(duck);fxBus=g(.9);fxBus.connect(out);talk=g(1);talk.connect(out);
  wet=g(1);const wl=C.createBiquadFilter();wl.type='lowpass';wl.frequency.value=5200;wet.connect(wl);
  const cv2=C.createConvolver();cv2.normalize=false;const ir=room(C.sampleRate),ib=C.createBuffer(2,ir[0].length,C.sampleRate);ir.forEach((d,i)=>ib.getChannelData(i).set(d));cv2.buffer=ib;wl.connect(cv2);const back=g(.55);cv2.connect(back);back.connect(out);
  const ms=g(.3);musicBus.connect(ms);ms.connect(duck._wet=g(1));duck._wet.connect(wet);const fs=g(.24);fxBus.connect(fs);fs.connect(wet);
  if(C.createAnalyser){ear=C.createAnalyser();ear.fftSize=256;earData=new Uint8Array(256);talk.connect(ear);}
  return true;}
 function buffer(k){const r=raw(k);if(!r.b){r.b=C.createBuffer(1,r.d.length,r.sr);r.b.getChannelData(0).set(r.d);r.d=null;}return r.b;}
 // one sound: buffer, volume with an optional end, place, bus (a bus with a list `voices` is told what plays on it, so that it can be stopped)
 function fire(k,t,v,{rate=1,pan=0,len=0,tail=.18,bus=fxBus,lp=0}={}){if(v<.004||alive>46&&v<.2||alive>64)return;const s=C.createBufferSource();s.buffer=buffer(k);s.playbackRate.value=rate;t=Math.max(t,now()+.002);
  const e=g(v);s.connect(e);let o=e,f=null,p=null;if(lp){f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;o.connect(f);o=f;}
  if(C.createStereoPanner&&pan){p=C.createStereoPanner();p.pan.value=clamp(pan,-1,1);o.connect(p);o=p;}o.connect(bus);
  const dur=s.buffer.duration/rate;if(len&&len<dur){e.gain.setValueAtTime(v,t+len);e.gain.setTargetAtTime(0,t+len,tail/3);s.start(t);s.stop(t+len+tail*2.2);}else s.start(t);
  alive++;bus.voices?.push(s);s.onended=()=>{alive--;s.disconnect();e.disconnect();f?.disconnect();p?.disconnect();};}
 const note=(n,m,t,v,o={})=>{if(o.sh!==undefined){if(Math.abs(o.sh)>.4)m=near(o.scale||chordNow().slice(1),m+o.sh);o={...o,rate:1};}const z=Math.round(m/SPREAD)*SPREAD,q=RR[n]?z+':'+(R()*RR[n]|0):z;fire(n+':'+q,t,v*rr(.88,1.1),{...o,rate:2**((m-z)/12)*rr(.9985,1.0015)*(o.rate||1),tail:o.tail||({hum:.3,flute:.24,pad:1.2}[n]||.32)});};
 const hit=(n,t,v,o={})=>fire(n+':'+(R()*(RR[n]||3)|0),t,v*rr(.82,1.12),{...o,rate:(o.rate||1)*rr(.965,1.035)});

 /* ---------- music ---------- */
 const chordNow=()=>{const t=now();let c=harmony[0].c;for(const h of harmony)if(h.t<=t+.03)c=h.c;return c;};
 function begin(name,t,sec){const P=PIECES[name];if(!P)return null;const bus=g(0);bus.connect(musicBus);bus.gain.setValueAtTime(0,t);bus.gain.linearRampToValueAtTime(P.vol||1,t+Math.min(sec*.5,1.2)+.02);const trim=g(1);trim.connect(bus);
  const c={name,P,bus,trim,step:0,bar:0,at:t,over:false};
  c.a={beat:60/P.bpm,level:0,chord:P.chords[0],out:trim,note:(n,m,t,v,o)=>note(n,m,t+R()*.009,v,{bus:trim,...o}),hit:(n,t,v,o)=>hit(n,t+R()*.006,v,{bus:trim,...o}),fade:(v,s)=>trim.gain.setTargetAtTime(v,c.at,s/3)};
  prepare(name);return c;}
 function leave(c,t,sec){c.bus.gain.cancelScheduledValues(t);c.bus.gain.setValueAtTime(c.bus.gain.value||c.P.vol||1,t);c.bus.gain.linearRampToValueAtTime(0,t+sec);old.push({bus:c.bus,t:t+sec+.3});}
 function sched(){const T=now(),far=T+.36;
  if(next!==undefined&&!cur){cur=next?begin(next,T+.09,nextSec):null;next=undefined;}
  while(cur&&cur.at<far){if(cur.at<T-.04)cur.at=T+.04;const P=cur.P,a=cur.a;
   if(next!==undefined){const grid=next==='chase'?4:a.beat*P.steps>1.9?P.steps/2:P.steps;if(cur.step%grid===0){leave(cur,cur.at,nextSec);cur=next?begin(next,cur.at,nextSec):null;next=undefined;continue;}}
   if(cur.over)break;
   if(cur.step===0){a.chord=P.chords[cur.bar%P.chords.length];harmony.push({t:cur.at,c:a.chord});if(harmony.length>6)harmony.shift();}
   a.level=lv;const sw=P.swing&&cur.step%2?P.swing*a.beat*2:0;safe(P.step)(cur.bar,cur.step,cur.at+sw,a);
   cur.at+=a.beat;if(++cur.step>=P.steps){cur.step=0;cur.bar++;if(P.bars&&cur.bar>=P.bars){cur.over=true;break;}}}
  if(cur?.over&&next!==undefined){leave(cur,T,.4);cur=next?begin(next,T+.09,nextSec):null;next=undefined;}
  for(let i=old.length-1;i>=0;i--)if(old[i].t<T){old[i].bus.disconnect();old.splice(i,1);}}
 // work out the notes a piece will need, a little each frame, before they are due
 function prepare(name){const P=PIECES[name];if(!P)return;(P.perc||[]).forEach(n=>{for(let i=0;i<(RR[n]||3);i++)want(n+':'+i);});
  const lo={marimba:57,kalimba:75,pluck:57,flute:69,hum:57,bass:36,pad:54,sub:33,stab:57,lead:66},hi={marimba:87,kalimba:93,pluck:81,flute:81,hum:75,bass:57,pad:69,sub:57,stab:84,lead:93};
  for(const n of P.uses)for(let z=P.lo?.[n]??lo[n],e=P.hi?.[n]??hi[n];z<=e;z+=3)if(RR[n])for(let i=0;i<RR[n];i++)want(n+':'+z+':'+i);else want(n+':'+z);}

 /* ---------- effects, tuned to the chord that is sounding ---------- */
 const tone=(i,base=74)=>{const pc=[...new Set(chordNow().slice(1).map(m=>m%12))].sort((a,b)=>a-b),up=[];for(let m=base;up.length<=i;m++)if(pc.includes(m%12))up.push(m);return up[i];};
 const E={
  'ui.down'(t,o){hit('log',t,.2,{...o,rate:o.rate*1.25});},
  'ui.tap'(t,o){note('kalimba',tone(1+(R()*2|0),76),t,.34,o);hit('wood',t,.1,o);},
  tongue(t,o){hit('flick',t,.62,o);},
  catch(t,o){hit('smack',t,.5,o);const k=R()*2|0;note('kalimba',tone(k,74),t+.012,.5,o);note('kalimba',tone(k+2,74),t+.075,.42,o);hit('rustle',t+.02,.16,o);},
  swing(t,o){hit('swish',t,.5,o);for(let k=0;k<3;k++)note('pluck',tone(k,62),t+.03+k*.052,.34-.04*k,o);},
  // the powers: each has its own few notes, and they all end on the same soft step down
  'power.bubble'(t,o){for(let k=0;k<4;k++)note('hum',tone(k,62),t+k*.07,.3,{...o,len:.25});hit('drop',t,.5,{...o,rate:o.rate*.7});},
  'power.wings'(t,o){hit('wind',t,.4,{...o,rate:o.rate*1.5});for(let k=0;k<5;k++)note('flute',tone(k,69),t+k*.055,.26,{...o,len:.16});},
  'power.magnet'(t,o){for(let k=0;k<6;k++)note('marimba',tone(k%2?4:0,64),t+k*.06,.36,o);note('bass',tone(0,45),t,.4,{...o,len:.5});},
  'power.comet'(t,o){hit('whoop',t,.6,{...o,rate:o.rate*.7});hit('boom',t+.05,.55,o);for(let k=0;k<4;k++)note('pluck',tone(k,69),t+.1+k*.045,.42,o);},
  'power.end'(t,o){note('hum',tone(2,62),t,.24,{...o,len:.2});note('hum',tone(0,62),t+.14,.2,{...o,len:.3});},
  'power.new'(t,o){[0,1,2,3,4,3,5].forEach((k,i)=>{note('pluck',tone(k,69),t+i*.11,.42,o);note('flute',tone(k,69),t+i*.11,.3,{...o,len:i>5?.8:.14});});hit('low',t,.5,o);hit('low',t+.66,.6,o);},
  // one step of a breath: a low hum that climbs or sinks with the pitch, and air
  breath(t,o){note('hum',tone(clamp(Math.round((o.sh||0)/2)+2,0,6),55),t,.3,{bus:o.bus,len:.75});hit('hush',t,.26,{bus:o.bus,rate:.62*(1+.03*(o.sh||0))});},
  gem(t,o){for(let k=0;k<4;k++)note('kalimba',tone(k+1,79),t+k*.05,.34,o);note('hum',tone(0,67),t,.2,{...o,len:.6});},
  moth(t,o){for(let k=0;k<7;k++)hit('leaf',t+k*.05,.16+.03*k,{...o,rate:o.rate*1.9});},
  smash(t,o){hit('boom',t,.55,o);hit('crush',t,.5,o);note('pluck',tone(4,69),t+.03,.35,o);},
  release(t,o){hit('whoop',t,.42,o);note('pluck',tone(3,66),t,.34,o);hit('rustle',t+.05,.16,o);},
  jump(t,o){hit('hup',t,.4,o);hit('knock',t,.22,{...o,rate:o.rate*1.1});},
  land(t,o){hit('low',t,.5,o);hit('crush',t+.006,.3,o);},
  blend(t,o){hit('hush',t,.3,o);for(let k=0;k<5;k++)note('kalimba',tone(k,74),t+.02+k*.043+R()*.01,.26-.025*k,{...o,pan:clamp((o.pan||0)+(k-2)*.14,-1,1)});note('hum',tone(0,62),t,.24,{...o,len:.35});},
  'blend.bad'(t,o){hit('log',t,.42,{...o,rate:o.rate*.8});hit('log',t+.1,.36,{...o,rate:o.rate*.67});hit('rattle',t+.03,.22,o);},
  seen(t,o){for(let k=0;k<3;k++)hit('wood',t+k*.085,.2+.1*k,{...o,rate:o.rate*(1+.12*k)});note('flute',tone(2,74),t+.02,.26,{...o,len:.4});note('hum',tone(0,62)+5,t,.2,{...o,len:.4});},
  fail(t,o){[3,2,1,0].forEach((k,i)=>note('marimba',tone(k,57),t+i*.15,.46-.05*i,o));hit('leaf',t+.1,.3,o);note('hum',tone(0,57),t+.45,.2,{...o,len:.7});},
  mote(t,o){if(o.set){o.scale=PIECES[cur?.name||'title'].scale;note('kalimba',near(o.scale,69),t,.4,o);note('marimba',near(o.scale,81),t+.02,.12,o);return;}
   moteN=t-moteAt<1.8?moteN+1:0;moteAt=t;const k=moteN%12,i=k<7?k:12-k;note('kalimba',tone(i,69),t,.4,o);note('marimba',tone(i,69)+12,t+.02,.12,o);},
  echo(t,o){const m=tone(1,74);note('flute',m,t,.34,{...o,len:.55});note('flute',near(chordNow(),m-5),t+.5,.3,{...o,len:1.2});note('kalimba',tone(0,62),t,.3,o);for(let k=0;k<3;k++)note('kalimba',m+12,t+.62+k*.3,.13/(k+1),{...o,pan:k%2?.6:-.6});},
  // the colours come home: air gathers, a deep drum, a run up two octaves, voices, then drops and leaves settling
  flood(t,o){const b=t+.62;hit('swell',t-.0,.62,o);hit('boom',b,.72,o);hit('low',b+.01,.4,o);chordNow().slice(1).forEach((m,k)=>{note('hum',m,b-.05,.34,{bus:o.bus,pan:k*.7-.7,len:2.4});note('hum',m+12,b+.12,.16,{bus:o.bus,pan:.6-k*.6,len:2.1});note('pad',m,b-.5,.34,{bus:o.bus,pan:.5-k*.5});});
   for(let k=0;k<13;k++)note(k%2?'marimba':'kalimba',tone(k%2?k-1:k,62),b-.16+1.15*(k/13)**1.25,.3+.012*k,{bus:o.bus,pan:-.75+k*.12});
   for(let k=0;k<6;k++){hit('drop',b+1+R()*1.7,.13,{bus:o.bus,pan:R()*1.6-.8,rate:rr(.8,1.5)});note('kalimba',tone(4+(R()*5|0),74),b+1.2+k*.24+R()*.08,.15,{bus:o.bus,pan:R()*1.6-.8});}hit('leaf',b+.5,.24,{bus:o.bus,pan:-.4});hit('leaf',b+1,.18,{bus:o.bus,pan:.5});dip(.55,1.6);},
  wind(t,o){hit('wind',t,.4,o);}, leaf(t,o){hit('leaf',t,.4,o);}, drop(t,o){hit('drop',t,.42,o);},
  chime(t,o){[0,1,2,4].forEach((k,i)=>note('kalimba',tone(k,69),t+i*.09,.42-.03*i,{...o,pan:(o.pan||0)+(i-1.5)*.2}));note('marimba',tone(0,57),t,.2,o);},
  // the tune's last fall, home
  goodbye(t,o){const c=HOME;[[0,78],[.36,76],[.6,71],[1.05,74]].forEach(([d,m],i)=>{note('hum',(cur&&!cur.over?near(chordNow(),m):m)-12,t+d,.42,{bus:o.bus,len:i===3?1.3:.34});note('kalimba',cur&&!cur.over?near(chordNow(),m):m,t+d,.26,{bus:o.bus,pan:.25});});if(!cur||cur.over)c.slice(0,3).forEach((m,k)=>note('pad',m,t+.8,.16,{bus:o.bus,pan:k*.5-.5,len:1.6}));hit('leaf',t+1.2,.12,{bus:o.bus,pan:-.4});}
 };
 const TRIM={catch:.68,fail:.7,flood:.72,goodbye:.72,echo:.72,chime:.76,mote:.76,blend:.72,seen:.72,swing:.85,'ui.tap':.72,land:.9,leaf:1.5,drop:1.2};
 const fxBufs=['log:0','log:1','log:2','wood:0','wood:1','wood:2','flick:0','flick:1','flick:2','smack:0','smack:1','smack:2','swish:0','swish:1','whoop:0','hup:0','crush:0','rustle:0','hush:0','low:0','kalimba:75','kalimba:78','kalimba:81'];fxBufs.forEach(want);
 function dip(to,hold){if(!duck)return;const t=now();for(const p of [duck.gain,duck._wet.gain]){p.cancelScheduledValues(t);p.setTargetAtTime(to,t,.06);p.setTargetAtTime(vo?.src?.3:1,t+hold,.5);}}
 // where on screen is it? left or right, near or far
 function place(at){if(at==null)return [0,1];if(typeof at==='number')return [clamp(at,-1,1)*.8,1];const cam=api.camera||W.Z?.ctx?.gfx?.camera,m=cam?.matrixWorldInverse?.elements,p=cam?.projectionMatrix?.elements;if(!m||!p)return [0,1];
  const x=m[0]*at.x+m[4]*at.y+m[8]*(at.z||0)+m[12],z=-(m[2]*at.x+m[6]*at.y+m[10]*(at.z||0)+m[14]);if(!(x===x&&z===z))return [0,1];return [clamp(x*p[0]/Math.max(1,Math.abs(z)),-1,1)*.75,1/(1+Math.max(0,Math.hypot(x,z)-16)/26)];}

 /* ---------- the spoken lines ---------- */
 const url=(l,k)=>new URL(`../../audio/${l}/${encodeURIComponent(k)}.mp3`,import.meta.url).href;
 function load(l,k){const id=l+'/'+k;if(!LINES[k]&&k!=='pack'&&k!=='care')return Promise.resolve(null);let b=bytes.get(id);if(!b){const at=PACK[l]?.[k],to=CARE[l]?.[k];b=(at||to?load(l,at?'pack':'care').then(x=>x?.slice(...(at||to))):fetch(url(l,k)).then(r=>r.ok?r.arrayBuffer():null)).catch(()=>null).then(x=>{if(!x)bytes.delete(id);return x;});bytes.set(id,b);}return b;}
 async function line(l,k){const id=l+'/'+k;if(heard.has(id)){const b=heard.get(id);heard.delete(id);heard.set(id,b);return b;}const a=await load(l,k);if(!a||!C)return null;
  const b=await new Promise(r=>{try{const p=C.decodeAudioData(a.slice(0),r,()=>r(null));p?.catch?.(()=>r(null));}catch{r(null);}});if(b){heard.set(id,b);if(heard.size>16)heard.delete(heard.keys().next().value);}return b;}
 // only a voice that lives on the device itself: words must never be sent away
 function spoken(text,lang,end){const S=W.speechSynthesis,U=W.SpeechSynthesisUtterance;if(!S||!U||!text)return false;const v=S.getVoices().find(v=>v.localService===true&&v.lang.toLowerCase().startsWith(lang));if(!v)return false;const u=new U(text);u.voice=v;u.lang=v.lang;u.pitch=1.35;u.rate=.92;u.onend=u.onerror=end;S.speak(u);vo.tts=true;vo.till=now()+3+text.length*.12;return true;}
 const hush=()=>{if(!vo)return;const v=vo;vo=null;if(v.src){try{v.e.gain.setTargetAtTime(0,now(),.025);v.src.stop(now()+.12);}catch{}}if(v.tts)try{W.speechSynthesis.cancel();}catch{}if(duck)for(const p of [duck.gain,duck._wet.gain]){p.cancelScheduledValues(now());p.setTargetAtTime(1,now()+.12,.35);}v.res();};
 // the very first line may be asked for in the same press that wakes the sound
 const awake=async()=>{for(let i=0;i<30&&!running();i++)await new Promise(r=>setTimeout(r,40));};
 const back=k=>/^(bed|late)\./.test(k)?.6:.3;function voice(key){hush();const tok=++voTok;if(!LINES[key]||data().voice===false||!soundOn()||!C||hidden||!running()&&Date.now()-pressAt>1500)return Promise.resolve();
  return new Promise(res=>{const l=i18n?.getLang?.()==='he'?'he':'en';vo={res,src:null,till:now()+5};const mine=()=>tok===voTok&&vo;const end=()=>{if(mine())hush();};
   Promise.all([line(l,key),awake()]).then(([b])=>{if(!mine())return;if(!running())return end();if(!b){if(l!=='en'||!spoken(LINES[key][0],'en',end))end();return;}
    const s=C.createBufferSource(),e=g(1);s.buffer=b;s.connect(e);e.connect(talk);vo.src=s;vo.e=e;vo.till=now()+b.duration+.4;s.onended=()=>{e.disconnect();end();};for(const p of [duck.gain,duck._wet.gain]){p.cancelScheduledValues(now());p.setTargetAtTime(back(key),now(),.09);}s.start(now()+.05);
    const all=Object.keys(LINES),i=all.indexOf(key);for(let k=1;k<4;k++)if(all[i+k])load(l,all[i+k]);}).catch(end);});}

 /* ---------- what the game calls ---------- */
 const api={camera:null,get ready(){return !!running();},
  unlock:safe(()=>{pressAt=Date.now();if(!C&&!build())return;if(C.state!=='running'&&!hidden){C.resume?.()?.catch?.(nil);const s=C.createBufferSource();s.buffer=C.createBuffer(1,1,22050);s.connect(C.destination);s.start(0);}}),
  play:safe((name,o={})=>{const f=E[name];if(!f||!C||!soundOn()||hidden)return;if(!running()&&!(name.startsWith('ui.')&&Date.now()-pressAt<250))return;const T=now(),l=last.get(name);if(l!==undefined&&T-l<.03&&T>=l)return;last.set(name,T);
   const [pan,far]=place(o.at),k=clamp(o.gain??1,0,2)*far*rr(.9,1.08),r=clamp(o.pitch||1,.25,4)*rr(.985,1.015);if(k<.01)return;const b=g(k*(TRIM[name]||1));b.connect(fxBus);old.push({bus:b,t:T+7});f(T+.004,{pan,rate:r,bus:b,i:o.i,s:o.s,sh:o.pitch?12*Math.log2(clamp(o.pitch,.25,4)):0,set:o.pitch!==undefined});}),
  music:safe((name,sec=1.6)=>{name=name||null;if(name&&!PIECES[name])name=null;if(name===wanted)return;wanted=name;nextSec=Math.max(.15,sec);next=name;if(!name&&C&&cur){leave(cur,now(),nextSec);cur=null;next=undefined;}else if(name===cur?.name&&!cur.over)next=undefined;if(name)prepare(name);}),
  // a game may bring noises of its own: f gets the tools of this file and gives back {name(t,o){..}}; `want` works a sound out before it is needed
  extend:f=>{Object.assign(E,f({note,hit,tone,near,want,dip}));},
  // where the music is, in steps from its first bar, as it is heard; null when nothing sounds
  beat(){const c=cur;return running()&&soundOn()&&c&&!c.over?{name:c.name,at:c.bar*c.P.steps+c.step-(c.at-now()+(C.outputLatency||0))/c.a.beat}:null;},
  level:safe(v=>{lvTo=clamp(+v||0);}),
  voice:key=>{try{return voice(key).catch(nil);}catch{return Promise.resolve();}},
  stopVoice:safe(()=>{voTok++;hush();}),
  preload:safe(keys=>{const l=i18n?.getLang?.()==='he'?'he':'en';(keys||Object.keys(LINES)).forEach(k=>load(l,k));}),
  voiceLevel:()=>{try{if(!vo?.src||!ear)return vo?.tts?.5+.4*Math.sin(Date.now()/70):0;ear.getByteTimeDomainData(earData);let s=0;for(const v of earData)s+=(v-128)**2;return clamp(Math.sqrt(s/256)/26);}catch{return 0;}},
  update:safe(dt=>{lv+=(lvTo-lv)*(1-Math.exp(-(dt||.016)*2.2));
   work(3);if(!jobs.length&&!sent.size&&warm.length&&++idle%8===0)prepare(warm.shift());
   if(!running())return;const m=!soundOn();if(m!==muted){muted=m;vol.gain.setTargetAtTime(m?0:1,now(),.05);if(m){api.stopVoice();if(cur){leave(cur,now(),.2);cur=null;}next=wanted;}}
   if(!m)sched();if(vo&&now()>vo.till)hush();}),
  visible:safe(on=>{hidden=!on;if(!C)return;if(on)C.resume?.()?.catch?.(nil);else C.suspend?.()?.catch?.(nil);})
 };
 // phones only let sound start inside a press; some take it away again after a call, so every press checks
 if(typeof W.addEventListener==='function')for(const e of ['pointerdown','pointerup','touchend','click','keydown'])try{W.addEventListener(e,()=>{if(!C||C.state!=='running')api.unlock();},{capture:true,passive:true});}catch{}
 return api;
}
