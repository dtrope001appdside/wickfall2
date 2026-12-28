import * as THREE from 'three';
import { DRIVERS,VEHICLES,WHEELS,GLIDERS,TRACKS,ARENA,CUPS,CLASSES,ITEMS } from './data.js';
import { Track } from './track.js';
import { Sim } from './sim.js';
import { Input } from './input.js';
import { buildWorld } from './scenery.js';
import { buildRacer, buildCometForm } from './models.js';
import { FX, makeItemMesh, makeInstanced } from './fx.js';
import { Post } from './post.js';
import { GameAudio } from './audio.js';
import { UI } from './ui.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z), clamp=(x,a,b)=>x<a?a:x>b?b:x, damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)), pick=a=>a[Math.floor(Math.random()*a.length)];
const coarse=matchMedia('(pointer:coarse)').matches, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const canvas=document.getElementById('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
renderer.toneMapping=THREE.NoToneMapping; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap; renderer.info.autoReset=false; renderer.autoClear=false;
const q=new URLSearchParams(location.search);
const autoQ=()=>{ if(coarse)return Math.min(innerWidth,innerHeight)>700?1:0; return (navigator.hardwareConcurrency||4)>=8?2:1; };
let settings, quality, post, resScale=1;

const audio=new GameAudio();
let scene=new THREE.Scene(), world=null, track=null, fx=null, sim=null, G=null; // G = everything belonging to the running race
const cams=[0,1].map(()=>{const c=new THREE.PerspectiveCamera(64,1,.3,2600);c.dir=V(0,0,1);c.upv=V(0,1,0);c.pos=V(0,0,0);c.shake=0;c.fovV=64;return c;});
let mode='menu', paused=false, menuT=0, timeScale=1, slowT=0, preview=null, wantPreview=null;
const p2={boost:0,danger:0,flash:0,hurt:0,ash:0};
const post0={t:0,dt:0,boost:0,danger:0,flash:0,hurt:0,ash:0,theme:'volcano',views:1};

// phones: go fullscreen and sideways when a race is started by a tap (quietly ignored where not allowed), and buzz on impact
function goMobile(){ if(!coarse)return; try{ const e=document.documentElement,f=document.fullscreenElement?Promise.resolve():(e.requestFullscreen?.({navigationUI:'hide'})||Promise.reject()); f.then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{}); }catch{} }
const buzz=p=>{ if(coarse&&settings.shake>0)try{navigator.vibrate?.(p);}catch{} };
let wake=null; const keepAwake=()=>{ if(coarse&&!wake)navigator.wakeLock?.request('screen').then(w=>{wake=w;w.addEventListener('release',()=>{wake=null;});}).catch(()=>{}); };
// ---------- UI wiring
const ui=new UI(document.getElementById('ui'),{
  onStart:cfg=>{goMobile();keepAwake();startGame(cfg);}, onPause:()=>{ if(mode==='race'&&!paused&&sim?.state!=='grid')doPause(); }, onPreview:p=>{wantPreview=p;}, onSettings:applySettings, onPauseAction:pauseAction, onResultsNext:()=>nextAfterResults(), onSound:n=>audio.play(n,{vol:.7}),
  onUnlockAudio:()=>{ audio.unlock().then(()=>{ applySettings(ui.settings); if(mode==='menu')audio.music('menu'); }).catch(()=>{}); } });
const input=new Input({ isMenu:()=>ui.menuOpen, onNav:(d,p)=>ui.nav(d,p), onPause:()=>{ if(mode==='race'&&!paused)doPause(); } });
function applySettings(s){ settings=s; audio.setVolumes({master:s.master,music:s.music,sfx:s.sfx}); const nq=s.quality==='auto'?(q.has('q')?+q.get('q'):autoQ()):+s.quality; if(nq!==quality){ quality=nq; post?.dispose?.(); post=new Post(renderer,quality); resScale=1; resize(); } }
function resize(){ const w=innerWidth,h=innerHeight,cap=q.has('dpr')?+q.get('dpr'):[1.25,1.5,2][quality], d=Math.min(devicePixelRatio||1,cap)*resScale; renderer.setPixelRatio(d); renderer.setSize(w,h,false); post.setSize(w,h,d); }
applySettings(ui.settings); addEventListener('resize',resize);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();}); canvas.addEventListener('webglcontextrestored',()=>location.reload());
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&mode==='race'&&!paused&&sim?.state==='race')doPause(); });

// ---------- worlds
function dropWorld(){ endRaceObjects(); fx?.dispose(); world?.dispose(); fx=world=null; scene.traverse(o=>{o.geometry?.dispose?.();}); scene=new THREE.Scene(); }
function loadWorld(spec,mirror){ if(world&&track.spec===spec&&track.mirror===mirror&&world.q===quality){ endRaceObjects(); track.collapsed=0; world.setCollapse(0); fx.clear(); return; }
  dropWorld(); track=new Track(spec,{mirror}); world=buildWorld(track,scene,renderer,quality); world.q=quality; fx=new FX(scene,quality); post0.theme=spec.theme; fx.setTheme?.(spec.theme); }
const nextFrame=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
async function toMenu(first){ mode='menu'; const go=async()=>{ dropGame(); loadWorld(TRACKS[first?0:Math.floor(Math.random()*TRACKS.length)],false); await nextFrame(); };
  if(first)await go(); else await ui.wipe(go); ui.showTitle(); audio.music('menu'); audio.setIntensity(.3); }
function dropGame(){ endRaceObjects(); G=null; sim=null; audio.stopEngines(); audio.maw(0); audio.wind(0); ui.hudEnd(); ui.touchVisible(false); }

// ---------- game flow
let run=null; // {cfg, cup, index, points}
const rndCfg=(d)=>({driver:d.id,vehicle:pick(VEHICLES).id,wheel:pick(WHEELS).id,glider:pick(GLIDERS).id});
async function startGame(cfg){
  cfg={laps:3,classId:'blaze',items:'all',players:1,mirror:false,track:0,...cfg}; if(['trial','roam'].includes(cfg.mode))cfg.players=1;
  const humans=cfg.p.slice(0,cfg.players), n=cfg.mode==='trial'||cfg.mode==='roam'?humans.length:cfg.mode==='battle'?8:12;
  const pool=DRIVERS.filter(d=>!humans.some(h=>h.driver===d.id)).sort(()=>Math.random()-.5);
  const field=[]; for(let i=0;i<n-humans.length;i++)field.push({cfg:rndCfg(pool[i%pool.length]),player:-1,skill:clamp(1-i*.045,.55,1)});
  humans.forEach((h,i)=>field.push({cfg:h,player:i,skill:.9}));
  run={cfg,field,index:0,points:field.map(()=>0),cup:cfg.mode==='gp'?CUPS.find(c=>c.id===cfg.cup)||CUPS[0]:null}; await startRace(); }
