// The fork: two huge doors. Through each one sees the light and the land of the world behind it, and its sign burns above it.
import * as THREE from 'three';
import {raw,u} from '../../gfx/shade.js';
import {MOODS} from '../../gfx/moods.js';
import {WORLDS} from '../path.js';
import {C,M,mix,mul,noise,sat,TAU,pts,poly,V,GOLD,INK,slab} from './kit.js';
import {JU,IR,CR,CRD,MA,BL,SH,SEA,LQ,PLUM,WOOD,ROPE,BRASS,HOT,MOSS,MOSD,bk,both,wing,cone,lantern,barrel,stud} from './dangers.js';
import {cry,leafy,ropeOf,hoop} from './kit.js';
import {BEND} from './glow.js';
import {plate,zig} from './items.js';
const {sin,cos,PI}=Math;
export const SIGN=[[.45,1.7,.25],[2.2,.55,.08],[.75,.55,2.2],[.5,1.4,2.2],[.75,1.5,2.0],[2.2,1.05,.2]]; // each world's own light
export const R0=4.2,H0=4.3; // half width of the opening, height of the springing
// the frame: legs and an arch of blocks, dressed by the world
const arch=(G,P,r,w,d,n,jit=0)=>{for(const e of[-1,1])for(let k=0;k<4;k++)bk(G,e*r,.55+k*1.06,0,w*(1+(k%2)*.08),.56,d*(1+(k%2)*.08),P,{seed:k+e});for(let i=0;i<n;i++){const a=(i+.5)/n*PI;G.in(M(cos(a)*r,H0+sin(a)*r,0,0,0,a),q=>bk(q,0,0,0,w*(i===(n>>1)?1.35:1+(i%2)*jit),r*PI/n*.5+.03,d*(1+(i%2)*jit),P,{seed:i}));}};
const inner=(G,c)=>{const p=[[R0-.02,0,.35]];for(let i=0;i<=16;i++){const a=i/16*PI;p.push([cos(a)*(R0-.02),H0+sin(a)*(R0-.02),.35]);}p.push([-R0+.02,0,.35]);G.tube(pts(p),()=>.09,{rad:5,seg:40,cap:false,c:()=>c});for(let i=G.u.length/2-41*6;i<G.u.length/2;i++)G.u[i*2]=2.5;};
export const sign=[
 G=>{for(const a of[-.75,0,.75])G.in(M(0,-.9,0,0,0,-a),q=>{const l=[[0,0],[.42,.55],[.5,1.1],[.3,1.7],[0,2.15],[-.3,1.7],[-.5,1.1],[-.42,.55]].map(p=>[p[0]*(a?.8:1),p[1]*(a?.8:1)]);plate(q,l,-.1,.1+(a?0:.08),mul(SIGN[0],a?.75:1.05),MOSD,1);});},
 G=>{plate(G,[[0,-1],[.55,-.85],[.85,-.3],[.72,.3],[.42,.05],[.45,.75],[.05,1.5],[-.1,.7],[-.4,.95],[-.8,.25],[-.85,-.3],[-.55,-.85]],-.12,.1,SIGN[1],C('#8a1f10'),1);plate(G,[[0,-.85],[.36,-.6],[.4,-.2],[.12,.3],[-.1,-.02],[-.35,.05],[-.4,-.45]],-.2,.2,[2.4,1.8,.6],GOLD,1);},
 G=>{for(const[x,h,r,a]of[[0,2.5,.55,0],[-.55,1.7,.36,.28],[.55,1.6,.36,-.3]])cry(G,x,-1,0,h,r,0,a,mul(SIGN[2],.6),mul(SIGN[2],1.15),1);},
 G=>{both(e=>{for(let i=0;i<5;i++)G.in(M(e*.15,-.5+i*.18,.02*i,0,0,-e*(1.65-i*.27)),q=>q.leaf({len:2-.15*i,wid:.5,seg:3,bend:0,fold:.03,c0:mul(SIGN[3],1),c1:[1.9,2,2.1]}));});for(let i=0;i<G.u.length;i+=2)G.u[i]=2.5;},
 G=>{plate(G,zig(1.75),-.14,.12,SIGN[4],C('#1f4a6a'),1);},
 G=>{G.in(M(0,.1,0,0,0,0,1.9),q=>{q.lathe([[.2,-.5],[.44,-.36],[.56,0],[.44,.36],[.2,.5]],{rad:14,u:2.02,c:(k,a,ny,j)=>mul(SIGN[5],(j%2?.72:1)*(.7+.5*sin(k*PI)))});for(const e of[-1,1])q.in(M(0,e*.53,0),w=>w.lathe([[.25,-.07],[.28,0],[.25,.07],[0,.07]],{rad:10,c:()=>GOLD}));});for(let i=0;i<3;i++)poly(G,[[-.16+i*.13,-1.1],[-.08+i*.13,-1.1],[-.08+i*.13,-1.8],[-.16+i*.13,-1.8]],0,SIGN[5]);}];
