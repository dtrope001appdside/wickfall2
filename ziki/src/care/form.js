// How care changes Ziki: a crest from the food, a back from the soap, a tail tip from the toy, lights from the dream, drops from the water.
// createForm(ziki,ctx,style,bones,bind) hangs them on Ziki's own bones, so they come along in every pose and in every game.
// It follows save.data.care.form by itself. bump(part): that part grows anew, with a spring. Built when first worn, one drawing call for each part.
import * as THREE from 'three';
import {Geo,C,mix} from '../gfx/geo.js';
import {clamp} from '../core/util.js';
const {sin,cos,PI}=Math,V=(x,y,z=0)=>new THREE.Vector3(x,y,z),IN=(x,y,z,rx,ry,rz,s=1)=>new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0,'YXZ')),new THREE.Vector3(s,s,s));
const ball=(g,x,y,z,r,c,d=2)=>g.in(IN(x,y,z),g=>g.lump({r:[r,r,r],d,amp:0,c:t=>mix(C(c),[1,1,1],t*.12)}));
const stem=(g,p,r,c)=>g.tube(p,t=>r*(1-.35*t),{rad:7,seg:8,c:()=>C(c)});
const both=f=>{f(1);f(-1);};
// a flat shape that is seen from both sides
const plate=(g,m,name,size,c0,c1)=>{g.in(m,g=>g.shape(name,{c0:C(c0),c1:C(c1),size,cup:.12,bend:.12}));};
const HEAD={
 berry:g=>both(s=>{stem(g,[V(0,-.03,s*.03),V(-.03,.10,s*.07),V(.03,.21,s*.12)],.017,'#2f8f55');const X=.035,Y=.25,Z=s*.125;for(const[n,y,r]of[[4,.036,.026],[6,.0,.046],[4,-.034,.028]])for(let k=0;k<n;k++){const a=k/n*PI*2+y*20;ball(g,X+cos(a)*r,Y+y,Z+sin(a)*r,.027,k%2?'#ff4f86':'#d81f5c',1);}for(let k=0;k<5;k++)g.in(IN(X,Y+.05,Z,1.1,k/5*PI*2,0),g=>g.leaf({len:.07,wid:.03,seg:2,fold:.1,bend:.2,c0:C('#2f9f4a'),c1:C('#a4e35c')}));}),
 chilli:g=>{for(const[x,h,z]of[[.03,.17,.055],[.03,.17,-.055],[-.05,.24,0],[-.13,.17,0]])g.tube([V(x,-.03,z*.7),V(x-.05,h*.5,z*1.3),V(x+.01,h,z*1.5)],t=>.044*(1-t)**.7+.004,{rad:8,seg:8,c:t=>mix(C('#e8281c'),C('#ffd23f'),t*t)});},
 melon:g=>{for(let i=0;i<7;i++){const a=(i/6-.5)*2.5;for(const k of[0,1])g.in(IN(-.05-k*.045,-.04,sin(a)*.07,a,0,.72+.34*k,1),g=>g.leaf({len:.27-.05*Math.abs(a)*.6-k*.03,wid:.12,seg:4,fold:.16,bend:.35,c0:C(k?'#1fa04e':'#ff3f62'),c1:C(k?'#a8f04a':'#ff8a98')}));}},
 carambola:g=>{for(const[z,h,r]of[[0,.23,.185],[.12,.15,.135],[-.12,.15,.135]]){stem(g,[V(-.02,-.04,z*.6),V(-.03,h*.6,z)],.020,'#d9942b');plate(g,IN(-.03,h*.6-.01,z,z*-2.2,PI/2,0),'star',r,'#ffb020','#fff08a');}}
};
const BACK={
 petal:g=>both(s=>{for(const[a,l,c]of[[.15,.33,'#ff3f8c'],[.55,.35,'#ffa6cc'],[.95,.34,'#ff3f8c'],[1.35,.30,'#ffa6cc'],[1.75,.24,'#ff3f8c']])g.in(IN(-.02,0,s*.05,s*(PI/2-.62),0,0),g=>g.in(IN(0,0,0,0,0,a*(1)),g=>g.leaf({len:l,wid:l*.46,seg:5,fold:.1,bend:.25,c0:C('#ffe27a'),c1:C(c)})));}),
 shell:g=>{for(const[x,y,r]of[[.13,-.035,.085],[.02,.0,.115],[-.11,-.01,.105],[-.22,-.06,.08]])g.in(IN(x,y,0,0,0,.12),g=>g.lathe([[r*1.05,-.05],[r*1.05,0],[r*.84,r*.54],[r*.46,r*.92],[.004,r*1.1]],{rad:22,ribs:.10,c:(t,a)=>mix(mix(C('#ffe2b0'),C('#fffaf0'),t),C('#12a3ad'),Math.floor(a/(PI*2)*22+.5)%2?.0:.9)}));},
 crystal:g=>{for(const[x,h,z,l]of[[.14,.15,.03,-.1],[.05,.24,-.03,.05],[-.04,.29,.03,.15],[-.13,.22,-.03,.3],[-.21,.15,.02,.45]])g.in(IN(x,-.05,z,z*4,.4,l),g=>g.lathe([[.036,0],[.047,h*.62],[.003,h]],{rad:5,c:(t,a)=>mix(C(a>3?'#5b6cff':'#38c6ff'),C('#e6fbff'),t)}));},
 feather:g=>both(s=>{for(let i=0;i<5;i++)g.in(IN(-.02-.03*i,.01,s*.05,s*(PI/2-.75),0,0),g=>g.in(IN(0,0,0,0,0,.25+i*.27),g=>g.leaf({len:.44-.055*i,wid:.105,seg:5,fold:.08,bend:.2,c0:C('#6fb4ea'),c1:C(['#2ad0c0','#3ba6ff','#6a7bff','#9a6bff','#d070ff'][i])})));})
};
// built round the tip, which is the origin; the tail points to -x
const TAIL={
 ball:g=>{const P=['#ff4a3a','#fff4dc','#ffc42e','#fff4dc','#2f9bff','#fff4dc'],n=24,m=12,q=(i,j)=>{const b=i/m*PI,a=j/n*PI*2;return[sin(b)*cos(a),sin(b)*sin(a),cos(b)];};g.in(IN(-.03,0,0,.5,0,0),g=>{for(let i=0;i<m;i++)for(let j=0;j<n;j++){const c=C(i<1||i>=m-1?'#ff4a3a':P[Math.floor(j/4)%6]);g.q(...[q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)].map(([x,y,z])=>g.v(x*.098,y*.098,z*.098,x,y,z,c)));}});},
 kite:g=>{const P=[[0,.19,'#ffc42e'],[.14,.03,'#2fb8a0'],[0,-.18,'#2f86ff'],[-.14,.03,'#ff4a5c']],m=[0,.02];for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4],c=C(a[2]);for(const z of[.012,-.012]){const q=[g.v(m[0]-.03,m[1],z*1.6,0,0,z,c),g.v(a[0]-.03,a[1],z*.3,0,0,z,c),g.v(b[0]-.03,b[1],z*.3,0,0,z,c)];z>0?g.t(q[0],q[2],q[1]):g.t(q[0],q[1],q[2]);}}/* the same kite as in the hand: spars, a string to the tail and three bows */for(const z of[.022,-.022])for(const[a,b]of[[P[0],P[2]],[P[1],P[3]]])g.tube([V(a[0]-.03,a[1],z),V(b[0]-.03,b[1],z)],()=>.007,{rad:5,seg:2,c:()=>C('#8a5230')});g.tube([V(.10,-.07,0),V(.05,-.03,.02),V(-.03,.02,.02)],()=>.006,{rad:5,seg:4,c:()=>C('#fff4dc')});for(let i=0;i<3;i++)both(s=>g.in(IN(-.03+.02*sin(i*2),-.20-i*.045,0,0,0,s*1.57),g=>g.leaf({len:.05,wid:.034,seg:2,fold:.1,bend:.1,c0:C('#fff4dc'),c1:C(['#ff4a5c','#ffc42e','#2f86ff'][i])})));},
 wheel:g=>{const c=['#ff4f6e','#ffd23f','#2fc07a','#3d7bff','#a06bff'];for(let i=0;i<5;i++)g.in(IN(0,0,0,0,0,i/5*PI*2),g=>g.leaf({len:.20,wid:.15,seg:3,fold:.35,bend:.1,c0:mix(C(c[i]),[1,1,1],.18),c1:C(c[i])}));ball(g,0,0,0,.042,'#ffc23a',1);},
 lamp:g=>{g.lathe([[.02,-.095],[.062,-.08],[.082,-.02],[.074,.04],[.03,.075]],{rad:28,ribs:.035,c:t=>mix(C('#ff7a1a'),C('#ffc83a'),sin(t*PI)*.8)});for(const s of[1,-1])g.lathe([[.045,s*.075],[.05,s*.09],[.012,s*.108]],{rad:16,c:()=>C('#7a2f1c')});}
};
const AIR={
 stars:[g=>g.shape('star',{c0:C('#ffd23f'),c1:C('#fff6c0'),size:.10,cup:0,bend:0}),7],
 sea:[g=>g.in(IN(0,0,0,0,0,0,1.45),g=>{/* little fish, as in the dream */g.lump({r:[.062,.040,.022],d:2,amp:0,c:t=>mix(C('#1f7be0'),C('#5fd4ff'),t)});g.in(IN(-.055,0,0,0,0,2.5),g=>g.leaf({len:.06,wid:.045,seg:2,fold:0,bend:0,c0:C('#ff9a3a'),c1:C('#fff0b0')}));g.in(IN(-.055,0,0,0,0,-2.5),g=>g.leaf({len:.06,wid:.045,seg:2,fold:0,bend:0,c0:C('#ff9a3a'),c1:C('#fff0b0')}));ball(g,.036,.012,.019,.009,'#1a1430',1);ball(g,.036,.012,-.019,.009,'#1a1430',1);}),6],
 wings:[g=>both(s=>g.in(IN(0,0,0,0,s*.7,-s*1.0),g=>g.leaf({len:.16,wid:.13,seg:3,fold:0,bend:0,c0:C('#ffc0ee'),c1:C('#a98cff')}))),6],
 snow:[g=>{for(let i=0;i<3;i++)g.in(IN(0,0,0,0,0,i*PI/3),g=>g.leaf({len:.08,wid:.026,seg:2,fold:0,bend:0,c0:[1,1,1],c1:C('#bfeaff')}).in(IN(0,0,0,0,0,PI),g=>g.leaf({len:.08,wid:.026,seg:2,fold:0,bend:0,c0:[1,1,1],c1:C('#bfeaff')})));},10]};
