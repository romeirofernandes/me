import { PageShell } from "@/components/layout/PageShell";
import { About } from "@/components/home/About";
import { PostIndex } from "@/components/home/PostIndex";
import { NewsletterInline } from "@/components/ui/Newsletter";
import { useTitle } from "@/lib/useTitle";

export default function Home() {
  useTitle();
  return (
    <PageShell fit>
      <div className="relative grid gap-14 pt-10 lg:h-full lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:py-10">
        <About />
        <div className="order-first flex flex-col gap-5 lg:order-none lg:min-h-0">
          <PostIndex className="lg:flex-1" />
          <NewsletterInline />
        </div>
      </div>
    </PageShell>
  );
}
