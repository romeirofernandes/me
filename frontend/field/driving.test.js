import test from "node:test";
import assert from "node:assert/strict";
import {createFleet,separate,onboardPoint} from "./fleet.js";
import {drive,jeepContact,wheelPoint} from "./driving.js";
import {course} from "./places.js";

test("the trail Jeep accelerates, steers under load and stops under braking",()=>{
  const v=createFleet().jeep,origin={...v};
  for(let i=0;i<48;i++)drive(v,1,.4,false,1/60);
  assert.ok(v.speed>3);assert.ok(course(origin,v).distance>1);assert.ok(v.heading>origin.heading+.05);
  for(let i=0;i<60;i++)drive(v,0,0,true,1/60);
  assert.equal(v.speed,0);
  for(let i=0;i<30;i++)drive(v,-1,0,false,1/60);
  assert.ok(v.speed<0);
  const before={...v};drive(v,-1,0,false,1/60,()=>true);
  assert.equal(v.speed,0);assert.equal(v.x,before.x);assert.equal(v.z,before.z);
});
test("each seat occupies its own space and the walker clears the Jeep body",()=>{
  const fleet=createFleet();
  for(const v of Object.values(fleet).filter(v=>v.seats.length===2)){
    const a=onboardPoint(v,0),b=onboardPoint(v,1);
    assert.ok(course(a,b).distance>.6);
  }
  const v=fleet.jeep,p={...wheelPoint(v,.8,-.2),y:v.y};
  assert.ok(jeepContact(p,v));assert.ok(!jeepContact(p,v,.26));
  const peer={...p};assert.ok(separate(p,peer,.6));assert.ok(course(p,peer).distance>.49);
});
