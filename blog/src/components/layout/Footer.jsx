import { LINKS } from "@/content/links";
import { cn } from "@/lib/utils";

const year = new Date().getFullYear();

export function Footer({ className }) {
  return (
    <footer className={cn("mx-auto w-full max-w-6xl px-4 pb-6 sm:px-8", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="label text-faint"><span className="font-serif">©</span> {year} romeiro · written between hackathons</p>
        <a href={LINKS.portfolio} target="_blank" rel="noreferrer" className="label link-draw text-faint hover:text-ink">
          romeiro.dev ↗
        </a>
      </div>
    </footer>
  );
}
