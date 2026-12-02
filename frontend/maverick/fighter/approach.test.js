import { test } from "node:test";
import assert from "node:assert/strict";
import { landingPath, runwayHalfLength } from "./approach.js";
import { createScene, DEFAULT_PARAMS } from "./scene.js";

test("final intercepts either threshold without a backwards step or a position cut", () => {
  for (const [x, y] of [
    [0, 0],
    [100, 0],
    [-140, 180],
    [5, -320],
  ])
    for (let n = 0; n < 12; n++) {
      const jet = { x, y, yaw: (n * Math.PI) / 6 },
        path = landingPath(jet, 0, 0);
      let previous = path.at(0);
      assert.ok(Math.hypot(previous.x - x, previous.y - y) < 1e-7);
      for (let d = 1; d <= path.end; d++) {
        const next = path.at(d);
        const length = Math.hypot(next.x - previous.x, next.y - previous.y);
        assert.ok(length > 0.999 && length <= 1.00001);
        previous = next;
      }
      const end = path.at(path.end),
        touchdown = path.at(path.touchdown);
      assert.ok(Math.abs(touchdown.x) < 1e-6 && Math.abs(Math.abs(touchdown.y) - (runwayHalfLength - 36)) < 1e-6);
      assert.ok(Math.hypot(end.x, end.y) < 1e-6);
    }
});

test("landing, collision, boarding and departure keep one aircraft in the world", () => {
  let field;
  const sounds = [];
  const scene = createScene(
    { ...DEFAULT_PARAMS, intro: false },
    (materials, size, x, y, heights) => {
      materials.fill(6);
      heights.fill(3);
      field = { x: x + 100, y };
      for (let j = -30; j <= 30; j++)
        for (let i = 32; i < 38; i++)
          heights[((y + j) & (size - 1)) * size + ((field.x + i) & (size - 1))] = 15;
    },
    cue => sounds.push(cue),
  );
  const jet = scene.position;
  assert.equal(scene.landAt({ x: jet.x + 500, y: jet.y }), false);
  assert.equal(scene.landAt(field), true);
  function advance(n) {
    for (let i = 0; i < n; i++) scene.step(1 / 60);
  }
  for (let i = 0; i < 3600 && scene.mode === "landing"; i++) {
    const x = jet.x,
      y = jet.y;
    advance(1);
    assert.ok(Math.hypot(jet.x - x, jet.y - y) < 1.65);
  }
  assert.equal(scene.mode, "parked");
  assert.ok(Math.hypot(jet.x - field.x, jet.y - field.y) < 0.01);
  const parked = [jet.x, jet.y, jet.z];
  scene.groundAction();
  advance(80);
  assert.equal(scene.mode, "walking");
  scene.setKeys(-1, 0, false);
  advance(160);
  assert.ok(scene.groundPosition.x > jet.x, "fuselage blocks the pilot");
  scene.setKeys(1, 0, false);
  advance(240);
  assert.ok(scene.groundPosition.x < field.x + 32, "raised scenery blocks the pilot");
  assert.deepEqual([jet.x, jet.y, jet.z], parked);
  scene.setKeys(-1, 0, false);
  for (let i = 0; i < 120 && !scene.canBoard; i++) advance(1);
  assert.ok(scene.canBoard);
  scene.setKeys(0, 0, false);
  scene.groundAction();
  advance(80);
  assert.equal(scene.mode, "parked");
  scene.takeOff();
  assert.equal(scene.mode, "departing");
  advance(190);
  assert.equal(scene.mode, "flight");
  assert.equal(scene.position, jet);
  assert.ok(jet.z > parked[2]);
  scene.roll();
  scene.roll();
  scene.fire();
  scene.fire();
  assert.deepEqual(sounds, ["landing", "takeoff", "roll", "fire"]);
});
