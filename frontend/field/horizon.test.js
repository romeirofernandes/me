import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {visibleSurface} from "./horizon.js";
import {oceanGrid} from "./surface-grid.js";
import {radius} from "./planet.js";

test("ocean triangles face out and every edge closes, including the poles and seam",()=>{
  const g=oceanGrid(),p=g.attributes.position,idx=g.index.array;
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),normal=a.clone(),edges=new Set();
  assert.ok(idx.length/3<96000);
  function pair(i,j){
    const key=i*p.count+j;
    if(edges.delete(j*p.count+i))return;
    assert.ok(!edges.has(key));
    edges.add(key);
  }
  for(let i=0;i<idx.length;i+=3){
    const x=idx[i],y=idx[i+1],z=idx[i+2];
    pair(x,y);pair(y,z);pair(z,x);
    a.fromBufferAttribute(p,x);b.fromBufferAttribute(p,y);c.fromBufferAttribute(p,z);
    assert.ok(Math.abs(a.length()-radius)<1e-5);
    assert.ok(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))<1.66);
    assert.ok(normal.crossVectors(b.sub(a),c.sub(a)).dot(a)>0);
  }
  assert.equal(edges.size,0);
});

test("horizon updates keep the entire visible swell and preserve the index buffer when stationary",()=>{
  const g=oceanGrid(),idx=g.index.array,all=idx.slice();
  const update=visibleSurface(g,true);
  const a=new T.Vector3(),dir=new T.Vector3(),p=g.attributes.position;
  const angles=[0,1.55,Math.PI-.003,-Math.PI+.003,-1.61];
  for(const angle of angles)for(const altitude of [1.2,13,41,136,-8]){
    const r=radius+altitude,under=altitude<0;
    dir.set(Math.sin(angle),Math.cos(angle),Math.sin(angle*2)).normalize();
    const eye=dir.clone().multiplyScalar(r);
    update(eye,under);
    const {count}=g.drawRange;
    assert.ok(count>0&&count<idx.length);
    if(altitude<14&&!under)assert.ok(count<idx.length*.38);
    const version=g.index.version;
    update(eye,under);
    assert.equal(g.index.version,version);
    const visible=new Set();
    for(let i=0;i<count;i+=3)visible.add(idx[i]*p.count+idx[i+1]);
    const core=radius-(under?22:1);
    const dot=Math.cos(Math.acos(core/r)+Math.acos(core/(radius+1)));
    for(let i=0;i<all.length;i+=3){
      if(a.fromBufferAttribute(p,all[i]).dot(dir)<dot*radius)continue;
      assert.ok(visible.has(all[i]*p.count+all[i+1]));
    }
  }
});

test("camera turns retain every potentially visible crest and mirrors restore the full horizon",()=>{
  const g=oceanGrid(),update=visibleSurface(g,true);
  const camera=new T.PerspectiveCamera(60,1.6,.055,450);
  const clip=new T.Matrix4(),view=new T.Frustum(),point=new T.Vector3();
  const p=g.attributes.position,idx=g.index.array;
  for(const height of [3,-8,48]){
    const under=height<0;
    const eye=camera.position.set(0,radius+height,0);
    update(eye,under);
    const full=idx.slice(0,g.drawRange.count);
    for(const yaw of [0,Math.PI,Math.PI/2]){
      camera.rotation.set(-.2,yaw,0,"YXZ");
      camera.updateMatrixWorld();
      view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      update(eye,under,view);
      const count=g.drawRange.count,version=g.index.version;
      assert.ok(count<full.length);
      update(eye,under,view);
      assert.equal(g.index.version,version);
      // Every omitted triangle must lie completely outside one clip
      // plane even if all three vertices move a metre towards it.
      let kept=0;
      for(let i=0;i<full.length;i+=3){
        if(kept<count && full[i]===idx[kept] && full[i+1]===idx[kept+1] && full[i+2]===idx[kept+2]){
          kept+=3;
          continue;
        }
        assert.ok(view.planes.some(plane=>{
          for(let j=i;j<i+3;j++){
            if(plane.distanceToPoint(point.fromBufferAttribute(p,full[j]))>=-1)return false;
          }
          return true;
        }));
      }
      assert.equal(kept,count);
    }
    update(eye,under);
    assert.deepEqual(idx.subarray(0,g.drawRange.count),full);
  }
});
