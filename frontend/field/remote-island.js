import {onboardPoint} from "./fleet.js";
import {advanceToss} from "./actions.js";
import {bearingChange,travel,wrap} from "./planet.js";
import {course} from "./places.js";
import {wheelRadius} from "./cycling.js";

const playbackDelay=.18;
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const linear=["open","gear","power","nose","bank","y","pitch","roll","heave","steer","float","speed","throttle","left","right","swimPitch","swimLift","climb"];
const angular=["crank","spinAngle","heading","facing","phase"];

function queuePose(history,time,pose){
  const last=history.at(-1);
  if(last && time<=last.time)return;
  if(last && time-last.time>1)history.length=0;
  history.push({time,pose});
  if(history.length>10)history.shift();
}

// Interpolate and briefly predict along the measured great circle. The
// coordinates here are map metres, so travel uses the sea-level radius.
function alongSurface(from,to,t,out){
  if(t===0||from.x===to.x&&from.z===to.z){
    out.x=from.x;out.z=from.z;
  }else if(t===1){
    out.x=to.x;out.z=to.z;
  }else if(from.z===0&&to.z===0){
    out.x=wrap(from.x+wrap(to.x-from.x)*t);out.z=0;
  }else{
    const {distance,bearing}=course(from,to);
    const p={x:from.x,z:from.z};
    travel(p,distance*t*Math.sin(bearing),distance*t*Math.cos(bearing));
    out.x=p.x;out.z=p.z;
  }
}

function samplePose(history,time,out,lead=0){
  if(!history.length)return;
  while(history.length>(lead?2:1) && history[1].time<=time)history.shift();
  const [a,b]=history;
  const span=b?b.time-a.time:0;
  const u=span?Math.max(0,Math.min(1,(time-a.time)/span)):0;
  // Keep the final pair for short gaps. Very close or stale samples give
  // unreliable velocities, particularly after a collision or a suspended tab.
  const motion=u+(lead && span>=1/120 && span<.25?Math.max(0,Math.min(lead,time-b.time))/span:0);
  const from=a.pose;
  // The jet is anchored to the pad while its pilot walks the last steps.
  // Blending the two origins would drag the whole aircraft across the apron.
  const changingFrame=(from.mode==="jet")!==(b?.pose.mode==="jet");
  const to=changingFrame?from:b?.pose??from;
  if(from.mode){
    out.vehicle=from.vehicle;out.seat=from.seat;out.climb=from.climb;out.mode=from.mode;
    out.gearDown=from.gearDown;out.parked=from.parked;out.clearance=from.clearance;
    out.cabin=from.cabin;
    if(from.cabin&&to.cabin&&from.cabin.boarding===to.cabin.boarding){
      out.cabin={...from.cabin,progress:from.cabin.progress+u*(to.cabin.progress-from.cabin.progress)};
    }
  }
  blendMotion(from,to,out,u,motion,span);
}

// Render the chassis, rider and chase camera at the same instant between
// fixed ticks. Keep collisions and network messages on the simulation pose.
export function driverView(s,previous,alpha){
  if(!s.driving || s.seat!==0 || s.vehicleStep || previous?.id!==s.jeep.id)return s;
  const car=s.jeep;
  if(previous.revision!==car.revision || course(previous,car).distance>1)return s;
  const jeep={...car};
  blendMotion(previous,car,jeep,alpha,alpha,1/60);
  return {...s,...onboardPoint(jeep,0),jeep,vehicle:jeep,fleet:{...s.fleet,[jeep.id]:jeep},
    yaw:s.yaw+angleDelta(car.heading,jeep.heading),facing:jeep.heading,
    frameTurn:(s.frameTurn||0)+bearingChange(car.x,car.z,jeep.x,jeep.z)};
}

