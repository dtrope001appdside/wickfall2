// The painted things of the care place, all in one hand: warm colours, a dark line around, one light on the top left. art(g,name,x,y,size)
const TAU=Math.PI*2,LINE='#3a2230';
const P=(g,d,c,w=5)=>{const p=typeof d==='string'?new Path2D(d):d;if(w){g.lineWidth=w;g.strokeStyle=LINE;g.stroke(p);}if(c){g.fillStyle=c;g.fill(p);}};
const C=(g,x,y,r,c,w=5,ry=r,a=0)=>{const p=new Path2D();p.ellipse(x,y,r,ry,a,0,TAU);P(g,p,c,w);};
const S=(g,d,c,w=4)=>{g.lineWidth=w;g.strokeStyle=c;g.stroke(new Path2D(d));};
const G=(g,a,b,y0=-40,y1=40)=>{const l=g.createLinearGradient(-20,y0,20,y1);l.addColorStop(0,a);l.addColorStop(1,b);return l;};
const shine=(g,x,y,r,a=-.6)=>{g.globalAlpha*=.75;C(g,x,y,r,'#fff',0,r*.5,a);g.globalAlpha/=.75;};
export function star(r,q=.48,n=5){const p=new Path2D();for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,k=i%2?r*q:r;p[i?'lineTo':'moveTo'](Math.cos(a)*k,Math.sin(a)*k);}p.closePath();return p;}
const leaf=(g,x,y,a,s=1)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);P(g,'M0 0C8 -12 24 -12 32 0C24 9 8 9 0 0Z','#4fb85a');g.restore();};
const flake=(g,r,c,w)=>{for(let i=0;i<6;i++){g.save();g.rotate(i*TAU/6);S(g,`M0 0V${-r}M0 ${-r*.62}L${-r*.24} ${-r*.86}M0 ${-r*.62}L${r*.24} ${-r*.86}`,c,w);g.restore();}};
const wing=(g,f)=>{g.save();g.scale(f,1);P(g,'M3 0C10 -40 46 -44 42 -16C40 0 22 6 3 2Z',G(g,'#d79bff','#8a5cff'));P(g,'M3 3C20 4 34 14 28 28C20 38 6 22 3 6Z','#ff9fd0');g.restore();};
// pictures of the solid things (props.js) take the place of the painted ones as soon as they are there
export const ICON=new Map();
const A={
 // what Ziki feels like
 hungry(g){A.berry(g);},
 muddy(g){P(g,'M-36 6C-46 -12 -26 -34 -10 -26C0 -42 28 -36 28 -18C46 -14 44 12 28 16C24 34 0 26 -6 24C-20 34 -38 24 -36 6Z',G(g,'#a86f42','#6e4226'));C(g,34,32,6,'#8a5632');C(g,-32,36,5,'#8a5632');shine(g,-14,-12,8);},
 bored(g){A.ball(g);},
 sleepy(g){P(g,'M14 -40C-22 -40 -40 -6 -26 20C-12 44 24 42 38 20C8 26 -10 -8 14 -40Z',G(g,'#ffeaa0','#ffc23a'));g.save();g.translate(22,-8);g.scale(.32,.32);P(g,star(34),'#fff3c4',9);g.restore();},
 thirsty(g){P(g,'M0 -44C16 -20 32 -4 32 14A32 30 0 0 1 -32 14C-32 -4 -16 -20 0 -44Z',G(g,'#a5e8ff','#2f9be8'));shine(g,-14,10,9,-1.1);},
 heart(g){P(g,'M0 38C-60 -4 -38 -42 -12 -36C-4 -34 0 -26 0 -22C0 -26 4 -34 12 -36C38 -42 60 -4 0 38Z',G(g,'#ff9aa8','#f04a66'));shine(g,-20,-16,8);},
 // food
 berry(g){leaf(g,2,-26,-.5,.9);for(const[x,y]of[[-16,-10],[8,-14],[20,4],[-24,10],[-2,8],[10,24],[-12,28]])C(g,x,y,14,'#c2285c');for(const[x,y]of[[-16,-10],[8,-14],[20,4],[-24,10],[-2,8],[10,24],[-12,28]])C(g,x-4,y-4,4,'#ff9cc0',0);},
 chilli(g){P(g,'M14 -22C34 -14 26 22 -34 38C-14 20 -18 -8 -4 -20Z',G(g,'#ff6a3a','#d2201e'));P(g,'M-8 -20C-4 -32 16 -34 20 -22C14 -14 0 -12 -8 -20Z','#4fb85a');S(g,'M8 -30Q10 -42 20 -42',LINE,10);S(g,'M8 -30Q10 -42 20 -42','#4fb85a',5);shine(g,12,-2,7,-1.2);},
 melon(g){P(g,'M-42 -14C-36 44 36 44 42 -14Z','#3fa552');P(g,'M-34 -14C-28 32 28 32 34 -14Z',G(g,'#ff8a7a','#f0445a'),0);S(g,'M-34 -14C-28 32 28 32 34 -14','#dff5b0',4);for(const[x,y]of[[-16,-2],[0,8],[16,-2],[-6,-6],[8,-6]])C(g,x,y,3,'#3a2230',0,4.5);},
 carambola(g){P(g,star(42,.56),G(g,'#ffe96a','#f0b01e'));g.save();g.scale(.62,.62);P(g,star(42,.56),'#fff3a8',0);g.restore();for(let i=0;i<5;i++){const a=i*TAU/5+.3;C(g,Math.cos(a)*9,Math.sin(a)*9,2.6,'#9a6a1a',0);}},
 // soaps
 petal(g){for(let i=0;i<6;i++){g.save();g.rotate(i*TAU/6);C(g,0,-24,13,'#ff8fc0',5,18);g.restore();}C(g,0,0,13,'#ffd84a');},
 shell(g){P(g,'M0 34C-14 34 -14 26 -12 24C-46 10 -44 -34 0 -36C44 -34 46 10 12 24C14 26 14 34 0 34Z',G(g,'#ffd9b8','#ff9a72'));S(g,'M0 22V-30M-8 22L-26 -20M8 22L26 -20','#c9623e',4);},
 crystal(g){P(g,'M0 -42L20 -14L12 34H-12L-20 -14Z',G(g,'#d8fbff','#4fb8e8'));P(g,'M22 0L36 12L28 34H14Z','#8ad8f4');P(g,'M-22 4L-34 16L-28 34H-14Z','#a8c8ff');S(g,'M0 -36V28M-16 -13H16','#fff',2.5);},
 feather(g){P(g,'M30 -40C-6 -40 -34 -10 -26 22C2 26 36 0 30 -40Z',G(g,'#8ab8ff','#4a6ae0'));S(g,'M22 -32C4 -14 -16 8 -34 40',LINE,5);S(g,'M10 -20L12 -34M-2 -6L-8 -20M2 -8L18 -8M-10 6L6 10','#dfeaff',3);},
 // toys
 ball(g){C(g,0,0,38,'#fff6dc');g.save();const p=new Path2D();p.arc(0,0,38,0,TAU);g.clip(p);P(g,'M0 0L-60 -30V40Z','#ff5a4a',0);P(g,'M0 0L20 -60L70 -10Z','#ffc93a',0);P(g,'M0 0L50 50L-20 60Z','#3aa8f0',0);g.restore();S(g,'M-36 -14L0 0L14 -36M0 0L36 6M0 0L28 28M0 0L-12 38M0 0L-36 18',LINE,2.4);C(g,0,0,7,'#fff6dc',3);shine(g,-16,-20,9);},
 kite(g){P(g,'M0 -42L30 -8L0 34L-30 -8Z','#ffc93a');P(g,'M0 -42L30 -8H0Z','#ff5a4a',0);P(g,'M0 34L-30 -8H0Z','#3aa8f0',0);S(g,'M0 -42V34M-30 -8H30',LINE,3);S(g,'M0 34C12 38 -8 44 6 48',LINE,3);},
 wheel(g){for(let i=0;i<6;i++){g.save();g.rotate(i*TAU/6);P(g,'M0 0C-14 -16 -8 -42 16 -36C20 -22 12 -10 0 0Z',['#ff7fb6','#8a5cff','#3aa8f0'][i%3],4);g.restore();}C(g,0,0,8,'#fff6dc');},
 lamp(g){S(g,'M0 -34V-44',LINE,5);C(g,0,0,32,G(g,'#fff0b0','#ff9a3a'),5,32);S(g,'M0 -32V32M-16 -27C-28 -10 -28 10 -16 27M16 -27C28 -10 28 10 16 27','#c9622a',3);P(g,'M-12 -34H12V-27H-12Z','#a3402e',4);P(g,'M-12 27H12V34H-12Z','#a3402e',4);},
 // dreams
 stars(g){g.save();g.translate(-8,6);P(g,star(32),G(g,'#fff0a0','#ffb82e'));g.restore();for(const[x,y,k]of[[24,-24,.42],[28,20,.32],[-30,-28,.3]]){g.save();g.translate(x,y);g.scale(k,k);P(g,star(32),'#ffe27a',9);g.restore();}},
 sea(g){for(const[x,y,r]of[[-12,8,26],[22,-14,16],[18,26,11],[-22,-28,9]]){C(g,x,y,r,G(g,'#d8f6ff','#6ab8f4'));shine(g,x-r*.35,y-r*.4,r*.26);}},
 wings(g){wing(g,1);wing(g,-1);C(g,0,2,5,'#4a2a5a',4,22);},
 snow(g){flake(g,42,LINE,11);flake(g,41,'#cdeeff',5);C(g,0,0,6,'#fff',3);},
 // water
 glass(g){P(g,'M-24 -36H24L17 38H-17Z','rgba(225,246,255,.9)');P(g,'M-21 -14H21L16 34H-16Z',G(g,'#8fdcff','#3a9fe8'),0);S(g,'M-15 -28L-11 26','#fff',4);},
 jug(g){S(g,'M22 -16C44 -18 44 18 20 18',LINE,13);S(g,'M22 -16C44 -18 44 18 20 18','#e08a52',6);P(g,'M-20 -34L-34 -40L-26 -20C-36 0 -34 36 -18 38H14C30 36 32 0 20 -34Z',G(g,'#ffb57c','#d06a38'));S(g,'M-27 4C-10 12 10 12 25 4','#fff0d0',5);},
 // what the care is good for in the temple run
 shield(g){P(g,'M0 -42C14 -32 28 -30 36 -30C38 6 24 30 0 42C-24 30 -38 6 -36 -30C-28 -30 -14 -32 0 -42Z',G(g,'#9af0ff','#2f86e8'));P(g,'M0 -26C8 -20 16 -19 22 -18C22 6 14 18 0 26Z','rgba(255,255,255,.55)',0);},
 magnet(g){P(g,'M-36 -30H-14V4A14 14 0 0 0 14 4V-30H36V4A36 36 0 0 1 -36 4Z',G(g,'#ff6a5a','#d8203a'));P(g,'M-36 -30H-14V-14H-36ZM14 -30H36V-14H14Z','#fff6dc',4);},
 flame(g){P(g,'M4 -44C10 -22 34 -14 30 14C28 34 12 42 0 42C-16 42 -30 32 -30 12C-30 -2 -20 -8 -18 -22C-8 -16 -6 -10 -4 -4C4 -14 6 -28 4 -44Z',G(g,'#ffb02e','#f0401e'));P(g,'M2 -4C6 8 16 12 14 24C12 34 6 38 0 38C-10 38 -14 30 -14 22C-14 12 -2 10 2 -4Z','#ffe98a',0);},
 triple(g){for(const[x,y,k]of[[0,-16,.62],[-22,18,.5],[22,18,.5]]){g.save();g.translate(x,y);g.scale(k,k);P(g,star(42),G(g,'#fff0a0','#ffa81e'),8);g.restore();}},
 hand(g){P(g,'M-10 -40C-10 -50 6 -50 6 -40V-10L26 -5C34 -3 36 4 34 12L28 36C26 44 20 46 14 46H-2C-8 46 -12 44 -16 38L-32 14C-36 6 -28 0 -22 5L-10 14Z','#fffaf0',6);},
 bubble(g){C(g,0,0,30,'rgba(215,244,255,.55)',0);g.lineWidth=3;g.strokeStyle='rgba(255,255,255,.95)';g.beginPath();g.arc(0,0,30,0,TAU);g.stroke();shine(g,-10,-12,7);},
 zzz(g){A.sleepy(g);}
};
export function art(g,name,x,y,size,{rot=0,alpha=1,sx=1,sy=1}={}){const f=A[name],pic=ICON.get(name);if(!f&&!pic||size<=0)return;g.save();g.globalAlpha*=alpha;g.translate(x,y);g.rotate(rot);if(pic){g.scale(sx,sy);const z=size*1.18;g.drawImage(pic,-z/2,-z/2,z,z);g.restore();return;}g.scale(size/100*sx,size/100*sy);g.lineJoin=g.lineCap='round';f(g);g.restore();}
// a thought: a cream cloud with the wish in it, and two small ones on the way to Ziki's head. tx,ty: where the head is
export function thought(g,name,x,y,r,tx,ty,{down=false,time=0,seed=0,reduced=false,edge=null}={}){const b=reduced?0:Math.sin(time*2.2+seed*1.9),X=x,Y=y+b*r*.05,s=down?.93:1+(reduced?0:.02*Math.sin(time*3.1+seed));g.save();const dx=tx-X,dy=ty-Y,d=Math.hypot(dx,dy)||1;
 for(let i=0;i<2;i++){const k=r*1.18+i*r*.32,q=r*(.15-.05*i);if(k+q>d)break;g.beginPath();g.arc(X+dx/d*k,Y+dy/d*k,q,0,TAU);g.fillStyle='rgba(58,34,48,.35)';g.fill();g.beginPath();g.arc(X+dx/d*k,Y+dy/d*k-1.5,q,0,TAU);g.fillStyle='#fff8e8';g.fill();}
 g.translate(X,Y);g.scale(s,s);const p=new Path2D();for(let i=0;i<8;i++){const a=i*TAU/8+.2;p.moveTo(0,0);p.arc(Math.cos(a)*r*.66,Math.sin(a)*r*.62,r*.38,0,TAU);}p.arc(0,0,r*.8,0,TAU);g.save();g.translate(0,r*.09);g.fillStyle='rgba(40,20,34,.32)';g.fill(p);g.restore();/* a rim in the colour of the wish: no cloud of the sky looks like this */if(edge){g.lineWidth=r*.13;g.strokeStyle=edge;g.stroke(p);}g.fillStyle='#fff8e8';g.fill(p);g.restore();art(g,name,X,Y,r*1.22*s);}
export const NAMES=Object.keys(A);
