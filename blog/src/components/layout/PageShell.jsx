import { Footer } from "./Footer";
import { Header } from "./Header";
import { StitchFrame } from "./StitchFrame";

/** Every page except a post: nav on its own strip, content, links at the bottom. */
export function PageShell({ children }) {
  return (
    <StitchFrame className="flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-20 xl:px-8">{children}</main>
      <Footer />
    </StitchFrame>
  );
}
