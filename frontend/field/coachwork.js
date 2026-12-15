import {assembly} from "./assembly.js";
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
  function place(g,x,y,z,color,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
    transform.position.set(x,y,z);transform.rotation.set(rx,ry,rz);transform.scale.set(sx,sy,sz);transform.updateMatrix();
    // Keep shared vertices for both paint and shadow passes. Extrusions
    // have split normals, so give them a sequential index for merging.
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
    g.applyMatrix4(transform.matrix);g.deleteAttribute("uv");
    const count=g.attributes.position.count,rgb=new T.Color(color),colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)rgb.toArray(colors,i*3);
    g.setAttribute("color",new T.BufferAttribute(colors,3));
    const finish=color===paint||color===trim?"enamel":["#42453c","#a5a89c","#b3ae94","#81887f","#d6d8c8"].includes(color)?"steel":"matte";
    batches[finish].push(g);
  }
  function p(type,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
    if(type==="box"){
      const bevel=Math.min(.043,w*.19,h*.19,d*.19);
      place(bevel<.006?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,1,bevel),x,y,z,c,rx,ry,rz);
    }else if(type==="rod"){
      place(new T.CylinderGeometry(1,1,1,w<.032?7:w<.087?12:20),x,y,z,c,rx,ry,rz,w,h,d);
    }else place(new T.SphereGeometry(1,Math.max(h,w,d)<.056?7:12,Math.max(h,w,d)<.056?4:7),x,y,z,c,rx,ry,rz,w,h,d);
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

const treadMaterial=new T.MeshPhongMaterial({vertexColors:true,shininess:17,specular:0x373734});

export function roadWheel(paint,trim){
  // A single indexed wheel is shared by all four axles and the spare.
  // The tyre's profile includes the rolled bead and contrasting sidewall.
  const a=assembly();
  const section=[[.225,-.148],[.271,-.172],[.319,-.173],[.368,-.151],[.397,-.116],
    [.401,.116],[.368,.151],[.319,.173],[.271,.172],[.225,.148],[.225,-.148]];
  a.shell(section,36,([r,x],angle)=>[x,r*Math.cos(angle),r*Math.sin(angle),r>.36?0x242824:0x363634]);
  for(let i=0;i<36;i++){
    const phi=i*Math.PI/18;
    for(const sign of [-1,1]){
      const t=phi+sign*.027;
      a.box(sign*.077,.402*Math.cos(t),.402*Math.sin(t),.152,.028,.048,
        i%3===0?0x40403b:0x393933,t,.305*sign);
    }
  }
  for(const sign of [-1,1]){
    const axis=x=>[sign*x,0,0];
    a.rod(axis(.125),axis(.164),.238,trim,.236,24);
    a.loop(sign*.17,0,0,.233,.011,0xb5b29e,0,Math.PI/2,28);
    a.loop(sign*.175,0,0,.319,.0038,0x4a4a42,0,Math.PI/2,28);
    a.rod(axis(.159),axis(.193),.189,paint,.146,22);
    for(let i=0;i<6;i++){
      const u=i*Math.PI/3,v=u+.52;
      a.oval(sign*.184,.166*Math.cos(u),.166*Math.sin(u),.009,.036,.036,0x282a27,7);
      const y=.083*Math.cos(v),z=.083*Math.sin(v);
      a.rod([sign*.188,y,z],[sign*.223,y,z],.016,0xd2b78b,.014,6);
    }
    a.rod(axis(.19),axis(.233),.061,0x7e8178,.057,12);
    a.rod(axis(.23),axis(.24),.048,0xc0bea6,.047,12);
  }
  return a.mesh(treadMaterial);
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
