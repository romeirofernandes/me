import { useEffect, useState } from "react";
import { useScroller } from "./scroller";

/** The heading the reader is currently under. */
export function useCurrentHeading(headings) {
  const [current, setCurrent] = useState(null);
  const scroller = useScroller();
  useEffect(() => {
    if (!scroller) return undefined;
    const els = headings.map(({ id }) => document.getElementById(id)).filter(Boolean);
    if (!els.length) return undefined;
    const onScroll = () => {
      let active = null;
      const box = scroller.getBoundingClientRect();
      for (const el of els) if (el.getBoundingClientRect().top - box.top < box.height * 0.35) active = el.id;
      setCurrent(active);
    };
    onScroll();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [headings, scroller]);
  return current;
}
