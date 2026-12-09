import { useCallback, useSyncExternalStore } from "react";

// index.html sets the class before first paint. This keeps React in step with it.
const KEY = "theme";
const listeners = new Set();

const current = () => (document.documentElement.classList.contains("dark") ? "dark" : "light");

function apply(theme) {
  const root = document.documentElement;
  const swap = () => {
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
    listeners.forEach((fn) => fn());
  };
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* fine, it just won't stick */
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (document.startViewTransition && !reduced) document.startViewTransition(swap);
  else swap();
}

export function useTheme() {
  const theme = useSyncExternalStore(
    (fn) => (listeners.add(fn), () => listeners.delete(fn)),
    current,
    () => "light",
  );
  const toggle = useCallback(() => apply(current() === "dark" ? "light" : "dark"), []);
  return [theme, toggle];
}
