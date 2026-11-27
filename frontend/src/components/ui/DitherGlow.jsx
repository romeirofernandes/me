import { useCallback, useEffect, useRef } from "react";

// 4x4 Bayer matrix, normalised to 0..1 thresholds.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const CELL = 3;

/**
 * An ordered-dither glow in the primary colour that follows the pointer
 * while its parent (a `group`) is hovered. Draws only while visible.
 */
export function DitherGlow({ className }) {
  const canvasRef = useRef(null);
  const state = useRef({ x: 0, y: 0, tx: 0, ty: 0, strength: 0, target: 0, raf: 0 });

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const s = state.current;
    if (!canvas) return;
    s.x += (s.tx - s.x) * 0.18;
    s.y += (s.ty - s.y) * 0.18;
    s.strength += (s.target - s.strength) * 0.12;

    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = getComputedStyle(canvas).color;
    const cols = Math.ceil(width / CELL);
    const rows = Math.ceil(height / CELL);
    const radius = Math.max(width, height) * 0.55;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = c * CELL;
        const py = r * CELL;
        const d = Math.hypot(px - s.x, py - s.y) / radius;
        // Soft falloff from the pointer plus a faint wash rising from the bottom.
        const value = (Math.max(0, 1 - d) ** 1.6 * 0.85 + (py / height) ** 3 * 0.25) * s.strength;
        if (value > BAYER[(r % 4) * 4 + (c % 4)]) ctx.fillRect(px, py, CELL - 1, CELL - 1);
      }
    }

    const settled = Math.abs(s.target - s.strength) < 0.01 && Math.abs(s.tx - s.x) < 0.5 && Math.abs(s.ty - s.y) < 0.5;
    s.raf = settled ? 0 : requestAnimationFrame(draw);
  }, []);

  const kick = useCallback(() => {
    if (!state.current.raf) state.current.raf = requestAnimationFrame(draw);
  }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!host) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const rect = host.getBoundingClientRect();
      canvas.width = Math.round(rect.width);
      canvas.height = Math.round(rect.height);
    };
    const move = (event) => {
      const rect = host.getBoundingClientRect();
      const s = state.current;
      s.tx = event.clientX - rect.left;
      s.ty = event.clientY - rect.top;
      if (s.target === 0 || reduced) {
        s.x = s.tx;
        s.y = s.ty;
      }
      s.target = 1;
      kick();
    };
    const leave = () => {
      state.current.target = 0;
      kick();
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      observer.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(state.current.raf);
    };
  }, [kick]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
