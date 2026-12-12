import * as T from "three";

// Use the same bent, painted vertices in both views. Retain each limb, rock
// and leaf spray, but skip bark ridges, cylinder caps, berries and loose chips
// once they are only a few pixels wide. Return offsets into the triangle soup
// produced by model(), before the material groups are merged.
const patterns=new Map();

function outline(type,base){
  if(type==="berry"||type==="bud")return [];
  if(type==="oakLeaves"){
    const uv=base.attributes.uv,corners=[];
    for(let i=0;i<uv.count;i++){
      const x=uv.getX(i),y=uv.getY(i);
      if((x===0||x===1)&&(y===0||y===1))corners[x+2*y]=i;
    }
    return [corners[2],corners[0],corners[3],corners[0],corners[1],corners[3]];
  }
  if(base.type==="CylinderGeometry"){
    const {radialSegments:n,heightSegments:h}=base.parameters;
    const steps=type==="oakWood"?6:type==="oakLimb"?5:3;
    const faces=[],offset=[];
    for(let i=0;i<base.index.count;i++)offset[base.index.getX(i)]??=i;
    for(let j=0;j<steps;j++){
      const a=Math.round(n*j/steps),b=Math.round(n*(j+1)/steps);
      const c=a+h*(n+1),d=b+h*(n+1);
      faces.push(offset[a],offset[c],offset[b],offset[c],offset[d],offset[b]);
    }
    return faces;
  }
  if(type==="oval"){
    const p=base.attributes.position;
    const ends=[];
    for(let i=0;i<base.index.count;i++){
      const v=base.index.getX(i);
      if(p.getY(v)>.999)ends[0]=i;
      else if(p.getY(v)<-.999)ends[1]=i;
      else if(Math.abs(p.getY(v))<.001){
        const angle=Math.atan2(p.getZ(v),-p.getX(v));
        ends[2+(Math.round(angle*4/Math.PI)+8)%8]=i;
      }
    }
    const faces=[];
    for(let j=0;j<8;j++){
      const a=ends[j+2],b=ends[(j+1)%8+2];
      faces.push(ends[0],a,b,b,a,ends[1]);
    }
    return faces;
  }
  // Shelves of weathered stone and the rail fence keep their full outline.
  return Array.from({length:base.index?.count??base.attributes.position.count},(_,i)=>i);
}

export function foliageFaces(type,base){
  if(!patterns.has(type))patterns.set(type,outline(type,base));
  return patterns.get(type);
}

export function distantFoliage(geometry,layers){
  const g=new T.BufferGeometry(),indices=[];
  for(const [name,attr] of Object.entries(geometry.attributes))g.setAttribute(name,attr);
  let offset=0;
  for(const pieces of layers){
    if(!pieces.length)continue;
    const start=indices.length;
    for(const piece of pieces){
      for(const i of piece.userData.faces)indices.push(offset+i);
      offset+=piece.attributes.position.count;
    }
    if(geometry.groups.length)g.addGroup(start,indices.length-start,g.groups.length);
  }
  g.setIndex(indices);
  return g;
}
