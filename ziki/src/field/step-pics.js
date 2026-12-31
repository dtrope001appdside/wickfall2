// One picture for each step of a mission: a painting of that step (step-art.js), a painted thing from the little ones' recipe cards, or an icon (i.)
import {thing} from '../little/recipe.js';
import {draw} from './pictures.js';
import {pen} from './art/pen.js';
import {ART} from './step-art.js';
const P={obby:'cushion feet hopit',pulse:'grip hopit tally',reflex:'strip hands tally',crown:'book gaze steps',shadowtag:'two feet faraway',beasthunt:'pencils quiet clue',mapit:'toy pencils quiet',mirror:'faceface arms two',
flip:'room neck bottle',keepy:'room socks bounce',juggle:'pillow hands ball',toss:'socks basket think',lava:'cushion feet steps',dance8:'count8 arms dance',crossbar:'wall ball nearer',parkgolf:'targets fromhere tally',
chain:'book blocks hands',catapult:'pencils paper hit',bridge:'book paper blocks',run:'cushion book ball',glider:'paper sheet glide',chalk:'startline traps hopit',
laser:'room crawl basket',code:'pencils write hands',escape:'toy clue quiet',tray:'gaze towel ticked',signs:'pencils feet gaze',faces:'tap faceface talk',soundmap:'centre beatbox two',
looks:'knot name catwalk',sneaker:'pencils wear catwalk',mix:'grown glass vote',chef:'grown bites blind',comic:'strip pencils talk',giant:'gather outline faraway',
beat:'beatbox note i.slow',cupsong:'hands cupup note',slowmo:'ball i.slow still',vanish:'coin gaze gone',standup:'paper mic arms',trailer:'stagey toy soon',foley:'ear backs note',
mind:'think halve gaze',lie:'talk gaze two',backdraw:'paper hands pencils',shake:'grip bump two',portrait:'faceface pencils two',waterrun:'buckets carry tipped',sneak:'guard still goback'};
export const names=()=>P;
// painted once for its size, and kept
const kept=new Map();
function art(g,name,x,y,s,d){if(s<8)return;const px=Math.round(s*d),k=name+px;let c=kept.get(k);if(!c){if(kept.size>24){const o=kept.keys().next().value;kept.get(o).width=1;kept.delete(o);}c=document.createElement('canvas');c.width=c.height=px;const q=c.getContext('2d');q.scale(px/100,px/100);ART[name](pen(q,name));kept.set(k,c);}g.drawImage(c,x-s/2,y-s/2,s,s);}
export function stepPic(g,id,n,x,y,s,d,color){const k=(P[id]||'').split(' ')[n-1]||'gaze';if(k.startsWith('i.'))draw(g,k,x,y,s*.62,{color,d});else if(ART[k])art(g,k,x,y,s,d);else thing(g,k,x,y,s,d);}
