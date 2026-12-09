import { Nav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";
import { CursorControl } from "@/components/cursors/CursorControl";
import { Patch } from "@/components/ui/Patch";

/** The nav, sewn on as its own strip of cloth. */
export function Header() {
  return (
    <div className="mx-auto w-full max-w-6xl px-3 pt-4 sm:px-6 sm:pt-6">
      <Patch as="header" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-7 sm:py-5">
        <Wordmark />
        <div className="flex items-center gap-4">
          <Nav />
          <div className="flex items-center gap-0.5">
            <CursorControl />
            <ThemeToggle />
          </div>
        </div>
      </Patch>
    </div>
  );
}
