import { posts, loadPost } from "@/lib/posts";
import { loadJustify } from "@/lib/justify";

// A post's body (and the justification engine it's set with), fetched once.
const bodies = new Map();

function fetchBody(slug) {
  let entry = bodies.get(slug);
  if (!entry) {
    entry = { Body: null };
    entry.promise = Promise.all([loadPost(slug), loadJustify()]).then(
      ([Body]) => { entry.Body = Body; },
      () => {
        if (entry.requested) entry.failed = true;
        else bodies.delete(slug);
      },
    );
    bodies.set(slug, entry);
  }
  return entry;
}

/**
 * The body, ready to render, or a suspend until it is. The page waits for it
 * whole, so a post never shows half its page with placeholder bars: a click
 * keeps the old page up until the new one can arrive in one piece.
 */
export function readBody(slug) {
  const entry = fetchBody(slug);
  entry.requested = true;
  if (entry.failed) return null;
  if (!entry.Body) throw entry.promise;
  return entry.Body;
}

/** Once the first page is up, quietly fetch every post, so opening one is instant. */
export function preloadAll() {
  const run = () => posts.forEach((post) => fetchBody(post.slug));
  if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 2500 });
  else setTimeout(run, 1200);
}
