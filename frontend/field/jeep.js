import * as T from "three";
import {model} from "./landscape.js";
import {ground} from "./island.js";
import {axles,wheelPoint} from "./driving.js";

export function jeep(){
  const root=new T.Group(), chassis=new T.Group();
  root.add(chassis);
  const green="#788465",rim="#566247",rubber="#333631",iron="#42453c",seat="#9e7751",cream="#e9d9a9";
  const tire=model(p=>{
    p("rod",0,0,0,.405,.29,.405,rubber,0,0,Math.PI/2);
    for(const x of [-.155,.155]){
      p("rod",x,0,0,.246,.025,.246,rim,0,0,Math.PI/2);
      p("rod",x*1.13,0,0,.111,.046,.111,iron,0,0,Math.PI/2);
      for(let i=0;i<5;i++){const a=i*2*Math.PI/5;p("oval",x*1.15,.157*Math.cos(a),.157*Math.sin(a),.014,.027,.027,"#b3ae94")}
    }
    for(let i=0;i<22;i++){
      const a=i*Math.PI/11;
      p("box",0,.397*Math.cos(a),.397*Math.sin(a),.31,.056,.087,"#423f37",a,0,.055*Math.sin(i));
    }
  });
  chassis.add(model(p=>{
    const box=(x,y,z,w,h,d,c,rx=0)=>p("box",x,y,z,w,h,d,c,rx);
    function bar(a,b,r,c){
      const delta=new T.Vector3(...b).sub(new T.Vector3(...a));
      const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
      const e=new T.Euler().setFromQuaternion(q);
      p("rod",(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,delta.length(),r,c,e.x,e.y,e.z);
    }
    box(0,.53,0,1.58,.23,3.46,iron);box(0,.70,-.30,1.74,.14,2.51,green);
    box(0,1.02,1.02,1.45,.58,1.33,green);box(0,1.33,1.04,1.52,.075,1.40,green);
    box(0,1.05,1.715,1.48,.55,.08,rim);
    for(let i=-3;i<=3;i++)box(i*.127,1.07,1.762,.062,.39,.017,rubber);
    box(0,.60,1.88,2.04,.16,.18,iron);box(0,.61,-1.79,1.90,.14,.18,iron);
    box(0,.99,-1.55,1.76,.61,.13,green);
    for(const side of [-1,1]){
      const x=side*.83;
      p("rod",side*.60,1.18,1.77,.144,.06,.144,iron,Math.PI/2);
      p("rod",side*.60,1.18,1.81,.115,.022,.115,cream,Math.PI/2);
      box(x,1.04,-1.05,.115,.58,.96,green);box(x,.81,-.05,.115,.15,1.08,green);
      box(x,.99,1.13,.40,.09,1.20,green);box(x,1.07,-1.08,.41,.08,.91,green);
      box(side*.97,.59,-.04,.28,.07,1.02,rim);
      box(side*.66,1.03,-1.632,.17,.085,.035,"#a84e3b");
      box(side*.43,.86,-.26,.62,.17,.63,seat);box(side*.43,1.16,-.55,.63,.58,.115,seat,-.18);
      bar([x,1.26,.44],[x,1.92,.23],.042,rim);
      bar([x,1.09,-1.41],[x,1.91,-.74],.05,iron);
      bar([x,1.91,-.74],[x,1.19,-.69],.05,iron);
      bar([x,1.40,.39],[x*1.24,1.48,.28],.021,iron);
      box(x*1.24,1.51,.28,.13,.17,.055,rim);
    }
    bar([-.83,1.92,.23],[.83,1.92,.23],.044,rim);
    bar([0,1.29,.43],[0,1.92,.23],.021,rim);
    bar([-.83,1.91,-.74],[.83,1.91,-.74],.05,iron);
    box(0,1.18,.39,1.64,.27,.12,rim);
    for(const side of [-1,1]){
      box(side*.75,1.22,1.42,.021,.11,.045,iron);
      for(let i=0;i<5;i++)box(side*.732,1.12,.63+i*.067,.023,.11,.021,rim);
      bar([side*.65,1.31,.432],[side*.25,1.45,.40],.009,iron);
      bar([side*.47,1.42,.405],[side*.14,1.47,.383],.012,rubber);
      for(const z of [-1.1,1.13])bar([0,.40,z],[side*.85,.42,z],.069,iron);
    }
    box(0,1.37,1.05,.019,.018,1.12,rim);
    bar([-.43,1.08,.31],[-.43,1.19,.04],.028,iron);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,b=a+Math.PI/8;
      const point=t=>[-.43+.19*Math.cos(t),1.22+.16*Math.sin(t),.04+.095*Math.sin(t)];
      bar(point(a),point(b),.018,rubber);
      if(i%5===0)bar([-.43,1.22,.04],point(a),.011,iron);
    }
    bar([.03,.75,-.1],[.05,1.04,-.02],.018,iron);
    p("oval",.05,1.04,-.02,.035,.039,.035,rubber);
  }));
  // A printed instrument cluster and a separate needle keep the dials legible from the seat.
  const panel=document.createElement("canvas");panel.width=768;panel.height=192;
  const g=panel.getContext("2d");
  g.fillStyle="#505746";g.fillRect(0,0,768,192);
  g.textAlign="center";
  for(const [cx,r,label] of [[100,83,"km/h"],[275,54,"FUEL"],[416,54,"OIL"]]){
    g.fillStyle="#b9b4a0";g.beginPath();g.arc(cx,96,r,0,Math.PI*2);g.fill();
    g.fillStyle="#33362d";g.beginPath();g.arc(cx,96,r-5,0,Math.PI*2);g.fill();
    for(let k=0;k<=10;k++){
      const a=(.76+k*.149)*Math.PI;
      g.strokeStyle="#e5dbc5";g.lineWidth=k%2?2:4;
      g.beginPath();g.moveTo(cx+(r-10)*Math.cos(a),96+(r-10)*Math.sin(a));
      g.lineTo(cx+(r-18)*Math.cos(a),96+(r-18)*Math.sin(a));g.stroke();
      if(r>60&&k%2===0){g.fillStyle="#efe3cd";g.font="12px sans-serif";g.fillText(String(k*6),cx+(r-31)*Math.cos(a),100+(r-31)*Math.sin(a))}
    }
    if(r<60){g.strokeStyle="#d7a26a";g.lineWidth=4;g.beginPath();g.moveTo(cx,96);g.lineTo(cx+18,61);g.stroke()}
    g.fillStyle="#e9dbc4";g.font="14px sans-serif";g.fillText(label,cx,121);
  }
  g.fillStyle="#c8c5af";g.font="600 19px monospace";g.fillText("PARADISE FALLS",615,91);
  g.font="15px monospace";g.fillText("4 × 4   /   01",615,119);
  const gaugeMap=new T.CanvasTexture(panel);gaugeMap.colorSpace=T.SRGBColorSpace;
  const gauges=new T.Mesh(new T.PlaneGeometry(.88,.22),new T.MeshStandardMaterial({map:gaugeMap}));
  // The world mirrors Z. Reverse winding with the material so the lettering reads from behind the wheel.
  gauges.material.side=T.DoubleSide;gauges.position.set(.145,1.17,.322);chassis.add(gauges);
  const dial=new T.Group();dial.position.set(.145-.44+100*.88/768,1.17,.318);
  const needle=new T.Mesh(new T.BoxGeometry(.005,.071,.004),new T.MeshBasicMaterial({color:0xe1a365}));
  needle.position.y=.032;dial.add(needle);chassis.add(dial);
  const glass=new T.Mesh(new T.PlaneGeometry(1.57,.63),new T.MeshStandardMaterial({color:0xa4c8c9,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}));
  glass.position.set(0,1.60,.335);glass.rotation.x=-.32;chassis.add(glass);
  const spare=tire.clone();spare.rotation.y=Math.PI/2;spare.position.set(.22,1.10,-1.76);chassis.add(spare);
  const wheels=axles.map(([x,z])=>{
    const pivot=new T.Group(),wheel=tire.clone();pivot.position.set(x,.42,z);pivot.add(wheel);chassis.add(pivot);return {pivot,wheel};
  });
  const headlights=new T.SpotLight(0xffe4ab,0,22,.54,.54,1.2);
  headlights.position.set(0,1.12,1.82);headlights.target.position.set(0,-.90,14);
  chassis.add(headlights,headlights.target);
  const lens=new T.MeshBasicMaterial({color:0xffe5a8});
  const lamps=[-.60,.60].map(x=>{
    const lamp=new T.Mesh(new T.CircleGeometry(.113,20),lens);
    lamp.position.set(x,1.18,1.828);chassis.add(lamp);return lamp;
  });
  return {root,update(v,darkness){
    const lit=darkness>.05 && v.seats.some(Boolean);
    headlights.intensity=lit?34*darkness:0;lamps.forEach(lamp=>lamp.visible=lit);
    root.position.set(v.x,v.y,v.z);root.rotation.set(v.pitch,v.heading,v.roll,"YXZ");
    dial.rotation.z=2.33-Math.min(1,Math.abs(v.speed)*3.6/60)*4.66;
    wheels.forEach(({pivot,wheel},i)=>{
      const [x,z]=axles[i],p=wheelPoint(v,x,z);
      const plane=v.y+x*Math.sin(v.roll)-z*Math.sin(v.pitch);
      pivot.position.y=.42+T.MathUtils.clamp(ground(p.x,p.z)-plane,-.17,.17);
      pivot.rotation.y=i<2?v.steer:0;wheel.rotation.x=v.phase;
    });
  }};
}

// Seat and cockpit are rigid points on the sprung chassis, including on a side slope.
const seatMatrix=new T.Matrix4(),frame=new T.Matrix4();
export function seatExplorer(actor,chassis,seat){
  chassis.updateWorldMatrix(true,false);
  actor.parent.updateWorldMatrix(true,false);
  seatMatrix.makeTranslation(seat===0?-.43:.43,.39,.17);
  frame.copy(actor.parent.matrixWorld).invert().multiply(chassis.matrixWorld).multiply(seatMatrix);
  frame.decompose(actor.position,actor.quaternion,actor.scale);
}
