// The live instruments on the panel, drawn each frame under their own glass: the radar (land
// round the jet, range rings, sweep and blips), the status screen (the jet from above, engine
// bars, speed and height), the attitude ball, and the four dials.

import { BLACK, CRT, EARTH, EARTH2, LAMP, SKY, SKY2, WHITE, clamp, hash, mix } from './kit.js'

/** draws the panel's instruments on v, a sheet already shifted with the panel */
export function drawInstruments(v, art, live) {
  const { s } = art
  const B = art.pal.body
  const A = art.pal.hot
  const R = (val) => Math.round(val * s)
  const t = live.time

  // a sheet of glass over a screen or dial: shaded under its rim, with a slanting reflection
  const glass = (x0, y0, w, h) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (y < 2 || x < 2) v.tint(x0 + x, y0 + y, BLACK, y < 1 || x < 1 ? 120 : 60)
        else {
          const d = x + y * 0.9 - w * 0.34
          if (d > 0 && d < w * 0.16) v.tint(x0 + x, y0 + y, WHITE, 22)
          else if (d > w * 0.24 && d < w * 0.28) v.tint(x0 + x, y0 + y, WHITE, 16)
        }
      }
    }
  }

  // radar: the ground round the jet, nose up, under range rings, with a sweep
  {
    const r = art.radar
    const mx = r.x + (r.w >> 1)
    const my = r.y + (r.h >> 1)
    const rad = Math.min(r.w, r.h) * 0.47
    const zoom = 9 / s
    const sweep = (t * 1.6) % (Math.PI * 2)
    for (let y = 0; y < r.h; y++) {
      for (let x = 0; x < r.w; x++) {
        const dx = x - (r.w >> 1)
        const dy = y - (r.h >> 1)
        const d = Math.sqrt(dx * dx + dy * dy)
        const m = live.land(dx * zoom, -dy * zoom)
        let tone = m >= 3 ? 4 : m === 2 ? 3 : m === 1 ? 1 : (y & 1) === 0 ? 0 : 1
        if (m < 2 && (dx === 0 || dy === 0)) tone = 2
        const ring = d / rad
        if (m < 3 && (Math.abs(ring - 1) < 0.5 / rad || Math.abs(ring - 0.66) < 0.5 / rad || Math.abs(ring - 0.33) < 0.5 / rad)) tone = Math.max(tone, m === 2 ? 4 : 2)
        if (d <= rad) {
          let da = sweep - Math.atan2(dx, -dy)
          da -= Math.PI * 2 * Math.floor(da / (Math.PI * 2))
          if (da < 0.12) tone = 5
          else if (da < 0.7 && tone < 5) tone++
        }
        v.put(r.x + x, r.y + y, CRT[tone])
      }
    }
    for (let i = 0; i + 1 < live.blips.length; i += 2) {
      const bx = mx + Math.round(live.blips[i] / zoom)
      const by = my - Math.round(live.blips[i + 1] / zoom)
      if (bx > r.x + 1 && bx < r.x + r.w - 2 && by > r.y + 1 && by < r.y + r.h - 2) v.box(bx, by, bx + 2, by + 2, CRT[5])
    }
    for (const [ox, oy] of [[0, -2], [0, -1], [-1, 0], [0, 0], [1, 0], [-2, 1], [2, 1]]) v.put(mx + ox, my + oy, CRT[5])
    for (let i = 0; i < 3; i++) v.box(r.x + 3, r.y + 3 + i * 3, r.x + 3 + (i === 1 ? 9 : 13), r.y + 5 + i * 3, CRT[3])
    for (let i = 0; i < 3; i++) v.box(r.x + r.w - 15, r.y + r.h - 11 + i * 3, r.x + r.w - 3, r.y + r.h - 9 + i * 3, CRT[i === 2 ? 4 : 3])
    v.box(r.x + r.w - 14, r.y + 3, r.x + r.w - 3, r.y + 5, CRT[2])
    glass(r.x, r.y, r.w, r.h)
  }

  // status screen: the jet from above, engine bars, speed and height
  {
    const r = art.status
    for (let y = 0; y < r.h; y++) v.box(r.x, r.y + y, r.x + r.w, r.y + y + 1, CRT[(y & 1) === 0 ? 0 : 1])
    const j = live.jet
    const fit = Math.min((r.h - 8) / j.h, (r.w * 0.5) / j.w)
    const jw = Math.round(j.w * fit)
    const jh = Math.round(j.h * fit)
    const jx = r.x + Math.round(r.w * 0.31) - (jw >> 1)
    const jy = r.y + ((r.h - jh) >> 1)
    const at = (xx, yy) => (xx < 0 || yy < 0 || xx >= jw || yy >= jh ? 0 : j.cells[Math.min(j.h - 1, Math.floor(yy / fit)) * j.w + Math.min(j.w - 1, Math.floor(xx / fit))])
    for (let y = 0; y < jh; y++) {
      for (let x = 0; x < jw; x++) {
        const c = at(x, y)
        if (c === 0) continue
        const rim = at(x - 1, y) === 0 || at(x + 1, y) === 0 || at(x, y - 1) === 0 || at(x, y + 1) === 0
        v.put(jx + x, jy + y, c === 2 ? (rim ? A[2] : A[3]) : c === 3 ? CRT[5] : rim ? CRT[2] : CRT[3])
      }
    }
    if (hash((t * 12) | 0) > 60) {
      v.box(jx + (jw >> 1) - 3, jy + jh, jx + (jw >> 1) - 1, jy + jh + 1 + Math.round(live.boost * 3), A[5])
      v.box(jx + (jw >> 1) + 1, jy + jh, jx + (jw >> 1) + 3, jy + jh + 1 + Math.round(live.boost * 3), A[5])
    }
    const bh = r.h - 16
    for (let e = 0; e < 2; e++) {
      const bx = r.x + Math.round(r.w * 0.66) + e * Math.max(8, R(12))
      const by = r.y + 7
      const bw = Math.max(5, R(8))
      v.box(bx - 1, by - 1, bx + bw + 1, by + bh + 1, CRT[3])
      v.box(bx, by, bx + bw, by + bh, CRT[0])
      const level = clamp(0.5 + 0.45 * live.boost + (hash(((t * 9) | 0) + e * 31) - 128) / 2600, 0, 1)
      const filled = Math.round(bh * level)
      for (let y = 0; y < filled; y++) if (y % 3 !== 2) v.box(bx + 1, by + bh - 1 - y, bx + bw - 1, by + bh - y, y > bh * 0.8 ? A[4] : CRT[4])
      v.box(bx, r.y + 2, bx + bw, r.y + 4, CRT[3])
    }
    v.text(r.x + 3, r.y + r.h - 7, String(Math.round(live.speed * 4.2)).padStart(3, '0'), CRT[4])
    v.text(r.x + 3, r.y + 3, String(Math.round(live.alt * 120)).padStart(5, '0'), CRT[4])
    glass(r.x, r.y, r.w, r.h)
  }

  // attitude ball: a sphere of sky over ground with a pitch ladder, turning with the jet
  {
    const b = art.ball
    const cr = Math.cos(live.roll)
    const sr = Math.sin(live.roll)
    const per = b.r / 34 // px per degree
    const po = clamp(live.pitch * (180 / Math.PI) * per * 0.9, -b.r * 0.85, b.r * 0.85)
    const rung = Math.max(3, Math.round(5 * per * 2) / 2)
    for (let dy = -b.r; dy <= b.r; dy++) {
      for (let dx = -b.r; dx <= b.r; dx++) {
        const d2 = dx * dx + dy * dy
        if (d2 > b.r * b.r) continue
        const bx = cr * dx - sr * dy
        const by = sr * dx + cr * dy - po
        let col = by > 0 ? (by > b.r * 0.55 ? EARTH2 : EARTH) : by < -b.r * 0.55 ? SKY : SKY2
        if (Math.abs(by) < 0.6) col = WHITE
        else {
          const k = Math.round(by / rung)
          if (k !== 0 && Math.abs(by - k * rung) < 0.55 && Math.abs(bx) < (k % 2 === 0 ? b.r * 0.34 : b.r * 0.18)) col = WHITE
          else if (Math.abs(bx) < 0.6 && Math.abs(by) < b.r * 0.7) col = WHITE
        }
        // it is round: it falls away into shade at the rim, darkest lower right,
        // and the ring above it shades its upper left edge
        const rim = d2 / (b.r * b.r)
        const fall = rim > 0.9 ? 130 : rim > 0.74 ? 80 : rim > 0.55 ? 34 : 0
        const lowerRight = (dx + dy) / (b.r * 1.4142)
        col = mix(col, BLACK, clamp(fall + Math.round(lowerRight * 46), 0, 200))
        v.put(b.x + dx, b.y + dy, col)
      }
    }
    // a highlight on the glass over it
    for (let dy = -b.r; dy < 0; dy++) {
      for (let dx = -b.r; dx < 0; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy) / b.r
        if (d > 0.5 && d < 0.72 && dx < dy * 0.4 + b.r * 0.1 && dx > dy * 2.4) v.tint(b.x + dx, b.y + dy, WHITE, 54)
      }
    }
    // the fixed aircraft mark, standing clear of the ball
    v.box(b.x - Math.round(b.r * 0.62), b.y + 1, b.x - Math.round(b.r * 0.2), b.y + 2, BLACK)
    v.box(b.x + Math.round(b.r * 0.2) + 1, b.y + 1, b.x + Math.round(b.r * 0.62) + 1, b.y + 2, BLACK)
    v.box(b.x - Math.round(b.r * 0.62), b.y, b.x - Math.round(b.r * 0.2), b.y + 1, LAMP[1])
    v.box(b.x + Math.round(b.r * 0.2) + 1, b.y, b.x + Math.round(b.r * 0.62) + 1, b.y + 1, LAMP[1])
    v.box(b.x - 1, b.y - 1, b.x + 2, b.y + 2, LAMP[1])
    v.put(b.x, b.y, LAMP[2])
  }

  // four dials: speed, height, climb, turn — needles standing off the face, glass on top
  {
    const needles = [
      -225 + clamp(live.speed / Math.max(1, live.speedMax), 0, 1) * 270,
      -225 + clamp(live.alt / Math.max(1, live.altMax), 0, 1) * 270,
      -90 + clamp(live.climb, -1, 1) * 120,
      -90 + clamp(live.turn, -1, 1) * 120,
    ]
    for (let i = 0; i < art.dials.length; i++) {
      const d = art.dials[i]
      const an = (needles[i] * Math.PI) / 180
      v.line(d.x + 1, d.y + 1, d.x + 1 + Math.cos(an) * (d.r - 4), d.y + 1 + Math.sin(an) * (d.r - 4), BLACK)
      v.line(d.x, d.y, d.x + Math.cos(an) * (d.r - 3), d.y + Math.sin(an) * (d.r - 3), A[4])
      v.line(d.x, d.y, d.x - Math.cos(an) * 2, d.y - Math.sin(an) * 2, A[2])
      v.put(d.x, d.y, B[7])
      for (let k = 0; k < 4; k++) {
        const ga = (-150 + k * 12) * (Math.PI / 180)
        v.tint(Math.round(d.x + Math.cos(ga) * (d.r - 5)), Math.round(d.y + Math.sin(ga) * (d.r - 5)), WHITE, 110)
      }
    }
  }
}
