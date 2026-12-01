import * as T from "three";
import {firewood} from "./firewood.js";
import {firelight} from "./firelight.js";
import {model} from "./landscape.js";
import {ground} from "./island.js";
import {hearth,plotPoint,obstacle} from "./places.js";

const stickStart=new T.Vector3(-.23,.83,-1.22);
export function campfire(){
  const root=new T.Group(), floor=ground(hearth.x,hearth.z);
  const rise=(x,z)=>{const p=plotPoint(hearth,x,z);return ground(p.x,p.z)-floor};
  root.position.set(hearth.x,floor,hearth.z);
  const makeLog=firewood();
  const log=(a,b,r,burnt)=>root.add(makeLog(new T.Vector3(...a),new T.Vector3(...b),r,burnt));
  root.add(model(p=>{
    const axis=new T.Vector3(),up=new T.Vector3(0,1,0),rotation=new T.Euler(),q=new T.Quaternion();
    function beam(a,b,r,ink){
      axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=axis.length();
      rotation.setFromQuaternion(q.setFromUnitVectors(up,axis.normalize()));
      p("rod",(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,ink,rotation.x,rotation.y,rotation.z);
    }
    // Ash spills between the fieldstones. Charred split logs bridge a bed of coals.
    p("oval",0,-.005,0,.98,.041,.89,"#6d5e4d");
    p("oval",0,.08,0,.76,.06,.68,"#413c37");
    for(let i=0;i<13;i++){
      const a=i*Math.PI*2/13,r=.77+.04*Math.sin(4*a);
      const x=r*Math.sin(a),z=r*.91*Math.cos(a);
      p(i%3?"granite":"shale",x,.12+.025*Math.sin(i),z,.20+.05*Math.cos(i),.16+.055*Math.sin(i*4),.20,
        ["#777166","#8b8170","#696c65","#998c7a"][i%4],.13,a,.17*Math.sin(i));
    }
    for(let i=0;i<5;i++){
      const angle=(i<2?0:1.38)+i*.13,r=(i%2?.22:-.21),y=.16+Math.floor(i/2)*.13;
      const dx=Math.cos(angle)*.52,dz=Math.sin(angle)*.52,x=-r*Math.sin(angle),z=r*Math.cos(angle);
      log([x-dx,y,z-dz],[x+dx,y+.06,z+dz],.112,true);
      for(let k=0;k<5;k++){
        const f=-.84+k*.36;
        beam([x+dx*f,y+.103,z+dz*f],[x+dx*(f+.19),y+.117,z+dz*(f+.19)],.012,"#dc6d38");
      }
    }
    for(let i=0;i<38;i++){
      const a=i*2.4,r=.58*Math.sqrt((i+.5)/38);
      p("shale",Math.cos(a)*r,.126,Math.sin(a)*r,.066,.04,.058,i%4?"#a74626":"#ef9146",0,a);
    }
    // Hewn log seats with checked end grain, strips of bark and low stone feet.
    for(const z of [-1.45,1.72]){
      const y=rise(0,z)+.29, length=z<0?2.05:1.85;
      log([-length/2,y,z],[length/2,y,z],.222,false);
      for(const side of [-1,1]){
        const x=side*length/2;
        p("shale",x*.65,y-.23,z,.25,.15,.24,"#787464",.11,x);
      }
      const pos=plotPoint(hearth,0,z);
      obstacle(pos.x,pos.z,floor+y-.22,length,.45,.44,{house:hearth,x:0,z,support:true});
    }
    // A little blue enamel billy hangs from a forked frame beside the fire.
    for(const side of [-1,1]){
      const z=.17+side*.57;
      beam([.86,0,z],[.62,1.07,z],.038,"#70583d");
      beam([.66,.86,z],[.54,1.08,z],.024,"#8a7150");
    }
    beam([.58,1.01,-.52],[.58,1.04,.86],.027,"#685039");
    beam([.58,1.02,.20],[.58,.85,.20],.012,"#45433b");
    const cx=.58,cz=.20,cy=.56;
    p("oval",cx,cy,cz,.185,.20,.175,"#374c50");
    p("rod",cx,cy+.13,cz,.16,.065,.16,"#577073");
    p("oval",cx,cy+.17,cz,.172,.041,.172,"#829292");
    p("oval",cx,cy+.225,cz,.043,.03,.043,"#483e32");
    for(let j=0;j<10;j++){
      const a=Math.PI*j/10,b=a+Math.PI/10;
      beam([cx+.175*Math.cos(a),cy+.08+.22*Math.sin(a),cz],
        [cx+.175*Math.cos(b),cy+.08+.22*Math.sin(b),cz],.011,"#999183");
    }
    for(const [x,z] of [[.85,-.4],[.85,.74]]){
      const pos=plotPoint(hearth,x,z);obstacle(pos.x,pos.z,floor,.15,.15,1.08,{house:hearth,x,z});
    }
  }));
  const blanketGeometry=new T.PlaneGeometry(.56,.88,1,28);
  const vertices=blanketGeometry.attributes.position,uv=blanketGeometry.attributes.uv;
  for(let i=0;i<vertices.count;i++){
    const a=(uv.getY(i)-.5)*3.8, fold=.239+.009*Math.cos(5*a);
    vertices.setXYZ(i,-.51+vertices.getX(i),rise(0,1.72)+.29+fold*Math.cos(a),1.72+fold*Math.sin(a));
  }
  blanketGeometry.computeVertexNormals();
  const cloth=document.createElement("canvas");cloth.width=128;cloth.height=192;
  const g=cloth.getContext("2d");g.fillStyle="#657e7e";g.fillRect(0,0,128,192);
  g.fillStyle="#ddd1ad";
  for(const x of [6,13,111,119])g.fillRect(x,0,3,192);
  for(const y of [9,15,173,181])g.fillRect(0,y,128,3);
  g.fillStyle="#1a393324";
  for(let x=-192;x<128;x+=4){g.beginPath();g.moveTo(x,0);g.lineTo(x+1,0);g.lineTo(x+193,192);g.lineTo(x+192,192);g.fill()}
  const clothMap=new T.CanvasTexture(cloth);clothMap.colorSpace=T.SRGBColorSpace;
  root.add(new T.Mesh(blanketGeometry,new T.MeshStandardMaterial({map:clothMap,roughness:1,side:T.DoubleSide})));
  obstacle(hearth.x,hearth.z,floor-.18,1.55,1.45,.72);
  const fire=firelight();root.add(fire.flame,fire.plume);
  const sparks=new T.BufferGeometry(), dots=new T.Float32BufferAttribute(new Float32Array(30),3);
  sparks.setAttribute("position",dots);
  const embers=new T.Points(sparks,new T.PointsMaterial({color:0xffac61,size:.024,transparent:true,opacity:.85}));
  root.add(embers);
  const light=new T.PointLight(0xffb16c,8,9);light.position.y=.85;root.add(light);
  const skewer=new T.Group(),wood=new T.Mesh(new T.CylinderGeometry(.012,.019,1.18,8),new T.MeshLambertMaterial({color:0x966b43}));
  wood.position.y=.59;skewer.add(wood);
  const sweet=new T.Mesh(new T.CapsuleGeometry(.067,.075,5,14),new T.MeshLambertMaterial({color:0xffead2}));
  sweet.position.y=1.06;skewer.add(sweet);root.add(skewer);
  const up=new T.Vector3(0,1,0),direction=new T.Vector3();
  const grip=new T.Object3D();skewer.add(grip);
  const roastDir=new T.Vector3(.21,-.23,.97).normalize(),biteDir=new T.Vector3(.48,.74,-.47).normalize();
  const mouth=new T.Vector3(0,1.40,-1.32), tip=new T.Vector3();
  const toasted=new T.Color(0xcd9562);
  function update(s,t){
    for(let i=0;i<dots.count;i++){
      const f=(t*.54+i*.731)%1,a=i*2.4+t*.6;
      dots.setXYZ(i,Math.cos(a)*(.1+f*.22),.36+f*(.64+i*.039),Math.sin(a)*.22);
    }
    dots.needsUpdate=true;
    fire.clock.value=t;
    light.intensity=7.4+.72*Math.sin(t*6)+.48*Math.cos(t*9);
    skewer.visible=!!s.camp;
    if(!s.camp)return;
    const bite=s.camp.bite===null?0:T.MathUtils.smoothstep(t-s.camp.bite,0,.65);
    sweet.visible=bite<.92;
    sweet.material.color.set(0xffead2).lerp(toasted,Math.min(1,(t-s.camp.start)/3));
    tip.copy(stickStart).addScaledVector(roastDir,1.06);tip.y+=rise(0,-1.45);
    tip.lerp(mouth,bite);tip.y+=.24*Math.sin(bite*Math.PI);
    direction.copy(roastDir).lerp(biteDir,bite).normalize();
    skewer.position.copy(tip).addScaledVector(direction,-1.06);
    grip.position.y=.59*bite;
    skewer.quaternion.setFromUnitVectors(up,direction);
  }
  return {root,grip,update};
}
