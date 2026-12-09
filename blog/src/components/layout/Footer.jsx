import { LINKS } from "@/content/links";
import { NewsletterInline } from "@/components/ui/Newsletter";
import { cn } from "@/lib/utils";

/** Where to find me, and the newsletter. The stitch steps around it at the bottom. */
export function Footer({ className }) {
  return (
    <footer className={cn("mx-auto w-full max-w-6xl shrink-0 px-6 pt-9 pb-5 sm:px-12 sm:pb-6 xl:px-8", className)}>
      <div data-notch="bottom" className="grid items-end gap-6 md:grid-cols-[1fr_minmax(0,24rem)] md:gap-8">
        <div>
          <p className="label text-faint">elsewhere</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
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
