// Adapted from the public fighter remix by Forge · https://remix.ui8.ai/fly
// Sprite-stack fighter scene — a small software renderer.
//
// Everything is drawn into one low-resolution pixel buffer, the way the technique works:
//   · the jet is a stack of horizontal slices drawn 1 px apart, turned to any angle
//   · the islands and the clouds are stacks too (a height per ground pixel)
// The buffer is then shown scaled up with hard pixels.
//
// Two views share one camera: the overhead sprite-stack view, and a chase view from behind
// the jet. The camera slides between them, so the switch is a single continuous move.
//
// This file puts a scene together from the modules in ./scene/ (state, world, palettes,
// camera, flight, ground, rooms and the painters), draws each frame, and is the scene's API.

import { createArena } from "./scene/arena.js"
import { createCamera } from "./scene/camera.js"
import { createCockpitView } from "./scene/cockpit-view.js"
import { N, NM, NSHIFT } from "./scene/constants.js"
import { createFlight } from "./scene/flight.js"
import { createGround } from "./scene/ground.js"
import { createJetMotion } from "./scene/jet-motion.js"
import { clamp } from "./scene/math.js"
import { createEffectsPainter } from "./scene/paint-effects.js"
import { createJetPainter } from "./scene/paint-jet.js"
import { createSkyPainter } from "./scene/paint-sky.js"
import { createWorldPainter } from "./scene/paint-world.js"
import { rebuildPalettes } from "./scene/palettes.js"
import { createState, viewIndex } from "./scene/state.js"
import { buildWorld } from "./scene/terrain.js"

export { DEFAULT_PARAMS } from "./scene/params.js"

