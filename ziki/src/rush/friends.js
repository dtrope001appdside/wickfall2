// What lasts between the runs: the small beasts of light, today's run, and the code for a friend.
// Nothing is drawn by lot: every run holds exactly one beast that is still missing in its world, and it is always caught by being good, never by paying or waiting.
// A day that is missed costs nothing. A code is only a number shown as five pictures: nothing is sent, and it says nothing about who made it.
import {today} from '../core/save.js';
const TAU=Math.PI*2,{sin,cos,PI}=Math;
// four in each of the six worlds. The fourth of a world does not live in any run: it wakes when something real has been done without the phone
// [body, ears, tail, extra, main colour, second colour]
const L=(b,e,t,x,c,d)=>({b,e,t,x,c,d});
export const BEASTS=[
 L('round','leaf','curl','spots','#7be08a','#e9ff9a'),L('tall','horn','leaf','stripe','#4fc79a','#ffe27a'),L('wide','fin','fluff','belly','#a6e05a','#fff1b8'),L('round','antler','curl','moon','#58d6c0','#fff'),
 L('wide','horn','flame','belly','#ff9a4a','#ffe08a'),L('round','cat','flame','stripe','#ff7a5c','#ffd0a0'),L('tall','ear','spark','spots','#ffc24a','#fff0b0'),L('wide','antler','flame','star','#ff5f7a','#ffe27a'),
 L('round','ear','fluff','belly','#8fd8ff','#ffffff'),L('tall','cat','leaf','spots','#a9b8ff','#e8f2ff'),L('wide','fin','curl','stripe','#6fc0ff','#d8f6ff'),L('round','horn','fluff','moon','#d0e4ff','#7fb0ff'),
 L('tall','leaf','spark','belly','#ff8fd0','#ffe0f4'),L('round','fin','leaf','stripe','#c78bff','#ffd0ff'),L('wide','cat','spark','spots','#ff9fb0','#fff0d0'),L('tall','antler','fluff','star','#b06bff','#ffe27a'),
 L('wide','fin','leaf','belly','#4ad8e0','#d0fff0'),L('round','fin','curl','spots','#2fb8d8','#ffe6a8'),L('tall','horn','leaf','stripe','#58e0c0','#e0fff8'),L('wide','ear','curl','moon','#3f9ff0','#c8f4ff'),
 L('tall','cat','flame','spots','#9a7bff','#ffb0f0'),L('round','leaf','spark','belly','#e07bff','#fff0a0'),L('wide','horn','spark','stripe','#ffd23f','#ff8fd0'),L('round','ear','flame','star','#fff0c0','#ffc64a')];
