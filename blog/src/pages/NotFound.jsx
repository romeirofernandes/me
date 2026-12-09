import { Link } from "react-router-dom";
import { PageShell } from "@/components/layout/PageShell";
import { useTitle } from "@/lib/useTitle";

export default function NotFound() {
  useTitle("not found");
  return (
    <PageShell>
      <div className="mx-auto max-w-md py-32 text-center">
        <p className="label text-accent">error 404</p>
        <h1 className="mt-4 text-3xl text-ink">this page doesn't exist.</h1>
        <p className="mt-3 text-muted">maybe it never did, maybe i renamed it at 3am. either way -</p>
        <Link to="/" className="label link-draw mt-8 inline-block text-ink">
          ← back to the index
        </Link>
      </div>
    </PageShell>
  );
}
