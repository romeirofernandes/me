import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m as Motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/lib/motion";
import { useSound } from "@/components/sound/SoundProvider";
import { cn } from "@/lib/utils";

/** A centred modal: backdrop fades, panel lifts out of a light blur. */
export function Dialog({ open, onClose, label, className, children }) {
  const reduced = useReducedMotion();
  const play = useSound();
  const panelRef = useRef(null);
  const wasOpen = useRef(open);

  useEffect(() => {
    if (wasOpen.current !== open) play(open ? "overlay.open" : "overlay.close");
    wasOpen.current = open;
    if (!open) return;

    const previous = document.activeElement;
    const root = document.getElementById("root");
    const wasInert = root.inert;
    root.inert = true;
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus({ preventScroll: true });

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      root.inert = wasInert;
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [open, onClose, play]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <Motion.div
          className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-black/45 dark:bg-black/65"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.2, ease: EASE_OUT } }}
          exit={{ opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
          onClick={onClose}
        >
          <div className="flex min-h-full items-center justify-center p-3 sm:p-8">
            <Motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label={label}
              tabIndex={-1}
              className={cn("relative w-full max-w-2xl rounded-2xl bg-surface shadow-2xl outline-none ring-1 ring-black/5 dark:ring-white/10", className)}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8, filter: "blur(6px)" }}
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.28, ease: EASE_OUT } }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98, filter: "blur(4px)", transition: { duration: 0.16, ease: EASE_OUT } }}
              onClick={(event) => event.stopPropagation()}
            >
              {children}
            </Motion.div>
          </div>
        </Motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
