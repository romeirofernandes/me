import { useState } from "react";
import { m, useReducedMotion } from "motion/react";
import figure from "./switch-figure.json";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

// An exploded key switch, drawn by scripts/switch-figure.mjs. Lines plot in on
// load, parts drift on their own, and pointing at a part or its label picks it out.
const TONES = {
  face: "fill-surface stroke-accent",
  side: "fill-accent-soft stroke-accent",
  hole: "fill-accent-wash stroke-accent",
  light: "fill-accent stroke-accent",
  pad: "fill-accent-line stroke-accent",
  dish: "fill-none stroke-accent-line",
  trace: "fill-none stroke-accent-line",
  wire: "fill-none stroke-accent",
};

export function SwitchFigure({ className }) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(null);
  const order = [...figure.parts];

  return (
    <svg
      viewBox={figure.viewBox}
      className={cn("h-auto w-full overflow-visible", className)}
      role="img"
      aria-label="an exploded mechanical key switch: keycap, top housing, stem, spring, bottom housing and pcb"
      onPointerLeave={() => setActive(null)}
    >
      {order.map((part, i) => {
        const on = active === part.id;
        const dim = active && !on;
        const [ax, ay] = part.anchor;
        const lx = figure.labelX[part.side];
        const toRight = part.side === "right";
        return (
          <g
            key={part.id}
            onPointerEnter={() => setActive(part.id)}
            className="cursor-default"
            style={{
              animation: reduced ? undefined : `drift 6s ${i * -0.9}s ease-in-out infinite`,
              opacity: dim ? 0.35 : 1,
              transition: "opacity .3s var(--ease-out)",
            }}
          >
            {part.shapes.map((shape, j) => (
              <m.path
                key={j}
                d={shape.d}
                vectorEffect="non-scaling-stroke"
                strokeWidth={on ? 1.5 : 1}
                strokeLinejoin="round"
                className={cn(TONES[shape.tone], "transition-[stroke-width] duration-200")}
                initial={reduced ? false : { pathLength: 0, fillOpacity: 0 }}
                animate={{ pathLength: 1, fillOpacity: 1 }}
                transition={{
                  pathLength: { duration: 1.1, delay: 0.15 + i * 0.12, ease: EASE_OUT },
                  fillOpacity: { duration: 0.6, delay: 0.7 + i * 0.12 },
                }}
              />
            ))}
            <m.g
              className="max-sm:hidden"
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.9 + i * 0.1 }}
            >
              <line
                x1={ax}
                y1={ay}
                x2={toRight ? lx - 104 : lx + 104}
                y2={ay}
                vectorEffect="non-scaling-stroke"
                className={cn("stroke-accent transition-opacity", on ? "opacity-100" : "opacity-60")}
                strokeWidth="1"
              />
              <circle cx={ax} cy={ay} r={on ? 3.5 : 2.5} className="fill-accent transition-[r] duration-200" />
              <text
                x={toRight ? lx - 96 : lx + 96}
                y={ay}
                dy="0.35em"
                textAnchor={toRight ? "start" : "end"}
                className={cn("fill-accent font-pixel uppercase", on && "font-bold")}
                style={{ fontSize: 14, letterSpacing: "0.06em" }}
              >
                {part.label}
              </text>
            </m.g>
          </g>
        );
      })}
    </svg>
  );
}
