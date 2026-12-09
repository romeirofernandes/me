import { LINKS } from "@/content/links";
import { NewsletterInline } from "@/components/ui/Newsletter";
import { Patch } from "@/components/ui/Patch";
import { cn } from "@/lib/utils";

/** Where to find me, and the newsletter. The last patch on a page. */
export function Footer({ className }) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-3 pt-4 pb-6 sm:px-6 sm:pb-8", className)}>
      <Patch as="footer" className="grid items-end gap-8 px-5 py-7 sm:px-8 md:grid-cols-[1fr_minmax(0,26rem)]">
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
      </Patch>
    </div>
  );
}
