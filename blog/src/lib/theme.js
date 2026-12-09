import { useCallback, useSyncExternalStore } from "react";

// index.html sets the class before first paint. This keeps React in step with it.
const KEY = "theme";
const listeners = new Set();

const current = () => (document.documentElement.classList.contains("dark") ? "dark" : "light");
const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));

/** Switches theme. With an origin, the new theme grows out of it in a circle. */
function apply(theme, origin) {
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
  if (!document.startViewTransition || reduced) return swap();

  const transition = document.startViewTransition(swap);
  if (!origin) return;
  const { x, y } = origin;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  transition.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 520, easing: "cubic-bezier(0.23, 1, 0.32, 1)", pseudoElement: "::view-transition-new(root)" },
    );
  });
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, current, () => "light");
  const toggle = useCallback((origin) => apply(current() === "dark" ? "light" : "dark", origin), []);
  return [theme, toggle];
}
