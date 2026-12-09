import { Nav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";
import { CursorControl } from "@/components/cursors/CursorControl";
import { Dash } from "@/components/ui/Dash";
import { cn } from "@/lib/utils";

/** The nav, with a stitched rule under it that runs edge to edge. */
export function Header({ className }) {
  return (
    <header className={cn("relative shrink-0 px-6 py-6 sm:px-12 lg:px-16", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Wordmark />
        <div className="flex items-center gap-4">
          <Nav />
          <div className="flex items-center gap-0.5">
            <CursorControl />
            <ThemeToggle />
          </div>
        </div>
      </div>
      <Dash className="absolute inset-x-0 bottom-0" />
    </header>
  );
}
