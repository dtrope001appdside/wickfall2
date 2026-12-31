// The recipe card, ages 4 to 7: what is needed, then three steps, each with its own small picture. Ziki reads it aloud, part by part.
import {pen} from '../field/art/pen.js';
import {NEED as THINGS} from './art-need.js'; import {STEP as A} from './art-step-a.js'; import {STEP as B} from './art-step-b.js'; import {STEP as C,NEED2} from './art-step-c.js';
import {draw} from '../field/pictures.js';
import {COLOURS} from '../core/colours.js';
import {clamp,ease,lerp} from '../core/util.js';
import {short,deed} from './deeds.js';
const STEP={...A,...B,...C},NEED={...THINGS,...NEED2},TAU=Math.PI*2,INK='#33264d';
export const NEEDS={leaf:['plant','grown'],plant:['plant','jug','grown'],stomp:['feet','room'],shadow:['lamp','wall','hands'],banana:['banana','snack','grown'],dance:['note','room'],ball:['ball','grown'],stir:['yoghurt','banana','strawberry','bowl'],tower:['blocks','cushion'],
 cloud:['window','blanket'],ears:['ear','quiet'],boat:['blanket','cushion'],hug:['arms','grown'],book:['book','quiet'],draw:['paper','pencils'],den:['blanket','table','cushion'],socks:['socks','basket'],bed:['toy','pillow','blanket'],
 hero:['note','room'],crown:['sheet','pencils','tape'],puppet:['sock','hands'],ramp:['book','cushion','car'],vet:['toy','towel'],treasure:['toy','grown'],cafe:['cups','toy'],course:['cushion','room']};
