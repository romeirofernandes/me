import { Suspense, lazy, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { MDXProvider } from "@mdx-js/react";
import { m, useReducedMotion } from "motion/react";
import { getPost, loadPost, neighbours, formatDate, compact } from "@/lib/posts";
import { usePostViews } from "@/lib/views";
import { useTitle } from "@/lib/useTitle";
import { EASE_OUT, blurIn } from "@/lib/motion";
import { mdxComponents } from "@/components/mdx";
import { LightboxProvider } from "@/components/mdx/Lightbox";
import { Sidebar } from "@/components/post/Sidebar";
import { Ruler, ProgressBar } from "@/components/post/Ruler";
import { PostNav } from "@/components/post/PostNav";
import { Wordmark } from "@/components/layout/Wordmark";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { CursorControl } from "@/components/cursors/CursorControl";
import { StitchFrame } from "@/components/layout/StitchFrame";
import { LINKS } from "@/content/links";
import { Newsletter } from "@/components/ui/Newsletter";
import NotFound from "./NotFound";

const bodies = new Map();
const bodyFor = (slug) => {
  if (!bodies.has(slug)) bodies.set(slug, lazy(() => loadPost(slug).then((Body) => ({ default: Body }))));
  return bodies.get(slug);
};

export default function Post() {
  const { slug } = useParams();
  const post = getPost(slug);
  if (!post) return <NotFound />;
  return <Article key={slug} post={post} />;
}

function Article({ post }) {
  useTitle(post.title, post.description);
  const views = usePostViews(post.slug);
  const reduced = useReducedMotion();
  const Body = useMemo(() => bodyFor(post.slug), [post.slug]);
  const { older, newer } = neighbours(post.slug);

  return (
    <LightboxProvider>
      <ProgressBar />
      <StitchFrame>
      <div className="mx-auto grid max-w-[90rem] gap-x-10 px-4 sm:px-8 xl:grid-cols-[15rem_minmax(0,1fr)] xl:pr-24">
        <aside className="hidden xl:block">
          <div className="sticky top-0 flex max-h-dvh flex-col gap-10 overflow-y-auto pt-10 pb-10 [scrollbar-width:none]">
            <Wordmark size="sm" />
            <Sidebar post={post} />
          </div>
        </aside>

        <div className="min-w-0 pt-6 xl:pt-9">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex items-center gap-0.5">
              <Step to={older} label="older post">‹</Step>
              <Step to={newer} label="newer post">›</Step>
            </div>
            <p className="label flex min-w-0 items-center gap-1.5 text-faint">
              <Link to="/" className="shrink-0 transition-colors hover:text-ink">
                writings
              </Link>
              <span>/</span>
              <span className="truncate text-ink">{post.title}</span>
            </p>
            <div className="ml-auto flex items-center gap-0.5">
              <CursorControl />
              <ThemeToggle />
            </div>
          </div>

          <article className="rounded-sm bg-surface px-5 pt-14 pb-16 shadow-card sm:px-10 sm:pt-20 lg:px-16">
            <m.header
              initial="hidden"
              animate="visible"
              variants={{ visible: { transition: { staggerChildren: 0.07 } } }}
              className="mx-auto max-w-[38rem] text-center"
            >
              <m.p variants={blurIn(reduced)} className="label flex items-center justify-center gap-2 text-muted">
                <span>{formatDate(post.date, { year: true })}</span>
                <span className="text-line-strong">|</span>
                <span>{compact(post.words)} words</span>
                <span className="text-line-strong">|</span>
                <span>{post.minutes} min</span>
                <span className="text-line-strong">|</span>
                <span className="tabular-nums">{views ?? "—"} views</span>
              </m.p>
              <m.h1
                variants={blurIn(reduced, { y: 10, blur: 8 })}
                transition={{ duration: 0.7, ease: EASE_OUT }}
                className="mt-5 text-[clamp(2rem,5vw,3rem)] leading-[1.08] tracking-[-0.02em] text-balance text-ink"
              >
                {post.title}
              </m.h1>
              <m.p variants={blurIn(reduced)} className="mt-4 text-lg leading-snug text-pretty text-muted">
                {post.description}
              </m.p>
              <m.div variants={blurIn(reduced)} className="rule-ticks mx-auto mt-8 w-12" />
            </m.header>

            <m.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.25, ease: EASE_OUT }}
              className="prose mx-auto mt-12 max-w-[38rem]"
            >
              <MDXProvider components={mdxComponents}>
                <Suspense fallback={<Placeholder />}>
                  <Body />
                </Suspense>
              </MDXProvider>
            </m.div>

            <div className="mx-auto mt-16 max-w-[38rem]">
              <p className="label flex items-center gap-3 text-faint">
                <span className="h-px flex-1 bg-line" />
                end
                <span className="h-px flex-1 bg-line" />
              </p>
              <p className="mt-6 text-center text-[0.95rem] text-muted">
                say hi on{" "}
                <a href={LINKS.twitter} target="_blank" rel="noreferrer" className="link-draw text-ink">
                  twitter
                </a>{" "}
                or{" "}
                <a href={LINKS.linkedin} target="_blank" rel="noreferrer" className="link-draw text-ink">
                  linkedin
                </a>
                , see the code on{" "}
                <a href={LINKS.github} target="_blank" rel="noreferrer" className="link-draw text-ink">
                  github
                </a>
                .
              </p>
            </div>
          </article>

          <div className="mt-6 flex flex-col gap-6">
            <PostNav slug={post.slug} />
            <Newsletter />
          </div>
          <div className="h-12" />
        </div>
      </div>
      </StitchFrame>
      <Ruler headings={post.headings} />
    </LightboxProvider>
  );
}

function Step({ to, label, children }) {
  const className = "grid size-7 place-items-center rounded-full font-pixel text-base transition-[background-color,color,transform] duration-200";
  if (!to) return <span className={`${className} text-line-strong`} aria-hidden="true">{children}</span>;
  return (
    <Link to={`/blogs/${to.slug}`} aria-label={`${label}: ${to.title}`} className={`${className} text-muted hover:bg-accent-wash hover:text-accent active:scale-90`}>
      {children}
    </Link>
  );
}

function Placeholder() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {[100, 92, 97, 60].map((w, i) => (
        <span key={i} className="h-4 animate-pulse rounded-sm bg-line" style={{ width: `${w}%`, animationDelay: `${i * 80}ms` }} />
      ))}
    </div>
  );
}
