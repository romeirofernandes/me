import { Fragment } from "react";
import { Link } from "react-router-dom";
import { m, useReducedMotion } from "motion/react";
import { EASE_OUT, blurIn } from "@/lib/motion";

/**
 * A page set like a post: a crumb above, then a sheet of paper with a
 * centred header (a line of facts, the title, a line of intro) and the page
 * underneath, arriving a section at a time.
 */
export function Paper({ crumb, meta, title, intro, children }) {
  return (
    <div className="min-w-0 pt-6">
      <p className="rise label mb-4 flex h-7 items-center gap-1.5 text-faint">
        <Link to="/" className="shrink-0 transition-colors hover:text-ink">
          romeiro&apos;s blog
        </Link>
        <span>/</span>
        <span className="truncate text-ink">{crumb}</span>
      </p>

      <article className="card rounded-sm bg-surface px-5 pt-14 pb-16 shadow-card sm:px-10 sm:pt-20 lg:px-16">
        <PaperHeader meta={meta} title={title} intro={intro} />

        <div className="stagger mx-auto mt-14 flex max-w-[38rem] flex-col gap-16 [--from:320ms]">{children}</div>
      </article>
    </div>
  );
}

/** A titled part of a Paper page, with an id the left column can jump to. */
export function Section({ id, title, note, children }) {
  return (
    <section>
      <div id={id} className="flex items-baseline justify-between gap-4">
        <h2 className="text-[1.375rem] leading-[1.3] font-medium tracking-[-0.01em] text-ink">{title}</h2>
        {note ? <span className="label shrink-0 text-faint">{note}</span> : null}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function PaperHeader({ meta, title, intro }) {
  const reduced = useReducedMotion();
  return (
    <m.header
      initial="hidden"
      animate="visible"
      variants={{ visible: { transition: { staggerChildren: 0.07 } } }}
      className="mx-auto max-w-[38rem] text-center"
    >
      <m.p variants={blurIn(reduced)} className="label flex flex-wrap items-center justify-center gap-2 text-muted">
        {meta.map((fact, i) => (
          <Fragment key={fact}>
            {i > 0 && <span className="text-line-strong">|</span>}
            <span className="tabular-nums">{fact}</span>
          </Fragment>
        ))}
      </m.p>
      <m.h1
        variants={blurIn(reduced, { y: 10, blur: 8 })}
        transition={{ duration: 0.7, ease: EASE_OUT }}
        className="mt-5 text-[clamp(2rem,5vw,3rem)] leading-[1.08] tracking-[-0.02em] text-balance text-ink"
      >
        {title}
      </m.h1>
      <m.p variants={blurIn(reduced)} className="mt-4 text-lg leading-snug text-pretty text-muted">
        {intro}
      </m.p>
      <m.div variants={blurIn(reduced)} className="rule-ticks mx-auto mt-8 w-12" />
    </m.header>
  );
}
