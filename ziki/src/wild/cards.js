// Small painted scenes for the chapter picker: one for each chapter, in the light its next visit will have.
import {MOODS} from '../gfx/moods.js';
import {rng} from '../core/util.js';
const cache=new Map();
const rgb=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255];},mix=(a,b,t)=>{const p=rgb(a),q=rgb(b);return `#${p.map((v,i)=>Math.round(v+(q[i]-v)*t).toString(16).padStart(2,'0')).join('')}`;};
const INK=['#12352f','#2a1c40','#1b2742','#2c4a72','#0c0a26','#4a4b60'];
function paint(ch,mood,W,H){const M=MOODS[mood]||MOODS.golden,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),r=rng(ch*31+7),ink=INK[ch],s=H/100,cx=W*.76;
 const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,M.top);sky.addColorStop(.5,M.mid);sky.addColorStop(1,M.hor);g.fillStyle=sky;g.fillRect(0,0,W,H);
 const glow=(x,y,R,h,a)=>{const q=g.createRadialGradient(x,y,0,x,y,R);const[p,o,l]=rgb(h);q.addColorStop(0,`rgba(${p},${o},${l},${a})`);q.addColorStop(1,`rgba(${p},${o},${l},0)`);g.fillStyle=q;g.fillRect(x-R,y-R,R*2,R*2);};
 const disc=(x,y,R,h)=>{g.fillStyle=h;g.beginPath();g.arc(x,y,R,0,7);g.fill();},blob=(x,y,R,h)=>{g.fillStyle=h;for(let i=0;i<7;i++){const a=i*.9;g.beginPath();g.arc(x+Math.cos(a)*R*.62,y+Math.sin(a)*R*.4,R*(.5+.2*((i*.6)%1)),0,7);g.fill();}};
 const line=(pts,w,h)=>{g.strokeStyle=h;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();};
 if(M.star>.3)for(let i=0;i<W*.12;i++){g.globalAlpha=.3+r()*.6;disc(r()*W,r()*H*.6,.5*s*(.6+r()),'#fff');}g.globalAlpha=1;
 glow(cx,H*.46,H*.95,M.sun,.75);disc(cx,H*.4,H*.13,mix(M.sun,'#ffffff',.4));
 // far forest, two rows
 const far=mix(M.fog,ink,.22),mid=mix(M.fog,ink,.55);for(const[y,R,h,n]of[[.74,.2,far,9],[.86,.24,mid,7]])for(let i=0;i<=W/(H*.24)+1;i++){const x=(i+r()*.6)*H*.24;if(Math.abs(x-cx)<H*.42&&y<.8)continue;blob(x,H*y+r()*6*s,H*R*(.7+r()*.5),h);}
 // what one remembers the chapter by
 const D=mix(ink,M.fog,.16);
 if(ch===0){line([[cx-44*s,H],[cx-40*s,40*s],[cx-26*s,16*s],[cx+4*s,12*s],[cx+34*s,20*s]],7*s,D);line([[cx-8*s,14*s],[cx-14*s,66*s]],1.6*s,D);line([[cx+16*s,14*s],[cx+10*s,66*s]],1.6*s,D);line([[cx-19*s,67*s],[cx+15*s,67*s]],4.2*s,mix(D,'#f0c98c',.45));for(const q of[-50,-32,-10,14,36])blob(cx+q*s,(q<-20?22:9)*s,12*s,mix('#4f9a48',ink,.25));}
 else if(ch===1){g.fillStyle=D;g.fillRect(cx-13*s,28*s,26*s,72*s);g.beginPath();g.moveTo(cx-22*s,31*s);g.lineTo(cx,4*s);g.lineTo(cx+22*s,31*s);g.fill();glow(cx,46*s,30*s,'#ffb45a',.9);disc(cx,46*s,11*s,'#ffd98a');line([[cx,46*s],[cx-1.2*s,38*s]],2*s,'#4a2438');line([[cx,46*s],[cx,40.5*s]],2.8*s,'#4a2438');for(let i=0;i<9;i++){const x=cx-W*.62+i*W*.1,y=(22+9*Math.sin(i*1.1))*s;if(Math.abs(x-cx)<24*s)continue;glow(x,y,9*s,'#ff9a4a',.8);disc(x,y,3.4*s,['#ffcf6a','#ff8a5a','#ff9ab8'][i%3]);}}
 else if(ch===2){for(const[x,w,t]of[[-52,20,18],[40,24,26]]){g.fillStyle=D;g.beginPath();g.moveTo(cx+(x-w)*s,H);g.lineTo(cx+(x-w*.7)*s,t*s);g.lineTo(cx+(x+w*.5)*s,(t-4)*s);g.lineTo(cx+(x+w)*s,H);g.fill();}g.lineWidth=3*s;['#ff8fb0','#ffb04a','#ffe05a','#5fd08a','#5a9aff','#9a7aff'].forEach((h,i)=>{g.globalAlpha=.75;g.strokeStyle=h;g.beginPath();g.arc(cx-6*s,92*s,(62-i*3)*s,Math.PI*1.02,Math.PI*1.98);g.stroke();});g.globalAlpha=1;g.fillStyle='rgba(214,240,250,.85)';g.fillRect(cx-34*s,30*s,6*s,70*s);if(mood==='rain'){g.strokeStyle='rgba(230,244,255,.5)';g.lineWidth=.8*s;for(let i=0;i<W*.12;i++){const x=r()*W,y=r()*H;g.beginPath();g.moveTo(x,y);g.lineTo(x-2*s,y+9*s);g.stroke();}}}
 else if(ch===3){const y=70*s;g.fillStyle=mix(M.mid,M.hor,.5);g.fillRect(0,y,W,H-y);glow(cx,y,34*s,M.sun,.7);g.lineWidth=5.5*s;g.strokeStyle=D;g.beginPath();g.arc(cx,y,31*s,Math.PI,Math.PI*2);g.stroke();g.globalAlpha=.42;g.beginPath();g.arc(cx,y,31*s,0,Math.PI);g.stroke();for(let i=0;i<9;i++){g.fillStyle='#fff';g.fillRect(cx-r()*44*s,y+(4+i*3)*s,(16+r()*26)*s,.8*s);}g.globalAlpha=1;}
 else if(ch===4){line([[cx+4*s,H],[cx,40*s]],8*s,D);glow(cx,42*s,52*s,'#8a7aff',.7);const q=g.createLinearGradient(0,12*s,0,46*s);q.addColorStop(0,'#5a4ad0');q.addColorStop(1,'#8affea');g.fillStyle=q;g.beginPath();g.ellipse(cx,44*s,36*s,31*s,0,Math.PI,0);g.fill();g.fillStyle='#ff9be0';g.fillRect(cx-35*s,43*s,70*s,2.4*s);for(let i=0;i<8;i++)line([[cx+(-30+i*8.6)*s,46*s],[cx+(-30+i*8.6)*s,(60+r()*22)*s]],.9*s,'#8affea');for(let i=0;i<12;i++){const x=r()*W,z=(50+r()*44)*s;glow(x,z,6*s,['#5ffff0','#c79bff','#ff9be0'][i%3],.8);disc(x,z,1.3*s,'#fff');}}
 else{for(let i=0;i<8;i++){const w=(13+r()*8)*s,h=w*1.7,x=cx+(-40+(i%4)*24+r()*8)*s,y=(8+(i>>2)*40+r()*10)*s;g.save();g.translate(x+w/2,y+h/2);g.rotate((r()-.5)*.5);g.fillStyle=i%3===1?mix(['#9fe3d6','#8fb6ff','#c3a8ff'][i%3],'#ffffff',.25):mix('#f2f0f8',ink,.12+.1*(i%2));g.beginPath();g.roundRect?g.roundRect(-w/2,-h/2,w,h,3*s):g.rect(-w/2,-h/2,w,h);g.fill();g.restore();}glow(cx,46*s,34*s,'#ffffff',.7);
  g.fillStyle='#b9a4ff';g.beginPath();g.arc(cx+4*s,62*s,14*s,Math.PI,0);g.lineTo(cx+18*s,80*s);g.lineTo(cx-10*s,80*s);g.fill();disc(cx,62*s,2*s,'#1c1630');disc(cx+8*s,62*s,2*s,'#1c1630');}
 // the bough it all happens on
 line([[0,93*s],[W*.3,89*s],[W*.62,92*s],[W,88*s]],9*s,mix(ink,'#000000',.25));line([[0,89.5*s],[W*.3,85.5*s],[W*.62,88.5*s],[W,84.5*s]],2.4*s,mix('#6fae4a',ink,ch===5?.8:.35));
 return c;}
export function scene(ch,mood,w,h){const k=`${ch}${mood}${Math.round(w)}x${Math.round(h)}`;let c=cache.get(k);if(!c){if(cache.size>24)cache.clear();cache.set(k,c=paint(ch,mood,Math.max(2,Math.round(w*1.5)),Math.max(2,Math.round(h*1.5))));}return c;}
