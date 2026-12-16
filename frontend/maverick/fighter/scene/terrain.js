// The world: a height and a material per ground pixel on a wrapping 2048² map (value-noise
// islands, terraces, beaches and forests), the start point, and the drifting cloud map.
// decorateWorld (landmarks.js) then paints runways and lettering onto it.

import { CK, NC, NCM, NCSHIFT, N, NM, NSHIFT } from "./constants.js"
import { clamp, hash8, mulberry32 } from "./math.js"

// tileable value noise, one octave added into `field`
function addOctave(field, n, cell, amp, rnd) {
  const P = n / cell
  const lat = new Float32Array(P * P)
  for (let i = 0; i < lat.length; i++) lat[i] = rnd()
  const x0 = new Int32Array(n)
  const x1 = new Int32Array(n)
  const tx = new Float32Array(n)
  for (let x = 0; x < n; x++) {
    const g = x / cell
    const i = Math.floor(g)
    const f = g - i
    x0[x] = i % P
    x1[x] = (i + 1) % P
    tx[x] = f * f * (3 - 2 * f)
  }
  for (let y = 0; y < n; y++) {
    const ra = x0[y] * P
    const rb = x1[y] * P
    const ty = tx[y]
    const row = y * n
    for (let x = 0; x < n; x++) {
      const a0 = lat[ra + x0[x]]
      const b0 = lat[rb + x0[x]]
      const va = a0 + (lat[ra + x1[x]] - a0) * tx[x]
      const vb = b0 + (lat[rb + x1[x]] - b0) * tx[x]
      field[row + x] += amp * (va + (vb - va) * ty)
    }
  }
}
function normalise(field) {
  let mn = Infinity
  let mx = -Infinity
  for (let i = 0; i < field.length; i++) {
    const v = field[i]
    if (v < mn) mn = v
    if (v > mx) mx = v
  }
  const k = 1 / (mx - mn || 1)
  for (let i = 0; i < field.length; i++) field[i] = (field[i] - mn) * k
}

