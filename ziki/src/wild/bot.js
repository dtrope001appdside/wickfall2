// A player made of rules, to prove that every chapter can be finished. Not part of the game.
import {createSim,STEP,K} from './sim.js';
import {rng} from '../core/util.js';
// o: rel (angle to let go), delay (s added to every action), miss (chance to skip one), sloppy (random spread in s), greedy (goes for the lifts), late (changes colour at the last moment), high (long jumps, high in the wind)
// goes for the moon gems: a long jump, or a dive onto a puffball
function gemWork(S,L,act,hold,{shift=0,late=0}){for(let k=0;k<L.gems.length;k++){const g=L.gems[k],d=g.x-S.x;if(S.gem[k]||d<-1)continue;if(d>14)return;const b=L.bouncers.find(b=>Math.abs(b.x+4.8-g.x)<.1);
  if(b){const e=b.x-S.x;if(S.mode==='run'&&e<4.3+shift&&e>2.4)act('p',()=>{S.press();hold(S.t+.05);});else if(S.mode==='air'&&!S.dive&&e>0&&S.vy<3&&e<S.vx*(S.y-b.y)/14.5+.3+late){S.down();S.up();}}
  else if(S.draft){if(!S.held)S.press();hold(S.t+.3);}else if(S.mode==='run'&&d<3.6+shift&&d>1.6)act('p',()=>{S.press();hold(S.t+.5);});return;}}
export function play(L,o={},from=0){
 const r=rng(o.seed??1),log={fall:[],blend:0,seen:0,events:[],carry:0};let S;
 S=createSim(L,{assist:o.assist,on:(t,a,b,s)=>{const s_=s||S;if(t==='fall'||t==='carry'){log.fall.push({x:+s_.x.toFixed(1),perch:s_.perch,why:a});if(t==='carry')log.carry++;}if(t==='latch')log.first??=s_.t;o.on?.(t,a,b,s_);}});
 if(from)S.goPerch(from);
 const q=[];const act=(k,f)=>{if(pend[k])return;const d=Math.max(0,(o.delay||0)+(o.sloppy?r.range(-o.sloppy,o.sloppy):0));pend[k]=true;q.push({t:S.t+d,k,f});};const pend={};
 let skip={},max=(o.max||420)/STEP,n=0,holdT=0;
 const roll=k=>{if(skip[k]===undefined)skip[k]=o.miss?r()<o.miss:false;return skip[k];};
 while(!S.done&&n++<max&&S.perch<=(o.until??1e9)){
  for(let i=q.length-1;i>=0;i--)if(q[i].t<=S.t){const e=q[i];q.splice(i,1);pend[e.k]=false;e.f();}
  const early=o.early||0;
  // thorns, vines and moths
  if(S.mode==='run'||S.mode==='air')for(let k=0;k<L.hazards.length;k++){const h=L.hazards[k],d=h.x-S.x;if(d<-.6||S.gone[k]||h.kind==='hue')continue;if(d>9)break;const v=Math.max(5,S.vx),lead=early*v,id='h'+k+':'+S.falls;if(roll(id))break;
   if(h.kind==='low'){if(S.mode==='run'&&d<2.1+lead&&S.y-h.y<.9)act('p',()=>{if(S.mode==='run'){S.press();holdT=S.t+.1;}});}
   else if(S.mode==='run'&&S.slideT<.12&&d<1.7+lead&&d>-.4)act('d',()=>{S.down();S.up();});else if(S.mode==='air'&&!S.dive&&S.vy<2&&d<4&&d>1&&S.y-h.y<2.6)act('d',()=>{S.down();S.up();});break;}
  if(o.treats&&S.mode==='run'){for(let k=0;k<L.fruits.length;k++){const f=L.fruits[k],d=f.x-S.x;if(!S.ate[k]&&d>1.6&&d<3.1)act('p',()=>{S.press();holdT=S.t+.12;});}
   if(S.bugK>=0&&S.bugT>2.05&&S.bugT<2.5)act('p',()=>{S.press();holdT=S.t+.2;});}
  if(o.gems)gemWork(S,L,act,t=>{holdT=t;},o);
  if(S.waitLook){if(S.askT>K.ask+.1&&S.quiet>K.fresh+.1){S.press();S.waitLook=false;}S.release();}
  else if(S.mode==='swing'){const lead=S.th+S.w*early;if(lead>=(o.rel??K.good)||S.w<-.6){const id='r'+S.bl+':'+S.swings;if(!roll(id))act('r',()=>S.mode==='swing'&&S.release());else if(S.w<-.5&&S.held)act('r',()=>S.release());}}
  else if(S.mode==='run'){const b=L.branches[S.branch],left=(b.x1-S.x)/Math.max(3,S.vx)-early;if(S.held&&S.t>holdT)S.release();
   const nx=L.branches[S.branch+1];const flat=nx&&nx.x0-b.x1<.3,over=L.drafts.some(d=>Math.abs(d.x0+.6-b.x1)<.2);
   const i=S.pick(),bl=i>=0?L.blossoms[i]:null;
   const hz=L.hazards.some((h,k)=>!S.gone[k]&&h.kind==='high'&&h.x>S.x-.6&&h.x-S.x<2.4);
   const id=(bl?'b'+i:'j'+S.branch)+':'+S.falls;
   if(bl&&(bl.free?o.greedy&&bl.x-S.x<3.3:(bl.x-S.x<(3.6+early*7)))&&!roll(id))act('p',()=>{S.press();holdT=S.t+.6;});
   else if(!bl&&!hz&&!flat&&!over&&left<.07&&!S.held&&!roll(id))act('p',()=>{const e=o.hop??.16;S.press();holdT=S.t+e;});
   if(o.high&&!S.held&&!bl)for(const e of L.echoes)if(e.x-S.x>2.2&&e.x-S.x<2.9&&e.y-S.y<4.4)act('p',()=>{S.press();holdT=S.t+.5;});
  }else if(S.mode==='air'){const i=S.pick();const bl=i>=0?L.blossoms[i]:null;
   if(S.draft&&o.high&&!S.held)S.press();
   if(!S.held&&bl&&(!bl.free||o.greedy)&&bl.x-S.x<4.6+(bl.big||0)*.6+early*7&&!roll('a'+i+':'+S.falls))act('p',()=>S.press());
   else if(S.held&&!S.draft&&S.t>holdT&&!(bl))S.release();}
  // colours: what comes next, a wall or a blossom that needs one
  let want=-1,wx=1e9;for(let k=0;k<L.walls.length;k++)if(!S.judged[k]&&L.walls[k].xh>S.x&&L.walls[k].xh-S.x<(o.late?S.vx*.42:11)&&L.walls[k].xh<wx){want=L.walls[k].colour;wx=L.walls[k].xh;}
  for(const b of L.blossoms)if(b.need!=null&&!b.free&&b.x>S.x&&b.x-S.x<14&&b.x<wx){want=b.need;wx=b.x;}
  if(o.greedy&&wx>1e8)for(const b of L.blossoms)if(b.need!=null&&b.free&&b.x>S.x&&b.x-S.x<12){want=b.need;}
  if(want>=0&&want!==S.skin&&!roll('c'+wx.toFixed(0)+':'+S.falls))act('c',()=>S.wear(want));
  S.step();o.step?.(S,L);
 }
 return {S,log,time:S.t,done:S.done};
}
