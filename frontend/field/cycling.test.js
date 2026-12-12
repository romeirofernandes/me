import assert from "node:assert/strict";
import test from "node:test";
import { bicycles, bikeContact, cycleExit, cycleSupport, parkCycle, pedal, validCycleMove } from "./cycling.js";
import { createFleet, onboardPoint } from "./fleet.js";
import { startVehicleStep, advanceVehicleStep } from "./actions.js";
import { course, houses, landingPosts, obstacle, plotPoint, solids } from "./places.js";
import { ground } from "./island.js";
import { circuit } from "./planet.js";
import { wheelPoint } from "./driving.js";
import { grove } from "./landscape.js";
import { waveHeight } from "./waves.js";

function cycle(x,z,heading){
  const bike=Object.assign(createFleet().kingfisher,{x,z,heading,y:Math.max(0,ground(x,z))});
  parkCycle(bike);
  return bike;
}
function ride(v,seconds,input,turn=0,brake=false,hz=60,people=new Map()){
  for(let i=0;i<seconds*hz;i++){
    v.t=(v.t||0)+1/hz;
    pedal(v,input,turn,brake,1/hz,v.t,[],people);
    assert.ok([v.x,v.z,v.y,v.speed,v.pitch,v.crank,v.heading,v.roll].every(Number.isFinite));
  }
}