async function startRace(){ const {cfg,cup,field}=run; mode='loading'; paused=false;
  await ui.wipe(async()=>{ preview=dispose(preview); const spec=cfg.mode==='battle'?ARENA:TRACKS[cup?cup.tracks[run.index]:cfg.track]; const mirror=cup?cup.mirror:!!cfg.mirror; dropGame(); ui.hideMenus(); loadWorld(spec,mirror);
    // grid order: humans start at the back in race one, then by reverse standings
    let order=field.map((_,i)=>i); if(cfg.mode==='gp'&&run.index)order.sort((a,b)=>run.points[b]-run.points[a]); if(cfg.mode==='maw'){ const hu=order.splice(-cfg.players); order.splice(5,0,...hu); } G=buildRace(cfg,order,spec); await nextFrame(); });
  mode='race'; post0.views=cfg.players; const T=track.spec; audio.music(T.arena?'battle':T.theme); audio.setIntensity(.2);
  G.intro=q.has('nointro')?0:4.6; if(G.intro)ui.intro({track:T.name,sub:T.sub,mode:{gp:'Grand Prix',quick:'Quick Race',maw:'The Maw',battle:'Battle',trial:'Time Trial',roam:'Free Drive'}[cfg.mode],line:cup?`${cup.name}, race ${run.index+1} of ${cup.tracks.length}`:cfg.mode==='maw'?'Do not be last.':cfg.mode==='battle'?'Break every core but yours.':`${cfg.laps} laps, ${CLASSES.find(c=>c.id===cfg.classId).name} class`});
  else begin(); }
function begin(){ const {cfg}=run; ui.hudStart({mode:cfg.mode,laps:sim.laps,views:cfg.players,track,racers:sim.karts.map(k=>({id:k.id,name:k.driver.name,color:k.driver.c[0],driver:k.cfg.driver,player:k.player})),theme:track.spec.theme}); ui.touchVisible(coarse||q.has('touch')); input.clear(); sim.countdown(); }
const ghostKey=()=>`rr_ghost_${track.spec.id}_${run.cfg.classId}_${track.mirror?1:0}_${run.cfg.laps}`;
function buildRace(cfg,order,spec){
  sim=new Sim({track,mode:cfg.mode,classId:cfg.classId,laps:cfg.laps,items:cfg.items,racers:order.map(i=>run.field[i]),emit:onEvent}); const g={order,cfg,views:[],ks:[],proj:new Map(),met:new Map(),t:0,endT:0,mood:{intensity:0,maw:null},rec:[],recT:0,ghost:null};
  for(const k of sim.karts){ if(k.player>=0){k.assist=settings.assist;k.auto=settings.autoAccel;g.views[k.player]=k;} const m=buildRacer(k.driver,k.cfg.vehicle,k.cfg.wheel,k.cfg.glider,k.player>=0?(quality>1&&cfg.players===1?3:quality):Math.min(quality,1)); scene.add(m.group); m.headlights?.(spec.theme==='city');
    const o={k,m,pos:V(),fwd:V(0,0,1),up:V(0,1,0),right:V(),lean:0,pitch:0,dead:0,st:{},fxT:Math.random()}; g.ks.push(o); }
  g.boxes=makeInstanced('itembox',Math.max(1,sim.boxes.length)); g.coins=makeInstanced('coin',Math.max(1,sim.coins.length)); for(const i of [g.boxes,g.coins]){ i.mesh.frustumCulled=false; scene.add(i.mesh); }
  g.put=(inst,list,h,sc)=>list.forEach((b,i)=>{ track.frame(b.s,F); inst.set(i,P.copy(F.pos).addScaledVector(F.right,b.lat).addScaledVector(F.up,h),F.up,b.off>0?0.0001:sc); });
  g.put(g.boxes,sim.boxes,1.25,1); g.put(g.coins,sim.coins,.75,1);
  if(cfg.mode==='trial'){ try{ const d=JSON.parse(localStorage.getItem(ghostKey())||'null'); if(d&&d.f?.length>10){ const m=buildRacer(DRIVERS.find(x=>x.id===d.cfg.driver),d.cfg.vehicle,d.cfg.wheel,d.cfg.glider,0); m.group.traverse(o=>{ if(o.material){ const c=o.material.clone(); c.transparent=true;c.opacity=.3;c.depthWrite=false;o.material=c;o.castShadow=false; } }); scene.add(m.group); g.ghost={d,m,i:0}; } }catch{} }
  g.views.forEach((k,i)=>{ const o=g.ks.find(o=>o.k===k); place(o,0); cams[i].outT=0;cams[i].watch=null; cams[i].dir.copy(o.fwd);cams[i].upv.copy(o.up);cams[i].pos.copy(o.pos).addScaledVector(o.fwd,-7).addScaledVector(o.up,3); });
  return g; }
function dispose(o){ if(!o)return null; o.dispose?.(); (o.group||o).removeFromParent(); return null; }
function endRaceObjects(){ if(!G)return; for(const o of G.ks){dispose(o.m);o.comet?.removeFromParent();o.shell?.removeFromParent();} for(const m of G.proj.values())m.removeFromParent(); for(const m of G.met.values())m.removeFromParent(); if(G.ghost)dispose(G.ghost.m); G.boxes.mesh.removeFromParent();G.coins.mesh.removeFromParent(); G=null; }
function doPause(){ paused=true; audio.stopEngines(); ui.showPause(); }
function pauseAction(a){ paused=false; input.clear(); if(a==='restart'){ if(run.cup&&run.index){} startRace(); } else if(a==='quit'){ run=null; toMenu(); } else ui.touchVisible(coarse||q.has('touch')); }
const fmtBest=()=>`${track.spec.id}_${run.cfg.classId}`;
function finishRace(){ const {cfg,cup}=run, ord=sim.order, me=G.views[0]; audio.stopEngines(); audio.maw(0); audio.wind(0); ui.hudEnd(); ui.touchVisible(false); let best=false;
  if(['quick','gp','trial'].includes(cfg.mode)&&me.finished&&!track.mirror){ const b=ui.save.best[fmtBest()], lap=Math.min(...me.laps), full=sim.laps===3; if(full&&(!b||!b.time||me.time<b.time)||!b||lap<b.lap){ best=true; ui.save.best[fmtBest()]={time:full?Math.min(me.time,b?.time||1e9):b?.time??null,lap:Math.min(lap,b?.lap||1e9)}; ui.saveProgress(); } }
  if(cfg.mode==='trial'&&me.finished){ try{ const old=JSON.parse(localStorage.getItem(ghostKey())||'null'); if(!old||me.time<old.time){ best=true; localStorage.setItem(ghostKey(),JSON.stringify({time:me.time,cfg:me.cfg,f:G.rec})); } }catch{} }
  ord.forEach(k=>{ k.fi=G.order[k.id]; }); if(cfg.mode==='gp')ord.forEach(k=>{run.points[k.fi]+=k.pts;}); const last=!cup||run.index>=cup.tracks.length-1;
  let rows=ord.map((k,i)=>({pos:i+1,name:k.driver.name,driver:k.cfg.driver,time:cfg.mode==='battle'?null:k.estTime,points:cfg.mode==='gp'?k.pts:null,total:cfg.mode==='gp'?run.points[k.fi]:cfg.mode==='battle'?k.score:null,gain:cfg.mode==='gp'?k.pts:null,player:k.player}));
  const top=ord.find(k=>k.player>=0), pos=ord.indexOf(top)+1, who=G.views.length>1?`P${top.player+1}: `:''; audio.music('results'); audio.play(pos<=3?'finish_win':'finish_lose');
  run.pending={last,rows}; ui.results({title:who+(cfg.mode==='maw'?(pos===1?'Last one standing':'Devoured'):cfg.mode==='battle'?(pos===1?'Unbroken':'Broken'):`Finished ${ord$(pos)}`),rows,mode:cfg.mode,final:false,trophy:0,trackName:track.spec.name,best,nextLabel:cup?(last?'Final standings':'Next race'):'Continue'}); mode='results'; }
