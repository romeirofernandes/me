import { useState } from "react";
import { Link } from "react-router-dom";
import { RailPage, SectionList } from "@/components/layout/SideRail";
import { Paper, Section } from "@/components/layout/Paper";
import { hackathons } from "@/content/hackathons";
import { useTitle } from "@/lib/useTitle";
import { cn } from "@/lib/utils";

const PLACE = { 1: "1st", 2: "2nd", 3: "3rd" };
const pad = (n) => String(n).padStart(2, "0");

// numbered in the order they happened, then sorted into how they went
const all = hackathons.map((h, i) => ({ ...h, n: i + 1 }));
const podiums = all.filter((h) => h.place).reverse();
const placed = all.filter((h) => h.placed).reverse();
const lost = all.filter((h) => !h.place && !h.placed).reverse();
const wins = podiums.filter((h) => h.place === 1).length;

const sections = [
  { id: "the-run", text: "the run", count: all.length },
  { id: "podiums", text: "podiums", count: podiums.length },
  { id: "placed", text: "placed", count: placed.length },
  { id: "lost", text: "lost", count: lost.length },
];

export default function Hackathons() {
  useTitle("hackathons");
  return (
    <RailPage rail={<SectionList label="hackathons" sections={sections} />}>
      <Paper
        crumb="hackathons"
        meta={[`${all.length} entered`, `${podiums.length} podiums`, `${wins} wins`, `${Math.round((podiums.length / all.length) * 100)}% podium rate`]}
        title="hackathons."
        intro="the wins, the losses and everything in between. mostly losses, honestly."
      >
        <Section id="the-run" title="the run" note="oldest first">
          <Run />
        </Section>

        <Section id="podiums" title="podiums" note={`${podiums.length} of ${all.length}`}>
          <ul className="grid gap-3 sm:grid-cols-2">
            {podiums.map((h) => (
              <li key={h.name} className="flex flex-col rounded-sm border border-line bg-paper p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-pixel text-xl tracking-wide text-accent uppercase">{/^\d/.test(h.result) ? PLACE[h.place] : h.result}</span>
                  <span className="label text-faint tabular-nums">#{pad(h.n)}</span>
                </div>
                <p className="mt-3 text-lg leading-snug text-ink">{h.name}</p>
                <Story h={h} className="mt-auto self-start pt-3" />
              </li>
            ))}
          </ul>
        </Section>

        <Section id="placed" title="placed" note="close, no podium">
          <ul className="flex flex-col">
            {placed.map((h) => (
              <li key={h.name} className="flex items-baseline py-2">
                <span className="label w-9 shrink-0 text-faint tabular-nums">{pad(h.n)}</span>
                <span className="text-ink">{h.name}</span>
                <span className="leader" />
                <span className="label shrink-0 text-accent-ink">{h.result}</span>
                {h.post ? <Story h={h} className="ml-4 shrink-0" short /> : null}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="lost" title="lost" note={`${lost.length} of ${all.length}`}>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
            {lost.map((h) => (
              <li key={h.name} className="flex items-baseline gap-2 py-1.5">
                <span className="label w-6 shrink-0 text-faint tabular-nums">{pad(h.n)}</span>
                {h.post ? (
                  <Link to={`/blogs/${h.post}`} className="link-draw truncate text-muted hover:text-ink">
                    {h.name}
                  </Link>
                ) : (
                  <span className="truncate text-muted">{h.name}</span>
                )}
              </li>
            ))}
          </ul>
        </Section>
      </Paper>
    </RailPage>
  );
}

// Every hackathon as a square, in order; point at one to see which it was.
function Run() {
  const [at, setAt] = useState(null);
  const shown = at == null ? null : all[at];
  return (
    <div>
      <ol className="grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(19,minmax(0,1fr))] sm:gap-1" onPointerLeave={() => setAt(null)}>
        {all.map((h, i) => (
          <li key={h.name}>
            <span
              tabIndex={0}
              role="img"
              aria-label={`${h.name}, ${h.result}`}
              onPointerEnter={() => setAt(i)}
              onFocus={() => setAt(i)}
              onBlur={() => setAt(null)}
              className={cn(
                "grid aspect-square w-full cursor-default place-items-center rounded-[3px] font-pixel text-[0.65rem] tabular-nums transition-[scale,box-shadow] duration-150 outline-none",
                h.place ? "bg-accent text-paper" : h.placed ? "bg-accent-line text-accent-ink" : "border border-line-strong text-faint",
                at === i && "scale-110 shadow-[0_0_0_2px_var(--paper),0_0_0_3.5px_var(--accent)]",
              )}
            >
              {pad(i + 1)}
            </span>
          </li>
        ))}
      </ol>
      <p className="label mt-4 flex h-4 items-center gap-2 text-faint" aria-live="polite">
        {shown ? (
          <>
            <span className="text-ink">{shown.name}</span>
            <span>-</span>
            <span className={shown.place ? "text-accent" : shown.placed ? "text-accent-ink" : undefined}>{shown.result}</span>
          </>
        ) : (
          <span>point at a square to see which one it was</span>
        )}
      </p>
      <p className="label mt-3 flex flex-wrap gap-x-4 gap-y-1 text-faint">
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-[1px] bg-accent" /> podium</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-[1px] bg-accent-line" /> placed</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-[1px] border border-line-strong" /> lost</span>
      </p>
    </div>
  );
}

function Story({ h, className, short = false }) {
  if (!h.post) return null;
  return (
    <Link to={`/blogs/${h.post}`} className={cn("label link-draw text-muted hover:text-accent", className)}>
      {short ? "read ↗" : "read the post ↗"}
    </Link>
  );
}
