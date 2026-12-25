import {bearingChange} from "./planet.js";
import assert from "node:assert/strict";
import test from "node:test";
import { circuit, travel } from "./planet.js";
import { mooring, row, poseOar } from "./rowing.js";
import { ground } from "./island.js";

test("great-circle routes close across the poles and longitude seam", () => {
  for (const bearing of [0, 0.01, 1.2, Math.PI / 2]) {
    const body = { x: 0, z: 0, y: 0 };
    let heading = bearing;
    for (let i = 0; i < 2048; i++)
      heading += travel(
        body,
        (Math.sin(heading) * circuit) / 2048,
        (Math.cos(heading) * circuit) / 2048,
      );
    assert.ok(Math.hypot(body.x, body.z) < 0.01);
  }
});
test("rowing builds momentum and water drag slows the released hull", () => {
  const b = { ...mooring, speed: 0, spin: 0, phase: 0 };
  for (let i = 0; i < 120; i++) row(b, 1, 0, 1 / 60);
  const speed = b.speed;
  assert.ok(speed > 1 && b.x > mooring.x);
  for (let i = 0; i < 60; i++) row(b, 0, 0, 1 / 60);
  assert.ok(b.speed > 0 && b.speed < speed && ground(b.x, b.z) < 0);
  assert.ok(Number.isFinite(b.heave) && Number.isFinite(b.roll));
});

import {destinations,course,obstacle,resolveBody,solids,jetty,deckHeight,jettyFloor} from "./places.js";
import {flyRoute} from "./navigation.js";
test("autopilot departs, crosses the seam and lands at every marked destination",()=>{
 const b={x:-10,z:11,y:ground(-10,11),vx:0,vz:0,vy:0};
 for(const route of destinations.slice(1)){assert.ok(ground(route.x,route.z)>0,route.name+" landing must be on land");const s={balloon:b,route,cruise:12};for(let i=0;s.route&&i<18000;i++)flyRoute(s,1/60);
 assert.equal(s.route,null,route.name);assert.ok(course(b,route).distance<.02);
 assert.equal(b.y,Math.max(0,ground(route.x,route.z)))}
});
test("walls stop grounded movement and allow passage above their tops",()=>{
 const count=solids.length;obstacle(0,0,0,1,3,2);
 const s={x:.6,z:.5,y:0,vx:-1,vz:.4};resolveBody(s);assert.ok(s.x>.7);assert.equal(s.vx,0);assert.equal(s.vz,.4);
 s.x=.5;s.y=3;resolveBody(s);assert.equal(s.x,.5);solids.length=count;
});

import {houses,moorings,plotPoint,roomPoint,winterGround} from "./places.js";
import {walkingTrail} from "./trails.js";
test("polar moorings clear the balcony and map back to their marked circle",()=>{
  for(const lodge of houses.filter(h=>h.winter)){
    const pad=destinations.find(d=>d.name===lodge.name);
    const [east,north]=roomPoint(lodge,pad.x,pad.z);
    assert.ok(Math.abs(east-10)<1e-8 && Math.abs(north+6)<1e-8);
    assert.ok(winterGround(pad.x,pad.z));
    for(const offset of [-2,0,2]){
      const p=plotPoint(lodge,10+offset,-6);
      assert.ok(ground(p.x,p.z)>0);
    }
  }
});
test("a foot trail wraps longitude and ends at the selected pin",()=>{
  const start={x:circuit/2-5,z:-12},pin={x:-circuit/2+6,z:-12};
  const path=walkingTrail(start,pin);
  assert.deepEqual(path.at(-1),pin);
  assert.ok(path.length>1 && path.length<10);
});