function blendMotion(from,to,out,u,motion,span){
  alongSurface(from,to,motion,out);
  for(const k of linear)if(Number.isFinite(from[k]))out[k]=from[k]+((to[k]??from[k])-from[k])*(k==="y"?motion:u);
  const frame=bearingChange(from.x,from.z,to.x,to.z);
  const turn=bearingChange(from.x,from.z,out.x,out.z);
  for(const k of angular){
    if(!Number.isFinite(from[k]))continue;
    const facing=k==="heading"||k==="facing";
    // The chart itself turns at the poles. Blend the steering left after
    // transporting both headings into a single tangent frame.
    let change=angleDelta(from[k],(to[k]??from[k])-(facing?frame:0));
    if(k==="phase"&&(from.kind==="jeep"||from.kind==="bike")){
      // Fast wheels cover more than half a revolution between broadcasts.
      // Use the odometer to choose the right winding of the reported phase.
      const speed=.5*(from.speed+to.speed);
      const expected=speed*span/(from.kind==="bike"?wheelRadius:.42);
      if(Number.isFinite(expected))change=expected+angleDelta(expected,change);
    }
    out[k]=from[k]+change*motion+(facing?turn:0);
  }
}

const rideDelay=.10, rideLead=.12;
const chassis=["y","phase","pitch","roll"];

function samplePassenger(ride,history,desired,now,v){
  const dt=now-(ride.frame??now);
  // Ease changes in the room clock estimate so a newly fast packet cannot
  // move the camera several frames forward in one draw.
  let time=desired;
  if(ride.frame!==undefined && dt<.4){
    const next=ride.time+dt;
    time=next+Math.min(dt*.1,Math.max(-dt*.1,desired-next));
  }
  const {display,error}=ride;
  if(ride.reconcile && dt<.4){
    samplePose(history,ride.time,v,rideLead);
    // Correct in physical metres. A small error across a pole can span
    // half the map in longitude and must not send the camera in a circle.
    const {distance,bearing}=course(v,display);
    error.x=v.x;error.z=v.z;error.distance=distance;error.bearing=bearing;
    error.heading=angleDelta(v.heading+bearingChange(v.x,v.z,display.x,display.z),display.heading);
    for(const k of chassis)error[k]=k==="phase"?angleDelta(v[k],display[k]):display[k]-v[k];
  }
  ride.reconcile=false;
  samplePose(history,time,v,rideLead);
  const decay=dt<.4?Math.exp(-dt/.06):0;
  for(const k of chassis){
    error[k]=(error[k]||0)*decay;
    v[k]+=error[k];display[k]=v[k];
  }
  error.distance=(error.distance||0)*decay;
  error.heading=(error.heading||0)*decay;
  if(error.distance>1e-6){
    const a=error.bearing+bearingChange(error.x,error.z,v.x,v.z);
    const p={x:v.x,z:v.z};
    v.heading+=travel(p,error.distance*Math.sin(a),error.distance*Math.cos(a));
    v.x=p.x;v.z=p.z;
  }
  v.heading+=error.heading;
  display.x=v.x;display.z=v.z;display.heading=v.heading;
  ride.time=time;ride.frame=now;
}


