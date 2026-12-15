"use client";

import {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";

/** `useLayoutEffect` in the browser, `useEffect` on the server (no SSR warning). */
export const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface ElementSize {
  width: number;
  height: number;
}

const ZERO_SIZE: ElementSize = { width: 0, height: 0 };

/**
 * Layout size of `element`, unaffected by CSS transforms. Fractional like
 * `ResizeObserver`'s `contentRect`, so the observer's first notification
 * matches and doesn't trigger a second render.
 */
function readElementSize(element: HTMLElement): ElementSize {
  const style = getComputedStyle(element);
  const width = Number.parseFloat(style.width);
  const height = Number.parseFloat(style.height);
  return {
    width: Number.isFinite(width) ? width : element.clientWidth,
    height: Number.isFinite(height) ? height : element.clientHeight,
  };
}

/** Measure before first paint. Coalesce later resizes, retaining the last
 * size in each interval so the chart catches up when the drag ends. */
export function useElementSize<T extends HTMLElement>(
  ref: RefObject<T | null>,
  interval: number
): ElementSize {
  const [size, setSize] = useState(ZERO_SIZE);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    function apply(next: ElementSize) {
      setSize(prev => prev.width === next.width && prev.height === next.height ? prev : next);
    }
    apply(readElementSize(element));
    if (typeof ResizeObserver === "undefined") return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending: ElementSize | undefined;
    function flush() {
      timer = undefined;
      if (!pending) return;
      apply(pending);
      pending = undefined;
      timer = setTimeout(flush, interval);
    }

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      pending = { width, height };
      if (timer === undefined) flush();
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [ref, interval]);

  return size;
}
