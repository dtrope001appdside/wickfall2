// How much play is left today for ages 4 to 7. The grown-up sets the minutes (20 unless changed, 0 = no games); a mission that is on its way comes first.
import {today} from '../core/save.js';
import {left as resting} from '../core/rest.js';
export const minutesLeft=d=>{const p=d.play,m=d.grown.play??20;return Math.max(0,m*60-(p.day===today()?p.used:0));};
export const gamesOpen=d=>!d.little.mission&&!(resting(d)>0)&&minutesLeft(d)>0;
