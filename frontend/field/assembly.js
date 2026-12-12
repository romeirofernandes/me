// Bake rigid detail (a whole airframe, a bicycle wheel, etc.) into a single
// indexed mesh. Keep each piece's smooth normals and share a vertex palette.
import * as T from "three";

const up = new T.Vector3(0, 1, 0);
const swatch = new T.Color();

export function assembly() {
  const points = [], normals = [], colors = [], triangles = [];
  function add(g, paint) {
    const start = points.length / 3;
    const { position, normal } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      points.push(position.getX(i),position.getY(i),position.getZ(i));
      normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      swatch.set(typeof paint === "function" ? paint(i) : paint);
      colors.push(swatch.r,swatch.g,swatch.b);
    }
    if (g.index) {
      for (const i of g.index.array) triangles.push(start+i);
    } else {
      for (let i=0;i<position.count;i++) triangles.push(start+i);
    }
    g.dispose();
  }
  function oval(x,y,z,rx,ry,rz,c,steps=10) {
    add(new T.SphereGeometry(1,steps,Math.max(4,Math.floor(steps*.6)))
      .scale(rx,ry,rz).translate(x,y,z),c);
  }
  function box(x,y,z,w,h,d,c,rx=0,ry=0,rz=0) {
    add(new T.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),c);
  }
  function rod(a,b,r,c,r2=r,n=8) {
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const length=axis.length();
    if(length<1e-6)return;
    add(new T.CylinderGeometry(r2,r,length,n)
      .applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
      .translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),c);
  }
  function loop(x,y,z,r,tube,c,rx=0,ry=0,segments=20) {
    add(new T.TorusGeometry(r,tube,6,segments).rotateX(rx).rotateY(ry).translate(x,y,z),c);
  }
  // Sweep a closed cross section through the stations. Duplicate the end
  // ring only where a change of paint needs a sharp boundary.
  function shell(stations, sides, point, reverse=false) {
    const vertices=[], indices=[], paints=[];
    for (const [i,row] of stations.entries()) {
      for (let j=0;j<sides;j++) {
        const [x,y,z,paint]=point(row,j*2*Math.PI/sides);
        vertices.push(x,y,z);
        paints.push(paint);
        if(!i)continue;
        const a=(i-1)*sides+j,b=(i-1)*sides+(j+1)%sides;
        if(reverse)indices.push(a,a+sides,b,b,a+sides,b+sides);
        else indices.push(a,b,a+sides,b,b+sides,a+sides);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    add(g,i=>paints[i]);
  }
  function mesh(material=new T.MeshLambertMaterial({vertexColors:true})) {
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));
    g.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
    g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    g.setIndex(triangles);
    const body=new T.Mesh(g,material);
    body.castShadow=body.receiveShadow=true;
    return body;
  }
  return {add,box,rod,oval,loop,shell,mesh};
}
