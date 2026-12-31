// A plain stone world with a palette: what every world starts from until it has shapes of its own.
import * as THREE from 'three';
import {Geo,C,M,mix,mul,noise,sat} from '../../gfx/geo.js';
import {mat} from '../../gfx/shade.js';
import {HALF,LANE,CELL,laneX} from '../path.js';
// a block with worn edges: half sizes, a colour for the top, the sides and the deep
export function slab(G,x,y,z,w,h,d,top,side,deep=side,{b=.12,seed=0,u=0}={}){const n=(a,b2,c)=>noise(a*1.7+seed,b2*1.7,c*1.7)-.5,B=Math.min(b,w*.4,h*.6,d*.4);
 const ring=(X,Z,Y,c,ny)=>[[-X,-Z],[X,-Z],[X,Z],[-X,Z]].map(([a,e])=>G.v(x+a,y+Y+n(x+a,Y,z+e)*.06,z+e,Math.sign(a)*(1-ny),ny,Math.sign(e)*(1-ny),mul(c,.94+.14*(n(x+a,9,z+e)+.5)),u+a*.3,e*.3));
 const A=ring(w-B,d-B,h,top,1),E=ring(w,d,h-B,mix(top,side,.35),.45),D=ring(w,d,-h*.2,side,0),F=ring(w*.96,d*.96,-h,deep,0);
 G.q(A[3],A[2],A[1],A[0]);for(const[p,q]of[[A,E],[E,D],[D,F]])for(let i=0;i<4;i++){const j=(i+1)%4;G.q(p[i],p[j],q[j],q[i]);}return G;}
export function ruin(id,mood,P){return(ctx,env)=>{const low=env.quality==='low',M0=mat({shade:1,ROCK:1}),top=C(P.top),side=C(P.side),deep=C(P.deep),trim=C(P.trim),glow=C(P.glow);
 const build=f=>{const G=new Geo();f(G);return G.build();};
 const prefabs={
  tile:{geo:build(G=>slab(G,0,-.45,0,LANE/2+.03,.45,CELL/2-.01,top,side,deep)),mat:M0,cap:600},
  kerb:{geo:build(G=>{slab(G,0,.02,0,.34,.42,CELL/2-.02,trim,side,deep);}),mat:M0,cap:400,cast:true},
  pillar:{geo:build(G=>{slab(G,0,.4,0,.9,.5,.9,trim,side);G.lathe([[.62,.8],[.56,2],[.55,5],[.66,6.2]],{rad:9,c:()=>side,ribs:.04});slab(G,0,6.6,0,.95,.45,.95,trim,side);}),mat:M0,cap:80,cast:true}};
 return{id,mood,prefabs,palette:P,dress(S,put,r,run,K){if(S.kind==='flight')return;K.floor(S,put,run,r,(s,l)=>{put('tile',laneX(l),0,s,{pitch:1});});const[a,b]=K.span(S,run);for(let s=a+1;s<b-(S.turn?HALF*2:0);s+=CELL)for(const e of[-1,1])if(!K.gap(S,s,e<0?0:2))put('kerb',e*(HALF+.1),0,s,{pitch:1});
   for(let s=12;s<S.len-10;s+=14)for(const e of[-1,1])put('pillar',e*6,0,s);},
  dispose(){for(const k in prefabs)prefabs[k].geo.dispose();M0.dispose();}};};}
