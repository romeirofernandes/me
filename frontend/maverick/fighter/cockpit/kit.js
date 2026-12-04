// The cockpit's drawing kit: its fixed colours (0xAABBGGRR), how far each layer sways with the
// pilot's head, a hash for wear and flicker, colour blending, and Sheet — a small drawing
// surface over a pixel buffer with boxes, lines, discs, text, plates, wells and bolts.

import { glyphs as GLYPHS } from '../glyphs.js'

const rgb = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export const CRT = [rgb(3, 20, 13), rgb(5, 34, 22), rgb(10, 66, 40), rgb(22, 150, 78), rgb(70, 226, 126), rgb(186, 255, 210)]
export const BRASS = [rgb(120, 86, 26), rgb(206, 158, 54), rgb(255, 222, 120)]
export const LAMP = [rgb(110, 84, 26), rgb(255, 206, 84), rgb(255, 244, 190)]
export const SKY = rgb(70, 140, 224)
export const SKY2 = rgb(110, 176, 240)
export const EARTH = rgb(150, 92, 40)
export const EARTH2 = rgb(120, 70, 30)
export const WHITE = rgb(255, 255, 255)
export const BLACK = rgb(0, 0, 0)
export const GLINT = rgb(232, 246, 255)
export const HUD = rgb(120, 255, 164)
export const GLASS = rgb(170, 226, 255)

/** how square the canopy opening and the frames round it are (a superellipse exponent) */
export const P = 2.5

// how much each layer shifts as the head moves: the nearer it is, the more
export const NEAR = { canopy: 0.3, glass: 0.5, panel: 0.72, deck: 1, lever: 1.12, stick: 1.32, rear: 1.65 }

export function hash(n) {
  let h = Math.imul(n ^ (n >>> 13), 0x5bd1e995)
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d)
  return (h >>> 24) & 255
}
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)

export function mix(bg, fg, k) {
  const r = ((bg & 255) * (256 - k) + (fg & 255) * k) >> 8
  const g = (((bg >> 8) & 255) * (256 - k) + ((fg >> 8) & 255) * k) >> 8
  const b = (((bg >> 16) & 255) * (256 - k) + ((fg >> 16) & 255) * k) >> 8
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
}

/** a small drawing surface over a pixel buffer; (ox, oy) moves everything drawn on it */
export class Sheet {
  buf
  W
  H
  ox = 0
  oy = 0
  constructor(buf, W, H) {
    this.buf = buf
    this.W = W
    this.H = H
  }
  put(x, y, col) {
    x += this.ox
    y += this.oy
    if (x >= 0 && y >= 0 && x < this.W && y < this.H) this.buf[y * this.W + x] = col
  }
  /** blend a colour over what is there (k of 256) */
  tint(x, y, col, k) {
    x += this.ox
    y += this.oy
    if (x >= 0 && y >= 0 && x < this.W && y < this.H) {
      const o = y * this.W + x
      this.buf[o] = mix(this.buf[o], col, k)
    }
  }
  get(x, y) {
    x += this.ox
    y += this.oy
    return x >= 0 && y >= 0 && x < this.W && y < this.H ? this.buf[y * this.W + x] : 0
  }
  /** filled box; right and bottom edges are not included */
  box(x0, y0, x1, y1, col) {
    x0 += this.ox
    x1 += this.ox
    y0 += this.oy
    y1 += this.oy
    if (x0 < 0) x0 = 0
    if (y0 < 0) y0 = 0
    if (x1 > this.W) x1 = this.W
    if (y1 > this.H) y1 = this.H
    if (x0 >= x1) return
    for (let y = y0; y < y1; y++) this.buf.fill(col, y * this.W + x0, y * this.W + x1)
  }
  line(xa, ya, xb, yb, col) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(xb - xa), Math.abs(yb - ya))))
    for (let i = 0; i <= n; i++) this.put(Math.round(xa + ((xb - xa) * i) / n), Math.round(ya + ((yb - ya) * i) / n), col)
  }
  disc(cx, cy, r, col) {
    const ri = Math.ceil(r)
    for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) if (dx * dx + dy * dy <= r * r) this.put(cx + dx, cy + dy, col)
  }
  text(x, y, str, col) {
    for (let i = 0; i < str.length; i++) {
      const g = GLYPHS[str[i]]
      if (!g) continue
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r] & (4 >> c)) this.put(x + i * 4 + c, y + r, col)
    }
  }
  /** a raised plate: lit along the top and left, dark along the bottom and right */
  plate(x0, y0, x1, y1, face, lit, dark) {
    this.box(x0, y0, x1, y1, face)
    this.box(x0, y0, x1, y0 + 1, lit)
    this.box(x0, y0, x0 + 1, y1, lit)
    this.box(x0, y1 - 1, x1, y1, dark)
    this.box(x1 - 1, y0, x1, y1, dark)
  }
  /** a well sunk into the surface: shadowed along the top and left, lit along the bottom and right */
  well(x0, y0, x1, y1, face, lit, dark) {
    this.box(x0, y0, x1, y1, face)
    this.box(x0, y0, x1, y0 + 2, dark)
    this.box(x0, y0, x0 + 2, y1, dark)
    this.box(x0 + 1, y1 - 1, x1, y1, lit)
    this.box(x1 - 1, y0 + 1, x1, y1, lit)
  }
  /** a screw head */
  bolt(x, y, lit, dark) {
    this.put(x, y, lit)
    this.put(x + 1, y, dark)
    this.put(x, y + 1, dark)
    this.put(x + 1, y + 1, dark)
  }
}
