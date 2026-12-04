// How a jet sits in the world: its axes and bank (including a roll in progress), its size,
// where wingmen fly, how long and how bent the afterburner flames are, and the ground height
// under and ahead of it. Shared by the flight, ground, camera and drawing modules.

import { JET_W, JET_L } from "../jet-model.js"
import { N, NM, NSHIFT, TRAIL_N } from "./constants.js"
import { clamp } from "./math.js"

export function makeJet(x, y, z, yaw) {
  return {
    x, y, z, yaw, yawRate: 0, roll: 0, pitch: 0, stunt: -1, stuntDir: 1, stuntDelay: 0, vx: 0, vy: 0,
    trail: [new Float32Array(TRAIL_N * 4), new Float32Array(TRAIL_N * 4)],
    trailHead: 0, trailLen: 0, g: 0, lastTrailX: x, lastTrailY: y,
  }
}

export function createJetMotion(state) {
  /** how long the afterburner flames are, in jet pixels (before the flicker) */
  function flameLength() {
    return (0.07 + 0.17 * state.p.afterburner) * JET_L * state.burn * clamp(1.6 - state.spreadNow * 0.6, 0, 1) * (1 + 1.6 * state.boost)
  }
  /** how far the flames bend: the exhaust trails round the inside of a turn */
  function flameBend() {
    const lead = state.jets[0]
    return lead ? clamp(lead.yawRate / Math.max(0.1, state.p.agility), -1, 1) * 0.36 : 0
  }
  /** how far through a full roll a jet is, as an angle (0 when it is not rolling) */
  function spinOf(j) {
    if (j.stunt < 0 || j.stuntDelay > 0) return 0
    const t = j.stunt
    return j.stuntDir * Math.PI * 2 * (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
  }
  /** a jet's bank angle, including any roll it is half-way through */
  function rollOf(j) {
    return j.roll + spinOf(j)
  }
  const groundAt = (x, y) => state.heightMap[(((y | 0) & NM) << NSHIFT) | ((x | 0) & NM)]
  /** the tallest ground under a jet and along the next stretch of its path */
  function groundAhead(j, speed) {
    const sn = Math.sin(j.yaw)
    const cs = Math.cos(j.yaw)
    let top = 0
    for (let i = 0; i <= 4; i++) {
      const d = speed * 0.16 * i
      for (let side = -1; side <= 1; side++) {
        const h = groundAt(j.x + sn * d + cs * side * 7, j.y - cs * d + sn * side * 7)
        if (h > top) top = h
      }
    }
    return top
  }

  const jetSize = () => clamp(state.p.jetScale || 1, 0.4, 2)
  const formX = () => JET_W * 1.2 * jetSize() + 2
  const formY = () => JET_L * 0.74 * jetSize()
  const wrapped = (d) => d - N * Math.round(d / N)

  // the jet's own axes in the world (x right, y down the map, z up)
  function axes(j) {
    const cs = Math.cos(j.yaw)
    const sn = Math.sin(j.yaw)
    const roll = rollOf(j)
    const cr = Math.cos(roll)
    const sr = Math.sin(roll)
    // right wing dips for a positive roll
    const rx = cs * cr
    const ry = sn * cr
    const rz = -sr
    const u2x = cs * sr
    const u2y = sn * sr
    const u2z = cr
    const cp = Math.cos(j.pitch)
    const sp = Math.sin(j.pitch)
    const fx = sn * cp + u2x * sp
    const fy = -cs * cp + u2y * sp
    const fz = u2z * sp
    const ux = u2x * cp - sn * sp
    const uy = u2y * cp + cs * sp
    const uz = u2z * cp
    return { rx, ry, rz, fx, fy, fz, ux, uy, uz, cr }
  }

  return { flameLength, flameBend, spinOf, rollOf, groundAt, groundAhead, jetSize, formX, formY, wrapped, axes }
}
