// The things in the games: fruit with wings, a sock, an egg, clouds. Modelled in code, like everything here.
import * as THREE from 'three';
import {Geo,C,M,mix,mul,sat,sm,noise} from '../gfx/geo.js';
const V=THREE.Vector3,TAU=Math.PI*2,{sin,cos}=Math;
const L=(G,x,y,z,r,c,o={})=>G.in(M(x,y,z,o.rx||0,o.ry||0,o.rz||0),q=>q.lump({r:Array.isArray(r)?r:[r,r,r],d:o.d??3,amp:o.amp||0,f:o.f||1.4,c:typeof c==='function'?c:()=>c}));
const tube=(G,p,r,c,rad=8,seg=9)=>G.tube(p.map(a=>new V(...a)),r,{rad,seg,c:typeof c==='function'?c:()=>c,uv:[0,0]});
const stalk=G=>{tube(G,[[0,.26,0],[.02,.36,0],[.07,.45,.01]],()=>.022,C('#7a5230'),6,4);G.in(M(.05,.38,0,.2,0,-1.1),q=>q.leaf({len:.26,wid:.17,seg:4,bend:.3,c0:C('#2f9440'),c1:C('#8fe05a')}));};
// a smooth outline through a few points
const fine=(p,n=4)=>{const o=[],g=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)];for(let j=0;j<n;j++)o.push([Math.max(0,g(a[0],b[0],c[0],d[0],j/n)),g(a[1],b[1],c[1],d[1],j/n)]);}o.push(p[p.length-1]);return o;};
const shade=(a,b)=>(t,ny,e)=>mix(C(a),C(b),sat(t*.75+.25*(e[2]||0)));
export const FRUIT={
 apple:{c:'#ff4338',make(G){G.lathe(fine([[0,-.22],[.12,-.27],[.24,-.2],[.32,-.02],[.3,.14],[.2,.26],[.08,.27],[0,.21]]),{rad:36,c:(k,a)=>mix(C('#c8202c'),C(sin(a*2+1)>.4?'#ff7a4a':'#ff4a3a'),k)});stalk(G);}},
 orange:{c:'#ff9a2a',make(G){L(G,0,0,0,[.3,.29,.3],shade('#e8700f','#ffb23e'));stalk(G);}},
 banana:{c:'#ffd93b',make(G){tube(G,[[-.32,.2,0],[-.2,-.05,0],[.03,-.16,0],[.27,-.05,0],[.36,.14,0]],t=>.03+.105*Math.pow(sin(Math.PI*Math.min(1,t*.94+.03)),.6),t=>t<.05||t>.95?C('#6b4a22'):mix(C('#ffc21a'),C('#ffe75c'),sin(t*3)),10,18);}},
 berry:{c:'#7a5cff',make(G){for(let i=0;i<14;i++){const y=1-1.9*(i+.5)/14,a=i*2.4,q=Math.sqrt(Math.max(0,1-y*y));L(G,cos(a)*q*.19,y*.22,sin(a)*q*.19,.105,shade('#4a2fc4','#9a7dff'),{d:1});}stalk(G);}},
 pear:{c:'#a6d93a',make(G){G.lathe(fine([[0,-.3],[.16,-.29],[.28,-.16],[.28,-.02],[.18,.14],[.13,.26],[.07,.32],[0,.32]]),{rad:36,c:k=>mix(C('#7fb81f'),C('#d8f06a'),k)});stalk(G);}},
 strawberry:{c:'#ff3b5c',make(G){G.lathe(fine([[0,-.34],[.08,-.29],[.2,-.12],[.27,.06],[.24,.2],[.1,.25],[0,.24]]),{rad:36,c:k=>mix(C('#d81840'),C('#ff5a6e'),k)});const PR=[[-.34,0],[-.29,.08],[-.2,.155],[-.12,.2],[-.03,.243],[.06,.27],[.13,.262],[.2,.24]];for(let i=0;i<46;i++){const y=-.28+.46*(i+.5)/46,a=i*2.4;let k=0;while(PR[k+1][0]<y)k++;const r=PR[k][1]+(PR[k+1][1]-PR[k][1])*(y-PR[k][0])/(PR[k+1][0]-PR[k][0]);L(G,cos(a)*r*1.02,y,sin(a)*r*1.02,[.014,.022,.014],C('#ffe58a'),{d:1});}for(let i=0;i<6;i++)G.in(M(0,.275,0,0,i/6*TAU,0).multiply(M(0,0,0,1.62)),q=>q.leaf({len:.27,wid:.16,seg:3,bend:.2,c0:C('#2f9440'),c1:C('#7fd84f')}));}},
 melon:{c:'#4fc04a',make(G){L(G,0,0,0,[.36,.31,.33],(t,ny,e)=>{const a=Math.atan2(e[2],e[0]),s=sm(.15,.5,sin(a*7+noise(e[1]*6,a*3,1)*2.2));return mix(C('#1e7a34'),C('#8fdc5e'),s);},{d:9});}},
 grape:{c:'#c04adf',make(G){const P=[[0,-.3],[-.09,-.18],[.09,-.18],[-.17,-.04],[0,-.05],[.17,-.04],[-.1,.1],[.1,.1],[-.2,.12],[.2,.12]];for(const[x,y]of P)for(const z of[-.06,.07])L(G,x,y,z,.105,shade('#7a1fa8','#e07aff'),{d:1});stalk(G);}},
 chili:{c:'#ff3a1f',make(G){tube(G,[[-.24,.2,0],[-.05,.1,0],[.12,-.06,0],[.2,-.32,0]],t=>.13*(1-t*.82),t=>mix(C('#ff5a2a'),C('#c81414'),t),12,14);L(G,-.25,.21,0,[.13,.07,.12],C('#3fae4c'),{rz:.6});tube(G,[[-.27,.24,0],[-.34,.36,0],[-.3,.45,0]],()=>.03,C('#2f8a3a'),6,4);}},
 sock:{c:'#8fb8c8',make(G){const st=t=>(Math.floor(t*11)%2?C('#f6f1e4'):C('#58a6c8'));tube(G,[[-.06,.34,0],[-.06,.08,0],[-.04,-.12,0],[.1,-.24,0],[.3,-.25,0]],t=>.125+(t>.55?.02:0)-(t>.92?.05:0),t=>t>.9||t<.08?C('#ff7a5c'):st(t),14,24);L(G,.09,-.19,.13,[.055,.05,.02],C('#f7c948'),{d:1});}}};
