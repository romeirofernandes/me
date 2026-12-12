import {available,restingArea} from "../../frontend/field/resting.js";
import {validCycleMove,parkCycle} from "../../frontend/field/cycling.js";
import {parkJeep,sweepsLandingPost} from "../../frontend/field/driving.js";
import {sweepCars,impact,pedestrianShove,settleParkedCar} from "../../frontend/field/car-contact.js";
import {createFleet,onboardPoint,separate} from "../../frontend/field/fleet.js";
import {ground} from "../../frontend/field/island.js";
import {shoreDistance} from "../../frontend/field/pond.js";
import {course,campSeat,moorings} from "../../frontend/field/places.js";
import {radius} from "../../frontend/field/planet.js";

function position(p){
  return p && Number.isFinite(p.x)&&Math.abs(p.x)<=Math.PI*radius &&
    Number.isFinite(p.z)&&Math.abs(p.z)<=Math.PI*radius/2 &&
    Number.isFinite(p.y)&&p.y>=-30&&p.y<=110;
}
function profile(p,data){
  p.name=String(data.name||"Explorer").replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,"").trim().slice(0,22)||"Explorer";
  p.look=Number.isInteger(data.look)&&data.look>=0&&data.look<4?data.look:0;
}
const motion={float:1,throttle:1,heading:1e6,speed:35,spin:8,phase:1e7,crank:6.3,steer:.7,pitch:1.5,roll:1.5,heave:1.25,left:1,right:1,temp:425,vx:45,vz:45,vy:35};
// Translate the sender's monotonic clock into room time. A queued packet
// keeps its capture time even when several updates arrive together.
function captureTime(peer,clock,received){
  if(!Number.isFinite(clock) || clock<0 || clock>1e9)return received;
  const offset=received-clock;
  if(peer.offset===undefined || offset-peer.offset>1)peer.offset=offset;
  else peer.offset=Math.min(peer.offset,offset);
  return Math.max(peer.p.sampleTime??0,received-.4,clock+peer.offset);
}
function activity(peer,m,now){
  const p=peer.p,c=m.camp;
  if(!p.vehicle && p.mode==="sit" && course(p,campSeat).distance<3 && Number.isFinite(c?.roast)){
    const start=now-Math.min(60,Math.max(0,c.roast));
    if(!p.camp || (p.camp.bite!==null && c.bite===null))p.camp={start,bite:null};
    if(Number.isFinite(c.bite) && p.camp.bite===null)p.camp.bite=now-Math.min(10,Math.max(0,c.bite));
  }else delete p.camp;
  const toss=m.toss;
  if(!p.vehicle && Number.isFinite(toss?.key) && toss.key!==peer.lastToss &&
      (!p.toss || now-p.toss.started>=.65) && shoreDistance(p.x,p.z)<3.5 &&
      Number.isFinite(toss.target?.x) && Number.isFinite(toss.target?.z) &&
      shoreDistance(toss.target.x,toss.target.z)<0 && Number.isFinite(toss.age)){
    peer.lastToss=toss.key;
    p.toss={key:toss.key,started:now-Math.min(.76,Math.max(0,toss.age)),target:{x:toss.target.x,z:toss.target.z},
      x:p.x,y:p.y,z:p.z,facing:p.facing};
  }
}
const hold=20000,dials=[null,6,12,18,24];
// Parked vehicles outlive the visit. Only resting poses are kept.
function parked(v){
  const {seats,recoiling,pushedBy,pushedAt,...rest}=v;
  return {...rest,speed:0,spin:0,vx:0,vy:0,vz:0,throttle:0,burner:false,braking:false};
}
export class IslandRoom {
  moorings=createFleet();
  fleet=createFleet();
  peers=new Map();
  nextTicket=0;
  // Seats of explorers whose connection dropped without saying goodbye.
  held=new Map();
  changed=new Set();
  timer=null;
  dial=null;
  dirty=false;
  savedAt=0;
  constructor(state){
    this.storage=state?.storage;
    state?.blockConcurrencyWhile?.(async()=>{
      const saved=await this.storage.get("fleet").catch(()=>null);
      for(const [id,v] of Object.entries(saved??{})){
        const own=this.fleet[id];
        if(!own || !v || !position(v) || own.kind!==v.kind)continue;
        // Saving the fleet includes bikes that have never moved. Keep the
        // current trail direction for those, and every rider's actual park.
        if(own.kind==="bike" && !Number.isFinite(v.sampleTime) && course(own,v).distance<.001 && !v.phase && !v.crank)continue;
        Object.assign(own,parked(v),{id,kind:own.kind,seats:own.seats});
        // A saved pose can predate regrading a lodge, or a different tide.
        // Preserve the parking spot and settle the wheels on today's surface.
        const time=(Date.now()/1000)%256;
        if(own.kind==="bike")parkCycle(own,time);
        if(own.kind==="jeep")parkJeep(own,time);
        if(own.kind==="boat"&&ground(own.x,own.z)>-.18)Object.assign(own,this.moorings[id],{seats:own.seats});
        if(own.kind==="balloon")own.y=Math.max(0,ground(own.x,own.z));
      }
    });
  }
  save(force=false){
    if(!this.storage || !this.dirty || !force && Date.now()-this.savedAt<4000)return;
    this.dirty=false;this.savedAt=Date.now();
    const fleet=Object.fromEntries(Object.entries(this.fleet).map(([id,v])=>[id,parked(v)]));
    this.storage.put("fleet",fleet).catch(()=>{this.dirty=true});
  }
  fetch(){
    const {0:client,1:ws}=new WebSocketPair();ws.accept();
    if(this.peers.size>=40){ws.close(1013,"Island full");return new Response(null,{status:101,webSocket:client})}
    const p={id:crypto.randomUUID(),x:0,z:-15,y:ground(0,-15),facing:0,mode:"walk",vehicle:null,seat:-1};
    const peer={p,ready:false,seen:Date.now(),messages:0,tokens:60,filled:Date.now()};
    this.peers.set(ws,peer);
    ws.addEventListener("message",e=>this.message(ws,peer,e.data));
    ws.addEventListener("close",()=>this.drop(ws));
    ws.addEventListener("error",()=>this.drop(ws));
    this.timer??=setInterval(()=>this.tick(),100);
    return new Response(null,{status:101,webSocket:client});
  }
  release(p){
    const v=this.fleet[p.vehicle];
    if(v && v.seats[p.seat]===p.id){
      this.changed.add(v.id);v.seats[p.seat]=null;
      if(p.seat===0){
        v.speed=v.spin=v.vx=v.vy=v.vz=0;
        if(v.kind==="balloon")v.burner=false;
        if(v.kind==="jeep")v.braking=false;
        if(v.kind==="bike")parkCycle(v,(Date.now()/1000)%256);
        v.sampleTime=Date.now()/1000;
      }
    }
    p.vehicle=null;p.seat=-1;p.mode="walk";delete p.climb;
  }
  drop(ws,clean=false){
    const peer=this.peers.get(ws);if(!peer)return;
    this.peers.delete(ws);try{ws.close()}catch{}
    const p=peer.p,v=this.fleet[p.vehicle];
    if(!clean && peer.ready && peer.resume && v){
      // A dropped connection keeps its seat for a moment so a reconnect
      // carries on driving instead of tipping the explorer out.
      if(p.seat===0){v.speed=v.spin=v.vx=v.vy=v.vz=0;v.sampleTime=Date.now()/1000;this.changed.add(v.id)}
      this.held.set(peer.resume,{p,until:Date.now()+hold});
    }else this.vacate(p);
    this.idle();
  }
  vacate(p){
    const v=this.fleet[p.vehicle];
    this.release(p);this.dirty=true;
    if(v?.kind==="balloon"&&v.seats.every(id=>id===null)&&v.y-Math.max(0,ground(v.x,v.z))>1){
      Object.assign(v,this.moorings[v.id],{seats:[null,null]});this.changed.add(v.id);
    }
  }
  idle(){
    if(this.peers.size||this.held.size)return;
    clearInterval(this.timer);this.timer=null;this.changed.clear();this.dial=null;this.save(true);
  }
  // Resolve simultaneous requests in room order. While the correction is
  // in flight an older client pose may still request the first seat.
  settleRest(ws,peer,m){
    const area=restingArea(m);
    if(!area)return false;
    const neighbours=[];
    for(const other of this.peers.values())if(other!==peer&&other.ready)neighbours.push(other.p);
    const free=available(area.sides,neighbours,m.mode);
    const current=peer.p.mode===m.mode&&free.find(side=>course(side,peer.p).distance<.1);
    const seat=current||free.sort((a,b)=>course(a,m).distance-course(b,m).distance)[0];
    const {x,y,z}=seat||area.exit;
    if(!seat||course(m,{x,z}).distance>.01){
      ws.send(JSON.stringify({type:"rest",mode:m.mode,full:!seat,x,y,z}));
    }
    Object.assign(m,{x,y,z});
    if(!seat)m.mode="walk";
    return !!seat;
  }
  message(ws,peer,raw){
    if(!this.peers.has(ws))return;
    if(typeof raw!=="string"||raw.length>2000||++peer.messages>200){this.drop(ws);return}
    let m;try{m=JSON.parse(raw)}catch{return}
    if(!m||typeof m!=="object")return;
    const arrived=Date.now();
    // A stalled connection delivers its backlog at once. Skip surplus
    // movement rather than disconnecting the explorer.
    peer.tokens=Math.min(90,(peer.tokens??60)+(arrived-(peer.filled??arrived))*.045);peer.filled=arrived;
    if(m.type==="move"){if(peer.tokens<1)return;peer.tokens--}
    peer.seen=arrived;let p=peer.p;
    if(!peer.ready){
      if(m.type!=="join")return;
      const resume=typeof m.resume==="string"&&m.resume.length>=8&&m.resume.length<=64?m.resume:null;
      if(resume){
        peer.resume=resume;
        for(const [socket,other] of this.peers)if(other!==peer && other.resume===resume){
          // The old socket has not noticed it is gone yet. Take its place.
          this.held.set(resume,{p:other.p,until:Date.now()+hold});
          this.peers.delete(socket);try{socket.close()}catch{}
        }
        const kept=this.held.get(resume);
        if(kept){
          this.held.delete(resume);
          if(this.fleet[kept.p.vehicle]?.seats[kept.p.seat]===kept.p.id){peer.p=p=kept.p;peer.driven=Date.now();peer.resumed=true}
          else this.vacate(kept.p);
        }
      }
      profile(p,m);
      if(!m.custom){
        const used=new Set([...this.peers.values()].filter(other=>other.ready).map(other=>other.p.look));
        if(used.has(p.look))p.look=[0,1,2,3].find(i=>!used.has(i))??p.look;
      }
      peer.ready=true;
      ws.send(JSON.stringify({type:"welcome",sharedPads:true,rideStream:true,id:p.id,look:p.look,fleet:this.fleet,dial:this.dial,
        seat:p.vehicle?{vehicle:p.vehicle,seat:p.seat}:null}));return;
    }
    if(m.type==="profile"){profile(p,m);return}
    if(m.type==="bye"){this.drop(ws,true);return}
    if(m.type==="dial"){
      this.dial=dials.includes(m.hour)?m.hour:null;
      const message=JSON.stringify({type:"dial",hour:this.dial});
      for(const [socket,other] of this.peers)if(other.ready)try{socket.send(message)}catch{/* closed */}
      return;
    }
    const v=this.fleet[p.vehicle];
    if(m.type==="board"||m.type==="swap"){
      const next=m.type==="swap"?v:Object.hasOwn(this.fleet,m.vehicle)?this.fleet[m.vehicle]:null;
      let seat=-1;
      if(m.type==="swap"&&next?.seats.length===2)seat=1-p.seat;
      else if(!v&&next&&course(p,next).distance<4.2&&Math.abs(p.y-next.y)<3)seat=next.seats.indexOf(null);
      if(seat>=0&&next.seats[seat]===null){
        this.release(p);peer.driven=Date.now();this.changed.add(next.id);next.seats[seat]=p.id;p.vehicle=next.id;p.seat=seat;
        if(m.type==="board" && m.animate===true && next.kind!=="balloon")p.climb=0;
        else Object.assign(p,onboardPoint(next,seat));
      }
      ws.send(JSON.stringify({type:"seat",vehicle:p.vehicle,seat:p.seat,state:this.fleet[p.vehicle]}));return;
    }
    if(m.type==="leave"){this.vacate(p);return}
    if(m.type==="punch"){this.punch(peer,m);return}
    if(m.type==="horn"){
      const now=Date.now();
      if((v?.kind!=="jeep"&&v?.kind!=="bike")||p.seat!==0||now-(peer.honked??0)<250)return;
      peer.honked=now;
      const message=JSON.stringify({type:"horn",car:v.id});
      for(const [socket,other] of this.peers)if(other!==peer&&other.ready)try{socket.send(message)}catch{/* closed */}
      return;
    }
    if(m.type!=="move"||!position(m))return;
    const sampleTime=captureTime(peer,m.sampleClock,peer.seen/1000);
    const shove=m.push,pushed=v?.kind==="jeep"&&p.seat===0&&typeof shove?.id==="string"&&Object.hasOwn(this.fleet,shove.id)?this.fleet[shove.id]:null;
    if(pushed && pushed!==v && pushed.kind==="jeep" && pushed.seats.every(id=>id===null) && position(shove) &&
        course(pushed,shove).distance<3 && Math.abs(pushed.y-shove.y)<2 && course(v,shove).distance<8){
      // The driver who shoves an empty Jeep simulates its roll until it settles.
      Object.assign(pushed,{x:shove.x,y:shove.y,z:shove.z});
      for(const [key,limit] of Object.entries(motion))
        if(Number.isFinite(shove[key])&&Math.abs(shove[key])<=limit)pushed[key]=shove[key];
      Object.assign(pushed,{hold:shove.hold===true,recoiling:false,sampleTime,pushedBy:p.id,pushedAt:Date.now()});
      this.changed.add(pushed.id);this.dirty=true;
    }
    if(v&&p.seat===0&&m.drive?.id===v.id&&position(m.drive)){
      const now=Date.now(), elapsed=Math.min(2,(now-(peer.driven??now))/1000);
      peer.driven=now;
      const next=m.drive,range=(v.kind==="jeep"?30:22)*elapsed+1.2;
      // The first report after a reconnect brings the drive made while offline.
      const resumed=peer.resumed;peer.resumed=false;
      if((v.kind==="bike" && !validCycleMove(v,next)) || (v.kind==="jeep" && (next.revision??0)!==v.revision) || !resumed && (course(v,next).distance>range || Math.abs(next.y-v.y)>range+1 ||
          (v.kind==="jeep" && sweepsLandingPost(v,next)))){
        ws.send(JSON.stringify({type:"correct",vehicle:v.id,state:v}));
      }else{
        this.changed.add(v.id);v.sampleTime=sampleTime;this.dirty=true;
        const before={...v};
        Object.assign(v,{x:next.x,y:next.y,z:next.z});
        for(const [key,limit] of Object.entries(motion))
          if(Number.isFinite(next[key])&&Math.abs(next[key])<=limit)v[key]=next[key];
        if(v.kind==="balloon")v.burner=next.burner===true;
        if(v.kind==="jeep"){
          v.braking=next.braking===true;
          v.hold=next.hold===true && Math.hypot(v.vx,v.vz)<.1;
          const hit=sweepCars(before,v,Object.values(this.fleet).filter(car=>car.pushedBy!==p.id||now-car.pushedAt>1500));
          if(hit){
            const burst=impact(v,hit.other,hit);
            if(burst && burst.strength>1)this.broadcastImpact({...burst,car:v.id,other:hit.other.id});
            const affected=[v,hit.other];
            for(const car of affected){
              car.revision++;this.changed.add(car.id);
              for(const [owner,driver] of this.peers)if(driver.p.id===car.seats[0])
                owner.send(JSON.stringify({type:"correct",vehicle:car.id,state:car}));
            }
          }
          for(const target of this.peers.values()){
            const walker=target.p;
            if(!target.ready || walker.vehicle || walker.mode==="sleep" || walker.mode==="jet" || now<(target.bumpUntil||0))continue;
            const shove=pedestrianShove(before,v,walker);
            if(!shove)continue;
            target.bumpUntil=now+1900;
            this.broadcastImpact({car:v.id,walker:walker.id,x:walker.x,y:walker.y+.85,z:walker.z,...shove});
          }
          if(v.seats[1]){
            for(const [socket,rider] of this.peers)if(rider.p.id===v.seats[1]){
              try{socket.send(JSON.stringify({type:"ride",time:now/1000,state:v}))}catch{this.drop(socket)}
              break;
            }
          }
        }
      }
    }
    delete p.climb;
    if(v && Number.isFinite(m.climb) && m.climb>=0 && m.climb<=1 &&
        course(v,m).distance<=4.3 && Math.abs(v.y-m.y)<4){
      Object.assign(p,{x:m.x,y:m.y,z:m.z,climb:m.climb});
    }else if(v)Object.assign(p,onboardPoint(v,p.seat));
    else {
      const resting=this.settleRest(ws,peer,m);
      Object.assign(p,{x:m.x,y:m.y,z:m.z});
      if(!resting&&m.mode!=="jet"){
        for(const other of this.peers.values())if(other!==peer&&other.ready&&other.p.mode!=="jet")separate(p,other.p,.58);
      }
      // A short trail lets a punch land where the attacker saw the target.
      (peer.trail??=[]).push({x:p.x,y:p.y,z:p.z,at:Date.now()});
      if(peer.trail.length>12)peer.trail.shift();
      if(course(m,p).distance>.015)ws.send(JSON.stringify({type:"nudge",x:p.x,z:p.z}));
    }
    p.facing=Number.isFinite(m.facing)?m.facing:0;
    p.speed=Math.min(18,Math.abs(Number(m.speed)||0));
    p.sampleTime=sampleTime;
    p.mode=v?v.kind:["walk","swim","sit","sleep","jump","jet"].includes(m.mode)?m.mode:"walk";
    delete p.cabin;
    delete p.parked;
    if(p.mode==="jet"){
      const bounded=(value,limit)=>Number.isFinite(value)?Math.max(-limit,Math.min(limit,value)):0;
      p.bank=bounded(m.bank,.86);
      p.spinAngle=bounded(m.spinAngle,Math.PI*2);
      p.nose=bounded(m.nose,.6);
      p.gearDown=m.gearDown===true;
      const unit=(value,fallback=0)=>Number.isFinite(value)?Math.max(0,Math.min(1,value)):fallback;
      p.gear=unit(m.gear,Number(p.gearDown));
      p.power=unit(m.power,p.gearDown?0:.35);
      p.open=unit(m.open);
      const c=m.cabin;
      if(p.gearDown&&p.speed<.25&&Number.isFinite(c?.progress)&&Number.isFinite(c.x)&&Number.isFinite(c.z)){
        p.cabin={progress:unit(c.progress),x:bounded(c.x,6.2),z:bounded(c.z,6.2),
          boarding:c.boarding===true,height:bounded(c.height,3),start:bounded(c.start,1e6)};
      }
    }else{
      delete p.bank;delete p.spinAngle;delete p.nose;delete p.gearDown;
      delete p.gear;delete p.power;delete p.open;
      if(Number.isInteger(m.parked)&&moorings[m.parked])p.parked=m.parked;
    }
    if(p.mode==="swim"){
      p.swimPitch=Number.isFinite(m.swimPitch)?Math.min(2.3,Math.max(0,m.swimPitch)):0;
      p.swimLift=Number.isFinite(m.swimLift)?Math.min(1.1,Math.max(0,m.swimLift)):0;
    }else {delete p.swimPitch;delete p.swimLift}
    activity(peer,m,p.sampleTime);
    // Queue only the last few metres of an approach, or a pilot standing
    // beside the pad. A change of destination relinquishes the old ticket.
    const pad=Number.isInteger(m.pad)&&moorings[m.pad];
    const nearby=pad && !v && (p.mode==="jet" ? course(p,pad).distance<=21 :
      p.mode==="walk" && course(p,pad).distance<5 && Math.abs(p.y-ground(p.x,p.z))<1.6);
    if(!nearby)delete peer.pad;
    else{
      if(peer.pad?.index!==m.pad)peer.pad={index:m.pad,order:this.nextTicket++};
      peer.pad.updated=arrived;
    }
  }
  punch(peer,m){
    const now=Date.now(),p=peer.p;
    if(p.vehicle||["sleep","swim","sit","jet"].includes(p.mode)||now-(peer.punched??0)<350||now<(peer.dazedUntil??0))return;
    peer.punched=now;
    const hand=m.hand===1?1:0;
    let best=null;
    for(const target of this.peers.values()){
      const q=target.p;
      if(target===peer||!target.ready||q.vehicle||q.mode==="sleep"||q.mode==="jet")continue;
      // Test the latest pose and the last third of a second, so lag favours the puncher.
      const poses=[q,...(target.trail??[]).filter(pose=>now-pose.at<=350)];
      for(const pose of poses){
        if(Math.abs(pose.y-p.y)>1.2)continue;
        const path=course(p,pose),off=Math.abs(Math.atan2(Math.sin(path.bearing-p.facing),Math.cos(path.bearing-p.facing)));
        if(path.distance>1.5||path.distance>.55&&off>.95)continue;
        if(!best||path.distance<best.distance)best={target,distance:path.distance,bearing:path.bearing};
      }
    }
    let event={type:"punch",from:p.id,to:null,hand};
    if(best){
      const target=best.target;
      target.combo=(target.combo??[]).filter(at=>now-at<4000);target.combo.push(now);
      const knock=target.combo.length>=3;
      if(knock)target.combo=[];
      target.dazedUntil=now+(knock?1750:1000);
      const shove=knock?5.2:2.6,sn=Math.sin(best.bearing),cs=Math.cos(best.bearing);
      event={...event,to:target.p.id,knock,vx:sn*shove,vz:cs*shove,vy:knock?2.6:0,twist:hand===0?1:-1};
    }
    const message=JSON.stringify(event);
    for(const [socket,other] of this.peers)if(other.ready)try{socket.send(message)}catch{/* closed */}
  }
  broadcastImpact(event){
    const message=JSON.stringify({type:"impact",...event});
    for(const [socket,peer] of this.peers)if(peer.ready){
      try{socket.send(message)}catch{this.drop(socket)}
    }
  }
  tick(){
    const players=[],time=Date.now()/1000,cars=Object.values(this.fleet),pads=new Map();
    for(const car of cars)if(car.recoiling){
      for(let i=0;i<6 && car.recoiling;i++)settleParkedCar(car,cars,1/60);
      car.sampleTime=time;this.changed.add(car.id);
    }
    for(const [key,kept] of this.held){
      if(Date.now()>kept.until){this.held.delete(key);this.vacate(kept.p)}
      else{
        const v=this.fleet[kept.p.vehicle];if(v)Object.assign(kept.p,onboardPoint(v,kept.p.seat));
        players.push(kept.p);
      }
    }
    for(const [ws,peer] of this.peers){
      peer.messages=0;
      if(Date.now()-peer.seen>(peer.ready?90000:6000)){this.drop(ws);continue}
      if(peer.ready){
        const v=this.fleet[peer.p.vehicle];if(v && peer.p.climb===undefined)Object.assign(peer.p,onboardPoint(v,peer.p.seat));
        if(peer.p.toss && time-peer.p.toss.started>1.1)delete peer.p.toss;
        delete peer.p.clearance;
        // A backgrounded browser may stop sending poses long before its
        // socket closes. Keep that from stranding the next pilot.
        if(peer.pad && (peer.p.vehicle || time*1000-peer.pad.updated>3500))delete peer.pad;
        if(peer.pad){
          const previous=pads.get(peer.pad.index);
          if(!previous||previous.pad.order>peer.pad.order)pads.set(peer.pad.index,peer);
        }
        players.push(peer.p);
      }
    }
    for(const [index,peer] of pads)peer.p.clearance=index;
    const fleet=Object.fromEntries(Array.from(this.changed,id=>[id,this.fleet[id]]));
    this.changed.clear();
    const msg=JSON.stringify({type:"state",time,players,fleet});
    for(const [ws,peer] of this.peers)if(peer.ready)try{ws.send(msg)}catch{this.drop(ws)}
    this.save();this.idle();
  }
}
