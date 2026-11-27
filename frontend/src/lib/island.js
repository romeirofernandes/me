import { useSyncExternalStore } from "react";

// A tiny store for the one-off messages the dynamic island shows,
// like "Email copied" or the theme you just switched to.
let notice = null;
let timer = 0;
let id = 0;
const listeners = new Set();

function emit() {
  for (const listener of listeners) listener();
}

export function notify(next, duration = 1800) {
  notice = { ...next, id: ++id };
  emit();
  clearTimeout(timer);
  timer = setTimeout(() => {
    notice = null;
    emit();
  }, duration);
}

export function useNotice() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => notice,
    () => null,
  );
}
