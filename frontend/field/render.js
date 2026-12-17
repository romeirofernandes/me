import {seatTurn} from "./fleet.js";
import {visibleSurface} from "./horizon.js";
import {cameraProbe,followView,chaseElevation} from "./follow-camera.js";
import {cockpitPitch,flightDistance,pilotView,posePilot} from "./pilot.js";
import {eating} from "./eating.js";
import {snowfall} from "./snowfall.js";
import {winterWoods} from "./evergreen.js";
import {underwater} from "./underwater.js";
import {pondKoi,reefSchools} from "./fish.js";
import {jellyColony} from "./moon-jelly.js";
import { bicycle,poseCyclist,riderLookDown } from "./bicycle.js";
import { bicycles } from "./cycling.js";
import { habitatTime,oceanTime,waveHeight } from "./waves.js";
import { condensation } from "./condensation.js";
import { createJet } from "./jet.js";
import { renderBudget } from "./quality.js";
import {impactFrame,flashDuration} from "./impact-flash.js";
import {seatBlend,jeepSit} from "./actions.js";
import {motorpool} from "./motorpool.js";
import {jeep,poseJeepOccupant} from "./jeep.js";
import {visitorModels} from "./visitor-models.js";
import {campfire} from "./camp.js";
import {trailMarker,markerObstacles,timberJetty} from "./landmarks.js";
import {lighthouse} from "./lighthouse.js";
import {jellyfish,jellyHeight,jellyPulse} from "./reef.js";
import {reefBed} from "./reef-model.js";
import {traveler} from "./explorer.js";
import {windsock} from './windsock.js';
import {course,plotPoint,roomPoint} from './places.js';
import {mooringPad} from "./apron.js";
import {cottage,pageDisplay} from "./cottages.js";
import {hearth,houses,occupiedHouse} from "./places.js";
import {gulls} from "./gulls.js";
import {pondLife,fireflies,gardenButterflies} from "./ecology.js";
import {radius,wrap} from "./planet.js";
import { bend, mobileAnchor, centerGlobe } from "./globe.js";
import { gripOars, lightForedeck, skiff } from "./skiff.js";
import { anchorage,poseOar,floatBoat,boatDesigns } from "./rowing.js";
import * as T from "three";
import { meadow } from "./meadow.js";
import { terrain, grove } from "./landscape.js";
import { atmosphere } from "./atmosphere.js";
import { balloon } from "./residents.js";
import { sailboat } from "./sloop.js";
import { ground, pond } from "./island.js";
export function createWorld(canvas, sites, collections, mobile) {
  const constrained = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
  const budget = renderBudget(constrained, mobile);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !constrained,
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
  const light = new T.HemisphereLight(0xffefd3, 0x839897, 1.65),
    sun = new T.DirectionalLight(0xffebc1, 1.45);
  scene.add(light, sun, sun.target);
  const warmLight=new T.Color(0xff9453),goldenHour=new T.Color(0xf1c7ad);
  const skyBlue=new T.Color(0xe1efff),cloudHaze=new T.Color(0xbed7e6),groundBounce=new T.Color(0x9d9885);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  const shadowSize = constrained ? 768 : 1536;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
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
  const globeShadow=new T.Matrix4(),inverseGlobe=new T.Matrix4();
  const { sky, sea, uniforms } = atmosphere();
  // Draw at far depth after opaque terrain so hidden sky pixels fail
  // the depth test before the cloud and star shaders run.
  sky.renderOrder=1;
  scene.add(sky);
  const waterLight=underwater(scene);
  const grass = meadow(uniforms.time),
    land = terrain(uniforms.time);
  land.receiveShadow = true;
  const forest=grove(24,uniforms.time), reefs=reefBed(30,uniforms.time);
  world.add(land, ...grass.cells, ...forest);
  let craft = balloon("amber",uniforms.time);
  const jet=createJet(uniforms);
  world.add(jet.root);
  const player = traveler(),
    sail = sailboat();
  let boat = skiff("reed");
  const boats={reed:boat,heron:skiff("heron"),tern:skiff("tern")}, balloons={amber:craft,saffron:balloon("saffron",uniforms.time),copper:balloon("copper",uniforms.time)};
  const trucks=Object.fromEntries(motorpool.map((c,i)=>[c.id,jeep(c,i+1)]));
  const bikes=Object.fromEntries(bicycles.map(spec=>[spec.id,bicycle(spec)]));
  const truckEntries=Object.entries(trucks),boatEntries=Object.entries(boats);
  const extraFleet=[...Object.values(bikes).map(b=>b.root),...Object.values(trucks).map(truck=>truck.root),boats.heron.root,boats.tern.root,balloons.saffron,balloons.copper];
  world.add(...extraFleet);
  const handle=new T.Vector3();

  const beacon=lighthouse();world.add(beacon.root);
  const sock=windsock();world.add(sock.mesh);
  const track=new T.Mesh(new T.CircleGeometry(.16,12),new T.MeshBasicMaterial({color:0x8edcff,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));
  const tracks=Array.from({length:28},()=>track.clone());
  for(const mark of tracks){mark.rotation.x=-Math.PI/2;world.add(mark)}
  const readingLight=new T.PointLight(0xffdaa3,0,8);world.add(readingLight);
  const landingLight=new T.PointLight(0xffd4a0,0,11);world.add(landingLight);
  const interior=[],displays=[],lodges=[];
 for(const h of houses){const cabin=cottage(h),pad=mooringPad(h);interior.push(cabin,pad);world.add(cabin,pad);
 if(h.winter)lodges.push(cabin);
 if(h.collection){const page=pageDisplay(h,collections[h.collection]);displays.push([h.collection,page]);interior.push(page.root);world.add(page.root)}
 }
 const butterflies=gardenButterflies();
 world.add(...butterflies.sprites);
 const camp=campfire();world.add(camp.root);
 const visitors=visitorModels(world,trucks,camp,boats,jet,bikes);
 const flies=fireflies();
 for(let i=0;i<100;i++){const a=i*.7,r=4+(i%17)*.9,x=i%2?pond.x+Math.cos(a)*r:-8+Math.sin(a)*r,z=i%2?pond.z+Math.sin(a)*r:Math.cos(a)*r;
 const fx=i<30?hearth.x+Math.cos(a)*(1+i%6):x,fz=i<30?hearth.z+Math.sin(a)*(1+i%5):z;
 const rr=radius+Math.max(0,ground(fx,fz))+1+(i%5)*.21;flies.positions.set([rr*Math.sin(fx/radius)*Math.cos(fz/radius),rr*Math.cos(fx/radius)*Math.cos(fz/radius),rr*Math.sin(fz/radius)],i*3)}
 const crumbModel=new T.Mesh(new T.IcosahedronGeometry(.085,0),new T.MeshLambertMaterial({color:0xe8b463}));
 const crumbs=Array.from({length:12},()=>crumbModel.clone());world.add(...crumbs);
 const firelight=new T.PointLight(0xffb365,.55,5);
 firelight.position.y=2.85;craft.add(firelight);
  world.add(boat.root, craft, player.root, sail);
  const school=pondKoi(uniforms.time), shoals=reefSchools(uniforms.time),
    reef = jellyColony(jellyfish),
    {birds,update:flyGulls}=gulls();
  world.add(...school,...shoals.fish);

  world.add(...reef);
  world.add(...birds);
  const dock=timberJetty();
  world.add(dock);
  const markers = sites.map(site => {
    const marker = trailMarker(site), y = ground(site.x,site.z);
    marker.position.set(site.x,y,site.z);
    world.add(marker);
    markerObstacles(site,y);
    return marker;
  });
  world.traverse((o) => {
    if(o.isMesh){o.receiveShadow=true;if(o!==land&&!o.userData.noShadow)o.castShadow=true}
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
    player.root, jet.root,
    sail,
    shadow,
    ...butterflies.sprites,
    ...school,...shoals.fish,
    ...birds,
    ...extraFleet,...reef,...crumbs,...interior,...markers,camp.root,dock,beacon.root,sock.mesh,readingLight,landingLight,...tracks,
  ]);
  const anchors = [];
  for (const obj of [...world.children]) {
    if (moving.has(obj)) anchors.push(mobileAnchor(world, obj));
    else bend(obj);
  }
  const pines=winterWoods(),snow=snowfall(world,scene,lodges);
  world.add(...grass.tufts,...reefs,...pines.map(o=>o.root));
  function patch(mesh,reef=false,meadow=false){
    const {center,radius:size}=mesh.boundingSphere??mesh.geometry.boundingSphere;
    const detailed=mesh.geometry,distant=mesh.userData.distant;
    if(distant)distant.boundingSphere=detailed.boundingSphere;
    return {mesh,center,size,detailed,distant,reef,meadow};
  }
  const patches=[
    ...forest.map(mesh=>patch(mesh)),
    ...reefs.map(mesh=>patch(mesh,true)),
    ...[...grass.cells,...grass.tufts].map(mesh=>patch(mesh,false,true)),
  ];
  world.add(sea,flies.group);
  const globeEye=new T.Vector3();
  const surfaceView=new T.Frustum(),clipFromGlobe=new T.Matrix4();
  const drawWater=visibleSurface(sea.geometry,true);
  const drawGround=visibleSurface(land.geometry);
  const trails=condensation(world,jet.root,uniforms.light);
  const sparks=[],frames=new Map();
  function drawImpact(event,t,index,viewer){
    const age=(t-event.start)/flashDuration;
    if(age<0 || age>=1 || course(event,viewer).distance>48)return index;
    if(!sparks[index]){
      const sprite=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,toneMapped:false}));
      sparks[index]={sprite,anchor:mobileAnchor(world,sprite)};
    }
    const {sprite,anchor}=sparks[index],frame=impactFrame(age);
    if(!frames.has(frame)){
      const map=new T.CanvasTexture(frame);map.colorSpace=T.SRGBColorSpace;frames.set(frame,map);
    }
    sprite.visible=true;sprite.material.map=frames.get(frame);
    sprite.material.opacity=1-age*age;
    sprite.scale.setScalar(.8+Math.min(event.strength,14)*.087+age*.6);
    sprite.position.set(event.x,event.y+.23*age,event.z);anchor();
    return index+1;
  }
  // Store impacts in the sea's own coordinates so a wake stays behind the mover.
  const jeepWake={};
  let nextLap=0, nextWake=0, nextImpact=0, previousPhase=-1, previousActivity="";
  function waterImpact(contact,t,effort){
      const lat=contact.z/radius,lon=contact.x/radius;
      uniforms.lastImpact.value=t;
      uniforms.impacts.value[nextImpact].set(radius*Math.sin(lon)*Math.cos(lat),radius*Math.cos(lon)*Math.cos(lat),radius*Math.sin(lat),t);
      uniforms.strength.value[nextImpact]=effort;
      nextImpact=(nextImpact+1)%uniforms.impacts.value.length;
  }
  function disturbWater(s,t,speed){
    const activity=s.rowing?"oars":s.swimming&&s.y>(s.surface||0)-1.85?"hands":"";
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
  const walkEye=new T.Vector3(),walkLook=new T.Quaternion();
  const upAxis=new T.Vector3(0,1,0);
  const mirrorCamera=new T.PerspectiveCamera(28,1.35,.25,camera.far),look=new T.Vector3(),target2=new T.Vector3();
  let mirrorTurn=0, nextMirror=0;
  let prev = -1;
  const follow={reach:1,raise:0};
  let globeDistance=0,ridge=0,framing=1;
  // The canvas fills its CSS box. Observe changes instead of reading layout
  // immediately after HUD writes on every frame.
  let w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
  const resize=new ResizeObserver(([{contentRect}])=>{
    w=Math.max(1,Math.round(contentRect.width));
    h=Math.max(1,Math.round(contentRect.height));
  });
  resize.observe(canvas);
  return function draw(s, t, hour) {
    const quality = budget(prev < 0 ? 0 : t - prev);
    const px = Math.max(1/Math.min(devicePixelRatio, 1.6), Math.sqrt(w*h/quality.pixels)),
      rw = Math.ceil(w / px),
      rh = Math.ceil(h / px);
    if (canvas.width !== rw || canvas.height !== rh) {
      renderer.setSize(rw, rh, false);
    }
    if(!globeDistance || camera.aspect!==w/h){
      camera.aspect = w / h;
      // Retain some peripheral vision on phones, especially in the
      // driver's seat. Use the projected width for vehicle follow distance.
      camera.fov=60+14*(1-T.MathUtils.smoothstep(camera.aspect,.31,.93));
      framing=camera.aspect*Math.tan(camera.fov*Math.PI/360)*Math.sqrt(3);
      // Size the far plane to include the entire globe on narrow screens,
      // even when the orbital camera is beyond the normal 450 m range.
      const half=Math.atan(Math.tan(T.MathUtils.degToRad(camera.fov)*.5)*Math.min(1,camera.aspect));
      globeDistance=(radius+19)*1.09/Math.sin(half);
      camera.far=Math.max(450,globeDistance+radius+32);
      camera.updateProjectionMatrix();
    }
    const dt = prev < 0 ? 0 : Math.max(0, Math.min(0.1, t - prev));
    const nature=habitatTime(s,t);
    const tide = uniforms.tide.value = oceanTime(s,t);
    prev = t;
    craft=balloons[s.balloon.id];boat=boats[s.boat.id];
    const truck=trucks[s.jeep.id],darkness=T.MathUtils.clamp(-Math.sin((hour-6)*Math.PI/12)*2,0,1);
    for(const [id,model] of truckEntries){
      const v=s.fleet[id],distance=Math.hypot(course(s,v).distance,s.y-v.y,s.zoom*.57);
      model.update(v,darkness,dt,tide,distance,quality.houseRange*.454,v===s.vehicle);
    }
    let visibleSparks=0;
    for(const event of s.impacts){
      visibleSparks=drawImpact(event,t,visibleSparks,s);
      if(!event.other)continue;
      const u=(t-event.start)/.32;
      if(u<0 || u>=1)continue;
      const kick=Math.sin(2*Math.PI*u)*(1-u)**2*Math.min(event.strength/10,1);
      for(const id of [event.car,event.other]){
        const car=s.fleet[id],direction=course(car,event).bearing-car.heading;
        trucks[id].root.rotation.x+=.105*kick*Math.cos(direction);
        trucks[id].root.rotation.z-=.11*kick*Math.sin(direction);
      }
    }
    for(let i=visibleSparks;i<sparks.length;i++)sparks[i].sprite.visible=false;
    let nearestBoat=null, boatDistance=10;
    const fleet=Object.values(s.fleet);
    for(const v of fleet){
      if(v.kind==="bike"){
        const model=bikes[v.id],distance=course(s,v).distance;
        model.root.visible=distance<43 && s.zoom<26;
        if(model.root.visible)model.update(v,tide,dt,distance);
      }
      if(v.kind==="balloon"){
        const heat=balloons[v.id].userData.update(v,s,dt,nature,quality);
        if(v===s.balloon)firelight.intensity=.5+5.25*heat;
      }
      if(v.kind==="boat"){
        const b=boats[v.id];
        floatBoat(v,tide);
        if(s.vehicle===v&&!s.vehicleStep)s.y=v.heave;
        b.root.position.set(v.x,v.heave,v.z);
        b.root.rotation.set(v.pitch,v.heading,v.roll,"YXZ");
        b.oars.forEach((o,i)=>poseOar(o,i,v));
        if(darkness>0 && s.zoom<15){
          const gap=Math.hypot(course(s,v).distance,s.y-v.heave);
          if(gap<boatDistance){nearestBoat=v;boatDistance=gap}
        }
      }
    }
    if(firelight.parent!==craft)craft.add(firelight);
    sock.update(t,dt);
    // Skip whole buildings beyond the horizon, including their shadow pass.
    // Leave enough margin for the chase camera and the tallest rooftops.
    const horizon=radius*Math.acos(radius/(radius+Math.max(0,s.y)+12))+66;
    grass.reach.value=quality.flora;
    grass.tufts[0].geometry.setDrawRange(0,3*quality.blades);
    for(const wood of pines)wood.update(s,quality.houseRange);
    const theta = ((hour - 6) * Math.PI) / 12,
      day = T.MathUtils.smoothstep(Math.sin(theta), -0.32, 0.12),
      night = T.MathUtils.smoothstep(-Math.sin(theta), .15, .68);
    camp.update(s,t,quality);
    for(const obj of interior){
      const groundDistance=course(s,obj.position).distance;
      const distance=Math.hypot(groundDistance,s.y-obj.position.y,s.zoom);
      obj.visible=(s.zoom>12 || groundDistance<horizon)&&distance<(obj.userData.maxDistance??Infinity);
      if(obj.visible)obj.userData.update?.(s,dt,distance,day,nature,quality,hour);
    }
    while(s.trail?.length&&course(s,s.trail[0]).distance<1.9)s.trail.shift();
    tracks.forEach((mark,i)=>{
      const q=s.trail?.[Math.floor(i/3)];mark.visible=!!q;if(!q)return;
      const prev=s.trail[Math.floor(i/3)-1]||s,f=(i%3+1)/3;
      const x=prev.x+wrap(q.x-prev.x)*f,z=prev.z+(q.z-prev.z)*f;
      mark.position.set(x,Math.max(0,ground(x,z))+.09,z)
    });
    beacon.update(t,day);
    butterflies.update(t,day);
    uniforms.light.value = day;
    uniforms.time.value = t;
    uniforms.weather.value=nature;
    const seatedTurn=s.basketStep||s.vehicleStep?0:seatTurn(s.vehicle,s);
    const frameTurn=(s.frameTurn||0)+seatedTurn;
    uniforms.skyTurn.value=frameTurn%(Math.PI*2);
    uniforms.sun.value.set(Math.cos(theta), Math.sin(theta), -0.48).normalize();
    sky.material.uniforms.sun.value.copy(uniforms.sun.value);
    // Keep illumination and the visible sky in the same transported frame.
    uniforms.sun.value.applyAxisAngle(sun.up,-frameTurn);
    sun.position.copy(uniforms.sun.value);
    const moon=uniforms.sun.value.y<-.105;
    if(moon)sun.position.negate();
    sun.position.y = Math.max(.21, sun.position.y);
    sun.target.position.y=Math.max(0,s.y);
    sun.position.normalize().multiplyScalar(105).add(sun.target.position);
    const sunset=1-T.MathUtils.smoothstep(Math.abs(uniforms.sun.value.y),.02,.45);
    sun.color.set(moon?0xa7c6f3:0xfff0d7);
    if(!moon)sun.color.lerp(warmLight,sunset*.89);
    // A cached map is anchored to the ground. A moving chassis would
    // otherwise receive its own shadow from several frames ago.
    const movingJeep=s.driving && (Math.abs(s.jeep.speed)>.1 || Math.abs(s.jeep.vy)>.1 || s.jeep.float>0);
    if (movingJeep || t < lastShadow || t - lastShadow >= quality.shadowInterval) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow = t;
    }
    const cabin=occupiedHouse(s);
    light.intensity = .9 + day * .63 - (cabin?.61:.458) * night;
    sun.intensity=moon?.18+.185*night:2.45*T.MathUtils.smoothstep(uniforms.sun.value.y,-.133,.23)+.185;
    light.color.set(0x9db7e7).lerp(skyBlue,day);
    light.groundColor.set(0x6d7991).lerp(groundBounce,day);
    flies.group.visible=day<.42;flies.mat.uniforms.clock.value=t;
 displays.forEach(([key,page])=>{if(page.root.visible)page.update(s.pages[key])});
 jet.update(s,quality.heatHaze && !reducedMotion.matches);
 const indoors=cabin&&!s.riding&&s.zoom<1;
 if(cabin){
   light.intensity+=.24+.29*(1-day);
   readingLight.color.setHex(0xffdaa3);
   const floor=ground(cabin.x,cabin.z), upstairs=s.y-ground(s.x,s.z)>2.8;
   const lamp=upstairs?plotPoint(cabin,2.5,3.1):plotPoint(cabin,.35,1.42);
   readingLight.position.set(lamp.x,floor+(upstairs?4.30:2.56),lamp.z);
   readingLight.intensity=upstairs?3.8-day:5-day*2;
   const lamp2=upstairs?plotPoint(cabin,1.04,-3.80):plotPoint(cabin,-1.92,3.31);
   landingLight.position.set(lamp2.x,floor+(upstairs?5.12:1.04),lamp2.z);
   landingLight.color.setHex(upstairs?0xffd7a4:0xff974e);
   const flicker=1+.092*Math.sin(nature*6.3)+.063*Math.cos(nature*11.4);
   landingLight.intensity=upstairs?5.5-3*day:4.4*flicker;
 }
 else {
   readingLight.intensity=0; landingLight.intensity=0;
   landingLight.color.setHex(0xffd4a0);
   // Borrow the cabin's reading light outside. No additional light loop
   // on every surface, even with a full fleet on the water at night.
   if(nearestBoat){
     const brightness=darkness*(1-T.MathUtils.smoothstep(boatDistance,4,10));
     lightForedeck(boats[nearestBoat.id],nearestBoat,readingLight,brightness);
   }
   if(day<1 && s.zoom<25){
     const nearby=houses.find(h=>{const [east,north]=roomPoint(h,s.x,s.z);
       return Math.abs(east)<18 && north<2 && north>-23});
     if(nearby){
       const porch=plotPoint(nearby,1.02,-5.17);
       landingLight.position.set(porch.x,ground(nearby.x,nearby.z)+1.9,porch.z);
       landingLight.intensity=5*(1-day);
     }
   }
 }
 // Let nearby luminous animals illuminate the shelf under their bells.
 if (s.swimming && !cabin && s.y < -.7 && s.zoom < 1) {
   let closest=null, gap=8;
   for(const animal of jellyfish){
     const [east,north]=roomPoint(s,animal.x,animal.z);
     const distance=Math.hypot(east,north,jellyHeight(animal,nature)-s.y-1);
     if(distance<gap){closest=animal;gap=distance}
   }
   if(closest){
     readingLight.position.set(closest.x,jellyHeight(closest,nature)+.3,closest.z);
     readingLight.color.setHex(0x8be5d9);
     readingLight.intensity=(1-T.MathUtils.smoothstep(gap,4,8))*(2+.4*jellyPulse(closest,nature));
   }
 }
 const first=s.first||indoors;
    const jeepView=s.driving?jeepSit(s.vehicleStep?.progress??1):0;
    const flightView=s.basketStep?.flightView??Number(s.riding);
    const close=s.camp&&!reducedMotion.matches?eating(s.camp,t).cam:0;
    const campDistance=(3.05-1.23*close)/Math.min(1,camera.aspect*1.12);
    const pilot=pilotView(s,framing,first);
    const yaw=pilot?.yaw??(s.yaw+seatedTurn),
      cx = Math.sin(yaw),cz = Math.cos(yaw),
      speed = Math.hypot(s.vx, s.vz),
      back = pilot?.back ?? (first ? 0 : (s.flight ? flightDistance(s.flight.speed,framing) : s.driving ? 5.1+jeepView : s.cycling ? 4.73+.64*(s.bikePace||0) : s.rowing ? 7 : s.camp ? campDistance : 5.1+(13.35+1.48*Math.max(0,1-camera.aspect))*flightView) + s.zoom);
    let pitch = pilot?.pitch ??
      (first
        ? s.pitch
        : T.MathUtils.lerp(s.pitch, -1.24, Math.min(1, s.zoom / 65))) +
      (s.camp?(first?-.517:-.135+.06*close):s.cycling?(first?-riderLookDown:-.278-.038*(s.bikePace||0)-.36*(s.bikeGrade||0)):s.flight ? (first ? cockpitPitch(s,camera.aspect) : -.58) : first ? 0 : -.18-flightView*(.04+Math.min(.65,s.y*.009)));
    eye.set(
      pilot?.x??0,
      s.y +
        (s.flight ? (pilot?.height??(first ? .62 : 1.41)) : s.cycling ? (first?1.455:1.19) : s.driving ? T.MathUtils.lerp(first?1.68:1.55,first?1.15:1.45,jeepView) : s.sleeping ? .24 : s.camp ? (first?1.624:1.268+.11*close) : s.swimming
          ? 1.53
          : s.rowing
            ? 1.18
            : first
              ? 1.68
              : 1.55+3.51*flightView),
      s.camp ? (first?.461:-.381+.29*close) : pilot?.z??0,
    );
    if(s.swimming&&first){
      const reach=1.02*(s.swimExtension||0)*Math.sin(s.swimPitch||0);
      eye.x+=reach*Math.sin(s.facing);
      eye.z-=reach*Math.cos(s.facing);
    }
    if(s.cycling&&!first&&s.zoom<1){
      const elevation=chaseElevation(s,yaw,back,eye.y);
      ridge=Math.max(elevation,T.MathUtils.damp(ridge,elevation,5.8,dt));
      pitch=Math.min(pitch,-ridge);
    }else ridge=0;
    if(!first&&!s.flight)pitch=Math.max(-1.51,pitch);
    desired.set(
      eye.x - cx * back * Math.cos(pitch),
      eye.y - back * Math.sin(pitch),
      eye.z + cz * back * Math.cos(pitch),
    );
    const probe=cameraProbe(s,desired.x,desired.y,desired.z);
    const clearance=(first||s.flight||s.swimming) ? .22 : .76;
    const lift=Math.max(0,ground(probe.x,probe.z)+clearance-probe.y);
    desired.y+=lift;
    if(!first&&!s.flight&&!s.riding&&s.zoom<1){
      followView(s,eye,desired,follow,dt);
    }else{
      follow.reach=1;follow.raise=0;follow.yaw=undefined;
    }
    if(!first && s.swimming && s.zoom<1){
      // Shorten the orbit if a bell or its tentacles lie between the eye and camera.
      const ray=target.subVectors(desired,eye), length=ray.length();
      ray.normalize();
      let clear=length;
      for(const animal of jellyfish){
        const [east,north,up]=roomPoint(s,animal.x,animal.z);
        if(!Number.isFinite(east))continue;
        const r=radius+jellyHeight(animal,nature);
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
    if((lift>0||follow.raise>0)&&back>0)target.copy(eye);
    const orbit = first ? 0 : T.MathUtils.smoothstep(s.zoom, 25, 80);
    if (orbit) {
      const distance=globeDistance;
      camera.position.lerp(
        new T.Vector3(
          -cx * distance * 0.36,
          distance * 0.933 - radius,
          cz * distance * 0.36,
        ),
        orbit,
      );
      target.lerp(new T.Vector3(0, -radius, 0), orbit);
    }
    if(follow.raise>0&&camera.position.y>eye.y)camera.up.set(cx,0,-cz);
    else camera.up.set(0,1,0);
    camera.lookAt(target);
    if(s.flight){
      const spin=first && !reducedMotion.matches ? (s.flight.roll?.angle||0) : 0;
      camera.rotateZ((spin+s.flight.bank*(first?.78:.12))*(1-orbit));
    }
    const altitude = Math.hypot(camera.position.x, radius + camera.position.y, camera.position.z)-radius;
    let surface=0;
    if(Math.abs(altitude)<1.3){
      const scale=radius/(radius+camera.position.y);
      const p=plotPoint(s,camera.position.x*scale,-camera.position.z*scale);
      surface=waveHeight(p.x,p.z,tide);
    }
    const under = uniforms.submerged.value = altitude < surface;
    waterLight(s,t,day,uniforms.sun.value,under);
    sea.material.side = under ? T.BackSide : T.FrontSide;
    sky.visible = !under;
    sky.material.uniforms.orbit.value=orbit;
    sky.position.copy(camera.position);
    sky.rotation.y=-frameTurn;
    scene.background ??= new T.Color();
    scene.background.set(under ? 0x12506a : 0x263449);
    if(under)scene.fog.color.set(0x206b81);
    else scene.fog.color.set(0x576588).lerp(cloudHaze,day).lerp(goldenHour,sunset*day*.82);
    scene.fog.color.multiplyScalar(1-.58*night);
    if(under){
      const dim=.38+.62*day*(1-T.MathUtils.smoothstep(-s.y,1,16));
      scene.background.multiplyScalar(dim);
      scene.fog.color.multiplyScalar(dim);
    }
    scene.fog.density = under ? 0.067 : .006*(1-orbit);
    const jeepClimb=s.driving?s.vehicleStep:null;
    const shadowFloor=ground(s.x,s.z);
    shadow.visible = (s.grounded || !!jeepClimb) && !cabin && !s.riding && shadowFloor>0;
    shadow.material.opacity=jeepClimb?1-T.MathUtils.smoothstep(jeepClimb.progress,.13,.62):1;
    shadow.position.set(s.x,(jeepClimb?shadowFloor:s.y)+.04,s.z);
    shadow.quaternion.setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      new T.Vector3(
        ground(s.x - 0.1, s.z) - ground(s.x + 0.1, s.z),
        0.2,
        ground(s.x, s.z - 0.1) - ground(s.x, s.z + 0.1),
      ).normalize(),
    );
    player.root.visible = !s.flight && (!first || !!s.camp || s.cycling || s.driving || s.rowing || s.swimming || !!s.toss);
    if (!s.flight && !s.driving && !s.cycling && speed > 0.25 && !s.swimming && !s.riding && !s.rowing && !s.toss) {
      const facing = Math.atan2(s.vx, s.vz);
      s.facing +=
        Math.atan2(Math.sin(facing - s.facing), Math.cos(facing - s.facing)) *
        (1 - Math.exp(-dt * 16));
    }
    player.update(s,speed,dt);
    player.perspective(first);
    player.tossPose(s,t);
    player.fightPose(s,t);
    for(const food of s.food){
      if(food.landed&&!food.ripple){waterImpact(food,t,.44);food.ripple=true}
    }
    while(crumbs.length<s.food.length){
      const crumb=crumbs[0].clone();crumbs.push(crumb);
      anchors.push(mobileAnchor(world,crumb));
    }
    const nearPond=Math.hypot(course(s,pond).distance,s.y,s.zoom)<quality.flora+5;
    // Food still needs simulation when the player moves away.
    if(nearPond||s.food.length)pondLife(school,crumbs,s,t,dt);
    else for(const crumb of crumbs)crumb.visible=false;
    for(const koi of school)koi.visible=nearPond;
    shoals.update(s,nature,under);
    reef.forEach((obj, i) => {
      obj.visible=(under||s.y<-.8)&&course(s,jellyfish[i]).distance<23;
      if(obj.visible)obj.userData.update(nature,day);
    });
    flyGulls(s,nature,under);
    sail.userData.update(s,tide,nature);
    if(sail.visible&&t>=nextLap&&course(s,anchorage).distance<22){
      const side=sail.rotation.z>0?1:-1;
      const crest=plotPoint(anchorage,side*1.04,Math.sin(t*2));
      waterImpact(crest,t,.21+Math.abs(sail.rotation.z));
      nextLap=t+.62;
    }
    disturbWater(s,t,speed);
    // Floating Jeeps leave a wake from the propeller and a bow wave at speed.
    for(const v of fleet){
      if((v.kind!=="jeep"&&v.kind!=="bike")||!(v.float>.5)||Math.abs(v.speed)<.8||t<(jeepWake[v.id]||0))continue;
      jeepWake[v.id]=t+.9/Math.min(5,Math.abs(v.speed));
      const sn=Math.sin(v.heading),cs=Math.cos(v.heading);
      for(const [side,along,effort] of v.kind==="bike"?[[-.52,-1,.32],[.52,-1,.32]]:[[0,-1.9,.5],[-.9,1.7,.3],[.9,1.7,.3]])
        waterImpact(plotPoint(v,side*cs+along*sn,along*cs-side*sn),t,effort*Math.min(1,Math.abs(v.speed)/4));
    }
    anchors.forEach((update) => update());
    trails(s,t);
    centerGlobe(world, s);
    snow(s,t,day,reducedMotion.matches,quality);
    visitors.update(s,t,dt);
    if(s.flight?.transfer)posePilot(player,jet.root,s.flight.transfer);
    if(s.camp)camp.local.hold(s,t,player);
    const seated=s.vehicleStep?seatBlend(s.vehicleStep.progress):1;
    if(s.driving){
      poseJeepOccupant(player,truck,s.seat,s.vehicleStep?.progress);
      if(first && jeepView>0){
        walkEye.copy(camera.position);walkLook.copy(camera.quaternion);
        const side=s.seat===0?-.43:.43,look=s.yaw-s.jeep.heading;
        const base=eye.set(side,1.692,-.414);
        camera.position.copy(truck.root.localToWorld(desired.copy(base)));
        target.set(Math.sin(look)*Math.cos(s.pitch),Math.sin(s.pitch),Math.cos(look)*Math.cos(s.pitch)).add(base);
        truck.root.localToWorld(target);
        camera.up.copy(truck.root.localToWorld(base.add(upAxis))).sub(camera.position).normalize();
        camera.lookAt(target);
        if(jeepView<1){camera.position.lerp(walkEye,1-jeepView);camera.quaternion.slerp(walkLook,1-jeepView)}
      }
    }

    if(s.cycling){
      const bike=bikes[s.vehicle.id];
      const bikePitch=(s.bikeGrade??s.vehicle.pitch)*.68;
      poseCyclist(player,bike,seated,first?bikePitch:undefined);
      if(first){
        // Steady the rider's eye around the headset. Rapid changes
        // between the two contact heights should not fling the grips
        // from the centre of the screen to below the viewport.
        const yaw=s.vehicle.heading,portrait=1-Math.min(1,camera.aspect);
        // Lean over the stem to look down. Rotating in place would expose
        // the clipped ends of the sleeves and the empty saddle.
        const glance=Math.max(0,-s.pitch);
        const back=.72+.315*portrait-glance*(.59+.22*portrait),rise=.441+.18*portrait;
        const horizontal=back*Math.cos(bikePitch)-rise*Math.sin(bikePitch);
        const vertical=rise*Math.cos(bikePitch)+back*Math.sin(bikePitch);
        bike.root.localToWorld(eye.set(0,1.154,.238));
        eye.x-=Math.sin(yaw)*horizontal;
        eye.y+=vertical;
        eye.z+=Math.cos(yaw)*horizontal;
        camera.position.lerp(eye,seated);
        camera.rotateX(-Math.cos(s.yaw-yaw)*bikePitch*seated);
        if(!reducedMotion.matches)camera.rotateZ(s.vehicle.roll*.243*seated);
      }
    }
    if(s.rowing)gripOars(player,boat.oars,handle,seated);
    boatEntries.forEach(([id,b],i)=>{
      const design=boatDesigns[id];
      uniforms.hullMotion.value[i].set(s.fleet[id].speed,design.sheer,design.transom?.62:0);
      b.hull.updateWorldMatrix(true,false);uniforms.hullInverse.value[i].copy(b.hull.matrixWorld).invert();
    });
    world.worldToLocal(globeEye.copy(camera.position));
    // Distances in the camera's actual frame include the chase offset,
    // orbit height and the way the ground curves away at the poles.
    for(const {mesh,center,size,meadow,reef,detailed,distant} of patches){
      const gap=globeEye.distanceTo(center);
      if(meadow){
        mesh.visible=s.zoom<25 && gap-size<quality.flora+.8;
        if(mesh.visible&&mesh.isInstancedMesh){
          const fade=T.MathUtils.smoothstep(gap-.56*size,5,quality.flora);
          mesh.count=Math.ceil(mesh.instanceMatrix.count*(1-.83*fade));
        }
      }else if(reef){
        mesh.visible=gap-size<(under?36:15)&&s.zoom<20;
      }else{
        const range=gap-size*.5;
        mesh.visible=gap-size<horizon||s.zoom>12;
        const close=range<quality.trees+(mesh.geometry===detailed?1:-1);
        mesh.geometry=close?detailed:distant;
        mesh.visible&&=mesh.geometry.index?.count!==0;
        mesh.castShadow=range<quality.trees+6&&s.zoom<28;
      }
    }
    // Both surfaces only receive shadows. Retain the full horizon for
    // the rear-view mirrors, which look outside the driver's view.
    const mirrors=s.driving && first;
    if(!mirrors){
      camera.updateMatrixWorld();
      clipFromGlobe.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(world.matrixWorld);
      surfaceView.setFromProjectionMatrix(clipFromGlobe);
    }
    drawWater(globeEye,under,mirrors?null:surfaceView);
    drawGround(globeEye,under,mirrors?null:surfaceView);
    // The world recentres around the player every step. Between shadow
    // passes project into the globe frame of the saved map, or shadows
    // on static things slide along the road as the player rides past.
    const refreshShadow=renderer.shadowMap.needsUpdate;
    if(!refreshShadow)sun.shadow.matrix.multiplyMatrices(globeShadow,inverseGlobe.copy(world.matrixWorld).invert());
    // Each mirror needs a second scene pass. Only pay for the one
    // being refreshed, and only when looking out of the cab.
    if(mirrors && t>=nextMirror){
      nextMirror=Math.max(nextMirror+quality.mirrorInterval,t+quality.mirrorInterval*.55);
      const m=truck.mirrors[mirrorTurn++%truck.mirrors.length];
      const target=truck.mirrorTarget(m);
      mirrorCamera.aspect=m.size[0]/m.size[1];mirrorCamera.fov=m.size[0]/m.size[1]>2?13:27;mirrorCamera.updateProjectionMatrix();
      m.eye.getWorldPosition(mirrorCamera.position);
      m.aim.getWorldPosition(handle);
      mirrorCamera.up.copy(truck.root.localToWorld(look.set(0,1,0))).sub(truck.root.getWorldPosition(target2)).normalize();
      mirrorCamera.lookAt(handle);
      sky.position.copy(mirrorCamera.position);
      m.glass.visible=false;
      renderer.setRenderTarget(target);renderer.render(scene,mirrorCamera);renderer.setRenderTarget(null);
      m.glass.visible=true;sky.position.copy(camera.position);
    }
    renderer.render(scene,camera);
    if(refreshShadow)globeShadow.multiplyMatrices(sun.shadow.matrix,world.matrixWorld);
  };
}
