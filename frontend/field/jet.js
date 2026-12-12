import * as T from "three";
import { assembly } from "./assembly.js";
import { course } from "./places.js";
import { ground } from "./island.js";
import { gearHeight, rollAngle } from "./flight.js";

const vermilion=0xbf4227, shadow=0x813022, ivory=0xf3deaf, amber=0xe99d39;
const brass=0xbb8145, rim=0xf6bd66, leather=0x5c3524, ink=0x243834, slate=0x405752;
const belly=0xc19468, rubber=0x292421;
export const wingtip={x:2.51, y:.145, z:-.69};

// Chord, incidence and dihedral vary across the span. The camber peaks
// ahead of the midpoint, giving both the leading and trailing edges volume.
function wing(a,side,rows) {
  a.shell(rows,20,([span,y,front,rear,thickness,color],angle)=>{
    const t=(1-Math.cos(angle))*.5;
    const height=thickness*Math.sin(angle)*(1.35-.91*t);
    const edge=t>.91?new T.Color(color).multiplyScalar(.73):color;
    return [side*span,y+height+.025*t,front+(rear-front)*t,edge];
  },side>0);
}

function tail(a,side) {
  wing(a,side,[
    [.08,.13,-1.03,-2.22,.061,vermilion],
    [.7,.18,-1.42,-2.23,.049,vermilion],
    [.71,.18,-1.425,-2.23,.049,ivory],
    [.83,.19,-1.49,-2.21,.043,ivory],
    [.84,.19,-1.495,-2.21,.043,vermilion],
    [1.05,.22,-1.64,-2.16,.038,vermilion],
    [1.16,.235,-1.78,-2.09,.031,vermilion],
    [1.2,.247,-1.92,-1.97,.005,amber],
  ]);
  // Two short, outward-canted rudders with rounded caps.
  a.shell([
    [.12,-.97,-2.06,.071,shadow],[.48,-1.38,-2.13,.062,vermilion],
    [.68,-1.49,-2.16,.052,vermilion],[.69,-1.50,-2.16,.052,ivory],
    [.79,-1.56,-2.16,.047,ivory],[.80,-1.57,-2.16,.046,vermilion],
    [.94,-1.68,-2.13,.038,vermilion],[1,-1.78,-2.07,.029,amber],
    [1.017,-1.89,-1.97,.008,amber]
  ],16,([y,front,rear,width,c],angle)=>[
    side*(.839+y*.265)+width*Math.cos(angle),y,
    (front+rear)*.5+(front-rear)*.5*Math.sin(angle),c
  ],true);
  a.rod([side*.97,.5,-2.02],[side*1.09,.96,-2.04],.008,leather);
}

function powerplant(a,side) {
  const x=side*.521;
  const sections=[
    [-2.42,.195,ink],[-2.39,.214,ink],[-2.38,.217,brass],
    [-2.31,.225,brass],[-2.3,.226,ink],[-2.15,.243,slate],
    [-2.14,.247,rim],[-2.09,.25,rim],[-2.08,.251,vermilion],
    [-1.3,.287,vermilion],
    [-.84,.325,vermilion],[-.2,.34,shadow],[.28,.325,vermilion],
    [.48,.31,vermilion],[.49,.313,ivory],[.62,.30,ivory],
    [.63,.3,vermilion],[.79,.267,vermilion],[.80,.265,brass],
    [.84,.25,rim],[.85,.207,brass],[.81,.19,ink]
  ];
  a.shell(sections,20,([z,r,c],angle)=>[
    x+r*Math.cos(angle),-.05+r*Math.sin(angle),z,c
  ]);
  a.rod([x,-.07,.76],[x,-.07,.815],.196,0x152320,.194,16);
  a.oval(x,-.07,.835,.071,.071,.11,rim);
  for(let i=0;i<12;i++){
    const t=i*Math.PI/6, c=Math.cos(t),s=Math.sin(t);
    a.rod([x+.075*c,-.07+.075*s,.819],[x+.18*c,-.07+.18*s,.819],.008,slate);
    a.rod([x+.204*c,-.05+.204*s,-2.40],[x+.246*c,-.05+.246*s,-2.15],.012,brass);
  }
  a.rod([x,-.05,-2.408],[x,-.05,-2.36],.204,0x241f1b,.204,20);
  a.loop(x,-.05,-2.425,.2,.016,brass);
  for(let i=0;i<5;i++){
    const z=-.54-i*.106;
    a.rod([x-.102,.256+.03*(z+.54),z],[x+.102,.256+.03*(z+.54),z],.019,ink,.019,6);
  }
}

