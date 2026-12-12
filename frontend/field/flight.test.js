import test from "node:test";
import assert from "node:assert/strict";
import { approach, launch, stepFlight, canLaunch, barrelRoll, rollAngle, rollDuration } from "./flight.js";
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
    for(let i=0;i<240;i++)stepFlight(s,keys,stick,1/60);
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
