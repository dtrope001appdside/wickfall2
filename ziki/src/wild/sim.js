// The rules of the treetop run. No three.js, no clock, no randomness: the same presses always give the same run.
// Fixed steps of 1/120 s. Positions are Ziki's feet; the body hangs from a point .4 above them.
export const STEP=1/120;
export const K={run:6.6,chase:7.8,walk:4.6,g:21,jump:8.5,holdT:.24,holdG:.42,coyote:.13,buffer:.17,reach:6.7,len:4.35,body:.4,maxV:14,maxFall:15,
 amp:1.12,cleanLo:.42,cleanHi:1.06,good:.74,minVx:7.5,minVy:5.9,tumble:.78,cling:.3,mantle:1.05,echoR:1.45,moteR:1.25,carry:1.5,helpAt:5,quiet:.7,breath:10,ask:1.2,fresh:.45,
 slide:.62,slideMax:1.15,dive:-14.5,pounce:14.6,bounce:10.2,hop:7.4,flap:8.3,flaps:3,magnet:12,magR:5.5,comet:3.6,cometV:4,safe:1.1,fruitR:1.35,leapV:17,tell:1.3,gemR:1.3,bugT:3.5,bugN:5};
const clamp=(v,a,b)=>v<a?a:v>b?b:v, smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
// Height of a branch's top at x. The picture is built from this same function.
export const surf=(b,x)=>{const u=clamp((x-b.x0)/(b.x1-b.x0),0,1);return b.y0+(b.y1-b.y0)*smooth(u)+(b.amp||0)*Math.sin(Math.PI*u)*(b.waves?Math.sin(Math.PI*u*b.waves):1);};

// Where the golden beetle is, t seconds after it came out. It crosses Ziki's way after about two and a half.
export const bugAt=(S,t,o)=>{const x=S.x+6.5-2.6*t,b=S.L.branches[S.branch];o.x=x;o.y=(S.mode==='run'?S.y:surf(b,Math.min(S.x,b.x1)))+2.6+.6*Math.sin(t*3.6);return o;};