function airframe() {
  const a=assembly();
  a.shell([
    [-2.31,.16,.016,.014,brass],[-2.25,.16,.135,.127,vermilion],
    [-2.08,.17,.185,.172,vermilion],[-1.96,.16,.19,.19,ivory],
    [-1.8,.155,.205,.208,ivory],[-1.79,.155,.206,.209,vermilion],
    [-1.22,.124,.267,.276,vermilion],[-.6,.061,.36,.355,vermilion],
    [.08,.028,.442,.427,vermilion],[.84,.021,.469,.454,vermilion],
    [1.34,.012,.405,.406,vermilion],[1.64,.01,.341,.355,vermilion],
    [1.65,.01,.341,.355,ivory],[1.84,.004,.296,.31,ivory],
    [1.85,.003,.296,.31,vermilion],[2.14,-.004,.214,.237,vermilion],
    [2.32,-.01,.14,.16,vermilion],[2.37,-.013,.097,.116,brass],
    [2.412,-.014,.014,.016,rim]
  ],24,([z,y,w,h,c],angle)=>{
    const dy=Math.sin(angle);
    return [w*Math.cos(angle),y+dy*h,z,dy<-.26?belly:dy<-.1?ink:c];
  });
  for(const side of [-1,1]) {
    wing(a,side,[
      [.18,.048,1.29,-1.11,.13,shadow],
      [.68,.005,.71,-1.046,.108,vermilion],
      [1.21,.008,.26,-.926,.086,vermilion],
      [1.56,.037,.038,-.902,.073,vermilion],
      [1.57,.038,.032,-.9,.073,ivory],
      [1.9,.084,-.138,-.888,.061,ivory],
      [1.91,.085,-.144,-.887,.06,ink],
      [1.96,.091,-.166,-.884,.059,ink],
      [1.97,.092,-.17,-.883,.058,ivory],
      [2.028,.098,-.2,-.878,.055,ivory],
      [2.04,.098,-.203,-.878,.055,vermilion],
      [2.32,.119,-.324,-.857,.043,vermilion],
      [2.46,.137,-.43,-.794,.036,vermilion],
      [2.53,.15,-.544,-.727,.022,amber],
      [2.554,.155,-.62,-.66,.004,amber]
    ]);
    a.rod([side*.93,.071,-.742],[side*1.51,.09,-.714],.011,leather);
    a.rod([side*1.55,.094,-.715],[side*2.35,.163,-.717],.008,leather);
    // Riveted leading edges and two short navigation lamps.
    for(let i=0;i<11;i++){
      const d=1+i*.12;
      a.oval(side*d,.10+Math.max(0,d-1.26)*.05,.22-(d-1)*.54,.013,.009,.013,rim,6);
    }
    a.oval(side*2.49,.159,-.607,.068,.052,.095,side<0?0xfc7031:0x83d6ac);
    tail(a,side);
    powerplant(a,side);
    // A compass star in the same brass and blue-green as the island instruments.
    const x=side*1.22, y=.11, z=-.27;
    a.rod([x,y-.018,z],[x,y,z],.24,ivory,.24,24);
    a.rod([x,y,z],[x,y+.004,z],.202,ink,.202,24);
    for(let k=0;k<4;k++){
      const t=Math.PI*.5*k;
      a.rod([x,y+.014,z],[x+.163*Math.sin(t),y+.014,z+.163*Math.cos(t)],.056,rim,.002,4);
    }
    a.oval(x,y+.043,z,.045,.014,.045,ivory,8);
  }
  // Landing doors follow the underside. A pair of keel skids protects
  // the folded struts; both show when the aircraft rolls over.
  for(const side of [-1,1]){
    a.oval(side*.52,-.371,-.29,.143,.041,.41,ink);
    a.oval(side*.52,-.389,-.29,.121,.031,.385,brass);
    a.rod([side*.159,-.342,-.28],[side*.159,-.406,.71],.017,leather);
    a.rod([side*.166,-.391,.72],[side*.166,-.299,1.67],.014,leather);
    for(let i=0;i<6;i++){
      const z=.25+i*.115;
      a.rod([side*.023,-.409,z],[side*.132,-.393,z],.015,slate);
    }
  }
  a.oval(0,-.355,1.42,.118,.061,.31,leather);
  a.oval(0,-.383,1.42,.096,.045,.282,belly);
  // Leather coaming, a pilot and a brass-framed canopy.
  a.oval(0,.345,.736,.39,.178,.886,leather,20);
  a.oval(0,.401,.736,.371,.142,.812,rim,18);
  a.oval(0,.431,.736,.351,.135,.784,ink,18);
  a.oval(0,.555,.549,.218,.209,.206,0x88542e,14);
  a.oval(0,.638,.549,.225,.174,.213,amber,14);
  a.loop(0,.63,.549,.214,.019,leather,Math.PI/2,0,16);
  for(const side of [-1,1]){
    a.oval(side*.215,.595,.554,.045,.096,.085,leather);
    a.oval(side*.242,.595,.554,.032,.063,.067,brass);
  }
  for(const z of [.35,1.11]){
    const r=Math.sqrt(1-((z-.735)/.805)**2);
    for(let j=0;j<12;j++){
      const p=t=>[.35*r*Math.cos(t),.427+.464*r*Math.sin(t),z];
      a.rod(p(j*Math.PI/12),p((j+1)*Math.PI/12),.019,brass);
    }
  }
  a.rod([0,.385,-.85],[0,.719,-1.05],.026,ink,.012);
  a.loop(0,.481,-1.59,.052,.015,rim,0,Math.PI/2);
  const hull=a.mesh(new T.MeshPhongMaterial({vertexColors:true,shininess:25,specular:0x56493c}));
  const glass=new T.Mesh(new T.SphereGeometry(1,28,16,0,Math.PI*2,0,Math.PI/2),
    new T.MeshPhongMaterial({color:0x326b73,emissive:0x092a2c,specular:0xfff3d4,
      shininess:52,transparent:true,opacity:.63,depthWrite:false}));
  glass.position.set(0,.427,.735);
  glass.scale.set(.35,.464,.805);
  glass.renderOrder=4;
  const root=new T.Group();
  root.add(hull,glass);
  return root;
}

