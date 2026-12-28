// Sky: an expensive HDR panorama baked once on the GPU per theme, plus cheap live layers (lightning, aurora, stars, storm mood).
import * as THREE from 'three';
import {V,bake,lin,SKYUV,UB} from './world_core.js';
const dir=(az,el)=>{const a=az*Math.PI/180,e=el*Math.PI/180;return V(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));};
export const SKY={
 volcano:{sun:dir(118,11),light:[1.0,.60,.36],li:4.6,fog:[.085,.060,.078],fogSun:[.95,.33,.11],fogP:[.00052,.0026,.045,0],hemi:[[.44,.50,.68],[.30,.17,.12],1.05],env:.5},
 city:{sun:dir(-35,52),light:[.55,.68,1.0],li:1.5,fog:[.030,.045,.085],fogSun:[.07,.06,.13],fogP:[.0011,.02,.045,8],hemi:[[.36,.46,.72],[.34,.14,.36],1.35],env:1.1},
 ice:{sun:dir(62,9),light:[1.0,.68,.42],li:5.6,fog:[.10,.17,.33],fogSun:[1.15,.52,.26],fogP:[.00055,.0030,.035,4],hemi:[[.30,.46,.85],[.16,.26,.48],.75],env:.62},
 ruins:{sun:dir(-62,17),light:[1.0,.62,.29],li:6.2,fog:[.26,.31,.38],fogSun:[1.35,.62,.20],fogP:[.00038,.0009,.06,2],hemi:[[.38,.55,.85],[.40,.30,.18],.62],env:.55}};