const ord$=n=>n+(['th','st','nd','rd'][(n%100>>3^1&&n%10)]||'th');
function nextAfterResults(){ if(!run)return toMenu(); const {cup,pending,cfg}=run; if(cup&&!pending.last){ run.index++; return startRace(); }
  if(cup&&!run.final){ run.final=true; const st=run.field.map((f,i)=>({f,p:run.points[i]})).sort((a,b)=>b.p-a.p); const pos=st.findIndex(x=>x.f.player>=0)+1, trophy=pos<=3?4-pos:0; if(trophy){ const key=cup.id+'_'+cfg.classId; ui.save.trophies[key]=Math.max(ui.save.trophies[key]||0,trophy); ui.saveProgress(); }
    audio.play(trophy?'finish_win':'finish_lose'); ui.results({title:trophy===3?'Champion':`${ord$(pos)} overall`,rows:st.map((x,i)=>({pos:i+1,name:DRIVERS.find(d=>d.id===x.f.cfg.driver).name,driver:x.f.cfg.driver,time:null,points:undefined,total:x.p,gain:0,player:x.f.player})),mode:'gp',final:true,trophy,trackName:cup.name,best:false,nextLabel:'Finish'}); return; }
  run=null; toMenu(); }

// ---------- simulation events to sight and sound
const F={pos:V(),tan:V(),right:V(),up:V(),hw:0,kap:0,kapN:0,grav:0},P=V(),P2=V(),P3=V(),VEL=V(),BX=V(),M4=new THREE.Matrix4(),Q4=new THREE.Quaternion();
const kv=k=>G.ks[k.id]; const mineK=k=>k.player>=0; const camOf=k=>cams[k.player];
function heard(pos){ let b=1e9; for(let i=0;i<G.views.length;i++)b=Math.min(b,cams[i].position.distanceTo(pos)); return clamp(1.15-b/80,0,1); }
function pan(pos){ if(G.views.length>1)return 0; P3.copy(pos).project(cams[0]); return P3.z<1?clamp(P3.x*.7,-1,1):0; }
function sfx(n,k,vol=1,rate){ const o=kv(k), v=mineK(k)?1:heard(o.pos)*.6; if(v>.03)audio.play(n,{vol:v*vol,pan:mineK(k)?0:pan(o.pos),rate}); }
function shake(k,a){ if(mineK(k))camOf(k).shake=Math.max(camOf(k).shake,a*settings.shake*(calm?.25:1)); }
const slow=(s,t)=>{ if(G.views.length===1&&!calm){timeScale=s;slowT=t;} };
function onEvent(type,d){ if(!G)return; const k=d.k, o=k&&kv(k), me=k&&mineK(k);
  switch(type){
    case 'count': ui.countdown(d.n); audio.play(d.n?'countdown':'go'); if(!d.n)audio.setIntensity(.45); break;
    case 'burnout': if(me)ui.toast('Flooded the engine',k.player); for(let i=0;i<8;i++)fx.tireSmoke(o.pos,VEL.set((Math.random()-.5)*4,2,(Math.random()-.5)*4)); break;
    case 'hop': sfx('hop',k,.6); break;
    case 'tier': sfx('drift'+d.tier,k,.9); break;
    case 'turbo': if(me)buzz(15*d.tier); sfx('turbo',k,.6+.15*d.tier,.9+.1*d.tier); if(me)camOf(k).kick=1; break;
    case 'boost': sfx('boost',k,d.why==='slip'?.5:.8); if(me){ camOf(k).kick=1; if(d.why==='start')ui.toast('Perfect start',k.player); if(d.why==='slip')ui.toast('Slipstream',k.player); } break;
    case 'trick': o.trickDir=Math.floor(Math.random()*4); sfx('trick',k); break;
    case 'glide': sfx('glide',k); break; case 'launch': sfx('hop',k,.8,.8); break;
    case 'land': if(d.hard>7||d.k.boost>.8){ sfx('land',k,clamp(d.hard/18,.3,1)); shake(k,clamp(d.hard/40,.05,.35)); for(let i=0;i<4;i++)fx.dust(o.pos,VEL.set((Math.random()-.5)*7,1.5,(Math.random()-.5)*7),track.spec.palette.road); } break;
    case 'rail': sfx('rail',k); break; case 'coin': sfx('coin',k,.6,1+k.coins*.04); if(me)fx.pickup(o.pos,'#ffb03a'); break;
    case 'box': sfx('itembox',k); break; case 'boxHit': track.world(d.b.s,d.b.lat,1.2,P); fx.pickup(P,'#ffd9a0'); break;
    case 'got': if(me)audio.play('item_get'); break;
    case 'use': sfx(d.item.startsWith('surge')?'boost':d.item==='mine'?'mine':'throw',k); break;
    case 'wall': if(d.hard){ if(me)buzz(40); sfx('bump',k,1); shake(k,.35); } fx.crash(P.copy(o.pos).addScaledVector(o.right,-d.push*.9).addScaledVector(o.up,.4),P2.copy(o.right).multiplyScalar(d.push)); break;
    case 'bump': { const A=kv(d.a),B=kv(d.b); P.copy(A.pos).lerp(B.pos,.5).addScaledVector(A.up,.5); fx.crash(P,A.up); const p=mineK(d.a)?d.a:mineK(d.b)?d.b:null; if(p){audio.play('bump',{vol:.7});shake(p,.16);} } break;
    case 'near': if(me){ audio.play('nearmiss',{vol:.8}); ui.toast(d.what==='hazard'?'Cheated death':'Near miss',k.player); } break;
    case 'nerveFull': if(me){ audio.play('core',{vol:.6}); ui.toast('Overdrive ready',k.player); } break;
    case 'overdrive': if(me)buzz([20,20,60]); sfx('overdrive',k); if(me){ camOf(k).kick=1.4; ui.banner('Overdrive','Ram anything','good',k.player); } fx.shockRing(o.pos,o.up,7,'#ff5a1f'); break;
    case 'hit': { const big=d.kind!=='mine'&&d.kind!=='shard'&&d.kind!=='ram'; fx.explosion(P.copy(o.pos).addScaledVector(o.up,.7),big?4.5:2.4,ITEMS[d.kind]?.color||'#ff7a2a'); sfx('hit',k); sfx('explosion',k,big?1:.6); shake(k,big?1:.6); if(me){ buzz([60,40,90]); (k.player?p2:post0).hurt=1; slow(.35,.16); ui.toast(d.by&&d.by!==k?'Hit by '+d.by.driver.name:'Caught in the open',k.player);} if(d.by&&mineK(d.by)&&d.by!==k){ ui.toast('Hit '+k.driver.name,d.by.player); } } break;
    case 'shrug': sfx('shield',k,.7); break; case 'block': sfx('shield',k); if(me)ui.toast('Blocked',k.player); break;
    case 'nova': fx.shockRing(o.pos,o.up,16,'#48e0ff'); fx.explosion(o.pos,2,'#48e0ff'); sfx('explosion',k,.8,1.3); shake(k,.4); break;
    case 'aegis': sfx('shield',k); break; case 'comet': sfx('overdrive',k); fx.explosion(o.pos,4,'#ff7ad9'); break;
    case 'null': audio.play('null'); post0.flash=calm?.3:.8; for(const x of G.ks)if(x.k.stall>0)fx.electric(x.pos); G.views.forEach((v,i)=>{ if(v.stall>0)ui.banner('Nullwave',k.driver.name+' cut your engine','bad',i); }); break;
    case 'ash': audio.play('null',{vol:.5,rate:.6}); for(const x of G.ks)if(x.k.ash>0){fx.ash(x.pos); if(mineK(x.k))ui.toast('Ashcloud from '+k.driver.name,x.k.player);} break;
    case 'steal': if(me)ui.toast('Stole '+ITEMS[d.item].name,k.player); if(mineK(d.from))ui.toast(k.driver.name+' took your item',d.from.player); sfx('item_get',k); break;
    case 'meteorWarn': { const m=makeItemMesh('kingfallMarker'); scene.add(m); G.met.set(k.id,m); audio.play('meteor_warn',{vol:me?1:.4}); if(me)ui.banner('Kingfall','Called by '+d.by.driver.name,'bad',k.player); P.copy(o.pos).add(P2.set(30,130,-40)); fx.meteor(P,P2.copy(o.pos).addScaledVector(o.fwd,k.v*2.4),2.6); break; }
    case 'meteor': { G.met.get(k.id)?.removeFromParent(); G.met.delete(k.id); fx.explosion(o.pos,9,'#ff4a1f'); fx.shockRing(o.pos,o.up,18,'#ff6a2a'); sfx('meteor',k,1.2); G.views.forEach(v=>shake(v,heard(o.pos)*1.2)); if(me)post0.flash=.7; break; }
    case 'blast': { track.world(d.p.s,d.p.lat,.8,P); fx.explosion(P,7,'#ffd23e'); fx.shockRing(P,track.frame(d.p.s,F).up,11,'#ffd23e'); const h=heard(P); if(h)audio.play('explosion',{vol:h,pan:pan(P)}); G.views.forEach(v=>shake(v,h*.6)); break; }
    case 'pop': case 'ricochet': { track.world(d.p.s,d.p.lat,.8,P); fx.pickup(P,ITEMS[d.p.type]?.color||'#fff'); const h=heard(P); if(h>.1)audio.play('bump',{vol:h*.5,pan:pan(P),rate:1.5}); break; }
    case 'fall': sfx('fall',k); if(track.spec.theme==='ruins')fx.spray(o.pos,VEL.set(0,12,0)); break;
    case 'respawn': sfx('respawn',k); fx.shockRing(o.pos,o.up,4,'#8ff0ff'); if(me){ const c=camOf(k); place(o,0); c.dir.copy(o.fwd);c.upv.copy(o.up); } break;
    case 'lap': if(me&&sim.mode!=='roam'){ if(d.lap===sim.laps){} else { ui.banner(sim.mode==='maw'?'Still running':`Lap ${d.lap}`,time(d.time),'lap',k.player); audio.play('lap'); } } break;
    case 'collapse': buzz([80,60,80,60,160]); audio.finalLap(); audio.play('crumble'); audio.play('warn'); G.views.forEach((v,i)=>{ui.banner('Final lap','The road is coming apart','final',i);shake(v,.8);}); audio.setIntensity(1); break;
    case 'finish': if(me){ ui.finish(k.player,d.pos); audio.play('final'); G.endT=0; slow(.35,.7); for(let i=0;i<3;i++)fx.confetti(P.copy(o.pos).addScaledVector(o.fwd,8+i*4).addScaledVector(o.up,3)); } break;
    case 'out': if(d.why==='maw'){ fx.explosion(o.pos,6,'#8a5cff'); audio.play('knocked',{vol:me?1:.6}); } else { fx.explosion(o.pos,5,'#ff4a1f'); sfx('knocked',k); } if(me){ ui.banner(d.why==='maw'?'The Maw has you':'Out',ord$(d.pos)+' place','bad',k.player); shake(k,1.4); } else G.views.forEach((v,i)=>ui.toast(k.driver.name+(d.why==='maw'?' was devoured':' is out'),i)); break;
    case 'core': sfx('core',k); if(me)ui.banner(k.cores?k.cores+(k.cores>1?' cores left':' core left'):'Broken',d.by?'Hit by '+d.by.driver.name:'','bad',k.player); break;
    case 'lastCall': G.views.forEach((v,i)=>{ if(!v.finished)ui.banner('30 seconds','Finish or be placed where you stand','warn',i); }); break;
    case 'lunge': audio.play('warn'); audio.play('thunder',{vol:.8}); G.views.forEach((v,i)=>{ui.banner('The Maw lunges',v===d.last?'You are last. Move.':d.last.driver.name+' is last','warn',i);}); break;
    case 'pos': if(me)audio.play(d.to<d.from?'ui_ok':'ui_back',{vol:.35}); break;
    case 'end': G.endT=.001; break;
  } }
