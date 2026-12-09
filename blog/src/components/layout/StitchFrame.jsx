import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const RADIUS = 18; // sheet corners
const BEND = 10; // the corners where the stitch steps around the nav
const PAD = 14; // gap between the nav (or footer) and the stitch

/**
 * The page is one sheet with a running stitch around it. The stitch steps in
 * to hug `data-notch="top"` (the nav) and `data-notch="bottom"` (the footer),
 * so both look sewn on just outside it. With `fit`, the sheet is centred and
 * never taller than the screen on laptops; its own panels scroll instead.
 */
export function StitchFrame({ fit = false, className, children }) {
  const sheet = useRef(null);
  const [shape, setShape] = useState(null);

  useLayoutEffect(() => {
    const box = sheet.current;
    const top = box.querySelector('[data-notch="top"]');
    const bottom = box.querySelector('[data-notch="bottom"]');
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
    <div className={cn("flex min-h-dvh justify-center p-2 sm:p-4", fit && "lg:h-dvh lg:items-center")}>
      <div
        ref={sheet}
        className={cn("relative flex min-h-[calc(100dvh-1rem)] w-full max-w-[76rem] flex-col sm:min-h-[calc(100dvh-2rem)]", fit && "lg:max-h-full lg:min-h-0", className)}
      >
        {shape ? (
          <svg aria-hidden="true" width={shape.w} height={shape.h} className="pointer-events-none absolute inset-0 overflow-visible text-stitch">
            <path
              d={outline(shape)}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeDasharray="5 4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : null}
        {children}
      </div>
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
