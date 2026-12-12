// Times are relative to the shared start of the animation. A late joiner can
// reconstruct any bite without simulating frames they missed.
export const biteTimes=[1.26,2.28,3.31], eatingDuration=4.52;
const ease=(v,start,end)=>{
  const x=Math.max(0,Math.min(1,(v-start)/(end-start)));
  return x*x*(3-2*x);
};
export function eating(camp,time){
  const u=camp.bite==null?-1:Math.max(0,time-camp.bite);
  const cookedFor=Math.max(0,(camp.bite??time)-camp.start);
  let taken=0,regrip=0,chew=0,push=0,open=0,swallow=0;
  for(const when of biteTimes){
    const t=u-when;
    if(t>=0)taken++;
    // Slide the remaining sweet up the fingers while withdrawing the hand.
    if(when!==biteTimes.at(-1))regrip+=ease(t,.087,.397);
    push+=ease(t,-.312,-.051)*(1-ease(t,.071,.364));
    open+=ease(t,-.213,-.045)*(1-ease(t,.01,.116));
    const chewing=ease(t,.044,.167)*(1-ease(t,.54,.742));
    chew+=chewing*(.5+.5*Math.sin((t-.142)*23.31));
    swallow+=Math.sin(Math.PI*ease(t,.57,.87));
  }
  const lift=ease(u,0,.59);
  const pinch=ease(u,.204,.595);
  const hand=ease(u,.68,1.04);
  const away=ease(u,.696,1.27);
  const rest=ease(u,3.52,4.37);
  const savor=ease(u,.71,1.2)*(1-ease(u,3.54,4.46));
  const cam=ease(u,0,1.026)*(1-ease(u,3.59,eatingDuration));
  return {u,lift,pinch,hand,away,rest,savor,cam,cookedFor,open,push,taken,regrip,chew,swallow,
    done:u>=eatingDuration,roast:ease(cookedFor,.24,3.45),burn:ease(cookedFor,7,13)};
}
