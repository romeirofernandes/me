import { m, useReducedMotion } from "motion/react";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { LINKS } from "@/content/links";
import { isBirthday } from "@/lib/birthday";
import { AgeCounter } from "./AgeCounter";

const facts = [
  ["plays", "guitar, sometimes"],
  ["overthinks", "fpl, every gameweek"],
  ["loves", "exploring new tech"],
];

export function About() {
  const reduced = useReducedMotion();
  const item = { variants: blurIn(reduced), transition: { duration: 0.6, ease: EASE_OUT } };
  return (
    <m.div
      initial="hidden"
      animate="visible"
      variants={{ visible: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } }}
      className="flex flex-col lg:min-h-0"
    >
      <m.p {...item} className="label text-faint">
        about
      </m.p>
      <m.p {...item} className="mt-4 text-[1.35rem] leading-[1.45] text-pretty text-ink">
        hi, i'm romeiro. ever wondered what happens between signing up for a hackathon and walking out with a cheque - or
        without one? this is where i write that down.
      </m.p>
      <m.p {...item} className="mt-3 text-muted">
        the builds, the bugs, the 4am pivots and the people. some of it is technical, most of it is lore, all of it is lowercase.
      </m.p>

      <m.div {...item} className="mt-9">
        <p className="label border-b border-line pb-2 text-faint">fun facts</p>
        <dl className="mt-3 flex flex-col gap-2">
          <div className="flex items-baseline">
            <dt className="label text-faint">age</dt>
            <span className="leader" />
            <dd className="label text-accent">
              <AgeCounter /> yrs
            </dd>
          </div>
          {isBirthday() && (
            <div className="flex items-baseline">
              <dt className="label text-faint">today</dt>
              <span className="leader" />
              <dd className="label text-accent">is my birthday :)</dd>
            </div>
          )}
          {facts.map(([what, value]) => (
            <div key={what} className="flex items-baseline">
              <dt className="label text-faint">{what}</dt>
              <span className="leader" />
              <dd className="text-[0.95rem] text-ink-soft">{value}</dd>
            </div>
          ))}
        </dl>
      </m.div>

      <m.ul {...item} className="mt-7 flex flex-wrap gap-x-5 gap-y-2 lg:mt-auto lg:pt-7">
        {Object.entries(LINKS).map(([name, href]) => (
          <li key={name}>
            <a href={href} target="_blank" rel="noreferrer" className="label link-draw text-muted hover:text-ink">
              {name === "portfolio" ? "romeiro.dev" : name} ↗
            </a>
          </li>
        ))}
      </m.ul>
    </m.div>
  );
}
