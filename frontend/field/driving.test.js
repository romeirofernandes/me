import test from "node:test";
import assert from "node:assert/strict";
import {createFleet,separate,onboardPoint} from "./fleet.js";
import {drive,jeepContact,wheelPoint,hitsLandingPost,sweepsLandingPost} from "./driving.js";
import {travel,radius} from "./planet.js";
import {course,landingPosts,plotPoint} from "./places.js";

test("the trail Jeep accelerates, steers under load and stops under braking",()=>{
  const v=createFleet().jeep,origin={...v};
  for(let i=0;i<48;i++)drive(v,1,.4,false,1/60);
  assert.ok(v.speed>3);assert.ok(course(origin,v).distance>1);assert.ok(v.heading>origin.heading+.05);
  for(let i=0;i<60;i++)drive(v,0,0,true,1/60);
  assert.equal(v.speed,0);
  for(let i=0;i<30;i++)drive(v,-1,0,false,1/60);
  assert.ok(v.speed<0);
  const before={...v};drive(v,-1,0,false,1/60,()=>true);
  assert.ok(v.speed>0 && v.speed<.25*Math.abs(before.speed),"rebounds off the obstacle");
  assert.equal(v.x,before.x);assert.equal(v.z,before.z);
});
test("each seat occupies its own space and the walker clears the Jeep body",()=>{
  const fleet=createFleet();
  for(const v of Object.values(fleet).filter(v=>v.seats.length===2)){
    const a=onboardPoint(v,0),b=onboardPoint(v,1);
    assert.ok(course(a,b).distance>.6);
  }
  const v=fleet.jeep,p={...wheelPoint(v,.8,-.2),y:v.y};
  assert.ok(jeepContact(p,v));assert.ok(!jeepContact(p,v,.26));
  const distant={x:v.x+150,z:v.z,y:v.y};assert.equal(jeepContact(distant,v),false);
  const peer={...p};assert.ok(separate(p,peer,.6));assert.ok(course(p,peer).distance>.49);
});

import {impact,sweepCars,settleParkedCar,pedestrianShove} from "./car-contact.js";
import {motorpool} from "./motorpool.js";
test("five distinct two-seat cars start on dry ground outside each other's bodies",()=>{
  const fleet=createFleet(),cars=motorpool.map(c=>fleet[c.id]);
  assert.equal(cars.length,5);assert.equal(new Set(cars.map(c=>c.name)).size,5);
  for(const car of cars){
    assert.equal(car.seats.length,2);assert.ok(car.y>0);
    assert.equal(sweepCars(car,car,cars),null);
  }
});
test("sweeps stop a car crossing a parked bumper between snapshots, including across the date line",()=>{
  const {jeep,courier}=createFleet();
  Object.assign(jeep,{x:Math.PI*58-3,z:0,y:0,heading:Math.PI/2,vx:12,vz:0});
  Object.assign(courier,wheelPoint(jeep,0,5.8),{y:0,heading:jeep.heading});
  const next={...jeep,...wheelPoint(jeep,0,12)};
  const hit=sweepCars(jeep,next,[courier]);assert.ok(hit.time>0&&hit.time<.25);
  impact(next,courier,hit);
  assert.ok(courier.vx>0 && courier.recoiling);assert.ok(next.vx<courier.vx);assert.ok(course(next,courier).distance>3.99);
  assert.equal(sweepCars(next,{...next,...wheelPoint(next,0,-.25)},[courier]),null);
  assert.equal(sweepCars(jeep,{...jeep,...wheelPoint(jeep,0,12)},[{...courier,y:4}]),null);
});
test("occupied bumpers exchange momentum and an offset impact produces yaw",()=>{
  const {jeep:a,courier:b}=createFleet();Object.assign(a,{heading:0,vx:0,vz:8,y:0,z:0,x:0});
  Object.assign(b,wheelPoint(a,.71,4.7),{heading:Math.PI,vz:-3,y:0,seats:["guest",null]});
  const next={...a,...wheelPoint(a,0,1.4)},hit=sweepCars(a,next,[b]);
  assert.ok(hit);impact(next,b,hit);
  assert.ok(b.vz>0 && next.vz<8);
  assert.ok(Math.abs(b.vz+next.vz-5)<.01);
  assert.ok(Math.abs(next.spin)>.1);assert.ok(Math.abs(b.spin)>.1);
});

test("a bumper sweep follows the driven arc across a pole",()=>{
  const {jeep,courier}=createFleet();
  Object.assign(jeep,{x:0,z:radius*Math.PI/2-4,y:0,heading:0});
  Object.assign(courier,{x:jeep.x,z:jeep.z,y:0,heading:0});
  courier.heading+=travel(courier,0,8);
  const next={...jeep};
  next.heading+=travel(next,0,12);
  const hit=sweepCars(jeep,next,[courier]);
  assert.ok(hit && hit.time>.30 && hit.time<.35);
});

