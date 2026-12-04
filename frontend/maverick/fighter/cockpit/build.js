// Adapted from the public fighter remix by Forge · https://remix.ui8.ai/fly
// The cockpit, built for depth. It is painted once (per size and colour scheme) as four layers
// at different distances from the pilot's eyes:
//
//   canopy hoop  ·  instrument panel  ·  consoles and side walls  ·  the frame behind your head
//
// Each layer is painted by its own module onto an oversized sheet (so it can sway without
// showing an edge); draw.js lays them over the view every frame. Sizes are in "design
// pixels": one at a frame 300 px tall.

import { P, Sheet, hash } from './kit.js'
import { paintCanopy, paintRear } from './frame-art.js'
import { paintPanel } from './panel-art.js'
import { paintDeck } from './deck-art.js'

/** paints the fixed parts of the cockpit for a frame of W × H */
export function buildCockpit(W, H, pal) {
  const s = H / 300
  const cx = W >> 1
  const pad = Math.ceil(14 * s) + 3
  const aw = W + pad * 2
  const ah = H + pad * 2
  const R = (v) => Math.round(v * s)
  const X = (u) => cx + Math.round(u * s)
  const B = pal.body
  const A = pal.hot
  const layer = () => {
    const buf = new Uint32Array(aw * ah)
    const sh = new Sheet(buf, aw, ah)
    sh.ox = pad
    sh.oy = pad
    return sh
  }
  const inside = (dx, dy, ax, ay) => Math.pow(Math.abs(dx) / ax, P) + Math.pow(Math.abs(dy) / ay, P)
  // wear on the panel: paint rubbed off along plate edges in patches, and a few scratches
  const weather = (sh, y0, salt) => {
    const buf = sh.buf
    const isPlate = (c) => c === B[2] || c === B[3] || c === B[1]
    const isEdge = (c) => c === B[0] || c === B[4] || c === B[5] || c === B[6]
    const worn = []
    for (let y = y0 + pad; y < ah - 1; y++) {
      for (let x = 1; x < aw - 1; x++) {
        const o = y * aw + x
        if (!isPlate(buf[o])) continue
        if (hash((x >> 3) * 31 + (y >> 2) * 17 + salt) < 234) continue
        if (!(isEdge(buf[o - 1]) || isEdge(buf[o + 1]) || isEdge(buf[o - aw]) || isEdge(buf[o + aw]))) continue
        if (hash(x * 7 + y * 13) > 96) worn.push(o)
      }
    }
    for (const o of worn) buf[o] = hash(o) > 170 ? A[3] : hash(o) > 70 ? A[2] : A[1]
    for (let i = 0; i < Math.round(16 * s * (W / H)); i++) {
      const sx = Math.round((hash(i * 97 + salt) / 255) * (aw - 8)) + 2
      const sy = y0 + pad + Math.round((hash(i * 57 + salt * 3) / 255) * (ah - y0 - pad - 6))
      const len = 2 + (hash(i * 11 + salt) & 3)
      for (let k = 0; k < len; k++) {
        const o = (sy + k) * aw + sx + k
        if (sy + k < ah && sx + k < aw && isPlate(buf[o])) buf[o] = hash(i) > 128 ? B[4] : B[0]
      }
    }
  }
  const c = { W, H, s, cx, pad, aw, ah, R, X, B, A, inside, layer, weather }

  const { rv, rearBottom } = paintRear(c)
  const cv = paintCanopy(c)
  const { pv, panelTop, radar, status, ball, dials, lamps, panelKeys } = paintPanel(c)
  const { kv, deckTop, deckKeys, throttle, stick } = paintDeck(c)

  return {
    W, H, s, cx, pad, aw, ah,
    rear: rv.buf, canopy: cv.buf, panel: pv.buf, deck: kv.buf,
    panelTop, deckTop, rearBottom,
    radar, status, ball, dials, lamps, panelKeys, deckKeys, throttle, stick, pal,
  }
}
