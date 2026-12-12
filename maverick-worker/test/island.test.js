import test from "node:test";
import assert from "node:assert/strict";
import {ground} from "../../frontend/field/island.js";
import {IslandRoom} from "../src/island.js";
import {remoteIsland} from "../../frontend/field/remote-island.js";
import {onboardPoint,createFleet} from "../../frontend/field/fleet.js";
import {pond,pondPoint} from "../../frontend/field/pond.js";
import {course,campSeat,plotPoint,moorings} from "../../frontend/field/places.js";

test("visitors share presence, exclusive seats and driver handoff in the public fleet",()=>{
  const room=new IslandRoom();
  function visitor(id){
    const events=[],ws={send:data=>events.push(JSON.parse(data)),close(){}};
    const peer={p:{id,vehicle:null,seat:-1,x:0,y:8,z:-15},messages:0,seen:Date.now()};
    room.peers.set(ws,peer);
    const send=m=>room.message(ws,peer,JSON.stringify(m));
    send({type:"join",name:id,look:2});
    return {ws,send,events,p:peer.p};
  }
  const a=visitor("Alice"),b=visitor("Ben"),c=visitor("Cam");
  for(const vehicle of Object.keys(room.fleet)){
    const v=room.fleet[vehicle],original=v.x;
    for(const u of [a,b,c]){
      room.tick();u.send({type:"move",x:v.x,y:v.y,z:v.z});
      u.send({type:"board",vehicle});
    }
    assert.equal(a.p.seat,0);assert.equal(b.p.seat,v.kind==="boat"||v.kind==="bike"?-1:1);assert.equal(c.p.vehicle,null);
    c.send({type:"move",x:v.x+8,z:v.z,y:v.y});
    const motion={type:"move",x:v.x,z:v.z,y:v.y,drive:{id:v.id,x:v.x+.1,y:v.y,z:v.z,braking:true}};
    b.send(motion);assert.equal(v.x,original);a.send(motion);assert.equal(v.x,motion.drive.x);
    if(v.kind==="jeep")assert.equal(v.braking,true);
    if(v.seats.length===2){
      b.send({type:"swap"});assert.equal(b.p.seat,1);
      a.send({type:"leave"});b.send({type:"swap"});assert.equal(b.p.seat,0);
    }
    for(const u of [a,b,c])u.send({type:"leave"});
    assert.ok(v.seats.every(id=>id===null));
    if(v.kind==="jeep")assert.equal(v.braking,false);
  }
  const p={type:"move",x:0,y:8,z:-15};
  a.send(p);b.send(p);room.tick();
  assert.ok(course(a.p,b.p).distance>.45);
  assert.equal(a.events.at(-1).players.length,3);
  for(const u of [a,b,c])room.drop(u.ws);
  assert.equal(room.peers.size,0);
});

test("the room resolves a two-driver impact once and rejects pre-impact updates from either owner",()=>{
  const room=new IslandRoom(),{jeep:a,courier:b}=room.fleet;
  Object.assign(a,{x:0,z:0,y:0,heading:0,vz:10});Object.assign(b,{x:0,z:4.4,y:0,heading:Math.PI,vz:-4});
  function driver(v,id){
    const events=[],ws={send:raw=>events.push(JSON.parse(raw))},peer={p:{id,vehicle:v.id,seat:0},ready:true,messages:0,driven:Date.now()};
    v.seats[0]=id;room.peers.set(ws,peer);
    return {events,send:drive=>room.message(ws,peer,JSON.stringify({type:"move",x:v.x,z:v.z,y:0,drive}))};
  }
  const host=driver(a,"one"),guest=driver(b,"two"),old={...b};
  host.send({...a,z:.70});
  assert.equal(a.revision,1);assert.equal(b.revision,1);assert.ok(b.vz>0);
  assert.equal(host.events.at(-1).state.revision,1);assert.equal(guest.events.at(-1).state.revision,1);
  guest.send({...old,z:4.1});
  assert.equal(b.z,4.4);assert.equal(b.revision,1);assert.ok(b.vz>0);
});

