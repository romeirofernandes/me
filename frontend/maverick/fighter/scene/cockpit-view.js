// The cockpit view's finishing: the world sheet turned by the roll into the frame, the cockpit
// art (painted ahead of time per size and colours), and the live instruments fed from the
// flight — radar land and blips, attitude, speed, height, head sway and sunlight.

import { buildCockpit } from "../cockpit/build.js"
import { drawCockpit } from "../cockpit/draw.js"
import { SUN_DAY, SUN_NIGHT, SUN_SUNSET } from "./color.js"
import { NM, NSHIFT } from "./constants.js"
import { jetTop } from "./jet-voxels.js"
import { clamp } from "./math.js"

export function createCockpitView(state, { cockpitIn }) {
  // ── the cockpit view
  //
  // The world is drawn on a larger square sheet and then turned, so the horizon tilts as the
  // jet banks. On top of that come the head-up display, the canopy frame and the instruments.

  /** turn the square sheet by the camera's roll into the frame */
  function turnSheet() {
    const c = Math.cos(state.vRoll)
    const s = Math.sin(state.vRoll)
    const half = state.sheetSide >> 1
    const cx = state.W >> 1
    const _fb = state.fb
    const _sh = state.sheet
    const side = state.sheetSide
    for (let y = 0; y < state.H; y++) {
      const dy = y - state.pivotY
      let sx = half - c * cx - s * dy + 0.5
      let sy = half - s * cx + c * dy + 0.5
      let o = y * state.W
      for (let x = 0; x < state.W; x++, o++, sx += c, sy += s) _fb[o] = _sh[(sy | 0) * side + (sx | 0)]
    }
  }

  // the cockpit's fixed metalwork is painted once per size and colour scheme
  function cockpitArt() {
    if (!state.cockpit || state.cockpit.W !== state.W || state.cockpit.H !== state.H) {
      const body = []
      const hot = []
      for (let t = 0; t < 9; t++) body.push(state.jetPal[1 + t])
      for (let t = 0; t < 6; t++) hot.push(state.jetPal[17 + t])
      state.cockpit = buildCockpit(state.W, state.H, { body, hot })
    }
    return state.cockpit
  }
  const radarLand = (right, ahead) => {
    const lead = state.jets[0]
    const sn = Math.sin(lead.yaw)
    const cs = Math.cos(lead.yaw)
    const m = state.matMap[((((lead.y + right * sn - ahead * cs) | 0) & NM) << NSHIFT) | (((lead.x + right * cs + ahead * sn) | 0) & NM)]
    return m >= 12 ? 3 : m >= 4 ? 2 : m >= 2 ? 1 : 0
  }
  const blips = []
  function drawCockpitView() {
    const lead = state.jets[0]
    // the panel and the hoop slide into place over the later part of the move
    const inPlace = cockpitIn()
    if (inPlace <= 0) return
    const h = clamp((state.vK - 0.72) / 0.28, 0, 1)
    const sn = Math.sin(lead.yaw)
    const cs = Math.cos(lead.yaw)
    blips.length = 0
    for (let i = 1; i < state.jets.length; i++) {
      const ex = state.jets[i].x - lead.x
      const ey = state.jets[i].y - lead.y
      blips.push(ex * cs + ey * sn, ex * sn - ey * cs)
    }
    // where the sun is from the seat: to one side or the other, ahead or behind
    const tod = state.p.timeOfDay
    const sl = Math.sqrt(state.sunX * state.sunX + state.sunY * state.sunY) || 1
    const sunFront = (-state.sunX * sn + state.sunY * cs) / sl
    const sunSide = (-state.sunX * cs - state.sunY * sn) / sl
    drawCockpit(state.fb, cockpitArt(), {
      time: state.time,
      inPlace,
      hud: h * h * (3 - 2 * h),
      roll: state.vRoll,
      pitch: lead.pitch,
      heading: lead.yaw,
      speed: state.speedNow,
      speedMax: state.p.speed * clamp(state.p.boost, 1, 4) * 1.08,
      alt: lead.z,
      altMax: Math.max(state.p.altitude, clamp(state.p.ceiling, 20, 900)),
      climb: clamp(state.climbTilt / 0.5, -1, 1),
      turn: clamp(lead.yawRate / Math.max(0.1, state.p.agility), -1, 1),
      boost: state.boost,
      pivotY: state.pivotY,
      horizonY: state.vCy,
      focal: state.vS / state.vQ,
      // the head sways with the flying, and shudders while the thrusters are open
      headX: state.headX,
      headY: state.headY + (state.boost > 0.2 ? ((((state.time * 30) | 0) & 1) - 0.5) * 1.5 * state.boost : 0),
      // light pours over the pilot's shoulder with the sun behind; the hood shades the panel with it ahead
      sunSide,
      sunReach: 0.72 - 0.28 * sunFront,
      sunColor: tod === 'sunset' ? SUN_SUNSET : tod === 'night' ? SUN_NIGHT : SUN_DAY,
      sunPower: tod === 'sunset' ? 1.1 : tod === 'night' ? 0.45 : 1,
      land: radarLand,
      blips,
      jet: jetTop,
    })
  }

  return { turnSheet, cockpitArt, drawCockpitView }
}
