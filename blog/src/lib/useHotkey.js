import { useEffect, useRef } from "react";

const typing = (el) => el?.isContentEditable || /^(input|textarea|select)$/i.test(el?.tagName ?? "");

/** Runs `handler` when a bare key is pressed, unless the reader is typing. */
export function useHotkey(key, handler) {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  }, [handler]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (event.key.toLowerCase() !== key || typing(document.activeElement)) return;
      event.preventDefault();
      latest.current(event);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [key]);
}
