// A jet as a stack of voxel slices, turned and scaled through the camera: lit and shaded by
// the sun, falling into place during the intro, breaking apart when wrecked, fading as the
// camera moves into the cockpit, with stacked afterburner flames and a dark outline.

import { JET_H, JET_L } from "../jet-model.js"
import { ENGINE_A, ENGINE_R, ENGINE_Y, NOZZLE_K, PIV_K, PIV_Y } from "./constants.js"
import { firstSlice, sliceA, sliceB, sliceC } from "./jet-voxels.js"
import { pack } from "./color.js"
import { clamp } from "./math.js"

const port = pack(255, 60, 50)
const starboard = pack(48, 255, 174)
const strobe = pack(245, 252, 255)

export function createJetPainter(state, { axes, jetSize, flameLength, flameBend }) {
  const offX = new Float32Array(64)
  const offY = new Float32Array(64)
  const sliceOrder = new Int32Array(JET_H)
  const sliceKey = new Float64Array(JET_H)

  function drawJet(j, index) {
    if (j.wrecking && j.wreck > 1.1) return
    const c = state.vCos
    const s = state.vSin
    const q = state.vQ
    const S = state.vS
    const tn = state.vTan
    const ax = axes(j)
    const sc = jetSize()
    // the jet's own axes in view space, per voxel: across the screen (U), into it (V), up (W)
    const rU = (ax.rx * c - ax.ry * s) * sc
    const rV = -(ax.rx * s + ax.ry * c) * sc
    const rW = ax.rz * sc
    const fU = (ax.fx * c - ax.fy * s) * sc
    const fV = -(ax.fx * s + ax.fy * c) * sc
    const fW = ax.fz * sc
    const uU = (ax.ux * c - ax.uy * s) * sc
    const uV = -(ax.ux * s + ax.uy * c) * sc
    const uW = ax.uz * sc
    const dx = j.x - state.cam.x
    const dy = j.y - state.cam.y
    const cU = dx * c - dy * s
    const cV = -(dx * s + dy * c)
    const cW = j.z - state.cam.alt
    // going into the cockpit, the camera moves into the leader, which fades away
    const fade = index === 0 ? state.jetFade : 1
    if (fade < 0.004) return
    const fading = fade < 1
    const _bg = state.backdrop
    const den0 = 1 + q * cV
    if (den0 < 0.2) return
    const m0 = S / den0
    const cx = state.vCx + m0 * cU
    const cy = state.vCy - m0 * (cW + tn * cV)
    const far = JET_L * sc * m0 + 40
    if (cx < -far || cy < -far - state.H || cx > state.W + far || cy > state.H + far) return
    // screen steps for one voxel along the wing and along the fuselage, at the jet's centre
    const prx = m0 * rU
    const pry = -m0 * (rW + tn * rV)
    const pfx = m0 * fU
    const pfy = -m0 * (fW + tn * fV)
    const _fb = state.fb
    const _mk = state.jetMask
    const _zb = state.zbuf
    // light: which way each half of the jet faces the sun
    const lx = -state.sunX
    const ly = -state.sunY
    const lz = 1.1
    const ll = Math.sqrt(lx * lx + ly * ly + lz * lz)
    const livery = state.liveries[j.livery] || state.ownLivery
    const night = state.p.timeOfDay === 'night'
    const litAt = night ? 0.74 : 0.9
    const dimAt = night ? 0.4 : 0.66
    const lit = (side) => {
      const nx = ax.ux + side * 0.4 * ax.rx
      const ny = ax.uy + side * 0.4 * ax.ry
      const nz2 = ax.uz + side * 0.4 * ax.rz
      const b = (nx * lx + ny * ly + nz2 * lz) / (ll * Math.sqrt(nx * nx + ny * ny + nz2 * nz2))
      return b > litAt ? livery.lit : b < dimAt ? livery.dim : livery.pal
    }
    const palL = lit(-1)
    const palR = lit(1)
    const flash = state.time % 1.6 < .08 && !j.wrecking
    let x0 = state.W
    let y0 = state.H
    let x1 = -1
    let y1 = -1
    // several samples per voxel, more the larger it is drawn, so a turned slice has no pin-holes
    const big = (sc * S) / Math.max(0.2, den0 - q * JET_L * 0.6 * sc)
    const ns = clamp(Math.ceil(big * 2 - 0.24), 2, 8)
    for (let i = 0; i < ns; i++) {
      for (let k = 0; k < ns; k++) {
        const oi = (i + 0.5) / ns - 0.5
        const ok = (k + 0.5) / ns - 0.5
        offX[i * ns + k] = oi * prx + ok * pfx
        offY[i * ns + k] = oi * pry + ok * pfy
      }
    }
    const nOff = ns * ns
    // slices are drawn from the one farthest from eye level to the nearest, so nearer ones cover
    let eye
    if (q < 1e-6) eye = tn * uW - uV >= 0 ? 1e9 : -1e9
    else eye = (-cU * uU + (-1 / q - cV) * uV + (tn / q - cW) * uW) / (sc * sc)
    for (let y = 0; y < JET_H; y++) {
      sliceOrder[y] = y
      sliceKey[y] = Math.abs((y - PIV_Y) * state.spreadNow - eye)
    }
    for (let i = 1; i < JET_H; i++) {
      const y = sliceOrder[i]
      const key = sliceKey[y]
      let k = i - 1
      while (k >= 0 && sliceKey[sliceOrder[k]] < key) { sliceOrder[k + 1] = sliceOrder[k]; k-- }
      sliceOrder[k + 1] = y
    }
    const it = j.assembled ? Math.min(3, (state.roomClock-j.assembled)/420) : state.introT - index * 0.25
    const flameOn = !j.wrecking && state.burn > 0.02 && state.p.afterburner > 0.01 && state.spreadNow < 2.6
    const flick = 0.82 + 0.18 * Math.sin(state.time * 47 + index * 2) * Math.sin(state.time * 31)
    const flameLen = flameLength() * flick
    const flameWide = 1.15 * (1 + 0.22 * state.boost)
    const behind = state.vC + state.vK > 0.5 // seen from behind, the flames sit in front of the whole tail
    const bend = flameBend()
    const arch = state.climbTilt * 0.35
    const dropOf = (y) => {
      // the intro: slices fall in from the top one after another and land on the stack
      if (it >= 2) return 0
      const tt = (it - (y - firstSlice) * 0.07) / 0.36
      if (tt <= 0) return NaN
      return tt < 1 ? -(1 - tt * tt) * ((state.H >> 1) + 44) : 0
    }
    // afterburner, sliced the same way so it stacks with the jet
    const flames = (y, bU, bV, bW, drop) => {
      const dyv = (y + 0.5 - ENGINE_Y) / (ENGINE_R * 1.25)
      if (dyv <= -1 || dyv >= 1 || flameLen <= 0.5) return
      const prof = Math.sqrt(1 - dyv * dyv)
      for (let e = -1; e <= 1; e += 2) {
        for (let t = 0; t < flameLen; t += 0.5) {
          const u = t / flameLen
          const rad = ENGINE_R * flameWide * Math.pow(1 - u, 0.75) * prof * (0.9 + 0.2 * Math.sin(t * 1.9 - state.time * 40 + e))
          if (rad < 0.2) continue
          const b = PIV_K - NOZZLE_K - t
          // the plume trails round the inside of a turn, and along the arc of a climb or dive
          const curl = (t * t) / flameLen
          const swing = bend * curl
          const lift = arch * curl
          for (let a = -rad; a <= rad; a += 0.5) {
            const aa = e * ENGINE_A + a + swing
            const V = bV + aa * rV + b * fV + lift * uV
            const den = 1 + q * V
            if (den < 0.2) continue
            const m = S / den
            const heat = u * 0.9 + (Math.abs(a) / (rad + 0.01)) * 0.55 + Math.abs(dyv) * 0.3 - 0.16 * state.boost
            const col = state.flamePal[heat < 0.28 ? 0 : heat < 0.5 ? 1 : heat < 0.75 ? 2 : heat < 1.0 ? 3 : heat < 1.25 ? 4 : 5]
            const fx = Math.round(state.vCx + m * (bU + aa * rU + b * fU + lift * uU))
            const fy = Math.round(state.vCy - m * (bW + aa * rW + b * fW + lift * uW + tn * V) + drop)
            const size = Math.max(1, Math.ceil(m * sc * 0.55))
            for (let yy = fy; yy < fy + size; yy++) {
              for (let xx = fx; xx < fx + size; xx++) {
                if (xx < 0 || yy < 0 || xx >= state.W || yy >= state.H) continue
                const at = yy * state.W + xx
                if (_zb[at] < V - 1) continue
                if (fading && _mk[at] === 0) _bg[at] = _fb[at]
                _fb[at] = col
                _mk[at] = 2 // flame: never outlined
              }
            }
            if (fx < x0) x0 = fx
            if (fx + size > x1) x1 = fx + size
            if (fy < y0) y0 = fy
            if (fy + size > y1) y1 = fy + size
          }
        }
      }
    }
    for (let n = 0; n < JET_H; n++) {
      const y = sliceOrder[n]
      const cnt = sliceC[y].length
      if (cnt === 0) continue
      const drop = dropOf(y)
      if (drop !== drop) continue
      const hgt = (y - PIV_Y) * state.spreadNow
      const bU = cU + hgt * uU
      const bV = cV + hgt * uV
      const bW = cW + hgt * uW
      const A = sliceA[y]
      const B = sliceB[y]
      const C = sliceC[y]
      for (let v = 0; v < cnt; v++) {
        const broken = j.wreck || 0
        const wing = Math.abs(A[v]) > 5 ? Math.sign(A[v]) : 0
        const a = A[v] + wing * broken * 29
        const b = B[v] + broken * (wing ? -11 : B[v] > 3 ? 16 : -18)
        const V = bV + a * rV + b * fV
        const den = 1 + q * V
        if (den < 0.2) continue
        const m = S / den
        const metal = C[v] >= 49 && state.mode !== 'flight' && state.burn < .08 ? C[v]-47 : C[v]
        let col = a < 0 ? palL[metal] : palR[metal]
        // Lights live on the outer wing rails so they follow every roll.
        if (Math.abs(A[v]) > 16) {
          if (B[v] > -7) col = a < 0 ? port : starboard
          else if (flash && B[v] < -9) col = strobe
        }
        const px = state.vCx + m * (bU + a * rU + b * fU)
        const py = state.vCy - m * (bW + a * rW + b * fW + tn * V) + drop + m * (48 * broken * broken - 8 * broken)
        const k = m / m0
        let x = 0
        let yy = 0
        for (let o = 0; o < nOff; o++) {
          x = Math.round(px + offX[o] * k)
          yy = Math.round(py + offY[o] * k)
          if (x < 0 || yy < 0 || x >= state.W || yy >= state.H) continue
          const at = yy * state.W + x
          if (_zb[at] < V - 1) continue // a hill or a cloud is in front
          if (fading && _mk[at] === 0) _bg[at] = _fb[at]
          _fb[at] = col
          _mk[at] = 1
        }
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (yy < y0) y0 = yy
        if (yy > y1) y1 = yy
      }
      if (flameOn && !behind) flames(y, bU, bV, bW, drop)
    }
    if (flameOn && behind) {
      for (let y = 0; y < JET_H; y++) {
        const drop = dropOf(y)
        if (drop !== drop) continue
        const hgt = (y - PIV_Y) * state.spreadNow
        flames(y, cU + hgt * uU, cV + hgt * uV, cW + hgt * uW, drop)
      }
    }
    // a dark 1 px outline around the whole stack, so it reads over any ground
    x0 = Math.max(1, x0 - 4)
    y0 = Math.max(1, y0 - 4)
    x1 = Math.min(state.W - 2, x1 + 4)
    y1 = Math.min(state.H - 2, y1 + 4)
    for (let yy = y0; yy <= y1; yy++) {
      let o = yy * state.W + x0
      for (let x = x0; x <= x1; x++, o++) {
        if (fading) {
          // let what was behind show through
          if (_mk[o] !== 0) {
            const bg = _bg[o]
            const fg = _fb[o]
            const k = (fade * 256) | 0
            const r = ((bg & 255) * (256 - k) + (fg & 255) * k) >> 8
            const g = (((bg >> 8) & 255) * (256 - k) + ((fg >> 8) & 255) * k) >> 8
            const b = (((bg >> 16) & 255) * (256 - k) + ((fg >> 16) & 255) * k) >> 8
            _fb[o] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
          }
        } else if (_mk[o] === 0 && ((_mk[o - 1] | _mk[o + 1] | _mk[o - state.W] | _mk[o + state.W]) & 1) === 1 && _zb[o] >= cV - 2) {
          _fb[o] = state.outlineCol
        }
      }
    }
    for (let yy = y0 - 1; yy <= y1 + 1; yy++) _mk.fill(0, yy * state.W + x0 - 1, yy * state.W + x1 + 2)
  }

  return drawJet
}
