import {seatTurn} from "./fleet.js";
import {cabinPose} from "./jet-transfer.js";
import {portrait} from "./portrait.js";
import {expression,facialPose} from "./expression.js";
import { cast } from "./cast.js";
import {advanceGait} from "./gait.js";
import {seatBlend,jeepSit,phase} from "./actions.js";
import {clone as cloneRig} from "three/addons/utils/SkeletonUtils.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {fieldPack,fieldShirt,fieldHands,trailHat,faceDetails,hikingBoot} from "./expedition-gear.js";
import {tailor,armView} from "./costume.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import explorerUrl from "./assets/explorer.glb?url";

// Kay Lousberg's CC0 KayKit Adventurers rogue, stripped to its travelling clothes
// and locomotion clips. Swim cycles are authored in anatomical directions below.
// https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0
const strokes = [
  // Time, upper arm, forearm, thigh and shin directions, in body coordinates.
  [
    0,
    [0.2, 0.96, 0.05],
    [0.04, 0.99, 0.06],
    [0.1, -1, 0.02],
    [0.09, -1, -0.06],
  ],
  [
    0.23,
    [0.86, 0.42, 0.26],
    [0.52, 0.77, 0.36],
    [0.08, -1, 0.03],
    [0.08, -1, -0.08],
  ],
  [
    0.42,
    [0.78, -0.32, 0.53],
    [-0.55, 0.32, 0.77],
    [0.38, -0.77, 0.51],
    [0.46, 0.18, -0.87],
  ],
  [
    0.57,
    [0.38, 0.16, 0.91],
    [-0.28, 0.94, 0.19],
    [0.53, -0.66, 0.47],
    [0.57, 0.25, -0.79],
  ],
  [
    0.73,
    [0.23, 0.96, 0.13],
    [-0.12, 0.99, 0.12],
    [0.59, -0.78, 0.04],
    [0.7, -0.68, -0.21],
  ],
  [
    0.88,
    [0.19, 0.98, 0.06],
    [0.03, 0.99, 0.05],
    [0.14, -0.98, -0.08],
    [0.18, -0.98, -0.07],
  ],
  [
    1,
    [0.2, 0.96, 0.05],
    [0.04, 0.99, 0.06],
    [0.1, -1, 0.02],
    [0.09, -1, -0.06],
  ],
];

function waterClip(model, tread) {
  const bones = [],
    times = [],
    duration = tread ? 2.3 : 1.72;
  for (const side of ["l", "r"])
    for (const name of ["upperarm", "lowerarm", "upperleg", "lowerleg"]) {
      const bone = model.getObjectByName(name + side);
      bones.push({
        bone,
        rest: bone.quaternion.clone(),
        absolute: bone.getWorldQuaternion(new T.Quaternion()),
        values: [],
      });
    }
  for (let k = 0; k <= 48; k++) {
    const u = k / 48,
      p = u * 2 * Math.PI;
    const i = strokes.findIndex((row) => row[0] >= u && row[0] > 0);
    const a = strokes[i - 1],
      b = strokes[i],
      t = T.MathUtils.smoothstep(u, a[0], b[0]);
    times.push(u * duration);
    for (let j = 0; j < bones.length; j++) {
      const side = j < 4 ? 1 : -1,
        part = j % 4,
        { bone, absolute, values } = bones[j];
      const dir = new T.Vector3()
        .fromArray(a[part + 1])
        .lerp(new T.Vector3().fromArray(b[part + 1]), t);
      if (tread) {
        const kick = Math.sin(p + (side * Math.PI) / 2);
        dir.fromArray(
          [
            [0.82, -0.38, 0.26 * Math.cos(p)],
            [0.6 + 0.33 * Math.cos(p), -0.22, 0.72 * Math.sin(p)],
            [0.23, -0.9, 0.33 * kick],
            [0.33, -0.62, -0.55 + 0.38 * kick],
          ][part],
        );
      }
      dir.x *= side;
      dir.normalize();
      const bindAxis = new T.Vector3(0, 1, 0).applyQuaternion(absolute);
      const aimed = new T.Quaternion()
        .setFromUnitVectors(bindAxis, dir)
        .multiply(absolute);
      bone.quaternion.copy(
        bone.parent
          .getWorldQuaternion(new T.Quaternion())
          .invert()
          .multiply(aimed),
      );
      values.push(...bone.quaternion.toArray());
    }
  }
  for (const { bone, rest } of bones) bone.quaternion.copy(rest);
  return new T.AnimationClip(
    tread ? "Tread" : "Breaststroke",
    duration,
    bones.map(
      ({ bone, values }) =>
        new T.QuaternionKeyframeTrack(bone.name + ".quaternion", times, values),
    ),
  );
}

