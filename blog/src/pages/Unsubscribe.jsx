import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageShell } from "@/components/layout/PageShell";
import { unsubscribe } from "@/lib/newsletter";
import { useTitle } from "@/lib/useTitle";

const COPY = {
  working: ["one sec…", "taking you off the list."],
  removed: ["you're unsubscribed.", "no more emails from me. sad to see you go, but no hard feelings :)"],
  missing: ["that link doesn't work.", "it's invalid or you've already unsubscribed."],
  error: ["something broke.", "try the link again in a bit, or just dm me on twitter."],
};

export default function Unsubscribe() {
  useTitle("unsubscribe");
  const [status, setStatus] = useState("working");

  useEffect(() => {
    const email = new URLSearchParams(location.search).get("email");
    if (!email) return setStatus("missing");
    unsubscribe(email).then(setStatus, () => setStatus("error"));
  }, []);

  const [title, body] = COPY[status];
  return (
    <PageShell>
      <div className="mx-auto max-w-md py-16 text-center" role="status">
        <p className="label text-accent">newsletter</p>
        <h1 className="mt-4 text-3xl text-ink">{title}</h1>
        <p className="mt-3 text-muted">{body}</p>
        <Link to="/" className="label link-draw mt-8 inline-block text-ink">
          ← back to the index
        </Link>
      </div>
    </PageShell>
  );
}
