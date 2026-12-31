// The light of the six running worlds. Same fields as gfx/moods.js, which reads them from here. One entry per world: change only your own.
const base=(o)=>({top:'#1d7f8f',mid:'#7cc7a4',hor:'#ffd98a',sun:'#ffe2a0',sunK:2,sunD:[-.13,.2,-1],disc:.05,cloud:.6,star:0,key:'#ffe4c0',keyK:2,rim:'#ffd382',rimK:1.6,skyL:'#8fc4e0',skyK:.55,gnd:'#5a6a5e',gndK:.34,
 fog:'#8fd0ba',fogS:'#fff0b4',fogL:'#d9f0c0',fp:[45,.0065,-6,.12],exp:1.05,sat:1.08,con:1.1,lift:'#0a1c30',gain:'#fffaf0',vig:.32,bloom:.6,shaft:.9,wind:1.4,...o});
export const DASH_MOODS={
 'd.jungle':base({top:'#0a5cb4',mid:'#3fb2de',hor:'#ffeccc',sun:'#fff0cc',sunK:1.4,fog:'#8fd0da',fogS:'#fff0cc',fogL:'#c8ecdc',fp:[45,.0054,-50,.05],key:'#fff4e6',keyK:2.15,rim:'#fff0cc',skyL:'#a4d0f0',skyK:.88,gnd:'#7a9484',gndK:.62,sat:1,con:1,vig:.24,exp:1.08}),
 'd.forge':base({top:'#0a1240',mid:'#3a3488',hor:'#e8768a',sun:'#ffc880',sunK:1.1,cloud:1,star:.3,key:'#ffeadc',keyK:1.8,rim:'#ffb070',rimK:1.5,skyL:'#7f98ec',skyK:.86,gnd:'#e8603a',gndK:.3,fog:'#3b3a80',fogS:'#a8608c',fogL:'#7a3f78',fp:[38,.0066,-34,.02],sat:1.04,con:1,vig:.24,bloom:.55,exp:1.14}),
 'd.crystal':base({top:'#0e3068',mid:'#3a8ccc',hor:'#c0ecff',sun:'#e0f6ff',sunK:.8,star:0,cloud:.2,key:'#d4dcff',keyK:1.3,rim:'#7adcff',rimK:1.35,skyL:'#6a74d8',skyK:.55,gnd:'#5a3ab0',gndK:.42,fog:'#1a2160',fogS:'#3f98d0',fogL:'#3a2c88',fp:[45,.0055,-30,.02],sat:.98,con:1.04,vig:.3,bloom:.58,shaft:1,exp:1.1}),
 'd.sky':base({top:'#0a4fc4',mid:'#2f9cf0',hor:'#cfeaff',sun:'#fff0c0',sunK:1.1,sunD:[-.2,.36,-1],disc:.052,cloud:.8,fog:'#7cc4f4',fogS:'#ffeccc',fogL:'#cfe6ff',fp:[60,.0044,-9,.035],key:'#fff4e4',keyK:1.6,rim:'#ffe2a8',rimK:1.5,skyL:'#8fbcf0',skyK:.62,gnd:'#a49ac8',gndK:.5,bloom:.38,shaft:.6,vig:.26,con:1.08,sat:1.12,lift:'#0a2a5a',wind:1.5}),
 'd.storm':base({top:'#0c1428',mid:'#22405c',hor:'#d8d0a0',sun:'#ffe6b0',sunK:.8,sunD:[.13,.13,-1],disc:0,cloud:1,key:'#cfe4f4',keyK:1.35,rim:'#ffdca0',rimK:1.5,skyL:'#6a94b8',skyK:.6,gnd:'#2c4a5c',gndK:.42,fog:'#3f6476',fogS:'#d6cc9c',fogL:'#7fa6ae',fp:[50,.0062,-9,.05],bloom:.62,shaft:.7,vig:.38,con:1.14,sat:1.14,lift:'#081a30',wind:2.6}),
 'd.city':base({top:'#120b3c',mid:'#4a2488',hor:'#ff7a80',sun:'#ffb488',sunK:1,sunD:[-.16,.10,-1],disc:.085,cloud:.75,star:1,key:'#e8c0ff',keyK:1.25,rim:'#ff8ab0',rimK:1.6,skyL:'#8a6ae0',skyK:.62,gnd:'#8a3a6a',gndK:.48,fog:'#5a2c80',fogS:'#f0808a',fogL:'#b04e80',fp:[48,.0052,-14,.045],exp:1.08,bloom:.56,shaft:.55,vig:.36,con:1.1,sat:1.14,lift:'#1a0a40',wind:1.3})};
