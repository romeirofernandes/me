import {DetailGroup} from "./globe.js";
import {assembly} from "./assembly.js";
import {distantJeep} from "./roadside.js";
import * as T from "three";
import {phase} from "./actions.js";
import {coachwork,roadWheel,wheelArch,headlamp,underbodyShade} from "./coachwork.js";
import {axles,axleContact} from "./driving.js";

export function jeep(spec,number){
  const root=new DetailGroup(), chassis=new DetailGroup();
  const distant=distantJeep(spec),shade=underbodyShade();
  root.add(chassis,shade,distant);
  const green=spec.paint,rim=spec.trim,rubber="#333631",iron="#42453c",seat=spec.seat,cream="#e9d9a9";
  const covered=spec.id==="survey" || spec.id==="alpine";
  // The seated explorer reaches 2.25 m in the bush hat.
  const hoopHeight=covered?2.29:1.91;
  const tire=roadWheel(green,rim);
  chassis.add(coachwork(green,rim,p=>{
    const box=(x,y,z,w,h,d,c,rx=0)=>p("box",x,y,z,w,h,d,c,rx);
    function bar(a,b,r,c){
      const delta=new T.Vector3(...b).sub(new T.Vector3(...a));
      const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
      const e=new T.Euler().setFromQuaternion(q);
      p("rod",(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,delta.length(),r,c,e.x,e.y,e.z);
    }
    box(0,.53,0,1.58,.23,3.46,iron);box(0,.70,-.30,1.74,.14,2.51,green);
    // The bonnet narrows toward the radiator and crowns over the centre hinge.
    const profile=new T.Shape();profile.moveTo(-.73,0);profile.lineTo(.73,0);
    profile.lineTo(.73,.43);profile.quadraticCurveTo(.71,.54,.60,.55);
    profile.quadraticCurveTo(0,.60,-.60,.55);profile.quadraticCurveTo(-.71,.54,-.73,.43);profile.closePath();
    const hood=new T.ExtrudeGeometry(profile,{depth:1.29,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:3});
    const verts=hood.attributes.position;
    for(let i=0;i<verts.count;i++)verts.setX(i,verts.getX(i)*(1-.075*verts.getZ(i)));
    hood.computeVertexNormals();p.shape(hood,0,.77,.395,green);
    box(0,1.055,1.751,1.27,.452,.028,"#282e28");
    const grille=new T.Shape();
    grille.moveTo(-.56,-.219);grille.lineTo(.56,-.219);
    grille.lineTo(.56,.219);grille.lineTo(-.56,.219);grille.closePath();
    for(let slot=-3;slot<=3;slot++){
      const x=slot*.142,r=.044,h=.133,cut=new T.Path();
      cut.absarc(x,h,r,Math.PI,0,true);
      cut.lineTo(x+r,-h);cut.absarc(x,-h,r,0,-Math.PI,true);cut.closePath();
      grille.holes.push(cut);
    }
    p.shape(new T.ExtrudeGeometry(grille,{depth:.023,bevelThickness:.008,bevelSize:.007,
      bevelSegments:2,curveSegments:7}),0,1.055,1.775,green);
    for(let row=0;row<11;row++)box(0,.89+row*.032,1.766,1.04,.007,.006,"#51534a");
    box(0,1.05,1.701,1.48,.55,.08,green);

    box(0,.60,1.88,2.04,.16,.18,iron);box(0,.61,-1.79,1.90,.14,.18,iron);
    box(0,.99,-1.55,1.76,.61,.13,green);
    for(const side of [-1,1]){
      const x=side*.83;
      p.shape(new T.TorusGeometry(.128,.017,9,36),side*.60,1.18,1.83,"#d6d8c8");
      p("oval",side*.60,1.18,1.824,.111,.111,.033,"#ddd4b8");
      for(let k=-3;k<=3;k++){
        const height=.17*Math.sqrt(1-(k/4)**2);
        box(side*.60+k*.025,1.18,1.852-Math.abs(k)*.003,.004,height,.003,"#bcbcad");
      }
      p("rod",side*.64,.925,1.764,.049,.045,.049,"#bd8149",Math.PI/2);
      for(const z of [.72,1.43]){
        box(side*.718,1.19,z,.027,.16,.045,iron);
        box(side*.733,1.21,z,.032,.05,.064,"#b3ae94");
      }
      p.shape(new T.TorusGeometry(.070,.020,8,22),side*.66,.575,1.99,iron);
      box(side*.63,.63,1.967,.16,.14,.04,rim);
      p("rod",side*.60,1.18,1.77,.144,.06,.144,iron,Math.PI/2);
      p("rod",side*.60,1.18,1.81,.115,.022,.115,cream,Math.PI/2);
      box(x,1.04,-1.05,.115,.58,.96,green);box(x,.81,-.05,.115,.15,1.08,green);
      wheelArch(p,x,1.16,green);wheelArch(p,x,-1.11,green);
      box(x,1.003,.64,.40,.066,.78,green);
      box(x,.838,.23,.37,.39,.055,green,-.34);
      box(x*.99,1.041,-1.09,.38,.067,.82,green);
      for(const z of [-1.08,-.1,.62])p("oval",side*.900,.815,z,.014,.018,.018,"#a5a89c");
      bar([x*.95,1.195,-1.12],[x*.95,1.195,-.81],.021,iron);
      for(const z of [-1.12,-.81])bar([x*.95,1.10,z],[x*.95,1.195,z],.02,iron);
      box(side*.91,.61,-.04,.33,.026,.86,"#5e6057");
      for(let j=0;j<8;j++)box(side*.94,.63,-.40+j*.095,.21,.015,.015,"#81887f");
      box(side*.97,.59,-.04,.28,.07,1.02,rim);
      for(const z of [-.28,.06])bar([side*.96,.59,z],[side*1.04,.33,z],.023,iron);
      box(side*1.045,.33,-.11,.20,.04,.41,iron);
      for(const z of [-.25,-.16,-.07,.02])box(side*1.045,.355,z,.16,.012,.018,rim);
      box(side*.66,1.03,-1.632,.17,.085,.035,"#a84e3b");
      box(side*.43,.86,-.26,.62,.17,.63,seat);box(side*.43,1.16,-.55,.63,.58,.115,seat,-.18);
      p("oval",side*.43,.934,-.26,.301,.039,.286,seat);
      for(const dx of [-.257,.257]){
        p("oval",side*.43+dx,1.175,-.481,.041,.244,.052,seat,-.18);
        bar([side*.43+dx,.96,-.46],[side*.43+dx,.96,-.06],.005,"#c3a787");
      }
      for(const height of [.995,1.10,1.205,1.31]){
        const z=-.476-(height-1.16)*.18;
        bar([side*.43-.225,height,z],[side*.43+.225,height,z],.005,"#ab8f72");
      }
      bar([x,1.26,.44],[x,1.92,.23],.042,rim);
      // The rubber grab handle faces the opening on both windshield pillars.
      bar([x,1.32,.42],[side*.91,1.32,.21],.018,rim);
      bar([side*.91,1.32,.21],[side*.91,1.57,.18],.027,rubber);
      bar([side*.91,1.57,.18],[x,1.57,.34],.018,rim);
      bar([x,1.09,-1.41],[x,hoopHeight,-.74],.05,iron);
      bar([x,hoopHeight,-.74],[x,1.19,-.69],.05,iron);
      bar([x,1.40,.39],[x*1.24,1.48,.28],.021,iron);
      box(x*1.24,1.51,.28,.215,.165,.05,rim);
    }
    bar([-.83,1.92,.23],[.83,1.92,.23],.044,rim);
    bar([0,1.29,.43],[0,1.92,.23],.017,rim);
    // Rear-view mirror hung from the windscreen header.
    bar([0,1.92,.25],[0,1.835,.275],.011,iron);
    box(0,1.80,.275,.32,.095,.035,rim);
    bar([-.83,1.295,.429],[.83,1.295,.429],.034,rim);
    for(const side of [-1,1]){
      bar([side*.788,1.315,.419],[side*.788,1.878,.241],.012,rubber);
      p("rod",side*.82,1.29,.43,.055,.077,.055,"#81887f",0,0,Math.PI/2);
      box(side*.87,.85,-1.40,.032,.16,.09,rim);
      for(const y of [.80,.91])p("oval",side*.89,y,-1.4,.011,.014,.014,"#a5a89c");
    }
    bar([-.83,hoopHeight,-.74],[.83,hoopHeight,-.74],.05,iron);
    box(0,1.18,.39,1.64,.27,.12,rim);
    for(const side of [-1,1]){
      box(side*.75,1.22,1.42,.021,.11,.045,iron);
      for(let i=0;i<5;i++)box(side*.732,1.12,.63+i*.067,.023,.11,.021,rim);
      bar([side*.65,1.31,.432],[side*.25,1.45,.40],.009,iron);
      bar([side*.47,1.42,.405],[side*.14,1.47,.383],.012,rubber);
      for(const z of [-1.1,1.13])bar([0,.40,z],[side*.85,.42,z],.069,iron);
    }
    box(0,1.366,1.04,.024,.024,1.23,rim);
    box(0,.91,-1.05,1.4,.18,.73,rim);
    // Rear equipment changes the silhouette as well as the paint of each vehicle.
    if(covered){
      const fabric=spec.id==="alpine"?"#545e60":"#ab9c7d";
      const canopy=new T.PlaneGeometry(1.77,1.64,18,10);
      canopy.rotateX(-Math.PI/2);
      const vertices=canopy.attributes.position;
      for(let i=0;i<vertices.count;i++){
        const x=vertices.getX(i),z=vertices.getZ(i);
        vertices.setY(i,.087*(1-(x/.89)**2)-.028*Math.cos(z*5.5)**2);
      }
      canopy.computeVertexNormals();
      const lining=canopy.clone();
      const indices=lining.index.array;
      for(let i=0;i<indices.length;i+=3){
        const second=indices[i+1];indices[i+1]=indices[i+2];indices[i+2]=second;
      }
      lining.computeVertexNormals();
      p.shape(canopy,0,hoopHeight+.055,-.19,fabric);
      p.shape(lining,0,hoopHeight+.041,-.19,fabric);
      for(const side of [-1,1]){
        const x=side*.83;
        bar([x,1.92,.23],[x,hoopHeight,.23],.034,rim);
        bar([x,hoopHeight,-.82],[x,hoopHeight,.44],.026,iron);
        box(side*.866,hoopHeight+.023,-.19,.037,.098,1.65,fabric);
        for(const z of [-.93,-.52,.19,.57])p("oval",side*.887,hoopHeight+.017,z,.009,.016,.016,"#a5a89c");
      }
      bar([-.83,hoopHeight,.23],[.83,hoopHeight,.23],.03,iron);
    }
    if(spec.id==="courier" || spec.id==="survey"){
      for(const [x,z,w] of [[-.34,-1.14,.54],[.28,-1.05,.58]]){
        box(x,1.14,z,w,.37,.48,"#947556");
        for(const dx of [-.16,.16])box(x+dx,1.151,z,.047,.39,.495,"#544c3c");
      }
    }else{
      p("rod",0,1.15,-1.25,.148,1.12,.148,spec.id==="coast"?"#b79a6f":"#77816c",0,0,Math.PI/2);
      for(const x of [-.38,.38])p("rod",x,1.15,-1.25,.152,.049,.152,"#65513d",0,0,Math.PI/2);
    }
    if(spec.id==="coast" || spec.id==="alpine"){
      for(const side of [-1,1]){
        bar([side*.6,.65,1.91],[side*.54,.97,1.93],.034,iron);
        p("rod",side*.44,.91,1.94,.091,.08,.091,iron,Math.PI/2);
        p("rod",side*.44,.91,1.99,.073,.015,.073,cream,Math.PI/2);
      }
      bar([-.54,.97,1.93],[.54,.97,1.93],.035,iron);
    }
    if(covered){
      bar([-.34,.72,1.82],[.34,.72,1.82],.074,iron);
      for(let j=0;j<18;j++)
        p.shape(new T.TorusGeometry(.077,.009,5,18),-.20+j*.022,.72,1.82,"#a5a89c",0,Math.PI/2);
      for(const x of [-.26,.26])p("rod",x,.71,1.82,.108,.03,.108,iron,0,0,Math.PI/2);
      box(.0,.68,1.94,.43,.076,.063,"#81887f");
    }
    bar([-.43,1.08,.31],[-.43,1.19,.04],.028,iron);
    bar([.03,.75,-.1],[.05,1.04,-.02],.018,iron);
    p("oval",.05,1.04,-.02,.035,.039,.035,rubber);
  }));
  const column=new T.Group(),steering=new T.Group();
  column.position.set(-.43,1.22,.04);column.rotation.x=.529;column.add(steering);chassis.add(column);
  steering.add(coachwork(green,rim,p=>{
    p.shape(new T.TorusGeometry(.183,.018,12,56),0,0,0,rubber);
    for(const a of [Math.PI/2,Math.PI*7/6,Math.PI*11/6])
      p("box",.087*Math.cos(a),.087*Math.sin(a),0,.161,.019,.014,"#81887f",0,0,a);
    p("rod",0,0,0,.041,.031,.041,iron,Math.PI/2);
  }));
  const marking=document.createElement("canvas");marking.width=512;marking.height=106;
  const m=marking.getContext("2d"),light=spec.id==="alpine"?"#465660":"#e8debd";
  m.fillStyle=light;m.textAlign="center";m.font="bold 40px monospace";
  m.fillText(spec.name.toUpperCase(),256,56);
  m.fillRect(62,69,124,3);m.fillRect(326,69,124,3);m.font="21px monospace";m.fillText("P.F.  0"+number,256,82);
  const markingMap=new T.CanvasTexture(marking);markingMap.colorSpace=T.SRGBColorSpace;
  const lettering=new T.MeshBasicMaterial({map:markingMap,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.86});
  for(const side of [-1,1]){
    const sign=new T.Mesh(new T.PlaneGeometry(.69,.143),lettering);
    sign.position.set(side*.892,1.19,-1.10);sign.rotation.y=side*Math.PI/2;sign.scale.x=-1;
    chassis.add(sign);
  }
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
  g.fillStyle="#c8c5af";g.font="600 19px monospace";g.fillText("JUMANJI",615,91);
  g.font="15px monospace";g.fillText("4 × 4   /   0"+number,615,119);
  const gaugeMap=new T.CanvasTexture(panel);gaugeMap.colorSpace=T.SRGBColorSpace;
  const gauges=new T.Mesh(new T.PlaneGeometry(.88,.22),new T.MeshStandardMaterial({map:gaugeMap}));
  // The world mirrors Z. Reverse winding with the material so the lettering reads from behind the wheel.
  gauges.material.side=T.DoubleSide;gauges.position.set(.145,1.17,.322);chassis.add(gauges);
  const dial=new T.Group();dial.position.set(.145-.44+100*.88/768,1.17,.318);
  const needle=new T.Mesh(new T.BoxGeometry(.005,.071,.004),new T.MeshBasicMaterial({color:0xe1a365}));
  needle.position.y=.032;dial.add(needle);chassis.add(dial);
  const plate=document.createElement("canvas");plate.width=384;plate.height=112;
  const ink=plate.getContext("2d");ink.fillStyle="#e9e3ca";ink.fillRect(0,0,384,112);
  ink.strokeStyle="#494d43";ink.lineWidth=4;ink.strokeRect(7,7,370,98);ink.fillStyle="#383e36";
  ink.textAlign="center";ink.font="bold 58px monospace";ink.fillText("PF · 0"+number,192,78);
  for(const x of [20,364]){ink.beginPath();ink.arc(x,56,6,0,Math.PI*2);ink.fill()}
  const map=new T.CanvasTexture(plate);map.colorSpace=T.SRGBColorSpace;
  const reg=new T.Mesh(new T.PlaneGeometry(.46,.135),new T.MeshStandardMaterial({map,side:T.DoubleSide}));
  reg.position.set(-.46,.84,-1.634);chassis.add(reg);
  const glass=new T.Mesh(new T.PlaneGeometry(1.57,.63),new T.MeshStandardMaterial({color:0xa4c8c9,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}));
  glass.position.set(0,1.60,.335);glass.rotation.x=-.32;chassis.add(glass);
  const spare=tire.clone();spare.rotation.y=Math.PI/2;spare.position.set(.22,1.10,-1.76);chassis.add(spare);
  // Amphibious kit: each tyre folds flat on its hub and a striped collar inflates around it.
  const collarCanvas=document.createElement("canvas");collarCanvas.width=256;collarCanvas.height=16;
  const cg=collarCanvas.getContext("2d");cg.fillStyle="#efe3c4";cg.fillRect(0,0,256,16);
  cg.fillStyle=spec.id==="alpine"?"#4f6b78":"#c4523c";
  for(let i=0;i<8;i++)cg.fillRect(i*32,0,12,16);
  const collarMap=new T.CanvasTexture(collarCanvas);collarMap.colorSpace=T.SRGBColorSpace;collarMap.wrapS=T.RepeatWrapping;
  const collarMaterial=new T.MeshStandardMaterial({map:collarMap,roughness:.45});
  const collarGeometry=new T.TorusGeometry(.44,.135,14,40);
  const valveGeometry=new T.CylinderGeometry(.018,.018,.07,8),valveMaterial=new T.MeshStandardMaterial({color:0x3b3d38,roughness:.6});
  const wheels=axles.map(([x,z])=>{
    const pivot=new T.Group(),fold=new T.Group(),wheel=tire.clone();
    pivot.position.set(x,.42,z);fold.add(wheel);pivot.add(fold);chassis.add(pivot);
    const collar=new T.Mesh(collarGeometry,collarMaterial);collar.rotation.y=Math.PI/2;
    const valve=new T.Mesh(valveGeometry,valveMaterial);valve.position.set(0,.44,0);valve.rotation.z=Math.PI/2;
    collar.add(valve);fold.add(collar);collar.visible=false;
    return {pivot,fold,wheel,collar,side:Math.sign(x)};
  });
  // Propeller and rudder drop from under the rear bumper when the hull lifts.
  const drive=new T.Group();drive.position.set(0,.5,-1.72);chassis.add(drive);
  const strut=new T.Mesh(new T.BoxGeometry(.07,.42,.09),new T.MeshStandardMaterial({color:0x42453c,roughness:.5,metalness:.4}));
  strut.position.y=-.21;drive.add(strut);
  const rudder=new T.Mesh(new T.BoxGeometry(.025,.24,.2),strut.material);rudder.position.set(0,-.33,-.13);drive.add(rudder);
  const screw=new T.Group();screw.position.set(0,-.38,.02);drive.add(screw);
  const blade=new T.Mesh(new T.BoxGeometry(.06,.19,.012),new T.MeshStandardMaterial({color:0xc59a5c,roughness:.3,metalness:.7}));
  blade.position.y=.09;
  for(let i=0;i<3;i++){const arm=new T.Group();arm.rotation.z=i*Math.PI*2/3;const b=blade.clone();b.rotation.y=.5;arm.add(b);screw.add(arm)}
  screw.add(new T.Mesh(new T.SphereGeometry(.035,10,8),blade.material));
  let afloat,turning=0;
  const headlights=new T.SpotLight(0xffe4ab,0,22,.54,.54,1.2);
  headlights.position.set(0,1.12,1.82);headlights.target.position.set(0,-.90,14);
  chassis.add(headlights,headlights.target);
  const lamps=[-.60,.60].map(x=>{
    const lamp=headlamp();lamp.position.set(x,1.18,1.859);chassis.add(lamp);return lamp;
  });
  const lenses=assembly();
  for(const side of [-1,1]){
    for(let strip=0;strip<5;strip++){
      lenses.box(side*(.604+.028*strip),1.031,-1.655,.026,.064,.014,strip%2?0x961e0f:0xe43b26);
    }
  }
  const tail=lenses.mesh(new T.MeshLambertMaterial({vertexColors:true,emissive:0xff2a0b,emissiveIntensity:0}));
  tail.userData.noShadow=true;
  chassis.add(tail);
  // Working mirrors: each glass shows what a camera at the glass sees behind the car.
  // Render targets are created the first time someone sits in this Jeep.
  const mirrors=[[-1.029,1.51,.2535,.185,.135,-1],[1.029,1.51,.2535,.185,.135,1],[0,1.80,.2555,.29,.074,0]].map(([x,y,z,w,h,side])=>{
    // Facing back, the plane already reverses left and right as a mirror does.
    const geometry=new T.PlaneGeometry(w,h);
    const glass=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x6f7c80}));
    glass.position.set(x,y,z);glass.rotation.y=Math.PI;glass.userData.noShadow=true;chassis.add(glass);
    const eye=new T.Object3D(),aim=new T.Object3D();
    eye.position.set(x,y,z-.02);aim.position.set(x+side*1.2,y-(side?1.55:1.35),z-8);chassis.add(eye,aim);
    return {glass,eye,aim,size:[Math.round(w*900),Math.round(h*900)],target:null};
  });
  function mirrorTarget(m){
    if(!m.target){
      m.target=new T.WebGLRenderTarget(...m.size,{samples:2});m.target.texture.colorSpace=T.SRGBColorSpace;
      m.glass.material.map=m.target.texture;m.glass.material.color.setHex(0xd8e0e2);m.glass.material.needsUpdate=true;
    }
    return m.target;
  }
  // Hands hold the rim at ten and two and turn with it, sliding once the wheel passes a quarter turn.
  function grip(index,out,turn=steering.rotation.z){
    const a=(index?Math.PI/6:Math.PI*5/6)+T.MathUtils.clamp(turn,-1.1,1.1);
    return column.localToWorld(out.set(.183*Math.cos(a),.183*Math.sin(a),-.02));
  }
  return {root,grip,mirrors,mirrorTarget,update(v,darkness,dt,tide,distance=0,range=19,local=false){
    const active=local||distance<30&&v.seats.some(Boolean);
    const close=distance<(chassis.visible?range+1:range-1)||active;
    root.visible=close||distance<90;
    chassis.visible=shade.visible=close;
    distant.visible=!close;
    if(!root.visible)return;
    const support=close||v.float>0||v.y<.4?axleContact(v,tide):null;
    if(support?.float>0 && !v.seats[0] && !v.recoiling){
      v.y=support.height;v.pitch=support.pitch;v.roll=support.roll;
      v.rise=support.rise;v.float=support.float;
    }
    root.position.set(v.x,v.y,v.z);root.rotation.set(v.pitch,v.heading,v.roll,"YXZ");
    if(!close){
      distant.castShadow=distance<32;
      return;
    }
    const lit=darkness>.05 && active;
    tail.material.emissiveIntensity=active&&v.braking?1.15:lit?.35*darkness:0;
    headlights.intensity=lit?34*darkness:0;lamps.forEach(lamp=>lamp.material.emissive.setHex(lit?0xffe1ab:0));headlights.visible=lit;
    steering.rotation.z=-v.steer*3.15;
    dial.rotation.z=2.33-Math.min(1,Math.abs(v.speed)*3.6/60)*4.66;
    const {floors,float:target}=support;
    afloat??=target;
    afloat+=(target-afloat)*(1-Math.exp(-dt*5));
    const fold=T.MathUtils.smoothstep(afloat,.05,.6),inflate=T.MathUtils.smoothstep(afloat,.3,.9);
    wheels.forEach(({pivot,fold:hinge,wheel,collar,side},i)=>{
      const [x,z]=axles[i];
      const plane=v.y+x*Math.sin(v.roll)-z*Math.sin(v.pitch);
      pivot.position.y=.42+T.MathUtils.clamp(floors[i]-plane,-.17,.17)*(1-fold)+.06*fold;
      pivot.position.x=x+side*.2*fold;
      pivot.rotation.y=i<2?v.steer*(1-fold):0;
      hinge.rotation.z=-side*fold*Math.PI/2;
      wheel.rotation.x=v.phase*(1-fold);
      collar.visible=inflate>.01;
      collar.scale.setScalar(.82+.18*inflate);
      collar.rotation.x=inflate*.6;
    });
    drive.visible=fold>.02;drive.rotation.x=(1-fold)*-1.4;
    turning+=(Math.abs(v.throttle||0)*(v.throttle<0?-1:1)*fold*28-turning)*(1-Math.exp(-dt*6));
    screw.rotation.z+=turning*dt;
    rudder.rotation.y=-v.steer*1.2*fold;
  }};
}

