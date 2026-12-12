import {onboardPoint} from "./fleet.js";
import {advanceToss} from "./actions.js";
import {wrap} from "./planet.js";

const playbackDelay=.18;
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const linear=["open","gear","power","nose","bank","y","z","pitch","roll","heave","steer","float","speed","throttle","left","right","swimPitch","swimLift","climb"];
const angular=["crank","spinAngle","heading","facing","phase"];

function queuePose(history,time,pose){
  const last=history.at(-1);
  if(last && time<=last.time)return;
  if(last && time-last.time>1)history.length=0;
  history.push({time,pose});
  if(history.length>10)history.shift();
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
    out.gearDown=from.gearDown;out.parked=from.parked;
    out.cabin=from.cabin;
    if(from.cabin&&to.cabin&&from.cabin.boarding===to.cabin.boarding){
      out.cabin={...from.cabin,progress:from.cabin.progress+u*(to.cabin.progress-from.cabin.progress)};
    }
  }
  out.x=wrap(from.x+wrap(to.x-from.x)*motion);
  for(const k of linear)if(Number.isFinite(from[k]))out[k]=from[k]+((to[k]??from[k])-from[k])*(k==="y"||k==="z"?motion:u);
  for(const k of angular)if(Number.isFinite(from[k]))out[k]=from[k]+angleDelta(from[k],to[k]??from[k])*motion;
}

const rideDelay=.10, rideLead=.12;
const chassis=["x","y","z","heading","phase","pitch","roll"];
function difference(key,from,to){
  if(key==="x")return wrap(to-from);
  return key==="heading"||key==="phase"?angleDelta(from,to):to-from;
}

function samplePassenger(ride,history,desired,now,v){
  const dt=now-(ride.frame??now);
  // Ease changes in the room clock estimate so a newly fast packet cannot
  // move the camera several frames forward in one draw.
  let time=desired;
  if(ride.frame!==undefined && dt<.4){
    const next=ride.time+dt;
    time=next+Math.min(dt*.1,Math.max(-dt*.1,desired-next));
  }
  if(ride.reconcile && dt<.4){
    samplePose(history,ride.time,v,rideLead);
    for(const k of chassis)ride.error[k]=difference(k,v[k],ride.display[k]);
  }
  ride.reconcile=false;
  samplePose(history,time,v,rideLead);
  const decay=Math.exp(-dt/.06);
  for(const k of chassis){
    ride.error[k]=(ride.error[k]||0)*decay;
    v[k]+=ride.error[k];ride.display[k]=v[k];
  }
  v.x=wrap(v.x);
  ride.time=time;ride.frame=now;
}


export function remoteIsland(s){
  const tracks=new Map();
  let clockOffset=Infinity,passenger,owned=null;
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
      Object.assign(s,onboardPoint(ride,1));
      s.facing=ride.heading;s.yaw+=angleDelta(heading,ride.heading);
    }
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
    tracks.clear();s.visitors.clear();clockOffset=Infinity;passenger=null;
  }
  function forgetVehicle(id){
    tracks.delete(id);
    if(passenger?.id===id)passenger=null;
  }
  // A parked car being pushed is simulated by the pusher until it settles.
  function own(id){owned=id}
  return {receive,receiveRide,sample,reset,applyFleet,forgetVehicle,own};
}