// the rage: the hour turns to a deep violet dusk with a burning horizon. Two parts of it, one part of the world's own light, so that every place stays itself
const RAGE={top:'#1c0a56',mid:'#8a2a9a',hor:'#ffb23a',sun:'#ffd870',rim:'#ffb648',skyL:'#8a5ae0',gnd:'#a03a7a',fog:'#7a2f8c',fogS:'#ffa850',fogL:'#c4508a',key:'#ffe0b8'},hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const blend=(a,b,k)=>{const p=hex(a),q=hex(b);return'#'+p.map((v,i)=>Math.round(v+(q[i]-v)*k).toString(16).padStart(2,'0')).join('');};
for(const n of Object.keys(DASH_MOODS)){const m=DASH_MOODS[n],o={...m,sunK:Math.max(1.3,m.sunK*1.2),star:Math.max(.8,m.star),rimK:m.rimK*1.25,bloom:Math.min(.9,m.bloom+.15),sat:m.sat*1.05};for(const k in RAGE)o[k]=blend(m[k],RAGE[k],k==='key'?.5:.66);DASH_MOODS[n+'.rage']=o;}
// ---- THEN: the same six places a thousand years ago, on the night of the great festival. Another hour, another air (docs/DASH.md, THE SHIFT)
// Values first: a dark or cool frame, a bright calm way, and the dangers the strongest colours of all. The horizon glows, it never glares
const then=(o)=>base({cloud:.35,star:1,disc:.06,con:1.08,sat:1.05,vig:.34,bloom:.38,shaft:.35,lift:'#0a1238',wind:.9,...o});
Object.assign(DASH_MOODS,{
 // golden night: deep teal air under the trees, a pale way, and gold only where a flame is
 'd.jungle.then':then({top:'#030c30',mid:'#0a3c5c',hor:'#3a7480',sun:'#ffd890',sunK:.7,sunD:[-.13,.2,-1],key:'#fff0d8',keyK:1.0,rim:'#ffb858',rimK:1.0,skyL:'#5a9ae8',skyK:1.25,gnd:'#2f6a86',gndK:.55,fog:'#0c3a52',fogS:'#5a7a78',fogL:'#1f5560',fp:[60,.0044,-46,.025],exp:1.06}),
 // the foundry at work: cold steel night, blue-white fire from below
 'd.forge.then':then({top:'#030a24',mid:'#0c3068',hor:'#4aa8dc',sun:'#dff6ff',sunK:.8,disc:.05,star:1.3,key:'#e4f0ff',keyK:1.2,rim:'#7ad8ff',rimK:1.6,skyL:'#5a8ae8',skyK:.7,gnd:'#3a8ae0',gndK:.4,fog:'#10305e',fogS:'#4a90c4',fogL:'#2a68a4',fp:[55,.0048,-34,.02],exp:1.08}),
 // a ballroom under the earth: plum shadows, a floor of pearl, gold light
 'd.crystal.then':then({top:'#0e0a38',mid:'#241e72',hor:'#5a70b8',sun:'#fff0d0',sunK:.6,disc:0,cloud:0,star:0,key:'#fff0e4',keyK:1.1,rim:'#ffc890',rimK:1.1,skyL:'#6a7ce8',skyK:.72,gnd:'#5a3a90',gndK:.3,fog:'#231a5c',fogS:'#5a62a8',fogL:'#2c2a74',fp:[60,.0044,-34,.018],exp:1.04}),
 // the white city under stars and northern lights
 'd.sky.then':then({top:'#020626',mid:'#0a1e58',hor:'#2f6aa8',sun:'#e8f0ff',sunK:.6,sunD:[-.2,.36,-1],disc:.075,star:2,cloud:.2,key:'#eef0ff',keyK:.95,rim:'#8affd8',rimK:1.3,skyL:'#5a7ae8',skyK:.55,gnd:'#5a4ab0',gndK:.34,fog:'#142e68',fogS:'#4a84b0',fogL:'#34509c',fp:[65,.0040,-9,.02],exp:1.04}),
 // the storm has not been born yet: a turquoise sea on the first morning
 'd.storm.then':then({top:'#0a58c0',mid:'#24b0e4',hor:'#d8f0ec',sun:'#fff0c8',sunK:.9,sunD:[.13,.13,-1],disc:.07,star:0,cloud:.5,key:'#fff8ee',keyK:1.3,rim:'#fff0d0',rimK:1.1,skyL:'#6aa8f0',skyK:.62,gnd:'#2a8a98',gndK:.4,fog:'#48b4e0',fogS:'#d4eeee',fogL:'#6adce4',fp:[75,.0038,-12,.02],bloom:.4,vig:.24,lift:'#0a3a5a',exp:1.0}),
 // midday of the parade: paper colours against deep blue
 'd.city.then':then({top:'#062c9c',mid:'#1468d8',hor:'#9cd8ff',sun:'#fff6d8',sunK:.8,sunD:[-.16,.30,-1],disc:.05,star:0,cloud:.8,key:'#fff2dc',keyK:1.35,rim:'#fff0c0',rimK:1.1,skyL:'#6a9cff',skyK:.62,gnd:'#5a6ac0',gndK:.36,fog:'#4a94e4',fogS:'#c8e0f4',fogL:'#8ab8f0',fp:[65,.0040,-14,.02],bloom:.34,vig:.24,lift:'#0a2a6a',exp:.98})});
