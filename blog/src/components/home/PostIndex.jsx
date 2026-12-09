import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { posts, byYear, compact, formatDate } from "@/lib/posts";
import { useAllViews } from "@/lib/views";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { NoResults } from "./NoResults";
import { cn } from "@/lib/utils";

const slugs = posts.map((post) => post.slug);
const totalWords = posts.reduce((sum, post) => sum + post.words, 0);
const numberOf = new Map(posts.map((post, i) => [post.slug, String(posts.length - i).padStart(2, "0")]));

export function PostIndex({ className }) {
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
    <section aria-labelledby="index-title" className={cn("flex min-h-0 flex-col", className)}>
      <div className="flex items-center gap-4 border-b border-line pb-2">
        <h1 id="index-title" className="label text-faint">
          writings
        </h1>
        <p className="label hidden text-faint sm:block">
          {posts.length} posts · {compact(totalWords)} words{totalViews ? ` · ${compact(totalViews)} views` : ""}
        </p>
        <Search value={query} onChange={setQuery} />
      </div>

      <div className="relative min-h-0 flex-1 lg:overflow-y-auto lg:[mask-image:linear-gradient(to_bottom,black_calc(100%-3rem),transparent)] lg:[scrollbar-width:thin]">
        <AnimatePresence mode="wait" initial={false}>
          {results.length === 0 ? (
            <NoResults key="none" />
          ) : (
            <List key="list" results={results} views={views} />
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

function List({ results, views }) {
  const reduced = useReducedMotion();
  return (
    <m.div
      initial="hidden"
      animate="visible"
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      variants={{ visible: { transition: { staggerChildren: 0.05, delayChildren: 0.15 } } }}
      className="flex flex-col gap-4 pt-4 pb-10"
    >
      {byYear(results).map(([year, list]) => (
        <div key={year}>
          <m.p variants={blurIn(reduced)} className="label mb-1 text-faint">
            {year}
          </m.p>
          <ol>
            {list.map((post) => (
              <m.li key={post.slug} variants={blurIn(reduced)} transition={{ duration: 0.5, ease: EASE_OUT }}>
                <Row post={post} views={views[post.slug]} />
              </m.li>
            ))}
          </ol>
        </div>
      ))}
    </m.div>
  );
}

function Row({ post, views }) {
  return (
    <Link
      to={`/blogs/${post.slug}`}
      className="group -mx-3 grid grid-cols-[1.75rem_1fr] gap-x-2 rounded-md px-3 py-2 transition-colors duration-200 hover:bg-accent-wash"
    >
      <span className="label pt-[0.45rem] text-faint transition-colors group-hover:text-accent">{numberOf.get(post.slug)}</span>
      <div className="min-w-0">
        <div className="flex items-baseline">
          <span className="text-[1.1rem] leading-snug text-ink transition-colors duration-200 group-hover:text-accent-ink">
            {post.title}
          </span>
          <span className="leader hidden sm:block" />
          <span className="label ml-3 shrink-0 text-faint sm:ml-0">{formatDate(post.date)}</span>
        </div>
        <div className="mt-0.5 flex items-baseline justify-between gap-4">
          <p className="text-[0.92rem] text-muted sm:truncate">{post.description}</p>
          <span className="label hidden shrink-0 text-faint opacity-0 transition-opacity duration-200 group-hover:opacity-100 sm:block">
            {compact(post.words)} words{views ? ` · ${views} views` : ""}
          </span>
        </div>
      </div>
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
