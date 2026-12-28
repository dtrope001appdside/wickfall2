// The road: ribbon surface, thickness, barriers, ramps, pads, rails, islands, torn gaps and collapsing slabs. Two draw calls in total.
import * as THREE from 'three';
import {V,clamp,lerp,sstep,rng,lin,n3,bake,hook,geo,std} from './world_core.js';
// ---------------------------------------------------------------- baked surface textures
// H(u) -> (height, crack mask, tint, roughness); tile is 6 m
const SURF={
 volcano:`vec4 H(vec2 u){vec2 w=u+(vec2(fbmp(u*5.,vec2(5.),4),fbmp(u*5.+2.7,vec2(5.),4))-.5)*.10;vec4 a=vor(u*150.,vec2(150.)),b=vor(u*64.+.3,vec2(64.));float m=fbmp(u*4.,vec2(4.),5);
  float agg=(1.-smoothstep(.1,.62,a.x))*.55+(1.-smoothstep(.12,.55,b.x))*.5*step(.55,b.z);vec4 c=vor(w*5.,vec2(5.)),c2=vor(w*13.+vec2(.2),vec2(13.));float gate=smoothstep(.40,.60,fbmp(u*3.+1.1,vec2(3.),3));
  float g2=smoothstep(.36,.56,fbmp(u*2.+7.3,vec2(2.),4));float cr=min(mix(1.,c.w*1.25,g2),mix(1.,c2.w*1.6,gate*g2));float k=1.-smoothstep(.0,.035,cr);float worn=smoothstep(.45,.7,m);float h=.55+.22*agg*(1.-.5*worn)+.18*(m-.5)-.65*k;
  return vec4(h,k,a.z*.6+m*.5,.80-.2*worn+.1*(1.-agg));}`,
 city:`vec4 H(vec2 u){vec4 a=vor(u*170.,vec2(170.)),b=vor(u*80.+.3,vec2(80.));float m=fbmp(u*3.,vec2(3.),5);float agg=(1.-smoothstep(.1,.6,a.x))*.5+(1.-smoothstep(.1,.5,b.x))*.35*step(.6,b.z);
  vec2 w=u+(vec2(fbmp(u*6.,vec2(6.),4),fbmp(u*6.+2.7,vec2(6.),4))-.5)*.08;vec4 c=vor(w*4.,vec2(4.));float k=(1.-smoothstep(0.,.018,c.w))*smoothstep(.45,.6,fbmp(u*2.+3.,vec2(2.),3));
  return vec4(.5+.2*agg+.35*(m-.5)-.4*k,k,a.z*.5+m*.5,.62-.12*agg);}`,
 ice:`vec4 H(vec2 u){float m=fbmp(u*3.,vec2(3.),6);float sc=0.;for(int i=0;i<3;i++){float f=float(i);vec2 q=u*vec2(60.+f*22.,2.+f);q.x+=sin(u.y*6.2831853*(1.+f))*(1.5-f*.4);float n=vn(q,vec2(60.+f*22.,2.+f));sc+=smoothstep(.78,.97,n)*(.6-f*.12);}
  vec2 w=u+(vec2(fbmp(u*4.,vec2(4.),4),fbmp(u*4.+2.7,vec2(4.),4))-.5)*.22;vec4 c=vor(w*3.,vec2(3.)),c2=vor(w*8.+.4,vec2(8.));float k=(1.-smoothstep(0.,.02,c.w))+(1.-smoothstep(0.,.022,c2.w))*.55*smoothstep(.45,.62,m);
  float sn=smoothstep(.52,.72,fbmp(u*5.+4.,vec2(5.),6));return vec4(.5+.5*(m-.5)-.12*sc-.10*min(k,1.)+.22*sn+.03*h12(floor(u*600.))*sn,min(k,1.),sn,mix(.16+.25*sc,.85,sn));}`,
 ruins:`vec4 H(vec2 u){vec2 q=u*vec2(5.,7.);float row=floor(q.y);float per=5.;float off=h11(mod(row,7.)+3.1);float x=q.x+off;float c0=floor(x);float jw=.0;
  // uneven slab widths: move every joint by a hash
  float j0=c0+(h12(vec2(mod(c0,per),mod(row,7.)))-.5)*.5,j1=c0+1.+(h12(vec2(mod(c0+1.,per),mod(row,7.)))-.5)*.5;float id=c0;if(x<j0){j1=j0;id=c0-1.;j0=c0-1.+(h12(vec2(mod(c0-1.,per),mod(row,7.)))-.5)*.5;}else if(x>j1){j0=j1;id=c0+1.;j1=c0+2.+(h12(vec2(mod(c0+2.,per),mod(row,7.)))-.5)*.5;}
  float rid=h12(vec2(mod(id,per)+11.,mod(row,7.)));vec2 wob=(vec2(fbmp(u*24.,vec2(24.),3),fbmp(u*24.+5.,vec2(24.),3))-.5)*.10;
  float ex=min(x-j0,j1-x)*(6./5.)+wob.x,ey=min(fract(q.y),1.-fract(q.y))*(6./7.)+wob.y;float e=min(ex,ey);e=mix(e,(ex*ey)/(ex+ey+.001)*2.,.35);float j=1.-smoothstep(.015,.075,e);
  float m=fbmp(u*6.,vec2(6.),6);float pit=smoothstep(.66,.8,vn(u*90.,vec2(90.)))*.35+smoothstep(.62,.75,fbmp(u*30.,vec2(30.),3))*.5;vec4 c=vor(u*4.+wob*3.,vec2(4.));float k=(1.-smoothstep(0.,.018,c.w))*step(.52,rid);
  float h=.55+(rid-.5)*.16+.22*(m-.5)-.5*j-.10*pit-.25*k*(1.-j)-.10*(1.-smoothstep(.05,.2,e));return vec4(h,max(j,k*.7),rid,.78+.15*pit);}`};
export function bakeSurface(renderer,theme,quality){const s=[512,1024,1024][quality],an=[4,8,16][quality];
  const h=bake(renderer,s,s,`${SURF[theme]}void main(){gl_FragColor=H(vUv);}`,{type:THREE.HalfFloatType,mips:false});
  const nor=bake(renderer,s,s,`uniform sampler2D t;void main(){float e=1./${s}.;vec4 c=texture2D(t,vUv);float a=texture2D(t,vUv+vec2(e,0)).r-texture2D(t,vUv-vec2(e,0)).r,b=texture2D(t,vUv+vec2(0,e)).r-texture2D(t,vUv-vec2(0,e)).r;
    vec2 n=vec2(a,b)*${(s/1024*3.2).toFixed(2)};gl_FragColor=vec4(clamp(.5-n*.5,0.,1.),c.r,c.g);}`,{uniforms:{t:{value:h.texture}},aniso:an});
  const mis=bake(renderer,s,s,`uniform sampler2D t;void main(){vec4 c=texture2D(t,vUv);gl_FragColor=vec4(c.r,c.b,c.a,c.g);}`,{uniforms:{t:{value:h.texture}},aniso:an});
  h.dispose();return{nor,mis};}
