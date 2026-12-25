import { Link, useParams } from "react-router-dom";
import { MDXProvider } from "@mdx-js/react";
import { PaperHeader } from "@/components/layout/Paper";
import { getPost, neighbours, formatDate, compact } from "@/lib/posts";
import { readBody } from "@/lib/body";
import { usePostViews } from "@/lib/views";
import { useTitle } from "@/lib/useTitle";
import { mdxComponents } from "@/components/mdx";
import { LightboxProvider } from "@/components/mdx/Lightbox";
import { Sidebar } from "@/components/post/Sidebar";
import { ProgressBar } from "@/components/post/ProgressBar";
import { PostNav } from "@/components/post/PostNav";
import { RailPage } from "@/components/layout/SideRail";
import { LINKS } from "@/content/links";
import NotFound from "./NotFound";

export default function Post() {
  const { slug } = useParams();
  const post = getPost(slug);
  if (!post) return <NotFound />;
  const Body = readBody(slug);
  if (!Body) {
    return (
      <main className="mx-auto max-w-lg bg-paper p-10 text-ink">
        <p role="alert">couldn’t load this post.</p>
        <button type="button" className="underline" onClick={() => location.reload()}>reload the page</button>
      </main>
    );
  }
  return (
    <Article key={slug} post={post}>
      <Body />
    </Article>
  );
}

function Article({ post, children }) {
  useTitle(post.title, post.description);
  const views = usePostViews(post.slug);
  const { older, newer } = neighbours(post.slug);

  return (
    <LightboxProvider>
      <ProgressBar />
      <RailPage rail={<Sidebar post={post} />}>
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

          <article className="card rounded-sm bg-surface px-5 pt-14 pb-16 shadow-card sm:px-10 sm:pt-20 lg:px-16">
            <PaperHeader
              title={post.title}
              intro={post.description}
              meta={[formatDate(post.date), `${compact(post.words)} words`, `${post.minutes} min`, `${views ?? "—"} views`]}
            />

            {/* the body sharpens in a paragraph at a time, after the title */}
            <div className="prose stagger mx-auto mt-12 max-w-[38rem] [--from:320ms]">
              <MDXProvider components={mdxComponents}>
                {children}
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
      </RailPage>
    </LightboxProvider>
  );
}

function Step({ to, label, children }) {
  const className = "grid size-7 place-items-center rounded-full font-pixel text-base transition-[background-color,color,scale] duration-200";
  if (!to) return <span className={`${className} text-line-strong`} aria-hidden="true">{children}</span>;
  return (
    <Link to={`/blogs/${to.slug}`} aria-label={`${label}: ${to.title}`} className={`${className} text-muted hover:bg-accent-wash hover:text-accent active:scale-90`}>
      {children}
    </Link>
  );
}
