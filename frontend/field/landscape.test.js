import assert from "node:assert/strict";
import test from "node:test";
import { grove } from "./landscape.js";
import { meadow } from "./meadow.js";
import { bend } from "./globe.js";
import { solids } from "./places.js";

test("grove batches cover local patches and stay inside the foliage budget",()=>{
  const before=solids.length;
  try{
    const patches=grove(24,{value:0});
    assert.ok(patches.length>10);
    let triangles=0,distant=0;
    for(const mesh of patches){
      bend(mesh);
      const g=mesh.geometry;
      triangles+=g.attributes.position.count/3;
      assert.ok(g.boundingSphere.radius<32);
      assert.equal(g.attributes.color.count,g.attributes.position.count);
      if(Array.isArray(mesh.material))assert.equal(g.groups.length,mesh.material.length);
      const far=mesh.userData.distant;
      assert.equal(far.attributes.position,g.attributes.position);
      assert.equal(far.attributes.normal,g.attributes.normal);
      assert.equal(far.groups.length,g.groups.length);
      assert.ok(far.index.array.every(i=>i<g.attributes.position.count));
      for(const [j,{start,count}] of far.groups.entries()){
        const source=g.groups[j];
        assert.ok(far.index.array.subarray(start,start+count).every(i=>i>=source.start&&i<source.start+source.count));
      }
      distant+=far.index.count/3;
      far.dispose();g.dispose();
    }
    assert.ok(distant<62000 && distant>25000);
    assert.ok(triangles<325000,`${triangles} triangles`);
  }finally{solids.length=before}
});

test("all meadow cells share a single blade geometry and have finite world bounds",()=>{
  const {cells,tufts}=meadow({value:0});
  assert.ok(cells.length>0 && tufts.length>0);
  for(const mesh of tufts){
    assert.equal(mesh.geometry,tufts[0].geometry);
    assert.ok(mesh.boundingSphere.radius<28);
    assert.ok(mesh.boundingSphere.center.length()>50);
  }
  for(const mesh of cells){
    const g=mesh.geometry;
    assert.equal(g.attributes.flex.count,g.attributes.position.count);
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
    g.dispose();
  }
  tufts[0].geometry.dispose();
});

test("porches keep a single draw and a small, complete outline for the flight camera",async()=>{
  const {houses}=await import("./places.js");
  const {veranda,cottageOutline,cottageGlass}=await import("./veranda.js");
  for(const h of houses){
    const posts=[];
    const close=veranda(h,(...args)=>posts.push(args));
    assert.equal(posts.length,2);
    assert.ok(posts.every(([x])=>Math.abs(x)>3.9));
    assert.ok(close.geometry.index.count/3<13000);
    assert.ok(cottageOutline(h).geometry.index.count/3<680);
    assert.equal(cottageGlass().geometry.index.count,48);
  }
});

test("spruces keep the pads clear and change detail without losing trees",async()=>{
  const {houses,moorings,course}=await import("./places.js");
  const {pineSites,winterWoods}=await import("./evergreen.js");
  const {holidayGarden}=await import("./winter.js");
  const before=solids.length;
  try{
    const groves=winterWoods();
    houses.filter(h=>h.winter).forEach((h,i)=>{
      const sites=pineSites(h);
      assert.ok(sites.length>=12);
      for(const p of sites)assert.ok(moorings.every(m=>course(p,m).distance>=6.21));
      const {root,update}=groves[i];
      const [detailed,distant]=root.children;
      update({...h,y:5,zoom:0},29);
      assert.ok(detailed.count>0&&distant.count>0);
      assert.equal(detailed.count+distant.count,sites.length);
      update({...h,y:25,zoom:70},49);
      assert.equal(detailed.count,0);
      assert.equal(distant.count,sites.length);
      const garden=holidayGarden(h,()=>{});
      garden.update(45,.5);
      garden.root.traverse(o=>{
        if(o.geometry)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
      });
    });
  }finally{solids.length=before}
});