const time=t=>`${Math.floor(t/60)}:${(t%60).toFixed(2).padStart(5,'0')}`;

// ---------- placing karts in the world
function place(o,dt){ const k=o.k; track.frame(k.s,F); const bump=k.air||k.rail?0:Math.sin(k.prog*2.1+k.id)*.012*clamp(k.v/20,0,1); o.pos.copy(F.pos).addScaledVector(F.right,k.lat).addScaledVector(F.up,k.h+bump); o.up.copy(F.up); const a=k.th+k.yaw*(k.air&&!k.glide?.8:1); o.dirA=k.th; o.right.copy(F.right);
  o.travel=(o.travel||V()).copy(F.tan).multiplyScalar(Math.cos(k.th)).addScaledVector(F.right,Math.sin(k.th)); 
  const sa=0; // the model plays its own hit spin and tricks
  o.fwd.copy(F.tan).multiplyScalar(Math.cos(a+sa)).addScaledVector(F.right,Math.sin(a+sa)); 
  let rs=0; for(const r of track.ramps){const d=track.delta(k.s,r.s,1);if(!k.air&&d<r.len&&Math.abs(k.lat-r.lat)<r.w/2)rs=Math.atan(1.5*r.h/r.len*Math.sqrt(d/r.len));}
  o.pitch=damp(o.pitch,k.air?clamp(k.vh*.028,-.4,.35):rs,k.air?5:12,dt); o.lean=damp(o.lean,k.glide?k.steerV*.5:k.drift?-k.drift*.05+k.steerV*.02:k.steerV*-.035,6,dt);
  BX.crossVectors(o.up,o.fwd).normalize(); M4.makeBasis(BX,o.up,o.fwd); const g=o.m.group; g.quaternion.setFromRotationMatrix(M4); Q4.setFromAxisAngle(BX.set(1,0,0),-o.pitch); g.quaternion.multiply(Q4); Q4.setFromAxisAngle(BX.set(0,0,1),o.lean); g.quaternion.multiply(Q4); g.position.copy(o.pos); }
