// Fixed sizes and tuning numbers shared by the scene modules: the wrapping world and cloud
// maps, the jet's pivot and engine points (from the voxel model), trails, smoke, fog and views.

import {
  JET_PIVOT_K, JET_PIVOT_Y, JET_ENGINE_A, JET_ENGINE_Y, JET_ENGINE_R, JET_NOZZLE_K,
  JET_WINGTIP_A, JET_WINGTIP_K, JET_WINGTIP_Y,
} from "../jet-model.js"

export const N = 2048 // world size (wraps)
export const NM = N - 1
export const NSHIFT = 11

export const NC = 1024 // cloud map size (wraps)
export const NCM = NC - 1
export const NCSHIFT = 10
export const CK = 8 // cloud stack height
export const CLOUD_ALT = 40

export const PIV_K = JET_PIVOT_K // pivot along the fuselage
export const PIV_Y = JET_PIVOT_Y // pivot slice (wing level)
export const ENGINE_A = JET_ENGINE_A // engines, px off the centre line
export const ENGINE_Y = JET_ENGINE_Y // engine centre height
export const ENGINE_R = JET_ENGINE_R
export const NOZZLE_K = JET_NOZZLE_K
export const WINGTIP_A = JET_WINGTIP_A
export const WINGTIP_K = JET_WINGTIP_K
export const WINGTIP_Y = JET_WINGTIP_Y

export const TRAIL_N = 160
export const SMOKE_N = 96 // puffs of exhaust smoke kept alive at once
export const SMOKE_F = 9 // numbers kept per puff

export const ZTOP = CLOUD_ALT + CK // the tallest thing in the world
export const VIEW_DIST = 1500 // how far the chase view sees
export const FOG_START = 300
export const FOG_STEPS = 16 // shades of haze between here and the horizon
export const NSKY = 20 // bands in the sky gradient
export const EPS = 1e-5
export const HOLD = 0.2 // seconds: shorter is a click (roll), longer is a hold (thrusters)
export const COCKPIT_LOOK = 64 // the cockpit view is centred this far ahead of the jet, px
export const COCKPIT_EYE = 3 // the pilot's eyes, px above the jet's middle

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
