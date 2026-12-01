import * as T from "three";
import {model} from "./landscape.js";
import {ground} from "./island.js";
import {hearth,plotPoint,obstacle} from "./places.js";

const stickStart=new T.Vector3(-.23,.83,-1.22);
export function campfire(){
  const root=new T.Group(), floor=ground(hearth.x,hearth.z);
  const rise=(x,z)=>{const p=plotPoint(hearth,x,z);return ground(p.x,p.z)-floor};
  root.position.set(hearth.x,floor,hearth.z);
  root.add(model(p=>{
    p("oval",0,.018,0,.73,.11,.69,"#403831");
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7,x=.68*Math.sin(a),z=.65*Math.cos(a);
      p("granite",x,rise(x,z)+.095,z,.19,.17+.04*Math.sin(i),.165,i%2?"#77756a":"#898475",.13,a,.22);
    }
    for(let i=0;i<5;i++){
      const a=i*2.4;
      p("rod",.12*Math.sin(a),.13+i*.027,.11*Math.cos(a),.092,.83,.092,"#42342a",Math.PI/2,a,.54*i);
    }
    for(let i=0;i<24;i++){
      const a=i*2.4,r=.09+.35*((i*17)%23)/23;
      p("shale",Math.cos(a)*r,.16,Math.sin(a)*r,.058,.044,.065,i%3?"#e46a36":"#ffc67b",0,a);
    }
    for(const z of [-1.45,1.68]){
      const y=rise(0,z)+.23;
      p("rod",0,y,z,.22,1.65,.22,"#695440",0,0,Math.PI/2);
      for(const x of [-.83,.83])p("rod",x,y,z,.192,.014,.192,"#af9166",0,0,Math.PI/2);
      const pos=plotPoint(hearth,0,z);
      obstacle(pos.x,pos.z,floor+y-.22,1.65,.45,.44,{house:hearth,x:0,z,support:true});
    }
  }));
  obstacle(hearth.x,hearth.z,floor-.22,1.32,1.32,.72);
  const fire=new T.Group();
  const tongue=new T.LatheGeometry([[0,-1],[.74,-.88],[1,-.54],[.81,-.08],[.39,.46],[0,1]]
    .map(([r,y])=>new T.Vector2(r,y)),12);
  const v=tongue.attributes.position;
  for(let i=0;i<v.count;i++){const y=v.getY(i);v.setX(i,v.getX(i)+.65*(y+.7)**2)}
  const sparks=new T.BufferGeometry(), dots=new T.Float32BufferAttribute(new Float32Array(30),3);
  sparks.setAttribute("position",dots);
  const embers=new T.Points(sparks,new T.PointsMaterial({color:0xffac61,size:.024,transparent:true,opacity:.85}));
  root.add(embers);
  for(let i=0;i<13;i++){
    const mesh=new T.Mesh(tongue,new T.MeshBasicMaterial({color:i%3===0?0xffd375:i%3===1?0xff943c:0xf35b26}));
    const a=i*2.4;mesh.position.set(.21*Math.sin(a),.42,.16*Math.cos(a));mesh.rotation.y=a;fire.add(mesh);
  }
  const light=new T.PointLight(0xffaa63,5,8);light.position.y=.8;root.add(light,fire);
  const skewer=new T.Group(),wood=new T.Mesh(new T.CylinderGeometry(.012,.019,1.18,8),new T.MeshLambertMaterial({color:0x966b43}));
  wood.position.y=.59;skewer.add(wood);
  const sweet=new T.Mesh(new T.CapsuleGeometry(.067,.075,5,14),new T.MeshLambertMaterial({color:0xffead2}));
  sweet.position.y=1.06;skewer.add(sweet);root.add(skewer);
  const up=new T.Vector3(0,1,0),direction=new T.Vector3();
  const toasted=new T.Color(0xb17d48);
  function update(s,t){
    for(let i=0;i<dots.count;i++){
      const f=(t*.54+i*.731)%1,a=i*2.4+t*.6;
      dots.setXYZ(i,Math.cos(a)*(.1+f*.22),.36+f*(.64+i*.039),Math.sin(a)*.22);
    }
    dots.needsUpdate=true;
    fire.children.forEach((m,i)=>{
      const h=.22+.13*Math.sin(t*6+i)+.08*Math.cos(t*9+i*2);
      m.scale.set(.095,h,.105);m.position.y=.23+h;m.rotation.z=.2*Math.sin(t*3+i);
    });
    light.intensity=4+.55*Math.sin(t*6)+.32*Math.cos(t*9);
    skewer.visible=!!s.camp;
    if(!s.camp)return;
    const bite=s.camp.bite===null?0:T.MathUtils.smoothstep(t-s.camp.bite,0,.65);
    sweet.visible=bite<.92;
    sweet.material.color.set(0xffead2).lerp(toasted,Math.min(1,(t-s.camp.start)/3));
    skewer.position.copy(stickStart);skewer.position.y+=rise(0,-1.45)-.12*bite;
    skewer.position.z-=.98*bite;
    direction.set(.21,-.23+.83*bite,.97).normalize();
    skewer.quaternion.setFromUnitVectors(up,direction);
  }
  return {root,skewer,update};
}
