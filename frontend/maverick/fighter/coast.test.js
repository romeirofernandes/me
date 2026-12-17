import test from "node:test";
import assert from "node:assert/strict";
import { paintCoast } from "../coast.js";
import { NMAT } from "./scene/palettes.js";
import { runwayHalfLength } from "./approach.js";

test("Coastal art is deterministic and leaves the wrapped airfield and approaches untouched", () => {
  const size = 1024;
  const field = { x: 4, y: size - 8 };
  function coast() {
    const material = new Uint8Array(size * size);
    const heights = new Uint8Array(size * size);
    for (let y = 0; y < size; y++) material.fill(6, y * size, y * size + size / 2);
    paintCoast(material, size, heights, [field]);
    return { material, heights };
  }
  const { material, heights } = coast();
  assert.deepEqual(coast(), { material, heights });
  assert.ok(material.includes(28), "terracotta roofs");
  assert.ok(material.includes(31), "slate roofs");
  assert.ok(material.includes(18), "mast lights");
  assert.ok(material.every(ink => ink < NMAT));
  assert.ok(heights.every(z => z <= 12));
  for (let y = -runwayHalfLength - 50; y <= runwayHalfLength + 50; y++) {
    for (let x = -120; x <= 120; x++) {
      const u = (field.x + x + size) % size;
      const i = ((field.y + y + size) % size) * size + u;
      assert.equal(heights[i], 0);
      assert.equal(material[i], u < size / 2 ? 6 : 0);
    }
  }
});
