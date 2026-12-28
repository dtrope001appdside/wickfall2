// Ruinrunners: all static game data. Everything here is original to this game.
export const DRIVERS = [
  // weight: 0 light .. 1 heavy. c = [primary, secondary, accent glow]
  { id:'vesper', name:'Vesper Kade',   tag:'Storm courier',      weight:.45, c:['#e8402a','#1d1b26','#ffb03a'], body:'human' },
  { id:'brugg',  name:'Brugg',         tag:'Walking landslide',  weight:1,   c:['#5b5148','#2b2623','#ff6a1f'], body:'golem' },
  { id:'pip',    name:'Pip Solder',    tag:'Pocket mechanic',    weight:.1,  c:['#ffc928','#2f6fb0','#8ff0ff'], body:'tiny' },
  { id:'moth9',  name:'Moth-9',        tag:'Decommissioned scout',weight:.4, c:['#dfe6ea','#39424e','#4dffc3'], body:'robot' },
  { id:'ondine', name:'Ondine Reef',   tag:'Deepwater diver',    weight:.3,  c:['#ff8fb0','#0f7f8c','#7dfcff'], body:'axolotl' },
  { id:'grizzle',name:'Old Grizzle',   tag:'One-eyed trapper',   weight:.85, c:['#7a5a3c','#f1e6d2','#ffd06b'], body:'badger' },
  { id:'sable',  name:'Sable Thorn',   tag:'Masked duelist',     weight:.35, c:['#3b1f4f','#c3142d','#ff4a7d'], body:'fox' },
  { id:'cinder', name:'Count Cinder',  tag:'Lantern-headed showman',weight:.6,c:['#20242e','#8d1f1f','#ff9a2e'], body:'lantern' },
  { id:'juno',   name:'Juno Vantage',  tag:'Stunt aviator',      weight:.5,  c:['#1f63d6','#f3f3f0','#ffe14d'], body:'human' },
  { id:'tusk',   name:'Marshal Tusk',  tag:'Boar of the law',    weight:.95, c:['#34513a','#c9a35a','#e9ff70'], body:'boar' },
  { id:'nib',    name:'Nib',           tag:'Cave thing, unlicensed',weight:.05,c:['#7be04b','#3a2a5c','#e6ff5c'], body:'imp' },
  { id:'oracle', name:'The Oracle',    tag:'Already saw the finish',weight:.55,c:['#efe3c4','#2a3f8f','#9d7bff'], body:'mask' },
];
// stats are 0..1: speed, accel, handling, weight, nerve(mini-turbo strength)
export const VEHICLES = [
  { id:'mauler',  name:'Mauler',    kind:'kart',  st:{speed:.62,accel:.5,handling:.5,weight:.6,nerve:.5} },
  { id:'needle',  name:'Needle',    kind:'formula',st:{speed:.85,accel:.25,handling:.42,weight:.5,nerve:.4} },
  { id:'hornet',  name:'Hornet',    kind:'bike',  st:{speed:.5,accel:.75,handling:.82,weight:.2,nerve:.75} },
  { id:'bulwark', name:'Bulwark',   kind:'truck', st:{speed:.78,accel:.2,handling:.3,weight:1,nerve:.35} },
  { id:'scarab',  name:'Scarab',    kind:'buggy', st:{speed:.45,accel:.85,handling:.7,weight:.3,nerve:.7} },
  { id:'phantom', name:'Phantom',   kind:'hover', st:{speed:.7,accel:.5,handling:.62,weight:.35,nerve:.6} },
];
export const WHEELS = [
  { id:'slick',  name:'Slicks',   st:{speed:.06,accel:-.05,handling:-.03,nerve:0} },
  { id:'claw',   name:'Claws',    st:{speed:-.04,accel:.04,handling:.05,nerve:.02} },
  { id:'halo',   name:'Halos',    st:{speed:0,accel:0,handling:.02,nerve:.07} },
  { id:'drum',   name:'Drums',    st:{speed:.02,accel:.07,handling:-.05,nerve:-.02} },
];
export const GLIDERS = [
  { id:'kite', name:'War kite' }, { id:'ray', name:'Manta' }, { id:'wings', name:'Ribwing' },
];
// w = relative chance at [front, middle, back] of the pack
export const ITEMS = {
  surge:   { name:'Surge Cell',   desc:'One hard burst of speed.',                     color:'#ff9a1f', w:[8,16,8] },
  surge3:  { name:'Triple Surge', desc:'Three bursts. Spend them badly or well.',      color:'#ff5a1f', w:[0,10,20], n:3 },
  shard:   { name:'Shard',        desc:'Fires straight. Bounces off walls.',           color:'#5dff9b', w:[20,12,2] },
  shard3:  { name:'Shard Ring',   desc:'Three shards orbit you until thrown.',         color:'#5dff9b', w:[2,10,4], n:3 },
  stalker: { name:'Stalker',      desc:'Hunts the racer ahead of you.',                color:'#ff3355', w:[4,18,6] },
  mine:    { name:'Rift Mine',    desc:'Drop it behind you. It waits.',                color:'#b06bff', w:[26,5,0] },
  thumper: { name:'Thumper',      desc:'Lobbed charge with a wide blast.',             color:'#ffd23e', w:[3,12,6] },
  nova:    { name:'Shock Ring',   desc:'Clears everything around you.',                color:'#48e0ff', w:[12,5,1] },
  aegis:   { name:'Phase Core',   desc:'Untouchable, faster, and dangerous to touch.', color:'#fff27a', w:[0,3,20] },
  comet:   { name:'Comet Ride',   desc:'Become a comet. The road clears itself.',      color:'#ff7ad9', w:[0,0,18] },
  null:    { name:'Nullwave',     desc:'Cuts the engine of everyone ahead.',           color:'#6f8cff', w:[0,1,9] },
  kingfall:{ name:'Kingfall',     desc:'Calls a meteor down on first place.',          color:'#ff2b1f', w:[0,2,8] },
  ash:     { name:'Ashcloud',     desc:'Blinds the racers ahead.',                     color:'#9a9a9a', w:[2,7,3] },
  magpie:  { name:'Magpie',       desc:'Steals an item from someone ahead.',           color:'#9df5e6', w:[3,7,2] },
};
export const CLASSES = [
  { id:'spark',  name:'Spark',   sub:'Learn the roads',      v:.80, ai:.80 },
  { id:'blaze',  name:'Blaze',   sub:'Racing pace',          v:.92, ai:.915 },
  { id:'inferno',name:'Inferno', sub:'Fast and vicious',     v:1.04,ai:.97 },
  { id:'ruin',   name:'Ruin',    sub:'No sane person',       v:1.24,ai:.975 },
];
export const POINTS = [15,12,10,9,8,7,6,5,4,3,2,1];

