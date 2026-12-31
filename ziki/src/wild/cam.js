// Where the camera stands. Only numbers, no three.js, so that what a player can see ahead can be measured without drawing.
// Everything is in metres at the plane of the run (z = 0). See lab/fw-ahead.mjs.
import {clamp,damp} from '../core/util.js';
export const fovFor=a=>a<.8?50:42;
export const AHEAD=1.62;     // seconds of the way ahead that must be in the picture
export function createCam(L,S){
 const c={x:S.x+5,y:S.y+2.5,w:16,h:16,d:24,v:6.6,vw:6.6,left:0,right:0,kick:0,roll:0,first:true};
 // o: aspect a, tangent of half the view angle t, turn (Ziki looks back), walk (side by side), still, breathe
 c.update=(dt,x,y,{a,t,turn=false,walk=false,still=null,breathe=0})=>{
  const up=a<.8,mid=a<1.5,sw=S.mode==='swing',bl=sw?L.blossoms[S.bl]:null,tum=S.mode==='tumble'||S.mode==='cling',br=L.branches[S.branch];
  const pace=S.pace?.()??6.6;
  // how fast the way comes: on wet bark the picture opens before the speed is there
  const v=tum?pace:Math.max(pace,S.mode==='run'?(br&&br.slip?11.7:S.vx):S.mode==='air'?Math.min(S.vx,12):pace);
  c.v=damp(c.v,v,v>c.v?4.5:1.5,dt);
  let nx=null,n2=null;for(let i=0;i<L.blossoms.length;i++){const b=L.blossoms[i];if(b.x>x+1.2&&!(sw&&i===S.bl)){if(b.x-x<17){nx=b;n2=L.blossoms[i+1];}break;}}
  const base=(up?15:mid?17:19)*(S.leg?.84:1);
  let back=up?3.35:Math.max(3.6,base*.23);if(S.chasing)back+=up?2.9:3;if(sw)back+=up?.9:1.2;
  const slip=S.mode==='run'&&br&&br.slip,ahead=slip?c.v*1.5:c.v*(S.leg?1.36:AHEAD)+.6;if(slip)back+=up?.9:1;
  let w=Math.max(base+breathe,back+ahead);if(!up)w=Math.max(w,base+clamp(Math.hypot(S.vx,S.vy)-6,0,8)*.3);
  let left=x-back,right=left+w;
  if(turn){w=up?13.6:base;left=x-w*(up?.7:.66);right=left+w;}
  else if(walk){w=up?11.8:mid?15:17.5;left=x-w*(up?.6:.5);right=left+w;}
  else if(S.done){w=up?10.5:mid?15:18;left=x-w*.5;right=left+w;}
  if(still){left=x-still.w*.5;right=x+still.w*.5;}
  if(bl){const b2=bl.x-(up?3.6:4.4)-(bl.big?1.6:0)-(S.chasing?1.6:0);if(b2<left){right-=0;left=b2;}right=Math.max(right,bl.x+(up?10.6:12));}
  if(nx&&!turn&&!walk&&!S.done&&!still){const nr=nx.x+(up?1.5:2.2);if(nr>right&&nr-left<(up?19:27))right=nr;}
  // in a chain the one after next is already in the picture
  if(n2&&!still&&!turn&&!n2.free&&(S.mode==='air'||S.mode==='run'&&nx.x-x<7.5)&&n2.x-nx.x<13.5&&n2.x-x<(n2.big?21:16.4))right=Math.max(right,n2.x+1.1);
  w=right-left;let h=w/a;const minH=up?0:a>1.6?10.6:11.5;
  let hi=y+4.6,lo=y-1.8;if(bl){hi=bl.y+1;lo=Math.min(lo,bl.y-(bl.big?8.4:6.6));}if(nx)hi=Math.max(hi,Math.min(nx.y+1.2,y+9));
  if(L.gems)for(let i=0;i<L.gems.length;i++){const e=L.gems[i];if(!S.gem[i]&&e.x>x-.5&&e.x-x<11)hi=Math.max(hi,Math.min(e.y+1.4,y+10.5));}
  // a shell that hangs high is in the picture before it is reached
  if(L.echoes)for(let i=0;i<L.echoes.length;i++){const e=L.echoes[i];if(!S.echo[i]&&e.x>x-.5&&e.x-x<11)hi=Math.max(hi,Math.min(e.y+1.4,y+10.5));}
  h=Math.max(h,minH);if(!up)h=Math.max(h,(hi-lo)/.9);w=h*a;
  const cx=up?(left+right)/2:left+w/2,cy=still?y+h*still.up:S.card&&up?y-h*.27:turn||walk||S.done?y+(up?4.1:1.9):(hi+lo)/2+(up?h*.095:0);
  const k=c.first?1e3:1;
  // the camera travels at Ziki's pace, so it never trails behind; the rest is only easing
  c.vw=damp(c.vw,tum||S.waitLook||S.done?0:Math.max(0,S.vx),sw?2.6:5,dt);c.x+=c.vw*dt*(c.first?0:1);
  c.x=damp(c.x,cx,5*k,dt);c.y=damp(c.y,cy,(S.mode==='tumble'?5:2.9)*k,dt);c.w=damp(c.w,w,(w>c.w?5:1.1)*k,dt);
  // the ground rules, whatever the easing does
  if(!still&&!turn&&!walk&&!S.done){const hw=c.w/2,mg=tum?3.6:(up?2.05:2.5)+(S.leg?.95:0);if(x<c.x-hw+mg)c.x=x+hw-mg;const need=x+(tum?0:Math.max(pace,S.mode==='swing'?0:S.vx)*(S.leg?1.2:1.52));if(need>c.x+hw)c.x=need-hw;if(x<c.x-hw+mg-.1){c.x=x+c.w/2-mg+.1;c.w=damp(c.w,(need-x)+mg-.1,14,dt);}}
  c.h=c.w/a;if(y<c.y-c.h/2+2)c.y=y+c.h/2-2;
  c.first=false;c.d=c.h/(2*t);c.left=c.x-c.w/2;c.right=c.x+c.w/2;c.top=c.y+c.h/2;c.kick=damp(c.kick,0,8,dt);return c;};
 return c;
}
