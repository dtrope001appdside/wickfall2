// Dusk atmosphere shared by the dome, the fog and the environment map, plus the world materials.
import * as THREE from 'three';
import { NIGHT, MAP, POWER } from './map.js';
import { LAMPS } from './world-night.js';
export const SUN = (NIGHT ? new THREE.Vector3(-0.42, 0.46, -0.78) : new THREE.Vector3(-0.56, 0.205, -0.80)).normalize(); // at night: the moon
export const WTIME = { value: 0 };
export const STORM = { value: 0 }; // lightning, 0 to 1
const f = v => v.toFixed(5), sunH = new THREE.Vector2(SUN.x, SUN.z).normalize();

export const HORIZON = NIGHT ? /* glsl */`
vec3 duskHorizon(vec2 d){ vec2 n=normalize(d+vec2(1e-5)); float c=.5+.5*dot(n,vec2(.38,-.925)); // the city lies across the water
  return mix(vec3(.020,.034,.066),vec3(.100,.078,.082),smoothstep(.35,1.,c))+vec3(.060,.034,.014)*pow(c,9.); }
` : /* glsl */`
vec3 duskHorizon(vec2 d){ float s=.5+.5*dot(normalize(d+vec2(1e-5)),vec2(${f(sunH.x)},${f(sunH.y)}));
  vec3 c=mix(vec3(.185,.20,.305),vec3(.42,.30,.31),smoothstep(.15,.75,s)); c=mix(c,vec3(.95,.44,.19),smoothstep(.62,1.,s)); return c+vec3(.70,.24,.05)*pow(s,40.); }
`;
let patched = false;
export function patchFog() { // fog takes the horizon colour in the view direction; applied in linear space before tone mapping
  if (patched) return; patched = true; const C = THREE.ShaderChunk;
  C.fog_pars_vertex = `#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogDir;\n#endif`;
  C.fog_vertex = `#ifdef USE_FOG\n vFogDepth=length(mvPosition.xyz); vFogDir=mvPosition.xyz*mat3(viewMatrix);\n#endif`;
  C.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogDir;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear; uniform float fogFar;\n #endif\n ${HORIZON}
  vec3 duskFog(vec3 c){
    #ifdef FOG_EXP2
     float d=fogDensity;
    #else
     float d=.004;
    #endif
    vec3 v=vFogDir/max(vFogDepth,1e-4); float s=max(0.,dot(v,vec3(${f(SUN.x)},${f(SUN.y)},${f(SUN.z)})));
    // the first 40 m stay clear so that people and cover keep their contrast, also against the sun
    float q=max(0.,vFogDepth-14.), e=q*q/(q+48.); float a=1.-exp(-e*d*(1.12+.8*s*s*s*smoothstep(35.,110.,vFogDepth))); return mix(c,duskHorizon(v.xz)*.92,min(a,.97)); }\n#endif`;
  C.opaque_fragment += `\n#ifdef USE_FOG\n gl_FragColor.rgb=duskFog(gl_FragColor.rgb);\n#define DUSK_FOG_DONE\n#endif`;
  C.fog_fragment = `#if defined(USE_FOG) && !defined(DUSK_FOG_DONE)\n gl_FragColor.rgb=duskFog(gl_FragColor.rgb);\n#endif`;
}

