import {DetailGroup} from "./globe.js";
import * as T from "three";
import { assembly } from "./assembly.js";
import { crankLength, forkOffset, wheelbase, wheelRadius, tyreTube, parkCycle } from "./cycling.js";

const dark=0x252e2d, silver=0xbfc6bd, cream=0xffebba, leather=0x824830, brass=0xd7a55a;
const axle=wheelbase/2, hub=wheelRadius, chainY=.463, chainZ=-.022;
const arc=Math.PI/2;
export const riderLookDown=.202;

// Use the same endpoints for the handlebar and the rider's palms.
const gripRoots=[-1,1].map(side=>new T.Vector3(side*.176,1.171,-.364));
const gripEnds=[-1,1].map(side=>new T.Vector3(side*.326,1.195,-.507));
const grips=gripRoots.map((v,i)=>v.clone().lerp(gripEnds[i],.5).add(new T.Vector3(0,0,forkOffset)));

function wheel(){
  const a=assembly();
  a.loop(0,0,0,hub-tyreTube,tyreTube,dark,0,arc,36);
  a.loop(0,0,0,.285,.016,silver,0,arc,32);
  a.rod([-.089,0,0],[.089,0,0],.034,dark);
  for(const side of [-1,1]){
    a.loop(side*.037,0,0,.307,.0058,cream,0,arc,32);
    a.rod([side*.054,0,0],[side*.07,0,0],.044,brass);
    for(let i=0;i<10;i++){
      const u=Math.PI*(i*.2+side*.05),c=Math.cos(u),s=Math.sin(u);
      a.rod([side*.055,c*.024,s*.024],[0,c*.287,s*.287],.0036,silver,.0028,3);
    }
  }
  for(const sign of [-1,1])a.box(0,sign*.241,0,.021,.046,.095,0xf3ad45);
  return a.mesh();
}

function mudguard(a,x,y,z,from,to,color){
  const start=i=>[x,y+Math.cos(i)*.397,z+Math.sin(i)*.397];
  const stations=Array.from({length:15},(_,i)=>from+i/14*(to-from));
  a.shell(stations,8,(u,r)=>{
    const [dx,dy,dz]=start(u),depth=.014*Math.sin(r);
    return [dx+.061*Math.cos(r),dy+Math.cos(u)*depth,dz+Math.sin(u)*depth,color];
  });
  for(const side of [-1,1]){
    const [,b,c]=start(from+.12);
    a.rod([side*.073,y,z],[side*.055,b,c],.007,silver);
  }
}

function frame(paint){
  const a=assembly(),bottom=[0,chainY,chainZ],seat=[0,.661,-.175];
  const head=[0,.883,.396],fork=[0,.712,.45];
  a.rod(bottom,seat,.037,paint,.033);
  a.rod(bottom,fork,.047,paint,.042);
  a.rod([0,.603,-.134],head,.032,paint);
  a.rod(fork,[0,.965,.37],.047,paint);
  a.rod([0,.511,.071],[0,.571,.184],.046,cream);
  a.rod([0,.58,.2],[0,.595,.229],.046,cream);
  a.rod([0,.657,-.032],[0,.741,.128],.034,cream);
  a.rod([0,.918,.386],[0,.953,.374],.05,brass);
  a.rod([0,.607,-.124],[0,.7,-.187],.024,silver);
  a.rod([0,.602,-.119],[0,.643,-.146],.039,dark);
  a.oval(0,.679,-.202,.142,.054,.132,leather);
  a.oval(0,.685,-.096,.068,.033,.12,leather);
  a.rod([-.14,chainY,chainZ],[.14,chainY,chainZ],.055,silver);
  for(const side of [-1,1]){
    const rear=[side*.092,hub,-axle];
    a.rod(bottom,rear,.026,paint,.019);
    a.rod([0,.638,-.151],rear,.023,paint,.017);
    a.rod(rear,[side*.092,.809,-.75],.009,silver);
    a.rod(rear,[side*.092,.809,-.45],.009,silver);
    a.rod([side*.09,.803,-.81],[side*.09,.803,-.39],.014,dark);
    // Rolled canvas panniers contain the expanding pontoons.
    a.box(side*.152,.677,-.62,.148,.244,.326,0x9c754a);
    a.box(side*.154,.788,-.622,.161,.054,.35,0xb8945f);
    for(const z of [-.72,-.525]){
      a.box(side*.236,.687,z,.013,.232,.034,leather);
      a.box(side*.237,.699,z,.018,.046,.052,brass);
    }
    a.oval(side*.092,.702,-.272,.012,.013,.012,brass,6);
  }
  for(const z of [-.765,-.669,-.573,-.477])a.box(0,.818,z,.204,.026,.072,0xc59962);
  a.rod([.114,hub,-axle],[.114,chainY,chainZ],.018,dark);
  a.loop(.105,hub,-axle,.072,.013,dark,0,arc,18);
  for(const sign of [-1,1])a.rod([.115,hub+sign*.075,-axle],[.115,chainY+sign*.119,chainZ],.008,dark);
  mudguard(a,0,hub,-axle,-1.51,.89,paint);
  a.box(0,.716,-.837,.112,.065,.045,0xc63f31);
  return a.mesh();
}

