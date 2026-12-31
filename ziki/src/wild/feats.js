// The feats: something extra in every chapter, for whoever wants it. Never needed, never asked for twice.
// One at a time: the first of a chapter, and once that is won the harder one. No three.js here, so that a test can prove them.
//  LIST[chapter][0|1] = [kind, how many]
export const LIST=[
 [['chain',12],['chain',30]],
 [['hue',0],['late',6]],
 [['wind',0],['fin',0]],
 [['row',12],['gold',0]],
 [['gems',5],['all',8]],
 [['fin',0],['whole',0]]];
const sum=a=>a.reduce((n,v)=>n+(v?1:0),0);
// n of `of`: how far this trip came. S is the sim, L its chapter
export function measure(ch,lv,S,L){const [kind,k]=LIST[ch][lv],F=S.feat;let n=0,of=k;
 if(kind==='chain')n=S.best;
 else if(kind==='hue'){of=L.walls.length;n=F.seen?Math.min(of-1,S.blends):of;}
 else if(kind==='late')n=F.late;
 else if(kind==='wind'){of=L.drafts.length;n=sum(F.wind);}
 else if(kind==='fin'){of=L.finale.n;n=F.hits?Math.max(0,of-F.hits):of;}
 else if(kind==='row')n=F.rowBest;
 else if(kind==='gold'){L.blossoms.forEach((b,i)=>{if(!b.free&&F.gold[i])n++;});of=L.blossoms.filter(b=>!b.free).length;}
 else if(kind==='gems')n=sum(S.gem);
 else if(kind==='all')n=sum(S.gem)+sum(S.echo);
 else{of=Math.round(L.end);n=F.slips?Math.min(of-1,Math.round(F.far)):of;}
 return{kind,lv,n:Math.min(n,of),of,won:n>=of&&!F.part};}
export const levelOf=(W,ch)=>Math.max(0,Math.min(2,(W.feats?.[ch])|0));
// called once, at the end of a trip. Gives what the card shows, and keeps what was won
export function settle(W,ch,S,L){const f=W.feats&&typeof W.feats==='object'?W.feats:W.feats={},lv=levelOf(W,ch);if(lv>1)return{kind:'',lv:2,won:false,both:true};const m=measure(ch,lv,S,L);if(m.won)f[ch]=lv+1;return m;}
// what one trip has done so far, for a trip that is cut in two
export const pack=F=>({...F,gold:[...F.gold],wind:[...F.wind]});
export function unpack(F,o){if(!o||o.gold?.length!==F.gold.length||o.wind?.length!==F.wind.length){F.part=true;return;}Object.assign(F,pack(o));}
