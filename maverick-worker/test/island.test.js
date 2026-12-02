import test from "node:test";
import assert from "node:assert/strict";
import {IslandRoom} from "../src/island.js";
import {course} from "../../frontend/field/places.js";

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
  for(const vehicle of ["jeep","copper","amber","reed","heron","tern"]){
    const v=room.fleet[vehicle],original=v.x;
    for(const u of [a,b,c]){
      room.tick();u.send({type:"move",x:v.x,y:v.y,z:v.z});
      u.send({type:"board",vehicle});
    }
    assert.equal(a.p.seat,0);assert.equal(b.p.seat,v.kind==="boat"?-1:1);assert.equal(c.p.vehicle,null);
    c.send({type:"move",x:v.x+8,z:v.z,y:v.y});
    const motion={type:"move",x:v.x,z:v.z,y:v.y,drive:{id:v.id,x:v.x+.1,y:v.y,z:v.z}};
    b.send(motion);assert.equal(v.x,original);a.send(motion);assert.equal(v.x,motion.drive.x);
    if(v.seats.length===2){
      b.send({type:"swap"});assert.equal(b.p.seat,1);
      a.send({type:"leave"});b.send({type:"swap"});assert.equal(b.p.seat,0);
    }
    for(const u of [a,b,c])u.send({type:"leave"});
    assert.ok(v.seats.every(id=>id===null));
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
