import { LINKS } from "@/content/links";
import { NewsletterInline } from "@/components/ui/Newsletter";
import { Dash } from "@/components/ui/Dash";
import { cn } from "@/lib/utils";

/** Where to find me, and the newsletter, under a stitched rule. */
export function Footer({ className }) {
  return (
    <footer className={cn("relative shrink-0 px-6 py-6 sm:px-12 lg:px-16", className)}>
      <Dash className="absolute inset-x-0 top-0" />
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
          <p className="label text-faint">elsewhere</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {Object.entries(LINKS).map(([name, href]) => (
              <li key={name}>
                <a href={href} target="_blank" rel="noreferrer" className="label link-draw text-muted hover:text-ink">
                  {name === "portfolio" ? "romeiro.dev" : name} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
        <NewsletterInline />
      </div>
    </footer>
  );
}
