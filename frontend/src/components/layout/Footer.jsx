import { profile } from "@/content/profile";
import { DottedUnderline } from "@/components/ui/DottedUnderline";

const year = new Date().getFullYear();

function scrollToTop(event) {
  event.preventDefault();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
  history.replaceState(null, "", window.location.pathname);
}

export function Footer() {
  return (
    <footer className="screen-line-top px-4 py-6">
      <div className="flex flex-col items-center justify-between gap-2 font-mono text-xs text-faint-foreground sm:flex-row">
        <p>© {year} {profile.name}</p>
        <nav aria-label="Explore the portfolio" className="flex items-center gap-4">
          {[["/globe/", "paradise falls"], ["/maverick/", "maverick"]].map(([href, label]) => (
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
