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
