import {resolveHull} from "./rowing.js";
import { groundJets, jetContact } from "./jet-transfer.js";
import { ground } from "./island.js";
import { wheelPoint, jeepContact } from "./driving.js";
import { course, houses, insideHouse, resolveBalloon, jettyFloor, landingPosts, plotPoint, nearbySolids, bodyBlocked, roomPoint, winterGround } from "./places.js";
import { radius, travel, bearingChange } from "./planet.js";
import { waveHeight } from "./waves.js";

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tau=2*Math.PI;
export const wheelRadius=.36, tyreTube=.042, wheelbase=1.18, forkOffset=.204, crankLength=.113;
const treadRise=offset=>wheelRadius-Math.sqrt(wheelRadius**2-offset**2);
const nearRise=treadRise(.15),edgeRise=treadRise(.26);
// Park along the clear path outside each porch, looking past the posts.
const paints=[
  ["marigold","Marigold",0xe6a83e,-1.606],["juniper","Juniper",0x448472,-1.674],
  ["coral","Coral",0xcc5f44,-1.96],["bluebell","Bluebell",0x518ab3,-2.112],["rowan","Rowan",0x9b4142,4.04],
];
export const bicycles=[
  {id:"kingfisher",name:"Kingfisher",paint:0x318e97,x:1.74,z:-15.83,heading:-.55},
  {id:"sandpiper",name:"Sandpiper",paint:0xe6ba67,x:9.1,z:62,heading:-1.26},
  ...houses.map((h,i)=>{
    const [id,name,paint,heading]=paints[i];
    const p=plotPoint(h,3,-7.32);
    return {id,name,paint,...p,heading};
  }),
];

// A touring frame on dry land, a pedal boat on open water. The outriggers
// take the load gradually as the tyres lose contact with the bottom.
export function cycleSupport(v,time){
  let height=v.y;
  function probe(side,z,dy=0){
    const rad=radius+height+dy;
    const scale=(radius+v.y)/rad;
    const p=wheelPoint(v,side*scale,z*scale);
    const floor=Math.max(ground(p.x,p.z),jettyFloor(p.x,p.z));
    const sea=waveHeight(p.x,p.z,time,-floor);
    const h=Math.max(floor,sea-.245);
    // Both contacts live in the frame's tangent plane, not at the same
    // planet radius. This matters even on the flat apron of a lodge.
    const level=(radius+h)/Math.hypot(1,side/rad,z/rad)-radius;
    return {height:level,wet:clamp((-floor-.045)/.39,0,1)};
  }
  const sn=Math.sin(v.steer||0),cs=Math.cos(v.steer||0);
  const lean=Math.sin(v.roll||0),bank=Math.cos(v.roll||0);
  let pitch=v.pitch||0,sp,cp;
  // Project the lower arc of each tyre in the pitched, banked frame. The
  // front contact also swings around the headset when steering. A ridge can
  // support the tyre ahead of or behind the lowest point of its tread.
  function tread(front,dz,dy){
    const offset=forkOffset+dz;
    const along=front?wheelbase/2-forkOffset+offset*cs:-wheelbase/2+dz;
    const across=front?offset*sn:0;
    const up=dy*bank+across*lean;
    const z=along*cp+up*sp;
    const rise=up*cp-along*sp;
    const sample=probe(across*bank-dy*lean,z,rise);
    sample.height-=rise;
    sample.z=z;
    return sample;
  }
  function tyre(front){
    const base=tread(front,0,0);
    if(base.wet===1)return base;
    let best=base;
    for(let direction=-1;direction<=1;direction+=2){
      const near=tread(front,.15*direction,nearRise);
      if(near.height<=best.height)continue;
      best=near;
      const edge=tread(front,.26*direction,edgeRise);
      if(edge.height>best.height)best=edge;
    }
    best.wet=base.wet;
    return best;
  }
  // Match the frame height required by both tyres. On steady grades the
  // previous angle is already a close fit, including on the polar slopes.
  let front,rear;
  for(let i=0;i<4;i++){
    sp=Math.sin(pitch);cp=Math.cos(pitch);
    front=tyre(true);rear=tyre(false);
    height=(front.height+rear.height)*.5;
    const difference=front.height-rear.height;
    if(Math.abs(difference)<.002)break;
    const correction=Math.atan2(difference*cp*cp,Math.max(.26,front.z-rear.z));
    pitch=clamp(pitch-correction,-1.24,1.24);
  }
  const water=(front.wet+rear.wet)*.5;
  const roll=water?Math.atan2(probe(.52,0).height-probe(-.52,0).height,1.04)*water:0;
  return {height,pitch,roll,water};
}

