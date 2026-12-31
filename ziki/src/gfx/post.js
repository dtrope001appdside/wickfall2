// The one full-screen pass: soft bloom and sun haze from the picture's own small copies, the grey of the Hush,
// the flood of colour, film curve, grading, vignette and a hair of dither.
import * as THREE from 'three';
export function createPost(){
 const un={tS:{value:null},tD:{value:null},uPx:{value:new THREE.Vector2()},uSun:{value:new THREE.Vector3(.5,.7,0)},uBloom:{value:.5},uCrisp:{value:.8},uGrey:{value:0},uFl:{value:new THREE.Vector4(0,0,0,-1)},uFlC:{value:new THREE.Color()},uFlE:{value:0},uInv:{value:new THREE.Matrix4()},uEye:{value:new THREE.Vector3()},
  uExp:{value:1},uSat:{value:1},uCon:{value:1},uVig:{value:.3},uLift:{value:new THREE.Color()},uGain:{value:new THREE.Color()},uSunC:{value:new THREE.Color()},uT:{value:0},uAsp:{value:1},uTear:{value:new THREE.Vector4(.5,.4,0,0)}/* a ring that tears the colours apart: middle, radius, strength */};
 const fs=`precision highp float;uniform sampler2D tS;uniform highp sampler2D tD;uniform vec2 uPx;uniform vec3 uSun,uEye,uFlC,uLift,uGain,uSunC;uniform vec4 uFl,uTear;uniform mat4 uInv;uniform float uCrisp,uBloom,uGrey,uFlE,uExp,uSat,uCon,uVig,uT,uAsp;varying vec2 v;
 float h2(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
 // The curve bends lightness only; the ratio between red, green and blue is then opened up as the eye (and every hex colour) counts it.
 // Without that second step orange lands on red and yellow on orange. The scenery gets only half of it, so that it stays rich.
 vec3 film(vec3 x,float own){x=max(x*uExp,1e-4);const vec3 L=vec3(.3,.56,.14);float l=dot(x,L);vec3 r=pow(x/l,vec3(mix(.76,.52,own)));r/=dot(r,L);vec3 y=r*l;vec3 a=clamp((y*(2.36*y+.05))/(y*(2.28*y+.66)+.13),0.,1.);float t=(l*(2.36*l+.05))/(l*(2.28*l+.66)+.13);vec3 k=r*t;k=mix(k,vec3(t),clamp((max(k.r,max(k.g,k.b))-1.)*.7,0.,1.));return clamp(mix(a,k,.8),0.,1.);}
 float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 q=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1,0),vec2(12.9,78.2)),dot(i+vec2(0,1),vec2(12.9,78.2)),dot(i+1.,vec2(12.9,78.2))))*43758.5);return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);}
 void main(){vec2 uv=v;float ring=0.,inside=0.;
 #ifdef FLOOD
  float dz=texture2D(tD,uv).r;vec4 wp=uInv*vec4(vec3(uv,dz)*2.-1.,1.);wp.xyz/=wp.w;vec3 ry=wp.xyz-uEye;vec2 pp=uEye.xy+ry.xy*((uFl.z-uEye.z)/min(ry.z,-.01))-uFl.xy;
  // the wave is one circle on the plane of the run. What stands farther back is reached a breath later, but all of the far distance, sky and all, at once: no blotches
  float deep=3.4*(1.-exp(-max(uFl.z-wp.z,0.)*.09));float D=length(pp)*1.9+deep;D+=(n2(pp*.34+uT*.3)-.5)*1.5;float wd=1.3+uFl.w*.12;float q=(uFl.w-D)/wd;inside=smoothstep(-.12,.35,q);ring=exp(-q*q*2.2)*uFlE;float lead=exp(-max(-q,0.)*1.6)*step(q,0.)*uFlE;
  uv+=normalize(uv-.5+1e-4)*ring*.012;
 #endif
  vec4 s=texture2D(tS,uv);vec3 c=s.rgb;
  // the picture is smaller than the page: bring its edges back. Each point is pushed away from its four neighbours, never beyond the brightest or darkest of them, so no halos
  {vec3 n0=texture2D(tS,uv+vec2(0.,uPx.y)).rgb,n1=texture2D(tS,uv-vec2(0.,uPx.y)).rgb,n2_=texture2D(tS,uv+vec2(uPx.x,0.)).rgb,n3=texture2D(tS,uv-vec2(uPx.x,0.)).rgb;
   vec3 lo=min(c,min(min(n0,n1),min(n2_,n3))),hi=max(c,max(max(n0,n1),max(n2_,n3)));vec3 d=c-(n0+n1+n2_+n3)*.25;float calm=1./(1.+dot(abs(d),vec3(1.2)));c=clamp(c+d*uCrisp*calm,lo,hi);}
  if(uTear.w>.001){vec2 d=uv-uTear.xy;float r=length(d*vec2(uAsp,1.)),q=(r-uTear.z)/(.10+uTear.z*.22),g=exp(-q*q)*uTear.w;vec2 o=d/max(r,.02)*g;c.r=texture2D(tS,uv-o).r;c.g=texture2D(tS,uv-o*.35).g;c.b=texture2D(tS,uv+o*.6).b;}
 #ifdef BLOOM
  float j=h2(gl_FragCoord.xy);vec2 o=uPx*8.;
  vec3 b=textureLod(tS,uv+o*vec2(1.,.4),3.).rgb+textureLod(tS,uv+o*vec2(-.4,1.),3.).rgb+textureLod(tS,uv+o*vec2(-1.,-.4),3.).rgb+textureLod(tS,uv+o*vec2(.4,-1.),3.).rgb;
  vec3 b2=textureLod(tS,uv+o*4.*vec2(.7,.7),5.).rgb+textureLod(tS,uv+o*4.*vec2(-.7,.7),5.).rgb+textureLod(tS,uv+o*4.*vec2(-.7,-.7),5.).rgb+textureLod(tS,uv+o*4.*vec2(.7,-.7),5.).rgb;
  b=b*.25*.6+b2*.25*.55;vec3 bb=max(b-.62,0.);float own=clamp(s.a,0.,1.);c+=mix(bb,vec3(dot(bb,vec3(.3,.56,.14)))*.6,own*.7)*uBloom;c=mix(c,b,uBloom*.05*(1.-own));
  if(uSun.z>.02){vec2 d=(uSun.xy-uv)/float(RAYS)*.82;vec2 p=uv+d*(.3+.4*j);float e=0.;for(int i=0;i<RAYS;i++){vec3 q=textureLod(tS,p,4.7).rgb;e+=max(dot(q,vec3(.3,.5,.2))-.85,0.);p+=d;}e/=float(RAYS);vec2 r=(uv-uSun.xy)*vec2(uAsp,1.);c+=uSunC*min(e,1.2)*uSun.z*.38*exp(-dot(r,r)*1.6);}
 #endif
  float g=uGrey*(1.-clamp(s.a,0.,1.))*(1.-inside);
  c=film(c,clamp(s.a,0.,1.));
  float l=dot(c,vec3(.3,.56,.14));c=mix(vec3(l),c,uSat);c=clamp((c-.42)*uCon+.42,0.,1.);float keep=clamp(s.a,0.,1.)*.85;c=mix(uLift*(1.-c)*.55+c,c,max(keep,.35+.65*smoothstep(0.,.5,l)))*mix(uGain,vec3(1.),keep);
  // the Hush: colour runs out, darks lift a little, the paper shows
  if(g>.001){float gl=dot(c,vec3(.34,.5,.16));gl=smoothstep(-.06,1.04,gl);float pp=n2(gl_FragCoord.xy*.35)*.025;vec3 gr=mix(vec3(.235,.24,.29),vec3(.86,.86,.875),gl)-pp;c=mix(c,gr,g);}
 #ifdef FLOOD
  float own2=clamp(s.a,0.,1.);float e=ring*(1.-.55*own2);float sp=smoothstep(.86,1.,n2(wp.xy*2.6+wp.z+uT*2.))*lead*smoothstep(26.,10.,D);
  float d2=length(pp)+(n2(pp*.34+uT*.3)-.5)*.8,R2=max(uFl.w-3.4,uFl.w*.2)/1.9+1.2*uFlE;float a2=(R2-d2)/(.35+R2*.07);float air=exp(-a2*a2)*uFlE;float tw=smoothstep(.8,1.,n2(pp*3.2-uT*1.3))*exp(-a2*a2*.35)*uFlE;
  // the wave is paint, not light: it lays its own full colour over the grey and never fades it toward white
  vec3 hue=mix(uFlC,vec3(1.,.97,.86),ring*ring*.16);float lm=dot(c,vec3(.3,.56,.14));vec3 wash=uFlC*(.62+.7*lm);c=mix(c,wash,clamp(e*.86+lead*.30*(1.-.6*own2),0.,1.));c=mix(c,hue,e*e*.26);c=mix(c,mix(uFlC,vec3(1.,.97,.88),.3),clamp(sp*.9,0.,1.));
  c=mix(c,uFlC*(.95+.25*lm),clamp(air*.42*(1.-inside*.5),0.,1.));c=mix(c,mix(uFlC,vec3(1.,.98,.9),.45),clamp(tw*.8,0.,1.));float after=inside*uFlE*exp(-max(q,0.)*.9);float la=dot(c,vec3(.3,.56,.14));c=mix(vec3(la),c,1.+after*.55);c+=uFlC*after*.1;
 #endif
  vec2 r=(v-.5)*vec2(mix(1.,uAsp,.35),1.);c*=1.-uVig*smoothstep(.18,.95,dot(r,r)*2.1);
  c+=(h2(gl_FragCoord.xy+7.)-.5)/200.;
  gl_FragColor=vec4(c,1.);}`;
 const m=new THREE.ShaderMaterial({uniforms:un,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:fs,depthTest:false,depthWrite:false,defines:{RAYS:6}});const m2=m.clone();m2.uniforms=un;m2.defines={RAYS:6,FLOOD:1};
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));
 const q=new THREE.Mesh(g,m);q.frustumCulled=false;const scene=new THREE.Scene();scene.add(q);scene.matrixWorldAutoUpdate=false;const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 return{un,scene,cam,use(f){q.material=f?m2:m;},set(k,on){for(const x of[m,m2]){const w=on===true?1:on;if(on?x.defines[k]===w:!(k in x.defines))continue;if(on)x.defines[k]=w;else delete x.defines[k];x.needsUpdate=true;}}};}
