// What Ziki needs, and what the care has made of Ziki. Everything sits in save.data.care:
//  wants  what Ziki feels like now: hungry, muddy, bored, sleepy, thirsty. Playing brings them, and a new day brings a few. Time alone never does:
//         nobody is punished for staying away, nothing gets worse, and nothing that was given is lost again.
//  form   how Ziki looks: one choice for each kind of care. It stays until another choice takes its place.
//  power  what the care is good for in the next temple run. The run uses it up.
import {today} from '../core/save.js';
export const NEEDS=['hungry','muddy','bored','sleepy','thirsty'];
// the part of Ziki that each care changes, and the choices the child has. Water is no choice: its drops take the next colour
export const PART={hungry:'head',muddy:'back',bored:'tail',sleepy:'air',thirsty:'dew'};
export const CHOICES={hungry:['berry','chilli','melon','carambola'],muddy:['petal','shell','crystal','feather'],bored:['ball','kite','wheel','lamp'],sleepy:['stars','sea','wings','snow'],thirsty:['aqua','gold','rose']};
const MOST=4;
const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
export const care=d=>{let c=d.care;if(!plain(c))c=d.care={};if(!Array.isArray(c.wants))c.wants=[];c.wants=c.wants.filter((w,i,l)=>NEEDS.includes(w)&&l.indexOf(w)===i);for(const k of['form','power','found'])if(!plain(c[k]))c[k]={};for(const w of NEEDS){const p=PART[w];if(p in c.form&&!CHOICES[w].includes(c.form[p]))delete c.form[p];}for(const k in c.found)if(!Object.hasOwn(SETS,k))delete c.found[k];for(const k in c.power)if(!NEEDS.includes(k))delete c.power[k];if(!plain(c.got)||!Number.isFinite(c.got.n))delete c.got;if(c.mud&&!(Array.isArray(c.mud)&&c.mud.length<=9&&c.mud.every(k=>k>=0&&k<=1)))delete c.mud;c.n=Math.min(1e6,Math.max(0,Math.floor(+c.n||0)));return c;};
// playing makes hungry, muddy or tired
const add=(c,w)=>{if(!NEEDS.includes(w)||c.wants.includes(w)||c.wants.length>=MOST)return false;c.wants.push(w);return true;};
// two wishes a day at most come from playing: care is a visit, not a wheel that keeps a child at the screen
export function used(d,...what){const c=care(d),t=today();if(c.got?.day!==t)c.got={day:t,n:0};for(const w of what)if(c.got.n<2&&add(c,w))c.got.n++;return c.wants;}
// a new day: two or three wishes, others than the day before
export function morning(d){const c=care(d),t=today();if(c.day===t)return c;c.day=t;const from=c.n?[...t].reduce((a,b)=>a+b.charCodeAt(0),0):0,first=c.n?NEEDS.map((_,i)=>NEEDS[(from+i*2)%5]):['hungry','muddy','bored'];for(const w of first){if(c.wants.length>=(d.age==='little'?3:2))break;add(c,w);}return c;}
export function meet(d,want,choice){const c=care(d);if(want==='muddy')delete c.mud;c.wants=c.wants.filter(w=>w!==want);const l=CHOICES[want],p=PART[want];c.form[p]=l.includes(choice)?choice:l[(l.indexOf(c.form[p])+1)%l.length];c.power[want]=1;c.last=want;c.n++;const w=whole(d);if(w)c.found[w.name]=1;return c.form[p];}
export const powers=d=>NEEDS.filter(w=>care(d).power[w]);
export function spend(d){const l=powers(d);care(d).power={};return l;}
// four parts that belong together make Ziki whole: nobody is told, but the right choice twinkles once three are worn (care.js)
export const SETS={deep:['melon','shell','ball','sea'],sky:['berry','feather','kite','wings'],night:['carambola','crystal','lamp','stars'],fire:['chilli','petal','wheel','snow']};
const KEYS=['head','back','tail','air'];export const GLOW={deep:'#4fe0ff',sky:'#ffb0f0',night:'#ffe27a',fire:'#ff8a4a'};
export function whole(d){const f=care(d).form;for(const s in SETS)if(SETS[s].every((x,i)=>f[KEYS[i]]===x))return{name:s,hex:GLOW[s]};return null;}
// the choice for this wish that goes with most of what Ziki wears already (two or more), or null
export function fits(d,want){const f=care(d).form,k=KEYS.indexOf(PART[want]);if(k<0)return null;let best=null,n=1;for(const s in SETS){const m=SETS[s].filter((x,i)=>i!==k&&f[KEYS[i]]===x).length;if(m>n){n=m;best=SETS[s][k];}}return best;}
// for the games of the youngest: a care that has not been used yet, the newest first, for a hello of a second or two (hungry, muddy, bored, sleepy, thirsty), or null
export const treat=d=>{const c=care(d);return c.power[c.last]?c.last:NEEDS.find(w=>c.power[w])||null;};
