import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

let prototype;
export function bedding(){
  if(prototype)return prototype.clone();
  const group=new T.Group();
  const linen=new T.MeshStandardMaterial({color:0xe8e0cc,roughness:1});
  function cushion(w,h,d,r,material,x,y,z){
    const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,4,r),material);
    mesh.position.set(x,y,z);group.add(mesh);return mesh;
  }
  cushion(2.04,.34,2.86,.09,linen,.8,3.85,2.2);
  for(const [x,angle] of [[.32,-.045],[1.28,.055]]){
    // Inflate the envelope between its stitched edges and pinch the four tips.
    const shape=new T.SphereGeometry(1,44,22);
    const pos=shape.attributes.position;
    for(let i=0;i<pos.count;i++){
      const px=pos.getX(i),py=pos.getY(i),pz=pos.getZ(i);
      const u=Math.sign(px)*Math.abs(px)**.59,v=Math.sign(pz)*Math.abs(pz)**.63;
      const edge=Math.abs(u*v);
      const fold=.013*Math.sin(20*u+8*v)*Math.abs(v)**5;
      pos.setXYZ(i,.465*u,py*(.135-.056*edge)+fold,.305*v);
    }
    shape.computeVertexNormals();
    const pillow=new T.Mesh(shape,linen);
    pillow.position.set(x,4.113,3.22);group.add(pillow);
    pillow.rotation.set(-.09,angle,0);
  }
  // The outer columns roll over the mattress edge and hang down both sides.
  const vertices=[],indices=[],uv=[];
  const across=72,along=64;
  for(let j=0;j<=along;j++){
    const v=j/along,foot=Math.max(0,(.10-v)/.10);
    for(let i=0;i<=across;i++){
      const u=i/across*2-1, edge=Math.max(0,(Math.abs(u)-.84)/.16);
      const side=Math.sign(u);
      const x=side*(Math.min(.84,Math.abs(u))*1.17+.075*Math.sin(edge*Math.PI/2));
      const crease=.012*Math.sin(10*u+6*v)*Math.cos(7*v-2*u)+.009*Math.cos(15*u-5*v);
      const seam=Math.exp(-Math.pow(Math.sin(v*6*Math.PI)/.17,2));
      const y=4.066-.24*edge*edge-.19*foot*foot+.032*(1-u*u)+crease-.009*seam;
      const z=.77+Math.max(0,v-.10)*2.24-.055*Math.sin(foot*Math.PI/2)+.012*Math.sin(u*6)*v;
      vertices.push(.8+x,y, z);uv.push((u+1)/2,v);
      if(i<across&&j<along){
        const a=j*(across+1)+i,b=a+across+1;
        indices.push(a,b,a+1,a+1,b,b+1);
      }
    }
  }
  const quilt=new T.BufferGeometry();
  quilt.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  quilt.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  quilt.setIndex(indices);quilt.computeVertexNormals();
  const c=document.createElement("canvas");c.width=c.height=512;
  const g=c.getContext("2d");
  g.fillStyle="#77958c";g.fillRect(0,0,512,512);
  for(const y of [74,84,101,110]){
    g.fillStyle=y===84?"#b6ab86":"#d6cdb0";g.fillRect(0,y,512,y===84?12:3);
  }
  for(let i=0;i<512;i+=3){
    g.fillStyle="rgba(242,231,201,.075)";g.fillRect(i,0,1,512);
    g.fillStyle="rgba(41,66,60,.08)";g.fillRect(0,i,512,1);
  }
  g.strokeStyle="rgba(236,230,204,.56)";g.lineWidth=1;g.setLineDash([3,4]);
  for(let k=0;k<=6;k++){
    g.beginPath();g.moveTo(0,k*512/6);g.lineTo(512,k*512/6);g.stroke();
  }
  const weave=new T.CanvasTexture(c);weave.colorSpace=T.SRGBColorSpace;weave.anisotropy=4;
  group.add(new T.Mesh(quilt,new T.MeshStandardMaterial({map:weave,roughness:1,side:T.DoubleSide})));
  prototype=group;
  return group.clone();
}
