import * as T from "three";
import {radius} from "./planet.js";

// Cull entire patches behind the curvature of the planet. Keep the original
// vertices, shore edges, normals and wave spacing, and submit one draw per
// surface. Upload only when the set of visible tiles changes.
const slack=.048;
function tileIndex(geometry){
  const {position:p}=geometry.attributes,indices=geometry.index.array;
  const directions=new Float32Array(3*p.count),lengths=new Float32Array(p.count);
  const keys=new Uint16Array(p.count),a=new T.Vector3();
  for(let i=0;i<p.count;i++){
    a.fromBufferAttribute(p,i);
    lengths[i]=a.length();
    a.divideScalar(lengths[i]).toArray(directions,3*i);
    keys[i]=Math.round(a.x*6)+6+13*(Math.round(a.y*6)+6+13*(Math.round(a.z*6)+6));
  }
  const groups=new Map();
  for(let i=0;i<indices.length;i+=3){
    const key=keys[indices[i]];
    let tile=groups.get(key);
    if(!tile){
      tile={axis:new T.Vector3(),height:0,span:0,faces:[]};
      groups.set(key,tile);
    }
    for(let j=i;j<i+3;j++){
      const v=indices[j];
      tile.faces.push(v);
      tile.height=Math.max(tile.height,lengths[v]);
      tile.axis.add(a.fromArray(directions,v*3));
    }
  }
  for(const tile of groups.values()){
    tile.axis.normalize();
    let cos=1;
    for(const v of tile.faces)cos=Math.min(cos,tile.axis.dot(a.fromArray(directions,v*3)));
    tile.span=Math.acos(cos);
    // Bound all vertices, including the ones on neighbouring rings.
    const center=tile.axis.clone().multiplyScalar(tile.height);
    let radiusSq=0;
    for(const v of tile.faces)radiusSq=Math.max(radiusSq,center.distanceToSquared(a.fromBufferAttribute(p,v)));
    tile.bounds=new T.Sphere(center,Math.sqrt(radiusSq)+.01);
    tile.faces=new indices.constructor(tile.faces);
  }
  return [...groups.values()];
}

// Tangents from the eye and highest point in a tile meet at equal angles
// on the occluding sphere. Include a metre either way for moving crests.
// A submerged camera can see the underside, down to the deepest seabed.
export function visibleSurface(geometry,water=false){
  const tiles=tileIndex(geometry);
  if(water)for(const tile of tiles)tile.bounds.radius+=1; // Maximum swell.
  const candidates=[];
  const indices=geometry.index.setUsage(T.DynamicDrawUsage);
  const last=new T.Vector3(),axis=new T.Vector3();
  let lastAngle=-Infinity,previousCore;
  return (eye,submerged=false,view=null)=>{
    const distance=eye.length();
    if(!distance)return;
    axis.copy(eye).divideScalar(distance);
    const core=radius-(submerged?23:1.15);
    const angle=Math.acos(Math.min(1,core/distance));
    const moved=previousCore!==core || last.dot(axis)<=Math.cos(slack)
      || angle>lastAngle+slack || angle<lastAngle-2*slack;
    if(moved){
      last.copy(axis);lastAngle=angle;previousCore=core;
      candidates.length=0;
      for(const tile of tiles){
        const top=tile.height+(water?1:0);
        // The shallow transparent shelf needs land behind it too.
        const reach=Math.max(water?0:.36,Math.acos(Math.min(1,core/top)));
        const limit=angle+reach+tile.span+2*slack;
        if(limit>=Math.PI||axis.dot(tile.axis)>=Math.cos(limit))candidates.push(tile);
      }
    }
    let changed=moved;
    for(const tile of candidates){
      const visible=!view||view.intersectsSphere(tile.bounds);
      if(tile.visible!==visible)changed=true;
      tile.visible=visible;
    }
    if(!changed)return;
    let count=0;
    for(const tile of candidates){
      if(!tile.visible)continue;
      indices.array.set(tile.faces,count);
      count+=tile.faces.length;
    }
    geometry.setDrawRange(0,count);
    indices.clearUpdateRanges();
    if(!count)return;
    indices.addUpdateRange(0,count);
    indices.needsUpdate=true;
  };
}
