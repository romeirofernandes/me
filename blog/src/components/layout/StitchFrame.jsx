import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const RADIUS = 14; // page corners
const BEND = 8; // the small corners where the stitch steps around the nav
const PAD = 12; // gap between the nav (or footer) and the stitch

/**
 * One running stitch around the page. It steps in to hug whatever is marked
 * `data-notch="top"` (the nav) and `data-notch="bottom"` (the footer), so
 * both look sewn on just outside the page.
 */
export function StitchFrame({ className, children }) {
  const frame = useRef(null);
  const [shape, setShape] = useState(null);

  useLayoutEffect(() => {
    const box = frame.current;
    const root = box.parentElement;
    const top = root.querySelector('[data-notch="top"]');
    const bottom = root.querySelector('[data-notch="bottom"]');
    const measure = () => {
      const f = box.getBoundingClientRect();
      const rel = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { left: r.left - f.left - PAD, right: r.right - f.left + PAD, top: r.top - f.top - PAD, bottom: r.bottom - f.top + PAD };
      };
      setShape({ w: f.width, h: f.height, top: rel(top), bottom: rel(bottom) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const el of [box, top, bottom]) if (el) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={cn("relative p-2 sm:p-3.5", className)}>
      <div ref={frame} aria-hidden="true" className="pointer-events-none absolute inset-2 text-stitch sm:inset-3.5">
        {shape ? (
          <svg width={shape.w} height={shape.h} className="absolute inset-0 overflow-visible">
            <path
              d={outline(shape)}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="6 5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : null}
      </div>
      {children}
    </div>
  );
}

// clockwise from the top-left corner; a notch only fits if it clears the corners
function outline({ w, h, top, bottom }) {
  const r = RADIUS;
  const b = BEND;
  const fits = (n) => n && n.left > r + b && n.right < w - r - b;
  const d = [`M0 ${r} Q0 0 ${r} 0`];

  if (fits(top)) {
    const { left: a, right: z, bottom: y } = top;
    d.push(`H${a - b} Q${a} 0 ${a} ${b} V${y - b} Q${a} ${y} ${a + b} ${y} H${z - b} Q${z} ${y} ${z} ${y - b} V${b} Q${z} 0 ${z + b} 0`);
  }
  d.push(`H${w - r} Q${w} 0 ${w} ${r} V${h - r} Q${w} ${h} ${w - r} ${h}`);

  if (fits(bottom)) {
    const { left: a, right: z, top: y } = bottom;
    d.push(`H${z + b} Q${z} ${h} ${z} ${h - b} V${y + b} Q${z} ${y} ${z - b} ${y} H${a + b} Q${a} ${y} ${a} ${y + b} V${h - b} Q${a} ${h} ${a - b} ${h}`);
  }
  d.push(`H${r} Q0 ${h} 0 ${h - r} Z`);
  return d.join(" ");
}