const NIGHT_SKY = `uniform sampler2D N; uniform float time,env,storm; varying vec3 vD; ${HORIZON}
    const vec3 S=vec3(${f(SUN.x)},${f(SUN.y)},${f(SUN.z)});
    float cl(vec2 p){ return texture2D(N,p*vec2(.07,.10)).r*.58+texture2D(N,p*vec2(.19,.27)+.3).b*.30+texture2D(N,p*.8).a*.12; }
    void main(){ vec3 d=normalize(vD); float h=d.y, s=max(0.,dot(d,S)); vec3 hor=duskHorizon(d.xz), c=mix(hor,vec3(.010,.018,.042),smoothstep(0.,.5,h));
      c+=vec3(.16,.21,.30)*pow(s,26.)*.9;
      if(h>.004){ vec2 p=d.xz/(h+.13)+time*vec2(.004,.002); float a=smoothstep(.30,.72,cl(p)), b=smoothstep(.30,.72,cl(p-S.xz*.10)); float k=smoothstep(0.,.14,h); // broken cloud, lit from below by the city and at its edges by the moon
        vec3 low=mix(vec3(.020,.026,.044),hor*.95,(1.-smoothstep(.05,.55,h))), edge=vec3(.30,.38,.52)*pow(s,5.)*clamp(.5+(a-b)*2.2,0.,1.); low*=.62+.75*a; low+=vec3(.050,.030,.016)*(1.-smoothstep(.1,.8,h))*a; c=mix(c,low+edge*.55*(1.-a*.7),k*.96);
        if(env<.5){ c+=(vec3(.55,.66,.85)*pow(s,900.)+vec3(.10,.13,.18)*pow(s,90.))*(1.-a*.75); }
        c+=vec3(.55,.62,.95)*storm*(.25+a)*exp(-abs(fract(time*.013)*2.-1.-d.x)*1.6)*k; }
      if(h<0.) c=mix(hor*.8,vec3(.010,.013,.020),smoothstep(0.,-.2,h));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;

export function createSky(noise, low = false) {
  const uniforms = { N: { value: noise }, time: { value: 0 }, env: { value: 0 }, storm: STORM };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,
    fragmentShader: NIGHT ? NIGHT_SKY : `uniform sampler2D N; uniform float time,env; varying vec3 vD; ${HORIZON}
    const vec3 S=vec3(${f(SUN.x)},${f(SUN.y)},${f(SUN.z)});
    float cloud(vec2 p,float cov){ float w=textureLod(N,p*.21+.3,0.).g-.5; float a=textureLod(N,p*vec2(.12,.2)+w*.12,0.).r*.62+textureLod(N,p*vec2(.41,.67)+w*.2,0.).b*.26+textureLod(N,p*vec2(1.3,1.9)+w*.3,0.).a*.14; return smoothstep(cov,cov+.30,a); }
    float ridge(float a,float k,float o){ return textureLod(N,vec2(a*k+o,o*1.7+.13),0.).r*.68+textureLod(N,vec2(a*k*4.+o,o+.5),0.).g*.24+textureLod(N,vec2(a*k*19.,o),0.).a*.05; }
    void main(){ vec3 d=normalize(vD); float h=d.y, s=max(0.,dot(d,S)); vec3 hor=duskHorizon(d.xz);
      vec3 mid=mix(vec3(.165,.21,.36),vec3(.40,.29,.33),smoothstep(-.1,.95,dot(normalize(d.xz+1e-5),normalize(S.xz)))), zen=vec3(.040,.070,.170);
      float t=max(h,0.); vec3 c=mix(hor,mid,smoothstep(0.,.24,t)); c=mix(c,zen,smoothstep(.10,.85,t));
      c+=vec3(1.1,.42,.11)*pow(s,14.)*.40+vec3(1.7,.75,.25)*pow(s,130.)*.8;
      float sc=1.;
      if(h>.004){
        vec2 p=d.xz/(h+.10); p=vec2(dot(p,vec2(.86,.5)),dot(p,vec2(-.5,.86))); float drift=time*.0016;
        float k=smoothstep(.0,.16,h);
        float a=cloud(p*.50+vec2(drift,0.),.47), b=cloud(p*.50+vec2(drift,0.)-vec2(.05,.09),.47); // second tap toward the sun gives lit edges
        float lit=clamp(.55+(a-b)*1.6,0.,1.);
        vec3 dark=mix(vec3(.135,.145,.215),vec3(.30,.20,.215),s*s), warm=mix(vec3(.40,.25,.29),vec3(1.55,.60,.24),pow(s,2.2)); warm=mix(warm,vec3(.30,.29,.38),smoothstep(.3,.95,h));
        vec3 cc=mix(dark,warm,lit*lit*.85+pow(1.-a,2.)*.25)+vec3(1.5,.62,.2)*pow(s,20.)*(1.-a)*.8;
        c=mix(c,cc,a*k*.82); sc=1.-a*k*.8;
        float hi=smoothstep(.45,.85,texture2D(N,p*vec2(.11,.30)+.6).r*.75+texture2D(N,p*vec2(.5,1.1)).b*.3); c=mix(c,mix(vec3(.34,.29,.36),vec3(1.25,.54,.25),pow(s,3.)),hi*k*.34*(1.-a)*(1.-smoothstep(.30,.62,h)));
      }
      if(env<.5){ float cs=dot(d,S); c+=${low?'vec3(7.,4.6,2.8)':'vec3(34.,17.,7.)'}*smoothstep(.99988,.99993,cs)*sc; c+=${low?'vec3(1.7,1.05,.55)':'vec3(3.2,1.6,.6)'}*pow(s,1400.)*sc; }
      float az=atan(d.z,d.x)/6.28318; // hills, farthest first
      for(int i=0;i<3;i++){ float q=float(i); float y=mix(.105,.030,q/2.)*(.25+ridge(az,3.+q*2.,.17+q*.31)); float e=fwidth(h)*.8+.0004; float mk=1.-smoothstep(y-e,y+e,h);
        vec3 hc=mix(hor*vec3(.80,.80,.90),vec3(.050,.052,.072),.16+.27*q); hc=mix(hc,hor,smoothstep(.02,-.01,h)*(.55-.1*q)); c=mix(c,hc,mk); }
      if(h<0.&&env>.5) c=mix(hor*.3,vec3(.075,.066,.062),smoothstep(0.,-.25,h));
      gl_FragColor=vec4(c,1.); #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`.replace('gl_FragColor=vec4(c,1.); #include', 'gl_FragColor=vec4(c,1.);\n#include') });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.name = 'sky'; mesh.layers.enable(1); return { mesh, uniforms };
}

