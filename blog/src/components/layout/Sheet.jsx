import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { STITCH } from "@/components/ui/stitch";
import { PebbleRim } from "@/components/pond/PebbleRim";
import { usePondActive } from "@/components/pond/active";
import { Dash } from "@/components/ui/Dash";
import { setLenis, setScroller } from "@/lib/scroller";
import { usePhone } from "@/lib/usePhone";
import { cn } from "@/lib/utils";

const KEYS = new Set([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);

/**
 * The page: one rounded sheet with a stitched outline, or floating on the koi
 * pond in a ring of stones when the pond runs (see Pond). The sheet always
 * fills the screen and the page scrolls inside it, smoothed by Lenis, so the
 * stones round it never move. On laptops every page gets a sheet of the same
 * size, centred, so moving between pages never resizes it.
 * An `aside` (big screens only) is a column down the left that stays still
 * while the rest scrolls beside it. Phones get none of this: a plain stitched
 * page that the browser scrolls as normal.
 */
export function Sheet({ aside, className, children }) {
  const pond = usePondActive();
  const phone = usePhone();
  const ref = useRef(null);

  useEffect(() => {
    if (phone) return undefined;
    const el = ref.current;
    setScroller(el);
    // keys scroll the page as they always did, even before anything's focused
    if (document.activeElement === document.body) el.focus({ preventScroll: true });
    const onKey = (e) => {
      if (KEYS.has(e.key) && (document.activeElement === document.body || document.activeElement === null)) el.focus({ preventScroll: true });
    };
    // smooth scrolling. It listens to the whole window, so a scroll over the
    // water still scrolls the page; panels that scroll by themselves keep their own
    const lenis = new Lenis({ wrapper: el, content: el, eventsTarget: window, allowNestedScroll: true, autoRaf: true, lerp: 0.09 });
    setLenis(lenis);
    // Lenis only watches one element for growth; the page is several
    const grow = new ResizeObserver(() => lenis.resize());
    for (const child of el.children) grow.observe(child);
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
      grow.disconnect();
      lenis.destroy();
      setLenis(null);
      setScroller(null);
    };
  }, [phone]);

  return (
    <div className={cn("flex justify-center", phone ? "min-h-dvh p-2" : "h-dvh p-4 sm:p-6 md:p-9 lg:items-center lg:p-12")}>
      <div
        data-sheet
        className={cn(
          "relative flex w-full max-w-[76rem] flex-col rounded-[18px] bg-paper",
          phone ? "min-h-[calc(100dvh-1rem)]" : "h-full",
          aside && "xl:flex-row",
          // in the pond the water draws the page's shadow (refracted, on the floor);
          // here only the shade the stones throw onto the paper's edge, sun top left
          pond && "shadow-[inset_4px_5px_9px_-5px_rgb(30_28_20/0.28)] dark:shadow-[inset_4px_5px_10px_-5px_rgb(0_0_0/0.6)]",
          "lg:h-[min(100%,52rem)]",
          className,
        )}
      >
        {aside ? (
          <>
            <aside className="relative z-20 hidden w-[17rem] shrink-0 flex-col xl:flex">{aside}</aside>
            <Dash vertical className="absolute inset-y-0 left-[17rem] hidden xl:block" />
          </>
        ) : null}
        <div
          ref={ref}
          data-scroller
          tabIndex={-1}
          className={cn(
            "flex flex-1 flex-col rounded-[inherit] outline-none",
            !phone && "min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          )}
        >
          {children}
        </div>
        {pond ? (
          <PebbleRim responsive />
        ) : (
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible text-stitch">
            <rect width="100%" height="100%" rx="18" fill="none" {...STITCH} />
          </svg>
        )}
      </div>
    </div>
  );
}
