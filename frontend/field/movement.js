import {jetContact} from "./jet-transfer.js";
import {bikeContact,pedal,cycleInput,followCycle} from "./cycling.js";
import {habitatTime,oceanTime,waveHeight} from "./waves.js";
// One fixed physics tick for the explorer: on foot, swimming, or at the
// controls of a Jeep, rowboat or balloon.
import {drive,jeepContact} from "./driving.js";
import {onboardPoint,separate} from "./fleet.js";
import {startVehicleStep,advanceVehicleStep,advanceBasketStep,advanceToss,tossFlight} from "./actions.js";
import {resolveJellyfish} from "./reef.js";
import {flyRoute} from "./navigation.js";
import {moorings,campSeat,jettyFloor,plotPoint,insideHouse,resolveBalloon,resolveBody,roomPoint,course} from "./places.js";
import { radius,advanceWalker,transportView,bearingChange,rotateVelocity } from "./planet.js";
import { row, resolveHull } from "./rowing.js";
import { ground, balloonStep } from "./island.js";

const limit = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Keep footsteps on the run of the stairs without jolting a first-person
// camera by a whole riser. The ceiling applies only below the upper deck.
export function roomLimits(room,s,limits){
  const [x,z,up]=roomPoint(room,s.x,s.z);
  const level=radius+ground(room.x,room.z);
  const high=(s.y+radius)*up-level;
  const rise=y=>(level+y)/up-radius;
  const stairs=x< -2.88&&z>=-3.04&&z<2.82;
  const upper=high>2.81;
  if(stairs){
    const f=limit((z+3.04)/5.72,0,1);
    limits.floor=Math.max(limits.floor,rise(.07+3.19*f));
  }else if(upper){
    limits.floor=Math.max(limits.floor,rise(3.26));
  }else{
    if(z> -4.57)limits.floor=Math.max(limits.floor,rise(.07));
    let soffit=Math.abs(z+4.46)<.32?2.133:2.908;
    if(Math.hypot(x-.35,z-1.42)<.43)soffit=2.365;
    if(x>=-2.88||z>=2.82||z< -4.44)limits.ceiling=Math.min(limits.ceiling,rise(soffit)-1.78);
  }
  if(upper||stairs){
    const roof=Math.abs(z+4.46)<.32?5.39:7.88-.389*Math.abs(x);
    limits.ceiling=Math.min(limits.ceiling,rise(roof)-1.78);
  }
}