// Four explorers on one rig: same height, stride and physics, different people.
function outfit(scene,look) {
  for (const name of ["Head", "Cape", "Body", "ArmLeft", "ArmRight", "LegLeft", "LegRight"])
    scene.getObjectByName("Rogue_" + name).removeFromParent();

  const chest = scene.getObjectByName("chest"), skull = scene.getObjectByName("head");
  const who = cast[look] || cast[0];
  const canvas = who.coat, collar = who.collar, leather = 0x694631, trousers = who.trousers;
  const skin = who.skin, beard = who.hair, brass = 0xc5a268;
  // Fit each piece in the joint's rest frame. The arm bones point along local Y.
  function surface(parent, geometry, color, x, y, z) {
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({color, roughness: .9}));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function oval(parent, color, x, y, z, w, h, d) {
    const mesh = surface(parent, new T.SphereGeometry(1, w<.063?9:13, w<.063?6:9), color, x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  }
  function profile(parent, color, rings, depth, y = 0) {
    const points = rings.map(([radius, height]) => new T.Vector2(radius, height));
    const mesh = surface(parent, new T.LatheGeometry(points, 20), color, 0, y, 0);
    mesh.scale.z = depth;
    return mesh;
  }
  function patch(parent, color, x, y, z, w, h, d) {
    return surface(parent, new RoundedBoxGeometry(w,h,d,1,.009),color,x,y,z);
  }
  const hips = scene.getObjectByName("hips");
  profile(hips,trousers,[[0,.046],[.132,.049],[.204,.074],[.24,.134],[.241,.214],[0,.226]],.61);
  // A shallow back yoke and stitched pocket flaps break up the waistband.
  for(const side of [-1,1]){
    const seam=new T.Color(trousers).multiplyScalar(.76);
    patch(hips,seam,side*.112,.144,-.131,.118,.052,.012).rotation.y=-side*.31;
    patch(hips,trousers,side*.112,.155,-.138,.121,.027,.013).rotation.y=-side*.31;
  }
  const torso = profile(chest, canvas, [[0,-.39],[.24,-.39],[.249,-.31],[.234,-.21],
    [.275,-.045],[.31,.08],[.299,.13],[.245,.17],[.122,.207],[0,.207]], .70);
  profile(chest, leather, [[.245,-.34],[.255,-.335],[.25,-.28],[.24,-.275]], .72);
  patch(chest, brass, 0,-.307,.18,.073,.048,.018);
  fieldShirt(chest,hips,who);
  for (const side of [-1,1]) {
    patch(chest, canvas, side*.124,.024,.19,.13,.106,.029).rotation.y=side*.291;
    patch(chest, collar, side*.124,.066,.208,.13,.031,.018).rotation.y=side*.291;
    patch(chest, collar, side*.064,.151,.191,.081,.089,.032).rotation.set(-.42,.21*side,-side*.53);
  }
  for(const suffix of ["l","r"]){
    const upper=scene.getObjectByName("upperarm"+suffix), lower=scene.getObjectByName("lowerarm"+suffix);
    oval(upper,canvas,0,.098,0,.103,.174,.107);
    profile(upper,canvas,[[.099,.14],[.111,.164],[.105,.226],[.089,.249]],1.06);
    profile(lower,skin,[[0,-.018],[.075,0],[.081,.075],[.076,.132],[.059,.218],[.051,.267],[0,.28]],.98);
    const wrist=scene.getObjectByName("wrist"+suffix);
    oval(wrist,skin,0,.038,0,.054,.076,.054);
    const thigh=scene.getObjectByName("upperleg"+suffix);
    const shin=scene.getObjectByName("lowerleg"+suffix);
    profile(thigh,trousers,[[0,-.091],[.084,-.07],[.112,-.012],[.118,.055],
      [.106,.177],[.094,.276],[.089,.317],[0,.321]],1.07);
    oval(shin,trousers,0,.064,0,.093,.138,.101);
    profile(shin,leather,[[0,.108],[.104,.113],[.102,.14],[.087,.151],[.079,.223],[0,.226]],1.12);
    const foot=scene.getObjectByName("foot"+suffix);
    const boot=new T.Group();
    boot.quaternion.copy(foot.getWorldQuaternion(new T.Quaternion())).invert();
    foot.add(boot);
    // The sole follows the last from the narrow heel to the rounded toe.
    // Extrude upward from floor height in the ankle's rest frame.
    const sole=new T.Shape();
    sole.moveTo(-.071,.094);
    sole.quadraticCurveTo(-.103,.091,-.097,.035);
    sole.bezierCurveTo(-.083,-.040,-.114,-.109,-.102,-.169);
    sole.bezierCurveTo(-.092,-.247,.088,-.248,.104,-.178);
    sole.bezierCurveTo(.12,-.11,.086,-.031,.092,.043);
    sole.quadraticCurveTo(.101,.095,.069,.095);
    sole.closePath();
    const ankleHeight=foot.getWorldPosition(new T.Vector3()).y;
    const outsole=surface(boot,new T.ExtrudeGeometry(sole,{depth:.033,
      bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:2,curveSegments:8}),
      0x443931,0,-ankleHeight+.004,0);
    outsole.rotation.x=-Math.PI/2;
    const outline=sole.getPoints(8);
    // Fit the leather directly to the welt, tapering from the toe box into the instep.
    const vertices=[],indices=[];
    const rings=[[.98,.032],[.995,.065],[.92,.092],[.63,.111],[.05,.117]];
    for(const [scale,rise] of rings){
      for(const point of outline){
        const z=-point.y;
        const instep=1-T.MathUtils.smoothstep(z,.011,.211);
        vertices.push(point.x*scale,rise+(rise-.032)*instep*.93,
          .032+(z-.032)*scale);
      }
    }
    for(let row=1;row<rings.length;row++){
      for(let col=0;col<outline.length-1;col++){
        const a=(row-1)*outline.length+col,b=a+outline.length;
        indices.push(a,a+1,b,b,a+1,b+1);
      }
    }
    const top=(rings.length-1)*outline.length;
    for(let i=1;i<outline.length-2;i++)indices.push(top,top+i,top+i+1);
    const upperLeather=new T.BufferGeometry();
    upperLeather.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    upperLeather.setIndex(indices);upperLeather.computeVertexNormals();
    surface(boot,upperLeather,leather,0,-ankleHeight,0);
    hikingBoot(boot,ankleHeight);
    const rolled=new T.Color(canvas).lerp(new T.Color(0xeacd9a),.23);
    profile(lower,rolled,[[0,-.024],[.104,-.021],[.11,-.009],[.105,.051],[.091,.068],[0,.069]],1.02);
    profile(lower,collar,[[.107,.026],[.108,.034],[.109,.039],[.106,.045]],1.025);
    const hand=scene.getObjectByName("hand"+suffix);
    fieldHands(hand,wrist,suffix==="l"?1:-1,who);
  }

  if (who.slim) torso.scale.x = .92;
  oval(chest,skin,0,.214,0,.086,.126,.082);
  if(!who.scarf){
    const cloth=who.bandana??(who.slim?0xf1b458:0xb34726);
    const fold=surface(chest,new T.TorusGeometry(.108,.029,10,28),cloth,0,.204,.012);
    fold.rotation.x=1.42;
    fold.scale.y=1.14;
    const seam=surface(chest,new T.TorusGeometry(.114,.016,8,28),new T.Color(cloth).multiplyScalar(.69),0,.188,.018);
    seam.rotation.x=1.38;seam.scale.y=1.19;
    oval(chest,cloth,.01,.161,.168,.036,.034,.048);
    patch(chest,cloth,.021,.108,.213,.044,.108,.018).rotation.z=.38;
  }
  portrait(skull,who);
  if(who.earrings)for(const side of [-1,1])
    oval(skull,brass,side*.17,.099,.006,.012,.018,.012);
  if(who.glasses){
    const rim=new T.MeshStandardMaterial({color:0x2a2622,roughness:.4,metalness:.5});
    for(const side of [-1,1]){
      const lens=new T.Mesh(new T.TorusGeometry(.036,.006,6,20),rim);
      lens.position.set(side*.06,.166,.157);skull.add(lens);
      const arm=new T.Mesh(new T.BoxGeometry(.006,.006,.15),rim);
      arm.position.set(side*.098,.17,.085);arm.rotation.y=side*-.18;skull.add(arm);
    }
    const bridge=new T.Mesh(new T.BoxGeometry(.05,.006,.006),rim);bridge.position.set(0,.172,.16);skull.add(bridge);
  }
  // Hair under (or instead of) the hat.
  if(who.style==="short"){
    oval(skull,beard,0,.213,-.044,.179,.124,.139);
  }else if(who.style==="ponytail"){
    oval(skull,beard,0,.223,-.039,.183,.128,.161);
    oval(skull,beard,0,.17,-.075,.166,.135,.105);
    oval(skull,beard,0,.259,.085,.143,.032,.066).rotation.x=.11;
    for(const side of [-1,1])oval(skull,beard,side*.158,.196,.044,.027,.094,.042);
    [[.25,-.18,.058],[.2,-.215,.052],[.145,-.23,.046],[.09,-.225,.038],[.045,-.21,.03]].forEach(([y,z,r])=>oval(skull,beard,0,y,z,r,r*1.15,r));
    const tie=surface(skull,new T.TorusGeometry(.04,.012,6,16),who.felt,0,.235,-.19);tie.rotation.x=.9;
  }else if(who.style==="fringe"){
    for(const side of [-1,1])oval(skull,beard,side*.152,.2,-.035,.04,.075,.1);
    oval(skull,beard,0,.205,-.13,.135,.075,.055);
  }else if(who.style==="curly"){
    for(let i=0;i<34;i++){
      const a=i*2.399,y=1-(i+.5)/34*.62,r=Math.sqrt(1-y*y);
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      if(z>.45&&y<.62)continue;
      const size=.052+.014*Math.sin(i*1.7);
      oval(skull,beard,x*.165,.215+y*.165,z*.155-.012,size,size,size);
    }
    const band=surface(skull,new T.TorusGeometry(.168,.017,8,32),who.headband,0,.29,-.005);
    band.rotation.x=Math.PI/2;band.scale.set(1,.92,1);
  }
  faceDetails(skull,who);
  if(who.scarf){
    const wrap=surface(chest,new T.TorusGeometry(.113,.042,10,24),who.scarf,0,.199,.025);
    wrap.rotation.x=Math.PI/2;wrap.scale.set(1,.85,1);
    patch(chest,who.scarf,.07,.063,.219,.071,.215,.033).rotation.set(-.085,0,-.12);
  }
  const pack = new T.Group();
  const panel = (w, h, d, r, color, x, y, z) => {
    const m = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 1, r),
      new T.MeshStandardMaterial({ color, roughness: 0.92 }),
    );
    m.position.set(x, y, z);
    pack.add(m);
    return m;
  };
  panel(0.46, 0.46, 0.22, 0.055, 0x927359, 0, -0.03, -0.24);
  panel(0.47, 0.15, 0.245, 0.045, 0xbaa07c, 0, 0.15, -0.26);
  panel(0.3, 0.16, 0.07, 0.028, 0x80634d, 0, -0.15, -0.36);
  for (const sign of [-1, 1]) {
    panel(0.046, 0.32, 0.029, 0.008, 0x58483e, sign * 0.145, 0.01, -0.365);
    panel(0.066, 0.045, 0.024, 0.009, 0xd9be89, sign * 0.145, 0.036, -0.386);

  }
  // Waxed canvas bedroll, leather keepers and a rolled survey map.
  const roll = (radius,length,color,x,y,z,angle) => {
    const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,length,18),
      new T.MeshStandardMaterial({color,roughness:.89}));
    mesh.position.set(x,y,z);
    mesh.rotation.z=angle;
    pack.add(mesh);
  };
  roll(.083,.55,0x657c78,0,.28,-.25,Math.PI/2);
  for(const x of [-.16,.16]) roll(.087,.038,0x674933,x,.28,-.25,Math.PI/2);
  roll(.045,.36,0xe6c796,.246,-.02,-.29,-.13);
  roll(.049,.069,0x96684c,.246,-.02,-.29,-.13);
  fieldPack(pack,who);
  if(who.hat==="bush"){
    const hat=new T.Group();
    hat.position.y=.292;
    const felt=new T.MeshStandardMaterial({color:who.felt,roughness:.98});
    trailHat(hat,who);
    const crownShape=new T.CylinderGeometry(.195,.255,.15,32,4);
    const verts=crownShape.attributes.position;
    for(let i=0;i<verts.count;i++){
      const x=verts.getX(i), y=verts.getY(i), z=verts.getZ(i);
      const upper=T.MathUtils.smoothstep(y,-.025,.075);
      verts.setXYZ(i,x*(1-.17*upper*Math.max(0,z/.20)),
        y-.029*upper*Math.exp(-95*x*x),z);
    }
    crownShape.computeVertexNormals();
    const dome=new T.Mesh(crownShape,felt);
    dome.position.y=.076;
    const band=new T.Mesh(new T.CylinderGeometry(.247,.257,.045,22),
      new T.MeshStandardMaterial({color:0x574337}));
    band.position.y=.027;
    dome.scale.set(.77,1,.72);
    band.scale.copy(dome.scale);
    hat.add(dome,band);
    hat.rotation.z=-.07;
    skull.add(hat);
  }else if(who.hat==="cap"){
    oval(skull,who.felt,0,.296,-.005,.198,.108,.19);
    profile(skull,who.felt,[[.188,.259],[.195,.267],[.194,.311]],.973);
    const bill=oval(skull,who.felt,0,.285,.2,.13,.016,.1);bill.rotation.x=.1;
    oval(skull,0xe8dcc0,0,.39,-.005,.018,.012,.018);
  }else if(who.hat==="flat"){
    oval(skull,who.felt,0,.33,.02,.198,.066,.212).rotation.x=-.06;
    oval(skull,who.felt,0,.3,.17,.13,.014,.075).rotation.x=-.18;
    oval(skull,0x4b4238,0,.375,.03,.022,.012,.022);
  }
  if(who.pack==="small")pack.scale.set(.94,.81,.99);
  if(who.pack==="satchel"){
    pack.clear();
    patch(hips,leather,.21,.02,.04,.075,.22,.27).rotation.z=.12;
    patch(hips,0x4e3626,.255,.08,.04,.012,.1,.2);
    patch(chest,leather,-.131,-.208,.172,.049,.266,.018).rotation.set(.204,-.311,-.69);
    patch(chest,leather,.02,-.035,.238,.049,.242,.018).rotation.set(.025,0,-.76);
    patch(chest,leather,.158,.105,.204,.049,.184,.018).rotation.set(-.185,.39,-.694);
    patch(chest,leather,0,-.08,-.24,.045,.56,.018).rotation.z=-.72;
  }
  pack.scale.y*=.92;
  pack.position.y=-.004;
  chest.add(pack);
  tailor(scene);
  expression(skull,who);
}
// Retarget the animation translations once for all four outfits. Lift the
// hips by the extra leg length on foot, keeping chair and saddle mounts fixed.
const thighExtension=.062,shinExtension=.048;
function fitLegs(gltf){
  for(const clip of gltf.animations){
    for(const track of clip.tracks){
      let offset;
      if(track.name==="hips.position" && clip.name!=="Sit_Chair_Idle")offset=.108;
      else if(/^lowerleg[lr]\.position$/.test(track.name))offset=thighExtension;
      else if(/^foot[lr]\.position$/.test(track.name))offset=shinExtension;
      else continue;
      for(let i=1;i<track.values.length;i+=3)track.values[i]+=offset;
    }
  }
  return gltf;
}
let source;
const outfits=new Map();
function dressed(look){
  source??=new GLTFLoader().loadAsync(explorerUrl).then(fitLegs);
  if(!outfits.has(look))outfits.set(look,source.then(gltf=>{
    const scene=cloneRig(gltf.scene);
    const clips=[...gltf.animations,waterClip(scene,false),waterClip(scene,true)];
    outfit(scene,look);
    // Swim clips only animate rotations. Match their default leg lengths
    // to the authored position tracks after the clothes have been bound.
    for(const side of ["l","r"]){
      scene.getObjectByName("lowerleg"+side).position.y+=thighExtension;
      scene.getObjectByName("foot"+side).position.y+=shinExtension;
    }
    const body=scene.getObjectByName("outfit");
    return {scene,clips,whole:body.geometry,hands:armView(body)};
  }));
  return outfits.get(look);
}
export function traveler() {
  const root = new T.Group();
  let mixer,
    actions,
    extension = 0,
    water = 0,
    clock = 0;
  const accents = [], arms=[], legs=[];
  const relax=new T.Quaternion(),shoulderAxis=new T.Vector3(0,0,1);
  let gait=.92,eyes,smile,body,outfitViews;
  const heldFood=new T.Mesh(new T.IcosahedronGeometry(.068,0),
    new T.MeshLambertMaterial({color:0xe8b463}));
  heldFood.visible=false;
  // Little stars circle the head of a dazed explorer.
  const daze=new T.Group(),starGeometry=new T.OctahedronGeometry(.055,0),
    starMaterial=new T.MeshBasicMaterial({color:0xffd86b});
  for(let i=0;i<3;i++)daze.add(new T.Mesh(starGeometry,starMaterial));
  daze.visible=false;root.add(daze);
  const guard=new T.Vector3();
  const blendedGrip=new T.Vector3(),gripPosition=new T.Vector3(), targetPosition=new T.Vector3(), turn=new T.Quaternion();
  function reachJoint(chain,target,weight,passes=4){
    if(!chain || weight<=0)return;
    if(weight<1)target=chain.tip.getWorldPosition(blendedGrip).lerp(target,weight);
    // Solve in the joint parent's coordinates, including the mirrored globe frame.
    for(let pass=0;pass<passes;pass++){
      for(const joint of chain.joints){
        chain.tip.getWorldPosition(gripPosition);
        joint.parent.worldToLocal(gripPosition).sub(joint.position).normalize();
        joint.parent.worldToLocal(targetPosition.copy(target)).sub(joint.position).normalize();
        turn.setFromUnitVectors(gripPosition,targetPosition);
        joint.quaternion.premultiply(turn);
      }
    }
  }
  const reachOar=(index,target,weight=1,passes=4)=>reachJoint(arms[index],target,weight,passes);
  const jointFrame=new T.Matrix4(),jointTurn=new T.Quaternion();
  const jointPosition=new T.Vector3(),jointScale=new T.Vector3();
  const axis=new T.Vector3(),bend=new T.Vector3(),pole=new T.Vector3();
  function aimBone(joint,child,dir){
    gripPosition.copy(child.position).normalize().applyQuaternion(joint.quaternion);
    turn.setFromUnitVectors(gripPosition,dir.normalize());
    joint.quaternion.premultiply(turn);
  }
  // Solve the bicycle knee analytically. A fixed forward pole keeps the knee
  // from flipping backwards as a pedal passes the top of its arc.
  function pedalLeg(leg,index,target,weight){
    const [shin,thigh]=leg.joints;
    const space=thigh.parent;
    if(weight<1)target=leg.tip.getWorldPosition(blendedGrip).lerp(target,weight);
    axis.copy(target);
    space.worldToLocal(axis).sub(thigh.position);
    const a=shin.position.length(),b=leg.tip.position.length();
    const d=T.MathUtils.clamp(axis.length(),Math.abs(a-b)+.0001,a+b-.0001);
    axis.normalize();
    root.localToWorld(pole.set(index?.1:-.1,0,1));
    space.worldToLocal(pole);
    space.worldToLocal(root.getWorldPosition(jointPosition));
    pole.sub(jointPosition).addScaledVector(axis,-pole.dot(axis)).normalize();
    const along=(d*d+a*a-b*b)/(2*d);
    bend.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
    aimBone(thigh,shin,bend);
    thigh.worldToLocal(bend.copy(target)).sub(shin.position);
    aimBone(shin,leg.tip,bend);
  }
  // In the hands-only view the eye follows a damped hill angle. Aim each
  // forearm towards the saddle in that same frame, pivoting around the
  // palm so neither grip slips when the front wheel drops over a ridge.
  function viewGrip(index,grip,offset,gripAxis,up,weight){
    const arm=arms[index];
    if(!arm||weight<=0)return;
    const elbow=arm.joints[0],parent=elbow.parent;
    arm.rest.copy(elbow.position);
    arm.posed=true;
    parent.worldToLocal(arm.tip.getWorldPosition(gripPosition));
    parent.worldToLocal(targetPosition.copy(grip));
    parent.worldToLocal(bend.copy(grip).add(offset)).sub(targetPosition).normalize();
    axis.set(0,-1,0).applyQuaternion(elbow.quaternion);
    turn.setFromUnitVectors(axis,bend);
    if(weight<1)turn.slerp(jointTurn.identity(),1-weight);
    elbow.quaternion.premultiply(turn);
    // Align the row of knuckles with the actual leather grip. Extract
    // the axes in the wrist's frame to include the mirrored globe.
    const hand=arm.tip.parent;
    arm.handRest.copy(hand.quaternion);
    hand.parent.updateWorldMatrix(true,false);
    jointFrame.copy(hand.parent.matrixWorld).invert();
    axis.copy(gripAxis).transformDirection(jointFrame);
    pole.copy(up).transformDirection(jointFrame);
    bend.crossVectors(pole,axis).normalize();
    pole.crossVectors(axis,bend);
    jointTurn.setFromRotationMatrix(jointFrame.makeBasis(axis,bend,pole));
    hand.quaternion.slerp(jointTurn,weight);
    gripPosition.lerp(targetPosition,weight);
    parent.worldToLocal(arm.tip.getWorldPosition(targetPosition));
    elbow.position.add(gripPosition.sub(targetPosition));
  }
  function reachFoot(index,target,weight,cycling=false){
    const leg=legs[index];
    if(!leg || weight<=0)return;
    if(cycling)pedalLeg(leg,index,target,weight);
    else reachJoint(leg,target,weight);
    leg.tip.parent.updateWorldMatrix(true,false);
    jointFrame.copy(leg.tip.parent.matrixWorld).invert().multiply(root.matrixWorld);
    jointFrame.decompose(jointPosition,jointTurn,jointScale);
    leg.tip.quaternion.slerp(jointTurn.multiply(leg.rest),weight);
  }
  const stroke = () =>
    actions ? actions.Breaststroke.time / 1.72 : clock / 1.72;
  let currentLook=-1,currentRig,removed=false,seatedOnWheels=false;
  function releaseRig(){
    if(!currentRig)return;
    mixer.stopAllAction();
    mixer.uncacheRoot(currentRig);
    currentRig.getObjectByName("outfit").skeleton.dispose();
    root.remove(currentRig);
  }
  function changeLook(look){
    currentLook=look;
    dressed(look).then(template=>{
    if(currentLook!==look||removed)return;
    releaseRig();
    const scene=cloneRig(template.scene),clips=template.clips;
    currentRig=scene;seatedOnWheels=false;accents.length=arms.length=legs.length=0;
    for(const side of ["r","l"])arms.push({
      tip:scene.getObjectByName("handslot"+side),
      rest:new T.Vector3(),handRest:new T.Quaternion(),posed:false,
      joints:["lowerarm","upperarm"].map(name=>scene.getObjectByName(name+side))
    });
    for(const side of ["r","l"]){
      const tip=scene.getObjectByName("foot"+side);
      legs.push({tip,rest:tip.getWorldQuaternion(new T.Quaternion()),
        joints:["lowerleg","upperleg"].map(name=>scene.getObjectByName(name+side))});
    }
    for(const [i,suffix] of ["r","l"].entries()){
      const palm=new T.Object3D();
      palm.position.set(0,.072,-.029);
      scene.getObjectByName("hand"+suffix).add(palm);
      arms[i].palm=palm;
    }
    body=scene.getObjectByName("outfit");
    outfitViews=template;
    eyes=scene.getObjectByName("eyes");
    smile=scene.getObjectByName("smile");
    arms[0].tip.add(heldFood);
    for (const name of ["head", "upperarml", "upperarmr", "upperlegl", "lowerlegl", "upperlegr", "lowerlegr", "chest", "footl", "footr", "lowerarmr", "lowerarml"]) {
      const bone = scene.getObjectByName(name);
      accents.push({ bone, base: bone.quaternion.clone() });
    }
    scene.scale.set(.844,1.055,.88);
    scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    root.add(scene);
    mixer = new T.AnimationMixer(scene);
    actions = Object.fromEntries(
      clips.map((clip) => {
        const action = mixer
          .clipAction(clip)
          .setEffectiveWeight(clip.name === "Idle" ? 1 : 0)
          .play();
        return [clip.name, action];
      }),
    );
  });
  }
  function update(s, speed, dt) {
    const look=s.profile?.look??s.look??0;
    if(currentLook!==look)changeLook(look);
    // Knocked by a Jeep: topple onto one side, lie still, then get back up.
    const knock=s.stumble && !s.vehicle && !s.driving && !s.rowing?performance.now()/1000-s.stumble.start:Infinity;
    const knocked=Number.isFinite(knock);
    const span=(from,to)=>Math.min(1,Math.max(0,(knock-from)/(to-from)));
    const down=knocked?T.MathUtils.smootherstep(knock,0,.42)*(1-T.MathUtils.smootherstep(knock,1.05,1.7)):0;
    const flail=knocked?Math.sin(Math.PI*span(0,.55)):0;
    const getUp=knocked?Math.sin(Math.PI*span(1.0,1.75)):0;
    const twist=s.stumble?.twist||0;
    const gain = 1 - Math.exp(-dt * 9);
    water += (Number(s.swimming) - water) * gain;
    extension +=
      (T.MathUtils.smoothstep(speed, 0.15, 2.15) - extension) *
      (1 - Math.exp(-dt * 4));
    const run = T.MathUtils.smoothstep(speed, 2.4, 5.3),
      move = T.MathUtils.smoothstep(speed, 0.08, 1.4);
    const climbing=!!s.basketStep;
    const seat = s.riding && !climbing || s.driving || s.cycling || s.rowing || !!s.camp,
      land = !s.swimming && !seat && !s.riding && !climbing,
      air = land && !s.grounded;
    const weights = {
      Idle: land && !air ? 1 - move : 0,
      Walking_A: land && !air ? move * (1 - run) : 0,
      Running_A: land && !air ? move * run : 0,
      Jump_Idle: Number(air||climbing),
      Sit_Chair_Idle: Number(seat),
      Tread: s.swimming ? 1 - extension : 0,
      Breaststroke: s.swimming ? extension : 0,
    };
    const pilot=s.flight?.transfer||s.jetStep;
    const pilotPose=pilot&&cabinPose(pilot);
    const transfer=s.vehicleStep;
    const settled=transfer?(s.driving?jeepSit(transfer.progress):seatBlend(transfer.progress)):1;
    const footSpeed=transfer?.walkSpeed??speed;
    gait=s.gait??advanceGait(gait,footSpeed,dt);
    if(pilot){
      const walking=T.MathUtils.smoothstep(pilotPose.walk,.05,1.8);
      weights.Walking_A=walking;
      weights.Idle=1-walking-pilotPose.sit;
      weights.Sit_Chair_Idle=pilotPose.sit;
      weights.Jump_Idle=0;
      gait=pilotPose.walk>0?(pilot.boarding?pilot.progress:1-pilot.progress)*3.86:.92;
    }
    if(transfer){
      weights.Sit_Chair_Idle=settled;
      const wading=T.MathUtils.smoothstep(-s.y,.25,.72)*(1-settled);
      weights.Tread=wading;
      const standing=1-settled-wading;
      const stepWeight=s.driving?T.MathUtils.smoothstep(footSpeed,.03,1.6):1;
      weights.Walking_A=standing*stepWeight;
      weights.Idle=standing*(1-stepWeight);
    }
    const still=Math.max(down,getUp);
    if(still>0){
      for(const name in weights)weights[name]*=1-still;
      weights.Idle+=still;
    }
    clock += dt;
    facialPose(eyes,smile,clock,currentLook);
    if (actions) {
      // Mount the avatar in its seated pose on the same frame as the seat transform.
      const poseGain=pilot || transfer || ((s.driving||s.cycling) && !seatedOnWheels)?1:gain;
      seatedOnWheels=!!(s.driving||s.cycling);
      for (const [name, action] of Object.entries(actions))
        action.setEffectiveWeight(
          T.MathUtils.lerp(action.weight, weights[name], poseGain),
        );
      // Both clips use the same contact clock. The run lands a sixth of a cycle later.
      for(const [name,offset] of [["Walking_A",0],["Running_A",1/6]]){
        const action=actions[name];
        action.timeScale=0;action.time=((gait+offset)%1)*action.getClip().duration;
      }
      for(const arm of arms)if(arm.posed){
        arm.joints[0].position.copy(arm.rest);
        arm.tip.parent.quaternion.copy(arm.handRest);
        arm.posed=false;
      }
      for (const { bone, base } of accents) bone.quaternion.copy(base);
      mixer.update(dt);
      accents[0].bone.scale.setScalar(.915);
      for (const { bone, base } of accents) base.copy(bone.quaternion);
      // Ease the wide bind stance into a relaxed elbow swing. Leave
      // hands under the control of the interaction poses while seated.
      if(land&&!pilot&&!transfer&&!s.toss&&!s.stumble){
        const settle=actions.Idle.weight;
        for(const side of [-1,1]){
          const lean=.34*settle+.105*actions.Walking_A.weight;
          relax.setFromAxisAngle(shoulderAxis,-side*lean);
          accents[side===1?1:2].bone.quaternion.premultiply(relax);
        }
        accents[0].bone.rotateY(.113*settle*Math.sin(clock*1.21));
        accents[0].bone.rotateX(-.052*settle+.024*settle*Math.sin(clock*2.04));
      }
      const breath = 0.5 - 0.5 * Math.cos(2 * Math.PI * stroke());
      accents[0].bone.rotateX(-water * extension * (0.27 + 0.54 * breath));
      if(climbing){
        const u=s.basketStep.flightView;
        const lead=Math.sin(Math.PI*Math.min(1,u/.76));
        const trail=Math.sin(Math.PI*Math.max(0,(u-.22)/.78));
        accents[3].bone.rotateX(-.90*lead);
        accents[4].bone.rotateX(1.10*lead);
        accents[5].bone.rotateX(-.80*trail);
        accents[6].bone.rotateX(.94*trail);
        accents[1].bone.rotateX(-.47*lead);
        accents[2].bone.rotateX(-.52*trail);
      }
      if(pilot){
        const duck=phase(pilot.progress,.64,.813);
        accents[7].bone.rotateX(.32*pilotPose.lean+.45*duck);
        accents[0].bone.rotateX(.146*pilotPose.lean+.21*duck);
        accents[7].bone.rotateZ(pilot.side*.121*pilotPose.lean);
      }
      if(flail>0){
        accents[1].bone.rotateZ(1.25*flail);
        accents[2].bone.rotateZ(-1.1*flail);
        accents[3].bone.rotateX(-.5*flail);
        accents[6].bone.rotateX(.45*flail);
      }
      if(down>0){
        // Lying on one side with the knees drawn up a little.
        accents[3].bone.rotateX(-.55*down);accents[4].bone.rotateX(.8*down);
        accents[5].bone.rotateX(-.35*down);accents[6].bone.rotateX(.6*down);
        accents[0].bone.rotateZ(-twist*.35*down);
      }
      if(getUp>0){
        accents[3].bone.rotateX(-.95*getUp);accents[4].bone.rotateX(1.4*getUp);
        accents[1].bone.rotateX(-.5*getUp);accents[2].bone.rotateX(-.5*getUp);
      }
      if(transfer && s.driving){
        const u=transfer.progress,side=s.seat===0?-1:1;
        const lean=phase(u,.04,.28)*(1-phase(u,.60,.96));
        accents[7].bone.rotateX(.33*lean);
        accents[7].bone.rotateZ(side*.17*lean);
        accents[0].bone.rotateX(.16*lean);
        const lead=s.seat===0?3:5,trail=lead===3?5:3;
        const knee=(index,bend)=>{
          accents[index].bone.rotateX(-.90*bend);
          accents[index+1].bone.rotateX(1.30*bend);
        };
        knee(lead,phase(u,.04,.26)*(1-phase(u,.47,.72)));
        knee(trail,phase(u,.37,.61)*(1-phase(u,.72,.96)));
      }else if(transfer){
        const lift=Math.sin(Math.PI*transfer.progress);
        const knee=s.seat===1?5:3;
        accents[knee].bone.rotateX(-.58*lift);
        accents[knee+1].bone.rotateX(.75*lift);
        accents[1].bone.rotateX(-.28*lift);
      }
      if(s.cycling){
        const cadence=(s.bike.crank||0)*2;
        accents[7].bone.rotateX(settled*(.27+.035*Math.sin(cadence)));
        accents[0].bone.rotateX(-.16*settled);
        accents[7].bone.rotateZ(.043*settled*Math.sin(s.bike.crank));
      }
      if (s.rowing)
        for (let i = 1; i <= 2; i++)
          accents[i].bone.rotateZ(
            (i === 1 ? 1 : -1) * 0.45 * Math.sin(s.boat.phase),
          );
    }
    const pitch=water*((s.swimPitch||0)+.045*Math.sin(clock*3.65))+
      (climbing?.18*Math.sin(Math.PI*s.basketStep.flightView):0)+(s.rowing?settled*(s.boat.pitch+.08*Math.sin(s.boat.phase)):0);
    const altitude=water*((s.swimLift||0)+.035*Math.sin(clock*3.65))+(s.rowing?-.30*settled:s.camp?.04:0);
    root.position.set(s.x, s.y + altitude + .24*down, s.z);
    root.rotation.set(
      pitch-.18*flail*(1-down)-.12*down+.22*getUp,
      s.rowing && !transfer ? s.boat.heading : s.riding && !climbing ? (s.balloon?.heading??s.facing)+seatTurn(s.balloon,s) : s.facing,
      (s.rowing?s.boat.roll*settled:0)+water*extension*.095*Math.sin(2*Math.PI*stroke())+twist*(1.42*down+.3*flail*(1-down)),
      "YXZ",
    );
  }
  function perspective(first){
    if(!body)return;
    body.geometry=first?outfitViews.hands:outfitViews.whole;
    eyes.visible=smile.visible=!first;
  }
  function tossPose(s,t){
    heldFood.visible=Boolean(s.toss && !s.toss.released);
    if(!s.toss||!arms.length)return;
    const u=Math.min(1,Math.max(0,(t-s.toss.started)/.76));
    const release=.34/.76;
    const swing=T.MathUtils.smoothstep(u,.16,release);
    const follow=T.MathUtils.smoothstep(u,release,1);
    const weight=T.MathUtils.smoothstep(u,0,.14)*(1-follow);
    const target=root.localToWorld(new T.Vector3(-.31,1.13+.32*swing-.18*follow,-.17+.62*swing+.12*follow));
    arms[0].tip.getWorldPosition(gripPosition);
    target.lerp(gripPosition,1-weight);
    reachOar(0,target);
  }
  // Jabs alternate hands from a raised guard. A dazed explorer sways and sees stars.
  function fightPose(s,t){
    const stun=s.stunned && t<s.stunned.until?s.stunned:null;
    daze.visible=!!stun;
    if(stun){
      const age=t-stun.start;
      daze.children.forEach((star,i)=>{
        const a=age*5.5+i*2.094;
        star.position.set(.24*Math.cos(a),1.98+.04*Math.sin(a*2),.24*Math.sin(a));
        star.rotation.y=a*2;
      });
      if(accents.length){
        const sway=Math.exp(-age*1.2)*Math.min(1,age*12);
        accents[0].bone.rotateZ(.28*sway*Math.sin(age*13));
        accents[7].bone.rotateX(-.22*sway*Math.max(0,Math.cos(age*6)));
      }
    }
    const punch=s.punch;
    if(!punch||!arms.length||s.vehicle||s.driving||s.swimming)return;
    const age=t-punch.start;
    const raised=T.MathUtils.smoothstep(age,0,.07)*(1-T.MathUtils.smoothstep(age,1.1,1.5));
    if(raised<=0)return;
    const u=Math.min(1,age/.3);
    const strike=u<.36?T.MathUtils.smoothstep(u,0,.36):1-T.MathUtils.smoothstep(u,.36,1);
    for(const hand of [0,1]){
      const side=hand===0?-1:1,active=hand===punch.hand?strike:0;
      root.localToWorld(guard.set(side*(.17-.1*active),1.3+.07*active,.28+.5*active));
      reachOar(hand,guard,raised);
    }
    if(accents.length)accents[7].bone.rotateY((punch.hand===0?1:-1)*.38*strike);
  }
  const forearm=new T.Vector3();
  function reachHand(index,target,cycling=false,weight=1){
    const arm=arms[index];
    if(!arm||weight<=0)return;
    const grip=cycling?arm.tip:arm.palm;
    if(weight<1)target=grip.getWorldPosition(blendedGrip).lerp(target,weight);
    const [elbow,shoulder]=arm.joints,space=shoulder.parent;
    grip.getWorldPosition(forearm);
    elbow.worldToLocal(forearm);
    space.worldToLocal(axis.copy(target)).sub(shoulder.position);
    const a=elbow.position.length(),b=forearm.length();
    const d=T.MathUtils.clamp(axis.length(),Math.abs(a-b)+.0001,a+b-.0001);
    axis.normalize();
    // Both elbows hang out and down. An explicit pole keeps them from
    // inverting as the bars turn or food is passed across the body.
    space.worldToLocal(root.localToWorld(pole.set(index?.74:-.74,-1,-.51)));
    space.worldToLocal(root.getWorldPosition(jointPosition));
    pole.sub(jointPosition).addScaledVector(axis,-pole.dot(axis)).normalize();
    const along=(d*d+a*a-b*b)/(2*d);
    bend.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
    aimBone(shoulder,elbow,bend);
    shoulder.worldToLocal(bend.copy(target)).sub(elbow.position);
    turn.setFromUnitVectors(forearm.normalize().applyQuaternion(elbow.quaternion),bend.normalize());
    elbow.quaternion.premultiply(turn);
  }
  function taste(pose){
    if(!smile)return;
    const {savor,push,chew,swallow,pinch,rest}=pose;
    facialPose(eyes,smile,clock,currentLook,pose);
    const active=pinch*(1-rest);
    // Relax the ankles and let the legs swing above the sloping bank.
    const swing=.133*Math.sin(pose.cookedFor*3.67+Math.max(0,pose.u)*3.67+.5*currentLook);
    accents[4].bone.rotateX(.032+swing);
    accents[6].bone.rotateX(.03-swing);
    accents[8].bone.rotateX(.364-swing*.32);
    accents[9].bone.rotateX(.364+swing*.32);
    accents[7].bone.rotateX(.123-.073*savor+.038*push);
    accents[7].bone.rotateZ(-.036*active);
    accents[0].bone.rotateY(.134*active);
    accents[0].bone.rotateX(.216-.139*savor+.074*push+.043*chew-.077*swallow);
    accents[0].bone.rotateZ(-.034*savor);
    root.updateWorldMatrix(true,true);
  }
  function mouth(out){
    if(!smile)return root.localToWorld(out.set(0,1.42,.24));
    return smile.localToWorld(out.set(0,0,.012));
  }
  return { root, update, perspective, stroke, reachOar, viewGrip, reachFoot, tossPose,fightPose,mouth,taste,reachHand,dispose(){removed=true;releaseRig();starGeometry.dispose();starMaterial.dispose();heldFood.geometry.dispose();heldFood.material.dispose()} };
}
