// Solo flight: the player's input (pointer, keys, a controller), the jet's turn, climb, bank,
// boost, rolls and guns, wingmen in formation, the wingtip trails and exhaust smoke left
// behind, and the hand-off to the ground and camera modules each step.

import { makeJet } from "./jet-motion.js"
import {
  ENGINE_A, ENGINE_Y, HOLD, NOZZLE_K, PIV_K, PIV_Y, SMOKE_F, SMOKE_N, TRAIL_N, ZTOP,
  WINGTIP_A, WINGTIP_K, WINGTIP_Y,
} from "./constants.js"
import { clamp, hash8, wrapAngle } from "./math.js"

export function createFlight(state, {
  sound, buildWorld, cockpitArt, stepGround, stepCamera, project,
  axes, jetSize, formX, formY, groundAt, groundAhead, flameLength, flameBend,
}) {
  function resetFlight() {
    const yaw = 0.9
    state.jets = [makeJet(state.spawnX, state.spawnY, state.p.altitude, yaw)]
    state.cam.x = state.follow.x = state.spawnX
    state.cam.y = state.follow.y = state.spawnY
    state.cam.yaw = -yaw * state.p.cameraFollow
    state.cam.alt = state.follow.alt = state.p.altitude
    state.camFix = 0
    state.camFloor = 0
    state.floorS = 0
    state.chaseYaw = -yaw
    state.yawDiff = wrapAngle(state.chaseYaw - state.cam.yaw)
    state.introT = state.p.intro ? 0 : 99
    state.burn = state.p.intro ? 0 : 1
    state.autoStunt = 7
    state.altGoal = state.p.altitude
    state.climbV = 0
    state.climbTilt = 0
    state.boost = 0
  }
  function syncWingmen() {
    const want = 1 + clamp(Math.round(state.p.wingmen), 0, 2)
    const lead = state.jets[0]
    while (state.jets.length < want) {
      const side = state.jets.length === 1 ? -1 : 1
      const j = makeJet(
        lead.x + Math.cos(lead.yaw) * side * formX() - Math.sin(lead.yaw) * formY(),
        lead.y + Math.sin(lead.yaw) * side * formX() + Math.cos(lead.yaw) * formY(),
        lead.z, lead.yaw,
      )
      state.jets.push(j)
    }
    if (state.jets.length > want) state.jets.length = want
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
  /**
   * Arrow keys / WASD or a game controller's stick: turn −1..1, climb −1..1, whether the boost
   * key is down, and how far a controller's trigger is squeezed (0..1: it opens the thrusters
   * part of the way).
   */
  function setKeys(turn, climb, boostHeld, thrust = 0) {
    state.keyTurn = clamp(turn, -1, 1)
    state.keyClimb = clamp(climb, -1, 1)
    state.boostKey = boostHeld
    state.padThrust = clamp(thrust, 0, 1)
    if (state.keyTurn !== 0 || state.keyClimb !== 0) state.keyMode = true
  }
  function startRoll() {
    const lead = state.jets[0]
    if (lead.stunt >= 0) return
    sound("roll")
    const dir = lead.yawRate >= 0 ? 1 : -1
    state.camSpin = state.vK > 0.5 ? 1 : 0
    state.jets.forEach((j, i) => {
      j.stunt = 0
      j.stuntDir = dir
      j.stuntDelay = i * 0.16
    })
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
    const scale = jetSize()
    for (const side of [-1, 1]) {
      const x = jet.x + (side * 8 * rx + 14 * fx) * scale
      const y = jet.y + (side * 8 * ry + 14 * fy) * scale
      const z = jet.z + (side * 8 * rz + 14 * fz) * scale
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
    if (state.worldDirty > 0) {
      state.worldDirty -= dt
      if (state.worldDirty <= 0) {
        buildWorld()
        if (state.reseat) {
          const dx = state.spawnX - state.jets[0].x
          const dy = state.spawnY - state.jets[0].y
          for (const j of state.jets) { j.x += dx; j.y += dy; j.trailLen = 0; j.lastTrailX = j.x; j.lastTrailY = j.y }
          state.follow.x += dx
          state.follow.y += dy
          state.reseat = false
        }
      }
    }
    if (!state.cockpit && state.W > 0) {
      state.cockpitDue -= dt
      if (state.cockpitDue <= 0) cockpitArt()
    }
    state.groundZoom+=(1-state.groundZoom)*(1-Math.exp(-dt*3))
    const introDone = state.introT > 1.9
    state.burn += ((introDone ? 1 : 0) - state.burn) * (1 - Math.exp(-dt * 5))

    // holding down opens the thrusters: longer flames, more speed
    const pushing = introDone && ((state.holding && state.holdT >= HOLD) || state.boostKey)
    const boostGoal = pushing ? 1 : introDone ? state.padThrust : 0
    state.boost += (boostGoal - state.boost) * (1 - Math.exp(-dt * (boostGoal > state.boost ? 5 : 2.4)))
    if (state.boost < 0.0005 && boostGoal === 0) state.boost = 0
    const speed = state.p.speed * (1 + (clamp(state.p.boost, 1, 4) - 1) * state.boost)
    state.speedNow = speed
    state.spreadNow += (state.p.spread - state.spreadNow) * (1 - Math.exp(-dt * 11))

    const lead = state.jets[0]
    const maxRate = Math.max(0.1, state.p.agility)
    // how low and how high it may fly: it skims whatever ground lies ahead, with a little
    // room to spare, so it can get close but never hit anything; the ceiling is a setting
    const clearance = clamp(state.p.clearance, 2, 60)
    const floorNow = groundAhead(lead, speed) + clearance
    if (state.floorS === 0) state.floorS = floorNow
    state.floorS += (floorNow - state.floorS) * (1 - Math.exp(-dt * (floorNow > state.floorS ? 9 : 3)))
    const diving = state.keyMode && state.keyClimb * (state.p.invertY ? -1 : 1) < -0.5
    const altLo = diving ? -10 : state.floorS
    const altHi = Math.max(altLo, state.p.altitude, clamp(state.p.ceiling, 20, 900))
    const climbMax = speed * 0.55
    const chase = state.vC + state.vK > 0.5 // flying from behind or from the seat

    // where to turn and, from behind, how high to fly
    let want = 0
    let flown = false // true while the player is choosing the height
    const stick = state.p.invertY ? -1 : 1 // like a flight stick, down climbs and up dives
    const steering = state.p.followPointer && state.pointerOn && state.pointerIdle < 5
    if (!introDone) {
      want = 0
    } else if (state.keyMode) {
      want = state.keyTurn * maxRate
      state.altGoal += state.keyClimb * stick * climbMax * dt
      flown = true
    } else if (steering && (chase || project(lead.x, lead.y, lead.z))) {
      const vx = state.pointerX - state.prX
      const vy = state.pointerY - state.prY
      if (chase) {
        // from behind: point left or right of the jet to turn, above or below it to climb or dive
        const t = clamp((state.pointerX - state.vCx) / (state.W * 0.26), -1, 1)
        if (Math.abs(t) > 0.06) want = t * maxRate
        const raw = state.pointerY < state.vSteerY ? (state.vSteerY - state.pointerY) / Math.max(1, state.vSteerY) : -(state.pointerY - state.vSteerY) / Math.max(1, state.H - state.vSteerY)
        const up = stick * Math.sign(raw) * Math.max(0, Math.abs(raw) - 0.08) / 0.92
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
      if (state.p.stunts) {
        state.autoStunt -= dt
        if (state.autoStunt <= 0) { startRoll(); state.autoStunt = 9 + (hash8((state.time * 10) | 0) / 255) * 7 }
      }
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

    // wingmen hold formation
    for (let i = 1; i < state.jets.length; i++) {
      const j = state.jets[i]
      const side = i === 1 ? -1 : 1
      const tx = lead.x + Math.cos(lead.yaw) * side * formX() - Math.sin(lead.yaw) * formY()
      const ty = lead.y + Math.sin(lead.yaw) * side * formX() + Math.cos(lead.yaw) * formY()
      const k = 1 - Math.exp(-dt * 3.2)
      const ox = j.x
      const oy = j.y
      j.x += lead.vx * dt + (tx - (j.x + lead.vx * dt)) * k
      j.y += lead.vy * dt + (ty - (j.y + lead.vy * dt)) * k
      j.vx = (j.x - ox) / Math.max(dt, 1e-4)
      j.vy = (j.y - oy) / Math.max(dt, 1e-4)
      j.yaw += wrapAngle(lead.yaw - j.yaw) * (1 - Math.exp(-dt * 4))
      j.roll += (lead.roll - j.roll) * (1 - Math.exp(-dt * 3.2))
      j.pitch = lead.pitch
      j.z += (lead.z + Math.sin(state.time * 1.1 + i * 2) * 1.2 - j.z) * (1 - Math.exp(-dt * 3))
      j.z = Math.max(j.z, groundAt(j.x, j.y) + clearance * 0.7)
    }

    for (const j of state.jets) {
      const gNow = clamp(Math.abs(lead.yawRate) / maxRate + (j.stunt >= 0 ? 0.7 : 0) + state.boost * 0.9 + Math.abs(state.climbTilt), 0, 1)
      j.g += (gNow - j.g) * (1 - Math.exp(-dt * 2.5))
      if (j.stunt >= 0) {
        if (j.stuntDelay > 0) j.stuntDelay -= dt
        else {
          j.stunt += dt / 0.85
          if (j.stunt >= 1) j.stunt = -1
        }
      }
      // wingtip trails
      const ddx = j.x - j.lastTrailX
      const ddy = j.y - j.lastTrailY
      if (ddx * ddx + ddy * ddy > 6.25) {
        j.lastTrailX = j.x
        j.lastTrailY = j.y
        const ax = axes(j)
        for (let w = 0; w < 2; w++) {
          const sc = jetSize()
          const a = (w === 0 ? -WINGTIP_A : WINGTIP_A) * sc
          const b = (PIV_K - WINGTIP_K) * sc
          const hy = (WINGTIP_Y - PIV_Y) * sc
          const o = j.trailHead * 4
          j.trail[w][o] = j.x + a * ax.rx + b * ax.fx + hy * ax.ux
          j.trail[w][o + 1] = j.y + a * ax.ry + b * ax.fy + hy * ax.uy
          j.trail[w][o + 2] = j.z + a * ax.rz + b * ax.fz + hy * ax.uz
          j.trail[w][o + 3] = state.time
        }
        j.trailHead = (j.trailHead + 1) % TRAIL_N
        if (j.trailLen < TRAIL_N) j.trailLen++
      }
    }

    // a little dark smoke off the end of each flame, left hanging in the air behind the jet
    state.smokeClock += dt
    const every = 0.034 - 0.012 * state.boost
    if (state.smokeClock >= every && state.burn > 0.6 && state.p.afterburner > 0.05 && state.spreadNow < 2) {
      state.smokeClock = 0
      const len = flameLength()
      const sc = jetSize()
      for (let i = 0; i < state.jets.length; i++) {
        const j = state.jets[i]
        const ax = axes(j)
        const side = (state.smokeHead + i) & 1 ? 1 : -1
        const t = len * 0.78
        const a = (side * ENGINE_A + flameBend() * ((t * t) / Math.max(1, len))) * sc
        const b = (PIV_K - NOZZLE_K - t) * sc
        const hy = (ENGINE_Y - PIV_Y) * sc
        const o = state.smokeHead * SMOKE_F
        state.smoke[o] = j.x + a * ax.rx + b * ax.fx + hy * ax.ux
        state.smoke[o + 1] = j.y + a * ax.ry + b * ax.fy + hy * ax.uy
        state.smoke[o + 2] = j.z + a * ax.rz + b * ax.fz + hy * ax.uz
        state.smoke[o + 3] = state.time
        state.smoke[o + 4] = (1.3 + (hash8(state.smokeHead * 31 + 7) / 255) * 1.2) * sc
        state.smoke[o + 5] = -lead.vx * 0.3 + (hash8(state.smokeHead * 17 + 3) - 128) * 0.05
        state.smoke[o + 6] = -lead.vy * 0.3 + (hash8(state.smokeHead * 13 + 5) - 128) * 0.05
        state.smoke[o + 7] = (0.46 + 0.36 * state.boost) * clamp(state.p.afterburner * 1.4, 0, 1)
        state.smoke[o + 8] = 0.75 + 0.5 * state.boost + (hash8(state.smokeHead * 5) / 255) * 0.3
        state.smokeHead = (state.smokeHead + 1) % SMOKE_N
      }
    }

    stepCamera(lead, dt)
  }

  return { resetFlight, syncWingmen, pointerMove, pointerLeave, press, release, setKeys, startRoll, fire, step }
}