// ---------------------------------------------------------------- road shader
const COLLAPSE=`uniform float uCol;attribute vec4 aK;
void fall(inout vec3 p,inout vec3 n){if(aK.w<.5)return;float d=aK.w-1.;float live=smoothstep(.0,.12,uCol);
 float q=uCol*1.75-d*.95-.18;float f=max(q,0.);float sh=live*(1.-step(.001,f)*.5);float id=d*91.7;
 vec3 r=p-aK.xyz;vec3 ax=normalize(vec3(sin(id*3.),.15,cos(id*5.)));float a=(f*f*2.4+min(q+.3,.3)*live*.16)*(fract(id)>.5?1.:-1.)+sin(uT*39.+id)*.012*sh;float c=cos(a),s=sin(a);
 r=r*c+cross(ax,r)*s+ax*dot(ax,r)*(1.-c);n=n*c+cross(ax,n)*s+ax*dot(ax,n)*(1.-c);
 p=aK.xyz+r;p.y+=sin(uT*53.+id*2.)*.035*sh-live*.12*fract(id*1.7)-f*f*62.;if(uCol>.998)p=aK.xyz-vec3(0.,400.,0.);}
`;
const LOOK={
 // each writes col, RGH, MTL, EMI, and may bend nT (tangent normal xy). Available: T(mis tex), tn(normal tex), mac(large noise), lat,s,hw,al,edge
 volcano:`vec3 base=mix(vec3(.040,.042,.050),vec3(.122,.123,.134),T.r*T.g);base*=.7+.75*mac.r;base=mix(base,vec3(.105,.090,.085),smoothstep(.45,.8,mac.a)*.35);
  float ash=smoothstep(.45,.9,al/hw+mac.r*.6-.35);base=mix(base,vec3(.165,.160,.165),ash*.6*T.r);RGH=mix(T.b,.95,ash*.6);RGH=mix(RGH,.36,wet*.5);col=base;
  float hot=smoothstep(.60,.78,mac2.r+.18*smoothstep(.55,1.05,al/hw)-.05);float pulse=.55+.45*sin(uT*1.3+mac.r*11.+s*.05);EMI+=vec3(5.5,1.05,.10)*pow(T.a,1.6)*hot*pulse*(1.+uMood);EMI+=vec3(.5,.06,.0)*hot*pulse*.12;`,
 city:`vec3 base=mix(vec3(.042,.047,.060),vec3(.120,.130,.155),T.r*T.g);base*=.7+.6*mac.r;
  float pud=smoothstep(.50,.62,mac2.r*.75+mac.b*.12+(.5-T.r)*.35+.12*smoothstep(.75,1.,al/hw));wet=pud;RGH=mix(T.b*.62,.035,pud);nT*=mix(.75,.05,pud);col=base*mix(1.,.55,pud);
  // rain rings
  if(dist<34.){vec2 g=vec2(lat,s)*1.7;for(int i=0;i<2;i++){vec2 c=floor(g),f=fract(g)-.5;float h=h12_(c+float(i)*17.);float t=fract(uT*1.15+h);vec2 o=(vec2(h12_(c+3.),h12_(c+9.))-.5)*.5;vec2 r=f-o;float l=length(r);float w=sin((l-t*.5)*46.)*smoothstep(.06,.0,abs(l-t*.5))*(1.-t);nT+=normalize(r+1e-4)*w*.42*(.25+.75*pud)*smoothstep(34.,12.,dist);g=g*1.31+5.2;}}`,
 ice:`vec2 pv=vec2(dot(Vd,Rt),dot(Vd,Tn))/max(-dot(Vd,NW),.18);vec4 D1=texture2D(uMis,uv+pv*.035),D2=texture2D(uMis,uv*.61+pv*.10+.37);
  float snow=max(smoothstep(.35,.75,T.g*.8+mac.r*.55-.35),smoothstep(.72,1.12,al/hw+mac.r*.35-.12));
  vec3 deep=mix(vec3(.010,.085,.17),vec3(.055,.27,.40),mac2.r);deep+=vec3(.20,.48,.60)*(D1.a*.55+D2.a*.32)+vec3(.05,.2,.27)*smoothstep(.45,.8,D2.r)*.5;deep=mix(deep,vec3(.50,.70,.80),T.a*.45);
  col=mix(deep,vec3(.62,.70,.82),snow*.8);RGH=mix(mix(.07,.34,T.b),.88,snow);nT*=mix(.35,1.1,snow);EMI+=deep*.10*(1.-snow);
  vec3 L=uSun;EMI+=vec3(.10,.34,.42)*pow(max(dot(Vd,L),0.),3.)*.5*(1.-snow);float gl=step(.985,h12_(floor(uv*900.)))*snow*smoothstep(16.,4.,dist);EMI+=gl*uSunCol*1.6*step(.5,fract(h12_(floor(uv*900.)+3.)+dot(Vd,vec3(9.,13.,7.))));`,
 ruins:`vec3 base=mix(vec3(.30,.215,.125),vec3(.56,.43,.27),T.g);base*=.58+.62*T.r;base=mix(base,base*vec3(.70,.82,.78),smoothstep(.45,.75,mac.r)*.7);
  float sand=smoothstep(.30,.75,mac2.r*.75+T.a*.45+.35*smoothstep(.7,1.1,al/hw)-.12);base=mix(base,vec3(.60,.45,.26)*(.85+.3*mac.b),sand*.72);nT*=mix(1.15,.35,sand);
  float moss=T.a*smoothstep(.45,.65,mac.a)*(1.-sand);base=mix(base,vec3(.07,.12,.035),moss*.8);{float ba=bnd(al,hw-2.35,hw-.95,aa);vec2 tq=vec2(al-hw+2.35,s)/.35;vec2 tc=floor(tq),tf=abs(fract(tq)-.5);float tl=1.-smoothstep(.38,.46,max(tf.x,tf.y));float hs=h12_(tc);float wv=step(.5,fract(s*.18+.35*sin(al*2.2)));vec3 mo=mix(vec3(.02,.27,.29),vec3(.04,.46,.42),hs);mo=mix(mo,vec3(.72,.42,.09),step(.84,hs));mo=mix(mo,vec3(.68,.60,.46),wv*.75);float left=ba*tl*smoothstep(.30,.46,mac.r+.35*(1.-sand)-.1)*(1.-sand*.6);base=mix(base,mo*(.6+.5*T.r),left);T.b=mix(T.b,.30,left);}col=base*.86;RGH=mix(T.b,.93,sand);wet=smoothstep(.56,.70,mac.r)*smoothstep(.75,1.,al/hw)*.9;col*=mix(1.,.5,wet);RGH=mix(RGH,.14,wet);`};
