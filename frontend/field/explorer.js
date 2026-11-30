import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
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

function outfit(scene) {
  const head = scene.getObjectByName("Rogue_Head").geometry,
    neck = 1.165;
  head.translate(0, -neck, 0).scale(0.70, 0.60, 0.70).translate(0, neck, 0);
  scene.getObjectByName("Rogue_Cape").visible = false;
  const pack = new T.Group();
  const panel = (w, h, d, r, color, x, y, z) => {
    const m = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, r),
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
    panel(
      0.062,
      0.3,
      0.11,
      0.018,
      0x77614c,
      sign * 0.185,
      0.09,
      0.145,
    ).rotation.x = -0.18;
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
  const hat=new T.Group();
  head.computeBoundingBox();
  const skull=scene.getObjectByName("head");
  const crown=skull.worldToLocal(new T.Vector3(0,head.boundingBox.max.y,0));
  hat.position.copy(crown);
  hat.position.y-=.07;
  const felt=new T.MeshStandardMaterial({color:0x8b7657,roughness:.98});
  const brim=new T.Mesh(new T.CylinderGeometry(.34,.35,.025,32),felt);
  brim.scale.z=1.12;
  const dome=new T.Mesh(new T.CylinderGeometry(.195,.255,.15,22),felt);
  dome.position.y=.076;
  const band=new T.Mesh(new T.CylinderGeometry(.247,.257,.045,22),
    new T.MeshStandardMaterial({color:0x574337}));
  band.position.y=.027;
  hat.add(brim,dome,band);
  hat.rotation.z=-.07;
  skull.add(hat);
  scene.getObjectByName("chest").add(pack);
}
export function traveler() {
  const root = new T.Group();
  let mixer,
    actions,
    extension = 0,
    water = 0,
    clock = 0;
  const accents = [], arms=[];
  const heldFood=new T.Mesh(new T.IcosahedronGeometry(.068,0),
    new T.MeshLambertMaterial({color:0xe8b463}));
  heldFood.visible=false;
  const gripPosition=new T.Vector3(), targetPosition=new T.Vector3(), turn=new T.Quaternion();
  function reachOar(index,target){
    const arm=arms[index];
    if(!arm)return;
    // Solve in the joint parent's coordinates, including the mirrored globe frame.
    for(let pass=0;pass<4;pass++){
      for(const joint of arm.joints){
        arm.hand.getWorldPosition(gripPosition);
        joint.parent.worldToLocal(gripPosition).sub(joint.position).normalize();
        joint.parent.worldToLocal(targetPosition.copy(target)).sub(joint.position).normalize();
        turn.setFromUnitVectors(gripPosition,targetPosition);
        joint.quaternion.premultiply(turn);
      }
    }
  }
  const stroke = () =>
    actions ? actions.Breaststroke.time / 1.72 : clock / 1.72;
  new GLTFLoader().load(explorerUrl, ({ scene, animations }) => {
    const clips = [
      ...animations,
      waterClip(scene, false),
      waterClip(scene, true),
    ];
    outfit(scene);
    for(const side of ["r","l"])arms.push({
      hand:scene.getObjectByName("handslot"+side),
      joints:["lowerarm","upperarm"].map(name=>scene.getObjectByName(name+side))
    });
    arms[0].hand.add(heldFood);
    for (const name of ["head", "upperarml", "upperarmr", "upperlegl", "lowerlegl", "upperlegr", "lowerlegr"]) {
      const bone = scene.getObjectByName(name);
      accents.push({ bone, base: bone.quaternion.clone() });
    }
    scene.scale.set(.77,.98,.82);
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
  function update(s, speed, dt) {
    const gain = 1 - Math.exp(-dt * 9);
    water += (Number(s.swimming) - water) * gain;
    extension +=
      (T.MathUtils.smoothstep(speed, 0.15, 2.15) - extension) *
      (1 - Math.exp(-dt * 4));
    const run = T.MathUtils.smoothstep(speed, 2.4, 5.3),
      move = T.MathUtils.smoothstep(speed, 0.08, 1.4);
    const climbing=!!s.basketStep;
    const seat = s.rowing,
      land = !s.swimming && !seat && !s.riding && !climbing,
      air = land && !s.grounded;
    const weights = {
      Idle: s.riding && !climbing ? 1 : land && !air ? 1 - move : 0,
      Walking_A: land && !air ? move * (1 - run) : 0,
      Running_A: land && !air ? move * run : 0,
      Jump_Idle: Number(air||climbing),
      Sit_Chair_Idle: Number(seat),
      Tread: s.swimming ? 1 - extension : 0,
      Breaststroke: s.swimming ? extension : 0,
    };
    clock += dt;
    if (actions) {
      for (const [name, action] of Object.entries(actions))
        action.setEffectiveWeight(
          T.MathUtils.lerp(action.weight, weights[name], gain),
        );
      actions.Running_A.timeScale = 0.93 + speed * 0.095;
      actions.Walking_A.timeScale = 0.72 + Math.min(speed, 3) * 0.23;
      for (const { bone, base } of accents) bone.quaternion.copy(base);
      mixer.update(dt);
      for (const { bone, base } of accents) base.copy(bone.quaternion);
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
      if (seat)
        for (let i = 1; i <= 2; i++)
          accents[i].bone.rotateZ(
            (i === 1 ? 1 : -1) * 0.45 * Math.sin(s.boat.phase),
          );
    }
    const pitch=water*((s.swimPitch||0)+.045*Math.sin(clock*3.65))+
      (climbing?.18*Math.sin(Math.PI*s.basketStep.flightView):0)+(seat?.08*Math.sin(s.boat.phase):0);
    const altitude=water*((s.swimLift||0)+.035*Math.sin(clock*3.65))+(seat?-.30:0);
    root.position.set(s.x, s.y + altitude, s.z);
    root.rotation.set(
      pitch,
      seat ? s.boat.heading : s.riding && !climbing ? s.yaw : s.facing,
      water*extension*.095*Math.sin(2*Math.PI*stroke()),
      "YXZ",
    );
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
    arms[0].hand.getWorldPosition(gripPosition);
    target.lerp(gripPosition,1-weight);
    reachOar(0,target);
  }
  return { root, update, stroke, reachOar, tossPose };
}
