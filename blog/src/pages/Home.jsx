import { PageShell } from "@/components/layout/PageShell";
import { HomeBody } from "@/components/home/HomeBody";
import { useTitle } from "@/lib/useTitle";

export default function Home() {
  useTitle();
  return (
    <PageShell fit>
      <HomeBody />
    </PageShell>
  );
}
