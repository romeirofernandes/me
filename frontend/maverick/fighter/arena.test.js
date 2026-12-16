import { test } from "node:test";
import assert from "node:assert/strict";
import { createScene, DEFAULT_PARAMS } from "./scene.js";

test("returning to a room after missed frames keeps the pilot in view", () => {
  const scene = createScene({ ...DEFAULT_PARAMS, intro: false, view: "chase" });
  scene.resize(320, 200);
  const self = { id:"local", life:1, x:1024, y:1024, z:84, speed:92, pitch:0, yaw:0, roll:0, rate:0 };
  scene.arenaFrame({self, others:[], at:1000}, .016);
  self.x += 380;
  self.y -= 80;
  self.yaw = Math.PI / 2;
  scene.arenaFrame({self, others:[], at:6000}, .05);
  const point = scene.screenPoint(self.id);
  assert.ok(point && Math.abs(point.x - .5) < .1 && point.y > .4 && point.y < .9);
});
