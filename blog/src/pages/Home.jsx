import { PageShell } from "@/components/layout/PageShell";
import { Intro } from "@/components/home/Intro";
import { PostIndex } from "@/components/home/PostIndex";
import { useTitle } from "@/lib/useTitle";

export default function Home() {
  useTitle();
  return (
    <PageShell>
      <div className="mx-auto max-w-3xl pt-16 sm:pt-24">
        <Intro />
        <PostIndex />
      </div>
    </PageShell>
  );
}