export function createStep({s,keys,stick,touch,session,exitVehicle,dazed}){
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
function advanceBoat(forward,side,dt,time){
  const b=s.boat,before={x:b.x,z:b.z,heading:b.heading};
  const turn=row(b,forward,side,dt,time);
  const touches=p=>course(b,p).distance<2.35 && course(b,p).distance<course(before,p).distance;
  if(Object.values(s.fleet).some(v=>v!==b&&v.kind!=="balloon"&&Math.abs(v.y-b.heave)<2&&touches(v)) ||
     [...s.visitors.values()].some(p=>p.vehicle!==b.id&&Math.abs(p.y)<2&&touches(p))){
    // Hulls bump and bounce apart rather than stopping dead.
    const hit=Math.abs(b.speed);
    Object.assign(b,before,{speed:-.3*b.speed,spin:-.3*b.spin,bump:hit>.6?hit:0});
  }else{
    transportView(s,turn);
    s.yaw+=b.heading-before.heading-turn;
    s.facing=b.heading;
  }
}
function step(dt, t) {
  session.stepParked(dt);
  if(s.knock){
    // Fall when the Jeep that hit us is drawn alongside, not before it arrives.
    const car=s.fleet[s.knock.car],waited=performance.now()/1000-s.knock.received;
    if(s.vehicle)s.knock=null;
    else if(!car || course(s,car).distance<3.4 || waited>.45){const k=s.knock;s.knock=null;s.landKnock(k)}
  }
  // Knocked down, the explorer lies still for a moment and then gets back up.
  if(s.stumble && t-s.stumble.start>1.75)s.stumble=null;
  if(s.vehicleStep){
    if(s.rowing)advanceBoat(0,0,dt,oceanTime(s,t));
    if(advanceVehicleStep(s,dt,oceanTime(s,t))){
      if(!s.vehicleStep.boarding)exitVehicle(false,true);
      else s.vehicleStep=null;
    }
    return;
  }
  if(s.basketStep){
    const leaving=!s.basketStep.boarding;
    advanceBasketStep(s,dt);
    if(leaving&&!s.basketStep){session.release();s.vehicle=null;s.seat=-1}
    return;
  }
  if(s.toss)advanceToss(s,t);
  for(const food of s.food){
    if(!food.landed && t-food.born>=tossFlight)food.landed=true;
  }
  s.food=s.food.filter(food=>t-food.born<17);
  if(s.camp){
    if(keys.has("KeyW")||keys.has("KeyA")||keys.has("KeyS")||keys.has("KeyD")||Math.hypot(stick.x,stick.y)>.2)leaveCamp();
    return;
  }
  if(s.sleeping)return;
  const arrowX = axis("ArrowRight", "ArrowLeft"),
    arrowY = axis("ArrowUp", "ArrowDown");
  s.yaw += arrowX * 3.9 * dt;
  s.pitch = limit(s.pitch + arrowY * 2.1 * dt, -1.35, 1.35);
  const forward = s.toss || s.stumble || dazed() ? 0 : stick.engaged ? stick.y : axis("KeyW", "KeyS");
  const side = s.toss || s.stumble || dazed() ? 0 : stick.engaged ? stick.x : axis("KeyD", "KeyA");
  const bearing = stick.engaged ? stick.heading + (s.frameTurn || 0) : s.yaw;
  const rise = keys.has("Space") || stick.lift > .12;
  const sink = keys.has("ShiftLeft") || keys.has("ShiftRight") || stick.lift < -.12;
  if(s.vehicle && s.seat===1){
    Object.assign(s,onboardPoint(s.vehicle,1));s.facing=s.vehicle.heading;
    return;
  }
  if(s.cycling){
    const bike=s.bike, before={x:bike.x,z:bike.z,heading:bike.heading};
    const control=stick.engaged?cycleInput(stick):{forward,turn:side};
    const brake=rise||s.dismounting||touch.matches&&!stick.engaged&&!forward&&!side;
    pedal(bike,control.forward,s.dismounting?0:control.turn,brake,dt,oceanTime(s,t),Object.values(s.fleet),s.visitors);
    followCycle(s,before,dt,arrowX||arrowY);
    Object.assign(s,onboardPoint(bike,0),{facing:bike.heading});
    if(s.dismounting&&!bike.speed){
      s.dismounting=false;
      startVehicleStep(s,false);
    }
    return;
  }
  if(s.driving){
    const obstacle=body=>{
      for(const v of Object.values(s.fleet))if(v.kind!=="jeep" && Math.abs(v.y-body.y)<2 && course(v,body).distance<1.15)return true;
      return false;
    };
    const before={...s.jeep};
    drive(s.jeep,forward,side,rise||(touch.matches&&!stick.engaged&&!forward),dt,obstacle,oceanTime(s,t));
    session.carContact(before,s.jeep);
    s.yaw+=s.jeep.heading-before.heading;
    Object.assign(s,onboardPoint(s.jeep,s.seat),{facing:s.jeep.heading});
    return;
  }
  if (s.rowing) {
    advanceBoat(forward,side,dt,oceanTime(s,t));
    Object.assign(s, {
      x: s.boat.x,
      z: s.boat.z,
      y: s.boat.heave,
      swimming: false,
    });
    return;
  }
  if (s.riding) {
    const b = s.balloon;
    const before={x:b.x,y:b.y,z:b.z};
    if (rise || sink) s.route = null;
    if(s.route){flyRoute(s,dt);avoidBalloons(b,before);Object.assign(s,onboardPoint(b,s.seat));return}
    const blend = 1 - Math.exp(-dt * 1.5),
      mag = 6 / Math.max(1, Math.hypot(side, forward));
    b.vx =
      (b.vx || 0) +
      ((forward * Math.sin(bearing) + side * Math.cos(bearing)) * mag -
        (b.vx || 0)) *
        blend;
    b.vz =
      (b.vz || 0) +
      ((forward * Math.cos(bearing) - side * Math.sin(bearing)) * mag -
        (b.vz || 0)) *
        blend;
    s.burner = rise && b.y < 78;
    if(sink)s.burner=false;
    const turn = balloonStep(
      b,
      s.burner,
      sink,
      dt,
      t,
    );
    if(sink)s.burner=!!b.autoBurn;
    if(!avoidBalloons(b,before))transportView(s,turn);
    if (b.y > 68) b.temp = Math.min(b.temp, 353 - (b.y - 68) * 1.2);
    Object.assign(s,onboardPoint(b,s.seat));
    return;
  }
  const swim = s.swimming;
  const inside=!swim&&insideHouse(s.x,s.z);
  const speed = (swim ? 4.2 : inside ? 4.24 : 8) / Math.max(1, Math.hypot(forward, side));
  const blend = 1 - Math.exp(-dt * (s.stumble || dazed() ? (s.grounded ? 3 : .9) : swim ? 1.3 : inside ? 14 : 10));
  s.vx +=
    ((forward * Math.sin(bearing) + side * Math.cos(bearing)) * speed - s.vx) *
    blend;
  s.vz +=
    ((forward * Math.cos(bearing) - side * Math.sin(bearing)) * speed - s.vz) *
    blend;
  advanceWalker(s,dt);
  const preX=s.x,preZ=s.z;
  const contact=resolveBody(s);
  for(const v of Object.values(s.fleet)){
    if(v.kind==="jeep")jeepContact(s,v);
    else if(v.kind==="boat")resolveHull(s,v);
    else if(v.kind==="bike")bikeContact(s,v);
    else resolveBalloon(s,v);
  }
  jetContact(s,s.parked);
  for(const peer of s.visitors.values()){
    if(peer.mode!=="jet")separate(s,peer,.58);
    if(peer.parked!==undefined)jetContact(s,moorings[peer.parked]);
  }

  if(preX!==s.x||preZ!==s.z){
    const angle=bearingChange(preX,preZ,s.x,s.z);
    transportView(s,angle);rotateVelocity(s,angle);
  }
  const room=insideHouse(s.x,s.z);
  if(room)roomLimits(room,s,contact);
  const floor=Math.max(contact.floor,jettyFloor(s.x,s.z),ground(s.x,s.z));
  const surface=waveHeight(s.x,s.z,oceanTime(s,t),-floor);
  // Follow the moving surface while treading. Deep dives stay independent of
  // the chop above. Clamp the velocity for respawns and network clock changes.
  const change=limit(surface-(s.surface??surface),-4*dt,4*dt);
  s.surface=surface;
  s.swimming = floor < surface-(s.swimming?.64:.78) && (s.swimming || s.y < surface-.34);
  if (s.swimming) {
    s.grounded = false;
    s.y+=change*limit((s.y-surface+2.7)/1.05,0,1);
    const submerged = limit((surface-s.y)/1.58,0,1);
    const thrust =
      Number(rise) - Number(sink);
    s.vy +=
      (11.7 * submerged -
        9.81 +
        thrust * 5.8 -
        1.4 * s.vy -
        0.7 * s.vy * Math.abs(s.vy)) *
      dt;
    // At the surface the head clears the water; keep buoyancy active under it.
    s.y = Math.max(floor, Math.min(surface-.72, s.y + s.vy * dt));
    if(s.y>=surface-.72)s.vy=Math.min(0,s.vy);
    if (s.y === floor) s.vy = Math.max(0, s.vy);
    const speed=Math.hypot(s.vx,s.vz);
    if(speed>.25){
      const angle=Math.atan2(s.vx,s.vz)-s.facing;
      s.facing+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*16));
    }
    const target=limit((speed-.15)/2,0,1);
    s.swimExtension=(s.swimExtension||0)+(target-(s.swimExtension||0))*(1-Math.exp(-dt*4));
    const tilt=limit(Math.atan2(-s.vy,Math.max(.8,speed)),-.55,.8);
    s.swimPitch=.12+(1.32+tilt)*s.swimExtension;
    s.swimLift=.03+1.03*s.swimExtension;
    resolveJellyfish(s,habitatTime(s,t));
    s.y=Math.max(s.y,ground(s.x,s.z));
  } else {
    s.swimExtension=s.swimPitch=s.swimLift=0;
    if (s.grounded && s.vy <= 0 && floor >= s.y - .28) s.y = floor;
    s.vy -= 26 * dt;
    s.y += s.vy * dt;
    if(s.vy>0 && s.y>contact.ceiling){s.y=contact.ceiling; s.vy=0}
    s.grounded = s.y <= floor;
    if (s.grounded) {
      s.y = floor;
      s.vy = 0;
    }
  }
}
function avoidBalloons(b,before){
  for(const other of Object.values(s.fleet)){
    if(other===b||other.kind!=="balloon")continue;
    const gap=p=>Math.hypot(course(p,other).distance*(1+Math.max(0,p.y)/radius),(p.y-other.y)*.85);
    if(gap(b)<7.2 && gap(b)<gap(before)){
      // Envelopes bump: reflect the approaching velocity with a soft, fabric-like restitution.
      const q=course(other,b),ny=(b.y-other.y)/7.2,nx=Math.sin(q.bearing),nz=Math.cos(q.bearing),n=Math.hypot(nx,ny,nz)||1;
      const closing=((b.vx||0)*nx+b.vy*ny+(b.vz||0)*nz)/n;
      if(closing<0){const j=-1.3*closing/n;b.vx=(b.vx||0)+j*nx;b.vy+=j*ny;b.vz=(b.vz||0)+j*nz;if(-closing>.5)b.bump=-closing}
      Object.assign(b,{x:before.x,y:before.y,z:before.z});s.route=null;return true;
    }
  }
  return false;
}
function leaveCamp(){
  Object.assign(s,plotPoint(campSeat,0,-.72),{camp:null});
  s.y=ground(s.x,s.z);
}
return step;
}
