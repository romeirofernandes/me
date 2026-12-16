// The small things drawn over the world: wingtip trails, exhaust smoke, gunfire streaks, and
// the pilot on foot with the contact shadow under their boots.

import { groundPilot } from "../ground-pilot.js"
import { pack } from "./color.js"
import { BAYER, SMOKE_F, SMOKE_N, TRAIL_N } from "./constants.js"

// gunfire: a hot core and an orange glow (rooms use them for tracers too)
export const shotGlow = pack(255, 160, 74)
export const shotCore = pack(255, 246, 184)

export function createEffectsPainter(state, { project, groundAt }) {
  function drawTrails() {
    if (!state.p.trails) return
    const LIFE = 2.6
    const _fb = state.fb
    const _zb = state.zbuf
    for (const j of state.jets) {
      if (j === state.jets[0] && state.jetFade < 0.5) continue
      const g = j.g
      for (let w = 0; w < 2; w++) {
        const tr = j.trail[w]
        let prevX = 0
        let prevY = 0
        let has = false
        for (let n = 0; n < j.trailLen; n++) {
          const o = ((j.trailHead - 1 - n + TRAIL_N * 2) % TRAIL_N) * 4
          const age = (state.time - tr[o + 3]) / (LIFE * (0.3 + 0.7 * g))
          if (age >= 1) break
          if (!project(tr[o], tr[o + 1], tr[o + 2])) { has = false; continue }
          const sxp = state.prX
          const syp = state.prY
          if (has) {
            // short line from the previous point, thicker when it is close to the camera
            const span = Math.max(Math.abs(sxp - prevX), Math.abs(syp - prevY))
            if (span < 600) {
              const steps = Math.max(1, Math.ceil(span))
              const alpha = age < 0.5 ? 1 : (1 - age) * 2
              const col = age < 0.25 ? state.trailPal[0] : age < 0.6 ? state.trailPal[1] : state.trailPal[2]
              const thick = state.prM > 2.4 ? 2 : 1
              for (let k = 0; k < steps; k++) {
                const x0 = Math.round(prevX + ((sxp - prevX) * k) / steps)
                const y0 = Math.round(prevY + ((syp - prevY) * k) / steps)
                for (let yy = y0; yy < y0 + thick; yy++) {
                  for (let xx = x0; xx < x0 + thick; xx++) {
                    if (xx < 0 || yy < 0 || xx >= state.W || yy >= state.H) continue
                    if (_zb[yy * state.W + xx] < state.prV - 1) continue // behind a hill or a cloud
                    if (alpha * 16 > BAYER[((yy & 3) << 2) | (xx & 3)]) _fb[yy * state.W + xx] = col
                  }
                }
              }
            }
          }
          prevX = sxp
          prevY = syp
          has = true
        }
      }
    }
  }

  // dark exhaust smoke: soft round puffs that swell, pale and thin out as they hang in the air
  function drawSmoke() {
    const _fb = state.fb
    const _zb = state.zbuf
    const night = state.p.timeOfDay === 'night' ? 0.55 : 1
    for (let i = 0; i < SMOKE_N; i++) {
      const o = i * SMOKE_F
      const life = state.smoke[o + 8]
      if (life <= 0) continue
      const age = state.time - state.smoke[o + 3]
      if (age < 0 || age >= life) continue
      const u = age / life
      // the exhaust shoves it backwards at first; then it just hangs and rises a little
      const push = (1 - Math.exp(-age * 5)) / 5
      if (!project(state.smoke[o] + state.smoke[o + 5] * push, state.smoke[o + 1] + state.smoke[o + 6] * push, state.smoke[o + 2] + age * 2.5)) continue
      const rad = Math.max(0.8, state.smoke[o + 4] * (1 + 2.4 * u) * state.prM)
      if (rad > 60) continue
      const alpha = state.smoke[o + 7] * (1 - u) * (1 - u) * (u < 0.08 ? u / 0.08 : 1) * night
      const shade = 26 + 70 * u
      const cr = shade
      const cg = shade + 1
      const cb = shade + 7
      const x0 = Math.max(0, Math.floor(state.prX - rad))
      const x1 = Math.min(state.W - 1, Math.ceil(state.prX + rad))
      const y0 = Math.max(0, Math.floor(state.prY - rad))
      const y1 = Math.min(state.H - 1, Math.ceil(state.prY + rad))
      const inv = 1 / (rad * rad)
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const d2 = ((x - state.prX) * (x - state.prX) + (y - state.prY) * (y - state.prY)) * inv
          if (d2 > 1) continue
          const at = y * state.W + x
          if (_zb[at] < state.prV - 1) continue
          const k = (alpha * (1 - d2 * 0.7) * 256) | 0
          const bg = _fb[at]
          const r = ((bg & 255) * (256 - k) + cr * k) >> 8
          const g = (((bg >> 8) & 255) * (256 - k) + cg * k) >> 8
          const b = (((bg >> 16) & 255) * (256 - k) + cb * k) >> 8
          _fb[at] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
        }
      }
    }
  }

  function drawShots() {
    for (const shot of state.volleys) {
      const travel = (state.time - shot.start) * 420
      const end = Math.min(travel + 18, shot.stop, 360)
      for (let d = travel; d <= end; d += 0.5) {
        if (!project(shot.x + d * shot.fx, shot.y + d * shot.fy, shot.z + d * shot.fz)) continue
        const x = Math.round(state.prX), y = Math.round(state.prY)
        if (x < state.colLo || x >= state.colHi || y < state.rowLo || y >= state.rowHi) continue
        const pixel = y * state.W + x
        if (state.prV <= state.zbuf[pixel] + 1) state.fb[pixel] = d < end - 8 ? shotGlow : shotCore
      }
      if (end !== shot.stop) continue
      const phase = (travel + 18 - end) / 84
      if (phase >= 1) continue
      const x = shot.x + end * shot.fx, y = shot.y + end * shot.fy
      const z = groundAt(x, y)
      for (let i = 0; i < 7; i++) {
        const r = (4 + i % 3) * phase
        if (!project(x + r * Math.cos(i * 2.4), y + r * Math.sin(i * 2.4), z + 1 + 15 * phase * (1 - phase))) continue
        const px = Math.round(state.prX), py = Math.round(state.prY)
        if (px < state.colLo || px >= state.colHi || py < state.rowLo || py >= state.rowHi) continue
        const pixel = py * state.W + px
        if (state.prV <= state.zbuf[pixel] + 1) state.fb[pixel] = z === 0 ? state.foamCol : phase < .4 ? shotCore : shotGlow
      }
    }
  }

  // A contact shadow anchors each boot to the same plane as the tyres.
  function contact(x, y, z, radius) {
    if (!project(x, y, z)) return
    const cx = Math.round(state.prX),
      cy = Math.round(state.prY),
      rx = Math.max(1, radius * state.prM),
      ry = rx * 0.45
    for (let dy = -Math.ceil(ry); dy <= ry; dy++)
      for (let dx = -Math.ceil(rx); dx <= rx; dx++) {
        const px = cx + dx,
          py = cy + dy
        if (
          px < 0 ||
          px >= state.W ||
          py < 0 ||
          py >= state.H ||
          (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1
        )
          continue
        const o = py * state.W + px
        if (!state.jetMask[o] && state.zbuf[o] >= state.prV - 2)
          state.fb[o] = 0xff000000 | (((state.fb[o] & 0xfefefe) >>> 1) + ((state.fb[o] & 0xfcfcfc) >>> 2))
      }
  }
  function drawWalker() {
    if (!state.walker) return
    contact(state.walker.x + 0.8, state.walker.y + 0.6, groundAt(state.walker.x, state.walker.y) + 0.3, 2.4)
    if (!project(state.walker.x, state.walker.y, groundAt(state.walker.x, state.walker.y) + state.walker.lift)) return
    state.pilotArt ??= groundPilot()
    state.pilotArt(
      state.walker,
      { x: state.prX, y: state.prY, depth: state.prV },
      state.prM,
      [state.jetPalDim, state.jetPal, state.jetPalLit],
      state.outlineCol,
      state.fb,
      state.zbuf,
      state.W,
      state.H,
    )
  }

  return { drawTrails, drawSmoke, drawShots, drawWalker }
}