// Light bounced around the two lit rooms (analytic, no extra lights): soft, reaches every face, scaled by the baked occlusion.
const ROOM_FN = NIGHT ? 'vec3 roomLight(vec3 p,vec3 n){ return vec3(0.); }' : `
  vec3 bounceFrom(vec3 L,vec3 p,vec3 n){ vec3 d=L-p; float q=dot(d,d); float c=.64+.36*dot(n,d)/sqrt(q+.01); return vec3(c*c/(q+1.6)); }
  vec3 roomLight(vec3 p,vec3 n){ vec3 q=p+n*.14; vec3 c=vec3(0.);
    vec3 a=abs(q-vec3(0.,1.65,-8.)); if(a.x<8.8&&a.y<1.72&&a.z<5.8){
      if(q.x<2.95){ c=bounceFrom(vec3(-6.,2.5,-8.),p,n)+bounceFrom(vec3(-1.2,2.5,-8.),p,n)+.8*(bounceFrom(vec3(-6.,2.5,-3.8),p,n)+bounceFrom(vec3(-6.,2.5,-12.2),p,n)+bounceFrom(vec3(.5,2.5,-12.2),p,n)); return c*vec3(2.05,2.25,2.35)+vec3(.78,.81,.84); }
      c=bounceFrom(vec3(6.,2.5,-5.4),p,n)+bounceFrom(vec3(6.,2.5,-11.),p,n); return c*vec3(2.5,1.95,1.3)+vec3(.46,.40,.33); }
    a=abs(q-vec3(31.,3.6,-23.)); if(a.x<9.9&&a.y<3.9&&a.z<10.9){
      c=bounceFrom(vec3(28.,4.4,-18.),p,n)+bounceFrom(vec3(34.,4.4,-18.),p,n)+bounceFrom(vec3(28.,4.4,-27.),p,n)+bounceFrom(vec3(34.,4.4,-27.),p,n); return c*vec3(7.2,5.6,3.8)+vec3(.44,.37,.29); }
    return c; }`;
const VP = `varying vec3 vWP; varying vec3 vWN;`;
const COMMON_FRAG = s => s
  .replace('#include <normal_fragment_maps>', `{ vec3 mapN=vec3(nrh.xy*2.-1.,0.); mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy))); mapN.xy*=normalScale; normal=normalize(tbn*mapN); }`)
  .replace('#include <aomap_fragment>', `{ float ao=wAO; reflectedLight.indirectDiffuse*=ao; float nv=saturate(dot(geometryNormal,geometryViewDir)); reflectedLight.indirectSpecular*=saturate(pow(nv+ao,exp2(-16.*material.roughness-1.))-1.+ao)*mix(ao,1.,.3); reflectedLight.directDiffuse*=mix(1.,ao,.25); }`);