export const GOOD=['apple','orange','banana','berry','pear','strawberry','melon','grape'];
const cache=new Map();export const keep=(k,f)=>{let v=cache.get(k);if(!v)cache.set(k,v=f());return v;};
export const toy=()=>keep('toy',()=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:0,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float rf=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.6);outgoingLight+=(diffuseColor.rgb*.5+.12)*rf;\n#include <opaque_fragment>');};return m;});
export const mesh=(g,m=toy(),cast=true)=>{const o=new THREE.Mesh(g,m);o.layers.set(1);o.castShadow=cast;return o;};
export const geo=(k,f)=>keep('g'+k,()=>{const G=new Geo();f(G);return G.build();});
const wing=()=>geo('wing',G=>{for(let i=0;i<4;i++)G.in(M(0,0,0,0,0,-.55-i*.33),q=>L(q,0,.2-.02*i,0,[.07,.2-.024*i,.02],mix(C('#ffffff'),C('#cfe6ff'),i*.25),{d:1}));});
export function makeFruit(k){const g=new THREE.Group(),b=mesh(geo('fr.'+k,FRUIT[k].make));g.add(b);const w=[1,-1].map(s=>{const m=mesh(wing(),toy(),false);m.position.set(s*.2,.1,-.12);m.scale.set(s,1,1);g.add(m);return m;});
 g.userData={k,body:b,wings:w,flap(t){const a=.55*sin(t);w[0].rotation.set(0,-.35+a*.5,a);w[1].rotation.set(0,.35-a*.5,-a);}};return g;}
