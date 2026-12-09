import { Link } from "react-router-dom";
import { m, useReducedMotion } from "motion/react";
import { PageShell } from "@/components/layout/PageShell";
import { FigurePanel } from "@/components/home/FigurePanel";
import { SwitchFigure } from "@/components/home/SwitchFigure";
import { PostIndex } from "@/components/home/PostIndex";
import { Stats } from "@/components/home/Stats";
import { Newsletter } from "@/components/ui/Newsletter";
import { posts, formatDate } from "@/lib/posts";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { useTitle } from "@/lib/useTitle";

export default function Home() {
  useTitle();
  const reduced = useReducedMotion();
  const latest = posts[0];

  return (
    <PageShell
      intro={
        <p className="text-[0.95rem] leading-snug text-ink-soft">
          notes on the things i build, the hackathons i lose (and sometimes win) and the lore in between.
          <span className="mt-1 block font-semibold text-ink">written by romeiro.</span>
        </p>
      }
    >
      <m.div
        initial="hidden"
        animate="visible"
        variants={{ visible: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } } }}
        className="grid gap-10 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16 lg:pt-14"
      >
        <div className="flex flex-col gap-6">
          <m.p variants={blurIn(reduced)} transition={{ duration: 0.6, ease: EASE_OUT }} className="text-lg leading-relaxed text-ink">
            ever wondered what actually happens between signing up for a hackathon and walking out with a cheque - or without one? this is where i write that down. the builds, the bugs, the 4am pivots and the people.
          </m.p>
          <m.p variants={blurIn(reduced)} transition={{ duration: 0.6, ease: EASE_OUT }} className="text-ink-soft">
            some of it is technical, most of it is lore. all of it is lowercase.
          </m.p>
          {latest && (
            <m.div variants={blurIn(reduced)} transition={{ duration: 0.6, ease: EASE_OUT }}>
              <Link
                to={`/blogs/${latest.slug}`}
                className="group mt-2 block rounded-lg border border-line bg-surface p-4 shadow-card transition-[transform,box-shadow] duration-300 ease-(--ease-out) hover:-translate-y-0.5 active:scale-[0.99]"
              >
                <div className="flex items-center justify-between">
                  <span className="label flex items-center gap-2 text-accent">
                    <span className="relative flex size-1.5">
                      <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-60" />
                      <span className="size-1.5 rounded-full bg-accent" />
                    </span>
                    latest
                  </span>
                  <span className="label text-faint">{formatDate(latest.date, { year: true })}</span>
                </div>
                <p className="mt-3 text-xl leading-snug text-ink">{latest.title}</p>
                <p className="mt-1 text-[0.95rem] leading-snug text-muted">{latest.description}</p>
                <span className="label mt-4 inline-flex items-center gap-1.5 text-ink">
                  read it
                  <span className="transition-transform duration-300 ease-(--ease-out) group-hover:translate-x-1">→</span>
                </span>
              </Link>
            </m.div>
          )}
        </div>
        <m.div variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}>
          <FigurePanel number="000" title="mechanical key switch" note="every post starts here">
            <SwitchFigure className="mx-auto max-w-[560px]" />
          </FigurePanel>
        </m.div>
      </m.div>

      <PostIndex />
      <Stats />
      <Newsletter className="mx-auto mt-16 max-w-2xl" />
    </PageShell>
  );
}
