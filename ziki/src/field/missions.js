// Real things to do, away from the screen. Words live in mission-text.js.
// {id, age:'little'|'wild', colour, kind:'look'|'build'|'move'|'make'|'help'|'together', out, mins, pic, title, line, ask, asks}
//  title, line, ask: text keys. ask = the question to talk about afterwards. asks (wild) = {colour, shape, count}: what to notice.
//  levels: true for the ones that are offered. Three real changes of the challenge (m.<id>.v1 to v3) and the twist cards that fit (tw, letters of TWISTS).
//  A twist never repeats or contradicts a step or a level: no 'other hand' where a level asks for it, no judge where a taster gives points, no silence where words are the point.
//  best: how the number counts as a result: 1 more is better, -1 fewer is better, 0 it is only something to notice.
//  max: the highest number there can be, or one for each level (12 when nothing is said).
//  big: the number has no ceiling: it is set with minus and plus, up to 99, from the last best. music: the beat plays for as long as the child dances, before the phone is put away.
//  old: no longer offered, but a notebook that holds one still shows its page.
//  chore: useful and close to tidying up. At most one of these is offered on a day, whatever is swapped.
//  out: true when it needs the outdoors. pic: the name for pictures.draw().
// Rules for every one of them: nothing to buy, nothing risky (no roads, open water, heights, fire, blades, strangers), fine in any weather,
// and only somebody who really did it can answer.
import {rng} from '../core/util.js';
import {today} from '../core/save.js';
import './mission-text.js';
import './mission-more.js';
const W=(id,kind,colour,mins,out=false)=>({id,age:'wild',kind,colour,mins,out,pic:id,title:`m.${id}.t`,line:`m.${id}.l`,ask:`m.${id}.n`,asks:{colour:`m.${id}.c`,shape:`m.${id}.s`,count:`m.${id}.n`}});
const N=(id,kind,colour,mins,best,tw,more)=>({...W(id,kind,colour,mins),levels:true,best,tw,...more}),BIG={big:true},BEAT={music:true},O=(...a)=>({...W(...a),old:true});
const L=(id,kind,colour,mins,out=false)=>({id:'l.'+id,age:'little',kind,colour,mins,out,pic:'l.'+id,title:`m.l.${id}.t`,line:`m.l.${id}.l`,ask:`m.l.${id}.a`});
export const MISSIONS=[
 // sport and dance
 N('flip','move','blue',10,1,'obdkj',{max:12}),N('keepy','move','coral',10,1,'bvdhj',BIG),N('juggle','move','pink',15,1,'bdkj',BIG),N('toss','move','green',10,1,'obdjv',BIG),N('lava','move','yellow',10,-1,'hir'),N('dance8','move','violet',15,0,'wraxj',BEAT),N('crossbar','move','blue',15,1,'dvjh',{...BIG,out:true}),N('parkgolf','move','green',15,-1,'obdvp',{...BIG,out:true}),
 // the running games with real legs (the end sheets of src/rush lead here)
 N('obby','move','coral',20,-1,'hvrj',BIG),N('pulse','move','pink',5,0,'dv',BIG),N('reflex','move','yellow',5,1,'obdv',{max:12}),N('crown','move','violet',10,1,'hrbj',BIG),N('shadowtag','together','blue',10,1,'wrhn',{...BIG,out:true}),N('beasthunt','spy','yellow',15,1,'hgp',{max:8}),N('mapit','spy','green',20,0,'pgmt',BIG),N('mirror','together','coral',5,1,'xzwr',BIG),
 // building
 N('chain','build','violet',20,1,'odpv',BIG),N('catapult','build','green',15,1,'obdvj'),N('bridge','build','pink',10,1,'odplj',BIG),N('run','build','blue',20,1,'pldvj'),N('glider','build','yellow',15,1,'vdtlj',BIG),N('chalk','build','coral',20,1,'pgmsl',{out:true}),
 // spies and escapes
 N('laser','spy','coral',15,-1,'wqrih',{max:[5,8,8]}),N('code','spy','blue',15,0,'ptcm'),N('escape','spy','violet',20,1,'pgmqs',{max:[3,4,5]}),N('tray','spy','green',10,1,'hbqd'),N('signs','spy','yellow',15,0,'ptsg'),N('faces','spy','pink',15,1,'gvp',{...BIG,out:true}),N('soundmap','spy','yellow',10,1,'djn',{max:5,out:true}),
 // style, design, kitchen
 N('looks','make','pink',15,0,'pmvjli'),N('sneaker','make','blue',15,0,'comlp'),N('mix','make','coral',10,1,'plgmv'),N('chef','make','green',15,1,'tplgm',{max:3}),N('comic','make','yellow',15,0,'ctomp'),N('giant','make','violet',20,1,'cplvm',{out:true}),
 // on stage
 N('beat','show','violet',10,1,'zjbd',{...BIG,...BEAT}),N('cupsong','show','coral',10,1,'zbejd',{...BIG,...BEAT}),N('slowmo','show','green',5,1,'fpxjv',BIG),N('vanish','show','yellow',15,1,'gflo'),N('standup','show','coral',10,1,'fgrja',BIG),N('trailer','show','blue',15,1,'gwfma'),N('foley','show','pink',15,1,'opsb'),
 // friends and family
 N('mind','together','violet',5,1,'fgrj'),N('lie','together','coral',10,1,'fgrj'),N('backdraw','together','green',10,1,'oqnth'),N('shake','together','blue',10,1,'oqwxr'),N('portrait','together','yellow',10,0,'qtcm'),N('waterrun','together','blue',10,1,'rwinb',{...BIG,out:true}),N('sneak','together','pink',10,-1,'rwhng',{out:true}),
 // from the first book: only read, no longer offered
 O('bark','look','green',10,true),O('window','look','coral',5),O('tiny','look','pink',10),O('shadow','look','yellow',10),O('leaves','look','coral',10,true),O('tower','build','blue',15),O('den','build','coral',20),
 O('quiet','move','violet',5),O('balance','move','coral',5),O('beasts','move','violet',10),O('paces','move','yellow',10),O('collage','make','yellow',15),O('snack','make','green',15),O('band','make','blue',10),
 O('drawer','help','blue',15),O('thirsty','help','green',5),O('secret','help','pink',15),O('feast','help','violet',10),O('socks','help','yellow',10),O('before','together','coral',15),O('bag','together','green',10),O('clouds','together','pink',10),
 L('leaf','look','green',5),L('plant','help','green',5),L('stomp','move','green',3),
 L('shadow','look','yellow',5),L('banana','make','yellow',5),L('dance','move','yellow',3),
 L('ball','move','coral',5),L('stir','make','coral',15),L('tower','build','coral',10),
 L('cloud','look','blue',5),L('ears','look','blue',2),L('boat','together','blue',10),
 L('hug','together','pink',2),L('book','together','pink',10),L('draw','make','pink',10),
 L('den','build','violet',15),L('socks','help','violet',5),L('bed','help','violet',5),
 L('hero','move','pink',3),L('crown','make','blue',10),L('puppet','together','coral',10),L('ramp','build','yellow',10),
 L('vet','help','green',10),L('treasure','look','violet',10),L('cafe','together','blue',10),L('course','move','green',10)];
