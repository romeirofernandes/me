import test from "node:test";
import assert from "node:assert/strict";
import {cameraProbe,cameraReach,chaseElevation,followView} from "./follow-camera.js";
import {ground} from "./island.js";
import {occupiedHouse,houses,plotPoint,roomPoint,obstacle,solids,course} from "./places.js";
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

function chase(eye,yaw,elevation=.31,back=5){
  const flat=back*Math.cos(elevation);
  return {x:-Math.sin(yaw)*flat,y:eye.y+back*Math.sin(elevation),z:Math.cos(yaw)*flat};
}

test("the rider stays in view beside the shore post and manual look resumes on the open trail",async()=>{
  const {markerObstacles}=await import("./landmarks.js");
  const count=solids.length;
  try{
    markerObstacles({x:6,z:61,kind:"mailbox"},ground(6,61));
    const s={x:7.6844,z:61.1262,cycling:true};
    const eye={x:0,y:7.363,z:0},yaw=1.682;
    const end=chase(eye,yaw,.478),rig={reach:1,raise:0};
    assert.ok(cameraReach(s,eye,end)<.1);
    followView(s,eye,end,rig,1/60);
    assert.ok(end.y-eye.y>3);
    assert.equal(cameraReach(s,eye,end),1);
    assert.ok(Math.abs(end.x*Math.cos(yaw)+end.z*Math.sin(yaw))<1e-8);
    const raised=rig.raise;
    followView(s,eye,chase(eye,yaw+Math.PI),rig,1/60);
    assert.ok(rig.raise>raised*.8&&rig.raise<raised);
    for(let i=0;i<75;i++)followView(s,eye,chase(eye,yaw+Math.PI),rig,1/60);
    assert.equal(rig.raise,0);
    for(const pitch of [.77,.05,.4]){
      const desired=chase(eye,yaw+Math.PI,pitch),camera={...desired};
      followView(s,eye,camera,rig,1/60);
      assert.ok(Math.abs(camera.y-desired.y)<1e-8);
    }
  }finally{solids.length=count}
});

test("the chase view escapes the narrow gap between a veranda column and the balcony",()=>{
  const count=solids.length;
  try{
    const h=houses[0],x=4.19,z=-5.77,p=plotPoint(h,x,z),level=ground(h.x,h.z);
    obstacle(p.x,p.z,level-.12,.24,.25,3.18,{house:h,x,z,level});
    const s={x:5.44,z:-5.22,cycling:true};
    const eye={x:0,y:ground(s.x,s.z)+1.423,z:0};
    const rig={reach:1,raise:0};
    for(let i=0;i<120;i++){
      const end=chase(eye,i*Math.PI/60);
      followView(s,eye,end,rig,1/60);
      assert.ok(Math.hypot(end.x,end.y-eye.y,end.z)>1.5);
    }
  }finally{solids.length=count}
});

test("a parked jeep stops the camera, but the driver's own jeep does not",()=>{
  const s={x:1.74,z:-15.83},y=ground(s.x,s.z);
  const car={...plotPoint(s,0,-2.95),kind:"jeep",heading:0,y};
  const eye={x:0,y:y+1.4,z:0},end=chase(eye,0,.08);
  s.fleet={car};
  assert.ok(cameraReach(s,eye,end)<.4);
  s.vehicle=car;
  assert.equal(cameraReach(s,eye,end),1);
});

test("a grazing obstruction cannot snap the camera up and down on adjacent frames",()=>{
  const count=solids.length;
  try{
    const s={x:1.74,z:-15.83,cycling:true},y=ground(s.x,s.z);
    const p=plotPoint(s,0,-2.52);
    obstacle(p.x,p.z,y,.4,.4,4.2);
    const eye={x:0,y:y+1.423,z:0},rig={reach:1,raise:0};
    let peak=0;
    for(let i=0;i<50;i++){
      const end=chase(eye,i%10<6?0:.38);
      const previous=rig.raise;
      followView(s,eye,end,rig,1/60);
      assert.ok(Math.abs(rig.raise-previous)<.14);
      peak=Math.max(peak,rig.raise);
    }
    assert.ok(peak>0);
  }finally{solids.length=count}
});

test("turning beside a cottage never takes the cycle camera through the balcony",()=>{
  for(const h of houses){
    const s={...plotPoint(h,4.17,-6.48),cycling:true};
    const eye={x:0,y:ground(s.x,s.z)+1.423,z:0};
    // Start facing away from the porch. A full turn brings both the
    // near and far edges of the overhang across the sightline.
    const start=course(s,h).bearing;
    const rig={reach:1,raise:0};
    let previous=0,peak=0;
    for(let i=0;i<=150;i++){
      const end=chase(eye,start+i*Math.PI/75);
      followView(s,eye,end,rig,1/60);
      assert.ok(Math.hypot(end.x,end.y-eye.y,end.z)>1.8);
      assert.ok(Math.abs(rig.raise-previous)<.32,h.name+" turn "+i);
      previous=rig.raise;
      peak=Math.max(peak,rig.raise);
    }
    assert.ok(peak>.6);
  }
});

test("driving past a porch never switches the camera or lights to indoor mode",()=>{
  for(const house of houses){
    const p=plotPoint(house,0,-6.1);
    assert.equal(occupiedHouse(p),house);
    assert.ok(!occupiedHouse({...p,vehicle:{kind:"jeep"}}));
    assert.ok(!occupiedHouse({...p,flight:{}}));
  }
});
