// THE SHIFT as a picture: up to three fronts that roll from Ziki to the horizon, one behind the other, each turning the world into its other time.
// Every shader of the run reads them from U (gfx/shade.js); whoever builds in JavaScript asks at(distance). Nothing is made at a flip: all of it is there from the start.
import * as THREE from 'three';
import {U,raw} from '../../gfx/shade.js';
import {clamp,damp} from '../../core/util.js';
import {premult,MOTE,STREAK,RING,FLARE,CHIP,SCENE} from './pool.js';
import {PAINT} from '../moods.js';
const {exp,min,max,sin,cos,random,PI}=Math,END=640,OUT=1e5,C=h=>new THREE.Color(h),rr=(a,b)=>a+random()*(b-a);
const TO=[{a:C('#ff7a1a'),b:C('#ffb347')},{a:C('#2aa8ff'),b:C('#ffd76a')}].map(o=>(o.a.multiplyScalar(1.5),o.b.multiplyScalar(1.25),o));
// how far a front has come after t seconds: slow enough round Ziki to be seen, then ever faster, at the horizon after .45 s
const reach=t=>3.1*(exp(t*11.2)-1),sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
export function createWave(ctx,env){const{scene,quality:Q}=env,low=Q==='low',gfx=ctx.gfx,wv=U.uWv.value,we=U.uWe.value,F=[]/* newest first: {t, r} */;let calm=1,state=0,mix=0,fest=1,tear=0,big=0,born=0,world=-1,clock=U.uT.value,since=9,busy=false;
 // the wall of light that is the front in the air: a ring round Ziki, torn at its upper edge
 const g=new THREE.CylinderGeometry(1,1,1,low?40:72,1,true);g.translate(0,.5,0);
 const un={uR:{value:1},uK:{value:0},uH:{value:1},uF:{value:0},uCa:{value:new THREE.Color()},uCb:{value:new THREE.Color()}};
 const m=premult(raw(`uniform float uR,uH;uniform vec3 uCam;varying vec2 v;void main(){v=vec2(uv.x,position.y);vec4 w=vec4(position.x*uR,-1.4+position.y*uH,position.z*uR,1.);gl_Position=projectionMatrix*viewMatrix*w;}`,
  `uniform float uK,uF,uR;uniform sampler2D uPaint;uniform vec3 uCa,uCb;varying vec2 v;void main(){float y=v.y,a=v.x;float n=texture2D(uPaint,vec2(a*9.,y*.10-uF*1.3)).g*.6+texture2D(uPaint,vec2(a*31.,y*.22-uF*2.6)).g*.4,e=texture2D(uPaint,vec2(a*5.,.3+uF*.2)).r;
   float top=.35+.65*e;float k=smoothstep(top,0.,y);k*=k;float st=smoothstep(.47,.66,n+.16*(1.-y));float foot=exp(-y*11.);vec3 c=mix(uCa,uCb,smoothstep(.0,.5,y+n*.3-.2));c=c*(st*k*1.25+k*.12)+vec3(1.,.97,.9)*(foot*.8+st*k*k*.5);float A=clamp(st*k*.5+foot*.4,0.,1.);gl_FragColor=vec4(c*uK,A*uK*.5);}`,un,{plain:true}));
 const walls=[0,1].map(i=>{const mm=i?m.clone():m;mm.uniforms=i?{...m.uniforms,uR:{value:1},uK:{value:0},uH:{value:1},uCa:{value:new THREE.Color()},uCb:{value:new THREE.Color()}}:m.uniforms;const o=new THREE.Mesh(g,mm);o.frustumCulled=false;o.layers.set(1);o.renderOrder=25;scene.add(o);return{o,u:mm.uniforms,m:mm};});
 const paint=w=>{if(w===world||!PAINT[w])return;world=w;const p=PAINT[w];p.t.forEach((h,i)=>{const c=U['uT'+(i+1)].value.set(h);if(i===4)c.multiplyScalar(p.lum);});U.uTs.value.set(p.s[0],p.s[1]*.6/* patterns beside the way whisper */,p.s[2],p.s[3]);gfx.aurora(p.a[0],p.a[1],p.a[2]);};
 const put=()=>{for(let i=0;i<3;i++){const f=F[i],r=f?f.r:OUT;if(i===0){wv.x=r;we.x=f?f.e:0;}else if(i===1){wv.y=r;we.y=f?f.e:0;}else{wv.z=r;we.z=f?f.e:0;}}wv.w=state;
  // two places in the uniforms may not be swapped: a front that has arrived lies behind all that are still on their way, so it can go
  for(let i=0;i<2;i++){const f=F[i],q=walls[i];q.o.visible=!!f&&f.r<150||born<3;if(!f){q.u.uK.value=0;continue;}q.u.uR.value=max(.3,f.r);q.u.uH.value=2.2+f.r*.42;q.u.uK.value=f.k*f.e*sm(0,2,f.r)*sm(150,60,f.r)*(ctx.reduced?.4:1);q.u.uCa.value.copy(TO[f.s].a);q.u.uCb.value.copy(TO[f.s].b);}};
 const W={get then(){return state;},get mix(){return mix;},get busy(){return busy;},get fronts(){return F;},
  // which time it is so far from Ziki: 0 now, 1 then. w: how wide the change is (m), lag: how much later it comes there (m)
  at(D,w=1,lag=0){D+=lag;let k=1-state;for(let i=2;i>=0;i--){const f=F[i],s=i===1?1-state:state,q=f?sm(-w,w,f.r-D):1;k+=(s-k)*q;}return k;},
  // the same as the vertices of a piece of one time see it, 0 gone .. 1 there
  there(phase,D){if(!phase)return 1;const w=1.2+.16*D,k=W.at(D,w,w*.6);return phase===2?k:1-k;},
  flip(then,pool,perfect){then=then?1:0;if(then===state)return;state=then;calm=since<.7?.3:1; /* quick flips: no bright walls, slow light (nobody may be flashed at) */F.unshift({t:0,r:0,e:1,s:then,k:calm});if(F.length>3)F.pop();since=0;tear=max(tear,ctx.reduced?.25:perfect?1:.62);big=perfect?1:big;busy=true;put();if(pool&&calm===1)W.sparks(pool,then,perfect);},
  perfect(pool){tear=ctx.reduced?.3:1;big=1;if(pool)W.sparks(pool,state,true);},
  sparks(pool,then,perfect){const k=(low?.45:Q==='mid'?.75:1)*(ctx.reduced?.4:1),c=TO[then],n=Math.round((perfect?60:58)*k),by=(K,x,y,z,vx,vy,vz,l,s,f,d,col,ex,late,lum)=>pool.put(K+SCENE,x,y,z,vx,vy,vz,l,s,f,d,col,ex,late,lum);
   by(FLARE,0,1,-.2,0,0,0,.2,perfect?1.5:2,0,1,c.b,0,0,.6);for(const q of[0,.05])by(RING,0,.07,0,0,0,0,.42,5+q*60,0,1,q?c.b:c.a,0,q,perfect?.45:.8);
   for(let i=0;i<n;i++){const a=i*2.39996,s=rr(9,30),x=cos(a),z=sin(a),q=i%3;by(q?STREAK:MOTE,x*.6,rr(.1,1.6),z*.6,x*s,rr(.5,7),z*s,rr(.3,.75),rr(.07,.16),q?5:-2,1.1,i%4?c.b:c.a,0,rr(0,.05),perfect?.7:1.1);}
   // chips of the old time torn off along the way
   for(let i=0;i<n*.5;i++){const x=rr(-5.5,5.5),z=-rr(4,38);by(i&1?CHIP:MOTE,x,.1,z,rr(-1,1),rr(3,9),rr(-4,4),rr(.4,.9),rr(.06,.16),i&1?16:3,1,i%3?c.b:c.a,0,Math.log(-z/3.1+1)/11.2,1.1);}},
  reset(s=0){state=s?1:0;F.length=0;mix=state;tear=big=0;busy=false;put();gfx.mixTimes(mix);},
  update(R){const now=U.uT.value,dt=clamp(now-clock,0,.05);clock=now;born++;since+=dt;un.uF.value=now%60;paint(R.sec.world);
   for(const f of F){f.t+=dt;f.r=reach(f.t);f.e=sm(END,220,f.r);}while(F.length&&F[F.length-1].r>END)F.pop();busy=F.length>0;const c=TO[state];U.uWa.value.copy(c.a);U.uWb.value.copy(c.b);
   mix=damp(mix,state,(state?7:8)*(calm<1?.4:1),dt);if(Math.abs(mix-state)<.004)mix=state;gfx.mixTimes(mix);
   // the festival flares up when the guardian takes Ziki on its back, then all lights go down and leave the stage to the two
   fest=damp(fest,R.ride>0?(R.rideT||R.ride)-R.ride<.9?1.5:.55:1,3,dt);U.uFest.value=fest;tear=max(0,tear-dt*(big?1.7:2.5));if(!tear)big=0;const T=gfx.tear;if(T){T.w=tear*tear*(big?.05:.026);T.z=.06+(1-tear)*(big?1.05:.9);T.x=.5;T.y=.38;}put();},
  dispose(){W.reset(0);gfx.aurora('#000','#000',0);U.uFest.value=1;for(const q of walls){scene.remove(q.o);q.m.dispose();}g.dispose();}};
 W.reset(0);return W;}
