import { LINKS } from "@/content/links";
import { NewsletterInline } from "@/components/ui/Newsletter";
import { cn } from "@/lib/utils";

/** Where to find me, and the newsletter. Sits at the very bottom of a page. */
export function Footer({ className }) {
  return (
    <footer className={cn("mx-auto w-full max-w-6xl px-4 pt-20 pb-8 sm:px-20 xl:px-8", className)}>
      <div className="mx-auto grid max-w-3xl items-end gap-8 border-t border-line pt-6 md:grid-cols-[1fr_minmax(0,22rem)]">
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
