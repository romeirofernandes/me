import test from "node:test";
import assert from "node:assert/strict";
import { createScene, DEFAULT_PARAMS } from "./scene.js";
import { RoomClient } from "../room/client.js";

test("solo firing follows the game clock and stops on landing", () => {
  let count = 0;
  const scene = createScene({ ...DEFAULT_PARAMS, intro:false }, undefined, cue => {
    if (cue === "fire") count++;
  });
  for (let i = 0; i < 60; i++) {
    scene.fire();
    scene.step(1 / 60);
  }
  assert.equal(count, 8);
  const { x, y } = scene.position;
  assert.ok(scene.landAt({ x, y }));
  for (let i=0; i<20; i++) {
    scene.step(1/60);
    scene.fire();
  }
  assert.equal(count, 8);
});

test("room fire sends one request per cooldown and leaves automatic locks to the server", () => {
  const events = [];
  const client = Object.assign(Object.create(RoomClient.prototype), {
    ready:true, self:{shield:0}, offset:0, lastFire:-Infinity, send:msg=>events.push(msg)
  });
  assert.equal(client.fire(),true);
  assert.equal(client.fire(),false);
  client.lastFire = -Infinity;
  client.self.lock = "other";
  assert.equal(client.fire(),false);
  client.self.lock = null;
  client.self.downAt = 1;
  assert.equal(client.fire(),false);
  assert.deepEqual(events,[{type:"fire"}]);
});
