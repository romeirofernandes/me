import { useSyncExternalStore } from "react";

const STORAGE_KEY = "theme";
const listeners = new Set();

function readTheme() {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function apply(theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  emit();
}

export function useTheme() {
  return useSyncExternalStore(subscribe, readTheme, () => "light");
}

/**
 * Switches the theme with a circular reveal that grows out of `origin`
 * (usually the toggle button). Falls back to an instant swap when the
 * browser has no View Transitions or the visitor prefers less motion.
 */
export function setTheme(next, origin) {
  if (next === readTheme()) return;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // The theme still changes for this visit.
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || reduced) {
    apply(next);
    return;
  }

  const x = origin?.x ?? window.innerWidth - 40;
  const y = origin?.y ?? 28;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  const transition = document.startViewTransition(() => apply(next));
  transition.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
        filter: ["blur(3px)", "blur(0px)"],
      },
      {
        duration: 620,
        easing: "cubic-bezier(0.77, 0, 0.175, 1)",
        pseudoElement: "::view-transition-new(root)",
      },
    );
  }, () => {});
}

// Follow the OS when the visitor never picked a theme themselves.
if (typeof window !== "undefined") {
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
    let stored = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      // Ignore blocked storage.
    }
    if (!stored) apply(event.matches ? "dark" : "light");
  });
}
