import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m } from "motion/react";
import { getLenis } from "@/lib/scroller";
import { SPRING } from "@/lib/motion";
import { LightboxContext as Context } from "./lightbox-context";

// One full-screen viewer per post. A figure morphs into it and back out.

export function LightboxProvider({ children }) {
  const [open, setOpen] = useState(null);
  const dialog = useRef(null);
  const close = useCallback(() => setOpen(null), []);

  useEffect(() => {
    if (!open) return;
    const lenis = getLenis();
    lenis?.stop();
    const previous = document.activeElement;
    const root = document.getElementById("root");
    const wasInert = root.inert;
    root.inert = true;
    dialog.current?.focus({ preventScroll: true });
    const onKey = (event) => event.key === "Escape" && close();
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      root.inert = wasInert;
      previous?.focus({ preventScroll: true });
      document.documentElement.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  return (
    <Context.Provider value={setOpen}>
      {children}
      {createPortal(
        <AnimatePresence>
          {open && (
            <m.div
              key="lightbox"
              className="fixed inset-0 z-50 flex cursor-zoom-out flex-col items-center justify-center gap-4 p-4 sm:p-10"
              onClick={close}
              ref={dialog}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label={open.alt}
            >
              <m.div
                className="absolute inset-0 bg-paper/85 backdrop-blur-md"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              />
              <m.img
                layoutId={`figure-${open.src}`}
                src={open.src}
                alt={open.alt}
                transition={SPRING}
                className="relative max-h-[85dvh] max-w-full rounded-md object-contain shadow-card"
              />
              {open.caption && (
                <m.p
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: 0.15 } }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  className="label relative text-muted"
                >
                  {open.caption}
                </m.p>
              )}
            </m.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </Context.Provider>
  );
}