export function parkCycle(v,time=0){
  v.steer=0;v.roll=0;
  const c=cycleSupport(v,time);
  Object.assign(v,{y:c.height,pitch:c.pitch,roll:c.roll,float:c.water,speed:0,
    vx:0,vy:0,vz:0,spin:0,throttle:0,reverseWait:0,crank:v.crank??0});
}

// The contact shape is a capsule from axle to axle. A narrow bike can pass
// through the gate, and a swim beneath the floats clears the whole frame.
export function bikeContact(body,v,margin=.28){
  if(body.y>v.y+(v.seats[0]?1.95:1.19)||body.y+1.68<v.y||Math.abs(body.z-v.z)>3)return false;
  const [east,north]=roomPoint(v,body.x,body.z);
  if(!Number.isFinite(east))return false;
  const sn=Math.sin(v.heading),cs=Math.cos(v.heading),scale=1+v.y/radius;
  const side=(east*cs-north*sn)*scale,along=(east*sn+north*cs)*scale;
  const end=clamp(along,-wheelbase/2,wheelbase/2),dz=along-end;
  const distance=Math.hypot(side,dz),limit=.27+.39*(v.float||0)+margin;
  if(distance>=limit-1e-7)return false;
  Object.assign(body,wheelPoint(v,distance?side*limit/distance:limit,end+(distance?dz*limit/distance:0)));
  return true;
}

export function occupied(p,v,fleet,visitors,pads,margin=.29){
  for(const pad of pads)if(jetContact(p,pad,margin,false))return true;
  for(const other of fleet){
    if(v===other || Math.abs(p.z-other.z)>3 || Math.abs(p.y-other.y)>2.05)continue;
    if(other.kind==="jeep"){if(jeepContact({...p},other,margin))return true}
    else if(other.kind==="bike"){if(bikeContact({...p},other,margin))return true}
    else{
      const body={...p};
      if(other.kind==="boat")resolveHull(body,other);
      else resolveBalloon(body,other);
      if(body.x!==p.x||body.z!==p.z)return true;
    }
  }
  for(const person of visitors.values()){
    if(person.vehicle || person.mode==="jet" || Math.abs(p.y-person.y)>1.9)continue;
    if(course(person,p).distance<.30+margin)return true;
  }
  return false;
}

function clear(p,margin=.34,objects){
  if(insideHouse(p.x,p.z))return false;
  return !bodyBlocked(p,margin,1.94,objects);
}

export function cycleExit(s){
  const v=s.vehicle, fleet=Object.values(s.fleet);
  // Try the side we mounted from, then the opposite side and diagonals.
  // Never deposit a rider inside the nearest wall, tree, car or other cyclist.
  const preferred=s.bikeSide||-1,pads=groundJets(s.parked,s.visitors);
  for(const z of [0,-.57,.57,-1.14,1.14]){
    for(const side of [preferred,-preferred]){
      const p=wheelPoint(v,side*(.89+.38*v.float),z);
      p.y=Math.max(-.72,ground(p.x,p.z),jettyFloor(p.x,p.z));
      if(Math.abs(p.y-v.y)>1.8||!clear(p)||occupied(p,v,fleet,s.visitors,pads,.34))continue;
      return {...p,side};
    }
  }
  return null;
}

function cycleBlocked(next,from,fleet,visitors,pads){
  const local=nearbySolids(next,2);
  for(const along of [0,wheelbase/2,-wheelbase/2,wheelbase/4,-wheelbase/4]){
    const p={...wheelPoint(next,0,along),y:next.y-along*Math.sin(next.pitch)};
    if(!clear(p,.29+.39*(next.float||0),local))return true;
    if(occupied(p,from,fleet,visitors,pads)){
      // A newly arrived vehicle can overlap a stationary rider. Let them
      // back out instead of trapping both vehicles on the first frame.
      const before={...wheelPoint(from,0,along),y:from.y};
      if(!occupied(before,from,fleet,visitors,pads))return true;
    }
  }
  return false;
}

const damp=(x,target,rate,dt)=>x+(target-x)*(-Math.expm1(-rate*dt));
const smooth=(x,a,b)=>{
  const t=clamp((x-a)/(b-a),0,1);
  return t*t*(3-2*t);
};
const slow=(v,step)=>Math.abs(v)<=step?0:v-Math.sign(v)*step;

