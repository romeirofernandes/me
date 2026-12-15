import { test } from "node:test";
import assert from "node:assert/strict";
import { course, plotPoint, roomPoint, solids } from "./places.js";
import { ground } from "./island.js";
import { flock, gullPath, gulls } from "./gulls.js";
import { jellyfish, jellyHeight } from "./reef.js";
import { pondKoi, shoalPoint } from "./fish.js";
import { pondLife } from "./ecology.js";
import { reefBed } from "./reef-model.js";
import { habitatTime } from "./waves.js";
import { sailboat } from "./sloop.js";
import { anchorage, row } from "./rowing.js";

test("school members turn into their arcs and keep their bellies clear of the reef",()=>{
  for(const [index,home] of jellyfish.entries()){
    if(index%3!==1)continue;
    for(let i=0;i<90;i++){
      const k=i%9,t=i*.51,p=shoalPoint(home,k,t),next=shoalPoint(home,k,t+.001);
      assert.ok(Math.cos(p.heading-course(p,next).bearing)>.995);
      assert.ok(p.y-ground(p.x,p.z)>.37);
      if(p.size>0)assert.ok(p.y<-.65);
    }
  }
});

test("a pond fish eats a floating crumb once and stays inside the pond",()=>{
  const koi=pondKoi({value:0});
  const s={food:[]};
  pondLife(koi,[],s,0,0);
  const {x,z}=koi[0].position;
  s.food.push({x,z,landed:true});
  for(let i=1;i<=300;i++){
    pondLife(koi,[],s,i/30,1/30);
    for(const fish of koi){
      const p=fish.position;
      assert.ok(p.y<0&&p.y>=ground(p.x,p.z)+.12);
    }
  }
  assert.equal(s.food.length,0);
});

test("gulls bank, face down their route, keep above ground and share timing between clients",()=>{
  const all=gulls();
  for(const path of flock){
    for(let i=0;i<100;i++){
      const t=i*.41,q=gullPath(path,t),next=gullPath(path,t+.001);
      assert.ok(q.y-ground(q.x,q.z)>2.3);
      assert.ok(q.bank<0&&q.bank>-.61);
      assert.ok(Math.cos(q.heading-course(q,next).bearing)>.998);
    }
  }
  all.update({x:0,z:20,zoom:0},43,false);
  assert.ok(all.birds.some(b=>b.visible));
  all.update({x:0,z:20,zoom:0},43,true);
  assert.ok(all.birds.every(b=>!b.visible));
  const a=habitatTime({seaEpoch:14521},12),b=habitatTime({seaEpoch:14501},32);
  assert.deepEqual(gullPath(flock[1],a),gullPath(flock[1],b));
  assert.equal(jellyHeight(jellyfish[1],a),jellyHeight(jellyfish[1],b));
  const end=400*Math.PI;
  assert.ok(course(gullPath(flock[2],0),gullPath(flock[2],end)).distance<1e-6);
  assert.ok(course(shoalPoint(jellyfish[1],2,0),shoalPoint(jellyfish[1],2,end)).distance<1e-6);
});

test("the reef shares four coral geometries, with finite transforms even on the shelf",()=>{
  const patches=reefBed(30,{value:0});
  assert.equal(new Set(patches.map(o=>o.geometry)).size,4);
  for(const p of patches){
    assert.ok(p.instanceMatrix.array.every(Number.isFinite));
    assert.ok(p.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(p.boundingSphere.radius>0&&p.boundingSphere.radius<30);
  }
});

test("the lighthouse sloop floats on deep water and stops a crossing skiff",()=>{
  const size=solids.length;
  try{
    const boat=sailboat();
    assert.ok(ground(anchorage.x,anchorage.z)<-3);
    let max=0,min=0;
    for(let i=0;i<100;i++){
      boat.userData.update({...anchorage,zoom:0},i*.43,i*.43);
      max=Math.max(max,boat.position.y);min=Math.min(min,boat.position.y);
      assert.ok(Math.abs(boat.rotation.x)<.5&&Math.abs(boat.rotation.z)<.5);
    }
    assert.ok(max-min>.55);
    const b={...plotPoint(anchorage,6.5,0),heading:-Math.PI/2,speed:3,spin:0,phase:0};
    for(let i=0;i<120;i++)row(b,1,0,1/60,i/60);
    const [x]=roomPoint(anchorage,b.x,b.z);
    assert.ok(x>2.9&&x<3.5);
  }finally{
    solids.length=size;
  }
});

test("feet and full swimming strokes clear every reef base without oscillation",async()=>{
  const {colonies,resolveReef}=await import("./reef.js");
  const {radius}=await import("./planet.js");
  for(const p of colonies){
    for(const swimPitch of [0,1.44]){
      for(let i=0;i<8;i++){
        const facing=i*Math.PI/4;
        const s={...plotPoint(p,.5*Math.sin(facing),.5*Math.cos(facing)),
          y:p.y+.08,swimPitch,swimLift:.05,vx:0,vz:0,facing};
        resolveReef(s,0);
        const [x,z]=roomPoint(p,s.x,s.z);
        assert.ok(Math.hypot(x,z)*(1+p.y/radius)>=p.width+.369);
        const before={...s};
        resolveReef(s,0);
        assert.ok(course(before,s).distance<.001);
      }
    }
  }
});
