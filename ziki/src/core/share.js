// One day, one budget. The home button lets a child change the age at any time, so the part of the day's games that is used up goes along:
// twenty minutes of the young games are the same day as the two trips of the older ones. A grown-up who has two children opens the second notebook.
import {today} from './save.js';
const day=today;
export function carry(d,to){const from=d.age||d.was;d.was=null;if(!from||from===to)return;const k=day(),w=d.wild,p=d.play||(d.play={day:null,used:0}),n=d.grown.perDay||2,m=(d.grown.play??20)*60;
 if(to==='wild'){const s=m>0&&p.day===k?Math.min(1,p.used/m):0,r=Math.floor(s*n+.25);if(r>0){if(w.lastDay!==k){w.lastDay=k;w.runsToday=0;}w.runsToday=Math.max(w.runsToday||0,r);}}
 else{const s=w.lastDay===k?Math.min(1,(w.runsToday||0)/n):0;if(s>0){if(p.day!==k){p.day=k;p.used=0;}p.used=Math.max(p.used||0,s*m);}}}
