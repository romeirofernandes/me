import { useId } from "react";
import { AnimatePresence, motion as Motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A row that opens into a panel, in the spirit of the "Things I do" list on
 * manuarora.in: height springs open, content fades in just behind it.
 */
export function ExpandableRow({ open, onToggle, leading, title, meta, trailing, children }) {
  const id = useId();

  return (
    <div className="group/row">
      <button
        type="button"
        id={`${id}-trigger`}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={onToggle}
        data-sound={open ? "overlay.collapse" : "overlay.expand"}
        className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center gap-3.5 rounded-xl px-2 py-2.5 text-left transition-colors duration-150 ease-out hover:bg-foreground/[0.035]"
      >
        {leading}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2">
          <span
            className={cn(
              "truncate font-medium text-foreground transition-colors duration-150 group-hover/row:text-primary",
              open && "text-primary",
            )}
          >
            {title}
          </span>
          {meta && (
            <>
              <span aria-hidden="true" className="hidden size-1 shrink-0 rounded-full bg-line-strong sm:block" />
              <span className="truncate text-sm text-muted-foreground">{meta}</span>
            </>
          )}
        </span>
        {trailing && <span className="hidden shrink-0 font-mono text-xs text-faint-foreground tabular-nums sm:block">{trailing}</span>}
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={16}
          aria-hidden="true"
          className={cn(
            "shrink-0 text-faint-foreground transition-[rotate,color] duration-200 ease-out-strong group-hover/row:text-primary",
            open && "rotate-180 text-primary",
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <Motion.div
            id={`${id}-panel`}
            role="region"
            aria-labelledby={`${id}-trigger`}
            initial={{ height: 0, opacity: 0 }}
            animate={{
              height: "auto",
              opacity: 1,
              transition: {
                height: { type: "spring", duration: 0.45, bounce: 0 },
                opacity: { duration: 0.25, ease: EASE_OUT, delay: 0.04 },
              },
            }}
            exit={{
              height: 0,
              opacity: 0,
              transition: { height: { duration: 0.24, ease: EASE_OUT }, opacity: { duration: 0.14, ease: EASE_OUT } },
            }}
            className="overflow-hidden"
          >
            <div className="pt-2 pb-5 sm:pl-[2.875rem]">{children}</div>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
