// The field notebook: cream pages, ink and watercolour, one pressed plant for every find, the newest first.
// When there are finds from more than one month, every month has its tab.
import {draw,INK,INK2,AMBER,CREAM,al,lt,dk,slide,latin,plantName,words,onPaper} from './kit.js';
import {mission} from './missions.js';
import {FONT} from '../core/ui.js';
import {blooms} from './plant3d.js';
import {rtl,getLang} from '../core/i18n.js';
import {clamp,smooth,ease} from '../core/util.js';
// act: {fix(find), drop(find)}: a child may correct a find or take it out.
export function createBook(ctx,K,act={}){const{ui,t}=ctx;let all=[],months=[],mon=0,list=[],page=0,open=-1,openT=0,turn=0,dir=1,fresh=false,per=4,ink=0,may=true;
 const when=d=>{const[y,m,q]=d.split('-').map(Number);try{return new Date(y,m-1,q).toLocaleDateString(getLang()==='he'?'he-IL':'en-GB',{day:'numeric',month:'long'});}catch{return`${q}.${m}`;}};
 const mname=(k,long)=>{const[y,m]=k.split('-').map(Number),now=months[0].slice(0,4)===String(y);try{return new Date(y,m-1,1).toLocaleDateString(getLang()==='he'?'he-IL':'en-GB',{month:'long',...(long||!now?{year:'numeric'}:{})});}catch{return m+'.'+y;}};
 const show=i=>{mon=i;page=0;list=all.filter(e=>(e.day||'').slice(0,7)===months[i]);};
 // the day, and for a mission with levels also which one and how it went
 const day=e=>when(e.day)+(e.level?`  \u00b7  ${t('f.level',{n:e.level})}${e.result?', '+t('f.r.'+e.result):''}`:'');
 // what is told about a find. Newer ones chose the colour and the shape for the plant, older ones answered a question
 const rows=(e,m)=>[['colour',t(e.made?'f.pc':m.asks?.colour||''),t('c.'+e.colour)],['shape',t(e.made?'f.ps':m.asks?.shape||''),t('s.'+e.shape)],...(e.count==null?[]:[['count',t(m.asks?.count||''),String(e.count)]])];
 const B={open(l,f,at=null){all=[...l].reverse();months=[...new Set(all.map(e=>(e.day||'').slice(0,7)))].sort().reverse();show(0);if(!all.length)list=[];fresh=!!f&&l.length>0;open=fresh?0:-1;openT=0;page=0; // the newest page lies on top
  turn=0;ink=0;const e=at&&all.indexOf(at);if(at&&e>=0){show(months.indexOf((at.day||'').slice(0,7)));open=list.indexOf(at);page=Math.floor(open/per);}},
  shut(){if(open>=0&&!fresh){open=-1;openT=0;ui.refocus();return true;}return false;},
  // for a screen reader: the open page, or what lies on this one
  spoken(){if(!all.length)return t('f.empty');if(open<0)return t('f.book')+', '+(all.length===1?t('f.find1'):t('f.finds',{n:all.length}));const e=list[open],m=mission(e.id);return[plantName(e),words(e),day(e),...(e.twist?[t('f.tw')+' '+t('f.x.'+e.twist)]:[]),...(m?[t(m.title),...rows(e,m).map(([,q,v])=>q+' '+v)]:[])].join('. ');},
  draw(b,dt,canFix=true){may=canFix;if(!list.length)ui.read(t('f.empty'));else if(open>=0)ui.read(B.spoken());const g=ui.g,u=ui.u,R=rtl();openT+=dt;ink+=dt;turn=Math.max(0,turn-dt*2.4);const two=b.w>b.h*1.15,single=open>=0&&!two;let w,h;if(two){h=Math.min(b.h,640*u);w=Math.min(b.w,h*(b.h<380?2.3:1.62));}else{w=Math.min(b.w,560*u);h=Math.min(b.h,w*1.62);}const x=b.x+(b.w-w)/2,y=b.y+(b.h-h)/2,r=12*u;
   // cover and page edges
   ui.path(x-7*u,y-6*u,w+14*u,h+13*u,r+5*u);g.fillStyle='rgba(3,16,22,.4)';g.fill();ui.path(x-6*u,y-6*u,w+12*u,h+12*u,r+4*u);let l=g.createLinearGradient(x,y,x+w,y+h);l.addColorStop(0,'#2b6b62');l.addColorStop(1,'#123c40');g.fillStyle=l;g.fill();for(let i=2;i>=0;i--){ui.path(x-i*1.6,y+i*1.2,w+i*3.2,h,r*.6);g.fillStyle=['#e9d6aa','#d6be8c','#c6aa74'][i];g.fill();}
   K.paper(x,y,w,h,{r:r*.6,lines:0,seed:two?'spread':'leaf',edge:false});
   if(two){l=g.createLinearGradient(x+w*.44,0,x+w*.56,0);l.addColorStop(0,'rgba(90,60,30,0)');l.addColorStop(.47,'rgba(90,60,30,.26)');l.addColorStop(.5,'rgba(60,36,16,.42)');l.addColorStop(.53,'rgba(90,60,30,.2)');l.addColorStop(1,'rgba(90,60,30,0)');g.fillStyle=l;g.fillRect(x+w*.44,y,w*.12,h);}
   else{const sx=R?x+w-15*u:x+15*u;for(let i=0;i<9;i++){const cy=y+h*(.08+i*.105);g.beginPath();g.arc(sx,cy,3.4*u,0,7);g.fillStyle='#173f42';g.fill();g.strokeStyle='#b88a4a';g.lineWidth=2.4*u;g.beginPath();g.moveTo(sx,cy);g.lineTo(R?x+w+7*u:x-7*u,cy-2*u);g.stroke();}}
   const pad=(b.h<380?12:20)*u,bind=two?0:14*u,ix=x+pad+(R?0:bind),iw=w-pad*2-bind;
   if(!list.length){const z=Math.min(iw*.5,h*.4);draw(g,'plant',x+w*(two?(R?.75:.25):.5),y+h*.36,z*1.2,{w:z,h:z*1.2,colour:'#b9a57c',shape:'bell',count:3,seed:'empty',alpha:.4});K.block(t('f.empty'),two?(R?x+pad:x+w/2+pad):ix,y+h*(two?.2:.62),two?w/2-pad*2:iw,h*(two?.6:.3),{size:22*u,weight:600,fam:FONT.title,color:INK2,align:'center',valign:two?'middle':'top',lh:1.3});return;}
   if(open>=0){const e=list[open];detail(e,two,x,y,w,h,pad,ix,iw);if(!fresh&&ui.zone('book.back',x,y,w,h,t('f.close'),{r:8,quiet:true})){open=-1;openT=0;return;}
    // put right what was written down wrong, or take the page out
    if(may&&(!fresh||ink>3)){const q=Math.max(18,20*u),X=R!==two?x+pad*.7+q:x+w-pad*.7-q,Y=y+pad*.7+q;if(mission(e.id)&&K.round('fix',X,Y,q,'pencil',{label:t('f.fix'),tone:'paper'}))act.fix?.(e);if(K.round('drop.find',X,Y+q*2+9*u,q,'erase',{label:t('f.gone'),tone:'paper'}))act.drop?.(e);}return;}
   // overview
   const low=b.h<380,tabs=months.length>1,th=tabs?Math.max(30,32*u):0,head=(low&&tabs?0:(low?26:38)*u)+(tabs?th+6*u:0),NL=Math.max(12.5,13.5*u),SL=Math.max(12,12.5*u),words3=NL+SL*2+15*u;const cols=two?4:2,rows=two&&low?1:two?2:Math.max(2,Math.min(3,Math.floor((h-head-56*u)/(162*u)))),n=cols*rows,pages=Math.ceil(list.length/n);per=n;page=Math.max(0,Math.min(pages-1,page));
   const cnt=all.length===1?t('f.find1'):t('f.finds',{n:all.length}),hy=y+pad*.7;if(low&&tabs)ui.text(cnt,R?ix:ix+iw,hy+th*.5,{size:Math.max(12,14*u),weight:600,color:INK2,align:'end',max:w/2-pad*2});
   else{const hh=(low?26:38)*u;ui.text(t('f.book'),R?ix+iw:ix,hy+hh*.42,{size:(low?18:23)*u,weight:700,color:INK});ui.text(cnt,R?ix:ix+iw,hy+hh*.45,{size:Math.max(12,(low?14:16)*u),weight:600,color:INK2,align:'end'});}
   let go=-1;if(tabs){const ty=low?hy:hy+38*u,split=two&&!low,room=two?w/2-pad*2:iw,most=Math.max(2,Math.floor(room/(80*Math.max(1,u)))),fit=Math.min(months.length,most*(split?2:1)),tw=Math.min(130*u,room/Math.min(fit,most)),first=Math.max(0,Math.min(months.length-fit,mon-Math.floor(fit/2)));
    for(let k=first;k<first+fit;k++){const j=k-first,o=split&&j>=most?w/2+(j-most)*tw:j*tw,x0=(R?ix+iw-o-tw:ix+o)+2*u,on=k===mon,ww=tw-4*u;ui.path(x0,ty,ww,th,9*u);g.fillStyle=on?'#2b6b62':'rgba(122,98,72,.16)';g.fill();if(!on){g.lineWidth=1;g.strokeStyle='rgba(122,98,72,.35)';g.stroke();}ui.text(mname(months[k]),x0+ww/2,ty+th*.52,{size:Math.max(12.5,14.5*u),weight:600,align:'center',color:on?CREAM:INK,max:ww-8*u});if(ui.zone('mon'+months[k],x0,ty-4,ww,th+8,mname(months[k],true),{r:9*u,on})&&!on)go=k;}
    // more months wait on that side
    for(const[more,side]of[[first>0,0],[first+fit<months.length,1]])if(more){const far=split?iw:room,X=R?ix+iw-side*far+(side?-6:6)*u:ix+side*far+(side?6:-6)*u;draw(g,side?'i.next':'i.back',X,ty+th/2,12*u,{color:INK2});}}
   const y0=y+pad*.7+head,fh=pages>1?Math.max(50,56*u):pad*.4,ch=(h-pad*.7-head-fh)/rows,half=two?(w/2-pad*2):0;const cw=two?half/(cols/2):iw/cols;
   const seen=list.slice(page*n,page*n+n),k=1-turn;g.save();g.globalAlpha=smooth(clamp(k*1.6));g.translate((1-ease.out(k))*30*u*dir*(R?-1:1),0);
   seen.forEach((e,i)=>{let c=i%cols;const rw=Math.floor(i/cols);if(R)c=cols-1-c;const cx=two?(c<cols/2?x+pad+(c+.5)*cw:x+w/2+pad+(c-cols/2+.5)*cw):ix+(c+.5)*cw,cy=y0+rw*ch,z=Math.min(ch-words3,cw*1.08),id='find'+(page*n+i),dn=ui.isDown(id);g.save();g.translate(cx,cy+z/2);if(dn)g.scale(.95,.95);draw(g,'plant',0,0,z,{w:z*.84,h:z,colour:e.colour,shape:e.shape,count:blooms(e),seed:e.id+e.day});g.restore();
    ui.text(plantName(e),cx,cy+z+NL*.6+2*u,{size:NL,weight:600,align:'center',color:INK,max:cw-6*u});ui.text(words(e),cx,cy+z+NL*1.2+SL*.6+5*u,{size:SL,weight:500,fam:FONT.text,align:'center',color:'#5a4634',max:cw-4*u});ui.text(when(e.day),cx,cy+z+NL*1.2+SL*1.8+8*u,{size:SL,weight:500,fam:FONT.text,align:'center',color:INK2,max:cw-6*u});if(ui.zone(id,cx-cw/2+2,cy,cw-4,ch-4,plantName(e)+', '+words(e)+', '+t(mission(e.id)?.title||'')+', '+when(e.day),{r:12})){open=page*n+i;openT=0;ui.refocus();ctx.audio.play?.('leaf');}});g.restore();
   if(pages>1){const r2=Math.max(19,19*u),cy=y+h-r2-8*u,cx=two?(R?x+w*.25:x+w*.75):x+w/2,s2=Math.max(12.5,14*u),lab=t('f.page',{n:page+1,of:pages}),off=K.measure(lab,s2,600)/2+r2+12*u;if(page>0&&K.round('prev',cx+(R?off:-off),cy,r2,'back',{label:t('f.prev'),tone:'paper'})){page--;turn=1;dir=-1;ctx.audio.play?.('leaf');}if(page<pages-1&&K.round('next',cx+(R?-off:off),cy,r2,'next',{label:t('f.next'),tone:'paper'})){page++;turn=1;dir=1;ctx.audio.play?.('leaf');}ui.text(lab,cx,cy+1,{size:s2,weight:600,align:'center',color:INK2});}
   if(go>=0){dir=go>mon?1:-1;show(go);turn=1;ctx.audio.play?.('leaf');}}};
 // one find: the pressed plant, the picture of what was done, and the three things noticed
 function detail(e,two,x,y,w,h,pad,ix,iw){const g=ui.g,u=ui.u,R=rtl(),m=mission(e.id),low=h<380,k=slide(openT-.1,.6),half=w/2;
  const L=two?{x:R?x+half+pad:x+pad,y:y+pad,w:half-pad*2,h:h-pad*2}:{x:ix,y:y+pad*.6,w:iw,h:h*.53},N=two?{x:R?x+pad:x+half+pad,y:y+pad,w:half-pad*2,h:h-pad*2}:{x:ix,y:y+h*.53+pad*.7,w:iw,h:h*.47-pad*1.5};
  // the plant draws itself: stem first, then blossom after blossom
  const nm=(low?21:28)*u,sub=Math.max(12.5,(low?14:16)*u),he=getLang()==='he',lz=he?sub*1.3:0,pz=Math.min(L.h-nm*1.25-sub*2.6-lz,L.w*1.35),gk=fresh?clamp((ink-.5)/2.2):1,q=Math.round(gk*24)/24;draw(g,'plant',L.x+L.w/2,L.y+pz/2,pz,{w:pz*.9,h:pz,colour:e.colour,shape:e.shape,count:blooms(e),seed:e.id+e.day,grow:Math.max(.02,q)});
  const a=fresh?smooth((ink-2.3)/.8):k;g.save();g.globalAlpha=a;const cx=L.x+L.w/2,col=onPaper(e.colour);ui.text(plantName(e),cx,L.y+pz+nm*.55,{size:nm,weight:700,align:'center',color:col,max:L.w});if(he)ui.text(latin(e),cx,L.y+pz+nm*1.15+lz*.5,{size:Math.max(12,sub*.86),weight:500,fam:FONT.text,align:'center',color:INK2,max:L.w});ui.text(words(e),cx,L.y+pz+nm*1.2+lz+sub*.6,{size:sub*1.08,weight:600,align:'center',color:INK,max:L.w});ui.text(day(e),cx,L.y+pz+nm*1.2+lz+sub*1.95,{size:sub,weight:500,fam:FONT.text,align:'center',color:INK2,max:L.w});
  // the picture, taped in
  let y0=N.y;if(m){const tz=(two&&!low?26:low?19:22)*u;if(two&&!low){const ph=N.h*.46,pw=Math.min(N.w,ph*1.5);photo(m.pic,N.x+N.w/2,N.y+ph/2+4*u,pw,ph);y0+=ph+20*u;}else{const pz2=Math.min(low?84*u:N.h*.4,N.w*.32);photo(m.pic,R?N.x+N.w-pz2/2-3*u:N.x+pz2/2+3*u,y0+pz2/2+2*u,pz2,pz2);const tw=N.w-pz2-18*u;K.block(t(m.title),R?N.x:N.x+pz2+18*u,y0,tw,pz2,{size:tz*1.05,min:14,weight:700,fam:FONT.title,color:INK,valign:'middle',lh:1.14});y0+=pz2+(low?9:14)*u;}
   if(two&&!low)y0+=K.block(t(m.title),N.x,y0,N.w,tz*2.3,{size:tz,min:15,weight:700,fam:FONT.title,color:INK,align:'center',lh:1.12})+10*u;
   const left=N.y+N.h-y0,rh=Math.min(left/3,(low?38:50)*u);rows(e,m).forEach(([n,qn,v],i)=>{const cy=y0+rh*(i+.5),iz=rh*.78;if(n==='count')ui.text(v,R?N.x+N.w-iz/2:N.x+iz/2,cy,{size:iz*.9,weight:700,align:'center',color:col});else draw(g,n==='colour'?'s.drop':'s.'+e.shape,R?N.x+N.w-iz/2:N.x+iz/2,cy,iz,{color:e.colour});const az=Math.max(13.5,(low?15:18)*u),aw=Math.min(N.w*.34,n==='count'?0:K.measure(v,az,700)),qw=N.w-iz-10*u-(aw?aw+10*u:0);K.block(qn,R?N.x+N.w-iz-10*u-qw:N.x+iz+10*u,cy-rh/2,qw,rh,{size:(low?14:16)*u,min:12,color:'#4a392b',valign:'middle',lh:1.12});if(aw)ui.text(v,R?N.x:N.x+N.w,cy,{size:az,weight:700,color:col,align:'end',max:aw+1});});}
  g.restore();}
 function photo(name,cx,cy,w,h){const g=ui.g,u=ui.u;g.save();g.translate(cx,cy);g.rotate(rtl()?.022:-.022);g.fillStyle='rgba(70,44,20,.24)';g.fillRect(-w/2+2*u,-h/2+4*u,w,h);g.fillStyle='#fffaf0';g.fillRect(-w/2,-h/2,w,h);const b=4*u;draw(g,name,0,0,Math.min(w,h)-b*2,{w:Math.round(w-b*2),h:Math.round(h-b*2)});for(const s of[-1,1]){g.save();g.translate(s*w*.44,-h*.47);g.rotate(s*.7);g.fillStyle='rgba(255,236,170,.72)';g.fillRect(-13*u,-5*u,26*u,10*u);g.restore();}g.restore();}
 return B;}
