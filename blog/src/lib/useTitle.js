import { useEffect } from "react";

const SITE = "romeiro's blog";

export function useTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE;
    if (description) document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
}
