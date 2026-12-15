import { ground } from "./island.js";
import { course, solids, offsets } from "./places.js";
import { circuit } from "./planet.js";

// A spherical grid with wrapped longitude. Prefer dry, gentle terrain while
// allowing swimming between islands. Rebuild only when plotting a waypoint.
export function walkingTrail(from, to) {
  const cols = 120,
    rows = 60,
    step = circuit / cols;
  const cell = (x, z) =>
    Math.min(rows - 1, Math.max(0, Math.floor(z / step + rows / 2))) * cols +
    (((Math.floor(x / step + cols / 2) % cols) + cols) % cols);
  const point = (id) => ({
    x: ((id % cols) + 0.5 - cols / 2) * step,
    z: (Math.floor(id / cols) + 0.5 - rows / 2) * step,
  });
  const cache = new Map(), bands = new Map();
  function sample(id) {
    if (cache.has(id)) return cache.get(id);
    const p = point(id),
      y = ground(p.x, p.z);
    const nearby = [];
    let blocked = false;
    // Cells in one latitude row share the same possible obstacles. Include
    // the diagonal reach of the 1.6-cell margin below, even at the poles.
    if (!bands.has(p.z)) {
      bands.set(p.z, solids.filter(o =>
        Math.abs(o.z - p.z) <= (o.w + o.d) / 2 + step * 2.3));
    }
    for (const o of bands.get(p.z)) {
      if (o.y > y + 1.8 || o.y + o.h < y) continue;
      const [x, z] = offsets(o, p.x, p.z);
      if (Math.abs(x) < o.w / 2 + 0.35 && Math.abs(z) < o.d / 2 + 0.35)
        blocked = true;
      if (
        Math.abs(x) < o.w / 2 + step * 1.6 &&
        Math.abs(z) < o.d / 2 + step * 1.6
      )
        nearby.push(o);
    }
    const value = { ...p, y, blocked, nearby };
    cache.set(id, value);
    return value;
  }
  const start = cell(from.x, from.z),
    end = cell(to.x, to.z),
    open = new Set([start]),
    parent = new Map(),
    cost = new Map([[start, 0]]),
    rank = new Map([[start, 0]]);
  while (open.size) {
    let id,
      lowest = Infinity;
    for (const n of open)
      if (rank.get(n) < lowest) {
        id = n;
        lowest = rank.get(n);
      }
    if (id === end) break;
    open.delete(id);
    const p = sample(id),
      h = p.y;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const next = cell(p.x + dx * step, p.z + dz * step);
      const q = sample(next),
        y = q.y;
      if (next !== end && q.blocked) continue;
      if (
        id !== start &&
        next !== end &&
        p.nearby.some((o) => crosses(o, p, q))
      )
        continue;
      const g =
        cost.get(id) +
        course(p, q).distance * (y < -0.6 ? 3 : 1) +
        Math.abs(y - h) * 1.4;
      if (g >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next, g);
      parent.set(next, id);
      rank.set(next, g + course(q, to).distance);
      open.add(next);
    }
  }
  const path = [to];
  for (let n = end; parent.has(n);) {
    n = parent.get(n);
    if (n !== start) path.unshift(point(n));
  }
  return path;
}

function crosses(o, from, to) {
  const a = offsets(o, from.x, from.z),
    b = offsets(o, to.x, to.z);
  let enter = 0,
    leave = 1;
  for (const [axis, size] of [
    [0, o.w],
    [1, o.d],
  ]) {
    const reach = size * 0.5 + 0.28,
      delta = b[axis] - a[axis];
    if (Math.abs(delta) < 1e-8) {
      if (Math.abs(a[axis]) > reach) return false;
      continue;
    }
    const t1 = (-reach - a[axis]) / delta,
      t2 = (reach - a[axis]) / delta;
    enter = Math.max(enter, Math.min(t1, t2));
    leave = Math.min(leave, Math.max(t1, t2));
  }
  return enter <= leave;
}