test("concurrent throws and bites reach each observer on their own playback clock",()=>{
  const room=new IslandRoom();
  function client(id,clock){
    const s={fleet:{},visitors:new Map(),food:[]},view=remoteIsland(s);
    const ws={send(raw){
      const packet=JSON.parse(raw);
      if(packet.type==="state")view.receive(packet,id,packet.time+clock);
    }};
    const peer={p:{id,seat:-1,vehicle:null,x:0,y:8,z:-15},messages:0,seen:Date.now()};
    room.peers.set(ws,peer);
    const send=m=>room.message(ws,peer,JSON.stringify(m));
    send({type:"join",name:id});
    return {s,send,frame:age=>view.sample(Date.now()/1000+clock+age)};
  }
  const a=client("a",-900),b=client("b",44000),observer=client("observer",70);
  const players=[a,b];
  players.forEach((p,i)=>p.send({type:"move",...pondPoint(i*2,1),y:1,
    toss:{key:1,age:0,target:pondPoint(i*2,.4)}}));
  room.tick();room.tick();
  for(const p of [...players,observer]){
    p.frame(.25);
    const count=p===observer?2:1;
    assert.equal([...p.s.visitors.values()].filter(v=>v.toss&&!v.toss.released).length,count);
    p.frame(.65);room.tick();p.frame(.7);
    assert.equal(p.s.food.length,count);
    for(const food of p.s.food)assert.ok(course(pond,food).distance<6);
  }
  assert.deepEqual(observer.s.food.map(f=>f.owner),["a","b"]);
  assert.notEqual(observer.s.food[0].x,observer.s.food[1].x);
  players.forEach((p,i)=>p.send({type:"move",...plotPoint(campSeat,i*.75,.5),y:1,mode:"sit",
    camp:{roast:6,bite:i?null:1}}));
  room.tick();
  const seated=observer.s.visitors;
  assert.ok(seated.get("a").camp.bite-seated.get("a").camp.start>4.9);
  assert.equal(seated.get("b").camp.bite,null);
  a.send({type:"move",...campSeat,y:1,mode:"walk"});room.tick();
  assert.equal(seated.get("a").camp,null);assert.ok(seated.get("b").camp);
});

test("a passenger and a spectator sample one moving chassis between jittered packets",()=>{
  const passenger={fleet:createFleet(),seat:1,yaw:.45,visitors:new Map()};
  passenger.vehicle=passenger.fleet.jeep;
  const spectator={fleet:createFleet(),visitors:new Map()};
  const views=[remoteIsland(passenger),remoteIsland(spectator)];
  let packet=0,previous;
  for(let frame=0;frame<120;frame++){
    const t=frame/60;
    if(t>=packet*.1+[0,.025,.012][packet%3]){
      const time=packet++*.1;
      const car={...passenger.vehicle,x:9*time,y:0,z:0,heading:time*.4,sampleTime:time,seats:["d","p"]};
      const msg={time,fleet:{jeep:car},players:[{id:"d",vehicle:"jeep",seat:0,...onboardPoint(car,0)}]};
      for(const view of views)view.receive(msg,"p",t);
    }
    for(const view of views)view.sample(t);
    const car=passenger.vehicle;
    if(t>.4){
      assert.ok(Math.abs((car.x-previous)*60-9)<1e-8);
      assert.deepEqual(onboardPoint(car,1),{x:passenger.x,y:passenger.y,z:passenger.z});
      assert.equal(spectator.fleet.jeep.x,car.x);
      assert.equal(spectator.visitors.get("d").x,onboardPoint(car,0).x);
    }
    previous=car.x;
  }
});

