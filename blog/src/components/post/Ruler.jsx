import { useEffect, useState } from "react";
import { m, useScroll, useSpring, useTransform, useMotionValueEvent } from "motion/react";
import { cn } from "@/lib/utils";
import { useCurrentHeading } from "@/lib/useCurrentHeading";

const TICKS = 60;

/**
 * The reading ruler on the right edge. A tick per step of the page, a longer
 * one per heading, and a marker that rides down as you read.
 */
export function Ruler({ headings }) {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 });
  const top = useTransform(progress, (v) => `${v * 100}%`);
  const [value, setValue] = useState("0.00");
  const [marks, setMarks] = useState([]);
  const [hover, setHover] = useState(null);
  const current = useCurrentHeading(headings);

  useMotionValueEvent(scrollYProgress, "change", (v) => setValue(Math.min(1, Math.max(0, v)).toFixed(2)));

  // where each heading sits along the page, as a fraction of the scroll
  useEffect(() => {
    const measure = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setMarks(
        headings
          .map(({ id, text }) => {
            const el = document.getElementById(id);
            if (!el) return null;
            const y = el.getBoundingClientRect().top + scrollY - 96;
            return { id, text, at: Math.min(1, Math.max(0, y / max)) };
          })
          .filter(Boolean),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [headings]);

  return (
    <div className="fixed top-0 right-0 bottom-0 hidden w-24 flex-col items-end pt-10 pb-24 pr-5 xl:flex" aria-label="reading progress">
      <span className="label mb-3 text-accent tabular-nums">{value}</span>
      <div className="relative flex-1">
        <div className="absolute inset-y-0 right-0 flex flex-col justify-between" aria-hidden="true">
          {Array.from({ length: TICKS }, (_, i) => (
            <span key={i} className={cn("h-px bg-line-strong", i % 5 === 0 ? "w-3" : "w-1.5")} />
          ))}
        </div>
        {marks.map((mark) => (
          <a
            key={mark.id}
            href={`#${mark.id}`}
            data-plain
            onPointerEnter={() => setHover(mark.id)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(mark.id)}
            onBlur={() => setHover(null)}
            className="group absolute right-0 flex h-3 -translate-y-1/2 items-center"
            style={{ top: `${mark.at * 100}%` }}
          >
            <m.span
              initial={false}
              animate={{ opacity: hover === mark.id ? 1 : 0, x: hover === mark.id ? 0 : 6, filter: hover === mark.id ? "blur(0px)" : "blur(2px)" }}
              transition={{ duration: 0.2 }}
              className="label pointer-events-none absolute right-8 rounded-sm bg-surface px-1.5 py-0.5 whitespace-nowrap text-ink shadow-card"
            >
              {mark.text}
            </m.span>
            <span className={cn("h-px w-6 transition-colors", current === mark.id ? "bg-accent" : "bg-ink/50 group-hover:bg-accent")} />
          </a>
        ))}
        <m.span className="absolute right-0 h-0.5 w-9 -translate-y-1/2 bg-accent" style={{ top }} aria-hidden="true" />
      </div>
    </div>
  );
}

/** A thin bar across the top on small screens. */
export function ProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 });
  return <m.div className="fixed inset-x-0 top-0 z-40 h-0.5 origin-left bg-accent xl:hidden" style={{ scaleX }} />;
}
