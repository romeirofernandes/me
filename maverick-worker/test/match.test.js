import assert from "node:assert/strict";
import test from "node:test";
import { Match } from "../src/match.js";
import { delta, fly, neutral, REENTRY, SIZE } from "../../frontend/maverick/room/flight.js";

function headOn() {
  const match = new Match(),
    a = match.join("a", "Orion", 1000),
    b = match.join("b", "Kestrel", 1000);
  Object.assign(a, { x: 5, y: 65, z: 90, yaw: 0, shield: 0 });
  Object.assign(b, { x: 5, y: SIZE - 60, z: 90, yaw: 0, shield: 0 });
  for (let i = 0; i < 10; i++) match.tick(0.05, 2000 + i * 50);
  return { match, a, b };
}
test("a stable forward lock works across the seam and three eligible hits score once", () => {
  const { match, a, b } = headOn();
  assert.equal(a.lock, b.id);
  assert.equal(match.fire("a", "made-up", 2500).to, null);
  assert.equal(match.fire("a", "b", 2510), null);
  for (const now of [2900, 3300, 3700]) assert.equal(match.fire("a", "b", now).to, "b");
  assert.equal(a.score, 1);
  assert.equal(b.hp, 0);
  assert.equal(match.fire("b", "a", 3800), null);
  assert.equal(match.fire("a", "b", 4200).to, null);
  assert.equal(a.score, 1);
  const life = b.life;
  match.tick(0.05, b.downAt + REENTRY);
  assert.notEqual(b.life, life);
  assert.equal(b.downAt, 0);
  assert.equal(b.hp, 3);
  assert.equal(match.fire("a", "b", 8100).to, null);
});
test("turning away, evasive rolls and protection break a lock", () => {
  const { match, a, b } = headOn();
  match.roll(b.id, 2500);
  assert.equal(match.fire("a", "b", 2510).to, null);
  match.tick(0.05, 2550);
  assert.equal(a.lock, null);
  match.roll(b.id, 2600);
  assert.equal(b.rolledAt, 2500);
  b.rolledAt = 0;
  a.yaw = Math.PI;
  match.tick(0.05, 3000);
  assert.equal(match.fire("a", "b", 3010).to, null);
});
test("room capacity, name uniqueness and replayed input", () => {
  const m = new Match(),
    p = m.join("0", "  Pilot  ", 1000);
  assert.equal(p.name, "Pilot");
  assert.throws(() => m.join("dup", "pilot", 1000));
  assert.throws(() => m.join("bad", "   ", 1000));
  m.input("0", { seq: 4, turn: 100, climb: 1, boost: 0 }, 2000);
  m.input("0", { seq: 3, turn: -1, climb: 1, boost: 0 }, 2010);
  assert.equal(m.seats.get("0").input.turn, 1);
  m.input("0", { seq: 5, turn: NaN, climb: 0, boost: 0 }, 2010);
  assert.equal(m.seats.get("0").seq, 4);
  for (let i = 1; i < 8; i++) m.join(String(i), "Pilot " + i, 2000);
  assert.throws(() => m.join("8", "full", 2000));
  m.remove("2");
  assert.doesNotThrow(() => m.join("8", "Pilot 2", 2000));
});
test("positions wrap, altitude stays bounded and overlapping jets fly through each other", () => {
  const { match, a, b } = headOn();
  Object.assign(a, { x: 0, y: 2, z: 54, yaw: 0 });
  Object.assign(b, { x: 0, y: 2, z: 54, yaw: 0 });
  match.tick(0.05, 4000);
  assert.equal(a.y, b.y);
  assert.ok(a.y > 2000);
  assert.equal(a.hp, 3);
  assert.equal(b.hp, 3);
  assert.ok(Math.abs(delta(a.y - 2)) < 6);
  for (let i = 0; i < 500; i++) fly(a, { ...neutral, climb: -1 }, 0.05);
  assert.equal(a.z, 54);
  for (let i = 0; i < 500; i++) fly(a, { ...neutral, climb: 1 }, 0.05);
  assert.equal(a.z, 205);
});
