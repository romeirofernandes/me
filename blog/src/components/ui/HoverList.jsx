import { createContext, use, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

// One background that glides between list items on hover or focus, the
// shared layout background from beui.dev, written for this blog.

const HoverContext = createContext(null);

const fade = {
  hidden: { opacity: 0, filter: "blur(6px)" },
  shown: { opacity: 1, filter: "blur(0px)" },
};

export function HoverList({ as = "ul", inset = 12, onActiveChange, className, children, ...props }) {
  const [active, setActive] = useState(null);
  const id = useId();
  const pointer = useRef(false);
  const reduced = useReducedMotion();
  const List = as === "ol" ? m.ol : m.ul;

  const context = useMemo(() => {
    const activate = (value) => {
      setActive(value);
      onActiveChange?.(value);
    };
    return { active, activate, id, pointer, inset, reduced };
  }, [active, id, inset, reduced, onActiveChange]);
  const { activate } = context;

  return (
    <HoverContext value={context}>
      <List
        layoutRoot
        className={className}
        onMouseLeave={(event) => {
          pointer.current = false;
          if (!event.currentTarget.contains(document.activeElement)) activate(null);
        }}
        onBlur={(event) => {
          if (!pointer.current && !event.currentTarget.contains(event.relatedTarget)) activate(null);
        }}
        {...props}
      >
        {children}
      </List>
    </HoverContext>
  );
}

export function HoverItem({ value, className, pillClassName, children, ...props }) {
  const { active, activate, id, pointer, inset, reduced } = use(HoverContext);
  return (
    <m.li
      className={cn("relative", className)}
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
            className="pointer-events-none absolute inset-y-0"
            style={{ left: -inset, right: -inset }}
          >
            {active === value ? (
              <m.div
                layoutId={`hover-${id}`}
                transition={reduced ? { duration: 0 } : SPRING}
                className={cn("size-full rounded-lg bg-ink/[0.045] dark:bg-ink/[0.06]", pillClassName)}
              />
            ) : null}
          </m.div>
        )}
      </AnimatePresence>
      <div className="relative">{children}</div>
    </m.li>
  );
}
