// Everything the game remembers. It stays on this device; nothing is ever sent.
// save.data is always the notebook of the child who is playing. A grown-up can open a second one: they are told apart by a leaf and a shell, never by names.
//  save.ok     false when this browser keeps nothing (private window, blocked or full storage)
//  save.two    true when there are two notebooks; save.who 'leaf'|'shell'; save.setTwo(bool), save.choose(who)
//  language, sound, spoken lines, less motion, picture quality and how long the phone rests belong to the device and are the same in both.
//  save.clear() forgets everything; save.clear('leaf'|'shell') empties one notebook and leaves the other and the settings alone.
import {REC} from './rest.js';
const KEY='ziki.v1',FILE={leaf:KEY,shell:KEY+'.shell'},BOTH=KEY+'.both',SHARED=['lang','sound','voice','motion','quality','rest','bed','pin','pinAsk'];
const fresh=()=>({age:null,lang:null,quality:null,sound:true,voice:true,motion:null,rest:{...REC},bed:{on:false},night:null,bedAge:null,pin:null,pinAsk:0,   // pin: the grown-ups' own code; pinAsk: when somebody said it was forgotten


 little:{week:null,skins:[],bands:[],lastDay:null,mission:null},
 wild:{chapter:0,best:{},echoes:{},gems:{},feats:{},skill:{},lastDay:null,runsToday:0,story:0},
 field:{active:null,journal:[],seen:[]},   // journal: {id,day,colour,shape,count}
 rush:{best:{},ghost:{},dist:0,world:0,round:0,score:0,day:null,left:0,told:{}},   // the running games: best times and the way of the best run, farthest metre, last round
 care:{wants:[],day:null,form:{},power:{},n:0},   // what Ziki needs and how the care has changed Ziki: see care/state.js
 dash:{best:0,score:0,worlds:0,told:0,relics:[0,0,0,0,0,0],bank:0,look:null,goals:[],seen:[1,0,0,0,0,0],gone:[],round:0},   // the temple run: see dash/quest.js. seen holds the order in which the worlds were found
 play:{day:null,used:0,best:{},lvl:{},stars:0,spent:0,plays:0,pals:['bunny','bear','frog','chick','elephant','pig'],toys:[],made:[]},   // the games for 4 to 7: seconds played today, best rounds, how hard each game is, stars and how many of them went into eggs, friends that hatched, friends the child made
 grown:{perDay:2,play:20,open:false}});
const merge=(a,b)=>{for(const k in b){if(k==='__proto__')continue;const o=a[k];if(Array.isArray(o)&&!Array.isArray(b[k]))continue;if(o&&typeof o==='object'&&!Array.isArray(o)&&(!b[k]||typeof b[k]!=='object'||Array.isArray(b[k])))continue;a[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'?merge(a[k],b[k]):b[k];}return a;};
export function createSave(){
 let ok=true,both={two:false,who:'leaf'};
 const put=(k,v)=>{try{localStorage.setItem(k,v);return true;}catch{return ok=false;}},read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}},gone=k=>{try{localStorage.removeItem(k);}catch{}};
 try{const k=KEY+'.test';localStorage.setItem(k,'1');ok=localStorage.getItem(k)==='1';localStorage.removeItem(k);}catch{ok=false;}
 // a browser that keeps nothing still lets two children take turns while the page is open
 const kept={},load=who=>{const s=(ok&&read(FILE[who]))||kept[who],n=fresh();return s&&typeof s==='object'?merge(n,s):n;};
 {const b=read(BOTH);if(b&&typeof b==='object')Object.assign(both,b);if(!both.two||!FILE[both.who])both.who='leaf';}
 let d=load(both.who);const share=()=>{for(const k of SHARED)if(both[k]!==undefined)d[k]=both[k];};share();
 // bedtime is changed in the grown-ups' corner only. A page that was open all along must neither miss it nor write its old one over it
 const news=()=>{const b=ok&&read(BOTH);if(b)for(const k of['bed','pin','pinAsk'])if(k in b)d[k]=both[k]=b[k];const n=ok&&read(FILE[both.who])?.night,m=d.night;const lim=today();if(!n||n===m||n.key>lim)return; // an evening from a day that has not come yet: the clock had been turned
  // the same evening in two pages: what is done or let go in one holds in the other
  if(!m||m.key>lim||n.key>m.key)d.night=n;else if(n.key===m.key){if((n.offAt||0)>(m.offAt||0)){m.off=n.off;m.offAt=n.offAt;}m.done=m.done||n.done;m.part=Math.max(m.part||0,n.part||0);m.spent=Math.max(m.spent||0,n.spent||0);m.seen=[...new Set([...(m.seen||[]),...(n.seen||[])])];}};
 if(typeof addEventListener==='function')addEventListener('storage',e=>{if(e.key===BOTH||e.key===FILE[both.who])news();});
 const set=()=>{for(const k of['bed','pin','pinAsk'])both[k]=d[k];put(BOTH,JSON.stringify(both));};
 const write=(own=false)=>{if(own!==true)news();for(const k of SHARED)both[k]=d[k];kept[both.who]=d;const a=put(FILE[both.who],JSON.stringify(d)),b=put(BOTH,JSON.stringify(both));if(a&&b)ok=true;return a&&b;};
 return{get data(){return d;},get ok(){return ok;},get two(){return!!both.two;},get who(){return both.who;},write,
  // only the evening, into what stands on the device now: the quiet room never writes an old notebook over a newer one
  keepNight(){news();const o=ok&&read(FILE[both.who]);if(!o)return write();o.night=d.night;return put(FILE[both.who],JSON.stringify(o));},
  // what grown-ups set goes into the shared file alone, and the evening into its notebook: an old page never writes its old scores over newer ones
  setBed(o){d.bed=o;set();const n=ok&&read(FILE[both.who]);if(!n){write(true);return;}n.night=d.night;n.bedAge=d.bedAge;put(FILE[both.who],JSON.stringify(n));},
  setPin(pin,ask=0){news();d.pin=pin;d.pinAsk=ask;set();},news,
  choose(who){if(!FILE[who]||who===both.who||!both.two)return;write();both.who=who;d=load(who);share();write();},
  // closing the second notebook hides it and keeps what is in it
  setTwo(on){if(!on&&both.who!=='leaf')this.choose('leaf');both.two=!!on;write();},
  clear(who){if(FILE[who]){delete kept[who];if(who===both.who){d=fresh();share();write();}else gone(FILE[who]);return;}
   d=fresh();both={two:false,who:'leaf'};delete kept.leaf;delete kept.shell;for(const k of[FILE.leaf,FILE.shell,BOTH])gone(k);}};
}
export const today=(t=new Date())=>`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
// A week starts on Sunday, as in Israel.
export const week=(t=new Date())=>{const d=new Date(t.getFullYear(),t.getMonth(),t.getDate()-t.getDay());return today(d);};
