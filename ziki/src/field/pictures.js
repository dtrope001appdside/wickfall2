// draw(g, name, x, y, size, opts): every painted picture in Ziki. x,y is the MIDDLE of the picture.
//  a mission id ('bark','l.leaf',...) or 'door.little' / 'door.wild'  : a scene. opts {w,h} for another format than a square, r = corner radius
//  'i.home','i.back','i.sound',...                                     : an icon. opts {color}
//  's.round' ... 's.zigzag'                                            : one painted blossom, eleven shapes. opts {color}
//  'bud'                                                               : a closed bud. opts {color}
//  'plant'                                                             : an inked specimen for the journal. opts {colour, shape, count, seed}, size = height. It is never narrower than .96 of that
//  opts.d fixes the sharpness while a picture is being scaled by an animation
//  'ziki'                                                              : Ziki alone, painted. opts {color, scarf, sleep, flip, young}
// Pictures are painted once for a given size and then kept, so calling this every frame is cheap.
import {pen} from './art/pen.js';
import {SCENES as FIRST} from './art/scenes.js';
import {WILD} from './art/scenes-more.js';
import {MORE} from '../little/art-scenes.js';
import {ICONS,MIRROR} from './art/icons.js';
import {shape,specimen,bud,SHAPES,SHAPE} from './art/shapes.js';
import {ziki} from './art/things.js';
import {FOUND} from '../core/colours.js';
import {rtl} from '../core/i18n.js';
export {SHAPES,SHAPE};
const SCENES={...FIRST,...WILD};
Object.assign(SCENES,MORE);
export const names=()=>[...Object.keys(SCENES),...Object.keys(ICONS).map(k=>'i.'+k),...SHAPES.map(k=>'s.'+k),'plant','bud','ziki'];
export const has=n=>n in SCENES||n==='plant'||n==='bud'||n==='ziki'||(n.startsWith('i.')&&n.slice(2) in ICONS)||(n.startsWith('s.')&&n.slice(2) in SHAPE);
const hex=c=>FOUND[c]||c;
// paint straight away, top left at 0,0
export function paint(g,name,w,h,o={}){const s=Math.min(w,h);
 if(SCENES[name]){const k=s/100,ex=(w/k-100)/2,ey=(h/k-100)/2,fy=(o.fy||0)*ey;g.save();g.scale(k,k);g.translate(ex,ey+fy);SCENES[name](pen(g,name),{L:-ex-1,T:-ey-fy-1,R:101+ex,B:101+ey-fy});g.restore();return;}
 g.save();g.translate(w/2,h/2);const c=hex(o.color||'#ffffff');
 if(name.startsWith('i.')){const n=name.slice(2);if(rtl()&&MIRROR.has(n))g.scale(-1,1);g.scale(s/26,s/26);ICONS[n]?.(pen(g,1),c);}
 else if(name.startsWith('s.')){g.scale(s/23,s/23);shape(pen(g,name),name.slice(2),c);}
 else if(name==='bud'){g.translate(0,h*.42);g.scale(s/27,s/27);bud(pen(g,name),c,false);}
 else if(name==='plant'){g.translate(0,h*.44);g.scale(h/112,h/112);specimen(pen(g,'p'+(o.seed||0)),{c:hex(o.colour||'green'),shape:o.shape,count:o.count,grow:o.grow??1});}
 else if(name==='ziki'){g.translate(0,h*.42);g.scale(s/74,s/74);ziki(pen(g,5),4,0,1,{c:hex(o.color||'green'),sleep:o.sleep,scarf:o.scarf,flip:o.flip,young:o.young,up:o.up||0});}
 g.restore();}
const store=new Map();let used=0;const MAX=26e6;
export function draw(g,name,x,y,size,o={}){const h=o.h||size,w=name==='plant'?Math.max(o.w||0,h*.96):o.w||size;if(!(w>1&&h>1))return;
 let d=o.d||0;if(!d)try{const m=g.getTransform();d=Math.max(1,Math.min(3,Math.round(Math.hypot(m.a,m.b)*2)/2));}catch{d=2;}
 const W=Math.round(w*d),H=Math.round(h*d),key=`${name}|${W}|${H}|${o.r||0}|${o.color||''}|${o.colour||''}|${o.shape||''}|${o.count??''}|${o.seed||''}|${o.grow??''}|${o.fy||''}|${o.sleep?1:''}${o.flip?1:''}${o.young?1:''}${o.up||''}|${MIRROR.has(name.slice(2))&&rtl()?1:''}`;
 let e=store.get(key);
 if(!e){const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');q.scale(W/w,H/h);if(o.r){const r=Math.min(o.r,w/2,h/2);q.beginPath();q.moveTo(r,0);q.arcTo(w,0,w,h,r);q.arcTo(w,h,0,h,r);q.arcTo(0,h,0,0,r);q.arcTo(0,0,w,0,r);q.closePath();q.clip();}
  paint(q,name,w,h,o);e={c,n:W*H};store.set(key,e);used+=e.n;for(const[k,v]of store){if(used<=MAX||k===key)break;store.delete(k);used-=v.n;v.c.width=v.c.height=1;}}
 else{store.delete(key);store.set(key,e);}
 const a=g.globalAlpha;if(o.alpha!=null)g.globalAlpha=a*o.alpha;g.drawImage(e.c,x-w/2,y-h/2,w,h);g.globalAlpha=a;}
