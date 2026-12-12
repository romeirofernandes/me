// Measure sustained frame time. Ignore tab switches and shader compilation stalls.
export function renderBudget(constrained) {
  let level = constrained ? 1 : 2, seconds = 0, frames = 0, fast = 0;
  const tiers = [
    { pixels: 520000, fireSamples: 14, houseRange: 29, flora: 23, shadowInterval: 1/9, mirrorInterval: 1/18 },
    { pixels: 980000, fireSamples: 22, houseRange: 37, flora: 32, shadowInterval: 1/16, mirrorInterval: 1/30 },
    { pixels: 2100000, fireSamples: 36, houseRange: 49, flora: 43, shadowInterval: 1/25, mirrorInterval: 1/60 },
  ];
  return elapsed => {
    if (elapsed > 0 && elapsed < .5) {
      seconds += elapsed;
      frames++;
    }
    if (seconds >= 2) {
      const fps = frames / seconds;
      fast = fps > 52 ? fast + 1 : 0;
      if (fps < 31) level = Math.max(0, level - 1);
      if (fast >= 3) {
        level = Math.min(constrained ? 1 : 2, level + 1);
        fast = 0;
      }
      seconds = frames = 0;
    }
    return tiers[level];
  };
}
