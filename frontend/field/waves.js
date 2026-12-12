import { ground } from "./island.js";
import { radius } from "./planet.js";
import { pond } from "./pond.js";

// Project travelling waves through the sphere. This keeps the surface continuous
// across the date line and avoids squeezing wavelengths near either pole.
const tau = 2 * Math.PI, period = 256;
const spectrum = [
  // direction, wavelength (m), amplitude (m), starting phase
  [[.87, .16, .48], 15, .54, 0],
  [[.44, -.82, -.36], 10.4, .28, 1.75],
  [[-.4, .24, .88], 7.2, .14, 4.8],
  [[.68, .72, -.25], 5.5, .071, 2.7],
].map(([direction, length, height, phase]) => {
  const k = tau / length, scale = k / Math.hypot(...direction);
  // Round to an integral number of cycles so the shader clock can safely wrap.
  const speed = Math.round(Math.sqrt(9.81 * k) * period / tau) * tau / period;
  return { axis:direction.map(v => v * scale), speed, height, phase };
});

// Animals use cycles in hundredths of a radian. Keep time small enough
// for shader floats and continuous when the room clock rolls over.
export function habitatTime(s,t) {
  return ((s.seaEpoch ?? performance.timeOrigin / 1000) + t) % (400*Math.PI);
}

export function oceanTime(s, t) {
  return ((s.seaEpoch ?? performance.timeOrigin / 1000) + t) % period;
}

function smooth(a, b, x) {
  const f = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return f * f * (3 - 2 * f);
}

export function waveHeight(x, z, time, depth = -ground(x,z)) {
  if (depth <= 0 || Math.hypot(x - pond.x, z - pond.z) < 14) return 0;
  const lon = x / radius, lat = z / radius, r = radius * Math.cos(lat);
  const east = r * Math.sin(lon), up = r * Math.cos(lon), north = radius * Math.sin(lat);
  let h = 0;
  for (const {axis, height, speed, phase} of spectrum) {
    const a = axis[0]*east + axis[1]*up + axis[2]*north - speed*time + phase;
    const y = Math.sin(a);
    // The second harmonic narrows the crests and rounds the troughs.
    h += height * (y + .13 * (2*y*y - 1));
  }
  return h * (.22*smooth(0,1,depth) + .78*smooth(.6,5.4,depth));
}

// Generate the shader and the physics from the same spectrum. The derivative
// gives continuous normals even when a wave spans only a few triangles.
const gl = n => n.toFixed(9);
export const swellShader = `
  uniform float tide;
  uniform sampler2D seabed;
  varying vec3 swellSlope;
  varying float swell;
  void wave(vec3 k, float speed, float height, float phase) {
    float a = dot(k,position) - speed*tide + phase;
    float y = sin(a);
    swell += height * (y + .13 * (2.*y*y - 1.));
    swellSlope += k * height * cos(a) * (1. + .52*y);
  }
  void displace(){
    vec2 chart = vec2(atan(normal.x,normal.y)/6.2831853+.5,asin(clamp(normal.z,-1.,1.))/3.1415927+.5);
    float depth = texture2D(seabed,chart).r;
    float gain = (.22*smoothstep(0.,1.,depth)+.78*smoothstep(.6,5.4,depth))
       * step(14., length((chart-.5)*vec2(6.2831853,3.1415927)*${gl(radius)} - vec2(${gl(pond.x)},${gl(pond.z)})));
    swell = 0.;
    swellSlope = vec3(0.);
    ${spectrum.map(w => `wave(vec3(${w.axis.map(gl)}), ${gl(w.speed)}, ${gl(w.height)}, ${gl(w.phase)});`).join("\n    ")}
    swell *= gain;
    swellSlope *= gain;
  }`;
