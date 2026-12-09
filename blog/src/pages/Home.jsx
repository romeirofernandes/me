import { useState } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { PostIndex } from "@/components/home/PostIndex";
import { Preview } from "@/components/home/Preview";
import { getPost, postNumber, posts } from "@/lib/posts";
import { useAllViews } from "@/lib/views";
import { useTitle } from "@/lib/useTitle";

const slugs = posts.map((post) => post.slug);

// Laptops: one screen, a pane on the left that shows about me or whichever
// post you're hovering, and the titles on the right (they scroll on their own).
// Phones: the same two pieces stacked, and the page scrolls like normal.
export default function Home() {
  useTitle();
  const views = useAllViews(slugs);
  const [peek, setPeek] = useState(null);
  const post = peek ? getPost(peek) : null;

  return (
    <PageShell fit>
      <div className="grid gap-12 lg:min-h-0 lg:flex-1 lg:grid-cols-[20rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-16">
        <aside className="lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-dashed lg:border-line-strong lg:pr-10 lg:[scrollbar-width:none]">
          <Preview post={post} views={post ? views[post.slug] : null} number={post ? postNumber(post.slug) : null} />
        </aside>
        <PostIndex onPeek={setPeek} className="flex min-h-0 flex-col" />
      </div>
    </PageShell>
  );
}
