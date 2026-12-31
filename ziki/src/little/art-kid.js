// People for the recipe pictures. Shared by art-step-a.js and art-step-b.js: keep the signature.
// kid(P, x, y, s, {skin, hair, shirt, pose, big})
//  x,y   where the feet stand (sitting: where the bottom rests on the floor). At s=1 a child is about 84 tall, a grown-up (big) about 104.
//  skin  one of SKINS (or any colour) · hair  a colour, or [colour, 'short'|'curly'|'bob'|'bun'] · shirt  a colour
//  pose  all lengths are in the person's own units, measured from x,y (up is minus):
//   arms:[[x,y],[x,y]]  where the two hands are, first the one on the left of the picture   bend:[a,b]  elbow bulge, + bends outward (default 5)
//   hands:'mitt'|'open'|'claw'|[one,other]    armsBack:true  arms drawn behind the body
//   legs:'stand'|'one'|'tiptoe'|'sit'|'side'|'none'   sit = facing us, legs apart; side = from the side, legs stretched towards `face` (open:true = apart); one = one leg up
//   feet:[[x,y],[x,y]]  own places for the feet (with stand)   bare:true|false (default true)   pants: a colour
//   tilt  head tilt in radians   lean  the whole person   face  -1 (left) .. 0 .. 1 (right)   up  -1 (looks down) .. 1 (looks up)
//   eyes:'open'|'closed'|'happy'   mouth:'smile'|'open'|'sing'|'roar'|'flat'|'none'   back:true  seen from behind
import {lt,dk,mix,al} from '../field/art/pen.js';
export const SKINS=['#f0c29a','#c98a5e','#8a5636','#e0a274'], HAIRS=['#6b3f26','#2b1d1a','#b8702c','#3a2620'];
const TAU=Math.PI*2, INK='#14212b';
const mid=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
// an arm or leg from a to b with a sleeve over its first part
export function limb2(P,a,b,bulge,skin,cloth,w,sleeve=.45){const m=mid(a,b,.5),L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,c=[m[0]-(b[1]-a[1])/L*bulge,m[1]+(b[0]-a[0])/L*bulge];
 P.limb(`M${a}Q${c} ${b}`,skin,w);if(cloth&&sleeve>0){const q=mid(a,c,sleeve),e=mid(q,mid(c,b,sleeve),sleeve);P.limb(`M${a}Q${q} ${e}`,cloth,w*1.32);}}
export function mitt(P,x,y,s,c,kind='mitt',rot=0){P.at(x,y,s,rot,()=>{const o=dk(c,.42);
 if(kind==='mitt'){P.fill(P.ell(0,0,5,5),o);P.fill(P.ell(-.3,-.4,4.3,4.3),c);P.fill(P.ell(-1.3,-1.6,1.6,1.3),al(lt(c,.7),.8));return;}
 const F=kind==='claw'?[[-6,-4.6],[0,-8],[6,-4.6]]:[[-6.4,-4.4],[-2.6,-8],[2.2,-8.2],[6,-5.4]];
 for(const[a,b]of F)P.line(kind==='claw'?`M0 0Q${a*1.25} ${b*.9} ${a*.95} ${b*1.3}`:`M0 0L${a} ${b}`,o,4);P.fill(P.ell(0,0,4.9,4.7),o);
 for(const[a,b]of F)P.line(kind==='claw'?`M0 0Q${a*1.25} ${b*.9} ${a*.95} ${b*1.3}`:`M0 0L${a} ${b}`,c,2.7);P.fill(P.ell(-.2,-.2,4.1,3.9),c);});}
