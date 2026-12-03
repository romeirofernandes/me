import {onboardPoint} from "./fleet.js";
import {course,plotPoint,roomPoint} from "./places.js";
import {ground} from "./island.js";
import {pond,pondPoint} from "./pond.js";
import {radius} from "./planet.js";

export function startBasketStep(s,boarding){
  const b=s.balloon;
  const [x,z]=roomPoint(b,s.x,s.z);
  const outside=boarding ? {x:s.x,z:s.z,y:s.y} :
    plotPoint(b,1.85*Math.sin(s.exitBearing??s.yaw),1.85*Math.cos(s.exitBearing??s.yaw));
  if(!boarding)outside.y=Math.max(-.8,ground(outside.x,outside.z));
  const [east,north]=roomPoint(b,outside.x,outside.z);
  if(boarding)s.exitBearing=Math.hypot(x,z)>.01?Math.atan2(x,z):s.yaw+Math.PI;
  s.basketStep={boarding,outside,east,north,elapsed:0,flightView:boarding?0:1};
  s.facing=boarding?course(s,b).bearing:course(b,outside).bearing;
  s.vx=s.vy=s.vz=0;
  s.burner=s.swimming=s.grounded=false;
  if(!boarding){s.route=null;b.vx=b.vy=b.vz=0}
}

export function advanceBasketStep(s,dt){
  const step=s.basketStep, b=s.balloon;
  step.elapsed+=dt;
  const progress=Math.min(1,step.elapsed/1.08);
  const u=step.boarding?progress:1-progress;
  const blend=u*u*(3-2*u);
  const seat=s.vehicle ? onboardPoint(b,s.seat) : b;
  const [seatX,seatZ]=roomPoint(b,seat.x,seat.z);
  const point=plotPoint(b,step.east*(1-blend)+seatX*blend,step.north*(1-blend)+seatZ*blend);
  const lift=Math.sin(Math.PI*u);
  // Lift the leading foot above the rim before crossing it.
  Object.assign(s,point,{y:(1-blend)*step.outside.y+blend*(b.y+.3)+1.35*lift});
  step.flightView=blend;
  if(progress<1)return;
  s.riding=step.boarding;
  s.grounded=!s.riding&&s.y>=0;
  if(s.riding)b.temp=Math.max(354,b.temp);
  else if(s.landingHouse)s.yaw=course(s,s.landingHouse).bearing;
  s.basketStep=null;
}

export const tossRelease=.34, tossFlight=.72;
export function startToss(s,t){
  if(s.toss||s.food.filter(f=>!f.owner).length>=12)return;
  const angle=Math.atan2(s.x-pond.x,(s.z-pond.z)*1.3), r=.22+Math.random()*.39;
  const target=pondPoint(angle,r);
  s.facing=course(s,target).bearing;
  s.toss={started:t,target,released:false};
  s.vx=s.vz=0;
  return s.toss;
}
export function advanceToss(s,t,food=s.food,owner){
  const toss=s.toss, age=t-toss.started;
  if(!toss.released&&age>=tossRelease){
    const yaw=s.facing,scale=1+s.y/radius;
    const from=plotPoint(s,(-.31*Math.cos(yaw)+.45*Math.sin(yaw))/scale,
      (.45*Math.cos(yaw)+.31*Math.sin(yaw))/scale);
    food.push({owner,...toss.target,fromX:from.x,fromZ:from.z,fromY:s.y+1.45,born:toss.started+tossRelease});
    toss.released=true;
  }
  if(age>=.76)s.toss=null;
}

export function foodPosition(food,t){
  const u=Math.min(1,Math.max(0,(t-food.born)/tossFlight));
  return {x:food.fromX+(food.x-food.fromX)*u,z:food.fromZ+(food.z-food.fromZ)*u,
    y:(1-u)*food.fromY+.052*u+4.4*u*(1-u)};
}
