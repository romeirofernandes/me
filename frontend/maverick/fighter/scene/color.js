// Pixel colours are 0xAABBGGRR words in a Uint32Array. pack() builds one; the SUN_* colours are
// the light that falls into the cockpit at each time of day.

export const pack = (r, g, b) =>
  ((255 << 24) | (clamp255(b) << 16) | (clamp255(g) << 8) | clamp255(r)) >>> 0
// Blend by k/256. Smoke supplies fractional channels until the final rounding.
export function mix(bg, fg, k) {
  return mixRGB(bg, fg & 255, (fg >> 8) & 255, (fg >> 16) & 255, k)
}
export function mixRGB(bg, red, green, blue, k) {
  const r = ((bg & 255) * (256 - k) + red * k) >> 8
  const g = (((bg >> 8) & 255) * (256 - k) + green * k) >> 8
  const b = (((bg >> 16) & 255) * (256 - k) + blue * k) >> 8
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
}

// the light that falls into the cockpit
export const SUN_DAY = pack(255, 246, 222)
export const SUN_SUNSET = pack(255, 170, 92)
export const SUN_NIGHT = pack(150, 190, 255)
function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0
}
