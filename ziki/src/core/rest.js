// The phone rests: how long, how much is left, and what the phone itself can do about it.
//  The grown-up sets the minutes for each age; the clock on the wall counts, so a closed game or a locked phone changes nothing.
//  A rest belongs to the open activity: little.mission.left / field.active.at = when the phone was put down; over = a grown-up ended it.
import {clamp} from './util.js';
import {plan} from './bed.js';
export const REC={little:15,wild:20},STEP=5,MIN=5,MAX=60;
export const minutes=(d,age=d.age)=>clamp(+d.rest?.[age]||REC[age]||15,MIN,MAX);
const open=d=>d.age==='little'?d.little.mission:d.age==='wild'?d.field.active:null,since=m=>m?m.left||m.at||0:0;
export const running=d=>since(open(d))>0;
// seconds still to go, 0 when it is over or none runs. A clock set back can only shorten the way
export function left(d){const m=open(d),a=since(m);if(!a||m.over)return 0;const n=Date.now();if(a>n){if(m.left)m.left=n;else m.at=n;return minutes(d)*60;}return Math.max(0,minutes(d)*60-(n-a)/1000);}
export const share=d=>running(d)?1-left(d)/(minutes(d)*60):0;
export const over=d=>{const m=open(d);if(m)m.over=true;};
export const mins=s=>Math.max(1,Math.ceil(s/60));
// ---- the installed app (Android) lends a hand: window.ZikiPhone. On a web page there is none, and all of this does nothing
const B=typeof window==='undefined'?null:window.ZikiPhone,ask=(f,...a)=>{try{return B?.[f]?.(...a);}catch{}};
export const phone={get app(){return!!(B||window.ZikiPhone);},info(){try{return JSON.parse(ask('info')||'null');}catch{return null;}},setup:l=>ask('setup',l),done:()=>ask('done'),free:()=>ask('free'),code:d=>ask('code',d.pin||'',!!d.pinAsk),
 // the hours of bedtime for the age that plays here; from 0 to 0 when there is none, or a grown-up let this evening go
 bed(ctx,own=false){const d=ctx.save.data,b=d.bed;const[at,fri]=b?.on?plan(d):[0,0];ask('bed',at,b?.on?b.wake||390:0,d.night?.off?d.night.key:'',own,fri);},lang:l=>ask('lang',l),age:a=>ask('age',a),
 rest(ctx){const d=ctx.save.data,s=left(d);if(!ctx.preview)ask('rest',s>0?Math.round(Date.now()+s*1000):0,ctx.i18n.getLang(),d.age);}};
// keep the screen from locking, so that Ziki can call when the time is over. Not every browser allows it; then the phone just sleeps
let lock=null,want=false;
export function awake(on){if(want===on)return;want=on;if(B){ask('awake',on);return;}if(on)hold();else{lock?.release?.().catch?.(()=>{});lock=null;}}
async function hold(){try{const l=await navigator.wakeLock?.request('screen');if(want)lock=l;else l?.release();}catch{}}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(!document.hidden&&want&&!B)hold();});
// the break that the phone called is over, by whichever door the child leaves
export function finish(ctx){if(!ctx.breaking)return false;ctx.breaking=false;phone.done();return true;}
