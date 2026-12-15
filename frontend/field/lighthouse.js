import * as T from "three";
import {assembly} from "./assembly.js";
import { ground } from "./island.js";
import { obstacle, plotPoint } from "./places.js";
import { radius } from "./planet.js";

export const cape = { x:26, z:58 };
export function lighthouse(){
  const root=new T.Group(), tower=new T.Group();
  root.add(tower);
  const groundLevel=ground(cape.x,cape.z);
  root.position.set(cape.x,groundLevel,cape.z);
  let low=0,high=0;
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12, r=1.62/(1+groundLevel/radius);
    const p=plotPoint(cape,r*Math.cos(a),r*Math.sin(a));
    const slope=ground(p.x,p.z)-groundLevel;
    low=Math.min(low,slope);high=Math.max(high,slope);
  }
  // The masonry footing continues below the downhill edge of the headland.
  const base=high+.12;
  tower.position.y=base;
  const materials=new Map();
  function finish(color){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.82}));
    return materials.get(color);
  }
  function section(top,bottom,from,to,color,n=32){
    const mesh=new T.Mesh(new T.CylinderGeometry(top,bottom,to-from,n),finish(color));
    mesh.position.y=(from+to)/2;tower.add(mesh);return mesh;
  }
  const iron="#353e40", limestone="#ddd6bd";
  section(1.48,1.57,low-base-.42,0,"#817d70");
  section(1.46,1.49,0,.18,"#b7ad94");
  section(1.30,1.38,.18,.38,limestone);
  section(1.10,1.30,.38,3.55,limestone);
  section(1.00,1.10,3.55,5.15,"#a84739");
  section(.92,1.00,5.15,6.46,limestone);
  section(1.28,.91,6.46,6.68,"#9b998a");
  section(1.32,1.32,6.68,6.79,iron);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    section(.022,.026,6.79,7.29,iron,6).position.set(Math.cos(a)*1.24,7.04,Math.sin(a)*1.24);
    if(i%2===0)section(.032,.04,6.84,7.89,iron,6).position.set(Math.cos(a)*.79,7.365,Math.sin(a)*.79);
  }
  for(const y of [7.04,7.29]){
    const ring=new T.Mesh(new T.TorusGeometry(1.24,.024,6,40),finish(iron));
    ring.rotation.x=Math.PI/2;ring.position.y=y;tower.add(ring);
  }
  section(.83,.87,6.79,6.91,iron);
  section(.96,.88,7.87,7.97,iron);
  section(.085,.99,7.97,8.52,"#704c40");
  section(.015,.085,8.52,8.85,iron);
  const door=new T.Mesh(new T.BoxGeometry(.57,1.37,.16),finish("#55463a"));
  door.position.set(0,.88,-1.22);tower.add(door);
  for(let i=0;i<3;i++){
    const window=new T.Mesh(new T.BoxGeometry(.25,.42,.08),finish("#485e63"));
    window.rotation.y=i*1.5;
    window.position.set(-Math.sin(i*1.5)*(1.23-i*.09),2+i*1.24,-Math.cos(i*1.5)*(1.23-i*.09));
    tower.add(window);
  }
  // All fixed masonry and metal share a finish. Keep only the rotating
  // lens and beam separate so the lantern rail costs no extra draws.
  const stone=assembly();
  for(const piece of tower.children){
    piece.updateMatrix();
    stone.add(piece.geometry.applyMatrix4(piece.matrix),piece.material.color);
  }
  tower.clear();
  for(const material of materials.values())material.dispose();
  tower.add(stone.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.82})));
  const rotor=new T.Group();rotor.position.y=7.4;tower.add(rotor);
  const glass=new T.MeshBasicMaterial({color:0xffdf98});
  const lens=new T.Mesh(new T.LatheGeometry([
    [.11,-.37],[.23,-.30],[.28,-.19],[.22,-.16],[.31,-.11],[.24,-.075],[.32,0],
    [.24,.075],[.31,.11],[.22,.16],[.28,.19],[.23,.30],[.11,.37]
  ].map(([r,y])=>new T.Vector2(r,y)),24),glass);
  rotor.add(lens);
  const glowCanvas=document.createElement("canvas");
  glowCanvas.width=glowCanvas.height=64;
  const ctx=glowCanvas.getContext("2d"),halo=ctx.createRadialGradient(32,32,0,32,32,32);
  halo.addColorStop(0,"rgba(255,242,195,.98)");
  halo.addColorStop(.22,"rgba(255,213,129,.63)");
  halo.addColorStop(1,"rgba(255,185,96,0)");
  ctx.fillStyle=halo;ctx.fillRect(0,0,64,64);
  const glow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(glowCanvas),
    blending:T.AdditiveBlending,depthWrite:false}));
  glow.scale.set(2.4,1.7,1);rotor.add(glow);
  const beam=new T.Mesh(new T.CylinderGeometry(2.3,.15,32,32,1,true),new T.ShaderMaterial({
    uniforms:{power:{value:0}},transparent:true,depthWrite:false,side:T.FrontSide,
    blending:T.AdditiveBlending,
    vertexShader:`varying float reach;varying float edge;void main(){reach=uv.y;edge=abs(dot(normalize(normalMatrix*normal),normalize(-(modelViewMatrix*vec4(position,1.)).xyz)));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float reach;varying float edge;uniform float power;void main(){float fade=pow(1.-reach,1.8)*smoothstep(0.,.028,reach);gl_FragColor=vec4(1.,.79,.43,.23*fade*power*smoothstep(.02,.78,edge));}`
  }));
  beam.rotation.x=Math.PI/2;beam.position.z=16;rotor.add(beam);
  const light=new T.SpotLight(0xffdea0,0,36,.17,.8,1);
  light.target.position.set(0,-2,24);rotor.add(light,light.target);
  const scale=1+groundLevel/radius;
  obstacle(cape.x,cape.z,groundLevel+low-.42,2.7/scale,2.7/scale,base-low+9.27,undefined,"stone");
  return {root,update(t,day){
    rotor.rotation.y=t*.48;
    const power=1-day;
    beam.visible=power>.01;beam.material.uniforms.power.value=power;
    glow.material.opacity=power*.85;
    light.intensity=power*32;
    glass.color.setRGB(.42+.58*power,.35+.44*power,.20+.29*power);
  },beam};
}
