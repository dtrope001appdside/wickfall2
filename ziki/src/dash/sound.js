// What the temple run sounds like. The music is fx/track.js (it reads `heat`, which is set here), the instruments are fx/voices.js.
// Other parts of the run may ask for the great noises with ctx.dashCue(name,{gain}): roar, step, wing, crash, whoosh, thunder, firework, stampede.
import './fx/voices.js';
import {TRACKS,heat,turnTo} from './fx/track.js';
import {NOISES} from './fx/voices.js';
import {createMarks} from './fx/marks.js';
import {CALM} from './run.js';
import {laneX,bit} from './path.js';
import {clamp,damp} from '../core/util.js';
const S={chain:0,reach:1.2,n:1};
const UP=[74,77,79,81,84,86,89,91,93,96,98],BEYOND=[93,98,96,101]; // the row of sparks climbs this ladder and then plays on at the top
const rr=(a,b)=>a+Math.random()*(b-a);
const noises=({note:whole,hit,tone,near,want})=>{for(const n of NOISES)for(let i=0;i<3;i++)want(n+':'+i);for(let z=72;z<=102;z+=3)want('dping:'+z);for(let z=69;z<=93;z+=3)want('dbell:'+z);for(let z=48;z<=78;z+=3)want('dhorn:'+z);for(let z=60;z<=84;z+=3)want('dchoir:'+z);
 const note=(n,m,t,v,o={})=>whole(n,m,t,v,o.len?o:n==='dbell'?{...o,len:.3,tail:.12}:n==='dping'?{...o,len:.14,tail:.08}:o); // bells are cut short: the engine has room for some sixty sounds at once
 const P=(o,p)=>({...o,pan:clamp((o.pan||0)+p,-1,1)});return{
 'd.spark'(t,o){const k=S.chain,m=k<UP.length?UP[k]:BEYOND[k%4];note('dping',m,t,.36+.10*Math.min(1,k/10),o);if(k>4)note('dping',m-12,t+.03,.12,{...o,len:.12,tail:.08});if(k%10===9){[0,2,4].forEach((j,i)=>note('dbell',tone(j,81),t+.05+i*.045,.24,{...P(o,(i-1)*.4),len:.16,tail:.1}));}},
 'd.step'(t,o){hit('dstep',t,.5,o);},
 'd.shift'(t,o){hit('dwhoosh',t,.55,{...o,rate:o.rate*1.12});hit('dstep',t,.3,o);},
 'd.jump'(t,o){hit('dwhoosh',t,.42,{...o,rate:o.rate*1.35});hit('hup',t,.34,o);hit('dstep',t,.45,{...o,rate:o.rate*.85});},
 'd.land'(t,o){hit('dthud',t,.34,{...o,rate:o.rate*1.35});hit('crush',t+.01,.22,o);},
 'd.slide'(t,o){hit('dscrape',t,.6,o);hit('dwhoosh',t,.26,{...o,rate:o.rate*.8});},
 'd.turn'(t,o){hit('dskid',t,.5,o);hit('dgust',t+.02,.5,{...o,rate:o.rate*1.3});},
 'd.near'(t,o){hit('dpass',t,.85,o);},
 'd.edge'(t,o){hit('log',t,.4,{...o,rate:o.rate*.8});},
 'd.mult'(t,o){const k=clamp(S.mult-2,0,7);[0,1,2].forEach((j,i)=>note('dbell',tone(j+(k>>1),76),t+i*.055,.34,P(o,(i-1)*.3)));hit('dstick',t,.22,o);},
 'd.slip'(t,o){hit('dthud',t,.85,{...o,rate:o.rate*.86});hit('rattle',t+.05,.34,o);hit('dscrape',t+.05,.4,{...o,rate:o.rate*.75});note('dhorn',50,t+.02,.26,{...o,len:.3});note('dhorn',51,t+.02,.22,{...o,len:.3});},
 'd.full'(t,o){[0,1,2,3].forEach((j,i)=>note('dbell',tone(j,74),t+i*.07,.36,P(o,(i-1.5)*.3)));hit('swell',t-.2,.2,{...o,rate:1.8});},
 'd.blaze'(t,o){hit('dburst',t,.62,o);hit('dgust',t,.8,{...o,rate:.85});hit('dcrash',t+.02,.34,o);[0,2,3,4].forEach((m,i)=>note('dhorn',tone(m,50),t+.03,.34,P(o,(i-1.5)*.4)));for(let k=0;k<7;k++)note('dping',tone(k,74),t+.10+k*.04,.24,P(o,-.6+k*.2));},
 'd.smash'(t,o){hit('dburst',t,.75,o);hit('danvil',t+.01,.16,o);},
 // on the guardian's back every hit is one step higher; the last wall is a whole chord with fireworks
 'd.hit'(t,o){const k=clamp(S.n-1,0,10);hit('dburst',t,.62,{...o,rate:.85+k*.045});hit('dtaiko',t,.34,{...o,rate:.9+k*.05});note('dbell',tone(k,69),t+.02,.4,o);note('dhorn',tone(Math.min(k,7),62),t+.02,.2+.012*k,{...o,len:.14});if(k>7)note('dping',tone(k,79),t+.07,.26,o);},
 'd.finale'(t,o){hit('dburst',t,.7,{...o,rate:.8});hit('dcrash',t,.4,o);hit('dtaiko',t,.6,o);[0,2,4,7].forEach((k,i)=>{note('dhorn',tone(k,62),t+.06+i*.07,.34,{...P(o,(i-1.5)*.4),len:i>2?.9:.3});note('dbell',tone(k,74),t+.06+i*.07,.34,P(o,(1.5-i)*.4));});[.25,.55,.8].forEach((d,i)=>hit('dfirework',t+d,.5,P(o,(i-1)*.6)));},
 'd.golden'(t,o){[0,2,4,5,7].forEach((k,i)=>note('dbell',tone(k,74),t+i*.06,.38,P(o,(i-2)*.35)));hit('swell',t,.3,{...o,rate:2});hit('djing',t+.1,.4,o);},
 'd.lost'(t,o){note('dbell',tone(3,69),t,.24,{...o,len:.14});note('dbell',tone(1,69),t+.1,.2,{...o,len:.2});},
 'd.item'(t,o){[0,2,3,5].forEach((k,i)=>note('dbell',tone(k,74),t+i*.06,.42,P(o,(i-1.5)*.35)));note('flute',tone(3,74),t+.2,.3,{...o,len:.4});hit('dtaiko',t,.3,o);},
 'd.shield'(t,o){hit('dburst',t,.4,{...o,rate:1.4});for(let k=0;k<6;k++)note('dbell',96-k*3,t+k*.035,.26,P(o,k%2?.5:-.5));},
 'd.hop'(t,o){hit('whoop',t,.5,o);for(let k=0;k<4;k++)note('dping',tone(k,74),t+k*.05,.24,o);},
 'd.world'(t,o){hit('swell',t-.0,.4,{...o,rate:2.6});hit('dgust',t+.05,.75,{...o,rate:.8});hit('dtaiko',t+.55,.6,o);hit('dcrash',t+.55,.34,o);for(let k=0;k<9;k++)note('dbell',tone(k,69),t+.12+k*.05,.24,P(o,-.8+k*.2));},
 'd.ride'(t,o){hit('dgust',t,.8,o);hit('dtaiko',t+.02,.5,o);hit('dcrash',t+.04,.2,o);},
 'd.mile'(t,o){[0,2,3].forEach((k,i)=>{note('dhorn',tone(k,62),t+i*.11,.32,{...o,len:i>1?.6:.1});note('dbell',tone(k,81),t+i*.11,.2,o);});hit('dtaiko',t+.22,.4,o);},
 'd.best'(t,o){hit('dcrash',t,.36,o);[0,1,2,3,5].forEach((k,i)=>{const d=[0,.12,.24,.36,.62][i];note('dhorn',tone(k,62),t+d,.36,{...o,len:i>3?1:.1});note('dbell',tone(k,74),t+d,.34,o);hit('dtom',t+d,.34,{...o,rate:1+.08*i});});hit('dfirework',t+.5,.4,P(o,.5));},
 'd.over'(t,o){hit('dthud',t,.9,{...o,rate:.75});hit('dcrash',t,.26,{...o,rate:.8});[62,60,57,50].forEach((m,i)=>note('dhorn',m,t+.12+i*.2,.34-.03*i,{...o,len:i>2?1.1:.17}));hit('dtaiko',t+.72,.6,o);},
 // the great moments
 'd.hunt'(t,o){for(let i=0;i<4;i++)hit('dtaiko',t+i*.14,.42+.08*i,o);[50,51].forEach(m=>note('dhorn',m,t+.05,.34,{...o,len:.7}));hit('dcrash',t+.42,.26,o);},
 'd.escape'(t,o){[0,2,4].forEach((k,i)=>{note('dhorn',tone(k,62),t+i*.1,.32,{...o,len:i>1?.5:.1});note('dbell',tone(k,76),t+i*.1,.26,o);});hit('dgust',t,.4,o);},
 'd.relic'(t,o){hit('swell',t-.1,.3,{...o,rate:1.6});[0,2,4,5,7].forEach((k,i)=>note('dbell',tone(k,69),t+i*.09,.4,P(o,(i-2)*.3)));note('flute',tone(4,74),t+.45,.36,{...o,len:.9});hit('dtaiko',t,.5,o);hit('dtaiko',t+.24,.36,o);},
 'd.tail'(t,o){hit('dwing',t,.6,o);[0,1].forEach(i=>note('dbell',tone(4,79),t+i*.16,.26,o));},
 'd.grab'(t,o){hit('dgust',t,.8,{...o,rate:1.1});hit('whoop',t+.03,.5,o);for(let k=0;k<6;k++)note('dping',tone(k,74),t+.05+k*.05,.24,P(o,-.5+k*.2));},
 'd.ring'(t,o){const k=clamp(S.ring||1,1,10);note('dbell',tone(k,74),t,.4,o);note('dbell',tone(k+2,74),t+.06,.28,o);hit('dwhoosh',t,.3,{...o,rate:o.rate*1.4});},
 'd.rage'(t,o){hit('dburst',t,.5,o);hit('dcrash',t,.36,o);for(let i=0;i<3;i++)hit('dtaiko',t+i*.12,.5,o);[0,2,4].forEach((k,i)=>note('dhorn',tone(k,62),t+.36,.32,P(o,(i-1)*.4)));},
 'd.calmrage'(t,o){hit('dgust',t,.3,{...o,rate:.8});note('dbell',tone(2,69),t,.22,o);note('dbell',tone(0,69),t+.12,.22,o);},
 'd.goal'(t,o){[0,2,4,7].forEach((k,i)=>note('dbell',tone(k,76),t+i*.07,.36,P(o,(i-1.5)*.3)));},
 'd.heart'(t,o){for(let i=0;i<3;i++){hit('dtaiko',t+i*.8,.6,{...o,rate:.7});hit('dtaiko',t+.2+i*.8,.4,{...o,rate:.62});}[50,57,62].forEach(m=>note('dhorn',m,t+.1,.2,{...o,len:1.6}));},
 'd.drop'(t,o){hit('dgust',t,.8,{...o,rate:.8});hit('whoop',t+.04,.5,o);hit('dwater',t,.4,o);},
 // ---- the turn of the world. The music gives the chord (fx/track.js), these are the cloth of light and the hand
 'd.flipup'(t,o){hit('dtearup',t,.62,o);for(let k=0;k<4;k++)note('dping',tone(k,79),t+.05+k*.035,.2,P(o,-.45+k*.3));},
 'd.flipdn'(t,o){hit('dteardn',t,.72,o);note('dstr',tone(0,43),t+.03,.3,{...o,len:.2});},
 'd.perfect'(t,o){hit('dburst',t,.42,{...o,rate:1.25});hit('dtaiko',t,.6,{...o,rate:.86});hit('dcrash',t+.02,.3,o);[0,2,4,6].forEach((k,i)=>note('dbell',tone(k,74),t+.04+i*.05,.42,P(o,(i-1.5)*.4)));note('dhorn',tone(0,62),t+.04,.34,{...o,len:.5});note('dhorn',tone(2,62),t+.04,.28,{...o,len:.5});},
 'd.ghost'(t,o){hit('dghost',t,.62,o);},
 'd.star'(t,o){const k=S.chain,m=k<UP.length?UP[k]:BEYOND[k%4],n=near([62,66,69],m);note('dbell',Math.min(n,93),t,.24+.08*Math.min(1,k/10),{...o,len:.12,tail:.08});note('dping',Math.min(n+12,102),t+.035,.2,P(o,.3));if(k%6===5)hit('djing',t+.03,.3,P(o,-.3));},
 // the paw comes: a heart that beats faster, and a breath at that side
 'd.reach'(t,o){hit('dbreath',t+.05,.75,o);let q=0;for(let i=0;i<4&&q<S.reach;i++){hit('dheart',t+q,.62+.08*i,{...o,pan:(o.pan||0)*.3});hit('dheart',t+q+.15,.46+.07*i,{...o,pan:(o.pan||0)*.3,rate:1.14});q+=.5-.07*i;}},
 'd.mount'(t,o){hit('dgust',t,.6,{...o,rate:1.15});hit('whoop',t+.02,.34,o);hit('dstomp',t+.3,.42,{...o,rate:1.2});hit('dcrash',t+.3,.26,o);[0,1,2,4].forEach((k,i)=>note('dhorn',tone(k,62),t+[0,.1,.2,.32][i],.3,{...P(o,(i-1.5)*.3),len:i>2?.9:.12}));[0,1,2].forEach((k,i)=>note('dchoir',tone(k,66),t+.3,.26,{...P(o,(i-1)*.6),len:1.1,tail:.5}));for(let k=0;k<4;k++)note('dbell',tone(k,76),t+.32+k*.06,.24,P(o,-.5+k*.33));},
 // turn after turn, each at the right moment: one step up the ladder every time
 'd.chain'(t,o){const k=clamp(S.links||1,1,9);[k,k+2].forEach((j,i)=>note('dbell',tone(j,74),t+.03+i*.06,.36,P(o,i?.3:-.3)));hit('dstick',t,.24,o);},
 'd.bound'(t,o){hit('dgust',t,.6,{...o,rate:1.25});hit('djing',t,.3,o);},'d.thud'(t,o){hit('dstomp',t,.7,{...o,rate:1.15});hit('djing',t+.02,.34,o);},
 // the stomp: a leap, and then the whole weight on both fists
 'd.stomp'(t,o){hit('dgust',t,.8,{...o,rate:1.15});hit('dwing',t+.02,.5,{...o,rate:.8});note('dhorn',tone(4,55),t,.2,{...o,len:.2});},
 'd.slam'(t,o){hit('dstomp',t,1,{...o,rate:.62});hit('dthud',t,.9,{...o,rate:.55});hit('dburst',t+.01,.6,{...o,rate:.62});hit('dtaiko',t,.8,{...o,rate:.6});hit('dthunder',t+.05,.4,{...o,rate:.8});hit('dcrash',t+.04,.26,{...o,rate:.8});hit('djing',t+.03,.3,o);},
 // time stands still before the first broken bridge: only a heart
 'd.wait'(t,o){hit('dheart',t,.8,o);hit('dheart',t+.2,.6,{...o,rate:1.14});},
 'd.gallop'(t,o){hit('dgallop',t,.72,o);hit('djing',t+.02,.2,o);},
 // the light goes out of its eyes: a sigh that sinks, and a small tune that does not come home
 'd.unmount'(t,o){hit('dsigh',t,.7,o);[4,3,2,1].forEach((k,i)=>note('dbell',tone(k,69),t+i*.2,.36-.05*i,{...P(o,.3-i*.2),len:.8}));note('dhorn',50,t+.8,.24,{...o,len:.5});note('dhorn',51,t+.9,.2,{...o,len:.4});},
 // beds of a ride, laid one over another
 'd.air'(t,o){hit('dair',t,.55,o);},'d.water'(t,o){hit('dwater',t,.6,o);},'d.rumble'(t,o){hit('drumble',t,.6,o);},'d.rail'(t,o){hit('drail',t,.5,o);},
 // the great noises
 'c.roar'(t,o){hit('droar',t,.8,o);hit('dthunder',t+.05,.22,{...o,rate:1.3});},'c.step'(t,o){hit('dstomp',t,.85,o);},'c.wing'(t,o){hit('dwing',t,.6,o);},'c.crash'(t,o){hit('dburst',t,.8,{...o,rate:o.rate*.8});hit('dstomp',t,.35,o);},'c.whoosh'(t,o){hit('dgust',t,.75,o);},'c.thunder'(t,o){hit('dthunder',t,.9,o);},'c.firework'(t,o){hit('dfirework',t,.7,{...o,pan:rr(-.7,.7)});},'c.stampede'(t,o){hit('dstampede',t,.7,{...o,pan:-.3});hit('dstampede',t+.5,.6,{...o,pan:.3});}};};
