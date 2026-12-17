import test from "node:test";
import assert from "node:assert/strict";
import { approach, launch, stepFlight, canLaunch, requestLaunch, requestedPad, padClearance, goAround, barrelRoll, rollAngle, rollDuration } from "./flight.js";
import { moorings, course } from "./places.js";
import { ground } from "./island.js";
import { renderBudget } from "./quality.js";

const stick={x:0,y:0,lift:0}, keys=new Set();
for(const pad of moorings) {
  test("Fly, land and relaunch at "+pad.house.name,()=>{
    const s={};
    launch(s,true);
    approach(s,pad);
    for(let i=0;i<1800 && s.flight;i++)stepFlight(s,keys,stick,1/60);
    assert.equal(s.parked,pad);
    assert.ok(course(s,pad).distance<3);
    assert.equal(s.y,ground(s.x,s.z));
    assert.ok(canLaunch(s));
    launch(s);
    for(let i=0;i<480;i++)stepFlight(s,keys,stick,1/60);
    assert.ok(s.y>22 && !s.flight.departing);
  });
}
test("A slow device sheds pixels and recovers only after sustained fast frames",()=>{
  const budget=renderBudget(true), initial=budget(0);
  for(let i=0;i<50;i++)budget(.05);
  assert.ok(budget(0).pixels<initial.pixels);
  for(let i=0;i<600;i++)budget(1/60);
  assert.equal(budget(0),initial);
});

test("A change of destination during descent climbs clear before crossing the globe",()=>{
  const s={};
  launch(s,true);
  approach(s,moorings[0]);
  for(let i=0;i<1500 && s.y>14;i++)stepFlight(s,keys,stick,1/60);
  assert.ok(s.flight && s.y<=14);
  const start={x:s.x,z:s.z};
  approach(s,moorings[1]);
  for(let i=0;i<60;i++)stepFlight(s,keys,stick,1/60);
  assert.ok(course(s,start).distance<.01);
  assert.ok(s.y>14);
  for(let i=0;i<1800 && s.flight;i++)stepFlight(s,keys,stick,1/60);
  assert.equal(s.parked,moorings[1]);
});

test("Touch and keyboard inputs bank, accelerate and climb together",()=>{
  const keyboard={}, touch={};
  launch(keyboard,true);
  launch(touch,true);
  const startHeight=touch.y;
  const held=new Set(["KeyD","KeyW","Space"]);
  for(let i=0;i<90;i++){
    stepFlight(keyboard,held,stick,1/60);
    stepFlight(touch,keys,{x:1,y:1,lift:1},1/60);
  }
  assert.deepEqual(touch,keyboard);
  assert.ok(touch.flight.speed>18 && touch.y>startHeight+9 && touch.flight.bank<-.4);
});

for(const side of [-1,1])for(const hz of [30,60,120]){
  test("A barrel roll returns to level flight at "+hz+" Hz, side "+side,()=>{
    const s={},straight={};
    launch(s,true);launch(straight,true);
    assert.equal(barrelRoll(s,side),true);
    assert.equal(barrelRoll(s,-side),false);
    let high=s.y, lateral=0, maxAngle=0;
    for(let i=0;i<Math.ceil(hz*rollDuration);i++){
      stepFlight(s,keys,stick,1/hz);
      stepFlight(straight,keys,stick,1/hz);
      high=Math.max(high,s.y);
      lateral=Math.max(lateral,course(s,straight).distance);
      maxAngle=Math.max(maxAngle,-side*rollAngle(s.flight));
    }
    assert.ok(high>straight.y+1.9);
    assert.ok(lateral>.6);
    assert.ok(maxAngle>6.25);
    assert.equal(s.flight.roll,null);
    assert.ok(Math.abs(straight.y-s.y)<1e-6);
    assert.ok(course(s,straight).distance<.2);
    assert.equal(barrelRoll(s),true);
  });
}
test("The pilot can request a destination mid-roll, never roll on approach or on the pad",()=>{
  const s={};
  launch(s,true);
  barrelRoll(s);approach(s,moorings[4]);
  for(let i=0;i<1600 && s.flight;i++){
    assert.equal(barrelRoll(s),false);
    stepFlight(s,keys,stick,1/60);
  }
  assert.equal(s.parked,moorings[4]);
  assert.equal(barrelRoll(s),false);
  launch(s);
  assert.equal(barrelRoll(s),false);
});

