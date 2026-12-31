// One stream of input for touch, mouse and keys. The UI gets first refusal; what it does not take reaches the screen.
export function createInput(el,ui){
 const held=new Set(), pointers=new Map(), listeners=new Set();
 const emit=(type,e)=>{for(const f of listeners)f(type,e);};
 const xy=e=>({id:e.pointerId??0,x:e.clientX,y:e.clientY});
 el.addEventListener('pointerdown',e=>{e.preventDefault?.();try{el.setPointerCapture?.(e.pointerId);}catch{}const p=xy(e);if(ui.down(p))return;pointers.set(p.id,p);emit('down',p);});
 el.addEventListener('pointermove',e=>{const p=xy(e);ui.move(p);if(pointers.has(p.id)){pointers.set(p.id,p);emit('move',p);}});
 const up=e=>{const p=xy(e);if(ui.up(p))return;if(pointers.delete(p.id))emit('up',p);};
 el.addEventListener('pointerup',up); el.addEventListener('contextmenu',e=>e.preventDefault()); // a long press is a hold here
 // taken away by the browser: listeners get an 'up' that says so (cancel), and nobody has pressed anything
 el.addEventListener('pointercancel',e=>{const p=xy(e);if(ui.cancel(p))return;if(pointers.delete(p.id))emit('up',{...p,cancel:true});});
 const letGo=()=>{ui.letGo();for(const c of held)emit('keyup',{code:c});held.clear();for(const p of pointers.values())emit('up',{...p,cancel:true});pointers.clear();};
 // a hidden page gets no 'up' any more
 document.addEventListener('visibilitychange',()=>{if(document.hidden){letGo();ui.drop();}});
 // what belongs to the browser (Ctrl+R, Alt+Left and the like) is left alone
 const theirs=e=>e.ctrlKey||e.altKey||e.metaKey, ours=c=>/^(Space|Arrow)/.test(c);
 addEventListener('keydown',e=>{if(theirs(e))return;
  if(e.repeat){if(e.code==='Tab'?ui.key(e):ours(e.code)||(e.code==='Enter'&&ui.keyboard))e.preventDefault();return;}
  if(ui.key(e)){e.preventDefault();return;}if(e.code==='Tab')return;held.add(e.code);if(ours(e.code))e.preventDefault();emit('key',{code:e.code});});
 addEventListener('keyup',e=>{if(ui.keyup(e)){e.preventDefault();return;}if(held.delete(e.code))emit('keyup',{code:e.code});});
 addEventListener('blur',letGo);
 return {held,pointers,on(f){listeners.add(f);return()=>listeners.delete(f);}};
}
