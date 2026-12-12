import { ground } from "./island.js";
import { course, moorings, plotPoint } from "./places.js";
import { advanceWalker } from "./planet.js";

const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const ease = (x, target, rate, dt) => x + (target-x)*(1-Math.exp(-rate*dt));
const angle = x => Math.atan2(Math.sin(x), Math.cos(x));
const tau = Math.PI*2;
export const gearHeight = .79;
export const rollDuration = 1.52;
export const rollAngle = f => f.roll?.angle ?? 0;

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
  const start = airborne ? {x:-31,z:-38,y:27} : {x:pad.x,z:pad.z,y:ground(pad.x,pad.z)+gearHeight};
  const yaw = airborne ? course(start,moorings[0]).bearing : course(pad,pad.house).bearing;
  Object.assign(s,start,{yaw,facing:yaw,first:false,pitch:0,zoom:0,grounded:false,
    vx:0,vy:0,vz:0,frameTurn:0,route:null,marker:null,trail:[],parked:null,
    flight:{speed:airborne?9:0,bank:0,nose:0,climb:0,turn:0,look:0,roll:null,
      gearDown:!airborne,departing:!airborne,target:null}});
}

export function approach(s, pad) {
  if (!s.flight || !moorings.includes(pad)) return;
  Object.assign(s.flight,{target:pad,departing:s.y<22 && course(s,pad).distance>4,look:0});
  s.zoom=0;
  s.pitch=0;
}

export function canRoll(f) {
  return !!f && !f.target && !f.roll && !f.departing && !f.gearDown && f.speed>=6;
}

export function barrelRoll(s, direction=0) {
  const f=s.flight;
  if(!canRoll(f))return false;
  // A positive turn is to starboard; positive Z rotation raises the right wing.
  const side=Math.sign(direction) || Math.sign(f.turn) || 1;
  f.roll={time:0,angle:0,radius:Math.min(1.24,f.speed*.112),side};
  return true;
}

// Follow a helix in the transported tangent frame, returning to the original
// flight line. Derive velocity from consecutive offsets, so even the last
// fractional step completes exactly one turn without a sideways kick.
function advanceRoll(f,dt) {
  const roll=f.roll;
  if(!roll)return {rise:0,side:0};
  const old=roll.angle;
  roll.time+=dt;
  const u=Math.min(1,roll.time/rollDuration);
  const phase=u*u*(3-2*u);
  const next=roll.angle=-roll.side*tau*phase;
  if(u===1)f.roll=null;
  return {
    rise:roll.radius*(Math.cos(old)-Math.cos(next)),
    side:roll.radius*(Math.sin(old)-Math.sin(next))
  };
}

export function stepFlight(s, keys, stick, dt) {
  const f=s.flight;
  const axis=(plus,minus)=>Number(keys.has(plus))-Number(keys.has(minus));
  const turn=clamp(axis("KeyD","KeyA")+axis("ArrowRight","ArrowLeft")+stick.x,-1,1);
  const throttle=clamp(axis("KeyW","KeyS")+stick.y,-1,1);
  const lift=clamp(axis("Space","ShiftLeft")+axis("ArrowUp","ArrowDown")+stick.lift-Number(keys.has("ShiftRight")),-1,1);
  const mouse=clamp(f.look*5,-1.85,1.85);
  f.look-=mouse*dt;
  let yawRate=clamp(turn*1.32+mouse,-1.85,1.85);
  let speed=clamp(9+throttle*11,0,20);
  // Subtract the previous arc's height before enforcing the free-flight limits.
  const base=s.y-(f.roll ? f.roll.radius*(1-Math.cos(f.roll.angle)) : 0);
  let altitude=clamp(base+lift*5,22,60), hold=false;
  if(f.roll) {
    speed=Math.max(7,speed);
    yawRate*=.3;
  } else if(f.departing) {
    hold=true;
    altitude=28;
    if(s.y>23) f.departing=false;
  } else if (f.target) {
    const pad=f.target, {distance,bearing}=course(s,pad);
    hold=distance<=.12;
    const heading=hold?course(pad,pad.house).bearing:bearing;
    const delta=angle(heading-s.yaw);
    yawRate=clamp(delta*4,-1.65,1.65);
    speed=Math.min(21,distance*1.8)*Math.max(0,Math.cos(delta))**4;
    const floor=ground(pad.x,pad.z)+gearHeight;
    altitude=hold ? floor : floor+(29-floor)*Math.min(1,distance/4);
    if(hold && s.y<=floor+.035 && Math.abs(delta)<.05) {
      const out=plotPoint(pad,-2.6,0);
      const yaw=course(out,plotPoint(pad.house,0,-4.5)).bearing;
      Object.assign(s,out,{y:ground(out.x,out.z),yaw,facing:yaw,pitch:0,zoom:0,first:false,
        flight:null,parked:pad,grounded:true,vx:0,vy:0,vz:0});
      return;
    }
  }
  f.turn=ease(f.turn,yawRate,f.target?14:6,dt);
  f.speed=hold ? 0 : ease(f.speed,speed,f.target?6:2,dt);
  // At hover the aircraft can yaw without banking. In forward flight, bank
  // follows lateral acceleration, limited for readability on the small globe.
  const bank=clamp(-Math.atan2(f.turn*f.speed,14),-.86,.86);
  f.bank=ease(f.bank,bank,6,dt);
  s.yaw+=f.turn*dt;
  s.facing=s.yaw;
  const offset=advanceRoll(f,dt);
  f.climb=ease(f.climb,clamp((altitude-base)*2,-8,8),6,dt);
  s.vy=f.climb+offset.rise/dt;
  s.y+=s.vy*dt;
  f.nose=ease(f.nose,Math.atan2(s.vy,Math.max(9,f.speed))*.51*Math.min(1,f.speed/6),6,dt);
  f.gearDown=(!!f.target||f.departing) && s.y-ground(s.x,s.z)<6;
  const sin=Math.sin(s.yaw), cos=Math.cos(s.yaw);
  s.vx=sin*f.speed+cos*offset.side/dt;
  s.vz=cos*f.speed-sin*offset.side/dt;
  advanceWalker(s,dt);
}
