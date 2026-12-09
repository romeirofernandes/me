import { useEffect, useState } from "react";
import { m, useScroll, useSpring, useMotionValueEvent } from "motion/react";
import { useCurrentHeading } from "@/lib/useCurrentHeading";
import { cn } from "@/lib/utils";

/**
 * A quiet reading rail on the right edge: one hairline that fills as you read,
 * a square for every heading, and the heading's name when you point at it.
 */
export function Ruler({ headings }) {
  const { scrollYProgress } = useScroll();
  const scaleY = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 });
  const [percent, setPercent] = useState(0);
  const marks = useHeadingPositions(headings);
  const current = useCurrentHeading(headings);

  useMotionValueEvent(scrollYProgress, "change", (v) => setPercent(Math.round(Math.min(1, Math.max(0, v)) * 100)));

  return (
    <nav aria-label="sections" className={cn(
        "fixed top-0 right-6 bottom-0 hidden w-20 flex-col items-center py-12 xl:flex",
        // over the pond the rail gets its own little frosted capsule
        "[[data-pond]_&]:inset-y-12 [[data-pond]_&]:right-4 [[data-pond]_&]:w-14 [[data-pond]_&]:rounded-full [[data-pond]_&]:bg-paper/85 [[data-pond]_&]:py-5 [[data-pond]_&]:shadow-[0_12px_30px_-12px_rgb(0_20_25/0.5)] [[data-pond]_&]:backdrop-blur-sm",
      )}>
      <span className="label w-full text-center text-faint tabular-nums">
        <span className="text-accent">{percent}</span>%
      </span>
      <div className="relative mt-4 w-px flex-1 bg-line">
        <m.div className="absolute inset-0 origin-top bg-accent" style={{ scaleY }} />
        {marks.map((mark) => (
          <Mark key={mark.id} mark={mark} passed={percent / 100 >= mark.at - 0.001} current={current === mark.id} />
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
          passed ? "border-accent bg-accent" : "border-line-strong bg-paper",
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
  useEffect(() => {
    const measure = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      if (max <= 0) return;
      setMarks(
        headings.flatMap(({ id, text }) => {
          const el = document.getElementById(id);
          if (!el) return [];
          const y = el.getBoundingClientRect().top + scrollY - innerHeight * 0.35;
          return [{ id, text, at: Math.min(1, Math.max(0, y / max)) }];
        }),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [headings]);
  return marks;
}

/** A thin bar across the top on small screens. */
export function ProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 });
  return <m.div className="fixed inset-x-0 top-0 z-40 h-0.5 origin-left bg-accent xl:hidden" style={{ scaleX }} />;
}
