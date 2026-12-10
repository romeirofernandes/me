import { Nav } from "./Nav";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { Sheet } from "./Sheet";
import { ThemeToggle } from "./ThemeToggle";
import { CursorControl } from "@/components/cursors/CursorControl";
import { Dash } from "@/components/ui/Dash";
import { useCurrentHeading } from "@/lib/useCurrentHeading";
import { scrollToHeading } from "@/lib/scrollTo";
import { cn } from "@/lib/utils";

/**
 * The still column down the left of a page on big screens: where to go and
 * the two toggles up top, then whatever the page lists below a row of pebbles.
 */
export function SideRail({ children }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* above the pebble row below it, so the tooltips and the cursors popup sit on top */}
      <div className="rise relative z-10 flex flex-col gap-5 px-8 pt-8 pb-6">
        <Nav className="flex-col items-start gap-2.5" />
        <div className="-ml-1.5 flex items-center gap-0.5">
          <CursorControl align="left" />
          <ThemeToggle />
        </div>
      </div>
      <div className="relative">
        <Dash className="absolute inset-x-0 top-0" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-8 pt-7 pb-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</div>
    </div>
  );
}

/**
 * A page laid out like a post: the still column on the left on big screens,
 * the usual header and footer on smaller ones, the page itself scrolling.
 */
export function RailPage({ rail, children }) {
  return (
    <Sheet aside={<SideRail>{rail}</SideRail>}>
      <Header className="xl:hidden" />
      <div className="flex-auto px-6 sm:px-10 lg:px-10 xl:pb-10">{children}</div>
      <Footer className="mt-16 xl:hidden" />
    </Sheet>
  );
}

/** The page's sections for the left column, lit up as you read past each one. */
export function SectionList({ label, sections }) {
  const current = useCurrentHeading(sections);
  return (
    <nav aria-label={label} className="stagger [--from:120ms]">
      <p className="label text-faint">{label}</p>
      <ul className="mt-2.5 ml-[3px] flex flex-col gap-1 border-l border-line pl-3">
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              onClick={(e) => scrollToHeading(e, section.id)}
              className={cn(
                "-ml-[13px] flex items-baseline justify-between gap-3 border-l pl-3 text-[0.92rem] leading-snug transition-colors",
                current === section.id ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {section.text}
              {section.count != null ? <span className="label text-faint tabular-nums">{section.count}</span> : null}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
