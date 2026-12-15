import test from "node:test";
import assert from "node:assert/strict";
import {bearingChange,circuit,radius,travel} from "./planet.js";
import {course} from "./places.js";
import {createFleet,onboardPoint,seatTurn} from "./fleet.js";
import {driverView,remoteIsland} from "./remote-island.js";

const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
function advance(p,d){
  const next={x:p.x,z:p.z};
  const frame=travel(next,Math.sin(p.facing)*d,Math.cos(p.facing)*d);
  return {...p,...next,facing:p.facing+frame};
}

test("an observer sees constant speed and a straight flight line through both poles and the date line",()=>{
  for(const [x,z,h] of [[0,circuit/4-.65,0],[34,-circuit/4+.65,Math.PI],[circuit/2-.44,32,1.49],[15,circuit/4-.67,.022]]){
    const s={visitors:new Map(),fleet:{}},view=remoteIsland(s);
    const a={id:"pilot",mode:"jet",x,z,y:24,facing:h};
    const b=advance(a,1.3);
    [a,b].forEach((p,i)=>view.receive({time:i*.1,players:[p],fleet:{}},"other",i*.1));
    for(let i=0;i<=12;i++){
      const expected=advance(a,1.3*i/12);
      view.sample(.18+i/120);
      const p=s.visitors.get(a.id);
      assert.ok(course(p,expected).distance<1e-7);
      const frame=bearingChange(expected.x,expected.z,p.x,p.z);
      assert.ok(Math.abs(turn(p.facing-expected.facing-frame))<1e-7);
    }
  }
});

test("wheel animation keeps spinning forward at speed between broadcasts",()=>{
  for(const [id,r] of [["jeep",.42],["kingfisher",.36]]){
    const s={fleet:createFleet(),visitors:new Map()},v=s.fleet[id],view=remoteIsland(s);
    for(const t of [0,.2]){
      const pose={...v,seats:["driver"],x:0,z:0,y:0,speed:10,phase:t*10/r,sampleTime:t};
      view.receive({time:t,players:[],fleet:{[id]:pose}},"observer",t);
    }
    view.sample(.28);
    assert.ok(Math.abs(v.phase-1/r)<1e-8);
  }
});

test("a passenger keeps facing down the road through a pole during a burst of late packets",()=>{
  const s={visitors:new Map(),fleet:createFleet(),seat:1,yaw:0};
  const v=s.vehicle=s.fleet.jeep,view=remoteIsland(s);
  const origin={x:51,z:Math.PI*radius/2-2.95,facing:0};
  let last;
  function send(i,now){
    const p=advance(origin,9*i/30);
    view.receiveRide({...v,...p,seats:["d","r"],heading:p.facing,speed:9,sampleTime:i/30},i/30,now);
  }
  for(let frame=0;frame<96;frame++){
    const t=frame/120;
    if(frame===56)for(let i=9;i<14;i++)send(i,t);
    if(frame%4===0 && (frame<36||frame>=56))send(frame/4,t);
    view.sample(t);
    const seat=onboardPoint(v,1);
    assert.equal(course(seat,s).distance,0);
    const yaw=s.yaw+seatTurn(v,seat);
    if(last){
      const frameTurn=bearingChange(last.x,last.z,s.x,s.z);
      assert.ok(Math.abs(turn(yaw-last.yaw-frameTurn))<.001);
      assert.ok(course(last,s).distance<.11);
    }
    last={x:s.x,z:s.z,yaw};
  }
  assert.ok(Math.abs(Math.cos(s.frameTurn)+1)<1e-6);
});

test("the local camera, seat and wheels share one pose across the polar seam",()=>{
  const fleet=createFleet(),car=fleet.alpine;
  Object.assign(car,{x:circuit/2-.05,z:74,heading:Math.PI/2,phase:6.2,speed:8});
  const previous={...car};
  const rotation=travel(car,.13,0);
  car.heading+=rotation+.03;
  car.phase=.21;
  const s={fleet,vehicle:car,jeep:car,driving:true,seat:0,yaw:car.heading+.4,frameTurn:rotation};
  const state=structuredClone(s);
  const view=driverView(s,previous,.5);
  assert.equal(view.jeep,view.vehicle);
  assert.equal(view.jeep,view.fleet.alpine);
  assert.ok(Math.abs(course(previous,view.jeep).distance-course(view.jeep,car).distance)<1e-8);
  assert.ok(course(view,onboardPoint(view.jeep,0)).distance<1e-8);
  assert.ok(Math.abs(view.yaw-view.jeep.heading-.4)<1e-8);
  assert.ok(view.jeep.phase>6.2 && view.jeep.phase<6.5);
  assert.deepEqual(s,state);
  for(const change of [{seat:1},{vehicleStep:{}},{driving:false}]){
    const next={...s,...change};
    assert.equal(driverView(next,previous,.5),next);
  }
  car.revision++;
  assert.equal(driverView(s,previous,.5),s);
});