export const COUNT=24,PER=4;
export function drawBeast(g,i,x,y,r,o={}){const{t=0,shade=false,glow=true}=o,B=BEASTS[i],c=shade?'rgba(210,235,240,.16)':B.c,d=shade?'rgba(210,235,240,.10)':B.d,line=shade?'rgba(220,245,250,.45)':'#1d2440',bob=sin(t*3+i)*.05;g.save();g.translate(x,y+r*bob);g.scale(r,r);
 if(glow&&!shade){const l=g.createRadialGradient(0,0,.3,0,0,1.75);l.addColorStop(0,'rgba(255,252,220,.85)');l.addColorStop(.45,B.c+'66');l.addColorStop(1,B.c+'00');g.fillStyle=l;g.beginPath();g.arc(0,0,1.75,0,TAU);g.fill();}
 g.lineJoin=g.lineCap='round';g.strokeStyle=line;g.lineWidth=.1;const w=B.b==='wide'?.92:B.b==='tall'?.66:.78,h=B.b==='wide'?.64:B.b==='tall'?.88:.76,P=(f,fill=c)=>{g.beginPath();f();g.fillStyle=fill;g.fill();g.stroke();};
 // tail, on one side
 g.save();g.translate(w*.72,h*.45);g.rotate(sin(t*5+i)*.18);({curl:()=>{g.beginPath();g.moveTo(-.1,.05);g.bezierCurveTo(.45,.3,.7,-.25,.36,-.38);g.bezierCurveTo(.12,-.42,.12,-.1,.32,-.14);g.lineWidth=.28;g.stroke();g.strokeStyle=c;g.lineWidth=.13;if(!shade)g.stroke();},leaf:()=>P(()=>{g.moveTo(-.1,.1);g.quadraticCurveTo(.2,-.5,.72,-.5);g.quadraticCurveTo(.7,.12,-.1,.1);},d),flame:()=>P(()=>{g.moveTo(-.1,.14);g.bezierCurveTo(.5,.3,.7,-.1,.5,-.66);g.bezierCurveTo(.42,-.34,.3,-.42,.26,-.56);g.bezierCurveTo(.1,-.3,.05,-.1,-.1,.14);},d),spark:()=>P(()=>{for(let k=0;k<8;k++){const a=k*PI/4,q=k%2?.14:.36;g.lineTo(.36+cos(a)*q,-.22+sin(a)*q);}g.closePath();},d),fluff:()=>P(()=>{g.arc(.24,-.1,.3,0,TAU);},d)})[B.t]();g.restore();g.strokeStyle=line;g.lineWidth=.1;
 for(const e of[-1,1]){g.save();g.scale(e,1);({leaf:()=>P(()=>{g.moveTo(.2,-h*.72);g.quadraticCurveTo(.24,-1.3,.72,-1.32);g.quadraticCurveTo(.8,-.86,.5,-h*.6);},d),horn:()=>P(()=>{g.moveTo(.2,-h*.8);g.quadraticCurveTo(.46,-1.0,.44,-1.34);g.quadraticCurveTo(.74,-1.0,.5,-h*.6);},d),cat:()=>P(()=>{g.moveTo(.12,-h*.86);g.lineTo(.5,-1.24);g.lineTo(.68,-h*.44);}),ear:()=>P(()=>{g.ellipse(.36,-h-.28,.17,.44,.2,0,TAU);}),fin:()=>P(()=>{g.moveTo(w*.8,-.28);g.quadraticCurveTo(w+.44,-.6,w+.36,-.02);g.quadraticCurveTo(w+.3,.2,w*.9,.1);},d),antler:()=>{g.beginPath();g.moveTo(.26,-h*.8);g.quadraticCurveTo(.34,-1.1,.56,-1.36);g.moveTo(.36,-1.1);g.lineTo(.7,-1.08);g.lineWidth=.22;g.stroke();if(!shade){g.strokeStyle=d;g.lineWidth=.1;g.stroke();}g.strokeStyle=line;g.lineWidth=.1;}})[B.e]();g.restore();}
 for(const e of[-1,1])P(()=>g.ellipse(e*w*.44,h*.94,.2,.13,0,0,TAU));
 P(()=>g.ellipse(0,0,w,h,0,0,TAU));g.save();g.beginPath();g.ellipse(0,0,w-.05,h-.05,0,0,TAU);g.clip();g.fillStyle=d;({spots:()=>{for(const[a,b,q]of[[-.45,-.42,.13],[.42,-.46,.1],[.56,.2,.14],[-.6,.18,.1]]){g.beginPath();g.arc(a,b,q,0,TAU);g.fill();}},stripe:()=>{for(const a of[-.22,0,.22]){g.beginPath();g.ellipse(a,-h*.86,.06,.26,0,0,TAU);g.fill();}},belly:()=>{g.beginPath();g.ellipse(0,h*.7,w*.6,h*.55,0,0,TAU);g.fill();},moon:()=>{g.beginPath();g.arc(0,-h*.56,.18,0,TAU);g.fill();g.fillStyle=c;g.beginPath();g.arc(.09,-h*.6,.15,0,TAU);g.fill();},star:()=>{g.beginPath();for(let k=0;k<10;k++){const a=-PI/2+k*PI/5,q=k%2?.09:.22;g.lineTo(cos(a)*q,-h*.58+sin(a)*q);}g.fill();}})[B.x]();if(!shade){g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(-w*.36,-h*.5,.24,.12,-.5,0,TAU);g.fill();}g.restore();
 if(shade){g.fillStyle='rgba(235,250,255,.75)';g.font='700 .8px sans-serif';}
 else{const bl=(t*.6+i*.37)%3<.09?.12:1;for(const e of[-1,1]){g.fillStyle=line;g.beginPath();g.ellipse(e*w*.36,-.02,.15,.19*bl,0,0,TAU);g.fill();if(bl===1){g.fillStyle='#fff';g.beginPath();g.arc(e*w*.36+.05,-.09,.06,0,TAU);g.fill();}g.fillStyle='rgba(255,90,120,.35)';g.beginPath();g.ellipse(e*w*.62,.18,.1,.06,0,0,TAU);g.fill();}g.beginPath();g.arc(0,.1,.11,.25,PI-.25);g.lineWidth=.06;g.stroke();}
 g.restore();}
