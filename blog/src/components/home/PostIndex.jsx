import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { posts, compact, formatDate } from "@/lib/posts";
import { useAllViews } from "@/lib/views";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { NoResults } from "./NoResults";

const slugs = posts.map((post) => post.slug);
const totalWords = posts.reduce((sum, post) => sum + post.words, 0);
const numberOf = new Map(posts.map((post, i) => [post.slug, String(posts.length - i).padStart(2, "0")]));

export function PostIndex() {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const views = useAllViews(slugs);
  const totalViews = Object.values(views).reduce((sum, n) => sum + n, 0);

  const results = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((post) => `${post.title} ${post.description}`.toLowerCase().includes(q));
  }, [deferred]);

  return (
    <section aria-labelledby="index-title" className="mt-14 sm:mt-16">
      <div className="flex items-center gap-4 pb-3">
        <h2 id="index-title" className="label text-ink">
          writings
        </h2>
        <p className="label hidden text-faint sm:block">
          {posts.length} posts · {compact(totalWords)} words{totalViews ? ` · ${compact(totalViews)} views` : ""}
        </p>
        <Search value={query} onChange={setQuery} />
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {results.length === 0 ? <NoResults key="none" /> : <Table key="list" results={results} views={views} />}
      </AnimatePresence>
    </section>
  );
}

function Table({ results, views }) {
  const reduced = useReducedMotion();
  return (
    <m.ol
      initial="hidden"
      animate="visible"
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      variants={{ visible: { transition: { staggerChildren: 0.05, delayChildren: 0.2 } } }}
      className="border-t border-ink"
    >
      {results.map((post) => (
        <m.li key={post.slug} variants={blurIn(reduced)} transition={{ duration: 0.5, ease: EASE_OUT }} className="border-b border-line">
          <Row post={post} views={views[post.slug]} />
        </m.li>
      ))}
    </m.ol>
  );
}

function Row({ post, views }) {
  return (
    <Link
      to={`/blogs/${post.slug}`}
      className="group relative grid grid-cols-[2rem_1fr_auto] items-baseline gap-x-3 py-3.5 sm:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1.15fr)_4.5rem_6.5rem] sm:gap-x-5"
    >
      <span className="pointer-events-none absolute inset-y-0 -inset-x-3 rounded-md bg-accent-wash opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
      <span className="label relative text-faint transition-colors group-hover:text-accent">{numberOf.get(post.slug)}</span>
      <span className="relative text-[1.1rem] leading-snug text-ink transition-[color,translate] duration-300 ease-(--ease-out) group-hover:translate-x-1 group-hover:text-accent-ink">
        {post.title}
      </span>
      <span className="relative col-start-2 text-[0.92rem] leading-snug text-muted sm:col-start-auto sm:truncate">{post.description}</span>
      <span className="label relative hidden text-right text-faint tabular-nums sm:block" title={views ? `${views} views` : undefined}>
        {compact(post.words)} w
      </span>
      <span className="label relative col-start-3 row-start-1 text-right text-faint sm:col-start-auto sm:row-start-auto">
        {formatDate(post.date, { year: true })}
      </span>
    </Link>
  );
}

// "/" jumps here from anywhere on the page, escape clears it
function Search({ value, onChange }) {
  const input = useRef(null);
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey) return;
      if (/input|textarea/i.test(document.activeElement?.tagName)) return;
      event.preventDefault();
      input.current?.focus();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  return (
    <label className="group ml-auto flex items-center gap-2">
      <span className="sr-only">search posts</span>
      <svg viewBox="0 0 16 16" className="size-3.5 text-faint group-focus-within:text-accent" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="7" cy="7" r="4.5" />
        <path d="m10.5 10.5 3 3" strokeLinecap="round" />
      </svg>
      <input
        ref={input}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && (onChange(""), event.currentTarget.blur())}
        placeholder="search"
        className="label w-20 bg-transparent text-ink outline-none placeholder:text-faint focus:w-36 [transition:width_.35s_var(--ease-out)]"
      />
      <kbd className="label hidden rounded-[3px] border border-line px-1 text-faint group-focus-within:opacity-0 [@media(pointer:fine)]:inline">/</kbd>
    </label>
  );
}
