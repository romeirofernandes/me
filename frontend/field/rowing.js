import { waveHeight } from "./waves.js";
import { ground } from "./island.js";
import { travel,bearingChange } from "./planet.js";
import {plotPoint,roomPoint,jettyFloor,bodyBlocked,nearbySolids} from "./places.js";
export const anchorage = { x: 51, z: 54 };
export const mooring = { x: 12, z: 74, heading: Math.PI / 2 };
// Check each end of the skiff, including the sideways sweep of a turn.
// Overlapping discs taper toward the bow and stern in the local water plane.
const keel=[[-1.54,.38],[-.87,.62],[0,.75],[.87,.62],[1.54,.38]];
const pontoons=[[-.59,.68],[0,.68],[.59,.68]];
const person=[[0,.34]];
export function hullDepth(b,other){
  if(Math.abs(b.z-other.z)>5)return 0;
  const [east,north]=roomPoint(b,other.x,other.z);
  if(Math.hypot(east,north)>5)return 0;
  const heading=(other.heading||0)+bearingChange(other.x,other.z,b.x,b.z);
  const sn=Math.sin(heading),cs=Math.cos(heading);
  let depth=0;
  for(const [length,r] of keel){
    const x=length*Math.sin(b.heading)-east,z=length*Math.cos(b.heading)-north;
    const side=Math.abs(x*cs-z*sn),along=x*sn+z*cs;
    if(other.kind==="jeep"){
      depth=Math.max(depth,r-Math.hypot(Math.max(0,side-1.075),Math.max(0,Math.abs(along)-2.02)));
    }else{
      const shape=other.kind==="boat"?keel:other.kind==="bike"?pontoons:person;
      for(const [offset,width] of shape)depth=Math.max(depth,r+width-Math.hypot(side,along-offset));
    }
  }
  return depth;
}

function hullClear(center,heading,objects) {
  for(const [length,r] of keel){
    const p=plotPoint(center,length*Math.sin(heading),length*Math.cos(heading));
    if(bodyBlocked({...p,y:-.24},r,.99,objects))return false;
  }
  for(const length of [-1.85,-.9,0,.9,1.85]){
    const beam=.12+.61*Math.cos(length*Math.PI/3.8);
    for(const side of [-beam,beam]){
      const p=plotPoint(center,side*Math.cos(heading)+length*Math.sin(heading),length*Math.cos(heading)-side*Math.sin(heading));
      if(Math.abs(p.z-anchorage.z)<3.3){
        const [x,z]=roomPoint(anchorage,p.x,p.z);
        if(Math.hypot(x/1.21,z/3.23)<1)return false;
      }
      if(ground(p.x,p.z)>-.2 || Number.isFinite(jettyFloor(p.x,p.z))) return false;
    }
  }
  return true;
}
export function resolveHull(s,b){
  const level=b.heave||0;
  if (s.y>level+.72 || s.y+1.7<level-.24) return;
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
// Average the support under the keel. Port and starboard see different
// heights in a cross sea, as do the bow and stern when rowing into a wave.
export function floatBoat(b,time,halfLength=1.28,beam=.55) {
  const sn=Math.sin(b.heading),cs=Math.cos(b.heading);
  const sample=(x,z)=>{
    const p=plotPoint(b,x*cs+z*sn,z*cs-x*sn);
    return waveHeight(p.x,p.z,time);
  };
  const bow=sample(0,halfLength),stern=sample(0,-halfLength);
  const port=sample(-beam,0),starboard=sample(beam,0);
  b.heave=(bow+stern+2*(port+starboard))/6;
  b.pitch=-Math.atan2(bow-stern,2*halfLength)-.008*Math.min(4,Math.abs(b.speed));
  const heel=Math.max(-.13,Math.min(.13,b.spin*b.speed*.025));
  b.roll=Math.atan2(starboard-port,2*beam)*.86-heel;
}

export function row(b, forward, turn, dt, time) {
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
  const objects=nearbySolids(b,3);
  if(hullClear(b,heading,objects)) b.heading=heading;
  else b.spin*=-.3;
  const next = { x: b.x, z: b.z, y: 0 };
  const correction = travel(
    next,
    Math.sin(b.heading) * b.speed * dt,
    Math.cos(b.heading) * b.speed * dt,
  );
  const clear=hullClear(next,b.heading+correction,objects);
  if (clear) {
    b.x = next.x;
    b.z = next.z;
    b.heading += correction;
  } else {
    // The hull knocks against the shore or jetty and bounces back a little.
    if (Math.abs(b.speed) > .7) b.bump = Math.abs(b.speed);
    b.speed *= -.25;
  }
  b.clock=time??((b.clock||0)+dt);
  floatBoat(b,b.clock);
  return clear ? correction : 0;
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
