import { type RefObject, useState, useLayoutEffect, useEffect } from "react";
export interface Margin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * Resolves a chart container element to use as a `createPortal` target.
 *
 * The element is kept in state: it is seeded once from the ref (already
 * attached when the chart renders after its container measured), then
 * re-captured after mount. Returns `null` during SSR and when the ref is not
 * attached on the first render.
 *
 * - Layout effect: when the container is a sibling or ancestor already
 *   attached, the synchronous re-render puts portalled axes and tooltips in
 *   the same painted frame as the plot.
 * - Passive effect: React attaches refs child-first in the layout phase, so a
 *   portal rendered *inside* its container (axes and tooltips) sees
 *   `null` above. By the passive phase every ref is attached; this picks it up.
 */
export function useChartPortalContainer<T extends HTMLElement>(
  containerRef: RefObject<T | null> | undefined,
): T | null {
  // Seed from the ref when it is already attached (charts render after their
  // container measured, so it usually is) — saves a mount re-render of every
  // portalled axis / tooltip. The effects below stay as the fallback.
  const [container, setContainer] = useState<T | null>(
    () => containerRef?.current ?? null,
  );
  useLayoutEffect(() => {
    setContainer(containerRef?.current ?? null);
  }, [containerRef]);
  useEffect(() => {
    const element = containerRef?.current ?? null;
    setContainer((previous) => (previous === element ? previous : element));
  }, [containerRef]);
  return container;
}
