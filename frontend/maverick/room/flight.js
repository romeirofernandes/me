// Both the worker and the browser fly this model. Only the worker owns the clock,
// hull, locks and score. One repeat is exactly one tile of the original terrain.
export const SIZE = 2048;
export const STEP = 0.05;
export const REENTRY = 4200;
export const SHIELD = 2200;
export const COOLDOWN = 360;
export const DWELL = 300;
// The firing envelope. A target must sit inside this cone ahead of the nose, held for DWELL,
// before the worker fires on its own. The radar draws the same cone.
export const LOCK_RANGE = 380;
export const LOCK_BEARING = 0.4;
export const LOCK_ELEVATION = 0.3;
// One livery per seat, so every jet in a room reads differently. `dot` marks it on the radar.
export const LIVERIES = [
  { body: "#545969", accent: "#f0580e", canopy: "#1e8ca0", dot: "#ff8a4c" },
  { body: "#2c5aa0", accent: "#ffd166", canopy: "#9be7ff", dot: "#6fa8ff" },
  { body: "#9b2c35", accent: "#ffe08a", canopy: "#1e8ca0", dot: "#ff5d6c" },
  { body: "#3f7a4a", accent: "#f8f4e3", canopy: "#ffb703", dot: "#6fdc8c" },
  { body: "#6b3fa0", accent: "#ff8ad8", canopy: "#74f2ce", dot: "#c38bff" },
  { body: "#c9d3de", accent: "#e63946", canopy: "#1d3557", dot: "#f4f7fb" },
  { body: "#2a2a33", accent: "#3ae374", canopy: "#ff4d4d", dot: "#3ae374" },
  { body: "#b88a1e", accent: "#222831", canopy: "#4cc9f0", dot: "#ffcf4a" },
];
export const neutral = { turn: 0, climb: 0, boost: 0 };
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const delta = (d) => d - SIZE * Math.round(d / SIZE);
export const angle = (d) => Math.atan2(Math.sin(d), Math.cos(d));
export const wrap = (x) => ((x % SIZE) + SIZE) % SIZE;

export function spawn(players, slot, now) {
  const other = players.find((p) => !p.downAt);
  let yaw = other?.yaw ?? 0,
    x = 1024,
    y = 1024;
  if (other) {
    const distance = 175 + (slot % 4) * 20;
    // Try several entries around the pack. Respawns favour open air so two
    // parachutes returning together do not materialise on the same wing.
    let best = -1;
    for (let i = 0; i < 8; i++) {
      const heading = other.yaw + (slot > 1 ? slot * 2.4 : 0) + (i * Math.PI) / 4;
      const cx = wrap(other.x - Math.sin(heading) * distance);
      const cy = wrap(other.y + Math.cos(heading) * distance);
      const clear = Math.min(
        ...players.filter((p) => !p.downAt).map((p) => Math.hypot(delta(p.x - cx), delta(p.y - cy))),
      );
      if (clear > best + 0.01) {
        best = clear;
        x = cx;
        y = cy;
        yaw = angle(heading);
      }
    }
  }
  return {
    x,
    y,
    z: other ? clamp(other.z + 6, 64, 175) : 84,
    yaw,
    pitch: 0,
    roll: 0,
    speed: 92,
    rate: 0,
    vz: 0,
    hp: 3,
    downAt: 0,
    shield: now + SHIELD,
    rolledAt: 0,
    life: slot,
  };
}
export function fly(p, input, dt) {
  if (p.downAt) return;
  const ease = 1 - Math.exp(-dt * 4.5);
  // Keep fine stick movements precise, with more authority at full deflection.
  const targetRate = input.turn * (0.72 + 0.28 * Math.abs(input.turn)) * 1.85;
  const easingOut = p.rate * targetRate < 0 || Math.abs(targetRate) < Math.abs(p.rate);
  const response = easingOut ? 9 : 5.8;
  const rateChange = (targetRate - p.rate) * (1 - Math.exp(-dt * response));
  p.rate += rateChange;
  // Integrate the turn over the timestep used by either prediction or the worker.
  p.yaw = angle(p.yaw + targetRate * dt - rateChange / response);
  p.speed += (92 * (1 + input.boost * 0.8) - p.speed) * (1 - Math.exp(-dt * 3));
  p.vz += (input.climb * 54 - p.vz) * ease;
  p.x = wrap(p.x + Math.sin(p.yaw) * p.speed * dt);
  p.y = wrap(p.y - Math.cos(p.yaw) * p.speed * dt);
  p.z = clamp(p.z + p.vz * dt, 54, 205);
  if ((p.z === 54 && p.vz < 0) || (p.z === 205 && p.vz > 0)) p.vz = 0;
  p.pitch = Math.atan2(p.vz, p.speed);
  p.roll += (p.rate * 0.56 - p.roll) * ease;
}

export function sight(pilot, roster, now) {
  if (pilot.downAt || pilot.shield > now) return null;
  let best = null,
    cost = Infinity;
  for (const p of roster) {
    if (p.id === pilot.id || p.downAt || p.shield > now || (p.rolledAt && now - p.rolledAt < 550))
      continue;
    const x = delta(p.x - pilot.x),
      y = delta(p.y - pilot.y);
    const range = Math.hypot(x, y);
    const bearing = Math.abs(angle(Math.atan2(x, -y) - pilot.yaw));
    const elevation = Math.abs(Math.atan2(p.z - pilot.z, range) - pilot.pitch);
    if (range < 10 || range > LOCK_RANGE || bearing > LOCK_BEARING || elevation > LOCK_ELEVATION) continue;
    const weight = bearing + elevation * 0.65 + range / 2200;
    if (weight < cost) {
      best = p;
      cost = weight;
    }
  }
  return best;
}
