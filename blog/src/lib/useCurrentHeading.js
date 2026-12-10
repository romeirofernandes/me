import { useEffect, useState } from "react";
import { useScroller } from "./scroller";
import { headingTarget } from "./scrollTo";

/** The heading the reader is currently under. */
export function useCurrentHeading(headings) {
  const [current, setCurrent] = useState(null);
  const scroller = useScroller();
  useEffect(() => {
    if (!scroller) return undefined;
    const onScroll = () => {
      // looked up each time: the post's body loads in after the page
      const els = headings.map(({ id }) => document.getElementById(id)).filter(Boolean);
      let active = null;
      // the last heading you've scrolled to or past - the same spot the
      // reading rail marks, so the rail fills to a mark as its section lights up
      for (const el of els) if (headingTarget(scroller, el) <= scroller.scrollTop + 2) active = el.id;
      setCurrent(active);
    };
    onScroll();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [headings, scroller]);
  return current;
}
