// When the child comes back, Ziki has played along: something of what they did sits on Ziki's head. It wobbles at every nod and every touch,
// and hops off when the colour comes. Simple shapes in 3D, built when first worn. 1 unit = Ziki's own size.
import * as THREE from 'three';
const G='#2fc07a',Y='#ffc531',C='#ff6f52',B='#3d7bff',K='#ff7fb6',V='#8a5cff',W='#fff6e6',BR='#b98352',INK='#26304a';
const mats=new Map(),mat=c=>{let m=mats.get(c);if(!m)mats.set(c,m=new THREE.MeshStandardMaterial({color:c,roughness:.55,side:THREE.DoubleSide}));return m;};
const put=(g,geo,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>{const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(sx,sy,sz);m.layers.set(1);g.add(m);return m;};
const ball=r=>new THREE.SphereGeometry(r,18,12),box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),tube=(a,b,h,n=20,open=false)=>new THREE.CylinderGeometry(a,b,h,n,1,open),cone=(r,h,n=16)=>new THREE.ConeGeometry(r,h,n);
const flat=(d,t=.03)=>{const s=new THREE.Shape(d.map(([x,y])=>new THREE.Vector2(x,y)));return new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:1}).translate(0,0,-t/2);};
const starShape=(r,n=5)=>Array.from({length:n*2},(_,i)=>{const a=Math.PI/2+i*Math.PI/n,q=i%2?r*.48:r;return[Math.cos(a)*q,Math.sin(a)*q];});
const sprout=(g,x=0)=>{put(g,tube(.012,.016,.14,8),G,x,.06);for(const q of[-1,1])put(g,ball(.09),G,x,.16,q*.075,q*.7,0,0,.62,.22,1);};
const crown=(g,c)=>{put(g,tube(.15,.135,.09,24,true),c,0,.045);for(let i=0;i<7;i++){const a=i/7*Math.PI*2;put(g,cone(.05,.12,4),c,Math.cos(a)*.143,.13,Math.sin(a)*.143);put(g,ball(.021),[C,B,V][i%3],Math.cos(a)*.155,.05,Math.sin(a)*.155);}};
const MAKE={
 sprout:g=>sprout(g),crown:g=>crown(g,Y),
 spikes:g=>[[.13,.09],[0,.12],[-.13,.09]].forEach(([x,r],i)=>put(g,cone(r*.8,r*2,4),[Y,C,Y][i],x,r*.8)),
 bunny:g=>{for(const q of[-1,1]){put(g,ball(.1),W,0,.15,q*.085,q*.25,0,0,.38,1.75,.62);put(g,ball(.07),K,.026,.15,q*.087,q*.25,0,0,.3,1.75,.5);}},
 banana:g=>put(g,new THREE.TorusGeometry(.17,.045,10,18,2.3),Y,0,.2,0,0,.5,Math.PI+.42),
 party:g=>{put(g,cone(.125,.3,20),K,0,.14);for(const[y,r]of[[.06,.108],[.13,.08],[.2,.05]])put(g,new THREE.TorusGeometry(r,.014,8,20),Y,0,y,0,Math.PI/2);put(g,ball(.045),B,0,.3);},
 ball:g=>{put(g,ball(.14),C,0,.13);put(g,new THREE.TorusGeometry(.141,.016,8,28),W,0,.13,0,.5,.6);},
 bowl:g=>{put(g,new THREE.SphereGeometry(.17,22,10,0,Math.PI*2,0,Math.PI/2),B,0,0);put(g,tube(.06,.07,.04),B,0,.175);put(g,new THREE.TorusGeometry(.17,.016,8,26),W,0,.008,0,Math.PI/2);},
 blocks:g=>{put(g,box(.17,.13,.17),B,0,.065,0,0,.2);put(g,box(.14,.12,.14),Y,.01,.19,0,0,-.35);put(g,box(.11,.1,.11),C,-.01,.3,0,0,.5);},
 cloud:g=>{for(const[x,y,z,r]of[[0,.1,0,.11],[.1,.08,.03,.08],[-.1,.08,-.03,.085],[0,.08,.1,.08],[.02,.08,-.1,.08]])put(g,ball(r),'#a9dcff',x,y,z);},
 boat:g=>{const s=[[-.22,.12],[.22,.12],[.13,0],[-.13,0]];put(g,flat(s,.12),Y,0,0,0,0,.35);put(g,flat([[-.1,.1],[0,.27],[.1,.1]],.05),C,0,0,0,0,.35);},
 heart:g=>{put(g,ball(.075),C,-.052,.17,0);put(g,ball(.075),C,.052,.17,0);put(g,cone(.112,.17,18),C,0,.085,0,Math.PI,0,0,1,1,.66);},
 book:g=>{put(g,box(.3,.022,.24),C,0,.012,0,0,.3);put(g,box(.28,.05,.225),W,.004,.046,0,0,.3);put(g,box(.3,.022,.24),C,0,.082,0,0,.3);},
 crayon:g=>{put(g,tube(.034,.034,.24,12),B,0,.13,0,0,0,-.35);put(g,cone(.034,.07,12),B,.052,.275,0,0,0,-.35);},
 cushion:g=>put(g,ball(.18),V,0,.055,0,0,.4,0,1,.36,1),
 sock:g=>{put(g,tube(.062,.058,.18,16),K,0,.17,0,0,0,.12);put(g,ball(.062),K,.012,.08,0);put(g,ball(.062),K,.085,.06,0,0,0,0,1.5,.9,1);for(const y of[.13,.19,.245])put(g,new THREE.TorusGeometry(.061,.013,8,18),W,-.008,y,0,Math.PI/2);},
 cap:g=>{put(g,cone(.155,.32,20),B,-.03,.14,0,0,0,.35);put(g,new THREE.TorusGeometry(.145,.035,10,24),W,0,.015,0,Math.PI/2);put(g,ball(.05),W,-.1,.3,0);},
 star:g=>{put(g,new THREE.TorusGeometry(.12,.024,8,28),V,0,0,0,Math.PI/2);put(g,flat(starShape(.12),.04),Y,.02,.13,0,0,Math.PI/2-.95);},
 puppet:g=>{put(g,tube(.06,.066,.15,16),G,0,.075);put(g,ball(.085),G,.04,.19,0,0,0,-.1,1.35,.85,1);for(const q of[-1,1]){put(g,ball(.034),W,.06,.265,q*.042);put(g,ball(.017),INK,.087,.27,q*.048);}},
 car:g=>{put(g,box(.32,.07,.15),C,0,.075);put(g,box(.17,.07,.13),'#cfeeff',-.01,.14);put(g,box(.17,.014,.135),C,-.01,.18);for(const x of[-.1,.1])for(const q of[-1,1])put(g,tube(.042,.042,.03,16),INK,x,.042,q*.08,Math.PI/2);},
 bandage:g=>{for(const[y,q]of[[.0,.06],[.035,-.1]])put(g,new THREE.TorusGeometry(.155,.036,10,26),W,0,y,0,Math.PI/2+q);for(const q of[-1,1])put(g,ball(.05),W,-.17,.03,q*.05,0,0,0,1.2,.5,.8);put(g,ball(.034),C,.145,.05,.05);put(g,ball(.034),C,.125,.05,.095);put(g,cone(.045,.06,12),C,.14,.016,.076,Math.PI);},
 bear:g=>{put(g,ball(.085),BR,0,.07);put(g,ball(.08),BR,.015,.195);for(const q of[-1,1]){put(g,ball(.032),BR,.0,.262,q*.06);put(g,ball(.012),INK,.082,.215,q*.03);put(g,ball(.03),BR,.06,.06,q*.07);}put(g,ball(.034),W,.078,.18);put(g,ball(.014),INK,.112,.188);},
 cup:g=>{put(g,tube(.15,.13,.018,24),B,0,.01);put(g,tube(.082,.06,.12,20,true),Y,0,.08);put(g,tube(.07,.058,.01,20),'#8a5636',0,.12);put(g,new THREE.TorusGeometry(.04,.013,8,16),Y,-.095,.085);},
 frog:g=>{put(g,ball(.12),G,0,.08,0,0,0,0,1,.75,1);for(const q of[-1,1]){put(g,ball(.045),G,.04,.17,q*.06);put(g,ball(.03),W,.065,.18,q*.066);put(g,ball(.016),INK,.09,.184,q*.07);}}
};
export const WEARS={leaf:'sprout',plant:'sprout',stomp:'spikes',shadow:'bunny',banana:'banana',dance:'party',ball:'ball',stir:'bowl',tower:'blocks',cloud:'cloud',ears:'bunny',boat:'boat',hug:'heart',book:'book',draw:'crayon',den:'cushion',socks:'sock',bed:'cap',
 hero:'star',crown:'crown',puppet:'puppet',ramp:'car',vet:'bandage',treasure:'bear',cafe:'cup',course:'frog'};
