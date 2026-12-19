import test from "node:test";
import assert from "node:assert/strict";
import {createFleet} from "./fleet.js";
import {grove} from "./landscape.js";
import {bodyBlocked,course,houses,obstacle,plotPoint,resolveBody,roomPoint,solids} from "./places.js";
import {drive,parkJeep,wheelPoint} from "./driving.js";
import {startVehicleStep} from "./actions.js";
import {hullDepth} from "./rowing.js";
import {radius} from "./planet.js";

function scene(t){
  const n=solids.length;
  t.after(()=>{solids.length=n});
}

test("wedged explorers retain the last clear position in every lodge frame",t=>{
  scene(t);
  for(const house of houses){
    for(const x of [-.56,.56]){
      const p=plotPoint(house,x,0);
      obstacle(p.x,p.z,0,.6,2,2,{house,x,z:0});
    }
    const s={...plotPoint(house,.02,-1.27),y:0,vx:0,vz:4};
    const previous=plotPoint(house,.02,-1.36);
    resolveBody(s,.34,1.78,solids,previous);
    assert.ok(!bodyBlocked(s,.34,1.78));
    assert.ok(roomPoint(house,s.x,s.z)[1]<=-1.339);
  }
});

test("tops catch a falling body and undersides stop a jump",t=>{
  scene(t);
  obstacle(0,0,3,2,2,.2);
  assert.equal(resolveBody({x:0,z:0,y:3.4}).floor,3.2);
  assert.equal(resolveBody({x:0,z:0,y:1}).ceiling,3-1.78);
});

test("all sides of the seeded rocks and trees settle outside neighbouring solids",t=>{
  scene(t);
  const trees=grove();
  t.after(()=>trees.geometry.dispose());
  for(const o of solids){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const p=plotPoint(o,(o.w/2+.45)*Math.sin(a),(o.d/2+.45)*Math.cos(a));
      Object.assign(p,{y:o.y+.04,vx:0,vz:0});
      resolveBody(p);
      assert.ok(Number.isFinite(p.x+p.z)&&!bodyBlocked(p,.34,1.78));
    }
  }
});

test("every Jeep can pull forward and reverse clear of the seeded grove",t=>{
  scene(t);
  const trees=grove();
  t.after(()=>trees.geometry.dispose());
  for(const car of Object.values(createFleet()).filter(v=>v.kind==="jeep")){
    for(const direction of [-1,1]){
      const v={...car};
      for(let i=0;i<36;i++)drive(v,direction,0,false,1/60);
      assert.ok(course(v,car).distance>.18,car.id+" "+direction);
    }
  }
});

test("a blocked door and sill route the exit to the other side",t=>{
  scene(t);
  const car=createFleet().jeep;
  const s={...car,vehicle:car,seat:0,yaw:car.heading,facing:car.heading};
  for(let i=-5;i<=5;i++){
    const p=wheelPoint(car,-1.72,i*.5);
    obstacle(p.x,p.z,car.y-2,.45,.45,5);
  }
  startVehicleStep(s,false);
  assert.ok(s.vehicleStep.path[0].side>0);
});

test("turning skiffs account for bow and stern across the map seam",()=>{
  const boat={x:Math.PI*radius-.1,z:0,heading:Math.PI/2};
  const other={...plotPoint(boat,3.6,0),heading:boat.heading,kind:"boat"};
  assert.ok(other.x<0);
  assert.ok(hullDepth(boat,other)>0);
  assert.equal(hullDepth({...boat,heading:0},other),0);
});

test("a bumper hit keeps the surface sound through collision resolution",t=>{
  scene(t);
  for(const material of ["stone","wood","metal"]){
    const v=createFleet().jeep;
    const p=wheelPoint(v,0,2.2);
    obstacle(p.x,p.z,v.y-1,.3,.3,4,undefined,material);
    Object.assign(v,{speed:10,vx:10*Math.sin(v.heading),vz:10*Math.cos(v.heading)});
    drive(v,1,0,false,1/60);
    assert.ok(v.impact>8);
    assert.equal(v.impactMaterial,material);
    solids.pop();
  }
});

import {cape} from "./lighthouse.js";
import {ground} from "./island.js";

test("the Coast Runner can back uphill after parking against the lighthouse",t=>{
  scene(t);
  const width=2.7/(1+ground(cape.x,cape.z)/radius);
  obstacle(cape.x,cape.z,0,width,width,20,undefined,"stone");
  const car=createFleet().coast,angle=.9*Math.PI;
  Object.assign(car,plotPoint(cape,5*Math.sin(angle),5*Math.cos(angle)));
  car.heading=course(car,cape).bearing+.28;
  parkJeep(car);
  for(let i=0;i<120;i++)drive(car,1,0,false,1/60);
  assert.equal(car.impactMaterial,"stone");
  parkJeep(car);
  drive(car,0,0,true,1/60);
  assert.ok(car.pitch>.35);
  for(const steer of [-1,0,1]){
    const v={...car};
    for(let i=0;i<90;i++)drive(v,-1,steer,false,1/60);
    assert.ok(course(v,cape).distance>course(car,cape).distance+1);
  }
});

test("a restored car caught in the cape grove clears the trunk under power",t=>{
  scene(t);
  const trees=grove();
  t.after(()=>trees.geometry.dispose());
  for(const angle of [69*Math.PI/60,73*Math.PI/60]){
    const car=createFleet().coast;
    Object.assign(car,plotPoint(cape,5*Math.sin(angle),5*Math.cos(angle)));
    car.heading=course(car,cape).bearing+.28;
    parkJeep(car);
    const start={...car};
    for(let i=0;i<120;i++)drive(car,1,0,false,1/60);
    for(let i=0;i<120;i++)drive(car,-1,-1,false,1/60);
    assert.ok(course(car,start).distance>1);
  }
});
