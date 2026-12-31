// What all beasts and shows are made of: shapes that belong to bones, one material that moves them, arms that reach (two-bone IK),
// clouds of dust and light, and flying stones. Everything here follows the bend of the way like the world does.
import * as THREE from 'three';
import {Geo,C,M,mix,mul,noise,sat} from '../../gfx/geo.js';
import {mat,raw,U,FOG} from '../../gfx/shade.js';
const V3=THREE.Vector3,{sin,cos,PI,max,min,abs}=Math;
export const NB=30; // bones in one beast at most
// ---- modelling: every corner remembers its bone
export class BGeo extends Geo{constructor(){super();this.b=[];this.bn=0;}
 v(...a){this.b.push(this.bn);return super.v(...a);}
 bone(i,f){const o=this.bn;this.bn=i;f(this);this.bn=o;return this;}
 // what f draws glows by itself
 glow(f,k=2.5){const a=this.u.length;f(this);for(let i=a;i<this.u.length;i+=2)this.u[i]=k;return this;}
 build(){const g=super.build();g.setAttribute('aB',new THREE.BufferAttribute(new Float32Array(this.b),1));g.boundingSphere.radius=1e4;return g;}
 // a stone: position, turn, half sizes
 plate(p,t,r,c,{seed=0,d=1,amp=.17,f=1.3,s=0}={}){this.in(M(...p,...t),()=>this.lump({r,d,amp,f,seed:seed+p[0]*3.1+p[1]*1.7+p[2],c,cut:true,s}));return this;}
 // a block with bevelled edges, sharp enough to look cut by hand
 box(p,t,r,c,{b=.14,s=0,taper=1}={}){this.in(M(...p,...t),()=>{const[w,h,d]=r,B=min(b,w*.45,h*.45,d*.45);
  const face=(ax,sg)=>{const q=[w,h,d],a=(ax+1)%3,e=(ax+2)%3,n=[0,0,0];n[ax]=sg;const v=(i,j)=>{const P=[0,0,0];P[ax]=sg*q[ax];P[a]=i*(q[a]-B);P[e]=j*(q[e]-B);const k=P[1]>0?taper:1;return this.v(P[0]*k,P[1],P[2]*k,...n,c((P[1]/h+1)/2,n[1],P),P[a]*min(.3,1.8/q[a]),P[e]*min(.3,1.8/q[e]),s);};const A=[v(-1,-1),v(1,-1),v(1,1),v(-1,1)];sg>0?this.q(...A):this.q(A[3],A[2],A[1],A[0]);return A;};
  const F={};for(let x=0;x<3;x++)for(const g of[1,-1])F[x+','+g]=face(x,g);
  // bevels: strips between neighbouring faces, and the eight corners
  const id=(ax,sg,P)=>{const a=(ax+1)%3,e=(ax+2)%3,i=P[a]>0,j=P[e]>0;return F[ax+','+sg][j?(i?2:3):(i?1:0)];};
  for(let x=0;x<3;x++){const y=(x+1)%3,z=(x+2)%3;for(const sx of[1,-1])for(const sy of[1,-1]){const P=[0,0,0],Q=[0,0,0];P[x]=Q[x]=sx;P[y]=Q[y]=sy;P[z]=-1;Q[z]=1;const l=[id(x,sx,P),id(x,sx,Q),id(y,sy,Q),id(y,sy,P)];sx*sy>0?this.q(l[3],l[2],l[1],l[0]):this.q(...l);}}
  for(const x of[1,-1])for(const y of[1,-1])for(const z of[1,-1]){const P=[x,y,z],l=[id(0,x,P),id(1,y,P),id(2,z,P)];this.t(...l);}});return this;}
 // a horn, a claw, a rib: a tube that runs out in a point
 horn(pts,r0,c,{rad=7,seg=9,tip=.04,s=0,pw=1,flat=1,rings=0}={}){return this.tube(pts.map(p=>new V3(...p)),(t,a)=>(r0*(1-Math.pow(t,pw))+tip)*(1+rings*sin(t*46))*(flat===1?1:1-(1-flat)*abs(sin(a))),{rad,seg,c:(t,a,n)=>c(t,n,a),s:()=>s});}
 // a thin double-sided skin between two rows of points
 sheet(A,B,c,{s=0,mid=0}={}){const n=A.length,row=k=>A.map((a,i)=>{const b=B[i],t=k,p=[0,1,2].map(j=>a[j]+(b[j]-a[j])*t);const q=A[min(n-1,i+1)],o=A[max(0,i-1)],u=[q[0]-o[0],q[1]-o[1],q[2]-o[2]],w=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const N=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],sg=N[1]<0?-1:1;return this.v(...p,N[0]*sg,N[1]*sg,N[2]*sg,c(i/(n-1),t),i*.2,t,s);});
  const K=mid?[0,.33,.66,1]:[0,1],R=K.map(row);for(let k=0;k<R.length-1;k++)for(let i=0;i<n-1;i++)this.q(R[k][i],R[k][i+1],R[k+1][i+1],R[k+1][i]);return this;}}
