import { m, useReducedMotion } from "motion/react";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { isBirthday } from "@/lib/birthday";
import { AgeCounter } from "./AgeCounter";

const facts = ["plays guitar, badly", "fpl manager, also badly", "always trying new tech"];

export function Intro() {
  const reduced = useReducedMotion();
  const item = { variants: blurIn(reduced, { y: 8, blur: 6 }), transition: { duration: 0.6, ease: EASE_OUT } };
  return (
    <m.section
      initial="hidden"
      animate="visible"
      variants={{ visible: { transition: { staggerChildren: 0.07 } } }}
      aria-label="about"
    >
      <m.h1 {...item} className="text-[clamp(1.75rem,4vw,2.5rem)] leading-[1.15] tracking-[-0.02em] text-balance text-ink">
        notes from hackathons, internships and whatever i'm building.
      </m.h1>
      <m.p {...item} className="mt-4 max-w-[36rem] text-[1.1rem] leading-relaxed text-pretty text-muted">
        i'm romeiro, a computer engineering student who makes websites and signs up for way too many hackathons. i write
        here about how they actually went - wins, losses and the 3am bugs in between.
      </m.p>
      <m.ul {...item} className="label mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-faint">
        <li>
          age <span className="text-accent tabular-nums"><AgeCounter /></span>
        </li>
        {isBirthday() && <li className="text-accent">it's my birthday today :)</li>}
        {facts.map((fact) => (
          <li key={fact} className="flex items-center gap-3 before:text-line-strong before:content-['/']">
            {fact}
          </li>
        ))}
      </m.ul>
    </m.section>
  );
}
