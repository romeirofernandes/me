import { Footer } from "./Footer";
import { Nav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

/** Header and footer for every page except a post, which has its own frame. */
export function PageShell({ intro, children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-8 sm:pt-12">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <Wordmark />
          <div className="flex flex-col gap-4 sm:max-w-xs sm:items-end sm:text-right">
            {intro}
            <div className="flex items-center gap-3">
              <Nav />
              <ThemeToggle />
            </div>
          </div>
        </div>
        <div className="rule-ticks mt-8" />
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-8">{children}</main>
      <Footer />
    </div>
  );
}
