import { createContext, useContext, useEffect, useMemo, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, m as Motion } from "motion/react";
import { TextMorph } from "torph/react";
import { SPRING_LAYOUT } from "@/vendor/beui/ease";
import { cn } from "@/lib/utils";

/* One tooltip shared by a group of items. It doesn't close and reopen as the
   pointer moves along the row: the bubble glides over to the next item and
   stretches to fit, and its label morphs letter by letter, the same way the
   island's text does. It only fades away once the pointer leaves the row. */

const MORPH = { duration: 420, ease: "cubic-bezier(0.19, 1, 0.22, 1)" };
/** Grace period before hiding, so crossing the gap between two items doesn't close it. */
const LINGER_MS = 120;
/** Matches the bubble's px-2, so its first, unmeasured render is already the right size. */
const PAD_X = 8;

const Ctx = createContext(null);

export function TooltipGroup({ children, className }) {
  const root = useRef(null);
  const timer = useRef(0);
  const [tip, setTip] = useState(null); // { label, x, y } relative to the group

  useEffect(() => () => clearTimeout(timer.current), []);
  const actions = useMemo(() => ({
    show(el, label) {
      clearTimeout(timer.current);
      const g = root.current?.getBoundingClientRect();
      if (!g) return;
      const r = el.getBoundingClientRect();
      setTip({ label, x: r.left - g.left + r.width / 2, y: r.top - g.top });
    },
    hide() {
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setTip(null), LINGER_MS);
    },
  }), []);

  return (
    <Ctx.Provider value={actions}>
      <div ref={root} className={cn("relative", className)}>
        {children}
        <AnimatePresence>
          {tip && (
            <Motion.div
              key="tip"
              role="tooltip"
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 z-20"
              initial={{ x: tip.x, y: tip.y + 4, opacity: 0, scale: 0.92, filter: "blur(4px)" }}
              animate={{ x: tip.x, y: tip.y, opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ y: tip.y + 4, opacity: 0, scale: 0.92, filter: "blur(4px)", transition: { duration: 0.15 } }}
              transition={{ ...SPRING_LAYOUT, opacity: { duration: 0.15 }, filter: { duration: 0.15 } }}
            >
              <Bubble label={tip.label} />
            </Motion.div>
          )}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

/** The bubble springs to the width of its new label while the letters morph inside it. */
function Bubble({ label }) {
  const measure = useRef(null);
  const [width, setWidth] = useState(null);
  useLayoutEffect(() => {
    if (measure.current) setWidth(measure.current.offsetWidth + PAD_X * 2);
  }, [label]);
  return (
    <div className="-translate-x-1/2 -translate-y-full pb-2">
      <Motion.div
        className="relative flex h-6 items-center justify-center overflow-hidden rounded-md bg-foreground px-2 text-xs font-medium text-background shadow-card"
        initial={false}
        animate={width ? { width } : undefined}
        transition={SPRING_LAYOUT}
      >
        <span ref={measure} aria-hidden="true" className="invisible absolute whitespace-nowrap">
          {label}
        </span>
        <TextMorph as="span" {...MORPH} className="whitespace-nowrap">
          {label}
        </TextMorph>
      </Motion.div>
    </div>
  );
}

/** Props for an item in a TooltipGroup: spread them onto the element the tooltip points at. */
export function useTooltip(label) {
  const ctx = useContext(Ctx);
  if (!ctx) return {};
  const on = (e) => ctx.show(e.currentTarget, label);
  return {
    onPointerEnter: on,
    onPointerLeave: ctx.hide,
    onFocus: on,
    onBlur: ctx.hide,
  };
}
