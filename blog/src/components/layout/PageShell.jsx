import { Footer } from "./Footer";
import { Header } from "./Header";

/** Header, links and newsletter for every page except a post. */
export function PageShell({ children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-8">{children}</main>
      <Footer />
    </div>
  );
}
