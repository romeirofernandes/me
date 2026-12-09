import { useEffect, useState } from "react";

/** The heading the reader is currently under. */
export function useCurrentHeading(headings) {
  const [current, setCurrent] = useState(null);
  useEffect(() => {
    const els = headings.map(({ id }) => document.getElementById(id)).filter(Boolean);
    if (!els.length) return;
    const onScroll = () => {
      let active = null;
      for (const el of els) if (el.getBoundingClientRect().top < innerHeight * 0.35) active = el.id;
      setCurrent(active);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, [headings]);
  return current;
}