const CHORES=new Set(['drawer','socks','feast']);for(const m of MISSIONS)m.chore=CHORES.has(m.id);
export const KINDS=['move','build','spy','make','show','together','look','help'];
export const mission=id=>MISSIONS.find(m=>m.id===id)||null;
export const forAge=age=>MISSIONS.filter(m=>m.age===age&&!m.old);
// Three different ones for a day: other kinds, other colours, at most one that needs the outdoors, the least used first.
// journal: finds ({id}) or plain ids. round: 1, 2, ... gives another three on the same day. only: a kind, or 'out': three of that sort, and the next three after them.
export const sort=(age,only)=>forAge(age).filter(m=>only==='out'?m.out:m.kind===only);
export function pick(age,journal=[],day=today(),round=0,only=null){
 const last=new Map();(journal||[]).forEach((e,i)=>{const id=typeof e==='string'?e:e?.id;if(id)last.set(id,i+1);});
 const n=(journal||[]).length+1,r=rng(age+day),all=forAge(age).map(m=>({m,k:r()+(last.has(m.id)?1+last.get(m.id)/n:0)})).sort((a,b)=>a.k-b.k).map(o=>o.m),out=[];
 if(only){const f=new Set(sort(age,only)),l=all.filter(m=>f.has(m));return l.slice(0,3).map((_,i)=>l[(round*3+i)%l.length]);}
 let chore=(journal||[]).some(e=>e&&e.day===day&&CHORES.has(e.id))?'done':null;
 const take=pool=>{const got=[];for(const strict of[2,1,0])for(const m of pool){if(got.length===3)return got;if(got.includes(m))continue;
  if(got.some(o=>o.kind===m.kind)&&strict>0)continue;if(got.some(o=>o.colour===m.colour)&&strict>1)continue;if(m.out&&got.some(o=>o.out))continue;if(m.chore&&chore&&chore!==m.id)continue;if(m.chore)chore=m.id;got.push(m);}return got;};
 const open=l=>l.filter(m=>!m.chore||!chore||chore===m.id);let pool=all;
 for(let i=0;i<=round;i++){pool=open(pool);if(pool.length<3){const rest=pool;pool=[...rest,...open(all).filter(m=>!rest.includes(m))];}let g=take(pool);if(g.length<3)g=[...g,...take(open(all).filter(m=>!g.includes(m)&&!(m.out&&g.some(o=>o.out))))].slice(0,3);out.splice(0,3,...g);pool=pool.filter(m=>!g.includes(m));}
 return out;}
// what this child did before on one level: {n: best number, done: it worked at least once, times}. Read from the notebook, so a page taken out counts no more.
export function own(journal,id,level,but=null){const m=mission(id),l=(journal||[]).filter(e=>e!==but&&e.id===id&&e.level===level),n=l.map(e=>e.count).filter(n=>n!=null);
 return{times:l.length,done:l.some(e=>e.result==='yes'),n:m?.best&&n.length?(m.best>0?Math.max(...n):Math.min(...n)):null};}