function undercarriage(){
  const a=assembly();
  for(const [x,z] of [[0,1.42],[-.61,-.63],[.61,-.63]]){
    const y=-gearHeight+.235;
    a.rod([x*.77,-.19,z+.143],[x,y,z],.042,slate);
    a.rod([x*.77,-.19,z+.143],[x*.9,y+.095,z+.054],.054,brass);
    a.loop(x,y,z,.137,.046,rubber,0,Math.PI/2,16);
    a.rod([x-.039,y,z],[x+.039,y,z],.107,brass,.107,14);
  }
  return a.mesh();
}

function turbines() {
  const a=assembly();
  for(const x of [-.521,.521]){
    a.loop(x,-.05,-2.43,.134,.024,0xff8c34);
    a.loop(x,-.05,-2.43,.087,.015,0xffc35f);
    a.oval(x,-.05,-2.432,.056,.056,.025,0xffeb9e);
  }
  const glow=a.mesh(new T.MeshBasicMaterial({vertexColors:true,fog:false}));
  glow.userData.noShadow=true;
  glow.castShadow=false;
  const root=new T.Group();
  root.add(glow);
  // Taper the translucent wake to nothing, without hard cone edges.
  const exhaust=new T.ShaderMaterial({
    uniforms:{clock:{value:0}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 point;
      void main(){
        point=vec2(position.x, -position.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 point;uniform float clock;
      void main(){
        float t=point.y;
        float wobble=.8+.2*sin(24.*t-clock*14.);
        float edge=1.-smoothstep(.0,.165,abs(point.x));
        vec3 c=mix(vec3(1.,.49,.15),vec3(.32,.85,.96),smoothstep(.02,.54,t));
        gl_FragColor=vec4(c,(.32+.68*edge)*wobble*(1.-t)*(1.-t));
      }`
  });
  const jet=new T.CylinderGeometry(.154,.077,1,14,1,true).rotateX(Math.PI/2).translate(0,0,-.5);
  for(const side of [-1,1]){
    const stream=new T.Mesh(jet,exhaust);
    stream.userData.noShadow=true;
    stream.position.set(side*.521,-.05,-2.45);
    root.add(stream);
  }
  return root;
}

export function createJet(){
  const root=airframe(), gear=undercarriage(), glow=turbines();
  root.add(gear,glow);
  function pose(model,p,heading,bank,pitch,gearDown,running) {
    model.position.set(p.x,p.y,p.z);
    model.rotation.set(-pitch,heading,bank,"YXZ");
    model.children[2].visible=gearDown;
    model.children[3].visible=running;
  }
  return {
    root,
    remoteModel:()=>root.clone(),
    remotePose(model,p) {
      model.visible=true;
      pose(model,p,p.facing,(p.bank||0)+(p.spinAngle||0),p.nose||0,p.gearDown,true);
    },
    update(s,t){
      const f=s.flight, pad=s.parked;
      root.visible=!!(pad || f&&!s.first);
      if(!root.visible)return;
      if(!f){
        pose(root,{...pad,y:ground(pad.x,pad.z)+gearHeight},course(pad,pad.house).bearing,0,0,true,false);
        return;
      }
      pose(root,s,s.yaw,f.bank+rollAngle(f),f.nose,f.gearDown,true);
      glow.children[0].material.color.setScalar(.66+f.speed*.045+.055*Math.sin(t*43));
      glow.children[1].material.uniforms.clock.value=t;
      glow.children[1].scale.z=glow.children[2].scale.z=.34+f.speed*.052;
    }
  };
}
