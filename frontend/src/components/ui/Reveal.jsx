import { motion, useReducedMotion } from "motion/react";
import { EASE_OUT, blurIn } from "@/lib/motion";

/**
 * Blur-reveals its children the first time they scroll into view.
 * Nested <Reveal.Item>s stagger in one after another.
 */
export function Reveal({ as = "div", delay = 0, stagger = 0.06, amount = 0.25, className, children, ...props }) {
  const reduced = useReducedMotion();
  const Component = motion[as];
  return (
    <Component
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount }}
      variants={{
        ...blurIn(reduced),
        visible: {
          ...blurIn(reduced).visible,
          transition: { duration: 0.6, ease: EASE_OUT, delay, staggerChildren: stagger, delayChildren: delay },
        },
      }}
      {...props}
    >
      {children}
    </Component>
  );
}

function RevealItem({ as = "div", className, children, ...props }) {
  const reduced = useReducedMotion();
  const Component = motion[as];
  return (
    <Component
      className={className}
      variants={{
        ...blurIn(reduced),
        visible: { ...blurIn(reduced).visible, transition: { duration: 0.55, ease: EASE_OUT } },
      }}
      {...props}
    >
      {children}
    </Component>
  );
}

/** A container that only orchestrates; it does not fade itself. */
function RevealGroup({ as = "div", delay = 0, stagger = 0.06, amount = 0.2, className, children, ...props }) {
  const Component = motion[as];
  return (
    <Component
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount }}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
      {...props}
    >
      {children}
    </Component>
  );
}

Reveal.Item = RevealItem;
Reveal.Group = RevealGroup;
