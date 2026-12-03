import {onboardPoint} from "./fleet.js";
import {advanceToss} from "./actions.js";
// Room samples arrive at 10 Hz. Play between two known poses on a common
// timeline so everyone in a vehicle follows the same chassis on every frame.
import {wrap} from "./planet.js";

const playbackDelay=.18;
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const linear=["y","z","pitch","roll","heave","steer","float","speed","throttle","left","right","swimPitch","swimLift","climb"];
const angular=["heading","facing","phase"];

function queuePose(history,time,pose){
  const last=history.at(-1);
  if(last && time<=last.time)return;
  if(last && time-last.time>1)history.length=0;
  history.push({time,pose});
  if(history.length>10)history.shift();
}

function samplePose(history,time,out){
  if(!history.length)return;
  while(history.length>1 && history[1].time<=time)history.shift();
  const [a,b]=history;
  const u=b?Math.max(0,(time-a.time)/(b.time-a.time)):0;
  const from=a.pose,to=b?.pose??from;
  if(from.mode){out.climb=from.climb;out.mode=from.mode}
  out.x=wrap(from.x+wrap(to.x-from.x)*u);
  for(const k of linear)if(Number.isFinite(from[k]))out[k]=from[k]+((to[k]??from[k])-from[k])*u;
  for(const k of angular)if(Number.isFinite(from[k]))out[k]=from[k]+angleDelta(from[k],to[k]??from[k])*u;
}


export function remoteIsland(s){
  const tracks=new Map();
  let clockOffset=Infinity;
  function applyFleet(fleet,time){
    for(const update of Object.values(fleet)){
      const v=s.fleet[update.id];
      if(!v)continue;
      if(v===s.vehicle && s.seat===0){v.seats=update.seats;continue}
      const reset=!Number.isFinite(time) || update.seats[0]!==v.seats[0] || update.revision!==v.revision;
      const track=reset?[]:tracks.get(v.id)??[];
      if(!reset && !track.length)queuePose(track,time-.1,{...v});
      const previousHeading=v.heading;
      Object.assign(v,update);
      // Apply the camera turn when sampling the chassis, once per drawn frame.
      if(!reset)v.heading=previousHeading;
      if(Number.isFinite(time))queuePose(track,update.sampleTime??time,update);
      tracks.set(v.id,track);
    }
  }
  function receive(m,id,received){
    const time=m.time??received;
    clockOffset=Math.min(clockOffset,received-time);
    applyFleet(m.fleet,time);
    const present=new Set();
    for(const p of m.players){
      if(p.id===id)continue;
      present.add(p.id);
      let visitor=s.visitors.get(p.id);
      if(!visitor){visitor={track:[]};s.visitors.set(p.id,visitor)}
      if(visitor.vehicle!==p.vehicle || Boolean(visitor.camp)!==Boolean(p.camp))visitor.track.length=0;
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
      if(v===s.vehicle && s.seat===0){tracks.delete(id);continue}
      samplePose(track,time,v);
    }
    if(ride?.kind==="balloon")s.burner=!!ride.burner;
    if(ride && !s.basketStep){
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
    tracks.clear();s.visitors.clear();clockOffset=Infinity;
  }
  return {receive,sample,reset,applyFleet,forgetVehicle:id=>tracks.delete(id)};
}
