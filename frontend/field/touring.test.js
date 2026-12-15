import assert from "node:assert/strict";
import test from "node:test";
import {BoxGeometry} from "three";
import {silkShape} from "./balloon-cloth.js";
import {coachwork,roadWheel} from "./coachwork.js";
import {distantJeep} from "./roadside.js";
import {motorpool} from "./motorpool.js";
import {envelopeProfile,course,plotPoint,roomPoint,resolveBalloon} from "./places.js";
import {deflectBalloon,moveBalloon} from "./island.js";
import {onboardPoint} from "./fleet.js";
import {radius,bearingChange} from "./planet.js";
import {startBasketStep} from "./actions.js";

function checkMesh(geometry,limit){
  const {index,attributes}=geometry;
  assert.ok(index.count<=3*limit);
  for(const a of Object.values(attributes))assert.ok(a.array.every(Number.isFinite));
  assert.ok(index.array.every(i=>i<attributes.position.count));
  geometry.computeBoundingBox();
  return geometry.boundingBox;
}

test("coachwork batches preserve indexed and split faces in the same draw",()=>{
  const box=new BoxGeometry(),split=box.toNonIndexed();
  const batch=coachwork("red","blue",part=>{
    part.shape(box,0,0,0,"black");
    part.shape(split,0,0,0,"black");
  });
  const g=batch.children[0].geometry;
  assert.equal(g.attributes.position.count,24+36);
  assert.equal(g.index.count,72);
  const expanded=g.toNonIndexed();
  for(const name of ["position","normal","color"]){
    const values=expanded.attributes[name].array;
    assert.deepEqual(values.slice(0,108),values.slice(108));
  }
});

test("the distant fleet keeps the wheels, bumper and roof in a single inexpensive mesh",()=>{
  const wheel=checkMesh(roadWheel(motorpool[0].paint,motorpool[0].trim).geometry,4500);
  assert.ok(wheel.max.y>.409&&wheel.max.y<.425);
  for(const spec of motorpool){
    const mesh=distantJeep(spec);
    assert.ok(!Array.isArray(mesh.material)&&!mesh.children.length);
    const {min,max}=checkMesh(mesh.geometry,1400);
    assert.ok(max.y>1.9&&max.y<2.43);
    assert.ok(Math.abs(min.y)<.02&&min.z< -1.86&&max.z>1.89);
  }
});

test("the near and distant envelopes share their silhouette, seam normals and contact heights",()=>{
  for(const fine of [true,false]){
    const g=silkShape(fine);
    assert.equal(g,silkShape(fine));
    const {min,max}=checkMesh(g,fine?6500:1100);
    assert.ok(Math.abs(min.y-3.65)<.001&&Math.abs(max.y-12.6)<.001);
    const {position:p,normal:n,uv}=g.attributes;
    let sections=0;
    for(let i=0;i<p.count;i++){
      if(uv.getX(i)===0){
        const [y,r]=envelopeProfile[sections]??[];
        if(Math.abs(p.getY(i)-y-1.05)<1e-5&&Math.abs(p.getX(i)-r)<1e-5)sections++;
      }
      if(uv.getX(i)!==4)continue;
      let j=i-1;
      while(uv.getX(j)>0)j--;
      for(const a of [n,p])for(const f of ["getX","getY","getZ"])
        assert.ok(Math.abs(a[f](i)-a[f](j))<1e-5);
    }
    assert.equal(sections,envelopeProfile.length);
  }
});

test("transport over a pole preserves the basket, both passengers and the boarding side",()=>{
  for(const sign of [-1,1]){
    const b={kind:"balloon",x:13,z:sign*(Math.PI*radius/2-.2),heading:.28,y:29,vx:0,vz:sign*4};
    const s={...plotPoint(b,1.8,0),balloon:b,y:b.y};
    startBasketStep(s,true);
    const from=[onboardPoint(b,0),onboardPoint(b,1)],heading=b.heading;
    const turn=moveBalloon(b,0,.8*sign);
    assert.ok(Math.abs(turn)>3.14);
    assert.equal(b.heading,heading+turn);
    assert.ok(sign*b.vz<0);
    for(const seat of [0,1])assert.ok(course(from[seat],onboardPoint(b,seat)).distance<.54);
    startBasketStep(s,false);
    assert.ok(s.basketStep.east< -1.84&&Math.abs(s.basketStep.north)<1e-7);
  }
});

test("a rotated basket pushes only along its side normal, even near a pole",()=>{
  const b={x:45,z:89,y:2,heading:.7},cs=Math.cos(b.heading),sn=Math.sin(b.heading);
  const p=plotPoint(b,.92*cs+.46*sn,-.92*sn+.46*cs);
  const angle=b.heading+bearingChange(b.x,b.z,p.x,p.z);
  Object.assign(p,{y:2,vx:-Math.cos(angle)+.3*Math.sin(angle),vz:Math.sin(angle)+.3*Math.cos(angle)});
  resolveBalloon(p,b);
  const [x,z]=roomPoint(b,p.x,p.z);
  assert.ok(Math.abs((x*cs-z*sn)*(1+b.y/radius)-1.04)<1e-8);
  assert.ok(Math.abs(x*sn+z*cs-.46)<1e-8);
  assert.ok(Math.abs(Math.hypot(p.vx,p.vz)-.3)<1e-8);
});

test("a balloon collision restores the previous frame and lets separating craft drift apart",()=>{
  const before={x:0,y:26,z:0,heading:0};
  const b={...before,x:.1,vx:3,vy:0,vz:.2},other={...before,x:4.76};
  assert.ok(deflectBalloon(b,before,other));
  assert.equal(b.x,0);
  assert.ok(b.vx<0&&Math.abs(b.vz-.2)<1e-8);
  b.x=-.1;
  assert.equal(deflectBalloon(b,before,other),false);
});
