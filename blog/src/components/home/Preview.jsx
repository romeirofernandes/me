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
export function Preview({ post, views }) {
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
          {post ? <Peek post={post} views={views} /> : <About />}
        </m.div>
      </AnimatePresence>
    </div>
  );
}

function About() {
  return (
    <>
      <p className="text-[1.08rem] leading-[1.5] text-pretty text-ink-soft">
        i'm romeiro. i build websites, go to too many hackathons and write down how they went
        <span className="text-faint"> - wins, losses, 3am bugs.</span>
      </p>
      <dl className="mt-8 space-y-2 lg:mt-auto">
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
    </>
  );
}

function Fact({ name, children }) {
  return (
    <div className="flex items-baseline gap-4">
      <dt className="label w-24 shrink-0 text-faint">{name}</dt>
      <dd className="text-[0.95rem] text-muted">{children}</dd>
    </div>
  );
}

function Peek({ post, views }) {
  const numbers = [`${compact(post.words)} words`, `${post.minutes} min`, views ? `${compact(views)} views` : null].filter(Boolean);
  return (
    <>
      <p className="label text-faint">{formatDate(post.date, { year: true })}</p>
      <h2 className="mt-3 text-[1.45rem] leading-[1.2] tracking-[-0.015em] text-balance text-ink [overflow-wrap:anywhere]">{post.title}</h2>
      {post.description ? <p className="mt-3 text-pretty text-muted [overflow-wrap:anywhere]">{post.description}</p> : null}
      <p className="label mt-5 text-faint">{numbers.join(" · ")}</p>
      {post.headings.length > 0 && (
        <ol className="mt-6 space-y-1.5 border-l border-line pl-4">
          {post.headings.slice(0, 5).map((heading) => (
            <li key={heading.id} className="truncate text-[0.95rem] leading-snug text-ink-soft">
              {heading.text}
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
