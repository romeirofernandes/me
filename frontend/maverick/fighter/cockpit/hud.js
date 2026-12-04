// The head-up display: a tilted pane of glass on the panel, and the green figures focused far
// beyond it — reticle, horizon and pitch bars, speed and height tapes, thrust bars, heading.

import { glyphs as GLYPHS } from '../glyphs.js'
import { GLASS, GLINT, HUD, clamp, mix } from './kit.js'

/** the head-up display: a tilted pane of glass on the panel, and the green figures that float in it */
export function drawHud(fb, art, live, gx, gy) {
  const { W, H, s, cx } = art
  const B = art.pal.body
  const k = Math.round(clamp(live.hud, 0, 1) * 256)
  if (k <= 0) return
  const R = (v) => Math.round(v * s)
  const py = live.pivotY
  // the pane: wider at the top, where it leans towards you
  const top = py - R(57) + gy
  const bot = R(170) + gy
  const halfTop = R(86)
  const halfBot = R(76)
  const edge = (y) => halfBot + ((halfTop - halfBot) * (bot - y)) / Math.max(1, bot - top)
  for (let y = Math.max(0, top); y < Math.min(H, bot); y++) {
    const h = Math.round(edge(y))
    const xa = Math.max(0, cx + gx - h)
    const xb = Math.min(W - 1, cx + gx + h)
    // a faint tint, and a soft sheen running down its left side
    for (let x = xa; x <= xb; x++) {
      const o = y * W + x
      const sheen = x - xa < R(10) + (y - top) * 0.12 && x - xa > R(4) + (y - top) * 0.12
      fb[o] = mix(fb[o], GLASS, ((sheen ? 30 : 10) * k) >> 8)
    }
    // its polished edges
    if (xa > 0) fb[y * W + xa] = mix(fb[y * W + xa], y - top < (bot - top) * 0.5 ? GLINT : B[6], (150 * k) >> 8)
    if (xb < W - 1) fb[y * W + xb] = mix(fb[y * W + xb], B[5], (120 * k) >> 8)
  }
  if (top >= 0 && top < H) for (let x = cx + gx - halfTop; x <= cx + gx + halfTop; x++) if (x >= 0 && x < W) fb[top * W + x] = mix(fb[top * W + x], GLINT, (130 * k) >> 8)
  // the two arms that hold it
  for (const side of [-1, 1]) {
    for (let y = bot - R(14); y < bot + 2; y++) {
      const x = cx + gx + side * (Math.round(edge(y)) + 1)
      for (let i = 0; i < Math.max(2, R(3)); i++) {
        const xx = x + side * i
        if (xx >= 0 && xx < W && y >= 0 && y < H) fb[y * W + xx] = mix(fb[y * W + xx], i === 0 ? B[6] : B[2], k)
      }
    }
  }

  // the figures are focused far away: they stay put against the world while the glass moves,
  // and can only be seen through it
  const put = (x, y) => {
    if (y < top + 2 || y >= bot - 2 || x < 0 || x >= W) return
    if (Math.abs(x - cx - gx) > edge(y) - 2) return
    const o = y * W + x
    fb[o] = k >= 256 ? HUD : mix(fb[o], HUD, k)
  }
  const line = (xa, ya, xb, yb) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(xb - xa), Math.abs(yb - ya))))
    for (let i = 0; i <= n; i++) put(Math.round(xa + ((xb - xa) * i) / n), Math.round(ya + ((yb - ya) * i) / n))
  }
  const text = (x, y, str) => {
    for (let i = 0; i < str.length; i++) {
      const g = GLYPHS[str[i]]
      if (!g) continue
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r] & (4 >> c)) put(x + i * 4 + c, y + r)
    }
  }
  // reticle: four corners and a cross
  const q = R(9)
  const l = Math.max(2, R(4))
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    line(cx + sx * q, py + sy * q, cx + sx * (q - l), py + sy * q)
    line(cx + sx * q, py + sy * q, cx + sx * q, py + sy * (q - l))
  }
  line(cx - R(3), py, cx + R(3), py)
  line(cx, py - R(3), cx, py + R(3))
  // horizon and pitch bars: fixed to the world, so they tilt and slide with it
  const c = Math.cos(live.roll)
  const sn = Math.sin(live.roll)
  const hz = live.horizonY - py
  for (let deg = -20; deg <= 20; deg += 10) {
    const dy = hz - live.focal * Math.tan(((deg * Math.PI) / 180) * 0.8)
    const near = deg === 0 ? R(16) : R(8)
    const far = deg === 0 ? R(54) : R(20)
    for (let side = -1; side <= 1; side += 2) {
      const xa = side * near
      const xb = side * far
      line(cx + c * xa + sn * dy, py - sn * xa + c * dy, cx + c * xb + sn * dy, py - sn * xb + c * dy)
      if (deg !== 0) {
        const tk = dy + Math.sign(deg) * R(3)
        line(cx + c * xb + sn * dy, py - sn * xb + c * dy, cx + c * xb + sn * tk, py - sn * xb + c * tk)
      }
    }
  }
  // speed scale on the left, height scale on the right: the ticks run past a fixed pointer
  const half = R(30)
  const step = Math.max(3, R(5))
  for (let side = -1; side <= 1; side += 2) {
    const x = cx + side * R(62)
    line(x, py - half, x, py + half)
    const value = side < 0 ? live.speed * 0.6 : live.alt * 0.8
    const off = ((value % (step * 4)) + step * 4) % (step * 4)
    for (let y = -half - step * 4; y <= half; y += step) {
      const yy = Math.round(py + y + off)
      if (yy < py - half || yy > py + half) continue
      const long = Math.round((y + half + step * 4) / step) % 4 === 0
      line(x, yy, x - side * (long ? R(6) : R(3)), yy)
    }
    const px = x + side * R(4)
    line(px, py, px + side * R(4), py - R(3))
    line(px, py, px + side * R(4), py + R(3))
    line(px + side * R(4), py - R(3), px + side * R(4), py + R(3))
  }
  const spd = String(Math.round(live.speed * 4.2))
  text(cx - R(62) - spd.length * 2, py - half - 8, spd)
  const alt = String(Math.round(live.alt * 120))
  text(cx + R(62) - alt.length * 2, py - half - 8, alt)
  // three bars over the reticle: they fill as the thrusters open
  const bars = live.boost > 0.66 ? 3 : live.boost > 0.33 ? 2 : live.boost > 0.05 ? 1 : 0
  for (let i = 0; i < 3; i++) {
    const y = py - R(22) + i * R(4)
    const w = i === 1 ? R(6) : R(9)
    if (i >= 3 - bars) line(cx - w, y, cx + w, y)
    else { put(cx - w, y); put(cx + w, y) }
  }
  // heading scale along the bottom
  const by = py + R(40)
  const span = R(34)
  line(cx - span, by, cx + span, by)
  const hd = ((((live.heading * 180) / Math.PI) % 360) + 360) % 360
  const per = Math.max(2, R(4)) / 5 // px per degree: a tick every 5°
  for (let t = Math.floor((hd - 60) / 5) * 5; t <= hd + 60; t += 5) {
    const x = Math.round(cx + (t - hd) * per)
    if (Math.abs(x - cx) > span) continue
    line(x, by, x, by - (((t % 15) + 15) % 15 === 0 ? R(4) : R(2)))
  }
  line(cx, by + R(2), cx - R(3), by + R(6))
  line(cx, by + R(2), cx + R(3), by + R(6))
  line(cx - R(3), by + R(6), cx + R(3), by + R(6))
  text(cx - 5, by - R(4) - 8, String(Math.round(hd)).padStart(3, '0'))
}
