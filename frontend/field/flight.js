import { ground } from "./island.js";
import { course, moorings, plotPoint } from "./places.js";
import { advanceWalker } from "./planet.js";

const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const ease = (x, target, rate, dt) => x + (target-x)*(1-Math.exp(-rate*dt));
const angle = x => Math.atan2(Math.sin(x), Math.cos(x));

export function nearestPad(s) {
  return moorings.reduce((a,b) => course(s,a).distance < course(s,b).distance ? a : b);
}

export function canLaunch(s) {
  return !s.flight && s.grounded && !s.vehicle && !s.camp && !s.swimming &&
    !s.sleeping && !s.toss && !s.stumble && !s.basketStep && !s.vehicleStep &&
    course(s,nearestPad(s)).distance < 4.8;
}

export function launch(s, airborne = false) {
  const pad = nearestPad(s);
  const start = airborne ? {x:-31,z:-38,y:32} : {x:pad.x,z:pad.z,y:ground(pad.x,pad.z)+.64};
  const yaw = airborne ? course(start,moorings[0]).bearing : course(pad,pad.house).bearing;
  Object.assign(s,start,{yaw,facing:yaw,first:false,pitch:0,zoom:0,grounded:false,
    vx:0,vy:0,vz:0,frameTurn:0,route:null,marker:null,trail:[],parked:null,
    flight:{speed:airborne?8:0,bank:0,climb:0,departing:!airborne,target:null}});
}

export function approach(s, pad) {
  if (!s.flight || !moorings.includes(pad)) return;
  Object.assign(s.flight,{target:pad,departing:s.y<22 && course(s,pad).distance>4});
  s.zoom=0;
  s.pitch=0;
}

export function stepFlight(s, keys, stick, dt) {
  const f=s.flight;
  const axis=(plus,minus)=>Number(keys.has(plus))-Number(keys.has(minus));
  const turn=clamp(axis("KeyD","KeyA")+axis("ArrowRight","ArrowLeft")+stick.x,-1,1);
  const throttle=clamp(axis("KeyW","KeyS")+stick.y,-1,1);
  const lift=clamp(axis("Space","ShiftLeft")+axis("ArrowUp","ArrowDown")+stick.lift,-1,1);
  let yawRate=turn*1.32, speed=clamp(9+throttle*11,0,20), altitude=clamp(s.y+lift*5,22,60);
  if(f.departing) {
    speed=0;
    altitude=28;
    if(s.y>23) f.departing=false;
  } else if (f.target) {
    const pad=f.target, {distance,bearing}=course(s,pad);
    const heading=distance>.12?bearing:course(pad,pad.house).bearing;
    const delta=angle(heading-s.yaw);
    yawRate=clamp(delta*4,-1.65,1.65);
    // Match surface distance on the sphere even at altitude. Brake before turning.
    speed=distance>.12 ? Math.min(21,distance*1.8)*(Math.max(0,Math.cos(delta))**4) : 0;
    const floor=ground(pad.x,pad.z)+.64;
    altitude=distance<=.12 ? floor : distance>4 ? 29 : floor+(29-floor)*Math.min(1,distance/4);
    if(distance<.12 && s.y<=floor+.035 && Math.abs(delta)<.05) {
      const out=plotPoint(pad,-2.6,0);
      const yaw=course(out,plotPoint(pad.house,0,-4.5)).bearing;
      Object.assign(s,out,{y:ground(out.x,out.z),yaw,facing:yaw,pitch:0,zoom:0,first:false,
        flight:null,parked:pad,grounded:true,vx:0,vy:0,vz:0});
      return;
    }
  }
  f.bank=ease(f.bank,-yawRate*.43,4,dt);
  s.yaw+=yawRate*dt;
  s.facing=s.yaw;
  f.speed=ease(f.speed,speed,f.target?6:2,dt);
  f.climb=ease(f.climb,clamp((altitude-s.y)*2,-8,8),6,dt);
  s.y+=f.climb*dt;
  s.vy=f.climb;
  // No lateral motion on final descent or during the vertical takeoff.
  if(f.departing || f.target && course(s,f.target).distance<=.12) f.speed=0;
  s.vx=Math.sin(s.yaw)*f.speed;
  s.vz=Math.cos(s.yaw)*f.speed;
  advanceWalker(s,dt);
}