test("the seven touring cycles start clear, have one seat and can pedal away",()=>{
  const count=solids.length;
  const patches=grove(24);
  try{
    assert.equal(bicycles.length,7);
    for(const spec of bicycles){
      const fleet=createFleet(),v=fleet[spec.id],origin={...v};
      assert.deepEqual(v.seats,[null]);assert.ok(v.y>0);
      const s={fleet,vehicle:v,visitors:new Map()};
      assert.ok(cycleExit(s),v.name);
      for(let i=0;i<90;i++)pedal(v,1,0,false,1/60,i/60,Object.values(fleet));
      assert.ok(course(origin,v).distance>2,v.name);
      assert.ok(v.speed>2 && Math.abs(v.crank)>.01,v.name);
    }
  }finally{
    solids.length=count;
    for(const mesh of patches)mesh.geometry.dispose();
  }
});
test("steering leans into turns, coasting freewheels, brakes hold, and S backs up",()=>{
  for(const hz of [30,60,120]){
    const v=cycle(0,-28,0);
    ride(v,1.2,1,.64,false,hz);
    assert.ok(v.speed>2&&v.roll<-.12&&v.heading>.3);
    const {phase,crank}=v;
    ride(v,.25,0,0,false,hz);
    assert.notEqual(v.phase,phase);assert.equal(v.crank,crank);
    ride(v,1.5,0,0,true,hz);assert.equal(v.speed,0);
    const start={...v};
    ride(v,1,-1,0,false,hz);
    assert.ok(v.speed<0&&v.speed>=-2.25);assert.ok(course(start,v).distance>.35);
  }
});
test("a downhill run carries farther, with repeatable acceleration across frame rates",()=>{
  const distances=[];
  for(const hz of [30,60,120]){
    const down=cycle(0,-30,Math.PI),up=cycle(0,-30,0);
    ride(up,1.4,1,0,false,hz);ride(down,1.4,1,0,false,hz);
    assert.ok(down.speed>up.speed);
    distances.push(course({x:0,z:-30},down).distance);
  }
  assert.ok(Math.max(...distances)-Math.min(...distances)<.32);
});
test("floats deploy offshore and fold on land without trapping the rider",()=>{
  const v=cycle(60,0,Math.PI/2);
  ride(v,4,1);
  assert.equal(v.float,1);assert.ok(v.speed>2&&v.speed<4);
  assert.ok(Math.abs(v.y+.245-waveHeight(v.x,v.z,v.t))<.14);
  ride(v,1,0,0,true);
  const before=v.y;
  ride(v,1.5,0,0,true);
  assert.ok(Math.abs(v.y-before)>.04);
  const pond=cycle(18,13,0);
  assert.equal(pond.float,1);ride(pond,5,1);
  assert.equal(pond.float,0);assert.ok(pond.y>.5);
});
test("the polar cliffs and trail fences stop the front wheel and allow reversing",()=>{
  const cliff=cycle(17,61,0);
  ride(cliff,4,1);
  assert.ok(cliff.bump);const z=cliff.z;
  ride(cliff,1.3,-1);assert.ok(cliff.z<z-.35);
  const v=cycle(1,-29,0),count=solids.length;
  try{
    obstacle(1,-26,ground(1,-26)-.3,1,.13,1.5);
    ride(v,2,1);
    assert.ok(v.z< -26.5&&v.bump);
    const at=v.z;
    ride(v,1,-1);assert.ok(v.z<at-.25);
  }finally{solids.length=count}
});
test("the front tyre stops short of a walker and a swimmer can dive under the floats",()=>{
  const v=cycle(0,-28,0),p={...wheelPoint(v,0,3),y:v.y};
  ride(v,2,1,0,false,60,new Map([["friend",p]]));
  assert.ok(course(v,p).distance>.86);assert.ok(v.bump);
  const b=cycle(92,0,0);
  assert.equal(bikeContact({...b,y:b.y-2.3},b),false);
  const swimmer={...b,y:b.y-1.13};
  assert.equal(bikeContact(swimmer,b),true);
  assert.equal(bikeContact(swimmer,b),false);
});
test("the bicycle crosses a pole and longitude seam in one continuous great-circle frame",()=>{
  const pole=cycle(0,circuit/4-2,0),seam=cycle(circuit/2-2,15,Math.PI/2);
  ride(pole,1.5,1);ride(seam,2,1);
  assert.ok(Math.abs(pole.x)>circuit/2-1&&Math.cos(pole.heading)<-.99);
  assert.ok(seam.x<0);
  for(const v of [pole,seam])assert.ok(Math.abs(v.y-cycleSupport(v,v.t).height)<.1);
});
test("mounts end on the saddle and dismounts choose an unoccupied side",()=>{
  const v=cycle(0,-28,0);
  const s={vehicle:v,seat:0,fleet:{bike:v},visitors:new Map(),...wheelPoint(v,-1,0),y:v.y,yaw:.23,facing:.2};
  startVehicleStep(s,true);
  for(let i=0;i<120&&!advanceVehicleStep(s,1/60,i/60);i++)assert.ok(Number.isFinite(s.y));
  assert.ok(course(s,onboardPoint(v,0)).distance<.0001);
  s.vehicleStep=null;v.speed=5;startVehicleStep(s,false);
  assert.equal(s.vehicleStep,null);
  v.speed=0;const out=cycleExit(s);s.visitors.set("guest",out);
  const other=cycleExit(s);assert.equal(other.side,-out.side);
  startVehicleStep(s,false);
  for(let i=0;i<120&&!advanceVehicleStep(s,1/60,i/60);i++)assert.ok(Number.isFinite(s.y));
  assert.ok(course(s,other).distance<.001 && !bikeContact(s,v));
});
test("room validation rejects impossible bicycle heights, indoor shortcuts and skipped posts",()=>{
  const v=cycle(1,-29,0);
  assert.ok(!validCycleMove(v,{...v,y:52}));
  assert.ok(!validCycleMove(v,{...v,speed:29}));
  const h=houses[0];
  const a=plotPoint(h,-6,0),b=plotPoint(h,6,0);
  assert.ok(!validCycleMove(a,{...b,y:ground(b.x,b.z)}));
  const post=landingPosts[0],left=plotPoint(post,-.85,0),right=plotPoint(post,.85,0);
  assert.ok(!validCycleMove(left,{...right,y:ground(right.x,right.z)}));
});
