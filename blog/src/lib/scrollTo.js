import { getLenis, getScroller } from "./scroller";

// How far below the top of the page a section lands when you jump to it.
const GAP = 32;

/**
 * Where the page scrolls to for a heading. The sidebar lights a section up at
 * exactly this spot too, so jumping to one always highlights it.
 */
export function headingTarget(scroller, el) {
  // Measure layout before the entrance animation shifts the heading.
  let top = -GAP;
  for (let node = el; node && node !== scroller; node = node.offsetParent) {
    top += node.offsetTop;
    if (node !== el) top += node.clientTop;
  }
  return Math.min(Math.max(0, top), Math.max(0, scroller.scrollHeight - scroller.clientHeight));
}

// Glide to a heading instead of jumping, and keep the address bar in step.
export function scrollToHeading(event, id) {
  const el = document.getElementById(id);
  if (!el) return;
  event.preventDefault();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scroller = getScroller();
  const lenis = getLenis();
  if (scroller && lenis) {
    // images further down load in as the page passes them, moving the heading
    // mid-glide; so measure again on landing and finish the last bit
    const go = (tries) => {
      lenis.resize();
      lenis.scrollTo(headingTarget(scroller, el), {
        duration: tries ? 0.5 : 1.1,
        immediate: still,
        onComplete: () => {
          if (tries < 3 && Math.abs(headingTarget(scroller, el) - scroller.scrollTop) > 2) go(tries + 1);
        },
      });
    };
    go(0);
  } else el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  history.replaceState(history.state, "", `#${id}`);
}
