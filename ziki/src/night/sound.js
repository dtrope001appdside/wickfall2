// The noises of the quiet room. Everything is soft at the start, low, and in the chord that is sounding; nothing clicks, rings or surprises.
export const noises=({note,hit,tone,want})=>{['wind:0','wind:1','hush:0','drop:0','swell:0'].forEach(want);return{
 // a small bubble; a big one that lets go; and the same one at the top
 'n.bub'(t,o){hit('drop',t,.16,{...o,lp:1500,rate:o.rate*(.5+Math.random()*.35)});},
 'n.up'(t,o){[0,1,2].forEach(k=>note('hum',tone(k,57),t+k*.34,.17,{...o,len:.9,tail:.8,lp:1400}));hit('drop',t,.2,{...o,lp:1200,rate:o.rate*.42});},
 'n.top'(t,o){note('kalimba',tone(2,69),t,.17,{...o,lp:2200});note('kalimba',tone(4,69),t+.22,.12,{...o,lp:2200});note('pad',tone(0,54),t,.12,{...o,len:2.5});},
 // one thread of light under a finger: a harp made of air
 'n.thread'(t,o){note('kalimba',tone(o.i??0,60),t,.2,{...o,sh:undefined,lp:1900});note('hum',tone(o.i??0,60),t+.02,.05,{...o,sh:undefined,len:.8,tail:.9,lp:1300});},
 'n.sky'(t,o){note('pad',tone(Math.random()*4|0,57),t,.12,{...o,len:3});if(Math.random()<.5)note('flute',tone(1+(Math.random()*3|0),69),t+.2,.07,{...o,len:1.6,tail:.9,lp:1500});},
 'n.pick'(t,o){[0,2,4].forEach((k,i)=>note('kalimba',tone(k,64),t+i*.16,.24,{...o,lp:2200}));note('pad',tone(0,54),t,.14,{...o,len:3});},
 // the sea, slowly, and the air of a breath
 'n.in'(t,o){hit('wind',t,.30,{...o,lp:900,rate:o.rate*.8,len:(o.s||4)*.8,tail:.7});note('pad',tone(1,57),t,.13,{...o,len:(o.s||4)*.75});note('hum',tone(2,57),t+.1,.10,{...o,len:(o.s||4)*.75,tail:.7,lp:1200});},
 'n.out'(t,o){hit('wind',t,.34,{...o,lp:520,rate:o.rate*.5,len:(o.s||6)*.8,tail:.9});note('pad',tone(0,54),t,.14,{...o,len:(o.s||6)*.68});note('hum',tone(0,57),t+.1,.10,{...o,len:(o.s||6)*.74,tail:.9,lp:1000});},
 'n.wave'(t,o){hit('wind',t,.30,{...o,lp:420,rate:o.rate*.42,pan:Math.random()*.8-.4});},
 'n.lamp'(t,o){note('kalimba',tone(o.i??0,57),t,.22,{...o,sh:undefined,lp:1600});note('pad',tone(o.i??0,54),t,.08,{...o,sh:undefined,len:2});}
};};
