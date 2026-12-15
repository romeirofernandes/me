import {groundJets} from "./jet-transfer.js";
import {cycleExit,occupied} from "./cycling.js";
import {waveHeight} from "./waves.js";
import {onboardPoint} from "./fleet.js";
import {course,plotPoint,roomPoint,jettyFloor,resolveBody} from "./places.js";
import {ground} from "./island.js";
import {pond,pondPoint} from "./pond.js";
import {radius} from "./planet.js";

function exitCheck(s,v){
  const fleet=Object.values(s.fleet||{}),visitors=s.visitors||new Map();
  const pads=groundJets(s.parked,visitors);
  return p=>{
    p.y=Math.max(-.72,jettyFloor(p.x,p.z),ground(p.x,p.z));
    const body={...p,vx:0,vz:0};
    resolveBody(body,.34,1.84);
    return Math.abs(p.x-body.x)+Math.abs(p.z-body.z)<1e-5 &&
      !occupied(p,v,fleet,visitors,pads,.34);
  };
}

export function startBasketStep(s,boarding){
  const b=s.balloon;
  const [x,z]=roomPoint(b,s.x,s.z);
  const exit=s.entrySide===undefined?s.yaw:s.entrySide+(b.heading??0);
  let outside={x:s.x,z:s.z,y:s.y};
  if(!boarding){
    const clear=exitCheck(s,b);
    outside=[0,1,-1,2,-2,3,-3,4].map(i=>exit+i*Math.PI/4)
      .map(a=>plotPoint(b,1.85*Math.sin(a),1.85*Math.cos(a))).find(clear);
    if(!outside)return;
  }
  const [east,north]=roomPoint(b,outside.x,outside.z);
  if(boarding)s.entrySide=(Math.hypot(x,z)>.01?Math.atan2(x,z):s.yaw+Math.PI)-(b.heading??0);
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

const clamp01=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const u=clamp01(x);return u*u*(3-2*u)};
export const seatBlend=u=>ease((u-.22)/.72);
export const phase=(u,start,end)=>ease((u-start)/(end-start));
export const jeepSit=u=>phase(u,.50,.92);
const angleDelta=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

function fromVehicle(v,side,along){
  const sn=Math.sin(v.heading),cs=Math.cos(v.heading),scale=1+v.y/radius;
  return plotPoint(v,(side*cs+along*sn)/scale,(along*cs-side*sn)/scale);
}

function mountBike(s,boarding){
  const v=s.vehicle;
  if(!boarding && Math.abs(v.speed)>1.25)return;
  const [x,z]=roomPoint(v,s.x,s.z);
  const start=boarding?{x:s.x,z:s.z,y:s.y}:cycleExit(s);
  if(!start)return;
  s.bikeSide=boarding?Math.sign(x*Math.cos(v.heading)-z*Math.sin(v.heading))||-1:start.side;
  s.vehicleStep={boarding,start,progress:boarding?0:1,elapsed:0,duration:.62+course(start,v).distance/5,
    startYaw:s.yaw,startFacing:s.facing,walkSpeed:0};
  s.vx=s.vy=s.vz=v.vx=v.vz=v.speed=0;
}

function swingOver(s,dt,time){
  const step=s.vehicleStep,v=s.vehicle;
  step.elapsed=Math.min(step.duration,step.elapsed+dt);
  const progress=step.elapsed/step.duration;
  const amount=step.boarding?progress:1-progress, across=ease(amount);
  const [e,n]=roomPoint(v,step.start.x,step.start.z);
  const p=plotPoint(v,e*(1-across),n*(1-across));
  const floor=Math.max(ground(p.x,p.z),jettyFloor(p.x,p.z));
  s.surface=waveHeight(p.x,p.z,time,-floor);
  const foot=step.boarding?step.start.y:Math.max(floor,s.surface-.72);
  Object.assign(s,p,{y:foot*(1-across)+(v.y+.233)*across+.18*Math.sin(across*Math.PI)});
  step.progress=across;
  step.walkSpeed=amount<.39?2.1:0;
  s.yaw=step.startYaw+angleDelta(v.heading,step.startYaw)*(step.boarding?across:0);
  s.facing=step.startFacing+angleDelta(v.heading,step.startFacing)*across;
  return progress>=1;
}