export function worldMaterial(tex, noise, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.nrh, vertexColors: true, roughness: o.roughness ?? 1, metalness: o.metalness ?? 0, side: o.side ?? THREE.FrontSide, envMapIntensity: 1 });
  m.normalScale.setScalar(o.normal ?? 1); if (o.wear) m.defines.WEAR = 1; if (o.sheet) m.defines.SHEET = 1; if (o.blend) m.defines.BLEND = 1;
  m.onBeforeCompile = sh => {
    sh.uniforms.wN = { value: noise };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VP}\n${NIGHT ? 'attribute vec4 lit; varying vec3 vLit;' : ''}\n#ifdef WEAR\n attribute vec4 ext; varying vec4 vEx;\n#endif`).replace('#include <fog_vertex>', `#include <fog_vertex>\n#ifdef WEAR\n vEx=ext;\n#endif\n vWP=(modelMatrix*vec4(transformed,1.)).xyz; vWN=mat3(modelMatrix)*normal;${NIGHT ? 'vLit=lit.rgb*lit.rgb*12.;' : ''}`);
    sh.fragmentShader = COMMON_FRAG(sh.fragmentShader.replace('#include <common>', `#include <common>\n${VP} uniform sampler2D wN;${NIGHT ? 'varying vec3 vLit; uniform float uPow;' : ''}\n#ifdef WEAR\n varying vec4 vEx;\n#endif\n${ROOM_FN}`)
      .replace('#include <map_fragment>', `
        
        #ifdef BLEND
         float bk=smoothstep(.44,.56,texture2D(wN,vec2(vWP.x+vWP.z*.7,vWP.y+vWP.z*.31)*.055+.2).g); vec2 bu=vMapUv*.63+vec2(.37,.71); vec4 tx=mix(texture2D(map,vMapUv),texture2D(map,bu),bk), nrh=mix(texture2D(normalMap,vNormalMapUv),texture2D(normalMap,bu),bk);
        #else
         vec4 tx=texture2D(map,vMapUv); vec4 nrh=texture2D(normalMap,vNormalMapUv);
        #endif
        vec3 wn=normalize(vWN); float up=smoothstep(.6,.95,wn.y), side=1.-abs(wn.y);
        float hz=dot(vWP.xz,normalize(vec2(-wn.z,wn.x)+vec2(1e-3)));
        vec4 na=texture2D(wN,mix(vec2(hz,vWP.y),vWP.xz,step(.7,abs(wn.y)))*.085), nd=texture2D(wN,vec2(hz*.42,vWP.y*.035)+.37);
        vec3 tint=vColor.rgb*vColor.rgb; vec3 alb=tx.rgb*mix(vec3(1.),tint,tx.a);
        
        #ifdef BLEND
        { // the painted lower wall, chipped at its edge: green below, blue upstairs
          float fl=step(3.5,vWP.y), py=vWP.y-fl*3.6, ch=texture2D(wN,vec2(hz,vWP.y)*.31).g, ed=1.12+(ch-.5)*.05, on=side*step(0.,py)*(1.-smoothstep(ed-.012,ed+.012,py))*smoothstep(.70,.62,ch*.75+texture2D(wN,vec2(hz,vWP.y)*.9).r*.25);
          vec3 pc=mix(vec3(.085,.135,.105),vec3(.075,.115,.15),fl); alb=mix(alb,pc*(.7+.6*dot(tx.rgb,vec3(.6))),on*.88); alb*=1.-.55*side*smoothstep(.016,.006,abs(py-1.15))*step(.42,ch); }
        #endif
        alb*=.70+.60*na.r; alb*=mix(1.,.58+.75*nd.b,side*${f(o.streak ?? 0.5)});
        float wRust=0.;
        #ifdef WEAR
        { // container wear in box space: every instance has its own offset and mirroring; rust starts at rails, posts, corners and rib edges
          vec3 L=vEx.xyz; float lg=step(31.5,vEx.w), id=floor(vEx.w-32.*lg+.5), hl=mix(3.03,6.095,lg), sd=fract(id*.618+.13), pz=step(1.15,abs(L.x))*step(abs(L.x),1.205)*step(abs(L.z),hl-.155), pe=step(L.z,.075-hl)*step(abs(L.x),1.07), sf=max(pz,step(fwidth(L.x),fwidth(L.z))*(1.-pe));
          float s=mix(L.x+23.,L.z+sign(L.x)*7.3,sf)*(fract(id*.37)>.5?-1.:1.)+sd*31.; vec2 q=wn.y>.7?L.xz+sd*17.:vec2(s,L.y+sd*9.);
          vec4 n1=texture2D(wN,q*.43), n2=texture2D(wN,q*1.37+.4), dr=texture2D(wN,vec2(s*.92,L.y*.045+sd));
          float dt=2.59-L.y, de=mix(1.22-abs(L.x),hl-abs(L.z),sf);
          float pit=mix(.265,mix(.27333,.27605,lg),sf), hf=mix(1.06,mix(2.87,5.935,lg),sf), ph=fract((mix(L.x,L.z,sf)+hf)/pit), be=abs(abs(ph-.5)-.24)*pit;
          float panel=max(sf*step(abs(L.x),1.205),step(L.z,-(hl-.034))*(1.-sf))*step(.16,L.y);
          float edge=(1.-smoothstep(.003,.020,be))*panel, valley=smoothstep(.20,.10,abs(ph-.5))*panel;
          float w=.27*exp(-L.y*4.5)+.13*exp(-dt*10.)+.15*exp(-max(de-.08,0.)*7.)+edge*(.05+.16*smoothstep(.45,.8,n1.g))+.05*valley*smoothstep(.9,.1,L.y);
          float fl=n1.r*.42+n2.r*.30+n2.a*.28+(n1.g-.5)*.16+w;
          float stain=smoothstep(.56,.84,fl); wRust=smoothstep(.735,.86,fl);
          float dp=smoothstep(.50,.78,dr.a*.55+dr.b*.45+(n2.a-.5)*.12)*(.85*exp(-dt*1.1)+.55*smoothstep(.45,.75,dr.g)*smoothstep(2.5,.3,L.y)+.25*valley);
          float fade=smoothstep(.42,.75,n1.b*.6+dr.r*.4); alb=mix(alb,vec3(dot(alb,vec3(.33)))*1.25+.02,fade*.22); // chalky, sun-bleached paint
          alb*=mix(vec3(1.),vec3(.60,.47,.38),stain*.85); alb=mix(alb,vec3(.135,.072,.042),min(dp,1.)*.52);
          alb=mix(alb,mix(vec3(.042,.024,.018),vec3(.122,.064,.038),n2.a*.7+n1.a*.3),wRust); wRust=max(wRust,stain*.5);
        }
        #endif
        #ifdef SHEET
        { // corrugated sheets, 1.2 m each: every sheet has its own noise offset, age and mirroring; rust starts at the laps and runs down
          vec2 pd=floor(vMapUv), pf=vMapUv-pd; vec3 fs=floor(wn*1.5+.5); float sd=fract(sin(dot(pd,vec2(12.99,78.2))+dot(fs,vec3(3.1,7.7,5.3)))*437.5), se=fract(sd*71.3), age=fract(sd*17.7);
          vec2 m=vMapUv*1.2*vec2(sd>.5?-1.:1.,1.), gx=dFdx(vMapUv)*1.2, gy=dFdy(vMapUv)*1.2, o1=vec2(sd,se)*7.;
          vec4 n1=textureGrad(wN,m*.37+o1,gx*.37,gy*.37), n2=textureGrad(wN,m*1.21+o1.yx,gx*1.21,gy*1.21), dr=textureGrad(wN,m*vec2(1.1,.06)+o1.yx,gx*vec2(1.1,.06),gy*vec2(1.1,.06));
          float lap=exp(-pf.y*11.)+.8*exp(-(1.-pf.y)*16.);
          float fl=n1.r*.44+n2.r*.32+n2.a*.24+.13*lap*n1.g+(age-.62)*.20+(na.b-.5)*.16;
          float stain=smoothstep(.54,.80,fl), ru=smoothstep(.70,.84,fl), rn=smoothstep(.52,.80,dr.r*.6+dr.b*.4+(age-.5)*.14)*exp(-(1.-pf.y)*1.3);
          alb*=.90+.20*se; alb*=mix(vec3(1.),vec3(.66,.52,.42),stain*.8); alb=mix(alb,vec3(.150,.082,.048),rn*.42);
          alb=mix(alb,mix(vec3(.050,.026,.018),vec3(.165,.080,.042),n2.a*.7+n1.a*.3),ru); wRust=max(ru,stain*.45);
        }
        #endif
        float dg=(1.-smoothstep(.0,1.1,vWP.y+(na.g-.5)*1.1))*${f(o.dirt ?? 0.55)}; alb=mix(alb,vec3(.105,.083,.062)*(.6+.8*nrh.a),dg*(.45+.55*na.b));
        alb=mix(alb,alb*vec3(.60,.56,.52),up*smoothstep(.45,.75,na.b)*.7);
        float cav=mix(.72,1.05,smoothstep(.1,.6,nrh.a)); alb*=cav;
        diffuseColor.rgb*=alb; float wAO=vColor.a*mix(.75,1.,smoothstep(.0,.5,nrh.a));`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(roughness*nrh.b*(.88+.24*na.a)-up*smoothstep(.52,.7,na.g)*.28,.07,1.); roughnessFactor=mix(roughnessFactor,.95,max(dg*.6,wRust*.9));`)
      .replace('#include <lights_fragment_maps>', NIGHT ? `#include <lights_fragment_maps>\n irradiance+=${o.moves ? 'vec3(.55,.62,.75)' : 'vLit*uPow'};` : `#include <lights_fragment_maps>\n irradiance+=roomLight(vWP,(vec4(geometryNormal,0.)*viewMatrix).xyz);`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor=metalness*tx.a*(1.-dg);`));
  };
  m.customProgramCacheKey = () => 'world' + (o.streak ?? 0.5) + '/' + (o.dirt ?? 0.55) + (o.wear ? 'w' : '') + (o.sheet ? 's' : '') + (o.blend ? 'b' : '') + (NIGHT ? o.moves ? 'nm' : 'n' : ''); return m;
}