export const FRAME=[
 G=>{arch(G,JU,4.95,.72,.8,11,.12);inner(G,SIGN[0]);both(e=>{for(let k=0;k<3;k++)leafy(G,e*(4.9+.2*k),1+k*2.6,.7,9,1.1,MOSD,MOSS);G.tube(pts([[e*6.4,-.3,.4],[e*5.7,3,.9],[e*5.0,6.6,.7],[e*2.6,9.4,.6]]),t=>.36-.22*t,{rad:7,seg:14,c:(t,a,ny)=>mix(WOOD[2],mix(WOOD[0],MOSS,sat(ny)),.6)});});for(let i=0;i<9;i++){const a=(i+.5)/9*PI;leafy(G,cos(a)*4.9,H0+sin(a)*5.2,.4,7,.9,MOSD,i%2?MOSS:GOLD);}},
 G=>{arch(G,IR,4.95,.7,.75,9,.1);inner(G,SIGN[1]);for(let i=0;i<9;i++){const a=(i+.5)/9*PI;cone(G,cos(a)*5.55,H0+sin(a)*5.55,0,.42,1.5,IR[1],BRASS,6,0,a-PI/2);G.in(M(cos(a)*4.95,H0+sin(a)*4.95,.8,PI/2,0,0),q=>q.lathe([[.26,0],[.2,.14],[0,.18]],{rad:8,u:2.02,c:()=>HOT}));}both(e=>{for(let k=0;k<4;k++)G.in(M(e*4.95,.55+k*1.06,.86),q=>q.box(1.2,.16,.12,BRASS));});},
 G=>{arch(G,CRD,4.9,.5,.6,11,.1);inner(G,SIGN[2]);for(let i=0;i<13;i++){const a=(i+.5)/13*PI;cry(G,cos(a)*5.0,H0+sin(a)*5.0,(i%2)*.3-.1,1.5+1.5*noise(i*2.3,4),.42,0,a-PI/2+(noise(i,2)-.5)*.5,CR[0],CR[1]);}both(e=>{for(let k=0;k<4;k++)cry(G,e*(5.1+.3*(k%2)),k*1.1-.2,.3,2.2,.42,0,-e*(.25+.2*(k%3)),CR[0],CR[1]);});},
 G=>{arch(G,MA,4.95,.6,.7,13,.06);inner(G,SIGN[3]);both(e=>{wing(G,e*4.6,4.6,.3,e,2.6,GOLD,[1.1,1.1,1.1],8);bk(G,e*4.95,.2,0,1.0,.3,1.0,BL);bk(G,e*4.95,4.4,.05,.95,.22,.9,BL);});for(let i=0;i<7;i++){const a=(i+.5)/7*PI;G.in(M(cos(a)*4.95,H0+sin(a)*4.95,.72,PI/2,0,0),q=>q.lathe([[.32,0],[.26,.16],[0,.2]],{rad:9,c:()=>GOLD}));}},
 G=>{arch(G,SEA,4.95,.62,.72,11,.08);inner(G,SIGN[4]);both(e=>{G.tube(pts([[e*5.9,-.4,.5],[e*5.9,4,.6],[e*5.3,8.6,.4]]),t=>.3-.12*t,{rad:8,seg:8,c:(t,a,ny)=>mix(SH[2],SH[0],sat(.4+t))});for(let k=0;k<5;k++)hoop;for(let k=0;k<4;k++)ropeOf(G,[e*5.9,2+k*1.6,.7],[e*4.4,2.6+k*1.6,.8],.09,ROPE,.1);barrel(G,e*6.9,-.1,.4,.6,1.4);});G.tube(pts([[-6.1,8.0,.5],[-3,9.6,.6],[0,10,.6],[3,9.6,.6],[6.1,8.0,.5]]),()=>.2,{rad:7,seg:14,c:(t)=>mul(ROPE,.8+.3*((t*30|0)%2))});},
 G=>{arch(G,PLUM,4.95,.55,.65,11,.05);inner(G,SIGN[5]);const S=14,W=7.4,Y=x=>9.3+1.3*Math.pow(Math.abs(x)/W,2.4);for(const k of[0]){const a=[],b=[],d=[];for(let i=0;i<=S;i++){const x=-W+2*W*i/S;a.push(G.v(x,Y(x),1.3,0,.6,.8,mul(LQ[0],i%2?.85:1.1)));b.push(G.v(x*.93,Y(x)+.95,0,0,1,.1,LQ[0]));d.push(G.v(x,Y(x),-1.3,0,.6,-.8,LQ[1]));}for(let i=0;i<S;i++){G.q(a[i],a[i+1],b[i+1],b[i]);G.q(b[i],b[i+1],d[i+1],d[i]);G.q(d[i],d[i+1],a[i+1],a[i]);}G.tube(pts(Array.from({length:11},(_,i)=>{const x=-W+2*W*i/10;return[x,Y(x),1.32];})),()=>.13,{rad:6,seg:20,c:()=>GOLD});}both(e=>{for(let k=0;k<3;k++)lantern(G,e*(6.2),7.4-k*1.9,.7,1.25,[2.1,.75,.15],[2.1,1.2,.35]);G.in(M(e*6.2,6.2,.7),q=>q.box(.06,6.4,.06,GOLD));});}];