import {advanceWalker,radius} from './planet.js';
import {resolveBalloon} from './places.js';
test("held forward input carries an oblique walker past either pole",()=>{
 for(const side of [-1,1]){
  const start={x:13,z:side*(Math.PI*radius/2-.8),y:3.8};
  const yaw=(side<0?Math.PI:0)+.18,s={...start,yaw,facing:yaw};
  const expected={...start};travel(expected,Math.sin(yaw)*12,Math.cos(yaw)*12);
  for(let i=0;i<120;i++){s.vx=6*Math.sin(s.yaw);s.vz=6*Math.cos(s.yaw);advanceWalker(s,1/60)}
  assert.ok(course(s,expected).distance<1e-7);
 }
});
test("basket stops feet at its side and permits walking beneath it in flight",()=>{
 const b={x:41,z:-84,y:3},p={...plotPoint(b,.7,0),y:3,vx:-2,vz:0};
 const turn=bearingChange(b.x,b.z,p.x,p.z);
 resolveBalloon(p,b);
 assert.ok(Math.abs(p.vx*Math.cos(turn)-p.vz*Math.sin(turn))<1e-9);
 assert.ok(roomPoint(b,p.x,p.z)[0]>.95);
 const before={...p};resolveBalloon(p,{...b,y:9});assert.deepEqual(p,before);
});

test("every landing circle lies level on its own ground", () => {
  for (const m of moorings) {
    const level = radius + ground(m.x, m.z);
    for (const r of [1, 2.35, 3.25]) for (let i = 0; i < 32; i++) {
      const angle = 2 * Math.PI * i / 32, {x, z} = plotPoint(m, r * Math.cos(angle), r * Math.sin(angle));
      assert.ok(Math.abs((radius + ground(x, z)) * roomPoint(m, x, z)[2] - level) < 0.01, m.house.name);
    }
    // The landing circle keeps its original location beside the house.
    const [east, north] = roomPoint(m.house, m.x, m.z);
    assert.ok(Math.abs(east - 10) < 1e-8 && Math.abs(north + 6) < 1e-8);
  }
});

import {balloonStep,flightFloor,moveBalloon,launch} from "./island.js";
import {resolveHull} from "./rowing.js";
test("the burner lifts the loaded basket and venting brings it back to ground",()=>{
  const b={...launch,y:ground(launch.x,launch.z),temp:354,vx:0,vz:0,vy:0};
  const initial=b.y;
  for(let i=0;i<300;i++)balloonStep(b,true,false,1/60,i/60);
  assert.ok(b.y>initial+2 && b.vy>0);
  for(let i=0;i<1800;i++)balloonStep(b,false,true,1/60,(i+300)/60);
  assert.equal(b.y,flightFloor(b.x,b.z));assert.equal(b.vy,0);
});
test("a basket cannot enter a tower from its side or descend through its top",()=>{
  const count=solids.length;
  try{
    obstacle(32,-30,18,2,2,9);
    const b={x:29.3,z:-30,y:24,vx:2,vz:0,vy:0,temp:290};
    const before=b.x;moveBalloon(b,1,0);assert.equal(b.x,before);
    Object.assign(b,{x:32,y:27.001,vx:0,vy:-1});
    balloonStep(b,false,true,1/60,0);assert.equal(b.y,27);
  }finally{solids.length=count}
});
test("the hull pushes a swimmer outside its beam at any heading",()=>{
  for(const heading of [0,Math.PI/2,2.3]){
    const b={...mooring,heading},s={...b,y:-1,vx:1,vz:1};
    resolveHull(s,b);
    assert.ok(course(s,b).distance>.9);
    assert.equal(s.vx,0);
  }
});

test("venting a fully heated balloon arrests its climb and meters the descent", () => {
  const craft={...launch,y:43,vy:3,temp:405};
  // A 2.7 t balloon cannot reverse instantly: the climb stops within a few seconds,
  // then vent and burner blasts hold a steady sink without overshooting.
  for(let i=0;i<240;i++)balloonStep(craft,false,true,1/60,i/60);
  assert.ok(craft.vy<0 && craft.vy> -1);
  const altitude=craft.y;
  let fastest=0;
  for(let i=0;i<720;i++){balloonStep(craft,false,true,1/60,i/60);fastest=Math.min(fastest,craft.vy)}
  assert.ok(craft.vy< -1.4 && craft.vy> -2,"settles into a gentle sink");
  assert.ok(fastest> -2.2,"never plummets");
  assert.ok(craft.y<altitude-10 && craft.y>altitude-24);
});

