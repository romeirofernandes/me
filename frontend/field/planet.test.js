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
