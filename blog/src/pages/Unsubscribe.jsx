import { useState } from "react";
import { LINKS } from "@/content/links";
import { Link } from "react-router-dom";
import { PageShell } from "@/components/layout/PageShell";
import { unsubscribe } from "@/lib/newsletter";
import { useTitle } from "@/lib/useTitle";

const COPY = {
  confirm: ["unsubscribe?", "confirm to stop receiving newsletter emails."],
  working: ["one sec…", "taking you off the list."],
  removed: ["you're unsubscribed.", "no more emails from me. sad to see you go, but no hard feelings :)"],
  missing: ["that link doesn't work.", "it's invalid or you've already unsubscribed."],
  error: ["something broke.", "try the link again in a bit, or just dm me on twitter."],
};

export default function Unsubscribe() {
  useTitle("unsubscribe");
  const token = location.hash.slice(1);
  const [status, setStatus] = useState(token ? "confirm" : "missing");

  async function confirm() {
    setStatus("working");
    try {
      setStatus(await unsubscribe(token));
    } catch {
      setStatus("error");
    }
  }

  const [title, body] = COPY[status];
  return (
    <PageShell>
      <div className="mx-auto max-w-md py-32 text-center" role="status">
        <p className="label text-accent">newsletter</p>
        <h1 className="mt-4 text-3xl text-ink">{title}</h1>
        <p className="mt-3 text-muted">{body}</p>
        {status === "confirm" && <button className="block mx-auto mt-6 underline" onClick={confirm}>unsubscribe</button>}
        {status === "missing" && <p className="mt-4">old link? <a className="underline" href={LINKS.twitter}>message me for removal</a></p>}
        <Link to="/" className="label link-draw mt-8 inline-block text-ink">
          ← back to the index
        </Link>
      </div>
    </PageShell>
  );
}
