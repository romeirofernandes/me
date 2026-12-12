import test from "node:test";
import assert from "node:assert/strict";
import { approach, launch, stepFlight, canLaunch } from "./flight.js";
import { moorings, course } from "./places.js";
import { ground } from "./island.js";
import { renderBudget } from "./quality.js";

const stick={x:0,y:0,lift:0}, keys=new Set();
for(const pad of moorings) {
  test("Fly, land and relaunch at "+pad.house.name,()=>{
    const s={jetEnabled:true};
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
