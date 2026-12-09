import { useState } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { PostIndex } from "@/components/home/PostIndex";
import { Preview } from "@/components/home/Preview";
import { getPost, postNumber, posts } from "@/lib/posts";
import { useAllViews } from "@/lib/views";
import { useTitle } from "@/lib/useTitle";

const slugs = posts.map((post) => post.slug);

// Laptops: one screen, titles on the left (they scroll on their own), and a
// pane on the right that shows about me or whichever post you're hovering.
// Phones: the same two pieces stacked, and the page scrolls like normal.
export default function Home() {
  useTitle();
  const views = useAllViews(slugs);
  const [peek, setPeek] = useState(null);
  const post = peek ? getPost(peek) : null;

  return (
    <PageShell fit>
      <div className="grid gap-12 pt-10 lg:h-full lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-16 lg:pt-12">
        <PostIndex onPeek={setPeek} className="flex min-h-0 flex-col lg:order-1" />
        <aside className="lg:order-2 lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-dashed lg:border-line-strong lg:pl-10 lg:[scrollbar-width:none]">
          <Preview post={post} views={post ? views[post.slug] : null} number={post ? postNumber(post.slug) : null} />
        </aside>
      </div>
    </PageShell>
  );
}
