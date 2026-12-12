import * as T from "three";
import {assembly} from "./assembly.js";
import {ground} from "./island.js";
import {jetHeading} from "./jet-transfer.js";
import {radius} from "./planet.js";
import {landingPosts,moorings,obstacle,padRadius as edge,padRise} from "./places.js";

const size=512,full=Math.PI*2;
let sharedPaint;

// One mipmapped surface serves all five pads. Paint lives in the gravel,
// so the thin lines never float above the tyres or shimmer at altitude.
function apronPaint(){
  if(sharedPaint || typeof document==="undefined")return sharedPaint??null;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=size;
  const g=canvas.getContext("2d");
  let seed=49825;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  g.translate(size/2,size/2);
  g.scale(size/(2*edge),size/(2*edge));
  const aggregate=g.createRadialGradient(0,0,.4,0,0,edge);
  aggregate.addColorStop(0,"#b9b4a6");
  aggregate.addColorStop(.85,"#c9c3b3");
  aggregate.addColorStop(1,"#958d7f");
  g.fillStyle=aggregate;
  g.fillRect(-edge,-edge,edge*2,edge*2);
  const ring=(r,width,color)=>{
    g.strokeStyle=color;g.lineWidth=width;
    g.beginPath();g.arc(0,0,r,0,full);g.stroke();
  };
  // A segmented kerb visually seats the lanterns on the circle.
  ring(3.35,.406,"#736c5f");
  ring(3.35,.365,"#aea692");
  ring(3.13,.064,"#817e73");ring(3.09,.025,"#e1dac8");
  ring(2.34,.133,"#fff5d7");
  ring(2.49,.023,"#f4eacc");
  g.fillStyle="#fff7dd";
  for(const sign of [-1,1])g.fillRect(sign*.62-.103,-1.02,.206,2.04);
  g.fillRect(-.55,-.106,1.1,.212);
  for(let i=0;i<32;i++){
    g.fillStyle="#5c5548";
    g.fillRect(-.013,-3.53,.026,.358);
    g.fillStyle="#dad3be";
    g.fillRect(.013,-3.53,.019,.358);
    if(i%8===0){
      g.fillStyle="#975032";
      g.fillRect(-.116,-3.043,.232,.444);
      g.fillStyle="#ffa33e";
      g.fillRect(-.092,-3.024,.184,.401);
    }else{
      g.fillStyle="#fff3d0";
      g.fillRect(-.021,-2.8,.042,i%4?.097:.214);
    }
    if(i%4===2){
      g.fillStyle="#4d4c435c";
      g.fillRect(-.012,-3.25,.024,1.48);
      g.fillStyle="#f7ede273";
      g.fillRect(.012,-3.25,.017,1.48);
    }
    g.rotate(full/32);
  }
  // Scuffs underneath the main wheels and the single nose tyre.
  for(const [x,z] of [[-.61,.58],[.61,.58],[0,-1.43]]){
    for(let i=0;i<28;i++){
      g.fillStyle="rgba(60,56,48,.065)";
      g.fillRect(x+(random()-.5)*.21,z+(random()-.5)*.52,.014+random()*.07,.09+random()*.49);
    }
  }
  for(let i=0;i<3500;i++){
    const x=(random()*2-1)*edge,y=(random()*2-1)*edge;
    g.fillStyle=i%4?"#534d414d":"#fff6d98a";
    g.fillRect(x,y,.009+.029*random(),.011+.034*random());
  }
  const image=g.getImageData(0,0,size,size),pixels=image.data;
  for(let i=0;i<pixels.length;i+=4){
    const grit=35*(random()+random()-1);
    for(let k=0;k<3;k++)pixels[i+k]+=grit;
  }
  g.putImageData(image,0,0);
  // A neutral corner for the post and rim vertices in the same batch.
  g.fillStyle="white";g.fillRect(-edge,-edge,.65,.65);
  const paint=new T.CanvasTexture(canvas);
  paint.colorSpace=T.SRGBColorSpace;
  paint.anisotropy=4;
  sharedPaint=paint;
  return paint;
}

function postLamp(a,x,z){
  const band=(bottom,top,r,c,r2=r)=>a.rod([x,bottom,z],[x,top,z],r,c,r2,10);
  band(-.19,.105,.134,0x514d43,.114);
  band(.102,.522,.094,0x815139,.078);
  band(.117,.16,.101,0x313f40);
  band(.296,.386,.092,0xf1dcaf);
  band(.38,.429,.088,0xd67232);
  band(.47,.516,.118,0x273e42,.131);
  band(.511,.54,.132,0xbe8742);
  band(.535,.688,.108,0xffdf9e,.104);
  for(const sign of [-1,1]){
    for(const axis of [0,1]){
      const u=x+sign*.108*axis,v=z+sign*.108*(1-axis);
      a.rod([u,.535,v],[u,.694,v],.009,0x604937,.009,5);
    }
  }
  band(.682,.715,.143,0x36494a,.119);
  band(.715,.769,.119,0x273939,.037);
  band(.761,.791,.034,0xac7f44);
}

// Projection is aligned with the parked jet, independent of chart north.
// The bollards stay at the exact chart positions used for collision.
export function mooringPad(house){
  const pad=moorings.find(m=>m.house===house);
  const y=ground(pad.x,pad.z,false),scale=1+(y+padRise)/radius;
  const a=assembly(),root=new T.Group();
  a.rod([0,-.131,0],[0,padRise,0],edge+.057,house.winter?0xcddce7:0xfff7e8,edge,80);
  for(const post of landingPosts)if(post.mooring===pad){
    postLamp(a,post.east,post.north);
    obstacle(post.x,post.z,y-.25,.2,.2,1.05,{house:pad,x:post.east,z:post.north});
  }
  const material=new T.MeshLambertMaterial({vertexColors:true,map:apronPaint(),emissive:0xffa34b});
  const deck=a.mesh(material);
  const {position,normal}=deck.geometry.attributes;
  const uv=new T.BufferAttribute(new Float32Array(position.count*2),2);
  const yaw=jetHeading(pad),cs=Math.cos(yaw)/(edge*2),sn=Math.sin(yaw)/(edge*2);
  for(let i=0;i<position.count;i++){
    if(Math.abs(position.getY(i)-padRise)>.001||normal.getY(i)<.99){
      uv.setXY(i,.024,.976);continue;
    }
    const x=position.getX(i),z=position.getZ(i);
    uv.setXY(i,.5+x*cs-z*sn,.5+x*sn+z*cs);
  }
  deck.geometry.setAttribute("uv",uv);
  // A short pool of amber light under each lantern without twenty live
  // point lights. The glass and its protective cage share a draw call.
  material.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 apron;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\napron=position;");
    shader.fragmentShader="varying vec3 apron;\n"+shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",`
      vec2 d=abs(apron.xz)-vec2(2.75,1.85);
      float lens=step(.534,apron.y)*step(apron.y,.681)*step(.68,vColor.r);
      float inset=1.-smoothstep(3.19,3.54,length(apron.xz));
      float pool=.276*exp(-2.57*dot(d,d))*inset*(1.-step(.001,abs(apron.y-${padRise})));
      totalEmissiveRadiance*=pool+1.45*lens;
    `);
  };
  root.add(deck);
  root.userData.update=(s,dt,distance,day)=>{material.emissiveIntensity=1-day};
  root.position.set(pad.x,y,pad.z);
  root.scale.set(scale,1,scale);
  return root;
}
