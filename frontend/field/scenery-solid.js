// Bake a convex prop into the same longitude/latitude chart as its visible vertices.
import { Vector3 } from "three";
import { ConvexHull } from "three/addons/math/ConvexHull.js";
import { radius } from "./planet.js";

// Quantize shared vertices and coplanar faces without temporary arrays.
function key3(x,y,z) {
  return Math.round(x*1e5)+","+Math.round(y*1e5)+","+Math.round(z*1e5);
}

export function scenerySolid(geometry) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const x = (min.x+max.x)/2, z = (min.z+max.z)/2, longitude = Math.cos(z/radius);
  const points = new Map(), pos = geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const p=new Vector3((pos.getX(i)-x)*longitude,pos.getY(i)-min.y,pos.getZ(i)-z);
    points.set(key3(p.x,p.y,p.z),p);
  }
  const faces=new ConvexHull().setFromPoints([...points.values()]).faces;
  const planes=new Map();
  function plane(nx,ny,nz,c){
    const key=key3(nx,ny,nz)+","+Math.round(c*1e5);
    planes.set(key,{nx,ny,nz,c,horizontal:Math.hypot(nx,nz)});
  }
  for(const f of faces){
    plane(f.normal.x,f.normal.y,f.normal.z,f.constant);
    // A tall walker also touches the projected silhouette between the upper and lower faces.
    let e=f.edge;
    do {
      const other=e.twin.face.normal;
      if(f.normal.y>0 && other.y<0){
        const nx=other.x*f.normal.y-f.normal.x*other.y, nz=other.z*f.normal.y-f.normal.z*other.y;
        const len=Math.hypot(nx,nz), p=e.head().point;
        if(len>1e-8)plane(nx/len,0,nz/len,(nx*p.x+nz*p.z)/len);
      }
      e=e.next;
    } while(e!==f.edge);
  }
  return {x,z,y:min.y,w:(max.x-min.x)*longitude,d:max.z-min.z,h:max.y-min.y,planes:[...planes.values()]};
}
