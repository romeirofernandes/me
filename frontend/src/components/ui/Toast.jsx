import { createPortal } from "react-dom";
import { AnimatePresence, motion as Motion } from "motion/react";
import { SPRING_SOFT } from "@/lib/motion";

/** A small pill that pops up from the bottom, like the "copied" toast on manuarora.in. */
export function Toast({ show, icon, children }) {
  return createPortal(
    <AnimatePresence>
      {show && (
        <Motion.div
          role="status"
          initial={{ opacity: 0, scale: 0.85, y: 8, filter: "blur(8px)" }}
          animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, scale: 0.9, filter: "blur(8px)" }}
          transition={SPRING_SOFT}
          className="pointer-events-none fixed inset-x-0 bottom-8 z-[60] mx-auto flex w-fit items-center gap-2 rounded-xl bg-linear-to-b from-primary-soft to-primary-strong px-4 py-3 text-sm font-medium text-white shadow-lg shadow-black/15 ring-1 ring-inset ring-white/40 ring-offset-2 ring-offset-primary [text-shadow:0_1px_1px_rgb(0_0_0/0.18)]"
        >
          {icon}
          {children}
        </Motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
