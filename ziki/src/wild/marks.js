// Six leaf outlines, the same six the leaf walls are made of, so that colour is never the only clue.
export const SHAPE={green:'round',yellow:'fan',coral:'long',blue:'drop',pink:'heart',violet:'star'};
export function leafPath(g,shape,s){g.beginPath();
 if(shape==='round'){g.ellipse(0,0,s*.92,s*.96,0,0,7);}
 else if(shape==='fan'){g.moveTo(0,s*.95);g.quadraticCurveTo(-s*.75,s*.35,-s*1.02,-s*.3);g.quadraticCurveTo(-s*.6,-s*.98,-s*.12,-s*.78);g.lineTo(0,-s*.45);g.lineTo(s*.12,-s*.78);g.quadraticCurveTo(s*.6,-s*.98,s*1.02,-s*.3);g.quadraticCurveTo(s*.75,s*.35,0,s*.95);}
 else if(shape==='long'){g.moveTo(0,-s*1.12);g.bezierCurveTo(s*.72,-s*.5,s*.66,s*.5,0,s*1.08);g.bezierCurveTo(-s*.66,s*.5,-s*.72,-s*.5,0,-s*1.12);}
 else if(shape==='drop'){g.moveTo(0,-s*1.1);g.bezierCurveTo(s*.4,-s*.4,s*.86,-s*.02,s*.86,s*.38);g.bezierCurveTo(s*.86,s*1.16,-s*.86,s*1.16,-s*.86,s*.38);g.bezierCurveTo(-s*.86,-s*.02,-s*.4,-s*.4,0,-s*1.1);}
 else if(shape==='heart'){g.moveTo(0,s*.98);g.bezierCurveTo(-s*1.5,-s*.1,-s*.85,-s*1.12,0,-s*.45);g.bezierCurveTo(s*.85,-s*1.12,s*1.5,-s*.1,0,s*.98);}
 else{for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?s*.52:s*1.08;g[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}}
 g.closePath();}