// ruin glows in each world's own colour
export function roadMaterial(U,theme,pal,tex,uCol,neon,track){const L=track.length,kt=(Math.max(1,Math.round(L/6))*6/L)/6;
  const line=lin(pal.edge),glow=lin(pal.glow),city=theme==='city';
  // stretches where the road leaves the horizontal (loop, corkscrew): lit up so the stunt reads
  const gs=[];for(let i=0;i<track.N;i++){if(track.grav[i]&&!track.grav[(i-1+track.N)%track.N])gs.push([i*track.ds,0]);if(track.grav[i]&&gs.length)gs[gs.length-1][1]=i*track.ds;}
  const gr=new THREE.Vector4(-9,-9,-9,-9);if(gs[0])gr.set(gs[0][0],gs[0][1],gr.z,gr.w);if(gs[1])gr.set(gr.x,gr.y,gs[1][0],gs[1][1]);
  return hook(U,new THREE.MeshStandardMaterial({roughness:.8,metalness:0,envMapIntensity:theme==='ice'?.9:1}),{key:'road_'+theme,uniforms:{uGr:{value:gr},uCol,uNor:{value:tex.nor.texture},uMis:{value:tex.mis.texture},uLine:{value:line},uGlow:{value:glow},uNeon:{value:neon},uL:{value:L}},
   vp:`${COLLAPSE}attribute vec3 aT;attribute vec4 aR;attribute vec3 aO;varying vec4 vR;varying vec3 vO,vT;`,vb:`{vec3 nn=objectNormal;fall(transformed,nn);}vR=aR;vO=aO;vT=aT;`,
   fp:`uniform vec4 uGr;varying vec4 vR;varying vec3 vO,vT;uniform float uCol,uL;uniform sampler2D uNor,uMis,uNeon;uniform vec3 uLine,uGlow;vec2 nT;vec3 Rt,Tn,Vd;
    float h12_(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float bnd(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}`,
   color:`vec3 col;float wet=0.;{float lat=vR.x,s=vR.y,hw=vR.z,kap=vR.w,al=abs(lat);Tn=normalize(vT);Rt=normalize(cross(Tn,NW));vec3 vv=vW-cameraPosition;float dist=length(vv);Vd=vv/dist;
    vec2 uv=vec2(lat/6.,s*${kt.toFixed(8)});vec4 T=texture2D(uMis,uv),tn=texture2D(uNor,uv);nT=(tn.xy-.5)*2.;
    // a second rotated scale hides tiling at speed and holds up beside the kart
    {vec2 u2=mat2(.8,.6,-.6,.8)*uv*2.71;vec4 T2=texture2D(uMis,u2),t2=texture2D(uNor,u2);float k=${theme==='ruins'?'.3':'.45'};T.r=mix(T.r,T2.r,k);nT+=(t2.xy-.5)*${theme==='ruins'?'.6':'1.1'};}
    vec4 mac=texture2D(uNoise,vec2(lat,s)*.021),mac2=texture2D(uNoise,vec2(lat*.027,s*.0125)+.31);float aa=clamp(fwidth(lat)*1.2,.012,.35),as=clamp(fwidth(s)*1.2,.012,1.2);
    ${LOOK[theme]}
    // rubber laid down along the racing line
    float rl=clamp(kap*14.,-.55,.55)*hw;float br=.55+.45*texture2D(uNoise,vec2(lat*.5,s*.012)).r;float tm=0.;for(int i=0;i<3;i++){float f=float(i);float c=rl+(f-1.)*2.3+sin(s*.021+f*2.)*1.3;float d=abs(abs(lat-c)-.78);tm+=smoothstep(.30,.06,d)*smoothstep(.42,.62,texture2D(uNoise,vec2(f*.31,s*.0043+f*.2)).r)*(.4+7.*abs(kap));}
    tm=clamp(tm*br,0.,1.)*(1.-smoothstep(hw-.6,hw,al));col*=1.-tm*${theme==='ice'?'.35':theme==='ruins'?'.55':'.62'};RGH=mix(RGH,RGH*.72,tm*.6);
    // paint: worn where the surface is high
    float open=lat<0.?vO.x:vO.y;float wear=smoothstep(.18,.52,T.r*.55+mac.b*.18+mac.r*.42);
    float ln=bnd(al,hw-.62,hw-.36,aa);float dash=bnd(al,-.1,.085,aa)*bnd(fract(s/14.*uL/uL)*14.,.5,6.,as);vec3 pc=mix(vec3(.62,.60,.56),uLine,.35);
    col=mix(col,pc*.8,(ln*(1.-open)+dash*.55)*wear);RGH=mix(RGH,.5,ln*wear*.6);
    ${theme==='volcano'||city?`EMI+=uLine*ln*(1.-open)*wear*${city?'1.5':'.55'};`:''}
    // kerb: alternating blocks, brighter in the corners
    float kb=bnd(al,hw-.30,hw+.42,aa)*(1.-open);float bl=smoothstep(-as,as,sin(s*2.0944)*.5);vec3 kc=mix(vec3(.66,.63,.58),uLine*.85+.02,bl);float kon=.35+.65*smoothstep(.006,.016,abs(kap));col=mix(col,kc*(.62+.4*T.r),kb*kon*mix(1.,wear,.45));RGH=mix(RGH,.45,kb*.6);EMI+=uLine*kb*bl*kon*${city?'1.1':'.16'};
    // shoulder grit
    float sh=smoothstep(hw+.35,hw+.7,al)*(1.-open);col=mix(col,col*(.55+.7*mac.b)*${theme==='ice'?'1.05':'.8'},sh);nT*=1.+sh*.5;
    // open edge: wide warning band that burns
    if(open>.01){float st=smoothstep(-.18,.18,sin((s+al*1.1)*2.6-uT*5.));float bd=smoothstep(hw-1.35-aa,hw-1.35+aa,al)*open;float lip=smoothstep(hw+.18,hw+.36,al)*open;float pu=.75+.25*sin(uT*6.-s*.12);col=mix(col,vec3(.015),bd*.85);EMI+=(vec3(5.2,.62,.08)*st*bd*(1.-lip)*.75+vec3(9.,1.7,.22)*lip)*pu;}
    // start line, starting slots
    {float d=s>uL*.5?s-uL:s;if(d>-90.&&d<4.){float ck=mod(floor(lat/1.1)+floor((d+1.65)/1.1),2.);float z=bnd(d,-1.65,1.65,as)*step(al,hw-.35);col=mix(col,mix(vec3(.012),vec3(.85),ck),z*(.55+.45*wear));RGH=mix(RGH,.4,z);
      float r=-(d+7.);float e=lat>0.?r:r-3.;float c=mod(e,6.5);float n=floor(e/6.5);float L4=abs(al-4.);float on=step(-1.6,e)*step(n,5.);float bx=bnd(c,4.9,5.1,as)*step(L4,1.25)+bnd(L4,1.15,1.28,aa)*step(4.2,c)*step(c,5.1);
      col=mix(col,vec3(.85),bx*on*wear*.9);EMI+=uLine*bx*on*.5*wear;}}
    ${city?`{float g=max(step(uGr.x,s)*step(s,uGr.y),step(uGr.z,s)*step(s,uGr.w));if(g>.5){float c=fract((s-al*.55)/9.);float w=max(as/9.,.012);float chev=smoothstep(.0,w,c)*(1.-smoothstep(.13,.13+w,c))*smoothstep(hw-.8,hw-1.2,al)*smoothstep(1.2,2.2,al);float rib=bnd(fract(s/18.)*18.,.0,.35,as)*step(al,hw-.7);float run=.35+.9*pow(.5+.5*sin(s*.10-uT*7.),4.);EMI+=(vec3(.9,.10,.75)*chev*1.5+uLine*rib*1.6)*run+vec3(.035,.03,.09);}}`:''}
    ${theme==='ice'?`{float eb=bnd(al,hw-1.05,hw-.45,aa)*(1.-open);col=mix(col,vec3(.93,.17,.03),eb*.92);RGH=mix(RGH,.5,eb);col*=mix(1.,.66,smoothstep(hw-.9,hw-2.2,al));}`:''}
    // cracking under a collapse
    if(vO.z>.02){float pz=vO.z*(.6+.8*mac2.r);float ck=1.-smoothstep(0.,.05+.12*uCol*pz,texture2D(uNoise,vec2(lat,s)*.07+.2).g);float k=smoothstep(0.,.25,uCol)*smoothstep(.12,.8,pz);col=mix(col,col*.35,ck*smoothstep(.2,.8,pz)*.8);EMI+=${theme==='ice'?'vec3(.2,1.6,2.6)':theme==='ruins'?'vec3(.25,1.9,1.7)':theme==='city'?'vec3(1.0,.45,3.2)':'vec3(3.6,.60,.05)'}*ck*k*(1.+.35*sin(uT*17.+s));}
    diffuseColor.rgb=col;
    ${city?`{vec3 nn=normalize(NW+(Rt*nT.x+Tn*nT.y)*.55);vec3 r=reflect(Vd,nn);float ru=max(dot(r,NW),.02),rl=dot(r,Rt),rs=dot(r,Tn);float sd=rl<0.?-1.:1.;float t=(sd*(hw+3.)-lat)/(rl+sd*.0005);float y=ru*t;float fr=.04+.96*pow(1.-clamp(-dot(Vd,nn),0.,1.),4.5);
      float wt=mix(.38,1.,wet);vec3 q=uLine*smoothstep(.28,.0,abs(y-1.12))*2.6*(1.-open);float t2=(sd*(hw+8.)-lat)/(rl+sd*.0005);float y2=ru*t2;vec4 ne=texture2D(uNeon,vec2((s+rs*t2)/uL,sd*.25+.5));float sp=s+rs*t2;float stk=.25+1.5*pow(texture2D(uNoise,vec2(sp*.11,y2*.012)).r,2.5);float bar=.45+.55*smoothstep(-.3,.5,sin(y2*2.1+sp*.7));q+=ne.rgb*4.2*stk*bar*smoothstep(0.8,2.2,y2)*smoothstep(ne.a*26.+2.,ne.a*20.,y2);EMI+=q*fr*wt*smoothstep(150.,20.,t2);}`:''}
   }`,
   normal:`NW=normalize(NW+(Rt*nT.x+Tn*nT.y)*${theme==='ruins'?'.9':theme==='city'?'.55':'.75'}*smoothstep(110.,20.,distance(vW,cameraPosition)));`});}
