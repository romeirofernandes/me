import { useState } from "react";
import { PostIndex } from "./PostIndex";
import { Preview } from "./Preview";
import { Dash } from "@/components/ui/Dash";
import { numberAt, posts } from "@/lib/posts";
import { useAllViews } from "@/lib/views";

const slugs = posts.map((post) => post.slug);

/**
 * About (or a peek at the hovered post) on the left, every post on the right.
 * On laptops both columns scroll on their own inside a fixed-size sheet.
 */
export function HomeBody({ items = posts, views: fixedViews }) {
  const liveViews = useAllViews(fixedViews ? [] : slugs);
  const views = fixedViews ?? liveViews;
  const [peek, setPeek] = useState(null);
  const index = items.findIndex((post) => post.slug === peek);
  const post = index === -1 ? null : items[index];

  return (
    <div className="relative grid gap-12 lg:min-h-0 lg:flex-1 lg:grid-cols-[19rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-14">
      <aside className="flex min-w-0 flex-col lg:min-h-0 lg:overflow-y-auto lg:py-8 lg:[scrollbar-width:none]">
        <Preview post={post} views={post ? views[post.slug] : null} number={post ? numberAt(items, index) : null} />
      </aside>
      <Dash vertical className="absolute inset-y-0 left-[calc(19rem+1.75rem)] hidden lg:block" />
      <PostIndex items={items} onPeek={setPeek} className="flex min-w-0 min-h-0 flex-col lg:pt-8" />
    </div>
  );
}
