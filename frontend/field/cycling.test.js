import assert from "node:assert/strict";
import test from "node:test";
import { bicycles, bikeContact, cycleExit, cycleSupport, parkCycle, pedal, validCycleMove, wheelRadius, wheelbase } from "./cycling.js";
import { createFleet, onboardPoint } from "./fleet.js";
import { startVehicleStep, advanceVehicleStep } from "./actions.js";
import { course, houses, jetty, jettyFloor, landingPosts, obstacle, plotPoint, solids } from "./places.js";
import { ground } from "./island.js";
import { circuit, radius } from "./planet.js";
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

test("short steering taps respond from rest and release promptly at speed",()=>{
  for(const hz of [30,60,120])for(const speed of [0,1,5,10]){
    const v=cycle(0,-30,0),start={...v};
    v.speed=speed;
    ride(v,.24,speed?1:0,1,false,hz);
    assert.ok(v.heading>.17&&v.heading<.402);
    const heading=v.heading;
    ride(v,.24,speed?1:0,0,false,hz);
    assert.ok(v.heading-heading<.077);
    assert.ok(Math.abs(v.spin)<.01);
    if(!speed)assert.ok(course(start,v).distance<1e-7);
  }
});

test("S brakes to rest before backing up and the rider can release the brakes on a hill",()=>{
  for(const hz of [30,60,120]){
    const v=cycle(0,-30,Math.PI);
    v.speed=9;
    ride(v,.91,-1,0,false,hz);
    assert.equal(v.speed,0);
    const rest={...v};
    ride(v,1.5,0,0,false,hz);
    assert.equal(v.speed,0);
    assert.ok(course(rest,v).distance<.00001);
    ride(v,.4,-1,0,false,hz);
    assert.ok(v.speed< -1);
    ride(v,1,1,0,true,hz);
    assert.equal(v.speed,0);
    v.speed=7;
    ride(v,1.5,-1,0,false,hz);
    assert.ok(v.speed< -1.5);
  }
});

test("coasting slows progressively even on a downhill path",()=>{
  for(const hz of [30,60,120]){
    const v=cycle(0,-30,Math.PI),start={...v};
    v.speed=10;
    let last=10;
    for(let k=0;k<4*hz;k++){
      ride(v,1/hz,0,0,false,hz);
      assert.ok(v.speed<=last&&v.speed>=0);
      last=v.speed;
    }
    assert.equal(v.speed,0);
    assert.ok(course(start,v).distance<15);
  }
});

test("a rider can turn away from a fence without reversing",()=>{
  const v=cycle(1,-29,0),count=solids.length;
  try{
    obstacle(1,-26,ground(1,-26)-.3,1,.13,1.5);
    ride(v,1.5,1);
    assert.ok(v.bump);
    const point={...v};
    ride(v,1.35,0,1);
    assert.ok(v.heading>1.4);
    ride(v,.95,1);
    assert.ok(course(point,v).distance>2);
  }finally{solids.length=count}
});

test("centering the view after a glance preserves pole transport and small thumb errors",async()=>{
  const {cycleInput,followCycle}=await import("./cycling.js");
  const v=cycle(0,circuit/4-1,0),s={bike:v,yaw:0,pitch:0};
  assert.equal(cycleInput({x:.073,y:.94}).turn,0);
  assert.equal(cycleInput({x:.36,y:.91}).forward,1);
  assert.ok(cycleInput({x:.36,y:.91}).turn>.15);
  for(let i=0;i<90;i++){
    const before={...v};
    ride(v,1/60,1);
    followCycle(s,before,1/60);
    assert.ok(Math.abs(Math.sin(s.yaw-v.heading))<.0001);
  }
  assert.ok(Math.cos(s.frameTurn)<-.9);
  s.yaw+=.96;s.pitch=.42;
  followCycle(s,{...v},1/60,true);
  for(let i=0;i<32;i++)followCycle(s,{...v},1/60);
  assert.ok(Math.abs(s.yaw-v.heading)>.9);
  for(let i=0;i<80;i++)followCycle(s,{...v},1/60);
  assert.ok(Math.abs(Math.sin(s.yaw-v.heading))<.004);
  assert.ok(Math.abs(s.pitch)<.004);
});