test("the opening route and E prompt lead to the same pad",async()=>{
  const {nearestPad}=await import("./flight.js");
  const s={};
  launch(s,true);
  assert.equal(nearestPad(s),moorings[0]);
  assert.equal(s.yaw,course(s,nearestPad(s)).bearing);
});

test("gear extends gradually, the nose flares, and the pilot steps down only after contact",async()=>{
  const {gearHeight,goAround}=await import("./flight.js");
  const {cabinPose,fromApron,onApron}=await import("./jet-transfer.js");
  for(const pad of moorings){
    for(const hz of [30,60,120]){
      const s={};
      launch(s,true);approach(s,pad);
      let prevGear=0,high=0,prevY=Infinity,observed=false;
      for(let i=0;i<hz*22 && !s.flight.transfer;i++){
        stepFlight(s,keys,stick,1/hz);
        const f=s.flight;
        assert.ok(Math.abs(f.gear-prevGear)<.05);
        prevGear=f.gear;
        if(f.final){
          observed=true;
          assert.ok(s.y<=prevY+.000001);
          assert.ok(s.y>=ground(pad.x,pad.z)+gearHeight-.0001);
          prevY=s.y;
          high=Math.max(high,f.nose);
        }
      }
      const f=s.flight;
      assert.ok(f.transfer&&!f.transfer.boarding&&observed&&high>.05);
      assert.ok(Math.abs(prevY-s.y)<.025);
      assert.equal(f.gear,1);
      assert.equal(f.speed,0);
      assert.equal(f.power,0);
      assert.equal(f.open,0);
      assert.equal(s.vy,0);
      assert.ok(course(s,pad).distance<.0001);
      const out=f.transfer.outside;
      const local=fromApron(pad,out);
      assert.ok(course(onApron(pad,local.x,local.z),out).distance<.000001);
      let open=false;
      for(let i=0;i<hz*4 && s.flight;i++){
        assert.equal(barrelRoll(s),false);
        goAround(s);approach(s,moorings[4]);
        assert.equal(s.flight.target,null);
        if(cabinPose(f.transfer).visible&&f.open===1)open=true;
        assert.ok(course(s,pad).distance<.0001);
        stepFlight(s,keys,stick,1/hz);
      }
      assert.ok(open&&canLaunch(s));
      assert.ok(course(s,out).distance<.00001);
      launch(s);
      const pose=cabinPose(s.flight.transfer);
      assert.ok(Math.abs(pose.x-local.x)+Math.abs(pose.z-local.z)<1e-7);
      for(let i=0;i<hz*4 && s.flight.transfer;i++){
        assert.equal(s.y,ground(pad.x,pad.z)+gearHeight);
        assert.equal(s.flight.power,0);
        stepFlight(s,keys,stick,1/hz);
      }
      assert.ok(s.flight.departing&&s.flight.open===0);
    }
  }
});

test("a go-around cancels the last metres of descent, including just above the gear",async()=>{
  const {gearHeight,goAround}=await import("./flight.js");
  const s={},pad=moorings[4];
  launch(s,true);approach(s,pad);
  for(let i=0;i<1200&&s.y>ground(pad.x,pad.z)+gearHeight+.22;i++)stepFlight(s,keys,stick,1/60);
  assert.ok(s.flight.final);
  goAround(s);
  for(let i=0;i<300;i++){
    stepFlight(s,keys,stick,1/60);
    assert.ok(!s.flight.transfer&&!s.flight.final);
    assert.ok(s.y>=ground(s.x,s.z)+gearHeight);
  }
  assert.ok(s.y>22&&s.flight.speed>7);
});

