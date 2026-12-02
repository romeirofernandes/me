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
  const shots = [];
  for (let i = 0; i < 10; i++) shots.push(...match.tick(0.05, 2000 + i * 50));
  return { match, a, b, shots };
}
function run(match, from, to, shots = []) {
  for (let now = from; now <= to; now += 50) shots.push(...match.tick(0.05, now));
  return shots;
}
test("a held lock across the seam fires on its own and three hits score once", () => {
  const { match, a, b, shots } = headOn();
  assert.equal(a.lock, b.id);
  assert.equal(shots.length, 1);
  assert.equal(shots[0].from, "a");
  assert.equal(shots[0].to, "b");
  // Keep b dead ahead of a while the guns cycle.
  Object.assign(b, { x: 5, y: SIZE - 60 });
  run(match, 2500, 3400, shots);
  const hits = shots.filter((s) => s.to === "b");
  assert.equal(hits.length, 3);
  assert.ok(hits.at(-1).down);
  assert.equal(a.score, 1);
  assert.equal(b.hp, 0);
  // Only a downed pilot's attacker scores; nothing fires at the wreck.
  assert.equal(match.fire("b", "a", 3500), null);
  assert.ok(!run(match, 3450, 3600).some((s) => s.to === "b"));
  const life = b.life;
  match.tick(0.05, b.downAt + REENTRY);
  assert.notEqual(b.life, life);
  assert.equal(b.downAt, 0);
  assert.equal(b.hp, 3);
  assert.equal(a.score, 1);
});
test("guns never fire outside the envelope, and rolls or protection break a lock", () => {
  const { match, a, b } = headOn();
  match.roll(b.id, 2500);
  assert.equal(match.tick(0.05, 2550).length, 0);
  assert.equal(a.lock, null);
  match.roll(b.id, 2600);
  assert.equal(b.rolledAt, 2500);
  b.rolledAt = 0;
  // Turned away: no lock, no shots, however long it lasts.
  a.yaw = Math.PI;
  assert.equal(run(match, 3000, 4000).length, 0);
  // Beside rather than ahead: still nothing.
  Object.assign(a, { x: 5, y: 65, yaw: Math.PI / 2 });
  Object.assign(b, { x: 5, y: SIZE - 60, yaw: Math.PI / 2 });
  assert.equal(run(match, 4100, 5000).length, 0);
  // A shielded target cannot be locked.
  Object.assign(a, { yaw: 0 });
  Object.assign(b, { x: 5, y: SIZE - 60, yaw: 0, shield: 9000 });
  assert.equal(run(match, 5100, 6000).length, 0);
});
test("every pilot in a room flies a different livery, and freed liveries are reused", () => {
  const m = new Match();
  for (let i = 0; i < 8; i++) m.join(String(i), "Pilot " + i, 1000);
  assert.equal(new Set([...m.players.values()].map((p) => p.color)).size, 8);
  const freed = m.players.get("3").color;
  m.remove("3");
  assert.equal(m.join("9", "Late", 1000).color, freed);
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
  Object.assign(a, { x: 0, y: 2, z: 54, yaw: 0, hp: 3 });
  Object.assign(b, { x: 0, y: 2, z: 54, yaw: 0, hp: 3 });
  assert.equal(match.tick(0.05, 4000).length, 0);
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

test("steering and release keep the same heading at worker and browser frame rates", () => {
  const seat = new Match().join("pilot", "Test", 1000);
  const flights = [20, 60, 120].map(hz => {
    const jet = { ...seat };
    for (const turn of [0.2, 1, 0]) {
      for (let frame = 0; frame < hz / 2; frame++) fly(jet, { ...neutral, turn }, 1 / hz);
    }
    return jet;
  });
  for (const jet of flights) {
    assert.ok(jet.yaw > 0.8 && jet.yaw < 1.2);
    assert.ok(jet.rate < 0.03);
    assert.ok(Math.abs(jet.yaw - flights[0].yaw) < 1e-8);
  }
});