const DEW={aqua:['#19b8e8','#d6fbff'],gold:['#ffb01f','#fff3b0'],rose:['#ff4f93','#ffe0ee']};
// where the parts sit, in the space of the sculpted body (a pose at rest)
const SEAT={little:{head:[.125,.705,1.12],back:[-.05,.625,1.0],tail:1.75,air:[-.02,.52,.62],dew:[[.24,.42,.165],[.15,.47,.182],[.05,.50,.198],[-.05,.505,.207],[-.15,.485,.197],[-.24,.44,.165]]},
 wild:{head:[.07,.80,1.05],back:[-.06,.615,1.0],tail:1.6,air:[-.02,.60,.72],dew:[[.27,.47,.108],[.17,.50,.128],[.06,.52,.139],[-.05,.52,.14],[-.16,.51,.13],[-.27,.48,.112]]}};
const CHEST=1,HIP=0,HEADB=2,TAILB=18,LAST=15,geos=new Map();let mats=null;
const geo=(k,f)=>{let g=geos.get(k);if(!g){const b=new Geo();f(b);geos.set(k,g=b.build());}return g;};
// solid: lit like the body, with a little light of its own colour, so that the parts stay bright on the side away from the sun. k: how much
const own=(m,k)=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=vColor.rgb*${k};`);};m.customProgramCacheKey=()=>'care'+k;return m;};
const material=()=>mats||=(o=>({solid:own(new THREE.MeshStandardMaterial({...o,roughness:.5}),'.3'),lamp:own(new THREE.MeshStandardMaterial({...o,roughness:.7}),'.4'),air:new THREE.MeshBasicMaterial({...o,transparent:true,opacity:.95})}))({vertexColors:true,side:THREE.DoubleSide});
export function createForm(ziki,ctx,style,bones,bind){
 const S=SEAT[style]||SEAT.little,worn={},grow={},big={},wob=[0,0];let T=0,sig='',last=0;const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=V(0,0),sc=V(1,1,1);
 const layer=o=>{if(ctx?.gfx?.scene)o.layers.set(1);else o.layers.enable(1);o.frustumCulled=false;return o;};
 const hang=(b,at,o)=>{o.position.set(at[0]-bind[b][0],at[1]-bind[b][1],(at[2]||0)-bind[b][2]);bones[b].add(o);return o;};
 function drop(part){const o=worn[part];if(!o)return;for(const x of o)x.removeFromParent();delete worn[part];}
 function put(part,id){drop(part);const M=material(),K=style+part+id;let l=null;
  if(part==='head'&&Object.hasOwn(HEAD,id))l=[hang(HEADB,S.head.slice(0,2),layer(new THREE.Mesh(geo(part+id,HEAD[id]),M.solid)))];
  else if(part==='back'&&Object.hasOwn(BACK,id))l=[hang(CHEST,S.back.slice(0,2),layer(new THREE.Mesh(geo(part+id,BACK[id]),M.solid)))];
  else if(part==='tail'&&Object.hasOwn(TAIL,id)){const o=layer(new THREE.Mesh(geo(part+id,TAIL[id]),id==='lamp'?M.lamp:M.solid));bones[TAILB+LAST].add(o);o.position.set(id==='lamp'||id==='kite'?-.13:-.07,id==='lamp'?-.11:id==='kite'?.07:0,0);l=[o];}
  else if(part==='dew'&&Object.hasOwn(DEW,id)){const g=(from,to,b)=>geo(K+from,g=>{for(const[x,y,z]of S.dew.slice(from,to))both(s=>g.in(IN(x-bind[b][0],y-bind[b][1],s*z-bind[b][2]),g=>g.lump({r:[.044,.044,.024],d:1,amp:0,c:t=>mix(C(DEW[id][0]),C(DEW[id][1]),t)})));});l=[[0,3,CHEST],[3,6,HIP]].map(([a,b,c])=>{const o=layer(new THREE.Mesh(g(a,b,c),M.air));bones[c].add(o);return o;});}
  else if(part==='air'&&Object.hasOwn(AIR,id)){const[f,n]=AIR[id],o=layer(new THREE.InstancedMesh(geo(part+id,f),M.air,n));o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);hang(CHEST,S.air.slice(0,2),o);bones[CHEST].remove(o);ziki.root.add(o);o.position.set(...S.air.slice(0,2),0);l=[o];o.userData={id,n};}
  if(l)worn[part]=l;}
 function follow(){const f=ctx?.save?.data?.care?.form,s=f?`${f.head}|${f.back}|${f.tail}|${f.air}|${f.dew}`:'';if(s===sig)return;const was=sig.split('|');sig=s;['head','back','tail','air','dew'].forEach((k,i)=>{if((f?.[k]||'undefined')!==(was[i]||'undefined'))f?.[k]?put(k,f[k]):drop(k);});}
 return{
  bump(part){follow();grow[part]=[.02,7];big[part]=1.7;},
  // something else that shall go along with the body, at a place [x,y,z] of the sculpted body: head, chest or hip carries it
  hang([x,y,z],o){return hang(x>.28?HEADB:x>-.05?CHEST:HIP,[x,y,z],o);},
  // for looking at one part by itself
  get parts(){return worn;},
  update(dt){T+=dt;follow();if(!sig)return;const move=ctx?.reduced?.25:1;
   // a loose thing on the head and the back answers to the speed of the body
   const y=bones[HEADB].position.y,v=dt>0?clamp((y-last)/dt,-3,3):0;last=y;const h=Math.min(dt,.034);wob[1]+=(-wob[0]*150-wob[1]*9-v*22)*h;wob[0]=clamp(wob[0]+wob[1]*h,-.5,.5);
   for(const k in worn){let g=1;const s=grow[k];if(s){s[1]+=((1-s[0])*130-s[1]*9)*h;s[0]=Math.max(.02,s[0]+s[1]*h);g=s[0];if(Math.abs(1-g)<.004&&Math.abs(s[1])<.02)delete grow[k];}if(big[k]>0){/* what is new is larger for a moment */big[k]-=dt;g*=1+.35*Math.sin(clamp(big[k]/1.7)*PI);}
    for(const o of worn[k]){
     if(k==='head'){let hat=false;for(const c of bones[HEADB].children)if(c!==o&&c.visible&&c.isGroup&&!c.userData.care)hat=true;o.visible=!hat;/* what a child has brought home sits there now */o.scale.setScalar(S.head[2]*g);o.rotation.z=(wob[0]*.5+.04*sin(T*2.1))*move;}
     else if(k==='back'){const f=(id=>id==='petal'||id==='feather')(sig.split('|')[1]);o.scale.set(S.back[2]*g,S.back[2]*g*(f?1+(.12*sin(T*3.2)+wob[0]*.8)*move:1),S.back[2]*g);}
     else if(k==='tail'){o.scale.setScalar(S.tail*g);const id=sig.split('|')[2];if(id==='wheel')o.rotation.set(0,.6,T*3*move);else if(id==='kite')o.rotation.x=.4*sin(T*2.6)*move;}
     else if(k==='dew')o.scale.setScalar(1);
     else if(k==='air'){const{id,n}=o.userData,R=S.air[2];for(let i=0;i<n;i++){const a=i/n*PI*2+T*(id==='wings'?.55:.32)*move,up=id==='sea'||id==='snow'?((T*(id==='sea'?.10:-.16)*move+i*.37)%1+1)%1*1.0-.45:.20*sin(T*.9*move+i*1.9),fade=id==='sea'||id==='snow'?sin(clamp((up+.45)/1)*PI):1;
       p.set(cos(a)*R*(1+.12*sin(i*5)),up+(id==='sea'?.5*Math.max(0,sin(a)):0)/* over the face, never across it */,sin(a)*R*.85);e.set(0,id==='wings'?-a:id==='sea'?-a-PI/2:0,id==='stars'?sin(T+i)*.4*move:id==='snow'?T*.7*move+i:0);q.setFromEuler(e);const z=g*(.72+.4*((i*7)%5)/4)*Math.max(.01,fade);sc.set(id==='wings'?z*(.35+.65*Math.abs(sin(T*9*(move<1?.2:1)+i))):z,z,z);m4.compose(p,q,sc);o.setMatrixAt(i,m4);}o.instanceMatrix.needsUpdate=true;}}}}};
}