test("a pilot chooses the clear side of the aircraft and can return from behind the wing",async()=>{
  const {cabinStep,cabinPose,onApron}=await import("./jet-transfer.js");
  for(const pad of moorings){
    const spot=cabinStep({},pad,false);
    const s={fleet:{bike:{kind:"bike",...spot.outside,y:ground(pad.x,pad.z)}}};
    assert.equal(cabinStep(s,pad,false).side,-spot.side);
    for(const side of [-1,1]){
      const start={...onApron(pad,side*1.26,-3.3),yaw:0,facing:0};
      const step=cabinStep(start,pad,true);
      for(let i=0;i<=100;i++){
        step.progress=.245*i/100;
        const p=cabinPose(step);
        if(p.z<-.43&&p.z>-1.58)assert.ok(Math.abs(p.x)>3);
      }
    }
  }
});

test("the explorer can walk up to a parked jet without passing through the cabin or wings",async()=>{
  const {jetContact,onApron}=await import("./jet-transfer.js");
  for(const pad of moorings){
    for(const [x,z] of [[.3,1],[-.21,-1.11],[1.8,-1.13],[-2,-1.13]]){
      const p={...onApron(pad,x,z),y:ground(pad.x,pad.z)};
      assert.equal(jetContact(p,pad),true);
      assert.equal(jetContact({...p,y:p.y+2.6},pad),false);
    }
    const s={};launch(s,true);approach(s,pad);
    for(let i=0;i<1800&&s.flight;i++)stepFlight(s,keys,stick,1/60);
    assert.equal(jetContact(s,pad),false);
  }
});

test("other explorers see the jet stay on its wheels during the last step",async()=>{
  const {remoteIsland}=await import("./remote-island.js");
  const s={fleet:{},visitors:new Map()};
  const session=remoteIsland(s);
  const send=(time,pose)=>session.receive({time,players:[{id:"other",...pose}],fleet:{}},null,time);
  const cabin={x:-1.95,z:1.32,boarding:false};
  const jet={x:3,z:2,y:7,mode:"jet",gear:1,facing:1,gearDown:true,power:0};
  send(1,{...jet,cabin:{...cabin,progress:.4},open:1});
  send(1.1,{...jet,cabin:{...cabin,progress:.1},open:.56});
  send(1.2,{x:1,z:3,y:6.3,mode:"walk",facing:2,parked:0});
  const visitor=s.visitors.get("other");
  session.sample(1.23);
  assert.ok(Math.abs(visitor.cabin.progress-.25)<.0001);
  assert.ok(Math.abs(visitor.open-.78)<.0001);
  session.sample(1.34);
  assert.equal(visitor.mode,"jet");
  assert.equal(visitor.x,3);
  assert.equal(visitor.y,7);
  session.sample(1.42);
  assert.equal(visitor.mode,"walk");
  assert.equal(visitor.cabin,undefined);
  assert.equal(visitor.parked,0);
});

test("a go-around and immediate landing retry keep the view and struts continuous",async()=>{
  const {goAround}=await import("./flight.js");
  const {pilotView}=await import("./pilot.js");
  for(const pad of moorings)for(const hz of [30,60,120]){
    const s={};launch(s,true);approach(s,pad);
    const delta=1/hz;
    for(let i=0;i<hz*21&&!s.flight.transfer;i++){
      stepFlight(s,keys,stick,delta);
      if(!s.flight.final)continue;
      const retry={...s,flight:{...s.flight}};
      const view=()=>pilotView(retry,1.6,false)?.yaw??retry.yaw;
      const change=before=>Math.abs(Math.atan2(Math.sin(view()-before),Math.cos(view()-before)));
      const before=view();
      goAround(retry);
      stepFlight(retry,keys,stick,delta);
      assert.ok(change(before)<1.4*delta);
      const gear=retry.flight.gear,turn=view();
      approach(retry,pad);
      stepFlight(retry,keys,stick,delta);
      assert.ok(change(turn)<1.4*delta);
      assert.ok(Math.abs(retry.flight.gear-gear)<1.5*delta);
    }
    assert.ok(s.flight.transfer);
  }
});

