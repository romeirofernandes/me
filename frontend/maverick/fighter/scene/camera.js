// The one camera behind all three views. Overhead, chase and cockpit are poses; the frame is
// a blend of them that glides from one to the next. updateView() turns the blend into the
// projection the painters use, stepCamera() follows the jet, and project() places a world point.

import { JET_W, JET_L } from "../jet-model.js"
import { CLOUD_ALT, COCKPIT_EYE, COCKPIT_LOOK, ZTOP } from "./constants.js"
import { clamp, wrapAngle } from "./math.js"

export function createCamera(state, { jetSize, spinOf, groundAt }) {
  /** 0..1: how far the cockpit has slid into place round the camera */
  function cockpitIn() {
    const u = clamp((state.vK - 0.16) / 0.84, 0, 1)
    return u * u * u * (u * (u * 6 - 15) + 10)
  }

  function updateView() {
    const sc = jetSize()
    const lead = state.jets[0]
    const top = 1 - state.vC - state.vK
    state.vCx = state.W >> 1
    state.cam.x = state.follow.x
    state.cam.y = state.follow.y
    state.cam.alt = state.follow.alt
    if ((state.vC === 0 && state.vK === 0) || !lead) {
      // the plain overhead view, exactly
      state.vQ = 0
      state.vTan = 1
      state.vLean = 1
      state.vS = state.groundZoom
      state.vCy = state.H >> 1
      state.vSteerY = state.vCy
      state.vRoll = 0
      state.jetFade = 1
      state.vYaw = state.cam.yaw
    } else {
      // Each view is a camera pose; the frame shows a blend of the three.
      // chase: behind the jet (under boost it closes in a little, which widens the view)
      const dist = clamp(state.p.chaseDistance, 1, 8) * JET_L * sc * (1 - 0.16 * state.boost)
      const zoom = Math.max(1, (clamp(state.p.chaseSize, 0.05, 0.6) * state.W) / (JET_W * sc))
      // cockpit: at the pilot's eyes, looking at a point ahead of the nose
      const focalIn = state.W * 0.6 * (1 - 0.1 * state.boost)
      const ahead = COCKPIT_LOOK * state.vK
      const sn = Math.sin(lead.yaw)
      const cs = Math.cos(lead.yaw)
      state.cam.x += (lead.x + sn * ahead - state.follow.x) * state.vK
      state.cam.y += (lead.y - cs * ahead - state.follow.y) * state.vK
      state.cam.alt += (lead.z + COCKPIT_EYE * sc - state.follow.alt) * state.vK
      state.vQ = state.vC / dist + state.vK / COCKPIT_LOOK
      state.vS = Math.exp(state.vC * Math.log(zoom) + state.vK * Math.log(focalIn / COCKPIT_LOOK))
      // how steeply it looks down: 45° overhead, the chase angle behind, level in the cockpit.
      // The chase camera drops behind the jet as it climbs and rises over it as it dives, and
      // camFix lifts or lowers it to stay clear of the hills and out of the cloud layer.
      const angle = (45 * top + clamp(state.p.chaseAngle, 2, 40) * state.vC) * (Math.PI / 180)
      state.vLean = Math.tan(angle) - 0.5 * state.climbTilt * state.vC
      const free = 1 - state.vK
      state.vTan = Math.max(state.vLean + state.camFix * state.vQ * free, (state.camFloor - state.cam.alt) * state.vQ * free, (2 - state.cam.alt) * state.vQ)
      // where the jet (or, in the cockpit, the horizon) sits in the frame; a climb drops the horizon
      const focal = state.vS / state.vQ
      const cyChase = (state.H >> 1) + state.H * (0.14 - 0.03 * state.boost)
      const cyIn = state.pivotY + focal * Math.tan(clamp(lead.pitch * 0.8, -0.6, 0.6))
      state.vCy = top * (state.H >> 1) + state.vC * cyChase + state.vK * cyIn
      state.vSteerY = top * (state.H >> 1) + state.vC * cyChase + state.vK * state.H * 0.34
      // in the cockpit the view rolls and turns exactly with the jet
      // (a full roll is followed either all the way round or not at all, so it always ends level)
      state.vRoll = lead.roll * state.vK + spinOf(lead) * state.camSpin
      const behind = state.cam.yaw + state.yawDiff
      state.vYaw = state.cam.yaw + state.yawDiff * (state.vC + state.vK) + wrapAngle(-lead.yaw - behind) * state.vK
      // the jet fades away as the camera moves into it
      const f = clamp((state.vK - 0.12) / 0.4, 0, 1)
      state.jetFade = 1 - f * f * (3 - 2 * f)
    }
    if(state.vC>0 || state.vK>0)state.vS *= state.groundZoom
    state.vCos = Math.cos(state.vYaw)
    state.vSin = Math.sin(state.vYaw)
  }

  function stepCamera(lead, dt) {
    // the view weights glide to their goals (three soft stages each)
    const goC = state.viewTarget === 1 ? 1 : 0
    const goK = state.viewTarget === 2 ? 1 : 0
    const ease = 1 - Math.exp((-dt * 7.6) / clamp(state.p.transition, 0.2, 8))
    let settled = true
    for (let i = 0; i < 3; i++) {
      state.wChase[i] += ((i === 0 ? goC : state.wChase[i - 1]) - state.wChase[i]) * ease
      state.wCock[i] += ((i === 0 ? goK : state.wCock[i - 1]) - state.wCock[i]) * ease
      if (Math.abs(state.wChase[i] - goC) > 0.0004 || Math.abs(state.wCock[i] - goK) > 0.0004) settled = false
    }
    if (settled) {
      state.wChase.fill(goC)
      state.wCock.fill(goK)
    }
    state.vC = state.wChase[2]
    state.vK = state.wCock[2]

    // camera: ahead of the leader, turning part of the way with it
    const look = (22 + 16 * state.boost) * (1 - state.vC - state.vK)
    const tx = lead.x + Math.sin(lead.yaw) * look
    const ty = lead.y - Math.cos(lead.yaw) * look
    const kc = 1 - Math.exp(-dt * 3.5)
    state.follow.x += lead.vx * dt + (tx - (state.follow.x + lead.vx * dt)) * kc
    state.follow.y += lead.vy * dt + (ty - (state.follow.y + lead.vy * dt)) * kc
    state.cam.yaw += (-lead.yaw * clamp(state.p.cameraFollow, 0, 1) - state.cam.yaw) * (1 - Math.exp(-dt * 1.6))
    state.follow.alt += (lead.z - state.follow.alt) * (1 - Math.exp(-dt * 3))
    // the chase camera keeps clear of the hills behind the jet, and stays out of the cloud
    // layer: under it while the jet is low, over it otherwise
    let fix = 0
    state.camFloor = 0
    if (state.vC > 0.3 && state.vQ > 1e-4) {
      const back = 1 / state.vQ
      const gx = state.cam.x + state.vSin * back
      const gy = state.cam.y + state.vCos * back
      let top = 0
      for (let iy = -1; iy <= 1; iy++) for (let ix = -1; ix <= 1; ix++) top = Math.max(top, groundAt(gx + ix * 9, gy + iy * 9))
      state.camFloor = top + 5
      const nominal = state.follow.alt + state.vLean * back
      let want = Math.max(nominal, state.camFloor)
      if (want > CLOUD_ALT - 3 && want < ZTOP + 3) want = lead.z < CLOUD_ALT - 8 ? Math.max(state.camFloor, CLOUD_ALT - 3) : ZTOP + 3
      fix = want - nominal
    }
    state.camFix += (fix - state.camFix) * (1 - Math.exp(-dt * 7))
    // the chase camera sits behind the jet and swings round a beat late in turns
    state.chaseYaw += (-lead.yaw - state.chaseYaw) * (1 - Math.exp(-dt * 3.4))
    const raw = state.chaseYaw - state.cam.yaw
    if (state.vC === 0 && state.vK === 0) state.yawDiff = wrapAngle(raw)
    else state.yawDiff += wrapAngle(raw - state.yawDiff)
    updateView()
  }

  /** on to the next view: overhead → behind the jet → cockpit → overhead */
  function toggleView(immediate = false) {
    state.viewTarget = (state.viewTarget + 1) % 3
    if (immediate) {
      state.wChase.fill(state.viewTarget === 1 ? 1 : 0)
      state.wCock.fill(state.viewTarget === 2 ? 1 : 0)
      state.vC = state.wChase[2]
      state.vK = state.wCock[2]
    }
  }

  // ── drawing
  //
  // One camera covers both views. A world point lands on screen at
  //   scale = S / (1 + q·depth)     x = Cx + scale·across     y = Cy − scale·(height + slope·depth)
  // With q = 0 this is the flat sprite-stack view: every layer is drawn one pixel above the last.
  // Raising q brings the camera in behind the jet: far things shrink and a horizon appears.
  // Switching views only slides q, the slope, the scale and the heading, so there is no cut.

  /** world point → screen (prX, prY) and its scale (prM); false when it is behind the camera */
  function project(x, y, z) {
    const dx = x - state.cam.x
    const dy = y - state.cam.y
    const depth = -(dx * state.vSin + dy * state.vCos)
    const den = 1 + state.vQ * depth
    if (den < 0.12) return false
    state.prV = depth
    state.prM = state.vS / den
    state.prX = state.vCx + state.prM * (dx * state.vCos - dy * state.vSin)
    state.prY = state.vCy - state.prM * (z - state.cam.alt + state.vTan * depth)
    return true
  }

  return { cockpitIn, updateView, stepCamera, toggleView, project }
}
