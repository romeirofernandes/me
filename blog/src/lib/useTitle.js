import { useEffect } from "react";

const SITE = "romeiro's blog";

const meta = document.querySelector('meta[name="description"]');
const home = meta.dataset.home ?? meta.content;

export function useTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE;
    meta.content = description ?? home;
    const og = (key, value) => {
      document.querySelector(`meta[property="og:${key}"]`).content = value;
    };
    og("description", meta.content);
    og("title", title ?? SITE);
    og("type", description ? "article" : "website");
    og("url", "https://blog.romeiro.dev" + (location.pathname === "/" ? "" : location.pathname));
  }, [title, description]);
}
