import { radius, wrap } from "./planet.js";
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
            Math.sin(bearing) * Math.sin(angle) * Math.cos(lat),
            Math.cos(angle) - Math.sin(lat) * sin,
          ),
    ),
    z: radius * Math.asin(sin),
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
export const destinations = [
  { name: "Balloon meadow", x: -10, z: 11 },
  { name: "Koi pond", x: 18, z: 5 },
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
export function obstacle(x, z, y, w, d, h, frame) {
  solids.push({ x, z, y, w, d, h, frame });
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
export function resolveBody(s, r = 0.28, height = 1.78) {
  for (const o of solids) {
    if (s.y + height < o.y || s.y > o.y + o.h) continue;
    const [x, z] = offsets(o, s.x, s.z),
      px = o.w / 2 + r - Math.abs(x),
      pz = o.d / 2 + r - Math.abs(z);
    if (px <= 0 || pz <= 0) continue;
    if (o.frame) {
      const { house, x: a, z: b } = o.frame;
      const dx = px < pz ? (Math.sign(x) || 1) * px : 0,
        dz = px < pz ? 0 : (Math.sign(z) || 1) * pz;
      Object.assign(s, plotPoint(house, a + x + dx, b + z + dz));
      if (px < pz) s.vx = 0;
      else s.vz = 0;
    } else if (px < pz) {
      s.x = wrap(
        s.x +
          ((Math.sign(x) || 1) * px) / Math.max(0.05, Math.cos(o.z / radius)),
      );
      s.vx = 0;
    } else {
      s.z += (Math.sign(z) || 1) * pz;
      s.vz = 0;
    }
  }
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

export function resolveBasket(s, balloon){
  if(s.y>balloon.y+1.1||s.y+1.78<balloon.y)return;
  const [x,z]=roomPoint(balloon,s.x,s.z);
  const scale=1+balloon.y/radius;
  const halfX=.76/scale+.28, halfZ=.72/scale+.28;
  const px=halfX-Math.abs(x),pz=halfZ-Math.abs(z);
  if(px<=0||pz<=0)return;
  if(px<pz){Object.assign(s,plotPoint(balloon,(Math.sign(x)||1)*halfX,z));s.vx=0}
  else{Object.assign(s,plotPoint(balloon,x,(Math.sign(z)||1)*halfZ));s.vz=0}
}
