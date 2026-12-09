import { m, useReducedMotion } from "motion/react";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { isBirthday } from "@/lib/birthday";
import { AgeCounter } from "./AgeCounter";
import { Patch } from "@/components/ui/Patch";

const facts = [
  ["plays", "guitar, sometimes"],
  ["overthinks", "fpl, every gameweek"],
  ["loves", "exploring new tech"],
];

export function Intro() {
  const reduced = useReducedMotion();
  const item = { variants: blurIn(reduced, { y: 10, blur: 8 }), transition: { duration: 0.7, ease: EASE_OUT } };
  return (
    <Patch as="section" aria-label="about" className="grid gap-10 px-5 py-10 sm:px-12 sm:py-14 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-end lg:gap-14">
      <m.h1 initial="hidden" animate="visible" {...item} className="max-w-[46rem] text-[clamp(1.6rem,3.4vw,2.35rem)] leading-[1.22] tracking-[-0.015em] text-balance text-ink">
        hi, i'm romeiro. ever wondered what happens between signing up for a hackathon and walking out with a cheque{" "}
        <span className="text-faint">- or without one?</span> this is where i write that down.
      </m.h1>
      <m.dl initial="hidden" animate="visible" variants={item.variants} transition={{ ...item.transition, delay: 0.15 }} className="flex flex-col divide-y divide-dashed divide-line-strong border-y border-dashed border-line-strong lg:border-t-0">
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
    </Patch>
  );
}

function Fact({ name, children }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="label text-faint">{name}</dt>
      <dd className="text-right text-[0.98rem] text-ink-soft">{children}</dd>
    </div>
  );
}
