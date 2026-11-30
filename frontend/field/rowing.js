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
  b.phase += dt * (forward || turn ? 4.4 : 0);
  const stroke = 0.25 + 0.75 * Math.max(0, Math.cos(b.phase));
  b.speed +=
    (forward * 10.8 * stroke -
      0.16 * b.speed * Math.abs(b.speed) -
      0.16 * b.speed) *
    dt;
  b.spin += (turn * 2.9 * stroke - 1.9 * b.spin) * dt;
  const heading=b.heading+b.spin*dt;
  if(hullClear(b,heading)) b.heading=heading;
  else b.spin=0;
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
  } else b.speed = 0;
  return b.speed ? correction : 0;
}
export function poseOar(oar,index,boat) {
  const side=index ? 1 : -1;
  const force=(index ? boat.right : boat.left) || 0;
  const sweep=side*.68*Math.sin(boat.phase)*force;
  const dip=side*(-.10-.47*Math.cos(boat.phase)*Math.abs(force));
  oar.rotation.set(0,sweep,dip,"YXZ");
}
export function skiff() {
  const root = new T.Group(),
    oars = [];
  const sections = 20,
    verts = [],
    colors = [];
  function vertex(i, j, side) {
    const z = (i / sections) * 3.8 - 1.9,
      curve = Math.sin((Math.PI * i) / sections) ** 0.66;
    return [
      side * (0.035 + curve * (0.3 + 0.43 * j)),
      -0.22 + j * 0.63 + (1 - curve) * 0.29,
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
        const col = new T.Color(
          ["#76533e", "#ab7951", "#bc8a5e", "#59827d", "#d6b68c"][k],
        );
        for (const v of [a, b, c, b, d, c]) {
          verts.push(...v);
          colors.push(col.r, col.g, col.b);
        }
      }
  for(let i=0;i<sections;i++){
 const a=vertex(i,0,-1),b=vertex(i,0,1),c=vertex(i+1,0,-1),d=vertex(i+1,0,1);
 const col=new T.Color("#8c664c");for(const v of [a,c,b,b,c,d]){verts.push(...v);colors.push(col.r,col.g,col.b)}
 }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  root.add(
    new T.Mesh(
      geo,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
  root.add(
    model((p) => {
      for (const z of [-0.85, 0, 0.9])
        p("box", 0, 0.29, z, 1.01, 0.09, 0.24, "#b58c62");
      for (let j = -2; j <= 2; j++)
        p("box", j * 0.12, -0.08, 0, 0.108, 0.06, 2.5, "#96714f");
    }),
  );
  for (const side of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(side * 0.65, 0.43, 0);
    arm.add(
      model((p) => {
        p(
          "rod",
          side * 0.35,
          0,
          0,
          0.034,
          1.6,
          0.034,
          "#bd9567",
          0,
          0,
          Math.PI / 2,
        );
        p("oval", side * 1.23, 0, 0, 0.37, 0.036, 0.12, "#bb8b5e");
      }),
    );
    root.add(arm);
    oars.push(arm);
  }
  return { root, oars };
}
