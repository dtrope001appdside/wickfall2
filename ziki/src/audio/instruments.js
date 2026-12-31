// Every sound in Ziki is worked out here from numbers: struck wood, thumb pianos, plucked fibre, breath, hand drums, leaves, water.
// Each function returns {d: samples, sr}. Nothing here needs a browser, so the sounds can be measured offline.
const TAU=Math.PI*2, R=Math.random, rr=(a,b)=>a+R()*(b-a), N=()=>R()*2-1;
export const hz=m=>440*2**((m-69)/12);
const make=(sec,sr)=>new Float32Array(Math.max(8,Math.round(sec*sr)));
// soft edges, so no sound can start or stop with a click
function edges(d,sr,inS=.0015,outS=.02){const a=Math.min(d.length>>1,Math.round(inS*sr)),b=Math.min(d.length>>1,Math.round(outS*sr));
 for(let i=0;i<a;i++)d[i]*=.5-.5*Math.cos(Math.PI*i/a);for(let i=0;i<b;i++)d[d.length-1-i]*=.5-.5*Math.cos(Math.PI*i/b);return d;}
function level(d,peak){let m=0,s=0;for(let i=0;i<d.length;i++)s+=d[i];s/=d.length;for(let i=0;i<d.length;i++){d[i]-=s;const v=Math.abs(d[i]);if(v>m)m=v;}if(m>0){const k=peak/m;for(let i=0;i<d.length;i++)d[i]*=k;}return d;}
const done=(d,sr,peak,inS,outS)=>({d:edges(level(d,peak),sr,inS,outS),sr});
// a ringing mode (a recursive resonator: cheap and exact). t60 = seconds to fall by 60 dB
function ring(d,sr,f,a,t60,at=0){if(f>sr*.45)return;const w=TAU*f/sr,r=Math.exp(-6.91/(t60*sr)),c=2*Math.cos(w)*r,q=r*r;let y1=0,y2=-a*Math.sin(w)/r;const s=Math.round(at*sr),n=Math.min(d.length,s+Math.ceil(t60*1.3*sr));
 for(let i=s;i<n;i++){const y=c*y1-q*y2;d[i]+=y1;y2=y1;y1=y;}}
// filtered noise with a moving centre: band(progress 0..1) -> Hz, env(progress) -> level
function breath(d,sr,band,q,env,at=0,sec=d.length/sr-at,g=1){let lo=0,bp=0;const s=Math.round(at*sr),n=Math.min(d.length-s,Math.round(sec*sr));let f=0,e=0;const damp=1/q;
 for(let i=0;i<n;i++){if((i&15)===0){const p=i/n;f=2*Math.sin(Math.PI*Math.min(band(p),sr*.16)/sr);e=env(p)*g*Math.sqrt(damp);}
  const x=N();lo+=f*bp;const hi=x-lo-damp*bp;bp+=f*hi;d[s+i]+=i<40?bp*e*i/40:bp*e;}}
const hump=(a=.3)=>p=>p<a?Math.sin(p/a*Math.PI/2)**2:Math.cos((p-a)/(1-a)*Math.PI/2)**2;
const fall=k=>p=>Math.exp(-k*p)*(1-p);
// one cycle of a tone with the given strengths of its overtones
function cycle(amps){const n=2048,t=new Float32Array(n+1);amps.forEach((a,k)=>{if(a)for(let i=0;i<=n;i++)t[i]+=a*Math.sin(TAU*(k+1)*i/n+k*k*.7);});return t;}
const read=(t,p)=>{const x=(p-Math.floor(p))*2048,i=x|0;return t[i]+(t[i+1]-t[i])*(x-i);};

