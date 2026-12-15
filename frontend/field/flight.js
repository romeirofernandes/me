import {wheelPoint} from "./driving.js";
import { ground } from "./island.js";
import { course, moorings, plotPoint, roomPoint } from "./places.js";
import { advanceWalker, bearingChange, radius } from "./planet.js";
import {advanceStep, cabinStep, gearHeight, jetHeading, jetContact} from "./jet-transfer.js";

const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const ease = (x, target, rate, dt) => x + (target-x)*(1-Math.exp(-rate*dt));
const angle = x => Math.atan2(Math.sin(x), Math.cos(x));
const tau = Math.PI*2;
export {gearHeight};
export const rollDuration = 1.52;
export const rollAngle = f => f.roll?.angle ?? 0;

export function padHeight(s){
  const height=Math.max(0,s.y-s.flight.final.floor);
  return height<5?height.toFixed(1):String(Math.ceil(height));
}

export function nearestPad(s) {
  return moorings.reduce((a,b) => course(s,a).distance < course(s,b).distance ? a : b);
}

// Pad reservations serialize pilots, but other explorers can still cross
// the apron. Check the actual parked wing and fuselage footprint.
function occupiedPad(s,pad){
  for(const p of s.visitors?.values()??[]){
    if(!p.vehicle&&p.mode!=="jet"&&jetContact(p,pad,.34,false))return true;
  }
  for(const v of Object.values(s.fleet||{})){
    if(Math.abs(pad.z-v.z)>6||course(v,pad).distance>6)continue;
    if(v.kind==="jeep"||v.kind==="bike"){
      const car=v.kind==="jeep", reach=car?1.1:.59;
      for(const length of [-reach,0,reach]){
        const p={...wheelPoint(v,0,length),y:v.y};
        if(jetContact(p,pad,car?1.2:.35,false))return true;
      }
    }else if(jetContact(v,pad,1.12,false))return true;
  }
  return false;
}

export function canLaunch(s) {
  return !s.flight && s.grounded && !s.vehicle && !s.camp && !s.swimming &&
    !s.sleeping && !s.toss && !s.stumble && !s.basketStep && !s.vehicleStep &&
    course(s,nearestPad(s)).distance < 4.8 && !occupiedPad(s,nearestPad(s));
}

// Old rooms and solo play need no round trip. In a shared room the
// explorer stays on foot until the pad is actually theirs to use.
export function requestLaunch(s){
  if(!canLaunch(s))return;
  if(!s.padControl)return launch(s);
  s.padControl.pending=s.padControl.pending?null:nearestPad(s);
}

export function requestedPad(s){
  if(!s.padControl)return;
  const f=s.flight;
  let pad;
  if(s.padControl.paused && !(f?.final||f?.transfer||f?.departing))return;
  if(!f)pad=s.padControl.pending;
  else if(f.transfer)pad=f.transfer.pad;
  else if(f.departing && s.y-ground(s.x,s.z)<5)pad=nearestPad(s);
  else if(!f.departing && !f.roll && f.target && course(s,f.target).distance<=20)pad=f.target;
  if(pad)return moorings.indexOf(pad);
}

export function padClearance(s,index){
  if(!s.padControl)return;
  const pad=s.padControl.pending;
  s.padControl.granted=moorings[index];
  if(!pad)return;
  if(s.padControl.paused||!canLaunch(s)||nearestPad(s)!==pad)s.padControl.pending=null;
  else if(s.padControl.granted===pad){
    s.padControl.pending=null;
    launch(s);
  }
}

export function launch(s, airborne = false) {
  const pad = nearestPad(s);
  const start = airborne ? {x:-23,z:-31,y:27} : {x:pad.x,z:pad.z,y:ground(pad.x,pad.z)+gearHeight};
  const yaw = airborne ? course(start,moorings[0]).bearing : jetHeading(pad);
  const transfer=airborne?null:cabinStep(s,pad,true);
  const frameTurn=airborne?0:(s.frameTurn||0)+bearingChange(s.x,s.z,pad.x,pad.z);
  Object.assign(s,start,{yaw,facing:yaw,first:false,pitch:0,zoom:0,grounded:false,
    vx:0,vy:0,vz:0,frameTurn,route:null,marker:null,trail:[],parked:null,
    flight:{speed:airborne?9:0,bank:0,nose:0,climb:0,turn:0,look:0,roll:null,
      gearDown:!airborne,gear:airborne?0:1,open:0,transfer,viewSide:transfer?.side??0,
      power:airborne?.49:0,departing:false,target:null}});
}

export function approach(s, pad) {
  const f=s.flight;
  if (!f || f.transfer || !moorings.includes(pad) || pad===f.target) return;
  Object.assign(f,{target:pad,final:null,waiting:false,departing:s.y<22 && course(s,pad).distance>4,look:0});
  s.zoom=0;
  s.pitch=0;
}

export function goAround(s) {
  const f=s.flight;
  if(f && !f.transfer)Object.assign(f,{target:null,final:null,waiting:false,departing:s.y<22,look:0});
}

export function canRoll(f) {
  return !!f && !f.transfer && !f.target && !f.roll && !f.departing && !f.gearDown && f.speed>=6;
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

const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};