// Seat and cockpit are rigid points on the sprung chassis, including on a side slope.
const seatMatrix=new T.Matrix4(),frame=new T.Matrix4();
const mountPosition=new T.Vector3(),mountRotation=new T.Quaternion(),mountScale=new T.Vector3();
function seatExplorer(actor,chassis,seat,weight=1){
  if(weight<=0)return;
  chassis.updateWorldMatrix(true,false);
  actor.parent.updateWorldMatrix(true,false);
  seatMatrix.makeTranslation(seat===0?-.43:.43,.39,.17);
  frame.copy(actor.parent.matrixWorld).invert().multiply(chassis.matrixWorld).multiply(seatMatrix);
  frame.decompose(mountPosition,mountRotation,mountScale);
  actor.position.lerp(mountPosition,weight);actor.quaternion.slerp(mountRotation,weight);actor.scale.lerp(mountScale,weight);
}

const contactPoint=new T.Vector3();
export function poseJeepOccupant(actor,truck,seat,progress=1){
  const chassis=truck.root,side=seat===0?-1:1;
  seatExplorer(actor.root,chassis,seat,phase(progress,.78,1));
  if(progress>0 && progress<1){
    const brace=phase(progress,.055,.28)*(1-phase(progress,.58,.85));
    actor.reachOar(seat,chassis.localToWorld(contactPoint.set(side*.91,1.45,.195)),brace);
    // The leading boot takes weight on the running board, then clears the sill.
    const over=phase(progress,.48,.74);
    const leadingX=side*(1.045*(1-over)+.29*over);
    const leadingY=.50+.35*over+.37*Math.sin(over*Math.PI);
    actor.reachFoot(1-seat,chassis.localToWorld(contactPoint.set(leadingX,leadingY,-.10+.22*over)),
      phase(progress,.06,.27)*(1-phase(progress,.76,.96)));
    // Bring the outside boot in after the body has risen, then release into the seated clip.
    const follow=phase(progress,.43,.87);
    actor.reachFoot(seat,chassis.localToWorld(contactPoint.set(side*(1.38-.78*follow),
      .16+.69*follow+.53*Math.sin(follow*Math.PI),-.19+.29*follow)),
      phase(progress,.12,.30)*(1-phase(progress,.83,1)));
  }
  if(seat===0){
    const gripWeight=phase(progress,.73,.98);
    if(gripWeight>0)for(let i=0;i<2;i++)actor.reachHand(i,truck.grip(i,contactPoint),false,gripWeight);
  }
}
