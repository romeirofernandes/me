import test from "node:test";
import assert from "node:assert/strict";
import { roomLimits } from "./movement.js";
import { ground } from "./island.js";
import { radius, bearingChange } from "./planet.js";
import { houses, obstacle, plotPoint, roomPoint, resolveBody, solids } from "./places.js";
import { fireplace } from "./fireplace.js";
import { furnishings } from "./furnishings.js";

function at(h,e,n,y){
  const p=plotPoint(h,e,n),up=roomPoint(h,p.x,p.z)[2];
  return {...p,y:(radius+ground(h.x,h.z)+y)/up-radius,vx:0,vz:0};
}

test("door lintels are clear at both floor levels and solid between them",()=>{
  const size=solids.length;
  try{
    for(const h of houses){
      const y=ground(h.x,h.z),center=plotPoint(h,0,-4.46);
      obstacle(center.x,center.z,y+2.14,1.12,.2,1.12,{house:h,level:y,x:0,z:-4.46});
      for(const height of [.074,3.26]){
        const p=at(h,0,-4.44,height),prev={...p};
        const limits=resolveBody(p);
        roomLimits(h,p,limits);
        assert.deepEqual(p,prev);
        assert.ok(limits.ceiling>p.y+.25&&limits.ceiling<p.y+.38);
      }
      const q=at(h,0,-4.36,1.03);
      resolveBody(q);
      assert.ok(roomPoint(h,q.x,q.z)[1]>=-4.081);
    }
  }finally{solids.length=size}
});

test("stair height changes smoothly and converges on the upper floor in every room",()=>{
  for(const h of houses){
    let prev=.07;
    for(let i=0;i<=120;i++){
      const p=at(h,-3.6,-3.04+i*5.85/120,prev);
      const limits={floor:-Infinity,ceiling:Infinity};
      roomLimits(h,p,limits);
      const up=roomPoint(h,p.x,p.z)[2],local=(radius+limits.floor)*up-radius-ground(h.x,h.z);
      assert.ok(limits.floor<limits.ceiling);
      assert.ok(local>=prev-1e-6&&local<=prev+.034);
      prev=local;
    }
    assert.ok(Math.abs(prev-3.26)<.01);
  }
});

test("a polar wall only removes speed into it",()=>{
  const size=solids.length;
  try{
    const h=houses[3],p=at(h,-4.29,3,.09);
    const turn=bearingChange(h.x,h.z,p.x,p.z);
    const sn=Math.sin(turn),cs=Math.cos(turn);
    p.vx=-3*cs+4*sn;p.vz=4*cs+3*sn;
    obstacle(p.x,p.z,ground(h.x,h.z),.23,9,6.5,{house:h,x:-4.52,z:0,level:ground(h.x,h.z)});
    resolveBody(p);
    assert.ok(Math.abs(Math.hypot(p.vx,p.vz)-4)<1e-6);
    assert.ok(Math.abs(p.vx*cs-p.vz*sn)<1e-6);
  }finally{solids.length=size}
});

test("armchairs, tables and fireplaces leave the door, landing and bed approaches open",()=>{
  const size=solids.length;
  try{
    for(const h of houses){
      const level=ground(h.x,h.z);
      function solid(x,z,w,d,height,b=0){
        const p=plotPoint(h,x,z);
        obstacle(p.x,p.z,level+b,w,d,height,{house:h,level,x,z});
      }
      const furniture=furnishings(h,solid);
      assert.ok(furniture.geometry.attributes.position.array.every(Number.isFinite));
      const fire=fireplace(solid,h.winter);
      fire.update(100,19.75,2,{fireSamples:14});
      for(const [x,z,y] of [[0,-4.46,.07],[-3.6,-3.7,.07],[-3.6,3.45,3.26],[-.65,2.1,3.26],[0,-5.33,3.26]]){
        const p=at(h,x,z,y),before={...p};
        resolveBody(p);
        assert.deepEqual(p,before,h.name);
      }
    }
  }finally{solids.length=size}
});
