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
    <div
      className={cn("flex justify-center", phone ? "min-h-dvh p-2" : "h-dvh items-center")}
      // the water round the sheet grows with the window, so at any size there's
      // a real band of pond (fish, pads, light) to see around the page
      style={phone ? undefined : { padding: "clamp(1.5rem, 11vh, 7.5rem) clamp(2rem, 10vw, 13rem)" }}
    >
      <div
        data-sheet
        className={cn(
          "relative flex w-full max-w-[76rem] flex-col rounded-[18px]",
          !pond && "bg-paper",
          phone ? "min-h-[calc(100dvh-1rem)]" : "h-full",
          aside && "xl:flex-row",
          "lg:h-[min(100%,52rem)]",
          className,
        )}
      >
        {pond ? <SoftEdge /> : null}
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
            "relative flex flex-1 flex-col rounded-[inherit] outline-none",
            !phone && "min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          )}
          // over the pond the words fade in and out at the top and bottom, so
          // they sink into the paper instead of being cut off by its edge
          style={pond && !phone ? { maskImage: SINK } : undefined}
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

// How far in from the edge the paper takes to go from see-through to solid,
// and how wide the blurred band under it is (wider, so its square inner
// corners stay hidden under solid paper).
const FEATHER = 30;
const SINK = "linear-gradient(to bottom, transparent, #000 36px, #000 calc(100% - 36px), transparent)";
const BAND = 52;

/**
 * The paper in the pond, with soft edges: towards the stones it thins out,
 * and the water shows through it, blurred, as if the page were sitting just
 * under the surface at its rim. The paper is a rounded slab, inset and
 * blurred, so its fade follows the sheet's curve round the corners instead of
 * meeting in a hard square. The backdrop blur is only computed in four thin
 * strips round the edge, which is all that's seen through.
 */
function SoftEdge() {
  const strip = "absolute backdrop-blur-[9px] backdrop-saturate-[1.15]";
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      <div className={cn(strip, "inset-x-0 top-0")} style={{ height: BAND }} />
      <div className={cn(strip, "inset-x-0 bottom-0")} style={{ height: BAND }} />
      <div className={cn(strip, "left-0")} style={{ top: BAND, bottom: BAND, width: BAND }} />
      <div className={cn(strip, "right-0")} style={{ top: BAND, bottom: BAND, width: BAND }} />
      <div
        className="absolute bg-paper"
        style={{ inset: FEATHER / 3, borderRadius: FEATHER * 1.1, filter: `blur(${FEATHER / 3}px)` }}
      />
    </div>
  );
}
