import { useEffect, useState } from "react";
import { m, useScroll, useSpring, useMotionValueEvent } from "motion/react";
import { useCurrentHeading } from "@/lib/useCurrentHeading";
import { cn } from "@/lib/utils";
import { headingTarget, scrollToHeading } from "@/lib/scrollTo";
import { useScroller, useScrollerRef } from "@/lib/scroller";
import { PebbleRim } from "@/components/pond/PebbleRim";
import { usePondActive } from "@/components/pond/active";

/**
 * A quiet reading rail on the right edge: one hairline that fills as you read,
 * a square for every heading, and the heading's name when you point at it.
 */
export function Ruler({ headings }) {
  const container = useScrollerRef();
  const { scrollYProgress } = useScroll({ container });
  const scaleY = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 });
  const [progress, setProgress] = useState(0);
  const percent = Math.round(progress * 100);
  const marks = useHeadingPositions(headings);
  const current = useCurrentHeading(headings);
  const pond = usePondActive();

  useMotionValueEvent(scrollYProgress, "change", (v) => setProgress(Math.min(1, Math.max(0, v))));

  return (
    <nav
      aria-label="sections"
      className={cn(
        "fixed top-0 right-6 bottom-0 hidden w-20 flex-col items-center py-12 xl:flex",
        // over the pond the rail is its own little island, walled in stones like the page
        pond && "inset-y-12 right-5 w-14 rounded-[28px] bg-paper py-5 shadow-[0_16px_36px_-14px_rgb(0_20_25/0.55)]",
      )}
    >
      {pond ? <PebbleRim radius={28} scale={0.36} className="z-0" /> : null}
      <span className="label w-full text-center text-faint tabular-nums">
        <span className="text-accent">{percent}</span>%
      </span>
      <div className="relative mt-4 w-px flex-1 bg-ink/25 dark:bg-line-strong">
        <m.div className="absolute inset-0 origin-top bg-accent" style={{ scaleY }} />
        {marks.map((mark) => (
          <Mark key={mark.id} mark={mark} passed={progress >= mark.at - 0.002} current={current === mark.id} />
        ))}
      </div>
    </nav>
  );
}

function Mark({ mark, passed, current }) {
  const [hover, setHover] = useState(false);
  return (
    <a
      href={`#${mark.id}`}
      onClick={(e) => scrollToHeading(e, mark.id)}
      aria-label={mark.text}
      aria-current={current ? "location" : undefined}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      className="group absolute left-1/2 grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center"
      style={{ top: `${mark.at * 100}%` }}
    >
      <span
        className={cn(
          "block size-[7px] border transition-[background-color,border-color,scale] duration-300 ease-(--ease-out) group-hover:scale-125",
          passed ? "border-accent bg-accent" : "border-ink/40 bg-paper dark:border-line-strong",
          current && "scale-125",
        )}
      />
      <m.span
        initial={false}
        animate={{ opacity: hover ? 1 : 0, x: hover ? 0 : 4, filter: hover ? "blur(0px)" : "blur(2px)" }}
        transition={{ duration: 0.18 }}
        className="label pointer-events-none absolute right-7 rounded-[4px] bg-ink px-2 py-1 whitespace-nowrap text-paper"
      >
        {mark.text}
      </m.span>
    </a>
  );
}

/** Where each heading sits along the page, as a fraction of the scroll. */
function useHeadingPositions(headings) {
  const [marks, setMarks] = useState([]);
  const scroller = useScroller();
  useEffect(() => {
    if (!scroller) return undefined;
    const measure = () => {
      const max = scroller.scrollHeight - scroller.clientHeight;
      if (max <= 0) return;
      setMarks(
        headings.flatMap(({ id, text }) => {
          const el = document.getElementById(id);
          if (!el) return [];
          // exactly where a click on the mark scrolls to
          return [{ id, text, at: headingTarget(scroller, el) / max }];
        }),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    // re-measure whenever anything in the page changes size (images loading in)
    observer.observe(scroller);
    for (const child of scroller.children) observer.observe(child);
    return () => observer.disconnect();
  }, [headings, scroller]);
  return marks;
}

/** A thin bar across the top on small screens. */
export function ProgressBar() {
  const container = useScrollerRef();
  const { scrollYProgress } = useScroll({ container });
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 });
  return <m.div className="fixed inset-x-0 top-0 z-40 h-0.5 origin-left bg-accent xl:hidden" style={{ scaleX }} />;
}