test("a balloon passenger can climb while the pilot fires the burner, and a nearby swimmer keeps their dive angle",()=>{
  const room=new IslandRoom(),v=room.fleet.amber;
  function player(id,seat){
    const ws={send(){}},p={id,x:v.x,y:v.y,z:v.z,vehicle:seat<0?null:v.id,seat};
    const peer={p,ready:true,messages:0,seen:Date.now()};
    room.peers.set(ws,peer);
    if(seat>=0)v.seats[seat]=id;
    return message=>room.message(ws,peer,JSON.stringify({type:"move",x:v.x,y:v.y,z:v.z,...message}));
  }
  const pilot=player("pilot",0),passenger=player("guest",1),swimmer=player("swimmer",-1);
  swimmer({x:18,y:-1,z:13,mode:"swim",swimPitch:1.4,swimLift:.8});
  pilot({drive:{...v,burner:true}});
  passenger({x:v.x+1,y:v.y+1,z:v.z,climb:.35,drive:{...v,burner:false}});
  room.tick();
  const [,guest,fish]=[...room.peers.values()].map(peer=>peer.p);
  assert.equal(v.burner,true);
  assert.equal(guest.climb,.35);assert.equal(guest.x,v.x+1);
  assert.equal(fish.swimPitch,1.4);assert.equal(fish.swimLift,.8);
  passenger({});pilot({drive:{...v,burner:false}});swimmer({mode:"walk"});
  assert.equal(v.burner,false);assert.equal(guest.climb,undefined);
  assert.equal(guest.x,onboardPoint(v,1).x);assert.equal(fish.swimPitch,undefined);
});

test("uneven uplink delivery preserves the pilot's sample spacing for other riders",t=>{
  const room=new IslandRoom(),v=room.fleet.amber,ws={send(){}};
  const peer={ready:true,messages:0,p:{id:"pilot",vehicle:v.id,seat:0}};
  room.peers.set(ws,peer);v.seats[0]="pilot";
  let now=0;t.mock.method(Date,"now",()=>now);
  const stamps=[];
  for(const [i,delay] of [0,35,5,42,10,0].entries()){
    now=100000+i*100+delay;
    room.message(ws,peer,JSON.stringify({type:"move",x:v.x,y:v.y,z:v.z,sampleClock:20+i*.1,
      drive:{...v,x:v.x+.1}}));
    stamps.push(v.sampleTime);
  }
  for(let i=1;i<stamps.length;i++)assert.ok(Math.abs(stamps[i]-stamps[i-1]-.1)<1e-6);
});

test("only the passenger receives accepted Jeep motion before the next room tick",()=>{
  const room=new IslandRoom(),car=room.fleet.jeep;
  function join(id,seat){
    const messages=[],socket={send:data=>messages.push(JSON.parse(data))};
    const peer={p:{id,vehicle:seat>=0?car.id:null,seat,x:car.x+7,y:car.y,z:car.z},ready:true,messages:0};
    room.peers.set(socket,peer);
    if(seat>=0)car.seats[seat]=id;
    return {messages,send:m=>room.message(socket,peer,JSON.stringify(m))};
  }
  const driver=join("driver",0),rider=join("rider",1),observer=join("walker",-1);
  const move={type:"move",x:car.x,y:car.y,z:car.z,drive:{...car,x:car.x+.15}};
  driver.send(move);
  assert.equal(rider.messages.length,1);assert.equal(rider.messages[0].type,"ride");
  assert.equal(rider.messages[0].state.x,move.drive.x);assert.equal(observer.messages.length,0);
  driver.send({...move,drive:{...move.drive,revision:-1}});
  assert.equal(driver.messages.at(-1).type,"correct");assert.equal(rider.messages.length,1);
  rider.send({type:"leave"});driver.send(move);assert.equal(rider.messages.length,1);
});

