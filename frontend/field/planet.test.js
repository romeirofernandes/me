import assert from "node:assert/strict";
import test from "node:test";
import { circuit, travel } from "./planet.js";
import { mooring, row } from "./rowing.js";
import { ground } from "./island.js";

test("great-circle routes close across the poles and longitude seam", () => {
  for (const bearing of [0, 0.01, 1.2, Math.PI / 2]) {
    const body = { x: 0, z: 0, y: 0 };
    let heading = bearing;
    for (let i = 0; i < 2048; i++)
      heading += travel(
        body,
        (Math.sin(heading) * circuit) / 2048,
        (Math.cos(heading) * circuit) / 2048,
      );
    assert.ok(Math.hypot(body.x, body.z) < 0.01);
  }
});
test("rowing builds momentum and water drag slows the released hull", () => {
  const b = { ...mooring, speed: 0, spin: 0, heading: 0, phase: 0 };
  for (let i = 0; i < 120; i++) row(b, 1, 0, 1 / 60);
  const speed = b.speed;
  assert.ok(speed > 1 && b.z > mooring.z);
  for (let i = 0; i < 60; i++) row(b, 0, 0, 1 / 60);
  assert.ok(b.speed > 0 && b.speed < speed && ground(b.x, b.z) < 0);
  assert.ok(Number.isFinite(b.heave) && Number.isFinite(b.roll));
});

import {destinations,course,obstacle,resolveBody,solids} from "./places.js";
import {flyRoute} from "./navigation.js";
test("autopilot departs, crosses the seam and lands at every marked destination",()=>{
 const b={x:-10,z:11,y:ground(-10,11),vx:0,vz:0,vy:0};
 for(const route of destinations.slice(1)){assert.ok(ground(route.x,route.z)>0,route.name+" landing must be on land");const s={balloon:b,route,cruise:12};for(let i=0;s.route&&i<18000;i++)flyRoute(s,1/60);
 assert.equal(s.route,null,route.name);assert.ok(course(b,route).distance<.02);
 assert.equal(b.y,Math.max(0,ground(route.x,route.z)))}
});
test("walls stop grounded movement and allow passage above their tops",()=>{
 const count=solids.length;obstacle(0,0,0,1,3,2);
 const s={x:.6,z:.5,y:0,vx:-1,vz:.4};resolveBody(s);assert.ok(s.x>.7);assert.equal(s.vx,0);assert.equal(s.vz,.4);
 s.x=.5;s.y=3;resolveBody(s);assert.equal(s.x,.5);solids.length=count;
});