function steering(paint){
  const a=assembly();
  for(const side of [-1,1]){
    a.rod([0,.762,-.158],[side*.09,.64,-.103],.032,paint);
    a.rod([side*.09,.64,-.103],[side*.09,hub,0],.026,paint,.018);
    a.rod([0,1.115,-.25],[side*.176,1.171,-.364],.017,silver);
    const i=side===1?1:0,base=gripRoots[i],end=gripEnds[i];
    const at=t=>base.clone().lerp(end,t).toArray();
    a.rod(at(0),at(1),.026,leather,.026,12);
    for(const t of [.17,.22,.88,.93])a.rod(at(t),at(t+.021),.0266,0x613420,.0266,10);
    a.rod(at(.978),at(1.016),.027,brass,.028,12);
    a.rod(at(1.016),at(1.04),.024,dark,.022,12);
    a.rod([side*.18,1.17,-.36],[side*.325,1.153,-.417],.01,dark);
    a.rod([side*.167,1.168,-.356],[side*.191,1.174,-.376],.029,brass);
    a.rod([side*.176,1.17,-.364],[side*.137,.963,-.057],.005,dark);
    a.rod([side*.137,.963,-.057],[side*.042,.743,-.14],.005,dark);
  }
  a.rod([0,.9,-.19],[0,1.115,-.25],.024,silver);
  a.rod([0,1.115,-.267],[0,1.115,-.233],.036,paint,.036,12);
  a.rod([0,1.14,-.25],[0,1.154,-.25],.012,silver,.012,6);
  a.rod([-.162,1.18,-.36],[-.162,1.199,-.36],.039,dark,.04,14);
  a.oval(-.162,1.2,-.36,.043,.032,.043,brass,14);
  a.rod([-.162,1.227,-.36],[-.162,1.235,-.36],.009,0x936639);
  a.rod([-.159,1.192,-.387],[-.116,1.192,-.404],.008,dark);
  a.oval(-.116,1.195,-.404,.012,.008,.01,leather,7);
  a.rod([0,.924,-.18],[0,.924,-.016],.071,dark,.084);
  a.rod([0,.924,-.019],[0,.924,.002],.082,brass);
  a.oval(0,.924,.003,.067,.067,.027,0xffedb3);
  mudguard(a,0,hub,0,-1.17,.83,paint);
  return a.mesh();
}