// ---------------------------------------------------------------- everything built beside/below the surface
const WALL={volcano:`vec3 c=mix(vec3(.028,.028,.033),vec3(.095,.090,.094),tx.r);c*=.6+.8*tx.b;c=mix(c,vec3(.02),smoothstep(.12,.0,tx.g)*.8);RGH=.86;`,
 city:`vec3 c=mix(vec3(.028,.032,.045),vec3(.075,.082,.10),tx.r);c*=1.-.45*smoothstep(.45,.9,tx.a)*step(vU.y,9.);float jn=smoothstep(.06,.02,abs(fract(vU.x/4.)-.5)*4.);c*=1.-.7*jn;RGH=.34;`,
 ice:`vec3 c=mix(vec3(.16,.40,.56),vec3(.74,.84,.93),smoothstep(.25,.65,tx.r+NW.y*.5));c=mix(c,vec3(.85,.93,.98),(1.-smoothstep(0.,.10,tx.g))*.5);RGH=.38;EMI+=vec3(.02,.09,.13)*(1.-NW.y);`,
 ruins:`vec3 c=mix(vec3(.30,.22,.13),vec3(.64,.51,.33),tx.r);c*=.6+.6*tx.b;c=mix(c,vec3(.09,.12,.045),smoothstep(.55,.8,tx.a)*smoothstep(-.2,.6,NW.y)*.6);c*=1.-.6*smoothstep(.10,.0,tx.g);RGH=.88;`};
