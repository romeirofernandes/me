import { useEffect, useRef } from "react";

const BORN = Date.parse("2005-10-11T02:37:00Z");
const YEAR_MS = 365.2425 * 24 * 60 * 60 * 1000;
const age = () => ((Date.now() - BORN) / YEAR_MS).toFixed(9);

/**
 * My age, ticking every frame. Writes straight to the text node so the
 * counter never re-renders anything.
 */
export function AgeCounter() {
  const node = useRef(null);
  useEffect(() => {
    let frame;
    const tick = () => {
      if (node.current) node.current.textContent = age();
      frame = requestAnimationFrame(tick);
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const timer = setInterval(() => node.current && (node.current.textContent = age()), 1000);
      return () => clearInterval(timer);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <span ref={node} className="tabular-nums" suppressHydrationWarning>
      {age()}
    </span>
  );
}
