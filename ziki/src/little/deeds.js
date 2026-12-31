// Three real things to do today, each with its own colour. The same three all day long, unless somebody asks for others.
import {pick,mission} from '../field/missions.js';
export const deed=id=>mission(id);
export const short=id=>String(id).replace(/^l\./,'');       // 'l.leaf' -> 'leaf', the way lines.csv names it
// Of a few possible sets, the one that brings the most colours this week's skin does not have yet.
export function three(day,bands=[],recent=[],round=0){let best=0,score=-1;for(let i=0;i<4;i++){const set=pick('little',recent,day,i),cols=new Set(set.map(m=>m.colour)),s=cols.size*3+[...cols].filter(c=>!bands.includes(c)).length;if(s>score){score=s;best=i;}}
 return pick('little',recent,day,(best+round)%4);}
