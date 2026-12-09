import { Footer } from "./Footer";
import { Header } from "./Header";
import { cn } from "@/lib/utils";

/**
 * Nav up top, links and newsletter at the bottom. `fit` locks the page to the
 * screen on laptops so only the page's own panels scroll.
 */
export function PageShell({ fit = false, children }) {
  return (
    <div className={cn("flex min-h-dvh flex-col", fit && "lg:h-dvh lg:overflow-hidden")}>
      <Header />
      <main className={cn("mx-auto w-full max-w-6xl flex-1 px-4 sm:px-20 xl:px-8", fit && "lg:min-h-0")}>{children}</main>
      <Footer compact={fit} />
    </div>
  );
}
