import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { posts, compact, formatDate, numberAt } from "@/lib/posts";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { HoverItem, HoverList } from "@/components/ui/HoverList";
import { NoResults } from "./NoResults";

/** Every post, newest first. The list scrolls on its own; the page doesn't. */
export function PostIndex({ items = posts, onPeek, className }) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);

  const results = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    if (!q) return items;
    return items.filter((post) => `${post.title} ${post.description}`.toLowerCase().includes(q));
  }, [deferred, items]);
  const numbers = useMemo(() => new Map(items.map((post, i) => [post.slug, numberAt(items, i)])), [items]);
  const totalWords = items.reduce((sum, post) => sum + post.words, 0);

  return (
    <section aria-labelledby="index-title" className={className}>
      <div className="flex shrink-0 items-center gap-4 border-b border-line pb-3">
        <h2 id="index-title" className="label text-ink">
          writings
        </h2>
        <p className="label text-faint">
          {items.length} {items.length === 1 ? "post" : "posts"}
          <span className="hidden sm:inline">
            {" "}
            <span className="text-line-strong">/</span> {compact(totalWords)} words
          </span>
        </p>
        <Search value={query} onChange={setQuery} />
      </div>
      <div className="-mx-4 px-4 pt-2 pb-6 [scrollbar-width:thin] lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        <AnimatePresence mode="wait" initial={false}>
          {items.length === 0 ? (
            <Empty key="empty" />
          ) : results.length === 0 ? (
            <NoResults key="none" />
          ) : (
            <List key="list" results={results} numbers={numbers} onPeek={onPeek} />
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

function List({ results, numbers, onPeek }) {
  const reduced = useReducedMotion();
  return (
    <m.div
      initial="hidden"
      animate="visible"
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      variants={{ visible: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } } }}
    >
      <HoverList as="ol" inset={12} onActiveChange={onPeek}>
        {results.map((post) => (
          <HoverItem key={post.slug} value={post.slug} variants={blurIn(reduced)} transition={{ duration: 0.5, ease: EASE_OUT }}>
            <Link to={`/blogs/${post.slug}`} className="group flex items-baseline gap-5 py-3.5 outline-offset-4">
              <span className="label w-6 shrink-0 text-faint transition-colors group-hover:text-accent">
                {numbers.get(post.slug)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="label mb-1 block text-faint sm:hidden">{formatDate(post.date, { year: true })}</span>
                <span className="block text-[1.35rem] leading-snug [overflow-wrap:anywhere] tracking-[-0.01em] text-ink sm:text-[1.5rem]">
                  {post.title}
                </span>
                <span className="mt-1 block text-[0.95rem] leading-snug text-muted [overflow-wrap:anywhere] lg:hidden">{post.description}</span>
              </span>
              <span className="label hidden shrink-0 text-faint sm:block">{formatDate(post.date, { year: true })}</span>
            </Link>
          </HoverItem>
        ))}
      </HoverList>
    </m.div>
  );
}

function Empty() {
  return <p className="label py-16 text-center text-faint">nothing written yet - the first post is on its way</p>;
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
        className="label w-20 bg-transparent text-ink outline-none placeholder:text-faint focus:w-32 [transition:width_.35s_var(--ease-out)]"
      />
      <kbd className="label hidden rounded-[3px] border border-line px-1 text-faint group-focus-within:opacity-0 [@media(pointer:fine)]:inline">/</kbd>
    </label>
  );
}
