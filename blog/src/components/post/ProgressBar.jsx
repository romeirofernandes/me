import { m, useScroll, useSpring } from "motion/react";
import { useScrollerRef } from "@/lib/scroller";

/** A thin bar across the top on small screens. */
export function ProgressBar() {
  const container = useScrollerRef();
  const { scrollYProgress } = useScroll({ container });
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 });
  return <m.div className="fixed inset-x-0 top-0 z-40 h-0.5 origin-left bg-accent xl:hidden" style={{ scaleX }} />;
}
