// Composites one painted cockpit layer over the frame: shifted with the head, gliding by
// fractions of a pixel while it slides into place, and lit where the sunlight band falls.

import { BAYER, mix } from './kit.js'

/**
 * Lays a layer over the frame, shifted by (dx, dy + fy): fy is the part of a pixel left over
 * while the layer is sliding, so it glides instead of stepping. Where the sun reaches it, it
 * is lit: the light falls in a slanted band with broken edges, crossed by the hoop's shadow.
 */
export function lay(fb, art, src, dx, dy, fy, top, bottom, light) {
  const { W, H, aw, ah, pad } = art
  const w1 = fy > 0.004 ? Math.round(fy * 256) : 0 // how much of the row above shows in each row
  const y0 = Math.max(0, top + dy)
  const y1 = Math.min(H, bottom + dy + (w1 > 0 ? 1 : 0))
  for (let ty = y0; ty < y1; ty++) {
    const sy = ty - dy + pad
    if (sy < 0 || sy > ah || (sy === ah && w1 === 0)) continue
    let i = sy * aw + pad - dx
    let o = ty * W
    if (!light && w1 === 0) {
      for (let x = 0; x < W; x++, o++, i++) {
        const c = src[i]
        if (c !== 0) fb[o] = c
      }
      continue
    }
    const here = sy < ah
    const above = w1 > 0 && sy > 0
    let xa = 0
    let xb = 0
    let sh0 = 0
    let sh1 = 0
    if (light) {
      const mid = light.x + (ty - light.y0) * light.slope
      xa = mid - light.half
      xb = mid + light.half
      sh0 = mid - light.half * 0.22
      sh1 = mid + light.half * 0.02
    }
    for (let x = 0; x < W; x++, o++, i++) {
      let c = here ? src[i] : 0
      let cover = 256
      if (w1 > 0) {
        const up = above ? src[i - aw] : 0
        if (up !== c) {
          if (up === 0) cover = 256 - w1
          else if (c === 0) { c = up; cover = w1 }
          else c = mix(c, up, w1)
        }
      }
      if (c === 0) continue
      if (light && x >= xa && x < xb && !(x >= sh0 && x < sh1)) {
        // ragged edges, so the light does not end in a ruled line
        const e = Math.min(x - xa, xb - x)
        if (e >= 4 || BAYER[((ty & 3) << 2) | (x & 3)] <= e * 4) c = mix(c, light.col, light.k)
      }
      fb[o] = cover === 256 ? c : mix(fb[o], c, cover)
    }
  }
}