test("both blades submerge on the drive and clear the water on recovery",async()=>{
  const {skiff}=await import("./skiff.js");
  const {Vector3}=await import("three");
  const boat=skiff();
  for(const [index,oar] of boat.oars.entries()){
    const side=index?1:-1;
    for(const [phase,submerged] of [[0,true],[Math.PI,false]]){
      poseOar(oar,index,{phase,left:1,right:1});
      const tip=oar.localToWorld(new Vector3(side*1.23,0,0));
      assert.equal(tip.y<-.1,submerged);
      if(!submerged)assert.ok(tip.y>.2);
    }
  }
});

test("the trailhead outcrop stops an approaching walker",async()=>{
  const {grove}=await import("./landscape.js");
  const count=solids.length;
  try{
    const trees=grove();
    const body={x:-7.6,z:-19,y:ground(-7,-19),vx:3,vz:0};
    resolveBody(body);
    assert.ok(body.x< -8);
    // The slanted rock face preserves the small tangential component.
    assert.ok(Math.abs(body.vx)<.1);
    assert.ok(Math.hypot(body.vx,body.vz)<.4);
    for (const [x,z] of [[-7,14],[9,-13]]) {
      const walker={x:x-.95,z,y:ground(x,z),vx:0,vz:0};
      for(let i=0;i<30;i++){
        walker.vx=8;walker.vz=0;
        advanceWalker(walker,1/60);
        resolveBody(walker);
        assert.ok(course(walker,{x,z}).distance>.29, "penetrated mast or trunk");
      }
    }
    // Cross the low foliage southeast of the oak at walking speed.
    const walker={x:9.71,z:-14.9,y:ground(9.71,-14.9),vx:0,vz:8};
    for(let i=0;i<9;i++){
      advanceWalker(walker,1/60);
      const next=[walker.x,walker.z];
      resolveBody(walker);
      assert.deepEqual([walker.x,walker.z],next);
    }
    trees.geometry.dispose();
  }finally{solids.length=count}
});

test("a swimmer glances off a pulsing jellyfish and can pass below it",async()=>{
  const {jellyfish,jellyHeight,resolveJellyfish}=await import("./reef.js");
  const animal=jellyfish[0],t=3.4;
  const height=jellyHeight(animal,t);
  const s={...plotPoint(animal,.15,0),y:height-.4,vx:-2,vz:1};
  resolveJellyfish(s,t);
  const [east]=roomPoint(animal,s.x,s.z);
  assert.ok(east*(1+height/radius)>.8);
  assert.ok(Math.abs(s.vx)<.02);
  assert.ok(Math.abs(s.vz-1)<.02);
  Object.assign(s,animal,{y:height-3});
  const before={...s};
  resolveJellyfish(s,t);
  assert.deepEqual(s,before);
});

test("a held swim stroke stops with the extended hands outside the bell", async()=>{
  const {jellyfish,jellyHeight,resolveJellyfish}=await import("./reef.js");
  const animal=jellyfish[0];
  for(const facing of [0,Math.PI/2,2.7]){
    const dx=Math.sin(facing),dz=Math.cos(facing);
    const swimmer={...plotPoint(animal,-dx*4,-dz*4),y:jellyHeight(animal,0)-1,
      facing,swimPitch:1.44,swimLift:1.06};
    for(let i=0;i<240;i++){
      swimmer.vx=4.2*dx;swimmer.vz=4.2*dz;
      travel(swimmer,swimmer.vx/60,swimmer.vz/60);
      resolveJellyfish(swimmer,i/60);
      const [east,north]=roomPoint(animal,swimmer.x,swimmer.z);
      const scale=1+jellyHeight(animal,i/60)/radius;
      const heading=facing+bearingChange(swimmer.x,swimmer.z,animal.x,animal.z);
      const hx=Math.sin(heading),hz=Math.cos(heading);
      const near=Math.max(0,Math.min(1.98*Math.sin(1.44),-(hx*east+hz*north)*scale));
      assert.ok(Math.hypot(east*scale+near*hx,north*scale+near*hz)>.96);
    }
  }
});