export function startVehicleStep(s,boarding){
  const v=s.vehicle;
  if(!v || s.vehicleStep)return;
  if(v.kind==="bike")return mountBike(s,boarding);
  const car=v.kind==="jeep";
  const [e,n]=roomPoint(v,s.x,s.z),scale=1+v.y/radius;
  const sn=Math.sin(v.heading),cs=Math.cos(v.heading);
  const x=(e*cs-n*sn)*scale,z=(e*sn+n*cs)*scale;
  const side=car?(s.seat===0?-1:1):(boarding?(Math.sign(x)||1):(s.boatSide||1));
  if(!car)s.boatSide=side;
  let outside={side:x,along:z,y:s.y};
  if(!boarding){
    const clear=exitCheck(s,v);
    // Try both doors, including the point directly beside each seat.
    outside=null;
    for(const sign of [side,-side]){
      for(const along of [0,.55,-.55,1.1,-1.1,1.65,-1.65,2.2,-2.2]){
        const p=fromVehicle(v,sign*1.72,along);
        if(!clear(p))continue;
        outside={side:sign*1.72,along,y:p.y};
        break;
      }
      if(outside)break;
    }
    if(!outside)return;
  }
  const edge=(boarding?side:Math.sign(outside.side))*(car?1.42:1.16);
  const path=[outside];
  // Reach the aisle beside the assigned seat before turning in at the sill.
  if(car && boarding && side*x<1.3 && (side*x<-.55 || Math.abs(z)>1.85)){
    const end=(Math.sign(z)||1)*Math.max(2.48,Math.abs(z));
    if(side*x<-.55 && Math.abs(z)<2.48){
      path.push({side:-side*Math.max(Math.abs(x),1.48),along:z});
      path.push({side:-side*Math.max(Math.abs(x),1.48),along:end});
    }
    path.push({side:edge,along:end});
  }
  path.push({side:edge,along:car?-.12:0});
  const distance=path.slice(1).reduce((d,p,i)=>d+Math.hypot(p.side-path[i].side,p.along-path[i].along),0);
  const speed=car?3.85:5;
  s.vehicleStep={boarding,path,distance,progress:boarding?0:1,elapsed:0,duration:(car?1.24:.78)+distance/speed,
    speed,walkSpeed:0,startYaw:s.yaw,startFacing:s.facing};
  s.vx=s.vy=s.vz=0;
}

export function advanceVehicleStep(s,dt,time){
  const step=s.vehicleStep,v=s.vehicle,car=v.kind==="jeep";
  if(v.kind==="bike")return swingOver(s,dt,time??0);
  step.elapsed=Math.min(step.duration,step.elapsed+dt);
  const elapsed=step.elapsed/step.duration;
  const u=step.boarding?elapsed:1-elapsed;
  const path=step.path,approach=step.distance/step.speed/step.duration;
  const walk=clamp01(u/(approach||1));
  // Ease away from rest and plant the last step before the climb.
  const ramp=.16;
  const travelled=!car?walk:walk<ramp?walk*walk/(2*ramp*(1-ramp)):
    walk>1-ramp?1-(1-walk)**2/(2*ramp*(1-ramp)):(walk-ramp/2)/(1-ramp);
  let distance=travelled*step.distance;
  let side=path[0].side,along=path[0].along;
  let pathAngle=s.facing;
  for(let i=1;i<path.length;i++){
    const point=path[i],length=Math.hypot(point.side-side,point.along-along);
    if(length<1e-5)continue;
    pathAngle=v.heading+Math.atan2(point.side-side,point.along-along);
    const f=Math.min(1,distance/length);
    side+=(point.side-side)*f;along+=(point.along-along)*f;
    if(distance<=length)break;
    distance-=length;
  }
  const climb=clamp01((u-approach)/(1-approach)),seat=onboardPoint(v,s.seat);
  const door=s.seat===0?-1:1;
  const across=car?phase(climb,.23,.84):ease(climb);
  step.progress=car?climb:across;
  step.walkSpeed=u<approach?step.speed*(car?Math.min(walk/ramp,1,(1-walk)/ramp)/(1-ramp):1):0;
  const point=fromVehicle(v,side*(1-across)+(car?door*.43:0)*across,
    along*(1-across)+(car?.16:0)*across);
  const groundY=ground(point.x,point.z);
  s.surface=Number.isFinite(time)?waveHeight(point.x,point.z,time,-groundY):0;
  const floor=Math.max(s.surface-.72,jettyFloor(point.x,point.z),groundY);
  const footing=step.boarding?path[0].y+(floor-path[0].y)*ease(u/.25):floor;
  const lift=car?.38*phase(climb,.14,.50)*(1-phase(climb,.54,.91)):.35*Math.sin(Math.PI*across);
  Object.assign(s,point,{y:footing*(1-across)+seat.y*across+lift});
  if(car){
    const inward=v.heading-door*1.14*(1-phase(climb,.39,.87));
    const approachFacing=pathAngle+(step.boarding?0:Math.PI);
    const turn=phase(u,Math.max(0,approach-.10),approach+.06);
    const facing=approachFacing+angleDelta(inward,approachFacing)*turn;
    s.facing+=angleDelta(facing,s.facing)*(1-Math.exp(-dt*16));
    // Finish the pivot exactly on the chassis heading before attaching to its seat.
    s.facing+=angleDelta(v.heading,s.facing)*phase(climb,.86,1);
    if(step.boarding)s.yaw=step.startYaw+angleDelta(v.heading,step.startYaw)*phase(climb,.32,1);
  }else if(step.boarding){
    s.yaw=step.startYaw+angleDelta(v.heading,step.startYaw)*ease(u);
    s.facing=step.startFacing+angleDelta(v.heading,step.startFacing)*ease(u);
  }else s.facing=v.heading+Math.sign(side)*Math.PI/2*ease(1-u);
  return elapsed>=1;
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
