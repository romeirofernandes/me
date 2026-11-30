import {lighthouse} from "./lighthouse.js";
import {jellyfish,jellyHeight,jellyPulse} from "./reef.js";
import {reefBed,jellyHalo} from "./reef-model.js";
import {traveler} from "./explorer.js";
import {windsock} from './windsock.js';
import {course,plotPoint,roomPoint} from './places.js';
import {cottage,pageDisplay} from "./cottages.js";
import {houses,insideHouse,obstacle,solids,offsets} from "./places.js";
import {gull,pondLife,fireflies,gardenButterflies} from "./ecology.js";
import {radius,wrap} from "./planet.js";
import { bend, mobileAnchor, centerGlobe } from "./globe.js";
import { skiff, poseOar } from "./rowing.js";
import * as T from "three";
import { terrain, meadow, grove, model } from "./landscape.js";
import { atmosphere } from "./atmosphere.js";
import { balloon, wildlife } from "./residents.js";
import { ground, pond } from "./island.js";
export function createWorld(canvas, sites, collections) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    world = new T.Group();
  const axes = new T.Group();
  axes.scale.z = -1;
  axes.add(world);
  scene.add(axes);
  scene.fog = new T.FogExp2(0xc8dbd9, 0.006);
  const light = new T.HemisphereLight(0xffefd3, 0x9aa68b, 1.65),
    sun = new T.DirectionalLight(0xffebc1, 1.45);
  scene.add(light, sun, sun.target);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -29,
    right: 29,
    top: 29,
    bottom: -29,
    near: 1,
    far: 220,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00025;
  renderer.shadowMap.autoUpdate = false;
  let lastShadow = -Infinity;
  const { sky, sea, uniforms } = atmosphere();
  scene.add(sky);
  const grass = meadow(),
    land = terrain();
  land.receiveShadow = true;
  world.add(land, grass, grove());
  const craft = balloon(),
    player = traveler(),
    { fish, jelly, sail } = wildlife();
  const boat = skiff();
  const handle=new T.Vector3();

  const beacon=lighthouse();world.add(beacon.root);
  const sock=windsock();world.add(sock.mesh);
  const tracks=Array.from({length:28},()=>new T.Mesh(new T.CircleGeometry(.16,12),new T.MeshBasicMaterial({color:0x8edcff,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2})));
  for(const mark of tracks){mark.rotation.x=-Math.PI/2;world.add(mark)}
  const readingLight=new T.PointLight(0xffdaa3,0,8);world.add(readingLight);
  const landingLight=new T.PointLight(0xffd4a0,0,11);world.add(landingLight);
  const interior=[],displays=[];
 for(const h of houses){const cabin=cottage(h);interior.push(cabin);world.add(cabin);
 if(h.collection){const page=pageDisplay(h,collections[h.collection]);displays.push([h.collection,page]);interior.push(page.root);world.add(page.root)}
 }
 const butterflies=gardenButterflies();
 world.add(...butterflies.sprites);
 const flies=fireflies();
 for(let i=0;i<100;i++){const a=i*.7,r=4+(i%17)*.9,x=i%2?pond.x+Math.cos(a)*r:-8+Math.sin(a)*r,z=i%2?pond.z+Math.sin(a)*r:Math.cos(a)*r;
 const rr=radius+Math.max(0,ground(x,z))+1+(i%5)*.21;flies.positions.set([rr*Math.sin(x/radius)*Math.cos(z/radius),rr*Math.cos(x/radius)*Math.cos(z/radius),rr*Math.sin(z/radius)],i*3)}
 const crumbs=Array.from({length:12},()=>new T.Mesh(new T.IcosahedronGeometry(.085,0),new T.MeshLambertMaterial({color:0xe8b463})));world.add(...crumbs);
 const flame = new T.Group();
  for(let i=0;i<13;i++){const a=i*2.4,outer=i<8;
 const tongue=new T.Mesh(new T.SphereGeometry(1,14,12),new T.MeshBasicMaterial({color:outer?0xff8c32:i===12?0x9bdcff:0xffdf79,transparent:true,opacity:outer?.72:.94,depthWrite:false}));
 const radius=outer?.085:.054;tongue.scale.set(radius,.38,radius);tongue.position.set(Math.cos(a)*(outer?.075:.03),.36,Math.sin(a)*(outer?.075:.03));flame.add(tongue)}
 const firelight=new T.PointLight(0xffb365,1.5,5);firelight.position.y=2.85;craft.add(firelight);
  flame.position.set(0, 2.67, 0);
  craft.add(flame);
  world.add(boat.root, craft, player.root, sail);
  sail.position.set(-28, 0, 94);
  const school = [],
    reef = [],
    birds = [];
  for (let i = 0; i < 10; i++) {
    const obj = fish.clone();
    school.push(obj);
    world.add(obj);
  }
  world.add(reefBed());
  const halo=jellyHalo();
  for(const animal of jellyfish){
    const obj=jelly.clone();
    obj.material=jelly.material.clone();
    obj.material.emissive.setHex(0x72e5dc);
    const aura=new T.Sprite(halo.clone());
    aura.position.y=.26;
    aura.scale.setScalar(2.8);
    obj.add(aura);
    obj.position.set(animal.x,animal.depth,animal.z);
    reef.push(obj);
    world.add(obj);
  }
  for(let i=0;i<8;i++){const bird=gull();world.add(bird);birds.push(bird)}
  world.add(
    model((p) => {
      for (const site of sites) {
        const { x, z, kind } = site,
          y = ground(x, z);
        obstacle(x,z,y,.6,.55,1.5);
        if (kind === "dial") {
          for (let j = 0; j < 3; j++)
            p(
              "rock",
              x,
              y + j * 0.33,
              z,
              0.7 - j * 0.12,
              0.34,
              0.69 - j * 0.11,
              "#9c9e87",
              0,
              j,
            );
          if (kind === "dial")
            p("tetra", x, y + 1, z, 0.2, 0.4, 0.1, "#bb955c");
        } else {
          p("box", x, y + 0.85, z, 0.13, 1.7, 0.13, "#80644e");
          if (kind === "pennant")
            p("tetra", x + 0.32, y + 1.56, z, 0.55, 0.22, 0.04, "#df9758");
          else
            p(
              "box",
              x,
              y + 1.4,
              z,
              1.02,
              0.48,
              kind === "mailbox" ? 0.52 : 0.11,
              kind === "mailbox" ? "#ba654b" : "#ac8967",
            );
        }
      }
    }),
  );
  // Lettering is painted on each trail marker and occluded by the landscape.
  for (const site of sites.filter((site) => site.kind !== "dial")) {
    const sign = document.createElement("canvas");
    sign.width = 1024;
    sign.height = 192;
    const ctx = sign.getContext("2d");
    ctx.scale(4,4);
    ctx.fillStyle = "#705c48";
    ctx.fillRect(0, 0, 256, 48);
    ctx.fillStyle = "#f3e6be";
    ctx.font = "bold 19px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      site.name === "Trailhead" ? "← Balloon    Studio ↑" : site.name,
      128,
      24,
      246,
    );
    const texture = new T.CanvasTexture(sign);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy=renderer.capabilities.getMaxAnisotropy();
    texture.repeat.x = -1;
    texture.offset.x = 1;
    const mesh = new T.Mesh(
      new T.BoxGeometry(2.05, 0.38, 0.06),
      new T.MeshLambertMaterial({ map: texture }),
    );
    mesh.position.set(
      site.x,
      ground(site.x, site.z) + (site.kind === "planter" ? 0.75 : 1.42),
      site.z - 0.78,
    );
    world.add(mesh);
  }
  world.traverse((o) => {
    if(o.isMesh){o.receiveShadow=true;if(o!==grass&&o!==land)o.castShadow=true}
  });
  beacon.beam.castShadow=false;beacon.beam.receiveShadow=false;
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 64;
  const ctx = shadowCanvas.getContext("2d"),
    fade = ctx.createRadialGradient(32, 32, 3, 32, 32, 32);
  fade.addColorStop(0, "rgba(35,30,39,.45)");
  fade.addColorStop(1, "rgba(35,30,39,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.45, 1.05),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  world.add(shadow);
  const moving = new Set([
    craft,
    boat.root,
    player.root,
    sail,
    shadow,
    ...butterflies.sprites,
    ...school,
    ...birds,
    ...reef,...crumbs,...interior,beacon.root,sock.mesh,readingLight,landingLight,...tracks,
  ]);
  const anchors = [];
  for (const obj of [...world.children]) {
    if (moving.has(obj)) anchors.push(mobileAnchor(world, obj));
    else bend(obj);
  }
  world.add(sea,flies.group);
  // Store impacts in the sea's own coordinates so a wake stays behind the mover.
  let nextWake=0, nextImpact=0, previousPhase=-1, previousActivity="";
  function waterImpact(contact,t,effort){
      const lat=contact.z/radius,lon=contact.x/radius;
      uniforms.impacts.value[nextImpact].set(radius*Math.sin(lon)*Math.cos(lat),radius*Math.cos(lon)*Math.cos(lat),radius*Math.sin(lat),t);
      uniforms.strength.value[nextImpact]=effort;
      nextImpact=(nextImpact+1)%uniforms.impacts.value.length;
  }
  function disturbWater(s,t,speed){
    const activity=s.rowing?"oars":s.swimming&&s.y>-1.85?"hands":"";
    const phase=activity==="oars"?(s.boat.phase/(Math.PI*2))%1:player.stroke()%1;
    const struck=previousActivity===activity && (s.rowing ? previousPhase<.84 && phase>=.84 : previousPhase<.32 && phase>=.32);
    previousPhase=phase;previousActivity=activity;
    const wakeSpeed=s.rowing?Math.abs(s.boat.speed):speed;
    const wake=activity && wakeSpeed>.7 && t>=nextWake;
    if(wake)nextWake=t+1.4/Math.min(4,wakeSpeed);
    if(!activity||(!struck&&!wake))return;
    for(const side of [-1,1]){
      const effort=!struck?Math.min(.46,wakeSpeed*.13):s.rowing?Math.abs(side<0?s.boat.left:s.boat.right):Math.min(1,.18+speed*.32);
      if(!effort)continue;
      const heading=s.rowing?s.boat.heading:s.facing,reach=side*(struck?(s.rowing?1.48:.43):.25);
      const along=struck?.3:s.rowing?-1.6:-.65;
      const contact=plotPoint(s,reach*Math.cos(heading)+along*Math.sin(heading),-reach*Math.sin(heading)+along*Math.cos(heading));
      waterImpact(contact,t,effort);
    }
  }
  const camera = new T.PerspectiveCamera(60, 1, 0.055, 450),
    desired = new T.Vector3(),
    target = new T.Vector3(),
    eye = new T.Vector3();
  let prev = -1;
  return function draw(s, t, hour) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      px = insideHouse(s.x,s.z) ? Math.max(1/Math.min(devicePixelRatio,2),w/3200,h/2100) : Math.max(.85,w/1720,h/1080),
      rw = Math.ceil(w / px),
      rh = Math.ceil(h / px);
    if (canvas.width !== rw || canvas.height !== rh) {
      renderer.setSize(rw, rh, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const dt = prev < 0 ? 0 : Math.min(0.1, t - prev);
    prev = t;
    sock.update(t,dt);
    for(const obj of interior)obj.userData.update?.(s,dt);
    while(s.trail?.length&&course(s,s.trail[0]).distance<1.9)s.trail.shift();
    tracks.forEach((mark,i)=>{
      const q=s.trail?.[Math.floor(i/3)];mark.visible=!!q;if(!q)return;
      const prev=s.trail[Math.floor(i/3)-1]||s,f=(i%3+1)/3;
      const x=prev.x+wrap(q.x-prev.x)*f,z=prev.z+(q.z-prev.z)*f;
      mark.position.set(x,Math.max(0,ground(x,z))+.09,z)
    });
    const theta = ((hour - 6) * Math.PI) / 12,
      day = T.MathUtils.smoothstep(Math.sin(theta), -0.32, 0.12),
      night = T.MathUtils.smoothstep(-Math.sin(theta), .15, .68);
    beacon.update(t,day);
    butterflies.update(t,day);
    uniforms.light.value = day;
    uniforms.time.value = t;
    uniforms.sun.value.set(Math.cos(theta), Math.sin(theta), -0.48).normalize();
    sky.material.uniforms.sun.value.copy(uniforms.sun.value);
    // Keep illumination and the visible sky in the same transported frame.
    uniforms.sun.value.applyAxisAngle(sun.up,-(s.frameTurn||0));
    sun.position.copy(uniforms.sun.value);
    sun.position.y = Math.max(0.38, Math.abs(sun.position.y));
    sun.target.position.y=Math.max(0,s.y);
    sun.position.normalize().multiplyScalar(105).add(sun.target.position);
    sun.color.set(day>.4?0xffebc1:0xc2d5f4);
    if (t - lastShadow > .04) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow = t;
    }
    light.intensity = 0.9 + day * 1.1 - .61 * night;
    sun.intensity = 0.65 + day * 1.15 - .40 * night;
    grass.material.color.setScalar(0.17 + 0.68 * day - .09 * night);
    light.color.set(day > 0.5 ? 0xffeedb : 0xa7bee8);
    flies.group.visible=day<.42;flies.mat.uniforms.clock.value=t;
 displays.forEach(([key,page])=>page.update(s.pages[key]));
 const indoors=insideHouse(s.x,s.z)&&!s.riding&&s.zoom<1;
 const cabin=insideHouse(s.x,s.z);
 if(cabin){
   const floor=ground(cabin.x,cabin.z), upstairs=s.y-ground(s.x,s.z)>2.8;
   const lamp=upstairs?plotPoint(cabin,2.5,3.1):cabin;
   readingLight.position.set(lamp.x,floor+(upstairs?4.30:2.56),lamp.z);
   readingLight.intensity=upstairs?3.8-day:5-day*2;
   const entry=plotPoint(cabin,1.04,-3.80);
   landingLight.position.set(entry.x,floor+5.12,entry.z);
   landingLight.intensity=upstairs?5.5-3*day:0;
 }
 else {readingLight.intensity=0;landingLight.intensity=0}
 const first=s.first||indoors;
    const flightView=s.basketStep?.flightView??Number(s.riding);
    const cx = Math.sin(s.yaw),
      cz = Math.cos(s.yaw),
      speed = Math.hypot(s.vx, s.vz),
      back = first ? 0 : (s.rowing ? 7 : 5.1+11.9*flightView) + s.zoom;
    const pitch =
      (first
        ? s.pitch
        : T.MathUtils.lerp(s.pitch, -1.24, Math.min(1, s.zoom / 65))) +
      (first ? 0 : -.18-flightView*(.04+Math.min(.65,s.y*.009)));
    eye.set(
      0,
      s.y +
        (s.sleeping ? .24 : s.swimming
          ? 1.53
          : s.rowing
            ? 1.18
            : first
              ? 1.68
              : 1.55+2.75*flightView),
      0,
    );
    desired.set(
      eye.x - cx * back * Math.cos(pitch),
      eye.y - back * Math.sin(pitch),
      eye.z + cz * back * Math.cos(pitch),
    );
    function groundAtCamera(east,north){const p=plotPoint(s,east,north);return ground(p.x,p.z)}
    desired.y = Math.max(
      desired.y,
      groundAtCamera(desired.x,-desired.z) + 0.2,
    );
    if(!first&&!s.riding&&s.zoom<1){for(let i=1;i<=12;i++){const f=i/12,{x,z}=plotPoint(s,desired.x*f,-desired.z*f),h=eye.y+(desired.y-eye.y)*f;
      if(solids.some(o=>{if(h<o.y||h>o.y+o.h)return false;const [dx,dz]=offsets(o,x,z);return Math.abs(dx)<o.w/2+.12&&Math.abs(dz)<o.d/2+.12})){desired.lerpVectors(eye,desired,Math.max(.05,f-.1));break}
    }}
    if(!first && s.swimming && s.zoom<1){
      // Shorten the orbit if a bell or its tentacles lie between the eye and camera.
      const ray=target.subVectors(desired,eye), length=ray.length();
      ray.normalize();
      let clear=length;
      for(const animal of jellyfish){
        const [east,north,up]=roomPoint(s,animal.x,animal.z);
        if(!Number.isFinite(east))continue;
        const r=radius+jellyHeight(animal,t);
        const x=east*r*up/radius, y=r*up-radius-eye.y, z=-north*r*up/radius;
        const along=x*ray.x+y*ray.y+z*ray.z;
        if(along<0||along>clear+.8)continue;
        const cross=x*x+y*y+z*z-along*along;
        if(cross<.64)clear=Math.min(clear,Math.max(0,along-Math.sqrt(.64-cross)));
      }
      desired.copy(eye).addScaledVector(ray,clear);
    }
    camera.position.copy(desired);
    target
      .set(cx * Math.cos(pitch), Math.sin(pitch), -cz * Math.cos(pitch))
      .add(camera.position);
    const orbit = first ? 0 : T.MathUtils.smoothstep(s.zoom, 25, 80);
    if (orbit) {
      const half = Math.atan(
          Math.tan(Math.PI / 6) * Math.min(1, camera.aspect),
        ),
        distance = (58 / Math.sin(half)) * 1.16;
      camera.position.lerp(
        new T.Vector3(
          -cx * distance * 0.36,
          distance * 0.933 - 58,
          cz * distance * 0.36,
        ),
        orbit,
      );
      target.lerp(new T.Vector3(0, -58, 0), orbit);
    }
    camera.lookAt(target);
    const under =
      Math.hypot(camera.position.x, 58 + camera.position.y, camera.position.z) <
      58;
    sea.material.side = under ? T.BackSide : T.FrontSide;
    sky.visible = !under && orbit < 0.98;
    sky.position.copy(camera.position);
    sky.rotation.y=-(s.frameTurn||0);
    scene.background ??= new T.Color();
    scene.background.set(under ? 0x276071 : 0x263449);
    scene.fog.color.set(under ? 0x306b78 : day > 0.5 ? 0xbacfd2 : 0x505a79);
    scene.fog.color.multiplyScalar(1-.58*night);
    if(under){
      const dim=.38+.62*day*(1-T.MathUtils.smoothstep(-s.y,1,16));
      scene.background.multiplyScalar(dim);
      scene.fog.color.multiplyScalar(dim);
    }
    scene.fog.density = under ? 0.067 : 0.006;
    craft.position.set(s.balloon.x, s.balloon.y, s.balloon.z);
    craft.rotation.z = 0.016 * Math.sin(t * 0.7);
    shadow.visible = s.grounded && !cabin && !s.riding && ground(s.x, s.z) > 0;
    shadow.position.set(s.x, s.y + 0.04, s.z);
    shadow.quaternion.setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      new T.Vector3(
        ground(s.x - 0.1, s.z) - ground(s.x + 0.1, s.z),
        0.2,
        ground(s.x, s.z - 0.1) - ground(s.x, s.z + 0.1),
      ).normalize(),
    );
    flame.scale.setScalar(
      s.burner ? 0.92 + 0.16 * Math.sin(t * 24) : 0.40 + 0.05 * Math.sin(t * 9),
    );
    flame.children.forEach((m,i)=>{const oscillation=.5+.5*Math.sin(t*17+i*2.3+Math.sin(t*9+i));m.scale.y=.22+oscillation*.42;m.position.y=m.scale.y;m.rotation.z=.13*Math.sin(t*11+i);m.rotation.x=.1*Math.cos(t*13+i)});
    firelight.intensity=s.burner?5+.8*Math.sin(t*21):.65;
    boat.root.position.set(
      s.boat.x,
      s.rowing ? s.boat.heave || 0 : 0.04 * Math.sin(t * 2),
      s.boat.z,
    );
    boat.root.rotation.set(
      0.035 * Math.sin(t * 1.7),
      s.boat.heading,
      s.rowing ? s.boat.roll || 0 : 0.04 * Math.cos(t * 1.3),
      "YXZ",
    );
    boat.oars.forEach((oar,index)=>poseOar(oar,index,s.boat));
    player.root.visible = !first;
    if (speed > 0.25 && !s.swimming && !s.riding && !s.rowing && !s.toss) {
      const facing = Math.atan2(s.vx, s.vz);
      s.facing +=
        Math.atan2(Math.sin(facing - s.facing), Math.cos(facing - s.facing)) *
        (1 - Math.exp(-dt * 16));
    }
    player.update(s,speed,dt);
    player.tossPose(s,t);
    for(const food of s.food){
      if(food.landed&&!food.ripple){waterImpact(food,t,.44);food.ripple=true}
    }
    pondLife(school,crumbs,s,t,dt);
    reef.forEach((obj, i) => {
      obj.visible = under || s.y < -.8;
      const animal=jellyfish[i], pulse=jellyPulse(animal,t);
      obj.position.y=jellyHeight(animal,t);
      obj.scale.y=1+.1*pulse;
      const darkness=1-day*(1-T.MathUtils.smoothstep(-obj.position.y,1,10));
      obj.material.emissiveIntensity=.05+darkness*(.58+.25*pulse);
      obj.children[0].material.opacity=darkness*(.60+.22*pulse);

    });
    birds.forEach((b, i) => {
      const a = t * 0.11 + i;
      b.position.set(
        18 * Math.sin(a),
        12 + i * 0.65 + Math.sin(a),
        27 + 12 * Math.cos(a),
      );
      b.rotation.y = a + 1.57;
      b.children.slice(1).forEach(
        (m, j) => (m.rotation.z = (j ? 1 : -1) * Math.sin(t * 4 + i) * 0.44),
      );
    });
    sail.rotation.z = 0.035 * Math.sin(t * 0.7);
    disturbWater(s,t,speed);
    anchors.forEach((update) => update());
    centerGlobe(world, s);
    if(s.rowing){
      for(const [index,oar] of boat.oars.entries()){
        handle.set(index ? -.39 : .39,0,0);
        player.reachOar(index,oar.localToWorld(handle));
      }
    }
    boat.root.updateWorldMatrix(true,false);uniforms.hullInverse.value.copy(boat.root.matrixWorld).invert();renderer.render(scene,camera);
  };
}
