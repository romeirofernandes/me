import { cubicBezier } from "motion/react";

export const CELL_FADE_MS = 450;
export const ROW_LEAN_MS = 12;
export const HOVER_TRANSITION = {
  duration: 0.22,
  ease: [0.4, 0, 0.2, 1] as const,
};

// Invert the reveal curve by exchanging x and y. Each column starts when
// the wavefront reaches its position, with a slight delay down each row.
const sweepEase = cubicBezier(0, 0.85, 1, 0.15);
export function waveDelay(
  column: number,
  row: number,
  columns: number,
  duration: number,
) {
  return (
    sweepEase(column / Math.max(1, columns - 1)) * duration + row * ROW_LEAN_MS
  );
}
