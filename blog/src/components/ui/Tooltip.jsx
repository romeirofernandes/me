import { useId, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A small label under (or above) whatever it wraps, on hover or keyboard focus.
 * Pass `open={false}` to hold it shut, e.g. while a popover is up.
 */
export function Tooltip({ label, side = "bottom", open: allowed = true, className, children }) {
  const [hover, setHover] = useState(false);
  const id = useId();
  const show = hover && allowed;
  const tip = useRef(null);
  const [nudge, setNudge] = useState(0);
  // the page scrolls inside a rounded sheet that clips (and fades) its edges,
  // so a tip that would run past the sheet slides back in to stay whole
  useLayoutEffect(() => {
    const el = tip.current;
    if (!show || !el) return;
    const room = (el.closest("[data-scroller]") ?? document.documentElement).getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const pad = 16;
    const delta = Math.min(0, room.right - pad - r.right) || Math.max(0, room.left + pad - r.left);
    if (delta) setNudge((n) => n + delta);
  }, [show]);
  return (
    <span
      className={cn("relative inline-flex", className)}
      onPointerEnter={(event) => event.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={(event) => event.target.matches(":focus-visible") && setHover(true)}
      onBlur={() => setHover(false)}
      aria-describedby={show ? id : undefined}
    >
      {children}
      <AnimatePresence>
        {show && (
          <m.span
            ref={tip}
            id={id}
            role="tooltip"
            style={{ marginLeft: nudge }}
            initial={{ opacity: 0, y: side === "bottom" ? -3 : 3, scale: 0.96, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.1 } }}
            transition={SPRING}
            className={cn(
              "label pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 rounded-[4px] bg-ink px-2 py-1 whitespace-nowrap text-paper",
              side === "bottom" ? "top-full mt-2 origin-top" : "bottom-full mb-2 origin-bottom",
            )}
          >
            {label}
          </m.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/** A key cap for shortcut hints inside a tooltip. */
export function Kbd({ children }) {
  return <kbd className="ml-1.5 rounded-[3px] border border-current px-1 opacity-60">{children}</kbd>;
}
