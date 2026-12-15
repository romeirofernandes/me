import test from "node:test";
import assert from "node:assert/strict";
import {createFleet} from "./fleet.js";
import {grove} from "./landscape.js";
import {bodyBlocked,course,houses,obstacle,plotPoint,resolveBody,roomPoint,solids} from "./places.js";
import {drive,wheelPoint} from "./driving.js";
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
