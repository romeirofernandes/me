// The instrument panel layer: a hooded glare shield over an upright face carrying the lamp
// strip, two screens in thick bezels (radar and status), the attitude ball and four dials with
// push-buttons between them, all worn at the edges. Returns where the live parts go.

import { BRASS, CRT, hash } from './kit.js'

export function paintPanel(c) {
  const { W, H, s, cx, pad, R, X, B, A, layer } = c
  const pv = layer()
  const topOf = (u) => {
    const a = Math.abs(u)
    if (a <= 58) return 168
    if (a <= 74) return 168 + ((a - 58) / 16) * 11
    if (a <= 92) return 179
    if (a <= 104) return 179 - ((a - 92) / 12) * 9
    if (a <= 206) return 170 + (a - 104) * 0.02
    return 172 + ((a - 206) / 16) * 10
  }
  const G = Math.max(5, R(11)) // depth of the shelf, as seen from the seat
  let panelTop = H
  for (let x = -pad; x < W + pad; x++) {
    const u = (x - cx) / s
    if (Math.abs(u) > 232) continue
    const top = Math.round(topOf(u) * s)
    if (top < panelTop) panelTop = top
    for (let y = top; y < H + pad; y++) {
      const d = y - top
      const n = hash(x * 53 + y * 311)
      let col
      if (d < G) {
        // the top of the shelf, running away towards the glass: its far edge catches the sky
        const near = d / G
        const ray = Math.abs(u) / (15 + near * 9)
        const groove = ray - Math.floor(ray) < 0.07
        col = d === 0 ? B[6] : d === 1 ? B[4] : groove ? B[0] : near < 0.45 ? (n > 236 ? B[3] : B[2]) : B[1]
        // worn paint out at its far edge
        if (d > 0 && d < G * 0.5 && hash((x >> 3) * 7 + 5) > 208 && n > 120) col = d < 3 ? A[3] : A[2]
      } else if (d < G + 2) {
        col = d === G ? B[5] : B[3] // the rolled lip of the hood
      } else if (d < G + 4) {
        col = B[0] // its underside
      } else {
        // the upright face, in the hood's shadow at the top and darker again towards the floor
        const below = d - G - 4
        const shade = below < R(4) ? 0 : below < R(8) ? (((x + y) & 1) === 0 ? 0 : 1) : 1
        const v = y / s
        col = shade === 0 ? B[0] : v > 262 ? B[0] : v > 250 ? (((x + y) & 1) === 0 ? B[0] : B[1]) : v > 222 ? B[1] : ((x + y) & 3) === 0 ? B[1] : B[2]
        if (shade === 1 && n > 251) col = B[3]
      }
      pv.put(x, y, col)
    }
  }
  // grilles let into the shelf
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const gx = X(side * (150 + i * 5))
      pv.box(gx, R(173), gx + Math.max(1, R(2)), R(179), B[0])
    }
  }

  // lamp strip and vents on the hood of the centre console
  const lamps = []
  pv.well(X(-34), R(183), X(34), R(191), B[0], B[4], B[0])
  for (let i = 0; i < 5; i++) {
    const r = { x: X(-30 + i * 12.4), y: R(185), w: Math.max(4, R(10)), h: Math.max(3, R(5)) }
    lamps.push(r)
    pv.box(r.x, r.y, r.x + r.w, r.y + r.h, A[1])
  }
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) pv.box(X(side * (41 + i * 4)), R(184), X(side * (41 + i * 4)) + 1, R(190), B[0])

  // the two screens, sunk into thick bezels with keys along the bottom
  const panelKeys = []
  const screen = (u0) => {
    const x0 = X(u0)
    const x1 = X(u0 + 100)
    const y0 = R(193)
    const y1 = R(261)
    // the bezel stands proud of the face and throws a shadow down and to the right
    pv.box(x0 + 2, y0 + 2, x1 + 3, y1 + 3, B[0])
    pv.plate(x0, y0, x1, y1, B[3], B[6], B[1])
    pv.box(x0 + 1, y0 + 1, x1 - 1, y0 + 2, B[5])
    pv.box(x0 + 2, y0 + 2, x1 - 2, y1 - 2, B[3])
    const m = Math.max(4, R(7))
    const r = { x: x0 + m, y: y0 + m - 1, w: x1 - x0 - m * 2, h: y1 - y0 - m * 2 - R(3) }
    pv.well(r.x - 3, r.y - 3, r.x + r.w + 3, r.y + r.h + 3, B[1], B[5], B[0])
    pv.box(r.x - 1, r.y - 1, r.x + r.w + 1, r.y + r.h + 1, B[0])
    pv.box(r.x, r.y, r.x + r.w, r.y + r.h, CRT[0])
    for (const [bx, by] of [[x0 + 3, y0 + 3], [x1 - 5, y0 + 3], [x0 + 3, y1 - 5], [x1 - 5, y1 - 5]]) pv.bolt(bx, by, B[7], B[0])
    for (let i = 0; i < 6; i++) {
      const k = { x: r.x + R(4) + i * Math.round(r.w / 6.4), y: y1 - R(7), w: Math.max(3, R(7)), h: Math.max(2, R(3)) }
      pv.box(k.x, k.y + 1, k.x + k.w + 1, k.y + k.h + 1, B[0])
      pv.box(k.x, k.y, k.x + k.w, k.y + k.h, B[5])
      pv.box(k.x, k.y, k.x + k.w, k.y + 1, B[7])
      if (i === 1 || i === 4) panelKeys.push(k)
    }
    return r
  }
  const radar = screen(-206)
  const status = screen(106)

  // centre plate: the attitude ball with four small dials round it, each sunk in its own well
  pv.box(X(-100) + 2, R(193) + 2, X(100) + 3, R(262) + 3, B[0])
  pv.plate(X(-100), R(193), X(100), R(262), B[2], B[5], B[0])
  for (const [bu, bv] of [[-97, 196], [94, 196], [-97, 257], [94, 257]]) pv.bolt(X(bu), R(bv), B[7], B[0])
  const ball = { x: cx, y: R(228), r: R(25) }
  {
    const ro = ball.r + Math.max(4, R(8))
    for (let dy = -ro - 3; dy <= ro + 3; dy++) {
      for (let dx = -ro - 3; dx <= ro + 3; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy)
        if (d > ro + 3) continue
        let col
        if (d > ro + 1) {
          // shadow thrown by the raised ring
          if (dx + dy < ro * 0.4) continue
          col = B[0]
        } else if (d > ro) col = B[0]
        else if (d > ball.r + 2) {
          // the ring: a turned bevel, bright where it faces the light
          const lightSide = (-dx - dy) / (d * 1.4142 + 0.001)
          col = lightSide > 0.55 ? B[7] : lightSide > 0.1 ? B[5] : lightSide > -0.45 ? B[4] : B[2]
        } else col = B[0]
        pv.put(ball.x + dx, ball.y + dy, col)
      }
    }
    const rb = ball.r + Math.max(3, R(5))
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const bx = Math.round(ball.x + sx * rb * 0.7071)
      const by = Math.round(ball.y + sy * rb * 0.7071)
      pv.put(bx, by, BRASS[2])
      pv.put(bx + 1, by, BRASS[1])
      pv.put(bx, by + 1, BRASS[1])
      pv.put(bx + 1, by + 1, BRASS[0])
    }
    // pointer at the top, knob at the bottom
    const ph = Math.max(3, R(5))
    for (let i = 0; i < ph; i++) pv.box(ball.x - i, ball.y - ro + ph - i, ball.x + i + 1, ball.y - ro + ph - i + 1, i === 0 ? BRASS[2] : BRASS[1])
    pv.box(ball.x - R(6), ball.y + ro - R(2), ball.x + R(6) + 2, ball.y + ro + R(4), B[0])
    pv.box(ball.x - R(6), ball.y + ro - R(3), ball.x + R(6) + 1, ball.y + ro + R(3), BRASS[1])
    pv.box(ball.x - R(6), ball.y + ro - R(3), ball.x + R(6) + 1, ball.y + ro - R(2), BRASS[2])
    pv.box(ball.x - R(6), ball.y + ro + R(2), ball.x + R(6) + 1, ball.y + ro + R(3), BRASS[0])
    for (let i = -R(5); i <= R(5); i += 2) pv.put(ball.x + i, ball.y + ro, BRASS[0])
  }
  const dials = []
  for (const [du, dvv] of [[-72, 211], [-72, 246], [72, 211], [72, 246]]) {
    const d = { x: X(du), y: R(dvv), r: Math.max(6, R(12)) }
    dials.push(d)
    for (let dy = -d.r - 3; dy <= d.r + 4; dy++) {
      for (let dx = -d.r - 3; dx <= d.r + 4; dx++) {
        const dd = Math.sqrt(dx * dx + dy * dy)
        if (dd > d.r + 3.5) continue
        let col
        if (dd > d.r + 2) {
          if (dx + dy < d.r * 0.5) continue
          col = B[0] // shadow of the rim
        } else if (dd > d.r) col = -dx - dy > d.r * 0.4 ? B[7] : -dx - dy > -d.r * 0.5 ? B[5] : B[2]
        else if (dd > d.r - 1.5) col = B[0]
        // the face sits deep: the rim shades its upper left
        else col = dd > d.r - 4 && -dx - dy > d.r * 0.3 ? B[0] : B[1]
        pv.put(d.x + dx, d.y + dy, col)
      }
    }
    for (let i = 0; i < 10; i++) {
      const an = (-225 + i * 30) * (Math.PI / 180)
      pv.put(Math.round(d.x + Math.cos(an) * (d.r - 3)), Math.round(d.y + Math.sin(an) * (d.r - 3)), i > 7 ? A[4] : B[7])
    }
  }
  // push-buttons between the dials: raised, each with its own shadow
  for (const side of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 2; i++) {
        const k = { x: X(side * 72) - R(8) + i * R(9), y: R(224) + j * R(6), w: Math.max(4, R(7)), h: Math.max(3, R(5)) }
        const lit = (i + j) % 2 === 0
        pv.box(k.x - 1, k.y - 1, k.x + k.w + 2, k.y + k.h + 2, B[0])
        pv.box(k.x, k.y, k.x + k.w, k.y + k.h, lit ? A[3] : B[4])
        pv.box(k.x, k.y, k.x + k.w, k.y + 1, lit ? A[5] : B[6])
        if (lit && j === 0) panelKeys.push(k)
      }
    }
  }
  c.weather(pv, panelTop + G + R(10), 3)
  return { pv, panelTop, radar, status, ball, dials, lamps, panelKeys }
}
