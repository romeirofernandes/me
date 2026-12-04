// Everything a scene remembers between frames, on one object that the scene's modules share:
// the world maps, the palettes, the frame buffers, the jet's flight, the camera and view blend,
// and the ground, room and weapon state. createScene() makes one per scene (solo and room).

import { LIVERIES } from "../../room/flight.js"
import { CK, N, NC, NSKY, SMOKE_F, SMOKE_N } from "./constants.js"
import { NMAT } from "./palettes.js"

/** the view a setting names: 0 overhead, 1 behind the jet (chase), 2 cockpit */
export const viewIndex = (v) => (v === 'cockpit' ? 2 : v === 'chase' ? 1 : 0)

export function createState(initial) {
  const p = { ...initial }
  const viewTarget = viewIndex(p.view)
  const chase = viewTarget === 1 ? 1 : 0
  const inCockpit = viewTarget === 2 ? 1 : 0
  const jetPal = new Uint32Array(96)
  const jetPalLit = new Uint32Array(96)
  const jetPalDim = new Uint32Array(96)
  return {
    p,

    // the world: a height and a material per ground pixel (terrain.js fills these)
    heightMap: new Uint8Array(N * N),
    matMap: new Uint8Array(N * N),
    cloudN: new Uint8Array(NC * NC),
    nz: new Uint8Array(256 * 256),
    spawnX: N / 2,
    spawnY: N / 2,

    // palettes (palettes.js rebuilds these when colours or the time of day change)
    jetPal,
    jetPalLit, // one tone up, for surfaces turned to the sun
    jetPalDim, // one tone down, for surfaces turned away
    ownLivery: { pal: jetPal, lit: jetPalLit, dim: jetPalDim },
    // In a room every seat flies its own livery, painted with the same lighting as the solo jet.
    liveries: LIVERIES.map(() => ({ pal: new Uint32Array(96), lit: new Uint32Array(96), dim: new Uint32Array(96) })),
    outlineCol: 0,
    topLit: new Uint32Array(NMAT),
    topShade: new Uint32Array(NMAT),
    sideLit: new Uint32Array(NMAT),
    sideShade: new Uint32Array(NMAT),
    cloudTop: new Uint32Array(CK),
    cloudSide: new Uint32Array(CK),
    flamePal: new Uint32Array(6),
    trailPal: new Uint32Array(3),
    skyPal: new Uint32Array(NSKY),
    hazeCol: 0,
    cloudUnder: 0,
    sunCol: 0,
    sunGlow: 0,
    sparkA: 0,
    sparkB: 0,
    foamCol: 0,
    sunX: 0.45,
    sunY: 0.3,

    // the frame and its buffers
    W: 0,
    H: 0,
    fb: new Uint32Array(0),
    bytes: new Uint8ClampedArray(0),
    jetMask: new Uint8Array(0),

    // flying
    time: 0,
    introT: 0,
    spreadNow: p.spread,
    holding: false,
    holdT: 0,
    pointerOn: false,
    pointerX: 0,
    pointerY: 0,
    pointerIdle: 99,
    autoStunt: 6,
    burn: 0, // afterburner, eased in after the intro
    boost: 0, // 0..1: how hard the thrusters are being pushed (hold)
    boostKey: false,
    padThrust: 0, // 0..1: how far a game controller's trigger is squeezed
    keyTurn: 0, // flying with the keys: −1 left … +1 right
    keyClimb: 0, // −1 dive … +1 climb
    keyMode: false, // the keys fly the jet until the pointer moves again
    altGoal: p.altitude, // the height the jet is heading for
    climbV: 0, // how fast it is climbing, px per second (smoothed)
    climbTilt: 0, // the jet's climb angle, which the chase camera leans with
    worldDirty: 0, // seconds until the world is rebuilt (waits for a slider to settle)
    reseat: false,
    cam: { x: 0, y: 0, yaw: 0, alt: p.altitude }, // what the view is centred on (yaw: the overhead heading)
    follow: { x: 0, y: 0, alt: p.altitude }, // the same point as it trails the jet; the cockpit locks on instead
    jets: [],
    colY: new Int32Array(0), // per screen column: the highest row the ground has reached
    zbuf: new Float32Array(0), // per pixel: how deep into the view the world is, so it can hide a jet behind it
    // the cockpit view is drawn on a larger square sheet and then turned (the horizon rolls)
    sheetSide: 0,
    sheet: new Uint32Array(0),
    sheetMask: new Uint8Array(0),
    sheetColY: new Int32Array(0),
    sheetZ: new Float32Array(0),
    pivotY: 0, // the screen row the cockpit view rolls about
    cockpit: null,
    cockpitDue: 0.3, // seconds until the cockpit is (re)painted; it is done ahead of time, never mid-move
    colLo: 0, // the columns and rows being drawn (all of them, except on the sheet)
    colHi: 0,
    rowLo: 0,
    rowHi: 0,
    frameH: 0, // height of the frame on screen (H is the sheet's while the world is drawn on it)
    backdrop: new Uint32Array(0), // what was behind a jet, kept while it fades in or out
    sheetBackdrop: new Uint32Array(0),

    // the view: 0 = overhead, 1 = behind the jet, 2 = in the cockpit, and anywhere between while it moves
    viewTarget,
    // How much of each view the camera is in. Each weight glides to its goal through three soft
    // stages, so a change starts and ends gently, goes straight from any view to any other, and
    // can be redirected half-way without a jolt.
    wChase: [chase, chase, chase],
    wCock: [inCockpit, inCockpit, inCockpit],
    vC: chase, // chase
    vK: inCockpit, // cockpit (what is left over is the overhead view)
    jetFade: 1, // how solid the leader is drawn: it fades out as the camera moves into it
    camSpin: 0, // 1 while the camera is going round with a roll that began in the cockpit
    chaseYaw: 0, // heading of the chase camera (lags the jet a little in turns)
    yawDiff: 0, // how far the chase heading is from the overhead one, kept continuous
    vQ: 0, // 1 / camera distance: 0 is the flat sprite-stack view
    vTan: 1, // how steeply the camera looks down
    vS: 1, // scale at the jet
    vCx: 0, // where the jet sits on screen
    vCy: 0,
    vCos: 1,
    vSin: 0,
    vYaw: 0,
    smoke: new Float32Array(SMOKE_N * SMOKE_F), // x, y, z, born, size, push x, push y, strength, life
    smokeHead: 0,
    smokeClock: 0,
    vRoll: 0, // the camera's roll (cockpit only)
    vSteerY: 0, // the screen row that means "hold this height" when pointing to climb or dive
    vLean: 1, // how steeply the chase camera would look down if nothing were in its way
    camFix: 0, // how far the chase camera is moved up or down to stay clear of hills and clouds, px
    camFloor: 0, // the lowest the chase camera may sit right now, px
    floorS: 0, // the lowest the jet may fly right now (the ground ahead plus clearance), smoothed
    speedNow: p.speed,
    // the pilot's head, swaying with the flying (design pixels; right and down are positive)
    headX: 0,
    headY: 0,
    headVX: 0,
    headVY: 0,

    // fire, rooms and the ground
    volleys: [],
    roomClock: 0,
    previousView: 1,
    traffic: new Map(),
    tracers: [],
    mode: 'flight',
    approach: undefined,
    walker: undefined,
    pilotArt: undefined,
    groundZoom: 1,
    exitTime: 0,
    departure: 0,

    // the last point project() placed on screen, its scale and its depth
    prX: 0,
    prY: 0,
    prM: 0,
    prV: 0,
  }
}