const tierHex=['#ffffff','#48c8ff','#ff9a1f','#ff3fd0'];
function drawKart(o,dt){ const k=o.k,m=o.m,st=o.st; place(o,dt); let vis=!(k.respawn>.35); if(k.out){ o.dead+=dt; vis=false; } if(k.inv>0&&k.spin<=0&&!(k.aegis>0||k.comet>0)&&k.respawn<=0)vis=vis&&(sim.t*14%2<1.45);
  const comet=k.comet>0; if(comet&&!o.comet){o.comet=buildCometForm();scene.add(o.comet);} if(o.comet){o.comet.visible=comet&&!k.out; if(comet){o.comet.position.copy(o.pos);o.comet.quaternion.copy(m.group.quaternion);o.comet.userData.update?.(dt,sim.t);}}
  m.group.visible=vis&&!comet; if(k.aegis>0&&!o.shell){o.shell=makeItemMesh('aegisShell');scene.add(o.shell);} if(o.shell){o.shell.visible=k.aegis>0&&(k.aegis>1.2||sim.t*10%2<1)&&vis;if(o.shell.visible){o.shell.position.copy(o.pos).addScaledVector(o.up,.8);o.shell.userData.setPower?.(clamp(k.aegis/1.5,0,1));o.shell.userData.update?.(dt,sim.t);}}
  if(k.out)return; const near=G.views.reduce((a,v,i)=>Math.min(a,cams[i].position.distanceTo(o.pos)),1e9); if(near>260){m.group.visible=false;return;} if(k.player<0&&G.views.length===1&&near<3.6)m.group.visible=false;
  Object.assign(st,{speed:k.v,steer:k.steerV,drift:k.drift,boost:k.boost>0||k.over>0?1:0,air:k.air,glide:k.glide,spin:k.spin>0?1-k.spin/k.spinDur:0,hurt:k.spin>0,charge:k.tier,look:!!k.in.look&&mineK(k),trick:k.trick,trickDir:o.trickDir||0,aegis:k.aegis>0,shrunk:k.stall>0,t:sim.t}); m.update(dt,st);
  if(near>110||!vis)return; o.fxT-=dt; const tick=o.fxT<=0; if(tick)o.fxT=near<30?.016:.05;
  VEL.copy(o.travel).multiplyScalar(-Math.max(2,k.v*.25)); const wheel=(i)=>P.copy(m.rearWheels[i]).applyMatrix4(m.group.matrixWorld);
  if(vis&&(k.drift||k.spin>0)&&!k.air){ m.group.updateMatrixWorld(); for(let i=0;i<2;i++){ wheel(i); fx.skid(k.id*2+i,P,o.right,true); if(tick){ if(k.tier)fx.driftSpark(P,VEL,k.tier); else if(Math.random()<.5)fx.tireSmoke(P,VEL); } } } else {fx.skid(k.id*2,o.pos,o.right,false);fx.skid(k.id*2+1,o.pos,o.right,false);}
  if(tick&&(k.boost>0||k.over>0||comet)){ m.group.updateMatrixWorld(); for(const e of m.exhausts){P.copy(e).applyMatrix4(m.group.matrixWorld); P2.copy(o.travel).multiplyScalar(k.v*.82); fx.boostFlame(P,P2,k.over>0?1.5:1);} }
  if(k.boost>0||k.over>0||k.glide||comet){ m.group.updateMatrixWorld(); for(let i=0;i<2;i++){wheel(i);P.addScaledVector(o.up,k.glide?.9:.35);fx.trail(k.id*2+i,P,k.over>0?'#ff4a1f':comet?'#ff7ad9':k.glide?'#e8f6ff':k.driver.c[2],k.glide?.1:.22);} }
  if(tick&&!k.air&&k.v>14){ if(Math.abs(k.lat)>track.hwAt(k.s)+.2)fx.dust(o.pos,VEL,track.spec.palette.road); else if(track.spec.theme==='city'&&near<45&&Math.random()<.5){fx.spray(o.pos,VEL);} else if(track.spec.theme==='ice'&&Math.random()<.35)fx.dust(o.pos,VEL,'#e8f4ff'); }
  if(k.rail&&tick){fx.crash(o.pos,o.up);} if(tick&&k.ash>0&&near<60)fx.ash(o.pos); if(k.stall>0&&Math.random()<dt*6)fx.electric(P.copy(o.pos).addScaledVector(o.up,.8)); }
function drawWorldItems(dt){ G.boxes.update(sim.t); G.coins.update(sim.t); if((G.frame=(G.frame||0)+1)%2){ } 
  sim.boxes.forEach((b,i)=>{ const off=b.off>0; if(b._o!==off){ b._o=off; track.frame(b.s,F); G.boxes.set(i,P.copy(F.pos).addScaledVector(F.right,b.lat).addScaledVector(F.up,1.25),F.up,off?.0001:1); } }); sim.coins.forEach((b,i)=>{ const off=b.off>0; if(b._o!==off){ b._o=off; track.frame(b.s,F); G.coins.set(i,P.copy(F.pos).addScaledVector(F.right,b.lat).addScaledVector(F.up,.75),F.up,off?.0001:1); } });
  const seen=G.seen||(G.seen=new Set()); seen.clear(); const put=(key,type,s,lat,h,th)=>{ seen.add(key); let m=G.proj.get(key); if(!m){m=makeItemMesh(type);scene.add(m);G.proj.set(key,m);} track.frame(s,F); m.position.copy(F.pos).addScaledVector(F.right,lat).addScaledVector(F.up,h); P2.copy(F.tan).multiplyScalar(Math.cos(th)).addScaledVector(F.right,Math.sin(th)); BX.crossVectors(F.up,P2).normalize(); M4.makeBasis(BX,F.up,P2); m.quaternion.setFromRotationMatrix(M4); m.userData.update?.(dt,sim.t); return m; };
  for(const p of sim.proj){ put(p.id,p.type,p.s,p.lat,p.h,p.th); if(p.type==='stalker'||p.type==='shard')fx.trail(100+p.id%60,P.copy(G.proj.get(p.id).position),ITEMS[p.type].color,.25); }
  for(const o of G.ks){ const k=o.k; if(k.item==='shard3'&&!k.out)for(let i=0;i<k.itemN;i++){ const a=sim.t*4.5+i*2.094; put('o'+k.id+'_'+i,'shard',k.s+Math.cos(a)*1.9,k.lat+Math.sin(a)*1.9,k.h+.6,a+Math.PI/2); } if(sim.mode==='battle'&&!k.out)for(let i=0;i<k.cores;i++)put('c'+k.id+'_'+i,'core',k.s-.4*Math.cos(k.th),k.lat+(i-(k.cores-1)/2)*.6,k.h+2.7+Math.sin(sim.t*3+i)*.08,k.th); }
  for(const [key,m] of G.proj)if(!seen.has(key)){ m.removeFromParent(); m.userData.dispose?.(); G.proj.delete(key); }
  for(const [id,m] of G.met){ const o=G.ks[id]; m.position.copy(o.pos).addScaledVector(o.up,.08); m.quaternion.setFromUnitVectors(P3.set(0,1,0),o.up); m.userData.update?.(dt,sim.t); }
  const g=G.ghost; if(g&&sim.state!=='count'&&sim.state!=='grid'){ const t=sim.raceT*10,i=Math.floor(t),A=g.d.f[i],B=g.d.f[i+1]; g.m.group.visible=!!B; if(B){ const f=t-i; let ds=track.delta(B[0],A[0]); track.frame(A[0]+ds*f,F); P.copy(F.pos).addScaledVector(F.right,A[1]+(B[1]-A[1])*f).addScaledVector(F.up,A[2]+(B[2]-A[2])*f); P2.copy(F.tan).multiplyScalar(Math.cos(A[3])).addScaledVector(F.right,Math.sin(A[3])); BX.crossVectors(F.up,P2).normalize(); M4.makeBasis(BX,F.up,P2); g.m.group.position.copy(P); g.m.group.quaternion.setFromRotationMatrix(M4); g.m.update(dt,{speed:30,steer:0,drift:0,boost:0,air:false,glide:A[2]>4,spin:0,hurt:false,charge:0,look:false,trick:0,t:sim.t}); } } }