import {waterline} from "./driving.js";
import {waveHeight} from "./waves.js";
import {ground} from "./island.js";
test("the Jeep floats at the waterline and keeps driving across open sea",()=>{
  const {jeep}=createFleet();
  Object.assign(jeep,{x:-40,z:68,heading:-Math.PI/2,hold:false,vx:0,vz:0,speed:0});
  assert.ok(ground(jeep.x,jeep.z)<-1.5);
  jeep.y=waterline;
  for(let i=0;i<150;i++)drive(jeep,1,0,false,1/60);
  assert.ok(jeep.speed>2,"propeller drives the hull");
  assert.ok(jeep.float>.9);
  assert.ok(Math.abs(jeep.y-waterline-waveHeight(jeep.x,jeep.z,jeep.clock))<.15,"rides at the moving waterline");
  const heading=jeep.heading;
  for(let i=0;i<60;i++)drive(jeep,1,1,false,1/60);
  assert.ok(Math.abs(jeep.heading-heading)>.2,"rudder steers afloat");
});
test("a Jeep pointing down a steep bank can reverse out",()=>{
  const {jeep}=createFleet();
  Object.assign(jeep,{heading:0,hold:false,vx:0,vz:0,speed:0,pitch:.6});
  const start={...jeep};
  for(let i=0;i<120;i++)drive(jeep,-1,0,false,1/60);
  assert.ok(jeep.speed<-1);
  assert.ok(course(start,jeep).distance>1);
});

test("the full Jeep body stops at landing lamps, with space to reverse or use the opening",()=>{
  for(const post of landingPosts){
    const outward=course(post,plotPoint(post.house,10,-6)).bearing+Math.PI;
    const point=d=>plotPoint(post,d*Math.sin(outward)+.42*Math.cos(outward),d*Math.cos(outward)-.42*Math.sin(outward));
    for(const heading of [outward,outward+Math.PI]){
      const from={...point(2.7),y:ground(post.x,post.z),heading};
      const near={...from,...point(1.45)};
      assert.ok(hitsLandingPost(from,near),post.house.name);
      assert.equal(hitsLandingPost(near,from),false);
    }
  }
  const {house}=landingPosts[0];
  const lane=n=>({...plotPoint(house,10,n),heading:0,y:ground(house.x,house.z)});
  for(let n=-11;n<-2;n+=.1)assert.equal(hitsLandingPost(lane(n),lane(n+.1)),false);
});

test("a long driver update cannot skip across a landing post",()=>{
  const post=landingPosts[0],pose=d=>({...plotPoint(post,d,0),y:ground(post.x,post.z),heading:Math.PI/2});
  assert.ok(sweepsLandingPost(pose(-3.5),pose(3.5)));
});

test("a parked Jeep rolls away from the bumper then its brake holds again",()=>{
  const {jeep:a,courier:b}=createFleet();
  Object.assign(b,wheelPoint(a,0,4.45),{heading:a.heading,y:a.y});
  const start={...b};
  const next={...a,...wheelPoint(a,0,1),vx:10*Math.sin(a.heading),vz:10*Math.cos(a.heading)};
  const burst=impact(next,b,sweepCars(a,next,[b]));
  assert.ok(burst.strength>9 && next.speed<b.speed && b.speed>0);
  for(let i=0;i<900 && b.recoiling;i++)settleParkedCar(b,[next,b],1/60);
  assert.ok(!b.recoiling && b.hold);
  assert.ok(course(start,b).distance>2);
});
test("a moving bumper catches a walker between samples in forward and reverse",()=>{
  for(const sign of [-1,1]){
    const {jeep}=createFleet();
    Object.assign(jeep,{heading:0});
    const next={...jeep,...wheelPoint(jeep,0,sign*7),vx:0,vz:sign*12};
    const walker={...wheelPoint(jeep,.65,sign*3),y:jeep.y};
    const shove=pedestrianShove(jeep,next,walker);
    assert.ok(shove.vy>1.5 && shove.vy<=3.6 && sign*shove.vz>0 && shove.vx>0);
    assert.equal(pedestrianShove(jeep,next,{...walker,y:walker.y+3}),null);
    assert.equal(pedestrianShove(jeep,next,{...walker,...wheelPoint(jeep,2,sign*3)}),null);
    assert.equal(pedestrianShove(jeep,jeep,walker),null);
  }
});

test("a straight eastward shove stays symmetric at polar latitudes",()=>{
  const from={x:0,z:80,y:0,heading:Math.PI/2};
  const to={...from,vx:8,vz:0};
  to.heading+=travel(to,1,0);
  for(const side of [-1,1]){
    const walker=offset=>({...wheelPoint(to,side*offset,2.2),y:0});
    assert.ok(pedestrianShove(from,to,walker(1.4)));
    assert.equal(pedestrianShove(from,to,walker(1.5)),null);
  }
});

test("a recoiling Jeep uses the same wave clock as an actively driven Jeep",()=>{
  const {jeep}=createFleet();
  Object.assign(jeep,{x:-40,z:68,heading:0,y:waterline,vx:3,vz:1,recoiling:true,hold:false});
  const driven={...jeep,shoved:true};
  for(let i=0;i<30;i++){
    const time=137+i/60;
    drive(driven,0,0,false,1/60,undefined,time);
    settleParkedCar(jeep,[jeep],1/60,time);
    assert.equal(jeep.y,driven.y);
    assert.equal(jeep.roll,driven.roll);
  }
});
