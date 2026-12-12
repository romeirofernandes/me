import test from "node:test";
import assert from "node:assert/strict";
import { oceanTime, waveHeight } from "./waves.js";
import { circuit } from "./planet.js";
import { ground } from "./island.js";
import { floatBoat, row } from "./rowing.js";
import { createFleet, onboardPoint } from "./fleet.js";
import { drive, waterline } from "./driving.js";
import { createStep } from "./movement.js";
import { startVehicleStep, advanceVehicleStep } from "./actions.js";

test("waves meet across longitude, latitude poles, room time and the shader timer wrap",()=>{
  for(const t of [0,14,83.72,255.93]){
    const h=(x,z)=>waveHeight(x,z,t,12);
    assert.ok(Math.abs(h(-circuit/2,21)-h(circuit/2,21))<1e-9);
    for(const sign of [-1,1]){
      assert.ok(Math.abs(h(-31,sign*circuit/4)-h(140,sign*circuit/4))<1e-9);
    }
    assert.ok(Math.abs(h(92,0)-waveHeight(92,0,t+256,12))<1e-9);
    assert.equal(oceanTime({seaEpoch:1024},t),oceanTime({seaEpoch:1020},4+t));
  }
});
test("actual depth, wave height and moving hulls agree at the map seam",()=>{
  const edge=circuit/2-1e-6;
  // The amplitude depends on the seabed, including the shallows. Supplying
  // a constant depth here would hide a discontinuity in the terrain.
  for(let z=-90;z<=90;z++){
    assert.ok(Math.abs(ground(-edge,z)-ground(edge,z))<.00001);
    for(let t=0;t<4;t+=.25){
      assert.ok(Math.abs(waveHeight(-edge,z,t)-waveHeight(edge,z,t))<.00001);
    }
  }
  for(const z of [-35,0,8,21])for(const direction of [-1,1]){
    const b=Object.assign(createFleet().reed,{x:direction*(edge-3),z,speed:4,heading:direction*Math.PI/2});
    floatBoat(b,0);
    for(let i=1;i<=120;i++){
      const {heave,pitch,roll}=b;
      row(b,1,0,1/120,i/120);
      assert.ok(Math.abs(b.heave-heave)<.025);
      assert.ok(Math.max(Math.abs(b.roll-roll),Math.abs(b.pitch-pitch))<.01);
    }
    assert.ok(direction*b.x<0);
  }
});

test("an ocean swell breaks up over shelves and leaves the garden pond still",()=>{
  const levels=Array.from({length:1200},(_,i)=>waveHeight(92,-2,i/30));
  assert.ok(Math.max(...levels)-Math.min(...levels)>1.5);
  const wash=levels.map((_,i)=>waveHeight(92,-2,i/30,0));
  assert.ok(Math.max(...wash)>.03&&Math.min(...wash)<-.03);
  for(const [i,h] of levels.entries()){
    assert.ok(Math.abs(wash[i])<.055);
    assert.equal(waveHeight(92,-2,i/30,-.28),0);
    assert.ok(Math.abs(h)<1.2);
    const time=i/30;
    assert.equal(waveHeight(18,13,time),0);
    assert.equal(waveHeight(0,-15,time),0);
    assert.ok(Math.abs(waveHeight(92,-2,time,.25))<.06);
  }
});
test("rowers and parked skiffs stay supported while crossing and riding crests",()=>{
  for(const dt of [1/30,1/60,1/120]){
    const b=Object.assign(createFleet().reed,{x:92,z:-2});
    let roll=0,pitch=0;
    for(let i=0;i<8/dt;i++){
      const t=i*dt;
      if(i<2/dt)floatBoat(b,t);else row(b,1,.5,dt,t);
      roll=Math.max(roll,Math.abs(b.roll));pitch=Math.max(pitch,Math.abs(b.pitch));
      assert.ok(Math.abs(onboardPoint(b,0).y-waveHeight(b.x,b.z,t))<.16);
    }
    assert.ok(roll>.08&&roll<.7);
    assert.ok(pitch>.08&&pitch<.7);
  }
});
test("brakes stop a floating Jeep without freezing it above a trough",()=>{
  const v=Object.assign(createFleet().jeep,{x:92,z:-2,y:waterline,hold:true});
  let high=-Infinity,low=Infinity;
  for(let i=0;i<480;i++){
    drive(v,0,0,true,1/60,null,i/60);
    if(i<60)continue;
    high=Math.max(v.y,high);low=Math.min(v.y,low);
    assert.equal(v.x,92);assert.equal(v.z,-2);
    assert.ok(Math.abs(v.y-waterline-waveHeight(v.x,v.z,i/60))<.2);
  }
  assert.ok(high-low>1);
});
test("stepping out onto open water and diving through a passing crest",()=>{
  const b=Object.assign(createFleet().reed,{x:92,z:-2});
  floatBoat(b,0);
  const s={...onboardPoint(b,0),vehicle:b,seat:0,seaEpoch:0,vx:0,vy:0,vz:0,yaw:0,facing:0,pitch:0,food:[],fleet:{},visitors:new Map()};
  startVehicleStep(s,false);
  let t=0;
  while(!advanceVehicleStep(s,1/60,t))t+=1/60;
  assert.ok(Math.abs(s.y-waveHeight(s.x,s.z,t)+.72)<.001);
  Object.assign(s,{vehicle:null,vehicleStep:null,seat:-1,swimming:true});
  const keys=new Set(),step=createStep({s,keys,stick:{},touch:{},session:{stepParked(){}},dazed:()=>false});
  function swim(seconds,key){
    keys.clear();if(key)keys.add(key);
    for(let i=0;i<seconds*60;i++){
      step(1/60,t+=1/60);
      assert.ok(s.swimming && Number.isFinite(s.y));
    }
  }
  swim(5);
  assert.ok(s.y+1.53>s.surface);
  swim(3,"ShiftLeft");assert.ok(s.y<s.surface-4);
  swim(3,"Space");swim(5);
  assert.ok(Math.abs(s.surface-s.y-1.33)<.04);
});

test("one prevailing swell keeps a regular interval and bounded slope around the globe",async()=>{
  const {plotPoint}=await import("./places.js");
  const dt=1/30;
  for(const [x,z] of [[92,-2],[68,0],[-61,-50],[51,54],[136,-32],[110,-67]]){
    const east=plotPoint({x,z},.08,0),north=plotPoint({x,z},0,.08);
    let prior=waveHeight(x,z,0,20),lastCrossing=null,crossings=0;
    for(let i=1;i<=60/dt;i++){
      const t=i*dt,h=waveHeight(x,z,t,20);
      const slope=Math.hypot(waveHeight(east.x,east.z,t,20)-h,waveHeight(north.x,north.z,t,20)-h)/.08;
      assert.ok(slope<.34,"no abrupt ridges");
      assert.ok(Math.abs(h-prior)/dt<1.72,"continuous vertical motion");
      if(prior<0 && h>=0){
        if(lastCrossing!==null)assert.ok(t-lastCrossing>3.2 && t-lastCrossing<4);
        lastCrossing=t;crossings++;
      }
      prior=h;
    }
    assert.ok(crossings>=16 && crossings<=18);
  }
});