export {C,M,mix,mul,noise,sat};
// ---- one material for everything that lives. aB: bone. aS: how much it shines like metal. Corners that glow take their colour from uGl.
// pal: three colours; then a corner's red, green and blue say how much of each it has (so one shape can wear six worlds)
const swap=(s,a,b)=>{const o=s.replace(a,b);if(o===s)console.warn('beasts: shader piece missing: '+String(a).slice(0,40));return o;};
export function beastMat({bones=0,deform='',pars='',pal=false,plain=false,grain=1.1,fill=.6,near=false,two=false,un={}}={}){const m=mat(plain?{PIX:1}:{shade:1,ROCK:1});m.uniforms.uPal={value:new THREE.Matrix3()};m.uniforms.uGl={value:new THREE.Color(1,1,1)};m.uniforms.uGrain={value:grain};m.uniforms.uFill={value:fill};Object.assign(m.uniforms,un);
// two times: uTw is the time it comes from, the time it goes to, how far the front of the wave has come (metres from uTwC), and how bright the front is
 if(two)Object.assign(m.uniforms,{uTw:{value:new THREE.Vector4(0,0,99,0)},uTwC:{value:new V3()},uFlick:{value:0},uEyeT:{value:0},uEyeL:{value:1},uFlex:{value:new THREE.Vector4()},uHand:{value:new THREE.Vector3(-9,0,0)}});
 if(bones)m.uniforms.uB={value:Array.from({length:NB},()=>new THREE.Matrix4())};
 let v=m.vertexShader,f=m.fragmentShader;
 v=swap(v,'attribute float aS;',`attribute float aS,aB;uniform mat3 uPal;uniform vec3 uGl;varying vec3 vO;varying float vM;${bones?`uniform mat4 uB[${NB}];`:''}${pars}
${two?`attribute vec3 aP2,aN2,aC2;attribute vec4 aQ;uniform vec4 uTw;uniform vec3 uTwC;uniform float uEyeT,uEyeL;uniform vec4 uFlex;uniform vec3 uHand;varying vec3 vC2;varying vec4 vQ;varying float vD,vH;${SKIN}${MUSCLE}`:''}\n`);
 v=swap(v,'vec3 p=position,n=normal;',`vec3 p=position,n=normal;vO=position*.8+vec3(aB*3.7,aB*1.3,0.);vM=aS;${two?`{mat4 b=boneOf(p.z);vH=abs(aB-uHand.x)<1.1?1.:0.;vD=length((b*vec4(p,1.)).xyz-uTwC);float k=mix(uTw.y,uTw.x,smoothstep(uTw.z-.7,uTw.z+.7,vD));if(aQ.w>8.5)k=max(k,uEyeT);k=max(k,vH*step(.5,uHand.y));p=mix(p,aP2,k);p+=(aQ.w>3.5&&aQ.w<5.5?normalize(aN2):p/max(length(p),.35))*muscle(p);if(aQ.w>2.5&&aQ.w<3.5){float L=aQ.y;p.x+=sin(uT*7.3-L*4.6+aQ.z+p.x*.7)*.20*L;p.y+=(sin(uT*9.1-L*5.4+aQ.x*3.)*.13)*L;}
 if(aQ.w>4.5&&aQ.w<5.5){float L=max(aQ.y-.58,0.)*2.4,e=smoothstep(.45,1.,abs(aQ.x))*.5+.5;p.y+=(sin(uT*10.-aQ.y*9.+aQ.x*1.3)*.30+.10)*L*e+sin(uT*13.-aQ.y*17.)*.035*smoothstep(.12,.4,aQ.y);p.x+=sin(uT*6.1-aQ.y*7.)*.16*L;}
 p=(b*vec4(p,1.)).xyz;n=mat3(b)*normalize(mix(n,aN2,k));if(aQ.z>.5&&uTw.w<.001&&(aQ.z<1.5?1.-k:k)<.5)p=vec3(0.,-900.,0.);vC2=aC2;if(aQ.w>8.5)vC2*=uEyeL;vQ=aQ;}`:bones?'{mat4 b=uB[int(aB+.5)];p=(b*vec4(p,1.)).xyz;n=mat3(b)*n;}':''}${deform}`);
 v=swap(v,'vec3 c=color;','vec3 c=vE>.5?color*uGl:uPal*color;');
 f=swap(f,'varying float vE;','varying float vE;varying vec3 vO;varying float vM;uniform float uGrain,uFill;'+(two?PAINT:''));
 if(two){/* then it is lit by almost white light, so that its colours stand out from any world */const i=f.indexOf('vec3 lit('),j=f.indexOf('return l;}',i)+10;f=f.slice(0,j)+'\n'+f.slice(i,j).replace('vec3 lit(','vec3 litT(').replace('#ifdef TRUE','#if 1')+f.slice(j);f=swap(f,'vec3 c=vC,','float tE;float tk=twoK(tE);vec3 c=mix(vC,vC2,tk),');}
 if(!plain){f=swap(f,/vec3 wq=[^;]+;/,'vec3 wq=vO*uGrain;');f=swap(f,'c*=(.62+.62*b.r)*(.72+.42*st);',two?'vec3 cp=painted(vC2);{vec2 mq=vec2(vO.x+vO.z*.7,vO.y*1.3+vO.z*.5)*.34;float mv=texture2D(uPaint,mq).r*.6+texture2D(uPaint,mq*2.3+.3).r*.4;cp*=.90+.24*smoothstep(.3,.7,b.r);if(vM<.01)cp=mix(cp,cp*vec3(.62,.60,.70),smoothstep(.022,.0,abs(mv-.5))*.30);}c=mix(vC*(.66+.7*b.r)*(.84+.3*st),cp,tk);':'c*=(.66+.7*b.r)*(.84+.3*st);');if(two)f=swap(f,'normalize(vN+bump+','normalize(vN+bump*(1.-.93*tk)+');}
 // fire that lives behind stone: dark crust, bright seams that wander
 f=swap(f,'if(vE>.5){c*=uGlow;}',`if(vE>.5){c*=uGlow;if(vM>.01${two?'&&tk<.99':''}){vec2 q=vec2(vO.x+vO.z*.7,vO.y+vO.z*.3)*.34;float m=texture2D(uPaint,q+vec2(uT*.02,-uT*.035)).r,k=texture2D(uPaint,q*2.1-vec2(uT*.03,0.)).r;float e=smoothstep(.62,.40,abs(m*.6+k*.4-.5)*4.4+.12);vec3 V=normalize(uCam-vW);c*=mix(1.,mix(.10,1.5,e)*(.55+.6*max(dot(normalize(vN),V),0.)),vM${two?'*(1.-tk)':''});}${two?'if(vM>.01)c*=mix(1.,.35+.95*pow(max(dot(normalize(vN),normalize(uCam-vW)),0.),1.5),tk);':''}}`);
 f=swap(f,'c=lit(n,V,c,sh);','vec3 c0=c;c='+(two?'mix(lit(n,V,c,sh),litT(n,V,c,sh),tk*.85)':'lit(n,V,c,sh)')+'+c0*(uRimC*.8+.12)*max(dot(n,normalize(uSunD*vec3(1.,1.,1.)+vec3(.25,.35,0.))),0.)*uFill'+(two?'*(1.-.62*tk)':'')+';'+(two?'float vm=mix(vM,max(vM,.16),tk);c+=c0*tk*(vQ.w>4.5&&vQ.w<5.5?vec3(1.):vec3(1.05,.95,.80))*(.36+.50*max(dot(n,normalize(vec3(0.,.8,1.))),0.))+tk*vec3(1.,.62,.22)*pow(1.-max(dot(n,V),0.),3.)*(.35+.65*max(n.y,0.))*.9;':'float vm=vM;')+'if(vm>.01){vec3 rf=reflect(-V,n);c+=vm*c0*(uRimC*pow(max(dot(rf,uRim),0.),9.)*3.+uKeyC*pow(max(dot(rf,uKey),0.),16.)*2.2+uSkyL*smoothstep(-.1,.7,rf.y)*.9);}');
 if(two)f=swap(f,'c*=uTint;','c*=uTint;if(vE<.5){/* its light has a ceiling, so that the painted cape reads in every hour */float l=max(c.r,max(c.g,c.b));c*=mix(1.,.92/(1.+l*1.05),tk);}c+=mix(vec3(2.6,1.05,.25),vec3(1.9,2.2,2.5),step(.5,uTw.y))*tE;if(uHand.z>.01){if(vH>.5)c=c*vec3(1.35,.92,.42)+vC2*vec3(1.,.66,.24)*uHand.z*(.26+1.1*pow(1.-max(dot(normalize(vN),normalize(uCam-vW)),0.),2.));else if(vQ.w<8.5)c*=1.-.72*min(uHand.z,1.);}');
 // near: drawn as if it stood closer than it does, so that a tree beside the way does not hide a giant
 if(near){m.uniforms.uNear={value:0};v=swap(v,'uniform mat3 uPal;','uniform mat3 uPal;uniform float uNear;');v=v.replace(/\}\s*$/,'gl_Position.z-=uNear;}');}
 m.vertexShader=v;m.fragmentShader=f;return m;}
