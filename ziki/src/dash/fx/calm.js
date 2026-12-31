// One gate for every light that fills the picture (the veil of fx.js, the sky of beasts/shows.js): two of them never come within REST seconds, so that nothing the
// size of the screen goes bright and dark more than twice a second. Whoever asks too early gets no flash; its sparks and its sound come all the same.
import {U} from '../../gfx/shade.js';
const REST=.65;let at=-9;
export const mayFlash=()=>{const t=U.uT.value;if(t>=at&&t-at<REST)return false;at=t;return true;};
