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
  const hood=peer.getObjectByName("canopy"),closed=jet.root.getObjectByName("canopy");
  assert.deepEqual(hood.position,closed.position);
  assert.ok(hood.rotation.x< -1.2);
  assert.equal(Math.abs(closed.rotation.x),0);
  assert.ok(peer.getObjectByName("struts").visible);
  assert.equal(jet.root.getObjectByName("struts").visible,false);
  let triangles=0;
  jet.root.traverse(o=>{
    if(!o.isMesh)return;
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
    triangles+=o.geometry.index.count/3;
  });
  assert.ok(triangles<22000);
});

test("all three wheels fold as rigid parts and stay on the pad throughout suspension travel",()=>{
  const jet=makeJet(),model=jet.root,pad=moorings[0],floor=ground(pad.x,pad.z);
  const wheels=model.getObjectByName("wheels"),contact=model.getObjectByName("contact");
  assert.equal(wheels.children.length,3);
  const pose=(height,gear)=>{
    jet.remotePose(model,{...pad,y:floor+gearHeight+height,facing:.61,gear,power:0});
    model.updateMatrixWorld();
  };
  for(const height of [1,.19,.09,.07,.03,0]){
    pose(height,1);
    assert.equal(contact.visible,height<.63);
    for(const leg of wheels.children){
      const tyre=new T.Box3().setFromObject(leg,true).min.y;
      assert.ok(Math.abs(tyre-floor-.05-Math.max(0,height-.09))<.001);
    }
  }
  for(let i=1;i<=10;i++){
    pose(2,i/10);
    for(const leg of wheels.children){
      assert.ok(Math.abs(leg.matrixWorld.determinant()-1)<1e-6);
      if(i===5)assert.ok(leg.rotation.x>.35&&leg.rotation.x<1.27);
    }
  }
});

test("the smoked canopy clears the sun hat and opens a path out on both sides",()=>{
  const jet=makeJet(),model=jet.root,visor=model.getObjectByName("visor");
  const up=new T.Vector3(0,1,0);
  for(let i=0;i<=20;i++){
    jet.remotePose(model,{x:0,y:8,z:0,facing:0,gear:1,power:0,open:i/20});
    model.updateMatrixWorld();
    for(const side of [-1,1])for(const [x,y,z] of [[0,1,.814],[.213,1,.815],[.209,.983,.65],[0,1,1.045]]){
      const brim=model.localToWorld(new T.Vector3(side*x,y,z));
      const hit=new T.Raycaster(brim,up).intersectObject(visor)[0];
      if(i===0)assert.ok(hit,"fully latched");
      if(i===20)assert.ok(!hit,"clear of the step");
      if(hit)assert.ok(hit.distance>.025);
    }
  }
});

test("only the local pilot samples heat haze, once for the pair of engines",()=>{
  const jet=makeJet(),s={};
  launch(s,true);
  const camera=new T.PerspectiveCamera(60,1,.1,100);
  camera.position.set(s.x,s.y,s.z+10);camera.updateMatrixWorld();
  const reads=[];
  const renderer={
    info:{render:{frame:1}},
    getRenderTarget:()=>null,
    getDrawingBufferSize:v=>v.set(800,600),
    copyFramebufferToTexture:(texture,offset)=>reads.push([texture.image.width,offset.x,offset.y])
  };
  function exhaust(root){
    root.updateMatrixWorld(true);
    for(const nozzle of root.getObjectByName("plumes").children){
      nozzle.onBeforeRender(renderer,null,camera);
      nozzle.onAfterRender();
      assert.ok(nozzle.material.uniforms.origin.value.x<0);
    }
  }
  jet.update(s,false);exhaust(jet.root);
  assert.equal(reads.length,0);
  jet.update(s,true);exhaust(jet.root);
  assert.equal(reads.length,1);
  const [width,x,y]=reads[0];
  assert.ok(width<=256 && x>=0 && y>=0 && x+width<=800 && y+width<=600);
  renderer.info.render.frame++;
  const remote=jet.remoteModel();
  jet.remotePose(remote,{...s,power:1});
  exhaust(remote);
  assert.equal(reads.length,1);
  exhaust(jet.root);
  assert.equal(reads.length,2);
  renderer.info.render.frame++;
  renderer.getDrawingBufferSize=v=>v.set(800,180);
  exhaust(jet.root);
  assert.equal(reads.length,2);
});

test("wing vapour follows the roll, fades after levelling and resets after a pause",async()=>{
  const {condensation}=await import("./condensation.js");
  const world=new T.Group(),anchor=new T.Group(),jet=new T.Group();
  anchor.add(jet);
  const update=condensation(world,jet,{value:1}),trails=world.children[0];
  const s={flight:{speed:9,bank:0},first:false,zoom:0};
  update(s,1);assert.equal(trails.visible,false);
  s.flight.roll={angle:Math.PI};
  for(let i=0;i<16;i++){
    jet.position.z=i*.25;
    jet.rotation.z=i*.15;
    update(s,1.1+i/40);
  }
  const p=trails.geometry.attributes.position;
  assert.equal(trails.visible,true);
  assert.ok(Math.abs(p.getY(0)-p.getY(14))>.3);
  assert.ok(p.getZ(0)>p.getZ(14));
  s.flight.roll=null;
  for(let i=0;i<50;i++)update(s,1.5+i/60);
  assert.equal(trails.visible,false);
  jet.position.z=104;
  s.flight.bank=.4;
  update(s,4);
  for(let i=0;i<p.count;i++)assert.ok(p.getZ(i)>100);
  s.first=true;
  update(s,4.1);
  assert.equal(trails.visible,false);
});