// the fragment's own time, the glowing front between the times, and the paint of the great festival
// skin that belongs to two bones (paint 4 and 5 of the guardian): chest (2) in front, hips (1) behind, made in the measures of the chest
const SKIN=`mat4 boneOf(float z){if(aQ.w>3.5&&aQ.w<8.5){const mat4 S=mat4(1.,0.,0.,0., 0.,1.,0.,0., 0.,0.,1.,0., 0.,.35,-1.9,1.);float w=smoothstep(.15,1.75,z);return uB[2]*(1.-w)+uB[1]*S*w;}return uB[int(aB+.5)];}\n`;
// muscles: how much a shoulder or a haunch swells, by side
const MUSCLE=`float muscle(vec3 p){float r=step(0.,p.x);if(aQ.w>3.5&&aQ.w<5.5){float f=exp(-(p.z-.1)*(p.z-.1)*2.6),h=exp(-(p.z-2.)*(p.z-2.)*2.6),s=smoothstep(.15,.7,abs(p.x));return s*(f*mix(uFlex.x,uFlex.y,r)*.13+h*mix(uFlex.z,uFlex.w,r)*.15);}return (aB==7.?uFlex.x:aB==11.?uFlex.y:aB==15.?uFlex.z:aB==18.?uFlex.w:0.)*.10;}\n`;
const PAINT=`uniform vec4 uTw;uniform float uFlick,uEyeT;uniform vec3 uHand;varying vec3 vC2;varying vec4 vQ;varying float vD,vH;
float twoK(out float e){float n=texture2D(uPaint,vO.xy*.21+vO.z*.17).r;float d=vD+(n-.5)*1.7;float k=mix(uTw.y,uTw.x,smoothstep(uTw.z-.06,uTw.z+.06,d));float q=(d-uTw.z)*3.2;e=uTw.w*exp(-q*q);
 if(abs(uFlick)>.01){float F=abs(uFlick);float m=texture2D(uPaint,vO.xy*.13+vec2(uT*.11,vO.z*.12-uT*.07)).r,h=.66-.26*F;float a=smoothstep(h,h+.02,m);k=uFlick>0.?max(k,a):min(k,1.-a);float r=(m-h)*38.;e+=F*.55*exp(-r*r);}
 if(vQ.w>8.5)k=max(k,uEyeT);if(vH>.5&&uHand.y>.5)k=1.;if(vQ.z>.5&&(vQ.z<1.5?1.-k:k)<.5)discard;return k;}
float band(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x);}
vec3 painted(vec3 c){float t=vQ.y,x=vQ.x,w=max(fwidth(t),.004)*.8;vec3 TU=vec3(.01,.33,.32),CO=vec3(.70,.06,.03),GO=vec3(.86,.42,.05),IN=vec3(.02,.07,.46),PE=vec3(.86,.84,.78);
 if(vQ.w>4.5&&vQ.w<5.5){ // the cape: the great sun of the festival on deep blue, large enough to be read from far behind
  vec2 q=vec2(x*1.02,(t-.545)*4.5);float r=length(q),an=atan(q.x,q.y),W=max(fwidth(q.y),.004);c=mix(IN,vec3(.04,.22,.80),smoothstep(1.7,.3,r)*.8);
  float ry=abs(fract(an*12./6.2832)-.5)*2.,lg=mix(.98,.80,step(1.,mod(an*12./6.2832+24.,2.)));float ray=smoothstep(W,-W,r-(.56+(lg-.56)*(1.-ry)*1.25))*smoothstep(-W,W,r-.55);c=mix(c,GO*1.15,ray);
  c=mix(c,PE,smoothstep(W,-W,abs(r-.50)-.045));c=mix(c,GO,smoothstep(W,-W,r-.42));
  c=mix(c,CO,smoothstep(W,-W,abs(r-.29)-.035));c=mix(c,CO,smoothstep(W,-W,r-.13));
  float e=abs(x);c=mix(c,PE,smoothstep(.80-.01,.80+.01,e)*step(e,.845));c=mix(c,GO*1.1,smoothstep(.86,.875,e));float h=vQ.y;c=mix(c,PE,smoothstep(.895,.90,h)*step(h,.915));c=mix(c,GO*1.1,smoothstep(.925,.93,h));return c;}
 if(vQ.w<.5||vQ.w>2.5)return c;float wx=max(fwidth(x),.004);
 if(vQ.w<1.5){ // stone: a line of blue between two of gold, no more
  c=mix(c,IN,band(t,.06,.30,w));c=mix(c,GO,max(band(t,-.01,.06,w),band(t,.30,.36,w)));{float q=length(vec2((fract(x)-.5)*.46,(t-.18)));c=mix(c,PE,smoothstep(.06+w,.06-w,q));}return c;}
 // cloth: stripes with diamonds, a golden hem
 float y=t*3.,q=abs(fract(y)-.5)*2.,z=abs(fract(x*4.)-.5)*2.;float ww=max(fwidth(y),.004)*2.;c=mix(IN,TU*.8,step(1.,mod(y,2.)));c=mix(c,vec3(.86,.84,.78),smoothstep(ww,-ww,q+z-.72));c=mix(c,CO,smoothstep(ww,-ww,q+z-.36));c=mix(c,GO,smoothstep(.86-ww,.86+ww,q));c=mix(c,GO,max(smoothstep(.07,.05,x),smoothstep(.93,.95,x)));return c;}
`;
// it goes to the other time (then: 0 or 1): the wave starts at the point c, and crosses the body, which is between a and b metres away from it, in sec seconds
export function timeWave(m,sec=.42){let inn=0,out=0,f=1,dir=1,on=false;const u=m.uniforms;
 return{get to(){return on&&dir<0?out:inn;},get k(){return on?out+(inn-out)*f:inn;},get on(){return on;},set(t){inn=out=t;on=false;f=1;u.uTw.value.set(t,t,99,0);},
 // turned back in the middle, the front runs back to where it came from
 go(t){if(t===this.to)return;if(on)dir=-dir;else{out=inn;inn=t;f=0;dir=1;on=true;}},
 tick(dt,cx,cy,cz,d,r){u.uTwC.value.set(cx,cy,cz);if(on){f+=dir*dt/sec;if(f>=1)on=false;else if(f<=0){inn=out;on=false;}}if(!on){u.uTw.value.set(inn,inn,99,0);return;}const a=max(0,d-r);u.uTw.value.set(out,inn,a-1.2+(d+r-a+2.4)*f,1.5);}};}
