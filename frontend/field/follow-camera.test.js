import test from "node:test";
import assert from "node:assert/strict";
import {cameraProbe,cameraReach} from "./follow-camera.js";
import {ground} from "./island.js";
import {houses,plotPoint,roomPoint} from "./places.js";
import {radius} from "./planet.js";

test("camera probes return to a cottage's local tangent frame at every latitude",()=>{
  for(const h of houses){
    const p=cameraProbe(h,1.6,5,3.2);
    const [east,north,up]=roomPoint(h,p.x,p.z);
    assert.ok(Math.abs((p.y+radius)*up-radius-5)<1e-6);
    assert.ok(Math.abs(east-1.6*radius/(radius+5))<1e-6);
    assert.ok(Math.abs(north+3.2*radius/(radius+5))<1e-6);
  }
});

test("a chase camera clears the projected balcony without cutting into the rail",()=>{
  for(const h of houses){
    const s=plotPoint(h,0,-7.1);
    const eye={x:0,y:ground(s.x,s.z)+1.7,z:0};
    const end={x:0,y:ground(h.x,h.z)+4.3,z:-4.7};
    const fraction=cameraReach(s,eye,end);
    assert.ok(fraction>.05&&fraction<.7);
    assert.equal(cameraReach(s,eye,{...end,z:4.7}),1);
  }
});
