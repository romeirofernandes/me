import { Footer } from "./Footer";
import { Header } from "./Header";
import { cn } from "@/lib/utils";

/**
 * Header and footer for every page except a post. `fit` holds the page to one
 * screen on large displays, for the home page.
 */
export function PageShell({ fit = false, children }) {
  return (
    <div className={cn("flex min-h-dvh flex-col", fit && "lg:h-dvh lg:overflow-hidden")}>
      <Header />
      <main className={cn("mx-auto w-full max-w-6xl flex-1 px-4 sm:px-8", fit && "lg:min-h-0")}>{children}</main>
      <Footer className="mt-12 lg:mt-8" />
    </div>
  );
}
