// Pixel colours are 0xAABBGGRR words in a Uint32Array. pack() builds one; the SUN_* colours are
// the light that falls into the cockpit at each time of day.

export const pack = (r, g, b) =>
  ((255 << 24) | (clamp255(b) << 16) | (clamp255(g) << 8) | clamp255(r)) >>> 0
// the light that falls into the cockpit
export const SUN_DAY = pack(255, 246, 222)
export const SUN_SUNSET = pack(255, 170, 92)
export const SUN_NIGHT = pack(150, 190, 255)
function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0
}