export function createSim(L,opt={}){
 const HZ=L.hazards||[],FR=L.fruits||[],GM=L.gems||[],BN=L.bouncers||[],BG=L.bugs||[];let easy=!!opt.assist;
 let reach=K.reach+(opt.assist?.7:0);const on=opt.on||(()=>{});
 const nb=L.branches.length;
 const S={L,t:0,x:0,y:0,vx:K.run,vy:0,mode:'run',branch:0,bl:-1,th:0,w:0,len:0,skin:opt.skin??-1,held:false,
  perch:0,falls:0,wallFalls:0,here:0,flow:0,chain:0,best:0,motes:0,echo:[false,false,false],got:new Uint8Array(L.motes.length),
  judged:new Uint8Array(L.walls.length),missed:new Uint8Array(L.walls.length),cleanN:0,swings:0,blends:0,near:0,glow:.35,draft:false,slip:false,
  chasing:false,hunt:null,askT:0,hush:-30,threat:0,quiet:9,skid:0,walk:false,wearT:9,nearT:0,done:false,swT:0,carry:false,help:false,to:0,m0:0,endT:0,aim:-1,tT:0,fx:0,fy:0,tx:0,ty:0,why:'',waitLook:false,looked:false,
  // the second thumb: slide on the bark, dive in the air. And what the fruits give
  slideT:0,slideFor:0,down_:false,dive:false,gone:new Uint8Array(HZ.length),ate:new Uint8Array(FR.length),gem:new Uint8Array(GM.length),bugK:-1,bugT:0,bug:{x:0,y:0},bugs:0,
  hitK:-1,grabT:0,rush:0,low:9,leap:0,snapK:-1,dodged:0,bubble:0,wings:0,magT:0,magFor:1,cometT:0,cometFor:1,gemsKnown:opt.gemsKnown||null,safeT:0,perk:opt.perk||{}};if(S.perk.bubble)S.bubble=1;if(S.perk.gold)S.wings=S.wingsFor=5;
 // what the feats are measured by. Any good try at a place counts, however many it took
 const FT=S.feat={gold:new Array(L.blossoms.length).fill(0),row:0,rowBest:0,late:0,seen:0,hits:0,slips:0,wind:new Array(L.drafts.length).fill(0),from:0,far:0};
 const hunts=[...(L.scares||[])];if(L.chase!=null)hunts.push({x0:L.chase,x1:L.calm,main:true});const huntAt=x=>hunts.find(h=>x>=h.x0&&x<h.x1)||null;
 let bg=0,coy=0,buf=0,hold=0,relT=0,jumped=false,air=0,lock=-1,b0=0,ev=0,rise=0;const E=L.events||[];
 const fire=(type,a,b)=>on(type,a,b,S);
 const put=i=>{const p=L.perches[i];S.perch=i;S.x=p.x;S.y=p.y;S.branch=p.branch;S.vx=K.run*.5;S.vy=0;S.mode='run';S.bl=-1;coy=K.coyote;buf=0;relT=0;lock=-1;hold=0;S.slideT=0;S.dive=false;};
 // a good flow makes the run faster: whoever plays well gets a harder game
 const base=()=>easy?K.run:L.pace||K.run;
 const F=L.finale,fin=S.fin=()=>!!F&&S.x>=F.x0&&S.x<=F.x1;let told=-1;
 const speed=S.pace=()=>S.walk?K.walk:fin()?(easy?7.8:F.v)+(S.cometT>0?K.cometV:0):base()+(S.chasing?K.chase-K.run:0)+(easy?0:S.flow*.8)+(S.cometT>0?K.cometV:0);
 // something hurts: a bubble or a comet takes it, otherwise Ziki tumbles back
 const hurt=why=>{if(S.safeT>0||S.cometT>0)return false;if(why==='seen')FT.seen++;if(S.bubble&&fin())FT.hits++;if(S.bubble){S.bubble=0;S.safeT=K.safe;fire('pop',why);return false;}fall(why);return true;};
 // the Hush: a slip brings it closer, a clean move sends it back. It never ends a run.
 const fear=n=>{S.threat=clamp(S.threat+n,-.6,1);};
 const near=kind=>{if(S.nearT>0)return;S.nearT=4.5;S.near++;bump(.05);fire('near',kind);};
 // a shy blossom opens only when nobody has pressed for a beat
 const open=S.open=i=>{const b=L.blossoms[i];return b.shy?S.quiet>K.quiet:b.need==null||b.need===S.skin;};
 const bump=n=>{S.flow=clamp(S.flow+n,0,1);};
 function link(){S.chain++;if(S.chain>S.best)S.best=S.chain;fire('flow',S.chain);}
 // Which blossom would the tongue catch from here? Ahead and above, open, the one that feels closest.
 function pick(extra=0){
  let best=-1,bs=1e9;const px=S.x,py=S.y+K.body,R=reach+Math.min(S.here,4)*.35+extra;
  for(let i=b0;i<L.blossoms.length;i++){const b=L.blossoms[i],dx=b.x-px,dy=b.y-py;
   if(dx>R+2)break;if(dx<-.6||dy<1.1||i===lock)continue;if(!open(i))continue;
   const d=Math.hypot(dx,dy);if(d>R+(b.big||0))continue;
   if(S.mode==='run'&&(dx<.4||b.x>S.x+4.6))continue;          // from a branch: only when it would carry Ziki on
   const s=d+(dx<1?2:0);if(s<bs){bs=s;best=i;}}
  return best;
 }
 function latch(i){const b=L.blossoms[i],dx=S.x-b.x,dy=S.y+K.body-b.y,d=Math.hypot(dx,dy);
  const v=Math.min(K.maxV,Math.hypot(S.vx,S.vy));if(S.mode==='air'&&S.vy<-6.2)near('catch');S.bl=i;S.len=d;S.th=Math.atan2(dx,-dy);
  // Momentum turns into the swing. A gentle floor makes sure every swing can reach a good release.
  const lt=b.len||K.len,top=2*K.g*lt*(1-Math.cos(b.amp||K.amp)),pot=2*K.g*lt*(1-Math.cos(S.th));
  const need=Math.sqrt(Math.max(0,top-pot));S.w=Math.max(v*.94,need*.98)/d;S.mode='swing';S.swT=0;S.swings++;relT=0;buf=0;jumped=true;S.draft=false;fire('latch',i);}
 function letGo(){const b=L.blossoms[S.bl],c=Math.cos(S.th),s=Math.sin(S.th),v=S.w*S.len;let vx=v*c,vy=v*s;
  let dud=false;const clean=S.w>0&&S.th>=K.cleanLo&&S.th<=K.cleanHi,i=S.bl;
  if(clean){vx=Math.max(vx,K.minVx);vy=clamp(vy,K.minVy,8.6);}
  else if(S.w<=0||S.th>K.cleanHi){vx=Math.max(vx,5.4);vy=Math.max(vy,4.6);}   // too late: a small flick forward
  else if(S.th>-.08){vx=Math.max(vx,7);vy=Math.max(vy,2.6);}                       // a bit early: low and flat
  else {vx=Math.max(vx,5.6);vy=Math.min(vy,.6);dud=true;}                       // before the bottom of the swing: hammering does not fly
  // A soft pull: bend the flight a little towards the next blossom or branch.
  const n=L.next[i];if(n&&!dud){const vb=clamp(vx,6.6,9.6),t=(n.x-S.x)/vb;if(t>.18&&t<1.5){const wy=(n.y-S.y)/t+K.g*t/2,p=clean?(easy?.75:.6):.42,lim=clean?2.4:1.5;vx+=(vb-vx)*p;vy+=clamp((wy-vy)*p,-lim,lim);}}
  S.vx=vx;S.vy=vy;S.mode='air';air=0;lock=i;S.bl=-1;coy=0;
  if(clean){FT.gold[i]=1;if(++FT.row>FT.rowBest)FT.rowBest=FT.row;S.cleanN++;bump(.13);link();if(S.chasing&&S.x-S.hush<3.5)near('away');fear(-.3);}else{FT.row=0;S.chain=0;fear(.3);}
  fire('release',i,clean);}
 // the last leap of a chase: always the same great bow, from wherever near the edge it begins
 function leap(){S.leap=1;S.vy=K.leapV;S.vx=(F.to-S.x)/(2*K.leapV/K.g);S.mode='air';air=0;hold=0;jumped=true;S.slideT=0;coy=0;buf=0;S.threat=-.6;bump(.2);link();fire('leap');}
 function jump(){if(F&&S.chasing&&S.x>=F.lx&&S.x<F.x1+2)return leap();if(S.mode==='air')near('leap');else{const b=L.branches[S.branch],n=L.branches[S.branch+1];if(b.x1-S.x<.36&&n&&n.x0-b.x1>2)near('leap');}S.vy=K.jump;S.mode='air';air=0;hold=K.holdT;jumped=true;S.slideT=0;coy=0;buf=0;S.vx=Math.max(S.vx,speed());fire('jump');}
 function fall(why){if(S.mode==='tumble')return;S.why=why;S.falls++;S.here++;if(why==='seen')S.wallFalls++;S.flow*=.45;S.chain=0;fear(.7);S.mode='tumble';S.tT=0;S.fx=S.x;S.fy=S.y;S.bl=-1;S.draft=false;S.slip=false;
  // After several tries at one place a warm wind simply carries Ziki on: nobody is ever stuck.
  const bub=why==='fell'&&S.bubble>0;if(F&&S.x>=F.x0&&S.x<F.x1+9)FT.hits++;if(!bub){FT.slips++;FT.row=0;FT.far=Math.max(FT.far,S.x-FT.from);FT.from=S.x;}if(bub){S.bubble=0;S.falls--;S.here--;fire('pop',why);}
  if(bub)S.bubs=(S.bubs||0)+1;const carry=(bub&&!S.race||S.here>=(S.help?3:K.helpAt))&&S.perch<L.perches.length-1;let to=S.perch+(carry?1:0);if(!carry&&!easy)while(to>0&&L.perches[to].rest===false)to--;const p=L.perches[to];S.slideT=0;S.dive=false;S.leap=0;S.snapK=-1;told=-1;S.cometT=0;S.bugK=-1;S.tx=p.x;S.ty=p.y;S.carry=carry;if(carry&&!bub)S.help=true;S.to=to;fire(carry?'carry':'fall',why);}
 S.press=()=>{S.held=true;const shut=S.quiet<K.quiet,still=S.quiet;S.quiet=0;if(S.mode==='tumble'||S.done){return;}
  // the turn is the child's own: a press left over from the chase, or a finger that drums, does not count
  if(S.waitLook){if(!S.looked&&S.askT>K.ask&&(still>K.fresh||S.askT>6)){S.looked=true;S.walk=true;fire('look');}return;}
  if(S.mode==='swing'){relT=0;return;}if(S.leap)return;
  S.quiet=shut?0:9;const i=pick();S.quiet=0;if(i>=0){latch(i);return;}
  if(S.mode==='run'||coy>0){jump();return;}
  if(S.wings>0&&!S.draft&&!soon()){S.wings--;S.vy=K.flap;S.dive=false;hold=K.holdT;air=0;fire('flap',S.wings);return;}buf=K.buffer;};
 // bark right under the feet: a press now means the next jump, not a flap
 const soon=()=>{if(S.vy>=0)return false;const X=S.x+S.vx*.13;for(let k=Math.max(0,S.branch-1);k<nb;k++){const b=L.branches[k];if(b.x0>X)break;if(X<=b.x1&&S.y-surf(b,X)<-S.vy*.13+.1&&S.y>surf(b,X)-.2)return true;}return false;};
 S.down=()=>{S.down_=true;if(S.done||S.walk||S.waitLook||S.leap)return;if(S.mode==='run'){S.slideT=K.slide;S.slideFor=0;fire('slide');}else if(S.mode==='air'&&!S.draft&&!S.dive){S.dive=true;S.held=false;hold=0;buf=0;S.vy=Math.min(S.vy,K.dive);fire('dive');}};
 S.up=()=>{S.down_=false;};
 S.release=()=>{S.held=false;hold=0;if(S.mode==='swing'){if(S.w>0&&S.th<K.cleanLo&&S.th>-.2)relT=clamp((K.cleanLo+.05-S.th)/Math.max(1,S.w),0,.15);else relT=1e-4;}};
 S.wear=c=>{if(S.done||S.skin===c)return;S.skin=c;S.wearT=0;fire('wear',c);};
 S.setAssist=v=>{easy=!!v;reach=K.reach+(v?.7:0);};
 S.goPerch=i=>{put(i);S.here=0;for(let k=0;k<L.walls.length;k++)S.judged[k]=L.walls[k].xh<S.x?1:0;for(let k=0;k<HZ.length;k++)S.gone[k]=HZ[k].x<S.x?1:0;for(bg=0;bg<BG.length&&BG[bg].x<S.x;)bg++;S.hunt=huntAt(S.x);S.chasing=!!S.hunt;S.hush=S.x-16;S.threat=0;b0=0;ev=0;while(ev<E.length&&E[ev].x<S.x)ev++;};
 S.step=()=>{const dt=STEP;S.t+=dt;S.quiet+=dt;S.wearT+=dt;S.nearT-=dt;S.skid-=dt;S.safeT-=dt;if(S.magT>0){S.magT-=dt;if(S.magT<=0)fire('spent','magnet');}if(S.cometT>0){S.cometT-=dt;if(S.cometT<=0){S.safeT=Math.max(S.safeT,.7);S.rush=0;fire('spent','comet');}}if(S.slideT>0){S.slideT-=dt;S.slideFor+=dt;if(S.slideT<=.05&&S.down_&&S.slideFor<K.slideMax)S.slideT=.05;}if(S.waitLook)S.askT+=dt;if(rise>0){rise-=dt;if(rise<=0)S.threat=1;}S.glow=L.dark?Math.max(.1,S.glow-dt*(.05+S.glow*.075)):S.glow+(.3-S.glow)*dt*.16;S.slip=false;
  if(S.done){S.endT+=dt;S.vx+=(0-S.vx)*Math.min(1,dt*3);return;}
  if(S.mode==='tumble'){S.tT+=dt;const D=S.carry?K.carry:K.tumble,u=clamp(S.tT/D,0,1),e=smooth(u);S.x=S.fx+(S.tx-S.fx)*e;S.y=S.fy+(S.ty-S.fy)*e+Math.sin(Math.PI*u)*(S.carry?4.5:2.6);
   if(S.tT>=D){const h=S.carry?0:S.here,to=S.to,bk=S.judged;put(to);S.here=h;S.mode='cling';S.tT=0;for(let k=0;k<bk.length;k++)if(L.walls[k].xh>S.x)bk[k]=0;for(let k=0;k<HZ.length;k++)if(HZ[k].x>S.x)S.gone[k]=0;S.hush=Math.min(S.hush,S.x-11);b0=0;fire('back');}return;}
  if(S.mode==='cling'){S.tT+=dt;S.vx=0;if(S.tT>=K.cling){S.mode='run';S.vx=K.run*.6;S.safeT=Math.max(S.safeT,.9);}return;}
  while(b0<L.blossoms.length&&L.blossoms[b0].x<S.x-9)b0++;
  const x0=S.x,y0=S.y;coy-=dt;buf-=dt;
  if(S.mode==='run'){const b=L.branches[S.branch];S.slip=!!b.slip;coy=K.coyote;jumped=false;
   if(S.waitLook){S.vx+=(0-S.vx)*Math.min(1,dt*4);}
   else S.vx+=((b.slip?10.8+1.1*Math.sin(S.t*3.4):speed())-S.vx)*Math.min(1,dt*(b.slip?1.9:S.vx>speed()?1.6:5));   // wet bark: fast, and it drifts a little
   if(b.slip)S.skid=.45;
   S.x+=S.vx*dt;
   if(S.x>b.x1&&easy&&F&&b.x1===F.x1)leap();else if(S.x>b.x1){S.mode='air';air=0;S.vy=clamp((surf(b,b.x1)-surf(b,b.x1-.2))/.2*S.vx,-4,3);fire('edge');}
   else if(S.slideT<=0&&BN.some((q,k)=>Math.abs(q.x-S.x)<.16&&(S.y=q.y,S.vy=K.hop,S.mode='air',air=0,coy=0,hold=0,buf=0,fire('bounce',k,false),true)));
   else{S.y=surf(b,S.x);S.vy=0;if(buf>0&&!S.waitLook){const i=pick();if(i>=0)latch(i);else jump();}}
  }else if(S.mode==='air'){air+=dt;let g=K.g;if(hold>0&&S.held&&S.vy>0){hold-=dt;g*=K.holdG;}else hold=0;
   let d=null;for(let k=0;k<L.drafts.length;k++){const q=L.drafts[k];if(S.x>q.x0&&S.x<q.x1&&S.y<q.top+4&&S.y>q.y0){d=q;break;}}
   if(d){const goal=S.held?d.top+2.6:d.top,vt=clamp((goal-S.y)*3.2,-2.5,S.held?9.5:7.2);S.vy+=(vt-S.vy)*Math.min(1,dt*7);S.vx+=((S.held?6.2:6.9)-S.vx)*dt*3;{const i=L.drafts.indexOf(d);if(!FT.wind[i]&&S.y>d.top+1.3){FT.wind[i]=1;fire('top',i);}}if(!S.draft){S.draft=true;fire('draft');}}
   else{S.draft=false;S.vy=Math.max(-K.maxFall,S.vy-g*dt);if(!S.leap)S.vx+=(Math.max(6,Math.min(S.vx,speed()+3))-S.vx)*dt*.6;}
   S.x+=S.vx*dt;S.y+=S.vy*dt;
   // land from above; a near miss at the front edge is pulled up onto the bark
   if(S.vy<=0.01||d)for(let k=Math.max(0,S.branch-1);k<nb;k++){const b=L.branches[k];if(b.x0>S.x+1)break;if(S.x>b.x1)continue;
     const h=surf(b,Math.max(S.x,b.x0));if(S.x>=b.x0&&S.y<=h&&(y0>=surf(b,x0)-.12||(S.x<b.x0+1.4&&S.y>h-K.mantle&&S.vy<=0))&&!(d&&S.vy>0)){const hard=S.vy<-9;if(S.x<b.x0+.45&&b.x0-(L.branches[k-1]?.x1??b.x0)>2)near('edge');else if(S.chasing&&k>S.branch&&S.x-S.hush<3.4){near('away');fear(-.35);}S.y=h;S.vy=0;S.branch=k;lock=-1;const dv=S.dive;S.dive=false;if(S.leap){S.leap=0;fire('leapt');}
      // a puffball throws Ziki up; a dive onto it throws much higher
      let bn=-1;for(let q=0;q<BN.length;q++)if(Math.abs(BN[q].x-S.x)<1.05)bn=q;if(bn>=0){S.vy=dv?K.pounce:K.bounce;S.mode='air';air=0;coy=0;hold=0;buf=0;if(dv){bump(.08);link();}fire('bounce',bn,dv);break;}
      S.mode='run';if(dv){S.slideT=.28;S.slideFor=K.slideMax;}fire('land',hard);
      if(S.held&&buf<=0)buf=0;break;}}
   if(S.mode==='air'&&!S.dive&&(S.held||buf>0)&&air>.05){const i=pick();if(i>=0)latch(i);}
   if(S.mode==='air'&&S.y<L.floor(S.x))return fall('fell');
  }else if(S.mode==='swing'){const b=L.blossoms[S.bl],lt=b.len||K.len;
   const v=S.w*S.len;S.len+=clamp(lt-S.len,-7.5*dt,4*dt);S.w=v/S.len;       // the tongue reels in; the speed stays
   S.w-=K.g/S.len*Math.sin(S.th)*dt;S.w*=1-.05*dt;S.th+=S.w*dt;
   if(S.th>1.5){S.th=1.5;S.w=Math.min(S.w,0);}if(S.th<-1.35){S.th=-1.35;S.w=Math.max(S.w,0);}
   S.x=b.x+Math.sin(S.th)*S.len;S.y=b.y-Math.cos(S.th)*S.len-K.body;S.vx=S.w*S.len*Math.cos(S.th);S.vy=S.w*S.len*Math.sin(S.th);
   S.swT+=dt;if(relT>0){relT-=dt;if(relT<=0)letGo();}
   else if(S.swT>4.4&&S.w>0&&S.th>K.good)letGo();}                            // the tongue tires: holding on for ever still moves on
  // perches
  while(S.perch<L.perches.length-1&&S.x>=L.perches[S.perch+1].x&&S.mode==='run'){S.perch++;if(easy||L.perches[S.perch].rest!==false){S.here=0;if(S.perch>S.to)S.help=false;}fire('perch',S.perch);}
  // the lantern's light crosses Ziki exactly at xh, however fast the run is
  for(let k=0;k<L.walls.length;k++){const w=L.walls[k];if(S.judged[k])continue;if(w.xs>S.x)break;
   if(S.x>=w.xh){S.judged[k]=1;if(S.skin===w.colour){S.blends++;if(S.wearT<.65)FT.late++;bump(.16);link();fear(-.7);if(S.wearT<.65)near('skin');S.missed[k]=0;fire('blend',k);}else{S.missed[k]=1;fire('seen',k);if(hurt('seen'))return;}}}
  // the Hush winds up a little more than a second before each snap
  if(F&&S.x>F.x0-20&&S.mode!=='tumble'){S.snapK=-1;for(let k=0;k<HZ.length;k++){const h=HZ[k];if(!h.snap||S.gone[k]||h.x<S.x-.7)continue;if(h.x-S.x<F.v*K.tell){S.snapK=k;if(told!==k){told=k;S.threat=Math.max(S.threat,.62);fire('tell',k);}}break;}}
  // thorns stand on the bark, vines hang over it, moths come flying at either height
  for(let k=0;k<HZ.length;k++){const h=HZ[k],dx=h.x-S.x;if(dx>.6)break;if(S.gone[k]||dx<-12)continue;const y=S.mode==='run'?0:S.y-h.y,flat=S.slideT>0||S.dive;
   if(dx<-.6){S.gone[k]=1;if(S.mode!=='swing'){bump(.05);link();if(h.snap){S.dodged++;S.near++;fear(-.2);fire('dodge',k,S.dodged);}else{if(S.low<.35)near('leap');fire('clear',k);}}continue;}
   if(h.kind==='low'){if(dx>.55)S.low=9;else S.low=Math.min(S.low,y-.8);}else S.low=9;
   if(h.kind==='hue')continue;
   if(h.kind==='low'?y<.8&&y>-1.5:y+(flat?.45:1.25)>.72&&y<(h.fly?1.9:7)){S.gone[k]=1;S.hitK=k;if(S.cometT>0){bump(.08);link();fire('smash',k,++S.rush);continue;}if(S.safeT>0)continue;fire('hit',k);if(hurt('hit'))return;}}
  for(let k=0;k<FR.length;k++){const f=FR[k],dx=f.x-S.x;if(dx>2)break;if(S.ate[k]||dx<-2)continue;const dy=f.y-S.y-.4;if(dx*dx+dy*dy<K.fruitR*K.fruitR){S.ate[k]=1;bump(.08);
    if(f.kind==='bubble')S.bubble=1;else if(f.kind==='wings')S.wings=S.wingsFor=K.flaps+(S.perk.wings?2:0);else if(f.kind==='magnet')S.magT=S.magFor=K.magnet*(S.perk.magnet?1.7:1);else S.cometT=S.cometFor=K.comet*(S.perk.comet?1.5:1);fire('fruit',k,f.kind);}}
  for(let k=0;k<GM.length;k++){const f=GM[k],dx=f.x-S.x;if(S.gem[k]||dx>2||dx<-2)continue;const dy=f.y-S.y-.4;if(dx*dx+dy*dy<K.gemR*K.gemR){S.gem[k]=1;bump(.12);link();fire('gem',k);}}
  if(bg<BG.length&&S.x>=BG[bg].x&&S.bugK<0){S.bugK=bg++;S.bugT=0;bugAt(S,0,S.bug);fire('bug',S.bugK);}
  if(S.bugK>=0){S.bugT+=dt;bugAt(S,S.bugT,S.bug);const dx=S.bug.x-S.x,dy=S.bug.y-S.y-.4;if(dx*dx+dy*dy<1.3){S.bugs++;S.motes+=K.bugN;bump(.14);link();fire('bugged',S.bugK);S.bugK=-1;}else if(S.bugT>K.bugT)S.bugK=-1;}
  const mr=S.magT>0?K.magR:K.moteR;for(let k=S.m0;k<L.motes.length;k++){const m=L.motes[k];if(m.x<S.x-12){if(k===(S.m0))S.m0=k+1;continue;}if(m.x>S.x+6)break;if(S.got[k])continue;const dx=m.x-S.x,dy=m.y-S.y-.4;if(dx*dx+dy*dy<mr*mr){S.got[k]=1;S.motes++;S.glow=Math.min(1,S.glow+(L.dark?.085:.1));bump(.006);fire('mote',k);if(S.motes%K.breath===0){bump(.07);fire('breath',S.motes/K.breath);}}}
  for(let k=0;k<3;k++){const e=L.echoes[k];if(!e||S.echo[k])continue;const dx=e.x-S.x,dy=e.y-S.y-.4;if(dx*dx+dy*dy<K.echoR*K.echoR){S.echo[k]=true;S.glow=1;bump(.1);fire('echo',k);}}
  if(!S.chasing&&hunts.length){const h=huntAt(S.x);if(h){S.hunt=h;S.chasing=true;S.hush=S.x-(h.main?19:12);S.threat=h.main?.5:1;fire(h.main?'chase':'scare');}}
  // the Hush right behind for too long: it takes the flow and a few sparks. Clean moves keep it away
  if(S.chasing&&!easy&&S.threat>.93){S.grabT+=dt;if(S.grabT>1.5){S.grabT=-2.5;S.flow=0;S.chain=0;const n=Math.min(5,S.motes);S.motes-=n;S.threat=.35;fire('grab',n);}}else S.grabT=Math.min(S.grabT,0);
  while(ev<E.length&&S.x>=E[ev].x){const e=E[ev++];if(e.kind==='surge'||e.kind==='storm')S.threat=1;else if(e.kind==='eyes')S.threat=.95;else if(e.kind==='dive')rise=1.85;else if(e.kind==='swarm')S.glow=1;else if(e.kind==='stumble')S.threat=-1.6;fire('moment',e.kind,e);}
  if(S.chasing){S.threat+=((S.threat<0?.1:.12)-S.threat)*dt*.22;const gap=S.x-S.hush,want=5.2-S.threat*2.7;S.hush+=S.leap?2.5*dt:Math.max(-2,Math.max(0,S.vx)+(gap-want)*1.5)*dt;if(!S.leap&&S.hush>S.x-2.4)S.hush=S.x-2.4;
   if(S.x>=S.hunt.x1&&S.mode==='run'){const m=S.hunt.main;S.chasing=false;S.hunt=null;if(!m)fire('gone');else if(L.look){S.waitLook=true;fire('ask');}else fire('safe');}}
  if(S.x>=L.end&&S.mode==='run'){S.done=true;FT.far=Math.max(FT.far,S.x-FT.from);S.flow=1;fire('done');return;}
  S.flow=Math.max(0,S.flow-dt*.012);
  S.aim=S.mode==='swing'?-1:pick(2.2);
 };
 put(0);S.vx=K.run*.6;
 S.pick=pick;return S;
}