export function head(P,x,y,r,{skin,hair,tilt=0,face=0,up=0,eyes='open',mouth='smile',back=false}={}){
 const[hc,hs]=Array.isArray(hair)?hair:[hair||HAIRS[0],'short'],hd=dk(hc,.25);
 P.at(x,y,r/17,tilt,()=>{const f=face*6.6,u=-up*4.4;
  if(hs==='bob')P.vol('M-19 -2C-21 -22 21 -22 19 -2C20 6 19.6 12 17 15Q0 19 -17 15C-19.6 12 -20 6 -19 -2Z',hd,{k:3});
  if(hs==='bun'){P.vol(P.ell(-f*.5,-20,7,6.6),hc,{k:2.4});}
  if(hs==='curly')for(let i=0;i<13;i++){const a=Math.PI*(.98+i/12*1.04);P.vol(P.ell(Math.cos(a)*15.6,-3+Math.sin(a)*15.4,6,6),i%2?hc:hd,{k:2});}
  if(!back)for(const q of[-1,1])if(face*q<.45)P.vol(P.ell(q*16.6-f*.35,2.6,3.4,4),skin,{k:1.4});
  const p=P.ell(0,0,17,16.6);P.fill(P.ell(0,0,17.5,17.1),dk(skin,.42));P.vol(p,back?hc:skin,{k:4});
  if(back){P.line('M-10 -10Q0 -15 10 -9',al(lt(hc,.6),.6),1.6);return;}
  P.g.save();P.g.clip(P.ell(0,0,17.8,17.4));
  const h=hs==='curly'?`M-20 -4Q-15 ${-6+u*.3} ${-10+f} ${-9+u*.4}Q${f} ${-13+u*.5} ${10+f} ${-9+u*.4}Q15 -6 20 -4L20 -20L-20 -20Z`:hs==='bob'?`M-20 6Q${-14+f*.6} 2 ${-13+f*.7} -5Q${f} ${-8+u*.4} ${13+f*.7} -5Q${14+f*.6} 2 20 6L20 -20L-20 -20Z`:`M-20 1Q${-14+f*.6} -1 ${-12+f} -8Q${-2+f} ${-5+u*.4} ${6+f} -10Q${13+f} -7 20 1L20 -20L-20 -20Z`;
  P.vol(h,hc,{k:3});P.line(`M${-9+f*.4} -12.4Q${-1+f*.4} -16 ${8+f*.4} -12.6`,al(lt(hc,.65),.6),1.5);P.g.restore();
  P.line(hs==='curly'?'':'M-17.4 0C-18 -22 18 -22 17.4 0',al(dk(hc,.45),.9),1.2);
  // the face
  P.g.save();P.g.clip(p);P.glow(-9+f,6.4+u,5,'#ff6f5a',.5);P.glow(9+f,6.4+u,5,'#ff6f5a',.5);P.g.restore();
  for(const q of[-1,1]){const X=q*6.4+f*1.15,Y=.8+u;if(Math.abs(X)>14.4)continue;
   if(eyes==='closed')P.line(`M${X-3} ${Y}Q${X} ${Y+3.4} ${X+3} ${Y}`,INK,1.7);else if(eyes==='happy')P.line(`M${X-3} ${Y+1}Q${X} ${Y-3.4} ${X+3} ${Y+1}`,INK,1.7);
   else{P.fill(P.ell(X,Y,2.5,3),INK);P.fill(P.ell(X-.8,Y-1.1,.95,.95),'#fff');}}
  P.line(`M${-1+f*1.4} ${4.4+u}Q${f*1.5+.4} ${5.6+u} ${1.2+f*1.4} ${4.4+u}`,al(dk(skin,.6),.8),1.2);
  const X=f*1.15,Y=8+u,m='#7a2230';
  if(mouth==='smile')P.line(`M${X-4.4} ${Y}Q${X} ${Y+4.4} ${X+4.4} ${Y}`,m,1.7);
  else if(mouth==='flat')P.line(`M${X-3} ${Y+1.4}H${X+3}`,m,1.7);
  else if(mouth==='sing'){P.fill(P.ell(X,Y+2,3.1,4),m);P.fill(P.ell(X,Y+4.2,1.9,1.4),'#ff8f8a');}
  else if(mouth==='open'||mouth==='roar'){const k=mouth==='roar'?1.25:1;P.g.save();P.g.translate(X,Y-1);P.g.scale(k,k);P.fill('M-5.4 0Q0 1.6 5.4 0Q5 7 0 7Q-5 7 -5.4 0Z',m);P.fill('M-4.6 .3Q0 1.8 4.6 .3L4.2 2Q0 3 -4.2 2Z','#fffaf0');P.fill(P.ell(0,5.4,2.4,1.4),'#ff8f8a');P.g.restore();}
 });}