// ---------- chase camera
function chase(c,o,dt,aspect,spec){ const k=o.k,look=!spec&&k.in.look&&!k.finished, b=k.comet>0||k.over>0?1:k.boost>0?.75:0; c.kick=damp(c.kick||0,0,3,dt);
  P.copy(o.travel); if(k.drift)P.addScaledVector(o.right,k.drift*.16).normalize(); c.dir.lerp(P,1-Math.exp(-(k.fall?1:6.5)*dt)).normalize(); c.upv.lerp(o.up,1-Math.exp(-7*dt)).normalize();
  const wide=aspect<1?1.25:1, back=(5.6+c.kick*.9+(k.glide?2.2:0)+b*.5)*wide, high=(2.35+(k.glide?.9:0))*(aspect<1?1.3:1), sg=look?-1:1;
  if(k.fall){ c.pos.lerp(P2.copy(o.pos).addScaledVector(c.dir,-back).add(P3.set(0,6,0)),0); } else { P2.copy(o.pos).addScaledVector(c.dir,-back*sg).addScaledVector(c.upv,high); if(!k.air||k.glide)c.hY=damp(c.hY||0,0,10,dt); c.pos.copy(P2); }
  if(k.finished){ const a=(G.endA=(G.endA||0)+dt*.5); P2.copy(o.pos).addScaledVector(o.travel,Math.cos(a*.8+.6)*6.5).addScaledVector(o.right,Math.sin(a*.8+.6)*6.5).addScaledVector(o.up,1.7); c.pos.copy(P2); }
  c.position.copy(c.pos); if(c.shake>.002){ const s=c.shake,t=performance.now()*.001; c.position.addScaledVector(o.right,Math.sin(t*61)*.22*s).addScaledVector(o.up,Math.sin(t*47+1)*.2*s); c.shake=damp(c.shake,0,5.5,dt); } if(b||k.v>38)c.position.addScaledVector(o.up,Math.sin(performance.now()*.05)*.012*settings.shake);
  c.up.copy(k.finished?o.up:c.upv); P2.copy(o.pos).addScaledVector(k.finished?o.up:c.upv,k.finished?.9:1.25).addScaledVector(k.finished?o.travel:c.dir,(k.finished||k.fall?0:4)*sg); c.lookAt(P2);
  if(!k.finished&&!calm)c.rotateZ(-k.steerV*.022-(k.drift*.035));
  const base=settings.fov==='wide'?74:64, tgt=(aspect<1?base+12:aspect>2.6?base-14:base)+b*15+c.kick*7+clamp((k.v-28)*.35,0,6); c.fovV=damp(c.fovV,k.finished?48:tgt,b?6:3,dt); c.fov=c.fovV; c.aspect=aspect; c.updateProjectionMatrix(); c.updateMatrixWorld(); }

// ---------- HUD
const hs=[{},{}];
function hud(i){ const k=G.views[i],s=hs[i],n=sim.karts.length; const rk=sim.ranked,ix=rk.indexOf(k),A=rk[ix-1],B=rk[ix+1],vv=Math.max(12,k.v);
  Object.assign(s,{pos:k.pos,total:!k.out&&(sim.mode==='maw'||sim.mode==='battle')?Math.max(1,sim.karts.filter(o=>!o.out).length):n,lap:Math.max(1,Math.min(k.lap,sim.laps)),laps:sim.laps,time:k.finished?k.time:sim.raceT||0,speed:Math.max(0,k.v),coins:k.coins,item:k.item,itemN:k.itemN,item2:k.item2,rouletteT:k.roulette>0?clamp(k.roulette/1.5,.01,1):0,nerve:k.nerve,overdrive:k.over>0,tier:k.tier,charge:clamp(k.charge/2.6,0,1),slip:k.slip,wrongWay:k.wrong>.8,cores:k.cores,score:k.score,ghostDelta:null,
    gapA:sim.mode!=='battle'&&A&&!A.out?(A.prog-k.prog)/vv:null,gapB:sim.mode!=='battle'&&B&&!B.out?(k.prog-B.prog)/vv:null,nameA:A?.driver.name,nameB:B?.driver.name,mawDist:sim.mode==='maw'?Math.max(0,k.prog-sim.maw):null,danger:G.danger[i]});
  if(sim.mode==='battle')s.time=Math.max(0,sim.timeLimit-(sim.raceT||0));
  let th=null; for(const p of sim.proj){ if(p.by===k&&p.type!=='shard'||p.type==='mine')continue; const d=track.delta(k.s,p.s); if((p.tg===k||p.type==='shard'&&Math.cos(p.th)>.4&&Math.abs(p.lat-k.lat)<4)&&d>0&&d<70&&(!th||d<th.dist))th={kind:p.type==='shard'?'shard':'stalker',dist:d,dir:clamp((p.lat-k.lat)/8,-1,1)}; } for(const m of sim.meteors)if(m.tg===k)th={kind:'meteor',dist:m.t*30,dir:0}; for(const o of sim.karts)if(!th&&o!==k&&(o.comet>0||o.over>0)){const d=track.delta(k.s,o.s);if(d>2&&d<45)th={kind:'comet',dist:d,dir:clamp((o.lat-k.lat)/8,-1,1)};} if(!th&&s.mawDist!=null&&s.mawDist<28)th={kind:'maw',dist:s.mawDist,dir:0}; s.threat=th;
  if(th&&th.kind!=='maw'){ G.beep=(G.beep||0)-G.dt; if(G.beep<=0){G.beep=clamp(th.dist/80,.09,.5);audio.play('warn',{vol:.3,rate:1.6});} }
  if(!s.map){s.map=sim.karts.map(o=>({id:o.id,s:0,lat:0,out:false}));s.order=[];} if(s.map.length!==n){s.map=sim.karts.map(o=>({id:o.id}));} for(const o of sim.karts){const m=s.map[o.id];m.s=o.s;m.lat=o.lat;m.out=o.out;} s.order.length=0; for(const o of rk)s.order.push(o.id);
  const g=G.ghost; if(g&&sim.raceT>1){ const L=track.length; let lo=0,hi=g.d.f.length-1; while(lo<hi){const mid=lo+hi>>1; if(g.d.f[mid][4]<k.prog)lo=mid+1;else hi=mid;} s.ghostDelta=sim.raceT-lo/10; }
  ui.hud(i,s); }