export function createScene(initial, decorateWorld, sound = () => {}) {
  const state = createState(initial)
  const motion = createJetMotion(state)
  const camera = createCamera(state, motion)
  const { updateView, stepCamera, toggleView, project } = camera
  const { turnSheet, cockpitArt, drawCockpitView } = createCockpitView(state, camera)
  const { landAt, stepGround, takeOff, groundAction, nearJet, recoverAt } = createGround(state, { sound, updateView, ...motion })
  const {
    resetFlight, syncWingmen, pointerMove, pointerLeave, press, release, setKeys, startRoll, fire, step,
  } = createFlight(state, {
    sound, buildWorld: () => buildWorld(state, decorateWorld), cockpitArt, stepGround, stepCamera, project, ...motion,
  })
  const { arenaFrame, trace, screenPoint, drawArenaEffects } = createArena(state, { sound, stepCamera, project, ...motion })
  const drawWorld = createWorldPainter(state, motion)
  const drawSky = createSkyPainter(state)
  const { drawTrails, drawSmoke, drawShots, drawWalker } = createEffectsPainter(state, { project, groundAt: motion.groundAt })
  const drawJet = createJetPainter(state, motion)

  rebuildPalettes(state)
  buildWorld(state, decorateWorld)
  resetFlight()
  syncWingmen()

  function setParams(next) {
    const prev = state.p
    state.p = { ...next }
    if (prev.seed !== state.p.seed) { state.worldDirty = 0.2; state.reseat = true }
    if (prev.land !== state.p.land) state.worldDirty = 0.2
    if (
      prev.timeOfDay !== state.p.timeOfDay || prev.bodyColor !== state.p.bodyColor ||
      prev.accentColor !== state.p.accentColor || prev.canopyColor !== state.p.canopyColor
    ) rebuildPalettes(state)
    if (prev.intro !== state.p.intro && state.p.intro) { state.introT = 0; state.burn = 0 }
    if (prev.view !== state.p.view) state.viewTarget = viewIndex(state.p.view)
    syncWingmen()
  }

  function resize(w, h) {
    state.W = Math.max(8, w | 0)
    state.H = Math.max(8, h | 0)
    const buf = new ArrayBuffer(state.W * state.H * 4)
    state.fb = new Uint32Array(buf)
    state.bytes = new Uint8ClampedArray(buf)
    state.jetMask = new Uint8Array(state.W * state.H)
    state.colY = new Int32Array(state.W)
    state.zbuf = new Float32Array(state.W * state.H)
    // the square sheet reaches every corner of the frame however far the view is rolled
    state.pivotY = Math.round(state.H * 0.34)
    state.cockpit = null
    state.cockpitDue = 0.3
    const tall = Math.max(state.pivotY, state.H - state.pivotY)
    state.sheetSide = (Math.ceil(Math.sqrt((state.W / 2) * (state.W / 2) + tall * tall)) + 2) * 2
    state.sheet = new Uint32Array(state.sheetSide * state.sheetSide)
    state.sheetMask = new Uint8Array(state.sheetSide * state.sheetSide)
    state.sheetColY = new Int32Array(state.sheetSide)
    state.sheetZ = new Float32Array(state.sheetSide * state.sheetSide)
    state.backdrop = new Uint32Array(state.W * state.H)
    state.sheetBackdrop = new Uint32Array(state.sheetSide * state.sheetSide)
    updateView()
  }

  function render() {
    if (state.W === 0) return state.bytes
    updateView()
    state.frameH = state.H
    // in the cockpit the view rolls with the jet, so the world goes onto the square sheet first
    const rolled = state.vK > 0 || state.vRoll !== 0
    const w0 = state.W
    const h0 = state.H
    const f0 = state.fb
    const c0 = state.colY
    const m0 = state.jetMask
    const z0 = state.zbuf
    const b0 = state.backdrop
    const y0 = state.vCy
    if (rolled) {
      state.W = state.sheetSide
      state.H = state.sheetSide
      state.fb = state.sheet
      state.colY = state.sheetColY
      state.jetMask = state.sheetMask
      state.zbuf = state.sheetZ
      state.backdrop = state.sheetBackdrop
      const half = state.sheetSide >> 1
      state.vCx = half
      state.vCy = half + (y0 - state.pivotY)
      // only the part of the sheet the turned frame can see is drawn
      const c = Math.abs(Math.cos(state.vRoll))
      const s = Math.abs(Math.sin(state.vRoll))
      state.colLo = Math.max(0, half - Math.ceil(c * (w0 / 2) + s * Math.max(state.pivotY, h0 - state.pivotY)) - 2)
      state.colHi = Math.min(state.sheetSide, half + Math.ceil(c * (w0 / 2) + s * Math.max(state.pivotY, h0 - state.pivotY)) + 2)
      state.rowLo = Math.max(0, half - Math.ceil(c * state.pivotY + s * (w0 / 2)) - 2)
      state.rowHi = Math.min(state.sheetSide, half + Math.ceil(c * (h0 - state.pivotY) + s * (w0 / 2)) + 2)
    } else {
      state.colLo = 0
      state.colHi = state.W
      state.rowLo = 0
      state.rowHi = state.H
    }
    drawWorld()
    drawSky()
    drawTrails()
    drawSmoke()
    drawShots()
    // far jets first
    const order = state.jets.map((j, i) => ({ i, d: (j.x - state.cam.x) * state.vSin + (j.y - state.cam.y) * state.vCos }))
    order.sort((a, b) => a.d - b.d)
    for (const e of order) drawJet(state.jets[e.i], e.i)
    drawWalker()
    if (state.roomClock) drawArenaEffects()
    if (rolled) {
      state.W = w0
      state.H = h0
      state.fb = f0
      state.colY = c0
      state.jetMask = m0
      state.zbuf = z0
      state.backdrop = b0
      state.vCx = state.W >> 1
      state.vCy = y0
      turnSheet()
      drawCockpitView()
    }
    return state.bytes
  }

  return {
    setParams,
    arenaFrame, trace, screenPoint,
    fire,
    resize,
    pointerMove,
    pointerLeave,
    press,
    release,
    toggleView,
    /** a roll, as a click gives (for a game controller's button) */
    roll() { if (state.introT > 1.9) startRoll() },
    setKeys,
    step,
    render,
    landAt, takeOff, groundAction,
    recoverAt,
    get mode() { return state.mode },
    get enginePower() {
      if (state.jets[0].wrecking) return 0
      const onFinal = state.mode === 'landing' && state.approach.distance < state.approach.path.touchdown
      if (state.mode !== 'flight' && state.mode !== 'departing' && !onFinal) return 0
      return clamp(state.speedNow / (state.p.speed * 1.8), 0, 1)
    },
    get readyToLand() { return state.mode==='flight' && state.introT>=1.9 },
    get groundPosition() { return state.walker },
    get atDesk() { return state.mode === 'walking' && Math.hypot(state.walker.x - state.jets[0].x - 43, state.walker.y - state.jets[0].y) < 15 },
    jetMarker() {
      const j = state.jets[0]
      if (state.mode !== 'walking' || !project(j.x, j.y, j.z + 6)) return null
      return { x: state.prX / state.W, y: state.prY / state.H }
    },
    get canBoard() { return !!nearJet() },
    terrainAt(x, y) { return state.matMap[((Math.floor(y) & NM) << NSHIFT) | (Math.floor(x) & NM)] },
    get position() { return state.jets[0] },
    get worldSize() { return N },
    get width() { return state.W },
    get height() { return state.H },
    /** the view the camera is in, or heading for */
    get view() { return state.viewTarget === 2 ? 'cockpit' : state.viewTarget === 1 ? 'chase' : 'top' },
  }
}

