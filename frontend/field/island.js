import { radius, travel, wrap, rotateVelocity } from "./planet.js";
import {pond,shoreDistance} from "./pond.js";
export {pond} from "./pond.js";
import {course,hearth,houses,jetty,rampHeight,moorings,padRadius,padRise,roomPoint,solids,offsets} from "./places.js";
function relief(x, z) {
  const r = Math.hypot(x, z * 0.88);
  const meadow =
    4.6 +
    5.6 * Math.exp(-((z + 18) ** 2 + (x * 0.8) ** 2) / 215) +
    2 * Math.sin(x * 0.095) +
    1.3 * Math.cos(z * 0.11) +
    1.5 * Math.sin((x + z) * 0.15);
  const radial=Math.hypot(x-pond.x,(z-pond.z)*1.3);
  let basin=radial*.52-4;
  if(radial<19){
    const edge=shoreDistance(x,z), blend=Math.min(1,(19-radial)/5);
    const shelf=.54+.11*Math.sin(x*.48+z*.12);
    basin+=(edge*shelf-basin)*blend*Math.min(1,radial/3);
  }
  // Use the same local longitude for each island's radial falloff and
  // its relief. A raw chart longitude jumps by a full circuit at the seam,
  // changing depth (and the wave height) under a boat in a single step.
  const east=wrap(x-151),west=wrap(x+92);
  const far =
    8 +
    2 * Math.sin((east+151)*.2) * Math.cos(z*.13) -
    .33 * Math.hypot(east,z+15);
  return Math.max(
    -22,
    far, 14-.30*Math.hypot(west*.88,z+22)+2*Math.sin((west-92)*.14)*Math.cos(z*.13),
    Math.min(3.8, (Math.abs(z)-74-6*Math.cos(x/58))*.85),

    Math.min(meadow, (64 - r) * 0.65, basin),
  );
}
const foundations = houses.map(h => relief(h.x, h.z));
// Actors and wheels stand on the paving. Only the underlying terrain
// mesh and the foundation of the pad need the lower, unpaved elevation.
export function ground(x, z, paved=true) {
  let height = relief(x, z);
  for (let i=0; i<houses.length; i++) {
    const house=houses[i];
    if (Math.abs(z - house.z) > 32) continue;
    const [east, north, up] = roomPoint(house, x, z);
    const yard = Math.max(
      Math.abs(east) - (house.winter ? 7.6 : 5.4),
      Math.abs(north) - (house.winter ? 9.3 : 6.6),
    );
    const edge = Math.max(0, yard) / (house.winter ? 6 : 3.5);
    // Grade a narrow approach into the steep coastal and hillside plots.
    const approach = house.collection === "journal" || house.collection === "achievements";
    const apron = house.winter ? 8 : 6;
    const pathEdge = Math.min(1, Math.max(0, (Math.abs(east) - 2.2) / 4,
      (-north - 17) / 9, (north + apron + 1.8) / 1.8));
    if (edge >= 1 && (!approach || pathEdge >= 1)) continue;
    const terrace = (radius + foundations[i]) / up - radius;
    const t = Math.min(1, edge);
    const blend = t * t * (3 - 2 * t);
    height = terrace + (height - terrace) * blend;
    if (approach && pathEdge < 1) {
      const run = Math.max(0, -north - apron);
      const grade = (radius + foundations[i]) * Math.hypot(1, apron/radius) - radius - run * .22 - Math.max(0, run - 6) * (house.winter ? .48 : .16);
      const weight = 1 - pathEdge * pathEdge * (3 - 2 * pathEdge);
      height += (grade - height) * weight;
    }
  }
  // Level ground under each landing circle, blending out into the hillside.
  for (let i=0; i<moorings.length; i++) {
    const m=moorings[i];
    if (Math.abs(z - m.z) > 16) continue;
    const [east, north, up] = roomPoint(m, x, z);
    const distance=Math.hypot(east,north),gap=distance-4.05;
    if(paved && distance<=padRadius){
      height=(radius+foundations[i]+padRise)/up-radius;
      continue;
    }
    const slope=m.house.winter?6:4.2;
    if(gap>=slope)continue;
    // Two different tangent planes share this yard. Lifting the landing pad
    // to the height of the extended house plane made it cut through the
    // floorboards. Give both centres the same radius and preserve the walls.
    const [yardX,yardZ]=roomPoint(m.house,x,z);
    const edge=Math.max(Math.abs(yardX)-4.96,Math.abs(yardZ)-4.98);
    if(edge<=0)continue;
    const f=Math.min(1,Math.max(0,1-gap/slope),edge/1.48);
    const level=(radius+foundations[i])/up-radius;
    height+=(level-height)*f*f*(3-2*f);
  }
  // Grade the upper end of the boardwalk into the bank. Without this
  // apron the uphill edge of the first plank was a 25–57 cm step.
  if(z>jetty.z-7 && z<jetty.z && Math.abs(x-jetty.x)<15){
    const [east,north,up]=roomPoint(jetty,x,z);
    const edge=Math.max(Math.abs(east)-1.16,Math.abs(north+2.48)-.62,0);
    if(edge<1.8){
      const deck=(radius+rampHeight(north))/up-radius;
      const f=1-edge/1.8;
      height+=Math.max(0,deck-.052-height)*f*f*(3-2*f);
    }
  }
  if(Math.abs(x-hearth.x)<5 && Math.abs(z-hearth.z)<5){
    const [e,n,up]=roomPoint(hearth,x,z);
    const t=Math.max(0,Math.min(1,(Math.hypot(e,n)-2.15)/1.55));
    const level=(radius+relief(hearth.x,hearth.z))/up-radius;
    height=level+(height-level)*t*t*(3-2*t);
  }
  return height;
}
export const launch = { x: -10, z: 11 };
export function wind(y, t) {
  const speed=1.85+1.14*Math.sin(t*.41)+.65*Math.sin(t*.97+y*.07);
  const direction=y*.085+t*.012+.46*Math.sin(t*.32);
  return [speed*Math.cos(direction),speed*Math.sin(direction)];
}
// Lowest altitude at which the basket and the broad envelope both clear scenery.
export function flightFloor(x, z) {
  let floor = Math.max(0, ground(x, z));
  for (const h of houses) {
    const [east, north] = roomPoint(h, x, z);
    const gap = Math.hypot(Math.max(0, Math.abs(east)-4.9), Math.max(0, Math.abs(north)-5));
    if(gap >= 3.85)continue;
    const roof = ground(h.x,h.z) + 8.4;
    if (gap < .95) floor = Math.max(floor, roof);
    else if (gap < 3.85) floor = Math.max(floor, roof - 4.1);
  }
  for (const o of solids) {
    if(Math.abs(z-o.z)>6+(o.w+o.d)*.5)continue;
    const [a,b] = offsets(o,x,z);
    const gap = Math.hypot(Math.max(0,Math.abs(a)-o.w/2), Math.max(0,Math.abs(b)-o.d/2));
    if (gap < 1) floor = Math.max(floor,o.y+o.h);
    else if (gap < 3.85) floor = Math.max(floor,o.y+o.h-4.1);
  }
  return floor;
}
export function moveBalloon(b,east,north) {
  const next = {x:b.x,z:b.z,y:b.y};
  const angle = travel(next,east,north);
  b.blocked = flightFloor(next.x,next.z) > Math.max(b.y,flightFloor(b.x,b.z))+.025;
  if (b.blocked) return 0;
  Object.assign(b,next);
  b.heading=(b.heading??0)+angle;
  rotateVelocity(b,angle);
  return angle;
}
// Approximate the two inflated envelopes by ellipsoids. Their centres
// are above the baskets, so the horizontal gap grows with altitude.
export function deflectBalloon(b,before,other){
  const level=8.55+other.y/2;
  const horizontal=(p,d)=>2*(radius+level+p.y/2)*Math.sin(.5*d/radius);
  const q=course(b,other),r=horizontal(b,q.distance),dy=b.y-other.y;
  const gap=Math.hypot(r,dy*.85);
  if(gap>=7.55||gap>=Math.hypot(horizontal(before,course(before,other).distance),.85*(before.y-other.y)))return false;
  const nx=-Math.sin(q.bearing)*r,nz=-Math.cos(q.bearing)*r,ny=.85*.85*dy;
  const n=Math.hypot(nx,ny,nz)||1;
  const closing=(b.vx*nx+b.vy*ny+b.vz*nz)/n;
  if(closing<0){
    const j=-1.3*closing/n;
    b.vx+=j*nx;b.vy+=j*ny;b.vz+=j*nz;
    if(-closing>.5)b.bump=-closing;
  }
  rotateVelocity(b,before.heading-b.heading);
  Object.assign(b,before);
  return true;
}
export function balloonStep(b, heat, vent, dt, t) {
  const ambient = 290,
    volume = 2200,
    mass = 480;
  b.temp += ((heat && !vent ? 16 : 0) - (b.temp - ambient) * 0.014) * dt;
  if (vent) {
    // The pilot meters the parachute vent: hot air escapes until buoyancy and drag
    // settle into a gentle sink. The valve can only cool the envelope, never heat it.
    // When the sink runs too fast the pilot closes the vent and gives the burner a short blast.
    const neutral = ambient / (1 - mass / (1.21 * volume));
    const target = Math.min(395, Math.max(ambient + 8, neutral - 9.2 - 9 * (b.vy + 1.65)));
    b.autoBurn = b.temp < target - 1.5;
    if (b.autoBurn) b.temp += 16 * dt;
    else if (b.temp > target) b.temp += (target - b.temp) * (1 - Math.exp(-2.6 * dt));
  } else b.autoBurn = false;
  b.temp = Math.min(405, b.temp);
  const lift = 1.21 * volume * (1 - ambient / b.temp);
  b.vy +=
    (((lift - mass) * 9.81 - 280 * b.vy - 40 * b.vy * Math.abs(b.vy)) /
      (mass + (1.21 * volume * ambient) / b.temp)) *
    dt;
  const [wx, wz] = wind(b.y, t);
  const free = Math.min(1, Math.max(0, b.y - ground(b.x, b.z)));
  // Project a continuous wind vector onto the local tangent at either pole.
  const lon=b.x/radius, lat=b.z/radius;
  const east=wx*Math.cos(lon)-wz*Math.sin(lon);
  const north=wz*Math.cos(lat)-Math.sin(lat)*(wx*Math.sin(lon)+wz*Math.cos(lon));
  const angle=moveBalloon(b,(east*free+(b.vx||0))*dt,(north*free+(b.vz||0))*dt);
  if(b.blocked){
    // The basket meets a roof or rock: lose most of the horizontal momentum and bounce off.
    const hit=Math.hypot(b.vx||0,b.vz||0);
    if(hit>.6)b.bump=hit;
    b.vx=-.3*(b.vx||0);b.vz=-.3*(b.vz||0);
  }
  b.y += b.vy * dt;
  const floor = flightFloor(b.x,b.z);
  if (b.y < floor) {
    b.y = floor;
    b.vy = 0;
    // Basket friction on the ground.
    b.vx = (b.vx || 0) * Math.exp(-5 * dt);
    b.vz = (b.vz || 0) * Math.exp(-5 * dt);
  }
  return angle;
}
