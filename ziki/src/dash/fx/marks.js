// Milestones of a run: every 500 metres, and the moment the old best is passed. Picture, words and sound each keep their own watch.
export const MILE=500;
export function createMarks(ctx){let R0=null,mile=0,best=0,beaten=false;
 return{get best(){return best;},get beaten(){return beaten;},check(R){if(R!==R0){R0=R;mile=Math.floor(R.d/MILE);best=ctx.save.data.dash?.best||0;beaten=best<60||R.d>best;}if(R.over)return null;if(!beaten&&R.d>best){beaten=true;mile=Math.floor(R.d/MILE);return'best';}const m=Math.floor(R.d/MILE);if(m>mile){mile=m;return'mile';}return null;}};}