const COM=`uniform vec3 uS;const float TAU=6.2831853;
vec3 dirOf(vec2 u){float a=(u.x-.5)*TAU,e=(u.y-.5)*3.14159265;return vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,4.1);a*=.5;}return s;}
float fb4(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,4.1);a*=.5;}return s;}
// cloud slab on a flat layer: density at direction r, height scale h
vec3 plane(vec3 r,float h){return vec3(r.xz/max(r.y+.06,.02)*h,0.).xzy;}
`;
// each writes vec3 C from r (direction)
const BAKE={
 volcano:`
 float y=r.y;vec3 C=mix(vec3(.82,.21,.05),vec3(.13,.036,.070),smoothstep(-.02,.20,y));C=mix(C,vec3(.022,.018,.050),smoothstep(.13,.52,y));
 float sd=max(dot(r,uS),0.);C+=vec3(1.6,.62,.16)*pow(sd,9.)*.9+vec3(3.,1.5,.5)*pow(sd,90.);
 // smoke decks, lit from below by the lava and rimmed by the low sun
 for(int L=0;L<2;L++){float l=float(L);vec3 p=plane(r,1.1+l*1.3)+vec3(l*7.,l*3.,0.);vec3 w=vec3(fb4(p*1.3),0.,fb4(p*1.3+9.))*1.4;float d=smoothstep(.44-.05*l,.78,fb(p*(1.2+l)+w));d*=smoothstep(-.005,.10,y);
  float d2=fb4(p*(1.2+l)+w+uS*.35);float lit=clamp((.62-d2)*2.6,0.,1.);
  vec3 cc=mix(vec3(.035,.018,.03),vec3(.95,.24,.06),lit*(.13+.87*pow(sd,2.)));cc+=vec3(.55,.09,.015)*smoothstep(.45,.0,y)*(.35+lit*.5);C=mix(C,cc,d*.93);}
 C=mix(C,vec3(.72,.2,.06)*(.75+.6*pow(sd,3.)),smoothstep(.07,-.03,y));`,
 city:`
 float y=r.y;vec3 C=mix(vec3(.05,.055,.12),vec3(.012,.018,.045),smoothstep(0.,.5,y));
 vec3 p=plane(r,1.5);vec3 w=vec3(fb4(p),0.,fb4(p+5.))*2.;float d=fb(p*1.6+w),d2=fb4(p*1.6+w+vec3(.25,0.,.2));
 float sh=clamp((d-d2)*5.+.42,0.,1.);vec3 cc=mix(vec3(.012,.016,.035),vec3(.10,.115,.2),sh);
 cc+=vec3(.34,.06,.28)*smoothstep(.34,.0,y)*(.25+.75*sh)*(.6+.4*sin(atan(r.z,r.x)*2.+1.))+vec3(.02,.2,.28)*smoothstep(.28,.0,y)*(.2+.8*sh)*(.5+.5*sin(atan(r.z,r.x)*3.));
 C=mix(C,cc,smoothstep(.22,.5,d)*smoothstep(-.02,.06,y));float m=max(dot(r,uS),0.);C+=vec3(.12,.16,.28)*pow(m,14.)*(.4+sh);
 C=mix(C,vec3(.075,.055,.13),smoothstep(.12,-.04,y));`,
 ice:`
 float y=r.y;vec3 C=mix(vec3(.62,.34,.32),vec3(.13,.22,.47),smoothstep(-.02,.2,y));C=mix(C,vec3(.022,.060,.20),smoothstep(.10,.5,y));C=mix(C,vec3(.006,.016,.07),smoothstep(.4,1.,y));
 float sd=max(dot(r,uS),0.);C+=vec3(1.5,.8,.36)*pow(sd,7.)*.75+vec3(3.,2.,1.2)*pow(sd,120.)*1.5;float disc=smoothstep(.99955,.9998,dot(r,uS));C+=vec3(38.,26.,15.)*disc;
 // halo: ice-crystal ring round the sun
 float an=acos(clamp(dot(r,uS),-1.,1.));C+=vec3(.7,.55,.4)*exp(-pow((an-.38)/.018,2.))*.5*smoothstep(-.02,.1,y);
 vec3 p=plane(r,1.4);p.x*=.45;vec3 w=vec3(fb4(p*.8),0.,fb4(p*.8+4.))*1.6;float d=smoothstep(.47,.85,fb(p*1.5+w))*smoothstep(0.,.14,y);
 C=mix(C,mix(vec3(.13,.19,.36),vec3(1.7,.80,.42),pow(sd,1.6)),d*.62);C=mix(C,vec3(.20,.23,.38)+vec3(1.1,.45,.16)*pow(sd,3.)*.9,smoothstep(.05,-.03,y));`,
 ruins:`
 float y=r.y;vec3 C=mix(vec3(.92,.46,.17),vec3(.17,.38,.55),smoothstep(-.02,.24,y));C=mix(C,vec3(.022,.115,.32),smoothstep(.12,.7,y));
 float sd=max(dot(r,uS),0.);C+=vec3(1.5,.78,.26)*pow(sd,6.)*.7+vec3(3.,2.,1.)*pow(sd,80.);C+=vec3(44.,30.,15.)*smoothstep(.9994,.9998,dot(r,uS));
 // towering cumulus on the horizon: domain is direction space so they stand up instead of lying on a plane
 float az=atan(r.z,r.x);vec3 q=vec3(cos(az),0.,sin(az))*3.4;q.y=y*6.5;vec3 w=vec3(fb4(q*1.4),fb4(q*1.4+3.),fb4(q*1.4+7.));float base=fb(q*1.15+w*.9);
 float top=.09+.30*n3(vec3(cos(az)*2.2,2.,sin(az)*2.2));float d=smoothstep(.0,.10,base-.36-smoothstep(.0,top,y)*.28)*smoothstep(-.03,.03,y);
 float o=fb(q*1.15+w*.9+uS*vec3(.30,.55,.30));float lit=clamp((base-o)*4.2+.45,0.,1.);
 vec3 cc=mix(vec3(.15,.15,.25),vec3(1.75,.98,.48),lit);cc+=vec3(1.,.5,.2)*pow(sd,4.)*(1.-d*.4);cc=mix(cc,vec3(.80,.46,.26),smoothstep(.12,-.01,y)*.6);C=mix(C,cc,d*.96);
 vec3 p=plane(r,1.2);p.x*=.5;float ci=smoothstep(.5,.9,fb(p*1.4+vec3(fb4(p),0.,0.)*2.))*smoothstep(.12,.4,y);C=mix(C,vec3(1.1,.72,.48),ci*.5);C=mix(C,vec3(.85,.48,.22),smoothstep(.03,-.03,y));`};
