import { useMemo, useSyncExternalStore } from "react";

// The page scrolls inside its sheet, not the window, so the stones round it
// stay put. This holds the element that scrolls, for whoever needs to follow it.
let current = null;
const listeners = new Set();

export function setScroller(el) {
  if (current === el) return;
  current = el;
  for (const listener of listeners) listener();
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useScroller = () => useSyncExternalStore(subscribe, () => current, () => null);

/**
 * The scroller as a ref, the shape motion's useScroll wants for `container`;
 * undefined until there is one, since motion won't take an empty ref.
 */
export function useScrollerRef() {
  const el = useScroller();
  return useMemo(() => (el ? { current: el } : undefined), [el]);
}

export const getScroller = () => current;

// and the Lenis instance smoothing it, so jumps to a section glide the same way
let lenis = null;
export const setLenis = (value) => {
  lenis = value;
};
export const getLenis = () => lenis;
