import { Children, isValidElement, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { EASE_OUT, SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A list of rows that open up. If any <Feature> is marked `favorite`,
 * a switch lets the reader see just those.
 */
export function Features({ children }) {
  const all = Children.toArray(children).filter(isValidElement);
  const hasFavorites = all.some((child) => child.props.favorite);
  const [tab, setTab] = useState("all");
  const [open, setOpen] = useState(null);
  const shown = tab === "all" ? all : all.filter((child) => child.props.favorite);

  return (
    <div className="!mt-8 mb-10">
      {hasFavorites && (
        <div className="mb-3 flex justify-end">
          <div className="flex rounded-full border border-line p-0.5" role="tablist" aria-label="filter">
            {["all", "favorites"].map((name) => (
              <button
                key={name}
                role="tab"
                aria-selected={tab === name}
                onClick={() => setTab(name)}
                className={cn("label relative rounded-full px-3 py-1 transition-colors", tab === name ? "text-paper" : "text-muted hover:text-ink")}
              >
                {tab === name && <m.span layoutId="features-tab" transition={SPRING} className="absolute inset-0 rounded-full bg-ink" />}
                <span className="relative">{name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <m.ol layout className="list-none border-t border-line !pl-0">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((child) => {
            const index = all.indexOf(child);
            return (
              <m.li
                layout
                key={child.key ?? index}
                initial={{ opacity: 0, filter: "blur(4px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(4px)", transition: { duration: 0.15 } }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
                className="border-b border-line !mt-0 before:!hidden"
              >
                <Row
                  number={index + 1}
                  {...child.props}
                  open={open === index}
                  onToggle={() => setOpen(open === index ? null : index)}
                />
              </m.li>
            );
          })}
        </AnimatePresence>
      </m.ol>
    </div>
  );
}

function Row({ number, title, favorite, open, onToggle, children }) {
  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="group flex w-full items-baseline gap-3 py-3 text-left"
      >
        <span className="label w-6 shrink-0 text-faint tabular-nums transition-colors group-hover:text-accent">
          {String(number).padStart(2, "0")}
        </span>
        <span className="flex-1 text-ink transition-colors group-hover:text-accent-ink">
          {title}
          {favorite && <span className="label ml-2 text-accent" aria-label="favourite">★</span>}
        </span>
        <m.span
          aria-hidden="true"
          animate={{ rotate: open ? 45 : 0 }}
          transition={SPRING}
          className="font-pixel text-faint group-hover:text-accent"
        >
          +
        </m.span>
      </button>
      {/* grid rows 0fr -> 1fr opens to the content's own height, no measuring */}
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-300 ease-(--ease-out)",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
        inert={!open}
      >
        <div className="overflow-hidden">
          <div className="pb-5 pl-9 text-[0.98rem] [&>*+*]:mt-3 [&_figure]:!my-4">{children}</div>
        </div>
      </div>
    </>
  );
}

/** One row of a <Features> list. <Features> reads its props and does the rendering. */
export function Feature({ children }) {
  return <>{children}</>;
}
