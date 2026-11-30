export const pond = {x:18,z:13};

// Length of the bank along a bearing in the pond's stretched north/south frame.
function bank(angle) {
  return 7.7 + 2.05*Math.sin(angle+.24) + 1.45*Math.sin(2*angle-.82)
    + 1.22*Math.cos(3*angle+.42) + .59*Math.sin(5*angle-.4);
}
export function shoreDistance(x,z) {
  const east=x-pond.x, north=(z-pond.z)*1.3;
  return Math.hypot(east,north)-bank(Math.atan2(east,north));
}
export function pondPoint(angle,fraction) {
  const r=bank(angle)*fraction;
  return {x:pond.x+Math.sin(angle)*r,z:pond.z+Math.cos(angle)*r/1.3};
}
