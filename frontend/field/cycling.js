import { ground } from "./island.js";
import { wheelPoint, jeepContact } from "./driving.js";
import { course, houses, insideHouse, jettyFloor, landingPosts, plotPoint, resolveBody, roomPoint, winterGround } from "./places.js";
import { radius, travel, bearingChange } from "./planet.js";
import { waveHeight } from "./waves.js";

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tau=2*Math.PI;
export const wheelRadius=.36, wheelbase=1.18, crankLength=.113;
const paints=[
  ["marigold","Marigold",0xe6a83e],["juniper","Juniper",0x448472],
  ["coral","Coral",0xcc5f44],["bluebell","Bluebell",0x518ab3],["rowan","Rowan",0x9b4142],
];
export const bicycles=[
  {id:"kingfisher",name:"Kingfisher",paint:0x318e97,x:1.74,z:-15.83,heading:-.55},
  {id:"sandpiper",name:"Sandpiper",paint:0xe6ba67,x:9.1,z:62,heading:-.42},
  ...houses.map((h,i)=>{
    const [id,name,paint]=paints[i];
    const p=plotPoint(h,3,-7.32);
    const heading=course(p,plotPoint(h,2,-10)).bearing;
    return {id,name,paint,...p,heading};
  }),
];

// A touring frame on dry land, a pedal boat on open water. The outriggers
// take the load gradually as the tyres lose contact with the bottom.
export function cycleSupport(v,time){
  function probe(side,z){
    const p=wheelPoint(v,side,z);
    const floor=Math.max(ground(p.x,p.z),jettyFloor(p.x,p.z));
    const sea=waveHeight(p.x,p.z,time,-floor);
    return {height:Math.max(floor,sea-.245),wet:clamp((-floor-.045)/.39,0,1)};
  }
  const front=probe(0,wheelbase/2),rear=probe(0,-wheelbase/2);
  const water=(front.wet+rear.wet)*.5;
  const pitch=-Math.atan2(front.height-rear.height,wheelbase);
  const roll=water?Math.atan2(probe(.52,0).height-probe(-.52,0).height,1.04)*water:0;
  const height=(front.height+rear.height)*.5+wheelRadius*(1-Math.cos(pitch));
  return {height,pitch,roll,water};
}

