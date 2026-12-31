// What the light is like. Every value here is blended when the mood changes.
// sky: top, middle, horizon. key/rim: lights. fog: colour, sunward colour, low mist colour, [start, density, mist height, mist density]
import {DASH_MOODS} from '../dash/moods.js';
export const MOODS={...DASH_MOODS,
 morning:{top:'#0a70dc',mid:'#38aef8',hor:'#bdeafc',sun:'#fff0c8',sunK:.5,sunD:[-.17,.33,-1],disc:.05,cloud:1,star:0,
  key:'#fff5de',keyK:1.9,rim:'#fff3d2',rimK:1.1,skyL:'#a9dcf0',skyK:.62,gnd:'#86a48c',gndK:.44,
  fog:'#9cd8f5',fogS:'#e2f3ec',fogL:'#d2f0f6',fp:[24,.0095,-3.5,.16],exp:1.05,sat:1.0,con:1.03,lift:'#0b2a3a',gain:'#fffaf0',vig:.2,bloom:.42,shaft:.5,wind:.8},
 golden:{top:'#1d7f8f',mid:'#7cc7a4',hor:'#ffd98a',sun:'#ffe2a0',sunK:2.6,sunD:[-.13,.2,-1],disc:.05,cloud:.6,star:0,
  key:'#ffdba4',keyK:2.0,rim:'#ffd382',rimK:1.7,skyL:'#7fc4c0',skyK:.5,gnd:'#4a7a4e',gndK:.32,
  fog:'#8fd0ba',fogS:'#fff0b4',fogL:'#d9f0c0',fp:[17,.0155,-4,.17],exp:1.06,sat:1.02,con:1.06,lift:'#0a2c36',gain:'#fffaf0',vig:.32,bloom:.55,shaft:1,wind:1},
 rain:{top:'#33506e',mid:'#6d92a6',hor:'#b9d3cf',sun:'#dcefe6',sunK:.7,sunD:[.12,.3,-1],disc:0,cloud:1,star:0,
  key:'#e2ecea',keyK:1.6,rim:'#bfe9f2',rimK:1.5,skyL:'#7fa9c4',skyK:.62,gnd:'#45606a',gndK:.36,
  fog:'#7fa6b8',fogS:'#d6ebe4',fogL:'#b9d6d8',fp:[17,.0145,-4,.15],exp:1.0,sat:1.1,con:1.12,lift:'#0a2036',gain:'#f1fbff',vig:.36,bloom:.35,shaft:.35,wind:1.9},
 lake:{top:'#4a86c8',mid:'#a9c9e6',hor:'#ffd9cf',sun:'#ffe9d6',sunK:1.7,sunD:[.1,.12,-1],disc:.055,cloud:.7,star:0,
  key:'#ffe0c4',keyK:1.6,rim:'#ffd2c0',rimK:1.35,skyL:'#9cc3ea',skyK:.66,gnd:'#6f93a0',gndK:.42,
  fog:'#b7cfe2',fogS:'#ffe3d2',fogL:'#e9e6ee',fp:[23,.0145,-2.1,.15],exp:1.04,sat:1.2,con:1.06,lift:'#14264a',gain:'#fff7f2',vig:.24,bloom:.5,shaft:.6,wind:.5},
 night:{top:'#070d2b',mid:'#12305a',hor:'#2b7285',sun:'#bfe9ff',sunK:.9,sunD:[.14,.3,-1],disc:.05,cloud:.35,star:1,
  key:'#8fc2ff',keyK:.75,rim:'#6fe0ff',rimK:1.15,skyL:'#3f62b8',skyK:.52,gnd:'#1f5a60',gndK:.36,
  fog:'#164a63',fogS:'#3f9fae',fogL:'#1f7a80',fp:[14,.0175,-3.5,.13],exp:1.18,sat:1.18,con:1.08,lift:'#050a26',gain:'#eaf6ff',vig:.42,bloom:.95,shaft:.55,wind:.6},
 heart:{top:'#5d6070',mid:'#a7aab6',hor:'#e4e2e6',sun:'#ffffff',sunK:.35,sunD:[0,.2,-1],disc:0,cloud:.4,star:0,
  key:'#f4f2f8',keyK:1.35,rim:'#ffffff',rimK:1.5,skyL:'#a9adc0',skyK:.6,gnd:'#6c6a78',gndK:.42,
  fog:'#9798a9',fogS:'#dcdbe4',fogL:'#b9b8c6',fp:[15,.015,-3,.13],exp:.9,sat:1.0,con:1.12,lift:'#15162a',gain:'#fbfaff',vig:.4,bloom:.6,shaft:.7,wind:.35},
 bedtime:{top:'#1d1f55',mid:'#5b4a92',hor:'#f59a86',sun:'#ffc08a',sunK:.9,sunD:[-.16,.06,-1],disc:.05,cloud:.7,star:.7,
  key:'#c9a4ff',keyK:.95,rim:'#ffa66e',rimK:1.7,skyL:'#6a63bd',skyK:.6,gnd:'#7a4a6a',gndK:.38,
  fog:'#5f54a0',fogS:'#d9838e',fogL:'#96629c',fp:[16,.0165,-4,.15],exp:1.12,sat:1.14,con:1.06,lift:'#120a34',gain:'#fff1ea',vig:.38,bloom:.85,shaft:.5,wind:.5}};
