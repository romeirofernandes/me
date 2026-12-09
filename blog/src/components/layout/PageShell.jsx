import { Footer } from "./Footer";
import { Header } from "./Header";
import { StitchFrame } from "./StitchFrame";
import { cn } from "@/lib/utils";

/**
 * Nav up top, links and newsletter at the bottom, one stitched sheet around
 * it all. `fit` keeps the sheet within the screen on laptops.
 */
export function PageShell({ fit = false, children }) {
  return (
    <StitchFrame fit={fit}>
      <Header />
      <main className={cn("flex-auto px-6 py-6 sm:px-12 lg:px-16", fit && "lg:flex lg:min-h-0 lg:flex-col lg:py-8")}>{children}</main>
      <Footer />
    </StitchFrame>
  );
}
