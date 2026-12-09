import { Nav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";
import { CursorControl } from "@/components/cursors/CursorControl";
import { cn } from "@/lib/utils";

/** The nav. The page stitch steps around it, so it sits just outside the page. */
export function Header({ className }) {
  return (
    <header className={cn("mx-auto w-full max-w-6xl shrink-0 px-6 pt-5 pb-7 sm:px-12 sm:pt-6 sm:pb-9 xl:px-8", className)}>
      <div data-notch="top" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Wordmark />
        <div className="flex items-center gap-4">
          <Nav />
          <div className="flex items-center gap-0.5">
            <CursorControl />
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
