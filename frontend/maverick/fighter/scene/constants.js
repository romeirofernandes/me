// Fixed sizes and tuning numbers shared by the scene modules: the wrapping world and cloud
// maps, the jet's pivot and engine points (from the voxel model), trails, smoke, fog and views.

export const N = 2048 // world size (wraps)
export const NM = N - 1
export const NSHIFT = 11

export const NC = 1024 // cloud map size (wraps)
export const NCM = NC - 1
export const NCSHIFT = 10
export const CK = 8 // cloud stack height
export const CLOUD_ALT = 40

// Anchor coordinates in pixels on the jet model.
export const PIV_K = 25.30 // pivot along the fuselage
export const PIV_Y = 5 // pivot slice (wing level)
export const ENGINE_A = 1.96 // engines, px off the centre line
export const ENGINE_Y = 4.10 // engine centre height
export const ENGINE_R = 1.63
export const NOZZLE_K = 43.6
export const WINGTIP_A = 15.5
export const WINGTIP_K = 33
export const WINGTIP_Y = 4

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
