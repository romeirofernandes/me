import { useSyncExternalStore } from "react";

// Whether the pond is running, so the page can dress itself for it.
// index.html decides before the first paint; the pond confirms or undoes it.
let active = typeof document !== "undefined" && document.documentElement.hasAttribute("data-pond");
const listeners = new Set();

export function setPondActive(value) {
  active = value;
  for (const listener of listeners) listener();
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const usePondActive = () => useSyncExternalStore(subscribe, () => active, () => false);
