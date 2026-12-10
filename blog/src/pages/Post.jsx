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
import { ProgressBar } from "@/components/post/ProgressBar";
import { PostNav } from "@/components/post/PostNav";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Sheet } from "@/components/layout/Sheet";
import { Nav } from "@/components/layout/Nav";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { CursorControl } from "@/components/cursors/CursorControl";
import { Dash } from "@/components/ui/Dash";
import { LINKS } from "@/content/links";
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
      <Sheet aside={<Rail post={post} />}>
      {/* on big screens the nav lives in the still column on the left instead */}
      <Header className="xl:hidden" />
      <div className="flex-auto px-6 sm:px-10 lg:px-10 xl:pb-10">
        <div className="min-w-0 pt-6">
          <div className="rise mb-4 flex items-center gap-3">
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

            {/* the body sharpens in a paragraph at a time, after the title */}
            <div className="prose stagger mx-auto mt-12 max-w-[38rem] [--from:320ms]">
              <MDXProvider components={mdxComponents}>
                <Suspense fallback={<Placeholder />}>
                  <Body />
                </Suspense>
              </MDXProvider>
            </div>

            <div className="rise mx-auto mt-16 max-w-[38rem] [--from:700ms]">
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

          <div className="rise mt-6 [--from:800ms]">
            <PostNav slug={post.slug} />
          </div>
        </div>
      </div>
      <Footer className="mt-16 xl:hidden" />
      </Sheet>
    </LightboxProvider>
  );
}

// The still column on the left: where to go, the two toggles, then every post
// with this one's sections open.
function Rail({ post }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* above the pebble row below it, so the tooltips and the cursors popup sit on top */}
      <div className="rise relative z-10 flex flex-col gap-5 px-8 pt-8 pb-6">
        <Nav className="flex-col items-start gap-2.5" />
        <div className="-ml-1.5 flex items-center gap-0.5">
          <CursorControl align="left" />
          <ThemeToggle />
        </div>
      </div>
      <div className="relative">
        <Dash className="absolute inset-x-0 top-0" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-8 pt-7 pb-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Sidebar post={post} />
      </div>
    </div>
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
