import { useMemo, useRef, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { posts, byYear, compact, formatDate } from "@/lib/posts";
import { useAllViews } from "@/lib/views";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { NoResults } from "./NoResults";

export function PostIndex() {
  const [query, setQuery] = useState("");
  const views = useAllViews(posts.map((post) => post.slug));
  const reduced = useReducedMotion();
  const input = useRef(null);

  // "/" jumps to the search box from anywhere on the page
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey) return;
      if (/input|textarea/i.test(document.activeElement?.tagName)) return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((post) => `${post.title} ${post.description}`.toLowerCase().includes(q));
  }, [query]);

  const number = (post) => String(posts.length - posts.indexOf(post)).padStart(2, "0");

  return (
    <section aria-labelledby="index-title" className="pt-20 sm:pt-28">
      <div className="flex items-end gap-4">
        <h2 id="index-title" className="text-xl leading-none">
          index.
        </h2>
        <div className="mb-1 h-px flex-1 bg-line-strong" />
        <label className="group flex items-center gap-2 border-b border-transparent pb-0.5 focus-within:border-accent">
          <span className="sr-only">search posts</span>
          <svg viewBox="0 0 16 16" className="size-3.5 text-faint group-focus-within:text-accent" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3 3" strokeLinecap="round" />
          </svg>
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && (setQuery(""), event.currentTarget.blur())}
            placeholder="search"
            className="label w-24 bg-transparent text-ink outline-none placeholder:text-faint focus:w-40 sm:w-28 [transition:width_.35s_var(--ease-out)]"
          />
          <kbd className="label rounded-[3px] border border-line px-1 text-faint group-focus-within:opacity-0">/</kbd>
        </label>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {results.length === 0 ? (
          <NoResults key="none" />
        ) : (
          <m.div
            key="list"
            initial="hidden"
            animate="visible"
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            variants={{ visible: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } } }}
            className="mt-10 flex flex-col gap-12"
          >
            {byYear(results).map(([year, list]) => (
              <div key={year} className="grid gap-4 sm:grid-cols-[8rem_1fr]">
                <m.p variants={blurIn(reduced)} className="label pt-1.5 text-faint">
                  {year}
                </m.p>
                <ol className="flex flex-col">
                  {list.map((post) => (
                    <m.li
                      key={post.slug}
                      variants={blurIn(reduced)}
                      transition={{ duration: 0.5, ease: EASE_OUT }}
                    >
                      <Link
                        to={`/blogs/${post.slug}`}
                        className="group -mx-3 flex flex-col rounded-md px-3 py-3 transition-colors duration-200 hover:bg-accent-wash"
                      >
                        <div className="flex items-baseline">
                          <span className="label mr-3 w-5 shrink-0 text-faint transition-colors group-hover:text-accent">
                            {number(post)}
                          </span>
                          <span className="text-lg leading-snug text-ink transition-colors duration-200 group-hover:text-accent-ink">
                            {post.title}
                          </span>
                          <span className="leader hidden sm:block" />
                          <span className="label ml-auto hidden shrink-0 text-faint sm:block">
                            {compact(post.words)} words
                            {views[post.slug] ? <span className="text-line-strong"> · </span> : null}
                            {views[post.slug] ? `${views[post.slug]} views` : null}
                          </span>
                        </div>
                        <div className="mt-1 flex items-baseline justify-between gap-4 pl-8">
                          <p className="text-[0.95rem] leading-snug text-muted">{post.description}</p>
                          <span className="label shrink-0 text-faint">{formatDate(post.date)}</span>
                        </div>
                      </Link>
                    </m.li>
                  ))}
                </ol>
              </div>
            ))}
          </m.div>
        )}
      </AnimatePresence>
    </section>
  );
}