function pontoon(){
  const a=assembly();
  const sections=[[-1.03,.08],[-.975,.56],[-.84,.9],[-.67,1],[.58,1],[.83,.83],[.996,.47],[1.11,.03]];
  a.shell(sections,12,([z,r],angle)=>{
    const h=Math.sin(angle);
    return [.148*r*Math.cos(angle),.16*r*h+Math.max(0,z-.49)**2*.48,z,h>.25?cream:h>-.25?0xc96b3e:0x475c5a];
  });
  for(const z of [-.47,.38]){
    a.loop(0,0,z,.155,.017,dark,0,0,14);
    a.rod([0,0,z],[0,.18,z],.02,brass);
  }
  return a.mesh();
}

function crank(){
  const a=assembly();
  a.loop(.12,0,0,.113,.012,silver,0,arc);
  for(let i=0;i<5;i++){
    const u=i*Math.PI*.4;
    a.rod([.12,0,0],[.12,.111*Math.sin(u),.111*Math.cos(u)],.014,silver);
  }
  for(const side of [-1,1]){
    a.rod([side*.136,0,0],[side*.136,side*crankLength,0],.02,dark,.013);
    a.rod([side*.135,side*crankLength,0],[side*.22,side*crankLength,0],.013,silver);
  }
  return a.mesh();
}

// Two small contact shadows in one translucent quad. Counter the lean
// around the tyre line so the shadow stays on the path as the rider banks.
function contactShade(){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    uniforms:{front:{value:new T.Vector2(0,axle)},rear:{value:new T.Vector2(0,-axle)}},
    vertexShader:`
      varying vec2 floorPoint;
      void main(){
        floorPoint=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 floorPoint;
      uniform vec2 front,rear;
      void main(){
        vec2 a=(floorPoint-front)*vec2(9.,5.);
        vec2 b=(floorPoint-rear)*vec2(9.,5.);
        vec2 p=floorPoint*vec2(3.65,1.73);
        float shade=.53*(exp(-dot(a,a))+exp(-dot(b,b)))+.18*exp(-dot(p,p));
        gl_FragColor=vec4(.073,.052,.044,shade);
      }`
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(1.1,2.08).rotateX(-arc),material);
  mesh.userData.noShadow=true;
  mesh.position.y=.027;
  return mesh;
}

export function bicycle(spec){
  const root=new DetailGroup(),fork=new T.Group();
  fork.position.z=axle-forkOffset;
  const bars=steering(spec.paint);bars.position.z=forkOffset;
  root.add(frame(spec.paint),fork);fork.add(bars);
  const stand=assembly();
  stand.rod([-.033,0,0],[.033,0,0],.022,silver);
  stand.rod([0,0,0],[-.162,-.383,-.067],.014,dark,.01);
  stand.box(-.162,-.385,-.067,.075,.018,.052,dark);
  const prop=stand.mesh();
  prop.position.set(-.084,.398,-.181);
  root.add(prop);
  const rear=wheel(),front=rear.clone(),contact=contactShade();
  root.add(contact);
  rear.position.set(0,hub,-axle);root.add(rear);
  front.position.set(0,hub,forkOffset);fork.add(front);
  const blades=assembly();
  for(let i=0;i<10;i++){
    const angle=i*Math.PI/5;
    blades.box(0,.287*Math.cos(angle),.287*Math.sin(angle),.236,.116,.015,0x497f79,angle);
  }
  const paddles=blades.mesh();
  rear.add(paddles);
  const drive=crank();drive.position.set(0,chainY,chainZ);root.add(drive);
  const arms=assembly(),step=assembly();
  for(const z of [-.47,.38])arms.rod([-.525,.41,z],[.525,.41,z],.021,silver);
  const stays=arms.mesh();root.add(stays);
  step.box(0,0,0,.122,.027,.105,dark);
  step.box(0,0,-.054,.091,.014,.006,0xe9a346);
  const pedal=step.mesh(),float=pontoon();
  const pedals=[pedal,pedal.clone()],floats=[float,float.clone()];
  root.add(...pedals,...floats);

  let support=0;
  function update(v,time,dt,distance){
    if(v.seats[0]===null && v.float>0)parkCycle(v,time);
    const wet=T.MathUtils.smoothstep(v.float,.03,.92);
    const stop=(1-wet)*(1-T.MathUtils.smoothstep(Math.abs(v.speed),.01,1.81));
    support=T.MathUtils.damp(support,stop,17,dt);
    root.position.set(v.x,v.y,v.z);
    root.rotation.set(v.pitch,v.heading,v.roll,"YXZ");
    const folded=wet>0||v.seats[0]!==null;
    prop.rotation.x=T.MathUtils.damp(prop.rotation.x,folded?1.29:0,18,dt);
    prop.visible=distance<17&&prop.rotation.x<1.28;
    fork.rotation.y=v.steer;
    contact.visible=distance<13&&wet<.05;
    if(contact.visible){
      contact.rotation.z=-v.roll;
      contact.material.uniforms.front.value.set(forkOffset*Math.sin(v.steer),axle+forkOffset*(Math.cos(v.steer)-1));
    }
    rear.rotation.x=front.rotation.x=v.phase;
    drive.rotation.x=v.crank;
    paddles.visible=wet>.04;paddles.scale.x=wet;
    stays.visible=wet>.01;stays.scale.x=wet;
    for(let i=0;i<2;i++){
      const side=i?1:-1, f=floats[i];
      pedals[i].position.set(side*.189,chainY+side*crankLength*Math.cos(v.crank),chainZ+side*crankLength*Math.sin(v.crank));
      f.visible=wet>.01;
      f.position.set(side*(.186+.34*wet),.605-.365*wet,-.58*(1-wet));
      f.scale.set(wet,wet,wet);
    }
  }
  return {root,update,fork,pedals,get support(){return support}};
}

