import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { posts, byYear, compact, formatDate } from "@/lib/posts";
import { useAllViews } from "@/lib/views";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { NoResults } from "./NoResults";

const slugs = posts.map((post) => post.slug);
const [latest] = posts;

export function PostIndex() {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const views = useAllViews(slugs);

  const results = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((post) => `${post.title} ${post.description}`.toLowerCase().includes(q));
  }, [deferred]);

  return (
    <>
      <Latest post={latest} views={views[latest.slug]} />
      <section aria-labelledby="archive-title" className="mt-16">
        <div className="flex items-center gap-4 border-b border-line pb-3">
          <h2 id="archive-title" className="label text-ink">
            every post
          </h2>
          <span className="label text-faint">{posts.length}</span>
          <Search value={query} onChange={setQuery} />
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {results.length === 0 ? <NoResults key="none" /> : <Archive key="list" results={results} views={views} />}
        </AnimatePresence>
      </section>
    </>
  );
}

function Latest({ post, views }) {
  const reduced = useReducedMotion();
  return (
    <m.article
      initial="hidden"
      animate="visible"
      variants={blurIn(reduced)}
      transition={{ duration: 0.6, delay: 0.2, ease: EASE_OUT }}
      className="mt-16"
    >
      <Link to={`/blogs/${post.slug}`} className="group block">
        <p className="label flex flex-wrap items-center gap-x-2 gap-y-1 whitespace-nowrap text-faint">
          <span className="text-accent">latest</span>
          <span className="text-line-strong">/</span>
          <span>{formatDate(post.date, { year: true })}</span>
          <span className="text-line-strong">/</span>
          <span>{post.minutes} min read</span>
          {views ? (
            <>
              <span className="text-line-strong">/</span>
              <span>{compact(views)} views</span>
            </>
          ) : null}
        </p>
        <h2 className="mt-3 text-[1.75rem] leading-tight tracking-[-0.015em] text-ink transition-colors group-hover:text-accent-ink">
          {post.title}
        </h2>
        <p className="mt-2 max-w-[36rem] text-pretty text-muted">{post.description}</p>
        <span className="label mt-4 inline-flex items-center gap-1.5 text-ink">
          <span className="link-draw">read it</span>
          <span className="transition-transform duration-300 ease-(--ease-out) group-hover:translate-x-1">→</span>
        </span>
      </Link>
    </m.article>
  );
}

function Archive({ results, views }) {
  const reduced = useReducedMotion();
  return (
    <m.div
      initial="hidden"
      animate="visible"
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      variants={{ visible: { transition: { staggerChildren: 0.04, delayChildren: 0.3 } } }}
    >
      {byYear(results).map(([year, list]) => (
        <section key={year} aria-label={year} className="grid grid-cols-[minmax(0,1fr)] gap-x-6 pt-6 sm:grid-cols-[4rem_minmax(0,1fr)]">
          <m.h3 variants={blurIn(reduced)} className="label pt-2.5 pb-1 text-faint sm:pb-0">
            {year}
          </m.h3>
          <ol>
            {list.map((post) => (
              <m.li key={post.slug} variants={blurIn(reduced)} transition={{ duration: 0.45, ease: EASE_OUT }}>
                <Row post={post} views={views[post.slug]} />
              </m.li>
            ))}
          </ol>
        </section>
      ))}
    </m.div>
  );
}

function Row({ post, views }) {
  return (
    <Link
      to={`/blogs/${post.slug}`}
      title={views ? `${views} views` : undefined}
      className="group relative flex items-baseline gap-4 py-2.5"
    >
      <span className="pointer-events-none absolute inset-y-0 -inset-x-3 rounded-md bg-accent-wash opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
      <span className="label relative w-12 shrink-0 text-faint">{formatDate(post.date)}</span>
      <span className="relative min-w-0 flex-1">
        <span className="block text-[1.08rem] leading-snug text-ink transition-colors group-hover:text-accent-ink">
          {post.title}
        </span>
        <span className="mt-0.5 block truncate text-[0.92rem] text-muted">{post.description}</span>
      </span>
      <span className="label relative hidden shrink-0 text-faint sm:block">{post.minutes} min</span>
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
