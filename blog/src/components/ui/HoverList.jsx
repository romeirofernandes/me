import { createContext, use, useId, useMemo, useRef } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { SPRING } from "@/lib/motion";

// One background that glides between list items on hover or focus, the
// shared layout background from beui.dev, written for this blog.

const HoverContext = createContext(null);

const fade = {
  hidden: { opacity: 0, filter: "blur(6px)" },
  shown: { opacity: 1, filter: "blur(0px)" },
};

export function HoverList({ active, onActiveChange: activate, children }) {
  const id = useId();
  const pointer = useRef(false);
  const reduced = useReducedMotion();
  const context = useMemo(() => ({ active, activate, id, pointer, reduced }), [active, activate, id, reduced]);

  return (
    <HoverContext value={context}>
      <m.ol
        layoutRoot
        onMouseLeave={(event) => {
          pointer.current = false;
          if (!event.currentTarget.contains(document.activeElement)) activate(null);
        }}
        onBlur={(event) => {
          if (!pointer.current && !event.currentTarget.contains(event.relatedTarget)) activate(null);
        }}
      >
        {children}
      </m.ol>
    </HoverContext>
  );
}

export function HoverItem({ value, children, ...props }) {
  const { active, activate, id, pointer, reduced } = use(HoverContext);
  return (
    <m.li
      className="relative"
      onMouseEnter={() => {
        pointer.current = true;
        activate(value);
      }}
      onFocus={() => activate(value)}
      {...props}
    >
      <AnimatePresence>
        {active === null ? null : (
          <m.div
            variants={fade}
            initial="hidden"
            animate="shown"
            exit="hidden"
            className="pointer-events-none absolute inset-y-0 -inset-x-[12px]"
          >
            {active === value ? (
              <m.div
                layoutId={`hover-${id}`}
                transition={reduced ? { duration: 0 } : SPRING}
                className="size-full rounded-lg bg-ink/[0.045] dark:bg-ink/[0.06]"
              />
            ) : null}
          </m.div>
        )}
      </AnimatePresence>
      <div className="relative">{children}</div>
    </m.li>
  );
}
