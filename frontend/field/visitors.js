import {requestedPad,padClearance} from "./flight.js";
import {walkerContacts} from "./movement.js";
import {moorings} from "./places.js";
import {sweepCars,impact,settleParkedCar} from "./car-contact.js";
import {remoteIsland} from "./remote-island.js";
import {mountOutfit} from "./chart-controls.jsx";

export function islandSession(s,onSeat,onLost){
  let saved;
  try{saved=JSON.parse(localStorage.getItem("paradise.explorer"))}catch{/* storage can be blocked */}
  const look=Math.floor(Math.random()*4);
  let custom=!!saved&&typeof saved.name==="string" && Number.isInteger(saved.look)&&saved.look>=0&&saved.look<4;
  s.profile=custom?{name:saved.name.slice(0,22),look:saved.look}:{name:"Explorer "+Math.floor(100+Math.random()*900),look};
  const dialog=document.querySelector("#identity-dialog"),name=document.querySelector("#explorer-name"),
    status=document.querySelector("#presence");
  const outfit=mountOutfit(document.querySelector("#explorer-look"),s.profile.look,look=>setLook(look,false));
  // Characters switch the moment they are picked, from the card or with keys 1 to 4.
  function setLook(look,sync=true){
    if(!(look>=0&&look<4))return;
    custom=true;s.profile={...s.profile,look};
    if(sync)outfit.selectedIndex=look;
    send({type:"profile",...s.profile});try{localStorage.setItem("paradise.explorer",JSON.stringify(s.profile))}catch{/* storage can be blocked */}
  }
  name.value=s.profile.name;
  document.querySelector("#identity").onclick=()=>{document.exitPointerLock?.();if(!dialog.open)dialog.showModal()};
  dialog.addEventListener("click",e=>{
    if(e.target!==dialog)return;
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
  });
  dialog.addEventListener("close",()=>{
    custom=true;
    s.profile={name:name.value.trim().slice(0,22)||"Explorer",look:outfit.selectedIndex};
    send({type:"profile",...s.profile});try{localStorage.setItem("paradise.explorer",JSON.stringify(s.profile))}catch{/* storage can be blocked */}
  });
  // Identifies this page to the island so a dropped connection can pick up its seat again.
  const resume=crypto.randomUUID?.()??String(Math.random()).slice(2)+Date.now();
  let ws,id,ready=false,suspended=false,retry=0,timer,pending=false,nextSend=-1,lastInterval=0,rideStream=false;
  s.visitors=new Map();
  function send(m){if(ws?.readyState===1)ws.send(JSON.stringify(m))}
  const remote=remoteIsland(s);
  s.impacts=[];
  function flash(event){
    s.impacts.push({...event,start:performance.now()/1000});
    if(s.impacts.length>12)s.impacts.shift();
  }
  function showImpact(event){
    // Remote cars and people are drawn a little in the past, so a knock waits
    // until the Jeep visibly reaches the explorer it hit.
    if(event.walker && event.walker===id){if(!s.vehicle)s.knock={...event,received:performance.now()/1000};return}
    const person=event.walker?s.visitors.get(event.walker):null;
    if(!event.walker || !person){flash(event);return}
    setTimeout(()=>{
      if(!person.vehicle)person.stumble={start:performance.now()/1000,twist:event.twist};
      flash(event);
    },220);
  }
  s.landKnock=event=>{
    s.stumble={start:performance.now()/1000,twist:event.twist};
    Object.assign(s,{vx:event.vx,vz:event.vz,vy:event.vy,grounded:false,swimming:false,camp:null,toss:null});
    flash({...event,x:s.x,y:s.y+.85,z:s.z});
  };
  function connect(){
    const url=new URL("/ws/globe",import.meta.env.VITE_MAVERICK_SERVER||location.origin);
    url.protocol=url.protocol==="https:"?"wss:":"ws:";
    const socket=ws=new WebSocket(url);
    ws.onopen=()=>send({type:"join",custom,resume,...s.profile});
    ws.onmessage=e=>{
      if(socket!==ws)return;
      const m=JSON.parse(e.data);
      if(m.type==="welcome"){
        const kept=s.vehicle && m.seat?.vehicle===s.vehicle.id && m.seat.seat===s.seat;
        if(s.vehicle && !kept)onLost();
        s.dial=m.dial??null;
        s.padControl=m.sharedPads?{heard:performance.now()/1000}:null;
        if(!custom){s.profile.look=m.look;outfit.selectedIndex=m.look}
        if(m.seat && !kept)send({type:"leave"});
        rideStream=m.rideStream===true;id=m.id;ready=true;retry=0;pending=false;remote.reset();remote.applyFleet(m.fleet);nextSend=-1;
      }else if(m.type==="rest"){
        if(m.mode==="sit"?!s.camp:!s.sleeping)return;
        Object.assign(s,{x:m.x,y:m.y,z:m.z});
        if(m.full){
          if(s.sleeping)s.first=s.beforeSleep;
          s.sleeping=false;s.camp=null;
        }
      }else if(m.type==="seat"){
        const cancelled=pending==="cancelled";
        pending=false;
        if(cancelled)return;
        if(m.vehicle){
          if(s.flight||s.sleeping||s.camp||s.vehicleStep||s.basketStep){send({type:"leave"});return}
          const v=s.fleet[m.vehicle];remote.forgetVehicle(v.id);
          Object.assign(v,m.state);onSeat(v,m.seat);
          if(s.vehicleStep)transmit();
        }
      }else if(m.type==="ride"){
        remote.receiveRide(m.state,m.time,performance.now()/1000);
      }else if(m.type==="correct" && s.vehicle?.id===m.vehicle){
        Object.assign(s.vehicle,m.state);
      }else if(m.type==="punch"){
        s.onPunch?.(m,id);
      }else if(m.type==="horn"){
        s.onHorn?.(m);
      }else if(m.type==="dial"){
        s.dial=m.hour??null;
      }else if(m.type==="impact"){
        showImpact(m);
      }else if(m.type==="nudge"&&!s.vehicle&&!s.flight){
        const previous={x:s.x,z:s.z};
        s.x=m.x;s.z=m.z;
        walkerContacts(s,previous);
      }else if(m.type==="state"){
        status.textContent=m.players.length===1?"You have the island to yourself":m.players.length+" explorers on the island";
        remote.receive(m,id,performance.now()/1000);
        if(s.padControl){
          s.padControl.heard=performance.now()/1000;
          padClearance(s,m.players.find(p=>p.id===id)?.clearance);
        }
      }
    };
    ws.onclose=()=>{
      if(ws!==socket)return;
      s.padControl=null;
      remote.reset();pushed=null;remote.own(null);ready=false;pending=false;
      // Keep driving through a dropped connection. The room holds the seat
      // for a few seconds and the welcome on reconnect confirms it.
      if(id){
        for(const v of Object.values(s.fleet))v.seats.fill(null);
        if(s.vehicle)s.vehicle.seats[s.seat]="local";
      }
      id=null;status.textContent="Exploring solo · reconnecting";
      if(!suspended)timer=setTimeout(connect,Math.min(15000,1600*2**retry++));
    };
  }
  status.textContent="Joining the island…";connect();
  window.addEventListener("pagehide",()=>{suspended=true;clearTimeout(timer);send({type:"bye"});ws.close()});
  window.addEventListener("pageshow",e=>{if(e.persisted){suspended=false;connect()}});
  function cancelClaim(){
    if(!pending||!ready)return;
    // WebSocket messages are ordered. Release the server seat immediately
    // after the outstanding board/swap and ignore its late answer.
    pending="cancelled";
    send({type:"leave"});
  }
  function claim(v,swap=false){
    if(pending)return;
    if(ready){
      transmit();pending=true;send({type:swap?"swap":"board",vehicle:v.id,animate:!swap});return;
    }
    const seat=swap?1-s.seat:v.seats.indexOf(null);
    if(seat<0||v.seats[seat])return;
    if(swap)v.seats[s.seat]=null;
    v.seats[seat]="local";onSeat(v,seat);
  }
  function transmit(proposal=s.vehicle,captured){
    const now=performance.now()/1000;
    const f=s.flight,step=f?.transfer;
    send({type:"move",pad:requestedPad(s),sampleClock:captured??now,climb:s.vehicleStep?.progress??s.basketStep?.flightView,
      swimPitch:s.swimming?s.swimPitch:undefined,swimLift:s.swimming?s.swimLift:undefined,
      camp:s.camp?{roast:now-s.camp.start,bite:s.camp.bite===null?null:now-s.camp.bite}:undefined,
      toss:s.toss?{key:s.toss.started,age:now-s.toss.started,target:s.toss.target}:undefined,x:s.x,y:s.y,z:s.z,facing:s.facing,speed:s.vehicleStep?.walkSpeed??Math.hypot(s.vx,s.vz),
      bank:f?.bank,nose:f?.nose,spinAngle:f?.roll?.angle??(f?0:undefined),gearDown:f?.gearDown,
      gear:f?.gear,power:f?.power,open:f?.open,parked:s.parked?moorings.indexOf(s.parked):undefined,
      cabin:step?{boarding:step.boarding,x:step.x,z:step.z,start:step.start,height:step.height,progress:step.progress}:undefined,
      mode:s.flight?"jet":s.swimming?"swim":s.sleeping?"sleep":s.camp?"sit":s.grounded?"walk":"jump",
      push:pushed&&s.vehicle&&s.seat===0?(({id,x,y,z,heading,vx,vy,vz,speed,spin,pitch,roll,hold})=>({id,x,y,z,heading,vx,vy,vz,speed,spin,pitch,roll,hold}))(pushed.car):undefined,
      drive:s.vehicle&&s.seat===0?(proposal.kind==="balloon"?{...proposal,burner:!!s.burner}:proposal):undefined});
  }
  let lastImpact=-Infinity,pushed=null;
  function letGo(){pushed=null;remote.own(null)}
  return {claim,cancelClaim,setLook,honk(){send({type:"horn"})},punch(hand){if(ready){transmit();send({type:"punch",hand})}},turnDial(hour){s.dial=hour;send({type:"dial",hour})},sendPose:()=>{if(ready)transmit()},carContact(from,v){
    const hit=sweepCars(from,v,Object.values(s.fleet));
    if(!hit)return;
    if(ready && hit.other.seats.every(seat=>seat==null)){
      // Nobody is driving it: shove it ourselves and tell the island where it rolls.
      const burst=impact(v,hit.other,hit);
      hit.other.recoiling=true;pushed={car:hit.other,until:performance.now()/1000+1};remote.own(hit.other.id);
      if(burst && burst.strength>1)showImpact({...burst,car:v.id,other:hit.other.id});
      return;
    }
    // Submit the unconstrained motion so the Worker can apply one impulse to both owners.
    if(ready && performance.now()-lastImpact>65){transmit(v);lastImpact=performance.now()}
    const burst=impact(v,ready?{...hit.other}:hit.other,hit);
    if(!ready && burst && burst.strength>1)showImpact({...burst,car:v.id,other:hit.other.id});
  },stepParked(dt){
    if(ready){
      if(!pushed)return;
      if(pushed.car.recoiling)settleParkedCar(pushed.car,Object.values(s.fleet),dt);
      if(!pushed.car.recoiling && performance.now()/1000>pushed.until || pushed.car.seats.some(seat=>seat!=null) || !s.driving)letGo();
      return;
    }
    const fleet=Object.values(s.fleet);
    for(const car of fleet)if(car.recoiling)settleParkedCar(car,fleet,dt);
  },release(){
    if(s.vehicle)s.vehicle.seats[s.seat]=null;
    if(pending)cancelClaim();
    else if(ready){transmit();send({type:"leave"})}
  },sample:remote.sample,update(t,physicsTime){
    // A socket can remain open for minutes after connectivity drops.
    // Resume solo flight instead of hovering forever for a lost grant.
    if(s.padControl && (s.flight?.waiting||s.padControl.pending) && t-s.padControl.heard>5){
      s.padControl=null;
      ws.close();
    }
    const sharedJeep=rideStream && s.seat===0 && s.vehicle?.kind==="jeep" && s.vehicle.seats[1];
    const interval=sharedJeep?1/30:.085;
    if(ready && (lastInterval!==interval || t+.0001>=nextSend)){
      if(lastInterval!==interval || t-nextSend>=interval)nextSend=t;
      nextSend+=interval;lastInterval=interval;
      transmit(s.vehicle,sharedJeep?physicsTime:undefined);
    }
  }};
}
