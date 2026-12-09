import { Link } from "react-router-dom";
import { neighbours } from "@/lib/posts";
import { Patch } from "@/components/ui/Patch";
import { cn } from "@/lib/utils";

/** Older and newer posts at the end of a post. */
export function PostNav({ slug }) {
  const { older, newer } = neighbours(slug);
  return (
    <nav aria-label="more posts" className="grid gap-3 sm:grid-cols-2">
      {older ? <Card post={older} direction="older" /> : <span className="hidden sm:block" />}
      {newer && <Card post={newer} direction="newer" />}
    </nav>
  );
}

function Card({ post, direction }) {
  const newer = direction === "newer";
  return (
    <Link
      to={`/blogs/${post.slug}`}
      className={cn(
        "group block transition-transform duration-300 ease-(--ease-out) hover:-translate-y-0.5 active:scale-[0.99]",
        newer && "sm:col-start-2 sm:text-right",
      )}
    >
      <Patch className="px-6 py-5" stitchClassName="transition-colors duration-300 group-hover:text-accent">
      <span className={cn("label flex items-center gap-1.5 text-faint", newer && "sm:justify-end")}>
        {!newer && <span className="transition-transform duration-300 ease-(--ease-out) group-hover:-translate-x-1">←</span>}
        {direction}
        {newer && <span className="transition-transform duration-300 ease-(--ease-out) group-hover:translate-x-1">→</span>}
      </span>
      <span className="mt-2 block leading-snug text-ink transition-colors group-hover:text-accent-ink">{post.title}</span>
      </Patch>
    </Link>
  );
}
