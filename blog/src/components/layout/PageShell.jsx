import { Footer } from "./Footer";
import { Header } from "./Header";
import { Patch } from "@/components/ui/Patch";

/**
 * Nav patch on top, links and newsletter at the bottom. The page itself is
 * sewn on as one big patch, unless it brings its own (`bare`).
 */
export function PageShell({ bare = false, children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 pt-4 sm:px-6">
        {bare ? children : <Patch className="px-5 py-14 sm:px-10 sm:py-16">{children}</Patch>}
      </main>
      <Footer />
    </div>
  );
}
