import { useState } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { posts } from "@/lib/posts";
import { request } from "@/lib/newsletter";
import { useTitle } from "@/lib/useTitle";

const SITE = "https://blog.romeiro.dev";

const field = "h-9 w-full rounded-[4px] border border-line bg-paper px-3 text-[0.95rem] outline-none transition-colors placeholder:text-faint focus:border-accent";
const button = "label h-9 rounded-[4px] border border-ink px-4 text-ink transition-[scale,background-color,color] duration-150 hover:bg-ink hover:text-paper active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

export default function SendMail() {
  useTitle("send email");
  const [token, setToken] = useState("");
  const [form, setForm] = useState({ title: "", excerpt: "", url: "" });
  const [status, setStatus] = useState(null);

  const pick = (slug) => {
    const post = posts.find((p) => p.slug === slug);
    if (post) setForm({ title: post.title, excerpt: post.description, url: `${SITE}/blogs/${post.slug}` });
  };
  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  async function send() {
    setStatus("sending");
    try {
      const { sent, failed } = await request("mail-blog-update", { blog: form }, token);
      setStatus(sent || failed ? sent + " sent, " + failed + " failed." : "no subscribers.");
      setToken("");
    } catch {
      setStatus("could not confirm delivery. check before retrying.");
    }
  }

  return (
    <PageShell>
      <section className="mx-auto flex max-w-xl flex-col gap-3 py-14">
        <div className="border-b border-ink pb-2"><h2 className="text-lg">compose.</h2></div>
        <input type="password" autoComplete="off" value={token} onChange={e => setToken(e.target.value)} placeholder="admin token" aria-label="admin token" className={field} />
        <select onChange={(e) => pick(e.target.value)} defaultValue="" className={field} aria-label="prefill from a post">
          <option value="" disabled>prefill from a post…</option>
          {posts.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
        </select>
        <input value={form.title} onChange={set("title")} placeholder="title" aria-label="title" className={field} />
        <input value={form.excerpt} onChange={set("excerpt")} placeholder="excerpt" aria-label="excerpt" className={field} />
        <input value={form.url} onChange={set("url")} placeholder={`${SITE}/blogs/slug`} aria-label="url" type="url" className={field} />

        <div className="mt-2 rounded-lg border border-line bg-surface p-4">
          <p className="label text-faint">preview</p>
          <p className="mt-3 text-lg text-ink">{form.title || "post title"}</p>
          <p className="mt-1 text-sm text-muted">{form.excerpt || "excerpt here…"}</p>
          <span className="label mt-4 inline-block rounded-[4px] bg-accent px-3 py-1.5 text-white">read the full post</span>
          <p className="mt-4 text-xs text-faint">if you wish to unsubscribe, <span className="underline">click here</span>.</p>
        </div>

        <div className="flex items-center gap-4">
          <button onClick={send} disabled={!form.title || !form.url || !token || status === "sending"} className={button}>
            {status === "sending" ? "sending…" : "send to all subscribers"}
          </button>
          {status && status !== "sending" && (
            <p role="status" className="label text-muted">{status}</p>
          )}
        </div>
      </section>
    </PageShell>
  );
}
