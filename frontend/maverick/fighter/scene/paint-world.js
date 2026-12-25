// The islands and clouds: a front-to-back march over the ground through the current camera,
// stacking each column's wall and top, with cloud layers, cloud and jet shadows, surf, sea
// sparkle and distance haze. Fills the frame and the depth buffer the later painters test.

import { JET_W, JET_L } from "../jet-model.js"
import {
  CLOUD_ALT, EPS, FOG_START, FOG_STEPS, N, NC, NCM, NCSHIFT, NM, NSHIFT, PIV_K, VIEW_DIST, ZTOP,
} from "./constants.js"
import { shadowMask } from "./jet-voxels.js"
import { clamp } from "./math.js"

const MAX_SHADOWS = 8 // one per room seat

export function createWorldPainter(state, { axes }) {
  const sjx = new Float64Array(MAX_SHADOWS)
  const sjy = new Float64Array(MAX_SHADOWS)
  const srx = new Float64Array(MAX_SHADOWS)
  const sry = new Float64Array(MAX_SHADOWS)
  const sfx = new Float64Array(MAX_SHADOWS)
  const sfy = new Float64Array(MAX_SHADOWS)
  const sic = new Float64Array(MAX_SHADOWS)
  const rowNow = new Int32Array(64) // screen row of every height at this depth step
  const rowPrev = new Int32Array(64) // … and at the step before

  // The islands and clouds, drawn from the nearest ground to the farthest. Every ground pixel
  // is a column of stacked layers: its top is drawn where the column ends and its wall where it
  // starts, and a pixel that is already taken stays taken (nearer things win).
  function drawWorld() {
    const _fb = state.fb
    const _zb = state.zbuf
    if (state.rowLo === 0 && state.rowHi === state.H && state.colLo === 0 && state.colHi === state.W) {
      _fb.fill(0)
      _zb.fill(1e9)
    } else {
      for (let y = state.rowLo; y < state.rowHi; y++) {
        _fb.fill(0, y * state.W + state.colLo, y * state.W + state.colHi)
        _zb.fill(1e9, y * state.W + state.colLo, y * state.W + state.colHi)
      }
    }
    state.colY.fill(state.rowHi)
    const c = state.vCos
    const s = state.vSin
    const q = state.vQ
    const S = state.vS
    const tn = state.vTan
    const Cx = state.vCx
    const Cy = state.vCy
    const A = state.cam.alt
    const bx = state.cam.x - Math.floor(state.cam.x / N) * N + N * 2
    const by = state.cam.y - Math.floor(state.cam.y / N) * N + N * 2
    const rankMax = Math.round(clamp(state.p.clouds, 0, 1) * 16)
    const cloudsOn = rankMax > 0 && !(state.mode !== "flight" && state.cam.alt < CLOUD_ALT)
    const cdx = (state.time * 7) % NC
    const cdy = (state.time * 3) % NC
    const csx = state.sunX * CLOUD_ALT - cdx + NC
    const csy = state.sunY * CLOUD_ALT - cdy + NC
    const tW1 = ((state.time * 6) | 0) & 1023
    const tW2 = ((state.time * 4) | 0) & 1023
    const tF = (state.time * 26) | 0
    const sx = state.sunX
    const sy = state.sunY
    const reach = JET_L * 0.75 + 3
    let nShadow = 0
    if (state.introT > 0.3) {
      for (let j = 0; j < state.jets.length && nShadow < MAX_SHADOWS; j++) {
        const jet = state.jets[j]
        if (jet.wrecking) continue
        const ax = axes(jet)
        sjx[nShadow] = bx + (jet.x - state.cam.x) + sx * jet.z
        sjy[nShadow] = by + (jet.y - state.cam.y) + sy * jet.z
        const cs = Math.cos(jet.yaw)
        const sn = Math.sin(jet.yaw)
        srx[nShadow] = cs
        sry[nShadow] = sn
        sfx[nShadow] = sn
        sfy[nShadow] = -cs
        sic[nShadow] = 1 / Math.max(0.3, Math.abs(ax.cr))
        nShadow++
      }
    }
    const _h = state.heightMap
    const _m = state.matMap
    const _cn = state.cloudN
    const _nz = state.nz
    const _cy = state.colY
    const hzR = state.hazeCol & 255
    const hzG = (state.hazeCol >> 8) & 255
    const hzB = (state.hazeCol >> 16) & 255
    const mixHaze = (col, keep, fog) =>
      ((255 << 24) |
        (((((col >> 16) & 255) * keep + hzB * fog) >> 8) << 16) |
        (((((col >> 8) & 255) * keep + hzG * fog) >> 8) << 8) |
        (((col & 255) * keep + hzR * fog) >> 8)) >>> 0

    // start where the tallest thing sits on the bottom row; stop when the sea leaves the top
    // of the frame, or at the view distance once there is a horizon
    // (a camera down among the hills and clouds starts right in front of itself instead)
    const below = state.rowHi - Cy
    const nearest = q > 0 ? -0.85 / q : -1e9
    const camHigh = q > 0 ? A + tn / q : 1e9
    const dn = S * tn + q * below
    let v = camHigh > ZTOP + 1 && dn > 1e-6 ? Math.max(nearest, (S * (A - ZTOP) - below) / dn - 2) : nearest
    // from higher up it sees further, and the haze starts further out
    const viewDist = VIEW_DIST + 3 * A
    const fogStart = FOG_START + 2 * A
    const above = Cy - state.rowLo + 2
    let vEnd = viewDist
    if (S * tn > q * above) vEnd = Math.min(viewDist, (S * A + above) / (S * tn - q * above))
    let den = 1 + q * v
    let m = S / den
    let R = Cy - m * (tn * v - A) + EPS
    for (let z = 0; z <= ZTOP; z++) rowNow[z] = Math.floor(R - m * z)
    const rowsK = S * (tn + q * A)
    for (let guard = 0; v < vEnd && guard < 4000; guard++) {
      // one step deeper: about one screen row of sea, never coarser than a few pixels across
      let dv = (den * den) / rowsK
      const cap = (2.5 * den) / S
      if (dv > cap) dv = cap
      if (dv < 0.5) dv = 0.5
      v += dv
      den = 1 + q * v
      m = S / den
      R = Cy - m * (tn * v - A) + EPS
      for (let z = 0; z <= ZTOP; z++) {
        rowPrev[z] = rowNow[z]
        rowNow[z] = Math.floor(R - m * z)
      }
      const inv = den / S
      const ax = c * inv
      const ay = -s * inv
      let wx = bx - Cx * ax - v * s
      let wy = by - Cx * ay - v * c
      // distance haze: colours step towards the horizon colour, a few shades at a time
      let fog = 0
      if (q > 0 && v > fogStart) {
        const f = (v - fogStart) / (viewDist - fogStart)
        fog = Math.min(256, ((Math.sqrt(f) * FOG_STEPS + 0.5) | 0) * (256 / FOG_STEPS)) | 0
      }
      const keep = 256 - fog
      const fine = inv < 1.8
      wx += ax * state.colLo
      wy += ay * state.colLo
      for (let px = state.colLo; px < state.colHi; px++, wx += ax, wy += ay) {
        // clouds: a stack of up to CK layers floating at CLOUD_ALT
        if (cloudsOn) {
          const cv = _cn[((((wy - cdy + NC) | 0) & NCM) << NCSHIFT) | (((wx - cdx + NC) | 0) & NCM)]
          if (cv !== 0 && cv >> 4 < rankMax) {
            const tk = cv & 15
            const zt = CLOUD_ALT + tk - 1
            let y0 = rowNow[zt]
            let y1 = rowPrev[zt]
            if (y0 < state.rowLo) y0 = state.rowLo
            if (y1 > state.rowHi) y1 = state.rowHi
            if (y0 < y1) {
              let col = state.cloudTop[tk - 1]
              if (fog > 0) col = mixHaze(col, keep, fog)
              for (let y = y0, o = y0 * state.W + px; y < y1; y++, o += state.W) {
                // the thinnest rim is a checker, so the cloud edge is soft
                if (_fb[o] !== 0 || (tk === 1 && ((px + y) & 1) === 0)) continue
                _fb[o] = col
                _zb[o] = v
              }
            }
            // its underside, when the camera is below the clouds
            let u0 = rowPrev[CLOUD_ALT]
            let u1 = rowNow[CLOUD_ALT]
            if (u0 < u1) {
              if (u0 < state.rowLo) u0 = state.rowLo
              if (u1 > state.rowHi) u1 = state.rowHi
              const col = fog > 0 ? mixHaze(state.cloudUnder, keep, fog) : state.cloudUnder
              for (let y = u0, o = u0 * state.W + px; y < u1; y++, o += state.W) {
                if (_fb[o] !== 0 || (tk === 1 && ((px + y) & 1) === 0)) continue
                _fb[o] = col
                _zb[o] = v
              }
            }
            for (let k = tk - 2; k >= 0; k--) {
              let ya = rowPrev[CLOUD_ALT + k + 1]
              let yb = rowPrev[CLOUD_ALT + k]
              if (ya < state.rowLo) ya = state.rowLo
              if (yb > state.rowHi) yb = state.rowHi
              if (ya >= yb) continue
              let col = state.cloudSide[k]
              if (fog > 0) col = mixHaze(col, keep, fog)
              for (let y = ya, o = ya * state.W + px; y < yb; y++, o += state.W) {
                if (_fb[o] === 0) { _fb[o] = col; _zb[o] = v }
              }
            }
          }
        }
        // terrain
        const gx = wx | 0
        const gy = wy | 0
        const idx = ((gy & NM) << NSHIFT) | (gx & NM)
        const h = _h[idx]
        let cY = _cy[px]
        const yT = rowNow[h]
        let yR = rowPrev[h]
        if (yT >= cY && yR >= cY) continue
        const mat = _m[idx]
        // shadows: clouds, then the jets
        let shade = 0
        if (cloudsOn) {
          const sv = _cn[((((gy + csy) | 0) & NCM) << NCSHIFT) | (((gx + csx) | 0) & NCM)]
          if ((sv & 15) > 1 && sv >> 4 < rankMax) shade = 1
        }
        if (shade === 0 && nShadow > 0) {
          for (let j = 0; j < nShadow; j++) {
            const dx = gx - sjx[j] + sx * h
            const dy = gy - sjy[j] + sy * h
            if (dx > -reach && dx < reach && dy > -reach && dy < reach) {
              const a = (dx * srx[j] + dy * sry[j]) * sic[j]
              const b = (dx * sfx[j] + dy * sfy[j])
              const i = Math.floor(a + JET_W / 2)
              const k = Math.floor(PIV_K - b + 0.5)
              if (i >= 0 && i < JET_W && k >= 0 && k < JET_L && shadowMask[k * JET_W + i] === 1) { shade = 1; break }
            }
          }
        }
        let top
        let side
        if (mat < 4) {
          top = shade ? state.topShade[mat] : state.topLit[mat]
          if (mat === 3) {
            // Break the surf into curling bands instead of unrelated white speckles.
            const grain = _nz[((gy & 255) << 8) | (gx & 255)]
            const bend = _nz[(((gy >> 3) & 255) << 8) | ((gx >> 3) & 255)]
            const crest = (gx * 9 + gy * 15 + (grain >> 2) + (bend >> 2) + tF) & 127
            if (crest < 39) top = shade ? state.topLit[3] : state.foamCol
            else if (crest < 58) top = shade ? state.topShade[2] : state.topLit[2]
          } else if (shade === 0 && fine) {
            const n1 = _nz[((gy & 255) << 8) | (((gx + tW1) >> 2) & 255)]
            if (n1 > 246) {
              const n2 = _nz[(((gy + 91) & 255) << 8) | (((gx + 1024 - tW2) >> 2) & 255)]
              if (n2 > 136) top = n1 === 255 ? state.sparkB : state.sparkA
            }
          }
          side = top
        } else {
          top = shade ? state.topShade[mat] : state.topLit[mat]
          side = shade ? state.sideShade[mat] : state.sideLit[mat]
        }
        if (fog > 0) {
          top = mixHaze(top, keep, fog)
          side = mixHaze(side, keep, fog)
        }
        // the wall of this column, where it starts …
        if (yR < cY) {
          if (yR < state.rowLo) yR = state.rowLo
          // Keep the lit windows in a band under the eaves.
          if (mat === 26) {
            const sill = yR + Math.max(1, Math.round(m * 3))
            let wall = shade ? state.sideShade[25] : state.sideLit[25]
            if (fog) wall = mixHaze(wall, keep, fog)
            for (let y = Math.max(yR, sill); y < cY; y++) {
              const o = y * state.W + px
              if (!_fb[o]) { _fb[o] = wall; _zb[o] = v }
            }
            cY = Math.min(cY, sill)
          }
          for (let y = yR, o = yR * state.W + px; y < cY; y++, o += state.W) {
            if (_fb[o] === 0) { _fb[o] = side; _zb[o] = v }
          }
          cY = yR
        }
        // … and its top, up to where it ends (unless the camera is below it)
        if (yT < cY) {
          const y0 = yT < state.rowLo ? state.rowLo : yT
          for (let y = y0, o = y0 * state.W + px; y < cY; y++, o += state.W) {
            if (_fb[o] === 0) { _fb[o] = top; _zb[o] = v }
          }
          cY = yT
        }
        _cy[px] = cY
      }
    }
  }

  return drawWorld
}
