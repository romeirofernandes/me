import { Nav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";
import { CursorControl } from "@/components/cursors/CursorControl";

export function Header() {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-4 px-4 pt-6 sm:px-8 sm:pt-9">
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
