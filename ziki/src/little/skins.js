// The line of old skins. One draw call for all of them: a painted shape whose stripes are read from a small table.
import * as THREE from 'three';
import {COLOURS} from '../core/colours.js';
import {smooth,lerp} from '../core/util.js';
const MAX=60,SW=1.5,SH=1.14;
function paint(){const c=document.createElement('canvas');c.width=512;c.height=384;const g=c.getContext('2d');g.lineCap=g.lineJoin='round';
 // drawn twice, a fat dark pass and a light one, so the outline runs round the whole empty skin
 const limb=(x0,y0,x1,y1,x2,y2,w,e)=>{g.lineWidth=w+e;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(x1,y1,x2,y2);g.stroke();};
 const shape=(col,e)=>{g.fillStyle=g.strokeStyle=col;
  for(let i=0;i<46;i++){const k=i/45,a=.1+k*7.4,r=62*(1-k*.8),x=430-Math.cos(a)*r*.9+(1-k)*4,y=214-Math.sin(a)*r+k*6;g.beginPath();g.arc(x,y,(17-k*9)+e/2,0,7);g.fill();}   // limp curl of tail
  limb(204,196,196,262,186,304,30,e);limb(186,306,170,322,158,316,20,e);limb(188,306,198,326,208,320,18,e);
  limb(320,188,338,256,320,300,32,e);limb(320,304,304,320,292,314,20,e);limb(322,304,334,324,344,316,18,e);
  g.lineWidth=e+4;g.beginPath();g.moveTo(34,150);g.quadraticCurveTo(44,118,84,92);g.quadraticCurveTo(120,48,168,30);g.quadraticCurveTo(176,64,178,92);
  g.quadraticCurveTo(268,20,342,108);g.quadraticCurveTo(372,146,392,196);g.quadraticCurveTo(360,226,318,214);g.quadraticCurveTo(262,240,204,220);g.quadraticCurveTo(168,214,142,186);g.quadraticCurveTo(86,190,50,172);g.quadraticCurveTo(32,164,34,150);g.closePath();g.fill();g.stroke();};
 shape('#6f6f86',15);shape('#ffffff',0);g.globalCompositeOperation='source-atop';
 let q=g.createLinearGradient(0,30,0,330);q.addColorStop(0,'rgba(120,120,150,0)');q.addColorStop(1,'rgba(90,90,125,.5)');g.fillStyle=q;g.fillRect(0,0,512,384);
 g.fillStyle='rgba(70,70,110,.2)';for(let i=0;i<34;i++){const x=196+(i*47)%180,y=74+(i*29)%130;g.beginPath();g.ellipse(x,y,5+i%3*2,4+i%2*2,0,0,7);g.fill();}
 g.strokeStyle='rgba(60,60,100,.3)';g.lineWidth=6;for(const [a,b,x,y] of [[186,96,204,196],[260,66,268,212],[336,112,322,196]]){g.beginPath();g.moveTo(a,b);g.quadraticCurveTo((a+x)/2+14,(b+y)/2,x,y);g.stroke();}
 g.strokeStyle='rgba(60,60,100,.55)';g.lineWidth=5;g.beginPath();g.moveTo(40,152);g.quadraticCurveTo(82,162,126,146);g.stroke();
 g.globalCompositeOperation='destination-out';g.beginPath();g.arc(112,112,17,0,7);g.fill();g.globalCompositeOperation='source-over';g.lineWidth=6;g.strokeStyle='#6f6f86';g.stroke();
 return c;}
