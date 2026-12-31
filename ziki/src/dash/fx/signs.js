// Small signs for the sheets of the run: the six relics (or their empty places), a look of Ziki, a tick, an arrow in a round button.
import {createInk,TAU,SKIN,GOLD,WORLD} from './ink.js';
import {CREAM} from '../../field/kit.js';
import {COLOURS} from '../../core/colours.js';
const P=a=>g=>{g.beginPath();a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();};
// what each world hid: a leaf, a flame, a crystal, a wing, a bolt, a lantern. Drawn in a circle of 1
const FORM=[g=>{g.beginPath();g.moveTo(0,-.72);g.bezierCurveTo(.62,-.42,.62,.3,0,.62);g.bezierCurveTo(-.62,.3,-.62,-.42,0,-.72);g.closePath();},null,
 P([[0,-.74],[.4,-.26],[.3,.4],[0,.7],[-.3,.4],[-.4,-.26]]),
 g=>{g.beginPath();g.moveTo(-.62,.42);g.bezierCurveTo(-.6,-.3,-.05,-.62,.66,-.6);g.bezierCurveTo(.62,-.34,.5,-.24,.38,-.2);g.bezierCurveTo(.4,.02,.26,.12,.12,.14);g.bezierCurveTo(.1,.36,-.2,.5,-.62,.42);g.closePath();},
 P([[.16,-.76],[-.42,.1],[-.06,.1],[-.18,.74],[.42,-.16],[.06,-.16]]),
 g=>{g.beginPath();g.moveTo(-.2,-.66);g.lineTo(.2,-.66);g.lineTo(.2,-.5);g.bezierCurveTo(.62,-.4,.62,.4,.2,.5);g.lineTo(.2,.68);g.lineTo(-.2,.68);g.lineTo(-.2,.5);g.bezierCurveTo(-.62,.4,-.62,-.4,-.2,-.5);g.closePath();}];
const HEX=['#4fc06a','#ff8a3a','#5fd0ff','#c58aff','#ff7fb6','#ffd23f'];
export const lookHex=(l,i)=>l.hex||COLOURS[l.id]||HEX[i%6];
export function createSigns(ui){const I=createInk(ui);return{
 // a relic of world w. got: full of light. Not yet: its dark shape in an empty place. fresh 0..1: it has just come
 relic(w,x,y,r,got,fresh=0){r=Math.max(.5,r);const g=ui.g,c=WORLD[w];g.save();g.translate(x,y);if(fresh>0){g.save();g.globalAlpha*=.5*fresh;g.fillStyle=GOLD;g.beginPath();for(let i=0;i<24;i++){const a=i/24*TAU+ui.time*.6,q=r*(i&1?1.05:1.5);g.lineTo(Math.cos(a)*q,Math.sin(a)*q);}g.fill();g.restore();}
  g.beginPath();g.arc(0,0,r,0,TAU);if(got){const l=g.createLinearGradient(0,-r,0,r);l.addColorStop(0,c[0]);l.addColorStop(1,c[1]);g.fillStyle=l;}else g.fillStyle='rgba(2,10,16,.55)';g.fill();g.lineWidth=Math.max(1.4,r*.13);g.strokeStyle=got?GOLD:'rgba(255,243,216,.3)';if(!got)g.setLineDash([r*.3,r*.26]);g.stroke();g.setLineDash([]);
  const z=r*.95;g.scale(z,z);if(FORM[w])FORM[w](g);else I.flame(.74);g.fillStyle=got?'#fffbe6':'rgba(255,243,216,.17)';if(got){g.lineWidth=.16;g.lineJoin='round';g.strokeStyle='rgba(16,32,44,.55)';g.stroke();}g.fill();g.restore();},
 // the head of Ziki in the colour of a look; a closed one is only a shape
 look(x,y,r,hex,{open=true,on=false}={}){r=Math.max(.5,r);const g=ui.g;g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,TAU);g.fillStyle=on?'rgba(255,210,63,.28)':'rgba(2,10,16,.55)';g.fill();g.lineWidth=Math.max(1.4,r*(on?.16:.09));g.strokeStyle=on?GOLD:open?'rgba(255,243,216,.55)':'rgba(255,243,216,.22)';g.stroke();const z=r*.72;g.scale(z,z);
  g.beginPath();g.moveTo(-.86,.36);g.bezierCurveTo(-.9,-.2,-.62,-.5,-.3,-.92);g.bezierCurveTo(.1,-.8,.4,-.5,.62,-.16);g.bezierCurveTo(.95,0,1.02,.22,.86,.36);g.bezierCurveTo(.4,.62,-.3,.66,-.86,.36);g.closePath();g.fillStyle=open?hex:'rgba(255,243,216,.15)';g.fill();
  if(open){g.beginPath();g.arc(.12,-.12,.27,0,TAU);g.fillStyle='#fff8e6';g.fill();g.beginPath();g.arc(.19,-.12,.13,0,TAU);g.fillStyle=SKIN;g.fill();g.lineWidth=.08;g.lineCap='round';g.strokeStyle='rgba(16,32,44,.5)';g.beginPath();g.moveTo(.8,.26);g.quadraticCurveTo(.4,.36,.1,.26);g.stroke();}
  g.restore();},
 // a goal: an empty ring that fills, or a tick
 tick(x,y,r,k,done,pop=1){const g=ui.g;g.save();g.translate(x,y);g.scale(pop,pop);g.beginPath();g.arc(0,0,r,0,TAU);g.fillStyle=done?'#3fbf6a':'rgba(2,10,16,.55)';g.fill();g.lineCap=g.lineJoin='round';if(done){g.lineWidth=r*.34;g.strokeStyle='#fff';g.beginPath();g.moveTo(-r*.46,r*.04);g.lineTo(-r*.1,r*.4);g.lineTo(r*.5,-r*.36);g.stroke();}
  else{g.lineWidth=r*.26;g.strokeStyle='rgba(255,243,216,.3)';g.stroke();if(k>.01){g.strokeStyle=GOLD;g.beginPath();g.arc(0,0,r,-TAU/4,-TAU/4+TAU*Math.min(1,k));g.stroke();}}g.restore();},
 arrow(x,y,r,dir,hot){const g=ui.g;g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,TAU);g.fillStyle=hot?'rgba(40,110,112,.95)':'rgba(8,44,54,.86)';g.fill();g.lineWidth=1.4;g.strokeStyle='rgba(255,243,216,.45)';g.stroke();g.scale(dir,1);g.lineWidth=r*.24;g.lineCap=g.lineJoin='round';g.strokeStyle=CREAM;g.beginPath();g.moveTo(-r*.16,-r*.4);g.lineTo(r*.26,0);g.lineTo(-r*.16,r*.4);g.stroke();g.restore();}};}
