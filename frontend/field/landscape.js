import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {ground} from "./island.js";

let seed=39182;
export function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const shapes={
 box:new T.BoxGeometry(1,1,1), rock:new T.IcosahedronGeometry(1,0),
 oval:new T.SphereGeometry(1,12,8), cone:new T.ConeGeometry(1,1,8),
 rod:new T.CylinderGeometry(1,1,1,8), tetra:new T.TetrahedronGeometry(1)
};
const paint=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
const transform=new T.Object3D();
// Bake each rigid model into a single vertex-colored draw.
export function model(build){
 const parts=[];
 function part(type,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
  const base=shapes[type],g=base.index?base.toNonIndexed():base.clone();
  transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.rotation.set(rx,ry,rz);transform.updateMatrix();g.applyMatrix4(transform.matrix);
  g.deleteAttribute("uv");const rgb=new T.Color(color),a=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3)rgb.toArray(a,i);
  g.setAttribute("color",new T.BufferAttribute(a,3));parts.push(g);
 }
 build(part);
 const mesh=new T.Mesh(mergeGeometries(parts),paint);parts.forEach(p=>p.dispose());return mesh;
}
function path(x,z){return Math.abs(x-(2+3.5*Math.sin(z*.105)))}
export function terrain(){
 const geo=new T.PlaneGeometry(185,185,180,180);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position,colors=[],color=new T.Color();
 for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),z=pos.getZ(i),h=ground(x,z);pos.setY(i,h);
 const stripe=Math.sin(z*.43+x*.12)*.5+Math.sin(x*.24-z*.1)*.5;
 color.set(h<-.6?"#569087":h<1.15?"#e6cf96":path(x,z)<1.25&&Math.abs(z)<43?"#c9ae79":stripe>.3?"#9cb779":stripe<-.25?"#80a46a":"#8ead70");
 color.multiplyScalar(.96+random()*.08);colors.push(color.r,color.g,color.b)
 }
 geo.computeVertexNormals();geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));return new T.Mesh(geo,paint)
}
export function meadow(){
 const positions=[],colors=[];const c=new T.Color()
 function tri(a,b,d,ink){positions.push(...a,...b,...d);c.set(ink);for(let i=0;i<3;i++)colors.push(c.r,c.g,c.b)}
 for(let i=0;i<54000;i++){
 const x=random()*132-66,z=random()*144-72,y=ground(x,z);
 if(y<1.2||path(x,z)<1.45&&Math.abs(z)<43)continue;
 const height=.15+random()*.39;
 tri([x-.035,y-.04,z],[x+.05,y-.04,z+.02],[x+.09,y+height,z+.08],i%4?"#819951":"#c2c580");
 const drift=Math.sin(x*.38+Math.sin(z*.18)*1.6)+Math.cos(z*.4);
 if(drift<.75||i%3)continue;
 const ink=drift>1.52?"#c4a6dd":drift>1.1?"#fff0bc":"#f7bb72",r=.065+random()*.055;
 for(let k=0;k<5;k++){const a=k*1.2566,b=a+.95;
 tri([x,y+height-.035,z],[x+Math.cos(a)*r,y+height+r*.65,z+Math.sin(a)*r],[x+Math.cos(b)*r,y+height+r*.75,z+Math.sin(b)*r],ink)}
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
 return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
}
export function grove(){
 return model(part=>{
 for(let i=0;i<68;i++){
 const angle=random()*Math.PI*2,r=33+random()*25,x=Math.cos(angle)*r,z=Math.sin(angle)*r,y=ground(x,z);
 if(y<2||Math.abs(x)<13)continue;
 const h=2+random()*3;
 part("rod",x,y+h*.37,z,.18,h*.8,.19,"#785e48");
 for(let j=0;j<3;j++)part("cone",x,y+h*(.62+j*.24),z,h*(.34-j*.064),h*(.8-j*.11),h*(.33-j*.06),["#3f7568","#558477","#769783"][j],0,i)
 }
 // Headlands beyond open water give the horizon its scale.
 for(let i=0;i<30;i++){const angle=i*.25,r=190+random()*65,w=18+random()*39;part("rock",Math.sin(angle)*r,-5,Math.cos(angle)*r,w,10+random()*17,w*.65,"#768c9b",0,i)}
 })
}
