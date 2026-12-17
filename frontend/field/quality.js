// Measure sustained frame time. Ignore tab switches and shader compilation stalls.
export function renderBudget(constrained, mobile = false) {
  let level = constrained || mobile ? 1 : 2, seconds = 0, frames = 0, fast = 0;
  const tiers = [
    { pixels: mobile ? 360000 : 520000, fireSamples: 14, houseRange: 29, flora: 23, blades: 19, trees: 15, rooms: 10, shadowInterval: 1/9, mirrorInterval: 1/18 },
    { pixels: mobile ? 680000 : 980000, fireSamples: 22, houseRange: 37, flora: 32, blades: 31, trees: 22, rooms: 13, shadowInterval: 1/16, mirrorInterval: 1/30 },
    { pixels: 2100000, heatHaze: true, fireSamples: 36, houseRange: 49, flora: 43, blades: 46, trees: 31, rooms: 18, shadowInterval: 1/25, mirrorInterval: 1/60 },
  ];
  return elapsed => {
    if (elapsed > 0 && elapsed < .5) {
      seconds += elapsed;
      frames++;
    }
    if (seconds >= 2) {
      const fps = frames / seconds;
      fast = fps > 52 ? fast + 1 : 0;
      if (fps < (mobile ? 40 : 31)) level = Math.max(0, level - 1);
      if (fast >= 3) {
        level = Math.min(constrained ? 1 : 2, level + 1);
        fast = 0;
      }
      seconds = frames = 0;
    }
    return tiers[level];
  };
}
