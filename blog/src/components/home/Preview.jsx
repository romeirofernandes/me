import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { compact, formatDate } from "@/lib/posts";
import { EASE_OUT } from "@/lib/motion";
import { isBirthday } from "@/lib/birthday";
import { AgeCounter } from "./AgeCounter";

const facts = [
  ["plays", "guitar, four chords"],
  ["overthinks", "fpl transfers"],
  ["loves", "whatever shipped today"],
];

/** The right-hand pane: about me by default, a peek at a post while you hover one. */
export function Preview({ post, views, number }) {
  const reduced = useReducedMotion();
  const swap = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 6, filter: "blur(4px)" },
        animate: { opacity: 1, y: 0, filter: "blur(0px)" },
        exit: { opacity: 0, y: -4, filter: "blur(4px)" },
      };
  return (
    <div className="relative flex flex-1 flex-col">
      <AnimatePresence mode="wait" initial={false}>
        <m.div key={post?.slug ?? "about"} {...swap} transition={{ duration: 0.22, ease: EASE_OUT }} className="flex flex-1 flex-col">
          {post ? <Peek post={post} views={views} number={number} /> : <About />}
        </m.div>
      </AnimatePresence>
    </div>
  );
}

function About() {
  return (
    <>
      <p className="label text-faint">about</p>
      <p className="mt-4 text-[1.3rem] leading-[1.35] tracking-[-0.01em] text-pretty text-ink">
        i'm romeiro. i build websites, go to too many hackathons and write down how they went
        <span className="text-faint"> - wins, losses, 3am bugs.</span>
      </p>
      <dl className="mt-7 border-t border-dashed border-line-strong lg:mt-auto">
        <Fact name="age">
          <span className="font-pixel text-[0.8rem] text-accent">
            <AgeCounter />
          </span>
        </Fact>
        {isBirthday() && <Fact name="today">it's my birthday :)</Fact>}
        {facts.map(([name, value]) => (
          <Fact key={name} name={name}>
            {value}
          </Fact>
        ))}
      </dl>
      <p className="label mt-5 hidden leading-relaxed text-faint lg:block">
        hover a post to peek at it
      </p>
    </>
  );
}

function Fact({ name, children }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-dashed border-line-strong py-2.5">
      <dt className="label shrink-0 text-faint">{name}</dt>
      <dd className="text-right text-[0.95rem] text-ink-soft">{children}</dd>
    </div>
  );
}

function Peek({ post, views, number }) {
  return (
    <>
      <p className="label flex gap-2 text-faint">
        <span className="text-accent">no. {number}</span>
        <span className="text-line-strong">/</span>
        {formatDate(post.date, { year: true })}
      </p>
      <h2 className="mt-4 text-[1.6rem] leading-[1.15] tracking-[-0.015em] text-balance text-ink [overflow-wrap:anywhere]">{post.title}</h2>
      {post.description ? <p className="mt-3 text-pretty text-muted [overflow-wrap:anywhere]">{post.description}</p> : null}
      <dl className="mt-6 grid grid-cols-3 border-y border-dashed border-line-strong">
        <Stat name="words" value={compact(post.words)} />
        <Stat name="minutes" value={post.minutes} />
        <Stat name="views" value={views ? compact(views) : "—"} />
      </dl>
      {post.headings.length > 0 && (
        <>
          <p className="label mt-6 text-faint">inside</p>
          <ol className="mt-2 space-y-1">
            {post.headings.slice(0, 5).map((heading, i) => (
              <li key={heading.id} className="flex gap-3 text-[0.95rem] leading-snug text-ink-soft">
                <span className="label w-4 shrink-0 pt-1 text-faint">{i + 1}</span>
                <span className="truncate">{heading.text}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      <p className="label mt-6 text-accent lg:mt-auto lg:pt-6">click to read →</p>
    </>
  );
}

function Stat({ name, value }) {
  return (
    <div className="py-3 not-first:border-l not-first:border-dashed not-first:border-line-strong not-first:pl-4">
      <dd className="text-xl text-ink tabular-nums">{value}</dd>
      <dt className="label text-faint">{name}</dt>
    </div>
  );
}