// Ease out of forward flight in the pad's tangent plane. Preserve forward
// velocity at entry, fade it before the flare, then settle on the wheels.
function startFinal(s,distance,bearing){
  const f=s.flight,pad=f.target,[east,north]=roomPoint(pad,s.x,s.z);
  const floor=ground(pad.x,pad.z)+gearHeight;
  const duration=Math.max(3.44,(s.y-floor)*1.5/8.7);
  const yaw=s.yaw+bearingChange(s.x,s.z,pad.x,pad.z);
  const forward=f.speed*Math.max(0,Math.cos(s.yaw-bearing));
  const lead=clamp(forward*duration*.78/(Math.max(.01,distance)*(1+s.y/radius)),0,2.85);
  // A second approach can start halfway through a go-around. Keep the
  // struts and the camera where they were when the pilot changed course.
  f.final={start:s.y,bank:f.bank,nose:f.nose,thrust:f.power,yaw,gear:f.gear,
    view:f.viewSide,side:cabinStep(s,pad,false).side,
    turn:angle(jetHeading(pad)-yaw),east,north,lead,floor,duration,elapsed:0};
  f.turn=f.look=0;
}

function settle(s,dt){
  const f=s.flight,q=f.final,pad=f.target;
  q.elapsed+=dt;
  const u=Math.min(1,q.elapsed/q.duration),t=Math.min(1,u/.78);
  const remaining=1-smooth(t)-q.lead*t*(1-t)**2;
  const next=plotPoint(pad,q.east*remaining,q.north*remaining);
  const {distance,bearing}=course(s,next);
  const change=bearingChange(s.x,s.z,next.x,next.z);
  const y=q.start+(q.floor-q.start)*smooth(u);
  s.frameTurn=(s.frameTurn||0)+change;
  s.x=next.x;s.z=next.z;
  s.yaw=s.facing=q.yaw+q.turn*smooth((u-.03)/.84)+bearingChange(pad.x,pad.z,next.x,next.z);
  f.speed=distance*(1+y/radius)/dt;
  s.vx=f.speed*Math.sin(bearing+change);
  s.vz=f.speed*Math.cos(bearing+change);
  s.vy=f.climb=(y-s.y)/dt;
  s.y=y;
  f.bank=q.bank*(1-smooth(u/.46));
  f.nose=q.nose*(1-smooth(u/.44))+.079*smooth(u/.51)*(1-smooth((u-.57)/.39));
  f.power=q.thrust*(1-smooth(u/.61))+.188*smooth(u/.48)*(1-smooth((u-.63)/.37));
  f.gear=q.gear+(1-q.gear)*smooth((u-.27)/.37);
  f.viewSide=q.view+(q.side-q.view)*clamp((u-.14)/.76,0,1);
  f.gearDown=f.gear>.5;
  if(u<1)return;
  Object.assign(s,{x:pad.x,z:pad.z,y:q.floor,yaw:jetHeading(pad),facing:jetHeading(pad),
    vy:0,vx:0,vz:0,first:false,pitch:0,zoom:0});
  Object.assign(f,{target:null,final:null,climb:0,speed:0,transfer:cabinStep(s,pad,false)});
  f.transfer.viewFrom=f.viewSide;
}

export function stepFlight(s, keys, stick, dt) {
  const f=s.flight;
  if(f.transfer)return advanceStep(s,dt);
  if(f.final){
    if(!occupiedPad(s,f.target))return settle(s,dt);
    // A late crossing cancels the flare. Climb vertically, retaining
    // the destination so the pilot can retry without another command.
    Object.assign(f,{final:null,waiting:true,departing:true,climb:0,speed:0});
  }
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
    const clear=(!s.padControl||s.padControl.granted===pad) && (distance>14||!occupiedPad(s,pad));
    if(distance<=11&&clear){
      f.waiting=false;
      startFinal(s,distance,bearing);
      return settle(s,dt);
    }
    // Bleed off speed before reaching a busy pad. A new clearance can
    // carry that remaining forward velocity into the normal flare.
    const delta=angle(bearing-s.yaw);
    f.waiting=!clear && distance<14;
    yawRate=f.waiting && distance<1?0:clamp(delta*4,-1.65,1.65);
    speed=Math.min(21,distance*1.02,clear?Infinity:Math.max(0,distance-10)*2.7)*Math.max(0,Math.cos(delta))**3;
    altitude=29;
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
  // Let the tyres unload before folding. Fade back to the chase camera
  // along the same arc for a takeoff, a go-around or a change of pad.
  if(f.gear>0&&s.y-ground(s.x,s.z)>gearHeight+.24)f.gear=Math.max(0,f.gear-dt*1.23);
  f.viewSide=Math.sign(f.viewSide)*Math.max(0,Math.abs(f.viewSide)-dt*.57);
  f.gearDown=f.gear>.5;
  f.power=ease(f.power,f.departing?.43:.066+.934*f.speed/20,4.6,dt);
  const sin=Math.sin(s.yaw), cos=Math.cos(s.yaw);
  s.vx=sin*f.speed+cos*offset.side/dt;
  s.vz=cos*f.speed-sin*offset.side/dt;
  advanceWalker(s,dt);
}
