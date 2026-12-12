import * as T from "three";
import { assembly } from "./assembly.js";
import { campSeat, roomPoint } from "./places.js";
import { eating } from "./eating.js";

function marshmallow(bites){
  // Each bite carves a new scalloped edge. The exposed centre stays white
  // even if the outside has been over the fire for too long.
  const a=assembly(),top=.086-bites*.052;
  const rings=[[-.082,.002],[-.081,.039],[-.077,.054],[-.066,.062],
    [-.054,.063],[top-.031,.066],[top-.014,.063],[top-.003,.055],[top,.038],[top+.001,0]];
  a.shell(rings,24,([y,r],angle)=>{
    const end=T.MathUtils.smoothstep(y,top-.041,top);
    const gouge=bites?(.017+.008*Math.cos(angle*5)+.009*Math.sin(angle*2))*end:0;
    const w=r*(1+.035*Math.sin(5*angle+49*y)+.013*Math.cos(13*angle+14*y));
    return [Math.cos(angle)*w,y-gouge,Math.sin(angle)*w,bites&&y>=top-.003?0xffebe0:0xffffff];
  },true);
  return a.mesh().geometry;
}

let templates;
function tools(){
  if(templates)return templates;
  const a=assembly();
  a.rod([0,-.042,0],[0,.327,0],.017,0x966441,.014,8);
  a.rod([0,.318,0],[0,.824,0],.014,0xb58a62,.01,8);
  a.rod([0,.814,0],[0,.979,0],.01,0x694331,.005,7);
  a.rod([0,.039,0],[0,.189,0],.02,0x70412c,.019,8);
  for(let i=0;i<7;i++)a.loop(0,.043+i*.02,0,.019,.0025,0xc49a68,Math.PI/2,0,8);
  for(const y of [.29,.413,.638,.77]){
    a.rod([0,y,0],[.022,y+.02,0],.009,0x84512e,.004,6);
  }
  templates={stick:a.mesh(),sweets:[0,1,2].map(marshmallow)};
  return templates;
}

function toastMaterial(){
  const heat={value:0},char={value:0};
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{heat,scorch:char});
    shader.vertexShader="varying vec3 crust;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\ncrust=position;");
    shader.fragmentShader=`uniform float heat,scorch;
      varying vec3 crust;
      float crackle(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+32.7);return fract((p.y+p.x)*p.z);}
      float sugar(vec3 p){
        vec3 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec3 x=vec3(1.,0.,0.),y=x.zxy,z=x.yzx;
        return mix(mix(mix(crackle(i),crackle(i+x),f.x),mix(crackle(i+y),crackle(i+x+y),f.x),f.y),
          mix(mix(crackle(i+z),crackle(i+z+x),f.x),mix(crackle(i+y+z),crackle(i+x+y+z),f.x),f.y),f.z);
      }
    `+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec3 p=crust*95.;
      float blister=.5+.5*sin(p.x+sin(p.y*1.41)+3.1*cos(p.z*.58))*cos(p.y*.93-p.z);
      float grain=sugar(p*6.5)-.5;
      float spots=heat*(.53+.46*blister+.39*grain);
      float brown=smoothstep(.16,.84,spots);
      vec3 baked=mix(vec3(1.,.917,.753),vec3(.79,.316,.065),brown);
      baked=mix(baked,vec3(.118,.035,.012),smoothstep(.59,1.26,spots+scorch*.52));
      float filling=1.-smoothstep(.81,.989,diffuseColor.b);
      diffuseColor.rgb=mix(baked,vec3(1.,.91,.795),filling)*(1.+.1*grain);
    `);
  };
  return {mat,heat,char};
}

const up=new T.Vector3(0,1,0),upright=new T.Quaternion().setFromEuler(new T.Euler(.12,0,-.38));
export function campSkewer(root){
  const group=new T.Group(),{stick,sweets}=tools(),{mat,heat,char}=toastMaterial();
  const rod=stick.clone(),sweet=new T.Mesh(sweets[0],mat);
  sweet.castShadow=sweet.receiveShadow=true;
  const grip=new T.Object3D(),palm=new T.Object3D();
  group.add(rod,sweet,grip,palm);root.add(group);
  const mouth=new T.Vector3(),point=new T.Vector3(),tip=new T.Vector3(),axis=new T.Vector3();
  const carry=new T.Vector3(),pinch=new T.Vector3();

  function hold(s,t,actor){
    if(!s.camp)return;
    const pose=eating(s.camp,t);
    const {lift,away,push,hand,rest,taken}=pose;
    actor.taste(pose);
    root.updateWorldMatrix(true,false);
    root.worldToLocal(actor.mouth(mouth));
    const [east,north]=roomPoint(campSeat,s.x,s.z);
    const x=east*1.13,z=north-.5;
    const sway=Math.sin((t-s.camp.start)*1.946);
    // Trace a small arc through the warm air. The hand slides up the wood
    // as the other palm closes around the toasted end, clear of the face.
    grip.position.set(x-.267,1.024+sway*.022,z-1.164);
    grip.position.lerp(point.set(x-.204,1.132,z-1.1),lift);
    grip.position.lerp(point.set(x-.32,.868,z-1.159),away);
    axis.set(.232-.56*x+.069*sway,-.154+.039*sway,1).normalize();
    axis.lerp(point.set(.369,.12,.066).normalize(),lift).normalize();
    axis.lerp(point.set(.031,-.39,.93).normalize(),away).normalize();
    const choke=.21+.36*lift*(1-away);
    rod.quaternion.setFromUnitVectors(up,axis);
    rod.rotateY(.78*Math.sin(t*1.35));
    rod.position.copy(grip.position).addScaledVector(axis,-choke);
    tip.copy(rod.position).addScaledVector(axis,.958);
    heat.value=pose.roast;char.value=pose.burn;
    sweet.visible=taken<sweets.length;
    const level=Math.min(2,taken);
    sweet.geometry=sweets[level];
    sweet.scale.setScalar(1+.078*pose.roast-.051*pose.burn);

    // Hold at the cheek between bites and bring the very edge to the lips.
    // The sticky centre is progressively exposed, never the end of the wood.
    carry.copy(mouth).add(point.set(.176,-.162,.236));
    pinch.copy(mouth).add(point.set(.031,-.049+pose.regrip*.033,.043));
    carry.lerp(pinch,push);
    sweet.position.copy(tip).lerp(carry,hand);
    sweet.position.y+=.057*Math.sin(Math.PI*hand);
    sweet.quaternion.slerpQuaternions(rod.quaternion,upright,hand);
    palm.position.set(x+.331,.884,z-1.187);
    point.copy(sweet.position);
    point.x+=.053;point.y-=.045;point.z-=.013;
    palm.position.lerp(point,pose.pinch*(1-rest));
    actor.reachHand(0,grip.getWorldPosition(point));
    actor.reachHand(1,palm.getWorldPosition(point));
  }
  return {root:group,rod,sweet,grip,palm,hold,dispose(){group.removeFromParent();mat.dispose()}};
}
