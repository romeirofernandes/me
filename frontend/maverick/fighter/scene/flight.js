// Solo flight: the player's input (pointer, keys, a controller), the jet's turn, climb, bank,
// boost, rolls and guns, the wingtip trails and exhaust smoke left
// behind, and the hand-off to the ground and camera modules each step.

import { makeJet } from "./jet-motion.js"
import {
  ENGINE_A, ENGINE_Y, HOLD, NOZZLE_K, PIV_K, PIV_Y, SMOKE_F, SMOKE_N, TRAIL_N, ZTOP,
  WINGTIP_A, WINGTIP_K, WINGTIP_Y,
} from "./constants.js"
import { clamp, hash8, wrapAngle } from "./math.js"

export function createFlight(state, {
  sound, cockpitArt, stepGround, stepCamera, project,
  axes, groundAt, groundAhead, flameLength, flameBend,
}) {
  function resetFlight() {
    const yaw = 0.9
    state.jets = [makeJet(state.spawnX, state.spawnY, state.p.altitude, yaw)]
    state.cam.x = state.follow.x = state.spawnX
    state.cam.y = state.follow.y = state.spawnY
    state.cam.yaw = -yaw * state.p.cameraFollow
    state.chaseYaw = -yaw
    state.yawDiff = wrapAngle(state.chaseYaw - state.cam.yaw)
  }

  function pointerMove(x, y) {
    state.keyMode = false
    state.pointerOn = true
    state.pointerX = x
    state.pointerY = y
    state.pointerIdle = 0
  }
  function pointerLeave() {
    state.pointerOn = false
    state.holding = false
  }
  function press() {
    state.holding = true
    state.holdT = 0
  }
  function release() {
    if (state.holding && state.holdT < HOLD) startRoll() // a click rolls; a hold was the thrusters
    state.holding = false
  }
  // Turn and climb range from −1 to 1, trigger thrust from 0 to 1.
  function setKeys(turn, climb, thrust = 0) {
    state.keyTurn = clamp(turn, -1, 1)
    state.keyClimb = clamp(climb, -1, 1)
    state.padThrust = clamp(thrust, 0, 1)
    if (state.keyTurn !== 0 || state.keyClimb !== 0) state.keyMode = true
  }
  function startRoll() {
    const lead = state.jets[0]
    if (lead.stunt >= 0) return
    sound("roll")
    lead.stunt = 0
    lead.stuntDir = lead.yawRate >= 0 ? 1 : -1
    state.camSpin = state.vK > 0.5 ? 1 : 0
  }

  // Short paired arcade streaks. Capture the jet’s orientation at the moment of firing.
  let nextFire = 0
  function fire() {
    if (state.mode !== 'flight' || state.introT < 1.9 || state.time < nextFire) return
    // Preserve fractional frame time while held, without banking shots during idle time.
    nextFire = (state.time - nextFire < 0.05 ? nextFire : state.time) + 0.14
    const jet = state.jets[0]
    sound("fire")
    const {rx, ry, rz, fx, fy, fz} = axes(jet)
    for (const side of [-1, 1]) {
      const x = jet.x + (side * 8 * rx + 14 * fx)
      const y = jet.y + (side * 8 * ry + 14 * fy)
      const z = jet.z + (side * 8 * rz + 14 * fz)
      // Clip the pixel streak to the first island column, even between slow frames.
      let stop = Infinity
      for (let d = 0; d <= 360; d++) {
        const height = z + d * fz
        if (height > ZTOP && fz >= 0) break
        if (height <= groundAt(x + d * fx, y + d * fy)) { stop = d; break }
      }
      state.volleys.push({x, y, z, fx, fy, fz, start: state.time, stop})
    }
  }

  function step(dtRaw) {
    const dt = clamp(dtRaw, 0, 0.05)
    state.time += dt
    while (state.volleys.length && state.time - state.volleys[0].start > 1.05) state.volleys.shift()
    if (state.mode !== 'flight') { stepGround(dt); return }
    state.introT += dt
    state.pointerIdle += dt
    if (state.holding) state.holdT += dt
    if (!state.cockpit && state.W > 0) {
      state.cockpitDue -= dt
      if (state.cockpitDue <= 0) cockpitArt()
    }
    state.groundZoom+=(1-state.groundZoom)*(1-Math.exp(-dt*3))
    const introDone = state.introT > 1.9
    state.burn += ((introDone ? 1 : 0) - state.burn) * (1 - Math.exp(-dt * 5))

    // holding down opens the thrusters: longer flames, more speed
    const pushing = introDone && state.holding && state.holdT >= HOLD
    const boostGoal = pushing ? 1 : introDone ? state.padThrust : 0
    state.boost += (boostGoal - state.boost) * (1 - Math.exp(-dt * (boostGoal > state.boost ? 5 : 2.4)))
    if (state.boost < 0.0005 && boostGoal === 0) state.boost = 0
    const speed = state.p.speed * (1 + (state.p.boost - 1) * state.boost)
    state.speedNow = speed

    const lead = state.jets[0]
    const maxRate = state.p.agility
    // how low and how high it may fly: it skims whatever ground lies ahead, with a little
    // room to spare, so it can get close but never hit anything; the ceiling is a setting
    const clearance = state.p.clearance
    const floorNow = groundAhead(lead, speed) + clearance
    if (state.floorS === 0) state.floorS = floorNow
    state.floorS += (floorNow - state.floorS) * (1 - Math.exp(-dt * (floorNow > state.floorS ? 9 : 3)))
    const diving = state.keyMode && state.keyClimb > 0.5
    const altLo = diving ? -10 : state.floorS
    const altHi = Math.max(altLo, state.p.altitude, state.p.ceiling)
    const climbMax = speed * 0.55
    const chase = state.vC + state.vK > 0.5 // flying from behind or from the seat

    // where to turn and, from behind, how high to fly
    let want = 0
    let flown = false // true while the player is choosing the height
    const steering = state.pointerOn && state.pointerIdle < 5
    if (!introDone) {
      want = 0
    } else if (state.keyMode) {
      want = state.keyTurn * maxRate
      state.altGoal -= state.keyClimb * climbMax * dt
      flown = true
    } else if (steering && (chase || project(lead.x, lead.y, lead.z))) {
      const vx = state.pointerX - state.prX
      const vy = state.pointerY - state.prY
      if (chase) {
        // from behind: point left or right of the jet to turn, above or below it to climb or dive
        const t = clamp((state.pointerX - state.vCx) / (state.W * 0.26), -1, 1)
        if (Math.abs(t) > 0.06) want = t * maxRate
        const raw = state.pointerY < state.vSteerY ? (state.vSteerY - state.pointerY) / Math.max(1, state.vSteerY) : -(state.pointerY - state.vSteerY) / Math.max(1, state.H - state.vSteerY)
        const up = -Math.sign(raw) * Math.max(0, Math.abs(raw) - 0.08) / 0.92
        state.altGoal = up >= 0 ? state.p.altitude + up * (altHi - state.p.altitude) : state.p.altitude + up * (state.p.altitude - altLo)
        flown = true
      } else {
        flown = true // overhead: keep the height it was flown to
        if (vx * vx + vy * vy > 18 * 18) {
        const fx = vx * state.vCos + vy * state.vSin
        const fy = -vx * state.vSin + vy * state.vCos
          const err = wrapAngle(Math.atan2(fx, -fy) - lead.yaw)
          want = clamp(err * 2.6, -maxRate, maxRate)
        }
      }
    } else {
      want = maxRate * (0.62 * Math.sin(state.time * 0.31 + 1.3) + 0.38 * Math.sin(state.time * 0.73 + 0.4) + 0.22 * Math.sin(state.time * 0.17))
      want = clamp(want, -maxRate, maxRate)
      state.autoStunt -= dt
      if (state.autoStunt <= 0) { startRoll(); state.autoStunt = 9 + (hash8((state.time * 10) | 0) / 255) * 7 }
    }
    lead.yawRate += (want - lead.yawRate) * (1 - Math.exp(-dt * 2.6))
    lead.yaw += lead.yawRate * dt
    const bankMax = (state.p.bank * Math.PI) / 180
    const rollTarget = clamp(lead.yawRate / maxRate, -1, 1) * bankMax
    lead.roll += (rollTarget - lead.roll) * (1 - Math.exp(-dt * 5))
    lead.vx = Math.sin(lead.yaw) * speed
    lead.vy = -Math.cos(lead.yaw) * speed
    lead.x += lead.vx * dt
    lead.y += lead.vy * dt
    // height: left alone it drifts back to cruising; it climbs and dives at a limited rate
    if (!flown) state.altGoal += (state.p.altitude - state.altGoal) * (1 - Math.exp(-dt * 0.9))
    state.altGoal = clamp(state.altGoal, altLo, altHi)
    let dz = (state.altGoal + Math.sin(state.time * 0.9) * 1.5 - lead.z) * (1 - Math.exp(-dt * 3))
    dz = clamp(dz, -climbMax * dt, climbMax * dt)
    lead.z += dz
    // last resort: never closer to what is right underneath than most of the clearance
    const hard = groundAt(lead.x, lead.y) + clearance * 0.7
    if (diving && lead.z <= groundAt(lead.x, lead.y) + 2) {
      state.mode = 'crashed'
      lead.z = groundAt(lead.x, lead.y) + 2
      lead.roll = 0.98
      lead.pitch = -0.26
      lead.stunt = -1
      state.viewTarget = 0
      state.burn = 0
      return
    }
    if (!diving && lead.z < hard) lead.z += (hard - lead.z) * (1 - Math.exp(-dt * 22))
    state.climbV += (dz / Math.max(dt, 1e-4) - state.climbV) * (1 - Math.exp(-dt * 6))
    // nose up in a climb, down in a dive (the gentle cruise bob does not count)
    const climbing = Math.sign(state.climbV) * Math.max(0, Math.abs(state.climbV) - 3)
    state.climbTilt = clamp((climbing / Math.max(20, speed)) * 1.25, -0.5, 0.5)
    const pitchTarget = Math.abs(lead.yawRate / maxRate) * 0.1 + state.climbTilt
    lead.pitch += (pitchTarget - lead.pitch) * (1 - Math.exp(-dt * 4))
    // the pilot's head: it leans into a turn, sinks in a climb and under thrust, lifts in a
    // dive, and is never quite still. On a soft spring, so it overshoots a little and settles.
    const hxGoal = clamp(lead.yawRate / maxRate, -1, 1) * 6.4 + Math.sin(state.time * 0.53) * 0.3
    const hyGoal = clamp(state.climbTilt / 0.5, -1, 1) * 3.4 + state.boost * 1.6 + Math.sin(state.time * 0.71 + 1) * 0.25
    state.headVX += ((hxGoal - state.headX) * 64 - state.headVX * 11) * dt
    state.headVY += ((hyGoal - state.headY) * 64 - state.headVY * 11) * dt
    state.headX = clamp(state.headX + state.headVX * dt, -8, 8)
    state.headY = clamp(state.headY + state.headVY * dt, -5, 5)

    const gNow = clamp(Math.abs(lead.yawRate) / maxRate + (lead.stunt >= 0 ? 0.7 : 0) + state.boost * 0.9 + Math.abs(state.climbTilt), 0, 1)
    lead.g += (gNow - lead.g) * (1 - Math.exp(-dt * 2.5))
    if (lead.stunt >= 0) {
      lead.stunt += dt / 0.85
      if (lead.stunt >= 1) lead.stunt = -1
    }
    // wingtip trails
    const ddx = lead.x - lead.lastTrailX
    const ddy = lead.y - lead.lastTrailY
    if (ddx * ddx + ddy * ddy > 6.25) {
      lead.lastTrailX = lead.x
      lead.lastTrailY = lead.y
      const ax = axes(lead)
      for (let w = 0; w < 2; w++) {
        const a = (w === 0 ? -WINGTIP_A : WINGTIP_A)
        const b = (PIV_K - WINGTIP_K)
        const hy = (WINGTIP_Y - PIV_Y)
        const o = lead.trailHead * 4
        lead.trail[w][o] = lead.x + a * ax.rx + b * ax.fx + hy * ax.ux
        lead.trail[w][o + 1] = lead.y + a * ax.ry + b * ax.fy + hy * ax.uy
        lead.trail[w][o + 2] = lead.z + a * ax.rz + b * ax.fz + hy * ax.uz
        lead.trail[w][o + 3] = state.time
      }
      lead.trailHead = (lead.trailHead + 1) % TRAIL_N
      if (lead.trailLen < TRAIL_N) lead.trailLen++
    }

    // a little dark smoke off the end of each flame, left hanging in the air behind the jet
    state.smokeClock += dt
    const every = 0.034 - 0.012 * state.boost
    if (state.smokeClock >= every && state.burn > 0.6 && state.p.afterburner > 0.05) {
      state.smokeClock = 0
      const len = flameLength()
      const ax = axes(lead)
      const side = state.smokeHead & 1 ? 1 : -1
      const t = len * 0.78
      const a = (side * ENGINE_A + flameBend(lead.yawRate) * ((t * t) / Math.max(1, len)))
      const b = (PIV_K - NOZZLE_K - t)
      const hy = (ENGINE_Y - PIV_Y)
      const o = state.smokeHead * SMOKE_F
      state.smoke[o] = lead.x + a * ax.rx + b * ax.fx + hy * ax.ux
      state.smoke[o + 1] = lead.y + a * ax.ry + b * ax.fy + hy * ax.uy
      state.smoke[o + 2] = lead.z + a * ax.rz + b * ax.fz + hy * ax.uz
      state.smoke[o + 3] = state.time
      state.smoke[o + 4] = (1.3 + (hash8(state.smokeHead * 31 + 7) / 255) * 1.2)
      state.smoke[o + 5] = -lead.vx * 0.3 + (hash8(state.smokeHead * 17 + 3) - 128) * 0.05
      state.smoke[o + 6] = -lead.vy * 0.3 + (hash8(state.smokeHead * 13 + 5) - 128) * 0.05
      state.smoke[o + 7] = (0.46 + 0.36 * state.boost) * clamp(state.p.afterburner * 1.4, 0, 1)
      state.smoke[o + 8] = 0.75 + 0.5 * state.boost + (hash8(state.smokeHead * 5) / 255) * 0.3
      state.smokeHead = (state.smokeHead + 1) % SMOKE_N
    }

    stepCamera(lead, dt)
  }

  return { resetFlight, pointerMove, pointerLeave, press, release, setKeys, startRoll, fire, step }
}
