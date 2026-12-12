import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

// Clothing is rigid within each joint. Bake the bind pose once for each
// explorer and submit one indexed body, including the boots, hat and pack.
// Facial expressions and held props stay separate so they can still move.
export function tailor(scene){
  scene.updateMatrixWorld(true);
  const bones=[],parts=[],arms=[],pieces=[];
  scene.traverseVisible(node=>{
    if(!node.isMesh)return;
    let joint=node.parent;
    while(joint && !joint.isBone)joint=joint.parent;
    if(!joint)return;
    if(!bones.includes(joint))bones.push(joint);
    const index=bones.indexOf(joint);
    const g=node.geometry;
    g.applyMatrix4(node.matrixWorld);
    g.deleteAttribute("uv");
    const n=g.attributes.position.count;
    if(!g.index)g.setIndex(Array.from({length:n},(_,i)=>i));
    const joints=new Uint16Array(4*n),weights=new Uint8Array(4*n);
    const rgb=g.hasAttribute("color")?null:new Float32Array(3*n);
    for(let i=0;i<n;i++){
      joints[4*i]=index;
      weights[4*i]=255;
      if(rgb)node.material.color.toArray(rgb,3*i);
    }
    if(rgb)g.setAttribute("color",new T.BufferAttribute(rgb,3));
    g.setAttribute("skinIndex",new T.BufferAttribute(joints,4));
    g.setAttribute("skinWeight",new T.BufferAttribute(weights,4,true));
    if(/^(?:hand|wrist|lowerarm)[lr]$/.test(joint.name))arms.push(g);
    else parts.push(g);
    pieces.push(node);
  });
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.91});
  const body=new T.SkinnedMesh(mergeGeometries([...arms,...parts]),cloth);
  body.userData.armCount=arms.reduce((n,g)=>n+g.index.count,0);
  for(const mesh of pieces){
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  scene.add(body);
  body.bind(new T.Skeleton(bones));
  // Include outstretched arms at any point in the swim and pedal cycles.
  body.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.68);
  body.name="outfit";
  return body;
}

// Reuse the same vertex and bone buffers for the first-person view. Use a
// separate draw range so changing perspective never crops another player's body.
export function armView(body){
  const shared=body.geometry,arms=new T.BufferGeometry();
  for(const [key,value] of Object.entries(shared.attributes))arms.setAttribute(key,value);
  arms.setIndex(shared.index);
  arms.setDrawRange(0,body.userData.armCount);
  return arms;
}
