// Every colour the scene draws with, rebuilt when the time of day or the jet's colours change:
// the jet's liveries (each with a lit and a dim tone), the ground materials, clouds, flames,
// trails, sky bands, haze and the sun. Results are written onto the scene state.

import { LIVERIES } from "../../room/flight.js"
import { JET_PALETTE } from "../jet-model.js"
import { pack } from "./color.js"
import { CK, NSKY } from "./constants.js"

const lum = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]

function parseColor(str, fallback) {
  if (!str) return fallback
  let s = String(str).trim()
  if (s[0] === '#') {
    s = s.slice(1)
    if (s.length === 3 || s.length === 4) s = s.split('').map((ch) => ch + ch).join('')
    if (s.length >= 6) {
      const n = parseInt(s.slice(0, 6), 16)
      if (!isNaN(n)) return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    }
    return fallback
  }
  const m = s.match(/rgba?\(([^)]+)\)/)
  if (m) {
    const parts = m[1].split(/[ ,/]+/).map(parseFloat)
    if (parts.length >= 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) return [parts[0], parts[1], parts[2]]
  }
  return fallback
}

/** colour grading per time of day (amount 0..1) */
function grade(c, tod, amount) {
  if (tod === 'day' || amount <= 0) return c
  let r, g, b
  if (tod === 'sunset') {
    r = 0.95 * c[0] + 0.1 * c[1] + 12
    g = 0.72 * c[1] + 0.05 * c[0] + 4
    b = 0.7 * c[2] + 0.08 * c[0] + 10
  } else {
    r = 0.29 * c[0] + 1
    g = 0.41 * c[1] + 5
    b = 0.56 * c[2] + 20
  }
  return [c[0] + (r - c[0]) * amount, c[1] + (g - c[1]) * amount, c[2] + (b - c[2]) * amount]
}

// ───────────────────────────────────────────────────────────── materials
// index: 0 deep · 1 mid · 2 shallow · 3 surf · 4 sand · 5 sand speck · 6 grass · 7 grass dark · 8 grass light
//        9 tree top · 10 tree · 11 tree edge · 12 rock · 13 rock dark · 14 rock light · 15 snow · 16 snow shade
const MAT_TOP = [
  [20, 88, 155], [24, 125, 174], [40, 168, 185], [108, 213, 199],
  [238, 220, 164], [222, 200, 140],
  [112, 173, 83], [79, 142, 77], [159, 199, 94],
  [95, 168, 96], [37, 120, 85], [21, 78, 67],
  [143, 141, 148], [108, 108, 127], [189, 180, 172],
  [246, 250, 255], [214, 226, 244],
]
const MAT_SIDE = [
  [20, 88, 155], [24, 125, 174], [40, 168, 185], [108, 213, 199],
  [204, 180, 122], [204, 180, 122],
  [56, 120, 44], [50, 108, 42], [60, 128, 46],
  [24, 78, 42], [22, 72, 40], [20, 64, 38],
  [96, 90, 92], [86, 82, 86], [104, 98, 98],
  [186, 202, 228], [176, 192, 220],
]
// Runway chalk, amber lamps, tarmac, concrete and pale lettering mown into the grass.
MAT_TOP.push([224,226,208],[255,192,105],[80,88,92],[162,165,147],[185,205,134])
MAT_SIDE.push([129,136,131],[151,108,60],[57,66,70],[101,112,101],[106,130,78])
// Meadow blooms, runway paint, slate roof, terminal glass and wet sand.
MAT_TOP.push([255,199,83], [255,246,215], [242,144,59], [64,92,114], [98,188,210], [213,182,137])
MAT_SIDE.push([73,118,57], [79,124,56], [159,73,38], [43,57,77], [47,115,150], [185,147,113])
// Terracotta in sun and shade, and the ridge tiles above plaster walls.
MAT_TOP.push([222,101,54], [166,65,45], [255,167,87], [107,149,168], [60,92,127])
MAT_SIDE.push([238,204,150], [171,119,87], [246,218,162], [196,209,198], [126,151,155])
export const NMAT = MAT_TOP.length

function paintJet(state, colors, out) {
  const tod = state.p.timeOfDay
  // jet: recolour each family from its key tone
  const keys = {
    0: { key: 4, col: parseColor(colors.body, [84, 89, 105]), def: [84, 89, 105] },
    1: { key: 3, col: parseColor(colors.accent, [240, 88, 14]), def: [240, 88, 14] },
    2: { key: 3, col: parseColor(colors.canopy, [30, 140, 160]), def: [30, 140, 160] },
  }
  const keyLum = {}
  for (const row of JET_PALETTE) {
    const fam = row[4]
    if (fam < 3 && ((row[0] - 1) & 15) === keys[fam].key) keyLum[fam] = lum([row[1], row[2], row[3]])
  }
  const jetAmount = tod === 'sunset' ? 0.5 : tod === 'night' ? 0.16 : 0
  for (const row of JET_PALETTE) {
    const idx = row[0]
    const fam = row[4]
    let c = [row[1], row[2], row[3]]
    if (fam < 3) {
      const k = keys[fam]
      const same = k.col[0] === k.def[0] && k.col[1] === k.def[1] && k.col[2] === k.def[2]
      if (!same) {
        const l = lum(c)
        const kl = keyLum[fam] || 100
        if (l <= kl) {
          const f = l / kl
          c = [k.col[0] * f, k.col[1] * f, k.col[2] * f]
        } else {
          const f = (l - kl) / (255 - kl)
          c = [k.col[0] + (255 - k.col[0]) * f, k.col[1] + (255 - k.col[1]) * f, k.col[2] + (255 - k.col[2]) * f]
        }
      }
      c = grade(c, tod, jetAmount)
    }
    out.pal[idx] = pack(c[0], c[1], c[2])
  }
  for (const row of JET_PALETTE) {
    const idx = row[0]
    const fam = row[4]
    out.lit[idx] = fam < 3 && out.pal[idx + 1] ? out.pal[idx + 1] : out.pal[idx]
    out.dim[idx] = fam < 3 && ((idx - 1) & 15) > 0 ? out.pal[idx - 1] : out.pal[idx]
  }
}

