// The noises of the games for 4 to 7. Notes named n0..n7 are one fixed happy scale, so that a tune the child has heard can be sung back exactly.
export const SCALE=[60,62,64,67,69,72,74,76];
export const sfx=({note,hit})=>{const o2=(o,x)=>({...o,sh:undefined,...x}),E={
 // a small burp, a giggle, a boing: everything a five-year-old laughs at
 'p.burp'(t,o){for(let i=0;i<11;i++){note('hum',47-i*.7+(i%2)*2,t+i*.045,.62,o2(o,{len:.05,tail:.05}));hit('low',t+i*.045,.22,o2(o,{rate:1.5}));}hit('crush',t+.1,.18,o2(o,{rate:.6}));note('hum',58,t+.56,.3,o2(o,{len:.08}));},
 'p.giggle'(t,o){[[79,83,81,86,83],[84,81,84,79],[76,79,83,79,83,88],[88,86,83,81,79]][Math.random()*4|0].forEach((m,i)=>note('flute',m+(o.sh||0),t+i*.075,.24,o2(o,{len:.05,tail:.05})));},
 'p.boing'(t,o){[55,62,67,71].forEach((m,i)=>note('pluck',m+(o.sh||0),t+i*.035,.42,o2(o,{len:.09})));hit('swish',t,.2,o2(o,{}));},
 'p.pop'(t,o){hit('wood',t,.42,o2(o,{rate:1.9*(o.rate||1)}));note('kalimba',79+(o.sh||0),t+.01,.4,o2(o,{}));},
 'p.munch'(t,o){hit('smack',t,.55,o2(o,{}));hit('crush',t+.07,.3,o2(o,{rate:1.5}));hit('smack',t+.15,.34,o2(o,{rate:1.3}));},
 'p.yuck'(t,o){[60,57,53].forEach((m,i)=>note('hum',m,t+i*.1,.5,o2(o,{len:.09})));hit('smack',t+.05,.4,o2(o,{rate:.6}));},
 'p.sneeze'(t,o){note('hum',62,t,.3,o2(o,{len:.12}));note('hum',67,t+.18,.4,o2(o,{len:.14}));note('hum',72,t+.38,.5,o2(o,{len:.1}));hit('whoop',t+.55,.8,o2(o,{rate:.8}));hit('boom',t+.57,.7,o2(o,{}));hit('hush',t+.58,.6,o2(o,{}));},
 'p.splash'(t,o){hit('hush',t,.62,o2(o,{rate:1.2}));hit('drop',t+.02,.6,o2(o,{}));hit('drop',t+.12,.4,o2(o,{rate:1.4}));},
 'p.big'(t,o){hit('boom',t,.8,o2(o,{rate:.9}));hit('hush',t,.9,o2(o,{rate:.8}));for(let i=0;i<6;i++)hit('drop',t+.1+i*.06,.5,o2(o,{rate:.8+i*.12}));},
 'p.quack'(t,o){for(const k of[0,.13]){note('lead',70+(o.sh||0),t+k,.16,o2(o,{len:.06,tail:.04}));hit('flick',t+k,.2,o2(o,{rate:.7}));}},
 'p.bump'(t,o){hit('knock',t,.6,o2(o,{rate:.8}));hit('low',t,.5,o2(o,{}));note('hum',50,t+.02,.3,o2(o,{len:.08}));},
 'p.land'(t,o){hit('knock',t,.34,o2(o,{rate:1.1}));note('marimba',60+(o.sh||0),t,.55,o2(o,{}));},
 'p.perfect'(t,o){[0,4,7,12].forEach((k,i)=>note('kalimba',72+k+(o.sh||0),t+i*.045,.5,o2(o,{})));hit('shaker',t,.3,o2(o,{}));},
 'p.star'(t,o){[0,4,7,12,16].forEach((k,i)=>note('kalimba',72+k+(o.sh||0),t+i*.05,.46,o2(o,{})));note('flute',79+(o.sh||0),t+.1,.3,o2(o,{len:.3}));},
 'p.crack'(t,o){hit('knock',t,.6,o2(o,{rate:1.7}));hit('crush',t+.01,.5,o2(o,{rate:1.6}));},
 'p.hatch'(t,o){hit('boom',t,.4,o2(o,{rate:1.4}));hit('crush',t,.6,o2(o,{rate:1.3}));[0,4,7,12,7,12,16].forEach((k,i)=>note('marimba',67+k,t+.12+i*.09,.5,o2(o,{})));[0,7,12].forEach((k,i)=>note('flute',79+k,t+.3+i*.18,.28,o2(o,{len:.22})));},
 'p.fall'(t,o){for(let i=0;i<7;i++)note('pluck',84-i*3,t+i*.05,.3,o2(o,{len:.08}));},
 'p.paint'(t,o){hit('smack',t,.12,o2(o,{rate:1.8}));note('kalimba',76+(o.sh||0),t,.16,o2(o,{}));},
 'p.yawn'(t,o){[64,67,69,67,62,57].forEach((m,i)=>note('hum',m,t+i*.16,.4,o2(o,{len:.18})));}};
 // the choir: five voices, each with a colour of sound of its own, on the notes 0..7
 const WHO=['flute','hum','marimba','pluck','kalimba'];
 for(let w=0;w<5;w++)SCALE.forEach((m,i)=>E['p.v'+w+i]=(t,o)=>{const up=WHO[w]==='kalimba'?12:0;note(WHO[w],m+up,t,.62,o2(o,{len:.34}));note('hum',m,t,.34,o2(o,{len:.3}));note('kalimba',m+12,t,.18,o2(o,{}));});
 // the same five voices on every note a song may need
 const UP=[0,0,0,0,12];for(let w=0;w<5;w++)for(let m=55;m<77;m++)E['p.s'+w+'_'+m]=(t,o)=>{if(w===0)for(const k of[0,.045])hit('low',t+k,.26,o2(o,{rate:2}));if(w===1)hit('flick',t,.14,o2(o,{rate:.6}));if(w===2)hit('wood',t,.18,o2(o,{}));if(w===3)note('lead',m-12,t,.12,o2(o,{len:.22}));note(WHO[w],m+UP[w],t+.01,.62,o2(o,{len:.34}));note('hum',m,t+.01,.36,o2(o,{len:.3}));note('kalimba',m+12,t+.01,.18,o2(o,{}));};
  // the frog croaks before it sings, the third knocks, the fourth toots
 const own=(w,f)=>SCALE.forEach((m,i)=>{const b=E['p.v'+w+i];E['p.v'+w+i]=(t,o)=>{f(m,t,o);b(t+(w?0:.05),o);};});own(0,(m,t,o)=>{for(const k of[0,.045])hit('low',t+k,.3,o2(o,{rate:2}));note('hum',m-12,t,.4,o2(o,{len:.06}));});own(1,(m,t,o)=>{note('lead',m-2,t,.1,o2(o,{len:.04}));hit('flick',t,.16,o2(o,{rate:.6}));});own(2,(m,t,o)=>hit('wood',t,.2,o2(o,{})));own(3,(m,t,o)=>note('lead',m-12,t,.12,o2(o,{len:.22})));
 Object.assign(E,{'p.drum'(t,o){[0,.16,.32,.4,.48].forEach((k,i)=>{hit('boom',t+k,.4,o2(o,{rate:1.3+i*.12}));hit('knock',t+k,.4,o2(o,{}));});},'p.wind'(t,o){hit('swish',t,.4,o2(o,{}));[72,76,79,84,88].forEach((m,i)=>note('flute',m,t+i*.06,.2,o2(o,{len:.07})));},'p.disco'(t,o){[60,67,72,76,79,84,79,84].forEach((m,i)=>{note('pluck',m,t+i*.11,.36,o2(o,{len:.09}));if(i%2===0)hit('low',t+i*.11,.4,o2(o,{}));});},
 'p.flow'(t,o){hit('hush',t,.11,o2(o,{rate:.55}));if(Math.random()<.4)hit('drop',t+Math.random()*.6,.12,o2(o,{rate:.8+Math.random()*.7}));},'p.creak'(t,o){note('hum',43,t,.18,o2(o,{len:.12}));hit('wood',t,.1,o2(o,{rate:.6}));},'p.warn'(t,o){[64,60].forEach((m,i)=>note('hum',m,t+i*.14,.32,o2(o,{len:.12})));},'p.flutter'(t,o){for(let i=0;i<5;i++)hit('flick',t+i*.07,.2,o2(o,{rate:.6}));note('flute',84,t,.16,o2(o,{len:.4}));},
 'p.bed'(t,o){for(const m of[36,48,55,64])note('hum',m+(o.sh||0),t,.2,o2(o,{len:1.05}));hit('low',t,.35,o2(o,{}));hit('shaker',t+.3,.16,o2(o,{}));},'p.rain'(t,o){[72,76,79,84,88,91].forEach((m,i)=>note('kalimba',m,t+i*.035,.4,o2(o,{})));}});
 return E;};
