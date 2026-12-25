import { useId, useState } from "react";
import { AnimatePresence, m, useInView, useReducedMotion } from "motion/react";
import { useRef } from "react";
import { EASE_OUT, SPRING } from "@/lib/motion";

/** The summary box at the top of a post, framed by hatched margins. */
export function Tldr({ children }) {
  return (
    <aside className="relative !my-10 grid grid-cols-[14px_1fr_14px] rounded-sm border border-accent-line">
      <span className="hatch border-r border-accent-line" aria-hidden="true" />
      <div className="px-5 py-4 [&>*+*]:mt-3 [&_strong]:font-normal [&_strong]:text-accent-ink">
        {children}
      </div>
      <span className="hatch border-l border-accent-line" aria-hidden="true" />
    </aside>
  );
}

/** A quiet note set off from the text, like a ps. */
export function Aside({ children }) {
  return <aside className="!my-8 border-l border-line-strong pl-4 text-[0.95rem] text-muted italic">{children}</aside>;
}

/** Text with a wavy underline that explains itself on hover or tap. */
export function Hint({ note, children }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="relative inline-block" onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)} onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}>
      <button
        type="button"
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="cursor-help underline decoration-accent-line decoration-wavy decoration-1 underline-offset-4 transition-colors hover:decoration-accent"
      >
        {children}
      </button>
      <AnimatePresence>
        {open && (
          <m.span
            id={id}
            role="tooltip"
            initial={{ opacity: 0, y: 4, scale: 0.97, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 2, scale: 0.98, transition: { duration: 0.12 } }}
            transition={SPRING}
            className="absolute bottom-full left-1/2 z-20 mb-2 block w-64 -translate-x-1/2 origin-bottom rounded-md border border-line bg-surface px-3 py-2 text-left text-[0.88rem] leading-snug font-normal text-ink-soft not-italic shadow-card"
          >
            {note}
          </m.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/** One big line, for the moments that deserve it. Letters land one by one. */
export function Display({ children }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, amount: 0.8 });
  const reduced = useReducedMotion();
  const text = String(children);
  return (
    <p ref={ref} aria-label={text} className="!my-12 font-pixel text-[clamp(2.5rem,9vw,4.5rem)] leading-none text-accent uppercase">
      {[...text].map((char, i) => (
        <m.span
          key={i}
          aria-hidden="true"
          className="inline-block whitespace-pre"
          initial={reduced ? false : { opacity: 0, y: "0.4em", filter: "blur(6px)" }}
          animate={seen ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined}
          transition={{ duration: 0.5, delay: i * 0.04, ease: EASE_OUT }}
        >
          {char}
        </m.span>
      ))}
    </p>
  );
}
