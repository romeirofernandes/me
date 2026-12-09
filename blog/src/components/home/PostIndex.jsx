import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { posts, compact, formatDate } from "@/lib/posts";
import { useAllViews } from "@/lib/views";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { NoResults } from "./NoResults";
import { Patch } from "@/components/ui/Patch";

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
    <section aria-labelledby="index-title" className="mt-10">
      <div className="flex items-center gap-4 px-2 pb-4">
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
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {results.map((post) => (
        <m.li key={post.slug} variants={blurIn(reduced)} transition={{ duration: 0.5, ease: EASE_OUT }}>
          <Card post={post} views={views[post.slug]} />
        </m.li>
      ))}
    </m.ol>
  );
}

function Card({ post, views }) {
  return (
    <Link
      to={`/blogs/${post.slug}`}
      className="group block h-full transition-transform duration-300 ease-(--ease-out) hover:-translate-y-1 active:translate-y-0 active:scale-[0.99]"
    >
      <Patch className="flex h-full flex-col px-6 pt-6 pb-5" stitchClassName="transition-colors duration-300 group-hover:text-accent">
        <div className="label flex items-center justify-between text-faint">
          <span className="transition-colors group-hover:text-accent">no. {numberOf.get(post.slug)}</span>
          <span>{formatDate(post.date, { year: true })}</span>
        </div>
        <h3 className="mt-5 text-[1.3rem] leading-snug tracking-[-0.01em] text-balance text-ink transition-colors group-hover:text-accent-ink">
          {post.title}
        </h3>
        <p className="mt-2 line-clamp-3 text-[0.95rem] leading-snug text-muted">{post.description}</p>
        <p className="label mt-auto flex items-center gap-2 pt-6 text-faint">
          <span>{compact(post.words)} words</span>
          {views ? (
            <>
              <span className="text-line-strong">·</span>
              <span>{compact(views)} views</span>
            </>
          ) : null}
          <span className="ml-auto translate-x-[-4px] opacity-0 transition-[opacity,translate] duration-300 group-hover:translate-x-0 group-hover:opacity-100 text-accent">read →</span>
        </p>
      </Patch>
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
