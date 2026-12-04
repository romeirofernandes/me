// On the ground: the landing approach and roll-out, parking, climbing out and walking round
// the jet (kept off its wings, water, trees and steep ground), boarding, take-off, and being
// set down at an airfield after a crash. stepGround() runs instead of the flight step.

import { landingPath, landingRange } from "../approach.js"
import { JET_W, JET_L } from "../jet-model.js"
import { NM, NSHIFT, PIV_K, PIV_Y } from "./constants.js"
import { shadowMask } from "./jet-voxels.js"
import { clamp, wrapAngle } from "./math.js"

export function createGround(state, { sound, updateView, groundAt, groundAhead, rollOf, jetSize, wrapped }) {
  function landAt(station) {
    const j = state.jets[0],
      dx = wrapped(station.x - j.x),
      dy = wrapped(station.y - j.y)
    if (state.mode !== 'flight' || Math.hypot(dx, dy) > landingRange || state.introT < 1.9) return false
    const path = landingPath(j, j.x + dx, j.y + dy)
    state.approach = {
      path,
      distance: 0,
      altitude: j.z,
      floor: groundAt(station.x, station.y) + PIV_Y,
      speed: Math.max(42, state.speedNow),
    }
    state.mode = 'landing'
    j.roll = wrapAngle(rollOf(j))
    j.stunt = -1
    state.introT = Math.max(state.introT, 3)
    state.camSpin = 0
    state.viewTarget = 1
    return true
  }
  function approachStep(j, dt) {
    const a = state.approach,
      p = a.path,
      d = a.distance
    const rolling = d >= p.touchdown
    const goal = d < p.entry ? 63 : 36
    a.speed = rolling
      ? 36 * Math.sqrt(Math.max(0, p.end - d) / (p.end - p.touchdown))
      : a.speed + (goal - a.speed) * (1 - Math.exp(-dt * 1.6))
    a.distance = Math.min(p.end, d + Math.max(0.65, a.speed) * dt)
    if (!rolling && a.distance >= p.touchdown) sound("landing")
    const next = p.at(a.distance)
    const rate = wrapAngle(next.yaw - j.yaw) / Math.max(0.001, dt)
    j.vx = (next.x - j.x) / Math.max(0.001, dt)
    j.vy = (next.y - j.y) / Math.max(0.001, dt)
    j.x = next.x
    j.y = next.y
    j.yaw = next.yaw
    const glide = Math.max(0, 1 - a.distance / p.touchdown)
    const clearance = groundAhead(j, a.speed) + PIV_Y + Math.min(10, glide * 40)
    const z = Math.max(clearance, a.floor + (a.altitude - a.floor) * glide)
    const sink = 1 - Math.exp(-dt * 5)
    j.z = Math.max(groundAt(j.x, j.y) + PIV_Y, j.z + ((rolling ? a.floor : z) - j.z) * sink)
    j.roll += (clamp(rate * 0.5, -0.52, 0.52) - j.roll) * (1 - Math.exp(-dt * 3))
    const flare = 1 - clamp(Math.abs(p.touchdown - a.distance) / 32, 0, 1)
    j.pitch += ((rolling ? 0 : -0.07) + flare * 0.13 - j.pitch) * (1 - Math.exp(-dt * 4))
    state.speedNow = a.speed
    if (a.distance >= p.end) {
      state.mode = 'parked'
      j.vx = j.vy = j.roll = j.pitch = j.yawRate = state.speedNow = 0
      j.trailLen = 0
      state.viewTarget = 0
    }
  }
  function stepGround(dt) {
    const j = state.jets[0],
      ease = 1 - Math.exp(-dt * 3.5)
    if (state.mode === 'landing') approachStep(j, dt)
    if (state.mode === 'departing') {
      state.departure += dt
      const t = Math.min(1, state.departure / 3)
      state.speedNow = state.p.speed * t
      j.x += Math.sin(j.yaw) * state.speedNow * dt
      j.y -= Math.cos(j.yaw) * state.speedNow * dt
      j.pitch = 0.19 * clamp((t - 0.45) / 0.55, 0, 1)
      j.z = Math.max(groundAt(j.x, j.y) + PIV_Y, j.z + state.speedNow * Math.sin(j.pitch) * dt)
      if (t === 1) {
        state.mode = 'flight'
        state.floorS = 0
        state.altGoal = state.p.altitude
        state.keyMode = true
        state.climbV = state.climbTilt = 0
        j.vx = Math.sin(j.yaw) * state.speedNow
        j.vy = -Math.cos(j.yaw) * state.speedNow
      }
    }
    if (state.mode === 'exiting' || state.mode === 'boarding') {
      state.exitTime = clamp(state.exitTime + ((state.mode === 'exiting' ? 1 : -1) * dt) / 1.15, 0, 1)
      const t = state.exitTime * state.exitTime * (3 - 2 * state.exitTime)
      const hatchX = j.x + (state.walker.boardX < j.x ? -3 : 3)
      const hatchY = j.y - 11 * Math.cos(j.yaw)
      state.walker.x = hatchX + t * ((state.walker.boardX ?? j.x + 17) - hatchX)
      state.walker.y = hatchY + t * ((state.walker.boardY ?? hatchY) - hatchY)
      state.walker.lift = (1 - t) * (PIV_Y + 4) + Math.sin(Math.PI * t) * 2
      if (state.exitTime === 1) state.mode = 'walking'
      if (state.exitTime === 0) {
        state.walker = null
        state.mode = 'parked'
      }
    } else if (state.mode === 'walking') walk(j, dt)
    const subject = state.walker || j
    const zoom = state.walker ? Math.min(1.95, state.W / 88) : state.mode === 'parked' ? 1.35 : 1
    state.groundZoom += (zoom - state.groundZoom) * ease
    state.follow.x += (subject.x - state.follow.x) * ease
    state.follow.y += (subject.y - state.follow.y) * ease
    state.follow.alt += ((state.walker ? groundAt(state.walker.x, state.walker.y) + 7 : j.z) - state.follow.alt) * ease
    state.cam.yaw += wrapAngle(-state.cam.yaw) * (1 - Math.exp(-dt * 1.7))
    state.chaseYaw += wrapAngle(-j.yaw - state.chaseYaw) * ease
    state.yawDiff = wrapAngle(state.chaseYaw - state.cam.yaw)
    const blend = 1 - Math.exp(-dt * 2.8)
    state.vC += ((state.viewTarget === 1 ? 1 : 0) - state.vC) * blend
    state.vK += ((state.viewTarget === 2 ? 1 : 0) - state.vK) * blend
    if (state.vC < 0.001) state.vC = 0
    if (state.vK < 0.001) state.vK = 0
    state.wChase.fill(state.vC)
    state.wCock.fill(state.vK)
    state.burn += ((state.mode === 'departing' ? 1 : 0) - state.burn) * ease
    state.boost = 0
    state.camFix *= 1 - ease
    state.camFloor = state.vQ > 0.001 && state.vC > 0.4 ? groundAt(state.cam.x + state.vSin / state.vQ, state.cam.y + state.vCos / state.vQ) + 5 : 0
    state.climbTilt *= 1 - ease
    updateView()
  }
  function takeOff() {
    if (state.mode !== 'parked') return
    state.departure = 0
    state.mode = 'departing'
    sound("takeoff")
    state.viewTarget = 1
    state.walker = null
  }
  function groundAction() {
    const j = state.jets[0]
    if (state.mode === 'parked') {
      state.mode = 'exiting'
      state.exitTime = 0
      state.walker = { x: j.x, y: j.y, lift: 0, yaw: Math.PI * 0.75, vx: 0, vy: 0, phase: 0, stride: 0 }
    } else if (state.mode === 'walking' && nearJet()) {
      // Retrace the climb from this foot position to the canopy.
      state.mode = 'boarding'
      state.exitTime = 1
      state.walker.boardX = state.walker.x
      state.walker.boardY = state.walker.y
    }
  }
  function nearJet() {
    const j = state.jets[0]
    // Both sides of the forward fuselage are reachable around the solid wings.
    return state.walker && Math.hypot(state.walker.x - j.x, state.walker.y - j.y + 9 * Math.cos(j.yaw)) <= 28
  }
  function canStand(j, x, y) {
    const current = groundAt(state.walker.x, state.walker.y),
      cs = Math.cos(j.yaw),
      sn = Math.sin(j.yaw),
      sc = jetSize()
    for (const [ax, ay] of [
      [0, 0],
      [-1.3, 0],
      [1.3, 0],
      [0, -1.3],
      [0, 1.3],
    ]) {
      const dx = x + ax - j.x,
        dy = y + ay - j.y
      const col = Math.floor((dx * cs + dy * sn) / sc + JET_W / 2)
      const row = Math.round(PIV_K - (dx * sn - dy * cs) / sc)
      if (col >= 0 && col < JET_W && row >= 0 && row < JET_L && shadowMask[row * JET_W + col])
        return false
      const o = (((y + ay) & NM) << NSHIFT) | ((x + ax) & NM),
        m = state.matMap[o]
      if (m < 4 || (m >= 9 && m <= 11) || Math.abs(state.heightMap[o] - current) > 1.8) return false
    }
    return true
  }
  function walk(j, dt) {
    const n = Math.max(1, Math.hypot(state.keyTurn, state.keyClimb)),
      ease = 1 - Math.exp(-dt * 14)
    state.walker.vx += ((state.keyTurn / n) * 23 - state.walker.vx) * ease
    state.walker.vy += ((-state.keyClimb / n) * 23 - state.walker.vy) * ease
    const x = state.walker.x,
      y = state.walker.y
    if (canStand(j, x + state.walker.vx * dt, y)) state.walker.x += state.walker.vx * dt
    else state.walker.vx = 0
    if (canStand(j, state.walker.x, y + state.walker.vy * dt)) state.walker.y += state.walker.vy * dt
    else state.walker.vy = 0
    const dist = Math.hypot(state.walker.x - x, state.walker.y - y)
    state.walker.stride = clamp(dist / (23 * Math.max(dt, 0.001)), 0, 1)
    state.walker.phase += dist * 0.75
    if (dist > 0.012)
      state.walker.yaw += wrapAngle(Math.atan2(state.walker.x - x, y - state.walker.y) - state.walker.yaw) * ease
  }
  function recoverAt(station) {
    if (state.mode !== 'crashed') return
    const j = state.jets[0]
    state.follow.x = j.x = station.x
    state.follow.y = j.y = station.y
    state.follow.alt = j.z = groundAt(j.x, j.y) + PIV_Y
    j.yaw = j.roll = j.pitch = j.yawRate = state.cam.yaw = 0
    j.trailLen = 0
    state.walker = null
    state.introT=3
    state.mode = 'parked'
    state.viewTarget = state.vC = state.vK = 0
    state.wChase.fill(0)
    state.wCock.fill(0)
  }

  return { landAt, stepGround, takeOff, groundAction, nearJet, recoverAt }
}
