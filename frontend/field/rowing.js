import * as T from "three";
import { model } from "./landscape.js";
import { ground } from "./island.js";
import { travel } from "./planet.js";
import {plotPoint,roomPoint,jettyFloor} from "./places.js";
export const mooring = { x: 12, z: 74, heading: Math.PI / 2 };
function hullClear(center,heading) {
  for(const length of [-1.85,-.9,0,.9,1.85]){
    const beam=.12+.61*Math.cos(length*Math.PI/3.8);
    for(const side of [-beam,beam]){
      const p=plotPoint(center,side*Math.cos(heading)+length*Math.sin(heading),length*Math.cos(heading)-side*Math.sin(heading));
      if(ground(p.x,p.z)>-.2 || Number.isFinite(jettyFloor(p.x,p.z))) return false;
    }
  }
  return true;
}
export function resolveHull(s,b){
  if (s.y>0.72 || s.y+1.7<-.24) return;
  const [a,n]=roomPoint(b,s.x,s.z);
  if(Math.abs(a)>3 || Math.abs(n)>3)return;
  const cs=Math.cos(b.heading),sn=Math.sin(b.heading);
  const x=a*cs-n*sn,z=a*sn+n*cs;
  const edge=Math.hypot(x/.99,z/2.18);
  if(edge>=1)return;
  const east=edge?a/edge:cs,north=edge?n/edge:-sn;
  Object.assign(s,plotPoint(b,east,north));
  s.vx=s.vz=0;
}
export function row(b, forward, turn, dt) {
  b.left = Math.max(-1, Math.min(1, forward + turn));
  b.right = Math.max(-1, Math.min(1, forward - turn));
  b.phase += dt * (forward || turn ? 5.8 : 0);
  const stroke = 0.3 + 0.7 * Math.max(0, Math.cos(b.phase));
  b.speed +=
    (forward * 19.5 * stroke -
      0.105 * b.speed * Math.abs(b.speed) -
      0.15 * b.speed) *
    dt;
  b.spin += (turn * 3.6 * stroke - 1.9 * b.spin) * dt;
  const heading=b.heading+b.spin*dt;
  if(hullClear(b,heading)) b.heading=heading;
  else b.spin*=-.3;
  // Linearized hydrostatic righting moment with damping from the hull.
  b.clock = (b.clock || 0) + dt;
  const wave =
    0.056 * Math.sin(b.clock * 1.8 + b.z * 0.24) +
    0.025 * Math.sin(b.clock * 2.7 + b.x * 0.4);
  b.heaveRate =
    (b.heaveRate || 0) +
    (23 * (wave - (b.heave || 0)) - 5.6 * (b.heaveRate || 0)) * dt;
  b.heave = (b.heave || 0) + b.heaveRate * dt;
  b.rollRate =
    (b.rollRate || 0) +
    (13 * (wave * 0.6 - b.spin * b.speed * 0.045 - (b.roll || 0)) -
      4.2 * (b.rollRate || 0)) *
      dt;
  b.roll = (b.roll || 0) + b.rollRate * dt;
  const next = { x: b.x, z: b.z, y: 0 };
  const correction = travel(
    next,
    Math.sin(b.heading) * b.speed * dt,
    Math.cos(b.heading) * b.speed * dt,
  );
  if (hullClear(next,b.heading+correction)) {
    b.x = next.x;
    b.z = next.z;
    b.heading += correction;
  } else {
    // The hull knocks against the shore or jetty and bounces back a little.
    if (Math.abs(b.speed) > .7) b.bump = Math.abs(b.speed);
    b.speed *= -.25;
  }
  return b.speed ? correction : 0;
}
export function poseOar(oar,index,boat) {
  const side=index ? 1 : -1;
  const force=(index ? boat.right : boat.left) || 0;
  const sweep=side*.68*Math.sin(boat.phase)*force;
  const dip=side*(-.10-.47*Math.cos(boat.phase)*Math.abs(force));
  oar.rotation.set(0,sweep,dip,"YXZ");
}
// Three boats share a hull section so the sea can cut the water out of any of them,
// but each has its own proportions, paint, sheer and fittings.
export const boatDesigns = {
  reed: { name: "REED", beam: 1, length: 1, sheer: 0, bands: ["#76533e", "#ab7951", "#bc8a5e", "#59827d", "#d6b68c"], floor: "#8c664c", seat: "#b58c62", oar: "#bd9567", blade: "#bb8b5e", ink: "#2f4a47" },
  heron: { name: "HERON", beam: .86, length: 1.08, sheer: .16, bands: ["#2f4f63", "#e9e4d6", "#e9e4d6", "#b8453a", "#f2ede0"], floor: "#a48461", seat: "#c9a57a", oar: "#d8c3a0", blade: "#2f4f63", ink: "#b8453a" },
  tern: { name: "TERN", beam: 1.13, length: .92, sheer: -.05, transom: true, bands: ["#5d2f27", "#c4673f", "#d9844f", "#efe2c2", "#3d5a52"], floor: "#7b6047", seat: "#e3d3ae", oar: "#c4673f", blade: "#efe2c2", ink: "#efe2c2" },
};
export function skiff(id = "reed") {
  const look = boatDesigns[id] || boatDesigns.reed;
  const root = new T.Group(), hull = new T.Group(),
    oars = [];
  hull.scale.set(look.beam, 1, look.length);
  root.add(hull);
  const sections = 24,
    verts = [],
    colors = [];
  function vertex(i, j, side) {
    const u = i / sections, z = u * 3.8 - 1.9,
      // A transom keeps the stern wide and squares it off.
      curve = look.transom && u < .5 ? Math.max(.62, Math.sin(Math.PI * u) ** 0.66) : Math.sin(Math.PI * u) ** 0.66;
    const end = Math.abs(z) / 1.9;
    return [
      side * (0.035 + curve * (0.3 + 0.43 * j)),
      -0.22 + j * 0.63 + (1 - curve) * 0.29 + look.sheer * j * end ** 2.4,
      z,
    ];
  }
  for (let i = 0; i < sections; i++)
    for (const side of [-1, 1])
      for (let k = 0; k < 5; k++) {
        const a = vertex(i, k / 5, side),
          b = vertex(i + 1, k / 5, side),
          c = vertex(i, (k + 1) / 5, side),
          d = vertex(i + 1, (k + 1) / 5, side);
        // Lapstrake planks: each strake is a touch darker at its lower edge.
        const col = new T.Color(look.bands[k]).multiplyScalar(.94 + .06 * ((i % 2) ? 1 : .96));
        const low = col.clone().multiplyScalar(.82);
        for (const [v, shade] of [[a, low], [b, low], [c, col], [b, low], [d, col], [c, col]]) {
          verts.push(...v);
          colors.push(shade.r, shade.g, shade.b);
        }
      }
  for (let i = 0; i < sections; i++) {
    const a = vertex(i, 0, -1), b = vertex(i, 0, 1), c = vertex(i + 1, 0, -1), d = vertex(i + 1, 0, 1);
    const col = new T.Color(look.floor);
    for (const v of [a, c, b, b, c, d]) { verts.push(...v); colors.push(col.r, col.g, col.b) }
  }
  if (look.transom) {
    const col = new T.Color(look.bands[1]);
    for (let k = 0; k < 5; k++) {
      const a = vertex(0, k / 5, -1), b = vertex(0, k / 5, 1), c = vertex(0, (k + 1) / 5, -1), d = vertex(0, (k + 1) / 5, 1);
      for (const v of [a, b, c, b, d, c]) { verts.push(...v); colors.push(col.r, col.g, col.b) }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  hull.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .62 })));
  hull.add(
    model((p) => {
      for (const z of [-0.85, 0, 0.9]) p("box", 0, 0.29, z, 1.01, 0.09, 0.24, look.seat);
      for (let j = -2; j <= 2; j++) p("box", j * 0.12, -0.08, 0, 0.108, 0.06, 2.5, look.floor);
      // Gunwale rails, a stem post and ribs.
      for (const side of [-1, 1]) {
        for (let i = 2; i < sections - 1; i++) {
          const a = vertex(i, 1, side), b = vertex(i + 1, 1, side);
          p("box", (a[0] + b[0]) / 2 + side * .015, (a[1] + b[1]) / 2 + .02, (a[2] + b[2]) / 2, .05, .05, .17, look.bands[0], 0, Math.atan2(b[0] - a[0], b[2] - a[2]));
        }
        for (const z of [-1.3, -.45, .45, 1.3]) {
          const i = Math.round((z + 1.9) / 3.8 * sections), top = vertex(i, .95, side);
          p("box", top[0] * .55, .07 + top[1] * .45, z, .045, top[1] + .2, .045, look.floor, 0, 0, side * -.5);
        }
        // Brass rowlocks where the oars pivot.
        p("rod", side * .71, .45, 0, .03, .12, .03, "#c5a268");
      }
      const stem = vertex(sections, 1, 1);
      p("box", 0, stem[1] - .25, 1.92, .07, .62, .07, look.bands[0], -.25);
      if (id === "heron") {
        // A coil of rope on the foredeck and a little bow light.
        for (let r = 0; r < 4; r++) p("rod", 0, .27 + r * .025, 1.32, .13 - r * .018, .025, .13 - r * .018, "#d8c9a4");
        p("rod", 0, .62, 1.62, .018, .5, .018, "#5a4a3a");
        p("oval", 0, .9, 1.62, .06, .08, .06, "#f2d590");
      }
      if (id === "tern") {
        // Fender and a cooler box under the stern seat.
        p("rod", 0, .2, 1.86, .1, .5, .1, "#3d5a52", Math.PI / 2);
        p("box", 0, .06, -.86, .5, .28, .32, "#efe2c2");
        p("box", 0, .22, -.86, .52, .05, .34, "#3d5a52");
      }
      if (id === "reed") {
        p("box", .18, .0, .9, .3, .18, .22, "#8a6a4c");
        p("rod", -.25, .1, -.9, .03, .9, .03, "#a07a56", 1.25);
      }
    }),
  );
  // Name painted on both bows.
  if (typeof document !== "undefined") {
    const plate = document.createElement("canvas"); plate.width = 256; plate.height = 64;
    const ink = plate.getContext("2d"); ink.fillStyle = look.ink; ink.font = "bold 40px monospace"; ink.textAlign = "center"; ink.fillText(look.name, 128, 46);
    const map = new T.CanvasTexture(plate); map.colorSpace = T.SRGBColorSpace;
    const label = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide });
    for (const side of [-1, 1]) {
      const name = new T.Mesh(new T.PlaneGeometry(.62, .155), label);
      const at = vertex(Math.round(sections * .8), .78, side);
      name.position.set(at[0] + side * .012, at[1], at[2]);
      name.rotation.y = side * Math.PI / 2 - side * .26;
      name.scale.x = -side;
      name.userData.noShadow = true;
      hull.add(name);
    }
  }
  for (const side of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(side * 0.65 * look.beam, 0.43, 0);
    arm.add(
      model((p) => {
        p("rod", side * 0.35, 0, 0, 0.034, 1.6, 0.034, look.oar, 0, 0, Math.PI / 2);
        p("oval", side * 1.23, 0, 0, 0.37, 0.036, 0.12, look.blade);
        p("rod", side * -.38, 0, 0, .045, .16, .045, "#4b3a2c", 0, 0, Math.PI / 2);
      }),
    );
    root.add(arm);
    oars.push(arm);
  }
  return { root, hull, oars };
}

export function gripOars(actor,oars,hand,weight=1){
  for(const [index,oar] of oars.entries()){
    hand.set(index?-.39:.39,0,0);
    actor.reachOar(index,oar.localToWorld(hand),weight);
  }
}
