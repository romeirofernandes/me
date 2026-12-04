import { useEffect, useState } from "react";
import { profile } from "@/content/profile";
import { joinPresence } from "@/lib/presence";
import { DottedUnderline } from "@/components/ui/DottedUnderline";

const year = new Date().getFullYear();

function scrollToTop(event) {
  event.preventDefault();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
  history.replaceState(null, "", window.location.pathname);
}

// Connect once the page has settled, so the count never competes with first paint.
function useVisitors() {
  const [count, setCount] = useState(null);
  useEffect(() => {
    let leave = () => {};
    const start = () => { leave = joinPresence(setCount); };
    const idle = window.requestIdleCallback ? requestIdleCallback(start, { timeout: 4000 }) : setTimeout(start, 1500);
    return () => {
      window.cancelIdleCallback ? cancelIdleCallback(idle) : clearTimeout(idle);
      leave();
    };
  }, []);
  return count;
}

function LiveCount() {
  const count = useVisitors();
  return (
    <p
      aria-live="polite"
      className={`flex items-center gap-2 transition-opacity duration-500 ${count ? "opacity-100" : "opacity-0"}`}
    >
      <span className="relative flex size-1.5" aria-hidden="true">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/60 motion-reduce:animate-none" />
        <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
      </span>
      {count === 1 ? "just you here" : `${count ?? 0} here now`}
    </p>
  );
}

export function Footer() {
  return (
    <footer className="screen-line-top px-4 py-8 sm:py-6">
      <div className="flex flex-col items-center justify-between gap-5 whitespace-nowrap font-mono text-xs text-faint-foreground sm:flex-row sm:gap-2">
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-4">
          <p>© {year} {profile.name}</p>
          <LiveCount />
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
