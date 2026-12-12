import { wingtip } from "./jet.js";
import * as T from "three";

// Keep a short history in the planet frame, so the vapour stays behind when
// the aircraft banks or crosses the seam of the longitude chart.
export function condensation(world, jet) {
  const count=32, points=new Float32Array(count*2*3), colors=[], indices=[];
  const geometry=new T.BufferGeometry(), position=new T.BufferAttribute(points,3);
  position.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<count;i++){
    colors.push(.91,.96,1,(1-i/count)**1.8);
    if(i)indices.push(i-1,i);
  }
  geometry.setAttribute("position",position);
  geometry.setAttribute("color",new T.Float32BufferAttribute([...colors,...colors],4));
  geometry.setIndex([...indices,...indices.map(i=>i+count)]);
  const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false
  }));
  lines.frustumCulled=false;
  world.add(lines);
  const matrix=new T.Matrix4(), tip=new T.Vector3();
  let last=-1;
  return (s,t)=>{
    lines.visible=!!s.flight && !s.first && s.flight.speed>5 && s.zoom<18;
    if(!lines.visible){last=-1;return}
    jet.updateMatrix();
    jet.parent.updateMatrix();
    matrix.multiplyMatrices(jet.parent.matrix,jet.matrix);
    const sample=t-last>=1/40, reset=last<0 || t-last>.2;
    for(const side of [-1,1]){
      tip.set(side*wingtip.x,wingtip.y,wingtip.z).applyMatrix4(matrix);
      const start=side<0?0:count;
      if(reset)for(let i=0;i<count;i++)tip.toArray(points,(start+i)*3);
      else if(sample)points.copyWithin((start+1)*3,start*3,(start+count-1)*3);
      tip.toArray(points,start*3);
    }
    if(sample)last=t;
    lines.material.opacity=Math.min(.90,.22+(s.flight.roll?.6:0)+Math.abs(s.flight.bank)*.6);
    position.needsUpdate=true;
  };
}
