import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

// Formed metal, rubber and upholstery use separate finishes, batched by surface.
const finishes={
  enamel:new T.MeshPhysicalMaterial({vertexColors:true,roughness:.36,metalness:.28,clearcoat:.35,clearcoatRoughness:.3}),
  steel:new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.45}),
  matte:new T.MeshStandardMaterial({vertexColors:true,roughness:.88}),
};
let sky;
function workshopSky(){
  if(sky)return sky;
  const c=document.createElement("canvas");c.width=256;c.height=128;
  const g=c.getContext("2d"),fade=g.createLinearGradient(0,0,0,128);
  [[0,"#8394a1"],[.43,"#cbd4d7"],[.49,"#fff3dc"],[.52,"#616855"],[.6,"#45483f"],[1,"#777369"]].forEach(([at,color])=>fade.addColorStop(at,color));
  g.fillStyle=fade;g.fillRect(0,0,256,128);
  sky=new T.CanvasTexture(c);sky.mapping=T.EquirectangularReflectionMapping;sky.colorSpace=T.SRGBColorSpace;
  return sky;
}
export function coachwork(paint,trim,build){
  const batches={enamel:[],steel:[],matte:[]},transform=new T.Object3D();
  function place(geometry,x,y,z,color,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
    transform.position.set(x,y,z);transform.rotation.set(rx,ry,rz);transform.scale.set(sx,sy,sz);transform.updateMatrix();
    const g=geometry.index?geometry.toNonIndexed():geometry;
    g.applyMatrix4(transform.matrix);g.deleteAttribute("uv");
    const count=g.attributes.position.count,rgb=new T.Color(color),colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)rgb.toArray(colors,i*3);
    g.setAttribute("color",new T.BufferAttribute(colors,3));
    const finish=color===paint||color===trim?"enamel":["#42453c","#a5a89c","#b3ae94","#81887f","#d6d8c8"].includes(color)?"steel":"matte";
    batches[finish].push(g);
    if(g!==geometry)geometry.dispose();
  }
  function p(type,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
    if(type==="box"){
      const bevel=Math.min(.043,w*.19,h*.19,d*.19);
      place(new RoundedBoxGeometry(w,h,d,1,bevel),x,y,z,c,rx,ry,rz);
    }else if(type==="rod"){
      place(new T.CylinderGeometry(1,1,1,24),x,y,z,c,rx,ry,rz,w,h,d);
    }else place(new T.SphereGeometry(1,16,10),x,y,z,c,rx,ry,rz,w,h,d);
  }
  p.shape=place;
  build(p);
  const root=new T.Group();
  for(const [finish,parts] of Object.entries(batches)){
    if(!parts.length)continue;
    const mat=finishes[finish];
    if(finish!=="matte"){mat.envMap=workshopSky();mat.envMapIntensity=.48}
    const geometry=mergeGeometries(parts);parts.forEach(g=>g.dispose());
    root.add(new T.Mesh(geometry,mat));
  }
  return root;
}

export function roadWheel(paint,trim){
  return coachwork(paint,trim,p=>{
    // A closed revolved shoulder and sidewall curve, independent of the tread blocks.
    const section=[[.226,-.153],[.291,-.17],[.351,-.163],[.389,-.134],[.407,-.091],[.409,.091],
      [.389,.134],[.351,.163],[.291,.17],[.226,.153],[.226,-.153]];
    p.shape(new T.LatheGeometry(section.map(([r,x])=>new T.Vector2(r,x)),56),0,0,0,"#333532",0,0,Math.PI/2);
    for(let i=0;i<36;i++){
      const a=i*2*Math.PI/36;
      for(const side of [-1,1]){
        const t=a+side*.024;
        p("box",side*.079,.40*Math.cos(t),.40*Math.sin(t),.156,.028,.051,"#41413a",t,side*.25);
      }
    }
    for(const sign of [-1,1]){
      const x=sign*.145;
      p("rod",x,0,0,.239,.046,.239,trim,0,0,Math.PI/2);
      for(const [r,t,at,c] of [[.236,.011,.175,"#a5a89c"],[.193,.012,.165,paint],[.319,.003,.171,"#454640"]])
        p.shape(new T.TorusGeometry(r,t,7,44),sign*at,0,0,c,0,Math.PI/2);
      p("oval",sign*.162,0,0,.055,.17,.17,paint);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,b=a+.22;
        p("oval",sign*.183,.167*Math.cos(a),.167*Math.sin(a),.008,.043,.028,"#303530",a);
        p("rod",sign*.213,.090*Math.cos(b),.090*Math.sin(b),.019,.027,.019,"#b3ae94",0,0,Math.PI/2);
      }
      p("rod",sign*.210,0,0,.068,.064,.068,"#81887f",0,0,Math.PI/2);
    }
  });
}

// Sheet folded over the tyre. The inner lip stays visible in the wheel well.
export function wheelArch(p,x,z,paint){
  const shape=new T.Shape();
  shape.absarc(0,0,.579,.22,Math.PI-.22,false);
  shape.absarc(0,0,.522,Math.PI-.22,.22,true);shape.closePath();
  p.shape(new T.ExtrudeGeometry(shape,{depth:.34,bevelEnabled:true,bevelThickness:.013,bevelSize:.012,bevelSegments:2,curveSegments:16}),
    x-.17,.43,z,paint,0,Math.PI/2);
}

let headlightMap,shadowMap;
export function headlamp(){
  if(!headlightMap){
    const c=document.createElement("canvas");c.width=c.height=128;
    const g=c.getContext("2d"),shine=g.createLinearGradient(0,0,30,128);
    [[0,"#6c756f"],[.18,"#eef0da"],[.34,"#a1aaa5"],[.49,"#78827f"],[.56,"#faf5d9"],[.69,"#b8c2bd"],[1,"#636b68"]].forEach(([t,col])=>shine.addColorStop(t,col));
    g.fillStyle=shine;g.fillRect(0,0,128,128);
    for(let x=4;x<128;x+=9){
      g.strokeStyle="#ffffff4b";g.lineWidth=2;g.beginPath();g.moveTo(x,4);g.quadraticCurveTo(x+(x-64)*.13,69,x,124);g.stroke();
    }
    for(const r of [53,59]){g.strokeStyle="#f8f2d8af";g.beginPath();g.arc(64,64,r,0,2*Math.PI);g.stroke()}
    headlightMap=new T.CanvasTexture(c);headlightMap.colorSpace=T.SRGBColorSpace;
  }
  return new T.Mesh(new T.CircleGeometry(.113,44),new T.MeshPhysicalMaterial({map:headlightMap,
    roughness:.16,metalness:.15,clearcoat:1,envMap:workshopSky(),envMapIntensity:.36}));
}
export function underbodyShade(){
  if(!shadowMap){
    const c=document.createElement("canvas");c.width=128;c.height=224;const g=c.getContext("2d");
    function shade(x,y,w,h,opacity){
      g.save();g.translate(x,y);g.scale(w,h);const f=g.createRadialGradient(0,0,.05,0,0,1);
      f.addColorStop(0,"rgba(26,25,18,"+opacity+")");f.addColorStop(1,"rgba(26,25,18,0)");
      g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
    }
    shade(64,112,59,109,.34);
    for(const x of [23,105])for(const y of [56,167])shade(x,y,18,25,.54);
    shadowMap=new T.CanvasTexture(c);
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(2.7,4.62),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  mesh.rotation.x=-Math.PI/2;mesh.position.y=.027;mesh.userData.noShadow=true;return mesh;
}
