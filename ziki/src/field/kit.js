// The shared look of the front door, the missions and the grown-ups' corner: glass over the living world, paper for the notebook.
import {rtl,getLang,t} from '../core/i18n.js';
import {FOUND} from '../core/colours.js';
import {FONT} from '../core/ui.js';
import {clamp,ease,rng} from '../core/util.js';
import {draw} from './pictures.js';
import {al,lt,dk,mix} from './art/pen.js';
export {draw,al,lt,dk,mix};
export const CREAM='#fff3d8',DEEP='#0a2a33',AMBER='#ffc64a',INK='#33261d',INK2='#7a6248',CORAL='#ff7a5c';
// a find's own colour, made readable: on the dark glass, and as ink on paper
const DARK={brown:'#d9a273',black:'#b9c2d6',white:'#fff8e6'},PAPER={white:'#7d725c',yellow:'#8f6a00',black:'#2d313d',brown:'#7a4522'};
export const found=c=>FOUND[c]||FOUND.green,onDark=c=>DARK[c]||lt(found(c),.35),onPaper=c=>PAPER[c]||dk(found(c),.38);
const fits=new Map(),papers=new Map();
// letters that arrive late have other widths: measure again
if(typeof document!=='undefined')try{document.fonts?.addEventListener?.('loadingdone',()=>fits.clear());}catch{}
export function createKit(ctx){const ui=ctx.ui;
 const K={
  // soft panel of deep teal glass
  glass(x,y,w,h,{r=24,a=.7,tint='#0a2f39',shadow=true}={}){const g=ui.g;if(shadow){g.save();for(let i=3;i>0;i--){ui.path(x-i,y+i*2,w+i*2,h+i*1.5,r+i);g.fillStyle='rgba(3,16,22,.07)';g.fill();}g.restore();}
   ui.path(x,y,w,h,r);const l=g.createLinearGradient(0,y,0,y+h);l.addColorStop(0,al(mix(tint,'#3f8f8c',.34),a));l.addColorStop(.3,al(tint,a));l.addColorStop(1,al(mix(tint,'#04141b',.45),Math.min(1,a+.1)));g.fillStyle=l;g.fill();
   g.save();ui.path(x+.8,y+.8,w-1.6,h-1.6,r-.8);const s=g.createLinearGradient(x,y,x+w*.4,y+h);s.addColorStop(0,'rgba(255,243,216,.5)');s.addColorStop(.35,'rgba(255,243,216,.14)');s.addColorStop(1,'rgba(255,243,216,.08)');g.strokeStyle=s;g.lineWidth=1.4;g.stroke();g.restore();},
  // a round button. tone: 'glass' | 'amber' | 'paper'. returns true when pressed
  round(id,cx,cy,r,icon,{label='',tone='glass',on=false,text='',alpha=1,caption='',esc=false,off=false,desc='',big=false}={}){const g=ui.g,dn=ui.isDown(id),hot=ui.isHot(id)&&!ctx.touch;g.save();g.globalAlpha*=alpha*(big&&off?.4:1);g.translate(cx,cy);const s=dn?.92:hot?1.05:1;g.scale(s,s);
   g.beginPath();g.arc(0,r*.09,r*1.04,0,7);g.fillStyle='rgba(3,16,22,.26)';g.fill();g.beginPath();g.arc(0,0,r,0,7);const l=g.createLinearGradient(-r*.4,-r,r*.3,r),am=tone==='amber'||on,pa=tone==='paper';
   for(const[p,c]of am?[[0,'#ffe39a'],[.5,AMBER],[1,'#ee9a2e']]:pa?[[0,'#fffaf0'],[1,'#e6d3a8']]:[[0,'rgba(74,142,140,.86)'],[.45,'rgba(14,58,68,.86)'],[1,'rgba(5,30,38,.92)']])l.addColorStop(p,c);g.fillStyle=l;g.fill();
   g.lineWidth=Math.max(1.2,r*.045);g.strokeStyle=am?'rgba(255,250,225,.85)':pa?'rgba(120,90,60,.35)':'rgba(255,243,216,.4)';g.stroke();
   if(icon)draw(g,'i.'+icon,0,0,r*1.14,{color:am?DEEP:pa?INK:CREAM});if(text)ui.text(text,0,r*.05,{size:r*(big?1.35:.8),weight:700,align:'center',color:am?DEEP:pa?INK:CREAM,max:r*1.6});g.restore();
   if(caption){g.save();g.globalAlpha*=alpha;K.shadowText(caption,cx,cy+r+13*Math.max(1,ui.u*.9),{size:13*Math.max(1,ui.u*.95),weight:500,fam:FONT.text,align:'center',max:r*5});g.restore();}
   return ui.zone(id,cx-r,cy-r,r*2,r*2,label||caption||text||id,{r,esc,off,desc})&&!off;},
  // the main button: a warm smooth pebble. tone 'glass' is the quiet one
  pill(id,x,y,w,h,label,{tone='amber',icon=null,size=0,sub='',alpha=1,off=false,esc=false,desc='',name=''}={}){const g=ui.g,dn=ui.isDown(id),hot=ui.isHot(id)&&!ctx.touch,r=h/2;g.save();g.globalAlpha*=alpha*(off?.4:1);g.translate(x+w/2,y+h/2);const s=dn?.965:hot?1.02:1;g.scale(s,s);g.translate(-w/2,-h/2);
   const am=tone==='amber',cr=tone==='coral',pa=tone==='paper';if(am||cr||pa){ui.path(0,h*.09,w,h,r);g.fillStyle='rgba(3,16,22,.32)';g.fill();ui.path(0,dn?h*.03:h*.06,w,h,r);g.fillStyle=am?'#b9691c':cr?'#6f1f15':'#b59a6a';g.fill();}
   ui.path(0,0,w,h,r);const l=g.createLinearGradient(0,0,0,h);for(const[p,c]of am?[[0,'#ffe8a6'],[.35,'#ffcf5c'],[1,'#f5a637']]:cr?[[0,'#c4442f'],[.4,'#c03e2b'],[1,'#a52f20']]:pa?[[0,'#fffaf0'],[1,'#ead9b2']]:[[0,'rgba(58,122,122,.72)'],[.4,'rgba(12,54,64,.78)'],[1,'rgba(5,30,38,.86)']])l.addColorStop(p,c);g.fillStyle=l;g.fill();
   if(am||cr){g.save();ui.path(w*.02+3,3,w*.96-6,h*.4,r*.8);g.fillStyle=`rgba(255,255,255,${cr?.05:.2})`;g.fill();g.restore();}ui.path(.7,.7,w-1.4,h-1.4,r);g.lineWidth=1.4;g.strokeStyle=am||cr?'rgba(255,250,225,.7)':pa?'rgba(120,90,60,.3)':'rgba(255,243,216,.34)';g.stroke();
   const col=am?DEEP:pa?INK:'#fff',pad=h*.34;let ic=icon?h*.5:0,room=w-pad*2-(ic?ic+h*.16:0);let z=size||Math.min(h*.4,26*Math.max(1,ui.u));ui.font(z,700);let tw=g.measureText(label).width;if(ic&&z*room/tw<12){ic=0;room=w-pad*2;}if(tw>room)z*=room/tw;const use=Math.min(tw,room),tot=use+(ic?ic+h*.16:0),R=rtl(),x0=(w-tot)/2;
   if(ic)draw(g,'i.'+icon,R?w-x0-ic/2:x0+ic/2,h/2,ic,{color:col});ui.text(label,R?x0+use/2:w-x0-use/2,h*(sub?.37:.515),{size:z,weight:700,align:'center',color:col});if(sub)ui.text(sub,R?x0+use/2:w-x0-use/2,h*.71,{size:Math.max(12,z*.62),weight:500,fam:FONT.text,align:'center',color:col,max:w-pad*2});g.restore();
   return ui.zone(id,x,y,w,h,name||label,{r,off,esc,desc})&&!off;},
  // words that read over the living world
  shadowText(s,x,y,o={}){const g=ui.g,z=o.size||20;g.save();g.shadowColor='rgba(3,20,26,.85)';g.shadowBlur=z*.42*(g.getTransform().a||1);g.shadowOffsetY=z*.05;ui.text(s,x,y,{color:CREAM,...o});g.restore();},
  // a paragraph that always fits w x h: it gets smaller before anything is cut. returns height used (dry: only measures)
  block(s,x,y,w,h,o={}){const{size=18,min=12,lh=1.32,fam=FONT.text,weight=500,align='start',valign='top',color=CREAM,glow=false,even=false}=o,key=`${even?1:''}${s}|${w|0}|${h|0}|${size}|${fam}|${weight}`;let f=fits.get(key);
   if(!f){let z=Math.max(size,min),L;for(;;z=Math.max(min,z-.5)){L=ui.wrap(s,w,z,weight,fam);ui.font(z,weight,fam);const wide=Math.max(...L.map(l=>ui.g.measureText(l).width));if((L.length*z*lh<=h&&wide<=w+1)||z<=min)break;}
    // even: no word is left alone on the last line
    if(even)for(let b=w-4;b>w*.45;b-=4){const q=ui.wrap(s,b,z,weight,fam);if(q.length>L.length)break;L=q;}f={z,L};if(fits.size>500)fits.clear();fits.set(key,f);}
   const H=f.L.length*f.z*lh;if(o.dry)return H;const y0=valign==='middle'?y+(h-H)/2:valign==='bottom'?y+h-H:y,R=rtl(),px=align==='center'?x+w/2:(align==='start')!==R?x:x+w;f.L.forEach((l,i)=>(glow?K.shadowText:ui.text)(l,px,y0+f.z*lh*(i+.5),{size:f.z,weight,fam,color,align}));return H;},
  measure(s,size,weight=600,fam=FONT.title){ui.font(size,weight,fam);return ui.g.measureText(s).width;},
  scrim(y0,y1,a0,a1,c='#04181f'){const g=ui.g,l=g.createLinearGradient(0,y0,0,y1);for(let i=0;i<=6;i++){const k=i/6,e=k*k*(3-2*k);l.addColorStop(k,al(c,a0+(a1-a0)*e));}g.fillStyle=l;g.fillRect(0,Math.min(y0,y1),ui.W,Math.abs(y1-y0));},
  // a sheet from the field notebook
  paper(x,y,w,h,{r=10,lines=false,holes=null,seed='p',edge=true}={}){const g=ui.g,d=Math.min(2,g.getTransform().a||1),W=Math.round(w*d),H=Math.round(h*d);if(W<4||H<4)return;const key=`${W}|${H}|${lines}|${seed}|${holes}`;let c=papers.get(key);
   if(!c){if(papers.size>10){const k=papers.keys().next().value;papers.get(k).width=1;papers.delete(k);}c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d'),R=rng(seed);q.scale(W/w,H/h);const l=q.createLinearGradient(0,0,w,h);l.addColorStop(0,'#fbf1d8');l.addColorStop(.6,'#f3e4c0');l.addColorStop(1,'#e6d0a0');q.fillStyle=l;q.fillRect(0,0,w,h);
    for(let i=0;i<w*h/520;i++){q.fillStyle=R()<.5?'rgba(150,112,66,.05)':'rgba(255,255,255,.09)';q.beginPath();q.ellipse(R()*w,R()*h,1+R()*9,.6+R()*2.4,R()*3,0,7);q.fill();}
    for(let i=0;i<4;i++){const X=R()*w,Y=R()*h,z=16+R()*50,s=q.createRadialGradient(X,Y,z*.3,X,Y,z);s.addColorStop(0,'rgba(176,130,70,.03)');s.addColorStop(.86,'rgba(176,130,70,.075)');s.addColorStop(1,'rgba(176,130,70,0)');q.fillStyle=s;q.fillRect(X-z,Y-z,z*2,z*2);}
    if(lines){q.strokeStyle='rgba(74,130,140,.2)';q.lineWidth=.8;for(let Y=lines;Y<h-6;Y+=lines){q.beginPath();q.moveTo(8,Y);q.lineTo(w-8,Y);q.stroke();}}
    q.strokeStyle='rgba(120,84,44,.2)';q.lineWidth=5;q.strokeRect(0,0,w,h);q.lineWidth=1.4;q.strokeRect(0,0,w,h);papers.set(key,c);}
   if(edge){for(let i=3;i>0;i--){ui.path(x-i,y+i*2,w+i*2,h+i*2,r+i);g.fillStyle='rgba(3,16,22,.1)';g.fill();}}
   g.save();ui.path(x,y,w,h,r);g.clip();g.drawImage(c,x,y,w,h);g.restore();},
  get density(){return Math.max(1,Math.min(3,ui.g.canvas.width/ui.W||1));},
  picture(name,x,y,w,h,{r=0,alpha=1,dim=0,fy=0}={}){draw(ui.g,name,x+w/2,y+h/2,Math.min(w,h),{w,h,r,alpha,fy,d:K.density});if(dim){ui.path(x,y,w,h,r);ui.g.fillStyle=al('#04181f',dim);ui.g.fill();}},
  tag(s,x,y,h,{icon=null,bg='rgba(6,34,42,.82)',fg=CREAM,anchor='start'}={}){const z=h*.52,ic=icon?h*.72:0,w=K.measure(s,z,600)+h*.8+(ic?ic+h*.12:0),R=rtl(),X=(anchor==='start')!==R?x:x-w;ui.path(X,y,w,h,h/2);ui.g.fillStyle=bg;ui.g.fill();if(ic)draw(ui.g,'i.'+icon,R?X+w-h*.36-ic/2:X+h*.36+ic/2,y+h/2,ic,{color:fg});ui.text(s,R?X+h*.42:X+w-h*.42,y+h*.53,{size:z,color:fg,align:'end'});return w;},
  // whose notebook: a leaf or a shell, one tap. answers 'leaf' or 'shell' when the other one is chosen
  whose(id,x,y,h){const g=ui.g,w=h*2.5,R=rtl(),who=ctx.save.who;let hit=null;K.glass(x,y,w,h,{r:h/2,a:.72});['leaf','shell'].forEach((k,i)=>{const bw=(w-6)/2,bx=x+3+(R?1-i:i)*bw,on=who===k;if(on){ui.path(bx,y+3,bw,h-6,h/2);g.fillStyle=CREAM;g.fill();}g.save();if(!on)g.globalAlpha*=.75;draw(g,'i.'+k,bx+bw/2,y+h/2,h*.62,{color:k==='leaf'?(on?'#1f8f58':'#8fe3b4'):(on?'#d9542f':'#ffb596')});g.restore();if(ui.zone(id+k,bx,y-3,bw,h+6,t('st.'+k),{r:h/2,on})&&!on)hit=k;});return hit;},
  // on a tour every one of these screens leaves room for the ribbon that says so
  get band(){return ctx.preview?Math.max(32,30*ui.u):0;},
  safe(){const s=ui.safe,p=Math.max(12,14*ui.u);return{l:s.l+p,r:ui.W-s.r-p,t:s.t+(K.band?K.band+8*ui.u:p),b:ui.H-s.b-p,get w(){return this.r-this.l;},get h(){return this.b-this.t;},p};},
  // 'Tour: nothing is kept', with the way out of it. true when the tour is ended
  ribbon(a=1,y=ui.safe.t){if(!ctx.preview)return false;const g=ui.g,h=K.band,R=rtl(),z=Math.max(13,h*.44),p=Math.max(12,14*ui.u),x0=ui.safe.l+p,x1=ui.W-ui.safe.r-p,l=t('g.tourx'),bw=K.measure(l,z,700)+h*1.05,bx=R?x0:x1-bw,dn=ui.isDown('tour');g.save();g.globalAlpha*=a;const q=g.createLinearGradient(0,0,0,y+h);q.addColorStop(0,'#ffd97e');q.addColorStop(1,'#f5ab3e');g.fillStyle=q;g.fillRect(0,0,ui.W,y+h);g.fillStyle='rgba(3,16,22,.3)';g.fillRect(0,y+h,ui.W,2);
   const iz=h*.62;draw(g,'i.eye',R?x1-iz/2:x0+iz/2,y+h/2,iz,{color:DEEP});ui.text(t('g.tour'),R?x1-iz-7*ui.u:x0+iz+7*ui.u,y+h*.53,{size:z,weight:700,color:DEEP,max:x1-x0-bw-iz-16*ui.u});ui.path(bx,y+4,bw,h-8,(h-8)/2);g.fillStyle=dn?'#16505e':DEEP;g.fill();ui.text(l,bx+bw/2,y+h*.53,{size:z,weight:700,align:'center',color:CREAM});g.restore();ui.read(t('g.tour'));return ui.zone('tour',bx-4,y,bw+8,h,t('g.tourend'),{r:h/2,desc:t('g.tour')});},
  // a sheet over everything: only what is on it can be reached, and Escape is the safe answer. btn: functions (x,y,w,h); cols: how many stand side by side
  over(title,body,h,btn,cols=1){const u=ui.u,g=ui.g,s=K.safe();g.fillStyle='rgba(3,14,20,.78)';g.fillRect(0,0,ui.W,ui.H);ui.zone('veil',0,0,ui.W,ui.H,title,{modal:true});ui.read(title);ui.read(body);const w=Math.min(s.w,(cols>1?620:430)*u),hh=Math.min(s.h,h),x=(ui.W-w)/2,y=s.t+(s.h-hh)/2,p=22*u,gap=9*u,bh=48*u,rows=Math.ceil(btn.length/cols),bw=(w-p*2-gap*(cols-1))/cols;K.glass(x,y,w,hh,{r:26*u,a:.97});ui.text(title,ui.W/2,y+p+13*u,{size:25*u,weight:700,align:'center',max:w-p*2});const y1=y+p+34*u,foot=bh*rows+gap*(rows-1)+p;K.block(body,x+p,y1,w-p*2,y+hh-foot-12*u-y1,{size:16.5*u,min:12,align:btn.length>1?'center':'start',valign:'middle'});btn.forEach((f,i)=>{const c=i%cols;f(x+p+(rtl()?cols-1-c:c)*(bw+gap),y+hh-foot+Math.floor(i/cols)*(bh+gap),bw,bh);});},
  fade(k){ui.g.globalAlpha=clamp(k);},
  lang(l){ctx.i18n.setLang(l);ctx.save.data.lang=l;ctx.save.write();fits.clear();if(typeof document!=='undefined')document.documentElement.dir='ltr';},
  sound(on){ctx.save.data.sound=on;ctx.save.write();ctx.audio.update?.(0);if(on)ctx.audio.unlock?.();}
 };return K;}
