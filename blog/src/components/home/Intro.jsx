import { m, useReducedMotion } from "motion/react";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { isBirthday } from "@/lib/birthday";
import { AgeCounter } from "./AgeCounter";

const facts = [
  ["plays", "guitar, sometimes"],
  ["overthinks", "fpl, every gameweek"],
  ["loves", "exploring new tech"],
];

export function Intro() {
  const reduced = useReducedMotion();
  const item = { variants: blurIn(reduced, { y: 10, blur: 8 }), transition: { duration: 0.7, ease: EASE_OUT } };
  return (
    <m.section
      initial="hidden"
      animate="visible"
      variants={{ visible: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } } }}
      aria-label="about"
    >
      <m.h1 {...item} className="max-w-[46rem] text-[clamp(1.6rem,3.4vw,2.35rem)] leading-[1.22] tracking-[-0.015em] text-balance text-ink">
        hi, i'm romeiro. ever wondered what happens between signing up for a hackathon and walking out with a cheque{" "}
        <span className="text-faint">- or without one?</span> this is where i write that down.
      </m.h1>
      <m.dl {...item} className="mt-7 flex flex-wrap gap-x-7 gap-y-2.5">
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
      </m.dl>
    </m.section>
  );
}

function Fact({ name, children }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="label text-faint">{name}</dt>
      <dd className="text-[0.98rem] text-ink-soft">{children}</dd>
    </div>
  );
}
