// What is drawn over the run: three leaves for the colours, a thin vine for the way, and very few words.
import {COLOURS} from '../core/colours.js';
import {clamp,damp,smooth} from '../core/util.js';
import {FONT} from '../core/ui.js';
import {rtl} from '../core/i18n.js';
import {leafPath,SHAPE} from './marks.js';
const INK='#0e2229';
const shade=(h,f)=>{const n=parseInt(h.slice(1),16);const k=v=>Math.round(f<0?v*(1+f):v+(255-v)*f);return `rgb(${k(n>>16)},${k(n>>8&255)},${k(n&255)})`;};
export function createHud(ctx,chap,L){
 const {ui}=ctx,ids=chap.p,col=ids.map(id=>({id,hex:COLOURS[id],hi:shade(COLOURS[id],.35),lo:shade(COLOURS[id],-.38)}));
 const st={press:[0,0,0],on:[0,0,0],mote:0,shown:0,flow:0,coach:0,kind:'',flash:0,echo:0,title:0,wasDown:[false,false,false],breath:0,near:-1,row:0,call:0,gem:0,gemK:-1,sl:0,pops:{}};
 const P={x:0,y:0},fly=Array.from({length:12},()=>({k:-1,t:9,x:0,y:0}));let fi=0;
 // the same small shell as in the world
 const shell=(g,x,y,r,a)=>{g.beginPath();for(let i=0;i<=22;i++){const q=i/22,an=q*Math.PI*3.9+a,R=r*(.12+.88*Math.pow(q,1.25));g[i?'lineTo':'moveTo'](x+Math.cos(an)*R,y+Math.sin(an)*R);}};
 // the three leaves sit in a fan around the resting left thumb
 function layout(i){const s=Math.min(1.35,ui.u)*(ui.portrait?1:.96),r=33*s,b=ui.H-ui.safe.b,l=ui.safe.l;const Q=(ui.portrait?[[44,148],[62,62],[146,44]]:[[42,46],[118,46],[194,46]])[i];return{x:l+Q[0]*s,y:b-Q[1]*s,r};}
 // the second thumb: slide on the bark, dive in the air. It sits in the other corner, clear of the leaves
 const slideAt=()=>{const s=Math.min(1.35,ui.u)*(ui.portrait?1:.96);return{x:ui.W-ui.safe.r-50*s,y:ui.H-ui.safe.b-54*s,r:35*s};};
 // the five moon gems, and small pictures of the four powers
 const gemPath=(g,x,y,r)=>{g.beginPath();g.moveTo(x,y-r*1.15);g.lineTo(x+r*.8,y-r*.25);g.lineTo(x,y+r*1.15);g.lineTo(x-r*.8,y-r*.25);g.closePath();};
 const POWER={bubble:'#8fdcff',wings:'#ffffff',magnet:'#ffd04a',comet:'#ff9a3c'};
 function powerIcon(g,k,x,y,r){g.save();g.translate(x,y);g.fillStyle=g.strokeStyle=POWER[k];g.lineWidth=r*.22;g.lineCap='round';g.lineJoin='round';g.beginPath();
  if(k==='bubble'){g.arc(0,0,r*.72,0,7);g.stroke();g.beginPath();g.arc(-r*.1,-r*.1,r*.42,Math.PI*1.05,Math.PI*1.5);g.stroke();}
  else if(k==='wings'){for(const d of[-1,1]){g.beginPath();g.moveTo(d*r*.1,r*.45);g.quadraticCurveTo(d*r*.25,-r*.75,d*r*.98,-r*.62);g.quadraticCurveTo(d*r*.95,r*.2,d*r*.1,r*.45);g.fill();}}
  else if(k==='magnet'){g.lineWidth=r*.42;g.lineCap='butt';g.arc(0,-r*.05,r*.5,0,Math.PI);g.moveTo(-r*.5,0);g.lineTo(-r*.5,-r*.42);g.moveTo(r*.5,0);g.lineTo(r*.5,-r*.42);g.stroke();g.strokeStyle='#fff';g.beginPath();g.moveTo(-r*.5,-r*.42);g.lineTo(-r*.5,-r*.75);g.moveTo(r*.5,-r*.42);g.lineTo(r*.5,-r*.75);g.stroke();}
  else{g.arc(r*.3,r*.05,r*.44,-Math.PI/2,Math.PI/2);g.quadraticCurveTo(-r*.5,r*.42,-r,r*.1);g.quadraticCurveTo(-r*.55,r*.12,-r*.45,-r*.08);g.quadraticCurveTo(-r*.7,-r*.15,-r*.85,-r*.5);g.quadraticCurveTo(-r*.3,-r*.5,r*.3,-r*.39);g.fill();}
  g.restore();}
 // the ring closes on the leaf, a finger-sized dot shows where, and the word stands right beside it
 function leafCoach(g,u,a){const p=layout(st.leaf),q=(ui.time*1.15)%1,s=(ui.portrait?25:23)*u,word=ctx.t('w.'+st.kind);g.save();g.globalAlpha=a;g.lineWidth=5*u;g.strokeStyle='#fff';g.beginPath();g.arc(p.x,p.y,p.r*(1.9-.72*smooth(q)),0,7);g.stroke();g.lineWidth=3*u;g.strokeStyle=col[st.leaf].hex;g.beginPath();g.arc(p.x,p.y,p.r*(1.9-.72*smooth(q)),0,7);g.stroke();
  // upright the word stands over the fan of leaves; sideways it lies to the right of it, under the bough, so that it never covers Ziki. The wanted leaf is drawn in it
  ui.font(s,700);const ic=s*1.25,w=Math.min(ui.W-28,g.measureText(word).width+ic+40*u),h=s*1.6,R=rtl(),side=!ui.portrait,top=layout(0),last=layout(2),tx=side?last.x+last.r*1.75:Math.max(14,Math.min(ui.W-w-14,p.x-p.r)),ty=side?last.y+last.r*.55-h/2:top.y-top.r*1.75-h;ui.path(tx,ty,w,h,h/2);g.fillStyle='rgba(8,24,30,.86)';g.fill();
  if(side){g.beginPath();g.moveTo(tx+h*.22,ty+h*.28);g.lineTo(tx+h*.22,ty+h*.72);g.lineTo(tx-11*u,ty+h*.5);g.fill();}else{const cx=Math.max(tx+h*.6,Math.min(tx+w-h*.6,p.x));if(st.leaf===0){g.beginPath();g.moveTo(cx-9*u,ty+h-1);g.lineTo(cx+9*u,ty+h-1);g.lineTo(cx,ty+h+11*u);g.fill();}}
  g.save();g.translate(R?tx+w-h*.62:tx+h*.62,ty+h/2);leafPath(g,SHAPE[col[st.leaf].id],s*.5);g.lineJoin='round';g.lineWidth=3.4*u;g.strokeStyle='#fff';g.stroke();g.fillStyle=col[st.leaf].hex;g.fill();g.restore();
  ui.text(word,tx+w/2+(R?-1:1)*ic*.42,ty+h/2+1,{size:s,weight:700,align:'center',color:'#ffe27a',max:w-ic-22*u});g.restore();}
 const H={st,shell,
  // a finger that means a leaf and just missed it: only this close, everywhere else a touch is a jump
  nearLeaf:(x,y)=>[0,1,2].some(i=>{const p=layout(i);return Math.hypot(x-p.x,y-p.y)<p.r*1.45;}),
  // returns the leaf pressed this frame, or -1
  leaves(dt,skin,want){let hit=-1;const g=ui.g;for(let i=0;i<3;i++){const p=layout(i),id='wild.leaf'+i;ui.zone(id,p.x-p.r*1.12,p.y-p.r*1.12,p.r*2.24,p.r*2.24,ctx.t('w.leaf',{c:ctx.t('w.col.'+ids[i])}),{hold:true,r:p.r});
    const d=ui.isDown(id);if(d&&!st.wasDown[i])hit=i;st.wasDown[i]=d;st.press[i]=damp(st.press[i],d?1:0,22,dt);st.on[i]=damp(st.on[i],skin===i?1:0,14,dt);
    const c=col[i],s=p.r*(1-.1*st.press[i]+.1*st.on[i]);g.save();g.translate(p.x,p.y);
    if(want===i){const q=(ui.time*1.25)%1;g.globalAlpha=(1-q)*.95;g.lineWidth=5;g.strokeStyle='#fff';g.beginPath();g.arc(0,0,p.r*(1+q*.75),0,7);g.stroke();g.globalAlpha=1;}
    g.fillStyle='rgba(8,24,30,.42)';g.beginPath();g.arc(0,2,p.r*1.13,0,7);g.fill();
    if(st.on[i]>.02){g.globalAlpha=st.on[i];g.lineWidth=4;g.strokeStyle='#fff';g.beginPath();g.arc(0,2,p.r*1.13,0,7);g.stroke();g.globalAlpha=1;}
    g.rotate([-.3,-.05,.3][i]);const gr=g.createLinearGradient(-s,-s,s*.7,s);gr.addColorStop(0,c.hi);gr.addColorStop(.5,c.hex);gr.addColorStop(1,c.lo);const sh=SHAPE[c.id];leafPath(g,sh,s*.72);g.lineJoin='round';g.lineWidth=5;g.strokeStyle='rgba(255,255,255,.92)';g.stroke();g.fillStyle=gr;g.fill();
    g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=1.8;g.beginPath();g.moveTo(0,s*.6);g.quadraticCurveTo(s*.05,0,0,-s*.42);g.moveTo(0,s*.12);g.lineTo(s*.26,-s*.14);g.moveTo(0,s*.12);g.lineTo(-s*.26,-s*.14);g.stroke();g.restore();
    if(!ctx.touch&&i===((skin??-1)+1)%3)ui.text('X',p.x+p.r*.98,p.y-p.r*.86,{size:14*ui.u,weight:700,align:'center',color:'#fff',shadow:'rgba(0,0,0,.6)'});}
   return hit;},
  // returns true on the frame the thumb goes down; H.slideHeld says whether it still rests there
  slideButton(dt,ziki){const p=slideAt(),g=ui.g,id='wild.slide';ui.zone(id,p.x-p.r*1.15,p.y-p.r*1.15,p.r*2.3,p.r*2.3,ctx.t('w.slidebtn'),{hold:true,r:p.r});const d=ui.isDown(id),hit=d&&!st.slWas;st.slWas=H.slideHeld=d;st.sl=damp(st.sl,d||ziki?1:0,18,dt);
   const r=p.r*(1-.08*st.sl);g.save();g.translate(p.x,p.y);g.fillStyle='rgba(8,24,30,.5)';g.beginPath();g.arc(0,2,p.r*1.1,0,7);g.fill();g.lineWidth=3;g.strokeStyle=`rgba(255,255,255,${.55+.45*st.sl})`;g.stroke();g.lineWidth=r*.17;g.lineCap=g.lineJoin='round';g.strokeStyle=st.sl>.4?'#ffe27a':'#fff';g.beginPath();g.moveTo(-r*.42,-r*.5);g.quadraticCurveTo(-r*.3,r*.22,r*.42,r*.22);g.moveTo(r*.14,-r*.08);g.lineTo(r*.46,r*.22);g.lineTo(r*.14,r*.52);g.stroke();g.restore();if(!ctx.touch)ui.text('↓',p.x+p.r*.95,p.y-p.r*.85,{size:15*ui.u,weight:700,align:'center',color:'#fff',shadow:'rgba(0,0,0,.6)'});return hit;},
  gemPath,powerIcon,gemFound(k,x,y){st.gem=1;st.gemK=k;const f=fly[fi++%fly.length];f.k=10+k;f.t=0;f.x=x;f.y=y;},
  // what was caught flies from the world to its place on the screen
  spark(x,y){st.mote=1;const f=fly[fi++%fly.length];f.k=0;f.t=0;f.x=x;f.y=y;},echoFound(k,x,y){st.echo=1;const f=fly[fi++%fly.length];f.k=1+k;f.t=0;f.x=x;f.y=y;},breath(){st.breath=1;},echoNear(k){st.near=k;},
  tip(s,x,y){const g=ui.g,u=ui.u,z=19*u;ui.font(z,700);const w=g.measureText(s).width+26*u,h=z*1.7,X=Math.max(w/2+10,Math.min(ui.W-w/2-10,x)),Y=Math.max(h,Math.min(ui.H-h,y));ui.path(X-w/2,Y-h/2,w,h,h/2);g.fillStyle='rgba(8,24,30,.82)';g.fill();const c=Math.max(X-w/2+h*.6,Math.min(X+w/2-h*.6,x));g.beginPath();g.moveTo(c-8*u,Y-h/2+1);g.lineTo(c+8*u,Y-h/2+1);g.lineTo(c,Y-h/2-9*u);g.fill();ui.text(s,X,Y+1,{size:z,weight:700,align:'center',color:'#ece2ff'});},
  // known: the shells heard on earlier visits. They are filled in faintly and do not call again
  top(dt,S,known=null){const g=ui.g,u=Math.min(1.25,ui.u),y=ui.safe.t+26*u,l=ui.safe.l+18*u;st.mote=damp(st.mote,0,7,dt);st.echo=damp(st.echo,0,1.2,dt);st.call-=dt;st.shown+=(S.motes-st.shown)*Math.min(1,dt*14);st.flow=damp(st.flow,S.flow,4,dt);
   // sparks and echoes on the left
   const r=8.5*u*(1+st.mote*.4);g.save();g.translate(l+6*u,y);g.rotate(Math.PI/4);const gr=g.createLinearGradient(-r,-r,r,r);gr.addColorStop(0,'#fff6cf');gr.addColorStop(1,'#ffb62e');g.fillStyle=gr;g.fillRect(-r*.72,-r*.72,r*1.44,r*1.44);g.restore();
   g.direction='ltr';const num=String(Math.round(st.shown));ui.font(21*u,700);g.textAlign='left';g.textBaseline='middle';g.fillStyle='rgba(6,22,28,.55)';g.fillText(num,l+21*u,y+2.5);g.fillStyle='#fff';g.fillText(num,l+21*u,y);
   // ten sparks make one breath of colour: the ring round the spark fills, and then the world brightens
   {const cx=l+6*u,R=13.5*u;st.breath=damp(st.breath,0,2.4,dt);st.row=damp(st.row,(S.motes%10)/10,12,dt);g.lineCap='round';g.lineWidth=2.6*u;g.strokeStyle='rgba(255,255,255,.2)';g.beginPath();g.arc(cx,y,R,0,7);g.stroke();const k=st.breath>.25?1:st.row;if(k>.02){g.strokeStyle='#ffe27a';g.beginPath();g.arc(cx,y,R,-Math.PI/2,-Math.PI/2+k*Math.PI*2);g.stroke();}
    if(st.breath>.03){g.globalAlpha=st.breath;g.lineWidth=3*u;g.beginPath();g.arc(cx,y,R*(1+(1-st.breath)*2.2),0,7);g.stroke();g.globalAlpha=1;}}
   // three shells: empty until their echo is heard. The one that is close by glows and calls.
   for(let i=0;i<(H.race?0:3);i++){const on=S.echo[i],old=!on&&!!known?.includes(i),cx=l+(7+i*25)*u,cy=y+34*u,near=(st.near===i||st.call>0)&&!on&&!old,rr=8.6*u*(1+(on?st.echo*.4:near?.16+.1*Math.sin(ui.time*7):0));if(near){const q=(ui.time*1.1)%1;g.globalAlpha=1-q;g.lineWidth=2*u;g.strokeStyle='#c9ecff';g.beginPath();g.arc(cx,cy,rr*(1+q*1.1),0,7);g.stroke();g.globalAlpha=1;}
    if(old){g.fillStyle='rgba(255,196,226,.26)';g.beginPath();g.arc(cx,cy,rr*1.12,0,7);g.fill();}
    g.lineJoin='round';g.lineWidth=(on?3.6:2.2)*u;g.strokeStyle='rgba(8,24,30,.45)';shell(g,cx,cy+1.4*u,rr,.4);g.stroke();g.strokeStyle=on?'#ffd3ea':near?'#e9f8ff':old?'rgba(255,204,230,.78)':'rgba(255,255,255,.5)';shell(g,cx,cy,rr,.4);g.stroke();if(on){g.lineWidth=1.4*u;g.strokeStyle='#fff';shell(g,cx,cy-.6*u,rr*.94,.4);g.stroke();}}
   // five moon gems, and the powers that are at work: a ring round each shows what is left
   st.gem=damp(st.gem,0,2,dt);for(let i=0;i<(H.race?0:S.gem.length);i++){const on=S.gem[i],old=!on&&S.gemsKnown?.includes(i),x=l+(4+i*15.5)*u,yy=y+64*u,rr=6.6*u*(1+(st.gemK===i?st.gem*.7:0));gemPath(g,x,yy,rr);g.fillStyle=on?'#d9c4ff':old?'rgba(205,184,255,.38)':'rgba(8,24,30,.4)';g.fill();g.lineWidth=1.5*u;g.lineJoin='round';g.strokeStyle=on?'#fff':'rgba(255,255,255,.5)';g.stroke();}
   {const q=[];if(S.bubble)q.push(['bubble',1]);if(S.wings)q.push(['wings',S.wings/5,S.wings]);if(S.magT>0)q.push(['magnet',S.magT/S.magFor]);if(S.cometT>0)q.push(['comet',S.cometT/S.cometFor]);q.forEach(([k,f,n],i)=>{const x=l+(9+i*36)*u,yy=y+94*u,r=14*u;g.fillStyle='rgba(8,24,30,.62)';g.beginPath();g.arc(x,yy,r*1.12,0,7);g.fill();powerIcon(g,k,x,yy,r*.8);g.lineWidth=2.6*u;g.lineCap='round';g.strokeStyle=POWER[k];if(n){for(let j=0;j<n;j++){g.fillStyle='#fff';g.beginPath();g.arc(x+(j-(n-1)/2)*6*u,yy+r*1.38,2.1*u,0,7);g.fill();}}else{g.beginPath();g.arc(x,yy,r*1.12,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp(f));g.stroke();}});}
   for(const f of fly)if(f.t<1&&f.k>=10){f.t+=dt*1.15;const q=smooth(f.t),tx=l+(4+(f.k-10)*15.5)*u,ty=y+64*u;gemPath(g,f.x+(tx-f.x)*q,f.y+(ty-f.y)*q-Math.sin(q*Math.PI)*60*u,(14-7*q)*u);g.fillStyle='#e6d6ff';g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke();}
   for(const f of fly)if(f.t<1&&f.k<10){f.t+=dt*(f.k?1.15:2.6);const q=smooth(f.t),tx=f.k?l+(7+(f.k-1)*25)*u:l+6*u,ty=f.k?y+34*u:y,bx=f.x+(tx-f.x)*q,by=f.y+(ty-f.y)*q-Math.sin(q*Math.PI)*46*u*(f.k?1.4:.6);g.globalAlpha=f.k?1:.9*(1-q*.5);if(f.k){g.lineWidth=3*u;g.strokeStyle='#ffd3ea';shell(g,bx,by,(15-6*q)*u,ui.time*5);g.stroke();}else{g.fillStyle='#ffe27a';g.beginPath();g.arc(bx,by,(4.2-1.6*q)*u,0,7);g.fill();}g.globalAlpha=1;}
   // the vine: how far along, with the last part of the way in grey
   const w=Math.min(ui.W*.4,300*u),x=ui.W/2-w/2+(ui.portrait?6*u:0),a0=L.x0||0,k=clamp((S.x-a0)/(L.end-a0)),ck=clamp((L.chase-a0)/(L.end-a0));g.lineCap='round';g.lineWidth=5*u;g.strokeStyle='rgba(8,24,30,.4)';g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.stroke();
   g.strokeStyle='rgba(205,212,220,.75)';g.lineWidth=3*u;g.beginPath();g.moveTo(x+w*ck,y);g.lineTo(x+w,y);g.stroke();g.strokeStyle=st.flow>.7?'#ffe27a':'#8fe6a4';g.lineWidth=5*u;g.beginPath();g.moveTo(x,y);g.lineTo(x+w*k,y);g.stroke();
   g.fillStyle='#fff';g.beginPath();g.arc(x+w*k,y,6.5*u,0,7);g.fill();
   if(S.chain>=3){const a=clamp((S.chain-2)/3);g.globalAlpha=a;ui.text('×'+S.chain,ui.W/2+(ui.portrait?6*u:0),y+(H.race?82:25)*u,{size:(19+Math.min(9,S.chain*.4))*u,weight:700,align:'center',color:'#fff3c4',shadow:'rgba(0,0,0,.45)'});g.globalAlpha=1;}},
  callShells(s){st.call=s;},
  pauseButton(){const u=Math.min(1.25,ui.u),r=21*u,x=ui.W-ui.safe.r-r-12*u,y=ui.safe.t+27*u,g=ui.g,d=ui.isDown('wild.pause');g.fillStyle=d?'rgba(8,24,30,.75)':'rgba(8,24,30,.45)';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='#fff';const b=r*.2;g.fillRect(x-b*1.7,y-b*2,b*1.15,b*4);g.fillRect(x+b*.55,y-b*2,b*1.15,b*4);return ui.zone('wild.pause',x-r-3,y-r-3,r*2+6,r*2+6,ctx.t('w.menu'),{r});},
  // the one coach: a ring where the thumb rests. For colours it sits on the leaf that is wanted, bottom left.
  coach(dt,kind,key,leaf=-1,pair=false){st.coach=damp(st.coach,kind?1:0,14,dt);if(kind)st.kind=kind;if(st.coach<.02||!st.kind)return;const g=ui.g,u=ui.u,a=st.coach;if(st.kind==='match'||st.kind==='wearit'){if(leaf>=0)st.leaf=leaf;if(st.leaf>=0)leafCoach(g,u,a);return;}const onBtn=st.kind==='slideit'||st.kind==='diveit';let x=ui.W*(ui.portrait?.45:.8),y=ui.H-ui.safe.b-(ui.portrait?112:104)*u,hold=st.kind!=='letgo';if(onBtn){const p=slideAt();x=p.x;y=p.y;}
   g.save();g.globalAlpha=a;const q=(ui.time*1.1)%1,R0=37*u;g.lineWidth=4*u;g.strokeStyle='#fff';
   // on the button itself only the ring closes: the arrow under it stays in sight
   if(onBtn){const r=slideAt().r;g.strokeStyle='#ffe27a';g.lineWidth=5*u;g.beginPath();g.arc(x,y+2,r*(1.62-.44*smooth(q)),0,7);g.stroke();}
   else if(hold){g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.arc(x,y,R0*(1.25-.25*smooth(q)),0,7);g.fill();g.beginPath();g.arc(x,y,R0*(1.25-.25*smooth(q)),0,7);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(x,y,R0*.42,0,7);g.fill();}
   else{const lift=smooth(q*1.5)*26*u;g.globalAlpha=a*(1-q);g.beginPath();g.arc(x,y,R0*(.45+q*1.1),0,7);g.stroke();g.globalAlpha=a*(1-q*.6);g.fillStyle='#fff';g.beginPath();g.arc(x+lift*.35,y-lift,R0*(.42-.1*q),0,7);g.fill();g.globalAlpha=a;g.lineWidth=5*u;g.strokeStyle='#ffe27a';g.beginPath();g.moveTo(x-R0*1.05,y+R0*.1);g.quadraticCurveTo(x-R0*.2,y+R0*1.5,x+R0*1.25,y+R0*.1);g.stroke();g.beginPath();g.moveTo(x+R0*.8,y+R0*.12);g.lineTo(x+R0*1.28,y+R0*.06);g.lineTo(x+R0*1.3,y+R0*.58);g.stroke();}
   // the first swings show both halves of the move at once: hold, then let go. The half that is due now is the bright one
   const A1=ctx.t('w.hold'),B1=ctx.t('w.letgo'),two=pair&&(st.kind==='hold'||st.kind==='letgo');if(two){const R=rtl(),s=25*u,on=st.kind==='letgo'?1:0;ui.font(s,700);const wa=g.measureText(A1).width,wb=g.measureText(B1).width,ga=34*u,w=wa+wb+ga+36*u,h=s*1.7,ty=y-R0-30*u,tx=Math.min(x,ui.W-w/2-12);ui.path(tx-w/2,ty-h/2,w,h,h/2);g.fillStyle='rgba(8,24,30,.82)';g.fill();const l=tx-w/2+18*u,xa=R?l+wb+ga+wa/2:l+wa/2,xb=R?l+wb/2:l+wa+ga+wb/2,m=R?l+wb+ga/2:l+wa+ga/2,d=R?-1:1;
    const bg=on?[xb,wb]:[xa,wa];ui.path(bg[0]-bg[1]/2-9*u,ty-h*.38,bg[1]+18*u,h*.76,h*.38);g.fillStyle=on?'rgba(255,255,255,.2)':'rgba(255,226,122,.2)';g.fill();ui.text(A1,xa,ty+1,{size:s,weight:700,align:'center',color:on?'rgba(255,255,255,.5)':'#ffe27a'});ui.text(B1,xb,ty+1,{size:s,weight:700,align:'center',color:on?'#fff':'rgba(255,255,255,.62)'});g.lineWidth=3*u;g.strokeStyle='rgba(255,255,255,.7)';g.beginPath();g.moveTo(m-3*u*d,ty-6*u);g.lineTo(m+4*u*d,ty);g.lineTo(m-3*u*d,ty+6*u);g.stroke();}
   else{const word=ctx.t('w.'+st.kind),s=30*u;ui.font(s,700);const w=g.measureText(word).width+34*u,ty=y-R0-30*u,tx=Math.min(x,ui.W-w/2-14);ui.path(tx-w/2,ty-s*.78,w,s*1.56,s*.78);g.fillStyle='rgba(8,24,30,.78)';g.fill();ui.text(word,tx,ty+1,{size:s,weight:700,align:'center',color:hold?'#ffe27a':'#fff'});}
   if(!ctx.touch&&key&&st.kind!=='slideit'&&st.kind!=='diveit')ui.text(ctx.t('w.space'),x,y+R0+16*u,{size:15*u,weight:600,align:'center',shadow:'rgba(0,0,0,.6)'});g.restore();},
  note(s,a,{y=.2}={}){if(a<=.01)return;const g=ui.g,u=ui.u;g.save();g.globalAlpha=a;ui.text(s,ui.W/2,ui.H*y,{size:23*u,weight:600,align:'center',max:ui.W*.86,shadow:'rgba(4,16,22,.7)'});g.restore();},
  title(a,feat=''){if(a<=.01)return;const g=ui.g,u=ui.u,y=ui.H*(ui.portrait?.35:.42);g.save();g.globalAlpha=a;ui.text(ctx.t('w.chapter',{n:chap.id+1}),ui.W/2,y-32*u,{size:17*u,weight:500,align:'center',color:'#ffe9b8',shadow:'rgba(4,16,22,.6)'});ui.text(ctx.t('w.c'+chap.id),ui.W/2,y+4*u,{size:42*u,weight:700,align:'center',max:ui.W*.88,shadow:'rgba(4,16,22,.6)'});
   if(feat){const s=16*u;ui.font(s,600);const w=Math.min(ui.W-30,g.measureText(feat).width+54*u),h=30*u,x=ui.W/2-w/2,yy=y+50*u,R=rtl();ui.path(x,yy-h/2,w,h,h/2);g.fillStyle='rgba(8,24,30,.66)';g.fill();H.medal(g,R?x+w-19*u:x+19*u,yy,9.5*u,0);ui.text(feat,ui.W/2+(R?-9:9)*u,yy+1,{size:s,weight:600,align:'center',color:'#ffe9b8',max:w-50*u});}g.restore();},
  // the stamp of a feat. 0: still open, 1: the first one won, 2: both
  medal(g,x,y,r,k){g.save();g.translate(x,y);g.beginPath();for(let i=0;i<=48;i++){const a=i/48*Math.PI*2,q=r*(1+.07*Math.cos(a*12));g[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q);}g.closePath();g.lineJoin=g.lineCap='round';if(!k){g.fillStyle='rgba(8,24,30,.45)';g.fill();g.lineWidth=r*.16;g.strokeStyle='#ffe27a';g.stroke();}else{const c=g.createLinearGradient(-r,-r,r,r);c.addColorStop(0,k>1?'#fff':'#fff0b0');c.addColorStop(1,k>1?'#b79bff':'#ffae2e');g.fillStyle=c;g.fill();g.lineWidth=r*.12;g.strokeStyle=k>1?'#7a5fd0':'#b8700c';g.beginPath();g.arc(0,0,r*.78,0,7);g.stroke();}
   g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=r*(i%2?.25:.55);g[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q);}g.closePath();g.fillStyle=k?k>1?'#5a3fb0':'#8a4a00':'#ffe27a';g.fill();g.restore();},
  // a line of the story. Upright it stands over the crowns; sideways it lies under the bough, between the leaves and the resting thumb, so that it never covers a blossom
  line(l,a){if(!l||a<=.01)return;const g=ui.g,u=Math.min(1.2,ui.u),s=17.5*u,echo=l.kind==='echo',side=!ui.portrait,l0=ui.safe.l+236*Math.min(1.35,ui.u),r0=ui.W*.8-58*ui.u,w=side?Math.min(r0-l0,520*u):Math.min(ui.W-36,350*u),mid=side?(l0+r0)/2:ui.W/2,lines=ui.wrap(ctx.t(l.key),w-40*u,s,500),h=lines.length*s*1.36+22*u,x=mid-w/2,y=side?ui.H-ui.safe.b-h-9*u:ui.safe.t+116*u;
   g.save();g.globalAlpha=a;ui.path(x,y+(1-a)*(side?8:-8),w,h,18*u);g.fillStyle=echo?'rgba(18,44,66,.8)':'rgba(8,24,30,.68)';g.fill();if(echo){g.lineWidth=1.6;g.strokeStyle='rgba(190,232,255,.7)';g.stroke();}
   lines.forEach((t,i)=>ui.text(t,mid,y+11*u+s*1.36*(i+.5),{size:s,weight:500,fam:FONT.text,align:'center',color:echo?'#e4f5ff':'#fff'}));g.restore();}
 };
 return H;
}
