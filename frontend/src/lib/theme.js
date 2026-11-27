import { useSyncExternalStore } from "react";

export const THEMES = ["day", "sunset", "night"];
export const THEME_LABELS = { day: "Day", sunset: "Sunset", night: "Night" };
/** ascii-sky theme for each page theme. */
export const SKY_THEME = { day: "light", sunset: "sunset", night: "dark" };

const STORAGE_KEY = "theme";
const listeners = new Set();

/** Mornings are day, evenings are sunset, nights are night. */
export function themeForHour(hour) {
  if (hour >= 6 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "sunset";
  return "night";
}

function stored() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return THEMES.includes(value) ? value : null;
  } catch {
    return null;
  }
}

function readTheme() {
  const value = document.documentElement.dataset.theme;
  return THEMES.includes(value) ? value : "day";
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function apply(theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle("dark", theme === "night");
  root.style.colorScheme = theme === "night" ? "dark" : "light";
  for (const listener of listeners) listener();
}

export function useTheme() {
  return useSyncExternalStore(subscribe, readTheme, () => "day");
}

export function nextTheme(theme = readTheme()) {
  return THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
}

// A blurred circle that grows out of the toggle, after the Skiper UI theme
// toggle (skiper26, circle + blur). It runs as plain CSS keyframes on the
// view-transition pseudo elements so it stays on the compositor.
// A gentle ease-in-out so the circle accelerates into view instead of snapping.
const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

function transitionCss(x, y) {
  // Grow exactly to the farthest corner so the whole duration is visible.
  const r = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
  return `
    ::view-transition-group(root) {
      animation-duration: 1.1s;
      animation-timing-function: ${EASE};
    }
    ::view-transition-old(root) {
      animation: none;
      z-index: -1;
    }
    ::view-transition-new(root) {
      animation: theme-reveal 1.1s ${EASE} both;
    }
    @keyframes theme-reveal {
      from { clip-path: circle(0px at ${x}px ${y}px); filter: blur(6px); }
      60% { filter: blur(2px); }
      to { clip-path: circle(${r}px at ${x}px ${y}px); filter: blur(0px); }
    }
  `;
}

let styleTag;

/**
 * Switches the theme. With `origin` the new theme grows out of that point;
 * without View Transitions or with reduced motion it simply swaps.
 */
export function setTheme(next, origin) {
  if (!THEMES.includes(next) || next === readTheme()) return;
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

  const x = Math.round(origin?.x ?? window.innerWidth / 2);
  const y = Math.round(origin?.y ?? 32);
  styleTag ??= Object.assign(document.createElement("style"), { id: "theme-transition" });
  styleTag.textContent = transitionCss(x, y);
  document.head.appendChild(styleTag);

  const root = document.documentElement;
  root.dataset.themeTransition = "";
  const transition = document.startViewTransition(() => apply(next));
  transition.finished.finally(() => {
    delete root.dataset.themeTransition;
  });
}

// Until someone picks a theme themselves, follow the clock.
if (typeof window !== "undefined") {
  setInterval(() => {
    if (stored()) return;
    const theme = themeForHour(new Date().getHours());
    if (theme !== readTheme()) setTheme(theme);
  }, 60_000);
}