test("tapping dismount at cruising speed brakes before putting either foot down",async()=>{
  const {createStep}=await import("./movement.js");
  const v=cycle(0,-30,0);
  v.speed=9;
  const s={...onboardPoint(v,0),cycling:true,bike:v,vehicle:v,seat:0,fleet:{bike:v},
    seaEpoch:0,dismounting:true,food:[],visitors:new Map(),vx:0,vy:0,vz:0,yaw:0,facing:0,pitch:0};
  let released=0;
  const step=createStep({s,keys:new Set(["KeyW"]),stick:{},touch:{},session:{stepParked(){}},
    exitVehicle(){released++},dazed:()=>false});
  for(let i=0;i<160&&!released;i++){
    step(1/60,i/60);
    if(s.vehicleStep)assert.equal(v.speed,0);
  }
  assert.equal(released,1);
  assert.ok(!bikeContact(s,v));
});

test("both wheels follow the ground as a bike drops over the two steepest crests",()=>{
  // Measure the outside of the rendered wheel independently of the contact
  // solver. The lowest point on a hill need not be straight below the hub.
  for(const [name,ticks] of [["juniper",116],["bluebell",109]]){
    const bike=createFleet()[name];
    ride(bike,(ticks-12)/60,1);
    for(let i=0;i<12;i++){
      ride(bike,1/60,1);
      assert.equal(bike.float,0);
      const pitch=bike.pitch;
      for(const along of [-wheelbase/2,wheelbase/2]){
        let gap=Infinity;
        for(let j=-12;j<=12;j++){
          const angle=pitch+j*.094;
          const y=bike.y-along*Math.sin(pitch)+wheelRadius*(Math.cos(pitch)-Math.cos(angle));
          const z=along*Math.cos(pitch)+wheelRadius*(Math.sin(pitch)-Math.sin(angle));
          const p=wheelPoint({...bike,y},0,z);
          gap=Math.min(gap,Math.hypot(radius+y,z)-radius-ground(p.x,p.z));
        }
        assert.ok(Math.abs(gap)<.055,`${name} wheel clearance ${gap}`);
      }
    }
    assert.ok(bike.pitch>1);
  }
});

test("the path meets the timber ramp across its width and riders can cross in both directions",()=>{
  for(const east of [-.95,0,.95]){
    const p=plotPoint(jetty,east,-2.46);
    const step=jettyFloor(p.x,p.z)-ground(p.x,p.z);
    assert.ok(step>0 && step<.075);
  }
  for(const heading of [0,Math.PI]){
    const start=heading?71.38:64.7;
    const v=cycle(jetty.x,start,heading);
    ride(v,heading?1.45:1.05,1);
    assert.ok(heading?v.z<67:v.z>68.5);
    assert.ok(!v.bump && v.speed>4);
  }
});

test("a narrow window keeps keyboard coasting and joystick braking separate",async()=>{
  const {createStep}=await import("./movement.js");
  const bike=cycle(0,-30,0),keys=new Set(["KeyW"]);
  const s={...onboardPoint(bike,0),cycling:true,bike,vehicle:bike,seat:0,fleet:{bike},
    seaEpoch:0,food:[],visitors:new Map(),vx:0,vy:0,vz:0,yaw:0,facing:0,pitch:0};
  const stick={engaged:false,x:0,y:0,lift:0};
  const step=createStep({s,keys,stick,touch:{matches:true},session:{stepParked(){}},dazed:()=>false});
  let frame=0;
  const run=ticks=>{for(let i=0;i<ticks;i++)step(1/60,frame++/60)};
  run(60);
  const freewheel=bike.speed;
  keys.clear();run(15);
  assert.ok(bike.speed<freewheel && bike.speed>freewheel-2);
  stick.engaged=true;stick.y=1;
  run(18);const held=bike.speed;
  stick.engaged=false;stick.y=0;
  run(15);
  assert.ok(bike.speed<held-3);
  keys.add("KeyW");run(14);
  const again=bike.speed;
  keys.clear();run(15);
  assert.ok(bike.speed>again-2);
});
