// The two things the pilot holds, drawn nearest of all on the deck side: the throttle, whose
// handle rides up its rails with the thrust, and the stick, leaning with the turn and climb.

import { BLACK, WHITE, clamp } from './kit.js'

/** draws the throttle and the stick on v, each shifted by its own sway offset */
export function drawControls(v, art, live, oLever, oStick) {
  const { H, s } = art
  const B = art.pal.body
  const A = art.pal.hot
  const R = (val) => Math.round(val * s)

  // throttle: the handle rides up its rails as the thrusters open
  {
    v.ox = oLever.x
    v.oy = oLever.y
    const th = art.throttle
    const hyy = Math.round(th.y1 - (th.y1 - th.y0) * clamp(0.18 + 0.82 * live.boost, 0, 1))
    const x0 = th.x - R(11)
    const x1 = th.x + th.w - R(6)
    v.box(th.x - R(7), hyy + R(5), th.x - R(4), H + 12, B[5])
    v.box(th.x - R(4), hyy + R(5), th.x - R(3), H + 12, B[1])
    v.box(th.x + R(10), hyy + R(5), th.x + R(13), H + 12, B[5])
    v.box(th.x + R(13), hyy + R(5), th.x + R(14), H + 12, B[1])
    // its shadow on the quadrant, then the grip: a rounded bar, bright on top
    v.box(x0 + R(3), hyy + R(9), x1 + R(3), hyy + R(12), BLACK)
    v.box(x0 - 1, hyy - 1, x1 + 1, hyy + R(9) + 1, B[0])
    v.box(x0, hyy, x1, hyy + R(9), A[3])
    v.box(x0, hyy, x1, hyy + Math.max(1, R(1.5)), A[4])
    v.box(x0 + 1, hyy + 1, x1 - 1, hyy + Math.max(2, R(3)), A[5])
    v.box(x0, hyy + R(6), x1, hyy + R(9), A[2])
    v.box(x0, hyy + R(8), x1, hyy + R(9), A[1])
    v.box(x1 - R(5), hyy + 1, x1 - R(4), hyy + R(8), A[2])
  }

  // stick: the nearest thing on the panel side, standing up in front of the instruments.
  // It leans with the turn and the climb, pivoting far below the frame.
  {
    v.ox = oStick.x
    v.oy = oStick.y
    const topY = art.stick.y - Math.round(clamp(live.climb, -1, 1) * R(3))
    const lean = clamp(live.turn, -1, 1) * R(9)
    const reach = H + R(40) - topY
    const headH = Math.max(7, R(14))
    const gripH = Math.max(8, R(17))
    const fold = Math.max(3, R(5))
    const bottom = H + art.pad
    // its shadow, thrown down and to the right on to the consoles
    for (let y = topY + R(4); y < bottom; y++) {
      const x = Math.round(art.stick.x + lean * (1 - (y - topY) / reach)) + R(5)
      const d = y - topY
      const hw = d < headH ? R(12) : d < headH + gripH ? R(8) : R(12) + Math.floor((d - headH - gripH) / fold) * R(3)
      for (let i = -hw; i <= hw; i++) if (((x + i + y) & 1) === 0) v.tint(x + i, y + R(3), BLACK, 150)
    }
    for (let y = topY; y < bottom; y++) {
      const d = y - topY
      const x = Math.round(art.stick.x + lean * (1 - d / reach))
      if (d < headH) {
        // the head: a rounded block, lit along its top
        const round = d < 2 ? 2 - d : d > headH - 2 ? 1 : 0
        const hw = R(12) - round
        for (let i = -hw; i <= hw; i++) {
          const f = i / hw
          v.put(x + i, y, d === 0 ? B[5] : d < Math.max(2, R(3)) ? B[6] : d > headH - Math.max(2, R(3)) ? B[1] : f < -0.8 ? B[5] : f > 0.78 ? B[1] : f > 0.3 ? B[2] : B[3])
        }
        v.put(x - hw - 1, y, B[0])
        v.put(x + hw + 1, y, B[0])
      } else if (d < headH + gripH) {
        // the grip: a column with finger grooves, bright down its left and dark down its right
        const hw = R(8)
        const groove = (d - headH) % Math.max(3, R(4)) === Math.max(2, R(3))
        for (let i = -hw; i <= hw; i++) {
          const f = i / hw
          let col = f < -0.8 ? B[2] : f < -0.45 ? B[5] : f < -0.05 ? B[4] : f < 0.45 ? B[3] : f < 0.8 ? B[1] : B[0]
          if (groove) col = f < -0.05 ? B[2] : B[0]
          v.put(x + i, y, col)
        }
        v.put(x - hw - 1, y, B[0])
        v.put(x + hw + 1, y, B[0])
        if (d === headH) for (let i = -hw; i <= hw; i++) v.put(x + i, y, B[0]) // under the head
      } else {
        // the rubber boot: folds that widen towards the floor
        const n = Math.floor((d - headH - gripH) / fold)
        const within = (d - headH - gripH) % fold
        const hw = R(12) + n * R(3) - (within === 0 ? 1 : 0)
        for (let i = -hw; i <= hw; i++) {
          const f = i / hw
          v.put(x + i, y, within === 0 ? (f < 0.2 ? B[4] : B[2]) : within === fold - 1 ? B[0] : f < -0.55 ? B[2] : f > 0.5 ? B[0] : B[1])
        }
        v.put(x - hw - 1, y, B[0])
        v.put(x + hw + 1, y, B[0])
      }
    }
    // outline over the head, then its buttons: one dark, one that lights with the thrusters
    const hx0 = Math.round(art.stick.x + lean)
    v.box(hx0 - R(12) + 2, topY - 1, hx0 + R(12) - 1, topY, B[0])
    v.disc(hx0 - R(6), topY + R(7) + 1, Math.max(2, R(4.2)), B[0])
    v.disc(hx0 - R(6), topY + R(7), Math.max(2, R(3.4)), B[2])
    v.disc(hx0 - R(6) - 1, topY + R(7) - 1, Math.max(1, R(1.4)), B[6])
    v.disc(hx0 + R(6), topY + R(7) + 1, Math.max(2, R(4.2)), B[0])
    v.disc(hx0 + R(6), topY + R(7), Math.max(2, R(3.4)), live.boost > 0.3 ? A[5] : A[3])
    v.put(hx0 + R(6) - 1, topY + R(7) - 1, live.boost > 0.3 ? WHITE : A[5])
  }
}