export function remoteIsland(s){
  const tracks=new Map();
  let clockOffset=Infinity,passenger,owned=null;
  const previousRide={};
  function applyVehicle(update,time,direct=false){
    const v=s.fleet[update.id];
    if(!v)return;
    if(v===s.vehicle && s.seat===0 || v.id===owned){v.seats=update.seats;return}
    const stamp=update.sampleTime??time;
    const reset=!Number.isFinite(time) || update.seats[0]!==v.seats[0] || update.revision!==v.revision;
    const track=reset?[]:tracks.get(v.id)??[];
    const last=track.at(-1);
    if(passenger?.id===v.id && (reset || !update.seats[1] || (last && stamp-last.time>1)))passenger=null;
    if(direct && !passenger)passenger={id:v.id,display:{},error:{}};
    if(!reset && last && stamp<=last.time){v.seats=update.seats;return}
    if(passenger?.id===v.id && last && passenger.time>last.time)passenger.reconcile=true;
    if(!reset && !track.length && !direct)queuePose(track,time-.1,{...v});
    const previousHeading=v.heading;
    Object.assign(v,update);
    if(!reset)v.heading=previousHeading;
    if(Number.isFinite(time))queuePose(track,stamp,update);
    tracks.set(v.id,track);
  }
  function applyFleet(fleet,time){
    for(const update of Object.values(fleet))applyVehicle(update,time);
  }
  function receiveRide(update,time,received){
    if(s.seat!==1 || s.vehicle?.id!==update.id || update.kind!=="jeep")return;
    clockOffset=Math.min(clockOffset,received-time);
    applyVehicle(update,time,true);
  }
  function receive(m,id,received){
    const time=m.time??received;
    clockOffset=Math.min(clockOffset,received-time);
    if(Number.isFinite(m.time))s.seaEpoch=-clockOffset;
    applyFleet(m.fleet,time);
    const present=new Set();
    for(const p of m.players){
      if(p.id===id)continue;
      present.add(p.id);
      let visitor=s.visitors.get(p.id);
      if(!visitor){visitor={track:[]};s.visitors.set(p.id,visitor)}
      const previous=visitor.track.at(-1)?.pose;
      const seatChanged=previous?.vehicle!==p.vehicle;
      // Play the last steps outside the vehicle before switching to the walking pose.
      if((seatChanged && previous?.climb===undefined && p.climb===undefined) ||
          Boolean(visitor.camp)!==Boolean(p.camp))visitor.track.length=0;
      const {toss,camp,...state}=p;
      Object.assign(visitor,state);
      queuePose(visitor.track,p.sampleTime??time,p);
      const localTime=stamp=>stamp+clockOffset+playbackDelay;
      visitor.camp=camp?{start:localTime(camp.start),bite:camp.bite===null?null:localTime(camp.bite)}:null;
      if(toss && visitor.lastToss!==toss.key){
        visitor.lastToss=toss.key;
        visitor.thrower={...toss,toss:{target:toss.target,started:localTime(toss.started),released:false}};
      }
    }
    for(const key of s.visitors.keys())if(!present.has(key))s.visitors.delete(key);
  }
  function sample(t){
    const time=t-clockOffset-playbackDelay;
    const ride=s.seat===1?s.vehicle:null,heading=ride?.heading;
    for(const [id,track] of tracks){
      const v=s.fleet[id];
      if(v===s.vehicle && s.seat===0 || id===owned){tracks.delete(id);continue}
      if(passenger?.id===id && v===ride)samplePassenger(passenger,track,t-clockOffset-rideDelay,t,v);
      else samplePose(track,time,v);
    }
    if(ride?.kind==="balloon")s.burner=!!ride.burner;
    if(ride && !s.basketStep && !s.vehicleStep){
      if(previousRide.id===ride.id){
        s.frameTurn=(s.frameTurn||0)+bearingChange(previousRide.x,previousRide.z,ride.x,ride.z);
      }
      Object.assign(previousRide,{id:ride.id,x:ride.x,z:ride.z});
      Object.assign(s,onboardPoint(ride,1));
      s.facing=ride.heading;s.yaw+=angleDelta(heading,ride.heading);
    }else previousRide.id=null;
    for(const p of s.visitors.values()){
      samplePose(p.track,time,p);
      const v=s.fleet[p.vehicle];
      if(v && p.climb===undefined)Object.assign(p,onboardPoint(v,p.seat));
      if(p.thrower?.toss){
        advanceToss(p.thrower,t,s.food,p.id);
        p.toss=p.thrower.toss && t>=p.thrower.toss.started?p.thrower.toss:null;
      }
    }
  }
  function reset(){
    tracks.clear();s.visitors.clear();clockOffset=Infinity;passenger=null;previousRide.id=null;
  }
  function forgetVehicle(id){
    tracks.delete(id);
    if(passenger?.id===id)passenger=null;
  }
  // A parked car being pushed is simulated by the pusher until it settles.
  function own(id){owned=id}
  return {receive,receiveRide,sample,reset,applyFleet,forgetVehicle,own};
}