const target=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3();
const forearm=new T.Vector3(),gripAxis=new T.Vector3(),palmUp=new T.Vector3();
const mount=new T.Matrix4(),frameMatrix=new T.Matrix4(),foot=new T.Vector3();
export function poseCyclist(actor,model,weight,viewPitch){
  if(weight<=0)return;
  const root=actor.root,bike=model.root;
  bike.updateWorldMatrix(true,false);root.parent.updateWorldMatrix(true,false);
  // Sit_Chair_Idle places the hips .50 m above and .37 m behind the rig origin.
  // Slide just ahead of the saddle and put a boot down as the bike
  // stops. In deep water the floats support both feet on the pedals.
  const stand=model.support;
  mount.makeTranslation(-.17*stand,.233-.306*stand,.208+.194*stand);
  frameMatrix.copy(root.parent.matrixWorld).invert().multiply(bike.matrixWorld).multiply(mount);
  frameMatrix.decompose(target,rotation,scale);
  root.position.lerp(target,weight);
  root.quaternion.slerp(rotation,weight);
  for(let i=0;i<2;i++){
    const side=i?1:-1;
    model.fork.localToWorld(target.copy(grips[i]));
    if(viewPitch===undefined){
      actor.reachHand(i,target,true,weight);
    }else{
      const h=bike.rotation.y,angle=viewPitch+riderLookDown;
      const back=.281*Math.cos(angle)+.256*Math.sin(angle);
      const drop=.256*Math.cos(angle)-.281*Math.sin(angle);
      const outward=side*.17;
      forearm.set(outward*Math.cos(h)-back*Math.sin(h),-drop,outward*Math.sin(h)+back*Math.cos(h));
      palmUp.set(-Math.sin(h)*Math.sin(angle),Math.cos(angle),Math.cos(h)*Math.sin(angle));
      gripAxis.subVectors(gripRoots[i],gripEnds[i]).multiplyScalar(side).transformDirection(model.fork.matrixWorld);
      actor.viewGrip(i,target,forearm,gripAxis,palmUp,weight);
    }
    model.pedals[i].localToWorld(target.set(0,.165,-.064));
    if(!i&&stand>0){
      bike.localToWorld(foot.set(-.396,.158,-.016));
      target.lerp(foot,stand);
    }
    actor.reachFoot(i,target,weight,true);
  }
}
