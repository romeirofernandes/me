import { PageShell } from "@/components/layout/PageShell";
import { Intro } from "@/components/home/Intro";
import { PostIndex } from "@/components/home/PostIndex";
import { useTitle } from "@/lib/useTitle";

export default function Home() {
  useTitle();
  return (
    <PageShell>
      <div className="pt-14 sm:pt-20">
        <Intro />
        <PostIndex />
      </div>
    </PageShell>
  );
}
