// The nearest painted layer: the consoles either side of the seat and the side walls running
// away towards the nose — lit keys, the throttle quadrant, toggles and a knob, and the well
// the stick stands in. Returns where the live keys, the throttle and the stick go.

import { LAMP, WHITE, hash } from './kit.js'

/** consoles and side walls: the layer nearest the seat. Its top is a shelf you look down on. */
export function paintDeck(c) {
  const { W, H, s, cx, pad, R, X, B, A, layer } = c
  const kv = layer()
  const deckOf = (u) => {
    const a = Math.abs(u)
    if (a <= 212) return 263
    if (a <= 222) return 263 - ((a - 212) / 10) * 77
    return Math.max(110, 186 - (a - 222) * 0.42)
  }
  let deckTop = H
  for (let x = -pad; x < W + pad; x++) {
    const u = (x - cx) / s
    const a = Math.abs(u)
    const top = Math.round(deckOf(u) * s)
    if (a <= 212 && top < deckTop) deckTop = top
    for (let y = top; y < H + pad; y++) {
      const d = y - top
      const n = hash(x * 59 + y * 211)
      let col
      if (a > 212) {
        // side wall: panels running away towards the nose, under a padded rail
        const v = y / s
        const ray = ((v - 112) / Math.max(1, a)) * 7
        const rib = ray - Math.floor(ray) < 0.06
        if (d === 0) col = B[6]
        else if (d < R(3)) col = B[4]
        else if (d < R(5)) col = B[2]
        else if (d < R(7)) col = B[0]
        else if (a < 222) col = a < 215 ? B[5] : a < 218 ? B[3] : B[1] // the corner post
        else col = rib ? B[0] : Math.floor(ray) % 2 === 0 ? (n > 250 ? B[3] : B[2]) : B[1]
        if (v > 276 && !rib) col = ((x + y) & 1) === 0 ? col : B[0]
      } else {
        // the shelf: a bright front edge, then its top, dimmer the nearer the floor
        const v = y / s
        col = d === 0 ? B[6] : d === 1 ? B[4] : v > 290 ? (((x + y) & 1) === 0 ? B[1] : B[2]) : n > 250 ? B[4] : B[3]
      }
      kv.put(x, y, col)
    }
  }
  const deckKeys = []
  const KEYCOL = [A[3], A[3], B[4], LAMP[1], LAMP[1], B[4], B[4], A[3]]
  const key = (k, col) => {
    // a raised cap: shadow underneath and to the right
    kv.box(k.x, k.y + 1, k.x + k.w + 1, k.y + k.h + 2, B[0])
    kv.box(k.x - 1, k.y - 1, k.x + k.w + 1, k.y, B[1])
    kv.box(k.x, k.y, k.x + k.w, k.y + k.h, col)
    kv.box(k.x, k.y, k.x + k.w, k.y + 1, col === B[4] ? B[6] : col === LAMP[1] ? LAMP[2] : A[5])
    kv.box(k.x, k.y + k.h - 1, k.x + k.w, k.y + k.h, col === B[4] ? B[2] : col === LAMP[1] ? LAMP[0] : A[2])
  }
  // left: lit keys, then the throttle quadrant
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 3; i++) {
      const k = { x: X(-209 + i * 12), y: R(269 + j * 9), w: Math.max(5, R(10)), h: Math.max(3, R(6)) }
      const col = KEYCOL[(i + j * 3) % KEYCOL.length]
      key(k, col)
      if (col === LAMP[1] && i === 0) deckKeys.push(k)
    }
  }
  const throttle = { x: X(-150), y0: R(270), y1: R(290), w: R(34) }
  kv.well(X(-173), R(267), X(-109), H + pad, B[1], B[5], B[0])
  for (const ru of [-158, -141, -124]) {
    kv.box(X(ru), R(270), X(ru) + Math.max(2, R(3)), H + pad, B[0])
    for (let y = R(272); y < H + pad; y += Math.max(2, R(4))) kv.put(X(ru) + Math.max(2, R(3)) + 1, y, B[5])
  }
  // right: toggles, a knob and more keys
  for (let i = 0; i < 4; i++) {
    const tx = X(112 + i * 11)
    kv.box(tx - 1, R(281), tx + Math.max(4, R(6)) + 1, R(288), B[0])
    kv.box(tx, R(282), tx + Math.max(3, R(5)), R(286), B[5])
    const up = i % 2 === 0
    kv.box(tx + 2, up ? R(274) : R(285), tx + Math.max(2, R(3)) + 2, up ? R(284) : R(294), B[0])
    kv.box(tx + 1, up ? R(273) : R(284), tx + Math.max(2, R(3)), up ? R(283) : R(293), B[7])
    kv.box(tx + 1, up ? R(273) : R(290), tx + Math.max(2, R(3)), up ? R(275) : R(293), WHITE)
  }
  kv.disc(X(167), R(282), Math.max(4, R(8)), B[0])
  kv.disc(X(166), R(280), Math.max(4, R(8)), B[1])
  kv.disc(X(166), R(280), Math.max(3, R(7)), B[5])
  kv.disc(X(166), R(279), Math.max(2, R(5)), A[3])
  kv.disc(X(165), R(278), Math.max(1, R(2.5)), A[5])
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 3; i++) {
      const k = { x: X(180 + i * 12), y: R(269 + j * 9), w: Math.max(5, R(10)), h: Math.max(3, R(6)) }
      const col = KEYCOL[(i * 2 + j * 3 + 2) % KEYCOL.length]
      key(k, col)
      if (col === A[3] && j === 1) deckKeys.push(k)
    }
  }
  // the well the stick stands in
  const stick = { x: cx, y: R(253) }
  for (let dy = -R(10); dy <= R(10); dy++) {
    for (let dx = -R(32); dx <= R(32); dx++) {
      const d = (dx * dx) / (R(32) * R(32)) + (dy * dy) / (R(10) * R(10))
      if (d <= 1) kv.put(cx + dx, R(296) + dy, d > 0.8 ? (dy < 0 ? B[1] : B[5]) : d > 0.62 ? B[0] : B[1])
    }
  }
  // keys on the side walls
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const k = { x: X(side * 233) - (side < 0 ? R(8) : 0), y: R(212 + j * 15), w: Math.max(4, R(8)), h: Math.max(3, R(6)) }
      key(k, j === 1 ? A[3] : j === 2 ? LAMP[1] : B[4])
    }
  }
  c.weather(kv, deckTop + R(4), 11)
  return { kv, deckTop, deckKeys, throttle, stick }
}
