// Lays the cockpit over the frame each frame and draws its live parts. The painted layers
// (build.js) are shifted by different amounts as the pilot's head sways with the flying (near
// things move most), with sunlight falling across them from wherever the sun is. The live
// parts — lamps, keys, screens, dials, lever, stick, and the head-up display on its own pane
// of glass — are drawn on top.

import { NEAR, Sheet, clamp, hash } from './kit.js'
import { lay } from './lay.js'
import { drawHud } from './hud.js'
import { drawInstruments } from './instruments.js'
import { drawControls } from './controls.js'

/** lays the cockpit over the frame and draws its live parts */
export function drawCockpit(fb, art, live) {
  const { W, H, s, cx } = art
  const B = art.pal.body
  const A = art.pal.hot
  const R = (v) => Math.round(v * s)
  const a = clamp(live.inPlace, 0, 1)
  if (a <= 0) return
  const t = live.time

  // how far each layer is shifted: it slides in as the camera arrives, then sways with the head
  const hx = live.headX * s
  const hy = live.headY * s
  const away = 1 - a
  // (the slide keeps its fraction of a pixel, f, so the layers glide rather than step)
  const off = (near, slide) => {
    const whole = Math.floor(slide)
    return {
      x: -clamp(Math.round(hx * near), -art.pad, art.pad),
      y: -clamp(Math.round(hy * near), -art.pad, art.pad) + whole,
      f: slide - whole,
    }
  }
  const deckSlide = away * (H - art.deckTop + 8) * 1.5
  const oCanopy = off(NEAR.canopy, -away * H * 0.62)
  const oGlass = off(NEAR.glass, away * (H - art.panelTop + 8))
  const oPanel = off(NEAR.panel, away * (H - art.panelTop + 8))
  const oDeck = off(NEAR.deck, deckSlide)
  const oLever = off(NEAR.lever, deckSlide)
  const oStick = off(NEAR.stick, deckSlide)
  const oRear = off(NEAR.rear, -away * H * 0.9)

  // sunlight: a slanted band that crosses the cockpit as the jet turns to and from the sun
  let light = null
  if (live.sunPower > 0.02 && live.sunReach > 0.02) {
    // light from the right lands on the left, and leans the way it is travelling
    light = {
      x: cx - live.sunSide * R(176),
      slope: clamp(Math.tan(live.roll) * 0.9 - live.sunSide * 0.6, -2.4, 2.4),
      half: R(78),
      k: Math.round(58 * live.sunPower * live.sunReach),
      col: live.sunColor,
      y0: art.panelTop,
    }
  }

  // (the hoop is further from the light's path, so it catches less of it)
  const canopyLight = light ? { ...light, k: light.k >> 1 } : null
  lay(fb, art, art.canopy, oCanopy.x, oCanopy.y, oCanopy.f, -art.pad, H + art.pad, canopyLight)
  drawHud(fb, art, live, oGlass.x, oGlass.y)
  lay(fb, art, art.panel, oPanel.x, oPanel.y, oPanel.f, art.panelTop, H + art.pad, light)

  const v = new Sheet(fb, W, H)
  v.ox = oPanel.x
  v.oy = oPanel.y

  // lamp strip: two steady, one winking; all on when the thrusters are open
  for (let i = 0; i < art.lamps.length; i++) {
    const r = art.lamps[i]
    const on = live.boost > 0.25 || i < 2 || (i === 2 && ((t * 2) | 0) % 2 === 0) || (i === 4 && hash(((t * 3) | 0) * 7) > 200)
    if (!on) continue
    v.box(r.x, r.y, r.x + r.w, r.y + r.h, A[4])
    v.box(r.x, r.y, r.x + r.w, r.y + 1, A[5])
  }
  for (let i = 0; i < art.panelKeys.length; i++) {
    const r = art.panelKeys[i]
    if (hash(i * 53 + ((t * (0.7 + i * 0.23)) | 0)) > 150) continue
    v.box(r.x, r.y, r.x + r.w, r.y + r.h, B[3])
  }

  drawInstruments(v, art, live)

  // ── the nearer layer: consoles and side walls, then the lever and the stick in front of them
  lay(fb, art, art.deck, oDeck.x, oDeck.y, oDeck.f, 0, H + art.pad, light)
  v.ox = oDeck.x
  v.oy = oDeck.y
  for (let i = 0; i < art.deckKeys.length; i++) {
    const r = art.deckKeys[i]
    if (hash(i * 91 + ((t * (0.9 + i * 0.31)) | 0)) > 150) continue
    v.box(r.x, r.y, r.x + r.w, r.y + r.h, B[3])
  }

  drawControls(v, art, live, oLever, oStick)

  // the frame behind your head, nearest of all
  lay(fb, art, art.rear, oRear.x, oRear.y, oRear.f, -art.pad, art.rearBottom + 1, null)
}
