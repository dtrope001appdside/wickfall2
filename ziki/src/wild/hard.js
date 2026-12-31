// What makes the way hard, and what makes it rich: thorns to jump, vines to slide under, moths that come flying,
// fruits with a power in them, five moon gems in places that take skill, puffballs to pounce on, and golden beetles.
// The beats in levels.js draw the way itself. This puts things on it, by the same rules everywhere, so a player made of rules can prove it.
import {surf} from './sim.js';
import {rng} from '../core/util.js';
export const PACE=[7,7.5,7.9,8.1,8.3,8.7],REST=[38,48,55,58,62,60],DENSE=[.6,.85,1,1,.84,.8];
const FRUIT=[['bubble','magnet','wings'],['bubble','wings','magnet'],['wings','bubble','magnet'],['bubble','wings','magnet'],['magnet','wings','bubble'],['wings','bubble','magnet']];
export const GEMS=5;
export function harden(L,spec,v){
 const c=spec.id,r=rng(spec.seed*97+v*13+1),deep=Math.min(v,3);
 L.ch=c;L.pace=PACE[c]+deep*.1;L.hazards=[];L.fruits=[];L.gems=[];L.bouncers=[];L.bugs=[];
 // stretches of bark without a gap. Wet bark and bridges have enough of their own
 const segs=[];for(const b of L.branches){const l=segs[segs.length-1],ok=!b.slip&&!b.bridge;if(!ok)continue;if(l&&Math.abs(l.b-b.x0)<.05)l.b=b.x1;else segs.push({a:b.x0,b:b.x1});}
 const last=L.look?L.calm-4:L.end-10,Y=x=>{for(const b of L.branches)if(x>=b.x0&&x<=b.x1)return surf(b,x);return 0;};
 for(const h of L.snaps)L.hazards.push({...h});const used=[];if(L.finale)used.push([L.finale.x0-3,L.finale.x1+20]);for(const s of [...L.tales,...L.vistas])used.push([s.x0,s.x1,1]);   // [from,to] taken
 const clear=(a,b)=>!used.some(u=>a<u[1]&&b>u[0]);
 const blossoms=(a,b)=>L.blossoms.some(q=>q.x>a&&q.x<b),walls=(a,b)=>L.walls.some(w=>w.xh>a&&w.xh<b),edge=x=>{const s=segs.find(s=>x>=s.a&&x<=s.b);return s?s.b-x:-1;},back=x=>{const s=segs.find(s=>x>=s.a&&x<=s.b);return s?x-s.a:-1;};
 // --- gems: two over puffballs, three where only a long jump reaches (one of them in the wind, where there is wind)
 const start=c||v?40:80,spots=[.03,.3,.52,.7,.86].map(f=>start+(last-start)*f);
 const near=(x,ok)=>{let b=null,m=1e9;for(const s of segs)for(let q=s.a+4;q<s.b-2;q+=.75)if(q>start&&q<last-6&&ok(q)&&Math.abs(q-x)<m){m=Math.abs(q-x);b=q;}return b;};
 const pounce=x=>{const q=near(x,q=>back(q)>8&&edge(q)>11.5&&!blossoms(q-7,q+10)&&!walls(q-7,q+7)&&clear(q-7,q+12));if(q==null)return false;L.bouncers.push({x:q,y:Y(q)});L.gems.push({x:q+4.8,y:Y(q)+5});used.push([q-8,q+13]);return true;};
 const high=x=>{const q=near(x,q=>Math.abs(Y(q)-Y(q-6))<.8&&Math.abs(Y(q+1)-Y(q-1))<.34&&back(q)>8&&edge(q)>8&&!blossoms(q-7.5,q+6.5)&&!walls(q-4,q+3)&&clear(q-6,q+8));if(q==null)return false;L.gems.push({x:q,y:Y(q)+3.9});L.hazards.push({x:q,y:Y(q),kind:'low'});used.push([q-9,q+8.5]);return true;};
 spots.forEach((x,i)=>{const d=i===2&&L.drafts.length?L.drafts.reduce((a,b)=>Math.abs(b.x0-x)<Math.abs(a.x0-x)?b:a):null;if(d)L.gems.push({x:(d.x0+d.x1)/2+1.6,y:d.top+2.6});else (i%2||!i?pounce(x)||high(x):high(x)||pounce(x));});
 // --- golden beetles: over the long calm stretches, which stay free of thorns
 for(const s of segs){if(L.bugs.length>=3)break;const x=s.a+3;if(s.b-s.a>24&&x>start&&x<last-30&&!blossoms(x+10,x+25)&&!used.some(u=>!u[2]&&x+12<u[1]&&x+24>u[0])){L.bugs.push({x});used.push([x+13,x+23]);}}
 // --- fruits, one about every ninety metres, always a jump above the bark
 {const F=FRUIT[c];let n=v;for(let x=start-10;x<L.end-90;x+=[88,92,110,115,120,130][c]){const q=near(x,q=>q>=x-20&&q<x+60&&back(q)>7&&edge(q)>7&&!blossoms(q-7,q+6)&&!walls(q-4,q+3)&&clear(q-7,q+7));if(q==null)continue;L.fruits.push({x:q,y:Y(q)+2.3,kind:F[n++%F.length]});used.push([q-6,q+6]);}}
 // --- thorns, vines and moths. The calm stretches stay free of them: there a line of the story has room
 let k=0,lastH=0;const first=c||v?26:104,SIG=['','lantern','drop','pike','urchin','wisp'][c];
 for(const s of segs){const wind=L.drafts.some(d=>Math.abs(d.x1+1.2-s.a)<1.5);let x=s.a+(wind?13:7)+r()*1.4;while(x<s.b-2.4){const calm=c===0&&!v&&x<150,lowOk=s.b-x>7.4&&Math.abs(Y(x+1)-Y(x-1))<.34&&!blossoms(x-4.8,x+6.5),kind=!lowOk?'high':c===0&&!v&&k<2?'low':r()<.52?'low':'high';
   const ok=x>first&&x<last&&(kind==='low'||!L.echoes.some(e=>x>e.x-4.2&&x<e.x+3))&&   // nothing hangs where a shell has to be jumped for
    clear(x-1.5,x+1.5)&&(kind==='low'?lowOk:!blossoms(x-1,x+3.4))&&!walls(x-(c<2?8:2.4),x+(c<2?9:2.4));
   if(ok&&(r()<DENSE[c]+deep*.05-(calm?.12:0)||x-lastH>(c?40:60))){const fly=(c>1||v>0)&&r()<.22;L.hazards.push({x,y:Y(x),kind,fly,sig:!fly&&SIG&&(SIG==='wisp'||(kind==='high')===(SIG==='lantern'))?SIG:''});k++;lastH=x;x+=(kind==='low'?10.4:c===4?8.4:c>1?5.6:7)+r()*(c>1?1:2.4);}else x+=1.6;}}
 L.hazards.sort((a,b)=>a.x-b.x);L.gems.sort((a,b)=>a.x-b.x);L.fruits.sort((a,b)=>a.x-b.x);L.bouncers.sort((a,b)=>a.x-b.x);
 // --- resting places: farther apart than the branches. A slip costs a stretch of the way
 // whoever gets up again has room to look: a resting place with nothing close behind it is taken first, otherwise the way there is cleared
 const room=p=>!L.hazards.some(h=>h.x>p.x-1&&h.x<p.x+9);let at=-1e9;
 for(const p of L.perches){const chase=L.chase!=null&&p.x>=L.chase-6&&at<L.chase-6,far=p.x-at;p.rest=!!p.fin||chase||far>=REST[c]*(room(p)?.9:1.45);if(p.rest){at=p.x;if(!room(p))L.hazards=L.hazards.filter(h=>h.snap||h.x<p.x-1||h.x>p.x+9);}}
 // a comet is for smashing: it hangs where the most stands in the way
 if(c){const n=f=>L.hazards.filter(h=>h.x>f.x+1&&h.x<f.x+42).length;[...L.fruits].sort((a,b)=>n(b)-n(a)).slice(0,2).forEach(f=>{if(n(f)>2)f.kind='comet';});}
 L.sparks=L.motes.length+L.bugs.length*5;
}
