// A test player. skill 1 never slips; less skill sees later and sometimes gets it wrong. It only presses the five keys, as a child would.
// opt.flips: false: a child that never presses X; opt.wild: flips at any odd moment as well
import {rng} from '../core/util.js';
import {ASK,bit,there} from './path.js';
import {WINDOW} from './run.js';
export function createBot(R,skill=1,seed=1,opt={}){const r=rng(seed),plan=new Map();let wait=0,tail=null,want=false,reach=null,ride=false;const miss=1-skill,flips=opt.flips!==false,memo=(k,f)=>{if(!plan.has(k))plan.set(k,f());return plan.get(k);};
 const dodge=(o,l)=>o.lanes&bit(l)&&(ASK[o.kind]==='dodge'||o.kind==='gap'&&(o.lanes!==7||o.force));
 return dt=>{const I={};wait-=dt;if(R.grab>0)return I;const S=R.sec,fly=S.kind==='flight',v=Math.max(R.v,8),toEnd=S.d0+S.len-R.d;const see=v*(1.05-.35*miss);
  if(R.ride>0){ // up on the guardian: over to whatever can be smashed, and a stomp for the walls
   if(opt.still)return I;{const w=R.wall;if(w&&w.ready&&w.sec<.62&&w.sec>.2&&!memo('w'+w.o.id,()=>r()<miss*.6)){I.jump=true;return I;}}const nx=S.turn?null:R.P.list[R.P.list.indexOf(S)+1];let o=null;for(const l of[S.obs,nx?.obs||[]])for(const q of l)if(!q.done&&!q.hit&&q.kind!=='gap'&&there(q,true)&&q.d-R.d>1&&q.d-R.d<v*(.72-.35*miss)&&(!o||q.d<o.d))o=q;if(o&&wait<=0&&!(o.lanes&bit(R.lane))&&!memo('r'+o.id,()=>r()<miss*.4)){const l=[0,1,2].filter(l=>o.lanes&bit(l)).sort((a,b)=>Math.abs(a-R.lane)-Math.abs(b-R.lane))[0];I[l>R.lane?'right':'left']=true;wait=.15;}return I;}
  if(R.reach!==reach){reach=R.reach;ride=flips&&r()<.45+.4*skill;}
  if(reach&&ride&&!R.then&&R.rested&&reach.t<reach.T-.3-.5*miss){I.flip=true;return I;}
  if(S.turn&&!R.call&&(R.open||toEnd<WINDOW-1)){let p=plan.get('c'+S.i);if(p==null){p=r()<miss*.35?-1:r()*Math.min(9,(WINDOW-3))+(r()<.5?0:6);plan.set('c'+S.i,p);}if(p>=0&&toEnd<WINDOW+9-p){I[(S.turn===2?(r()<.5?1:-1):S.turn)>0?'right':'left']=true;return I;}}
  // where the way goes straight on, what lies behind the joint is seen as well
  const nS=S.turn?null:R.P.list[R.P.list.indexOf(S)+1],all=(nS&&(nS.kind==='run'&&S.kind==='run')?S.obs.concat(nS.obs):S.obs).filter(o=>!o.done&&!o.hit&&o.d+o.len/2>R.d),near=o=>o.d-o.len/2;
  const row=(then,skip)=>{let f=null;for(const o of all)if(there(o,then)&&!(skip&&near(o)<=skip+2.5)&&(!f||near(o)<near(f)))f=o;return f?all.filter(o=>there(o,then)&&Math.abs(near(o)-near(f))<2.5):[];};
  const now=row(R.then);
  // two times in three it goes for the tail of the flying beast
  if(R.tail!==tail){tail=R.tail;want=r()<.66;}
  if(tail&&want&&wait<=0&&(!now.length||near(now[0])-R.d>v*.75)){if(R.lane===tail.lane&&Math.abs(R.x-tail.x)<1){I.jump=true;return I;}I[tail.lane>R.lane?'right':'left']=true;wait=.12;return I;}
  if(opt.wild&&!R.teach&&R.rested&&R.t-R.shiftT>.3&&r()<.02&&!all.some(o=>near(o)-R.d<v*.72)){I.flip=true;return I;}
  if(!now.length)return I;let a=near(now[0]);const n0=a;for(const o of all)if(o.phase&&there(o,!R.then)&&near(o)<a&&near(o)>n0-9&&o.d+o.len/2>n0)a=near(o); /* what waits in the other time begins earlier */const tt=(a-R.d)/v;
  // THE SHIFT. A trap of this time: flip in good time, or at the very last moment, but never into something that is just being passed in the other time
  const quiet=!all.some(o=>o.phase&&there(o,!R.then)&&near(o)-R.d<v*.07&&o.lanes&(bit(R.lane)|bit(R.x>0?2:R.x<0?0:1)))&&R.rested;
  const shut=now.some(o=>o.force)&&[0,1,2].every(l=>now.some(o=>dodge(o,l)));
  if(shut&&flips){const p=memo('f'+now[0].id,()=>r()<miss*.32?-9:(r()<.45?.12+r()*.15:.3+r()*.45)+(r()-.5)*miss*.3);if(quiet&&!all.some(o=>o.phase&&there(o,!R.then)&&near(o)<n0-9)&&tt<(p<0?-1:Math.max(p,.13)+(all.some(o=>there(o,!R.then)&&near(o)-n0<v*.3&&near(o)-n0>-9&&o.lanes&bit(R.lane))?.3:0)))I.flip=true;if(I.flip)return I;if(tt<.75)return I;}
  // or just because it is more beautiful over there: only with room, and only where the other time leads on
  else if(flips&&!opt.lazy&&quiet&&tt>.3&&tt<.8&&now.some(o=>o.phase)&&!R.teach&&memo('v'+now[0].id,()=>r()<(S.items.some(c=>c.kind==='relic'&&!c.got&&c.phase===2&&Math.abs(c.d-now[0].d)<4)?(R.then?0:1):.3)*skill)){const o=row(!R.then);if(!o.length||near(o[0])-R.d>v*.6&&!o.some(q=>q.force)){plan.set('v'+now[0].id,false);I.flip=true;return I;}}
  if(n0-R.d<see&&!(S.turn&&R.open)){const blocked=l=>now.some(o=>dodge(o,l));
   if(blocked(R.lane)&&wait<=0){const go=[0,1,2].filter(l=>!blocked(l)).sort((a,b)=>Math.abs(a-R.lane)-Math.abs(b-R.lane))[0];if(go!=null&&!memo('m'+now[0].id,()=>r()<miss*.25)){I[go>R.lane?'right':'left']=true;wait=.12;return I;}}
   for(const o of now)if(o.lanes&bit(R.lane)){const p=memo('o'+o.id,()=>r()<miss*.3?'no':(r()-.5)*miss*.3);if(p==='no')continue;const tt=(near(o)-R.d)/v,ask=ASK[o.kind];
     if(fly){if(ask==='jump'&&!R.lvl&&tt<.36+p)I.jump=true;if(ask==='slide'&&R.lvl&&tt<.36+p)I.down=true;continue;}
     if(ask==='jump'&&!R.air&&tt<(o.kind==='gap'?.07:.27)+p&&!(R.slide>.3))I.jump=true;if(ask==='slide'&&R.slide<.12&&tt<.2+p)I.down=true;}}
  return I;};}