export function createSound(ctx){const{audio}=ctx,P=(n,g=1,o={})=>audio.play('d.'+n,{gain:g,...o}),marks=createMarks(ctx);audio.extend?.(noises);let wait=0,ghostAt=0,hoof=0,roar=0,foot=0,side=1,bed=0,rail=0,sparkAt=-9,T=0,track=null,quiet=0,last={};
 const play=(w,s)=>{const n=TRACKS[w];if(n===track)return;track=n;audio.music(n,s);};
 // cues may come many at once: the same one not more than a few times a second
 ctx.dashCue=(name,{gain=1,at,pitch}={})=>{const wait={step:.16,wing:.22,roar:1.2,thunder:.7,stampede:1.2,firework:.1}[name]??.12;if(last[name]>T-wait&&last[name]<=T)return;last[name]=T;audio.play('c.'+name,{gain,...(at!=null?{at}:{}),...(pitch?{pitch}:{})});};
 const cue=ctx.dashCue,heart=R=>(R?.relics||[]).filter(Boolean).length/6;
 return{
  start(R){turnTo(!!R?.then,true);Object.assign(heat,{go:0,near:0,blaze:0,ride:0,back:0,heart:heart(R)});foot=bed=hoof=roar=0;ghostAt=R?.d||0;S.chain=0;sparkAt=-9;track=null;play(R?.sec.world||0,.3);P('ride',.8);},
  pause(v=true){if(v){audio.music(null,.35);track=null;}},
  stop(){audio.music(null,.6);audio.level?.(0);track=null;if(ctx.dashCue===cue)delete ctx.dashCue;},
  update(dt,R){T+=dt;const f=clamp((R.v-13)/13),k=R.sec.kind;if(R.over){heat.go=damp(heat.go,0,2,dt);heat.near=heat.blaze=heat.back=0;return;}if(roar>0&&(roar-=dt)<=0){cue('roar',{gain:.9});P('hunt',.8);}if(R.then!==undefined)turnTo(R.then);const back=R.ride>0;heat.back=back?1:0;play(R.sec.world,.5);
   heat.go=damp(heat.go,clamp(f*.85+(k==='run'||k==='gate'?0:.2)),1.2,dt);heat.near=damp(heat.near,R.chase>0?clamp(.45+R.chase/CALM*.6):R.hunt>0&&roar<=0?.8:0,3,dt);heat.blaze=damp(heat.blaze,R.blaze>0?1:0,R.blaze>0?12:3,dt);heat.heart=heart(R);heat.ride=k==='run'||k==='gate'?0:1;audio.level?.(clamp(.3+heat.go*.6+heat.near*.3));
   foot+=dt*(4.7+Math.max(0,R.v-13)*.11);if(foot>=1){foot%=1;side=-side;if(!back&&!R.air&&R.slide<=0&&(k==='run'||k==='gate'))P('step',.34+.14*f,{at:side*.22});}
   if(R.teach){wait-=dt;if(wait<=0){wait=.85;P('wait');}}else wait=0;
   if(back){hoof-=dt;if(hoof<=0){hoof=.36;P('gallop',.8,{at:side*.12});}}
   // what stands only in the other time goes through Ziki like a breath
   if(R.then!==undefined&&!back)for(const o of R.sec.obs)if(o.phase&&(o.phase===2)!==!!R.then&&o.kind!=='gap'&&!o.paw&&o.d>ghostAt&&o.d<=R.d+R.v*.1){const x=[0,1,2].reduce((a,l)=>o.lanes&bit(l)&&Math.abs(laneX(l)-R.x)<Math.abs(a)?laneX(l)-R.x:a,9);if(Math.abs(x)<3)P('ghost',x*x<2?1:.5,{at:clamp(x*.35,-.8,.8)});}ghostAt=R.d+R.v*.1;
   bed-=dt;if(bed<=0){bed=.72;const w=k==='flight'?.75:.06+.3*f+(R.blaze>0?.2:0);P('air',w,{pitch:k==='flight'?1.15:.85+.5*f});if(k==='chute')P('water',.7);if(k==='cart')P('rumble',.7);}
   if(k==='cart'&&!R.air){rail-=dt*R.v;if(rail<=0){rail+=5.2;P('rail',.6);}}
   const m=marks.check(R);if(m)P(m);},
  event(e,R){const k=e.k,x=e.o&&e.o.lanes?[0,1,2].reduce((a,l)=>e.o.lanes&bit(l)&&Math.abs(laneX(l)-R.x)<Math.abs(a)?laneX(l)-R.x:a,9):0;
   if(k==='spark'){S.chain=T-sparkAt<.9?S.chain+1:0;sparkAt=T;P(e.c?.phase===2?'star':'spark',.8);}
   else if(k==='hunt'&&e.again){/* its roar comes with the timer */}else if(k==='flip'){turnTo(e.then);if(e.auto!=='mount')P(e.then?'flipup':'flipdn');}else if(k==='reach'){S.reach=e.sec||1.2;P('reach',1,{at:(e.side||0)*.7});}
   else if(k==='mount'){heat.back=1;turnTo(1);P('mount');}else if(k==='unmount'){heat.back=0;P('unmount');roar=1.15;}
   else if(k==='shift')P('shift',.62,{at:e.dir*.5});else if(k==='edge')P('edge',.6,{at:e.dir*.6});else if(k==='turn')P('turn',.85,{at:e.dir*.4});
   else if(k==='near')P('near',1,{at:x===9?0:clamp(x*.4,-.9,.9)});else if(k==='mult'){S.mult=e.n;P('mult',.85);}
   else if(k==='enter'){if(e.kind!=='run'&&e.kind!=='gate')P('ride');}
   else if(k==='over'){P('over');audio.music(null,.5);track=null;}
   else if(R.ride>0&&['jump','land','slide','near'].includes(k)){if(k==='land')P('gallop',1);}else if(k==='smash'&&R.ride>0){if(!e.last){S.n=e.ride||1;P('hit',.85);}}else if(k==='finale')P(e.big?'finale':'smash');else if(k==='golden'||k==='lost')P(k,.85);else if(k==='star')P('goal',.8);
   else if(k==='jump')P('jump',.7);else if(k==='land')P('land',R.sec.kind==='flight'?.2:.7);else if(k==='slide')P('slide',.75);
   else if(['perfect','slip','full','blaze','smash','item','shield','hop','world','hunt','escape','relic','tail','grab','rage','calmrage','goal','heart','drop'].includes(k))P(k);else if(k==='bound')P('bound');else if(k==='stomp')P('stomp',.9);else if(k==='slam')P('slam');else if(k==='thud')P('thud');else if(k==='chain'){S.links=e.n;P('chain',.85);}else if(k==='learned')P('goal',.8);else if(k==='ring'){S.ring=e.n;P('ring',.7);}else if(k==='level')P('jump',e.up?.5:.35);else if(k==='rescue')P('hop',.8);}};}