export function furnitureMaterial(U,theme,pal,uCol){return hook(U,new THREE.MeshStandardMaterial({side:THREE.DoubleSide}),{key:'furn_'+theme,uniforms:{uCol,uLine:{value:lin(pal.edge)},uGlow:{value:lin(pal.glow)}},
  vp:`${COLLAPSE}attribute float aM;attribute vec2 aU;varying float vM;varying vec2 vU;`,vb:`{vec3 nn=objectNormal;fall(transformed,nn);}vM=aM;vU=aU;`,
  fp:`varying float vM;varying vec2 vU;uniform vec3 uLine,uGlow;uniform float uCol;float bnd(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
   vec4 tri(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return texture2D(uNoise,p.zy)*w.x+texture2D(uNoise,p.xz)*w.y+texture2D(uNoise,p.xy)*w.z;}`,
  color:`{int id=int(vM+.5);float aa=clamp(fwidth(vU.x),.01,.5),ab=clamp(fwidth(vU.y),.005,.5);
   ${theme==='ruins'?`if(id==0){/* pierced balustrade: the sea shows between the posts */float hh=(vU.y-.05)/.40;float bx=abs(fract(vU.x*.9)-.5);if(hh>0.&&hh<1.&&bx<(.345-.085*sin(hh*6.2832)-.10*pow(abs(hh*2.-1.),6.))*smoothstep(.55,.25,aa)*step(.045,fract(vU.x*.075)))discard;}`:''}
   if(id==0||id==7||id==8){vec4 tx=tri(vW*.13,NW);{vec4 t2=tri(vW*.51,NW);tx=mix(tx,t2,.4);}${WALL[theme]}if(id==7){c*=.8;${theme==='city'?'float lu=smoothstep(.10,.05,abs(vU.y-3.))+smoothstep(.10,.05,abs(vU.y-6.));EMI+=uLine*lu*step(.2,fract(vU.x/6.))*1.3;':''}}if(id==8){c*=.7;float e=smoothstep(.16,.0,tx.g)+.7*smoothstep(.22,.0,abs(-vU.y-.16-.12*tx.r));EMI+=vec3(3.0,.46,.04)*e*${theme==='volcano'?'1.':'.45'}*(.7+.3*sin(uT*2.+vW.x));}diffuseColor.rgb=c;}
   else if(id==1){vec4 tx=tri(vW*.4,NW);float r=smoothstep(.5,.75,tx.r+tx.b*.2);vec3 c=mix(${theme==='ruins'?'vec3(.55,.36,.12)':theme==='ice'?'vec3(.30,.34,.38)':'vec3(.16,.155,.165)'},vec3(.14,.055,.025),r*${theme==='city'?'.25':'.6'});diffuseColor.rgb=c;MTL=.85-.5*r;RGH=.34+.4*r;}
   else if(id==2){float p=fract(vU.x/26.-uT*.9);float run=exp(-p*7.)*1.6;diffuseColor.rgb=vec3(.02);EMI+=uLine*(1.5+run*2.2);}
   else if(id==3){float st=smoothstep(-.12,.12,sin((vU.x+vU.y)*3.1416));diffuseColor.rgb=mix(vec3(.02),vec3(.95,.55,.05),st);EMI+=vec3(.9,.42,.03)*st*.6;RGH=.5;}
   else if(id==5){float sd=abs(vU.x);float y=vU.y;float ch=fract((y-abs(vU.x)*.9)*.5-uT*1.2);float a=smoothstep(.0,.06,ch)*(1.-smoothstep(.42,.5,ch));vec4 tx=tri(vW*.35,NW);diffuseColor.rgb=mix(vec3(.05),vec3(.13),tx.r);MTL=.5;RGH=.42;EMI+=mix(uGlow,vec3(1.,.55,.05),.4)*a*(.75+.9*smoothstep(0.,8.,y));float g=smoothstep(.05,.0,abs(fract(vU.x*.5+.5)-.5)*2.);diffuseColor.rgb*=1.-.4*g;}
   else if(id==6){vec2 p=vU;float bo=max(abs(p.x)-2.28,abs(p.y-4.5)-4.28);float fr=smoothstep(-.02,.05,bo);float ch=fract((p.y-abs(p.x)*.62)/2.25-uT*2.1);float a=smoothstep(0.,.05,ch)*(1.-smoothstep(.36,.46,ch))*step(abs(p.x),2.05);float tr=smoothstep(0.,9.,p.y);diffuseColor.rgb=vec3(.012,.014,.02);RGH=.25;
     vec3 hot=mix(vec3(.02,.75,1.5),vec3(.5,2.6,3.4),tr);EMI+=hot*a*(.8+.7*tr)+vec3(.05,1.3,2.3)*fr+vec3(.0,.06,.12);}
   else if(id==9){float st=step(.5,fract(vU.x*.5));diffuseColor.rgb=mix(vec3(.75),uLine,st);RGH=.6;}
   else if(id==10){diffuseColor.rgb=vec3(.02);EMI+=vec3(3.4,1.75,.22)*(1.+.4*sin(vU.x*1.5-uT*14.));}
   if(uCol>0.&&vM>7.5&&vM<8.5)EMI*=1.+uCol;}`});}
// wall cross-sections: [offset out from the wall line, height, material id]; consecutive points with the same id are joined, null breaks
const PROF={
 volcano:[[0,-.5,0],[.02,.42,0],[.16,.56,0],[.62,.58,0],[.78,.4,0],[.85,-1.2,0],null,[.24,.62,1],[.17,.70,1],[.25,.78,1],[.25,.78,2],[.25,.86,2],[.25,.86,1],[.17,.94,1],[.24,1.02,1],[.40,1.02,1],[.40,.62,1]],
 city:[[0,-.4,0],[.02,.14,0],[.22,.34,0],[.30,.92,0],null,[.30,.92,1],[.24,.98,1],null,[.20,1.0,2],[.20,1.14,2],[.34,1.18,2],null,[.24,1.2,1],[.62,1.2,1],[.66,.9,1],[.80,-1.2,0]],
 ice:[[0,-.4,0],[.05,.35,0],[.0,.72,0],[.18,1.0,0],[.55,1.16,0],[1.0,.95,0],[1.15,.4,0],[1.2,-1.2,0]],
 ruins:[[0,-.5,0],[0,.18,0],[.12,.21,0],[.16,.46,0],[.02,.51,0],[.02,.65,0],[.10,.71,0],[.62,.71,0],[.70,.64,0],[.70,.50,0],[.58,.45,0],[.62,-1.2,0]]};
