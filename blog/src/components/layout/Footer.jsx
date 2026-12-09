import { LINKS } from "@/content/links";

export function Footer() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 pt-24 pb-10 sm:px-8">
      <div className="flex items-center gap-4">
        <div className="rule-ticks flex-1" />
        <a href={LINKS.portfolio} className="label text-faint transition-colors hover:text-accent">
          romeiro.dev
        </a>
        <div className="rule-ticks flex-1" />
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-sm text-muted">
        <p>written by romeiro, between hackathons.</p>
        <ul className="flex gap-4">
          {Object.entries(LINKS)
            .filter(([name]) => name !== "portfolio")
            .map(([name, href]) => (
              <li key={name}>
                <a href={href} target="_blank" rel="noreferrer" className="label link-draw text-muted hover:text-ink">
                  {name}
                </a>
              </li>
            ))}
        </ul>
      </div>
    </footer>
  );
}
