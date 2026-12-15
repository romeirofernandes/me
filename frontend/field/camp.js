import * as T from "three";
import {kettle,campAir} from "./kettle.js";
import {firewood} from "./firewood.js";
import {firelight} from "./firelight.js";
import {model} from "./landscape.js";
import {ground} from "./island.js";
import {campSkewer} from "./roasting.js";
import {course,hearth,plotPoint,obstacle} from "./places.js";

export function campfire(){
  const root=new T.Group(), floor=ground(hearth.x,hearth.z);
  const rise=(x,z)=>{const p=plotPoint(hearth,x,z);return ground(p.x,p.z)-floor};
  root.position.set(hearth.x,floor,hearth.z);
  const timber=firewood();
  let blanketSeat;
  const log=(a,b,r,options)=>timber.add(new T.Vector3(...a),new T.Vector3(...b),r,options);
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
      log([x-dx,y,z-dz],[x+dx,y+.06,z+dz],.135,{burnt:true,split:i%2===0,roll:-1+i*.35});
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
      const seat=log([-length/2,y+.025,z-.06],[length/2,y-.015,z+.09],.222);
      if(z>0)blanketSeat=seat;
      const knot=seat(.81,-.86);
      log(knot.toArray(),[knot.x+.15,knot.y+.09,knot.z-.13],.078);
      for(const side of [-1,1]){
        const x=side*length/2;
        p("shale",x*.65,y-.23,z,.25,.15,.24,"#787464",.11,x);
      }
      const pos=plotPoint(hearth,0,z);
      obstacle(pos.x,pos.z,floor+y-.22,length,.45,.44,{house:hearth,x:0,z,support:true});
    }
    // A short fallen trunk follows the slope on the open side of the circle.
    const trunk=log([-1.63,rise(-1.63,-.72)+.17,-.72],
      [-1.92,rise(-1.92,.82)+.15,.82],.185);
    const fork=trunk(.72,.83);
    log(fork.toArray(),[fork.x-.23,fork.y+.13,fork.z+.22],.084);
    for(const t of [.25,.75]){
      const point=trunk(t,0,0),pos=plotPoint(hearth,point.x,point.z);
      obstacle(pos.x,pos.z,floor+point.y-.17,.38,.80,.35,
        {house:hearth,x:point.x,z:point.z,support:true});
    }
    // Split rounds stacked beside the far seat, with one loose piece in front.
    const pileX=1.62,pileZ=1.46;
    for(const [dx,dz,height,length,radius,roll] of [
      [-.18,0,.12,.90,.15,1.1],[.06,.04,.12,1.04,.16,2.8],
      [.31,-.06,.12,.79,.14,.9],[-.08,-.02,.32,.87,.16,-.9],
      [.18,.06,.31,.96,.15,2.1],[.48,-.34,.08,.67,.12,1.4]
    ]){
      const x=pileX+dx,z=pileZ+dz;
      const startZ=z-length/2,endZ=z+length/2;
      log([x+.07,rise(x+.07,startZ)+height,startZ],
          [x-.07,rise(x-.07,endZ)+height,endZ],radius,{split:true,roll});
    }
    const pile=plotPoint(hearth,pileX+.12,pileZ);
    obstacle(pile.x,pile.z,floor+rise(pileX,pileZ)-.04,.95,1.03,.45,
      {house:hearth,x:pileX+.12,z:pileZ,support:true});
    // A little blue enamel billy hangs from a forked frame beside the fire.
    for(const side of [-1,1]){
      const z=.17+side*.57;
      beam([.86,0,z],[.62,1.07,z],.038,"#70583d");
      beam([.66,.86,z],[.54,1.08,z],.024,"#8a7150");
    }
    beam([.58,1.01,-.52],[.58,1.04,.86],.027,"#685039");
    for(const [x,z] of [[.85,-.4],[.85,.74]]){
      const pos=plotPoint(hearth,x,z);obstacle(pos.x,pos.z,floor,.15,.15,1.08,{house:hearth,x,z});
    }
  }));
  root.add(timber.mesh());
  const blanketGeometry=new T.PlaneGeometry(.56,.88,1,28);
  const vertices=blanketGeometry.attributes.position,uv=blanketGeometry.attributes.uv;
  for(let i=0;i<vertices.count;i++){
    const a=(uv.getY(i)-.5)*3.8, fold=1.045+.016*Math.cos(5*a);
    const point=blanketSeat((.415+vertices.getX(i))/1.85,a,fold);
    vertices.setXYZ(i,point.x,point.y,point.z);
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
  obstacle(hearth.x,hearth.z,floor-.18,1.55,1.45,.72,undefined,"stone");
  const fire=firelight();root.add(fire.flame,fire.plume);
  fire.flame.scale.set(1,.878,.74);
  fire.flame.position.set(0,.816,.069);
  const air=campAir(fire.clock);
  root.add(kettle(),air);
  const light=new T.PointLight(0xffb16c,8,9);light.position.y=.85;root.add(light);
  const createSkewer=()=>campSkewer(root);
  const local=createSkewer();
  const detail=root.children.filter(o=>o!==light&&o!==fire.plume&&o!==fire.flame&&o!==local.root);
  function update(s,t,quality){
    const distance=Math.hypot(course(s,hearth).distance,s.y-floor,s.zoom);
    const close=distance<quality.houseRange;
    // Leave a thin smoke column as a landmark after the kettle and
    // individual pieces of split firewood become too small to resolve.
    for(const o of detail)o.visible=close;
    fire.plume.visible=distance<76;
    fire.flame.visible=close;
    fire.samples.value=quality.fireSamples;
    fire.clock.value=t;
    light.intensity=7.4+.72*Math.sin(t*6)+.48*Math.cos(t*9);
    local.root.visible=!!s.camp;
  }
  return {root,update,local,createSkewer};
}
