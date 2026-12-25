export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));

export function smooth(x,min=0,max=1){
  const u=clamp((x-min)/(max-min),0,1);
  return u*u*(3-2*u);
}

export const angleDelta=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
export const turn=(from,to,t)=>from+angleDelta(from,to)*t;

export function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