export function parkCycle(v,time=0){
  const c=cycleSupport(v,time);
  Object.assign(v,{y:c.height,pitch:c.pitch,roll:c.roll,float:c.water,speed:0,steer:0,
    vx:0,vy:0,vz:0,spin:0,throttle:0,crank:v.crank??0});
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

function occupied(p,v,fleet,visitors){
  for(const other of fleet){
    if(v===other || Math.abs(p.z-other.z)>3 || Math.abs(p.y-other.y)>2.05)continue;
    if(other.kind==="jeep"){if(jeepContact({...p},other,.29))return true}
    else if(other.kind==="bike"){if(bikeContact({...p},other,.28))return true}
    else if(course(p,other).distance<(other.kind==="boat"?1.56:1.07))return true;
  }
  for(const person of visitors.values()){
    if(person.vehicle || person.mode==="jet" || Math.abs(p.y-person.y)>1.9)continue;
    if(course(person,p).distance<.57)return true;
  }
  return false;
}

function clear(p,margin=.28){
  if(insideHouse(p.x,p.z))return false;
  const body={...p,vx:0,vz:0};
  resolveBody(body,margin,1.94);
  return Math.abs(p.x-body.x)+Math.abs(p.z-body.z)<1e-5;
}

export function cycleExit(s){
  const v=s.vehicle, fleet=Object.values(s.fleet);
  // Try the side we mounted from, then the opposite side and diagonals.
  // Never deposit a rider inside the nearest wall, tree, car or other cyclist.
  const preferred=s.bikeSide||-1;
  for(const z of [0,-.57,.57,-1.14,1.14]){
    for(const side of [preferred,-preferred]){
      const p=wheelPoint(v,side*(.89+.38*v.float),z);
      p.y=Math.max(-.72,ground(p.x,p.z),jettyFloor(p.x,p.z));
      if(Math.abs(p.y-v.y)>1.8||!clear(p)||occupied(p,v,fleet,s.visitors))continue;
      return {...p,side};
    }
  }
  return null;
}

function cycleBlocked(next,from,fleet,visitors){
  for(const along of [0,wheelbase/2,-wheelbase/2]){
    const p={...wheelPoint(next,0,along),y:next.y-along*Math.sin(next.pitch)};
    if(!clear(p,.26))return true;
    if(occupied(p,from,fleet,visitors)){
      // A newly arrived vehicle can overlap a stationary rider. Let them
      // back out instead of trapping both vehicles on the first frame.
      const before={...wheelPoint(from,0,along),y:from.y};
      if(!occupied(before,from,fleet,visitors))return true;
    }
  }
  return false;
}

export function pedal(v,input,turn,brake,dt,time,fleet=[],visitors=new Map()){
  const wet=v.float||0;
  const speed=v.speed,abs=Math.abs(speed);
  const snow=!wet&&winterGround(v.x,v.z);
  const steer=turn*.63/(1+abs*.135);
  v.steer+=(steer-v.steer)*(1-Math.exp(-dt*9));
  const stopping=brake || input*speed<-.08;
  const drive=stopping?0:input;
  v.throttle+=(drive-v.throttle)*(1-Math.exp(-dt*8));
  // Resistive forces include slope, rolling resistance and quadratic drag.
  // Backing up is a foot-powered shuffle and is capped at walking speed.
  const thrust=v.throttle*(drive<0?3.7:6.7)*(1-.48*wet)*(snow?.84:1);
  const slope=clamp(8.2*Math.sin(v.pitch),-5.35,5.35)*(1-wet);
  const resistance=(.045+.26*wet)*abs*speed;
  const friction=stopping?(snow?6.1:10.2):.55+.54*wet+(snow?.39:0);
  const acceleration=thrust+slope-resistance;
  let velocity=speed+acceleration*dt;
  velocity=Math.sign(velocity)*Math.max(0,Math.abs(velocity)-friction*dt);
  if(stopping&&velocity*speed<=0 || !input&&abs<.075)velocity=0;
  velocity=clamp(velocity,-2.25,13.5);
  const lateralLimit=(snow?3.8:6.5)/Math.max(1,Math.abs(velocity));
  const yawRate=clamp(velocity*Math.tan(v.steer)/wheelbase,-lateralLimit,lateralLimit)*(1-.48*wet);
  const half=v.heading+yawRate*dt*.5;
  const next={...v,heading:v.heading+yawRate*dt};
  const run=velocity*dt*Math.cos(v.pitch);
  const correction=travel(next,run*Math.sin(half),run*Math.cos(half));
  next.heading+=correction;
  const c=cycleSupport(next,time);
  next.y=c.height;next.pitch=c.pitch;
  // A crest can steepen the contact plane while the bike is stationary at
  // a bank. Reject a climb into the cliff, but always allow rolling back down.
  const uphill=c.pitch*Math.sign(velocity)<-.98;
  if(velocity && (uphill || c.height-v.y>.38 && !wet || cycleBlocked(next,v,fleet,visitors))){
    if(abs>1.7)v.bump=abs;
    v.vx=v.vz=v.speed=v.throttle=v.spin=0;
    v.roll*=1-Math.min(1,dt*8);
    return;
  }
  const lean=-Math.atan2(yawRate*velocity,9.81)*(1-.83*c.water);
  const gain=1-Math.exp(-dt*11);
  v.roll+=(c.roll+lean-v.roll)*gain;
  v.pitch+=(c.pitch-v.pitch)*(1-Math.exp(-dt*21));
  v.x=next.x;v.z=next.z;v.y=c.height;
  v.heading=next.heading;v.float=c.water;v.speed=velocity;v.spin=yawRate;
  v.vx=velocity*Math.sin(v.heading);v.vz=velocity*Math.cos(v.heading);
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
