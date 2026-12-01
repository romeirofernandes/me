// Positions wrap at the chart edge. Bearings and radio distances always use
// the shorter route across the seam, including during an automatic approach.
export const SIZE = 1024;
export const offset = (n) => n - SIZE * Math.round(n / SIZE);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const range = (s, p) => Math.hypot(offset(p.x - s.x), offset(p.z - s.z));
export const initialFlight = () => ({
  x: 421,
  z: 334,
  y: 66,
  yaw: 0.055,
  bank: -0.08,
  pitch: 0,
  speed: 13,
  rollTime: 0,
  spin: 0,
  time: 0,
  target: null,
});

export function advance(s, dt, input, elevation) {
  let { turn, climb, boost } = input;
  if (turn || climb) s.target = null;
  if (s.target) {
    const bearing = Math.atan2(
      offset(s.target.x - s.x),
      offset(s.target.z - s.z),
    );
    const error = Math.atan2(
      Math.sin(bearing - s.yaw),
      Math.cos(bearing - s.yaw),
    );
    turn = clamp(error * 2, -1, 1);
    climb = clamp((67 - s.y) / 10, -0.8, 0.8);
    boost = Math.max(boost, 0.65);
  }
  const smooth = 1 - Math.exp(-dt * 3.4);
  s.bank += (turn * 0.87 - s.bank) * smooth;
  s.pitch += (climb * 0.45 - s.pitch) * smooth;
  s.speed += (13 + boost * 30 - s.speed) * (1 - Math.exp(-dt * 1.7));
  s.yaw += s.bank * dt * 1.2;
  s.x =
    (s.x + Math.sin(s.yaw) * Math.cos(s.pitch) * s.speed * dt + SIZE) % SIZE;
  s.z =
    (s.z + Math.cos(s.yaw) * Math.cos(s.pitch) * s.speed * dt + SIZE) % SIZE;
  s.y = clamp(
    s.y + Math.sin(s.pitch) * s.speed * dt,
    elevation(s.x, s.z) + 17,
    145,
  );
  s.time += dt;
  if (s.rollTime > 0) {
    s.rollTime = Math.max(0, s.rollTime - dt);
    const t = 1 - s.rollTime;
    s.spin = 2 * Math.PI * t * t * (3 - 2 * t);
    if (!s.rollTime) s.spin = 0;
  }
  if (s.target && range(s, s.target) < 18) {
    s.target = null;
    return true;
  }
  return false;
}