function feel(dt){ G.danger=G.danger||[0,0]; let I=.35; G.views.forEach((k,i)=>{ let d=0; if(sim.mode==='maw')d=Math.max(d,clamp(1-(k.prog-sim.maw)/45,0,1)); if(sim.meteors.some(m=>m.tg===k))d=1; if(hs[i].threat)d=Math.max(d,clamp(1-hs[i].threat.dist/40,0,.8)); G.danger[i]=damp(G.danger[i],d,4,dt); I=Math.max(I,.4+.2*(k.boost>0)+.25*clamp(1-(k.pos-1)/4,0,1)+d*.4); }); if(sim.final)I=1; G.I=damp(G.I||.3,clamp(I,0,1),1,dt); audio.setIntensity(sim.state==='count'?.2:G.I);
  G.mood.intensity=damp(G.mood.intensity,sim.final?1:sim.mode==='maw'?.75:.15+.35*clamp((sim.raceT||0)/120,0,1),.5,dt); G.mood.maw=sim.mode==='maw'&&sim.state!=='grid'?track.wrap(sim.maw):null; if(sim.mode==='maw')audio.maw(clamp(1.2-(G.views[0].prog-sim.maw)/90,.05,1));
  const k=G.views[0]; audio.wind(clamp((Math.abs(k.v)-15)/35,0,1)*(k.glide?1:.6)); const near=G.ks.filter(o=>!o.k.out&&o.k.player<0).sort((a,b)=>a.pos.distanceToSquared(cams[0].position)-b.pos.distanceToSquared(cams[0].position)).slice(0,quality?3:2);
  for(const v of G.views)audio.engine('p'+v.player,{speed:clamp(Math.abs(v.v)/44,0,1),throttle:v.in.thr,boost:v.boost>0||v.over>0?1:0,drift:v.drift?Math.max(.15,v.tier):0,vol:v.out||v.finished?0:sim.state==='done'?0:.8,pan:0,kind:v.cfg.vehicle}); for(let i=0;i<3;i++){const o=near[i]; audio.engine('r'+i,o?{speed:clamp(o.k.v/44,0,1),throttle:1,boost:o.k.boost>0?1:0,drift:0,vol:heard(o.pos)*.4,pan:pan(o.pos),kind:o.k.cfg.vehicle}:{speed:0,throttle:0,boost:0,drift:0,vol:0,pan:0,kind:'mauler'});} }

// ---------- main loop
let last=performance.now(),fpsT=0,fpsN=0,slowFrames=0;
function simStep(dt){ G.views.forEach((k,i)=>{ if(!k.finished&&!window.__rr.auto)input.read(i,G.views.length,ui.touch,settings,k.in); else if(!k.finished&&sim.state==='race'&&!k.out)sim.ai(k,dt); }); const n=Math.max(1,Math.ceil(dt*60-.05)); for(let i=0;i<n;i++)sim.step(dt/n);
  if(sim.mode==='trial'&&sim.state==='race'){ const k=G.views[0]; while(G.rec.length<=sim.raceT*10)G.rec.push([+k.s.toFixed(1),+k.lat.toFixed(2),+k.h.toFixed(2),+(k.th+k.yaw).toFixed(2),+k.prog.toFixed(1)]); } }
function frame(now){ requestAnimationFrame(frame); let dt=Math.min(.05,(now-last)/1000); last=now; input.poll(); tick(dt,now); }
function tick(dt,now){ if(!world||mode==='loading')return; const real=dt; if(slowT>0){slowT-=dt;dt*=timeScale;} else timeScale=1;
  post0.t+=real;post0.dt=real;post0.flash=damp(post0.flash,0,5,real);post0.hurt=damp(post0.hurt,0,3,real);
  if(mode==='menu'||!G){ menuT+=real; const c=cams[0]; updatePreview(); if(preview){ previewCam(c,real); } else { world.menuCamera(menuT,c); c.fov=innerWidth<innerHeight?70:52; c.aspect=innerWidth/innerHeight; c.updateProjectionMatrix(); } c.updateMatrixWorld(); world.focus.copy(preview?preview.at:c.position); world.update(real,menuT,c,{intensity:.35,maw:null}); fx.update(real,c); Object.assign(post0,{boost:0,danger:0,ash:0,views:1}); render(1); return; }
  if(paused){ render(G.views.length); return; }
  G.dt=dt; G.t+=dt;
  if(G.intro>0){ G.intro-=real; const c=cams[0],k=G.views[0],o=G.ks.find(o=>o.k===k); for(const x of G.ks)drawKart(x,dt); const e=1-G.intro/4.6; // sweep from a landmark down to the grid
      track.frame(track.length*(.18+.05*e)*(1),F); if(e<.5){ P.copy(F.pos).addScaledVector(F.up,16-10*e).addScaledVector(F.right,(e-.25)*14); P2.copy(F.tan).multiplyScalar(30).add(F.pos); } else { const f=(e-.5)*2,a=f*Math.PI*.9+.3; P.copy(o.pos).addScaledVector(o.travel,Math.cos(a)*(11-4*f)).addScaledVector(o.right,Math.sin(a)*(11-4*f)).addScaledVector(o.up,1.2+1.5*f); P2.copy(o.pos).addScaledVector(o.up,1); }
      c.position.copy(P); c.up.set(0,1,0); c.fov=58; c.aspect=innerWidth/innerHeight; c.lookAt(P2); c.updateProjectionMatrix(); c.updateMatrixWorld(); drawWorldItems(dt); world.focus.copy(P2); world.update(dt,G.t,c,G.mood); fx.update(dt,c); post0.views=1; post0.boost=0; render(1); post0.views=G.views.length; if(G.intro<=0)begin(); return; }
  if(sim.state!=='grid')simStep(dt); if(!G)return;
  world.setCollapse(sim.collapseP); if(sim.collapseP>0&&sim.collapseP<1&&Math.random()<dt*2)audio.play('crumble',{vol:.5});
  if(sim.final&&(G.rub=(G.rub||.5)-dt)<=0){ G.rub=.35+Math.random()*.6; const v=pick(G.views),sd=Math.random()<.5?-1:1,s=v.s+35+Math.random()*50; track.world(s,sd*(track.hwAt(s)+4+Math.random()*4),0,P); fx.explosion(P,2.5+Math.random()*2.5,track.spec.palette.glow); for(let i=0;i<5;i++)fx.dust(P,VEL.set((Math.random()-.5)*9,5+Math.random()*5,(Math.random()-.5)*9),track.spec.palette.road); shake(v,.12); if(Math.random()<.35)audio.play('crumble',{vol:.35}); } for(const z of sim.hz){ world.hazard(z.i,z.ph,z.k,z.x); if(z._p!==z.ph){ z._p=z.ph; if(z.ph==='hit'){ track.world(z.s,z.x,1,P); const h=heard(P); if(h>.05){ audio.play(track.spec.theme==='city'?'thunder':track.spec.theme==='ruins'?'splash':'explosion',{vol:h,pan:pan(P)}); G.views.forEach(v=>shake(v,h*.35)); } if(z.type==='burst')fx.explosion(P,5,track.spec.palette.glow); } } }
  const V2=G.views.length, asp=innerWidth/(innerHeight/V2); for(const o of G.ks)drawKart(o,dt); G.views.forEach((k,i)=>{ if(k.out){ const c=cams[i]; c.outT=(c.outT||0)+dt; if(c.outT<1.6){ c.shake=damp(c.shake,0,4,dt); c.position.addScaledVector(c.upv,dt*3); c.updateMatrixWorld(); } else { const w=G.views.find(v=>!v.out)||sim.ranked.find(v=>!v.out)||k; if(c.watch!==w){ c.watch=w; const o=G.ks[w.id]; c.dir.copy(o.travel); c.upv.copy(o.up); ui.toast('Watching '+w.driver.name,i); } chase(c,G.ks[w.id],dt,asp,true); } } else chase(cams[i],G.ks[k.id],dt,asp); });
  drawWorldItems(dt); feel(real); if(sim.state!=='grid')G.views.forEach((_,i)=>hud(i));
  world.focus.copy(G.ks[G.views[0].id].pos).addScaledVector(cams[0].dir,18); world.update(dt,G.t,cams[0],G.mood); fx.update(dt,cams[0]);
  const k0=G.views[0]; post0.boost=damp(post0.boost,calm?0:k0.over>0||k0.comet>0?1:k0.boost>0?.7:clamp((k0.v-34)/40,0,.3),6,real); post0.danger=damp(post0.danger,G.danger[0],4,real); post0.ash=damp(post0.ash,k0.ash>0?1:0,3,real);
  if(V2>1){ const k1=G.views[1],b=p2; b.boost=damp(b.boost,calm?0:k1.over>0||k1.comet>0?1:k1.boost>0?.7:0,6,real); b.danger=damp(b.danger,G.danger[1],4,real); b.ash=damp(b.ash,k1.ash>0?1:0,3,real); b.hurt=damp(b.hurt,0,3,real); b.flash=post0.flash; post0.p2=b; } else post0.p2=undefined;
  render(V2); if(G&&G.endT>0){ G.endT+=real; if(G.endT>3.2&&mode==='race'&&!q.has('hold')){ finishRace(); } } }
