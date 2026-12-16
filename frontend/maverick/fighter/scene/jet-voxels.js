// The jet model cut into the form the renderer draws: one list of voxels per horizontal slice
// (across, along and colour), the footprint used for its shadow and for walking round it, the
// first slice with anything in it (for the intro drop), and a top-down silhouette for the
// cockpit's status screen. Built once from jet-model.js; every scene shares it read-only.

import { JET_W, JET_L, JET_H, decodeJet } from "../jet-model.js"
import { PIV_K } from "./constants.js"

function sliceJet() {
  const slices = decodeJet()
  // Paint just the exposed top faces. The trim follows the moving slices
  // through a roll and uses each room pilot’s own livery.
  for (let k = 0; k < JET_L; k++) {
    for (let x = 0; x < JET_W; x++) {
      const o = k * JET_W + x
      const wing = Math.min(x, JET_W - 1 - x)
      for (let y = JET_H - 1; y >= 0; y--) {
        const layer = slices[y]
        const color = layer[o]
        if (!color) continue
        if (color >= 33 && color <= 38 && x === 15 && k >= 12 && k <= 15) layer[o] = 38
        if (color > 1 && color <= 9) {
          if (wing >= 4 && wing <= 10 && k + wing === 34) layer[o] = 8
          if (wing >= 4 && wing <= 10 && k + wing === 35) layer[o] = 20
          if (wing >= 5 && wing <= 9 && k === 32) layer[o] = 3
          if (wing === 12 && k >= 22 && k < 27) layer[o] = k % 2 ? 3 : 6
          if (wing >= 16 && k === 8) layer[o] = 21
        }
        break
      }
    }
  }
  const sliceA = []
  const sliceB = []
  const sliceC = []
  const shadowMask = new Uint8Array(JET_W * JET_L)
  let firstSlice = JET_H
  for (let y = 0; y < JET_H; y++) {
    const s = slices[y]
    let n = 0
    for (let o = 0; o < s.length; o++) if (s[o]) n++
    const a = new Float32Array(n)
    const b = new Float32Array(n)
    const c = new Uint8Array(n)
    let j = 0
    for (let k = 0; k < JET_L; k++) {
      for (let i = 0; i < JET_W; i++) {
        const v = s[k * JET_W + i]
        if (!v) continue
        a[j] = i - (JET_W - 1) / 2
        b[j] = PIV_K - k
        c[j] = v
        j++
        shadowMask[k * JET_W + i] = 1
      }
    }
    if (n && y < firstSlice) firstSlice = y
    sliceA.push(a)
    sliceB.push(b)
    sliceC.push(c)
  }

  // the jet from above, for the cockpit's status screen: 0 empty, 1 body, 2 paint, 3 glass
  const jetTop = { w: JET_W, h: JET_L, cells: new Uint8Array(JET_W * JET_L) }
  for (let y = JET_H - 1; y >= 0; y--) {
    for (let o = 0; o < JET_W * JET_L; o++) {
      const v = slices[y][o]
      if (v && jetTop.cells[o] === 0) jetTop.cells[o] = 1 + Math.min(2, (v - 1) >> 4)
    }
  }
  return { sliceA, sliceB, sliceC, shadowMask, firstSlice, jetTop }
}

export const { sliceA, sliceB, sliceC, shadowMask, firstSlice, jetTop } = sliceJet()
