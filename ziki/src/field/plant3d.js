// How many flowers a find has: the number that was counted, up to twelve; where nothing was counted, more for a harder level.
export const blooms=e=>e.count==null?1+2*(e.level||1):Math.min(12,e.count);
// A find as world.plant() draws it: all eleven shapes, and a count of 0 is one closed bud.
export const plantOf=e=>({colour:e.colour,shape:e.shape||'round',count:blooms(e)});
