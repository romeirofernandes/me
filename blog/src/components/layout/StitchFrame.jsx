import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const RADIUS = 16;
const SHOULDER = 56; // how wide the dip under the nav is on each side
const GAP = 14; // space between the nav and the stitch below it

/**
 * One running stitch around the whole page, like a label sewn on. If a child
 * has `data-notch`, the top edge dips under it so the nav sits on its own
 * strip. Small screens get a straight seam under the nav instead.
 */
export function StitchFrame({ className, children }) {
  const frame = useRef(null);
  const [size, setSize] = useState(null);

  useLayoutEffect(() => {
    const box = frame.current;
    const notch = box.parentElement.querySelector("[data-notch]");
    const measure = () => {
      const rect = box.getBoundingClientRect();
      const dip = notch ? notch.getBoundingClientRect().bottom - rect.top + GAP : 0;
      setSize({ w: rect.width, h: rect.height, dip });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (notch) observer.observe(notch);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={cn("relative min-h-dvh p-2 sm:p-3.5", className)}>
      <div ref={frame} aria-hidden="true" className="pointer-events-none absolute inset-2 text-stitch sm:inset-3.5">
        {size ? (
          <svg width={size.w} height={size.h} className="absolute inset-0 overflow-visible">
            <path
              d={outline(size)}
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

function outline({ w, h, dip }) {
  const r = w < 640 ? 12 : RADIUS;
  const box = `M0 ${h - r} V${r} Q0 0 ${r} 0`;
  const bottom = `V${h - r} Q${w} ${h} ${w - r} ${h} H${r} Q0 ${h} 0 ${h - r} Z`;
  if (!dip) return `${box} H${w - r} Q${w} 0 ${w} ${r} ${bottom}`;
  if (w < 640) return `${box} H${w - r} Q${w} 0 ${w} ${r} ${bottom} M0 ${dip} H${w}`;
  const s = SHOULDER;
  const mid = s / 2;
  return [
    box,
    `C${r + mid} 0 ${r + mid} ${dip} ${r + s} ${dip}`,
    `H${w - r - s}`,
    `C${w - r - mid} ${dip} ${w - r - mid} 0 ${w - r} 0`,
    `Q${w} 0 ${w} ${r}`,
    bottom,
  ].join(" ");
}