test("passenger position and camera yaw advance through a packet gap and settle after a brake",()=>{
  const s={fleet:createFleet(),seat:1,yaw:0,visitors:new Map()};
  s.vehicle=s.fleet.jeep;
  const view=remoteIsland(s),seats=["driver","rider"];
  const send=(i,received,braked=false)=>{
    const at=i/30,travel=braked?.5:at;
    const car={...s.vehicle,seats,x:9*travel,y:0,z:0,heading:.6*travel,phase:12*travel,sampleTime:at};
    view.receiveRide(car,at,received);
    view.receive({time:at,players:[],fleet:{jeep:car}},"rider",received);
  };
  let lastX,lastYaw;
  for(let frame=0;frame<=180;frame++){
    const t=frame/120;
    // Ordered WebSocket frames for .50 through .63 seconds arrive in one burst.
    if(frame%4===0 && (frame<60 || frame>=80)){
      if(frame===80)for(let i=15;i<20;i++)send(i,t,true);
      send(frame/4,t,frame>=80);
    }
    view.sample(t);
    if(frame>25 && frame<80){
      assert.ok(Math.abs((s.vehicle.x-lastX)*120-9)<1e-7);
      assert.ok(Math.abs((s.yaw-lastYaw)*120-.6)<1e-7);
    }
    if(frame===80)assert.ok(Math.abs(s.vehicle.x-lastX)<.14,"reconcile without snapping back");
    lastX=s.vehicle.x;lastYaw=s.yaw;
  }
  assert.ok(Math.abs(s.vehicle.x-4.5)<.001);
  assert.equal(s.x,onboardPoint(s.vehicle,1).x);
  const stopped=s.vehicle.x;view.sample(10);
  assert.ok(Math.abs(s.vehicle.x-stopped)<.001);
});

test("the room shares car and skiff entry and exit positions until their seats are released",()=>{
  for(const id of ["alpine","reed"]){
    const room=new IslandRoom(),v=room.fleet[id],out=plotPoint(v,-1.7,0);
    const ws={send(){}},p={id:"explorer",vehicle:null,seat:-1,...out,y:v.y};
    const peer={p,ready:true,messages:0,seen:Date.now()};room.peers.set(ws,peer);
    const send=m=>room.message(ws,peer,JSON.stringify(m));
    send({type:"board",vehicle:id,animate:true});room.tick();
    assert.equal(p.x,out.x);assert.equal(p.climb,0);
    const half=plotPoint(v,-.9,0);
    send({type:"move",...half,y:v.y+.3,climb:.5});room.tick();
    assert.equal(p.x,half.x);assert.equal(p.climb,.5);
    send({type:"move",...half,y:v.y});room.tick();
    assert.equal(p.x,onboardPoint(v,0).x);
    send({type:"move",...out,y:v.y,climb:0});send({type:"leave"});room.tick();
    assert.equal(p.x,out.x);assert.equal(p.vehicle,null);assert.equal(v.seats[0],null);
  }
});

test("a Jeep keeps moving and everyone sees one shove per contact",()=>{
  const room=new IslandRoom(),car=room.fleet.jeep;
  Object.assign(car,{x:0,z:0,y:0,heading:0,vz:8,speed:8,seats:["driver","rider"]});
  function visitor(id,vehicle,seat,z){
    const events=[],socket={send:m=>events.push(JSON.parse(m))};
    const peer={p:{id,vehicle,seat,x:.2,z,y:0},ready:true,messages:0,driven:Date.now()};
    room.peers.set(socket,peer);
    return {events,move:next=>room.message(socket,peer,JSON.stringify({type:"move",x:0,y:0,z:next,drive:{...car,z:next}}))};
  }
  const driver=visitor("driver","jeep",0,0),rider=visitor("rider","jeep",1,0);
  const walker=visitor("walker",null,-1,2.5);
  driver.move(.7);driver.move(1.1);
  assert.equal(car.z,1.1);assert.equal(car.speed,8);
  for(const v of [driver,rider,walker]){
    const hits=v.events.filter(e=>e.type==="impact");
    assert.equal(hits.length,1);assert.equal(hits[0].walker,"walker");
    assert.ok(hits[0].vy>1.5 && hits[0].vy<=3.6 && hits[0].vz>0);
  }
});

