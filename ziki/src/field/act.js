// What Ziki does for each kind of mission: the moves before the start (and in the dance), and the finish when it worked. Nothing here knows about screens.
import {draw,lt,dk} from './kit.js';
import {FOUND} from '../core/colours.js';
import {clamp,ease,smooth,lerp} from '../core/util.js';
const TAU=Math.PI*2,C=['yellow','coral','pink','violet','blue','green'].map(c=>FOUND[c]);
// b: beats since it began. calm: less motion
export function act(S,kind,b,calm=false){const z=S.ziki,r=z.root,n=Math.floor(b),w=Math.sin(b*Math.PI),up=Math.abs(w),k=calm?0:1;let y=0,lean=0,q=0,pose='cheer',turn=n%2?-1.1:-.4,v=0,wave=false;
 if(kind==='move'){if(n%4<2){pose='run';v=3.4;turn=-.35;y=.05*up;}else y=.24*up;} // two beats of running, two jumps
 else if(kind==='build'){pose=n%2?'land':'cheer';q=n%2?-.16*up:.12*up;turn=-.7;} // down for a brick, up with it
 else if(kind==='spy'){pose=n%4===3?'hide':'run';v=n%4===3?0:.9;turn=n%4===3?-1.5:-.3;q=-.12;} // creep, creep, creep, freeze
 else if(kind==='make'){lean=.2*w;q=.1*w;turn=-1;}
 else if(kind==='show'){if(n%4===3){pose='land';turn=-1.2;q=-.1*up;}else{turn=-.6-b*TAU/3;y=.08*up;}} // a pirouette, then a bow
 else{pose='idle';wave=true;y=.1*up;turn=-1.05;}
 S.move.vx=v;S.wave=wave;z.pose(pose);S.turn(turn,kind==='show'&&n%4<3&&!calm);r.position.y=y*k;r.rotation.z=lean*k;r.scale.set(1-q*k*.5,1+q*k,1-q*k*.5);}
export function still(S,yaw=-.62){const r=S.ziki.root;S.move.vx=0;S.wave=false;r.position.y=r.rotation.z=0;r.scale.setScalar(1);S.ziki.pose('idle');S.turn(yaw,true);}
// the finish, behind the headline at x,y. a: seconds since it began
export function party(ui,kind,x,y,a,big){const g=ui.g,W=ui.W,H=ui.H,u=ui.u,m=Math.min(W,H),out=1-smooth((a-3)/1.5);if(a<=0||out<=0)return;g.save();g.globalAlpha*=out;
 if(kind==='move'||kind==='together'){const N=big?34:22,heart=kind==='together';for(let i=0;i<N;i++){const s=i%2?1:-1,t=clamp((a-(i>>1)*.09)/1.5);if(t<=0||t>=1&&!heart)continue; // stars fly across like shots; hearts come from two sides and rise together
   const e=ease.out(t),X=heart?lerp(x+s*W*.6,x+s*(12+i*37%90)*u,e):lerp(s<0?-30:W+30,x-s*W*(.1+i*53%50/100),t),Y=heart?y+H*.25-e*H*(.2+i*29%40/100):H*.75-Math.sin(t*2.4)*H*(.35+i*31%40/100);g.save();g.translate(X,Y);g.rotate(heart?s*.3*(1-e):t*5*s);draw(g,heart?'s.heart':'s.star',0,0,(18+i*7%16)*u,{color:C[2+i%4],d:2});g.restore();}}
 else if(kind==='build'){const w=m*.15,h=w*.5;for(let i=0;i<18;i++){const s=i%2?1:-1,j=i>>1,t=clamp((a-j*.17)/.45);if(t<=0)continue;const X=(s<0?w*.55:W-w*.55)+(j%2?.12:-.12)*w,Y=lerp(-h,H-h*(j+.55),t*t)-(t>=1?6*u*Math.exp(-(a-j*.17-.45)*9):0),c=C[(j+i)%6];ui.path(X-w/2,Y-h/2,w,h,h*.2);g.fillStyle=dk(c,.2);g.fill();ui.path(X-w/2,Y-h/2,w,h*.86,h*.2);g.fillStyle=lt(c,.1);g.fill();}}
 else if(kind==='spy'){const k=smooth(a/2);for(const s of[-1,1]){const X=x+s*W*.55*(1-k)*Math.cos(a*4),Y=y+H*.2*(1-k)*Math.sin(a*5),R=m*.24,bx=s<0?0:W,A=Math.atan2(Y-H,X-bx)+Math.PI/2,l=g.createLinearGradient(bx,H,X,Y);l.addColorStop(0,'rgba(255,243,196,.55)');l.addColorStop(1,'rgba(255,243,196,.12)');g.fillStyle=l;g.beginPath();g.moveTo(bx,H);g.lineTo(X+Math.cos(A)*R,Y+Math.sin(A)*R);g.arc(X,Y,R,A,A+Math.PI,true);g.closePath();g.fill();}}
 else if(kind==='make'){for(let i=0;i<14;i++){const t=ease.back(clamp((a-i*.1)/.35)),s=i%2?1:-1,X=x+s*W*(.36+i*41%14/100),Y=H*(.26+i*37%62/100),R=(12+i*13%13)*u*t;if(t<=0)continue;g.fillStyle=C[i%6];g.beginPath();g.arc(X,Y,R,0,7);for(let q=0;q<7;q++){const b=q*TAU/7+i,d=R*(1.15+(q*i)%3*.22);g.moveTo(X,Y);g.arc(X+Math.cos(b)*d,Y+Math.sin(b)*d,R*(.2+(q+i)%3*.09),0,7);}g.fill();}}
 else if(kind==='show'){const o=smooth(a/1.3),cw=W/2*(1-o)+W*.07;for(const s of[-1,1])for(let i=0;i<5;i++){const w=cw/5,X=s<0?i*w:W-(i+1)*w,l=g.createLinearGradient(X,0,X+w,0);l.addColorStop(0,'#8e1626');l.addColorStop(.5,'#d8374a');l.addColorStop(1,'#7a1020');g.fillStyle=l;g.fillRect(X-.5,0,w+1,H);}}
 g.restore();}
