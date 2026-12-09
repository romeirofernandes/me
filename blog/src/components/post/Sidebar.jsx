import { Link } from "react-router-dom";
import { posts, byYear } from "@/lib/posts";
import { useCurrentHeading } from "@/lib/useCurrentHeading";
import { cn } from "@/lib/utils";
import { scrollToHeading } from "@/lib/scrollTo";

/** Every post by year, with this post's sections open beneath it. */
export function Sidebar({ post }) {
  const current = useCurrentHeading(post.headings);
  return (
    <nav aria-label="all posts" className="stagger flex flex-col gap-7 [--from:120ms]">
      {byYear(posts).map(([year, list]) => (
        <div key={year}>
          <p className="label text-faint">{year}</p>
          <ul className="mt-2.5 flex flex-col gap-1.5">
            {list.map((item) => {
              const here = item.slug === post.slug;
              return (
                <li key={item.slug}>
                  <Link
                    to={`/blogs/${item.slug}`}
                    aria-current={here ? "page" : undefined}
                    className={cn(
                      "group flex items-baseline gap-2 text-[0.92rem] leading-snug transition-colors",
                      here ? "text-accent-ink" : "text-muted hover:text-ink",
                    )}
                  >
                    <span className={cn("size-1 shrink-0 translate-y-[-0.2em]", here ? "bg-accent" : "bg-line-strong group-hover:bg-ink")} />
                    {item.title}
                  </Link>
                  {here && post.headings.length > 0 && (
                    <ul className="mt-2 mb-1 ml-[3px] flex flex-col gap-1 border-l border-line pl-3">
                      {post.headings.map((heading) => (
                        <li key={heading.id}>
                          <a
                            href={`#${heading.id}`}
                            onClick={(e) => scrollToHeading(e, heading.id)}
                            className={cn(
                              "-ml-[13px] block border-l pl-3 text-[0.84rem] leading-snug transition-colors",
                              current === heading.id ? "border-accent text-ink" : "border-transparent text-faint hover:text-muted",
                            )}
                          >
                            {heading.text}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
