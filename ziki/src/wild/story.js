// When each line of the mystery is told, and what stays in the save afterwards.
export function createStory(ctx,ch){
 const q=[];let cur=null,t=0,wait=0;const W=ctx.save.data.wild;
 const S={say(key,secs,kind='line'){q.push({key,secs:secs||3.5,kind});},
  get line(){return cur;},get time(){return t;},get waits(){return wait;},
  // a new line only begins while `calm`: a stretch where nothing has to be done
  // An echo waits as well: a line and a danger never ask for the same eyes. Only a line of `now` goes to the front.
  update(dt,calm=true,rush=false){const e=q.findIndex(l=>l.kind==='now'),first=e>=0;if(rush&&cur&&cur.kind!=='now'&&t>1.2&&t<cur.secs-.4)t=cur.secs-.4;if(first&&cur&&cur.kind==='line'&&t<cur.secs-.45&&t>.8)t=cur.secs-.45;
   wait=q.length&&!cur?wait+dt:0;if(cur){t+=dt;if(t>cur.secs){cur=null;t=0;}}if(!cur&&q.length&&(first||calm)){cur=q.splice(first?e:0,1)[0];t=0;ctx.ui.say(ctx.t(cur.key));}},
 // a line that has to be told this very moment
  promote(kind){for(const l of q)if(l.kind===kind)l.kind='now';},
  alpha(){return cur?Math.min(1,t*3,(cur.secs-t)*2.5):0;},
  clear(){q.length=0;cur=null;t=0;},
  // An echo heard once is remembered. Hidden echoes already found are still sung, but not counted twice.
  echo(k){const l=W.echoes[ch]||(W.echoes[ch]=[]);const isNew=!l.includes(k);if(isNew)l.push(k);
   S.say(`w.${ch}.e${k}`,4.4,'echo');return isNew;},
  found:()=>(W.echoes[ch]||[]).length};
 return S;
}
// Which chapter comes next. After the last, the one with the most still hidden.
export function nextChapter(W){if((W.chapter||0)<6)return W.chapter||0;let b=0,s=9;for(let i=0;i<6;i++){const n=(W.echoes[i]||[]).length+(W.again?.[i]||0)*.5;if(n<s){s=n;b=i;}}return b;}
