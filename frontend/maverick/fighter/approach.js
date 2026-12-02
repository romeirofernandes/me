// Join the current heading to either runway end with two tangent turns and
// a straight leg. Distance along the path drives both position and heading.
const TAU = 2 * Math.PI;
const radius = 76;
export const runwayHalfLength = 132;
const rollout = runwayHalfLength - 36;
const leadIn = 245;
export const landingRange = 360;
const turnAngle = (from, to, side) => (((side * (to - from)) % TAU) + TAU) % TAU;

function arc(p, side, length) {
  const h = p.yaw + (side * length) / radius;
  return {
    x: p.x + side * radius * (Math.cos(p.yaw) - Math.cos(h)),
    y: p.y + side * radius * (Math.sin(p.yaw) - Math.sin(h)),
    yaw: h,
  };
}
function straight(p, length) {
  return { x: p.x + length * Math.sin(p.yaw), y: p.y - length * Math.cos(p.yaw), yaw: p.yaw };
}
export function landingPath(jet, x, y) {
  const start = { x: jet.x, y: jet.y, yaw: jet.yaw };
  let best;
  for (const heading of [0, Math.PI]) {
    const gate = straight({ x, y, yaw: heading }, -leadIn - rollout);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const dx =
          gate.x + b * radius * Math.cos(heading) - start.x - a * radius * Math.cos(start.yaw);
        const dy =
          gate.y + b * radius * Math.sin(heading) - start.y - a * radius * Math.sin(start.yaw);
        const d = Math.hypot(dx, dy),
          span = radius * (b - a);
        if (d < Math.abs(span) || d < 0.001) continue;
        const course = Math.atan2(dx, -dy) - Math.asin(span / d);
        const first = radius * turnAngle(start.yaw, course, a);
        const line = Math.sqrt(d * d - span * span);
        const last = radius * turnAngle(course, heading, b);
        const entry = first + line + last;
        if (best && best.entry <= entry) continue;
        const join = arc(start, a, first),
          turn = straight(join, line);
        best = {
          entry,
          touchdown: entry + leadIn,
          end: entry + leadIn + rollout,
          at(distance) {
            if (distance < first) return arc(start, a, distance);
            if (distance < first + line) return straight(join, distance - first);
            if (distance < entry) return arc(turn, b, distance - first - line);
            return straight(gate, distance - entry);
          },
        };
      }
  }
  return best;
}