test("a visitor blocking the exit late in the descent never flips the pilot camera",async()=>{
  const {cabinStep}=await import("./jet-transfer.js");
  const {pilotView}=await import("./pilot.js");
  const s={visitors:new Map()},pad=moorings[0];
  const preferred=cabinStep(s,pad,false);
  launch(s,true);approach(s,pad);
  for(let i=0;i<1200&&s.flight.viewSide!==preferred.side;i++)stepFlight(s,keys,stick,1/60);
  assert.ok(s.flight.final);
  s.visitors.set("walker",preferred.outside);
  const view=()=>pilotView(s,1.6,false).yaw;
  let previous=view();
  for(let i=0;i<120&&(!s.flight.transfer||s.flight.transfer.progress>.63);i++){
    stepFlight(s,keys,stick,1/60);
    assert.ok(Math.abs(Math.atan2(Math.sin(view()-previous),Math.cos(view()-previous)))<.2);
    previous=view();
  }
  assert.equal(s.flight.transfer.side,-preferred.side);
  assert.equal(s.flight.viewSide,-preferred.side);
});

test("the portrait camera stays clear of Studio trees while climbing in and out",async()=>{
  const {pilotView}=await import("./pilot.js");
  const {grove}=await import("./landscape.js");
  const {bend,centerGlobe}=await import("./globe.js");
  const {solids}=await import("./places.js");
  const {Group,Raycaster,Vector3}=await import("three");
  const count=solids.length,forest=grove(24),world=new Group(),axes=new Group();
  const ray=new Raycaster(),direction=new Vector3(),origin=new Vector3();
  axes.scale.z=-1;axes.add(world);
  for(const patch of forest){bend(patch);world.add(patch)}
  try{
    const s={};
    launch(s,true);approach(s,moorings[0]);
    let landed=false;
    for(let i=0;i<1600;i++){
      stepFlight(s,keys,stick,1/60);
      if(!s.flight){
        landed=true;launch(s);
      }
      if(landed&&!s.flight.transfer&&!s.flight.viewSide)break;
      if(!s.flight.transfer&&!s.flight.viewSide)continue;
      centerGlobe(world,s);axes.updateMatrixWorld();
      for(const framing of [.38,.59,1.6]){
        const {yaw,pitch,back,x,height,z}=pilotView(s,framing,false);
        direction.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
        origin.set(x,s.y+height,z).addScaledVector(direction,-back);
        ray.set(origin,direction);ray.far=back;
        assert.equal(ray.intersectObjects(forest).length,0);
      }
    }
    assert.ok(landed && s.flight.departing);
  }finally{
    solids.length=count;
    for(const mesh of forest)mesh.geometry.dispose();
  }
});

test("a queued pilot can wait, change destination, go around or land when the other jet leaves",()=>{
  for(const [i,pad] of moorings.entries()){
    const s={padControl:{}};
    launch(s,true);
    approach(s,pad);
    for(let j=0;j<1800;j++)stepFlight(s,keys,stick,1/60);
    assert.ok(s.flight.waiting && !s.flight.final && s.y>26);
    assert.ok(s.flight.speed<.01 && course(s,pad).distance<11);
    assert.equal(requestedPad(s),i);
    s.padControl.paused=true;
    assert.equal(requestedPad(s),undefined);
    s.padControl.paused=false;
    const other=moorings[(i+1)%moorings.length];
    approach(s,other);
    assert.equal(requestedPad(s),undefined);
    assert.equal(s.flight.waiting,false);
    goAround(s);
    assert.equal(s.flight.target,null);
    approach(s,pad);
    padClearance(s,i);
    stepFlight(s,keys,stick,1/60);
    assert.ok(s.flight.final);
    s.padControl.paused=true;
    for(let j=0;j<720 && s.flight;j++){
      assert.equal(requestedPad(s),i);
      stepFlight(s,keys,stick,1/60);
    }
    assert.equal(s.parked,pad);
    assert.equal(requestedPad(s),undefined);
  }
});

