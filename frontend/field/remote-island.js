import {onboardPoint} from "./fleet.js";
import {advanceToss} from "./actions.js";
import {wrap} from "./planet.js";

const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
// Paths through several samples use curves, so a turn reads as one arc rather
// than straight segments with a kink at every packet.
const curved={x:(a,b)=>wrap(b-a),y:(a,b)=>b-a,z:(a,b)=>b-a,heading:angleDelta,facing:angleDelta};
const linear=["y","z","pitch","roll","heave","steer","float","speed","throttle","left","right","swimPitch","swimLift","climb"];
const angular=["heading","facing","phase"];

function queuePose(history,time,pose){
  const last=history.at(-1);
  if(last && time<=last.time)return;
  if(last && time-last.time>1)history.length=0;
  history.push({time,pose});
  if(history.length>10)history.shift();
}

function samplePose(history,time,out,lead=0){
  if(!history.length)return;
  let i=0;
  while(i+1<history.length && history[i+1].time<=time)i++;
  if(lead)i=Math.max(0,Math.min(i,history.length-2));
  // Keep one sample behind the current pair for the curve's entry tangent.
  if(i>1){history.splice(0,i-1);i=1}
  const a=history[i],b=history[i+1],prev=history[i-1],next=history[i+2];
  const span=b?b.time-a.time:0;
  const u=span?Math.max(0,Math.min(1,(time-a.time)/span)):0;
  // Keep the final pair for short gaps. Very close or stale samples give
  // unreliable velocities, particularly after a collision or a suspended tab.
  const motion=u+(lead && span>=1/120 && span<.25?Math.max(0,Math.min(lead,time-b.time))/span:0);
  const from=a.pose,to=b?.pose??from;
  if(from.mode){out.vehicle=from.vehicle;out.seat=from.seat;out.climb=from.climb;out.mode=from.mode}
  out.x=wrap(from.x+wrap(to.x-from.x)*motion);
  for(const k of linear)if(Number.isFinite(from[k]))out[k]=from[k]+((to[k]??from[k])-from[k])*(k==="y"||k==="z"?motion:u);
  for(const k of angular)if(Number.isFinite(from[k]))out[k]=from[k]+angleDelta(from[k],to[k]??from[k])*motion;
  if(!b || motion!==u || span<1/120)return;
  // Cubic Hermite between a and b, with tangents taken across each neighbour.
  // Neighbours from a different mode or after a long gap fall back to the chord.
  const usable=n=>n && n.time-a.time<.6 && a.time-n.time<.6 && n.pose.mode===from.mode && n.pose.vehicle===from.vehicle;
  const u2=u*u,u3=u2*u,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
  for(const [k,delta] of Object.entries(curved)){
    if(!Number.isFinite(from[k])||!Number.isFinite(to[k]))continue;
    const chord=delta(from[k],to[k]);
    const enter=usable(prev)&&Number.isFinite(prev.pose[k])?(chord-delta(from[k],prev.pose[k]))/(b.time-prev.time)*span:chord;
    const leave=usable(next)&&Number.isFinite(next.pose[k])?delta(from[k],next.pose[k])/(next.time-a.time)*span:chord;
    const offset=h10*enter+h01*chord+h11*leave;
    out[k]=k==="x"?wrap(from[k]+offset):from[k]+offset;
  }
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
  let clockOffset=Infinity,passenger;
  // Play remote motion just far enough behind to always hold the next sample.
  // The delay follows the measured packet spacing and lateness, changing slowly
  // so speeding up or slowing down the replay is never visible.
  let delay=.16,target=.16,late=0,spacing=.1,lastState=null,lastFrame=null,adapting=false;
  function observe(stamp,received){
    if(!Number.isFinite(stamp))return;
    late=Math.max(late,received-clockOffset-stamp);
  }
  function applyVehicle(update,time,direct=false){
    const v=s.fleet[update.id];
    if(!v)return;
    if(v===s.vehicle && s.seat===0){v.seats=update.seats;return}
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
    if(lastState!==null && time>lastState && time-lastState<1)spacing+=(time-lastState-spacing)*.1;
    lastState=time;
    for(const update of Object.values(m.fleet))observe(update.sampleTime,received);
    for(const p of m.players)if(p.id!==id)observe(p.sampleTime??time,received);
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
      const localTime=stamp=>stamp+clockOffset+delay;
      visitor.camp=camp?{start:localTime(camp.start),bite:camp.bite===null?null:localTime(camp.bite)}:null;
      if(toss && visitor.lastToss!==toss.key){
        visitor.lastToss=toss.key;
        visitor.thrower={...toss,toss:{target:toss.target,started:localTime(toss.started),released:false}};
      }
    }
    for(const key of s.visitors.keys())if(!present.has(key))s.visitors.delete(key);
  }
  function sample(t){
    const dt=lastFrame===null?0:Math.min(.1,Math.max(0,t-lastFrame));lastFrame=t;
    target=Math.max(.07,Math.min(.4,late+spacing+.025));
    // Lateness decays over a few seconds, so one slow packet does not hold the delay up.
    late=Math.max(0,late-dt*.012);
    // Hold the replay rate steady unless the connection has clearly changed.
    if(Math.abs(target-delay)>.02)adapting=true;
    if(adapting){
      // Ease toward the target, so the replay speed never changes in a step.
      delay+=Math.max(-dt*.04,Math.min(dt*.06,(target-delay)*dt*.8));
      if(Math.abs(target-delay)<.004)adapting=false;
    }
    const time=t-clockOffset-delay;
    const ride=s.seat===1?s.vehicle:null,heading=ride?.heading;
    for(const [id,track] of tracks){
      const v=s.fleet[id];
      if(v===s.vehicle && s.seat===0){tracks.delete(id);continue}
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
    delay=target=.16;late=0;spacing=.1;lastState=lastFrame=null;adapting=false;
  }
  function forgetVehicle(id){
    tracks.delete(id);
    if(passenger?.id===id)passenger=null;
  }
  return {receive,receiveRide,sample,reset,applyFleet,forgetVehicle};
}
