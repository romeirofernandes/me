import { m as Motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { NARROW_SCREEN, useMediaQuery } from "@/lib/useMediaQuery";

export default function Signature({ text, color, duration }) {
  const [iteration, setIteration] = useState(0);
  const ref = useRef(null);
  const visible = useInView(ref);
  const reducedMotion = useReducedMotion();
  const fontSize = useMediaQuery(NARROW_SCREEN) ? 18 : 28;

  useEffect(() => {
    if (!visible || reducedMotion) return;
    const interval = window.setInterval(() => {
      if (!document.hidden) setIteration((value) => value + 1);
    }, 4200);

    return () => window.clearInterval(interval);
  }, [visible, reducedMotion]);

  // Lastoria runs wide, so leave plenty of room or the flourishes clip.
  const width = Math.max(text.length * fontSize * 1.15, 220);
  const height = fontSize * 3.2;
  const y = height * 0.68;

  return (
    <div ref={ref} style={{ minHeight: height }} className="flex w-full justify-center">
      {visible && <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid meet"
        className="w-full max-w-full overflow-visible"
      >
        <Motion.text
          key={`signature-stroke-${iteration}`}
          x="50%"
          y={y}
          textAnchor="middle"
          fontFamily="'Lastoria Bold Regular', cursive"
          fontSize={fontSize}
          fontWeight="400"
          fill="transparent"
          stroke={color}
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={!reducedMotion && { strokeDasharray: 1600, strokeDashoffset: 1600, opacity: 1 }}
          animate={{ strokeDashoffset: 0, opacity: 1 }}
          transition={{ duration, ease: "easeInOut" }}
        >
          {text}
        </Motion.text>
        <Motion.text
          key={`signature-fill-${iteration}`}
          x="50%"
          y={y}
          textAnchor="middle"
          fontFamily="'Lastoria Bold Regular', cursive"
          fontSize={fontSize}
          fontWeight="400"
          fill={color}
          initial={!reducedMotion && { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, delay: duration * 0.48, ease: "easeOut" }}
        >
          {text}
        </Motion.text>
      </svg>}
    </div>
  );
}