const col=new THREE.Color();
function render(views){ renderer.info.reset(); const t=post.target,w=t.width,h=t.height; renderer.setRenderTarget(t); t.scissorTest=false; t.viewport.set(0,0,w,h); renderer.setRenderTarget(t); renderer.setClearColor(0,1); renderer.clear();
  for(let i=0;i<views;i++){ if(views>1){ const y=i?0:Math.ceil(h/2),hh=Math.floor(h/2); t.viewport.set(0,y,w,hh); t.scissor.set(0,y,w,hh); t.scissorTest=true; renderer.setRenderTarget(t); if(i&&G){ world.focus.copy(G.ks[G.views[1].id].pos); world.update(0,G.t,cams[1],G.mood); fx.update(0,cams[1]); } } renderer.render(scene,cams[i]); }
  t.scissorTest=false; t.viewport.set(0,0,w,h); post.render(post0); }
// drop resolution before dropping frames
setInterval(()=>{ if(document.hidden||q.has('dpr')||mode==='loading')return; const f=perf.n/Math.max(.2,(performance.now()-perf.t)/1000); perf.n=0;perf.t=performance.now(); if(f<46&&resScale>.55){resScale=Math.max(.55,resScale*.86);resize();} else if(f>58.5&&resScale<1&&++perf.good>4){perf.good=0;resScale=Math.min(1,resScale*1.08);resize();} },2000);
const perf={n:0,t:performance.now(),good:0}; { const loop=()=>{perf.n++;requestAnimationFrame(loop);}; loop(); }

// ---------- garage preview
let pvKey='',pvAt=0;
function updatePreview(){ if(!wantPreview){ if(preview)preview=dispose(preview); return; } const p=wantPreview,key=[p.driver,p.vehicle,p.wheel,p.glider].join(); if(preview?.key===key)return; if(preview){ if(pvKey!==key){pvKey=key;pvAt=performance.now();} if(performance.now()-pvAt<110)return; } const a=preview?.a||.6; dispose(preview); const m=buildRacer(DRIVERS.find(d=>d.id===p.driver),p.vehicle,p.wheel,p.glider,quality>0?3:1); track.frame(track.length-14,F); const at=F.pos.clone().addScaledVector(F.up,.02); m.group.position.copy(at); scene.add(m.group); preview={...m,group:m.group,key,at,a,dispose:()=>m.dispose(),update:m.update.bind(m),tan:F.tan.clone(),right:F.right.clone(),up:F.up.clone(),pop:1}; }
function previewCam(c,dt){ const p=preview; p.a+=dt*.45; p.pop=damp(p.pop,0,7,dt); M4.makeBasis(BX.crossVectors(p.up,p.tan).normalize(),p.up,p.tan); p.group.quaternion.setFromRotationMatrix(M4); Q4.setFromAxisAngle(P3.set(0,1,0),p.a); p.group.quaternion.multiply(Q4); p.group.position.copy(p.at).addScaledVector(p.up,p.pop*.5); p.update(dt,{speed:0,steer:Math.sin(menuT)*.6,drift:0,boost:0,air:false,glide:false,spin:0,hurt:false,charge:0,look:false,trick:0,t:menuT});
  const port=innerWidth<innerHeight, d=port?7.5:6; c.up.set(0,1,0); c.position.copy(p.at).addScaledVector(p.tan,d).addScaledVector(p.up,1.9); c.fov=port?52:44; c.aspect=innerWidth/innerHeight; c.lookAt(P.copy(p.at).addScaledVector(p.up,.95)); // shift the kart into the free part of the frame
  c.updateProjectionMatrix(); const w=innerWidth,h=innerHeight; c.setViewOffset(w,h,port?0:w*.25,port?h*.26:0,w,h); c.updateProjectionMatrix(); p.vo=true; }
const oldDispose=cams[0]; setInterval(()=>{ if(!preview&&oldDispose.view)oldDispose.clearViewOffset(); },50);

window.__rr={auto:false,get sim(){return sim;},get G(){return G;},get world(){return world;},renderer,cams,ui,audio,start:startGame,settings:()=>settings,
  // test hooks: advance the race without drawing, then draw one frame
  skip(sec){ const was=ui.toast; for(let t=0;t<sec;t+=1/60){ if(!G||sim.state==='done')break; simStep(1/60); } }, tick:(dt=1/60)=>tick(dt), info:()=>({mode,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,geos:renderer.info.memory.geometries,tex:renderer.info.memory.textures,resScale,quality})};
await toMenu(true); document.getElementById('boot')?.remove(); requestAnimationFrame(t=>{last=t;frame(t);});
