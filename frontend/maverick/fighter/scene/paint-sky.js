// What the ground leaves empty once there is a horizon: the sky gradient, a low sun or moon,
// stars at night, and haze below the horizon line.

import { pack } from "./color.js"
import { BAYER, NSKY } from "./constants.js"
import { mulberry32 } from "./math.js"

export function createSkyPainter(state) {
  // whatever the ground left empty: sky above the horizon, haze below it
  // Fixed directions on the sky dome keep the same stars in sight through a turn.
  const starRandom = mulberry32(3191)
  const starField = Array.from({ length: 520 }, () => {
    const angle = starRandom() * Math.PI * 2
    const elevation = 0.045 + starRandom() * 1.05
    const light = (42 + starRandom() ** 3 * 92) * Math.min(1, elevation * 5)
    return { x: Math.sin(angle), y: Math.cos(angle), height: Math.tan(elevation),
      color: pack(35 + light, 46 + light, 69 + light) }
  })
  function drawSky() {
    if (state.vC === 0 && state.vK === 0) return
    const _fb = state.fb
    const q = state.vQ
    const horizon = q > 1e-7 ? state.vCy - (state.vS * state.vTan) / q : -1e9
    const hz = horizon > state.H ? state.H : Math.floor(horizon)
    const focal = q > 1e-7 ? state.vS / q : 1e9
    const tod = state.p.timeOfDay
    // sun or moon, low over the horizon, opposite the shadows
    if (hz > 0 && tod !== 'day') {
      const sl = Math.sqrt(state.sunX * state.sunX + state.sunY * state.sunY) || 1
      const dx = -state.sunX / sl
      const dy = -state.sunY / sl
      const du = dx * state.vCos - dy * state.vSin
      const dv = -(dx * state.vSin + dy * state.vCos)
      if (dv > 0.2) {
        const rad = tod === 'sunset' ? state.W * 0.05 : state.W * 0.022
        const cxs = state.vCx + (focal * du) / dv
        const cys = horizon - (focal * (tod === 'sunset' ? 0.12 : 0.3)) / dv
        const reach = rad * 1.9
        const xa = Math.max(0, Math.floor(cxs - reach))
        const xb = Math.min(state.W - 1, Math.ceil(cxs + reach))
        const ya = Math.max(0, Math.floor(cys - reach))
        const yb = Math.min(hz - 1, Math.ceil(cys + reach))
        for (let y = ya; y <= yb; y++) {
          for (let x = xa; x <= xb; x++) {
            const o = y * state.W + x
            if (_fb[o] !== 0) continue
            const d = Math.sqrt((x - cxs) * (x - cxs) + (y - cys) * (y - cys)) / rad
            if (d < 1) _fb[o] = state.sunCol
            else if (d < 1.9 && (1.9 - d) * 14 > BAYER[((y & 3) << 2) | (x & 3)]) _fb[o] = state.sunGlow
          }
        }
      }
    }
    const span = state.frameH * 0.75
    if (tod === 'night' && hz > state.rowLo) {
      for (const star of starField) {
        const depth = -(star.x * state.vSin + star.y * state.vCos)
        if (depth <= 0.1) continue
        const x = Math.round(state.vCx + focal * (star.x * state.vCos - star.y * state.vSin) / depth)
        const y = Math.round(horizon - focal * star.height / depth)
        if (x < state.colLo || x >= state.colHi || y < state.rowLo || y >= state.rowHi) continue
        const o = y * state.W + x
        if (!_fb[o]) _fb[o] = star.color
      }
    }
    for (let y = state.rowLo; y < state.rowHi; y++) {
      let o = y * state.W
      o += state.colLo
      if (y < hz) {
        const t = ((hz - y) / span) * (NSKY - 1)
        for (let x = state.colLo; x < state.colHi; x++, o++) {
          if (_fb[o] !== 0) continue
          let b = t | 0
          const edge = (t - b - 0.7) * 3.4
          if (edge > 0 && edge * 16 > BAYER[((y & 3) << 2) | (x & 3)]) b++
          if (b >= NSKY) b = NSKY - 1
          _fb[o] = state.skyPal[b]
        }
      } else {
        for (let x = state.colLo; x < state.colHi; x++, o++) if (_fb[o] === 0) _fb[o] = state.hazeCol
      }
    }
  }

  return drawSky
}