const LIVE={
 volcano:`float n=texture2D(uNoise,vec2(d.x,d.z)/(abs(d.y)+.35)*.35+uT*.0035).r;C*=.86+.3*n;C+=vec3(.6,.22,.5)*uFlash*smoothstep(.0,.5,d.y+.1)*n*1.4;`,
 city:`vec2 q=d.xz/(d.y+.22);float n=texture2D(uNoise,q*.09+uT*.006).r,n2=texture2D(uNoise,q*.21-uT*.004).r;C*=.65+.8*n*n2*1.6;C+=vec3(.55,.62,1.05)*uFlash*(.15+1.7*pow(n*n2*1.9,2.))*smoothstep(-.05,.3,d.y);`,
 ice:`float st=0.;{vec3 g=d*170.;vec3 i=floor(g);float h=fract(sin(dot(i,vec3(12.98,78.23,37.7)))*43758.5);st=step(.9975,h)*smoothstep(.5,.1,length(fract(g)-.5))*(.5+.5*sin(uT*3.+h*900.));}C+=st*smoothstep(.25,.7,d.y)*1.2;
  float az=atan(d.x,d.z);/* every azimuth term wraps a whole number of times: no seam */const float K=.15915494;for(int i=0;i<3;i++){float f=float(i);float c=.30+.10*f+.07*sin(az*2.+uT*.05+f*2.)+.05*textureLod(uNoise,vec2(az*K*2.+f*.3,uT*.006+f*.37),0.).r;float t=(d.y-c);float ray=textureLod(uNoise,vec2(az*K*12.+f*.4+t*.1,uT*.012+f*.2),0.).r;
   float b=smoothstep(-.012,.02,t)*exp(-max(t,0.)*(7.-f))*pow(ray,1.7)*smoothstep(.2,.65,textureLod(uNoise,vec2(az*K*2.-uT*.004,f*.31),0.).r+.15);C+=mix(vec3(.1,1.25,.62),vec3(.5,.2,1.15),clamp(t*3.4,0.,1.))*b*(1.15-.2*f);}`,
 ruins:`float n=texture2D(uNoise,d.xz/(abs(d.y)+.4)*.3+uT*.002).r;C*=.95+.1*n;`};
export function makeSky(renderer,U,theme,quality){const T=SKY[theme],w=[1024,2048,3072][quality];
  const rt=bake(renderer,w,w/2,`${COM}void main(){vec3 r=dirOf(vUv);r.y=max(r.y,-.06);r=normalize(r);${BAKE[theme]}gl_FragColor=vec4(min(C,vec3(60.)),1.);}`,{uniforms:{uS:{value:T.sun}},type:THREE.HalfFloatType,wrap:THREE.ClampToEdgeWrapping});
  rt.texture.mapping=THREE.EquirectangularReflectionMapping;rt.texture.wrapS=THREE.RepeatWrapping;
  U.uSky.value=rt.texture;U.uSun.value.copy(T.sun);U.uSunCol.value.set(...T.light);U.uFogCol.value.set(...T.fog);U.uFogSun.value.set(...T.fogSun);U.uFogP.value.set(...T.fogP);
  const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:`varying vec3 vD;${UB}
    void main(){vec3 d=normalize(vD);vec3 C=textureLod(uSky,eqUV(d),0.).rgb;${LIVE[theme]}
     float hz=exp(-max(d.y,0.)*${theme==='city'?'7.':'16.'});C=mix(C,fogColorDir(d),hz*${theme==='city'?'.75':theme==='ruins'?'.45':'.55'});
     // the storm mood closes the sky down and reddens the rim
     float mn=texture2D(uNoise,d.xz/(abs(d.y)+.3)*.22+vec2(uT*.011,uT*.006)).r;C=mix(C,C*vec3(.34,.25,.28)+vec3(.12,.012,.008)*hz,uMood*(.45+.45*mn));
     gl_FragColor=vec4(C,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),m);sky.frustumCulled=false;sky.renderOrder=-10;sky.name='sky';
  return{sky,rt,T};}
