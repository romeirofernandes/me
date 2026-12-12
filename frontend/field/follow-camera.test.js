import test from "node:test";
import assert from "node:assert/strict";
import {cameraProbe,cameraReach,chaseElevation} from "./follow-camera.js";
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

test("the chase view sees over a snowy crest without raising the camera on flat paths",()=>{
  const bike={x:78.364,z:66.655,y:.242},yaw=-2.42,back=5;
  const s={...bike,bike};
  const focusY=bike.y+1.423,axle=bike.y+.26;
  const a=chaseElevation(s,yaw,back,focusY);
  assert.ok(a>1 && a<Math.PI/2);
  // Check the sightline to the wheel hub, including the near side of the ridge.
  for(let i=1;i<=20;i++){
    const f=i/20,d=back*Math.cos(a)*f;
    const y=axle+f*(focusY+back*Math.sin(a)-axle);
    const p=cameraProbe(s,-d*Math.sin(yaw),y,d*Math.cos(yaw));
    assert.ok(p.y>ground(p.x,p.z));
  }
  const level={x:1.74,z:-15.83,y:ground(1.74,-15.83)};
  assert.ok(chaseElevation({...level,bike:level},-.55,back,level.y+1.423)<0);
});
