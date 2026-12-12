import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import {clone as cloneRig} from "three/addons/utils/SkeletonUtils.js";
import {tailor,armView} from "./costume.js";
import {biteTimes,eating,eatingDuration} from "./eating.js";
import {expression,facialPose} from "./expression.js";
import {cast} from "./cast.js";

test("toast stops browning on pickup and three bites expose successively smaller pieces",()=>{
  const c={start:40,bite:null};
  assert.equal(eating(c,40).roast,0);
  assert.equal(eating(c,44).roast,1);
  assert.equal(eating(c,55).burn,1);
  c.bite=44;
  for(const [i,when] of biteTimes.entries()){
    const bite=eating(c,44+when-.01),after=eating(c,44+when+.021);
    assert.equal(bite.taken,i);
    assert.equal(after.taken,i+1);
    assert.equal(bite.hand,1);
    assert.equal(bite.push,1);
    assert.equal(bite.open,1);
    assert.equal(bite.regrip,after.regrip);
    assert.equal(after.burn,0);
  }
  assert.equal(eating(c,44+eatingDuration-.011).done,false);
  const end=eating(c,44+eatingDuration+.011);
  assert.equal(end.done,true);
  assert.equal(end.rest,1);
  assert.equal(end.cam,0);
  assert.equal(end.taken,3);
});

test("late arrivals get the same seated pose and a continuous grip through each bite",()=>{
  const start={start:0,bite:4},remote={start:810.5,bite:814.5};
  let previous=eating(start,4);
  for(let i=0;i<=450;i++){
    const elapsed=i*.01+.002;
    const local=eating(start,4+elapsed),other=eating(remote,814.5+elapsed);
    for(const key of ["hand","push","open","chew","taken","swallow","cam","regrip"]){
      assert.ok(Math.abs(local[key]-other[key])<1e-9);
    }
    assert.ok(Math.abs(local.regrip-previous.regrip)<.05);
    if(local.push>.2)assert.ok(local.hand>.97);
    if(local.hand>0)assert.equal(local.pinch,1);
    previous=local;
  }
});

test("four expressions blink and reopen without corrupting the bite pose",()=>{
  for(const who of cast){
    const skull=new T.Group();
    expression(skull,who);
    const eyes=skull.getObjectByName("eyes"),smile=skull.getObjectByName("smile");
    facialPose(eyes,smile,2.31,0);
    assert.ok(eyes.scale.y<.1);
    facialPose(eyes,smile,3,0,eating({start:0,bite:3},4.25));
    assert.ok(smile.scale.y>1.5);
    facialPose(eyes,smile,4,0);
    assert.equal(eyes.scale.y,1);
    assert.ok(smile.scale.y<.4);
  }
});

test("one shared body follows its own bones, first-person draw ranges stay private",()=>{
  const scene=new T.Group(),chest=new T.Bone(),wrist=new T.Bone();
  chest.name="chest";wrist.name="wristl";
  chest.position.set(0,1,0);
  wrist.position.set(.35,.1,.25);
  scene.add(chest);chest.add(wrist);
  for(const joint of [chest,wrist]){
    const part=new T.Mesh(new T.BoxGeometry(.1,.1,.1),new T.MeshLambertMaterial());
    part.position.z=.08;joint.add(part);
  }
  const body=tailor(scene),arms=armView(body);
  const peer=cloneRig(scene),other=peer.getObjectByName("outfit");
  assert.notEqual(body.skeleton,other.skeleton);
  assert.equal(arms.attributes.position,other.geometry.attributes.position);
  assert.equal(arms.drawRange.count,36);
  assert.equal(other.geometry.index.count,72);
  body.geometry=arms;
  scene.scale.set(.91,1.045,.94);
  scene.position.set(4,2,-14);
  scene.updateMatrixWorld(true);
  const v=new T.Vector3(),idx=arms.index.getX(0);
  body.getVertexPosition(idx,v);
  const first=v.clone();
  wrist.position.x+=.4;
  scene.updateMatrixWorld(true);
  body.getVertexPosition(idx,v);
  assert.ok(Math.abs(v.x-first.x-.4)<1e-6);
  assert.equal(other.geometry.drawRange.count,Infinity);
  assert.equal(other.skeleton.bones.find(b=>b.name==="wristl").position.x,.35);
});