// Ziki's head is a steep peak that falls away to the nose: what is wide comes down over it and leans forward. [down, tilt]
const SEAT={star:[.085,-.3],frog:[.075,-.28],crown:[.07,-.2],bandage:[.09,-.25],cushion:[.05,-.2],cup:[.03,-.12],cap:[.05,-.12],bowl:[.06,-.15],book:[.03,-.15],bear:[.05,-.15],car:[.03,-.2]};
export function createHat(ziki){
 const holder=new THREE.Group(),made={},HEAD=2;let bone=null,worn=null,size=0,to=0,up=0;const hop=[0,0],tip=[0,0];
 holder.position.set(.02,.318,0);holder.visible=false;
 return{
  // id: what the child did, or null to let it hop off. now: at once
  wear(id,now){const k=WEARS[id];if(k){bone||=(()=>{let b;ziki.root.traverse(o=>{if(o.isSkinnedMesh)b=o.skeleton.bones[HEAD];});return b;})();if(!bone)return;if(holder.parent!==bone)bone.add(holder);if(worn)worn.visible=false;worn=made[k];if(!worn){worn=made[k]=new THREE.Group();MAKE[k](worn);const[d,r]=SEAT[k]||[0,0];worn.userData.lean=r;for(const o of worn.children)o.position.y-=d;holder.add(worn);}worn.visible=true;to=1;up=0;hop[0]=.25;hop[1]=0;tip[1]=3;}
   else{to=0;up=now?0:1;if(now)size=0;}holder.visible=size>0||to>0;},
  kick(v){if(!worn||!to)return;hop[1]+=Math.min(1.6,Math.abs(v)*.3);tip[1]+=v*.7;},
  on:()=>to>0,
  update(dt){if(!holder.visible)return;size+=(to-size)*Math.min(1,dt*(to?9:5));if(!to&&size<.04){size=0;holder.visible=false;return;}
   hop[1]-=(hop[0]>0?9:0)*dt;hop[0]+=hop[1]*dt;if(hop[0]<0){hop[0]=0;hop[1]=hop[1]<-.5?-hop[1]*.42:0;}tip[1]+=(-tip[0]*110-tip[1]*7)*dt;tip[0]=Math.max(-.6,Math.min(.6,tip[0]+tip[1]*dt));
   worn.position.y=hop[0]+(up?(1-size)*.9:0);worn.rotation.set(tip[0]*.5,up?(1-size)*9:0,tip[0]*.6+(worn.userData.lean||0));worn.scale.setScalar(Math.max(.01,size*1.18));}};}