function joiner(room,id,resume){
  const events=[],ws={send:raw=>events.push(JSON.parse(raw)),close(){ws.closed=true}};
  const peer={p:{id,vehicle:null,seat:-1,x:0,y:8,z:-15,mode:"walk"},messages:0,seen:Date.now(),tokens:60,filled:Date.now()};
  room.peers.set(ws,peer);
  const send=m=>room.message(ws,peer,JSON.stringify(m));
  send({type:"join",name:id,look:0,resume});
  return {ws,peer,send,events};
}

test("a backlog of movement after a stall is thinned instead of disconnecting the driver",()=>{
  const room=new IslandRoom(),v=room.fleet.jeep,a=joiner(room,"a","resume-aaaa");
  a.send({type:"move",x:v.x,y:v.y,z:v.z});a.send({type:"board",vehicle:"jeep"});
  for(let i=0;i<120;i++)a.send({type:"move",x:v.x,y:v.y,z:v.z,drive:{...v,x:v.x+.01}});
  assert.ok(room.peers.has(a.ws));assert.equal(v.seats[0],a.peer.p.id);
  clearInterval(room.timer);
});

test("a reconnect picks up the held seat, a goodbye frees it straight away",()=>{
  const room=new IslandRoom(),v=room.fleet.jeep;
  const a=joiner(room,"a","resume-bbbb"),b=joiner(room,"b","resume-cccc");
  for(const u of [a,b]){u.send({type:"move",x:v.x,y:v.y,z:v.z});u.send({type:"board",vehicle:"jeep"})}
  const driver=a.peer.p.id;
  room.drop(a.ws);
  assert.equal(v.seats[0],driver);
  room.tick();assert.ok(b.events.at(-1).players.some(p=>p.id===driver));
  const again=joiner(room,"a","resume-bbbb");
  const welcome=again.events.find(e=>e.type==="welcome");
  assert.deepEqual(welcome.seat,{vehicle:"jeep",seat:0});assert.equal(welcome.id,driver);
  const far={...v,x:v.x+40};
  again.send({type:"move",x:far.x,y:v.y,z:v.z,drive:far});
  assert.equal(v.x,far.x);
  again.send({type:"bye"});
  assert.equal(v.seats[0],null);assert.equal(v.seats[1],b.peer.p.id);
  clearInterval(room.timer);
});

test("parked vehicles stay put after everyone leaves and the dial is shared",async()=>{
  const stored=new Map(),storage={get:async k=>stored.get(k),put:async(k,v)=>{stored.set(k,structuredClone(v))}};
  const room=new IslandRoom({storage,blockConcurrencyWhile:f=>f()}),v=room.fleet.jeep;
  const a=joiner(room,"a","resume-dddd"),b=joiner(room,"b","resume-eeee");
  a.send({type:"dial",hour:18});
  assert.equal(b.events.at(-1).hour,18);
  a.send({type:"move",x:v.x,y:v.y,z:v.z});a.send({type:"board",vehicle:"jeep"});
  a.send({type:"move",x:v.x,y:v.y,z:v.z,drive:{...v,x:v.x+1}});
  const left=v.x;
  a.send({type:"bye"});b.send({type:"bye"});
  await new Promise(r=>setTimeout(r,0));
  assert.equal(room.fleet.jeep.x,left);
  const next=new IslandRoom({storage,blockConcurrencyWhile:f=>f()});
  await new Promise(r=>setTimeout(r,0));
  assert.equal(next.fleet.jeep.x,left);assert.deepEqual(next.fleet.jeep.seats,[null,null]);
  const c=joiner(next,"c","resume-ffff");
  assert.equal(c.events[0].dial,null);
  clearInterval(next.timer);
});

