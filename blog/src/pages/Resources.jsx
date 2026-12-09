import { m, useReducedMotion } from "motion/react";
import { PageShell } from "@/components/layout/PageShell";
import { resources } from "@/content/resources";
import { blurIn } from "@/lib/motion";
import { useTitle } from "@/lib/useTitle";

export default function Resources() {
  useTitle("resources");
  const reduced = useReducedMotion();
  return (
    <PageShell intro={<p className="text-[0.95rem] leading-snug text-ink-soft">the tabs i keep reopening while building websites.</p>}>
      <div className="mx-auto max-w-2xl pt-14">
        <h1 className="text-3xl text-ink">resources.</h1>
        <p className="mt-3 text-muted">some cool stuff i refer to every now and then - bookmark whatever you like.</p>
        <m.ul
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.025, delayChildren: 0.15 } } }}
          className="mt-10 border-t border-line"
        >
          {resources.map((r) => (
            <m.li key={r.url} variants={blurIn(reduced, { y: 4, blur: 4 })}>
              <a
                href={r.url}
                target="_blank"
                rel="noreferrer"
                className="group -mx-3 flex items-baseline rounded-md px-3 py-2.5 transition-colors hover:bg-accent-wash"
              >
                <span className="text-ink transition-colors group-hover:text-accent-ink">{r.what}</span>
                <span className="leader" />
                <span className="label shrink-0 text-faint transition-colors group-hover:text-accent">
                  {r.host}
                  <span className="ml-1 inline-block transition-transform duration-300 ease-(--ease-out) group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
                </span>
              </a>
            </m.li>
          ))}
        </m.ul>
      </div>
    </PageShell>
  );
}
