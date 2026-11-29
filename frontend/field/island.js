import { radius, travel, wrap } from "./planet.js";
export const pond = { x: 18, z: 13 };
import {houses,roomPoint} from "./places.js";
function relief(x, z) {
  const r = Math.hypot(x, z * 0.88);
  const meadow =
    4.6 +
    5.6 * Math.exp(-((z + 18) ** 2 + (x * 0.8) ** 2) / 215) +
    2 * Math.sin(x * 0.095) +
    1.3 * Math.cos(z * 0.11) +
    1.5 * Math.sin((x + z) * 0.15);
  const basin = Math.hypot(x - pond.x, (z - pond.z) * 1.3);
  const far =
    8 +
    2 * Math.sin(x * 0.2) * Math.cos(z * 0.13) -
    0.33 * Math.hypot(wrap(x - 151), z + 15);
  return Math.max(
    -22,
    far, 14-.30*Math.hypot(wrap(x+92)*.88,z+22)+2*Math.sin(x*.14)*Math.cos(z*.13),
    Math.min(3.8, (Math.abs(z)-74-6*Math.cos(x/58))*.85),

    Math.min(meadow, (64 - r) * 0.65, basin * 0.52 - 4),
  );
}
const foundations = houses.map(h => relief(h.x, h.z));
export function ground(x, z) {
  let height = relief(x, z);
  for (const [i, house] of houses.entries()) {
    if (Math.abs(z - house.z) > 22) continue;
    const [east, north, up] = roomPoint(house, x, z);
    const yard = Math.max(
      Math.abs(east) - (house.winter ? 7.6 : 5.4),
      Math.abs(north) - (house.winter ? 9.3 : 6.6),
    );
    const pad = Math.hypot(east - 10, north + 6) - 5.1;
    const edge = Math.max(0, Math.min(yard, pad)) / (house.winter ? 6 : 3.5);
    if (edge >= 1) continue;
    const terrace = (radius + foundations[i]) / up - radius;
    const blend = edge * edge * (3 - 2 * edge);
    height = terrace + (height - terrace) * blend;
  }
  return height;
}
export const launch = { x: -10, z: 11 };
export function wind(y, t) {
  const speed=1.85+1.14*Math.sin(t*.41)+.65*Math.sin(t*.97+y*.07);
  const direction=y*.085+t*.012+.46*Math.sin(t*.32);
  return [speed*Math.cos(direction),speed*Math.sin(direction)];
}
export function balloonStep(b, heat, vent, dt, t) {
  const ambient = 290,
    volume = 2200,
    mass = 480;
  b.temp += ((heat ? 4 : 0) - (b.temp - ambient) * (vent ? 0.06 : 0.009)) * dt;
  b.temp = Math.min(405, b.temp);
  const lift = 1.21 * volume * (1 - ambient / b.temp);
  b.vy +=
    (((lift - mass) * 9.81 - 40 * b.vy * Math.abs(b.vy)) /
      (mass + (1.21 * volume * ambient) / b.temp)) *
    dt;
  const [wx, wz] = wind(b.y, t);
  const free = Math.min(1, Math.max(0, b.y - ground(b.x, b.z)));
  travel(b, (wx * free + (b.vx || 0)) * dt, (wz * free + (b.vz || 0)) * dt);
  b.y += b.vy * dt;
  const floor = Math.max(0, ground(b.x, b.z));
  if (b.y < floor) {
    b.y = floor;
    b.vy = 0;
  }
}
