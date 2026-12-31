// The music of the temple run: drums first. One engine, six colours, one for every world, and every song in two times:
// NOW dark (skins, sawing strings, horns, minor), THEN the festival (choir, bright strings, bells, hand drums, major). Tune, tempo and place are the same.
// Only the time that is heard is played. `turnTo` changes it at once: what was already on its way fades, the same steps are played again in the other dress.
// It listens to how the run goes. `heat` is set by sound.js: go 0..1 speed, near 0..1 the guardian, blaze 0..1, ride 0 or 1,
// back 0..1 on the guardian's back, heart 0..1 the relics found, side 0 NOW, 1 THEN. Bar by bar the beat gets quicker too.
import './voices.js';
import {PIECES,near} from '../../audio/score.js';
export const heat={go:0,near:0,blaze:0,ride:0,bars:0,back:0,heart:0,side:0};
const chance=p=>Math.random()<p;
const Dm=[38,57,62,65],Bb=[34,58,62,65],Cj=[36,55,60,64],Fj=[41,57,60,65],Gm=[43,58,62,67],Am=[45,57,60,64],A7=[45,57,61,64],Eb=[39,58,63,67],Dj=[38,57,62,66],G=[43,59,62,67];
// a call and an answer of two bars each: [step, length, note]
const BRIGHT=new Map([[Dm,[38,57,62,66]],[Bb,[35,59,62,66]],[Cj,[36,55,60,64]],[Fj,[42,57,62,66]],[Gm,[43,59,62,67]],[Am,[45,57,61,64]],[A7,[45,57,61,64]],[Eb,[40,59,64,67]]]); // the same steps in the light
const T={
 jungle:{ch:[Dm,Dm,Cj,Gm,Dm,Fj,Gm,A7],who:'marimba',up:12,a:[[0,2,62],[3,2,65],[6,2,67],[8,2,69],[11,2,67],[14,2,65]],b:[[0,3,69],[4,2,72],[8,6,67]],
  extra(s,t,a,L){if([2,5,8,11,14].includes(s))a.hit('wood',t,.18+.1*L,{pan:-.45});if(s===7||s===15)a.hit('rattle',t,.13,{pan:.5});}},
 forge:{ch:[Dm,Dm,Eb,Dm,Dm,Bb,Gm,A7],who:'dhorn',up:-12,a:[[0,5,62],[6,2,63],[8,7,65]],b:[[0,5,67],[6,2,65],[8,7,62]],
  extra(s,t,a,L){if(s===4||s===12)a.hit('danvil',t,.24+.1*L,{pan:.35});if(s===10&&L>.4)a.hit('danvil',t,.14,{pan:-.4,rate:1.26});}},
 crystal:{ch:[Dm,Fj,Cj,Gm,Bb,Fj,Cj,A7],who:'dbell',up:12,a:[[0,2,69],[2,2,72],[4,2,74],[8,3,77],[12,3,76]],b:[[0,2,74],[2,2,72],[4,2,69],[8,6,67]],
  extra(s,t,a,L){if(s%4===3)a.note('dbell',a.chord[1+(s>>2)%3]+24,t,.12+.06*L,{pan:s%8<4?.6:-.6,len:.35,tail:.12});}},
 sky:{ch:[Bb,Cj,Dm,Dm,Bb,Cj,Fj,A7],who:'flute',up:12,a:[[0,3,65],[3,3,69],[6,2,72],[8,8,74]],b:[[0,3,76],[3,3,74],[6,2,72],[8,8,69]],
  extra(s,t,a,L){if([0,3,6,10].includes(s))a.note('pluck',a.chord[1+s%3]+12,t,.2+.08*L,{pan:.4});}},
 storm:{ch:[Dm,Bb,Gm,A7,Dm,Eb,Gm,A7],who:'dhorn',up:0,a:[[0,3,62],[3,3,65],[6,4,69],[12,3,68]],b:[[0,3,67],[3,3,65],[6,9,62]],
  extra(s,t,a,L){if([0,1,2,3].includes(s))a.hit('dtom',t,.14+.05*s,{pan:-.4+.25*s,rate:1.2-.1*s});if(s===8)a.hit('dcrash',t,.09,{pan:.4});}},
 city:{ch:[Dm,Cj,Bb,Cj,Dm,Gm,Bb,A7],who:'lead',up:0,a:[[0,2,74],[2,1,77],[3,3,79],[7,1,77],[8,3,74],[12,2,72]],b:[[0,2,69],[2,1,72],[3,3,74],[8,2,72],[10,5,69]],
  extra(s,t,a,L){if(s%4===2)for(let k=1;k<4;k++)a.note('stab',a.chord[k],t,.11+.05*L,{pan:.4*(k-2),len:.14,tail:.07});if(s===12)a.hit('clap',t,.3);}}};