// the quiet way out: deep blue air, one low amber light, nothing loud
MOODS.dusk={top:'#0a1a48',mid:'#254a86',hor:'#7f86ae',sun:'#ffd29a',sunK:.5,sunD:[-.16,.07,-1],disc:.045,cloud:.45,star:.9,
  key:'#8fb0f0',keyK:.95,rim:'#ffc48a',rimK:.95,skyL:'#4a74c4',skyK:.72,gnd:'#33507a',gndK:.5,
  fog:'#2c5088',fogS:'#8b86a0',fogL:'#4a6da4',fp:[13,.02,-4,.16],exp:1.08,sat:.8,con:1.0,lift:'#0a1a48',gain:'#f6f6ff',vig:.4,bloom:.6,shaft:.25,wind:.35};
// the dreams in the care place: dusk with all its colours left
MOODS.dream={...MOODS.dusk,sat:1.18,exp:1.16,sun:'#fff0c8',fog:'#2a4a9a',fogS:'#6a6ac0',bloom:.8,vig:.3};
// the heart when it has woken: first light, every colour at once
MOODS.awake={top:'#2f86d8',mid:'#7cc6ee',hor:'#f4eeda',sun:'#fff0c4',sunK:1.1,sunD:[0,.2,-1],disc:.05,cloud:.7,star:0,
  key:'#fff0cf',keyK:1.95,rim:'#ffe0a4',rimK:1.4,skyL:'#a4cdf2',skyK:.6,gnd:'#8f9c7e',gndK:.42,
  fog:'#9ed4f2',fogS:'#fbf0d4',fogL:'#dfe4f2',fp:[19,.010,-4,.12],exp:1.02,sat:1.14,con:1.07,lift:'#143050',gain:'#fffaf2',vig:.24,bloom:.55,shaft:.9,wind:.9};
// second lights, for the middle of a chapter
// the sun breaks through low and red: rose sky, long shafts, deep green shade
MOODS.blaze={top:'#3d4fae',mid:'#b684c4',hor:'#ffc58a',sun:'#ffdca0',sunK:2.2,sunD:[-.1,.13,-1],disc:.075,cloud:.9,star:0,
  key:'#ffc79a',keyK:1.7,rim:'#ffb878',rimK:2.0,skyL:'#8a8ae0',skyK:.7,gnd:'#2f6a78',gndK:.5,
  fog:'#a583b8',fogS:'#ffcf96',fogL:'#d8a0b8',fp:[18,.0125,-4,.15],exp:1.05,sat:1.12,con:1.1,lift:'#161a4a',gain:'#fdf4f2',vig:.32,bloom:.5,shaft:.75,wind:1};
