import * as THREE from 'three';
import {createSave} from './core/save.js';
import {createUI} from './core/ui.js';
import {createInput} from './core/input.js';
import * as i18n from './core/i18n.js';
import './field/text.js'; import './little/text.js'; import './wild/text.js'; import './rush/text.js'; import './dash/text.js';import './night/text.js'; import './care/text.js'; import './play/text.js';

import {createAudio} from './audio/audio.js';
import {createGfx} from './gfx/gfx.js';
import start from './field/start.js'; import field from './field/field.js'; import grown from './field/grown.js'; import dusk from './night/night.js';
import {createKit,draw} from './field/kit.js';
import {phone,running,left} from './core/rest.js'; import {due as bedtime,soon} from './core/bed.js';
import little from './little/little.js'; import wild from './wild/wild.js'; import rush from './rush/rush.js'; import dash from './dash/dash.js'; import care from './care/care.js'; import play from './play/play.js';

const $=i=>document.getElementById(i), world=$('world'), uiC=$('ui');
const save=createSave(), q=new URLSearchParams(location.search);
i18n.setLang(q.get('lang')||save.data.lang||(/^he/.test(navigator.language||'')?'he':'en'));
const audio=createAudio({save,i18n}), ui=createUI(uiC,$('a11y'),$('say'),audio), input=createInput(uiC,ui);
const reduced=()=>save.data.motion??matchMedia('(prefers-reduced-motion: reduce)').matches;
const ctx={THREE,save,i18n,t:i18n.t,ui,input,audio,get reduced(){return reduced();},touch:matchMedia('(pointer: coarse)').matches,preview:false,breaking:false,time:0};
const Z=window.Z={ctx,ready:false,failed:null,name:null,lost:false};
const kit=createKit(ctx),safe={t:0,r:0,b:0,l:0},TOUR=new Set(['little','wild','rush','dash','play']);let top=0,W=0,H=0,D=0;
// on a tour the two games get a ribbon above them too, and everything they draw moves down to make room
const inset=()=>{safe.t=top+(ctx.preview&&TOUR.has(Z.name)?kit.band:0);};
const fade={v:1,to:0,then:null};
let screens={},cur=null;
// doors: the X on the sleeping screens starts the whole game again at the choice of the age group. On a web page that is a real new start, which also
// brings the newest version to a tab that was left open; in the app and inside another page it is the same first page without loading again
const alone=()=>{try{return Z.alone??(!phone.app&&window.top===window&&save.ok&&/^https?:$/.test(location.protocol));}catch{return false;}};
// from the hour a grown-up has set until the morning every way into the games is the way to bed. A tour by a grown-up is not
const PLAY=new Set(['little','wild','rush','dash','field','play','care']),evening=()=>!ctx.preview&&bedtime(save.data),home=()=>save.data.age==='little'?'little':'field';
ctx.go=(name,params={})=>{if((PLAY.has(name)||name==='dusk')&&evening()&&!(left(save.data)>0&&name===home())){params={bed:true,quiet:params.quiet};name='dusk';}fade.to=1;fade.then=()=>{cur?.exit?.();if(params.doors===true&&alone()){save.write();audio.visible?.(false);location.replace(location.pathname+'?doors=1');return;}ui.release();cur=screens[name];Z.name=name;inset();fade.to=0;cur.enter?.(params);};};   // fade.to first: enter may send us on at once, and that closes the curtain again
// The home button: small, on every screen, to the first page with the two ages (start.js). It is drawn here, so a new screen has it without doing anything.
//  A screen may say where it stands: homeAt = 'low' (lower corner, for a game whose upper edge is full of numbers), 'under' (below the back arrow),
//  'left' (always the left side, also in Hebrew) or false (none now). Not beside the X of the
//  sleeping screens, which does the same, nor in the quiet room before bed. homeGo(), if there, is called as it is pressed.
//  It opens no way round a rest, bedtime or the minutes of a day: see choose() in start.js.
//  'high' (upper corner first, for a game with a stick below).
//  While a game runs (homeAt = 'low' or 'high') it asks for a second touch, so that a slip of the finger does not end the round.
let homeSpot=null,homeFor='',homeArm=0;
function homeUI(){const n=Z.name,at=cur?.homeAt;if(n==='start'||n==='dusk'||ctx.preview||at===false||!cur||ui.has('exit'))return;const u=ui.u,r=Math.max(20,18*u),a=safe,m=Math.max(12,10*u),x0=a.l+m+r,y0=a.t+m+r,yb=ui.H-a.b-m-r,step=r*.5;
 const ask=at==='low'||at==='high',low=[[x0,yb],[ui.W-a.r-m-r,yb]],top=[],mx=x=>at==='left'?x:ui.mx(x);for(let i=0;i<7;i++)top.push([x0+i*step,y0]);for(let i=1;i<8;i++)top.push([x0,y0+i*step]);for(let i=1;i<8;i++)low.push([x0+i*step,yb]);for(let i=1;i<8;i++)low.push([x0,yb-i*step]);
 const side=[0,1,2,3].map(i=>[x0,y0+(118+i*16)*u]).filter(q=>q[1]<ui.H*.6);/* below the numbers in the upper corner, when the lower corners hold buttons */const all=at==='low'?low.concat(side,top):at==='left'?[top[0],low[0],...top.slice(7),...top.slice(1,7)]:at==='under'?[...top.slice(7),...top,...low]:top.concat(low),ok=([x,y])=>ui.free(mx(x),y,r),key=n+at+ui.W+ui.H+i18n.rtl();if(key!==homeFor||!homeSpot||!ok(homeSpot)){homeFor=key;homeSpot=all.find(ok)||null;}
 if(!homeSpot)return;ui.g.globalAlpha=1;const X=mx(homeSpot[0]),Y=homeSpot[1],on=homeArm>ctx.time;if(kit.round('gohome',X,Y,r,'home',{label:i18n.t('st.home'),alpha:ask&&!on?.62:.95,tone:on?'amber':'glass'})&&!fade.then){if(!ask||on||ui.keyboard){homeArm=0;cur.homeGo?.();ctx.go('start',{doors:true});}else{homeArm=ctx.time+2.6;audio.play?.('ui.down');}}
 if(on&&ask){const g=ui.g;g.beginPath();g.arc(X,Y,r+4*u,-Math.PI/2,-Math.PI/2+Math.PI*2*(homeArm-ctx.time)/2.6);g.lineWidth=4*u;g.strokeStyle='#ffd43c';g.stroke();}}