export const egg=c=>{const g=new THREE.Group(),DOT=Array.from({length:22},(_,i)=>{const y=1-2*(i+.5)/22,q=Math.sqrt(1-y*y),a=i*2.4;return[cos(a)*q,y,sin(a)*q,.17+.09*((i*7)%5)/4];});
 const sh=top=>geo('egg'+top+c,G=>{const P=[];for(let i=0;i<=18;i++){const an=top?i/18*Math.PI/2:(i/18-1)*Math.PI/2;P.push([cos(an)*.52,(an>0?sin(an)*.78:sin(an)*.56)+.56]);}G.lathe(P,{rad:72,c:(k,a)=>{const an=top?k*Math.PI/2:(k-1)*Math.PI/2,x=cos(a)*cos(an),y=sin(an),z=sin(a)*cos(an);let d=9;for(const[u,v,w,r]of DOT)d=Math.min(d,Math.hypot(x-u,y-v,z-w)-r);return mix(C(c),mix(C('#fff1d8'),C('#fffdf6'),sat(y*.5+.5)),sm(-.05,.06,d));}});});
 // cracks: from the middle outwards, one more with each tap
 const cr=[0,1,2].map(n=>{const m=mesh(geo('crack'+n,G=>{const z=(a,y)=>{const an=Math.asin(Math.max(-1,Math.min(1,(y-.56)/(y>.56?.78:.56)))),r=.527*cos(an);return[sin(a)*r,y,cos(a)*r];},line=(l,r)=>tube(G,l.map(p=>z(...p)),t=>r*(1-.6*Math.abs(t*2-1)),C('#5a3a3a'),6,l.length*4);if(n===0)line([[-.35,.6],[-.18,.5],[-.05,.64],[.1,.5],[.28,.62]],.02);if(n===1){line([[-1.1,.55],[-.9,.64],[-.7,.5],[-.5,.62],[-.35,.6]],.018);line([[.28,.62],[.45,.5],[.65,.63],[.85,.5],[1.1,.6]],.018);line([[-.05,.64],[.03,.78],[-.06,.9]],.015);}if(n===2){line([[.03,.78],[.18,.9],[.12,1.04]],.014);line([[-.18,.5],[-.28,.36],[-.2,.24]],.015);line([[.45,.5],[.4,.36],[.52,.26]],.014);line([[-.5,.62],[-.55,.78],[-.42,.92]],.014);}}),toy(),false);m.visible=false;g.add(m);return m;});
 const lo=mesh(sh(0)),hi=mesh(sh(1));g.add(lo,hi);g.userData={lo,hi,cr};return g;};
const lerp2=(a,b,t)=>a+(b-a)*t;
export const cloudGeo=()=>geo('cloud',G=>{for(const[x,y,R]of[[0,.3,1],[-1.05,.05,.72],[1.1,.08,.78],[-1.9,-.14,.46],[1.95,-.12,.5],[.45,.7,.62],[-.5,.66,.5]])L(G,x,y,((x*7)%1)*.3,[R,R*.72,R*.6],(t,ny)=>mix([.62,.76,.95],[1.05,1.05,1.05],sat(t*1.3)),{d:2});});
export const parachute=()=>geo('para',G=>{G.in(M(0,.55,0),q=>q.lathe([[.62,-.02],[.6,.05],[.45,.24],[.24,.36],[0,.4]],{rad:16,c:(k,a,ny,j)=>j%4<2?C('#ff7a5c'):C('#ffe9c4')}));for(let i=0;i<4;i++){const a=i/4*TAU+.4;tube(G,[[cos(a)*.6,.54,sin(a)*.6],[0,0,0]],()=>.012,C('#fff3d8'),4,2);}});