// how many real things have been done: each one wakes the sleeping beast of one world, in the order of the worlds
export const done=d=>(d.field?.journal||[]).filter(e=>e&&!String(e.id).startsWith('l.')).length;
export const awake=d=>Math.min(6,Math.floor(done(d)));
export function beasts(d){const r=d.rush,l=Array.isArray(r.glow)?r.glow:r.glow=[];return i=>i%PER===3?Math.floor(i/PER)<awake(d):l.includes(i);}
export const owned=d=>{const h=beasts(d);let n=0;for(let i=0;i<COUNT;i++)if(h(i))n++;return n;};
// the beast that waits in a run through these worlds: the first that is missing, in the world where it lives. null: all of them are found
export function waiting(d,worlds){const h=beasts(d);for(const w of worlds)for(let k=0;k<3;k++)if(!h(w*PER+k))return w*PER+k;return null;}
export function caught(d,i){const l=d.rush.glow;if(!l.includes(i))l.push(i);if(d.rush.pal==null)d.rush.pal=i;}
// ---- codes: five pictures out of eight. kind 0 light run, 1 shadow chase; w 0 to 11; s 0 to 169 (0: the run everybody knows). An eighth of all codes means something, so one wrong picture is noticed
export const SEEDS=170;
export const toCode=(kind,w,s)=>{let n=(((s%SEEDS)*12+Math.min(11,w))*2+kind)*8+((s*5+w*3+kind*7)&7);n=(n*4005+12345)%32768;const l=[];for(let i=0;i<5;i++){l.push(n&7);n>>=3;}return l;};
export function fromCode(l){let n=0;for(let i=4;i>=0;i--)n=n*8+l[i];n=((n-12345+32768)*INV)%32768;const c=n&7,m0=n>>3,kind=m0&1,m=m0>>1,w=m%12,s=Math.floor(m/12);return s<SEEDS&&c===((s*5+w*3+kind*7)&7)?{kind:kind?'arena':'track',w,s}:null;}
const INV=(()=>{let x=1;for(let i=0;i<6;i++)x=(x*(2-4005*x%32768+32768*2))%32768;return x;})();
// the same for everybody on one day
export function daily(day=today()){let h=7;for(const c of day)h=(h*31+c.charCodeAt(0))%100003;const k=h%3;return{kind:h%4===3?'arena':'track',w:k,s:1+h%(SEEDS-1),day};}
export const SIGNS=[['#ffd23f',g=>star(g,5,.42)],['#ff6f91',g=>{g.beginPath();g.moveTo(0,.8);g.bezierCurveTo(-1.5,-.1,-.7,-1.2,0,-.42);g.bezierCurveTo(.7,-1.2,1.5,-.1,0,.8);g.fill();}],['#5fd06a',g=>{g.beginPath();g.moveTo(-.75,.75);g.quadraticCurveTo(-.9,-.8,.85,-.85);g.quadraticCurveTo(.8,.85,-.75,.75);g.fill();}],['#58b8ff',g=>{g.beginPath();g.moveTo(0,-.95);g.bezierCurveTo(1.1,.2,.7,.9,0,.9);g.bezierCurveTo(-.7,.9,-1.1,.2,0,-.95);g.fill();}],['#c79aff',g=>{g.beginPath();g.arc(0,0,.86,.6,5.2);g.arc(.42,-.12,.62,4.9,.95,true);g.fill();}],['#ff9a3c',g=>{g.beginPath();g.moveTo(.2,-.95);g.lineTo(-.62,.14);g.lineTo(-.06,.14);g.lineTo(-.22,.95);g.lineTo(.62,-.2);g.lineTo(.06,-.2);g.closePath();g.fill();}],['#f4f8ff',g=>{for(let i=0;i<3;i++){g.save();g.rotate(i*PI/3);g.beginPath();g.rect(-.11,-.9,.22,1.8);g.fill();g.restore();}}],['#3fd8c8',g=>{g.beginPath();g.ellipse(-.15,0,.66,.44,0,0,TAU);g.moveTo(.4,0);g.lineTo(.95,-.5);g.lineTo(.95,.5);g.closePath();g.fill();}]];
function star(g,n,q){g.beginPath();for(let i=0;i<n*2;i++){const a=-PI/2+i*PI/n,r=i%2?q:.98;g.lineTo(cos(a)*r,sin(a)*r);}g.closePath();g.fill();}
export function drawSign(g,i,x,y,r){g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,TAU);g.fillStyle='#14304a';g.fill();g.lineWidth=r*.09;g.strokeStyle='rgba(255,246,220,.75)';g.stroke();g.scale(r*.6,r*.6);g.fillStyle=SIGNS[i][0];SIGNS[i][1](g);g.restore();}
