// After the adventure: choose something real, choose how hard and perhaps draw a twist, put the phone away, come back and say how it went,
// choose a colour and a shape for the plant that grows from it, and keep it in the notebook. Nothing here ever asks a child to hurry or to return.
import {createKit,draw,CREAM,DEEP,AMBER,INK,INK2,CORAL,al,lt,dk,mix,slide,pop,found,onDark,plantName,words,night} from './kit.js';
import {createStage} from './stage.js';
import {createBook} from './notebook.js';
import {pick,mission,own,sort,KINDS} from './missions.js';
import {act,still,party} from './act.js';
import {stepPic} from './step-pics.js';
import {plantOf,blooms} from './plant3d.js';
import {SHAPES} from './pictures.js';
import {COLOURS,FOUND} from '../core/colours.js';
import {FONT} from '../core/ui.js';
import {rtl} from '../core/i18n.js';
import {clamp,ease,smooth,lerp} from '../core/util.js';
import {today} from '../core/save.js';
import './mission-steps.js';
import './mission-secrets.js';
import {left,share,mins,minutes,over,phone,awake,finish} from '../core/rest.js';
import {zeds} from '../little/draw.js';
// round the wheel like a rainbow, then the colours of earth and stone
const CID=['yellow','coral','pink','violet','blue','green','brown','black','white'].filter(c=>FOUND[c]),LIGHT=new Set(['yellow','pink','green','white','coral']),TAU=Math.PI*2,CARE=new Set(['bark','leaves','signs','clouds','shadow','paces','crossbar','faces','parkgolf','chalk','giant','soundmap','waterrun','sneak']),BEAT=60/118,JAM=360,TICK=.72;
// how far world.plant() is grown when nothing was counted: it draws a closed bud of its own
const BUD=1;
export default ctx=>{
 const {ui,t}=ctx,K=createKit(ctx),S=createStage(ctx),B=createBook(ctx,K,{fix:e=>fix(e),drop:e=>{gone=e;ui.refocus();}});let edit=null,gone=null,small=false,mood=null,st='choose',T=0,A=0,three=[],round=0,m=null,find=null,step=0,chosenAt=-1,from=null,out={x:0,y:0},grown=null,rect=null,leaving=false,wake=0,W=0,H=0,book=null,flash=0,late=false,rung=0,rungAt=0,lv=0,tw=null,twAt=-9,lvAt=-9,heard=0,letter=false,letterAt=0,shook=-9,hid=true,hidAt=-9,sc=null,beats=0,jam=0,ticks=0,only=null,played=false,after=null,acting=false;
 const d=()=>ctx.save.data,F=()=>d().field,save=()=>{if(!ctx.preview)ctx.save.write();};
 const deal=()=>{three=pick('wild',F().journal,today(),round,only);};
 const rest=v=>ctx.gfx.rest?.(v);
 const to=(s,o)=>{if(st==='dark'||st==='bye')rest(false);st=s;ui.refocus();T=0;chosenAt=-1;if(o?.rect)rect=o.rect;if(s==='back')small=true;else if(s==='brief')small=true;else if(s==='choose')small=false;};
 const leave=(n,p)=>{if(leaving)return;leaving=true;if(n==='start'&&st==='bye')finish(ctx);ctx.go(n,p);};
 // the living world is only wanted for some of the steps
 let on=false;const world=(biome,mood)=>{if(on)S.exit();S.enter({biome,style:'wild',mood,seed:'field'});on=true;W=0;};
 const calm=()=>{on||world('canopy','golden');};
 function shots(){const p=H>=W;if(st==='beat'||st==='count')S.shot(p?{x:.1,y:.62,w:2.3,h:1.7,rx:.5,ry:.64,rw:.92,rh:.4,yaw:0,pitch:5}:{x:.1,y:.62,w:2.6,h:1.6,rx:.5,ry:.52,rw:.7,rh:.7,yaw:0,pitch:5},st==='count'?0:.5);
  else if(st==='grow'&&sc)S.shot(p?{x:.55,y:1.05,w:4,h:2.9,rx:.5,ry:.53,rw:.96,rh:.42,yaw:8,pitch:5}:{x:.55,y:1.1,w:3.4,h:2.9,rx:rtl()?.34:.66,ry:.38,rw:.6,rh:.7,yaw:8,pitch:5},A?1.2:0);
  else if(st==='grow')S.shot(p?{x:.62,y:1.05,w:4.3,h:2.9,rx:.5,ry:.4,rw:.96,rh:.6,yaw:8,pitch:5}:{x:.5,y:1.15,w:3.6,h:2.9,rx:.5,ry:.42,rw:.7,rh:.72,yaw:8,pitch:5},A?1.2:0);
  else if(st==='bye'&&!late)S.shot(p?{x:.12,y:.62,w:2,h:1.5,rx:.5,ry:.6,rw:.9,rh:.4,yaw:-4,pitch:5}:{x:.12,y:.6,w:2.2,h:1.35,rx:.5,ry:.6,rw:.6,rh:.42,yaw:-4,pitch:5},1.6);
  else if(st==='bye')S.shot(p?{x:.1,y:.6,w:3,h:2,rx:.5,ry:.6,rw:.9,rh:.4,yaw:-4,pitch:7}:{x:.1,y:.6,w:3,h:1.9,rx:.5,ry:.66,rw:.6,rh:.46,yaw:-4,pitch:7},1.6);else S.shot({x:0,y:1.6,w:9,h:6,rx:.5,ry:.5,rw:1,rh:1,yaw:-8,pitch:3},A?1:0);}

 // ---- choose ----
 const SORTS=[...KINDS.filter(k=>sort('wild',k).length),'out'];
 function choose(dt){const s=K.safe(),u=ui.u,port=ui.portrait,low=ui.H<420,kick=only?t(only==='out'?'f.out':'k.'+only):t(ctx.breaking?'r.kick':'f.kick');K.scrim(0,ui.H,.5,.72);
  const bar=Math.max(40,40*u),hy=s.t+bar/2;if(K.round('no',ui.mx(s.l+bar/2),hy,bar/2,'close',{label:t('f.no'),esc:true}))from==='menu'?leave('start'):rests()>0&&F().active?(take(F().active),dark()):ctx.breaking?leave('start'):bye();
  const q=Math.max(38,38*u),fg=Math.min(9*u,(s.w-q*7)/6),fw=q*7+fg*6,titleW=s.w-bar*2-24*u-(low?fw+20*u:0);const ts=Math.min(25*u,25*u*titleW/K.measure(t('f.choose'),25*u,700));if(low)ui.text(t('f.choose'),ui.mx(s.l+bar+14*u),hy,{size:ts,weight:700});
  else if(port){ui.text(kick,ui.W/2,hy-1,{size:Math.max(12.5,14.5*u),weight:600,align:'center',color:AMBER});ui.text(t('f.choose'),ui.W/2,s.t+bar+14*u,{size:Math.min(26*u,26*u*s.w/K.measure(t('f.choose'),26*u,700)),weight:700,align:'center'});}
  else{ui.text(kick,ui.W/2,hy-15*u,{size:14.5*u,weight:600,align:'center',color:AMBER});ui.text(t('f.choose'),ui.W/2,hy+11*u,{size:ts,weight:700,align:'center'});}
  if((!only||sort('wild',only).length>3)&&K.round('swap',ui.mx(s.r-bar/2),hy,bar/2,'swap',{label:t('f.swap')})){round++;hid=true;deal();T=.0;ui.refocus();ctx.audio.play?.('leaf');}
  // round pictures, one for each kind: a tap shows only those, another tap shows all again
  const fy=low?hy:s.t+bar+(port?36:14)*u+q/2,f0=low?s.r-bar-14*u-fw:(ui.W-fw)/2;SORTS.forEach((n,i)=>{const on=only===n,l=t(n==='out'?'f.out':'k.'+n);if(K.round('sort.'+n,ui.mx(f0+q/2+i*(q+fg)),fy,q/2,n==='out'?'sun':n,{on,label:on?t('f.sort0'):t('f.sort',{k:l})})){only=on?null:n;round=0;deal();T=0;ctx.audio.play?.('mote',{pitch:.9+i*.08});}});
  const top=low?s.t+bar+10:fy+q/2+(port?12:18)*u,gap=(port?11:14)*u;let hit=null;
  const dark_=i=>i===2&&!only&&hid;three.forEach((mm,i)=>{const k=slide(T-.08-i*.09,.55),c=COLOURS[mm.colour];let x,y,w,h;if(port){w=Math.min(s.w,560*u);h=Math.min((s.b-top-gap*2)/3,230*u);x=(ui.W-w)/2;y=top+((s.b-top)-(h*three.length+gap*(three.length-1)))/2+i*(h+gap);}else{const full=Math.min(s.w,1180*u);w=(full-gap*2)/3;h=Math.min(s.b-top,500*u);x=ui.mx((ui.W-(w+gap)*three.length+gap)/2+i*(w+gap),w);y=top+((s.b-top)-h)/2;}
   const g=ui.g,dn=ui.isDown('card'+i),hot=ui.isHot('card'+i)&&!ctx.touch,z=dn?.975:hot?1.012:1;g.save();g.globalAlpha=clamp(k*1.3);g.translate(x+w/2,y+h/2+(1-k)*36);const fq=i===2&&!only?ctx.reduced?1:clamp((A-hidAt)/.4):1;g.scale(z*(fq<1&&!hid?Math.abs(Math.cos(Math.PI*(1-fq)))*.98+.02:1),z);g.translate(-w/2,-h/2);
   const r=22*u;if(dark_(i)||fq<.5&&!hid){mystery(w,h,r);g.restore();if(ui.zone('card2',x,y,w,h,t('f.mys')+'. '+t('f.mys2'),{r})&&T>.25&&hid){hid=false;hidAt=A;[0,1,2,3].forEach(j=>setTimeout(()=>ctx.audio.play?.(j<3?'mote':'chime',{pitch:.8+j*.2}),j*110));}return;}K.glass(0,0,w,h,{r,a:.84,tint:mix('#0a2f39',c,.1)});let px,py,pw,ph,tx,ty,wv,hv;const pad=14*u;
   if(port){pw=Math.min(h*1.02,w*.44);ph=h;px=rtl()?w-pw:0;py=0;tx=rtl()?pad:pw+pad;ty=pad*.8;wv=w-pw-pad*1.9;hv=h-pad*1.6;}else{pw=w;ph=low?h*.5:h*.6;px=0;py=0;tx=pad;ty=ph+pad*.75;wv=w-pad*2;hv=h-ph-pad*1.5;}
   g.save();ui.path(0,0,w,h,r);g.clip();K.picture(mm.pic,px,py,pw,ph);const l=port?g.createLinearGradient(rtl()?px:px+pw,0,rtl()?px+26*u:px+pw-26*u,0):g.createLinearGradient(0,py+ph,0,py+ph-26*u);l.addColorStop(0,'rgba(8,40,48,.75)');l.addColorStop(1,'rgba(8,40,48,0)');g.fillStyle=l;g.fillRect(px,py,pw,ph);g.fillStyle=c;if(port)g.fillRect(rtl()?px-3*u:px+pw,0,3*u,h);else g.fillRect(0,py+ph,w,3*u);g.restore();
   // the levels this child has managed before, only once there is one
   const won=[1,2,3].map(n=>own(F().journal,mm.id,n).done);if(won.some(Boolean)){const q=6.5*u,bx=rtl()&&port?px+pw-q*8.6-9*u:px+9*u,by=py+ph-q*3-9*u;ui.path(bx,by,q*8.6,q*2.9,q*1.45);g.fillStyle='rgba(6,34,42,.78)';g.fill();won.forEach((on,j)=>pip(bx+q*(1.8+(rtl()?2-j:j)*2.5),by+q*1.45,q*.86,on));}
   const kz=Math.max(12.5,14*u),head=kz*1.7;draw(g,'i.'+mm.kind,rtl()?tx+wv-kz*.62:tx+kz*.62,ty+kz*.6,kz*1.35,{color:lt(c,.35)});ui.text(t('k.'+mm.kind),rtl()?tx+wv-kz*1.6:tx+kz*1.6,ty+kz*.66,{size:kz,weight:600,color:lt(c,.4)});
   const kw=K.measure(t('k.'+mm.kind),kz,600)+kz*2.4,mz=Math.max(12,kz*.9),far=mm.out?'  ·  '+t('f.out'):'';let mt=t('f.mins',{n:mm.mins})+far;if(K.measure(mt,mz,500,FONT.text)>wv-kw)mt=t('f.minsh',{n:mm.mins})+far;if(K.measure(mt,mz,500,FONT.text)>wv-kw)mt=t('f.minsh',{n:mm.mins});ui.text(mt,rtl()?tx:tx+wv,ty+kz*.66,{size:mz,weight:500,fam:FONT.text,color:'rgba(255,243,216,.72)',align:'end',max:wv-kw});
   const TS=(port?21:low?18:26)*u;if(port){const need=K.block(t(mm.title),0,-9999,wv,TS*2.3,{dry:1,size:TS,min:13,weight:700,fam:FONT.title,lh:1.12})+K.block(t(mm.line),0,-9999,wv,hv-head-TS*1.2,{dry:1,size:15.5*u,min:12.5,lh:1.28})+4*u;ty+=Math.max(0,(hv-head-need)*.42);}const th=K.block(t(mm.title),tx,ty+head,wv,TS*2.3,{size:TS,min:13,weight:700,fam:FONT.title,lh:1.12,color:'#fff'});const rest=hv-head-th-4*u;if(rest>28&&K.block(t(mm.line),tx,-9999,wv,rest,{dry:1,size:12.5,min:12.5,lh:1.28})<=rest+4)K.block(t(mm.line),tx,ty+head+th+4*u,wv,rest,{size:(port||low?15.5:18)*u,min:12.5,color:'rgba(255,248,230,.92)',lh:1.28});
   ui.path(.8,.8,w-1.6,h-1.6,r);g.lineWidth=1.5;g.strokeStyle='rgba(255,243,216,.3)';g.stroke();g.restore();
   if(ui.zone('card'+i,x,y,w,h,t(mm.title)+'. '+t(mm.line)+' '+t('f.mins',{n:mm.mins})+(mm.out?', '+t('f.out'):''),{r})&&T>.25)hit={mm,rect:{x:x+px,y:y+py,w:pw,h:ph}};});
  if(hit){m=hit.mm;ctx.audio.play?.('leaf');twAt=-9;tw=null;lv=m.levels?next(m.id):0;played=false;letter=false;heard=0;lvAt=A;shook=-9;to('brief',{rect:hit.rect});}}

 // one of the three is a surprise: turn it over, and then take it or leave it
 function mystery(w,h,r){const g=ui.g,u=ui.u,port=ui.portrait,z=Math.min(w,h)*(port?.62:.44)*(ctx.reduced?1:1+.04*Math.sin(A*2.4));ui.path(0,0,w,h,r);const l=g.createLinearGradient(0,0,w,h);l.addColorStop(0,'#4a3596');l.addColorStop(1,'#221a50');g.fillStyle=l;g.fill();g.save();g.clip();g.lineWidth=1.5*u;g.strokeStyle='rgba(255,214,120,.13)';for(let i=-h;i<w;i+=22*u){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.moveTo(i+h,0);g.lineTo(i,h);g.stroke();}g.restore();ui.path(7*u,7*u,w-14*u,h-14*u,r*.75);g.lineWidth=1.6*u;g.strokeStyle='rgba(255,214,120,.6)';g.stroke();
  const X=port?(rtl()?w-h*.52:h*.52):w/2,Y=port?h/2:h*.36;g.save();g.translate(X,Y);if(!ctx.reduced)g.rotate(Math.sin(A*1.6)*.06);K.shadowText('?',0,z*.04,{size:z,weight:700,align:'center',color:AMBER});g.restore();const tx=port?(rtl()?14*u:h*1.02):14*u,tw_=port?w-h*1.02-14*u:w-28*u,ty=port?0:h*.62,th=port?h:h*.34,a=port?'start':'center',h1=K.block(t('f.mys'),0,-9999,tw_,th*.6,{dry:1,size:(port?22:26)*u,min:15,weight:700,fam:FONT.title,lh:1.12}),y0=port?ty+(th-h1-24*u)/2:ty;K.block(t('f.mys'),tx,y0,tw_,th*.6,{size:(port?22:26)*u,min:15,weight:700,fam:FONT.title,lh:1.12,align:a,color:'#fff'});K.block(t('f.mys2'),tx,y0+h1+3*u,tw_,40*u,{size:15.5*u,min:12.5,align:a,color:'#ffe3a6'});ui.read(t('f.mys'));}

 // ---- how hard ----
 const pip=(x,y,r,on)=>{const g=ui.g;g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=on?AMBER:'rgba(255,243,216,.18)';g.fill();g.lineWidth=Math.max(1,r*.22);g.strokeStyle=on?'#fff3c4':'rgba(255,243,216,.55)';g.stroke();};
 // the level played last, or the one after it when that one worked
 const next=id=>{const e=[...F().journal].reverse().find(e=>e.id===id&&e.level);return e?Math.min(3,e.level+(e.result==='yes'?1:0)):1;};
 const rule=()=>lv?`${t('f.level',{n:lv})}: ${t(`m.${m.id}.v${lv}`)}`:'',twist=()=>tw?`${t('f.tw')}: ${t('f.x.'+tw)}`:'',dare=()=>[rule(),twist()].filter(Boolean).join('\n');
 const best=n=>{const o=own(F().journal,m.id,n);return o.n!=null?t('f.mine',{n:o.n}):o.done?t('f.did'):'';};
 function drawTwist(){const l=[...m.tw].filter(x=>x!==tw);tw=l[Math.floor(Math.random()*l.length)];twAt=A;ctx.audio.play?.('leaf',{pitch:1.25});setTimeout(()=>ctx.audio.play?.('mote',{pitch:1.5}),170);}

 // ---- the order: what to do, what to notice ----
 function hero(){const port=ui.portrait;return port?{x:0,y:0,w:ui.W,h:ui.H*(small?.27:.43)+K.band}:{x:ui.mx(0,ui.W*(small?.36:.46)),y:0,w:ui.W*(small?.36:.46),h:ui.H};}
 function grownPicture(k,dim=0){const h=hero(),a=rect||h,q=ease.out(k),x=lerp(a.x,h.x,q),y=lerp(a.y,h.y,q),w=lerp(a.w,h.w,q),hh=lerp(a.h,h.h,q),g=ui.g;g.save();ui.path(x,y,w,hh,lerp(22*ui.u,0,q));g.clip();
  // painted once at its final size and simply moved until it gets there
  const f=Math.max(w/h.w,hh/h.h);g.translate(x+w/2,y+hh/2);g.scale(f,f);draw(g,m.pic,0,0,Math.min(h.w,h.h),{w:Math.round(h.w),h:Math.round(h.h),d:K.density});g.restore();if(dim){g.fillStyle=al('#04181f',dim);g.fillRect(x,y,w,hh);}return h;}
 function sheet(k){const port=ui.portrait,s=K.safe(),u=ui.u,h=hero();const r=port?{x:Math.max(s.l,ui.W/2-300*u)-4*u,y:h.h-30*u,w:Math.min(s.w,600*u)+8*u,h:0}:{x:0,y:s.t,w:Math.min(ui.W-h.w-s.p*1.4,620*u),h:s.b-s.t};
  if(port)r.h=s.b-r.y;else{const free=ui.W-h.w;r.x=rtl()?(free-r.w)/2-(4*u):h.w+(free-r.w)/2-4*u;}return r;}
 // the sheet of paper with the words of the mission: what to do, and the three things to notice
 function page(r,ph,go=0,fit=1){const u=ui.u*fit,g=ui.g,port=ui.portrait,low=ui.H<420;if(fit===1)K.paper(r.x,r.y,r.w,ph,{r:8,lines:0,seed:m.id});
  // everything on the sheet shares one scale, so a tall sheet gets bigger words and not a big empty end
  const z=low?1.18*u:port?clamp(ph/(390*ui.u),.8,1.4)*u:clamp(ph/(350*ui.u),.9,1.6)*u,pd=(low?12:20)*z,x=r.x+pd,w=r.w-pd*2,R=rtl(),kz=Math.max(12.5,14.5*z),foot=CARE.has(m.id)?(low?17:26)*z:0,fk=[t(m.title),go?needs():how()];
  const TT={size:(low?22:29)*z,min:15,weight:700,fam:FONT.title,lh:1.12},LL={size:(low?13.4:16)*z*(go?1.2:1),min:12,lh:1.27},iw=(low?20:28)*z,rz={size:(low?14:16.8)*z,min:12,weight:500,lh:1.12},rows=counts()?[['count',m.asks.count]]:[],nr=rows.length;
  const room=ph-pd*(low?1.2:1.5)-foot*(low?1.2:1.35)-go,h1=K.block(fk[0],0,-9999,w,TT.size*2.3,{...TT,dry:1}),part=(low?.54:.62)-(foot?.07:0),h2=K.block(fk[1],0,-9999,w,room*part,{...LL,dry:1}),DD={size:(low?13.4:16)*z*(go?1.12:1),min:12,weight:600,lh:1.24},h3=dare()?K.block(dare(),0,-9999,w-16*z,room*.26,{...DD,dry:1})+(low?6:12)*z:0,fix=kz*1.6+h1+h2+h3+(nr?(low?37:55)*z:0),rh=Math.min((low?25:42)*z,room-fix);if(nr&&rh<(low?20:30)*z&&fit>.8)return page(r,ph,go,fit-.06);const left=Math.max(0,room-fix-rh*nr),gap=left/3.2;
  let y=r.y+pd*(low?.55:.75)+gap*.55;draw(g,'i.'+m.kind,R?x+w-kz*.7:x+kz*.7,y+kz*.6,kz*1.4,{color:INK2});ui.text(t('k.'+m.kind)+'  \u00b7  '+t('f.mins',{n:m.mins}),R?x+w-kz*1.75:x+kz*1.75,y+kz*.66,{size:kz,weight:600,color:INK2});y+=kz*1.6;
  y+=K.block(fk[0],x,y,w,TT.size*2.3,{...TT,color:INK})+2*z;y+=K.block(fk[1],x,y,w,room*part,{...LL,color:'#4a392b'});if(h3){const p=(low?1:3)*z;ui.path(x-2*z,y+p,w+4*z,h3-p,8*z);g.fillStyle='rgba(122,90,192,.16)';g.fill();K.block(dare(),x+8*z,y+p,w-16*z,h3-p,{...DD,color:'#4b2f96',valign:'middle'});y+=h3;}if(nr){y+=gap+(low?3:5)*z;g.strokeStyle='rgba(120,84,44,.35)';g.lineWidth=1.2;g.setLineDash([5,5]);g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.stroke();g.setLineDash([]);y+=(low?9:15)*z;
  ui.text(t('f.keep'),R?x+w:x,y,{size:Math.max(12.5,(low?12.6:14.5)*z),weight:600,color:'#b4532e',max:w});y+=(low?8:16)*z;}
  rows.forEach(([ic,key],i)=>{const iz=Math.min(rh*.78,iw),cy=y+rh*(i+.5);draw(g,'i.'+ic,R?x+w-iz/2:x+iz/2,cy,iz,{color:'#7a5ac0'});K.block(t(key),R?x:x+iw+10*z,cy-rh*.5,w-iw-10*z,rh,{...rz,color:INK,valign:'middle'});});
  if(foot)ui.text(t('f.tell'),r.x+r.w/2,r.y+ph-go-foot*.5-pd*.25,{size:Math.max(12.5,(low?12.6:14.5)*z),weight:600,align:'center',color:'#b4532e',max:w});
  for(const s of[t(m.title),...fk[1].split('\n'),...dare().split('\n').filter(Boolean),...(foot?[t('f.tell')]:[]),...(nr?[t('f.keep')]:[]),...rows.map(([,q])=>t(q))])ui.read(s);}
 const plan=()=>({...(lv?{level:lv}:{}),...(tw?{twist:tw}:{})}),take=a=>{m=mission(a.id);lv=m.levels?a.level||1:0;tw=lv&&a.twist||null;};
 // what is needed, then three numbered steps
 const needs=()=>`${t('f.need')}: ${t(`m.${m.id}.need`)}`,how=()=>needs()+'\n'+[1,2,3].map(i=>`${i}. ${t(`m.${m.id}.${i}`)}`).join('\n');

 // The whole mission on one sheet, like a comic: three pictures, how hard, a twist, a sealed secret, and go
 const chosen=n=>{if(lv===n)return;lv=n;lvAt=A;ctx.audio.play?.('mote',{pitch:.9+n*.12});};
 function brief(dt){const u=ui.u,s=K.safe(),port=ui.portrait,low=ui.H<420,g=ui.g,R=rtl();g.fillStyle='#0a2a33';K.scrim(0,ui.H,.86,.94);grownPicture(clamp(T/.45));K.fade(1);if(port)K.scrim(0,90*u,.4,0);
  const bar=Math.max(40,40*u);if(K.round('back',ui.mx(s.l+bar/2),s.t+bar/2,bar/2,'back',{label:t('f.back'),esc:true})){to('choose');return;}
  const k=slide(T-.1,.45),r=sheet(k),bh=(low?48:58)*u,ph=r.h-bh-(low?7:12)*u,pd=(low?12:16)*u,x=r.x+pd,w=r.w-pd*2,care=CARE.has(m.id)?(low?17:21)*u:0,cnt=counts()&&m.best?(low?17:22)*u:0;g.save();g.globalAlpha=clamp(k*1.5);g.translate(0,(1-k)*50);K.paper(r.x,r.y,r.w,ph,{r:8,lines:0,seed:m.id});
  let y=r.y+(low?8:12)*u;const ts=(low?22:27)*u;y+=K.block(t(m.title),x,y,w,ts*1.3,{size:ts,min:15,weight:700,fam:FONT.title,lh:1.14,color:INK});y+=K.block(needs(),x,y,w,(low?18:40)*u,{size:(low?13.5:15)*u,min:12,weight:500,lh:1.2,color:'#6a5138'})+(low?4:7)*u;ui.read(needs());
  const lh=m.levels?Math.max(40,(low?42:50)*u):0,xh=lh,foot=(low?Math.max(lh,xh):lh+xh+7*u)+care+cnt+(low?8:12)*u,box={x,y,w,h:r.y+ph-foot-y-(low?4:8)*u};steps(box);y=r.y+ph-foot;if(cnt){ui.text(t('f.keep')+': '+t(m.asks.count),r.x+r.w/2,y+cnt*.4,{size:Math.max(12.5,(low?13:15)*u),weight:600,align:'center',color:'#5a34c0',max:w});ui.read(t('f.keep')+': '+t(m.asks.count));y+=cnt;}
  if(m.levels){if(low){const a=(w-10*u)*.52;level(R?x+w-a:x,y,a,lh);twist_(R?x:x+a+10*u,y,w-a-10*u,xh);}else{level(x,y,w,lh);twist_(x,y+lh+7*u,w,xh);}}
  if(care)ui.text(t('f.tell'),r.x+r.w/2,r.y+ph-care*.5-(low?3:5)*u,{size:Math.max(12.5,(low?12.6:14)*u),weight:600,align:'center',color:'#b4532e',max:w});if(care)ui.read(t('f.tell'));
  const by=r.y+ph+(low?6:10)*u,h=bh-4*u,big=m.music?(r.w-8*u)*(played?.58:.56):Math.min(r.w,340*u),mx=(q,w)=>R?r.x*2+r.w-q-w:q,A1=[mx(r.x+(m.music?0:(r.w-big)/2),big),by,big,h],B1=[mx(r.x+big+8*u,r.w-big-8*u),by,r.w-big-8*u,h];
   // a dance starts with its music; the phone goes away after it
  if(m.music&&K.pill('beat',...(played?B1:A1),t(played?'f.beat2':'f.beat'),{icon:'play',tone:played?'glass':'amber'})&&T>.3)countdown(jamOn);if(K.pill('away',...(m.music&&!played?B1:A1),t('f.away'),{icon:'phone',tone:m.music&&!played?'glass':'amber'})&&T>.3)putAway();g.restore();
  seal(low);if(letter)envelope(()=>letter=false,'f.close');}
 // three pictures that arrive one after the other: beside each other on a wide sheet, below each other on a tall one
 function steps(b){const u=ui.u,g=ui.g,low=ui.H<420,R=rtl(),wide=b.w>b.h*1.5,c=COLOURS[m.colour],gap=(wide?10:6)*u,cw=wide?(b.w-gap*2)/3:b.w,ch=wide?b.h:(b.h-gap*2)/3;
  for(let i=0;i<3;i++){const e=ctx.reduced?1:pop(T-.35-i*.28,.42),x=wide?b.x+(R?2-i:i)*(cw+gap):b.x,y=wide?b.y:b.y+i*(ch+gap),d=wide?Math.min(cw*.8,ch*.62):ch,cx=wide?x+cw/2:R?x+cw-d/2:x+d/2,cy=wide?y+d/2:y+ch/2,line=t(`m.${m.id}.${i+1}`);if(e<=0)continue;
   if(!ctx.reduced&&T>.35+i*.28&&heard<=i){heard=i+1;ctx.audio.play?.('mote',{gain:.5,pitch:.9+i*.15});}
   g.save();g.translate(cx,cy);g.scale(e,e);g.beginPath();g.arc(0,0,d*.49,0,7);g.fillStyle=lt(c,.72);g.fill();g.lineWidth=Math.max(1.5,d*.022);g.strokeStyle=lt(c,.2);g.stroke();g.save();g.rotate(ctx.reduced?0:Math.sin(A*1.7+i*1.3)*.035);stepPic(g,m.id,i+1,0,0,d*.78,K.density,dk(c,.35));g.restore();const nr=Math.max(9*u,d*.14),nx=(R?1:-1)*d*.38;g.beginPath();g.arc(nx,-d*.35,nr,0,7);g.fillStyle='#b4532e';g.fill();g.lineWidth=nr*.14;g.strokeStyle='#fff6df';g.stroke();ui.text(String(i+1),nx,-d*.345,{size:nr*1.35,weight:700,align:'center'});g.restore();
   const o={size:(low?17:21)*u,min:12.5,weight:700,fam:FONT.title,lh:1.15,color:INK,even:wide};if(wide)K.block(line,x,y+d+4*u,cw,ch-d-4*u,{...o,align:'center'});else K.block(line,R?x:x+d+12*u,y,cw-d-12*u,ch,{...o,valign:'middle'});ui.read(`${i+1}. ${line}`);}}
 // one, two, three, and beside them what the chosen one asks for
 function level(x,y,w,h){const u=ui.u,g=ui.g,R=rtl(),r=h*.42,q=Math.max(38,r*2+4*u),b=best(lv),e=ctx.reduced?1:.94+.06*pop(A-lvAt,.3);ui.path(x,y,w,h,h/2);g.fillStyle='rgba(120,84,44,.13)';g.fill();
  for(const n of[1,2,3]){const cx=R?x+w-q*(n-.5)-2*u:x+q*(n-.5)+2*u,cy=y+h/2,on=lv===n,did=own(F().journal,m.id,n).done;g.beginPath();g.arc(cx,cy,r*(on?1:.86),0,7);g.fillStyle=on?AMBER:'rgba(255,250,235,.85)';g.fill();g.lineWidth=on?2.4*u:1.3*u;g.strokeStyle=on?'#8a4b12':'rgba(120,84,44,.45)';g.stroke();ui.text(String(n),cx,cy+1,{size:r*1.15,weight:700,align:'center',color:on?DEEP:'#7a5c3c'});if(did){g.beginPath();g.arc(cx+r*.7,cy-r*.66,r*.36,0,7);g.fillStyle='#2f9f6a';g.fill();draw(g,'i.check',cx+r*.7,cy-r*.66,r*.5,{color:'#fff'});}
   const bn=best(n);if(ui.zone('lv'+n,cx-q/2,y,q,h,`${t('f.level',{n})}. ${t(`m.${m.id}.v${n}`)}${bn?' '+bn+'.':''}`,{r,on}))chosen(n);}
  const tx=q*3+8*u,tw=w-tx-14*u,line=t(`m.${m.id}.v${lv}`)+(b?'  \u00b7  '+b:'');g.save();g.translate(x+w/2,y+h/2);g.scale(e,e);g.translate(-x-w/2,-y-h/2);K.block(line,R?x+14*u:x+tx,y+2*u,tw,h-4*u,{size:(ui.H<420?14.5:16.5)*u,min:12,weight:600,lh:1.14,color:INK,valign:'middle'});g.restore();ui.read(line);}
 // a card face down: whoever dares turns it over. Another tap, another card
 function twist_(x,y,w,h){const u=ui.u,g=ui.g,R=rtl(),q=clamp((A-twAt)/.34),face=tw&&(q>.5||ctx.reduced),fl=ctx.reduced||!tw?1:Math.abs(Math.cos(Math.PI*(1-q)))*.98+.02,z=ui.isDown('twist')?.97:1,rr=12*u;g.save();g.translate(x+w/2,y+h/2);g.scale(z,fl*z);g.translate(-w/2,-h/2);ui.path(0,3*u,w,h,rr);g.fillStyle='rgba(40,20,80,.3)';g.fill();ui.path(0,0,w,h,rr);const l=g.createLinearGradient(0,0,w,h);l.addColorStop(0,face?'#8a5cff':'#3b2c78');l.addColorStop(1,face?'#5a34c0':'#241c52');g.fillStyle=l;g.fill();
  if(!face){g.save();g.clip();g.lineWidth=1.3*u;g.strokeStyle='rgba(255,214,120,.15)';for(let i=-h;i<w;i+=16*u){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.moveTo(i+h,0);g.lineTo(i,h);g.stroke();}g.restore();}ui.path(3*u,3*u,w-6*u,h-6*u,rr*.75);g.lineWidth=1.3*u;g.strokeStyle=face?'rgba(255,255,255,.4)':'rgba(255,214,120,.6)';g.stroke();
  const iz=h*.56,say=face?t('f.x.'+tw):t('f.twist'),ex=face?h*.8:0;draw(g,'i.card',R?w-h*.52:h*.52,h/2,iz,{color:face?'#ffd98a':AMBER});K.block(say,R?ex+8*u:h*.95,2*u,w-h*.95-ex-8*u,h-4*u,{size:(ui.H<420?14.5:16.5)*u,min:12,weight:700,fam:FONT.title,lh:1.14,color:'#fff',valign:'middle'});g.restore();ui.read(face?twist():say);
  const hit=ui.zone('twist',x,y,w,h,face?`${twist()} ${t('f.another')}`:t('f.twist'),{r:rr});if(face&&K.round('untwist',R?x+h*.45:x+w-h*.45,y+h/2,Math.max(18,h*.4),'close',{label:t('f.untwist')})){tw=null;twAt=-9;ctx.audio.play?.('leaf',{pitch:.8});}else if(hit)drawTwist();}

 // ---- the sealed secret: it lies on the picture from the start, and opens when the child is back ----
 const deep=()=>lv>1?2:1,known=()=>F().journal.some(e=>e.id===m.id&&(e.level>1?2:1)===deep());
 function wax(x,y,z,open){const g=ui.g,h=z*.68;g.save();g.translate(x,y);ui.path(-z/2,-h/2+z*.05,z,h,z*.07);g.fillStyle='rgba(3,16,22,.35)';g.fill();ui.path(-z/2,-h/2,z,h,z*.07);const l=g.createLinearGradient(0,-h/2,0,h/2);l.addColorStop(0,'#fff6df');l.addColorStop(1,'#e8cf9c');g.fillStyle=l;g.fill();g.lineWidth=z*.02;g.strokeStyle='rgba(120,84,44,.55)';g.stroke();g.beginPath();g.moveTo(-z/2,-h/2+z*.04);g.lineTo(0,open?-h*.92:h*.1);g.lineTo(z/2,-h/2+z*.04);if(open){g.closePath();g.fillStyle='#f3e0b4';g.fill();}g.stroke();if(!open){g.beginPath();for(let i=0;i<=24;i++){const a=i*TAU/24,r=z*(.15+.012*Math.sin(i*2.6));g.lineTo(Math.cos(a)*r,h*.08+Math.sin(a)*r);}g.fillStyle='#c03a2b';g.fill();draw(g,'i.key',0,h*.08,z*.19,{color:'#ffd9a0'});}g.restore();}
 function seal(low){if(!lv)return;const u=ui.u,h=hero(),z=(low?66:74)*u,open=known(),k=pop(T-1.2,.5),x=ui.portrait?ui.mx(ui.W-z*.78-10*u):h.x+h.w/2,y=ui.portrait?h.h-30*u-z*.62:h.h-z*.75,sh=A-shook<.5&&!ctx.reduced?Math.sin((A-shook)*46)*.12*(1-(A-shook)*2):ctx.reduced?0:Math.sin(A*1.3)*.03;if(k<=0)return;const g=ui.g;g.save();g.translate(x,y);g.scale(k,k);g.rotate(-.06+sh);wax(0,0,z,open);g.restore();
  const say=t(open?'f.sec.again':'f.sec.wait');if(A-shook<2.6){const th=28*u,tw_=K.measure(say,th*.52,600)+th*.8,R=rtl(),L_=ui.portrait?(R?x+z*.62:x-z*.62-tw_):x-tw_/2;K.tag(say,R?L_+tw_:L_,y-(ui.portrait?14*u:z*.95),th);}if(ui.zone('seal',x-z/2,y-z*.36,z,z*.72,say,{r:10*u})){if(open){letter=true;letterAt=A;ctx.audio.play?.('leaf');}else{shook=A;ctx.audio.play?.('ui.down',{pitch:.8});}}}
 // the letter itself, over everything
 function envelope(close,word){const u=ui.u,g=ui.g,s=K.safe(),low=ui.H<420,a=A-letterAt,k=ctx.reduced?1:pop(a-.35,.5),line=t(`m.${m.id}.x${deep()}`);g.fillStyle=`rgba(3,14,20,${.82*clamp(a*4)})`;g.fillRect(0,0,ui.W,ui.H);ui.zone('veil',0,0,ui.W,ui.H,t('f.sec.t'),{modal:true});ui.read(t('f.sec.t'));ui.read(line);
  const w=Math.min(s.w,(low?560:400)*u),h=Math.min(s.h,(low?270:380)*u),x=(ui.W-w)/2,y=s.t+(s.h-h)/2,bh=(low?46:56)*u;if(!ctx.reduced&&a<.7){wax(ui.W/2,y+h*.45,150*u*(1+.1*Math.sin(clamp(a/.3)*Math.PI)),a>.28);}
  if(k>0){g.save();g.translate(ui.W/2,y+h*.5);g.scale(.6+.4*k,.6+.4*k);g.rotate((1-k)*.1);g.globalAlpha=clamp(k*1.3);g.translate(-ui.W/2,-y-h*.5);K.paper(x,y,w,h,{r:12*u,seed:'letter'});const p=(low?18:24)*u,iz=(low?52:78)*u;{const q=(low?64:92)*u;g.save();g.beginPath();g.arc(ui.W/2,y+p+q*.28,q*.5,0,7);g.clip();K.picture(m.pic,ui.W/2-q*.62,y+p-q*.34,q*1.24,q*1.24);g.restore();g.beginPath();g.arc(ui.W/2,y+p+q*.28,q*.5,0,7);g.lineWidth=q*.06;g.strokeStyle='#fff6df';g.stroke();g.beginPath();g.arc(ui.W/2+q*.4,y+p+q*.6,q*.19,0,7);g.fillStyle='#c03a2b';g.fill();draw(g,'i.key',ui.W/2+q*.4,y+p+q*.6,q*.22,{color:'#ffd9a0'});}K.block(t('f.sec.t'),x+p,y+p+iz*.95,w-p*2,34*u,{size:(low?20:24)*u,min:14,weight:700,fam:FONT.title,align:'center',color:'#b4532e'});const y1=y+p+iz*.95+(low?30:40)*u;K.block(line,x+p,y1,w-p*2,y+h-bh-p*1.3-y1,{size:(low?20:24)*u,min:14,weight:600,lh:1.26,align:'center',valign:'middle',color:INK,even:true});g.restore();}
  if(a>.6){const bw=Math.min(w-40*u,280*u);if(K.pill('closesec',(ui.W-bw)/2,y+h-bh-(low?12:18)*u,bw,bh,t(word),{icon:word==='f.intobook'?'journal':'check',esc:true}))close();}}
 function putAway(){if(!ctx.preview){const o=F().active,at=o?.at&&left(d())>0?o.at:Date.now();F().active={id:m.id,day:today(),at,...plan()};F().seen=[...(F().seen||[]).filter(i=>i!==m.id),m.id].slice(-30);save();phone.rest(ctx);}countdown(dark);}

 // ---- three, two, one: Ziki warms up with the moves of this kind of mission. A tap goes on at once ----
 function countdown(f){after=f;ticks=0;to('count');calm();acting=true;ctx.audio.music?.(null,.3);}
 const rested=()=>{if(acting){acting=false;still(S);}};
 function counting(){act(S,m.kind,T/TICK*1.5,ctx.reduced);const n=Math.floor(T/TICK);if(n>=ticks&&n<4){ticks=n+1;ctx.audio.play?.(n<3?'mote':'chime',{pitch:n<3?1:1.3,gain:n<3?1:.8});if(n===3)ctx.gfx.burst?.('spark',new S.V3(0,1.5,-.3),COLOURS[m.colour]);}if(T>TICK*4)off();}
 const off=()=>{const f=after;after=null;rested();f?.();};
 // only dances are copied; the others just get ready
 const ready=()=>t(m.music?'f.count3':'f.steady');
 function countUI(){const s=K.safe(),u=ui.u,g=ui.g,low=ui.H<420,n=Math.min(3,Math.floor(T/TICK)),f=clamp(T/TICK-n),word=n<3?String(3-n):t('f.go'),z=(n<3?(low?130:190):(low?84:96))*u,e=ctx.reduced?1:1+.55*(1-ease.out(clamp(f*2.4))),x=low?ui.mx(ui.W*.2):ui.W/2,y=low?ui.H*.5:s.t+150*u;K.scrim(0,ui.H*.5,.62,0);
  K.shadowText(ready(),ui.W/2,s.t+24*u,{size:27*u,weight:700,align:'center',max:s.w});g.save();g.translate(x,y);g.scale(e,e);g.globalAlpha=clamp(f*6);K.shadowText(word,0,z*.04,{size:z,weight:700,align:'center',color:n<3?AMBER:'#fff0b8',max:low?ui.W*.34:s.w});g.restore();ui.read(ready());if(ui.zone('skip',0,0,ui.W,ui.H,t('f.skip'),{esc:true})&&T>.2)off();}

 // ---- the beat: it plays for as long as the child dances. Only after it does the phone go away ----
 function jamOn(){to('beat');calm();jam=beats=0;acting=true;awake(true);ctx.audio.music?.('groove',.2);}
 function jamOff(){awake(false);played=true;ctx.audio.music?.('title',1);rested();S.ziki.setSkin(FOUND[F().journal.at(-1)?.colour]||COLOURS.green,.6);rect=null;heard=3;to('brief');T=9;}
 // counted from the music itself, so that the number falls on the drum
 const pulse=()=>{const q=ctx.audio.beat?.();return Math.max(0,q?q.name==='groove'?q.at/4:0:jam/BEAT);};
 function jamming(dt){jam+=dt;const b=pulse(),n=Math.floor(b);act(S,['move','make','show','together'][(n>>3)%4],b,ctx.reduced);if(n>beats){beats=n;if(n%8===0){const c=FOUND[CID[(n>>3)%6]];S.ziki.setSkin(c,.4);ctx.gfx.burst?.('petal',new S.V3(n&8?1.1:-1.1,1.5,-.4),c);}}if(jam>=JAM)jamOff();}
 // these two have a pattern of their own: the word for each beat, big, in time
 const PAT=new Set(['beat','cupsong']);
 function beatUI(){const s=K.safe(),u=ui.u,g=ui.g,low=ui.H<420,r=(low?30:42)*u,x=low?ui.mx(s.r-r-14*u):ui.W/2,y=s.b-r-(low?14:26)*u,b=pulse(),n=Math.floor(b)%8,f=b%1,c=FOUND[CID[n%6]],z=(low?130:180)*u*(ctx.reduced?1:1+.28*(1-f)**3),X=low?ui.mx(ui.W*.2):ui.W/2,Y=low?ui.H*.5:s.t+140*u;K.scrim(0,ui.H*.45,.6,0);K.scrim(ui.H,ui.H*.6,.6,0);const pat=PAT.has(m.id)?t('f.pat.'+m.id).split('|'):null,word=pat?pat[n]:String(n+1);K.shadowText(t(pat?'f.beatdo':'f.beaton'),ui.W/2,s.t+24*u,{size:27*u,weight:700,align:'center',max:s.w});
  if(!ctx.reduced){g.save();g.globalAlpha=.5*(1-f);g.lineWidth=6*u;g.strokeStyle=lt(c,.2);g.beginPath();g.arc(X,Y,(70+60*f)*u*(low?.8:1),0,7);g.stroke();g.restore();}K.shadowText(word,X,Y,{size:pat?Math.min(z,(low?300:470)*u/Math.max(3,word.length)):z,weight:700,align:'center',color:lt(c,.35)});
  // eight beads, one for each count
  for(let i=0;i<8;i++){const q=(R=>(R?3.5-i:i-3.5))(rtl()),bx=X+q*(low?15:24)*u,by=Y+(low?92:122)*u;g.beginPath();g.arc(bx,by,(i===n?(low?6:9):(low?4:6))*u,0,7);g.fillStyle=i<=n?AMBER:'rgba(255,243,216,.3)';g.fill();}
  if(K.round('stop',x,y,r,'pause',{label:t('f.stop'),esc:true}))jamOff();}

 // ---- dark and quiet ----
 const rests=()=>ctx.preview?0:left(d());
 function dark(){to('dark');gone=null;wake=0;rung=0;ctx.audio.stopVoice?.();ctx.audio.music?.('sleep',4);awake(rests()>0);}
 // the phone rests for as long as a grown-up has set. Until then there is nothing here but the time that is left; then a chime, and the way back in
 function away(dt){const g=ui.g,u=ui.u,k=smooth(T/2.4),more=rests(),rest_=more>0,s=K.safe(),low=ui.H<420;if(T<2.4)grownPicture(1);else rest(true); // nothing behind the dark is drawn
  if(!rest_&&!ctx.preview&&rung<3&&(rung===0||T-rungAt>20)){if(!rung){wake=1;ctx.audio.music?.(null,2);}if(T>1.2&&!phone.info()?.calling){for(let i=0;i<3;i++)setTimeout(()=>ctx.audio.play?.('chime',{gain:.7,pitch:[1,1.25,1.5][i]}),i*330);try{navigator.vibrate?.([200,120,200]);}catch{}}rung++;rungAt=T;if(rung>=3)awake(false);}
  if(phone.app&&T>200)awake(false);
  g.fillStyle=al('#03090d',.35+.65*k);g.fillRect(0,0,ui.W,ui.H);
  // one breath of moonlight, Ziki asleep in it, then nearly nothing
  const quiet=clamp((T-20)/12),lit=k*(1-.62*quiet*(1-wake)),cy=ui.H*(ui.portrait?.36:.32),z=Math.min(ui.W*.34,ui.H*.3);const l=g.createRadialGradient(ui.W/2,cy,0,ui.W/2,cy,z*1.7);l.addColorStop(0,al('#3f6f86',.3*lit));l.addColorStop(1,al('#3f6f86',0));g.fillStyle=l;g.fillRect(0,0,ui.W,ui.H);
  const br=ctx.reduced?1:1+Math.sin(T*1.05)*.014;g.save();g.translate(ui.W/2,cy+z*.36);g.scale(1,br);g.translate(0,-z*.36);draw(g,'ziki',0,0,z,{w:z*1.1,h:z,color:'#3c6a78',scarf:'#56707c',sleep:rest_||ctx.preview,alpha:.62*lit});g.restore();
  if(rest_||ctx.preview){zeds(g,ui.W/2+z*.42,cy-z*.12,z*.24,T,.85*lit);}
  if(rest_){const R=z*.86,q=share(d());g.save();g.globalAlpha=lit;g.lineCap='round';g.lineWidth=5*u;g.strokeStyle='rgba(201,217,220,.2)';g.beginPath();g.arc(ui.W/2,cy,R,0,7);g.stroke();if(q>0){g.strokeStyle=al('#ffd98a',.8);g.beginPath();g.arc(ui.W/2,cy,R,-Math.PI/2,-Math.PI/2+TAU*q);g.stroke();}g.restore();}
  g.save();g.globalAlpha=lit;const w=Math.min(ui.W*.86,460*u),y0=cy+z*(rest_?1.12:.86);ui.text(rest_?t('r.left',{n:mins(more)}):t(ctx.preview?'f.dark1':'r.over'),ui.W/2,y0+4*u,{size:23*u,align:'center',color:'#c9d9dc',max:w});const h0=K.block(t(rest_?(ctx.save.ok===false?'f.dark3':'r.left2'):ctx.preview?(ctx.save.ok===false?'f.dark3':'f.dark2'):'r.over2.'+m.kind),ui.W/2-w/2,y0+20*u,w,44*u,{size:Math.max(13,15*u),align:'center',color:'#8fa7ae',even:true});if(rest_&&T>2.4)K.block(t('r.done'),ui.W/2-w/2,y0+26*u+h0,w,42*u,{size:Math.max(13,15*u),align:'center',color:'#ffd98a',even:true});g.restore();
  const bh=54*u,bw=Math.min(ui.W*.62,240*u);wake=Math.max(rest_?0:.6,wake-dt*.12);
  if(rest_){ // two quiet ways on: the order once more, and the grown-up's early end behind the sum
   const h2=42*u,w2=Math.min((s.w-12*u)/2,190*u),y=s.b-h2-(ui.portrait?18*u:0),a=clamp((T-1.4)*1.5)*(.45+.4*Math.max(wake,1-quiet));if(T>1.4){if(K.pill('order',ui.mx(ui.W/2-w2-6*u,w2),y,w2,h2,t('r.order'),{tone:'glass',size:15*u,alpha:a})){ctx.audio.play?.('leaf');to('back');}if(K.pill('early',ui.mx(ui.W/2+6*u,w2),y,w2,h2,t('r.early'),{tone:'glass',icon:'key',size:15*u,alpha:a}))leave('grown',{early:true});}}
  else if(T>1.4&&K.pill('imback',(ui.W-bw)/2,s.b-bh-(ui.portrait?20*u:0),bw,bh,t('f.imback'),{tone:ctx.preview?'glass':'amber',esc:true,size:20*u,alpha:clamp((T-1.4)*1.5)*(.5+.5*Math.max(wake,1-quiet))})){awake(false);ctx.audio.music?.('title',3);record();}}
 // somebody opened the game again while a mission was still out
 function back(dt){const s=K.safe(),u=ui.u,port=ui.portrait,low=ui.H<420,g=ui.g;K.scrim(0,ui.H,.86,.94);const h=grownPicture(1),k=slide(T-.1,.5),wait=rests();if(port)K.scrim(0,90*u+K.band,.5,0);
  // the whole order again, for whoever has forgotten what to look for
  const r=sheet(k),b1=(low?42:56)*u,b2=(low?42:44)*u,gap=9*u,foot=low?b1+9*u:b1+b2+gap+13*u;g.save();g.globalAlpha=clamp(k*1.4);page(r,r.h-foot);const y=r.y+r.h-foot+(low?9:13)*u-(low?4*u:0),R=rtl();
  let q;if(low){const w1=r.w*.4,w2=(r.w-w1-gap*2)/2,at=(x,w)=>R?r.x+r.w-x-w:r.x+x;q=[[at(0,w1),y,w1,b1],[at(w1+gap,w2),y,w2,b2],[at(w1+w2+gap*2,w2),y,w2,b2]];}
  else{const w=Math.min(r.w,440*u),x=r.x+(r.w-w)/2,w2=(w-gap)/2;q=[[x,y,w,b1],[R?x+w2+gap:x,y+b1+gap,w2,b2],[R?x:x+w2+gap,y+b1+gap,w2,b2]];}
  if(wait>0){if(K.pill('still',...q[0],t('f.away'),{icon:'phone',size:(low?17:21)*u,sub:low?'':t('r.min',{n:mins(wait)})}))dark();}else{if(K.pill('record',...q[0],t('f.record'),{icon:'pencil',size:(low?17:21)*u}))record();if(K.pill('still',...q[1],t('f.still'),{tone:'glass',size:16*u})){if(F().active){F().active.at=Date.now();save();phone.rest(ctx);}dark();}}
  if(K.pill('drop',...(wait>0?[q[1][0]<q[2][0]?q[1][0]:q[2][0],q[1][1],q[1][2]*2+gap,q[1][3]]:q[2]),t(wait>0?'r.other':'f.drop'),{tone:'glass',size:16*u})){if(!(wait>0)){F().active=null;save();}deal();to('choose');}g.restore();
  const bar=Math.max(40,40*u);if(!(wait>0)&&K.round('home',ui.mx(s.l+bar/2),s.t+bar/2,bar/2,'home',{label:t('f.home'),esc:true}))leave('start');if(port){const z=17*u,mw=s.w-bar*2-34*u,ow=Math.min(mw,K.measure(t('st.open'),z))+26*u;K.glass(ui.W/2-ow/2,s.t+bar/2-17*u,ow,34*u,{r:17*u,a:.94,shadow:false});ui.text(t('st.open'),ui.W/2,s.t+bar/2+1,{size:z,align:'center',color:CREAM,max:mw});}}

 // ---- three quick controls ----
 const any=l=>l[Math.floor(Math.random()*l.length)],counts=()=>edit?edit.count!=null:!m.levels||!!m.best,flow=()=>[...(lv?['check']:[]),...(counts()?['count']:[]),'plant'];
 function record(){edit=null;find={id:m.id,day:today(),colour:any(CID),shape:any(SHAPES),count:m.big?own(F().journal,m.id,lv).n:null,made:1,...plan()};step=0;to('record');}
 // a find that was written down wrong: the same screens, with the answers already chosen
 function fix(e){if(!mission(e.id))return;edit=e;m=mission(e.id);lv=e.level||0;tw=null;find={...e,count:e.count??null};step=0;to('record');}
 function turnBack(){const e=edit;edit=null;find=null;openBook(false,e);}
 function area(){const s=K.safe(),u=ui.u;const top=s.t+Math.max(40,40*u);return{s,u,top};}
 function onward(){if(step<flow().length-1){step++;T=0;chosenAt=-1;ui.refocus();}else if(edit)amend();else grow();}
 function recordUI(dt){const{s,u}=area(),port=ui.portrait,low=ui.H<420,g=ui.g,bar=Math.max(40,40*u),R=rtl(),steps=flow(),kind=steps[step];K.scrim(0,ui.H,.72,.84);
  if(K.round('back',ui.mx(s.l+bar/2),s.t+bar/2,bar/2,'back',{label:t('f.back'),esc:true})){if(step){step--;T=0;chosenAt=-1;ui.refocus();}else if(edit)turnBack();else to('back');return;}
  // where we are: a bead for each step, keeping what was said
  const bz=bar*.8,bx=i=>ui.W/2+(R?-1:1)*(i-(steps.length-1)/2)*bz*1.45;g.strokeStyle='rgba(255,243,216,.35)';g.lineWidth=2;g.setLineDash([3,5]);g.beginPath();g.moveTo(bx(0),s.t+bar/2);g.lineTo(bx(steps.length-1),s.t+bar/2);g.stroke();g.setLineDash([]);
  steps.forEach((n,i)=>{const x=bx(i),y=s.t+bar/2,now=i===step;g.beginPath();g.arc(x,y,bz*(now?.56:.46),0,7);g.fillStyle=now?CREAM:'#12434c';g.fill();g.lineWidth=1.5;g.strokeStyle='rgba(255,243,216,.5)';g.stroke();if(n==='count'&&i<step)ui.text(String(find.count),x,y+1,{size:bz*.5,align:'center',weight:700});else draw(g,'i.'+(n==='plant'?'leaf':n==='check'&&i<step?{yes:'check',near:'near',no:'again'}[find.result]||'check':n),x,y,bz*(now?.72:.6),{color:now?DEEP:'#b9c9bd'});});
  const k=slide(T,.45),q=asked(),hint=near();g.save();g.globalAlpha=clamp(k*1.5);g.translate((1-k)*40*(R?-1:1),0);
  let box;if(port){const y=s.t+bar+18*u,th=K.block(q,s.l,y,s.w,68*u,{size:27*u,min:17,weight:700,fam:FONT.title,align:'center',lh:1.14,color:'#fff',valign:'top',even:true});if(hint)K.block(hint,s.l,y+th+4*u,s.w,24*u,{size:16*u,align:'center',color:'rgba(255,243,216,.8)'});const y0=y+th+(hint?34:12)*u;box={x:s.l,y:y0,w:s.w,h:s.b-y0};}
  else{ // the words stand right beside what they ask for, both together in the middle
   const gap=(low?18:30)*u,yy=s.t+bar+(low?4:12)*u,bh=Math.min(s.b-yy,560*u),lw=Math.min(s.w*(kind==='plant'?.24:.34),360*u),rest=s.w-lw-gap,w=Math.min(rest,kind==='plant'?bh*1.75:kind==='count'?bh+(low?220:0)*u:Math.max(bh,380*u)),x0=(ui.W-lw-gap-w)/2,y=yy+(s.b-yy-bh)/2,lx=ui.mx(x0,lw),Q={size:(low?24:34)*u,min:16,weight:700,fam:FONT.title,lh:1.14,align:'end',color:'#fff'},N={size:(low?15:17)*u,align:'end',color:'rgba(255,243,216,.85)'};
   const th=K.block(q,lx,-9999,lw,bh*.5,{...Q,dry:1}),nh=hint?K.block(hint,lx,-9999,lw,bh*.3,{...N,dry:1}):0,y1=y+(bh-th-nh-8*u)/2;K.block(q,lx,y1,lw,bh*.5,Q);if(hint)K.block(hint,lx,y1+th+8*u,lw,bh*.3,N);box={x:ui.mx(x0+lw+gap,w),y,w,h:bh};}
  ({check:went,count:ring,plant:potting})[kind](box,dt);g.restore();}
 const asked=()=>({check:t('f.went',{n:lv}),count:t(m.asks.count),plant:t('f.plant')})[flow()[step]],near=()=>({check:t(`m.${m.id}.v${lv}`),count:t(m.big?'f.big':lv&&m.best<0?'f.fewer':'f.more'),plant:''})[flow()[step]];
 // a colour and a shape for the plant, and the plant that changes with every touch
 function potting(b){const g=ui.g,u=ui.u,low=ui.H<420,side=b.w>b.h*1.1,bh=(low?46:58)*u,pw=side?b.w*.36:b.w,ph=side?b.h-bh-12*u:Math.min(b.h*.37,300*u),px=side&&rtl()?b.x+b.w-pw:b.x,G=side?{x:rtl()?b.x:b.x+pw+14*u,y:b.y,w:b.w-pw-14*u,h:b.h}:{x:b.x,y:b.y+ph+6*u,w:b.w,h:b.h-ph-bh-20*u};
  const cx=px+pw/2,nz=Math.max(14,(low?15:19)*u),R=Math.min(pw/2,(ph-nz*1.5)/2),cy=b.y+R,k=chosenAt>=0?.86+.14*pop(T-chosenAt,.45):1;g.beginPath();g.arc(cx,cy,R,0,7);const l=g.createRadialGradient(cx,cy-R*.3,0,cx,cy,R);l.addColorStop(0,'#fbf1d8');l.addColorStop(1,'#e2cc9c');g.fillStyle=l;g.fill();
  const z=R*1.78;g.save();g.translate(cx,cy+z*.46);g.scale(k,k);draw(g,'plant',0,-z*.46,z,{w:z*.9,h:z,colour:find.colour,shape:find.shape,count:blooms(find),seed:m.id});g.restore();ui.text(plantName(find),cx,b.y+ph-nz*.5,{size:nz,weight:700,align:'center',color:onDark(find.colour),max:pw});
  if(K.round('mix',cx+(rtl()?-1:1)*R*.8,cy+R*.72,Math.max(20,21*u),'swap',{label:t('f.mix')})){find.colour=any(CID.filter(c=>c!==find.colour));find.shape=any(SHAPES.filter(c=>c!==find.shape));choice();}
  const rows=[CID.slice(0,5),CID.slice(5),SHAPES.slice(0,6),SHAPES.slice(6)],rh=Math.min(G.h/4,84*u),cw=Math.min(G.w/6,84*u),r=Math.min(cw,rh)*.45,y0=G.y+(G.h-rh*4)/2;
  rows.forEach((row,j)=>row.forEach((n,i)=>{const col=j<2,x=G.x+G.w/2+(rtl()?-1:1)*(i-(row.length-1)/2)*cw*(col?1.1:1),y=y0+rh*(j+.5),id=(col?'c':'s')+n,on=(col?find.colour:find.shape)===n,q=pop(T-.03*(i+j*3),.4)*(ui.isDown(id)?.9:on?1.1:1);g.save();g.translate(x,y);g.scale(q,q);g.beginPath();g.arc(0,r*.08,r,0,7);g.fillStyle='rgba(3,16,22,.35)';g.fill();g.beginPath();g.arc(0,0,r*.96,0,7);const c=col?FOUND[n]:on?'#ffe9b0':'#ead8ae',l=g.createRadialGradient(-r*.3,-r*.4,0,0,0,r);l.addColorStop(0,lt(c,.45));l.addColorStop(1,c);g.fillStyle=l;g.fill();g.lineWidth=on?r*.13:r*.05;g.strokeStyle=on?'#fff':'rgba(255,250,230,.6)';g.stroke();if(!col)draw(g,'s.'+n,0,0,r*1.24,{color:find.colour});g.restore();
   if(ui.zone(id,x-cw*.5,y-rh*.5,cw,rh,t((col?'c.':'s.')+n),{r,on})){if(col)find.colour=n;else find.shape=n;choice();}}));
  const bw=Math.min(side?pw:b.w,320*u);if(K.pill('done',side?cx-bw/2:b.x+(b.w-bw)/2,b.y+b.h-bh,bw,bh,t('f.done'),{icon:'check'})&&T>.25)onward();}
 const choice=()=>{chosenAt=T;ctx.audio.play?.('mote',{pitch:1+.4*Math.random()});};
 // a number without a ceiling: minus and plus, and a held finger makes it run
 const grip={};function stepper(b,dt){const g=ui.g,u=ui.u,low=ui.H<420,none=find.count==null,bh=(low?46:60)*u,r=Math.min(b.w*.13,(low?34:46)*u),z=Math.min(b.w*.4,(b.h-bh)*.52,190*u),cx=b.x+b.w/2,cy=b.y+Math.min((b.h-bh)*.4,190*u),o=own(F().journal,m.id,lv,edit).n,k=chosenAt>=0?.9+.1*pop(T-chosenAt,.25):1;
  g.save();g.translate(cx,cy);g.scale(k,k);g.globalAlpha*=none?.4:1;K.shadowText(String(find.count??0),0,z*.04,{size:z,weight:700,align:'center',color:onDark(find.colour)});g.restore();
  const bump=d=>{const n=clamp((find.count??0)+d,0,99);if(n===find.count)return;find.count=n;chosenAt=T;ctx.audio.play?.('mote',{pitch:.8+Math.min(n,40)*.025});};
  for(const[id,d]of[['minus',-1],['plus',1]]){const q=grip[id]||(grip[id]={t:0,n:0,ran:false}),hit=K.round(id,cx+d*(z*.62+r),cy,r,'',{text:d<0?'\u2212':'+',big:true,tone:'amber',label:t(d<0?'f.less':'f.plus')});if(ui.isDown(id)){q.t+=dt;while(q.t>.38+q.n){q.ran=true;bump(d);q.n+=q.t<1.2?.16:q.t<2.4?.08:.04;}}else{if(hit&&!q.ran)bump(d);q.t=q.n=0;q.ran=false;}}
  if(o!=null)K.shadowText(t('f.mine',{n:o}),cx,cy+z*.62,{size:Math.max(14,19*u),align:'center',color:AMBER});ui.read(String(find.count??0));const bw=Math.min(b.w,320*u);if(K.pill('done',cx-bw/2,Math.min(b.y+b.h-bh,cy+z*.62+44*u),bw,bh,t('f.done'),{icon:'check',off:none}))onward();}
 const top=()=>Array.isArray(m.max)?m.max[(lv||1)-1]:m.max||12;
 function ring(b,dt){if(m.big)return stepper(b,dt);const g=ui.g,u=ui.u,side=b.w>b.h*1.45,bh=(ui.H<420?46:60)*u,room=side?b.h:b.h-bh-14*u,r=Math.min((side?b.w*.66:b.w)*.5,room*.5,230*u),cx=side?b.x+(rtl()?b.w-r-4:r+4)+0:b.x+b.w/2,cy=side?b.y+b.h/2:b.y+Math.min(room/2,r+(room-r*2)*.4),br=r*.172,q=r-br*1.16-2,N=top()+1,none=find.count==null;
  g.beginPath();g.arc(cx,cy,q,0,7);g.strokeStyle='rgba(255,243,216,.22)';g.lineWidth=2*u;g.stroke();if(find.count){g.beginPath();g.arc(cx,cy,q,-Math.PI/2,-Math.PI/2+find.count*TAU/N);g.strokeStyle=find.colour==='black'?'#8b95ab':lt(found(find.colour),.2);g.lineWidth=5*u;g.stroke();}
  for(let i=0;i<N;i++){const a=-Math.PI/2+i*TAU/N,x=cx+Math.cos(a)*q,y=cy+Math.sin(a)*q,on=!none&&i<=find.count,k=pop(T-.03*i,.45)*(ui.isDown('n'+i)?.9:i===find.count?1.12:1);g.save();g.translate(x,y);g.scale(k,k);
   const bead=dy=>{g.beginPath();if(i)g.arc(0,dy,br,0,7);else{const e=br*1.1;g.moveTo(0,dy-e*1.16);g.bezierCurveTo(e*.62,dy-e*.72,e*.98,dy-e*.06,e*.74,dy+e*.5);g.quadraticCurveTo(e*.5,dy+e*.98,0,dy+e*.98);g.quadraticCurveTo(-e*.5,dy+e*.98,-e*.74,dy+e*.5);g.bezierCurveTo(-e*.98,dy-e*.06,-e*.62,dy-e*.72,0,dy-e*1.16);g.closePath();}};bead(br*.08);g.fillStyle='rgba(3,16,22,.4)';g.fill();bead(0);const h=found(find.colour),l=g.createLinearGradient(0,-br,0,br);l.addColorStop(0,on?lt(h,.45):'#3c7c80');l.addColorStop(1,on?dk(h,.08):'#0e3a45');g.fillStyle=l;g.fill();g.lineWidth=1.6;g.strokeStyle=on?'#fff8e0':'rgba(255,243,216,.4)';g.stroke();if(!i){const e=br*1.1;g.save();bead(0);g.clip();g.lineWidth=1.4;g.strokeStyle=on?dk(h,.35):'rgba(255,243,216,.5)';g.stroke(new Path2D(`M0 ${-e*1.16}C${-e*.2} ${-e*.7} ${-e*.5} ${-e*.4} ${-e*.4} ${-e*.1}M0 ${-e*1.16}C${e*.2} ${-e*.7} ${e*.5} ${-e*.4} ${e*.4} ${-e*.1}`));for(const o of[-1,1]){const p=new Path2D(`M0 ${e}C${o*e*.7} ${e*.95} ${o*e*1.05} ${e*.5} ${o*e*.92} ${-e*.18}C${o*e*.62} ${e*.12} ${o*e*.3} ${e*.5} 0 ${e}Z`);g.fillStyle='#6fae5c';g.fill(p);}g.restore();}
   ui.text(String(i),0,br*(i?.06:.12),{size:br*1.02,weight:700,align:'center',color:on&&LIGHT.has(find.colour)?DEEP:'#fff'});g.restore();if(ui.zone('n'+i,x-br*1.05,y-br*1.05,br*2.1,br*2.1,i?String(i):t('f.none'),{r:br,on:i===find.count})){find.count=i;chosenAt=T;ctx.audio.play?.('mote',{pitch:.8+i*.06});}}
  const ir=r-br*2-10*u;g.save();g.beginPath();g.arc(cx,cy,ir,0,7);const l=g.createRadialGradient(cx,cy-ir*.3,0,cx,cy,ir);l.addColorStop(0,'#fbf1d8');l.addColorStop(1,'#e2cc9c');g.fillStyle=l;g.fill();g.clip();const pz=ir*1.86,kk=chosenAt>=0?.94+.06*pop(T-chosenAt,.4):1;g.translate(cx,cy+ir*.92);g.scale(kk,kk);if(!none)draw(g,'plant',0,-pz*.44,pz,{w:pz*.9,h:pz,colour:find.colour,shape:find.shape,count:find.count,seed:m.id});else ui.text('?',0,-ir*.9,{size:ir*.9,weight:700,align:'center',color:'rgba(120,84,44,.35)'});g.restore();
  const bw=side?Math.min(b.w-r*2-26*u,220*u):Math.min(b.w,320*u),x=side?(rtl()?b.x:b.x+b.w-bw):b.x+(b.w-bw)/2,y=side?cy-bh/2:Math.min(b.y+b.h-bh,cy+r+16*u);if(K.pill('done',x,y,bw,bh,t('f.done'),{icon:'check',off:none}))onward();}
 // three honest answers, all of them good ones
 function went(b){const u=ui.u,g=ui.g,gap=12*u,h=Math.min((b.h-gap*2)/3,(ui.H<420?72:96)*u),w=Math.min(b.w,420*u),x=b.x+(b.w-w)/2;let y=b.y+Math.min((b.h-h*3-gap*2)/2,70*u);for(const[id,ic,c]of[['yes','check','#2f9f6a'],['near','near','#d98a2a'],['no','again','#4a6fc0']]){const k=pop(T-.05,.4)*(ui.isDown('r'+id)?.96:1),R=rtl();g.save();g.translate(x+w/2,y+h/2);g.scale(k,k);g.translate(-w/2,-h/2);K.glass(0,0,w,h,{r:h*.3,a:.9,tint:dk(c,.2)});const r=h*.32,cx=R?w-h*.52:h*.52;g.beginPath();g.arc(cx,h/2,r,0,7);g.fillStyle=lt(c,.25);g.fill();draw(g,'i.'+ic,cx,h/2,r*1.25,{color:'#ffffff'});const l=t('f.r.'+id),tw_=w-h*1.3;K.block(l,R?h*.3:h,0,tw_,h,{size:Math.min(25*u,h*.36),min:14,weight:700,fam:FONT.title,valign:'middle',color:'#fff'});g.restore();if(ui.zone('r'+id,x,y,w,h,l,{r:h*.3})&&T>.2){find.result=id;ctx.audio.play?.('mote',{pitch:1.4});onward();return;}y+=h+gap;}}
 // the result beside this child's own best on the same level, and beside nobody else's. A new best is always the headline, however it went
 function score(){if(!find?.level)return null;const o=own(F().journal,find.id,find.level,ctx.preview?null:F().journal[F().journal.length-1]),n=find.count,M=mission(find.id),q=find.result,num=!!M.best&&n!=null,won=num&&o.n!=null&&(n-o.n)*M.best>0,lvl=find.level;
  return{won,first:q==='yes'&&!o.done,n:num?n:null,b:o.n,yes:won||q==='yes',kind:M.kind,top:won?t('f.b.top'):q==='yes'?t('f.yes.'+M.kind):t('f.fun.'+q),l:!num?'':won?t('f.b.was',{b:o.n}):o.n==null?t('f.b.first',{n}):t(n===o.n?'f.b.same':'f.b.else',{n,b:o.n}),note:won&&q!=='yes'?t('f.b.'+q):'',dare:t('f.again')+' '+(q==='yes'&&lvl<3?`${t('f.level',{n:lvl+1})}. ${t(`m.${M.id}.v${lvl+1}`)}`:t(`m.${M.id}.d`))};}
 // how far the number has counted up, from the old best
 const run=()=>ctx.reduced?1:ease.out(clamp((T-2.3)/1.3));
 // Ziki jumps for a new best; the sounds are the game's own, put together: a run of notes, a chime, and the superhero tune
 const FIN={move:[['swing',1],['catch',1.1]],build:[['ui.down',.7],['ui.down',.9],['chime',1]],spy:[['wind',1.3],['chime',.8]],make:[['mote',1],['mote',1.25],['mote',1.5]],show:[['catch',1],['chime',1.5]],together:[['mote',1.2],['chime',1.25]]};let fan=false;const hushFan=()=>{if(fan){fan=false;ctx.audio.music?.('title',2);}};
 function cheer(){if(!sc?.yes)return;const a=ctx.audio;if(T>2.1&&T<(sc.won?9:6.5)){acting=true;act(S,sc.kind,(T-2.1)/BEAT*.8,ctx.reduced);}else if(acting){acting=false;still(S,-.5);}
  if(ticks===0&&T>2.1){ticks=1;if(sc.won){fan=true;a.music?.('hero',.2);ctx.gfx.shake?.(.2);}else FIN[sc.kind]?.forEach(([n,p],i)=>setTimeout(()=>a.play?.(n,{pitch:p}),i*170));}
  if(sc.won&&ticks<11&&ticks>0&&T>2.2+ticks*.13)a.play?.('mote',{gain:.6,pitch:.8+.09*ticks++});
  if(sc.won&&ticks===11&&T>3.65){ticks=12;a.play?.('catch');a.play?.('chime',{pitch:1.5});for(let i=0;i<4;i++)ctx.gfx.burst?.('spark',new S.V3(-1+.8*i,1.7,-.3),FOUND[CID[i]]);}if(fan&&T>12)hushFan();}
 // light and paper over the whole screen
 function burst(x,y,big){const g=ui.g,a=T-2.05,R=Math.hypot(ui.W,ui.H);if(a<=0)return;const f=ease.out(clamp(a/.5));if(big){g.save();g.translate(x,y);g.rotate(ctx.reduced?0:T*.12);const l=g.createRadialGradient(0,0,0,0,0,R*.8*f+1),q=1-.55*smooth((a-3)/2);l.addColorStop(0,`rgba(255,214,110,${.8*q})`);l.addColorStop(.5,`rgba(255,160,60,${.34*q})`);l.addColorStop(1,'rgba(255,160,60,0)');g.fillStyle=l;g.beginPath();for(let i=0;i<14;i++){const b=i*TAU/14;g.moveTo(0,0);g.arc(0,0,R*f,b,b+TAU/30);g.closePath();}g.fill();g.restore();}
  if(ctx.reduced||!big&&sc.kind!=='spy'||a>4.5)return;for(let i=0;i<(big?90:34);i++){const b=i*2.4,v=(.35+.65*((i*37%100)/100))*R*(big?.62:.38),e=1-Math.exp(-a*2.4),X=x+Math.cos(b)*v*e,Y=y+Math.sin(b)*v*e*.8+a*a*ui.H*.055,z=(4+i%4*1.6)*ui.u*(big?1.3:1);g.save();g.globalAlpha*=1-smooth((a-3)/1.5);g.translate(X,Y);g.rotate(a*(2+i%5)+i);g.scale(1,Math.cos(a*(5+i%4)+i));g.fillStyle=lt(FOUND[CID[i%6]],.12);g.fillRect(-z,-z*.6,z*2,z*1.2);g.restore();}}
 function result(s,u,port,low){const g=ui.g,c=sc,k=slide(T-2,.5),w=port?Math.min(s.w,440*u):s.w*.35,x=port?(ui.W-w)/2:ui.mx(s.l,w),cx=x+w/2,TT={size:(c.won?(low?30:38):c.yes?(low?27:34):(low?21:25))*u,min:16,weight:700,fam:FONT.title,lh:1.12,align:'center',even:true},nz=c.n==null?0:(c.won?(low?104:port?116:150):(low?62:70))*u,L={size:Math.max(13,(low?15:18)*u),min:12.5,weight:600,align:'center',even:true},D={size:Math.max(13.5,(low?15:18)*u),min:12.5,weight:600,fam:FONT.title,align:'center',valign:'middle',lh:1.18,even:true},max=port?ui.H*.42:s.h;
  if(k<=0)return;const h1=K.block(c.top,0,-9999,w,90*u,{...TT,dry:1}),h2=c.l?K.block(c.l,0,-9999,w,44*u,{...L,dry:1})+4*u:0,h3=c.note?K.block(c.note,0,-9999,w,44*u,{...L,dry:1})+4*u:0,h4=K.block(c.dare,0,-9999,w-24*u,60*u,{...D,dry:1})+16*u,all=h1+nz+h2+h3+h4+10*u;let y=port?s.t+4*u:s.t+Math.max(0,(max-all)/2);
  if(port)K.scrim(0,y+all+40*u,.8,0);else{const X=rtl()?ui.W:0,l=g.createLinearGradient(X,0,ui.W-X,0);l.addColorStop(0,'rgba(4,24,31,.86)');l.addColorStop(.3,'rgba(4,24,31,.6)');l.addColorStop(.5,'rgba(4,24,31,0)');g.fillStyle=l;g.fillRect(0,0,ui.W,ui.H);}
  if(c.yes){burst(cx,y+h1+nz*.5,c.won||c.first);if(!ctx.reduced)party(ui,c.kind,cx,y+h1*.5+nz*.5,T-2.05,c.won);}g.save();g.globalAlpha=clamp(k*1.4);K.block(c.top,x,y,w,90*u,{...TT,color:c.yes?AMBER:CREAM,glow:true});y+=h1;
  if(nz){const q=run(),v=Math.round(lerp(c.won?c.b:c.n,c.n,q)),z=pop(T-2.1,.6)*(c.won&&!ctx.reduced?1+.16*Math.sin(clamp((T-3.6)/.4)*Math.PI):1);g.save();g.translate(cx,y+nz*.5);g.scale(z,z);ui.font(nz,700);if(c.won){g.lineJoin='round';g.lineWidth=nz*.12;g.strokeStyle='#8a3a10';g.textAlign='center';g.textBaseline='middle';g.strokeText(String(v),0,nz*.05);}ui.text(String(v),0,nz*.05,{size:nz,weight:700,align:'center',color:c.won?'#fff0b8':CREAM});g.restore();y+=nz;}
  if(h2){K.block(c.l,x,y,w,44*u,{...L,glow:true});y+=h2;}if(h3){K.block(c.note,x,y,w,44*u,{...L,glow:true});y+=h3;}g.globalAlpha=slide(T-(c.won?3.9:2.8),.5);y+=8*u;K.glass(x,y,w,h4,{r:16*u,a:.88,tint:'#3b2c78'});K.block(c.dare,x+12*u,y,w-24*u,h4,D);g.restore();for(const q of[c.top,c.l,c.note,c.dare])ui.read(q);}
 function amend(){const e=edit;Object.assign(e,{colour:find.colour,shape:find.shape,count:find.count,...(lv?{result:find.result}:{})});save();ctx.audio.play?.('chime');turnBack();}

 // ---- it grows ----
 function grow(){if(!ctx.preview){F().journal.push({...find});F().active=null;save();phone.rest(ctx);}sc=score();ticks=0;to('grow');world('canopy','golden');ctx.gfx.setGrey(.92,0);const w=S.world;S.add(w.branch([{x:-13,y:-1.6,z:-2.4},{x:-6,y:-.42,z:-.6}],.3));
  grown=S.add(w.plant({...plantOf(find),colour:found(find.colour)}));grown.position.set(1.3,-.06,.12);grown.scale.setScalar(1.02);grown.traverse(o=>o.layers.enable(1));grown.userData.grow?.(0);S.ziki.root.position.set(-.55,0,0);S.turn(-.5,true);S.ziki.setSkin('#cfd6df',0);S.ziki.pose('idle');S.ziki.look(new S.V3(1.42,.6,.2));flash=0;ctx.audio.play?.('wind');}
 function growUp(dt){const k=clamp((T-.7)/2.6);grown?.userData.grow?.(ease.out(k)*(find.count===0?BUD:1)); // none counted: the flower stays a bud
  if(!grown?.userData.grow&&grown)grown.scale.setScalar(1.02*Math.max(.01,ease.back(k)));
  if(!flash&&T>1.9){flash=1;const p=new S.V3(1.42,.9,.2);ctx.gfx.flood(p,found(find.colour),2.6);ctx.audio.play?.('flood');S.ziki.setSkin(found(find.colour),1.6);S.ziki.pose('cheer');}cheer(dt);if(flash===1&&T>(sc?.won?9:sc?.yes?6.5:4.6)){flash=2;S.ziki.pose('idle');}}
 // only promised where it is true
 const stays=()=>ctx.save.ok!==false&&!ctx.preview;
 function growUI(){const s=K.safe(),u=ui.u,port=ui.portrait,low=ui.H<420,k=slide(T-3,.7),cx=sc&&!port?ui.mx(ui.W*.66):ui.W/2;if(sc)result(s,u,port,low);if(k<=0)return;const g=ui.g;g.save();g.globalAlpha=k;
  K.scrim(ui.H,ui.H*(port?.52:.48),.86,0);const bh=(low?48:62)*u,bw=Math.min(s.w,330*u),w=Math.min(s.w*(cx===ui.W/2?1:.6),560*u);let y=s.b-bh;const into=()=>{hushFan();letter=false;openBook(true);};if(sc){const a1=bw*.6,a2=bw-a1-8*u,R=rtl(),x0=cx-bw/2;if(K.pill('secret',R?x0+a2+8*u:x0,y,a1,bh,t('f.sec.open'),{icon:'key'})){letter=true;letterAt=A;ctx.audio.play?.('leaf',{pitch:.8});setTimeout(()=>{ctx.audio.play?.('ui.down',{pitch:.7});ctx.audio.play?.('chime',{pitch:1.2});},300);}if(K.pill('intobook',R?x0:x0+a1+8*u,y,a2,bh,t('f.sec.skip'),{icon:'journal',tone:'glass',name:t('f.intobook')}))into();}else if(K.pill('intobook',cx-bw/2,y,bw,bh,t('f.intobook'),{icon:'journal'}))into();
  y-=(low?14:22)*u;K.shadowText(t(stays()?'f.grown2':'f.grown3'),cx,y,{size:Math.max(13,(low?14:16)*u),weight:500,fam:FONT.text,align:'center',max:w});y-=(low?26:36)*u;const h=onDark(find.colour);K.shadowText(plantName(find),cx,y,{size:(low?25:33)*u,weight:700,align:'center',max:w,color:h});y-=(low?26:29)*u;K.shadowText(t('f.grown'),cx,y,{size:Math.max(12.5,(low?14:17)*u),align:'center',max:w});g.restore();if(letter)envelope(into,'f.intobook');}

 // ---- the notebook ----
 function openBook(fresh,at=null){if(on)rested();book={fresh};gone=null;B.open(ctx.preview&&find?[...F().journal,find]:F().journal,fresh,at);to('journal');ctx.audio.play?.('leaf');}
 function journal(dt){const s=K.safe(),u=ui.u,port=ui.portrait,low=ui.H<420;K.scrim(0,ui.H,.55,.7);const fresh=book?.fresh,bh=(low?46:58)*u,bar=Math.max(40,40*u);
  if(!fresh){if(K.round('close',ui.mx(s.l+bar/2),s.t+bar/2,bar/2,'back',{label:t('f.close'),esc:true})&&!B.shut())leave('start');}
  const foot=fresh?bh+14*u:0,head=fresh||low?0:bar+10*u;const box=low&&!fresh?{x:ui.mx(s.l+bar+10*u,s.w-bar-10*u),y:s.t,w:s.w-bar-10*u,h:s.h}:{x:s.l,y:s.t+head,w:s.w,h:s.h-head-foot};B.draw(box,dt,!ctx.preview);
  if(fresh){const k=slide(T-1.2,.5),w=Math.min(s.w,520*u),g=ui.g;g.save();g.globalAlpha=k;const a=(w-12*u)*.5,x=(ui.W-w)/2;if(K.pill('dusk',ui.mx(x,a),s.b-bh,a,bh,t('f.dusk'),{tone:'glass',icon:'moon',size:18*u}))leave('dusk',{from:'field'});if(K.pill('end',ui.mx(x+a+12*u,a),s.b-bh,a,bh,t('f.end'),{icon:'check',size:20*u,esc:true}))bye();g.restore();}
  if(gone)K.over(t('f.goneq'),t('f.gone2'),250*u,[(x,y,w,h)=>{if(K.pill('stay',x,y,w,h,t('f.stay'),{size:19*u,esc:true}))gone=null;},(x,y,w,h)=>{if(K.pill('goney',x,y,w,h,t('f.goney'),{tone:'coral',size:17*u})){const j=F().journal,i=j.indexOf(gone);if(i>=0)j.splice(i,1);save();openBook(false);}}]);}

 // ---- goodbye ----
 // Ziki keeps the colour that was brought home. By day the light is golden and Ziki waves; purple and sleep belong to the evening
 function bye(){rested();const c=find?.colour||F().journal.slice(-1)[0]?.colour,h=new Date().getHours();to('bye');late=night();world('canopy',!late?'golden':h>=19&&h<22?'bedtime':'night');ctx.gfx.setGrey(late?.12:0,0);if(c)S.ziki.setSkin(found(c),0);ctx.audio.play?.('goodbye');ctx.audio.music?.(late?'sleep':null,6);S.ziki.pose(late?'sleep':'idle');S.turn(late?-.5:-1.12,true);S.wave=!late;}
 function byeUI(){const u=ui.u,s=K.safe(),k=slide(T-.5,.8),dim=smooth((T-6)/7),g=ui.g,w=Math.min(s.w,480*u);K.scrim(0,ui.H*.5,late?.6:.72,0);g.save();g.globalAlpha=k;K.shadowText(t(late?'f.night':'f.bye'),ui.W/2,ui.H*.17,{size:32*u,weight:700,align:'center',max:w});K.block(t(late?'f.night2':'f.bye2'),ui.W/2-w/2,ui.H*.17+28*u,w,60*u,{size:18*u,align:'center',glow:true});g.restore();g.fillStyle=al('#03090d',dim);g.fillRect(0,0,ui.W,ui.H);if(late){const z=Math.min(ui.W,ui.H)*.075,p=S.screen(S.V=S.V||new S.V3(.5,.5,0),{x:0,y:0});zeds(g,p.x,p.y-z,z,T,k*(1-.6*dim));}if(dim>=1)rest(true);if(ctx.breaking&&T>6)leave('start');const r=24*u;if(T>1.5&&K.round('home',ui.W/2,s.b-r-6*u,r,'home',{label:t('f.home'),esc:true,alpha:clamp(T-1.5)*(1-.6*dim)}))leave('start');}
 // what a screen reader hears when a step begins
 const spoken=()=>{const all=()=>`${t(m.title)}. ${t(m.line)} ${how().replaceAll('\n',' ')} ${dare().replaceAll('\n',' ')} ${counts()?t('f.keep')+': '+t(m.asks.count):''}`;
  if(letter)return t('f.sec.t')+' '+t(`m.${m.id}.x${deep()}`);if(st==='brief')return all()+(CARE.has(m.id)?' '+t('f.tell'):'');if(st==='count')return ready();if(st==='back')return t('st.open')+'. '+all();if(st==='choose')return t('f.choose');
  if(st==='beat')return t('f.beaton');if(st==='record')return asked()+' '+near();if(st==='dark')return rests()>0?t('r.left',{n:mins(rests())})+'. '+t(ctx.save.ok===false?'f.dark3':'r.left2')+' '+t('r.done'):ctx.preview?t('f.dark1')+' '+t('f.dark2'):t('r.over')+' '+t('r.over2.'+m.kind);
  if(st==='grow')return(sc?[sc.top,sc.l,sc.note,sc.dare].filter(Boolean).join(' ')+' ':'')+t('f.grown')+'. '+plantName(find)+'. '+words(find)+'. '+t(stays()?'f.grown2':'f.grown3');if(st==='bye')return t(late?'f.night':'f.bye')+' '+t(late?'f.night2':'f.bye2');
  return gone?t('f.goneq')+' '+t('f.gone2'):B.spoken();};
 return{
  enter(p={}){from=p.view==='choose'?'menu':p.from||null;lv=0;tw=null;only=null;hid=true;letter=false;played=false;after=null;leaving=false;find=null;edit=null;gone=null;small=false;grown=null;rect=null;round=0;W=0;A=0;S.V3=ctx.THREE.Vector3;m=null;on=false;world('canopy','golden');ctx.audio.music?.('title',2);const a=F().active;
   if(p.view==='journal')openBook(false);else if(a&&p.view!=='choose'&&mission(a.id)&&!ctx.preview){take(a);if(a.at&&(left(d())>0||p.from==='call'))dark();else to('back');}else{deal();to('choose');}},
  exit(){hushFan();rest(false);awake(false);after=null;if(on)rested();acting=false;if(on)S.exit();on=false;grown=null;},
  update(dt){T+=dt;A+=dt;if(ui.W!==W||ui.H!==H||S.for!==st){W=ui.W;H=ui.H;S.for=st;shots();}if(st==='grow')growUp(dt);if(st==='beat')jamming(dt);if(st==='count')counting();S.update(dt);},
  drawUI(u_,dt){({choose,brief,count:countUI,beat:beatUI,dark:away,back,record:recordUI,grow:growUI,journal,bye:byeUI})[st](dt);ui.g.globalAlpha=1;if(K.ribbon(st==='dark'||st==='bye'?.6:1))leave('start');ui.say(spoken());},
  visible(v){if(v&&st==='dark')wake=1;}
 };
};