export const tuned={
 marimba(f){const sr=44100,L=Math.min(2.4,Math.max(.7,1.75*(262/f)**.55)),d=make(L,sr);
  ring(d,sr,f,1,L*.92);ring(d,sr,f*1.0022,.16,L*.7);ring(d,sr,f*3.98,.2*Math.min(1,520/f),L*.2);ring(d,sr,f*9.4,.05,L*.07);
  breath(d,sr,()=>Math.min(1100,f*1.6),1.2,fall(5),0,.03,.5);return done(d,sr,.8,.0022,.12);},
 kalimba(f){const sr=44100,L=Math.min(2.6,Math.max(.9,2*(300/f)**.4)),d=make(L,sr);
  ring(d,sr,f,1,L*.95);ring(d,sr,f*.9985,.22,L*.8);ring(d,sr,f*5.43,.13*Math.min(1,600/f),L*.17);ring(d,sr,f*11.1,.03,L*.05);ring(d,sr,rr(182,196),.2,.09);ring(d,sr,rr(330,352),.1,.07);
  breath(d,sr,()=>2600,1.5,fall(6),0,.014,.24);return done(d,sr,.78,.0012,.12);},
 // plucked fibre: a string model with a soft fingertip and a gourd body
 pluck(f){const sr=44100,L=Math.min(2.3,Math.max(.8,1.9*(220/f)**.45)),d=make(L,sr),P=sr/f,b=.38+.1*Math.min(1,f/900),n=Math.floor(P-b),fr=P-b-n,buf=new Float32Array(n+1),pick=Math.max(2,Math.round(P*rr(.17,.24)));
  let lp=0;const k=.3+.25*Math.min(1,f/700),ex=new Float32Array(n+2);for(let i=0;i<ex.length;i++){lp+=k*(N()-lp);ex[i]=lp;}for(let i=0;i<buf.length;i++)buf[i]=ex[i]-ex[(i+pick)%ex.length]*.85;
  const g=Math.exp(-6.91/(L*.8*f));let i0=0,z=0;const M=buf.length;
  for(let i=0;i<d.length;i++){const a=buf[i0],c=buf[(i0+1)%M],x=(c*(1-fr)+a*fr);const y=((1-b)*x+b*z)*g;z=x;d[i]=x;buf[i0]=y;i0=(i0+1)%M;}
  const body=make(.2,sr);ring(body,sr,rr(205,222),1,.12);ring(body,sr,rr(410,440),.5,.08);let m=0;for(const v of d)m=Math.max(m,Math.abs(v));for(let i=0;i<body.length&&i<d.length;i++)d[i]+=body[i]*m*.22;
  return done(d,sr,.8,.0015,.15);},
 bass(f){const sr=22050,L=1.7,d=make(L,sr);[[1,1,1.5],[2.001,.62,.95],[3.003,.34,.6],[4.01,.14,.36],[5.02,.07,.2]].forEach(([k,a,t])=>ring(d,sr,f*k,a,t));breath(d,sr,()=>700,1,fall(6),0,.03,.4);return done(d,sr,.85,.005,.2);},
 // a closed-mouth hum: a buzz shaped by a small nose and chest, with a slide in, a late vibrato and air
 hum(f){const sr=22050,L=3.2,d=make(L,sr),amps=[];for(let k=1;k*f<5200&&k<40;k++){const h=k*f,F=(c,w,a)=>a/(1+((h-c)/w)**2);amps.push((F(310,170,1)+F(980,160,.13)+F(2350,260,.05)+.02)/k**.55);}
  const soft=cycle(amps),dark=cycle(amps.map((a,k)=>a/(1+k*.7)));let p=0;const vr=rr(4.9,5.5),va=rr(.008,.012);
  for(let i=0;i<d.length;i++){const t=i/sr,v=Math.max(0,Math.min(1,(t-.45)/.7)),s=-.045*Math.exp(-t/.06);p+=f*(1+s+va*v*Math.sin(TAU*vr*t)+.0015*Math.sin(t*7.1))/sr;const m=Math.min(1,t/.35);d[i]=read(dark,p)*(1-m*.7)+read(soft,p)*m*.7;}
  breath(d,sr,()=>2100,1,()=>1,0,L,.02);for(let i=0;i<d.length;i++){const t=i/sr;d[i]*=Math.min(1,t/.13)**1.5*Math.min(1,(L-t)/.6);}return done(d,sr,.7,.01,.05);},
 // a wooden whistle played gently
 flute(f){const sr=32000,L=3,d=make(L,sr),t1=cycle([1,.2,.09,.025,.01]),t2=cycle([1,.05,.02]);let p=0;const vr=rr(4.3,4.9);
  for(let i=0;i<d.length;i++){const t=i/sr,v=Math.max(0,Math.min(1,(t-.35)/.8)),q=Math.sin(TAU*vr*t);p+=f*(1-.012*Math.exp(-t/.035)+.005*v*q)/sr;const m=Math.min(1,t/.12);d[i]=(read(t2,p)*(1-m)+read(t1,p)*m)*(1+.09*v*q);}
  breath(d,sr,()=>f*2.02,5,p=>.6+2.2*Math.exp(-p*70),0,L,.075);breath(d,sr,()=>3800,.8,p=>.5+4*Math.exp(-p*90),0,L,.02);
  for(let i=0;i<d.length;i++){const t=i/sr;d[i]*=Math.min(1,t/.055)*Math.min(1,(L-t)/.5);}return done(d,sr,.7,.004,.05);},
 // slow warm air behind everything
 pad(f){const sr=22050,L=6,d=make(L,sr),amps=[];for(let k=1;k*f<3200&&k<16;k++)amps.push(1/k**1.7*(k%2?1:.7));const t=cycle(amps),ph=[R(),R(),R()],det=[1,1.0029,.9968];
  for(let i=0;i<d.length;i++){let s=0;for(let j=0;j<3;j++){ph[j]+=f*det[j]/sr;s+=read(t,ph[j]);}const x=i/sr;d[i]=s*Math.sin(Math.min(1,x/1.7)*Math.PI/2)**2*Math.cos(Math.max(0,(x-3.4)/2.6)*Math.PI/2)**2;}return done(d,sr,.6,.02,.05);},
 // the three voices of the groove: a round low synth, a short bright chord, a singing lead
 sub(f){const sr=22050,L=1.1,d=make(L,sr),A=[1,.62,.4,.24,.15,.09,.05],hi=cycle(A),lo=cycle([1,.3,.06]);let p=0;for(let i=0;i<d.length;i++){const t=i/sr,m=Math.exp(-t/.09);p+=f/sr;d[i]=Math.tanh((read(hi,p)*m+read(lo,p)*(1-m))*1.3)*Math.min(1,(L-t)/.25)*Math.exp(-t*.5);}return done(d,sr,.85,.004,.05);},
 stab(f){const sr=32000,L=.62,d=make(L,sr),a=[];for(let k=1;k*f<5200&&k<22;k++)a.push(1/k);const hi=cycle(a),lo=cycle(a.map((v,k)=>v/(1+k*k*.35))),D=[1,1.006,.9945],ph=[R(),R(),R()];for(let i=0;i<d.length;i++){const t=i/sr,m=.65*Math.exp(-t/.055);let s=0;for(let j=0;j<3;j++){ph[j]+=f*D[j]/sr;s+=read(hi,ph[j])*m+read(lo,ph[j])*(1-m);}d[i]=s*Math.exp(-t/.17);}return done(d,sr,.7,.003,.06);},
 lead(f){const sr=32000,L=1.4,d=make(L,sr),a=[];for(let k=1;k*f<5000&&k<16;k+=1)a.push((k%2?1:.35)/k**1.25);const t1=cycle(a),t2=cycle([1,.18,.12]);let p=0,q=0;for(let i=0;i<d.length;i++){const t=i/sr,v=Math.max(0,Math.min(1,(t-.16)/.25)),b=1+.006*v*Math.sin(TAU*5.6*t)-.03*Math.exp(-t/.018);p+=f*b/sr;q+=f*b*1.004/sr;const m=.35+.65*Math.exp(-t/.16);d[i]=((read(t1,p)+read(t1,q)*.7)*m+read(t2,p)*(1-m)*1.4)*Math.exp(-t/.8)*Math.min(1,(L-t)/.3);}return done(d,sr,.7,.004,.05);}
};

