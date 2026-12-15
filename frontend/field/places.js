import { bearingChange, radius, wrap } from "./planet.js";
export const houses = [
  { name: "Studio", x: 1, z: 1, tone: "#b97052", collection: "projects" },
  {
    name: "Harbour archive",
    x: 145,
    z: -12,
    tone: "#668688",
    collection: "experience",
  },
  {
    name: "Exhibition hall",
    x: -91,
    z: -22,
    tone: "#b99a65",
    collection: "achievements",
  },
  {
    name: "North lodge",
    x: 88,
    z: 80,
    tone: "#9b4b42",
    winter: true,
    collection: "journal",
  },
  {
    name: "South lodge",
    x: -65,
    z: -80,
    tone: "#4d766a",
    winter: true,
    collection: "post",
  },
];
export function plotPoint(h, east, north) {
  const lat = h.z / radius,
    angle = Math.atan2(Math.hypot(east, north), radius),
    bearing = Math.atan2(east, north);
  const sin =
    Math.sin(lat) * Math.cos(angle) +
    Math.cos(lat) * Math.sin(angle) * Math.cos(bearing);
  return {
    x: wrap(
      h.x +
        radius *
          Math.atan2(
            Math.sin(bearing) * Math.sin(angle),
            Math.cos(lat) * Math.cos(angle) -
              Math.sin(lat) * Math.cos(bearing) * Math.sin(angle),
          ),
    ),
    z: radius * Math.asin(Math.max(-1, Math.min(1, sin))),
  };
}
export function roomPoint(h, x, z) {
  const lat = z / radius,
    base = h.z / radius,
    dl = wrap(x - h.x) / radius;
  const up =
    Math.sin(base) * Math.sin(lat) +
    Math.cos(base) * Math.cos(lat) * Math.cos(dl);
  if (up < 0.9) return [Infinity, Infinity, up];
  return [
    (radius * Math.cos(lat) * Math.sin(dl)) / up,
    (radius *
      (Math.cos(base) * Math.sin(lat) -
        Math.sin(base) * Math.cos(lat) * Math.cos(dl))) /
      up,
    up,
  ];
}
// Each cottage's gravel landing circle lies level on its own patch of ground.
// The planet curves enough over twelve metres that the house floor, carried
// out to the circle, would tilt it about eleven degrees.
export const padRadius=3.56,padRise=.05;
export const moorings=houses.map(house=>({house,...plotPoint(house,10,-6)}));
// The four marker lamps leave a driveable opening into each gravel circle.
// Their east and north are measured from the centre of the circle.
export const landingPosts=moorings.flatMap(mooring=>[-2.75,2.75].flatMap(east=>[-1.85,1.85].map(north=>
  ({house:mooring.house,mooring,east,north,...plotPoint(mooring,east,north)}))));
export const jetty = { x: 6, z: 70.4, halfWidth: 1.04, halfLength: 2.6, slope: .57, centerHeight: 1.40, level: .68 };
export const deckHeight = north => Math.max(jetty.level, jetty.centerHeight - jetty.slope * north);
// Intersect a radial line from the centre of the globe with the sloping
// deck plane. Continue the same plane up the bank to meet the path.
export const rampHeight=north=>(jetty.centerHeight-jetty.slope*north)/(1+jetty.slope*north/radius);
export function jettyFloor(x,z) {
  if(Math.abs(z-jetty.z)>3) return -Infinity;
  const [east,north,up]=roomPoint(jetty,x,z);
  if(!Number.isFinite(north))return -Infinity;
  const height = Math.max(jetty.level,rampHeight(north));
  const scale = 1 + height/radius;
  if(Math.abs(east)*scale>jetty.halfWidth || Math.abs(north)*scale>jetty.halfLength) return -Infinity;
  return (radius + height) / up - radius;
}
export const hearth={x:2.6,z:-9.2};
export const campSeat=plotPoint(hearth,0,-1.45);
export const destinations = [
  { name: "Balloon meadow", x: -10, z: 11 },
  { name: "Koi pond", x: 18, z: 5 },
  { name: "Campfire", ...plotPoint(campSeat,-1.65,-.6) },
  ...houses.map((h) => ({ ...h, ...plotPoint(h, 10, -6) })),
  { name: "Lighthouse", x: 24, z: 55 },
  { name: "Jetty", x: 6, z: 69 },
];
export function course(from, to) {
  const a = from.z / radius,
    b = to.z / radius,
    dl = wrap(to.x - from.x) / radius;
  const e = Math.cos(b) * Math.sin(dl),
    n = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(dl);
  return {
    bearing: Math.atan2(e, n),
    distance:
      radius *
      Math.atan2(
        Math.hypot(e, n),
        Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(dl),
      ),
  };
}
export const solids = [];
export function obstacle(x, z, y, w, d, h, frame, material="wood") {
  solids.push({ x, z, y, w, d, h, frame, material });
}
export function offsets(h, x, z) {
  if (h.frame) {
    const [a, b] = roomPoint(h.frame.house, x, z);
    return [a - h.frame.x, b - h.frame.z];
  }
  return [wrap(x - h.x) * Math.cos(h.z / radius), z - h.z];
}
export function insideHouse(x, z) {
  return houses.find((h) => {
    const [a, b] = roomPoint(h, x, z);
    return Math.abs(a) < 4.7 && b > -6.2 && b < 4.6;
  });
}
// The porch overlaps the road by the lodges. A seat passing underneath
// the balcony must not enable the indoor camera or cabin lighting.
export function occupiedHouse(s) {
  return !s.flight && !s.vehicle && insideHouse(s.x,s.z);
}
// Intersect the walker's vertical span with a convex rock or timber section.
function hullContact(o,x,z,foot,height,r) {
  let top=o.h, bottom=0, push=Infinity, normal;
  for(const p of o.planes){
    const room=p.c+r*p.horizontal-p.nx*x-p.nz*z;
    if(p.ny>1e-7)top=Math.min(top,room/p.ny);
    else if(p.ny< -1e-7)bottom=Math.max(bottom,room/p.ny);
    else if(room<0)return null;
    if(p.horizontal>.0001){
      const overlap=(room-p.ny*(foot+(p.ny<0?height:0)))/p.horizontal;
      if(overlap<push){push=overlap;normal=p}
    }
  }
  if(bottom>top)return null;
  return {top:o.y+top,bottom:o.y+bottom,push,normal};
}

