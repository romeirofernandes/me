import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {createJet} from "./jet.js";
import {gearHeight,launch} from "./flight.js";
import {moorings} from "./places.js";
import {ground} from "./island.js";

function makeJet(){
  return createJet({time:{value:0},clouds:{value:null},skyTurn:{value:0},weather:{value:0},
    light:{value:1},sun:{value:new T.Vector3(1,0,0)}});
}

test("the courier rests on its three tyres without running exhaust at every pad",()=>{
  const jet=makeJet();
  for(const pad of moorings){
    jet.update({parked:pad});
    const {root}=jet;
    const wheels=root.getObjectByName("wheels");
    assert.equal(root.getObjectByName("plumes").visible,false);
    assert.equal(wheels.visible,true);
    const floor=ground(pad.x,pad.z);
    assert.ok(Math.abs(root.position.y-floor-gearHeight)<1e-6);
    root.updateMatrixWorld();
    const bottom=new T.Box3().setFromObject(wheels).min.y;
    assert.ok(Math.abs(bottom-floor-.05)<.004);
  }
});

test("other pilots reuse the airframe without sharing throttle, gear or canopy transforms",()=>{
  const jet=makeJet(),s={};
  launch(s,true);jet.update(s);
  const peer=jet.remoteModel();
  jet.remotePose(peer,{x:8,y:22,z:12,facing:0,gearDown:true,open:1,power:0});
  assert.equal(peer.getObjectByName("courier").geometry,jet.root.getObjectByName("courier").geometry);
  assert.equal(peer.getObjectByName("wheels").visible,true);
  assert.equal(peer.getObjectByName("plumes").visible,false);
  assert.equal(jet.root.getObjectByName("wheels").visible,false);
  assert.ok(jet.root.getObjectByName("plumes").visible);
  assert.ok(peer.getObjectByName("canopy").position.z < -1);
  assert.equal(Math.abs(jet.root.getObjectByName("canopy").position.z),0);
  let triangles=0;
  jet.root.traverse(o=>{
    if(!o.isMesh)return;
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
    triangles+=o.geometry.index.count/3;
  });
  assert.ok(triangles<22000);
});
