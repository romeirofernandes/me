// A room's frame: every pilot's jet placed from the server's snapshot (wrapped round the
// local jet), rolls and wrecks, shot tracers with their hit bursts, rescue effects, and where
// a pilot sits on screen for the room HUD.

import { drawRescue } from "../../room/effects.js"
import { groundPilot } from "../ground-pilot.js"
import { makeJet } from "./jet-motion.js"
import { clamp, wrapAngle } from "./math.js"
import { shotCore, shotGlow } from "./paint-effects.js"

export function createArena(state, { sound, stepCamera, project, axes, wrapped }) {
  function arenaFrame(frame, dt) {
    state.time += dt
    // A hidden tab can miss several seconds while the room keeps moving.
    // Re-anchor before drawing, so the jet cannot fly out of its own camera.
    const resumed = frame.at - state.roomClock > 250
    if (resumed) state.tracers.length = 0
    state.roomClock = frame.at
    const roster = [frame.self, ...frame.others]
    const lead = state.jets[0]
    const fresh = lead.life !== frame.self.life
    if (frame.self.downAt && !lead.wrecking) {
      state.previousView = state.viewTarget
      state.viewTarget = 1
    }
    if (fresh && lead.wrecking) state.viewTarget = state.previousView
    const lx = fresh ? frame.self.x : lead.x + wrapped(frame.self.x - lead.x)
    const ly = fresh ? frame.self.y : lead.y + wrapped(frame.self.y - lead.y)
    state.jets = roster.map((p, i) => {
      const j = i ? state.traffic.get(p.id) || makeJet(0, 0, 0, 0) : lead
      if (i) state.traffic.set(p.id, j)
      if (j.life !== p.life && j.life !== undefined) j.assembled = frame.at
      j.life = p.life
      j.id = p.id
      j.livery = p.color
      j.x = lx + wrapped(p.x - frame.self.x)
      j.y = ly + wrapped(p.y - frame.self.y)
      j.z = p.z
      j.yaw += wrapAngle(p.yaw - j.yaw)
      j.pitch = p.pitch
      j.roll = p.roll
      j.yawRate = p.rate
      j.vx = p.downAt ? 0 : Math.sin(j.yaw) * p.speed
      j.vy = p.downAt ? 0 : -Math.cos(j.yaw) * p.speed
      j.wrecking = !!p.downAt
      j.wreck = p.downAt ? Math.max(0, (frame.at - p.downAt) / 1000) : 0
      if (i === 0 && p.rolledAt && p.rolledAt !== j.rolledAt && frame.at - p.rolledAt < 900) {
        state.camSpin = state.vK > .5 ? 1 : 0
        sound("roll")
      }
      j.rolledAt = p.rolledAt
      const rollTime = (frame.at - p.rolledAt) / 900
      j.stunt = p.rolledAt && rollTime >= 0 && rollTime < 1 ? rollTime : -1
      j.stuntDir = 1
      return j
    })
    for (const id of state.traffic.keys()) if (!frame.others.some((p) => p.id === id)) state.traffic.delete(id)
    if (fresh || resumed) {
      state.follow.x = lx
      state.follow.y = ly
      state.follow.alt = lead.z
      state.chaseYaw = -lead.yaw
      state.cam.yaw = -lead.yaw * state.p.cameraFollow
      state.yawDiff = state.chaseYaw - state.cam.yaw
    }
    state.speedNow = frame.self.speed
    state.boost = clamp((state.speedNow - 92) / 74, 0, 1)
    state.climbTilt = lead.pitch
    state.burn = 1
    stepCamera(lead, dt)
    while (state.tracers.length && state.time - state.tracers[0].start > 0.48) state.tracers.shift()
  }
  function trace(from, to) {
    const source = state.jets.find((j) => j.id === from)
    if (!source || source.wrecking) return
    const target = state.jets.find((j) => j.id === to)
    sound("fire", source === state.jets[0] ? 1 : target === state.jets[0] ? 0.52 : 0.2)
    const dir = axes(source)
    const x = source.x + dir.fx * 18,
      y = source.y + dir.fy * 18,
      z = source.z + dir.fz * 18
    state.tracers.push({
      x,
      y,
      z,
      dx: target ? target.x - x : dir.fx * 250,
      dy: target ? target.y - y : dir.fy * 250,
      dz: target ? target.z - z : dir.fz * 250,
      start: state.time,
      target: target?.id,
      life: target?.life,
    })
  }
  function projected(x, y, z) {
    return project(x, y, z) ? { x: state.prX, y: state.prY, scale: state.prM, depth: state.prV } : null
  }
  function screenPoint(id) {
    const j = state.jets.find((j) => j.id === id)
    if (!j || !project(j.x, j.y, j.z)) return null
    const dx = state.prX - state.W / 2,
      dy = state.prY - state.pivotY,
      c = Math.cos(state.vRoll),
      s = Math.sin(state.vRoll)
    return { x: (state.W / 2 + c * dx + s * dy) / state.W, y: (state.pivotY - s * dx + c * dy) / state.H }
  }
  function arenaPixel(x, y, depth, color) {
    if (x < state.colLo || x >= state.colHi || y < state.rowLo || y >= state.rowHi) return
    const idx = y * state.W + x
    if (depth <= state.zbuf[idx] + 1) state.fb[idx] = color
  }
  function drawArenaEffects() {
    for (const t of state.tracers) {
      const age = state.time - t.start
      if (age >= 0.12 && t.target) {
        const j = state.jets.find((jet) => jet.id === t.target && jet.life === t.life)
        if (j && project(j.x, j.y, j.z)) {
          const cx = state.prX, cy = state.prY, depth = state.prV - 18
          const phase = Math.min(1, (age - 0.12) / 0.36)
          const radius = clamp(state.prM * 20, 5, 17) * (0.25 + Math.sqrt(phase))
          for (let spoke = 0; spoke < 7; spoke++) {
            const a = spoke * 2.4 + t.start
            for (let r = radius * (0.3 + phase * 0.7); r <= radius; r += 0.7)
              arenaPixel(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), depth, phase < 0.35 ? shotCore : shotGlow)
          }
        }
      }
      if (age > 0.16) continue
      const head = Math.min(1, age / 0.12)
      for (let i = 0; i <= 28; i++) {
        const u = Math.max(0, head - i * 0.004)
        if (project(t.x + t.dx * u, t.y + t.dy * u, t.z + t.dz * u))
          arenaPixel(Math.round(state.prX), Math.round(state.prY), state.prV, i < 8 ? shotCore : shotGlow)
      }
    }
    for (const j of state.jets)
      if (j.wrecking)
        drawRescue(j, projected, arenaPixel, (pilot, p) => {
          state.pilotArt ??= groundPilot()
          state.pilotArt(
            { yaw: pilot.yaw, phase: 0, stride: 0 },
            p,
            p.scale * 0.72,
            [state.jetPalDim, state.jetPal, state.jetPalLit],
            state.outlineCol,
            state.fb,
            state.zbuf,
            state.W,
            state.H,
          )
        })
  }

  return { arenaFrame, trace, screenPoint, drawArenaEffects }
}
