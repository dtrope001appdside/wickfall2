// Keyboard, gamepad and touch merged into one control state per player.
const M1={KeyW:'acc',KeyS:'brk',KeyA:'left',KeyD:'right',Space:'drift',ShiftLeft:'drift',KeyE:'item',KeyF:'over',KeyQ:'look'};
const M2={ArrowUp:'acc',ArrowDown:'brk',ArrowLeft:'left',ArrowRight:'right',ShiftRight:'drift',Enter:'item',Slash:'over',Period:'look'};
const NAV={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Enter:'ok',Space:'ok',Escape:'back',Backspace:'back'};
export class Input{
  constructor({onNav,onPause,isMenu}){ this.k={}; this.cb={onNav,onPause,isMenu}; this.padPrev=[]; this.steer=[0,0];
    addEventListener('keydown',e=>{ const t=e.target; if(t&&/INPUT|SELECT|TEXTAREA/.test(t.tagName)&&t.type!=='range'&&t.type!=='checkbox')return;
      if(isMenu()){ const n=NAV[e.code]; if(n){e.preventDefault(); onNav(n,0,e.repeat);} return; }
      if(e.code==='Escape'||e.code==='KeyP'){ if(!e.repeat)onPause(); return; } if(M1[e.code]||M2[e.code])e.preventDefault(); this.k[e.code]=true; });
    addEventListener('keyup',e=>{this.k[e.code]=false;}); addEventListener('blur',()=>{this.k={};}); }
  clear(){this.k={};}
  pads(){ try{ return [...(navigator.getGamepads?.()||[])].filter(p=>p&&p.connected); }catch{ return []; } }
  // call once per frame: turns pad presses into menu navigation
  poll(){ const ps=this.pads(); ps.slice(0,2).forEach((p,i)=>{ const b=j=>!!p.buttons[j]?.pressed, now={up:b(12)||p.axes[1]<-.6,down:b(13)||p.axes[1]>.6,left:b(14)||p.axes[0]<-.6,right:b(15)||p.axes[0]>.6,ok:b(0),back:b(1),start:b(9)}, old=this.padPrev[i]||{};
      if(this.cb.isMenu()){ for(const n in now)if(now[n]&&!old[n]){ if(n==='start')this.cb.onNav('ok',i); else this.cb.onNav(n,i); } } else if(now.start&&!old.start)this.cb.onPause(); this.padPrev[i]=now; }); }
  read(player,players,touch,settings,out){ const on={}; const maps=players===1?[M1,M2]:[player?M2:M1]; for(const m of maps)for(const c in m)if(this.k[c])on[m[c]]=1;
    let steer=(on.right?1:0)-(on.left?1:0), acc=!!on.acc,brk=!!on.brk,drift=!!on.drift,item=!!on.item,over=!!on.over,look=!!on.look,back=false;
    const ps=this.pads(),p=ps[player]; if(p){ const b=j=>!!p.buttons[j]?.pressed,ax=p.axes[0]||0; const dz=Math.abs(ax)<.14?0:(ax-Math.sign(ax)*.14)/.86; if(dz)steer=Math.sign(dz)*Math.abs(dz)**1.3; if(b(14))steer=-1;if(b(15))steer=1; acc||=b(0);brk||=b(1);drift||=b(5)||b(7);item||=b(4)||b(2);over||=b(3);look||=b(11);back=(p.axes[1]||0)>.6; }
    if(touch&&player===0){ if(Math.abs(touch.steer)>.03)steer=touch.steer; acc||=touch.accel;brk||=touch.brake;drift||=touch.drift;item||=touch.item||touch.itemBack;back||=touch.itemBack;over||=touch.overdrive;look||=touch.look; }
    if(settings.autoAccel&&!brk)acc=true;
    out.steer=Math.max(-1,Math.min(1,steer)); out.thr=acc?1:0; out.brk=brk&&!(item&&acc)?1:0; out.drift=drift; out.item=item; out.over=over; out.look=look; out.back=back||brk||look; return out; }
}
