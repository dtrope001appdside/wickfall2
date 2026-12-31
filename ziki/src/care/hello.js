// A hello from the care place, for the games of the youngest. Call hello(ctx,ziki) once when a round begins:
// if Ziki was cared for since the last round, the part that changed springs up, in its colour and with its sound. It is over by itself after a second, and it is used up.
import {PART,care,treat} from './state.js';
const HEX={hungry:'#ff7fb6',muddy:'#8fe0ff',bored:'#ffd23f',sleepy:'#b49cff',thirsty:'#5cc4ff'},SOUND={hungry:'power.bubble',muddy:'moth',bored:'jump',sleepy:'chime',thirsty:'drop'};
export function hello(ctx,ziki){const d=ctx.save.data,w=ctx.preview?null:treat(d);if(!w)return null;delete care(d).power[w];ctx.save.write();ziki.form?.bump(PART[w]);ctx.audio.play?.(SOUND[w]);ctx.audio.play?.('gem');ctx.gfx.burst?.('spark',ziki.root.localToWorld(ziki.root.position.clone().set(0,.6,0)),HEX[w]);return w;}
