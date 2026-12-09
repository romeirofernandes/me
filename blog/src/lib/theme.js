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
  // slow circle out from the button, both snapshots blurred mid-way so the
  // swap feels like a focus pull rather than a hard wipe
  const timing = { duration: 1150, easing: "cubic-bezier(0.65, 0, 0.35, 1)" };
  transition.ready.then(() => {
    const { x = innerWidth / 2, y = 0 } = origin ?? {};
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.animate(
      {
        clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
        filter: ["blur(16px)", "blur(6px)", "blur(0px)"],
      },
      { ...timing, pseudoElement: "::view-transition-new(root)" },
    );
    root.animate(
      { filter: ["blur(0px)", "blur(10px)"], opacity: [1, 0.8] },
      { ...timing, pseudoElement: "::view-transition-old(root)" },
    );
  });
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, current, () => "light");
  const toggle = useCallback((origin) => apply(current() === "dark" ? "light" : "dark", origin), []);
  return [theme, toggle];
}