const P=(x,y,z,o={})=>({p:[x,y,z],...o});
export const TRACKS = [
 { id:'caldera', name:'Caldera Run', sub:'The mountain is awake', laps:3, theme:'volcano',
   palette:{ road:'#3b3336', edge:'#ff5a1c', wall:'#2a2326', glow:'#ff6a20' },
   pts:[ P(0,20,0,{id:'start',hw:11}),P(0,20,110,{id:'a'}),P(20,22,200),P(90,28,262,{id:'b'}),P(180,36,262,{id:'c'}),P(250,40,205),P(262,44,120,{id:'d'}),
     P(262,40,20,{id:'e'}),P(262,26,-90,{id:'f'}),P(238,20,-180,{id:'g'}),P(170,17,-225),P(95,18,-195,{id:'h'}),P(62,22,-120,{id:'i'}),P(110,24,-55),P(150,23,5,{id:'j'}),P(130,20,80),P(72,16,100,{id:'k',hw:10}),P(48,12,40),P(40,9,-50,{id:'l'}),P(20,9,-150),P(-40,11,-210,{id:'m'}),P(-110,14,-190),P(-138,17,-125,{id:'n'}),P(-105,18,-78),P(-52,19,-74),P(-12,20,-45,{hw:11,skip:1}) ],
   gaps:[['d',45,85]], ramps:[{at:['d',22],lat:0,w:24,len:23,h:5.5,glide:1},{at:['l',30],lat:-4,w:7,len:10,h:2.2},{at:['b',30],lat:5,w:6,len:9,h:2}],
   pads:[['a',-30,0],['d',2,-5],['d',2,5],['h',20,3],['l',-10,-5],['n',40,0]],
   items:[['a',30],['c',30],['f',70],['j',-10],['m',10]],
   coins:[['a',60,-4,6],['c',0,4,6],['g',20,0,6],['j',20,-3,5],['l',45,3,6],['n',5,2,5]],
   rails:[{at:['f',10],len:80,lat:-7.5},{at:['m',30],len:60,lat:7}],
   open:[[['d',20],['f',20],0],[['i',-10],['j',10],0],[['l',-10],['m',-20],1]],
   islands:[{at:['g',40],len:26,lat:0,w:4}],
   collapse:[[['a',10],45,1,3.4],[['c',10],50,1,5.5],[['n',30],45,-1,3.4],[['i',45],45,-1,3.6],[['l',10],60,1,5]],
   hazards:[{type:'burst',at:['a',80],lat:-4,r:3.4,period:5},{type:'burst',at:['c',45],lat:3,r:3.4,period:6},{type:'burst',at:['j',30],lat:0,r:3.2,period:5.5},{type:'burst',at:['m',60],lat:-3,r:3.4,period:4.6},{type:'sweep',at:['g',-10],r:2.6,period:7}] },
 { id:'monsoon', name:'Neon Monsoon', sub:'Forty storeys up in a lightning storm', laps:3, theme:'city',
   palette:{ road:'#16181f', edge:'#19e3ff', wall:'#1b2030', glow:'#ff2fa8' },
   pts:[ P(0,60,0,{id:'start',hw:11}),P(0,60,100,{id:'a'}),P(0,60,170,{id:'lp',loop:{r:22,shift:26}}),P(0,60,250,{id:'b'}),P(-40,62,340),P(-130,66,370,{id:'c'}),P(-215,72,325),P(-240,78,235,{id:'d'}),
     P(-205,80,160),P(-130,80,130,{id:'e'}),P(-95,78,65),P(-135,72,5,{id:'f'}),P(-215,64,-20),P(-262,56,-90,{id:'g'}),P(-235,48,-175),P(-150,44,-205,{id:'h'}),P(-60,44,-205,{id:'i',roll:0}),P(30,46,-205,{id:'j',roll:360}),P(110,50,-190,{id:'k',roll:360}),P(150,55,-120,{roll:360}),P(110,59,-62,{id:'l',roll:360}),P(35,60,-75,{id:'m',hw:11,roll:360,skip:1}) ],
   gaps:[['g',20,55]], ramps:[{at:['g',0],lat:0,w:24,len:20,h:4.5,glide:1},{at:['c',20],lat:-5,w:6,len:9,h:2.2},{at:['h',50],lat:5,w:6,len:9,h:2}],
   pads:[['a',20,0],['a',50,0],['b',10,-5],['b',10,5],['d',30,3],['f',70,0],['i',-10,0],['l',10,-4]],
   items:[['a',-20],['b',50],['e',10],['h',10],['k',10]],
   coins:[['a',5,-5,6],['b',30,5,6],['d',0,-3,6],['f',20,4,6],['h',30,-4,6],['k',30,2,6]],
   rails:[{at:['c',45],len:80,lat:7.5},{at:['f',10],len:60,lat:-7}],
   open:[[['f',60],['h',0],0],[['c',10],['d',0],1]],
   islands:[{at:['d',55],len:24,lat:0,w:3.5}],
   collapse:[[['b',30],60,-1,5.5],[['f',10],45,-1,3.4],[['j',95],45,1,3.2],[['e',10],55,1,5],[['h',30],70,-1,5]],
   hazards:[{type:'burst',at:['a',-45],lat:4,r:3.6,period:6},{type:'burst',at:['c',-20],lat:-3,r:3.6,period:5},{type:'burst',at:['e',50],lat:2,r:3.6,period:5.5},{type:'burst',at:['h',60],lat:-4,r:3.6,period:4.8},{type:'sweep',at:['f',0],r:2.8,period:6}] },
 { id:'glacier', name:"Glacier's Teeth", sub:'Thin ice, long drop', laps:3, theme:'ice',
   palette:{ road:'#9fb9c9', edge:'#2b7bff', wall:'#cfe6f2', glow:'#58f0ff' },
   pts:[ P(0,40,0,{id:'start',hw:12}),P(5,40,110,{id:'a'}),P(45,46,195),P(130,56,225,{id:'b'}),P(205,64,180),P(225,70,95,{id:'c'}),P(290,76,40),P(375,82,65,{id:'d'}),P(410,86,150),P(370,90,230,{id:'e'}),P(285,92,300),P(190,90,340,{id:'f'}),
     P(80,78,345,{id:'g'}),P(-40,58,330,{id:'h'}),P(-140,48,300),P(-190,44,220,{id:'i'}),P(-155,41,140),P(-185,38,60,{id:'j'}),P(-250,35,5),P(-245,32,-85,{id:'k'}),P(-165,32,-125,{id:'l'}),P(-85,35,-100),P(-35,39,-85,{hw:12,skip:1}) ],
   gaps:[['g',10,100]], ramps:[{at:['g',-14],lat:0,w:26,len:24,h:5.5,glide:1},{at:['a',40],lat:5,w:6,len:9,h:2.2},{at:['j',-20],lat:-4,w:7,len:10,h:2.4}],
   pads:[['a',-40,0],['c',10,0],['f',20,-5],['f',20,5],['i',10,3],['k',20,-3]],
   items:[['a',10],['c',-20],['e',0],['h',50],['k',0]],
   coins:[['a',25,-5,6],['b',30,3,6],['d',10,-3,6],['f',30,0,6],['i',30,2,6],['l',0,-3,6]],
   rails:[{at:['b',10],len:70,lat:-8},{at:['h',60],len:70,lat:8}],
   open:[[['b',20],['d',20],1],[['f',40],['h',10],0],[['j',0],['k',-20],-1]],
   islands:[{at:['e',40],len:28,lat:1,w:4}],
   collapse:[[['a',30],55,1,6],[['f',10],50,1,3.6],[['l',5],40,-1,3.4],[['d',-20],60,-1,5.5],[['j',10],60,1,5]],
   hazards:[{type:'sweep',at:['b',0],r:3.2,period:6},{type:'sweep',at:['d',60],r:3.2,period:5.5},{type:'burst',at:['i',40],lat:-2,r:3.6,period:5},{type:'sweep',at:['k',50],r:3,period:7},{type:'burst',at:['e',-20],lat:3,r:3.4,period:6}] },
 { id:'crown', name:'Sunken Crown', sub:'The tide wants its temple back', laps:3, theme:'ruins',
   palette:{ road:'#b39a6d', edge:'#13a8a0', wall:'#cdbb8f', glow:'#ffd75a' },
   pts:[ P(0,14,0,{id:'start',hw:12}),P(0,14,110,{id:'a'}),P(-25,13,195),P(-100,10,240,{id:'b'}),P(-180,8,205),P(-190,8,120,{id:'c'}),P(-130,10,65),P(-120,14,-15,{id:'d'}),P(-185,20,-70),P(-275,27,-55,{id:'e'}),P(-345,34,5),P(-350,40,95,{id:'f'}),
     P(-340,44,200,{id:'g'}),P(-310,34,310,{id:'h'}),P(-230,24,375),P(-125,20,375,{id:'i'}),P(-45,18,330),P(50,17,300,{id:'j'}),P(125,18,240),P(110,20,160,{id:'k'}),P(140,21,85),P(185,20,0,{id:'l'}),P(150,18,-80),P(70,16,-115,{id:'m'}),P(12,14,-85,{hw:12,skip:1}) ],
   gaps:[['g',12,85]], ramps:[{at:['g',-10],lat:0,w:26,len:22,h:5,glide:1},{at:['b',30],lat:-5,w:7,len:10,h:2.2},{at:['i',20],lat:5,w:7,len:10,h:2.2}],
   pads:[['a',-40,0],['c',20,4],['f',20,-5],['f',20,5],['i',-30,0],['l',10,-3],['m',0,3]],
   items:[['a',20],['d',0],['f',50],['i',0],['k',20]],
   coins:[['a',45,4,6],['c',0,-3,6],['e',10,3,6],['h',40,0,6],['j',10,-4,6],['l',20,3,6]],
   rails:[{at:['e',20],len:80,lat:8},{at:['j',0],len:60,lat:-8}],
   open:[[['f',60],['h',10],0],[['b',10],['c',10],1],[['j',20],['k',20],-1]],
   islands:[{at:['j',40],len:26,lat:0,w:4}],
   collapse:[[['b',20],60,1,6],[['e',5],50,-1,3.6],[['i',20],50,1,3.6],[['f',0],55,-1,5.5],[['k',0],60,1,5.5]],
   hazards:[{type:'burst',at:['a',70],lat:-4,r:3.8,period:5.5},{type:'sweep',at:['c',0],r:3.2,period:6},{type:'burst',at:['h',60],lat:3,r:3.8,period:5},{type:'sweep',at:['k',0],r:3,period:6.5},{type:'burst',at:['l',20],lat:-2,r:3.6,period:5}] },
];
// Battle arena: one very wide ring road around a pit. lat<0 is the inner edge or outer edge depending on winding.
export const ARENA = { id:'crucible', name:'The Crucible', sub:'One ring. No exits.', laps:99, theme:'volcano', arena:1,
   palette:{ road:'#3a3438', edge:'#ff9a2e', wall:'#2a2326', glow:'#ff3b1f' },
   pts:Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2;return P(Math.sin(a)*78,20,Math.cos(a)*78,{id:'r'+i,hw:30,roll:0});}),
   gaps:[],ramps:[2,6,10].map(i=>({at:['r'+i,0],lat:i%4?8:-8,w:10,len:10,h:2.6})),pads:[['r1',0,14],['r5',0,-10],['r9',0,10]],
   items:[['r0',5],['r3',0],['r6',20],['r9',20]],coins:[['r2',20,0,6],['r7',20,-10,6]],rails:[],open:[1,4,7,10].map(i=>[['r'+i,-14],['r'+i,10],-1]),
   islands:[1,4,7,10].map(i=>({at:['r'+i,18],len:9,lat:i%2?-6:10,w:5})),collapse:[],
   hazards:[{type:'burst',at:['r3',20],lat:-10,r:4.5,period:5},{type:'burst',at:['r8',10],lat:12,r:4.5,period:6}] };
export const CUPS = [
  { id:'ember',  name:'Ember Cup',   sub:'Four roads, four disasters', tracks:[0,3,2,1], mirror:false },
  { id:'eclipse',name:'Eclipse Cup', sub:'Every road turned against you (mirrored)', tracks:[2,0,1,3], mirror:true },
];
export const MODES = [
  { id:'gp',      name:'Grand Prix',   sub:'Four races, points, one champion' },
  { id:'quick',   name:'Quick Race',   sub:'Any track, your rules' },
  { id:'maw',     name:'The Maw',      sub:'Knockout. The storm eats last place' },
  { id:'battle',  name:'Battle',       sub:'Three cores each. Break theirs' },
  { id:'trial',   name:'Time Trial',   sub:'You against your ghost' },
  { id:'roam',    name:'Free Drive',   sub:'No rivals, no clock' },
];
