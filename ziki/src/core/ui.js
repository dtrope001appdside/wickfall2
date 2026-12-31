// The interface is drawn on its own canvas, once per frame, by the active screen: drawUI(ui).
// Every control is a call. ui.button('id',{x,y,w,h,label}) draws it and returns true on the frame it is pressed.
// Each one is mirrored by a real, invisible button, so Tab, Enter and a screen reader work. Zone options for that:
//  esc: Escape presses it; modal: a sheet over everything, only what is drawn after it can be reached (label = its question);
//  soft: for a screen reader and the keyboard only, a finger goes through to what lies under it;
//  quiet: the same thing has another button already, so only a finger or mouse finds this one;
//  on: a choice or switch that is on; off: cannot be pressed now; keyhold: a key has to be held as long as a finger;
//  desc: more words about it, for a screen reader (aria-describedby).
// ui.read(text): words that are drawn on the screen, as a paragraph a screen reader can go back to. ui.say(text): spoken once when it changes.
import {rtl} from './i18n.js';
export const FONT={title:'Fredoka',text:'Rubik'};
export function createUI(canvas,a11y,sayEl,audio){
 const g=canvas.getContext('2d'); let W=1,H=1,D=1,safe={t:0,r:0,b:0,l:0},time=0;
 let zones=[],reads=[],prev=[],live=[],sheet=null,hot=null,pressed=new Map(),kept=new Map(),fired=new Set(),focus=null,keyMode=false,nav=null,navSig='',lastSaid='',a11ySig='';const nodes=new Map(),notes=new Map();
 // two quiet places for words: the paragraphs of the screen, and what the controls have to add
 let book=null,more=null,readSig='';if(a11y){const hide='position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);pointer-events:none';book=document.createElement('div');book.id='read';book.style.cssText=hide;a11y.before(book);more=document.createElement('div');more.id='notes';more.hidden=true;a11y.after(more);}
 if(a11y)a11y.tabIndex=-1;const within=()=>{const n=a11y&&document.activeElement;return!!n&&(n===a11y||a11y.contains(n));};
 const inside=(z,p)=>p.x>=z.x-6&&p.x<=z.x+z.w+6&&p.y>=z.y-6&&p.y<=z.y+z.h+6;
 const top=p=>{for(let i=prev.length-1;i>=0;i--)if(!prev[i].soft&&inside(prev[i],p))return prev[i];return null;};
 const ui={g,get W(){return W;},get H(){return H;},get safe(){return safe;},get time(){return time;},get portrait(){return H>=W;},
  // u: a unit that keeps things the right size on a small phone, a tablet and a laptop.
  get u(){return Math.max(.82,Math.min(1.7,Math.min(W/390,H/620,Math.max(W,H)/780)));},
  resize(w,h,d,s){W=w;H=h;D=d;if(s)safe=s;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);},
  begin(dt){time+=dt;nav=null;zones=[];reads=[];g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);g.globalAlpha=1;},
  end(){prev=zones;fired.clear();let m=-1;for(let i=0;i<prev.length;i++)if(prev[i].modal)m=i;live=(m<0?prev:prev.slice(m+1)).filter(z=>!z.quiet);const was=sheet?.id;sheet=m<0?null:prev[m];if(was!==sheet?.id&&focus)ui.refocus();
   if(focus&&!live.some(z=>z.id===focus))ui.refocus();
   if(!nav)navSig='';else if(nav.sig!==navSig&&nav.ring&&live.some(z=>z.id===nav.first)){navSig=nav.sig;focus=nav.first;keyMode=true;}
syncA11y();syncRead(m);
   const z=keyMode&&focus&&live.find(z=>z.id===focus);if(z){g.save();g.lineWidth=5;g.strokeStyle='#14212b';ui.path(z.x-5,z.y-5,z.w+10,z.h+10,Math.min(z.r??18,z.h/2)+5);g.stroke();g.lineWidth=3;g.strokeStyle='#fff';g.stroke();g.restore();}},
  // a new screen or step: nothing is chosen yet, and a screen reader starts at the top
  // a sheet that the arrow keys and Space can work: call it while the sheet is drawn. first: where the ring starts on a computer (id), sig: which sheet it is
  nav(sig,first,ring=true){nav={sig,first,ring};},
  refocus(){focus=null;if(within())a11y.focus({preventScroll:true});},
  get keyboard(){return keyMode&&!!focus;},
  down(p){keyMode=false;focus=null;if(within())document.activeElement.blur();const z=top(p);if(!z)return false;pressed.set(p.id,z.id);audio?.play?.('ui.down');return true;},
  move(p){hot=top(p)?.id??null;},
  up(p){const id=pressed.get(p.id);if(id==null)return false;pressed.delete(p.id);const z=prev.find(z=>z.id===id);if(z&&!z.hold&&inside(z,p)){fired.add(id);audio?.play?.('ui.tap');}return true;},
  // the browser took the finger away (a broad palm, a gesture of the phone). That is no press, and a hold is not lost for a quarter of a second
  cancel(p){const id=pressed.get(p.id);if(id==null)return false;pressed.delete(p.id);if(prev.find(z=>z.id===id)?.hold)kept.set(id,time+.25);return true;},
  drop(){pressed.clear();kept.clear();hot=null;},
  key(e){const L=live;if(e.code==='Escape'){const z=[...L].reverse().find(z=>z.esc);if(!z){ui.refocus();return false;}fired.add(z.id);audio?.play?.('ui.tap');return true;}
   if(!L.length)return false;
   if(nav&&/^Arrow/.test(e.code)){const A=L.filter(z=>!z.off),f=A.find(z=>z.id===focus);keyMode=true;let n=f?null:A.find(z=>z.id===nav.first)||A[0];
    if(f){const dx=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0,dy=e.code==='ArrowDown'?1:e.code==='ArrowUp'?-1:0,X=f.x+f.w/2,Y=f.y+f.h/2;let best=1e9;for(const z of A){if(z===f)continue;const a=(z.x+z.w/2-X)*dx+(z.y+z.h/2-Y)*dy,gap=dx?Math.max(0,z.y-f.y-f.h,f.y-z.y-z.h):Math.max(0,z.x-f.x-f.w,f.x-z.x-z.w),b=Math.abs(dx?z.y+z.h/2-Y:z.x+z.w/2-X);if(a<4||(dx&&gap>f.h*.5))continue;const q=a+gap*3+b*.3;if(q<best){best=q;n=z;}}}
    if(n){focus=n.id;audio?.play?.('ui.down');nodes.get(focus)?.focus({preventScroll:true});}return true;}
   if(e.code==='Tab'){const i=L.findIndex(z=>z.id===focus);let n=i<0?(e.shiftKey?L.length-1:0):i+(e.shiftKey?-1:1);keyMode=true;
    if(n<0||n>=L.length){if(!sheet){focus=null;return false;}n=(n+L.length)%L.length;} // past the last one the browser takes over; a sheet keeps the focus
    focus=L[n].id;nodes.get(focus)?.focus({preventScroll:true});return true;}
   if(keyMode&&focus&&(e.code==='Enter'||e.code==='NumpadEnter'||e.code==='Space')){const z=L.find(z=>z.id===focus);if(!z)return false;if(z.hold)pressed.set('key',focus);if(!z.keyhold){fired.add(focus);if(!z.off)audio?.play?.('ui.tap');}return true;}return false;},
  keyup(e){if(!/^(Enter|NumpadEnter|Space)$/.test(e.code))return false;return pressed.delete('key')||(keyMode&&!!focus&&within());},
  letGo(){pressed.delete('key');},
  release(){pressed.clear();kept.clear();fired.clear();ui.refocus();},
  // a zone without a look: draw your own picture, then test it
  zone(id,x,y,w,h,label='',o={}){zones.push({id,x,y,w,h,label,...o});return fired.has(id);},
  isDown:id=>{for(const v of pressed.values())if(v===id)return true;return kept.get(id)>time;}, isHot:id=>hot===id,
  path(x,y,w,h,r=18){r=Math.max(0,Math.min(r,w/2,h/2));g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();},
  font(size,weight=600,fam=FONT.title){g.font=`${weight} ${size}px ${fam}, 'Segoe UI', sans-serif`;},
  // text at x,y (y = middle). align: 'start'|'center'|'end' follow the reading direction.
  text(s,x,y,{size=20,weight=600,fam=FONT.title,color='#fff',align='start',max=0,shadow=null}={}){
   const R=rtl();ui.font(size,weight,fam);if(max){let w=g.measureText(s).width;if(w>max)ui.font(size*max/w,weight,fam);}
   g.direction=R&&!/^[-+−×x\d.,:/%\s]+$/.test(s)?'rtl':'ltr';/* a sign stays in front of its number, also in Hebrew */g.textBaseline='middle';g.textAlign=align==='center'?'center':(align==='start')!==R?'left':'right';
   if(shadow){g.fillStyle=shadow;g.fillText(s,x,y+Math.max(2,size*.07));}g.fillStyle=color;g.fillText(s,x,y);},
  wrap(s,w,size,weight=500,fam=FONT.text){ui.font(size,weight,fam);const out=[];for(const para of String(s).split('\n')){let l='';for(const word of para.split(' ')){const n=l?l+' '+word:word;if(l&&g.measureText(n).width>w){out.push(l);l=word;}else l=n;}out.push(l);}return out;},
  // returns the height used
  para(s,x,y,w,{size=17,weight=500,fam=FONT.text,color='#fff',align='start',lh=1.35,draw=true}={}){const L=ui.wrap(s,w,size,weight,fam);
   if(draw)L.forEach((l,i)=>ui.text(l,align==='center'?x+w/2:(align==='start')!==rtl()?x:x+w,y+size*lh*(i+.5),{size,weight,fam,color,align}));return L.length*size*lh;},
  // is there no control yet where a small round one would stand? Sheets and veils that fill the screen do not count
  free(x,y,r){return!zones.some(z=>!z.modal&&z.w*z.h<W*H*.3&&x+r+4>z.x&&x-r-4<z.x+z.w&&y+r+4>z.y&&y-r-4<z.y+z.h);},
  has:id=>zones.some(z=>z.id===id),
  // mirror a left position when the language runs right to left
  mx:(x,w=0)=>rtl()?W-x-w:x,
  button(id,{x,y,w,h=60,label='',size,bg='#ffd23f',fg='#14212b',edge='rgba(0,0,0,.28)',r=22,icon=null,off=false,small=''}){
   const dn=!off&&ui.isDown(id),dy=dn?4:0;g.save();if(off)g.globalAlpha*=.45;
   ui.path(x,y+5,w,h,r);g.fillStyle=edge;g.fill();ui.path(x,y+dy,w,h,r);g.fillStyle=bg;g.fill();
   ui.path(x+3,y+dy+3,w-6,h*.42,Math.max(4,r-3));g.fillStyle='rgba(255,255,255,.16)';g.fill();
   const s=size||Math.min(26,h*.4),ic=icon?h*.62:0;let cx=x+w/2;
   if(icon){const R=rtl(),pad=h*.26;const ix=label?(R?x+w-pad-ic/2:x+pad+ic/2):cx;icon(g,ix,y+dy+h/2,ic,fg);cx+=(R?-1:1)*(label?ic*.42:0);}
   if(label)ui.text(label,cx,y+dy+h/2-(small?s*.42:0),{size:s,color:fg,align:'center',max:w-ic-24});
   if(small)ui.text(small,cx,y+dy+h/2+s*.62,{size:s*.62,weight:500,fam:FONT.text,color:fg,align:'center',max:w-ic-24});
   g.restore();return ui.zone(id,x,y,w,h,label||id,{r,off})&&!off;},
  // press and hold; returns progress 0..1, 1 once when full
  hold(id,x,y,w,h,label,store,dt,secs=2){ui.zone(id,x,y,w,h,label,{hold:true});const on=ui.isDown(id);store.t=Math.max(0,Math.min(secs,(store.t||0)+(on?dt:-dt*2)));return store.t/secs;},
  panel(x,y,w,h,{bg='rgba(12,30,40,.82)',r=26,line='rgba(255,255,255,.14)'}={}){ui.path(x,y,w,h,r);g.fillStyle=bg;g.fill();if(line){g.lineWidth=1.5;g.strokeStyle=line;g.stroke();}},
  read(s){if(s)reads.push({s:String(s),at:zones.length});},
  say(s){if(s===lastSaid)return;lastSaid=s;if(sayEl)sayEl.textContent=s;}
 };
 function syncA11y(){if(!a11y)return;const sig=(sheet?'!'+sheet.label:'')+rtl()+live.map(z=>z.id+z.label+(z.desc||'')+(z.on??'')+(z.off?1:'')+[z.x,z.y,z.w,z.h].map(v=>Math.round(v/8))).join('|');if(sig===a11ySig)return;a11ySig=sig;
  a11y.dir=rtl()?'rtl':'ltr';const set=(n,k,v)=>v==null?n.removeAttribute(k):n.getAttribute(k)!==v&&n.setAttribute(k,v);set(a11y,'role',sheet?'dialog':null);set(a11y,'aria-modal',sheet?'true':null);set(a11y,'aria-label',sheet?sheet.label:null);set(a11y,'aria-describedby',sheet?'read':null);
  const want=new Set(live.map(z=>z.id));for(const[id,b]of nodes)if(!want.has(id)){b.remove();nodes.delete(id);notes.get(id)?.remove();notes.delete(id);}
  let at=a11y.firstChild;const done=new Set();for(const z of live){if(done.has(z.id))continue;done.add(z.id);let b=nodes.get(z.id);if(!b){b=document.createElement('button');b.type='button';b.dataset.id=z.id;b.onclick=()=>fired.add(z.id);b.onfocus=()=>{focus=z.id;keyMode=true;};nodes.set(z.id,b);}
   if(b.textContent!==z.label)b.textContent=z.label;set(b,'aria-pressed',z.on==null?null:String(!!z.on));set(b,'aria-disabled',z.off?'true':null);let q=notes.get(z.id);if(z.desc){if(!q){q=document.createElement('span');q.id='note-'+z.id;notes.set(z.id,q);more.append(q);}if(q.textContent!==z.desc)q.textContent=z.desc;}else if(q){q.remove();notes.delete(z.id);}set(b,'aria-describedby',z.desc?'note-'+z.id:null);for(const[k,v]of[['left',z.x],['top',z.y],['width',z.w],['height',z.h]])b.style[k]=v+'px';
   if(b===at)at=at.nextSibling;else a11y.insertBefore(b,at);}
  if(focus&&within()&&nodes.get(focus)!==document.activeElement)nodes.get(focus)?.focus({preventScroll:true});}
 // under a sheet only the words of the sheet are there
 function syncRead(m){if(!book)return;const l=m<0?reads:reads.filter(r=>r.at>m),sig=rtl()+l.map(r=>r.s).join('\n');if(sig===readSig)return;readSig=sig;book.dir=rtl()?'rtl':'ltr';book.replaceChildren(...l.map(r=>{const p=document.createElement('p');p.textContent=r.s;return p;}));}
 return ui;
}
