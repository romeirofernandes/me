import { motion as Motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

import { NARROW_SCREEN, useMediaQuery } from "@/lib/useMediaQuery";

export default function Signature({
  text = "Signature",
  color = "#fff",
  duration = 1.5,
  delay = 0,
  className = "",
}) {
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

  const { width, height, y } = useMemo(() => {
    // Lastoria runs wide, so leave plenty of room or the flourishes clip.
    const w = Math.max(text.length * fontSize * 1.15, 220);
    const h = fontSize * 3.2;
    return { width: w, height: h, y: h * 0.68 };
  }, [text, fontSize]);

  return (
    <div ref={ref} style={{ minHeight: height }} className={`flex w-full justify-center ${className}`}>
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
          transition={{ duration, delay, ease: "easeInOut" }}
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
          transition={{ duration: 0.45, delay: delay + duration * 0.48, ease: "easeOut" }}
        >
          {text}
        </Motion.text>
      </svg>}
    </div>
  );
}
