// Zero and half a cycle are the two heel strikes in the walking clip.
export function advanceGait(previous,speed,dt){
  if(speed<.35)return previous;
  const cadence=1.48+.21*Math.min(8,speed);
  return (previous+.5*cadence*dt)%1;
}

export function walkingSpeed(s){
  if(s.vehicleStep && s.driving && s.y>-.25)return s.vehicleStep.walkSpeed;
  return s.grounded && !s.vehicle && !s.swimming && !s.camp && !s.sleeping?Math.hypot(s.vx,s.vz):0;
}
