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

const pilot = { life: 1, x: 1024, y: 1024, z: 84, speed: 92, pitch: 0, yaw: 0, roll: 0, rate: 0 };

test("a remote afterburner responds to its pilot's speed and turn alone", () => {
  const scene = createScene({ ...DEFAULT_PARAMS, intro: false, clouds: 0 });
  scene.resize(480, 360);
  const self = { ...pilot, id: "local" };
  const remote = { ...pilot, id: "remote", x: pilot.x + 100 };
  function remotePixels() {
    scene.arenaFrame({ self, others: [remote], at: 1000 }, 0);
    return scene.render().filter((_, i) => (i >> 2) % 480 > 300);
  }
  const cruise = remotePixels();
  self.speed = 166;
  self.rate = 1;
  self.pitch = 0.3;
  assert.deepEqual(remotePixels(), cruise);
  remote.speed = 166;
  const boost = remotePixels();
  assert.notDeepEqual(boost, cruise);
  remote.rate = -1;
  assert.notDeepEqual(remotePixels(), boost);
});

test("all eight shadows are drawn regardless of roster order", () => {
  const scene = createScene({ ...DEFAULT_PARAMS, intro: false, clouds: 0 });
  scene.resize(480, 360);
  const self = { ...pilot, id: "local" };
  const others = [-150, -75, 75, 150, -120, 0, 120].map((dx, id) => ({
    ...pilot, id, x: pilot.x + dx, y: pilot.y - (id >= 4 ? 120 : 0),
  }));
  scene.arenaFrame({ self, others, at: 1000 }, 0);
  const pixels = scene.render().slice();
  scene.arenaFrame({ self, others: others.reverse(), at: 1000 }, 0);
  assert.deepEqual(scene.render(), pixels);
});
