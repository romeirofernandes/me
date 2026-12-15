import test from "node:test";
import assert from "node:assert/strict";
import {Group} from "three";
import {cast} from "./cast.js";
import {portrait} from "./portrait.js";

for(const explorer of cast){
  test(explorer.name+" has a single finite, fitted portrait mesh",()=>{
    const head=new Group();
    portrait(head,explorer);
    assert.equal(head.children.length,1);
    const {geometry}=head.children[0];
    for(const name of ["position","normal","color"]){
      const attr=geometry.attributes[name];
      assert.equal(attr.count,geometry.attributes.position.count);
      assert.ok(attr.array.every(Number.isFinite));
    }
    geometry.computeBoundingBox();
    const {min,max}=geometry.boundingBox;
    assert.ok(min.y>=-.02&&max.y<=.38);
    assert.ok(min.x>=-.20&&max.x<=.20);
    assert.ok(max.z>.18&&max.z<.22);
  });
}
