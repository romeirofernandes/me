import { posts, compact } from "@/lib/posts";
import { useAllViews } from "@/lib/views";

/** A spec sheet for the blog, the way a manual lists its own numbers. */
export function Stats() {
  const views = useAllViews(posts.map((post) => post.slug));
  const total = Object.values(views).reduce((sum, n) => sum + n, 0);
  const words = posts.reduce((sum, post) => sum + post.words, 0);
  const figures = posts.reduce((sum, post) => sum + post.figures, 0);
  const minutes = posts.reduce((sum, post) => sum + post.minutes, 0);
  const rows = [
    ["posts", posts.length],
    ["words", compact(words)],
    ["figures", figures],
    ["reading time", `${minutes} min`],
    ["words / post", compact(Math.round(words / posts.length))],
    ["views", total ? compact(total) : "—"],
  ];

  return (
    <section aria-labelledby="stats-title" className="mx-auto max-w-2xl pt-28">
      <div className="flex items-center gap-4 border-b border-ink pb-2">
        <h2 id="stats-title" className="text-lg">
          so far.
        </h2>
        <Meter value={posts.length} />
      </div>
      <dl className="grid grid-cols-1 gap-x-12 gap-y-2 pt-4 sm:grid-cols-2">
        {rows.map(([name, value]) => (
          <div key={name} className="flex items-baseline">
            <dt className="label text-faint">{name}:</dt>
            <span className="leader" />
            <dd className="label text-ink tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// one square per post, filling left to right
function Meter({ value, slots = 12 }) {
  return (
    <div className="ml-auto flex gap-0.5" aria-hidden="true">
      {Array.from({ length: slots }, (_, i) => (
        <span
          key={i}
          className={i < value ? "h-3 w-2.5 bg-accent" : "h-3 w-2.5 border border-accent-line"}
          style={{ transitionDelay: `${i * 30}ms` }}
        />
      ))}
    </div>
  );
}
