// The two cockpit layers that ring the view: the frame behind the pilot's head (a dark edge in
// the top corners, studded with padding) and the canopy hoop (a riveted bar bent round the
// glass, with painted sections, a lamp housing, latches and glints on the glass).

import { GLINT, P, clamp, hash } from './kit.js'

/** the frame behind your head: the nearest thing, a dark edge in the top corners */
export function paintRear(c) {
  const { W, H, s, cx, pad, B, inside, layer } = c
  const rv = layer()
  let rearBottom = 0
  const oy = 252 * s
  const rx = 280 * s
  const ry = 276 * s
  for (let y = -pad; y < H; y++) {
    const dy = oy - y
    if (dy <= 0) break
    for (let x = -pad; x < W + pad; x++) {
      const v = inside(x - cx, dy, rx, ry)
      if (v <= 1) continue
      const f = (Math.pow(v, 1 / P) - 1) * rx // px beyond the opening
      const n = hash(x * 71 + y * 409)
      rv.put(x, y, f < 1.2 ? B[5] : f < 2.4 + s ? B[3] : f < 2.4 + 6 * s ? (n < 20 ? B[1] : B[2]) : n > 248 ? B[2] : B[1])
      if (y > rearBottom) rearBottom = y
    }
  }
  // padding studs along its edge
  for (let i = 0; i < 40; i++) {
    const ang = (i / 40) * Math.PI
    const m = 1 + (9 * s) / rx
    const bx = Math.round(cx + Math.sign(Math.cos(ang)) * Math.pow(Math.abs(Math.cos(ang)), 2 / P) * rx * m)
    const by = Math.round(oy - Math.pow(Math.abs(Math.sin(ang)), 2 / P) * ry * m)
    if (rv.get(bx, by) !== 0) rv.bolt(bx, by, B[5], B[0])
  }
  return { rv, rearBottom }
}

/** canopy hoop: a thick bar bent round the glass, in riveted sections, some painted */
export function paintCanopy(c) {
  const { W, H, s, cx, pad, R, B, A, inside, layer } = c
  const cv = layer()
  const oy = 236 * s
  const rx = 226 * s
  const ry = 228 * s
  const bar = Math.max(6, 13 * s)
  const SECTIONS = 15
  const PAINTED = [1, 4, 7, 10, 13]
  for (let y = -pad; y < H + pad; y++) {
    const dy = oy - y
    if (dy <= 0) break
    for (let x = -pad; x < W + pad; x++) {
      const dx = x - cx
      const vi = inside(dx, dy, rx, ry)
      if (vi <= 1) continue
      const vo = inside(dx, dy, rx + bar, ry + bar)
      if (vo > 1) continue
      // how far across the bar (0 at the glass, 1 at the outside)
      const f = clamp((Math.pow(vi, 1 / P) - 1) / ((rx + bar) / rx - 1), 0, 1)
      const part = (Math.atan2(dy / ry, dx / rx) / Math.PI) * SECTIONS
      const sec = Math.floor(part)
      const along = part - sec
      const n = hash(x * 131 + y * 977)
      const seam = along < 0.035 || along > 0.965
      // a round bar: bright where it turns to the light, dark underneath
      let col
      if (seam) col = B[0]
      else if (f < 0.08) col = B[2]
      else if (f < 0.2) col = B[6]
      else if (f < 0.34) col = B[5]
      else if (f < 0.66) col = n < 14 ? B[3] : B[4]
      else if (f < 0.86) col = B[2]
      else col = B[0]
      // paint, chipped at the edges and seams
      if (!seam && PAINTED.indexOf(sec) >= 0 && f > 0.14 && f < 0.86) {
        const edge = Math.min(along, 1 - along) * 9 + Math.min(f - 0.14, 0.86 - f) * 5
        if (n > 70 - edge * 150) col = f < 0.3 ? A[5] : f < 0.42 ? A[4] : f < 0.68 ? A[3] : A[2]
      } else if (!seam && f > 0.24 && f < 0.8 && n > 249) {
        col = A[2] // a fleck of old paint
      }
      cv.put(x, y, col)
    }
  }
  // screws either side of every seam
  for (let i = 1; i < SECTIONS; i++) {
    for (const off of [-0.09, 0.09]) {
      const ang = ((i + off) / SECTIONS) * Math.PI
      const m = 1 + bar / (2 * rx)
      const bx = Math.round(cx + Math.sign(Math.cos(ang)) * Math.pow(Math.abs(Math.cos(ang)), 2 / P) * rx * m)
      const by = Math.round(oy - Math.pow(Math.abs(Math.sin(ang)), 2 / P) * ry * m)
      if (cv.get(bx, by) !== 0) cv.bolt(bx - 1, by - 1, B[7], B[0])
    }
  }
  // lamp housing at the top of the hoop
  {
    const ty = Math.round(oy - ry - bar)
    const w = R(26)
    for (let y = -pad; y < R(21); y++) {
      const inset = Math.max(0, Math.round(y * 0.45))
      cv.box(cx - w + inset, ty + y, cx + w - inset, ty + y + 1, y < 2 ? B[5] : y > R(21) - 3 ? B[1] : B[3])
      cv.put(cx - w + inset, ty + y, B[0])
      cv.put(cx + w - inset - 1, ty + y, B[0])
    }
    cv.box(cx - R(14), ty + R(7), cx + R(14), ty + R(13), B[0])
    cv.box(cx - R(12), ty + R(8), cx + R(12), ty + R(12), A[4])
    cv.box(cx - R(12), ty + R(8), cx + R(12), ty + R(9), A[5])
    cv.bolt(cx - R(21), ty + R(5), B[7], B[0])
    cv.bolt(cx + R(19), ty + R(5), B[7], B[0])
  }
  // latches on either side
  for (const side of [-1, 1]) {
    const ly = Math.round(118 * s)
    const hw = rx * Math.pow(1 - Math.pow((oy - ly) / ry, P), 1 / P)
    const lx = Math.round(cx + side * (hw + bar * 0.35))
    cv.box(lx - R(5), ly - R(9), lx + R(5), ly + R(9), B[0])
    cv.box(lx - R(4), ly - R(8), lx + R(4), ly + R(8), A[3])
    cv.box(lx - R(4), ly - R(8), lx + R(4), ly - R(6), A[5])
    cv.box(lx - R(4), ly + R(5), lx + R(4), ly + R(8), A[2])
    cv.bolt(lx - 1, ly - 1, B[7], B[0])
  }
  // glints on the glass: diagonal streaks inside the hoop and out towards the corners
  for (const side of [-1, 1]) {
    for (const [u0, v0, u1, v1, wide] of [[-152, 66, -124, 38, 3], [-141, 72, -127, 58, 2], [-190, 40, -170, 20, 3], [-197, 54, -184, 41, 2], [-178, 44, -172, 38, 1]]) {
      const n = Math.max(1, Math.round(Math.abs(u1 - u0) * s))
      for (let i = 0; i <= n; i++) {
        for (let k = 0; k < Math.max(1, Math.round(wide * s)); k++) {
          const x = Math.round(cx + side * (u0 + ((u1 - u0) * i) / n) * s) + k * side
          const y = Math.round((v0 + ((v1 - v0) * i) / n) * s) + k
          if (cv.get(x, y) !== 0) continue
          // solid at its core, broken at the edges and the ends
          const ends = Math.min(i, n - i) < 2
          if (k === 0 && !ends ? true : ((x + y) & 1) === 0) cv.put(x, y, GLINT)
        }
      }
    }
  }
  return cv
}
