// The guardian that hunts Ziki, and the great things that happen beside the way.
import {createPuffs,createChunks} from './beasts/kit.js';
import {createGuardian} from './beasts/guardian.js';
import {createShows} from './beasts/shows.js';
export function createBeasts(ctx,env){const cue=(n,o)=>ctx.dashCue?.(n,o),puffs=createPuffs(env.root,env.quality==='low'?220:420),chunks=createChunks(env.root,env.quality==='low'?20:40,ctx.gfx.camera),fx={puffs,chunks,cue};
 const g=createGuardian(ctx,env,fx),shows=createShows(ctx,env,fx);let hang=0,fake=0,R0=null,V0=null;
 return{guardian:g,shows,get pose(){return g.pose;},
  // for tests: beasts.stage('drake'), beasts.names, beasts.stage('hunt',world)
  stage(n,w){if(n!=='hunt')return shows.stage(n);fake=5;g.event({k:'hunt',side:0,w},R0,V0);return true;},names:shows.names,
  event(e,R,V){g.event(e,R,V);shows.event(e,R,V);},
  update(dt,T,R,V,o){R0=R;V0=V;if(fake>0&&(fake-=dt)<=0)g.event({k:'escape'},R,V);g.update(dt,T,R,V,o);shows.hush=!!R.reach||R.hunt>0||g.A.mode==='wake'||g.A.mode==='ride'&&(g.A.t<1.6||R.ride<4.4);shows.update(dt,T,R,V,o);puffs.tick(o.over?Math.max(dt,Math.min(.05,g.A.rdt||0)):dt);chunks.tick(o.over?Math.max(dt,Math.min(.05,g.A.rdt||0)):dt);g.late(V,R,o.over);},
  // called by view.js when its own camera stands: the opening and the end are seen from the front
  camera(cam,dt,T,R,V,o){if(this.look){this.look(cam);return;}g.camera(cam,dt,T,R,V,o);
   // on the tail of the drake the picture opens upward, so that the whole beast is seen
   if(!o.wait&&!R.over){hang+=((R.grab>0?1:R.tail?.35:0)-hang)*(1-Math.exp(-dt*(R.grab>0?4:3)));if(hang>.004){const y=cam.position.y;cam.position.y=Math.max(y,Math.min(y+1.5*hang,5.7));cam.position.z+=2.4*hang;cam.rotateX((.13+.06*Math.max(0,y+1.5*hang-cam.position.y))*hang);/* below what may hang over the way */}}else hang=0;},
  reset(){fake=hang=0;puffs.clear();chunks.clear();g.reset();shows.reset();},dispose(){g.dispose();shows.dispose();puffs.dispose();chunks.dispose();}};}