// Wet ground at night: long glints of the lamps towards the viewer, and rings where drops land in the puddles
const WET = [...LAMPS.filter(l => l.mast || l.halo > 1.6).slice(0, 12), ...(NIGHT ? MAP.fires.map(([x, z, k]) => ({ x, y: 1.0 * k, z, c: [1, 0.42, 0.12], k: 130 * k, fire: 1 })) : [])], WET_FN = NIGHT ? `
  uniform float wT, uPow; const int WN=${WET.length}; uniform vec4 wL[WN]; uniform vec3 wC[WN];
  vec3 glints(vec3 P,vec3 N,vec3 V,float r){ vec3 s=vec3(0.); float a=r*r, a2=a*a; for(int i=0;i<WN;i++){ vec3 d=wL[i].xyz-P; float q=dot(d,d); if(q>3000.) continue; vec3 L=d*inversesqrt(q), H=normalize(L+V); float nh=max(0.,dot(N,H)), k=nh*nh*(a2-1.)+1.; float f=.03+.97*pow(1.-max(0.,dot(V,H)),5.); s+=wC[i]*min(a2/(k*k),60.)*f*max(0.,dot(N,L))/(q+30.)*(wL[i].w>.5?uPow:1.); } return s; }
  vec2 rings(vec2 p){ vec2 o=vec2(0.); for(int j=0;j<2;j++){ vec2 g=p*(j==0?2.3:3.7)+float(j)*17.3, c=floor(g); float h=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5), t=fract(wT*(.9+h*.5)+h*9.); vec2 e=g-c-.5-(vec2(h,fract(h*7.3))-.5)*.5; float l=length(e); o+=e/max(l,.01)*sin((l-t*.5)*52.)*exp(-abs(l-t*.5)*20.)*(1.-t); } return o; }` : '';
