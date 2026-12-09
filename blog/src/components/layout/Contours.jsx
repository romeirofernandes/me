import { useEffect, useRef } from "react";
import { noise3 } from "@/lib/noise";

// A topographic map drawn in the page's ink: contour lines traced through a
// slowly shifting noise field with marching squares. Faint enough to read over,
// redrawn a dozen times a second, and still when motion is reduced.
const CELL = 14; // px between samples
const LEVELS = 11;
const SCALE = 0.0021; // noise units per px
const SPEED = 0.018; // noise units per second
const FPS = 12;

export function Contours() {
  const canvas = useRef(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext("2d");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cols, rows, field, frame, last = 0, color = "";

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      el.width = innerWidth * dpr;
      el.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(innerWidth / CELL) + 1;
      rows = Math.ceil(innerHeight / CELL) + 1;
      field = new Float32Array(cols * rows);
    };

    const draw = (time) => {
      const z = (time / 1000) * SPEED;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++)
          field[j * cols + i] = noise3(i * CELL * SCALE, j * CELL * SCALE, z) + 0.5 * noise3(i * CELL * SCALE * 2.3, j * CELL * SCALE * 2.3, z + 9);

      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      for (let l = 0; l < LEVELS; l++) {
        const iso = -0.75 + (1.5 * l) / (LEVELS - 1);
        ctx.globalAlpha = l % 5 === 0 ? 1 : 0.55; // every fifth line is an index contour
        ctx.beginPath();
        for (let j = 0; j < rows - 1; j++) {
          for (let i = 0; i < cols - 1; i++) {
            const a = field[j * cols + i], b = field[j * cols + i + 1];
            const c = field[(j + 1) * cols + i + 1], d = field[(j + 1) * cols + i];
            const code = (a > iso) | ((b > iso) << 1) | ((c > iso) << 2) | ((d > iso) << 3);
            if (code === 0 || code === 15) continue;
            const x = i * CELL, y = j * CELL;
            const top = [x + CELL * ((iso - a) / (b - a)), y];
            const right = [x + CELL, y + CELL * ((iso - b) / (c - b))];
            const bottom = [x + CELL * ((iso - d) / (c - d)), y + CELL];
            const left = [x, y + CELL * ((iso - a) / (d - a))];
            const seg = SEGMENTS[code];
            for (let s = 0; s < seg.length; s += 2) {
              const p = [top, right, bottom, left][seg[s]], q = [top, right, bottom, left][seg[s + 1]];
              ctx.moveTo(p[0], p[1]);
              ctx.lineTo(q[0], q[1]);
            }
          }
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const readColor = () => {
      color = getComputedStyle(document.documentElement).getPropertyValue("--contour").trim() || "rgba(60,90,255,0.1)";
    };

    const loop = (time) => {
      frame = requestAnimationFrame(loop);
      if (time - last < 1000 / FPS) return;
      last = time;
      draw(time);
    };

    resize();
    readColor();
    draw(performance.now());
    if (!reduced) frame = requestAnimationFrame(loop);

    const onResize = () => (resize(), draw(performance.now()));
    const themeWatch = new MutationObserver(() => (readColor(), draw(performance.now())));
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      themeWatch.disconnect();
      removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 size-full [mask-image:radial-gradient(ellipse_120%_90%_at_50%_0%,black_35%,transparent_95%)]" />;
}

// marching squares: which edges (0 top, 1 right, 2 bottom, 3 left) each corner pattern joins
const SEGMENTS = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [0, 2], [0, 1, 2, 3], [1, 2], [1, 3], [0, 1], [0, 3], []];