export const TRACKS=['jungle','forge','crystal','sky','storm','city'].map(n=>'dash.'+n);
// who sings the tune THEN, how much higher, and who plays round it
const GLAD={jungle:['marimba',12,'dzith'],forge:['dbell',12,'dzith'],crystal:['dbell',12,'pluck'],sky:['flute',12,'dzith'],storm:['flute',12,'pluck'],city:['dzith',0,'pluck']};
// what is played right now: the bus of the time that is heard, and the last steps, to be played again in the other time
let live=null;const book=[];
const bind=(S,a)=>{const out=typeof S.out?.context?.createGain==='function'?S.out:null;S.bus=null;if(out?.context){S.bus=out.context.createGain();S.bus.gain.value=1;S.bus.voices=[];S.bus.connect(out);}const o=S.bus,put=x=>o?{...x,bus:o}:x||{};S.a={chord:a.chord,note:(n,m,t,v,x)=>a.note(n,m,t,v,put(x)),hit:(n,t,v,x)=>a.hit(n,t,v,put(x))};};
const tune=side=>{for(const{live,src}of book)live.forEach((c,i)=>{const q=side?BRIGHT.get(src[i]):src[i];for(let k=0;k<4;k++)c[k]=q[k];});};
export const CROSS=.12;
export function turnTo(side,fresh=false){side=side?1:0;if(fresh)live=null;if(heat.side===side)return false;heat.side=side;tune(side);const S=live;if(!S?.bus)return true;const C=S.out.context;const now=C.currentTime,old=S.bus;
 if(old){old.gain.cancelScheduledValues(now);old.gain.setValueAtTime(1,now);old.gain.linearRampToValueAtTime(0,now+CROSS);for(const v of old.voices)try{v.stop(now+CROSS+.02);}catch{}old.voices.length=0;setTimeout(()=>{try{old.disconnect();}catch{}},900);}
 bind(S,S.src);S.bus.gain.setValueAtTime(.0001,now);S.bus.gain.linearRampToValueAtTime(1,now+.03);
 // the hand on the strings: a chord at once, held to the end of the bar
 const s0=S.past.find(q=>q.t+q.B>now)||S.past[S.past.length-1];if(!s0)return true;S.a.chord=s0.c;greet(side,s0.c,now+.004,S.a,Math.max(.25,(16-s0.s)*s0.B));
 for(const q of S.past)if(q.t>now-.02){S.a.chord=q.c;S.w.parts[side](q.b,q.s,q.t,S.a,q.B);}return true;}
function greet(side,c,t,a,len){if(side){[c[1],c[2],c[3],c[1]+12,c[2]+12].forEach((m,i)=>a.note('dzith',m+12,t+i*.018,.3-.02*i,{pan:-.5+i*.25}));for(let k=1;k<4;k++)a.note('dchoir',c[k]+(k<2?12:0),t,.2,{pan:.4*(k-2),len,tail:.3});a.hit('djing',t,.3,{pan:.3});a.hit('ddum',t,.34);}
 else{a.note('dstr',c[0]<38?c[0]+12:c[0],t,.42,{pan:-.12});for(const k of[1,3])a.note('dhorn',c[k]-12<48?c[k]:c[k]-12,t,.24,{pan:.25*(k-2),len:Math.min(len,.4),tail:.16});a.hit('dtom',t,.36,{rate:.8});}}