test("a driver shoves an empty Jeep along and the island follows the pushed car",()=>{
  const room=new IslandRoom(),car=room.fleet.jeep,parked=room.fleet.courier;
  Object.assign(car,{x:0,z:0,y:0,heading:0,vz:2,speed:2,seats:["driver",null]});
  Object.assign(parked,{x:0,z:4.3,y:0,heading:0,vx:0,vz:0,seats:[null,null]});
  const events=[],ws={send:m=>events.push(JSON.parse(m))};
  const peer={p:{id:"driver",vehicle:"jeep",seat:0,x:0,z:0,y:0},ready:true,messages:0,driven:Date.now()};
  room.peers.set(ws,peer);
  room.message(ws,peer,JSON.stringify({type:"move",x:0,y:0,z:.2,drive:{...car,z:.2},push:{...parked,z:4.6,vz:1.5,speed:1.5}}));
  assert.equal(parked.z,4.6);assert.equal(parked.vz,1.5);assert.equal(car.z,.2);
  assert.ok(!events.some(e=>e.type==="correct"));
  const far={...parked,z:40};
  room.message(ws,peer,JSON.stringify({type:"move",x:0,y:0,z:.3,drive:{...car,z:.3},push:far}));
  assert.equal(parked.z,4.6);
  const other={send(){}},bystander={p:{id:"walker",vehicle:null,seat:-1,x:9,z:9,y:0},ready:true,messages:0};
  room.peers.set(other,bystander);
  const heard=[];other.send=m=>heard.push(JSON.parse(m));
  room.message(ws,peer,JSON.stringify({type:"horn"}));
  assert.equal(heard.at(-1).type,"horn");assert.equal(heard.at(-1).car,"jeep");
  clearInterval(room.timer);
});

test("a jab lands on an explorer in front, dazes them and the third in a row knocks them down",()=>{
  const room=new IslandRoom(),seen=[];
  function walker(id,x,z,facing){
    const ws={send:m=>seen.push([id,JSON.parse(m)])};
    const peer={p:{id,vehicle:null,seat:-1,x,z,y:0,facing,mode:"walk"},ready:true,messages:0,seen:Date.now()};
    room.peers.set(ws,peer);
    return {peer,send:m=>room.message(ws,peer,JSON.stringify(m))};
  }
  const a=walker("a",0,0,0),b=walker("b",0,1.1,Math.PI),c=walker("c",3,0,0);
  a.send({type:"punch",hand:0});
  let hit=seen.filter(([to,m])=>to==="c"&&m.type==="punch").at(-1)[1];
  assert.equal(hit.to,"b");assert.equal(hit.knock,false);assert.ok(hit.vz>0);
  b.send({type:"punch",hand:1});
  assert.equal(seen.filter(([to,m])=>m.type==="punch"&&m.from==="b").length,0);
  a.send({type:"punch",hand:1});
  assert.equal(seen.filter(([to,m])=>to==="c"&&m.type==="punch").length,1);
  for(const n of [1,2]){a.peer.punched-=400;a.send({type:"punch",hand:n%2})}
  hit=seen.filter(([to,m])=>to==="c"&&m.type==="punch").at(-1)[1];
  assert.equal(hit.knock,true);assert.ok(hit.vy>0);
  a.peer.punched-=400;a.peer.p.facing=Math.PI;a.send({type:"punch",hand:0});
  assert.equal(seen.filter(([to,m])=>to==="c"&&m.type==="punch").at(-1)[1].to,null);
  clearInterval(room.timer);
});

test("a jet shares bounded bank with observers and clears it on touchdown",()=>{
  const room=new IslandRoom(), messages=[];
  const socket={send:raw=>messages.push(JSON.parse(raw))};
  const peer={p:{id:"pilot",seat:-1,vehicle:null,x:0,y:8,z:-15},messages:0,seen:Date.now()};
  room.peers.set(socket,peer);
  const send=data=>room.message(socket,peer,JSON.stringify(data));
  send({type:"join",name:"Pilot",look:0});
  send({type:"move",x:10,z:20,y:30,facing:1,mode:"jet",bank:5,nose:-.23,spinAngle:Math.PI,gearDown:true});
  room.tick();
  const pilot=messages.at(-1).players[0];
  assert.equal(pilot.mode,"jet");
  assert.equal(pilot.bank,.86);
  assert.equal(pilot.spinAngle,Math.PI);
  assert.equal(pilot.gearDown,true);
  assert.equal(pilot.nose,-.23);
  send({type:"move",x:10,z:20,y:4,facing:1,mode:"jet",gearDown:true,gear:5,power:-1,open:.92,
    cabin:{boarding:false,x:-2,z:1.32,start:0,height:-1.2,progress:.39}});
  assert.deepEqual(peer.p.cabin,{boarding:false,x:-2,z:1.32,start:0,height:-1.2,progress:.39});
  assert.equal(peer.p.gear,1);
  assert.equal(peer.p.power,0);
  assert.equal(peer.p.open,.92);
  send({type:"move",x:10,z:20,y:4,facing:1,mode:"walk",parked:0});
  assert.equal(peer.p.cabin,undefined);
  assert.equal(peer.p.power,undefined);
  assert.equal(peer.p.parked,0);
  assert.equal(peer.p.mode,"walk");
  assert.equal(peer.p.bank,undefined);
  assert.equal(peer.p.spinAngle,undefined);
  room.drop(socket);
});