export function kid(P,x,y,s,{skin=SKINS[0],hair=HAIRS[0],shirt='#ffc531',pose={},big=false}={}){
 const p={legs:'stand',bare:true,hands:'mitt',pants:'#2c4a80',bend:[5,5],face:0,...pose},f=p.face,d=f<0?-1:1;
 const sit=p.legs==='sit'||p.legs==='side',T=big?34:24,hip=sit?-6:p.legs==='none'?0:big?-32:-22,W=big?13:11,top=hip-T,hr=17,hy=top-14;
 const shoe=p.bare?skin:p.pants;
 P.at(x,y,s,p.lean||0,()=>{
  const foot=(X,Y,q,r=0)=>P.at(X,Y,1,r,()=>{P.fill(P.ell(q*2.2,-2.6,6.5,3.6),dk(shoe,.42));P.fill(P.ell(q*2,-2.9,5.7,2.9),shoe);P.fill(P.ell(q*1,-3.8,2.6,1),al(lt(shoe,.7),.6));});
  const leg=(a,b,g,q,r)=>{foot(b[0],b[1],q,r);limb2(P,a,[b[0],b[1]-3.4],g,skin,p.pants,6.4,.66);};
  if(p.legs==='stand'){const F=p.feet||[[-7,0],[7,0]];leg([-5,hip-1],F[0],0,f?d:-1);leg([5,hip-1],F[1],0,f?d:1);}
  if(p.legs==='tiptoe'){for(const q of[-1,1]){P.at(q*6,0,1,0,()=>{P.fill(P.ell(1.4,-2.4,5,3),dk(shoe,.42));P.fill(P.ell(1.2,-2.7,4.2,2.3),shoe);});P.limb(`M${q*6-2} -8L${q*6} -4`,skin,6);limb2(P,[q*5,hip-3],[q*6-2,-8],0,skin,p.pants,6.4,.66);}}
  if(p.legs==='one'){leg([-4,hip-1],[-2,0],0,1);const k=[17*d,hip+5],b=[7*d,hip+15];P.limb(`M${b[0]} ${b[1]}L${b[0]+5*d} ${b[1]+2}`,shoe,6.4);P.limb(`M${k}L${b}`,skin,6.4);P.limb(`M${4*d} ${hip-1}L${k}`,p.pants,8.6);}
  if(p.legs==='side'){for(const[o,c]of[[-3.6,dk(p.pants,.25)],[0,p.pants]]){const e=[(big?39:31)*d*(o&&p.open?.9:1),-3.4+o*(p.open?3:.6)];P.limb(`M${2*d} ${-4+o*.4}L${e}`,o?dk(skin,.18):skin,6.6);P.limb(`M${2*d} ${-4+o*.4}L${e[0]*.68} ${e[1]}`,c,9);P.limb(`M${e[0]+d} ${e[1]+.6}L${e[0]+2.6*d} ${e[1]-7}`,o?dk(shoe,.18):shoe,6);}}
  const arms=(i)=>{const A=p.arms||[[-19,hip+2],[19,hip+2]],q=i?1:-1,S=[q*(W-2.4)*(1-Math.abs(f)*.25),top+6],H=A[i],b=(p.bend[i]??5)*(H[0]<S[0]?1:-1)*(H[1]<S[1]?-1:1),hk=Array.isArray(p.hands)?p.hands[i]:p.hands;
   limb2(P,S,H,b*q*(H[0]<S[0]?-1:1),skin,shirt,big?7:6.2,.5);const an=Math.atan2(H[0]-S[0],-(H[1]-S[1]));mitt(P,H[0],H[1],big?1.12:1,skin,hk,hk==='claw'?0:an);};
  if(p.armsBack){arms(0);arms(1);}
  // trousers, shirt, neck
  P.limb(`M0 ${top}V${top-4}`,skin,8);
  if(p.legs!=='none')P.vol(P.rr(-W+1.4,hip-7,(W-1.4)*2,10,4.6),p.pants,{k:2});
  P.vol(`M${-W+2} ${top+1}Q0 ${top-3.4} ${W-2} ${top+1}Q${W} ${top+3} ${W+.6} ${hip-2.4}Q0 ${hip+1.6} ${-W-.6} ${hip-2.4}Q${-W} ${top+3} ${-W+2} ${top+1}Z`,shirt,{k:3.4});
  P.line(`M-4.6 ${top+.6}Q0 ${top+3.4} 4.6 ${top+.6}`,lt(shirt,.5),1.4);
  if(p.legs==='sit')for(const q of[-1,1]){const e=[q*(big?27:23),2];P.limb(`M${q*5} -4Q${q*15} -7 ${e[0]} ${e[1]-5}`,skin,6.6);P.limb(`M${q*5} -4Q${q*10} -7 ${q*16} -5.6`,p.pants,9);P.at(e[0]+q*1.5,e[1]-6,1,q*.5,()=>{P.fill(P.ell(0,0,4.6,6.2),dk(shoe,.42));P.fill(P.ell(-.3,-.3,3.8,5.4),lt(shoe,.12));});}
  head(P,f*2,hy,hr,{skin,hair,tilt:p.tilt||0,face:f,up:p.up||0,eyes:p.eyes,mouth:p.mouth,back:p.back});
  if(!p.armsBack){arms(0);arms(1);}
 });}
