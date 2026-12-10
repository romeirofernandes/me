import { getScroller } from "./scroller";

// How far below the top of the page a section lands when you jump to it.
const GAP = 32;

/**
 * Where the page scrolls to for a heading. The reading rail puts its marks at
 * exactly this spot too, so jumping to a section fills the rail up to its mark.
 */
export function headingTarget(scroller, el) {
  const top = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - GAP;
  return Math.min(Math.max(0, top), Math.max(0, scroller.scrollHeight - scroller.clientHeight));
}

// Glide to a heading instead of jumping, and keep the address bar in step.
export function scrollToHeading(event, id) {
  const el = document.getElementById(id);
  if (!el) return;
  event.preventDefault();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scroller = getScroller();
  if (scroller) scroller.scrollTo({ top: headingTarget(scroller, el), behavior: still ? "auto" : "smooth" });
  else el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  history.replaceState(history.state, "", `#${id}`);
}