export function createSkinLine(ctx){
 const group=new THREE.Group(),tab=new Uint8Array(MAX*6*4),pal=new THREE.DataTexture(tab,6,MAX,THREE.RGBAFormat,THREE.UnsignedByteType);pal.magFilter=pal.minFilter=THREE.NearestFilter;
 const map=new THREE.CanvasTexture(paint());map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 const geo=new THREE.PlaneGeometry(SW,SH,10,6);geo.translate(0,-SH*.42,0);const ids=new Float32Array(MAX);for(let i=0;i<MAX;i++)ids[i]=i;geo.setAttribute('iid',new THREE.InstancedBufferAttribute(ids,1));
 const U={uT:{value:0},uPal:{value:pal}},mat=new THREE.MeshStandardMaterial({map,alphaTest:.5,side:THREE.DoubleSide,roughness:.8});
 mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float iid;uniform float uT;varying float vId;varying vec2 vS;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvId=iid;vS=uv;float hang=1.-uv.y;transformed.z+=(sin(uT*1.25+iid*1.7+uv.x*3.6)*.13+sin(uv.x*9.+iid)*.05)*hang;transformed.x+=sin(uT*.9+iid*2.1)*.05*hang*hang;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uPal;varying float vId;varying vec2 vS;')
   .replace('#include <map_fragment>',`#include <map_fragment>
   {int row=int(vId+.5);vec4 own=texelFetch(uPal,ivec2(5,row),0);float n=max(3.,floor(own.a*255.+.5)-200.),b=(vS.x-.34)/.4*n+sin(vS.y*17.+vS.x*5.)*.16;int k=b<0.||b>=n?5:int(b);vec4 c=texelFetch(uPal,ivec2(k,row),0);if(c.a<.5)c=own;diffuseColor.rgb*=pow(c.rgb,vec3(2.2));}`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.42;');};
 const mesh=new THREE.InstancedMesh(geo,mat,MAX);mesh.count=0;mesh.frustumCulled=false;mesh.layers.enable(1);
 const pegs=new THREE.InstancedMesh(new THREE.BoxGeometry(.07,.24,.09),new THREE.MeshStandardMaterial({color:'#f2c179',roughness:.8}),MAX*2);pegs.count=0;pegs.frustumCulled=false;
 const ropes=[],rope=new THREE.MeshStandardMaterial({color:'#e8d3a4',roughness:.9});
 // a tall screen gets short rows, so that every skin is seen whole; a long year of skins gets smaller ones
 const F={per:5,sp:1.62,sc:1,rows:3,dy:1.02,y0:3.3,sag:.03},fit=()=>{const tall=ctx.ui.W<ctx.ui.H*.8;if(tall){const few=n<=12;Object.assign(F,few?{per:3,sp:1.16,sc:.74,rows:4,dy:.98,y0:3.7,sag:.05}:{per:5,sp:.72,sc:.46,rows:7,dy:.6,y0:3.5,sag:.04});}else Object.assign(F,n<=15?{per:5,sp:1.62,sc:1,rows:3,dy:1.02,y0:3.3,sag:.03}:{per:9,sp:.92,sc:.58,rows:5,dy:.66,y0:3.2,sag:.02});};
 const sag=(x,r)=>F.y0+r*F.dy+x*x*F.sag,rowZ=r=>-1.5-r*.5;let hung='';
 function strings(){const k=[F.per,F.dy].join();if(k===hung)return;hung=k;ropes.forEach((m,r)=>{const pts=[];for(let i=0;i<=20;i++){const x=(-10+i)*.6;pts.push(new THREE.Vector3(x,sag(x,r),rowZ(r)));}m.geometry.dispose();m.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.024,5);});}
 for(let r=0;r<7;r++){const m=new THREE.Mesh(new THREE.BufferGeometry(),rope);ropes.push(m);group.add(m);}
 group.add(mesh,pegs);
 const M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new THREE.Vector3(),s=new THREE.Vector3(),col=new THREE.Color();let n=0,fly=null,list=[];
 const slot=(i,out)=>{const P=F.per,r=Math.floor((n-1)/P)-Math.floor(i/P),k=i%P,m=r===0?(n-1)%P+1:P,x=(k-(m-1)/2)*F.sp;out.set(x,sag(x,r),rowZ(r));return r;};
 function row(i,sk){const o=i*24,all=sk.bands||[],five=all.slice(-5),rest=all.slice(0,-5);for(let k=0;k<6;k++){const h=k<5?COLOURS[five[k]]:null;if(k===5){col.set('#f0e2cc');if(rest[0])col.lerp(new THREE.Color(COLOURS[rest[0]]),.5);if(rest[1])col.lerp(new THREE.Color(COLOURS[rest[1]]),.45);}else if(h)col.set(h);
  const x=col.getHex(THREE.SRGBColorSpace);tab[o+k*4]=x>>16;tab[o+k*4+1]=x>>8&255;tab[o+k*4+2]=x&255;tab[o+k*4+3]=k===5?200+Math.min(5,all.length):h?255:0;}pal.needsUpdate=true;}
 function place(){let pc=0;fit();strings();const gx=0;for(let i=0;i<n;i++){const r=slot(i,p);let sc=F.sc,rot=0;const on=fly&&fly.i===i;if(on){const k=smooth(fly.t);const tx=p.x,ty=p.y,tz=p.z;p.set(lerp(fly.x-gx,tx,k),lerp(fly.y,ty,k)+Math.sin(k*Math.PI)*(ctx.ui.W<ctx.ui.H*.8?1.1:.12),lerp(.6,tz,smooth(Math.min(1,k*1.6))));sc=lerp(.75,F.sc,k);rot=Math.sin(k*9)*.5*(1-k);}
   if(r>=F.rows||r<0){sc=.0001;}e.set(0,0,rot);q.setFromEuler(e);s.setScalar(sc);M.compose(p,q,s);mesh.setMatrixAt(i,M);
   if(!on&&sc>.1)for(const dx of [-.3*sc,.18*sc]){s.setScalar(Math.max(.6,sc));p.x+=dx;p.y+=.02;p.z+=.03;M.compose(p,q,s);pegs.setMatrixAt(pc++,M);p.x-=dx;p.y-=.02;p.z-=.03;}}
  mesh.count=n;pegs.count=pc;mesh.instanceMatrix.needsUpdate=true;pegs.instanceMatrix.needsUpdate=true;ropes.forEach((m,r)=>m.visible=n>0&&(r===0||r<F.rows&&Math.floor((n-1)/F.per)>=r));}
 return{group,set(skins){list=skins.slice(-MAX);n=list.length;list.forEach((k,i)=>row(i,k));fly=null;place();},
  // the skin leaves Ziki's back and lands on the line; done(1) when it hangs
  hang(sk,x,y){if(n>=MAX){list.shift();list.forEach((k,i)=>row(i,k));}list.push(sk);n=list.length;row(n-1,sk);fly={i:n-1,x,y,t:0};place();},
  get rows(){return Math.min(F.rows,Math.max(1,Math.ceil(n/F.per)));},get top(){return F.y0+(this.rows-1)*F.dy;},get flying(){return !!fly;},get last(){slot(Math.max(0,n-1),p);return p;},refit(){place();},
  update(dt,t){U.uT.value=t;if(fly){fly.t+=dt/1.5;if(fly.t>=1)fly=null;place();}}};
}