// the second chapter (quest.js): a world whose memory has been found stands in another hour. NOW the first morning light, THEN the rose and gold end of the feast
const FEST={now:{top:'#3a6ad0',mid:'#8ab4e8',hor:'#ffd0b0',sun:'#fff0c8',rim:'#ffd890',fogS:'#ffdcb8',skyL:'#b0c8f8',key:'#fff0dc'},then:{top:'#2a0c58',mid:'#8a3a90',hor:'#ffb878',sun:'#ffe0a8',rim:'#ffc060',fogS:'#ffb488',fogL:'#d8709a',skyL:'#a87af0'}};
for(const w of['jungle','forge','crystal','sky','storm','city'])for(const[n,to,k]of[['d.'+w,FEST.now,.4],['d.'+w+'.then',FEST.then,.42]]){const m=DASH_MOODS[n],o={...m,rimK:m.rimK*1.1,bloom:Math.min(.95,m.bloom+.06)};for(const c in to)o[c]=blend(m[c],to[c],c==='key'?k*.5:k);DASH_MOODS[n.endsWith('.then')?'d.'+w+'.fest.then':n+'.fest']=o;}
// the paint of then. light and deep stone, two paints, the light in the inlays, blossom; how much new colour, pattern, polish, small lights; northern lights [low, high, strength]
export const PAINT=[
 {t:['#a8b0a0','#3a5058','#c8281c','#0f7f78','#ffb030','#ff86b4','#9ab8ac'],lum:1.25,s:[1,1,1,1],a:['#40ffb0','#4060ff',0]},
 {t:['#e8b070','#4a2a24','#1c3a6a','#7a2a14','#9ae4ff','#ffffff','#3a567c'],lum:1.5,s:[.85,.8,1.4,1],a:['#40c0ff','#4060ff',0]},
 {t:['#9a98c4','#3a2a78','#54309a','#e8a030','#ffd890','#ff9ac8','#a8c0dc'],lum:1.35,s:[1,.8,1.5,1],a:['#c890ff','#ffc080',0]},
 {t:['#c0caf0','#4a58a8','#2448b0','#6a3ab0','#8affe0','#d0f8ff','#93a6e0'],lum:1.35,s:[1,.9,1.2,1],a:['#3affa0','#8a4aff',.42]},
 {t:['#b8c4c4','#3a7488','#0c8a9a','#e8603a','#ffe6a0','#ffb8a0','#8fb0bc'],lum:1.1,s:[1,.9,1.1,1],a:['#40ffb0','#4060ff',0]},
 {t:['#e4c8a0','#3a5a9c','#e8283a','#1c6ae0','#ffd850','#ff9ab8','#3f74d2'],lum:1.3,s:[1,1,.8,1],a:['#40ffb0','#4060ff',0]}];
// the shadow chase (rush): the same six places after dark, so that the light Ziki carries counts: [sky low, air, light from above, moon]
const NIGHT=[['#123a58','#0c2c40','#4f86d8','#cfe4ff'],['#4a1c50','#241640','#7a78e0','#ffd0c0'],['#1c2a78','#141848','#6a78f0','#c8dcff'],['#20408c','#122858','#5a80e8','#e0ecff'],['#14405a','#0c2838','#4a90c0','#d0f0ff'],['#5a1c70','#241048','#8a60e8','#ffc8f0']];
{const MOODS=DASH_MOODS;['jungle','forge','crystal','sky','storm','city'].forEach((w,i)=>{const n=NIGHT[i],m=MOODS['d.'+w];MOODS['d.'+w+'.hunt']={...m,top:'#050a2c',mid:n[1],hor:n[0],sun:'#dfe8ff',sunK:.5,sunD:[.16,.3,-1],disc:.07,star:1.4,cloud:.4,key:n[3],keyK:.95,rim:n[3],rimK:1.1,skyL:n[2],skyK:.62,gnd:n[0],gndK:.32,fog:n[1],fogS:n[0],fogL:n[0],fp:[44,.0085,-14,.03],exp:1.16,sat:1.0,con:1.04,lift:'#101a50',gain:'#ffffff',vig:.36,bloom:.7,shaft:.4};MOODS['d.'+w+'.hunt.then']=MOODS['d.'+w+'.then'];});}