export const palette=(m,a,b,c,glow,k=1)=>{const x=C(a),y=C(b),z=C(c);m.uniforms.uPal.value.set(x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]);m.uniforms.uGl.value.set(glow).multiplyScalar(k);};
const depthMat=m=>{const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});d.onBeforeCompile=s=>{s.uniforms.uB=m.uniforms.uB;const tw=m.uniforms.uTw;if(tw)s.uniforms.uTw=tw;s.vertexShader=`attribute float aB;${tw?'attribute vec4 aQ;uniform vec4 uTw;':''}uniform mat4 uB[${NB}];\n${tw?SKIN:''}`+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=('+(tw?'boneOf(position.z)':'uB[int(aB+.5)]')+'*vec4(position,1.)).xyz;'+(tw?'if(aQ.z>.5&&(aQ.z<1.5?uTw.y>.5:uTw.y<.5))transformed=vec3(0.,-900.,0.);':''));};d.customProgramCacheKey=()=>'dash-beast'+(m.uniforms.uTw?2:'');return d;};
// a body: bones as plain nodes that may hang anywhere in the scene; the shape itself stands still at the origin
export function createRig(scene,geo,m,{cast=false}={}){const o=new THREE.Object3D(),mesh=new THREE.Mesh(geo,m),nodes=[];mesh.frustumCulled=false;mesh.castShadow=cast;mesh.receiveShadow=cast;let dm=null;if(cast){dm=mesh.customDepthMaterial=depthMat(m);}scene.add(mesh);
 return{o,mesh,nodes,m,geo,bone(i,parent,x=0,y=0,z=0){const n=new THREE.Object3D();n.rotation.order='YXZ';n.position.set(x,y,z);(parent==null?o:nodes[parent]).add(n);nodes[i]=n;m.uniforms.uB.value[i]=n.matrixWorld;return n;},
  set visible(v){mesh.visible=v;},get visible(){return mesh.visible;},dispose(){o.removeFromParent();scene.remove(mesh);geo.dispose();m.dispose();dm?.dispose();}};}
// ---- a limb of two bones that hang down (-y) reaches for a point. pole: the way the elbow points. All in scene measures.
const a=new V3(),b=new V3(),c=new V3(),d=new V3(),x=new V3(),y=new V3(),z=new V3(),mm=new THREE.Matrix4(),q=new THREE.Quaternion(),pq=new THREE.Quaternion(),ps=new V3();
const face=(n,dir,pole)=>{y.copy(dir).negate().normalize();x.crossVectors(dir,pole).normalize();if(x.lengthSq()<.5)x.set(1,0,0);z.crossVectors(x,y).normalize();mm.makeBasis(x,y,z);q.setFromRotationMatrix(mm);n.parent.matrixWorld.decompose(ps,pq,d);n.quaternion.copy(pq.invert().multiply(q));n.updateMatrixWorld(true);};
export function reach(up,low,to,pole,L1,L2){a.setFromMatrixPosition(up.matrixWorld);b.subVectors(to,a);let D=b.length();const R=(L1+L2)*.995;if(D>R)D=R;D=max(D,abs(L1-L2)+.05);b.normalize();const ca=(L1*L1+D*D-L2*L2)/(2*L1*D),h=L1*Math.sqrt(max(0,1-ca*ca));c.copy(pole).addScaledVector(b,-pole.dot(b)).normalize();const k=V3K.copy(a).addScaledVector(b,ca*L1).addScaledVector(c,h);const end=V3E.copy(a).addScaledVector(b,D);
 face(up,V3D.subVectors(k,a),pole);face(low,V3D.subVectors(end,k),pole);}
const V3K=new V3(),V3E=new V3(),V3D=new V3();
// give a bone a turn that is meant for the whole scene
export function faceAll(n,quat){n.parent.matrixWorld.decompose(ps,pq,d);n.quaternion.copy(pq.invert().multiply(quat));n.updateMatrixWorld(true);}
// ---- dust, sparks and confetti. They live on the way (root), so they stay where they were made while Ziki runs on
// a colour that is named again and again is only read once
const HUES=new Map(),hue=h=>{if(typeof h!=='string')return ec0.set(h);let c=HUES.get(h);if(!c)HUES.set(h,c=new THREE.Color(h));return c;},ec0=new THREE.Color();
const quad=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);return g;};
export {quad};
export const BEND='{float bz=max(uCam.z-w.z-6.,0.);w.xy+=uBend*bz*bz;}';
export function createPuffs(root,N=420){const g=quad(),at=(n,k)=>{const t=new THREE.InstancedBufferAttribute(new Float32Array(N*k),k);t.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,t);return t;},A=at('a0',4),B=at('a1',4),D=at('a2',4),E=at('a3',4);for(let i=0;i<N;i++)A.array[i*4+3]=-99;g.instanceCount=N;const uP={value:0};
 const m=raw(`attribute vec4 a0,a1,a2,a3;uniform float uP;uniform vec2 uBend;uniform vec3 uCam;varying vec2 v;varying vec4 vC;varying float vK,vS;varying vec4 vF;${FOG}
 void main(){float t=uP-a0.w,L=a1.w,k=t/L;v=position.xy;vK=a3.w;if(t<0.||k>1.){gl_Position=vec4(2.,2.,2.,1.);return;}float dr=a2.y;vec3 p=a0.xyz+a1.xyz*(1.-exp(-dr*t))/dr+vec3(0.,.5*a2.x*t*t/(1.+dr*t*.6),0.);
  vS=fract(a0.w*7.31+float(gl_InstanceID)*.618);float g=1.-pow(1.-k,2.6);float sz=mix(a2.z,a2.w,g);vec4 w=modelMatrix*vec4(p,1.);${BEND}vF=fogOf(w.xyz,uCam);vec4 mv=viewMatrix*w;vec2 q=position.xy;float al;
  if(vK<.5){float s=vS*6.28+t*(vS-.5)*1.2,c=cos(s);s=sin(s);v=mat2(c,s,-s,c)*q;al=smoothstep(0.,.08,k)*pow(1.-k,1.3)*smoothstep(.6,3.2,-mv.z);}
  else if(vK<1.5){vec3 vel=mat3(viewMatrix)*mat3(modelMatrix)*(a1.xyz*exp(-dr*t)+vec3(0.,a2.x*t,0.));vec2 d=vel.xy;float l=length(d);d=l>.01?d/l:vec2(0.,1.);q=vec2(d.y,-d.x)*q.x+d*q.y*(1.+min(l*.12,2.6));al=smoothstep(1.,.55,k)*smoothstep(.2,1.2,-mv.z);}
  else{float s=vS*6.28+t*7.*(vS+.4);q.y*=cos(s*1.7);float c=cos(s),n=sin(s);q=mat2(c,n,-n,c)*q;al=smoothstep(1.,.8,k)*smoothstep(1.2,2.6,-mv.z);sz=min(sz,-mv.z*.016);/* paper is never a card before the lens */}
  vC=vec4(a3.rgb,al);mv.xy+=q*sz;gl_Position=projectionMatrix*mv;}`,
 `varying vec2 v;varying vec4 vC;varying float vK,vS;varying vec4 vF;uniform sampler2D uPaint;uniform vec3 uKeyC,uSkyL;void main(){float r=length(v),a;vec3 c=vC.rgb;if(vK<.5){vec4 n=texture2D(uPaint,v*.22+vS*7.);float e=1.-r+(n.r-.5)*.9;a=smoothstep(.02,.5,e)*.82;if(r>1.)discard;c*=(.55+.55*smoothstep(-.7,.8,v.y+(n.r-.5)*1.6))*(uKeyC*.34+uSkyL*.5+.25);c=mix(c,vF.rgb,vF.a*.8);a*=vC.a;gl_FragColor=vec4(c*a,a*.6);}
 else if(vK<1.5){float k=max(0.,1.-r);a=k*k*1.5*vC.a;c=mix(c,vec3(1.,.97,.88),smoothstep(.55,1.,k)*.7)*1.7;gl_FragColor=vec4(c*a,a*.2);}
 else{if(max(abs(v.x),abs(v.y)*1.5)>.9)discard;a=vC.a;gl_FragColor=vec4(c*(.7+.6*step(0.,v.x+v.y))*a,a);}}`,{uP},{transparent:true,depthWrite:false,side:THREE.DoubleSide});
 m.blending=THREE.CustomBlending;m.blendSrc=THREE.OneFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.layers.set(1);mesh.renderOrder=18;root.add(mesh);let head=0,T=0,until=-1,dirty=false;const col=new THREE.Color(),K={dust:0,spark:1,paper:2};
 return{mesh,get t(){return T;},tick(dt){T+=dt;uP.value=T;mesh.visible=T<until||T<.5;if(dirty){dirty=false;A.needsUpdate=B.needsUpdate=D.needsUpdate=E.needsUpdate=true;}},clear(){for(let i=0;i<N;i++)A.array[i*4+3]=-99;dirty=true;until=0;},
  // one puff. p, v in scene measures
  add(kind,px,py,pz,vx,vy,vz,life,s0,s1,hex,grav=0,drag=2){const j=head;head=(head+1)%N;const r=root.rotation.y,co=cos(r),si=sin(r),X=px-root.position.x,Z=pz-root.position.z;A.setXYZW(j,X*co-Z*si,py-root.position.y,X*si+Z*co,T);B.setXYZW(j,vx*co-vz*si,vy,vx*si+vz*co,life);D.setXYZW(j,grav,drag,s0,s1);col.copy(hue(hex));const l=.8+Math.random()*.4;E.setXYZW(j,col.r*l,col.g*l,col.b*l,K[kind]);until=max(until,T+life);dirty=true;},
  // many: spread is how far apart they start, sp how fast they fly out
  burst(kind,p,n,{spread=.5,sp=3,up=1.5,life=.9,s0=.3,s1=1.4,c='#c9b48a',grav=0,drag=2.2,vx=0,vz=0}={}){for(let i=0;i<n;i++){const a=Math.random()*PI*2,e=Math.sqrt(Math.random()),q=sp*(.4+Math.random()*.8),h=typeof c==='string'?c:c[Math.floor(Math.random()*c.length)];this.add(kind,p.x+cos(a)*e*spread,p.y+Math.random()*spread*.4,p.z+sin(a)*e*spread,cos(a)*q+vx,up*(.3+Math.random()),sin(a)*q+vz,life*(.7+Math.random()*.6),s0,s1*(.7+Math.random()*.6),h,grav,drag);}},
  dispose(){root.remove(mesh);g.dispose();m.dispose();}};}
