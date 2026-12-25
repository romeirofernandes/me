import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Margin } from "../chart-context";
import { useElementSize } from "../chart-parent-size";
import { CELL_FADE_MS, ROW_LEAN_MS } from "./heatmap-animation";
import type { HeatmapLevelStyles } from "./heatmap-colors";
import {
  type HeatmapColumn,
  HeatmapProvider,
  useHeatmapInteraction,
} from "./heatmap-context";

interface HeatmapChartProps {
  data: HeatmapColumn[];
  margin: Margin;
  gap: number;
  levelStyles: HeatmapLevelStyles;
  animationDuration: number;
  children: ReactNode;
}

export function HeatmapChart({
  data,
  margin,
  gap,
  levelStyles,
  animationDuration,
  children,
}: HeatmapChartProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { clearInteraction } = useHeatmapInteraction();
  const reducedMotion = useReducedMotion() === true;
  const [revealing, setRevealing] = useState(!reducedMotion);
  const rows = data[0]?.bins.length ?? 7;
  const { width } = useElementSize(parentRef, 300);
  const size =
    Math.max(0, width - margin.left - margin.right) / Math.max(1, data.length);
  const height = margin.top + rows * size + margin.bottom;

  useEffect(() => {
    if (!revealing) return;
    // Allow time for the first measurement before enabling hover tweens.
    const timer = setTimeout(
      () => setRevealing(false),
      animationDuration + (rows - 1) * ROW_LEAN_MS + CELL_FADE_MS + 100,
    );
    return () => clearTimeout(timer);
  }, [revealing, animationDuration, rows]);

  const scale = useMemo(() => (index: number) => index * size, [size]);
  const value = useMemo(
    () => ({
      data,
      width,
      height,
      margin,
      binWidth: size,
      binHeight: size,
      gap,
      xScale: scale,
      yScale: scale,
      levelStyles,
      containerRef,
      revealing,
      animationDuration,
      reducedMotion,
    }),
    [
      data,
      width,
      height,
      margin,
      size,
      gap,
      scale,
      levelStyles,
      revealing,
      animationDuration,
      reducedMotion,
    ],
  );

  return (
    <div className="relative w-full" ref={parentRef}>
      {width >= 10 && height >= 10 && (
        <HeatmapProvider value={value}>
          <div
            className="relative w-full"
            ref={containerRef}
            onPointerLeave={(event) => {
              if (event.pointerType !== "touch") clearInteraction();
            }}
          >
            <svg
              aria-hidden="true"
              className="overflow-visible"
              width={width}
              height={height}
            >
              <g transform={`translate(${margin.left},${margin.top})`}>
                {children}
              </g>
            </svg>
          </div>
        </HeatmapProvider>
      )}
    </div>
  );
}