const FOOD=new Set(['banana','stir']);
export const parts=id=>{const k=short(id);return['need.'+k,...[1,2,3].map(i=>'step.'+k+i)];};
// each picture is painted once for its size
const kept=new Map();function pic(g,set,name,x,y,s,d){const f=set[name];if(!f||s<8)return;const px=Math.round(s*d),key=name+px+(set===NEED?'n':'');let c=kept.get(key);if(!c){if(kept.size>40){const k=kept.keys().next().value;kept.get(k).width=1;kept.delete(k);}c=document.createElement('canvas');c.width=c.height=px;const q=c.getContext('2d');q.scale(px/100,px/100);f(pen(q,name));kept.set(key,c);}g.drawImage(c,x-s/2,y-s/2,s,s);}
// one step alone, for the calls of the superhero music
// one thing alone, for the steps of ages 8 to 12
export const thing=(g,name,x,y,s,d)=>pic(g,NEED,name,x,y,s,d);
export const stepPic=(g,name,x,y,s,d)=>pic(g,STEP,name,x,y,s,d);
// o: {id, x, y, w, h, part: -1 all alike, 0 the things, 1..3 a step, time, alpha, ring: null | 0..1 filled, colour, label: text beside the title}
// returns the parts as boxes [x,y,w,h], for the fingers
export function recipe(ui,t,o){const g=ui.g,m=deed(o.id);if(!m||o.alpha<=.01)return[];const k=short(o.id),R=ui.mx(0)!==0,d=Math.max(1,Math.min(3,g.canvas.width/ui.W||1)),{x,y,w,h,part,time}=o,hex=COLOURS[o.colour]||'#ffb52e',boxes=[],wide=w>h*1.15,p=Math.max(9,w*.03);
 g.save();g.globalAlpha=o.alpha;g.translate(0,(1-ease.out(o.alpha))*30);
 ui.path(x+2,y+7,w,h,24);g.fillStyle='rgba(20,16,40,.3)';g.fill();ui.path(x,y,w,h,24);g.fillStyle='#fffaf0';g.fill();ui.path(x+2.5,y+2.5,w-5,h-5,21.5);g.lineWidth=5;g.strokeStyle=hex;g.stroke();
 const fx=(q,s)=>R?x+w-q-s:x+q,X0=p+3,IW=w-X0*2;
 // the head: the picture that was chosen, round, and the name of the thing to do
 const hh=clamp(h*(wide?.18:.16),44,100),r=hh/2-3,cx=fx(X0,hh)+hh/2,cy=y+p*.7+hh/2;g.save();g.beginPath();g.arc(cx,cy,r-(o.ring!=null?r*.13:0),0,TAU);g.clip();draw(g,m.pic,cx,cy,hh,{d:Math.min(3,Math.ceil(d))});g.restore();
 if(o.ring!=null){g.lineWidth=r*.2;g.lineCap='round';g.strokeStyle='rgba(51,38,77,.14)';g.beginPath();g.arc(cx,cy,r*.93,0,TAU);g.stroke();if(o.ring>0){g.strokeStyle=hex;g.beginPath();g.arc(cx,cy,r*.93,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,o.ring));g.stroke();}}
 const tw=IW-hh-10,tx=fx(X0+hh+10,tw),ts=clamp(hh*.36,17,30);let z=ts;while(z>13&&ui.wrap(t(m.title),tw,z,700,'Fredoka').length>(o.label?1:2))z-=.5;
 const TL=ui.wrap(t(m.title),tw,z,700,'Fredoka'),lz=Math.max(12.5,z*.62),tot=TL.length*z*1.1+(o.label?lz*1.5:0);let ty=cy-tot/2;for(const l of TL){ui.text(l,R?tx+tw:tx,ty+z*.55,{size:z,weight:700,color:INK,max:tw});ty+=z*1.1;}if(o.label)ui.text(o.label,R?tx+tw:tx,ty+lz*.75,{size:lz,weight:600,color:'#6b5a86',max:tw});
 // what is needed
 const top=y+p*.7+hh+p*.55,rest=y+h-p*.8-top,food=FOOD.has(k)?Math.max(12.5,13*ui.u)*1.5:0,nh=(rest-food)*(wide?.35:.36),N=NEEDS[k]||[],live=i=>part<0||part===i,on=i=>part===i;
 const glow=(i,bx,by,bw,bh)=>{boxes[i]=[bx,by,bw,bh];if(on(i)){const s=1.5+Math.sin(time*5);ui.path(bx-s,by-s,bw+s*2,bh+s*2,16);g.fillStyle=hex+'33';g.fill();g.lineWidth=2.5;g.strokeStyle=hex;g.stroke();}else{ui.path(bx,by,bw,bh,16);g.fillStyle='rgba(51,38,77,.045)';g.fill();}};
 glow(0,x+X0,top,IW,nh);g.save();if(!live(0))g.globalAlpha*=.62;const cw=IW/N.length,q0=clamp(nh*.15,12.5,17),LL=N.map(n=>{let q=q0,L;for(;;q-=.5){L=ui.wrap(t('n.'+n),cw-6,q,600,'Rubik');ui.font(q,600,'Rubik');if(q<=11.5||L.length<3&&L.every(l=>g.measureText(l).width<=cw-5))break;}return{q,L};}),rows=Math.max(...LL.map(l=>l.L.length)),lab=rows*q0*1.12+5;
 N.forEach((n,i)=>{const s=Math.min(cw*.96,nh-lab-3),X=fx(X0+cw*i,cw)+cw/2,Y=top+3+s/2,pop=on(0)?1+.08*Math.sin(clamp((time-(o.since||0))*1.2-i*.5)*Math.PI):1;pic(g,NEED,n,X,Y,s*pop,d);const{q,L}=LL[i],y0=top+nh-lab/2;L.forEach((l,j)=>ui.text(l,X,y0+(j-(L.length-1)/2)*q*1.1,{size:q,weight:500,fam:'Rubik',align:'center',color:INK,max:cw-4}));});g.restore();
 // three steps
 const sy=top+nh+p*.5,gap=p*.45,sh=(rest-food-nh-p*.5-gap*2)/3;
 for(let i=1;i<4;i++){const by=sy+(i-1)*(sh+gap);glow(i,x+X0,by,IW,sh);g.save();if(!live(i))g.globalAlpha*=.62;const s=Math.min(sh*(on(i)?1.02:.96),IW*.34),nr=clamp(sh*.2,11,19),nx=fx(X0+6,nr*2)+nr,yy=by+sh/2;g.beginPath();g.arc(nx,yy,nr,0,TAU);g.fillStyle=hex;g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke();ui.text(String(i),nx,yy+nr*.06,{size:nr*1.25,weight:700,align:'center',color:o.colour==='yellow'||o.colour==='pink'?INK:'#fff'});
  const q1=X0+nr*2+10;pic(g,STEP,k+i,fx(q1,s)+s/2,yy,s,d);const aw=IW-(q1-X0)-s-14,ax=fx(q1+s+8,aw),line=t('say.step.'+k+i);let q=clamp(sh*.27,14,21);while(q>11.5&&ui.wrap(line,aw,q,600,'Fredoka').length*q*1.2>sh-4)q-=.5;const L=ui.wrap(line,aw,q,600,'Fredoka');L.forEach((l,j)=>ui.text(l,R?ax+aw:ax,yy+(j-(L.length-1)/2)*q*1.2,{size:q,weight:600,color:INK,max:aw}));g.restore();}
 if(food)ui.text(t('l.food'),x+w/2,y+h-p*.8-food*.35,{size:Math.min(17,Math.max(12.5,13*ui.u)),weight:500,fam:'Rubik',align:'center',color:'#6b5a86',max:IW});
 g.restore();return boxes;}