// the picture in the door. x0: world, seed, how awake, -
export const doorGeo=()=>{const g=new THREE.PlaneGeometry(R0*2,H0+R0,1,1);g.translate(0,(H0+R0)/2,0);return g;};
export function doorMat(){const arr=k=>WORLDS.map(w=>new THREE.Color(MOODS['d.'+w][k]));
 return raw(`attribute vec4 x0;uniform vec3 uCam;uniform vec2 uBend;varying vec2 p;varying vec3 e;varying vec4 vA;void main(){p=position.xy;vA=x0;mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vec3 d=normalize(w.xyz-uCam);e=vec3(dot(d,normalize(m[0].xyz)),dot(d,normalize(m[1].xyz)),abs(dot(d,normalize(m[2].xyz))));${BEND}gl_Position=projectionMatrix*viewMatrix*w;}`,
`uniform float uT;uniform sampler2D uPaint;uniform vec3 T[6],D[6],H[6],S[6],K[6];varying vec2 p;varying vec3 e;varying vec4 vA;
float n1(float x){return texture2D(uPaint,vec2(x,.37)).r;}
float tri(float x){return abs(fract(x)-.5)*2.;}
void main(){float r=p.y<${H0.toFixed(1)}?abs(p.x):length(p-vec2(0.,${H0.toFixed(1)}));if(r>${R0.toFixed(1)})discard;int i=int(vA.x+.5);vec3 top=T[0],mid=D[0],hor=H[0],sun=S[0],k=K[0];for(int j=1;j<6;j++)if(j==i){top=T[j];mid=D[j];hor=H[j];sun=S[j];k=K[j];}
 vec2 q=vec2(p.x/4.2,p.y/8.5);vec2 par=e.xy/max(e.z,.35);float t=uT;vec2 f=q+par*vec2(.22,.1); // the far land slides behind the frame
 float y=f.y;vec3 c=mix(hor*1.25,mid*1.15,smoothstep(.28,.62,y));c=mix(c,top*1.1,smoothstep(.6,1.05,y));vec2 sd=f-vec2(-.12,.5);sd.y*=2.;float sl=length(sd);c+=sun*(.9*smoothstep(.2,.15,sl)+.55*pow(max(0.,1.-sl),3.));
 for(int L=0;L<3;L++){float z=float(L);vec2 g=q+par*vec2(.18-.06*z,.08-.02*z);float x=g.x*(1.5-.25*z)+z*3.7+vA.y;float h=.3-.07*z,lit=0.;
  if(i==0)h+=.16*n1(x*.35)+.1*pow(tri(x*1.3+z*.3),.6)+.05*n1(x*2.);
  else if(i==1){h+=.34*pow(1.0001-tri(x*.55+.5),1.5)*(1.-.25*z)+.05*n1(x*1.3);lit=step(1.,z)*smoothstep(.62,.7,texture2D(uPaint,g*vec2(.9,.35)+vec2(0.,t*.03)).r);}
  else if(i==2){float a=x*2.4;h+=.36*pow(max(0.,1.-tri(a)*1.25),.8)*(.4+.8*fract(sin(floor(a+.0)*17.3+z)*43.7));lit=.35*step(.72,fract(a*2.+g.y*3.));}
  else if(i==3){h+=.14*n1(x*.5+t*.006)-.06;h+=.1*sqrt(max(0.,1.-pow(tri(x*1.2)*1.1,2.)));}
  else if(i==4)h+=.12*pow(1.0001-tri(x*.9+t*.12*(1.+z)),2.)+.06*sin(x*7.+t*(1.+z))*.4;
  else{float a=x*2.2,b=fract(sin(floor(a)*12.9+z*7.)*437.5);h+=.08+.3*b-.1*tri(a);vec2 wn=fract(vec2(a*4.,g.y*16.));lit=step(.35,wn.x)*step(wn.x,.7)*step(.3,wn.y)*step(wn.y,.75)*step(.45,fract(sin(dot(floor(vec2(a*4.,g.y*16.)),vec2(12.9,78.2)))*437.5));}
  float m=smoothstep(h+.012,h-.012,g.y);vec3 far=mix(hor,mid,.55),nr=mix(top,k*.25,.45)*.5;vec3 lc=mix(far*.8,nr,(z+1.)/3.);if(i==3)lc=mix(vec3(.62,.8,1.),vec3(1.1),smoothstep(h-.25,h,g.y))*(.75+.12*z);lc+=k*smoothstep(h-.05,h,g.y)*.35;lc=mix(lc,k*1.3,lit*.8);c=mix(c,lc,m);}
 if(i==4){float fl=step(.93,fract(t*.31+vA.y))*step(.4,fract(t*9.));c+=vec3(.5,.7,.9)*fl;}
 // the skin of the door: light that runs round the rim and slow rings
 float ed=smoothstep(2.6,4.2,r);vec2 dn=(p-vec2(0.,4.))/max(length(p-vec2(0.,4.)),.01);float sw=texture2D(uPaint,dn*(.34+.05*r)+vec2(t*.05,-t*.09)).r;c+=k*(pow(max(ed,0.),2.6)*1.5+ed*smoothstep(.5,.72,sw)*1.2);c+=k*.12*smoothstep(.06,.0,abs(fract(r*.24-t*.35)-.5));gl_FragColor=vec4(c*(1.+vA.z*.6),1.);}`,
 {T:u(arr('top')),D:u(arr('mid')),H:u(arr('hor')),S:u(arr('sun')),K:u(SIGN.map(s=>new THREE.Vector3(...s)))},{side:THREE.DoubleSide});}