export function buildWorld(state, decorateWorld) {
  const rnd = mulberry32((state.p.seed | 0) * 7919 + 13)
  for (let i = 0; i < state.nz.length; i++) state.nz[i] = (rnd() * 256) | 0

  const E = new Float32Array(N * N)
  addOctave(E, N, 512, 0.55, rnd)
  addOctave(E, N, 256, 1, rnd)
  addOctave(E, N, 128, 0.5, rnd)
  addOctave(E, N, 64, 0.25, rnd)
  addOctave(E, N, 32, 0.11, rnd)
  addOctave(E, N, 16, 0.05, rnd)
  normalise(E)

  // sea level from the wanted share of land
  const bins = new Uint32Array(1024)
  for (let o = 0; o < E.length; o++) bins[(E[o] * 1023) | 0]++
  const land = clamp(state.p.land, 0.02, 0.9)
  let acc = 0
  let sea = 1
  const target = (1 - land) * E.length
  for (let b = 0; b < 1024; b++) {
    acc += bins[b]
    if (acc >= target) { sea = (b + 1) / 1023; break }
  }
  const SAND = 0.012
  const span = Math.max(0.05, 1 - sea - SAND)

  for (let y = 0; y < N; y++) {
    const row = y << NSHIFT
    const rowNW = ((y - 2) & NM) << NSHIFT
    const rowSE = ((y + 2) & NM) << NSHIFT
    for (let x = 0; x < N; x++) {
      const o = row | x
      const e = E[o]
      const hs = hash8(o)
      const d = e - sea
      if (d < 0) {
        const dd = -d + (hs - 128) * 0.00004
        state.matMap[o] = dd > 0.07 ? 0 : dd > 0.03 ? 1 : dd > 0.008 ? 2 : 3
        state.heightMap[o] = 0
        continue
      }
      if (d < SAND) {
        state.matMap[o] = d < 0.003 ? 27 : hs < 34 ? 5 : 4
        state.heightMap[o] = 0
        continue
      }
      const hr = (d - SAND) / span
      // terraces: 8 grass levels (2 px each), 4 rock levels and the snow cap (3 px each)
      let lv = hr < 0.5 ? 1 + ((hr * 16) | 0) : hr < 0.78 ? 9 + (((hr - 0.5) / 0.07) | 0) : 13 + (((hr - 0.78) / 0.09) | 0)
      if (lv > 15) lv = 15
      state.heightMap[o] = lv <= 8 ? lv * 2 : 16 + (lv - 8) * 3
      const g = E[rowNW | ((x - 2) & NM)] - E[rowSE | ((x + 2) & NM)]
      const lit = g < -0.007
      const shaded = g > 0.007
      // Larger colour clusters read as fields and snow drifts from altitude.
      const patch = hash8(((y >> 3) << 8) | (x >> 3))
      if (lv >= 13) state.matMap[o] = shaded || (patch < 46 && hs < 182) ? 16 : 15
      else if (lv >= 9) state.matMap[o] = lit ? 14 : shaded ? 13 : hs < 26 ? 13 : 12
      else if (patch > 239 && hs < 28) state.matMap[o] = patch & 1 ? 22 : 23
      else state.matMap[o] = lit ? 8 : shaded ? 7 : hs < 22 ? 7 : hs > 240 ? 8 : 6
    }
  }

  // Jagged conifers and broad crowns, with a highlight on the sunward edge.
  const STEP = 5
  for (let gy = 0; gy < N; gy += STEP) {
    for (let gx = 0; gx < N; gx += STEP) {
      const hs = hash8(gy * 977 + gx * 131 + 7)
      const cx = (gx + (hs & 3)) & NM
      const cy = (gy + ((hs >> 2) & 3)) & NM
      const o = (cy << NSHIFT) | cx
      const m = state.matMap[o]
      if (m < 6 || m > 8) continue
      const h0 = state.heightMap[o]
      if (h0 > 14) continue
      const f = E[(((cy + 613) & NM) << NSHIFT) | ((N - 1 - cx + 911) & NM)]
      const pr = (f - sea) * 30
      if (pr <= 0 || pr * 255 < hash8(o + 99)) continue
      const pine = hs & 32
      const r = 2 + ((hs >> 4) & 1)
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist > r + 0.3 || (dist > r - .4 && hash8(o + dy * 23 + dx) < 52)) continue
          const oo = (((cy + dy) & NM) << NSHIFT) | ((cx + dx) & NM)
          if (state.matMap[oo] < 4) continue
          const crown = 1 - dist / (r + .5)
          const nh = h0 + 1 + Math.round(pine ? crown * (r + 3) : Math.sqrt(crown) * (r + 1))
          if (nh > state.heightMap[oo]) {
            state.heightMap[oo] = nh
            state.matMap[oo] = dist < 1 || dx + dy < -1 ? 9 : dx + dy >= 2 || dist > r ? 11 : 10
          }
        }
      }
    }
  }

  // a start over open water next to land
  let best = -1
  for (let tries = 0; tries < 400; tries++) {
    const x = (rnd() * N) | 0
    const y = (rnd() * N) | 0
    const here = state.matMap[(y << NSHIFT) | x]
    if (here > 2) continue
    let landNear = 0
    for (let a = 0; a < 8; a++) {
      const xx = (x + Math.cos(a * 0.785) * 120) & NM
      const yy = (y + Math.sin(a * 0.785) * 120) & NM
      if (state.matMap[(yy << NSHIFT) | xx] >= 4) landNear++
    }
    if (landNear > best && landNear <= 5) { best = landNear; state.spawnX = x; state.spawnY = y }
  }

  decorateWorld?.(state.matMap, N, state.spawnX, state.spawnY, state.heightMap)

  // clouds: clusters of round puffs. Each cell holds (rank << 4) | thickness; a cloud shows
  // when its rank is under the cover setting, so the slider adds and removes whole clouds.
  state.cloudN.fill(0)
  for (let i = 0; i < 200; i++) {
    const rank = i & 15
    const cx = rnd() * NC
    const cy = rnd() * NC
    const sc = 0.6 + rnd() * rnd() * 1.25
    const ang = 0.35 + (rnd() - 0.5) * 1.3
    const len = (12 + rnd() * 24) * sc
    const puffs = 4 + ((rnd() * 7) | 0)
    for (let q = 0; q < puffs; q++) {
      const t = (q / (puffs - 1)) * 2 - 1
      const pxc = cx + Math.cos(ang) * t * len + (rnd() - 0.5) * 9 * sc
      const pyc = cy + Math.sin(ang) * t * len + (rnd() - 0.5) * 9 * sc
      const r = (6 + rnd() * 8) * sc * (1 - 0.45 * Math.abs(t))
      const maxT = clamp(Math.round(r * 0.6), 2, CK)
      const ri = Math.ceil(r)
      for (let dy = -ri; dy <= ri; dy++) {
        for (let dx = -ri; dx <= ri; dx++) {
          const d2 = (dx * dx + dy * dy) / (r * r)
          if (d2 > 1) continue
          const tk = Math.max(1, Math.round(Math.sqrt(1 - d2) * maxT))
          const xx = (Math.round(pxc) + dx) & NCM
          const yy = (Math.round(pyc) + dy) & NCM
          const oo = (yy << NCSHIFT) | xx
          if (tk > (state.cloudN[oo] & 15)) state.cloudN[oo] = (rank << 4) | tk
        }
      }
    }
  }
}
