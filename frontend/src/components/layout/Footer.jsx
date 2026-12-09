import { useEffect, useState } from "react";
import { profile } from "@/content/profile";
import { ordinal, visitorNumber } from "@/lib/visitor";
import { DottedUnderline } from "@/components/ui/DottedUnderline";

const year = new Date().getFullYear();

function scrollToTop(event) {
  event.preventDefault();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
  history.replaceState(null, "", window.location.pathname);
}

// Ask once the page has settled, so the count never competes with first paint.
function VisitorNumber() {
  const [visit, setVisit] = useState(null);
  useEffect(() => {
    let live = true;
    const start = () => visitorNumber().then((n) => live && setVisit(n)).catch(() => {});
    if ("requestIdleCallback" in window) {
      const idle = requestIdleCallback(start, { timeout: 4000 });
      return () => {
        live = false;
        cancelIdleCallback(idle);
      };
    }
    const timer = setTimeout(start, 1500);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, []);
  return (
    <p className={`transition-opacity duration-500 ${visit ? "opacity-100" : "opacity-0"}`}>
      you're the <span className="text-foreground">{visit ? ordinal(visit.number) : "1st"}</span>
      {visit?.total ? (
        <>
          {" "}of <span className="text-foreground">{visit.total.toLocaleString("en-US")}</span> visitors
        </>
      ) : (
        " visitor"
      )}
    </p>
  );
}

export function Footer() {
  return (
    <footer className="screen-line-top px-4 py-8 sm:py-6">
      <div className="flex flex-col items-center justify-between gap-5 whitespace-nowrap font-mono text-xs text-faint-foreground sm:flex-row sm:gap-2">
        <div className="flex flex-col items-center gap-5 sm:items-start sm:gap-1">
          <p>© {year} {profile.name}</p>
          <VisitorNumber />
        </div>
        <nav aria-label="Explore the portfolio" className="flex items-center gap-4">
          {[["/jumanji/", "jumanji"], ["/maverick/", "maverick"]].map(([href, label]) => (
            <a key={href} href={href} data-sound="navigation.forward" className="group relative text-foreground">
              {label}
              <DottedUnderline className="text-primary/70 transition-opacity duration-200 group-hover:opacity-100" />
            </a>
          ))}
        </nav>
        <p>
          crafted by{" "}
          <a
            href="#top"
            onClick={scrollToTop}
            data-sound="navigation.backward"
            aria-label="Crafted by Romeiro's agents. Back to top"
            className="group relative text-primary"
          >
            romeiro's
            <DottedUnderline className="text-primary/70 transition-opacity duration-200 group-hover:opacity-100" />
          </a>{" "}
          agents
        </p>
      </div>
    </footer>
  );
}
