export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const ease={out:t=>1-(1-clamp(t))**3,back:t=>{t=clamp(t)-1;return 1+2.7*t*t*t+1.7*t*t;},inOut:smooth};
export function rng(seed){let a=typeof seed==='number'?seed>>>0:[...String(seed)].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const f=()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 f.range=(x,y)=>x+f()*(y-x);f.int=(x,y)=>Math.floor(f.range(x,y+1));f.pick=l=>l[Math.floor(f()*l.length)];return f;}
