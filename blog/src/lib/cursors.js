import { useSyncExternalStore } from "react";

// Whether this reader shows live cursors, and the name on their own tag.
// Kept in localStorage and shared by the header control and the cursors layer.
const KEY = "cursors";
const NAME_MAX = 20;
const listeners = new Set();

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}

let state = { enabled: read().enabled !== false, name: read().name ?? "" };

function write(next) {
  state = { ...state, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* fine */
  }
  listeners.forEach((fn) => fn());
}

/** Trims a typed name down to something safe to show other people. */
export const cleanName = (value) =>
  value
    .replace(/[\p{C}<>]/gu, "")
    .replace(/\s+/g, " ")
    .trimStart()
    .slice(0, NAME_MAX);

export const setCursorsEnabled = (enabled) => write({ enabled });
export const setCursorName = (name) => write({ name: cleanName(name) });

export function useCursorPrefs() {
  return useSyncExternalStore(
    (fn) => (listeners.add(fn), () => listeners.delete(fn)),
    () => state,
    () => state,
  );
}

// The reader's city, looked up once and shared. Never anything finer than a city.
let place;
const countries = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

export function placeOnce() {
  place ??= fetch("https://ipinfo.io/json?token=66b09d2d289b40")
    .then((res) => (res.ok ? res.json() : {}))
    .then((data) => [data.city, data.country && (countries?.of(data.country) ?? data.country)].filter(Boolean).join(", ") || "somewhere")
    .catch(() => "somewhere");
  return place;
}

export const COLORS = ["#3D63FF", "#FF5C7A", "#12A594", "#E59A00", "#A25DDC", "#F76B15", "#2E9E5B", "#0091FF"];