// Latitude distance is a lower bound even across the seam and near a pole.
// Share the local list between contact iterations and all wheels in one tick.
export function nearbySolids(s, reach){
  return solids.filter(o=>Math.abs(s.z-o.z)<=reach+(o.w+o.d)*.5);
}

export function resolveBody(s, r = .34, height = 1.78, objects=solids, previous) {
  const startX=s.x,startZ=s.z;
  let wall;
  for(let pass=0;pass<6;pass++){
    const limits=contactPass(s,r,height,objects);
    if(!limits.wall){
      if(wall)limits.wall=wall;
      return limits;
    }
    wall??=limits.wall;
    if(objects===solids)objects=nearbySolids(s,4+2*r);
  }
  // In a pinch between two convex faces the shortest corrections can
  // cancel out. Prefer the last legal footfall to crossing either face.
  function accept(p){
    const limits=contactPass(p,r,height,objects,true);
    if(!limits)return;
    s.x=p.x;s.z=p.z;
    limits.wall=wall;
    return limits;
  }
  const settled=accept(s) || (previous&&accept({x:previous.x,z:previous.z,y:s.y}));
  if(settled)return settled;
  // A spawn or a network correction may start inside several shapes.
  // Search locally outwards, testing without mutating the candidate.
  const origin={x:startX,z:startZ};
  for(let distance=.02;distance<=4;distance*=1.7){
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8;
      const p=plotPoint(origin,distance*Math.sin(angle),distance*Math.cos(angle));
      const limits=accept({...p,y:s.y});
      if(limits)return limits;
    }
  }
  return contactPass(s,r,height,objects);
}

export function bodyBlocked(p,r,height,objects=solids){
  return contactPass(p,r,height,objects,true)===null;
}