test("boarding and leaving traverse the rim before changing travel mode",async()=>{
  const {startBasketStep,advanceBasketStep}=await import("./actions.js");
  const b={...launch,y:ground(launch.x,launch.z),temp:354};
  const s={...plotPoint(b,1.65,0),y:b.y,balloon:b,riding:false};
  for(const boarding of [true,false]){
    s.landingHouse=houses[0];
    startBasketStep(s,boarding);
    advanceBasketStep(s,.54);
    assert.ok(s.y>b.y+1);
    assert.equal(s.riding,!boarding);
    advanceBasketStep(s,.54);
    assert.equal(s.riding,boarding);
    assert.equal(s.landingHouse,null);
    assert.equal(s.basketStep,null);
    if(boarding)assert.ok(course(s,b).distance<.001);
    else assert.ok(course(s,b).distance>1.5);
  }
});

test("a toss releases once after wind-up and lands on the pond surface",async()=>{
  const {startToss,advanceToss,foodPosition,tossRelease,tossFlight}=await import("./actions.js");
  const s={x:14,z:11,y:1,food:[]};
  startToss(s,0);
  advanceToss(s,.2);
  assert.equal(s.food.length,0);
  advanceToss(s,tossRelease);
  advanceToss(s,.6);
  assert.equal(s.food.length,1);
  const pellet=s.food[0];
  assert.ok(course(s,{x:pellet.fromX,z:pellet.fromZ}).distance>.4);
  assert.ok(Math.abs(foodPosition(pellet,tossRelease+tossFlight).y-.052)<1e-8);
});

test("the hillside and polar front paths stay above water with a walkable grade", () => {
  for (const house of houses.filter(h=>["journal","achievements"].includes(h.collection))) {
    for (const east of [-1,0,1]) {
      let previous;
      for (let north=-14; north<=-5; north+=.125) {
        const point=plotPoint(house,east,north), height=ground(point.x,point.z);
        assert.ok(height>0, house.name);
        if(previous!==undefined) assert.ok(Math.abs(height-previous)<.08, house.name);
        previous=height;
      }
    }
  }
});

test("walkers and hulls use the curved globe footprint of the jetty", () => {
  for(const north of [-2.45,0,1.5,2.45]){
    const height=deckHeight(north), scale=1+height/radius;
    for(const east of [-1,0,1,1.1]){
      const point=plotPoint(jetty,east/scale,north/scale);
      const floor=jettyFloor(point.x,point.z);
      if(east>jetty.halfWidth)assert.equal(floor,-Infinity);
      else {
        const up=roomPoint(jetty,point.x,point.z)[2];
        assert.ok(Math.abs((radius+floor)*up-radius-height)<1e-8);
      }
    }
  }
});

test("the trailhead board blocks both ends and leaves the path beside it open",async()=>{
  const {markerObstacles}=await import("./landmarks.js");
  const sign={x:4,z:-13},y=ground(sign.x,sign.z),count=solids.length;
  try {
    markerObstacles(sign,y);
    for(const east of [-.9,.9,1.6]){
      const walker={...plotPoint(sign,east,-1.5),y,vx:0,vz:0};
      for(let i=0;i<30;i++){
        walker.vz=8;
        advanceWalker(walker,1/60);
        resolveBody(walker);
      }
      const [,north]=roomPoint(sign,walker.x,walker.z);
      assert.ok(east===1.6 ? north>1 : north<-.3);
    }
  }finally{solids.length=count}
});

test("the planted koi bank meets the water around the entire pond",async()=>{
  const {pondPoint}=await import("./pond.js");
  for(let i=0;i<64;i++){
    const at=f=>{const {x,z}=pondPoint(i*Math.PI/32,f);return ground(x,z)};
    assert.ok(at(.72)<0);
    assert.ok(Math.abs(at(1))<.01);
    assert.ok(at(1.18)>0);
  }
});