// A tap gives a small course correction. Holding a turn sheds speed so
// there is room to turn down a path without tapping the brakes first.
function steerCycle(v,turn,velocity,wet,snow,dt){
  const speed=Math.abs(velocity);
  const tight=1-smooth(speed,3.2,10.8);
  const rate=(1.015+.654*tight-.395*(1-smooth(speed,.15,2.8)))*
    (1-.27*wet)*(snow?.9:1);
  const requested=turn*rate*(velocity<-.06?-1:1);
  const response=Math.abs(requested)<Math.abs(v.spin)||requested*v.spin<0?28:15;
  const spin=damp(v.spin,requested,response,dt);
  // Below walking speed the rider can put a boot down and pivot the bike.
  // At speed, match the fork to the radius of the arc on the ground.
  const steer=Math.atan2(turn*rate*wheelbase,Math.max(2.32,speed));
  v.steer=damp(v.steer,steer,turn?15:25,dt);
  return Math.abs(spin)<.001?0:spin;
}

export function pedal(v,input,turn,brake,dt,time,fleet=[],visitors=new Map(),parked){
  const wet=v.float||0;
  const speed=v.speed,abs=Math.abs(speed);
  const snow=!wet&&winterGround(v.x,v.z);
  input=clamp(input,-1,1);
  turn=clamp(turn,-1,1);
  // Hold S to brake through zero. A deliberate second press backs up
  // immediately. A single long press allows a short pause before backing.
  if(input>=0||brake)v.reverseWait=0;
  else if(speed>.02)v.reverseWait=.37;
  else v.reverseWait=Math.max(0,(v.reverseWait||0)-dt);
  const stopping=brake||input*speed<-.001||v.reverseWait>0;
  const drive=stopping?0:input;
  v.throttle=damp(v.throttle,drive,drive?15:22,dt);
  const slope=clamp(6.65*Math.sin(v.pitch),-4.24,4.24)*(1-wet);
  let velocity;
  if(stopping){
    velocity=slow(speed,(brake?15.2:12.65)*(snow?.81:1)*dt);
  }else if(!drive){
    // A little freewheeling followed by a progressive stop. Static
    // friction holds the wheels even on a sloping garden path.
    const hill=slope*Math.sign(speed)*smooth(abs,.42,3);
    const drag=2.38+abs*(.172+.94*wet)+.025*abs*abs-.48*hill;
    velocity=slow(speed,drag*dt);
  }else{
    const strength=Math.abs(drive);
    const backing=drive<0;
    const bend=smooth(Math.abs(v.spin),.43,1.12)*(1-wet);
    const target=backing?-2.18*strength:
      (10.72-7.15*wet-(snow?.81:0)+.49*slope-3.18*bend)*strength;
    const power=(backing?5.65:8.51-3.36*wet+.73*slope)*(snow?.87:1);
    const push=Math.min(power*Math.abs(v.throttle),Math.abs(target-speed)*2.21);
    const step=Math.abs(target)<abs?Math.min(5.8,Math.abs(target-speed)*2.36):push;
    velocity=speed+clamp(target-speed,-step*dt,step*dt);
  }
  velocity=clamp(velocity,-2.18,12.85);
  const yawRate=steerCycle(v,turn,velocity,wet,snow,dt);
  const half=v.heading+yawRate*dt*.5;
  const lean=-clamp(Math.atan2(yawRate*velocity,9.81)*.707,-.507,.507);
  const gain=1-Math.exp(-dt*11);
  const next={...v,heading:v.heading+yawRate*dt,roll:v.roll+(lean-v.roll)*gain};
  const run=velocity*dt*Math.cos(v.pitch);
  const correction=travel(next,run*Math.sin(half),run*Math.cos(half));
  next.heading+=correction;
  const c=cycleSupport(next,time);
  next.y=c.height;next.pitch=c.pitch;
  // A crest can steepen the contact plane while the bike is stationary at
  // a bank. Reject a climb into the cliff, but always allow rolling back down.
  const pads=groundJets(parked,visitors);
  const uphill=c.pitch*Math.sign(velocity)<-.98;
  if((velocity||yawRate) && (uphill || c.height-v.y>.38 && !wet || cycleBlocked(next,v,fleet,visitors,pads))){
    if(abs>1.7)v.bump=abs;
    // A blocked wheel must not lock the steering. While stopped the
    // rider can still ease the handlebars away from a post or a fence.
    if(turn){
      const spin=steerCycle(v,turn,0,wet,snow,dt);
      const pivot={...v,heading:v.heading+spin*dt};
      if(!cycleBlocked(pivot,v,fleet,visitors,pads)){
        v.heading=pivot.heading;v.spin=spin;
      }else v.spin=0;
    }else v.spin=0;
    v.vx=v.vz=v.speed=v.throttle=0;
    v.roll*=1-Math.min(1,dt*8);
    const rest=cycleSupport(v,time);
    v.pitch=rest.pitch;v.y=rest.height;v.float=rest.water;
    return;
  }
  v.roll=next.roll+(c.roll-.83*c.water*lean)*gain;
  // The camera smooths the grade separately. Limit visual suspension
  // travel on land to a little over one centimetre at either wheel.
  const travelLimit=.022+.18*c.water;
  v.pitch=c.pitch+clamp((v.pitch-c.pitch)*Math.exp(-dt*34),-travelLimit,travelLimit);
  v.x=next.x;v.z=next.z;v.y=c.height;
  v.heading=next.heading;v.float=c.water;v.speed=velocity;v.spin=yawRate;
  v.vx=velocity*Math.sin(v.heading)*Math.cos(v.pitch);v.vz=velocity*Math.cos(v.heading)*Math.cos(v.pitch);
  v.phase=(v.phase+velocity*dt/wheelRadius)%tau;
  if(drive&&velocity*drive>0){
    const cadence=clamp(velocity/(wheelRadius*(2.85-1.69*wet)),-5,10.6);
    v.crank=(v.crank+cadence*dt)%tau;
  }
}

