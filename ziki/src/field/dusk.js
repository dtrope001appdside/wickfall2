// An unhurried way out, about a minute and a half, only for those who want it: soft lights that answer one touch,
// four slow breaths with Ziki, then the lights go to sleep one by one and the screen is simply dark.
import {createKit,CREAM,al,mix,slide,found} from './kit.js';
import {createStage} from './stage.js';
import {COLOURS} from '../core/colours.js';
import {clamp,smooth,lerp,damp} from '../core/util.js';
import {zeds} from '../little/draw.js';
import {finish} from '../core/rest.js';
const TAU=Math.PI*2,IN=4,OUT=6,BREATHS=4,N=7,WAIT=12,HUE=['#e9dcc0','#cfd8ea','#d9cfe6','#b9cfe4','#c4dfe0','#dfe3ea','#e6d3c4'],TUNE=[1,1.125,1.25,1.5,1.6667,1.875,2];
// where the lights wait, as parts of the free part of the screen
const SPOT=[[.16,.3],[.38,.12],[.64,.2],[.86,.36],[.8,.68],[.5,.86],[.2,.66]];
export default ctx=>{
 const{ui,t}=ctx,K=createKit(ctx),S=createStage(ctx);let st='lights',T=0,A=0,L=[],n=0,dark=0,b=0,going=false,W=0,H=0,mid={x:0,y:0},V=null,gone=0,still=0,young=false,told=-1,done=true;
 const leave=()=>{if(going)return;going=true;ctx.audio.stopVoice?.();if(S.free)finish(ctx);ctx.go('start');};
 const to=s=>{st=s;T=0;};
 // ages 4 to 7 hear every step; the words on the screen are the words that are spoken
 const speak=id=>{if(!young)return;done=false;Promise.resolve(ctx.audio.voice?.(id)).then(()=>{done=true;},()=>{done=true;});};
 function shot(first){const p=H>=W;S.shot(p?{x:0,y:.6,w:2.3,h:1.6,rx:.5,ry:.55,rw:.62,rh:.3,yaw:3,pitch:4}:{x:0,y:.6,w:2.9,h:1.7,rx:.5,ry:.56,rw:.34,rh:.42,yaw:3,pitch:4},first?0:.6);}
 const breath=()=>{const c=T%(IN+OUT);return c<IN?smooth(c/IN):1-smooth((c-IN)/OUT);};
 return{
  enter(p={}){S.free=p.from==='field';const wild=ctx.save.data.age==='wild';young=ctx.save.data.age==='little';told=-1;done=true;T=A=dark=b=0;n=0;gone=0;going=false;st='lights';W=0;V=new ctx.THREE.Vector3();S.enter({biome:wild?'canopy':'nest',style:wild?'wild':'little',mood:'dusk'});ctx.gfx.setGrey(.42,0);still=0;S.turn(-.75,true);S.ziki.pose('idle');{const j=ctx.save.data.field.journal,c=wild&&j.length?j[j.length-1].colour:S.colour()||'green';S.ziki.setSkin(mix(found(c),'#8296b4',.5),0);if(!wild)S.ziki.setBands((ctx.save.data.little.bands||[]).slice(-5).concat([0,0,0,0,0]).slice(0,5).map(b=>COLOURS[b]?mix(COLOURS[b],'#8296b4',.4):null));}ctx.audio.music?.('dusk',3);
   L=SPOT.map((p,i)=>({p,i,x:0,y:0,on:0,go:false,out:0,order:-1,hue:HUE[i],ph:i*1.7}));if(young){ctx.audio.preload?.(['dusk.in','dusk.breathe',...[1,2,3,4].flatMap(i=>['dusk.in'+i,'dusk.out'+i]),'dusk.sleep','dusk.end']);speak('dusk.in');}},
  exit(){ctx.gfx.rest?.(false);S.exit();},
  update(dt){T+=dt;A+=dt;if(ui.W!==W||ui.H!==H){const f=W===0;W=ui.W;H=ui.H;shot(f);}
   if(st==='lights'){ // whoever does not touch loses nothing: the lights wake by themselves in the end
    still+=dt;if(n<N&&still>WAIT){still=WAIT-1.3;const l=L.find(l=>!l.go);if(l){l.self=true;wakeUp(l);}}
    if(n>=N&&L.every(l=>l.on>.98)&&(L.t=(L.t||0)+dt)>1.2){to('settle');S.turn(-.35);speak('dusk.breathe');}}
   else if(st==='settle'){b=damp(b,.08+.08*Math.sin(A),2,dt);if(T>(young?2.6:.4)&&(done||T>9))to('breathe');}
   else if(st==='breathe'){b=breath();{const c=T%(IN+OUT),k=Math.floor(T/(IN+OUT))*2+(c<IN?0:1);if(k!==told&&k<BREATHS*2){told=k;speak('dusk.'+(k%2?'out':'in')+((k>>1)+1));}}if(T>=(IN+OUT)*BREATHS){to('sleep');S.ziki.pose('sleep');S.turn(-.7);ctx.audio.music?.('sleep',6);speak('dusk.sleep');told=-1;}}
   else if(st==='sleep'){b=damp(b,0,2,dt);const k=Math.floor((T-1)/1.05);for(const l of L)if(l.order<=k&&!l.off){l.off=true;ctx.audio.play?.('drop',{gain:.25*(1-l.order/9),pitch:TUNE[N-1-l.order]*.5});}dark=smooth((T-3)/9);if(T>7.4&&told!==99){told=99;speak('dusk.end');}if(T>13.5)to('black');}
   else{dark=1;ctx.gfx.rest?.(true);if(ctx.breaking&&T>70)leave();}
   for(const l of L){l.on=damp(l.on,l.go?1:0,l.go?2.6:3,dt);l.out=damp(l.out,l.off?1:0,2.2,dt);}
   // Ziki's sides fill and empty
   const z=S.ziki.root;if(!ctx.reduced||st==='breathe')z.scale.set(1+b*.015,1+b*.045,1+b*.11);S.update(dt);S.screen(V.set(0,.55,0),mid);},
  drawUI(){const g=ui.g,u=ui.u,s=K.safe(),port=ui.portrait;g.save();g.globalAlpha=1;{const l=g.createLinearGradient(0,0,0,ui.H);l.addColorStop(0,al('#1c2c4c',.66));l.addColorStop(.55,al('#22385a',.42));l.addColorStop(1,al('#101c34',.72));g.fillStyle=l;g.fillRect(0,0,W=ui.W,H=ui.H);}
   const R0=Math.min(ui.W*.35,ui.H*.31),ring=st==='lights'?1:.86+b*.34;
   // the glow that breathes
   const gl=st==='settle'?clamp(T/2):st==='breathe'?1:st==='sleep'?1-clamp(T/4):0;if(gl>0){const r=R0*(1+b*.55),q=g.createRadialGradient(mid.x,mid.y,r*.15,mid.x,mid.y,r);q.addColorStop(0,al('#cfdcf0',(.14+.2*b)*gl));q.addColorStop(.62,al('#8fa9cf',(.08+.12*b)*gl));q.addColorStop(1,al('#8fa9cf',0));g.fillStyle=q;g.beginPath();g.arc(mid.x,mid.y,r,0,7);g.fill();g.beginPath();g.arc(mid.x,mid.y,R0*ring,0,7);g.strokeStyle=al(CREAM,.16*gl);g.lineWidth=1.5*u;g.stroke();}
   // the lights: they wait in the leaves, then come to a ring round Ziki
   const top=s.t+76*u,hh=s.b-top-10*u,z=30*u;for(const l of L){const sway=ctx.reduced?0:1,hx=s.l+z+(s.w-z*2)*l.p[0]+Math.sin(A*.5+l.ph)*9*u*sway,hy=top+hh*l.p[1]+Math.cos(A*.43+l.ph)*8*u*sway,a=-Math.PI/2+l.i*TAU/N+(st==='lights'?0:Math.sin(A*.07)*.12),q=smooth((l.on-.15)/.85),rx=mid.x+Math.cos(a)*R0*ring,ry=mid.y+Math.sin(a)*R0*ring*.98;l.x=lerp(hx,rx,q);l.y=lerp(hy,ry,q);
     const live=1-l.out,p=.5+.5*Math.sin(A*.9+l.ph),r=(11+9*l.on+(st==='breathe'?4*b:0))*u*(ui.isDown('light'+l.i)?.9:1),al0=(l.go?.95:.5+.16*p)*live;if(al0<.01)continue;
     const o=g.createRadialGradient(l.x,l.y,0,l.x,l.y,r*4.2);o.addColorStop(0,al(l.hue,.55*al0));o.addColorStop(.35,al(l.hue,.2*al0));o.addColorStop(1,al(l.hue,0));g.fillStyle=o;g.fillRect(l.x-r*4.2,l.y-r*4.2,r*8.4,r*8.4);
     const c=g.createRadialGradient(l.x-r*.25,l.y-r*.3,0,l.x,l.y,r);c.addColorStop(0,al('#fffbea',al0));c.addColorStop(.5,al(mix(l.hue,'#fff6dc',.35),al0*.95));c.addColorStop(1,al(l.hue,al0*.55));g.fillStyle=c;g.beginPath();g.arc(l.x,l.y,r,0,7);g.fill();
     if(!l.go){g.beginPath();g.arc(l.x,l.y,r*(1.7+.25*p),0,7);g.strokeStyle=al(l.hue,.34*live);g.lineWidth=1.4*u;g.stroke();}
     if(st==='lights'&&!l.go&&ui.zone('light'+l.i,l.x-34*u,l.y-34*u,68*u,68*u,t('d.light')+' '+(l.i+1),{r:34*u}))wakeUp(l);}
   // few words, never two lines at once
   // on a wide screen the words of the breath stand beside the ring, not in it
   const wide=!port&&st!=='lights',edge=R0*1.24+34*u,bx=wide?ui.mx(s.l,mid.x-edge-s.l):0,bw=Math.max(80,mid.x-edge-s.l);
   const say=(k,a,o={})=>{if(a<=0)return;g.globalAlpha=a;if(wide){K.block(t(k),bx,mid.y-60*u,bw,90*u,{size:(o.size||25)*u,min:15,weight:600,fam:'Fredoka',align:'center',valign:'middle',lh:1.15,glow:true});g.globalAlpha=1;return;}{const z=(o.size||25)*u,ww=s.w-(port?0:120*u);if(K.measure(t(k),z,600)<=ww)K.shadowText(t(k),ui.W/2,s.t+(port?92:20)*u,{size:z,align:'center',max:ww,weight:600});else K.block(t(k),ui.W/2-ww/2,s.t+(port?72:4)*u,ww,z*2.6,{size:z,min:14,weight:600,fam:'Fredoka',align:'center',lh:1.2,glow:true});}g.globalAlpha=1;};
   if(st==='lights')say(young?'say.dusk.in':'d.in',slide(T-.6,1.2)*(1-clamp((n-3)/2)),{size:young?20:25});
   if(st==='settle')say(young?'say.dusk.breathe':'d.breathe',clamp(T/.8),{size:young?20:25});
   if(st==='breathe'){const c=T%(IN+OUT),k=Math.floor(T/(IN+OUT)),inn=c<IN,f=inn?Math.min(1,c/.7,(IN-c)/.6):Math.min(1,(c-IN)/.7,(IN+OUT-c)/.8);say(young?`say.dusk.${inn?'in':'out'}${Math.min(BREATHS,k+1)}`:inn?'d.bin':'d.bout',clamp(f),{size:young?25:30});for(let i=0;i<BREATHS;i++){const x=(wide?bx+bw/2:ui.W/2)+(i-(BREATHS-1)/2)*20*u*(ctx.i18n.rtl()?-1:1),y=wide?mid.y+52*u:s.b-26*u;g.beginPath();g.arc(x,y,4.2*u,0,7);g.fillStyle=al(CREAM,i<k?.85:i===k?.35+.4*b:.2);g.fill();}}
   if(st==='sleep'){g.fillStyle=al('#03060f',dark);g.fillRect(0,0,ui.W,ui.H);zeds(g,mid.x+R0*.3,mid.y-R0*.1,R0*.3,A,clamp((T-1)/2)*(1-.5*dark));say(young?'say.dusk.sleep':'d.out',clamp((T-.4)/1)*clamp((6-T)/1.5),{size:young?20:25});say(young?'say.dusk.end':'d.end',clamp((T-7.5)/1.2)*clamp((13.4-T)/1.8),{size:young?22:30});}
   if(st==='black'){g.fillStyle='#03060f';g.fillRect(0,0,ui.W,ui.H);zeds(g,ui.W/2,ui.H*.48,R0*.3,A,.5*(1-smooth((T-60)/30)));const r=24*u;if(T>1&&K.round('home',ui.W/2,s.b-r-8*u,r,'home',{label:t('f.home'),esc:true,alpha:.4*clamp((T-1)/2)}))leave();}
   else{const bar=Math.max(40,40*u);if(K.round('skip',ui.mx(s.l+bar/2),s.t+bar/2,bar/2,'close',{label:t('d.skip'),esc:true,alpha:.75*(1-dark*.6)}))leave();}
   g.restore();if(K.ribbon(st==='black'?.5:.85))leave();ui.say(st==='lights'?t('d.in'):st==='breathe'||st==='settle'?t('d.breathe'):st==='sleep'?t('d.out'):t('d.end'));}
 };
 function wakeUp(l){if(!l.self)still=0;l.go=true;l.order=n;n++;ctx.audio.play?.('chime',{gain:l.self?.4:.7,pitch:TUNE[l.order]*.5});S.ziki.look(S.at(l.x||ui.W/2,l.y||0,1.4,new ctx.THREE.Vector3()));if(n===N)setLook();}
 function setLook(){S.ziki.look(null);}
};