export const pop=(t,d=.5)=>ease.back(clamp(t/d)), slide=(t,d=.5)=>ease.out(clamp(t/d));
// the invented name of a find: Latin for the scientist in everybody, and in Hebrew letters a Hebrew one
const GEN={round:'Globella',heart:'Cordata',star:'Stellina',feather:'Pennaria',long:'Longella',bell:'Campanora',fan:'Flabella',drop:'Guttula',triangle:'Trianella',square:'Quadrella',zigzag:'Fulminea'},SPE={green:'viridis',yellow:'aurea',coral:'aurantia',blue:'azurea',pink:'rosea',violet:'violacea',brown:'brunnea',white:'nivea',black:'nigra'},TEN=['','X','XX','XXX','XL','L','LX','LXX','LXXX','XC'],ONE=['','I','II','III','IV','V','VI','VII','VIII','IX'],rom=n=>n==null?'':n?TEN[Math.floor(n/10)%10]+ONE[n%10]:'gemma';
const GENH={round:'גלגלית',heart:'לבבית',star:'כוכבנית',feather:'נוצנית',long:'שרביטנית',bell:'פעמונרית',fan:'מניפנית',drop:'טיפטפית',triangle:'משולשית',square:'ריבועית',zigzag:'ברקנית'},SPEH={green:'ירקרקה',yellow:'זהובה',coral:'תפוזית',blue:'תכולה',pink:'ורדרדה',violet:'סגלגלה',brown:'אגוזית',white:'צחורה',black:'פחמית'};
export const latin=e=>`${GEN[e.shape]||'Zikia'} ${SPE[e.colour]||'nova'} ${rom(e.count)}`.trim();
export const plantName=e=>getLang()==='he'?`${GENH[e.shape]||'זיקית'} ${SPEH[e.colour]||'חדשה'}`:latin(e);
// what the child answered, in words: "brown, round, 7", or without a number where none was asked for
export const words=e=>t(e.count==null?'f.saw2':'f.saw',{c:t('c.'+e.colour),s:t('s.'+e.shape),n:e.count});
// after seven in the evening and before five the game speaks of the night
export const night=()=>{const h=new Date().getHours();return h>=19||h<5;};
