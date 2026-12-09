import { useEffect, useState } from "react";

// View counts live in firestore at blogViews/<slug>. A browser counts once per
// post, remembered under the same localStorage keys the old blog used.
const CACHE = "blog-view-counts";
const CACHE_MS = 5 * 60 * 1000;
const firestore = () => import("./firebase");

const store = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* private mode: count again next time, it's fine */
    }
  },
};

function cached() {
  try {
    const { data, timestamp } = JSON.parse(store.get(CACHE));
    return Date.now() - timestamp < CACHE_MS ? data : null;
  } catch {
    return null;
  }
}

/** Views for every post, for the index. Cached for five minutes. */
export function useAllViews(slugs) {
  const [views, setViews] = useState(() => cached() ?? {});
  const key = slugs.join(",");

  useEffect(() => {
    if (cached()) return;
    let live = true;
    firestore()
      .then(async ({ db, doc, getDoc }) => {
        const entries = await Promise.all(
          key.split(",").map(async (slug) => {
            const snap = await getDoc(doc(db, "blogViews", slug));
            return [slug, snap.exists() ? snap.data().views : 0];
          }),
        );
        const data = Object.fromEntries(entries);
        if (live) setViews(data);
        store.set(CACHE, JSON.stringify({ data, timestamp: Date.now() }));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [key]);

  return views;
}

/** Counts this visit (once per browser) and returns the post's views. */
export function usePostViews(slug) {
  const [views, setViews] = useState(null);

  useEffect(() => {
    let live = true;
    const seen = `viewed_${slug}`;
    firestore()
      .then(async ({ db, doc, getDoc, setDoc, increment }) => {
        const ref = doc(db, "blogViews", slug);
        if (!store.get(seen)) {
          await setDoc(ref, { views: increment(1) }, { merge: true });
          store.set(seen, "true");
        }
        const snap = await getDoc(ref);
        if (live) setViews(snap.exists() ? snap.data().views : 0);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [slug]);

  return views;
}