export function groundMaterial(T, mask, light, refl, half) {
  const m = new THREE.MeshStandardMaterial({ map: T.asphalt.map, normalMap: T.asphalt.nrh, roughness: 1, metalness: 0 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { tG: { value: T.gravel.map }, nG: { value: T.gravel.nrh }, tC: { value: T.concrete.map }, nC: { value: T.concrete.nrh }, wN: { value: T.noise }, gMask: { value: mask }, gLight: { value: light }, rMap: refl.map, rMat: refl.matrix, rOn: refl.on });
    if (NIGHT) Object.assign(sh.uniforms, { uPow: POWER, wT: WTIME, wL: { value: WET.map(l => new THREE.Vector4(l.x, l.y, l.z, l.fire ? 0 : 1)) }, wC: { value: WET.map(l => new THREE.Vector3(...l.c).multiplyScalar(Math.min(l.k, 760) * 0.5)) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying vec4 vR; uniform mat4 rMat;`).replace('#include <fog_vertex>', `#include <fog_vertex>\n vWP=(modelMatrix*vec4(transformed,1.)).xyz; vR=rMat*vec4(vWP,1.);`);
    sh.fragmentShader = COMMON_FRAG(sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying vec4 vR; uniform sampler2D tG,nG,tC,nC,wN,gMask,gLight,rMap; uniform float rOn;
        ${ROOM_FN} ${WET_FN}
        vec4 two(sampler2D t,vec2 a,vec2 b,float k){ return mix(texture2D(t,a),texture2D(t,b),k); }`)
      .replace('#include <map_fragment>', `
        vec2 w=vWP.xz; vec4 mk=texture2D(gMask,w/${f(half * 2)}+.5); vec4 na=texture2D(wN,w*.041), nb=texture2D(wN,w*.23);
        float tk=smoothstep(.42,.58,na.a*.4+na.b*.6); vec2 w2=vec2(w.x*.8-w.y*.6,w.x*.6+w.y*.8);
        vec4 A=two(map,w/${f(T.asphalt.tile)},w2/3.7,tk), An=two(normalMap,w/${f(T.asphalt.tile)},w2/3.7,tk);
        vec4 G=two(tG,w/${f(T.gravel.tile)},w2/3.1,tk), Gn=two(nG,w/${f(T.gravel.tile)},w2/3.1,tk);
        vec4 C=texture2D(tC,w/3.6), Cn=texture2D(nC,w/3.6);
        float soil=smoothstep(.36,.60,mk.g*1.0+(nb.r-.5)*.30+(Gn.a-.5)*.22+(na.g-.5)*.22);
        // slabs of poured concrete with dark joints
        vec4 nc=texture2D(wN,w*.83+.21); float sD=(mk.a-.5)*3., eD=sD-.03-.24*smoothstep(.50,.72,nc.r*.6+nb.a*.4)-(nc.a-.5)*.03; // metres inside the slab edge, then with broken corners
        float slab=smoothstep(-.012,.012,eD); vec2 sj=abs(fract(w/4.)-.5)*4.; float jd=min(2.-sj.x,2.-sj.y), joint=(1.-smoothstep(.012,.03,jd))*slab; float sid=fract(sin(dot(floor(w/4.),vec2(12.99,78.2)))*437.5);
        C.rgb*=(.62+.26*sid)*.82*mix(.58,1.,smoothstep(.0,1.3,sD+(nb.r-.5)*1.1)); vec4 nrh=mix(An,Cn,slab); vec3 alb=mix(A.rgb*(.50+.62*na.r),C.rgb,slab); alb*=1.-.75*joint; nrh.a*=1.-.9*joint;
        // paving lanes with tar-sealed joints and squared repair patches
        float gz=abs(vFogDir.y)/max(vFogDepth,.01), nearF=1.-smoothstep(14.,48.,vFogDepth), hard=1.-slab; vec2 pw=w+(vec2(na.b,nb.b)-.5)*vec2(.16,.10)+(nb.a-.5)*.03;
        float lane=2.3-abs(fract(pw.x/4.6+.31)-.5)*4.6, cr=5.5-abs(fract(pw.y/11.+fract(floor(pw.x/4.6+.31)*.381))-.5)*11.; float tar=(1.-smoothstep(.016,.038,min(lane,cr)))*smoothstep(.38,.5,nb.g*.5+na.r*.5);
        float lt=fract(sin(floor(pw.x/4.6+.31)*12.7+floor(pw.y/11.+fract(floor(pw.x/4.6+.31)*.381))*41.3)*437.5);
        vec2 pc=floor(w/6.3); vec4 ph=fract(sin(vec4(dot(pc,vec2(12.99,78.2)),dot(pc,vec2(39.3,11.1)),dot(pc,vec2(73.1,52.2)),dot(pc,vec2(26.7,93.9))))*437.58); vec2 hs=vec2(.5,.4)+vec2(1.3,1.5)*ph.xy, pd2=abs(pw-(pc+.5+(ph.zw-.5)*.35)*6.3)-hs; float pd=max(pd2.x,pd2.y), has=step(.56,fract(ph.x*7.+ph.w*5.));
        float pin=(1.-smoothstep(-.012,.012,pd))*has; tar=max(tar*(1.-pin),(1.-smoothstep(.014,.034,abs(pd)))*has); tar*=hard*nearF;
        alb*=mix(1.,.80+.36*lt,hard); alb*=mix(1.,ph.y>.4?.60:1.32,pin*hard); alb=mix(alb,vec3(.011,.011,.012),tar*.85);
        { // slab edge: rubble in the broken bits, sealed expansion joint, blown sand on both sides
          float ap=1.-smoothstep(.9,1.4,abs(sD)); alb=mix(alb,G.rgb*.62,(1.-slab)*smoothstep(-.01,.03,sD)*ap);
          float sj2=(1.-smoothstep(.022,.045,abs(eD+.035)))*ap; alb=mix(alb,vec3(.012,.012,.013),sj2*.9*smoothstep(.30,.42,nb.b)); nrh.a*=1.-.5*sj2;
          float sn=ap*exp(-abs(sD)*2.1)*smoothstep(.36,.62,nb.r*.45+na.b*.3+nc.g*.25); alb=mix(alb,vec3(.185,.148,.108)*(.75+.5*nc.a),sn*.80); }
        alb=mix(alb,G.rgb*(.8+.45*na.r),soil); nrh=mix(nrh,Gn,soil);
        float tyre=mk.b; // rubber on hard surfaces, ruts in soil
        alb*=1.-tyre*mix(.42,.34,soil)*(.6+.4*nb.g); alb=mix(alb,vec3(.13,.105,.078),(1.-soil)*smoothstep(.56,.78,na.b*.6+nb.b*.4)*.30);
        // water collects where the broad level is low, then around the surface relief
        float lvl=na.g*.62+na.b*.18+texture2D(wN,w*.017+.4).r*.42+tyre*soil*.10-slab*.02-mk.r*0.${NIGHT ? '+.055' : ''}; float roofed=smoothstep(.50,.63,mk.r);
        float pud=smoothstep(.655,.735,lvl-(nrh.a-.4)*.09)*roofed; float damp_=max(pud,smoothstep(.47,.64,lvl-(nrh.a-.4)*.12)*roofed);
        alb*=mix(1.,.50,damp_*(.6+.4*soil)); alb=mix(alb,vec3(.018,.017,.016),pud*.72);
        diffuseColor.rgb*=alb; float wAO=mk.r*mix(.7,1.,smoothstep(.0,.5,nrh.a));
        vec2 hq=abs(w-vec2(31.,-23.)); float hin=step(hq.x,9.95)*step(hq.y,10.95), wCt=mix(1.,smoothstep(.05,1.,mk.r/.48),hin);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=nrh.b*mix(1.,.94,nb.a); roughnessFactor=mix(roughnessFactor,.36+.12*nb.g,damp_*.85*(1.-soil*.35)); roughnessFactor=mix(roughnessFactor,.055,pud); roughnessFactor=clamp(roughnessFactor,.05,1.); roughnessFactor=mix(roughnessFactor,.86,tar*(1.-soil)*(1.-pud));
        // relief finer than a pixel turns into roughness: fade it with distance and at grazing view angles
        float nf=mix(1.,.26,smoothstep(6.,36.,vFogDepth))*mix(.35,1.,smoothstep(.03,.40,gz)); nrh.xy=mix(vec2(.5),nrh.xy,nf*(1.-max(pud*.985,damp_*.25)));${NIGHT ? 'if(vFogDepth<22.) nrh.xy+=rings(w)*.10*max(pud,damp_*.35)*(1.-vFogDepth/22.);' : ''}`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        irradiance+=roomLight(vWP,vec3(0.,1.,0.))*mix(.6,.24,hin);
        vec3 gl=texture2D(gLight,w/${f(half * 2)}+.5).rgb*6.; irradiance+=gl${NIGHT ? '*uPow/(1.+gl*.30)' : ''};
        ${NIGHT ? 'reflectedLight.directSpecular+=glints(vWP,(vec4(geometryNormal,0.)*viewMatrix).xyz,normalize(cameraPosition-vWP),max(material.roughness,.13))*roofed*max(.35,smoothstep(.02,.7,gl.r+gl.g+gl.b))*mix(.35,1.,damp_);' : ''}
        if(rOn>.5){ vec2 q=vR.xy/vR.w; vec3 wnr=(vec4(geometryNormal,0.)*viewMatrix).xyz; q+=wnr.xz*vec2(-.10,.10)*(1.-pud*.6)/max(1.,vFogDepth*.12);
          float inb=step(0.,vR.w); q=clamp(q,vec2(.003),vec2(.997));
          float lod=sqrt(material.roughness)*7.5-1.4; vec3 rf=textureLod(rMap,q,max(0.,lod)).rgb; radiance=mix(radiance,min(rf,vec3(9.)),inb*(1.-smoothstep(.30,.62,material.roughness))); wAO=mix(wAO,1.,pud*.8*step(.35,mk.r)); }
        else radiance*=mix(1.,.10+.17*pow(1.-abs(vFogDir.y)/max(vFogDepth,.01),4.),max(pud,damp_*.5))${NIGHT ? '*.9' : ''}; // no mirror image on phones: the bare sky would read as snow`));
  };
  { const p = m.onBeforeCompile; m.onBeforeCompile = sh => { p(sh); sh.fragmentShader = sh.fragmentShader.replace('reflectedLight.directDiffuse*=mix(1.,ao,.25);', 'reflectedLight.directDiffuse*=mix(1.,ao,.25)*wCt; reflectedLight.directSpecular*=wCt;'); }; } // props on the hangar floor also block the shadowless lamp
  m.customProgramCacheKey = () => 'dusk-ground' + (NIGHT ? 'n' : ''); return m;
}

// Planar reflection of the large scenery (layer 1) for standing water at y = 0.
export function createReflection(ctx, scale) {
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.PerspectiveCamera();
  cam.layers.set(1); const U = { map: { value: rt.texture }, matrix: { value: new THREE.Matrix4() }, on: { value: 0 } };
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), size = new THREE.Vector2(), t = new THREE.Vector3(), up = new THREE.Vector3(), lastW = new THREE.Matrix4(), lastP = new THREE.Matrix4(); let dirty = true, busy = false;
  function before(renderer, scene, camera) {
    if (busy || camera !== ctx.camera || (!dirty && lastW.equals(camera.matrixWorld) && lastP.equals(camera.projectionMatrix))) return;
    dirty = false; lastW.copy(camera.matrixWorld); lastP.copy(camera.projectionMatrix); renderer.getDrawingBufferSize(size);
    const w = Math.max(16, Math.round(size.x * scale)), h = Math.max(16, Math.round(size.y * scale)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    cam.position.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(t); up.set(0, 1, 0).transformDirection(camera.matrixWorld);
    cam.position.y *= -1; t.y *= -1; up.y *= -1; up.negate(); up.set(up.x, up.y, up.z); cam.up.copy(up); t.add(cam.position); cam.lookAt(t); cam.updateMatrixWorld(true);
    cam.projectionMatrix.copy(camera.projectionMatrix); cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); cam.near = camera.near; cam.far = camera.far;
    U.matrix.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const prev = renderer.getRenderTarget(), need = renderer.shadowMap.needsUpdate, auto = renderer.shadowMap.autoUpdate, ov = scene.overrideMaterial; busy = true; U.on.value = 0;
    renderer.shadowMap.needsUpdate = renderer.shadowMap.autoUpdate = false; scene.overrideMaterial = null; renderer.setRenderTarget(rt); renderer.state.buffers.depth.setMask(true); renderer.clear(); renderer.render(scene, cam);
    renderer.setRenderTarget(prev); renderer.shadowMap.needsUpdate = need; renderer.shadowMap.autoUpdate = auto; scene.overrideMaterial = ov; busy = false; U.on.value = 1;
  }
  return { U, before, invalidate() { dirty = true; } };
}