export function rebuildPalettes(state) {
  const tod = state.p.timeOfDay
  paintJet(state, { body: state.p.bodyColor, accent: state.p.accentColor, canopy: state.p.canopyColor }, state.ownLivery)
  LIVERIES.forEach((colors, i) => paintJet(state, colors, state.liveries[i]))
  state.cockpit = null // repainted in the new colours shortly
  state.cockpitDue = 0.3
  const oc = tod === 'night' ? [44, 64, 118] : grade([13, 15, 26], tod, 0.3)
  state.outlineCol = pack(oc[0], oc[1], oc[2])
  // world
  for (let m = 0; m < NMAT; m++) {
    const t = grade(MAT_TOP[m], tod, 1)
    const s = grade(MAT_SIDE[m], tod, 1)
    state.topLit[m] = pack(t[0], t[1], t[2])
    state.sideLit[m] = pack(s[0], s[1], s[2])
    state.topShade[m] = pack(t[0] * 0.62, t[1] * 0.67, t[2] * 0.8)
    state.sideShade[m] = pack(s[0] * 0.62, s[1] * 0.67, s[2] * 0.8)
  }
  state.topLit[18]=state.topShade[18]=pack(255,208,140)
  if(tod==='night'){state.topLit[17]=pack(133,158,184);state.topShade[17]=pack(99,124,152);state.topLit[21]=pack(72,105,91);state.topShade[21]=pack(56,86,77)}
  if (tod === 'night') {
    state.topLit[26] = state.sideLit[26] = pack(255,190,102)
    state.topShade[26] = state.sideShade[26] = pack(229,149,88)
  }
  for (let k = 0; k < CK; k++) {
    const f = k / (CK - 1)
    const ft = Math.sqrt(f)
    const ca = tod === 'night' ? 0.72 : 1
    const t = grade([179 + 76 * ft, 205 + 50 * ft, 237 + 18 * ft], tod, ca)
    const s = grade([158 + 44 * f, 182 + 36 * f, 222 + 18 * f], tod, ca)
    state.cloudTop[k] = pack(t[0], t[1], t[2])
    state.cloudSide[k] = pack(s[0], s[1], s[2])
  }
  const sa = tod === 'sunset' ? [255, 170, 110] : tod === 'night' ? [44, 76, 137] : [120, 190, 236]
  const sb = tod === 'sunset' ? [255, 226, 170] : tod === 'night' ? [79, 114, 162] : [236, 250, 255]
  const fm = tod === 'sunset' ? [255, 226, 214] : tod === 'night' ? [110, 140, 200] : [240, 252, 255]
  state.sparkA = pack(sa[0], sa[1], sa[2])
  state.sparkB = pack(sb[0], sb[1], sb[2])
  state.foamCol = pack(fm[0], fm[1], fm[2])
  const flames = [[255, 252, 224], [255, 224, 120], [255, 164, 44], [246, 96, 20], [176, 48, 26], [96, 34, 40]]
  for (let i = 0; i < 6; i++) state.flamePal[i] = pack(flames[i][0], flames[i][1], flames[i][2])
  const tr = [grade([255, 255, 255], tod, 0.8), grade([214, 232, 250], tod, 0.8), grade([170, 204, 240], tod, 0.8)]
  for (let i = 0; i < 3; i++) state.trailPal[i] = pack(tr[i][0], tr[i][1], tr[i][2])
  // sky: from the horizon up
  const skyA = tod === 'sunset' ? [255, 198, 132] : tod === 'night' ? [36, 56, 110] : [198, 232, 250]
  const skyM = tod === 'sunset' ? [238, 122, 130] : tod === 'night' ? [18, 28, 70] : [122, 190, 240]
  const skyB = tod === 'sunset' ? [84, 68, 150] : tod === 'night' ? [7, 10, 34] : [62, 142, 222]
  for (let i = 0; i < NSKY; i++) {
    const f = i / (NSKY - 1)
    const a = f < 0.5 ? skyA : skyM
    const b = f < 0.5 ? skyM : skyB
    const g = f < 0.5 ? f * 2 : f * 2 - 1
    state.skyPal[i] = pack(a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g, a[2] + (b[2] - a[2]) * g)
  }
  const hz = tod === 'sunset' ? [250, 182, 134] : tod === 'night' ? [28, 44, 92] : [188, 224, 246]
  state.hazeCol = pack(hz[0], hz[1], hz[2])
  const cu = grade([138, 160, 200], tod, tod === 'night' ? 0.72 : 1)
  state.cloudUnder = pack(cu[0], cu[1], cu[2])
  const sc2 = tod === 'night' ? [232, 238, 255] : [255, 244, 200]
  const sg = tod === 'night' ? [70, 96, 160] : [255, 222, 150]
  state.sunCol = pack(sc2[0], sc2[1], sc2[2])
  state.sunGlow = pack(sg[0], sg[1], sg[2])
  if (tod === 'sunset') { state.sunX = 0.95; state.sunY = 0.5 } else if (tod === 'night') { state.sunX = 0.3; state.sunY = 0.42 } else { state.sunX = 0.5; state.sunY = 0.32 }
}