function contactPass(s,r,height,objects,checkOnly=false){
  const limits={floor:-Infinity, ceiling:Infinity};
  for (const o of objects) {
    if(Math.abs(s.z-o.z)>(o.w+o.d)*.5+2*r)continue;
    // Include a single fixed step of vertical travel when gathering landing surfaces.
    if (s.y + height < o.y - .5 || s.y > o.y + o.h + .8) continue;
    const [x, z] = offsets(o, s.x, s.z),
      px = o.w / 2 + r - Math.abs(x),
      pz = o.d / 2 + r - Math.abs(z);
    if (px <= 1e-8 || pz <= 1e-8) continue;
    if(o.planes){
      const hit=hullContact(o,x,z,s.y-o.y,height,r);
      if(!hit)continue;
      if(s.y>=hit.top-.09){
        limits.floor=Math.max(limits.floor,hit.top);
        continue;
      }
      if(s.y+height<=hit.bottom+.015){
        limits.ceiling=Math.min(limits.ceiling,hit.bottom-height);
        continue;
      }
      if(!hit.normal || hit.push<=1e-8)continue;
      if(checkOnly)return null;
      limits.wall??=o;
      const nx=hit.normal.nx/hit.normal.horizontal, nz=hit.normal.nz/hit.normal.horizontal;
      s.x=wrap(s.x+nx*hit.push/Math.max(.05,Math.cos(o.z/radius)));
      s.z+=nz*hit.push;
      const inward=Math.min(0,s.vx*nx+s.vz*nz);
      s.vx-=inward*nx; s.vz-=inward*nz;
      continue;
    }
    if (o.frame) {
      const { house, x: a, z: b, support, level } = o.frame;
      // The house has a flat floor but the walker's vertical is radial.
      // Intersect the same horizontal planes used by the visible timbers.
      const up=level===undefined?1:roomPoint(house,s.x,s.z)[2];
      const bottom=(radius+o.y)/up-radius,top=(radius+o.y+o.h)/up-radius;
      if(s.y>=top-(support?.038:.023)){limits.floor=Math.max(limits.floor,top);continue}
      if(s.y+height<=bottom){limits.ceiling=Math.min(limits.ceiling,bottom-height);continue}
      if(checkOnly)return null;
      limits.wall??=o;
      const dx=px<pz?(Math.sign(x)||1)*px:0;
      const dz=px<pz?0:(Math.sign(z)||1)*pz;
      // Remove only the inward normal speed. At the polar lodges the wall
      // axes can be almost perpendicular to the player's chart axes.
      const turn=bearingChange(house.x,house.z,s.x,s.z);
      const nx=(dx*Math.cos(turn)+dz*Math.sin(turn))/Math.max(px<pz?px:pz,1e-9);
      const nz=(dz*Math.cos(turn)-dx*Math.sin(turn))/Math.max(px<pz?px:pz,1e-9);
      const inward=Math.min(0,s.vx*nx+s.vz*nz);
      s.vx-=inward*nx;s.vz-=inward*nz;
      Object.assign(s,plotPoint(house,a+x+dx,b+z+dz));
    } else if(s.y>=o.y+o.h-.015)limits.floor=Math.max(limits.floor,o.y+o.h);
    else if(s.y+height<=o.y)limits.ceiling=Math.min(limits.ceiling,o.y-height);
    else if(checkOnly)return null;
    else if (px < pz) {
      limits.wall??=o;
      s.x = wrap(
        s.x +
          ((Math.sign(x) || 1) * px) / Math.max(0.05, Math.cos(o.z / radius)),
      );
      if(s.vx*x<=0)s.vx=0;
    } else {
      limits.wall??=o;
      s.z += (Math.sign(z) || 1) * pz;
      if(s.vz*z<=0)s.vz=0;
    }
  }
  return limits;
}

export function winterGround(x, z) {
  if (Math.abs(z) > 74) return true;
  if (Math.abs(z) < 61) return false;
  return houses.some((h) => {
    if (!h.winter) return false;
    const [a, b] = roomPoint(h, x, z);
    return Math.hypot(a - 4, b + 3) < 14;
  });
}

// Envelope radii follow the same gores as the balloon mesh.
export const envelopeProfile = [
  [2.6, 0.44],
  [3.25, 0.82],
  [4.4, 1.88],
  [6, 3.05],
  [7.7, 3.62],
  [9.25, 3.44],
  [10.55, 2.65],
  [11.3, 1.45],
  [11.55, 0.12],
];
function pushFromBalloon(s,b,east,north,nx,nz){
  // Project the side normal into the walker's frame before removing
  // inward speed. The tangential part lets feet slide along the wicker.
  const turn=bearingChange(b.x,b.z,s.x,s.z),cs=Math.cos(turn),sn=Math.sin(turn);
  const x=nx*cs+nz*sn,z=nz*cs-nx*sn;
  const inward=Math.min(0,s.vx*x+s.vz*z);
  s.vx-=inward*x;s.vz-=inward*z;
  Object.assign(s,plotPoint(b,east,north));
}

export function resolveBalloon(s, balloon) {
  const foot = s.y - balloon.y,
    head = foot + 1.78;
  if (head < 0 || foot > 12.6) return;
  const [x, z] = roomPoint(balloon, s.x, s.z);
  if(!Number.isFinite(x))return;
  const scale = 1 + balloon.y / radius;
  if (foot < 1.1) {
    const h=balloon.heading??0,cs=Math.cos(h),sn=Math.sin(h);
    const side=x*cs-z*sn,along=x*sn+z*cs;
    const px=1.04/scale-Math.abs(side),pz=1/scale-Math.abs(along);
    if(px<=0||pz<=0)return;
    const right=px<pz?(Math.sign(side)||1):0;
    const forward=px<pz?0:(Math.sign(along)||1);
    const nx=right*cs+forward*sn,nz=forward*cs-right*sn;
    const depth=Math.min(px,pz);
    pushFromBalloon(s,balloon,x+depth*nx,z+depth*nz,nx,nz);
    return;
  }
  let reach = 0;
  for (let i = 1; i < envelopeProfile.length; i++) {
    const [a, ra] = envelopeProfile[i - 1],
      [b, rb] = envelopeProfile[i];
    const lo = Math.max(a, foot - 1.05),
      hi = Math.min(b, head - 1.05);
    if (hi < lo) continue;
    const y = rb > ra ? hi : lo;
    reach = Math.max(reach, ra + ((rb - ra) * (y - a)) / (b - a));
  }
  const distance = Math.hypot(x, z);
  if (!reach || distance > (reach + 0.28) / scale) return;
  const nx = distance ? x / distance : 1,
    nz = distance ? z / distance : 0;
  const extent=(reach+.28)/scale;
  pushFromBalloon(s,balloon,nx*extent,nz*extent,nx,nz);
}
