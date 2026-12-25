import { useSyncExternalStore } from "react";

// A tiny store for the one-off messages the dynamic island shows,
// like "Email copied to clipboard" or "Message sent".
let notice = null;
let timer = 0;
let id = 0;
const listeners = new Set();

function emit() {
  for (const listener of listeners) listener();
}

export function notify(next) {
  notice = { ...next, id: ++id };
  emit();
  clearTimeout(timer);
  timer = setTimeout(() => {
    notice = null;
    emit();
  }, 1800);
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
