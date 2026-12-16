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
  // Sparse banks of high clouds on the same dome as the stars. Build their
  // stepped silhouettes once and project only the visible strips.
  const banks = Array.from({ length: 32 }, () => {
    const a = starRandom() * Math.PI * 2
    const strips = []
    for (let i = 0; i < 11; i++) {
      const x = starRandom() - .5
      const width = .07 + starRandom() * .26
      const height = (.1 + width) * (.54 - Math.abs(x)) * (.45 + starRandom() * .55)
      for (let level = 0; level < 5; level++) {
        const fraction = level / 5
        strips.push({x: x + fraction * .024, width: width * Math.sqrt(1 - fraction), height: height * (fraction + .2)})
      }
    }
    return {x:Math.sin(a), y:Math.cos(a), elevation:.035 + starRandom() * .31, width:.08 + starRandom() * .19, strips}
  })
  const wisps = {
    day: [pack(213,235,249), pack(243,250,255)],
    sunset: [pack(224,125,134), pack(255,212,154)],
    night: [pack(38,56,103), pack(49,69,119)],
  }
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
    if (hz > state.rowLo) {
      const [base, rim] = wisps[tod] || wisps.day
      for (const bank of banks) {
        const depth = -(bank.x * state.vSin + bank.y * state.vCos)
        if (depth < .38) continue
        const x = state.vCx + focal * (bank.x * state.vCos - bank.y * state.vSin) / depth
        const y = Math.floor(horizon - focal * bank.elevation / depth)
        const scale = bank.width * focal / depth
        if (x + scale < state.colLo || x - scale >= state.colHi || y < state.rowLo || y - scale > state.rowHi) continue
        for (const strip of bank.strips) {
          const left = Math.max(state.colLo, Math.round(x + scale * (strip.x - strip.width / 2)))
          const right = Math.min(state.colHi, Math.round(x + scale * (strip.x + strip.width / 2)))
          const top = Math.max(state.rowLo, y - Math.round(strip.height * scale))
          if (top >= y || left >= right) continue
          for (let row = Math.min(y, state.rowHi - 1); row >= top; row--) {
            for (let col = left; col < right; col++) {
              const o = row * state.W + col
              if (!_fb[o] || _fb[o] === rim) _fb[o] = row === top ? rim : base
            }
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
