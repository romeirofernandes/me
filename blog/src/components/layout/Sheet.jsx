import { useEffect, useRef } from "react";
import { STITCH } from "@/components/ui/stitch";
import { PebbleRim } from "@/components/pond/PebbleRim";
import { usePondActive } from "@/components/pond/active";
import { Dash } from "@/components/ui/Dash";
import { setScroller } from "@/lib/scroller";
import { cn } from "@/lib/utils";

const KEYS = new Set([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);

/**
 * The page: one rounded sheet with a stitched outline, or floating on the koi
 * pond in a ring of stones when the pond runs (see Pond). The sheet always
 * fills the screen and the page scrolls inside it, so the stones round it
 * never move. With `fit`, laptops get a sheet of a fixed size, centred, so
 * swapping what's inside never resizes it; its panels scroll instead.
 * An `aside` (big screens only) is a column down the left that stays still
 * while the rest scrolls beside it.
 */
export function Sheet({ fit = false, aside, className, children }) {
  const pond = usePondActive();
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    setScroller(el);
    // keys scroll the page as they always did, even before anything's focused
    if (document.activeElement === document.body) el.focus({ preventScroll: true });
    const onKey = (e) => {
      if (KEYS.has(e.key) && (document.activeElement === document.body || document.activeElement === null)) el.focus({ preventScroll: true });
    };
    // a scroll over the water still scrolls the page
    const onWheel = (e) => {
      if (el.contains(e.target) || e.ctrlKey) return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1;
      el.scrollBy({ top: e.deltaY * unit, left: e.deltaX * unit, behavior: "instant" });
    };
    addEventListener("keydown", onKey);
    addEventListener("wheel", onWheel, { passive: true });
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("wheel", onWheel);
      setScroller(null);
    };
  }, []);

  return (
    <div className={cn("flex h-dvh justify-center p-4 sm:p-6 md:p-9 lg:p-12", fit && "lg:items-center")}>
      <div
        data-sheet
        className={cn(
          "relative flex h-full w-full max-w-[76rem] flex-col rounded-[18px] bg-paper",
          aside && "xl:flex-row",
          pond && "shadow-[0_24px_60px_-20px_rgb(0_20_25/0.55)]",
          fit && "lg:h-[min(100%,52rem)]",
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
          className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain rounded-[inherit] outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
