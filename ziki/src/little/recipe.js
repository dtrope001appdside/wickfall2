// The card of the chosen thing to do, ages 4 to 7: one big picture and its name. What to do is spoken, never written.
import {pen} from '../field/art/pen.js';
import {NEED as THINGS} from './art-need.js'; import {STEP as A} from './art-step-a.js'; import {STEP as B} from './art-step-b.js'; import {STEP as C,NEED2} from './art-step-c.js';
import {draw} from '../field/pictures.js';
import {COLOURS} from '../core/colours.js';
import {clamp,ease} from '../core/util.js';
import {deed} from './deeds.js';
const STEP={...A,...B,...C},NEED={...THINGS,...NEED2},TAU=Math.PI*2,INK='#33264d';
// each picture is painted once for its size
const kept=new Map();function pic(g,set,name,x,y,s,d){const f=set[name];if(!f||s<8)return;const px=Math.round(s*d),key=name+px+(set===NEED?'n':'');let c=kept.get(key);if(!c){if(kept.size>40){const k=kept.keys().next().value;kept.get(k).width=1;kept.delete(k);}c=document.createElement('canvas');c.width=c.height=px;const q=c.getContext('2d');q.scale(px/100,px/100);f(pen(q,name));kept.set(key,c);}g.drawImage(c,x-s/2,y-s/2,s,s);}
// one step alone, for the calls of the superhero music
// one thing alone, for the steps of ages 8 to 12
export const thing=(g,name,x,y,s,d)=>pic(g,NEED,name,x,y,s,d);
export const stepPic=(g,name,x,y,s,d)=>pic(g,STEP,name,x,y,s,d);
// o: {id, x, y, w, h, on: it is being spoken, time, alpha, ring: null | 0..1 filled, colour, label: text under the name}
// returns its box [x,y,w,h], for the fingers
export function recipe(ui,t,o){const g=ui.g,m=deed(o.id);if(!m||o.alpha<=.01)return null;const d=Math.max(1,Math.min(3,g.canvas.width/ui.W||1)),{x,y,w,h,time}=o,hex=COLOURS[o.colour]||'#ffb52e',cx=x+w/2;
 g.save();g.globalAlpha=o.alpha;g.translate(0,(1-ease.out(o.alpha))*30);
 ui.path(x+2,y+7,w,h,24);g.fillStyle='rgba(20,16,40,.3)';g.fill();ui.path(x,y,w,h,24);g.fillStyle='#fffaf0';g.fill();ui.path(x+2.5,y+2.5,w-5,h-5,21.5);g.lineWidth=5;g.strokeStyle=hex;g.stroke();
 let z=clamp(h*.09,18,34),L;for(;;z-=.5){L=ui.wrap(t(m.title),w-32,z,700,'Fredoka');if(z<=14||L.length<3)break;}
 const lz=Math.max(13,z*.66),foot=L.length*z*1.12+(o.label?lz*1.5:0)+12,r=Math.min(w-36,h-foot-26)/2,cy=y+13+r+Math.max(0,(h-foot-26-r*2)*.4),k=o.on?1+.02*Math.sin(time*5):1;
 if(o.on)for(let i=0;i<3;i++){const q=(time*.6+i/3)%1;g.beginPath();g.arc(cx,cy,r*(.9+.14*q),0,TAU);g.lineWidth=5*(1-q);g.strokeStyle=hex;g.globalAlpha=o.alpha*(1-q);g.stroke();}g.globalAlpha=o.alpha;
 g.save();g.beginPath();g.arc(cx,cy,r*.9*k,0,TAU);g.clip();draw(g,m.pic,cx,cy,r*1.84*k,{d:Math.min(3,Math.ceil(d))});g.restore();
 g.lineCap='round';g.lineWidth=Math.max(4,r*.05);g.strokeStyle=o.ring!=null?'rgba(51,38,77,.14)':hex;g.beginPath();g.arc(cx,cy,r*.93*k,0,TAU);g.stroke();if(o.ring>0){g.strokeStyle=hex;g.beginPath();g.arc(cx,cy,r*.93*k,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,o.ring));g.stroke();}
 let ty=cy+r+6;for(const l of L){ui.text(l,cx,ty+z*.6,{size:z,weight:700,align:'center',color:INK,max:w-20});ty+=z*1.12;}if(o.label)ui.text(o.label,cx,ty+lz*.75,{size:lz,weight:600,align:'center',color:'#6b5a86',max:w-20});
 g.restore();return[x,y,w,h];}