test("a shared bicycle carries its rider, crank and bell through reconnect and release",()=>{
  const room=new IslandRoom(),v=room.fleet.kingfisher;
  function join(id,resume){
    const events=[],ws={send:data=>events.push(JSON.parse(data)),close(){}};
    const peer={p:{id,vehicle:null,seat:-1,x:v.x,z:v.z,y:v.y},messages:0,seen:Date.now()};
    room.peers.set(ws,peer);
    const send=m=>room.message(ws,peer,JSON.stringify(m));
    send({type:"join",name:id,look:1,resume});
    return {ws,send,peer,events};
  }
  const rider=join("rider","ride-again"),walker=join("walker");
  const board={type:"board",vehicle:v.id};
  rider.send(board);walker.send(board);
  assert.equal(rider.peer.p.vehicle,v.id);assert.equal(walker.peer.p.vehicle,null);
  const move={type:"move",x:v.x,y:v.y,z:v.z,drive:{id:v.id,x:v.x+.08,z:v.z,y:v.y,phase:2.65,crank:1.99,roll:.12,speed:3}};
  walker.send(move);assert.equal(v.crank,0);
  rider.send(move);assert.equal(v.crank,1.99);assert.equal(v.phase,2.65);
  rider.send({type:"horn"});assert.equal(walker.events.at(-1).car,v.id);
  const oldY=v.y;
  rider.send({...move,drive:{...move.drive,y:35}});
  assert.equal(rider.events.at(-1).type,"correct");assert.equal(v.y,oldY);
  room.drop(rider.ws);
  walker.send(board);assert.equal(walker.peer.p.vehicle,null);
  const back=join("returning","ride-again");
  assert.equal(back.peer.p.id,"rider");
  assert.deepEqual(back.events[0].seat,{vehicle:v.id,seat:0});
  room.tick();
  assert.deepEqual(onboardPoint(v,0),{x:back.peer.p.x,y:back.peer.p.y,z:back.peer.p.z});
  back.send({type:"leave"});walker.send(board);
  assert.equal(walker.peer.p.vehicle,v.id);assert.equal(v.speed,0);
  assert.equal(v.crank,1.99);
});

test("saved wheels are settled on the current terrain after an island update",async()=>{
  const fleet=createFleet(),saved={};
  for(const id of ["bluebell","alpine","juniper"]){
    saved[id]={...fleet[id],y:fleet[id].y+2,pitch:1.24,seats:["gone"]};
  }
  let ready;
  const room=new IslandRoom({storage:{get:async()=>saved},blockConcurrencyWhile:f=>{ready=f()}});
  await ready;
  for(const id in saved){
    const v=room.fleet[id];
    assert.ok(Math.abs(v.y-fleet[id].y)<.05);
    assert.ok(Math.abs(v.pitch-fleet[id].pitch)<.05);
    assert.equal(v.x,fleet[id].x);
    assert.deepEqual(v.seats,fleet[id].seats);
  }
});