const drum=(f0,f1,t,slap,sf,L)=>()=>{const sr=44100,d=make(L,sr);let p=0;const a=f0*rr(.98,1.02),b=f1*rr(.98,1.02);for(let i=0;i<d.length;i++){const x=i/sr;p+=(b+(a-b)*Math.exp(-x/.035))/sr;d[i]=(Math.sin(TAU*p)+.24*Math.sin(TAU*p*2.13)*Math.exp(-x/.05)+.12*Math.sin(TAU*p*3.3)*Math.exp(-x/.03))*Math.exp(-6.91*x/t);}
 breath(d,sr,()=>sf*rr(.9,1.1),1.2,fall(6),0,.045,slap);return done(d,sr,.9,.0015,.03);};
export const struck={
 low:drum(172,92,.55,.5,900,.6), mid:drum(290,205,.28,.6,1500,.34), boom:drum(140,70,1.3,.5,500,1.5), knock:drum(420,310,.1,.5,1800,.16),
 // the drum machine of the groove
 kick(){const sr=44100,d=make(.34,sr);let p=0;for(let i=0;i<d.length;i++){const t=i/sr;p+=(56+130*Math.exp(-t/.022)+60*Math.exp(-t/.07))/sr;d[i]=Math.tanh(1.7*Math.sin(TAU*p)*Math.exp(-t/.115));}breath(d,sr,()=>2600,1,fall(8),0,.009,.5);return done(d,sr,.92,.0008,.06);},
 clap(){const sr=44100,d=make(.26,sr);for(const[t,g]of[[0,.7],[.009,.6],[.019,1]])breath(d,sr,()=>1450,1.5,fall(5),t,.03,g*1.3);breath(d,sr,()=>1700,1.1,fall(5.5),.02,.22,.75);ring(d,sr,205,.35,.09);return done(d,sr,.8,.0008,.05);},
 hat(){const sr=44100,d=make(.07,sr);let a=0,b=0;for(let i=0;i<d.length;i++){const x=N(),h=x-a;a=x;b+=.55*(h-b);d[i]=b*Math.exp(-i/sr/.016);}return done(d,sr,.5,.0006,.02);},
 ohat(){const sr=44100,d=make(.3,sr);let a=0,b=0;for(let i=0;i<d.length;i++){const x=N(),h=x-a;a=x;b+=.55*(h-b);d[i]=b*Math.exp(-i/sr/.085);}return done(d,sr,.5,.0008,.05);},
 snap(){const sr=44100,d=make(.09,sr);breath(d,sr,()=>2300,3,fall(6),0,.05,2);ring(d,sr,1320,.3,.03);return done(d,sr,.7,.0006,.02);},
 tak(){const sr=44100,d=make(.13,sr),f=rr(500,560);ring(d,sr,f,.5,.08);ring(d,sr,f*1.72,.35,.05);breath(d,sr,()=>2100,.9,fall(7),0,.07,2.2);return done(d,sr,.8,.0008,.02);},
 wood(){const sr=44100,d=make(.18,sr),f=rr(770,810);ring(d,sr,f,1,.13);ring(d,sr,f*2.62,.35,.06);ring(d,sr,f*4.9,.1,.03);breath(d,sr,()=>2500,1,fall(8),0,.012,.4);return done(d,sr,.8,.0008,.03);},
 log(){const sr=44100,d=make(.3,sr),f=rr(330,350);ring(d,sr,f,1,.22);ring(d,sr,f*2.41,.3,.09);breath(d,sr,()=>1400,1,fall(8),0,.018,.5);return done(d,sr,.8,.0012,.04);},
 shaker(){const sr=44100,d=make(.1,sr);breath(d,sr,()=>rr(6200,6900),1.4,p=>p<.22?(p/.22)**2:Math.exp(-(p-.22)*7)*(1-p),0,.1,1);return done(d,sr,.6,.002,.02);},
 rattle(){const sr=44100,d=make(.34,sr);for(let i=0;i<16;i++){const t=.24*(i/16)**1.2+R()*.012;breath(d,sr,()=>rr(3800,6400),4,fall(6),t,rr(.02,.05),rr(.3,1)*(1-t*2.4));ring(d,sr,rr(2100,3300),.05,.03,t);}return done(d,sr,.6,.002,.03);}
};
export const nature={
 // passing air: from a to b Hz, loudest at `top`
 whoosh:(L,a,b,top=.4,q=1.3)=>{const sr=44100,d=make(L,sr);breath(d,sr,p=>a*(b/a)**p,q,hump(top),0,L,1);breath(d,sr,p=>.45*a*(b/a)**p,1,hump(top*1.15),0,L,.7);return done(d,sr,.7,.004,.03);},
 wind(){const sr=22050,L=3.6,d=make(L,sr),a=R()*6,b=R()*6;breath(d,sr,p=>480+180*Math.sin(p*5+a)+80*Math.sin(p*11+b),1.8,hump(.42),0,L,1);breath(d,sr,p=>1500+500*Math.sin(p*7+b),2.2,p=>hump(.5)(p)*(.5+.5*Math.sin(p*17+a)),0,L,.22);return done(d,sr,.6,.05,.2);},
 leaf(L=.5,n=26){const sr=44100,d=make(L,sr);for(let i=0;i<n;i++){const t=(L-.08)*R()**1.5;breath(d,sr,()=>rr(2300,6800),rr(1.2,3.5),fall(rr(4,8)),t,rr(.012,.06),rr(.15,1)*(1-t/L));}breath(d,sr,()=>1500,.8,fall(4),0,L,.12);return done(d,sr,.6,.002,.05);},
 drop(f=rr(620,900)){const sr=44100,L=.28,d=make(L,sr);let p=0;for(let i=0;i<d.length;i++){const t=i/sr;p+=f*(1+1.5*Math.min(1,t/.07)**2)/sr;d[i]=Math.sin(TAU*p)*Math.exp(-t/.034)*(1-Math.exp(-t/.0016));}
  const q=.075,f2=f*rr(1.5,1.9);p=0;for(let i=0;i+q*sr<d.length;i++){const t=i/sr;p+=f2*(1+.7*Math.min(1,t/.04))/sr;d[Math.round(q*sr)+i]+=.3*Math.sin(TAU*p)*Math.exp(-t/.022)*(1-Math.exp(-t/.0016));}return done(d,sr,.75,.001,.03);},
 // a quick sticky flick: lips, a rising slide, a small wet end
 flick(){const sr=44100,L=.2,d=make(L,sr),a=rr(260,320),b=rr(1150,1450);let p=0;for(let i=0;i<d.length;i++){const t=i/sr,x=Math.min(1,t/.085);p+=a*(b/a)**(x*x*(3-2*x))/sr;d[i]=.5*(Math.sin(TAU*p)+.25*Math.sin(2*TAU*p))*Math.min(1,t/.008)*Math.exp(-Math.max(0,t-.05)/.022);}
  breath(d,sr,p=>700*(5.5)**Math.min(1,p*2),1.6,hump(.3),0,.16,.8);breath(d,sr,()=>1900,1,fall(6),.085,.03,.9);return done(d,sr,.75,.002,.03);},
 smack(){const sr=44100,L=.14,d=make(L,sr),f=rr(330,400);let p=0;for(let i=0;i<d.length;i++){const t=i/sr;p+=f*(1+2.2*Math.min(1,t/.035))/sr;d[i]=Math.sin(TAU*p)*Math.exp(-t/.02)*(1-Math.exp(-t/.0012));}breath(d,sr,()=>2600,1,fall(7),0,.025,.6);return done(d,sr,.75,.001,.03);},
 // small birds, never the same twice
 bird(){const sr=32000,n=2+(R()*4|0),L=.16*n+.2,d=make(L,sr),base=rr(2300,3300);for(let k=0;k<n;k++){const s=Math.round((k*.15+R()*.02)*sr),l=Math.round(rr(.05,.1)*sr),a=base*rr(.9,1.12),b=a*rr(.82,1.3),trill=R()<.3?rr(28,40):0;let p=0;
   for(let i=0;i<l&&s+i<d.length;i++){const x=i/l;p+=(a+(b-a)*Math.sin(x*Math.PI*.6)+(trill?160*Math.sin(TAU*trill*i/sr):0))/sr;d[s+i]+=(Math.sin(TAU*p)+.08*Math.sin(TAU*2*p))*Math.sin(Math.PI*x)**1.4*rr(.98,1);}}return done(d,sr,.5,.004,.05);},
 cricket(){const sr=32000,L=.62,d=make(L,sr),f=rr(3900,4300);let p=0;for(let i=0;i<d.length;i++){const t=i/sr;p+=f/sr;const c=t%.2,on=c<.115?Math.sin(Math.PI*c/.115)**.7*Math.abs(Math.sin(Math.PI*c*35))**1.3:0;d[i]=Math.sin(TAU*p)*on*Math.sin(Math.PI*t/L);}return done(d,sr,.5,.004,.05);}
};
// A room of leaves and trunks: early taps, then a tail that gets darker
export function room(sr,sec=1.7){const n=Math.round(sr*sec),out=[];for(let c=0;c<2;c++){const d=new Float32Array(n);for(const t of [.011,.019,.027,.038,.053,.071]){const i=Math.round((t+R()*.004+c*.0016)*sr);d[i]+=(R()<.5?-1:1)*.55*(1-t*9);}
  let lp=0;const s=Math.round(.014*sr);for(let i=s;i<n;i++){const t=(i-s)/(n-s);lp+=(.52*(1-t)**1.6+.05)*(N()-lp);d[i]+=lp*Math.min(1,(i-s)/(sr*.02))*Math.exp(-6.2*t);}
  let e=0,m=0;for(const v of d)m+=v;m/=n;for(let i=0;i<n;i++){d[i]-=m*Math.exp(-6.2*i/n);e+=d[i]*d[i];}const k=1/Math.sqrt(e);for(let i=0;i<n;i++)d[i]*=k*(i>n-800?(n-i)/800:1);out.push(d);}return out;}
// every sound by name: 'pluck:69:1' is a tuned note, 'leaf:2' the third version of an effect
const FX={swish:()=>nature.whoosh(.62,520,1500,.45,1.4),whoop:()=>nature.whoosh(.36,900,3600,.3,1.5),hup:()=>nature.whoosh(.2,700,1500,.35,1.2),swell:()=>nature.whoosh(2.1,240,2600,.78,.9),hush:()=>nature.whoosh(.9,2600,900,.25,.8),
 leaf:()=>nature.leaf(),rustle:()=>nature.leaf(.28,14),crush:()=>nature.leaf(.2,18),wind:nature.wind,drop:()=>nature.drop(),flick:nature.flick,smack:nature.smack,bird:nature.bird,cricket:nature.cricket,...struck};
export function forge(k){const [n,z]=k.split(':');return tuned[n]?tuned[n](hz(+z)):FX[n]();}
