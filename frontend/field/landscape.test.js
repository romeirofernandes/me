import assert from "node:assert/strict";
import test from "node:test";
import { grove } from "./landscape.js";
import { meadow } from "./meadow.js";
import { bend } from "./globe.js";
import { solids } from "./places.js";

test("grove batches cover local patches and stay inside the foliage budget",()=>{
  const before=solids.length;
  try{
    const patches=grove(24,{value:0});
    assert.ok(patches.length>10);
    let triangles=0;
    for(const mesh of patches){
      bend(mesh);
      const g=mesh.geometry;
      triangles+=g.attributes.position.count/3;
      assert.ok(g.boundingSphere.radius<32);
      assert.equal(g.attributes.color.count,g.attributes.position.count);
      if(Array.isArray(mesh.material))assert.equal(g.groups.length,mesh.material.length);
      g.dispose();
    }
    assert.ok(triangles<325000,`${triangles} triangles`);
  }finally{solids.length=before}
});

test("all meadow cells share a single blade geometry and have finite world bounds",()=>{
  const {cells,tufts}=meadow({value:0});
  assert.ok(cells.length>0 && tufts.length>0);
  for(const mesh of tufts){
    assert.equal(mesh.geometry,tufts[0].geometry);
    assert.ok(mesh.boundingSphere.radius<28);
    assert.ok(mesh.boundingSphere.center.length()>50);
  }
  for(const mesh of cells){
    const g=mesh.geometry;
    assert.equal(g.attributes.flex.count,g.attributes.position.count);
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
    g.dispose();
  }
  tufts[0].geometry.dispose();
});