// crowds: many copies with one program. aI: phase, strength, -, -. uKind: 0 stiff, 1 four legs at a gallop, 2 broad wings (ray), 3 small wings (bird), 4 swaying light
export const crowdMat=(k,o={})=>beastMat({pal:true,...o,un:{uKind:{value:k},uTime:{value:0},...o.un},pars:'attribute vec4 aI;uniform int uKind;uniform float uTime;',deform:`
 if(uKind==1){float ph=uTime*13.5+aI.x;if(aB>.5&&aB<4.5){float fr=aB<2.5?1.:0.,sd=mod(aB,2.);float a=sin(ph+(1.-fr)*2.5+sd*.55)*.95;float pz=fr>.5?-.82:.86,py=1.5;float q=clamp((py-p.y)/1.5,0.,1.);float b=a+smoothstep(.45,1.,q)*(fr>.5?-.75:.65)*max(0.,cos(ph+(1.-fr)*2.5+sd*.55));float c=cos(a),s=sin(a);vec2 d=vec2(p.y-py,p.z-pz);float l=q*1.5;vec2 kn=vec2(-min(l,.72)*c,min(l,.72)*-s);float e=max(l-.72,0.);kn+=vec2(-e*cos(b),-e*sin(b));vec2 ax=vec2(-l,0.);p.y=py+kn.x+(d.x-ax.x);p.z=pz+kn.y+(d.y-ax.y);}else{float w=sin(ph+.6)*.13;float zz=p.z;p.y+=-zz*w+.16*cos(ph);if(aB>4.5&&aB<5.5)p.y+=sin(ph+2.)*.1*clamp(-zz-.8,0.,1.5);if(aB>5.5)p.y+=sin(ph*1.-zz*1.4)*.3*clamp(zz-.9,0.,2.);}}
 else if(uKind==2){float x=abs(p.x);float ph=uTime*2.6+aI.x;p.y+=sin(ph-x*.55)*x*x*.075+sin(ph)*.18;p.x*=1.-.05*abs(sin(ph));p.x+=sin(uTime*1.7+aI.x-p.z*.5)*.13*max(p.z-1.2,0.);n.x+=-cos(ph-x*.55)*x*.12*sign(p.x);}
 else if(uKind==3){float x=abs(p.x);if(x>.09){float f=sin(uTime*15.+aI.x);float a=f*.95+.15;float r=x-.09;p.y+=sin(a)*r;p.x=sign(p.x)*(.09+cos(a)*r);}}
 else if(uKind==4){p.x+=sin(uTime*1.3+aI.x)*.12*(1.-p.y);p.z+=cos(uTime*1.1+aI.x)*.12;}`});