function size(){const w=innerWidth,h=innerHeight;if(!(w>1&&h>1))return;W=w;H=h;D=devicePixelRatio||1;const cs=getComputedStyle($('a11y')),n=k=>parseFloat(cs[k])||0;top=n('paddingTop');safe.r=n('paddingRight');safe.b=n('paddingBottom');safe.l=n('paddingLeft');
 for(const c of[world,uiC]){c.style.width=w+'px';c.style.height=h+'px';}ui.resize(w,h,Math.min(3,D,Math.max(1,Math.sqrt(6e6/(w*h)))),safe);inset();ctx.gfx?.resize(w,h);cur?.resize?.(w,h);}
addEventListener('resize',size);
let last=0,acc=0;
function frame(now){if(Z.lost)return;requestAnimationFrame(frame);if(innerWidth!==W||innerHeight!==H||(devicePixelRatio||1)!==D)size(); // some phones turn first and tell later
 let dt=Math.min(cur?.dozing?1.5:Z.name==='dusk'?.2:.05,(now-last)/1000||0);if(cur?.dozing&&!fade.then&&fade.v<=0&&now-last<(cur.dozing>1?220:900))return; // in the dark: a few looks a second, and one when all is asleep
 last=now;step(dt);}
// five minutes before: one quiet sentence and a small moon. At the hour itself the game fades away slowly, except while the phone rests anyway
const moon={t:9,key:null,at:1};
const d_=()=>save.data.age;
function clock(dt){const d=save.data;moon.t+=dt;if(fade.then||(moon.at+=dt)<.5)return false;moon.at=0;if(!d.bed?.on||ctx.preview||fade.then||!PLAY.has(Z.name))return false;
 if(evening()){if(left(d)>0)return false;fade.slow=true;ctx.go('dusk',{quiet:!!running(d)});return true;}
 const s=soon(d);const k=d.age+(s<=60);if(s>0&&s<=300&&moon.key!==k&&!running(d)){moon.key=k;moon.t=0;audio.voice(d.age==='wild'?'late.soon':'bed.soon');}if(!s)moon.key=null;return false;}
