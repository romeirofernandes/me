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