const eq=new THREE.Quaternion(),ee=new THREE.Euler(0,0,0,'YXZ'),es=new V3(),ep=new V3(),em=new THREE.Matrix4(),ec=new THREE.Color();
export function createCrowd(parent,geo,k,N,o){const m=crowdMat(k,o),mesh=new THREE.InstancedMesh(geo,m,N),I=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);geo.setAttribute('aI',I);mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(N*3).fill(1),3);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;parent.add(mesh);
 return{mesh,m,I,N,set(i,x,y,z,rx,ry,rz,s){mesh.setMatrixAt(i,em.compose(ep.set(x,y,z),eq.setFromEuler(ee.set(rx,ry,rz)),es.setScalar(s)));},color(i,h){mesh.setColorAt(i,ec.copy(hue(h)));mesh.instanceColor.needsUpdate=true;},phase(i,a){I.setX(i,a);I.needsUpdate=true;},tick(t){m.uniforms.uTime.value=t;mesh.instanceMatrix.needsUpdate=true;},
  set visible(v){mesh.visible=v;},dispose(){mesh.removeFromParent();geo.dispose();m.dispose();mesh.dispose();}};}
// ---- streaks of light between two points: tails, sparks, lightning
export function createBeams(scene,N){const g=quad(),at=(n,k)=>{const t=new THREE.InstancedBufferAttribute(new Float32Array(N*k),k);t.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,t);return t;},A=at('a0',4),B=at('a1',4),D=at('a2',4);
 const m=raw(`attribute vec4 a0,a1,a2;uniform vec2 uBend;uniform vec3 uCam;varying vec2 v;varying vec3 c;varying float k;vec4 pv(vec3 p){vec4 w=modelMatrix*vec4(p,1.);${BEND}return viewMatrix*w;}
 void main(){v=position.xy;c=a2.rgb;k=a2.w;vec4 a=pv(a0.xyz),b=pv(a1.xyz);float w0=a0.w,w1=a1.w;if(max(w0,w1)<=0.||min(a.z,b.z)>-.3){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 d=b.xy/max(-b.z,.3)-a.xy/max(-a.z,.3);float l=length(d);d=l>1e-5?d/l:vec2(0.,1.);vec2 n=vec2(-d.y,d.x);float t=position.y*.5+.5,w=mix(w0,w1,t);vec4 q=mix(a,b,t);q.xy+=n*position.x*w+d*position.y*w*.8;gl_Position=projectionMatrix*q;}`,
 `varying vec2 v;varying vec3 c;varying float k;void main(){float x=abs(v.x),e=(1.-x)*smoothstep(1.,.82,abs(v.y));float a=e*e*k;vec3 o=mix(c,vec3(1.,.98,.92),smoothstep(.6,1.,e)*.75)*a*2.;gl_FragColor=vec4(o,0.);}`,{},{transparent:true,depthWrite:false,side:THREE.DoubleSide});m.blending=THREE.CustomBlending;m.blendSrc=THREE.OneFactor;m.blendDst=THREE.OneFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=THREE.OneFactor;
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=16;scene.add(mesh);let n=0;const col=new THREE.Color(),X={mesh,N,begin(){n=0;},
  add(x0,y0,z0,w0,x1,y1,z1,w1,hex,k=1){if(n>=N)return;A.setXYZW(n,x0,y0,z0,w0);B.setXYZW(n,x1,y1,z1,w1);col.copy(hue(hex));D.setXYZW(n,col.r,col.g,col.b,k);n++;},end(){g.instanceCount=n;mesh.visible=n>0;A.needsUpdate=B.needsUpdate=D.needsUpdate=true;},dispose(){scene.remove(mesh);g.dispose();m.dispose();}};g.instanceCount=1;return X;}