// The room may see several simulation ticks at once. Check the swept path
// in the same spherical frame, including the posts at each landing site.
export function validCycleMove(v,next){
  const ride=course(v,next),height=ground(next.x,next.z);
  if(next.y<Math.max(height-1.15,-1.6) || next.y>Math.max(1.5,height+1.25))return false;
  if(Math.abs(next.speed||0)>14 || ride.distance>55)return false;
  const steps=Math.max(1,Math.ceil(ride.distance/.25));
  for(let i=1;i<=steps;i++){
    const p={x:v.x,z:v.z,y:0},u=ride.distance*i/steps;
    travel(p,u*Math.sin(ride.bearing),u*Math.cos(ride.bearing));
    if(insideHouse(p.x,p.z))return false;
    for(const post of landingPosts){
      if(Math.abs(p.z-post.z)>.5)continue;
      if(course(p,post).distance<.30 && course(v,post).distance>course(p,post).distance)return false;
    }
  }
  return true;
}

export function cycleTurn(from,bike){
  const frame=bearingChange(from.x,from.z,bike.x,bike.z);
  const delta=bike.heading-from.heading-frame;
  return frame+Math.atan2(Math.sin(delta),Math.cos(delta));
}

// Mouse and arrow-key glances follow the bike through a turn. When the
// rider resumes pedalling, recenter behind the saddle without snapping
// across the date line or spinning at a pole.
export function followCycle(s,from,dt,looking=false){
  const bike=s.bike;
  const frame=bearingChange(from.x,from.z,bike.x,bike.z);
  s.frameTurn=(s.frameTurn||0)+frame;
  const turn=cycleTurn(from,bike);
  s.yaw+=turn;
  s.bikeLook=looking ? .78 : Math.max(0,(s.bikeLook||0)-dt);
  const pace=Math.abs(bike.speed);
  const active=pace>.18||Math.abs(bike.spin)>.12;
  if(!s.bikeLook&&active){
    const delta=Math.atan2(Math.sin(bike.heading-s.yaw),Math.cos(bike.heading-s.yaw));
    s.yaw+=clamp(damp(0,delta,6.8,dt),-3.42*dt,3.42*dt);
    s.pitch=damp(s.pitch,0,4.8,dt);
  }
  s.bikeGrade=damp(s.bikeGrade||0,clamp(bike.pitch,-.58,.58),6.7,dt);
  s.bikePace=damp(s.bikePace||0,smooth(pace,1,10),4.3,dt);
}

// Ignore tiny horizontal thumb errors while riding straight. A diagonal
// push still reaches cruising speed, with fine steering around the centre.
export function cycleInput(stick){
  const axis=(v,dead)=>Math.sign(v)*clamp((Math.abs(v)-dead)/(1-dead),0,1);
  const turn=axis(stick.x,.104);
  return {forward:clamp(axis(stick.y,.069)*1.23,-1,1),turn:turn*(.72+.28*Math.abs(turn))};
}
