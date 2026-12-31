// The three finds. Big, gold rimmed, made to be wanted. Middle at the origin, about 1.4 m tall.
import {C,M,mix,mul,sat,TAU,pts,poly,GOLD,CREAM,INK,V} from './kit.js';
const {sin,cos,PI}=Math;
const plate=(G,l,z0,z1,c,side,em=0)=>{poly(G,l,z1,c,em);G.in(M(0,0,0,0,PI,0),q=>poly(q,l.map(p=>[-p[0],p[1]]),-z0,c,em));for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length],nx=b[1]-a[1],ny=a[0]-b[0];G.q(G.v(a[0],a[1],z1,nx,ny,0,side),G.v(b[0],b[1],z1,nx,ny,0,side),G.v(b[0],b[1],z0,nx,ny,0,mul(side,.7)),G.v(a[0],a[1],z0,nx,ny,0,mul(side,.7)));}};
const kite=s=>[[0,-.78],[.36,-.42],[.6,.02],[.62,.5],[.32,.56],[0,.72],[-.32,.56],[-.62,.5],[-.6,.02],[-.36,-.42]].map(([x,y])=>[x*s,y*s]);
const star=(r,q)=>Array.from({length:10},(_,i)=>{const a=PI/2+i/10*TAU,k=i%2?q:r;return[cos(a)*k,sin(a)*k];});
const zig=s=>[[.12,.82],[-.46,-.08],[-.08,-.04],[-.26,-.82],[.46,.14],[.06,.1],[.36,.82]].map(([x,y])=>[x*s,y*s]);
export const ITEMS={
 shield:G=>{plate(G,kite(1),-.12,.08,GOLD,C('#c8741c'));plate(G,kite(.82),-.16,.13,[.1,.75,1.5],C('#0f5fae'),1);plate(G,star(.36,.16),-.2,.18,[2.1,2.0,1.4],GOLD,1);},
 magnet:G=>{const p=[];for(let i=0;i<=14;i++){const a=PI+i/14*PI;p.push([cos(a)*.44,sin(a)*.44-.1,0]);}G.tube(pts([[-.44,.34,0],...p,[.44,.34,0]]),()=>.2,{rad:10,seg:26,uv:[2,1],cap:false,c:(t,a,ny)=>mul([1.35,.06,.12],.8+.35*sat(ny))});for(const e of[-1,1]){G.in(M(e*.44,.32,0),q=>q.lathe([[.215,0],[.215,.34],[0,.36]],{rad:12,u:2.02,c:()=>[1.5,1.6,1.8]}));for(let k=0;k<2;k++)poly(G,[[e*(.44)-.05,.8+k*.2],[e*.44+.06,.8+k*.2],[e*.44+.1,.93+k*.2],[e*.44,.93+k*.2]],0,[.5,1.6,2.2]);}},
 bolt:G=>{plate(G,zig(1.12),-.15,.1,C('#e8641c'),C('#8a2a12'));plate(G,zig(.86),-.2,.16,[2.2,1.55,.2],GOLD,1);},
 ring:G=>{const p=[];for(let i=0;i<=28;i++){const a=i/28*TAU;p.push([cos(a)*1.02,sin(a)*1.02,0]);}G.tube(pts(p),()=>.045,{rad:5,seg:40,cap:false,c:()=>GOLD});for(let i=0;i<4;i++){const a=i/4*TAU;G.in(M(cos(a)*1.02,sin(a)*1.02,0,0,0,a),q=>q.lathe([[0,-.14],[.1,0],[0,.14]],{rad:4,u:2.02,c:()=>[2,1.7,.9]}));}}};
export const GLOWS={shield:[.15,.7,1.5],magnet:[1.4,.2,.35],bolt:[1.6,1.0,.12]};
export {plate,star,zig,kite};
