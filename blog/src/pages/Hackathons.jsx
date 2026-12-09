import { m, useReducedMotion } from "motion/react";
import { PageShell } from "@/components/layout/PageShell";
import { hackathons } from "@/content/hackathons";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { useTitle } from "@/lib/useTitle";
import { cn } from "@/lib/utils";

const tone = (h) => (h.place ? "text-accent" : h.placed ? "text-ink" : "text-faint");

export default function Hackathons() {
  useTitle("hackathons");
  const reduced = useReducedMotion();
  const podiums = hackathons.filter((h) => h.place).length;
  const wins = hackathons.filter((h) => h.place === 1).length;
  const rows = [
    ["entered", hackathons.length],
    ["podiums", podiums],
    ["wins", wins],
    ["podium rate", `${Math.round((podiums / hackathons.length) * 100)}%`],
  ];

  return (
    <PageShell intro={<p className="text-[0.95rem] leading-snug text-ink-soft">the wins, the losses and everything in between. mostly losses, honestly.</p>}>
      <div className="mx-auto max-w-2xl pt-14">
        <h1 className="text-3xl text-ink">hackathons.</h1>

        <div className="mt-8 flex flex-wrap gap-1" aria-hidden="true">
          {hackathons.map((h, i) => (
            <m.span
              key={h.name}
              title={`${h.name} - ${h.result}`}
              initial={reduced ? false : { opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + i * 0.03, duration: 0.4, ease: EASE_OUT }}
              className={cn("size-5", h.place ? "bg-accent" : h.placed ? "bg-accent-line" : "border border-line-strong")}
            />
          ))}
        </div>
        <p className="label mt-3 flex flex-wrap gap-x-4 gap-y-1 text-faint">
          <span className="flex items-center gap-1.5"><span className="size-2 bg-accent" /> podium</span>
          <span className="flex items-center gap-1.5"><span className="size-2 bg-accent-line" /> placed</span>
          <span className="flex items-center gap-1.5"><span className="size-2 border border-line-strong" /> lost</span>
        </p>

        <dl className="mt-10 grid grid-cols-2 gap-x-12 gap-y-2 border-y border-ink py-4 sm:grid-cols-4 sm:gap-x-6">
          {rows.map(([name, value]) => (
            <div key={name}>
              <dt className="label text-faint">{name}</dt>
              <dd className="mt-1 text-2xl text-ink tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <m.ol
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.03, delayChildren: 0.2 } } }}
          className="mt-8 flex flex-col-reverse"
        >
          {hackathons.map((h, i) => (
            <m.li key={h.name} variants={blurIn(reduced, { y: 4, blur: 4 })} className="flex items-baseline py-1.5">
              <span className="label w-8 shrink-0 text-faint">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-ink">{h.name}</span>
              <span className="leader" />
              <span className={cn("label shrink-0", tone(h))}>{h.result}</span>
            </m.li>
          ))}
        </m.ol>
      </div>
    </PageShell>
  );
}