test("untouched bikes use new trail headings while ridden bikes keep their parking spots",async()=>{
  const saved=createFleet();
  saved.marigold.heading=-2.782;
  Object.assign(saved.juniper,{x:140,z:-16,heading:-2.7,sampleTime:104});
  const room=new IslandRoom();
  let restored;
  const loaded=new IslandRoom({storage:{get:async()=>saved},blockConcurrencyWhile:fn=>{restored=fn()}});
  await restored;
  assert.equal(loaded.fleet.marigold.heading,room.fleet.marigold.heading);
  assert.equal(loaded.fleet.juniper.heading,-2.7);
  assert.equal(loaded.fleet.juniper.x,140);
});

test("simultaneous requests share the log and bed, and a full row keeps the newcomer standing",async()=>{
  const {beds,logPlaces,offLog}=await import("../../frontend/field/resting.js");
  for(const [mode,spots,exit] of [
    ["sit",logPlaces,offLog],
    ...Array.from(beds.values(),bed=>["sleep",bed.sides,bed.exit])
  ]){
    const room=new IslandRoom();
    function arrive(id){
      const replies=[],ws={send:raw=>replies.push(JSON.parse(raw)),close(){}};
      const peer={p:{id,seat:-1,vehicle:null,x:0,y:0,z:-15},ready:true,messages:0};
      room.peers.set(ws,peer);
      const send=()=>room.message(ws,peer,JSON.stringify({type:"move",...spots[0],mode,camp:{roast:2,bite:null}}));
      send();
      return {p:peer.p,replies,send,ws};
    }
    const occupants=spots.map((_,i)=>arrive("guest"+i));
    for(const {p,send} of occupants){
      assert.equal(p.mode,mode);
      const saved={x:p.x,z:p.z};
      send();
      assert.equal(course(saved,p).distance,0);
      assert.ok(occupants.every(o=>o.p===p||course(p,o.p).distance>.6));
    }
    const extra=arrive("extra");
    assert.equal(extra.p.mode,"walk");
    assert.equal(extra.p.camp,undefined);
    assert.ok(extra.replies.some(r=>r.type==="rest"&&r.full));
    assert.ok(course(exit,extra.p).distance<.1);
    room.drop(occupants[0].ws,true);
    extra.send();
    assert.equal(extra.p.mode,mode);
    assert.equal(course(spots[0],extra.p).distance,0);
  }
});

test("landing and takeoff share one queue per pad, with the earliest request served first",()=>{
  const room=new IslandRoom();
  const a=joiner(room,"a"),b=joiner(room,"b"),c=joiner(room,"c"),d=joiner(room,"d");
  const at=(i,mode="jet")=>{
    const {x,z}=moorings[i];
    return {type:"move",x,z,y:mode==="jet"?29:ground(x,z),mode,pad:i};
  };
  assert.ok(a.events[0].sharedPads);
  const active=()=>{
    room.tick();
    return a.events.at(-1).players.filter(p=>p.clearance!==undefined).map(p=>[p.id,p.clearance]);
  };
  // Request order is deliberately different from join order.
  b.send(at(0));c.send(at(0,"walk"));a.send(at(0));d.send(at(4));
  assert.deepEqual(active(),[["b",0],["d",4]]);
  b.send(at(0));a.send(at(0));c.send(at(0,"walk"));
  assert.deepEqual(active(),[["b",0],["d",4]]);
  b.send({...at(0),pad:undefined}); // go around
  assert.deepEqual(active(),[["c",0],["d",4]]);
  c.send(at(0)); // climb into the cockpit on the same ticket
  assert.deepEqual(active(),[["c",0],["d",4]]);
  room.drop(c.ws,true);
  assert.deepEqual(active(),[["a",0],["d",4]]);
  b.send(at(0));
  a.peer.pad.updated-=4000; // a paused tab with a live socket
  assert.deepEqual(active(),[["b",0],["d",4]]);
  b.send({...at(4),pad:0}); // too far from Studio
  d.send({...at(4),pad:"4"});
  a.send({...at(0,"walk"),y:50});
  assert.deepEqual(active(),[]);
});
