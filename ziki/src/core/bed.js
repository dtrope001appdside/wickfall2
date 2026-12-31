// Bedtime: from the hour a grown-up has set until the morning, every way into the games leads to the wind-down (night/night.js).
//  save.data.bed    belongs to the device: on, an hour for each age and the hour of the morning (minutes since midnight), len 0..2 = how long the wind-down is
//  save.data.night  belongs to the notebook: key = the evening it is about, done = the wind-down is finished, off = a grown-up let this evening go,
//                   seen = the lights already visited, spent = seconds with them, part = how far it got. A closed game goes on where it was, so closing it saves nothing.
import {clamp} from './util.js';
import {today} from './save.js';
import {phone} from './rest.js';
export const BED={on:false,little:1170,wild:1230,wake:390,len:1,fri:0},STEP=15,LIM={little:[1020,1320],wild:[1020,1380],wake:[300,600]},MIN=[5,7,10],FRI=[0,30,60];
export const bedOf=d=>({...BED,...d.bed});
export const shift=(d,k,by)=>{const b=bedOf(d);return clamp((b[k]||BED[k])+by*STEP,...LIM[k]);};
export const clock=m=>`${m/60|0}:${String(m%60).padStart(2,'0')}`;
const now=()=>{const t=new Date();return{t,m:t.getHours()*60+t.getMinutes()+t.getSeconds()/60};};
// the hour of this notebook. A child who changes the age keeps the hour of the first age when it is earlier; only the grown-ups' corner moves it (d.bedAge)
const baseOf=d=>{const b=bedOf(d),of=a=>a==='wild'?b.wild:b.little;return d.age?Math.min(of(d.age),d.bedAge?of(d.bedAge):9999):Math.min(b.little,b.wild);};
// on Fridays it may be later, for a family evening: tomorrow has no school
export const hourOf=d=>Math.min(1425,baseOf(d)+(now().t.getDay()===5?bedOf(d).fri|0:0));
// what the installed app is told: the usual hour, and how much later it is on a Friday
export const plan=d=>[baseOf(d),bedOf(d).fri|0];
export const picked=(d,a)=>{if(!d.bedAge)d.bedAge=d.age||a;};
// which evening is it: null by day. The small hours still belong to the evening before
export function evening(d){if(app().night&&app().eve)return app().eve;const b=bedOf(d),{t,m}=now(),at=hourOf(d);if(m>=at)return today(t);if(m<b.wake){const y=new Date(t);y.setDate(y.getDate()-1);return today(y);}
 // the installed app still knows that it is night when the clock was turned
 return app().night?app().eve||d.night?.key||null:null;}
let asked=0,said={};const app=()=>{const n=performance.now();if(!asked||n-asked>2000){asked=n;said=phone.app&&phone.info()||{};}return said;};
// two hours before, and all evening: the other notebook is opened by a grown-up only
export const near=d=>!!d.bed?.on&&(now().m>=hourOf(d)-120||!!evening(d));
const rec=d=>{const k=evening(d);if(!k)return null;if(d.night?.key!==k)d.night={key:k,done:false,off:false,seen:[],spent:0,part:0};return d.night;};
// a notebook without an age yet keeps the earlier hour
export const due=d=>{if(!d.bed?.on)return false;const n=rec(d);return!!n&&!n.off;};
export const night=d=>due(d)?d.night:null;
export const finished=d=>!!night(d)?.done;
export const again=d=>{if(d.night){d.night.off=false;d.night.offAt=Date.now();}};
// from noon on a grown-up can let the coming evening go
export const ahead=d=>!!d.bed?.on&&!evening(d)&&now().m>=720;
export const gone=d=>!!d.night?.off&&d.night.key===(evening(d)||today());
export const letGo=d=>{const n=rec(d)||(ahead(d)?d.night={key:today(),done:false,off:false,seen:[],spent:0,part:0}:null);if(n){n.off=true;n.offAt=Date.now();}};
// seconds until bedtime, when it is less than ten minutes away; else 0
export function soon(d){if(!d.age||!d.bed?.on||evening(d)||gone(d))return 0;const s=(hourOf(d)-now().m)*60;return s>0&&s<=600?s:0;}