const sung=(w,i)=>i%4<2?(i%2?w.b:w.a):(i%2?w.b:w.a);
// NOW
const dark=w=>(b,s,t,a,B)=>{const c=a.chord,i=b&7,go=heat.go,nr=heat.near,bz=heat.blaze,L=Math.min(1,.25+go*.6+nr*.25+bz*.3),fill=i%4===3&&s>=12,first=b<2;
 if(nr>.3&&(s===3||s===8||s===13))a.hit('dtaiko',t,.22+.22*nr,{pan:.12,rate:1.16,len:.25,tail:.1});
 if(!first&&(s===4||s===12))a.hit(go>.22||bz>.3?'dsnare':'tak',t,.36+.1*L,{pan:.08});
 // hands: sixteen to the bar, louder with speed
 if(s%2===0)a.hit('dhat',t,(s%4===2?.30:.17)*(.55+.55*L),{pan:.38});else if(go>.3||bz>.2)a.hit('dhat',t,.09+.09*L,{pan:.38});
 if(!first&&[3,7,10,14].includes(s)&&chance(.35+.6*go))a.hit('dtom',t,.22+.1*go,{pan:s<8?-.35:.35,rate:s===14?.84:s===7?1.12:1});
 if(go>.5&&(s===2||s===9))a.hit('dstick',t,.14,{pan:-.5});
 if(fill){a.hit('dtom',t,.30+.05*(s-12),{pan:(s-13.5)*.35,rate:1.32-.13*(s-12)});if(go>.55)a.hit('dsnare',t,.1+.05*(s-12),{pan:.1});}
 // low strings: the engine. With the guardian near they saw every step, a half tone rubs against them
 const root=c[0]<38?c[0]+12:c[0],saw=nr>.25||bz>.4?1:go>.2?[1,0,1,1,0,1,1,0,1,1,0,1,1,0,1,1][s]:[1,0,0,1,0,0,1,0,1,0,0,1,0,0,1,0][s];if(!first&&saw)a.note('dstr',root+(s===6||s===14?12:s===11?7:nr>.5&&s%8===7?1:0),t,(s%8===0?.40:.26)*(.75+.35*L),{pan:-.12,len:B*1.1,tail:.05});
 // the world's own colour and its tune: every other four bars, all the time once it is fast
 if(!first)w.extra(s,t,a,L);
 const sing=b>=4&&(go>.45||bz>.3||(b>>2)%2===1);if(sing)for(const[q,l,m]of sung(w,i))if(q===s){const n=near(c,m)+w.up,v=w.who==='dhorn'?.30:w.who==='flute'?.36:.34;a.note(w.who,n,t,v*(.8+.3*L),{len:l*B*1.04,pan:.12,tail:w.who==='lead'?.08:.16});if(go>.7&&w.who!=='dhorn')a.note('dhorn',near(c,m)-12,t,.13,{len:l*B*1.1,pan:-.3});}
 // the blaze: horns in great steps, and glitter on top
 if(bz>.25){if(s===0||s===8&&i%2)for(const k of s?[1,3]:[1,2,3])a.note('dhorn',c[k],t,.2*bz,{pan:.45*(k-2),len:B*(s?5:6),tail:.1});if(s%2===0)a.note('dbell',c[1+(s>>1)%3]+(s%8<4?12:24),t,.14*bz,{pan:s%4?.5:-.5,len:.22,tail:.1});}};
