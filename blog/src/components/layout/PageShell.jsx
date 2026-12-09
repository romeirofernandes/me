import { Footer } from "./Footer";
import { Header } from "./Header";
import { StitchFrame } from "./StitchFrame";
import { cn } from "@/lib/utils";

/**
 * Nav up top, links and newsletter at the bottom, one stitch around it all.
 * `fit` locks the page to the screen on laptops so only its panels scroll.
 */
export function PageShell({ fit = false, children }) {
  return (
    <StitchFrame className={cn("flex min-h-dvh flex-col", fit && "lg:h-dvh lg:overflow-hidden")}>
      <Header />
      <main className={cn("mx-auto w-full max-w-6xl flex-1 px-6 pt-4 pb-6 sm:px-12 xl:px-8", fit && "lg:min-h-0")}>{children}</main>
      <Footer />
    </StitchFrame>
  );
}