test("each skiff has an open launch path while the other crews are still at the jetty",async()=>{
  const {createFleet}=await import("./fleet.js");
  const boats=Object.values(createFleet()).filter(v=>v.kind==="boat");
  for(const moored of boats){
    const boat={...moored};
    for(let i=0;i<90;i++){
      const before={...boat};row(boat,1,0,1/60);
      for(const other of boats)if(other!==moored){
        const gap=course(boat,other).distance;
        assert.ok(gap>=2.35 || gap>=course(before,other).distance,moored.id+" rows into "+other.id);
      }
    }
    assert.ok(course(boat,moored).distance>5,moored.id+" cannot clear its berth");
  }
});

test("Jeep and boat transfers start at the explorer and finish at the assigned seat or outside",async()=>{
  const {startVehicleStep,advanceVehicleStep}=await import("./actions.js");
  const {createFleet,onboardPoint}=await import("./fleet.js");
  for(const id of ["jeep","reed"])for(const seat of id==="jeep"?[0,1]:[0]){
    const v=createFleet()[id],start=plotPoint(v,1.8,1);
    const s={...start,y:ground(start.x,start.z),seat,vehicle:v,yaw:0,facing:0};
    for(const boarding of [true,false]){
      const before={...s};
      startVehicleStep(s,boarding);
      assert.equal(s.x,before.x);
      let previous={...s},frames=0;
      while(true){
        const done=advanceVehicleStep(s,1/60);frames++;
        assert.ok(course(previous,s).distance<.18,"continuous horizontal motion");
        previous={...s};if(done)break;
        assert.ok(frames<200);
      }
      assert.ok(frames>40);assert.equal(s.vehicleStep.progress,boarding?1:0);
      if(boarding)assert.ok(course(s,onboardPoint(v,seat)).distance<1e-6);
      else assert.ok(course(s,v).distance>1.3);
      s.vehicleStep=null;
    }
  }
});

test("a far-side Jeep approach clears the bumper and plants at the sill before crossing",async()=>{
  const {startVehicleStep,advanceVehicleStep}=await import("./actions.js");
  const {createFleet}=await import("./fleet.js");
  const {wheelPoint}=await import("./driving.js");
  for(const seat of [0,1]){
    const v=createFleet().jeep,door=seat===0?-1:1;
    const start=wheelPoint(v,-door*1.75,.10);
    const s={...start,y:ground(start.x,start.z),vehicle:v,seat,yaw:v.heading,facing:v.heading};
    startVehicleStep(s,true);
    let crossedBumper=false,planted=false;
    for(let i=0;i<300;i++){
      const done=advanceVehicleStep(s,1/60);
      const [east,north]=roomPoint(v,s.x,s.z);
      const scale=1+v.y/radius,sn=Math.sin(v.heading),cs=Math.cos(v.heading);
      const side=(east*cs-north*sn)*scale,along=(east*sn+north*cs)*scale;
      if(!s.vehicleStep.progress && Math.abs(side)<.8){
        assert.ok(Math.abs(along)>2.3);
        crossedBumper=true;
      }
      if(s.vehicleStep.progress>.05 && s.vehicleStep.progress<.2){
        assert.ok(Math.abs(side-door*1.42)<.005);
        assert.equal(s.vehicleStep.walkSpeed,0);
        planted=true;
      }
      if(done)break;
    }
    assert.ok(crossedBumper && planted);
  }
});

test("heel strikes keep the same cadence at different frame rates and stop with the explorer",async()=>{
  const {advanceGait}=await import("./gait.js");
  for(const fps of [20,60,120]){
    let gait=.92,contacts=0;
    for(let frame=0;frame<fps*10;frame++){
      const next=advanceGait(gait,8,1/fps);
      if((next<.5)!==(gait<.5))contacts++;
      gait=next;
    }
    assert.equal(contacts,32);
    assert.equal(advanceGait(gait,0,1),gait);
  }
});

test("a level landing pad never pulls the adjacent terrain through a room",()=>{
  for(const house of houses){
    const level=radius+ground(house.x,house.z);
    for(let i=-9;i<=9;i++)for(let k=-9;k<=9;k++){
      const p=plotPoint(house,i*.5,k*.5);
      const height=(radius+ground(p.x,p.z))*roomPoint(house,p.x,p.z)[2]-level;
      assert.ok(Math.abs(height)<.004,house.name+" "+i+","+k+" floor "+height);
    }
  }
});
