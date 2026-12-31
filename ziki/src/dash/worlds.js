// The six worlds: one shared floor-layer, one file per world in themes/. A world only has shapes (prefabs), a way to dress a section with them,
// a backdrop that turns with the way, and a light. See docs/DASH.md.
import * as THREE from 'three';
import {CELL,HALF,laneX,bit,WORLDS} from './path.js';
import {backdrop} from './cull.js';
import {MOODS} from '../gfx/moods.js';
import {SHIFT,phased} from '../gfx/shade.js';
import {festival,SWAP} from './themes/then.js';
import jungle from './themes/jungle.js';import forge from './themes/forge.js';import crystal from './themes/crystal.js';import sky from './themes/sky.js';import storm from './themes/storm.js';import city from './themes/city.js';
const MAKE={jungle,forge,crystal,sky,storm,city};
export function createWorldKit(ctx,env){const themes=[],K={cur:-1};
 // a world is made in many small steps (its file is a generator), so that it can grow beside the game. Whoever needs it at once gets it at once
 // a backdrop out of sight is not reckoned out in every picture; and what is far is drawn after what is near, so that hidden points cost nothing
 const rest=b=>{const f=b.updateMatrixWorld;let late=true;b.updateMatrixWorld=function(k){if(!this.visible){late=true;return;}f.call(this,k||late);late=false;};b.traverse(o=>{const m=o.material;if(o.isMesh&&m&&!m.transparent&&m.depthWrite&&m.depthTest&&!o.renderOrder)o.renderOrder=500;});};
 const making=[],theme=i=>{while(!themes[i])step(i);return themes[i];};
 function step(i){if(themes[i])return true;const m=making[i]||(making[i]={g:MAKE[WORLDS[i]](ctx,env),t:null,b:null,f:null});SHIFT.paint=!m.t;SHIFT.back=true;SHIFT.stuff=i;SHIFT.fine=env.quality!=='low'; // only what a world makes itself is repainted; the festival has its own colours
  const q=(m.b||m.f||m.g).next();SHIFT.paint=SHIFT.back=false;
  if(!q.done)return false;if(!m.t){m.t=q.value;m.f=festival(i,m.t,ctx,env);return false;}if(!m.b){const t=m.t;t.fest=q.value;t.i=i;if(!t.backdrop){themes[i]=t;return true;}t.backdrop.visible=false;env.scene.add(t.backdrop);m.b=backdrop(t.backdrop);return false;}m.t.look=q.value;rest(m.t.backdrop);themes[i]=m.t;making[i]=null;return true;}
 K.step=step;
 K.theme=theme;
 // names are 'world.name'; whoever asks for one wakes that world
 K.prefab=n=>{const i=n.indexOf('.');if(i<0)return null;const w=WORLDS.indexOf(n.slice(0,i));if(w<0)return null;const t=theme(w);let k=n.slice(i+1);if(t.prefabs[k])return t.prefabs[k];
  // name~1, ~2: the same shape, but only now or only then; name^1, ^2: a stone of the way that comes up from the deep
  const c=k.search(/[~^]/),d=c>0&&t.prefabs[k.slice(0,c)];if(!d)return null;const ph=+k[c+1],fly=k[c]==='^';return t.prefabs[k]={...d,mat:phased(d.mat,ph,fly),phase:ph,cap:fly?96:d.cap>>1||4,cast:!fly&&d.cast,loose:fly?9:(d.loose||0)+1};};
 // where there is ground: one entry per lane and cell. s0..s1 in metres from the section's start
 K.span=(S,run)=>{const L=run.P.list,p=L[L.indexOf(S)-1];return[p&&p.turn?HALF:0,S.len+(S.turn?HALF:0)];};
 let ph=0;K.phaseAt=(S,s,l)=>{for(const o of S.obs)if(o.kind==='gap'&&o.phase&&o.lanes&bit(l)&&Math.abs(S.d0+s-o.d)<o.len/2)return o.phase;return 0;};
 K.gap=(S,s,l)=>S.obs.some(o=>o.kind==='gap'&&o.lanes&bit(l)&&Math.abs(S.d0+s-o.d)<o.len/2);
 K.floor=(S,put,run,r,o)=>{const[a,b]=K.span(S,run);for(let s=a+CELL/2;s<b;s+=CELL)for(let l=0;l<3;l++){const q=K.phaseAt(S,s,l);if(K.gap(S,s,l)&&!q)continue;ph=q?3-q:0;/* a hole of one time is a floor of the other */o(s,l,K.gap(S,s-CELL,l),K.gap(S,s+CELL,l));ph=0;}};
 // THE VIEW: every 200 to 300 m, on a straight that ends in a corner, the side away from the corner opens and shows the greatest thing of the world in full:
 // a ruin now, whole then. What would stand before it is left out; the other side stays as the dark frame.
 const LOW=/^(t\.side|tile|kerb|pier|deck|under|mist|foam|embers|spores|smoke|t\.ship)/;let seen=null;
 K.view=S=>{if(S.view!==undefined)return S.view;S.view=0;if(seen&&S.d0<=seen)seen=null;if(S.kind!=='run'||Math.abs(S.turn)!==1||S.lesson||S.len<62||S.d0<60||seen&&S.d0+S.len-seen<205)return 0;seen=S.d0+S.len;return S.view=-S.turn;};
 const open=(S,put,e)=>(n,x,y,s,o)=>{const k=n.slice(n.indexOf('.')+1);if((S.world===4&&k==='t.side'||!LOW.test(k))&&s>S.len*.12&&(s>S.len+4?x*e>-24:x*e>-4.6&&(x*e>4.6||y>=0&&s>S.len*.2)))return null;return put(n,x,y,s,o);};
 K.dress=(S,put,r,run)=>{const t=theme(S.world),id=WORLDS[S.world]+'.',sw=SWAP[S.world],v=K.view(S);if(v){const w=t.fest.vista,x=v*w.x,z=S.len+w.d,o={flat:1,s:w.s,ry:-v*.38+(w.ry||0)};put(id+'t.vista1',x,w.y,z,{...o,...w.now});put(id+'t.vista2',x,w.y,z,o);put=open(S,put,v);}const p2=(n,x,y,s,o)=>{if(n.includes('.'))return put(n,x,y,s,o);if(ph)return put(id+n+'^'+ph,x,y,s,o);const w=sw[n];if(!w)return put(id+n,x,y,s,o);
   // what lies broken now stands whole then
   const h=put(id+n+'~1',x,y,s,o);if(w!==1){const[m,q]=Array.isArray(w)?w:[w,{}];put(id+m+(t.prefabs[m].phase?'':'~2'),x+(q.x||0)*Math.sign(x),y+(q.y||0),s,{...o,...q,s:(o?.s??1)*(q.s??1),...(q.c?{c:q.c}:{})});}return h;};
  t.dress(S,p2,r,run,K);t.fest.dress(S,(n,...a)=>put(id+n,...a),r,run,K);};
 K.enter=(i,s)=>{const t=theme(i);for(const q of themes)if(q&&q.backdrop)q.backdrop.visible=q===t;K.cur=i;ctx.gfx.setMood(t.mood+(K.hot?'.rage':''),s);t.enter?.();t.fest.show(K.shown);};
 // which time is to be seen: 1 now, 2 then, 3 both (while a front rolls)
 K.shown=3;K.show=b=>{K.shown=b;themes[K.cur]?.fest.show(b);};
 // the rage changes the hour of the day
 K.hot=false;K.rage=on=>{if(on===K.hot)return;K.hot=on;const t=themes[K.cur];if(t)ctx.gfx.setMood(t.mood+(on?'.rage':''),on?.7:1.6);};
 K.update=(dt,T,R,V)=>{const t=themes[K.cur];if(!t)return;if(t.backdrop){t.backdrop.rotation.y=V.root.rotation.y;}t.update?.(dt,T,R,V);t.fest.update(dt,T,R,V);};
 // the eye has moved: what of the backdrop is in the picture
 K.look=e=>themes[K.cur]?.look?.(e);
 K.dispose=()=>{for(const i in making)if(making[i])theme(+i);for(const t of themes)if(t){if(t.backdrop)env.scene.remove(t.backdrop);t.fest?.dispose();t.dispose?.();for(const k in t.prefabs){const p=t.prefabs[k];if(p.geo?.dispose)p.geo.dispose();}}};
 return K;}