function step(dt){ctx.time+=dt;const night=clock(dt);
 if(fade.v!==fade.to){fade.v+=Math.sign(fade.to-fade.v)*Math.min(Math.abs(fade.to-fade.v),dt*(fade.slow?.6:3.2));if(fade.v===0)fade.slow=false;}
 if(fade.v===1&&fade.then){const f=fade.then;fade.then=null;f();}
 if(!night)cur?.update?.(dt);audio.update?.(dt);ctx.gfx.render(dt);
 ui.begin(dt);cur?.drawUI?.(ui,dt);homeUI();if(ctx.preview&&TOUR.has(Z.name)){ui.g.globalAlpha=1;if(kit.ribbon(cur.ribbon??1,top)&&!fade.then)ctx.go('start');}if(moon.t<8){const say=i18n.t(d_()==='wild'?'say.late.soon':'say.bed.soon');ui.read(say);ui.say(say);const u=ui.u,a=Math.min(1,moon.t,(8-moon.t)/1.5),w=Math.min(ui.W*.86,330*u);ui.g.globalAlpha=a;kit.glass((ui.W-w)/2,ui.H*.2,w,54*u,{r:27*u,a:.86,tint:'#241a3c'});draw(ui.g,'i.moon',ui.mx((ui.W-w)/2+30*u),ui.H*.2+27*u,28*u,{color:'#ffd98a'});ui.text(say,ui.W/2+(i18n.rtl()?-14:14)*u,ui.H*.2+28*u,{size:17*u,align:'center',max:w-80*u,color:'#fff3d8'});}if(fade.v>0){ui.g.globalAlpha=fade.v;ui.g.fillStyle=Z.name==='dusk'||evening()?'#0a0508':'#0f2b33';ui.g.fillRect(0,0,ui.W,ui.H);ui.g.globalAlpha=1;}ui.end();}
Z.step=step;
// words over everything, in plain HTML: for when there is no picture to draw on
function notice(k,button){$('wait')?.remove();document.getElementById('notice')?.remove();const he=i18n.rtl(),b=document.createElement('div'),p=document.createElement('p');b.id='notice';b.dir=he?'rtl':'ltr';b.setAttribute('role','alert');p.textContent=i18n.t(k);b.append(p);if(button){const q=document.createElement('button');q.type='button';q.textContent=i18n.t(button);q.onclick=()=>location.reload();b.append(q);}document.body.append(b);}
// the phone took the picture's memory away. Everything is in the save: open again. If it happened out of sight, nobody needs to press anything
function lost(e){e.preventDefault?.();if(Z.lost)return;Z.lost=true;try{cur?.visible?.(false);save.write();}catch{}audio.visible?.(false);notice('lost','again');
 if(document.hidden&&save.ok)document.addEventListener('visibilitychange',()=>{if(!document.hidden)location.reload();},{once:true});}
world.addEventListener('webglcontextlost',lost);
const letters=()=>Promise.all(['500 17px Rubik','700 17px Rubik','500 20px Fredoka','600 20px Fredoka','700 20px Fredoka'].map(f=>document.fonts.load(f,'A\u05d0'))).catch(()=>{});
async function boot(){try{
 ctx.gfx=createGfx(ctx,world);size();
 await Promise.race([(async()=>letters())().catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
 screens={start:start(ctx),field:field(ctx),grown:grown(ctx),dusk:dusk(ctx),little:little(ctx),wild:wild(ctx),rush:rush(ctx),dash:dash(ctx),care:care(ctx),play:play(ctx)};Z.screens=screens;
 const go=q.get('go'),doors=q.has('doors');if(doors)history.replaceState(null,'',location.pathname);cur=screens.start;Z.name='start';cur.enter({doors});
 // the installed app: it says when a break is due. A rest that still runs, or has just ended, opens where it was left
 const d=save.data,place=()=>d.age==='little'?'little':'field',due=()=>{if(Z.name==='dusk'&&evening()){phone.free();return;}const d=save.data,here=ctx.breaking&&d.age&&Z.name===(d.age==='little'?'little':'field');ctx.breaking=true;if(here)return;if(!d.age)ctx.go('start');else if(left(d)>0||Z.name!=='start'&&Z.name===(d.age==='little'?'little':'field')&&running(d))return;else ctx.go(d.age==='little'?'little':'field',{go:'break'});};
 window.zikiPhone=w=>{if(w==='break')due();};if(phone.app){audio.unlock();phone.lang(i18n.getLang());if(d.age)phone.age(d.age);phone.bed(ctx);phone.code(d);}
 if(go==='break')due();else if(doors);else if(evening()&&!(left(d)>0))ctx.go('dusk',{quiet:true});else if(go&&screens[go])ctx.go(go,Object.fromEntries(q));else if(d.age&&(left(d)>0||phone.app&&running(d)))ctx.go(place(),{from:'start'});
 document.addEventListener('visibilitychange',()=>{if(Z.lost)return;if(!document.hidden)save.news();cur?.visible?.(!document.hidden);audio.visible?.(!document.hidden);});
 $('wait')?.remove();Z.ready=true;requestAnimationFrame(frame);
}catch(e){console.error(e);Z.failed=e.message;$('say').textContent=i18n.t('fail');notice('fail');if(phone.app){const b=document.createElement('button');b.type='button';b.textContent=i18n.t('st.grown');b.onclick=()=>phone.setup(i18n.getLang()+'!');document.getElementById('notice').append(b);}}}
boot();
