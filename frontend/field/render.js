import { bend, mobileAnchor, centerGlobe } from "./globe.js";
import { skiff } from "./rowing.js";
import * as T from "three";
import { terrain, meadow, grove, model } from "./landscape.js";
import { atmosphere } from "./atmosphere.js";
import { balloon, traveler, wildlife } from "./residents.js";
import { ground, pond } from "./island.js";
export function createWorld(canvas, sites) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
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
  scene.add(light, sun);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -68,
    right: 68,
    top: 68,
    bottom: -68,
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
  const flame = new T.Group();
  for (const [r, h, color] of [
    [0.145, 0.81, 0xff9339],
    [0.086, 0.55, 0xffdf86],
    [0.055, 0.21, 0x9ad7ff],
  ]) {
    const tongue = new T.Mesh(
      new T.SphereGeometry(1, 12, 9),
      new T.MeshBasicMaterial({ color }),
    );
    tongue.scale.set(r, h * 0.5, r);
    tongue.position.set((0.15 - r) * 0.55, h * 0.48, 0);
    flame.add(tongue);
  }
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
  for (let i = 0; i < 55; i++) {
    const obj = jelly.clone();
    obj.position.set(
      Math.sin(i * 2.4) * (72 + (i % 10)),
      -6 - (i % 10),
      Math.cos(i * 2.4) * (84 + (i % 11)),
    );
    reef.push(obj);
    world.add(obj);
  }
  const wing = new T.ConeGeometry(0.19, 0.73, 3);
  wing.rotateZ(Math.PI / 2);
  const plumage = new T.MeshLambertMaterial({ color: 0x514f59 });
  for (let i = 0; i < 8; i++) {
    const bird = new T.Group();
    for (const side of [-1, 1]) {
      const mesh = new T.Mesh(wing, plumage);
      mesh.position.x = side * 0.28;
      mesh.scale.set(side, 0.32, 0.88);
      bird.add(mesh);
    }
    world.add(bird);
    birds.push(bird);
  }
  world.add(
    model((p) => {
      for (const site of sites) {
        const { x, z, kind } = site,
          y = ground(x, z);
        if (kind === "planter") {
          for (const side of [-1, 1]) {
            p("box", x + side * 0.7, y + 0.18, z, 0.1, 0.35, 1.5, "#926e54");
            p("box", x, y + 0.18, z + side * 0.7, 1.5, 0.35, 0.1, "#ad8962");
          }
          for (let j = 0; j < 10; j++) {
            const a = j * 2.4;
            p(
              "rod",
              x + 0.4 * Math.cos(a),
              y + 0.4,
              z + 0.4 * Math.sin(a),
              0.025,
              0.8,
              0.025,
              "#587753",
            );
            p(
              "rock",
              x + 0.4 * Math.cos(a),
              y + 0.83,
              z + 0.4 * Math.sin(a),
              0.14,
              0.09,
              0.14,
              "#e5bb72",
            );
          }
        } else if (kind === "cairn" || kind === "dial") {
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
    sign.width = 256;
    sign.height = 48;
    const ctx = sign.getContext("2d");
    ctx.fillStyle = "#705c48";
    ctx.fillRect(0, 0, 256, 48);
    ctx.fillStyle = "#f3e6be";
    ctx.font = "bold 19px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      site.name === "Trailhead" ? "←  Balloon   Pond  →" : site.name,
      128,
      24,
      246,
    );
    const texture = new T.CanvasTexture(sign);
    texture.colorSpace = T.SRGBColorSpace;
    texture.magFilter = T.NearestFilter;
    const mesh = new T.Mesh(
      new T.BoxGeometry(2.05, 0.38, 0.06),
      new T.MeshLambertMaterial({ map: texture }),
    );
    mesh.position.set(
      site.x,
      ground(site.x, site.z) + (site.kind === "planter" ? 0.75 : 1.42),
      site.z - 0.78,
    );
    // The outward face of a box at negative Z reverses its U axis.
    mesh.scale.x = 1;
    world.add(mesh);
  }
  world.traverse((o) => {
    if (o.isMesh && o !== grass && o !== land) o.castShadow = true;
  });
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
    ...school,
    ...birds,
    ...reef,
  ]);
  const anchors = [];
  for (const obj of [...world.children]) {
    if (moving.has(obj)) anchors.push(mobileAnchor(world, obj));
    else bend(obj);
  }
  world.add(sea);
  const ripples = [];
  for (let i = 0; i < 5; i++) {
    const ring = new T.Mesh(
      new T.RingGeometry(0.96, 1, 36),
      new T.MeshBasicMaterial({
        color: 0xd8f2e3,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 3;
    scene.add(ring);
    ripples.push(ring);
  }
  const camera = new T.PerspectiveCamera(60, 1, 0.055, 450),
    desired = new T.Vector3(),
    target = new T.Vector3(),
    eye = new T.Vector3();
  let prev = -1,
    walk = 0,
    view = null;
  return function draw(s, t, hour) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      px = Math.max(1.4, Math.max(w / 1080, h / 720)),
      rw = Math.ceil(w / px),
      rh = Math.ceil(h / px);
    if (canvas.width !== rw || canvas.height !== rh) {
      renderer.setSize(rw, rh, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const dt = prev < 0 ? 0 : Math.min(0.1, t - prev);
    prev = t;
    const theta = ((hour - 6) * Math.PI) / 12,
      day = T.MathUtils.smoothstep(Math.sin(theta), -0.32, 0.12);
    uniforms.light.value = day;
    uniforms.time.value = t;
    uniforms.sun.value.set(Math.cos(theta), Math.sin(theta), -0.48).normalize();
    sun.position.copy(uniforms.sun.value);
    sun.position.y = Math.max(0.38, Math.abs(sun.position.y));
    sun.position.normalize().multiplyScalar(105);
    if (t - lastShadow > (s.riding ? 0.18 : 1)) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow = t;
    }
    light.intensity = 0.9 + day * 1.1;
    sun.intensity = 0.65 + day * 1.15;
    grass.material.color.setScalar(0.17 + 0.68 * day);
    light.color.set(day > 0.5 ? 0xffeedb : 0xa7bee8);
    const cx = Math.sin(s.yaw),
      cz = Math.cos(s.yaw),
      speed = Math.hypot(s.vx, s.vz),
      back = s.first ? 0 : (s.riding ? 17 : s.rowing ? 7 : 5.1) + s.zoom;
    const pitch =
      (s.first
        ? s.pitch
        : T.MathUtils.lerp(s.pitch, -1.24, Math.min(1, s.zoom / 65))) +
      (s.first ? 0 : s.riding ? -0.22 - Math.min(0.65, s.y * 0.009) : -0.18);
    eye.set(
      0,
      s.y +
        (s.swimming
          ? 1.53
          : s.rowing
            ? 1.18
            : s.first
              ? 1.68
              : s.riding
                ? 4.3
                : 1.55),
      0,
    );
    desired.set(
      eye.x - cx * back * Math.cos(pitch),
      eye.y - back * Math.sin(pitch),
      eye.z + cz * back * Math.cos(pitch),
    );
    desired.y = Math.max(
      desired.y,
      ground(s.x + desired.x, s.z - desired.z) + 0.2,
    );
    if (view !== s.first || dt === 0) camera.position.copy(desired);
    else camera.position.lerp(desired, 1 - Math.exp(-dt * (s.first ? 35 : 20)));
    view = s.first;
    target
      .set(cx * Math.cos(pitch), Math.sin(pitch), -cz * Math.cos(pitch))
      .add(camera.position);
    const orbit = s.first ? 0 : T.MathUtils.smoothstep(s.zoom, 25, 80);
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
    scene.background ??= new T.Color();
    scene.background.set(under ? 0x276071 : 0x263449);
    scene.fog.color.set(under ? 0x306b78 : day > 0.5 ? 0xbacfd2 : 0x505a79);
    scene.fog.density = under ? 0.067 : 0.006;
    craft.position.set(s.balloon.x, s.balloon.y, s.balloon.z);
    craft.rotation.z = 0.016 * Math.sin(t * 0.7);
    shadow.visible = !s.riding && ground(s.x, s.z) > 0;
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
      s.burner ? 0.92 + 0.16 * Math.sin(t * 24) : 0.18 + 0.05 * Math.sin(t * 9),
    );
    boat.root.position.set(
      s.boat.x,
      s.rowing ? s.boat.heave : 0.04 * Math.sin(t * 2),
      s.boat.z,
    );
    boat.root.rotation.set(
      0.035 * Math.sin(t * 1.7),
      s.boat.heading,
      s.rowing ? s.boat.roll : 0.04 * Math.cos(t * 1.3),
      "YXZ",
    );
    boat.oars.forEach((o, i) => {
      const side = i ? 1 : -1;
      o.rotation.set(
        0,
        side *
          0.68 *
          Math.sin(s.boat.phase) *
          (i ? s.boat.right || 0 : s.boat.left || 0),
        side * (-0.14 + 0.19 * Math.cos(s.boat.phase)),
      );
    });
    player.root.visible = !s.first;
    const phase = t * (speed > 1 ? 4.2 : 2.4);
    player.root.position.set(
      s.x,
      s.y + (s.swimming ? 1.16 : s.rowing ? -0.42 : 0),
      s.z,
    );
    if (speed > 0.25 && !s.riding && !s.rowing) {
      const facing = Math.atan2(s.vx, s.vz);
      s.facing +=
        Math.atan2(Math.sin(facing - s.facing), Math.cos(facing - s.facing)) *
        (1 - Math.exp(-dt * 16));
    }
    player.root.rotation.set(
      s.swimming ? 1.27 : 0,
      s.rowing ? s.boat.heading + Math.PI : s.riding ? s.yaw : s.facing,
      0,
      "YXZ",
    );
    walk += dt * speed * 1.9;
    player.limbs.forEach(({ pivot, joint, sign, side, arm }) => {
      joint.rotation.x = s.rowing
        ? arm
          ? -0.64
          : 1.4
        : s.swimming
          ? arm
            ? -0.63
            : 0.37
          : arm
            ? -0.19
            : 0.16 +
              0.29 * Math.max(0, Math.sin(walk) * sign) * Math.min(1, speed);
      pivot.rotation.z =
        s.swimming && arm ? side * (0.7 + 0.36 * Math.cos(phase)) : 0;
      pivot.rotation.x = s.swimming
        ? arm
          ? -0.82 + 0.89 * Math.sin(phase + side * 1.57)
          : 0.33 * Math.sin(phase * 1.8) * sign
        : s.rowing
          ? arm
            ? -0.92 + 0.47 * Math.sin(s.boat.phase)
            : -1.18
          : s.riding
            ? arm
              ? -0.36
              : 0
            : Math.sin(walk) * sign * Math.min(0.63, speed * 0.12);
    });
    school.forEach((obj, i) => {
      const a = t * (0.25 + (i % 3) * 0.045) + i;
      obj.children[0].rotation.y = 0.48 * Math.sin(t * 5 + i);
      obj.position.set(
        pond.x + Math.sin(a) * (2.2 + (i % 3) * 0.7),
        -0.4 - (i % 3) * 0.18,
        pond.z + Math.cos(a) * (1.6 + (i % 4) * 0.52),
      );
      obj.rotation.y = Math.atan2(2.8 * Math.cos(a), -2 * Math.sin(a));
    });
    reef.forEach((obj, i) => {
      obj.visible = under;
      obj.position.y = -6 - (i % 10) + 0.35 * Math.sin(t + i);
      obj.scale.y = 1 + 0.1 * Math.sin(t * 2 + i);
    });
    birds.forEach((b, i) => {
      const a = t * 0.11 + i;
      b.position.set(
        18 * Math.sin(a),
        12 + i * 0.65 + Math.sin(a),
        27 + 12 * Math.cos(a),
      );
      b.rotation.y = a + 1.57;
      b.children.forEach(
        (m, j) => (m.rotation.z = (j ? 1 : -1) * Math.sin(t * 4 + i) * 0.44),
      );
    });
    sail.rotation.z = 0.035 * Math.sin(t * 0.7);
    ripples.forEach((ring, i) => {
      const frac = (t * 0.75 + i / 5) % 1;
      ring.visible = (s.rowing || (s.swimming && s.y > -1.9)) && !under;
      const spread = s.rowing ? 1.8 : 0.68;
      ring.position.set(
        -cx * frac * speed * 0.48,
        0.026,
        cz * frac * speed * 0.48,
      );
      ring.scale.set(spread + 0.9 * frac, spread * 1.45 + frac, 1);
      ring.material.opacity = 0.24 * (1 - frac);
    });
    anchors.forEach((update) => update());
    centerGlobe(world, s);
    renderer.render(scene, camera);
  };
}