// THEN. On the guardian's back the horns take the tune, the choir answers above, and the ground gallops
const HAND=[1,0,2,0,3,0,2,3,1,0,2,0,2,0,3,3]; // 1 the deep stroke, 2 the bright one, 3 a light finger
const glad=(w,[who,up,play])=>(b,s,t,a,B)=>{const c=a.chord,i=b&7,go=heat.go,bk=heat.back,bz=heat.blaze,on=bk>.3,L=Math.min(1,.4+go*.5+bz*.2+bk*.3),h=HAND[s],fill=i%4===3&&s>=12;
 if(h===1)a.hit('ddum',t,.5,{pan:-.15});else if(h===2)a.hit('dtek',t,.24+.08*L,{pan:.22});else if(h===3&&(go>.15||on))a.hit('dtek',t,.13+.05*L,{pan:-.28,rate:1.18});if(fill)a.hit(s%2?'dtek':'ddum',t,.2+.06*(s-12),{pan:(s-13.5)*.35,rate:1.25});
 if(s===4||s===12)a.hit('clap',t,.28+.08*L,{pan:.05});if(s%4===2||s%4===0&&go>.4)a.hit('djing',t,s%4===2?.26:.13,{pan:.42});
 // the choir holds the chord, high and wide; the strings run through it
 if(s===0)for(let k=1;k<4;k++)a.note('dchoir',c[k]+(k===1||on&&k===2?12:0),t,.17+.05*bk,{pan:.5*(k-2),len:B*15,tail:.34});
 if(s%2===0||go>.55&&s%4===3)a.note(play,c[1+[0,1,2,1,0,2,1,2][s>>1]]+(s%8<4?12:s%4===2?24:12),t,(s%4===0?.24:.17)*(.75+.3*L),{pan:s%4?.45:-.45,len:.26,tail:.12});
 // the tune is always sung here: turning the world is what makes it bloom
 for(const[q,l,m]of sung(w,i))if(q===s){const n=near(c,m);a.note(who,n+up,t,(who==='flute'?.38:.36)*(.85+.25*L),{len:l*B*1.1,pan:.08,tail:.2});if(i%4>1&&who!=='dbell'&&!on)a.note('dbell',n+(n<69?24:12),t,.13,{len:.3,tail:.12,pan:.4});
  if(on){a.note('dhorn',n,t,.3*bk,{len:l*B*1.08,pan:-.2,tail:.14});a.note('dhorn',n-12<48?n:n-12,t,.2*bk,{len:l*B*1.08,pan:.25,tail:.14});a.note('dchoir',n+(n<66?12:0),t,.18*bk,{len:l*B*1.1,pan:0,tail:.25});}}
 if(on){if(s%4!==1)a.hit(s%4?'dtom':'dtaiko',t,(s%4?.2:.34)*bk,{pan:s%8<4?-.2:.2,rate:s%4===3?1.12:1});if(s===0&&i%2===0)a.hit('dcrash',t,.2*bk,{pan:.3});}
 else if(bz>.25&&(s===0||s===8&&i%2))for(const k of s?[1,3]:[1,2,3])a.note('dhorn',c[k],t,.18*bz,{pan:.45*(k-2),len:B*(s?5:6),tail:.1});};
function engine(w){return function(b,s,t,a){const B0=a.beat,go=heat.go,bz=heat.blaze,i=b&7;
 // quicker with speed: 138 beats a minute at the start, 174 flat out
 if(s===0){a.beat=60/(4*(138+30*go+6*bz));heat.bars=b;}const B=s?B0:a.beat;
 if(!live||live.src!==a){live={src:a,out:a.out,w,past:[]};bind(live,a);}
 // what both times share: big skins that never stop, the low string, and a heart that is heard better with every relic
 if(s===0||s===6||s===10&&go>.12)a.hit('dtaiko',t,(s===0?.62:.42)*(heat.side?.8:1),{pan:-.06,rate:s===0?1:1.09,len:.42,tail:.12});
 if(heat.heart>0&&(s===8||s===11))a.hit('dheart',t,(s===8?.26:.19)+.3*heat.heart*(s===8?1:.75),{rate:s===8?1:1.14});
 if(i===0&&s===0&&b>0)a.hit('dcrash',t,.16+.08*bz,{pan:.25});if(i===7&&s===4&&(go>.3||bz>.3))a.hit('driser',t,.15+.1*bz,{rate:Math.min(1.6,1.5/(12*B))});
 const S=live,c=a.chord,low=c[0]<41?c[0]:c[0]-(c[0]>47?12:0);if(s===0||s===6||s===10)S.a.note('bass',low,t,s===0?.42:.3,{len:B*2.6});
 S.a.chord=c;w.parts[heat.side](b,s,t,S.a,B);S.past.push({b,s,t,c,B});if(S.past.length>14)S.past.shift();const V=S.bus?.voices;if(V?.length>90)V.splice(0,V.length-60);};}
for(const[k,w]of Object.entries(T)){const G=GLAD[k];w.parts=[dark(w),glad(w,G)];const chords=w.ch.map(c=>[...c]);book.push({live:chords,src:w.ch});
 PIECES['dash.'+k]={vol:1,scale:[62,65,67,69,72],bpm:552,steps:16,chords,uses:[...new Set(['dstr','bass','dhorn','dbell','dchoir','dzith',w.who,G[0],G[2],...(k==='sky'?['pluck']:k==='city'?['stab']:[])])],lo:{dstr:36,dhorn:48,dbell:69,marimba:69,flute:69,bass:33,dchoir:60,dzith:60,pluck:66},hi:{dstr:63,dhorn:81,dbell:93,flute:93,dchoir:81,dzith:93,pluck:90},
 perc:['dtaiko','dtom','dsnare','dhat','dstick','dcrash','driser','tak','ddum','dtek','djing','dheart','clap',...({jungle:['wood','rattle'],forge:['danvil']}[k]||[])],step:engine(w)};}
