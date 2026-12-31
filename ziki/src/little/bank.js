// The near side of the home bough. A tall screen looks straight at it, so it is dressed: crisp cushions of moss, small ferns,
// daisies, bluebells and a few lit toadstools. One mesh, one draw call, seen only on a tall screen.
import * as THREE from 'three';
import {Geo,C,mix,mul,noise,rng,M,V} from '../gfx/geo.js';
import {mat} from '../gfx/shade.js';
const TAU=Math.PI*2;
export function createBank(){
 const G=new Geo(),r=rng('bank'),dk=C('#236339'),md=C('#3f8a3a'),lt=C('#76b63e'),sun=C('#bcd85a');
 // a point on the round front of the bough, a = 0 on top, 90 degrees straight at us
 const on=(x,a,k=1)=>{const R=k*(1.03+.09*Math.min(1,Math.max(0,(a-1.05)/.2)));return[x,-1+Math.cos(a)*R,-.3+Math.sin(a)*R];};
 const lit=(x,a)=>noise(x*1.15+7,a*2.1,3);                                     // where the light falls through the leaves
 const spots=[];for(let i=0;i<1500&&spots.length<290;i++){const x=-2.5+5*r(),a=.5+1.75*Math.pow(r(),.85),R=.065+.1*r()*r()+.03*r();if(spots.some(s=>Math.hypot(s[0]-x,s[1]-a)<(s[2]+R)*.62))continue;spots.push([x,a,R]);}
 for(const [x,a,R] of spots){const p=on(x,a,.985),L=lit(x,a),hi=mix(md,L>.56?sun:lt,Math.min(1,.2+L)),lo=mix(dk,md,L);
  G.in(M(p[0],p[1],p[2],a,0,(r()-.5)*.5),q=>q.lump({r:[R*1.2,R*.62,R],d:1,amp:.4,f:2.1,seed:x*3+a,cut:true,c:(t,ny)=>mix(lo,hi,Math.min(1,t*.75+Math.max(0,ny)*.35))}));
  // the fringe of each cushion: blades that hang over its lower edge
  const n=a>1?3:2;for(let k=0;k<n;k++){const e=on(x+(r()-.5)*R*2,a+R*(.5+.4*r()),1.02);G.in(M(e[0],e[1],e[2],Math.PI*.5+a*.55+.5*r(),(r()-.5)*.9,(r()-.5)*.9),q=>q.leaf({len:.11+.12*r(),wid:.045,seg:2,bend:.5,c0:lo,c1:mix(hi,lt,.4),s1:.12}));}}
 // small ferns
 for(const [x,a,s] of [[-1.05,.95,1],[.98,.8,1.05],[-.2,1.32,.85],[1.9,1.1,1],[-1.95,1.25,1]]){const p=on(x,a);G.in(M(p[0],p[1],p[2]+.03,.55,0,0,s),q=>{for(let k=-3;k<=3;k++)q.in(M(0,0,0,0,0,-k*.36),w=>w.leaf({len:.36-.03*Math.abs(k),wid:.085,seg:3,bend:.75,c0:dk,c1:mix(lt,sun,.3),s1:.2}));});}
 // daisies and bells look at the one who looks
 const F=[[-.72,.62,'#ffffff'],[-.38,.98,'#ff9fc6'],[.3,.72,'#ffd84a'],[.66,1.12,'#ffffff'],[1.22,.98,'#ff9fc6'],[-1.32,1.14,'#ffd84a'],[-.92,1.5,'#ffffff'],[.12,1.5,'#b89bff'],[.95,1.58,'#ffd84a'],[1.65,.66,'#ffffff'],[-1.75,.8,'#b89bff'],[-1.6,1.6,'#ff9fc6'],[1.55,1.52,'#b89bff'],[2.15,1.3,'#ffd84a'],[-2.2,1.1,'#ffffff']];
 for(const [x,a,h] of F){const p=on(x,a,1.02),c=C(h),up=.13+.07*r(),s=.078+.024*r();G.tube([new V(p[0],p[1],p[2]),new V(p[0]+.02,p[1]+up*.5,p[2]+.09),new V(p[0]+.01,p[1]+up,p[2]+.15)],()=>.011,{rad:3,seg:3,c:()=>dk,s:t=>t*.1,cap:false});
  G.in(M(p[0]+.01,p[1]+up,p[2]+.16,-.15,(r()-.5)*.5,r(),s),q=>{for(let k=0;k<7;k++)q.in(M(0,0,0,0,0,k/7*TAU),w=>w.shape('long',{size:.95,c0:mul(c,.86),c1:c,full:false,s0:.1,s1:.12}));q.in(M(0,0,.12,0,0,0,.3),w=>w.lump({d:1,amp:0,c:()=>C('#ffb72e'),s:.1}));});}
 // toadstools with a little light of their own
 for(const [x,a,s,h] of [[-.55,1.28,1,'#ff7a4a'],[-.4,1.4,.7,'#ff7a4a'],[.52,1.42,.95,'#ffb23e'],[1.3,1.34,1.1,'#ff7a4a'],[1.47,1.26,.7,'#ffb23e'],[-1.5,1.36,.9,'#ffb23e']]){const p=on(x,a),c=C(h),w=C('#fff3d6');G.in(M(p[0],p[1],p[2],.25,0,(r()-.5)*.3,s),q=>{q.lathe([[.026,-.03],[.022,.1]],{rad:7,c:()=>w});q.lathe([[.03,.085],[.085,.09],[.092,.105],[.075,.145],[.04,.17],[0,.178]],{rad:10,c:t=>t<.18?w:mix(mul(c,.85),mix(c,w,.25),t)});for(let k=0;k<5;k++){const n=k/5*TAU+.4;q.in(M(Math.cos(n)*.058,.148,Math.sin(n)*.058,0,0,0,.014),z=>z.lump({d:1,amp:0,c:()=>[1.1,1.05,.95]}));}});}
 const geo=G.build(),mesh=new THREE.Mesh(geo,mat({SWAY:1}));mesh.frustumCulled=false;return mesh;}