test("takeoff waits on foot and cannot start from a cancelled or stale clearance",()=>{
  const pad=moorings[0],s={x:pad.x,z:pad.z,y:ground(pad.x,pad.z),yaw:0,facing:0,pitch:0,grounded:true,padControl:{}};
  requestLaunch(s);
  assert.equal(requestedPad(s),0);
  requestLaunch(s);
  padClearance(s,0);
  assert.ok(!s.flight);
  requestLaunch(s);
  s.x+=12;
  padClearance(s,0);
  assert.ok(!s.flight && !s.padControl.pending);
  s.x=pad.x;
  requestLaunch(s);
  padClearance(s,1);
  assert.equal(requestedPad(s),0);
  assert.ok(!s.flight);
  padClearance(s,0);
  assert.ok(s.flight.transfer.boarding);
  for(let j=0;j<310;j++){
    if(s.y-ground(s.x,s.z)<5)assert.equal(requestedPad(s),0);
    stepFlight(s,keys,stick,1/60);
  }
  assert.ok(s.y>23);
  assert.equal(requestedPad(s),undefined);
});

test("cockpit view levels smoothly and reports vertical clearance over the pad",async()=>{
  const {cockpitPitch}=await import("./pilot.js");
  const {padHeight}=await import("./flight.js");
  for(const pad of moorings){
    for(const aspect of [.46,1.8]){
      const s={};
      launch(s,true);s.first=true;
      approach(s,pad);
      let prior=cockpitPitch(s,aspect),vertical=false;
      for(let n=0;n<1800&&!s.flight.transfer;n++){
        stepFlight(s,keys,stick,1/60);
        if(!s.flight.final)continue;
        const pitch=cockpitPitch(s,aspect);
        assert.ok(Math.abs(pitch-prior)<.021);
        prior=pitch;
        if(course(s,pad).distance<.01&&s.y-s.flight.final.floor>.6){
          assert.ok(Number(padHeight(s))>.5);
          vertical=true;
        }
      }
      assert.ok(vertical && prior>-.12);
      assert.equal(s.first,false);
    }
  }
});

test("a vehicle on the pad delays touchdown and a late pedestrian triggers a new approach",async()=>{
  const {createFleet}=await import("./fleet.js");
  for(const pad of moorings){
    const s={fleet:createFleet(),visitors:new Map()};
    const car=s.fleet.jeep,saved={...car};
    Object.assign(car,{x:pad.x,z:pad.z,y:ground(pad.x,pad.z)});
    launch(s,true);
    approach(s,pad);
    for(let j=0;j<1800;j++)stepFlight(s,keys,stick,1/60);
    assert.ok(s.flight.waiting&&!s.flight.final);
    Object.assign(car,saved);
    for(let j=0;j<120&&!s.flight.final;j++)stepFlight(s,keys,stick,1/60);
    assert.ok(s.flight.final,pad.house.name);
    for(let j=0;j<145;j++)stepFlight(s,keys,stick,1/60);
    s.visitors.set("walker",{...pad,y:ground(pad.x,pad.z),mode:"walk"});
    const low=s.y;
    for(let j=0;j<90;j++)stepFlight(s,keys,stick,1/60);
    assert.ok(s.y>low&&!s.flight.final);
    s.visitors.clear();
    for(let j=0;j<1200&&s.flight;j++)stepFlight(s,keys,stick,1/60);
    assert.equal(s.parked,pad);
  }
});

test("Phones start at a modest resolution and can earn full detail", () => {
  const phone = renderBudget(false, true);
  const desktop = renderBudget(false);
  const initial = phone(0);
  assert.ok(initial.pixels < desktop(0).pixels);
  for (let i = 0; i < 75; i++) phone(1 / 36);
  assert.ok(phone(0).pixels < initial.pixels);
  for (let i = 0; i < 900; i++) phone(1 / 60);
  assert.deepEqual(phone(0), desktop(0));
});