export function buildRoad(track,theme,quality){
  const R=rng(5),L=track.length,arena=!!track.spec.arena,p=V(),f0={pos:V(),tan:V(),right:V(),up:V(),hw:10,kap:0,kapN:0,grav:0};
  // surface buffers
  const S={p:[],n:[],T:[],R:[],O:[],K:[],i:[]},F={p:[],n:[],M:[],U:[],K:[],i:[]};
  const K0=[0,0,0,0];
  const sv=(s,lat,h,O,K=K0,n=null,sR=s)=>{const f=track.frame(s,f0);p.copy(f.pos).addScaledVector(f.right,lat).addScaledVector(f.up,h);S.p.push(p.x,p.y,p.z);const q=n||f.up;S.n.push(q.x,q.y,q.z);S.T.push(f.tan.x,f.tan.y,f.tan.z);S.R.push(lat,sR,f.hw,f.kap);S.O.push(...O);S.K.push(...K);return S.p.length/3-1;};
  const fv=(q,n,id,u,v,K=K0)=>{F.p.push(q.x,q.y,q.z);F.n.push(n.x,n.y,n.z);F.M.push(id);F.U.push(u,v);F.K.push(...K);return F.p.length/3-1;};
  const quadF=(a,b,c,d,id,uv,K=K0)=>{const n=V().subVectors(b,a).cross(V().subVectors(c,a)).normalize();const i=fv(a,n,id,uv[0][0],uv[0][1],K);fv(b,n,id,uv[1][0],uv[1][1],K);fv(c,n,id,uv[2][0],uv[2][1],K);fv(d,n,id,uv[3][0],uv[3][1],K);F.i.push(i,i+1,i+2,i,i+2,i+3);};
  // a box in track space
  const box=(s,lat,h,ls,w,ht,id,K=K0,top=id)=>{const P=(a,b,c)=>track.world(s+a*ls/2,lat+b*w/2,h+c*ht);const A=P(-1,-1,0),B=P(-1,1,0),C=P(-1,1,1),D=P(-1,-1,1),E=P(1,-1,0),G=P(1,1,0),H=P(1,1,1),I=P(1,-1,1);const U=(a,b)=>[[0,0],[a,0],[a,b],[0,b]];
    quadF(A,B,C,D,id,U(w,ht),K);quadF(G,E,I,H,id,U(w,ht),K);quadF(B,G,H,C,id,U(ls,ht),K);quadF(E,A,D,I,id,U(ls,ht),K);quadF(D,C,H,I,top,U(w,ls),K);};
  const sh=track.shoulder;
  const open=(s,side)=>arena?(side===-1||false)||track.openAt(s,side):track.openAt(s,side);
  // rows along s with exact cuts at gap and collapse limits
  const cuts=[];for(const g of track.gaps)cuts.push(g.s,track.wrap(g.s+g.len));for(const c of track.collapse)cuts.push(c.s,track.wrap(c.s+c.len));for(const o of track.open)cuts.push(o.s,track.wrap(o.s+o.len));
  const rows=[];for(let i=0;i<=track.N;i++)rows.push(i===track.N?L:i*track.ds);for(const c of cuts){let b=0;for(let i=0;i<rows.length;i++)if(Math.abs(rows[i]-c)<Math.abs(rows[b]-c))b=i;if(b>0&&b<rows.length-1)rows[b]=c;else rows.push(c);}rows.sort((a,b)=>a-b);
  const lim=(s,side)=>{const c=track.collapse.find(c=>c.side===side&&track.inSpan(s,c));const hw=track.hwAt(s);const o=open(s,side);return{c,o,full:hw+(o?.6:sh+(arena?.5:0)),in:c?hw-c.amt:null};};
  const TK=1.15;let prev=null,pa=null,fa=null;const wallPrev={};
  const underRow=(s,a,b,ea,eb,cfg)=>{const f=track.frame(s,f0),W=(l,h)=>V().copy(f.pos).addScaledVector(f.right,l).addScaledVector(f.up,h);const rt=f.right.clone(),up=f.up.clone(),lf=rt.clone().negate(),dn=up.clone().negate();const o=[];const ta=.62;
    o.push(fv(W(a,0),lf,ea,s,0),fv(W(a,-TK),lf,ea,s,-TK));o.push(fv(W(a,-TK),dn,7,s,0),fv(W(a*ta,-TK-1.5),dn,7,s,3),fv(W(b*ta,-TK-1.5),dn,7,s,6),fv(W(b,-TK),dn,7,s,9));o.push(fv(W(b,-TK),rt,eb,s,-TK),fv(W(b,0),rt,eb,s,0));return o;};
  for(let i=0;i<rows.length-1;i++){const s0=rows[i],s1=rows[i+1];if(s1-s0<.02)continue;const sm=(s0+s1)/2;if(track.gapAt(sm)){prev=null;continue;}
    const l=lim(sm,-1),r=lim(sm,1),la=-(l.in??l.full),rb=(r.in??r.full);const key=[l.c?1:0,l.o,r.c?1:0,r.o].join();
    const cols=s=>{const hw=track.hwAt(s);const e0=l.in!==null?-(hw-l.c.amt+.09):-(hw+(l.o?.6:sh+(arena?.5:0))),e1=r.in!==null?hw-r.c.amt+.09:hw+(r.o?.6:sh+(arena?.5:0));const m=arena?8:4,o=[];for(let k=0;k<=m;k++)o.push(lerp(e0,e1,k/m));return o;};
    const mk=s=>{const c=cols(s),m=c.length-1;return c.map((x,k)=>sv(s,x,0,[l.o?1:0,r.o?1:0,Math.max(l.c?(1-k/m)**1.5:0,r.c?(k/m)**1.5:0)],K0,null,s));};
    const edge=(x)=>x.c?8:7;
    if(key!==prev){pa=mk(s0);const c=cols(s0);fa=underRow(s0,c[0],c[c.length-1],edge(l),edge(r));}
    const pb=mk(s1),c1=cols(s1),fb=underRow(s1,c1[0],c1[c1.length-1],edge(l),edge(r));
    for(let k=0;k<pb.length-1;k++)S.i.push(pa[k],pa[k+1],pb[k+1],pa[k],pb[k+1],pb[k]);
    for(const[a,b]of[[0,1],[2,3],[3,4],[4,5],[6,7]])F.i.push(fa[a],fb[a],fb[b],fa[a],fb[b],fa[b]);
    pa=pb;fa=fb;prev=key;}
  // ---- collapse slabs: broken plates with their own thickness and wall pieces
  const slabKey=(c,d,row)=>{const h=Math.abs(n3(d*3.7+c.s,row*5.1,2.2))*.999;return h;};
  for(const c of track.collapse){const n=Math.round(c.len/4.4),dl=c.len/n;for(let a=0;a<n;a++)for(let b=0;b<2;b++){const hw=track.hwAt(c.s+a*dl);const z0=hw-c.amt,z1=hw+sh,zm=lerp(z0,z1,.5+.12*Math.sin(a*2.3));const x0=b?zm:z0,x1=b?z1:zm,sa=c.s+a*dl,sb=sa+dl;const skew=k=>k===0||k===n?0:Math.sin((track.wrap(c.s)+k)*4.1)*.9;
      const w=(d,e)=>{const base=d?sb:sa;const sk=skew(a+d);return base+sk*((e-z0)/(z1-z0)-.5);};
      const ctr=track.world((sa+sb)/2,c.side*(x0+x1)/2,-.5);const dly=clamp((a/n)*.55+slabKey(c,a,b)*.6-(b?.22:0)+.1,0,.98);const K=[ctr.x,ctr.y,ctr.z,1+dly];const O=[0,0,1];const sgn=c.side;
      const vs=[];for(let j=0;j<=2;j++)for(let i=0;i<=2;i++){const x=lerp(x0,x1,i/2),s=lerp(w(0,x),w(1,x),j/2);vs.push(sv(s,sgn*x,0,O,K,null,track.wrap(s)));}
      for(let j=0;j<2;j++)for(let i=0;i<2;i++){const q=vs[j*3+i],e=q+1,g=q+3,h=q+4;sgn>0?S.i.push(q,e,h,q,h,g):S.i.push(q,h,e,q,g,h);}
      const W=(x,d,h)=>track.world(w(d,x),sgn*x,h);const T_=1.1+slabKey(c,b,a);const A=W(x0,0,0),B=W(x1,0,0),C=W(x1,1,0),D=W(x0,1,0),A2=W(x0+.2,0,-T_),B2=W(x1-.3,0,-T_),C2=W(x1-.3,1,-T_),D2=W(x0+.2,1,-T_);const uq=[[0,0],[4,0],[4,-T_],[0,-T_]];
      quadF(A,B,B2,A2,8,uq,K);quadF(B,C,C2,B2,7,uq,K);quadF(C,D,D2,C2,8,uq,K);quadF(D,A,A2,D2,8,uq,K);quadF(A2,B2,C2,D2,7,uq,K);
      if(b){c.K=c.K||[];c.K.push({s0:sa,s1:sb,K});}}}
  const colK=(s,side)=>{for(const c of track.collapse)if(c.side===side&&track.inSpan(s,c)){const d=track.delta(s,c.s,1);for(const k of c.K)if(d<=k.s1-c.s+1e-4)return k.K;}return K0;};
  // ---- walls
  const prof=PROF[theme],segs=[];{let a=null;for(let i=0;i<prof.length;i++){const q=prof[i],q0=i?prof[i-1]:null;if(q&&q0&&q[2]===q0[2]){const nx=(q[1]-q0[1]),ny=-(q[0]-q0[0]),l=Math.hypot(nx,ny)||1;segs.push([q0,q,-nx/l,-ny/l,q[2]]);}}}
  const isOpenRaw=(s,side)=>open(s,side);
  for(const side of[-1,1])for(let i=0;i<rows.length-1;i++){const s0=rows[i],s1=rows[i+1];if(s1-s0<.02)continue;const sm=(s0+s1)/2;if(track.gapAt(sm)||isOpenRaw(sm,side))continue;const K=colK(sm,side);
    const endA=isOpenRaw(s0-1,side)||track.gapAt(s0-1),endB=isOpenRaw(s1+1,side)||track.gapAt(s1+1);
    const f=track.frame(s0),A=f.pos.clone(),Ar=f.right.clone(),Au=f.up.clone(),ha=f.hw;const g=track.frame(s1),B=g.pos.clone(),Br=g.right.clone(),Bu=g.up.clone(),hb=g.hw;
    const jig=theme==='ice'?(s)=>.16*Math.sin(s*1.9)+.1*Math.sin(s*4.7):()=>0;
    const P=(o,r,u,h,q,s)=>V().copy(o).addScaledVector(r,side*(h+sh+q[0])).addScaledVector(u,q[1]*(q[1]>0?1+jig(s):1));
    for(const[a,b,nx,ny,id]of segs){const n0=V().copy(Ar).multiplyScalar(side*nx).addScaledVector(Au,ny),n1=V().copy(Br).multiplyScalar(side*nx).addScaledVector(Bu,ny);if(nx>0&&a[0]<.3){}
      const q=fv(P(A,Ar,Au,ha,a,s0),n0,id,s0,a[1],K);fv(P(B,Br,Bu,hb,a,s1),n1,id,s1,a[1],K);fv(P(B,Br,Bu,hb,b,s1),n1,id,s1,b[1],K);fv(P(A,Ar,Au,ha,b,s0),n0,id,s0,b[1],K);side>0?F.i.push(q,q+1,q+2,q,q+2,q+3):F.i.push(q,q+2,q+1,q,q+3,q+2);}
    if(endA||endB)box(endA?s0+.3:s1-.3,side*(track.hwAt(sm)+sh+.42),-.3,.8,.95,1.9,3,K,2);}
  // ---- ramps
  for(const r of track.ramps){const n=12;const y=d=>r.h*(d/r.len)**1.5;const hwR=track.hwAt(r.s);const x0=Math.max(r.lat-r.w/2,-hwR-1.2),x1=Math.min(r.lat+r.w/2,hwR+1.2);for(let k=0;k<n;k++){const d0=k/n*r.len,d1=(k+1)/n*r.len,W=(d,x,h)=>track.world(r.s+d,x,h);const m=Math.max(1,Math.round((x1-x0)/6));
      for(let j=0;j<m;j++){const a=lerp(x0,x1,j/m),b=lerp(x0,x1,(j+1)/m),c=(r.lat);quadF(W(d0,a,y(d0)+.03),W(d0,b,y(d0)+.03),W(d1,b,y(d1)+.03),W(d1,a,y(d1)+.03),5,[[a-c,d0],[b-c,d0],[b-c,d1],[a-c,d1]]);}
      for(const x of[x0,x1]){quadF(W(d0,x,-.1),W(d1,x,-.1),W(d1,x,y(d1)),W(d0,x,y(d0)),1,[[d0,0],[d1,0],[d1,y(d1)],[d0,y(d0)]]);const e=x===x0?.22:-.22;quadF(W(d0,x,y(d0)+.09),W(d0,x+e,y(d0)+.09),W(d1,x+e,y(d1)+.09),W(d1,x,y(d1)+.09),10,[[d0,0],[d0,0],[d1,0],[d1,0]]);}}
    const W=(x,h)=>track.world(r.s+r.len,x,h);quadF(W(x1,0),W(x0,0),W(x0,r.h),W(x1,r.h),1,[[x1,0],[x0,0],[x0,r.h],[x1,r.h]]);
    quadF(W(x1,r.h-.45),W(x0,r.h-.45),W(x0,r.h+.05),W(x1,r.h+.05),3,[[x1,0],[x0,0],[x0,.5],[x1,.5]]);
    if(r.h>3)for(let x=x0+1.5;x<x1;x+=3.4)box(r.s+r.len-.6,x,-.2,.5,.5,r.h-.3,1);}
  // ---- boost pads
  for(const b of track.pads)for(let k=0;k<5;k++){const a=k/5*b.len,c=(k+1)/5*b.len,W=(d,x)=>track.world(b.s+d,b.lat+x,.06);quadF(W(a,-b.w/2),W(a,b.w/2),W(c,b.w/2),W(c,-b.w/2),6,[[-b.w/2,a],[b.w/2,a],[b.w/2,c],[-b.w/2,c]]);}
  // ---- grind rails: twin-tube beam on angled posts
  for(const r of track.rails){const n=Math.ceil(r.len/2);for(let k=0;k<n;k++){const a=k/n*r.len,b=(k+1)/n*r.len,hy=d=>r.h-(d<3?(1-d/3)**2*.95:0)-(d>r.len-3?((d-r.len+3)/3)**2*.95:0);const seg=6;for(let j=0;j<seg;j++){const t0=j/seg*Math.PI*2,t1=(j+1)/seg*Math.PI*2,W=(d,t)=>track.world(r.s+d,r.lat+Math.sin(t)*.13,hy(d)-.13+Math.cos(t)*.13);quadF(W(a,t0),W(b,t0),W(b,t1),W(a,t1),j===0||j===5?10:1,[[a,0],[b,0],[b,1],[a,1]]);}
      if(k%3===1)box(r.s+a,r.lat,-.05,.22,.16,hy(a)-.2,1);}
    for(const e of[0,r.len])box(r.s+e,r.lat,0,.5,.5,.35,3);}
  // ---- islands
  for(const o of track.islands){const n=10;const wd=u=>o.w*(u<.18?.22+.78*Math.sin(u/.18*1.5708):u>.86?.35+.65*Math.cos((u-.86)/.14*1.5708):1),ht=u=>u<.18?lerp(.45,1.25,u/.18):1.25;
    for(let k=0;k<n*2;k++){const u0=k/n/2,u1=(k+1)/n/2,W=(u,x,h)=>track.world(o.s+u*o.len,o.lat+x*wd(u)/2,h);for(const e of[-1,1]){quadF(W(u0,e,-.1),W(u1,e,-.1),W(u1,e*.92,ht(u1)*.75),W(u0,e*.92,ht(u0)*.75),k<4?3:0,[[u0*o.len,0],[u1*o.len,0],[u1*o.len,1],[u0*o.len,1]]);quadF(W(u0,e*.92,ht(u0)*.75),W(u1,e*.92,ht(u1)*.75),W(u1,e*.92,ht(u1)*.9),W(u0,e*.92,ht(u0)*.9),2,[[u0*o.len,0],[u1*o.len,0],[u1*o.len,.1],[u0*o.len,.1]]);
        quadF(W(u0,e*.92,ht(u0)*.9),W(u1,e*.92,ht(u1)*.9),W(u1,0,ht(u1)*1.25),W(u0,0,ht(u0)*1.25),0,[[u0*o.len,0],[u1*o.len,0],[u1*o.len,1],[u0*o.len,1]]);}}
    quadF(track.world(o.s,o.lat-o.w*.11,-.1),track.world(o.s,o.lat+o.w*.11,-.1),track.world(o.s,o.lat+o.w*.1,.55),track.world(o.s,o.lat-o.w*.1,.55),10,[[0,0],[1,0],[1,1],[0,1]]);
    // split beacon facing the drivers
    const bs=o.s+o.len*.16;box(bs,o.lat,1.2,.35,.35,1.0,1);for(const e of[-1,1]){const P=(x,h)=>track.world(bs-.35,o.lat+x,h);quadF(P(e*.15,1.75),P(e*1.15,2.35),P(e*1.15,2.75),P(e*.15,2.15),10,[[0,0],[1,0],[1,1],[0,1]]);quadF(P(e*.15,2.35),P(e*1.15,2.95),P(e*1.15,3.2),P(e*.15,2.65),2,[[0,0],[1,0],[1,1],[0,1]]);}}
  // ---- torn gap lips with fingers and rebar
  for(const g of track.gaps)for(const e of[0,1]){const s=track.wrap(g.s+(e?g.len:0)),d=e?-1:1,hw=track.hwAt(s)+.6;let x=-hw,ph=0;const ns=[0];while(x<hw){const w=Math.min(.9+R()*1.5,hw-x),l0=ns[0],l1=.25+R()*R()*(e?3:1.7);ns[0]=l1;const z=.9+R()*.8;const N=track.frame(s).up.clone();const O=[1,1,1.0];
      const a=sv(s,x,0,O),b=sv(s,x+w,0,O),c=sv(s+d*l1,x+w,-.05,O,K0,null,s+d*l1),f=sv(s+d*l0,x,-.05,O,K0,null,s+d*l0);for(const q of[a,b,c,f])S.R[q*4+1]=track.wrap(S.R[q*4+1]);d>0?S.i.push(a,b,c,a,c,f):S.i.push(a,c,b,a,f,c);
      const A=track.world(s+d*l0,x,-.05),B=track.world(s+d*l1,x+w,-.05),C=track.world(s+d*l1*.3,x+w,-z-.9),D=track.world(s+d*l0*.3,x,-z-.9);const U=[[x,0],[x+w,0],[x+w,-z],[x,-z]];d>0?quadF(A,B,C,D,8,U):quadF(B,A,D,C,8,[U[1],U[0],U[3],U[2]]);
      if(R()<.55){const q=x+w*.5,bl=l1+.8+R()*1.4,dr=.2+R()*.7;for(let k=0;k<3;k++){const P=(t,o)=>track.world(s+d*lerp(l1*.4,bl,t),q+o+Math.sin(ph)*t*.25,-.45-dr*t*t);quadF(P(k/3,-.035),P(k/3,.035),P((k+1)/3,.035),P((k+1)/3,-.035),1,[[0,0],[1,0],[1,1],[0,1]]);}ph+=2;}x+=w;}
    const P=(x,h)=>track.world(s-d*.0,x,h);quadF(P(-hw,-.4),P(hw,-.4),P(hw*.62,-2.7),P(-hw*.62,-2.7),8,[[0,-.4],[9,-.4],[9,-2],[0,-2]]);}
  const gS=geo(S.p,S.i,{normal:[S.n,3],aT:[S.T,3],aR:[S.R,4],aO:[S.O,3],aK:[S.K,4]}),gF=geo(F.p,F.i,{normal:[F.n,3],aM:[F.M,1],aU:[F.U,2],aK:[F.K,4]});return{gS,gF,isOpen:open};}
