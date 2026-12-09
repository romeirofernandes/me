import { useEffect, useRef, useState } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { posts } from "@/lib/posts";
import { subscribers } from "@/lib/newsletter";
import { useTitle } from "@/lib/useTitle";
import { cn } from "@/lib/utils";

// Emails every subscriber about a post. The bundle only holds a hash of the
// password (see vite.config.js), and this gate only keeps casual visitors out.
const PASSWORD_HASH = __ADMIN_HASH__;
const ENDPOINT = "https://y.theromeirofernandes.workers.dev/api/mail-blog-update";
const SESSION = "admin_auth";
const SITE = "https://blog.romeiro.dev";

const field = "h-9 w-full rounded-[4px] border border-line bg-paper px-3 text-[0.95rem] outline-none transition-colors placeholder:text-faint focus:border-accent";
const button = "label h-9 rounded-[4px] border border-ink px-4 text-ink transition-[transform,background-color,color] duration-150 hover:bg-ink hover:text-paper active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

export default function SendMail() {
  useTitle("send email");
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(SESSION) === "true");
  return <PageShell>{authed ? <Composer onLogout={() => (sessionStorage.removeItem(SESSION), setAuthed(false))} /> : <Login onLogin={() => (sessionStorage.setItem(SESSION, "true"), setAuthed(true))} />}</PageShell>;
}

async function sha256(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function Login({ onLogin }) {
  const [password, setPassword] = useState("");
  const [wrong, setWrong] = useState(false);
  return (
    <form
      className="mx-auto flex max-w-xs flex-col gap-3 py-32"
      onSubmit={async (event) => {
        event.preventDefault();
        if (PASSWORD_HASH && (await sha256(password)) === PASSWORD_HASH) onLogin();
        else setWrong(true);
      }}
    >
      <h1 className="label text-center text-ink">admin</h1>
      <input type="password" value={password} onChange={(e) => (setPassword(e.target.value), setWrong(false))} placeholder="password" aria-label="password" className={field} />
      {wrong && <p className="label text-center text-muted">wrong password</p>}
      <button type="submit" className={button}>enter</button>
    </form>
  );
}

function Composer({ onLogout }) {
  const [emails, setEmails] = useState([]);
  const [form, setForm] = useState({ title: "", excerpt: "", url: "" });
  const [status, setStatus] = useState(null); // sending | sent | failed
  const busy = useRef(false);

  useEffect(() => {
    subscribers().then(setEmails).catch(() => setEmails([]));
  }, []);

  const pick = (slug) => {
    const post = posts.find((p) => p.slug === slug);
    if (post) setForm({ title: post.title, excerpt: post.description, url: `${SITE}/blogs/${post.slug}` });
  };
  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  async function send() {
    if (busy.current) return;
    busy.current = true;
    setStatus("sending");
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emails: emails.map((e) => e.email), blog: form }),
      });
      setStatus(res.ok ? "sent" : "failed");
    } catch {
      setStatus("failed");
    } finally {
      busy.current = false;
    }
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-10 py-14 lg:grid-cols-[1fr_1.3fr]">
      <section>
        <div className="flex items-baseline justify-between border-b border-ink pb-2">
          <h1 className="text-lg">subscribers.</h1>
          <span className="label text-faint">{emails.length}</span>
        </div>
        <ul className="mt-3 max-h-72 overflow-y-auto font-mono text-[0.8rem] text-muted">
          {emails.map((e) => <li key={e.id} className="py-0.5">{e.email}</li>)}
          {emails.length === 0 && <li className="label text-faint">no subscribers yet</li>}
        </ul>
        <button onClick={onLogout} className="label link-draw mt-6 text-muted">log out</button>
      </section>

      <section className="flex flex-col gap-3">
        <div className="border-b border-ink pb-2"><h2 className="text-lg">compose.</h2></div>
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
          <button onClick={send} disabled={!form.title || !form.url || !emails.length || status === "sending"} className={button}>
            {status === "sending" ? "sending…" : `send to ${emails.length}`}
          </button>
          {status && status !== "sending" && (
            <p className={cn("label", status === "sent" ? "text-accent" : "text-muted")}>{status === "sent" ? "sent." : "that didn't go through."}</p>
          )}
        </div>
      </section>
    </div>
  );
}
