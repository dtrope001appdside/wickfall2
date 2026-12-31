// The helper thread: works out sounds and hands them over.
import {forge} from './instruments.js';
import '../dash/fx/voices.js'; // the temple run has skins, horns and noises of its own
onmessage=e=>{for(const k of e.data){const {d,sr}=forge(k);postMessage({k,d,sr},[d.buffer]);}};
