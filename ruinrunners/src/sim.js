// Race simulation. No rendering here: everything the player sees or hears is raised through emit(type, data).
// Karts live in track space: s along the road, lat across it, h above it, th heading relative to the road (+ = right).
import { DRIVERS, VEHICLES, WHEELS, ITEMS, CLASSES, POINTS } from './data.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x, sgn=x=>x<0?-1:1, ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)), rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const G=30, TIERS=[.65,1.5,2.6], TURBO=[0,.8,1.4,2.2], PROJ_LIFE=9;

export function statsFor(p){ const d=DRIVERS.find(x=>x.id===p.driver),v=VEHICLES.find(x=>x.id===p.vehicle),w=WHEELS.find(x=>x.id===p.wheel)||WHEELS[0];
  const g=k=>clamp((v.st[k]||0)+(w.st[k]||0),0,1), dw=d.weight-.5;
  return { speed:clamp(g('speed')+dw*.18,0,1), accel:clamp(g('accel')-dw*.22,0,1), handling:clamp(g('handling')-dw*.2,0,1), weight:clamp(g('weight')*.6+d.weight*.4,0,1), nerve:g('nerve') }; }

export class Kart{
  constructor(id,cfg,o){ Object.assign(this,{id,cfg,driver:DRIVERS.find(d=>d.id===cfg.driver),st:statsFor(cfg),player:-1,s:0,lat:0,h:0,th:0,v:0,vh:0,vlat:0,prog:0,lap:1,air:false,glide:false,glideG:G,
    drift:0,charge:0,tier:0,hopT:0,boost:0,boostMul:1,slip:0,nerve:0,over:0,coins:0,item:null,itemN:0,item2:null,roulette:0,rouletteFor:null,orbit:0,spin:0,spinDur:1,inv:0,aegis:0,comet:0,stall:0,ash:0,trick:0,trickQ:false,
    fall:0,respawn:0,rail:null,railCd:0,wrong:0,pos:1,finished:false,time:0,lapStart:0,laps:[],out:false,cores:3,score:0,yaw:0,safeS:0,in:{steer:0,thr:0,brk:0,drift:false,item:false,back:false,over:false,look:false},pd:false,pi:false,po:false,nearT:0,sdot:0,groundH:0,launchT:9,burn:0,steerV:0,wallT:0},o); }
}
export class Sim{
  constructor({track,mode='quick',classId='blaze',laps=3,items='all',racers,emit=()=>{}}){
    Object.assign(this,{track,mode,laps,items,emit,t:0,state:'grid',cd:0,karts:[],proj:[],nid:1,collapseP:0,final:false,meteors:[],eliminations:0,timeLimit:mode==='battle'?180:0});
    this.cls=CLASSES.find(c=>c.id===classId)||CLASSES[1]; this.arena=!!track.spec.arena;
    racers.forEach((r,i)=>{ const n=racers.length; const s=this.arena?i/n*track.length:-7-Math.floor(i/2)*6.5-(i%2)*3, lat=this.arena?(i%2?-9:9):(i%2?-1:1)*4;
      const k=new Kart(i,r.cfg,{player:r.player,skill:r.skill??1,lane:rnd(-1,1),dir:this.arena&&i%3===2&&r.player<0?-1:1,prog:s,s:track.wrap(s),lat,pos:i+1,aiT:rnd(2),aiItemT:0,ghost:r.ghost});
      if(k.dir<0)k.th=Math.PI; k.safeS=k.s; this.karts.push(k); });
    this.boxes=track.items.map(o=>({...o,off:0})); this.coins=track.coins.map(o=>({...o,off:0}));
    if(mode==='trial'){ this.boxes.forEach(b=>b.off=1e9); for(const k of this.karts){k.item='surge3';k.itemN=3;} }
    if(items==='off')this.boxes.forEach(b=>b.off=1e9);
    if(mode==='roam')this.laps=999; if(mode==='maw'){ this.maw=-130; this.mawS='wait'; this.mawT=20; this.laps=999; }
    this.hz=track.hazards.map(h=>({...h,ph:'idle',k:0,x:0,hit:new Set(),near:new Set()}));
    this.rank();
  }
  countdown(){ this.state='count'; this.cd=3.6; this.cdN=4; }
  get humans(){ return this.karts.filter(k=>k.player>=0); }
  topSpeed(k){ return 33*this.cls.v*(.945+.11*k.st.speed)+k.coins*.18; }
  step(dt){
    this.t+=dt;
    if(this.state==='count'){ this.cd-=dt; const n=Math.ceil(this.cd); if(n<this.cdN&&n<=3&&n>=0){ this.cdN=n; if(n>0)this.emit('count',{n}); }
      for(const k of this.karts){ if(k.player<0)continue; const press=k.in.drift||(!k.auto&&k.in.thr>0); if(press&&!k.revAt)k.revAt=this.cd; if(!press)k.revAt=0; }
      if(this.cd<=0){ this.state='race'; this.raceT=0; this.emit('count',{n:0});
        for(const k of this.karts){ if(k.player<0){ if(rnd()<.45*k.skill)this.boost(k,rnd(.4,1),1.22); }
          else if(k.revAt>0){ if(k.revAt<1.15)this.boost(k,k.revAt<.55?1.5:1,1.3,'start'); else if(k.revAt>2){ k.stall=1; this.emit('burnout',{k}); } } } }
      return; }
    if(this.state!=='race'&&this.state!=='done')return;
    this.raceT+=dt;
    this.hazards(dt);
    if(this.final&&this.collapseP<1&&this.track.collapse.length){ this.collapseP=Math.min(1,this.collapseP+dt/6); if(this.collapseP>.5)this.track.collapsed=1; }
    for(const k of this.karts){ if(k.out)continue; if(k.player<0||k.finished)this.ai(k,dt); this.move(k,dt); if(!k.finished)k.time=this.raceT; }
    this.collide(dt); this.pickups(dt); this.projectiles(dt); this.rank(); this.rules(dt);
  }
  // ---------- driving
  move(k,dt){ const T=this.track,I=k.in, top=this.topSpeed(k)*(k.rb||1);
    for(const f of ['inv','aegis','comet','stall','ash','railCd','wallT','novaT'])if(k[f]>0)k[f]=Math.max(0,k[f]-dt);
    k.launchT+=dt; if(k.over>0){k.over-=dt;if(k.over<=0)k.nerve=0;}
    if(k.roulette>0){ k.roulette-=dt; if(k.roulette<=0){ const r=k.rouletteFor; if(!k.item){k.item=r;k.itemN=ITEMS[r].n||1;}else k.item2=r; k.rouletteFor=null; this.emit('got',{k,item:r}); } }
    if(!k.item&&k.item2){k.item=k.item2;k.itemN=ITEMS[k.item].n||1;k.item2=null;}
    if(k.respawn>0){ k.respawn-=dt; k.v=0; if(k.respawn<=0){k.inv=2;k.boost=0;} return; }
    const f=T.frame(k.s),kap=f.kap,hw=f.hw,grav=f.grav; let gr=T.ground(k.s,k.lat);
    // forward speed
    let max=top; const rough=!k.air&&!k.rail&&Math.abs(k.lat)>hw+.3&&!(k.boost>0||k.aegis>0||k.comet>0||k.over>0);
    if(k.boost>0){k.boost-=dt;max*=k.boostMul;} if(k.over>0)max*=1.2; if(k.aegis>0)max*=1.14; if(k.comet>0)max*=1.55; if(k.rail)max*=1.14; if(rough)max*=.62; max=Math.min(max,top*1.62); if(k.stall>0)max*=.45;
    if(k.drift&&k.boost<=0)max*=.985;
    const acc=(13+13*k.st.accel)*(this.cls.v);
    if(k.spin>0){ k.spin-=dt; k.v=damp(k.v,k.v>9?6:k.v*.9,2.6,dt); k.drift=0;k.charge=0;k.tier=0; }
    else if(k.comet>0||k.boost>0||k.over>0||I.thr>0&&!I.brk){ const bst=k.boost>0||k.comet>0||k.over>0; if(k.v<max)k.v=Math.min(max,k.v+(bst?52:acc*(1.12-k.v/max*.85))*dt); else k.v=damp(k.v,max,k.air?.5:1.5,dt); }
    else if(I.brk){ k.v=k.v>0?k.v-38*dt:Math.max(-9,k.v-12*dt); } else k.v=damp(k.v,0,.75,dt);
    // steering
    k.steerV=damp(k.steerV,I.steer,I.steer===0?14:9,dt); let steer=k.steerV; const spd=Math.abs(k.v), can=k.spin<=0&&!k.rail;
    const grip=(1.12+.55*k.st.handling)*clamp(spd/9,0,1)*(k.v<0?-1:1);
    let turn=0;
    if(can){ if(k.comet>0&&k.player>=0||k.assist){ const a=this.assist(k,kap,hw,k.comet>0?1:.5); steer=clamp(steer+a,-1,1); }
      if(k.drift){ const inw=steer*k.drift; turn=k.drift*(1.02+.72*inw+.12*k.st.handling); }
      else turn=steer*grip*(k.air?(k.glide?.75:.5):1)*(I.brk&&spd>10?1.25:1); }
    // drift button: hop, then slide if steering
    const press=I.drift&&!k.pd; k.pd=I.drift;
    if(press&&k.spin<=0&&!k.fall){ if(k.launchT<.35&&k.air&&!k.trick){this.trick(k);} else if(k.rail){ this.leaveRail(k,true); } else if(!k.air){ k.vh=7; k.air=true; k.hopT=.0001; k.trickQ=.28; this.emit('hop',{k}); } }
    if(k.trickQ>0)k.trickQ-=dt;
    if(!I.drift&&k.drift)this.release(k);
    if(!k.air&&I.drift&&!k.drift&&!k.rail&&Math.abs(I.steer)>.25&&k.v>top*.4&&k.spin<=0){ k.drift=sgn(I.steer); k.charge=0; k.tier=0; }
    if(k.drift){ if(k.v<top*.32)k.drift=k.charge=k.tier=0; else if(!k.air){ const old=k.tier; k.charge+=dt*(.75+.55*clamp(steer*k.drift,0,1))*(.85+.4*k.st.nerve); k.tier=k.charge>TIERS[2]?3:k.charge>TIERS[1]?2:k.charge>TIERS[0]?1:0; if(k.tier>old)this.emit('tier',{k,tier:k.tier}); this.nerve(k,.035*dt); } }
    // integrate along the road. A drifting kart slides wide, so its path lags its nose.
    const slide=k.drift*(k.air?0:.1), dir=k.th-slide, den=Math.max(.35,1-kap*k.lat);
    k.sdot=k.v*Math.cos(dir)/den; const ds=k.sdot*dt; k.vlat=k.v*Math.sin(dir);
    k.th=ang(k.th+turn*dt-kap*ds);
    if(!this.arena&&k.spin<=0&&!k.drift&&Math.abs(I.steer)<.1&&Math.abs(k.th)<.6) k.th=damp(k.th,0,k.player>=0?1.1:0,dt); // settles straight when hands are off
    k.s=T.wrap(k.s+ds); k.prog+=ds; if(!k.rail)k.lat+=k.vlat*dt;
    k.yaw=damp(k.yaw,k.drift?k.drift*(.42+.16*steer*k.drift):0,k.drift?9:7,dt);
    // rails
    if(k.rail){ const r=k.rail; k.lat=damp(k.lat,r.lat,14,dt); k.h=r.h; k.th=damp(k.th,0,8,dt); this.nerve(k,.14*dt); if(!T.inSpan(k.s,r))this.leaveRail(k,false); this.use(k); return this.progress(k,dt); }
    // islands
    for(const o of T.islands){ const d=T.delta(k.s,o.s); if(d>-1.2&&d<o.len+.5&&k.h<2){ const e=k.lat-o.lat,l=o.w/2+.8; if(Math.abs(e)<l){ if(d<1.5&&Math.abs(e)<l*.75){ this.bonk(k,sgn(e),1); k.lat=o.lat+sgn(e||1)*(l+.05);} else {k.lat=o.lat+sgn(e||1)*l; this.bonk(k,sgn(e),.3);} } } }
    // walls
    const side=sgn(k.lat),lim=hw+T.shoulder-.9;
    if(k.glide){ if(Math.abs(k.lat)>hw-2)k.lat=damp(k.lat,side*(hw-2),5,dt); }
    else if(Math.abs(k.lat)>lim&&!T.openAt(k.s,side)&&!k.fall){ k.lat=side*lim; this.bonk(k,-side,Math.abs(k.vlat)/14); }
    // vertical
    gr=T.ground(k.s,k.lat);
    if(k.air){ const g=k.glide?k.glideG:G; k.vh-=g*dt; k.h+=k.vh*dt;
      if(k.trick>0)k.trick=Math.min(1,k.trick+dt*2.2);
      if(k.vh<0)for(const r of T.rails) if(!k.railCd&&!k.glide&&T.inSpan(k.s,r)&&Math.abs(k.lat-r.lat)<1.7&&k.h>.25&&k.h<2.2){ k.rail=r;k.air=false;k.drift=0;k.charge=0;k.vh=0;this.emit('rail',{k});return; }
      if(k.h<=gr&&k.h>gr-2.2){ this.land(k,gr); }
      else if(k.h<-9&&!k.fall){ k.fall=1; this.emit('fall',{k}); }
      if(k.h<-26)this.doRespawn(k);
    } else { const dg=(gr-k.groundH)/dt;
      if(gr===-Infinity||gr<k.h-.35){ // launched or road is gone
        const r=T.ramps.find(r=>{const d=T.delta(k.s,r.s,1);return d>=r.len-.5&&d<r.len+6&&Math.abs(k.lat-r.lat)<r.w/2+.5;});
        k.air=true; k.launchT=0; k.hopT=0;
        if(r){ const sl=1.5*r.h/r.len; k.vh=Math.max(r.glide?9:6,k.v*sl); if(r.glide){ const g=T.gaps.find(g=>T.delta(g.s+g.len,k.s,1)<200),need=(g?T.delta(g.s+g.len,k.s,1):60)+24, sp=Math.max(k.v,24), t=need/sp; k.v=sp; k.glide=true; k.glideG=2*(k.h+k.vh*t)/(t*t); k.drift=0;k.charge=0;k.tier=0; this.emit('glide',{k}); } else this.emit('launch',{k}); if(k.trickQ>0||k.player<0&&rnd()<k.skill*.8)this.trick(k); }
        else k.vh=Math.min(0,k.vh); }
      else { k.h=gr; k.vh=dg>0?dg:0; }
      if(!k.air&&gr===0&&Math.abs(k.lat)<hw-2)k.safeS=k.s;
    }
    k.groundH=gr===-Infinity?k.h:gr;
    if(k.item==='shard3'&&k.orbit)k.orbit+=dt*4;
    // wheels near nothing: risk pays
    if(!k.air&&k.v>20&&Math.abs(k.lat)>hw-1.7&&T.openAt(k.s,side))this.nerve(k,.12*dt);
    this.use(k); this.progress(k,dt);
  }
  assist(k,kap,hw,g){ const need=kap*Math.abs(k.v)/1.35, e=clamp((k.lat)/(hw-1),-1.3,1.3); return clamp(need*(g>.9?1:.45)-(Math.abs(e)>.45?(e-sgn(e)*.45)*1.3:0)*g-k.th*(g>.9?1.6:.25),-.9,.9); }
  nerve(k,x){ if(k.over>0||k.out)return; const o=k.nerve; k.nerve=clamp(k.nerve+x*(.8+.5*k.st.nerve),0,1); if(o<1&&k.nerve>=1)this.emit('nerveFull',{k}); }
  trick(k){ k.trick=.01; this.nerve(k,.08); this.emit('trick',{k}); }
  release(k){ if(k.tier){ this.boost(k,TURBO[k.tier],1.24+.03*k.tier); this.nerve(k,.03*k.tier); this.emit('turbo',{k,tier:k.tier}); } k.drift=0;k.charge=0;k.tier=0; }
  leaveRail(k,hop){ const r=k.rail; k.rail=null;k.railCd=.6;k.air=true;k.vh=hop?8:4;k.launchT=0; if(hop)k.lat-=0; this.boost(k,.7,1.25); k.vlat=0; this.emit('railEnd',{k}); }
  land(k,gr){ const hard=k.vh; k.h=gr;k.vh=0;k.air=false; if(k.glide){k.glide=false;this.boost(k,.4,1.15);} if(k.trick>0){ this.boost(k,.9,1.28); k.trick=0; } this.emit('land',{k,hard:-hard}); }
  boost(k,t,m=1.3,why){ if(k.boost<t)k.boost=t; k.boostMul=Math.max(m,k.boost>0?k.boostMul:1); if(k.boost<=t)k.boostMul=m; k.v=Math.max(k.v,this.topSpeed(k)*1.02); if(why!=='quiet')this.emit('boost',{k,t,why}); }
  bonk(k,push,f){ const hit=f>.35; const ax=Math.cos(k.th)<0?Math.PI:0; k.th=ang(ax+ang(k.th-ax)*(hit?-.25:.6)); k.v*=hit?.72:.994; k.lat+=push*.05; if(hit){k.drift=0;k.charge=0;k.tier=0;} if(!k.wallT){ k.wallT=hit?.3:.12; this.emit('wall',{k,push,hard:hit}); } }
  doRespawn(k,free){ const T=this.track; let s=k.safeS; const g=T.gapAt(k.s); if(g)s=g.s+g.len+8; k.prog+=T.delta(s,k.s); k.s=T.wrap(s); Object.assign(k,{lat:clamp(k.lat,-3,3),h:0,th:k.dir<0?Math.PI:0,v:0,vh:0,air:false,glide:false,fall:0,respawn:1.1,drift:0,charge:0,tier:0,rail:null,trick:0,spin:0,groundH:0}); k.coins=Math.max(0,k.coins-3);
    for(const o of T.islands)if(T.inSpan(k.s,o,6))k.lat=o.lat+o.w/2+3; if(this.mode==='battle'&&!free)this.loseCore(k,null); this.emit('respawn',{k}); }
  progress(k,dt=1/60){ if(this.arena||k.finished)return; const L=this.track.length,lap=Math.floor(k.prog/L)+1;
    if(lap>k.lap){ const lt=this.raceT-k.lapStart; k.lapStart=this.raceT; k.laps.push(lt); k.lap=lap;
      if(this.mode!=='maw'&&this.mode!=='roam'){ if(lap>this.laps){ k.finished=true; k.lap=this.laps; k.time=this.raceT; k.finPos=this.karts.filter(o=>o.finished).length; this.emit('finish',{k,pos:k.finPos}); return; }
        if(lap===this.laps&&this.laps>1&&!this.final){ this.final=true; this.emit('collapse',{}); } }
      this.emit('lap',{k,lap,time:lt}); }
    const w=Math.cos(k.th)<-.3&&k.v>5; k.wrong=w?k.wrong+dt:0; }
  // ---------- items
  use(k){ const I=k.in; const p=I.item&&!k.pi; k.pi=I.item; const o=I.over&&!k.po; k.po=I.over;
    if(o&&k.nerve>=1&&k.over<=0&&k.spin<=0){ k.over=3.6; this.boost(k,.5,1.3,'quiet'); this.emit('overdrive',{k}); }
    if(!p||!k.item||k.spin>0||this.state==='done'&&k.player>=0&&k.finished)return; const it=k.item,back=I.back; k.itemN--; if(k.itemN<=0){k.item=null;k.itemN=0;}
    this.emit('use',{k,item:it,back});
    const F=(back?-1:1)*2.6;
    switch(it){
      case 'surge':case 'surge3': this.boost(k,1.25,1.42); break;
      case 'shard':case 'shard3': this.proj.push({id:this.nid++,type:'shard',by:k,s:this.track.wrap(k.s+F*Math.cos(k.th)),lat:k.lat+F*Math.sin(k.th),h:.6,th:k.th+(back?Math.PI:0),v:Math.max(50,Math.abs(k.v)+24),t:0,b:6}); break;
      case 'stalker': { const tg=this.ahead(k); this.proj.push({id:this.nid++,type:'stalker',by:k,s:this.track.wrap(k.s+3*Math.cos(k.th)),lat:k.lat,h:1.1,th:0,v:Math.abs(k.v)+17,t:0,tg}); break; }
      case 'mine': this.proj.push({id:this.nid++,type:'mine',by:k,s:this.track.wrap(k.s+(back||1)*-2.8*Math.cos(k.th)),lat:k.lat-2.8*Math.sin(k.th),h:0,th:0,v:0,t:0}); break;
      case 'thumper': this.proj.push({id:this.nid++,type:'thumper',by:k,s:this.track.wrap(k.s+F*Math.cos(k.th)),lat:k.lat,h:1.5,th:k.th+(back?Math.PI:0),v:back?14:Math.abs(k.v)+20,vh:9,t:0,fuse:2.1}); break;
      case 'nova': this.emit('nova',{k}); for(const o of this.karts)if(o!==k&&this.dist(k,o)<14)this.hit(o,'nova',k); this.proj=this.proj.filter(p=>{ if(p.by!==k&&Math.abs(this.track.delta(p.s,k.s))<18){this.emit('pop',{p});return false;} return true; }); k.novaT=.6; break;
      case 'aegis': k.aegis=7; k.stall=0; this.emit('aegis',{k}); break;
      case 'comet': k.comet=clamp((this.karts[0].prog-k.prog)*0+4.5+k.pos*.12,4,6.5); k.drift=0; this.emit('comet',{k}); break;
      case 'null': this.emit('null',{k}); for(const o of this.karts)if(o!==k&&o.pos<k.pos&&!o.out&&!o.finished&&!(o.aegis>0||o.comet>0)){ o.stall=1.6+(k.pos-o.pos)*.12; o.item2=null; if(o.item!=='shard3'){o.item=null;o.itemN=0;} o.drift=o.charge=o.tier=0; } break;
      case 'kingfall': { const tg=this.ranked.find(o=>!o.finished&&!o.out&&o!==k)||k; this.meteors.push({tg,by:k,t:2.6}); this.emit('meteorWarn',{k:tg,by:k,t:2.6}); break; }
      case 'ash': this.emit('ash',{k}); for(const o of this.karts)if(o!==k&&(this.arena?this.dist(o,k)<60:o.pos<k.pos)&&!o.out&&!(o.aegis>0))o.ash=3.2; break;
      case 'magpie': { const c=this.karts.filter(o=>o!==k&&!o.out&&o.item&&!(o.aegis>0)); const tg=c.sort((a,b)=>Math.abs(a.pos-k.pos)-Math.abs(b.pos-k.pos))[0]; if(tg){ k.item=tg.item;k.itemN=tg.itemN;tg.item=null;tg.itemN=0;this.emit('steal',{k,from:tg,item:k.item}); } else { k.item='surge';k.itemN=1; } break; }
    } }
  ahead(k){ if(this.arena)return this.karts.filter(o=>o!==k&&!o.out).sort((a,b)=>this.dist(a,k)-this.dist(b,k))[0]; return this.ranked.find(o=>o.pos===k.pos-1&&!o.finished)||this.ranked.find(o=>o.pos===k.pos+1&&false)||null; }
  dist(a,b){ const T=this.track,ds=T.delta(a.s,b.s),kp=T.kap[Math.floor(a.s/T.ds)%T.N]; return Math.hypot(ds*Math.max(.3,1-kp*(a.lat+b.lat)/2),a.lat-b.lat,(a.h||0)-(b.h||0)); }
  roll(k){ if(k.item&&k.item2||k.roulette>0)return; const n=this.karts.filter(o=>!o.out).length, f=n>1?(k.pos-1)/(n-1):.5; let pool=Object.entries(ITEMS).map(([id,d])=>{ let w=f<.5?d.w[0]+(d.w[1]-d.w[0])*f*2:d.w[1]+(d.w[2]-d.w[1])*(f-.5)*2; if(this.mode==='battle'){w=(d.w[0]+d.w[1]+d.w[2])/3; if(id==='comet'||id==='null'||id==='kingfall')w=0;} if(this.mode==='roam')w=['surge','surge3','comet','aegis','thumper','shard3'].includes(id)?1:0;
      if(this.items==='mayhem')w=Math.sqrt(w)+(['thumper','stalker','shard3','comet','kingfall'].includes(id)&&this.mode!=='battle'?5:0); if(id==='kingfall'&&(this.meteors.length||this.raceT<25))w=0; if(id==='null'&&this.raceT<30)w=0; return [id,w]; });
    let r=rnd(pool.reduce((a,p)=>a+p[1],0)); let id='surge'; for(const [i,w] of pool){ r-=w; if(r<=0&&w>0){id=i;break;} } k.rouletteFor=id; k.roulette=k.player>=0?1.5:1.2; this.emit('box',{k}); }
  pickups(dt){ const T=this.track; for(const list of [this.boxes,this.coins])for(const b of list)if(b.off>0)b.off-=dt;
    for(const k of this.karts){ if(k.out||k.respawn>0)continue; if(k.h<2.6){
        for(const b of this.boxes)if(b.off<=0&&Math.abs(b.lat-k.lat)<1.9&&Math.abs(T.delta(b.s,k.s))<1.9){ b.off=this.items==='mayhem'?1.2:2.6; b.hitT=1; this.emit('boxHit',{b}); this.roll(k); }
        for(const c of this.coins)if(c.off<=0&&Math.abs(c.lat-k.lat)<1.7&&Math.abs(T.delta(c.s,k.s))<1.7){ c.off=9; if(k.coins<10)k.coins++; this.nerve(k,.008); this.emit('coin',{k,c}); } }
      if(!k.air)for(const p of T.pads){ const d=T.delta(k.s,p.s,1); if(d<p.len&&Math.abs(k.lat-p.lat)<p.w/2+.5&&k.boost<.6){ this.boost(k,1,1.36,'pad'); } } } }
  projectiles(dt){ const T=this.track; const dead=new Set();
    for(const p of this.proj){ p.t+=dt; const hw=T.hwAt(p.s),kp=T.kap[Math.floor(p.s/T.ds)%T.N];
      if(p.type==='shard'){ const ds=p.v*Math.cos(p.th)/Math.max(.35,1-kp*p.lat)*dt; p.s=T.wrap(p.s+ds); p.th-=kp*ds; p.lat+=p.v*Math.sin(p.th)*dt; const l=hw+T.shoulder-.4; if(Math.abs(p.lat)>l&&!T.gapAt(p.s)){ p.lat=sgn(p.lat)*l; p.th=-p.th; p.b--; this.emit('ricochet',{p}); if(p.b<0)dead.add(p); }
        for(const o of T.islands)if(T.inSpan(p.s,o)&&Math.abs(p.lat-o.lat)<o.w/2)dead.add(p); if(p.t>PROJ_LIFE)dead.add(p); }
      else if(p.type==='stalker'){ const g=p.tg; let ds=p.v*dt; if(g&&!g.out){ const d=T.delta(g.s,p.s); if(this.arena)ds*=Math.abs(d)<2?.1:sgn(d); p.th=damp(p.th,Math.abs(d)<60?clamp((g.lat-p.lat)*.5,-1,1):clamp(-p.lat*.1,-.4,.4),8,dt); p.v=Math.max(p.v,Math.abs(g.v)+12); } p.s=T.wrap(p.s+ds); p.lat+=Math.sin(p.th)*22*dt; p.h=1.1+(g&&Math.abs(T.delta(g.s,p.s))<20?clamp(g.h,-1,30):0); for(const o of T.islands)if(T.inSpan(p.s,o,6)&&Math.abs(p.lat-o.lat)<o.w/2+1)p.lat+=sgn(p.lat-o.lat)*20*dt; if(p.t>PROJ_LIFE+3)dead.add(p); }
      else if(p.type==='thumper'){ if(p.h>0||p.vh>0){p.vh-=22*dt;p.h=Math.max(0,p.h+p.vh*dt);if(p.h<=0){p.v*=.35;if(p.vh<-3)p.vh*=-.35;else p.vh=0;}} else p.v=damp(p.v,0,2,dt); const ds=p.v*Math.cos(p.th)*dt; p.s=T.wrap(p.s+ds); p.th-=kp*ds; p.lat=clamp(p.lat+p.v*Math.sin(p.th)*dt,-hw,hw); p.fuse-=dt;
        if(p.fuse<=0||p.h<1&&p.t>.4&&this.karts.some(k=>!k.out&&this.dist(k,p)<2.2)){ dead.add(p); this.emit('blast',{p,r:9}); for(const k of this.karts)if(this.dist(k,p)<9)this.hit(k,'thumper',p.by); } continue; }
      for(const k of this.karts){ if(k.out||k.respawn>0||dead.has(p)||(k===p.by&&p.t<(p.type==='mine'?1.2:.6)))continue; const r=p.type==='mine'?1.9:1.8; if(Math.abs(T.delta(p.s,k.s))<r&&Math.abs(p.lat-k.lat)<r-.2&&Math.abs(p.h-k.h)<2){
          if(k.item==='shard3'&&k!==p.by){ k.itemN--; if(!k.itemN)k.item=null; this.emit('block',{k,p}); } else this.hit(k,p.type,p.by); dead.add(p); this.emit('pop',{p}); }
        else if(k!==p.by&&!p['n'+k.id]&&p.type!=='mine'&&this.dist(k,p)<3.4){ p['n'+k.id]=1; this.nerve(k,.1); if(k.player>=0)this.emit('near',{k,what:p.type}); } }
      for(const q of this.proj)if(q!==p&&!dead.has(q)&&!dead.has(p)&&q.type!=='thumper'&&(p.v||q.v)&&p.t>.3&&q.t>.3&&Math.abs(T.delta(p.s,q.s))<1.4&&Math.abs(p.lat-q.lat)<1.3){dead.add(p);dead.add(q);this.emit('pop',{p});} }
    if(dead.size)this.proj=this.proj.filter(p=>!dead.has(p));
    if(this.proj.length>40)this.proj.splice(0,this.proj.length-40);
    for(const m of this.meteors){ m.t-=dt; if(m.t<=0){ this.emit('meteor',{k:m.tg}); for(const k of this.karts)if(k===m.tg||this.dist(k,m.tg)<8)this.hit(k,'meteor',m.by); } } this.meteors=this.meteors.filter(m=>m.t>0);
  }
  hit(k,kind,by){ if(k.out||k.respawn>0||k.finished&&k.player<0&&false)return false; if(k.aegis>0||k.comet>0||k.inv>0||k.novaT>0||k.over>0&&kind!=='meteor'&&kind!=='thumper'){ if(!k.inv)this.emit('shrug',{k}); return false; }
    const big=kind==='thumper'||kind==='meteor'||kind==='burst'||kind==='nova'; k.spinDur=k.spin=big?1.45:1.05; k.inv=k.spin+1.4; k.boost=0; k.drift=k.charge=k.tier=0; if(k.rail){k.rail=null;k.air=true;} if(big&&!k.glide){k.air=true;k.vh=9;k.hopT=0;} k.coins=Math.max(0,k.coins-3); k.nerve*=.6;
    if(this.mode==='battle')this.loseCore(k,by); if(by&&by!==k)this.nerve(by,.12); this.emit('hit',{k,kind,by}); return true; }
  loseCore(k,by){ if(k.cores<=0)return; k.cores--; if(by&&by!==k)by.score++; this.emit('core',{k,by}); if(k.cores<=0){ this.eliminate(k,'core'); } }
  eliminate(k,why){ const alive=this.karts.filter(o=>!o.out); k.out=true; k.outPos=alive.length; k.time=this.raceT; this.emit('out',{k,pos:k.outPos,why}); }
  collide(dt){ const K=this.karts; for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){ const a=K[i],b=K[j]; if(a.out||b.out||a.respawn>0||b.respawn>0)continue; const ds=this.track.delta(b.s,a.s); if(Math.abs(ds)>18)continue; const dl=b.lat-a.lat; if(Math.abs(a.h-b.h)>1.6)continue;
      if(Math.abs(ds)<2.3&&Math.abs(dl)<1.65){ const ra=a.aegis>0||a.comet>0||a.over>0,rb=b.aegis>0||b.comet>0||b.over>0; if(ra&&!rb){this.hit(b,'ram',a);} else if(rb&&!ra){this.hit(a,'ram',b);}
        const wa=.3+a.st.weight,wb=.3+b.st.weight,t=wa+wb, pen=1.65-Math.abs(dl), d=sgn(dl||rnd(-1,1)); if(pen<2.3-Math.abs(ds)){ if(!a.rail)a.lat-=d*pen*wb/t; if(!b.rail)b.lat+=d*pen*wa/t; if(Math.cos(a.th)>.3){a.th-=d*.1*wb/t;b.th+=d*.1*wa/t;} } else { const p=(2.3-Math.abs(ds))*sgn(ds); a.s=this.track.wrap(a.s-p*wb/t);a.prog-=p*wb/t;b.s=this.track.wrap(b.s+p*wa/t);b.prog+=p*wa/t; const dv=(b.v-a.v)*.35; if(ds>0&&dv<0||ds<0&&dv>0){a.v+=dv*wb/t*1.4;b.v-=dv*wa/t*1.4;} }
        if(!(a.bumpT>this.t)){ a.bumpT=this.t+.35; this.emit('bump',{a,b}); } }
      else { const back=ds>0?a:b,front=ds>0?b:a,d=Math.abs(ds); if(d>3&&Math.abs(dl)<1.7&&front.v>18&&back.v>18&&!back.air){ back.slipOn=true; }
        if(d<2.4&&Math.abs(dl)<2.5&&Math.abs(a.v-b.v)>7&&!(back.nearT>this.t)&&!(front.nearT>this.t)){ for(const k of [a,b])if(k.v>22){ k.nearT=this.t+2; this.nerve(k,.06); if(k.player>=0)this.emit('near',{k,what:'kart'}); } } } }
    for(const k of K){ if(k.slipOn){k.slip+=dt/1.25; if(k.slip>=1){k.slip=0;this.boost(k,1,1.26,'slip');}} else k.slip=Math.max(0,k.slip-dt*1.2); k.slipOn=false; } }
  // ---------- world dangers
  hazards(dt){ const T=this.track; for(const z of this.hz){ const P=z.period*(this.final?.65:1)+1, tt=(this.raceT+z.phase)%P, hitD=z.type==='sweep'?1.9:1, warnD=1.4, a=P-hitD-warnD; const old=z.ph; if(tt<a){z.ph='idle';z.k=tt/a;} else if(tt<a+warnD){z.ph='warn';z.k=(tt-a)/warnD;} else {z.ph='hit';z.k=(tt-a-warnD)/hitD;}
      const hw=T.hwAt(z.s); if(z.type==='sweep'){ const d=(Math.floor((this.raceT+z.phase)/P)%2)?1:-1; z.x=d*(z.k*2-1)*(hw+9); } else z.x=z.lat;
      if(old!==z.ph){ for(const id of z.near){ const k=this.karts[id]; if(!z.hit.has(id)&&!k.out&&k.spin<=0){ this.nerve(k,.14); if(k.player>=0)this.emit('near',{k,what:'hazard'}); } } z.near.clear(); z.hit.clear(); this.emit('hazard',{z}); }
      if(z.ph==='hit'&&!(z.type==='burst'&&z.k>.7))for(const k of this.karts){ if(k.out||z.hit.has(k.id))continue; const ds=T.delta(k.s,z.s); if(Math.abs(ds)>z.r+5)continue; const d=Math.hypot(ds,k.lat-z.x); if(d<z.r+.6&&k.h<(z.type==='burst'?12:z.r*1.5)){ z.hit.add(k.id); this.hit(k,'burst',null); } else if(d<z.r+3&&k.v>18)z.near.add(k.id); } } }
  rank(){ const live=k=>k.out?-1e6-(k.outPos||0)*1e3:k.finished?1e7-k.finPos*1e3:this.mode==='battle'?k.score*10+k.cores:k.prog; this.ranked=[...this.karts].sort((a,b)=>live(b)-live(a)||a.id-b.id); this.ranked.forEach((k,i)=>{ const p=i+1; if(p!==k.pos){ const o=k.pos;k.pos=p; if(k.player>=0&&this.raceT>1)this.emit('pos',{k,from:o,to:p}); } }); }
  rules(dt){ if(this.state==='done')return; const live=this.karts.filter(k=>!k.out), hum=this.humans;
    if(this.mode==='maw'){ const last=this.ranked.filter(k=>!k.out).at(-1); if(live.length>1){ this.mawT-=dt; const gap=last.prog-this.maw;
        if(this.mawS==='wait'){ const want=last.prog-(48-Math.min(10,this.eliminations)); this.maw+=Math.max(0,last.v*Math.cos(last.th)*dt+(want-this.maw)*Math.min(1,dt*.9)); if(this.mawT<=0){this.mawS='lunge';this.mawT=9;this.emit('lunge',{last});} }
        else { this.maw+=(Math.max(12,Math.min(last.v,this.topSpeed(last)*1.12))+8+this.eliminations*.25)*dt; if(this.mawT<=0){this.mawS='wait';this.mawT=9;this.emit('mawFail',{});} }
        for(const k of live)if(k.prog<this.maw+3&&this.karts.filter(o=>!o.out).length>1){ this.eliminations++; this.eliminate(k,'maw'); this.mawS='wait'; this.mawT=Math.max(6,13-this.eliminations*.6); break; } } }
    if(this.mode==='battle'){ if(live.length<=1||this.raceT>this.timeLimit||hum.every(k=>k.out))this.end(); return; }
    if(this.mode==='maw'){ if(live.length<=1||hum.every(k=>k.out))this.end(); return; }
    if(hum.length&&hum.every(k=>k.finished))this.end(); else if(this.mode!=='roam'&&hum.some(k=>k.finished)){ if(this.lastCall===undefined){this.lastCall=30;this.emit('lastCall',{});} this.lastCall-=dt; if(this.lastCall<=0)this.end(); } }
  end(){ if(this.state==='done')return; this.state='done'; // settle everyone still racing by current order and pace
    this.rank(); const L=this.track.length*this.laps; this.order=[...this.ranked]; let lt=this.raceT; this.order.forEach((k,i)=>{ if(!k.finished&&!k.out){ const v=Math.max(20,this.topSpeed(k)*.93); k.estTime=this.mode==='battle'||this.mode==='maw'?this.raceT:Math.max(lt+.08,this.raceT+(L-k.prog)/v); lt=k.estTime; } else {k.estTime=k.time; if(k.finished)lt=k.time;} k.endPos=i+1; k.pts=POINTS[i]||0; });
    this.emit('end',{order:this.order}); }
  // ---------- rivals
  ai(k,dt){ const T=this.track,I=k.in,top=this.topSpeed(k),S=k.s,D=k.dir||1; I.thr=1;I.brk=0; I.over=false;
    // pace: rivals stay in the fight without being glued to the player
    const h=this.humans.filter(o=>!o.out)[0]; let rb=this.cls.ai*(.95+.05*k.skill); if(h&&!this.arena&&!k.finished){ const d=(h.prog-k.prog)/100; rb*=1+clamp(d*.035,-.09,.1); } if(this.mode==='maw')rb*=1-.012*(k.id%4); k.rb=k.finished?.8:rb;
    const at=(d)=>T.kap[Math.floor(T.wrap(S+d*D)/T.ds)%T.N]; let ka=0; for(const d of [6,14,22,30,40])ka+=at(d)/5; const hw=T.hwAt(S), hwA=T.hwAt(S+20*D), lim=hwA-(this.arena?6:2.4);
    k.aiT-=dt; if(k.aiT<=0){ k.aiT=rnd(1.2,3.5); k.lane=rnd(-1,1); const box=!k.item&&this.boxes.filter(b=>b.off<=0&&T.delta(b.s,S)*D>8&&T.delta(b.s,S)*D<60).sort((a,b)=>Math.abs(a.lat-k.lat)-Math.abs(b.lat-k.lat))[Math.floor(rnd(2))]; k.want=box?box.lat:null; if(this.arena){ const t=this.karts.filter(o=>o!==k&&!o.out).sort((a,b)=>this.dist(a,k)-this.dist(b,k))[0]; if(t&&k.item&&rnd()<.7)k.want=t.lat; if(rnd()<.06)k.dir*=-1; } }
    let lt=k.want!=null?k.want:clamp(ka*650,-lim*.75,lim*.75)*(this.arena?0:k.skill)+k.lane*lim*(Math.abs(ka)>.01?.25:.6);
    const dodge=(ds,lat,w,near=2,far=36)=>{ const d=T.delta(ds,S)*D; if(d>-near&&d<far&&Math.abs(lt-lat)<w){ const sd=Math.abs(k.lat-lat)<.3?(lat>0?-1:1):sgn(k.lat-lat); lt=lat+sd*w; if(Math.abs(lt)>lim)lt=lat-sd*w; } };
    for(const o of T.islands){ const d=T.delta(o.s,S)*D; if(d<55&&d>-o.len-2&&(D>0||d<55)&&Math.abs(lt-o.lat)<o.w/2+2){ lt=o.lat+sgn(k.lat-o.lat||k.lane)*(o.w/2+2.6); } }
    for(const p of this.proj)if(p.type==='mine'||p.type==='thumper')if(k.skill>.7)dodge(p.s,p.lat,2.8);
    for(const z of this.hz)if(z.ph!=='idle'&&k.skill>.55&&z.type==='burst')dodge(z.s,z.lat,z.r+1.6,1,45); else if(z.type==='sweep'&&z.ph==='hit'&&k.skill>.75&&z.k<.8)dodge(z.s,z.x,z.r+2,1,24);
    if(this.collapseP>0)for(const c of T.collapse)if(T.delta(c.s,S,1)<45||T.inSpan(S,c)){ const m=hw-c.amt-2; if(c.side>0)lt=Math.min(lt,m);else lt=Math.max(lt,-m); }
    lt=clamp(lt,-lim,lim); if(this.arena)for(const sd of [-1,1])if(T.openAt(T.wrap(S+12*D),sd)&&sd*k.lat>hw-12)lt=sd*(hw-15); const look=Math.max(9,k.v*.55), a=Math.atan2(lt-k.lat,look), thT=D>0?a:Math.PI-a, err=ang(thT-k.th), need=at(3)*k.sdot;
    const grip=1.12+.55*k.st.handling;
    if(k.drift){ I.steer=clamp((err*3.2+need-k.drift*(1.02+.12*k.st.handling))/.72*k.drift,-1,1)*k.drift; I.drift=!(Math.abs(ka)*k.v<.3||sgn(ka*D)!==k.drift||err*k.drift<-.6); }
    else { I.steer=clamp((err*3.2+need)/grip,-1,1); I.drift=!this.arena&&!k.glide&&(!k.air||k.pd&&k.launchT>.6)&&k.v>top*.6&&Math.abs(ka)*k.v>.5&&k.skill>.5&&sgn(I.steer)===sgn(ka)&&(k.pd||Math.abs(I.steer)>.3); }
    if(k.v<4&&k.spin<=0&&k.respawn<=0&&this.raceT>3){ k.stuck=(k.stuck||0)+dt; if(k.stuck>1.8){k.stuck=0;this.doRespawn(k,true);} } else k.stuck=0;
    if(k.nerve>=1&&Math.abs(ka)<.008&&rnd()<dt)I.over=true;
    // items: think, then act
    I.item=false; I.back=false; if(k.item&&!k.finished){ k.aiItemT-=dt; if(k.aiItemT<=0){ k.aiItemT=rnd(.5,1.6)/k.skill; const it=k.item, str=Math.abs(ka)<.01, near=(lo,hi,w=3)=>this.karts.some(o=>{ if(o===k||o.out)return false; const d=T.delta(o.s,S)*D; return d>lo&&d<hi&&Math.abs(o.lat-k.lat)<w; }); let u=false;
        if(it==='surge'||it==='surge3')u=str||rnd()<.2; else if(it==='shard'||it==='shard3'){ if(near(4,40,2.6))u=true; else if(near(-25,-3,2.4)&&rnd()<.5){u=true;I.back=true;} } else if(it==='mine')u=near(-28,-3,4)||rnd()<.12; else if(it==='nova')u=near(-11,11,9)||this.proj.some(p=>p.tg===k&&this.dist(p,k)<16); else if(it==='thumper')u=near(12,45,7); else if(it==='stalker')u=k.pos>1||this.arena; else u=rnd()<.5; I.item=u; } }
  }
}