// the rain has gone: washed blue air, white sun
MOODS.after={top:'#1f78c8',mid:'#7cc4ea',hor:'#fff0c8',sun:'#fff2cc',sunK:1.6,sunD:[.12,.24,-1],disc:.06,cloud:1,star:0,
  key:'#fff0d4',keyK:1.9,rim:'#fff0c4',rimK:1.8,skyL:'#9fd0ee',skyK:.66,gnd:'#6f7f7a',gndK:.44,
  fog:'#a4d6ea',fogS:'#fff2cc',fogL:'#dcf0ee',fp:[20,.0115,-4,.16],exp:1.03,sat:1.12,con:1.08,lift:'#0c2a44',gain:'#fffcf4',vig:.26,bloom:.5,shaft:1,wind:1};
// moonrise over water: blue and silver, warm only where something shines
MOODS.moon={top:'#0f1a52',mid:'#3c5ea8',hor:'#a8b4dc',sun:'#fff3d6',sunK:1.1,sunD:[.1,.16,-1],disc:.13,cloud:.45,star:.9,
  key:'#b8ccff',keyK:1.25,rim:'#dfe6ff',rimK:1.5,skyL:'#6a86dc',skyK:.7,gnd:'#3c5a86',gndK:.5,
  fog:'#5f7cc0',fogS:'#c8d0ee',fogL:'#8fa2d8',fp:[20,.0145,-2.1,.15],exp:1.12,sat:1.14,con:1.06,lift:'#0a1244',gain:'#f6f8ff',vig:.34,bloom:.75,shaft:.5,wind:.45};
// the roots breathe light: rose and amber under deep violet
MOODS.ember={top:'#1a0f3c',mid:'#4a2a78',hor:'#c8688a',sun:'#ffc9a0',sunK:1.1,sunD:[.14,.2,-1],disc:.06,cloud:.4,star:.8,
  key:'#c8a4ff',keyK:.85,rim:'#ffa4b8',rimK:1.3,skyL:'#6a58c8',skyK:.55,gnd:'#5a3a6a',gndK:.4,
  fog:'#54306e',fogS:'#d07890',fogL:'#7f4a86',fp:[14,.0175,-3.5,.13],exp:1.18,sat:1.16,con:1.08,lift:'#120828',gain:'#fff4f4',vig:.42,bloom:.95,shaft:.7,wind:.6};
// the heart, a little less cold: the first blush in the grey
MOODS.thaw={top:'#575a7c',mid:'#a99fc0',hor:'#f2d8d4',sun:'#fff0e4',sunK:.8,sunD:[0,.2,-1],disc:.05,cloud:.5,star:0,
  key:'#fbeef0',keyK:1.45,rim:'#ffe6dc',rimK:1.6,skyL:'#a8a8d0',skyK:.62,gnd:'#7a6c84',gndK:.44,
  fog:'#a094b4',fogS:'#f0d8d4',fogL:'#c8b6cc',fp:[15,.0145,-3,.13],exp:.94,sat:1.06,con:1.1,lift:'#1a1430',gain:'#fffaf8',vig:.36,bloom:.65,shaft:.9,wind:.4};
// the room of quiet light (night/room.js) brings its own walls and lamps; this is only the film it is seen on
MOODS.dream={top:'#05060f',mid:'#0a0c1c',hor:'#10122a',sun:'#ffd9a0',sunK:0,sunD:[0,.3,-1],disc:0,cloud:0,star:0,
  key:'#ffdcb8',keyK:.8,rim:'#c8b0ff',rimK:.8,skyL:'#5a5a90',skyK:.4,gnd:'#3a2c44',gndK:.3,
  fog:'#05060f',fogS:'#05060f',fogL:'#05060f',fp:[90,.001,-60,.01],exp:1.1,sat:1.04,con:1,lift:'#0a0818',gain:'#fff6ea',vig:.38,bloom:.85,shaft:0,wind:0};
export const BIOME_MOOD={canopy:'golden',market:'bedtime',canyon:'rain',lake:'lake',roots:'night',heart:'heart',nest:'morning'};
