// Track geometry in curvilinear coordinates: s (metres along), lat (metres right of centre), h (metres above road).
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const DS=2; // metres between frames
const clamp=(x,a,b)=>x<a?a:x>b?b:x;

export class Track{
  constructor(spec,{mirror=false}={}){
    this.spec=spec; this.mirror=mirror; const mx=mirror?-1:1; this.mx=mx;
    // 1. expand control points (and loop macros)
    const cps=[];
    for(let i=0;i<spec.pts.length;i++){ const o=spec.pts[i], p=V(o.p[0],o.p[1],o.p[2]);
      if(o.loop){ const nx=spec.pts[i+1], d=V(nx.p[0]-p.x,0,nx.p[2]-p.z).normalize(), side=V().crossVectors(d,V(0,1,0));
        const {r,shift}=o.loop,n=16; // following points must already include the shift in their coordinates
        for(let k=0;k<=n;k++){ const a=k/n*Math.PI*2, e=k/n; const sh=shift*(e*e*(3-2*e));
          cps.push({p:p.clone().addScaledVector(d,Math.sin(a)*r).addScaledVector(V(0,1,0),r*(1-Math.cos(a))).addScaledVector(side,sh),
            up:V().addScaledVector(d,-Math.sin(a)).addScaledVector(V(0,1,0),Math.cos(a)),id:k?undefined:o.id,hw:o.hw,loop:1}); }
      } else cps.push({p,id:o.id,hw:o.hw,roll:o.roll}); }
    // loop side shift: move every later point is avoided by designers; we close the difference smoothly
    const lp=spec.pts.find(o=>o.loop); if(lp){ let after=false; const n=cps.length; const li=cps.map(c=>c.loop).lastIndexOf(1);
      const sh=cps[li].p.clone().sub(cps[li-16].p); for(let i=li+1,k=0;i<n;i++,k++) if(k<2) cps[i].p.add(sh); }
    if(mx<0) for(const c of cps){ c.p.x*=-1; if(c.up)c.up.x*=-1; }
    let hw=10,roll=0; for(const c of cps){ if(c.hw)hw=c.hw; c.hw=hw; if(c.roll!==undefined)roll=c.roll; c.roll=roll*mx; }
    // 2. sample a centripetal Catmull-Rom, then resample evenly
    const curve=new THREE.CatmullRomCurve3(cps.map(c=>c.p),true,'centripetal'), M=cps.length*60, raw=[],cum=[0];
    for(let i=0;i<=M;i++){ raw.push(curve.getPoint(i/M)); if(i)cum.push(cum[i-1]+raw[i].distanceTo(raw[i-1])); }
    const L=cum[M], N=this.N=Math.round(L/DS); this.length=L; this.ds=L/N;
    this.pos=[];this.tan=[];this.right=[];this.up=[];this.hw=new Float32Array(N);this.kap=new Float32Array(N);this.kapN=new Float32Array(N);this.grav=new Uint8Array(N);
    const us=[]; for(let i=0,j=0;i<N;i++){ const t=i*this.ds; while(cum[j+1]<t)j++; const f=(t-cum[j])/(cum[j+1]-cum[j]||1); this.pos.push(raw[j].clone().lerp(raw[j+1],f)); us.push((j+f)/60); }
    this.ids={}; cps.forEach((c,i)=>{ if(c.id)this.ids[c.id]=cum[i*60]; });
    const ups=[],sm=(a,r)=>{ const o=new Array(N); for(let i=0;i<N;i++){ let t=0; for(let k=-r;k<=r;k++)t+=a[(i+k+N)%N]; o[i]=t/(2*r+1);} return o; };
    for(let i=0;i<N;i++) this.tan.push(V().subVectors(this.pos[(i+1)%N],this.pos[(i-1+N)%N]).normalize());
    const flat=this.tan.map((t,i)=>{ const h=Math.atan2(t.x,t.z),q=this.tan[(i+1)%N]; let d=Math.atan2(q.x,q.z)-h; d=Math.atan2(Math.sin(d),Math.cos(d)); return d/this.ds; });
    const bank=sm(sm(flat,8),6);
    for(let i=0;i<N;i++){ const u=us[i],a=Math.floor(u)%cps.length,b=(a+1)%cps.length,f=u-Math.floor(u),A=cps[a],B=cps[b],T=this.tan[i];
      this.hw[i]=A.hw+(B.hw-A.hw)*f;
      let up; if(A.up||B.up){ up=(A.up||V(0,1,0)).clone().lerp(B.up||V(0,1,0),f); this.grav[i]=1; }
      else { let rl=A.roll+(B.roll-A.roll)*(f*f*(3-2*f)); if(b===0)rl=A.roll; const auto=spec.arena?0:clamp(bank[i]*11,-.3,.3);
        const g=rl*Math.PI/180; if(Math.abs(rl)>1&&Math.abs(rl)<359)this.grav[i]=1;
        const r0=V().crossVectors(T,V(0,1,0)).normalize(),u0=V().crossVectors(r0,T); up=u0.clone().multiplyScalar(Math.cos(g+auto*-1*-1)).addScaledVector(r0,-Math.sin(auto)*0+Math.sin(g)-0); 
        // banking leans the road into the corner: raise the outside edge
        up=u0.clone().multiplyScalar(Math.cos(g-auto)).addScaledVector(r0,Math.sin(g-auto)); }
      ups.push(up); }
    for(let i=0;i<N;i++){ const T=this.tan[i],u=ups[i].clone(); if(!this.grav[i]) for(let k=-3;k<=3;k++)u.add(ups[(i+k+N)%N]); u.addScaledVector(T,-u.dot(T)).normalize(); this.up.push(u); this.right.push(V().crossVectors(T,u).normalize()); }
    const kr=[],kn=[]; for(let i=0;i<N;i++){ const d=V().subVectors(this.tan[(i+1)%N],this.tan[(i-1+N)%N]).multiplyScalar(1/(2*this.ds)); kr.push(d.dot(this.right[i])); kn.push(d.dot(this.up[i])); }
    this.kap.set(sm(kr,2)); this.kapN.set(sm(kn,3));
    // 3. features, resolved to metres
    const at=([id,off=0])=>this.wrap(this.ids[id]+off), m=mx;
    this.at=at;
    this.gaps=spec.gaps.map(([id,off,len])=>({s:at([id,off]),len}));
    this.ramps=spec.ramps.map(r=>({s:at(r.at),lat:r.lat*m,w:r.w,len:r.len,h:r.h,glide:!!r.glide}));
    this.pads=spec.pads.map(([id,off,lat])=>({s:at([id,off]),lat:lat*m,len:9,w:5}));
    this.shoulder=spec.arena?0:2.5;
    this.items=[]; for(const [id,off] of spec.items){ const s=at([id,off]),w=this.hwAt(s),n=spec.arena?6:5; for(let k=0;k<n;k++)this.items.push({s,lat:(k/(n-1)-.5)*2*(w-3)}); }
    this.coins=[]; for(const [id,off,lat,n] of spec.coins) for(let k=0;k<n;k++) this.coins.push({s:this.wrap(at([id,off])+k*5),lat:lat*m});
    this.rails=spec.rails.map(r=>({s:at(r.at),len:r.len,lat:r.lat*m,h:1.1}));
    this.open=spec.open.map(([a,b,side])=>{const s=at(a);return{s,len:this.delta(at(b),s,1),side:side*m};});
    this.islands=spec.islands.map(o=>({s:at(o.at),len:o.len,lat:o.lat*m,w:o.w}));
    this.collapse=spec.collapse.map(([a,len,side,amt])=>({s:at(a),len,side:side*m,amt}));
    this.hazards=spec.hazards.map((h,i)=>({type:h.type,s:at(h.at),lat:(h.lat||0)*m,r:h.r,period:h.period,phase:i*1.7,i}));
    this.collapsed=0; // 0 intact, 1 fallen
    this._f={pos:V(),tan:V(),right:V(),up:V(),hw:10,kap:0,kapN:0,grav:0};
  }
  wrap(s){ const L=this.length; s%=L; return s<0?s+L:s; }
  // signed shortest distance a-b, or forward-only distance when fwd
  delta(a,b,fwd){ const L=this.length; let d=(a-b)%L; if(d<0)d+=L; return fwd?d:(d>L/2?d-L:d); }
  hwAt(s){ return this.hw[Math.floor(this.wrap(s)/this.ds)%this.N]; }
  frame(s,out=this._f){ const x=this.wrap(s)/this.ds,i=Math.floor(x)%this.N,j=(i+1)%this.N,f=x-Math.floor(x);
    out.pos.copy(this.pos[i]).lerp(this.pos[j],f); out.tan.copy(this.tan[i]).lerp(this.tan[j],f).normalize(); out.up.copy(this.up[i]).lerp(this.up[j],f).normalize();
    out.right.crossVectors(out.tan,out.up).normalize(); out.hw=this.hw[i]+(this.hw[j]-this.hw[i])*f; out.kap=this.kap[i]+(this.kap[j]-this.kap[i])*f; out.kapN=this.kapN[i]+(this.kapN[j]-this.kapN[i])*f; out.grav=this.grav[i]; return out; }
  // curvilinear to world
  world(s,lat,h,out=V()){ const f=this.frame(s); return out.copy(f.pos).addScaledVector(f.right,lat).addScaledVector(f.up,h); }
  inSpan(s,o,pad=0){ return this.delta(s,o.s-pad,1)<o.len+pad*2; }
  gapAt(s){ for(const g of this.gaps) if(this.inSpan(s,g))return g; return null; }
  // is the edge on this side (-1/1) without a barrier?
  openAt(s,side){ for(const o of this.open) if((o.side===0||o.side===side)&&this.inSpan(s,o))return true; return !!this.gapAt(s)||(this.collapsed&&this.collapse.some(c=>c.side===side&&this.inSpan(s,c)&&true)); }
  // road surface height above the centre plane, or -Infinity where there is no road
  ground(s,lat){ const hw=this.hwAt(s),al=Math.abs(lat),side=lat<0?-1:1;
    if(this.gapAt(s))return -Infinity;
    if(al>hw+(this.openAt(s,side)?0.6:this.shoulder+3))return -Infinity;
    if(this.collapsed)for(const c of this.collapse) if(c.side===side&&al>hw-c.amt&&this.inSpan(s,c))return -Infinity;
    for(const r of this.ramps){ const d=this.delta(s,r.s,1); if(d<r.len&&Math.abs(lat-r.lat)<r.w/2)return r.h*(d/r.len)**1.5; }
    return 0; }
  // coarse nearest-road lookup for scenery placement: {dist, y (road height), i (frame)}. dist is horizontal from the centreline.
  nearestXZ(x,z){ let b=1e9,bi=0; for(let i=0;i<this.N;i+=3){ const p=this.pos[i],d=(p.x-x)**2+(p.z-z)**2; if(d<b){b=d;bi=i;} } return {dist:Math.sqrt(b),y:this.pos[bi].y,i:bi}; }
  // lowest road height within radius (for carving terrain under crossovers); Infinity if none
  lowestWithin(x,z,r){ let y=Infinity; const r2=r*r; for(let i=0;i<this.N;i+=3){ const p=this.pos[i]; if((p.x-x)**2+(p.z-z)**2<r2&&p.y<y)y=p.y; } return y; }
}