// ---- a long body that follows its own path. path(s,out): where it is after s metres. Bones look the way they go
const pa=new V3(),pb=new V3(),up=new V3(),bx=new V3(),by=new V3(),bz=new V3();
export function follow(nodes,first,n,step,s,path,roll=0,sc=1){for(let i=0;i<n;i++){const o=nodes[first+i];path(s-i*step,pa);path(s-(i+1)*step,pb);o.position.copy(pa);bz.subVectors(pb,pa).normalize();up.set(sin(roll),cos(roll),0);bx.crossVectors(up,bz).normalize();if(bx.lengthSq()<.1)bx.set(1,0,0);by.crossVectors(bz,bx);mm.makeBasis(bx,by,bz);o.quaternion.setFromRotationMatrix(mm);o.scale.setScalar(sc);}}
// ---- stones that fly, bounce and lie still
export function createChunks(root,N=40,cam){const G=new BGeo(),eye=new V3();/* a broken block: cut faces, worn edges, pale where it broke */G.box([0,0,0],[.12,.2,.08],[.92,.66,.78],(k,ny,P)=>{const n=noise(P[0]*3+1,P[1]*3,P[2]*3);return mul([1,1,1],(.55+.35*k)*(.7+.6*n));},{b:.24,taper:.78});G.plate([.35,.42,-.2],[.4,.6,.2],[.6,.42,.5],k=>mul([1,1,1],.6+.5*k),{seed:3,d:1,amp:.25});const g=G.build(),m=crowdMat(0),mesh=new THREE.InstancedMesh(g,m,N);g.setAttribute('aI',new THREE.InstancedBufferAttribute(new Float32Array(N*4),4));mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(N*3).fill(1),3);mesh.frustumCulled=false;mesh.count=N;root.add(mesh);
 const L=Array.from({length:N},()=>({t:9,life:0,p:new V3(),v:new V3(),r:new V3(),w:new V3(),s:0,y:0})),Q=new THREE.Quaternion(),E=new THREE.Euler(),S=new V3(),X=new THREE.Matrix4(),col=new THREE.Color();let head=0,live=0,warm=4;for(let i=0;i<N;i++)mesh.setMatrixAt(i,X.makeScale(0,0,0));
 return{mesh,add(px,py,pz,vx,vy,vz,s,hex,floor=-999,life=1.8){const i=head;head=(head+1)%N;const o=L[i],r=root.rotation.y,co=cos(r),si=sin(r),A=px-root.position.x,B=pz-root.position.z;o.p.set(A*co-B*si,py-root.position.y,A*si+B*co);o.v.set(vx*co-vz*si,vy,vx*si+vz*co);o.w.set(Math.random()*12-6,Math.random()*12-6,Math.random()*12-6);o.s=s;o.y=floor-root.position.y;o.t=0;o.life=life;mesh.setColorAt(i,col.copy(hue(hex)));mesh.instanceColor.needsUpdate=true;live=1;},
  burst(p,n,{sp=6,up=6,s=.3,c='#7f8a86',spread=.6,floor=-999,vz=0,vx=0,life=1.8}={}){for(let i=0;i<n;i++){const a=Math.random()*PI*2,q=sp*(.3+Math.random()*.9);this.add(p.x+cos(a)*spread,p.y+Math.random()*spread,p.z+sin(a)*spread,cos(a)*q+vx,up*(.4+Math.random()*.8),sin(a)*q+vz,s*(.4+Math.random()*1.1),c,floor,life);}},
  tick(dt){mesh.visible=live>0||warm-->0;if(!live)return;live=0;if(cam){eye.copy(cam.position);root.worldToLocal(eye);}for(let i=0;i<N;i++){const o=L[i];if(o.t>=o.life)continue;o.t+=dt;o.v.y-=22*dt;o.p.addScaledVector(o.v,dt);o.r.addScaledVector(o.w,dt);if(o.p.y<o.y+o.s*.5&&o.v.y<0){o.p.y=o.y+o.s*.5;o.v.y*=-.38;o.v.x*=.7;o.v.z*=.7;o.w.multiplyScalar(.6);}const k=min(o.s*min(1,(o.life-o.t)*4),cam?max(0,o.p.distanceTo(eye)-1.2)*.05:9);/* never large before the lens */live++;mesh.setMatrixAt(i,o.t>=o.life?X.makeScale(0,0,0):X.compose(o.p,Q.setFromEuler(E.set(o.r.x,o.r.y,o.r.z)),S.setScalar(max(k,0))));}mesh.instanceMatrix.needsUpdate=true;},
  clear(){for(const o of L)o.t=9;for(let i=0;i<N;i++)mesh.setMatrixAt(i,X.makeScale(0,0,0));mesh.instanceMatrix.needsUpdate=true;},dispose(){root.remove(mesh);g.dispose();m.dispose();mesh.dispose();}};}
