import { Footer } from "./Footer";
import { Header } from "./Header";
import { Sheet } from "./Sheet";
import { cn } from "@/lib/utils";

/**
 * Nav up top, links and newsletter at the bottom, one stitched sheet around
 * it all. `fit` keeps the sheet a fixed size on laptops.
 */
export function PageShell({ fit = false, children }) {
  return (
    <Sheet fit={fit}>
      <Header />
      <main className={cn("flex-auto px-6 py-8 sm:px-12 lg:px-16", fit && "lg:flex lg:min-h-0 lg:flex-col lg:py-0")}>{children}</main>
      <Footer />
    </Sheet>
  );
}
