import { Nav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";
import { CursorControl } from "@/components/cursors/CursorControl";

export function Header() {
  return (
    <header data-notch className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 pt-5 sm:px-20 sm:pt-6 xl:px-8">
      <Wordmark />
      <div className="flex items-center gap-4">
        <Nav />
        <div className="flex items-center gap-0.5">
          <CursorControl />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
