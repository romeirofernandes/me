import { domAnimation, LazyMotion, m } from "motion/react";
import { cn } from "@/lib/utils";
import { HOVER_TRANSITION } from "./heatmap-animation";
import type { HeatmapLevelStyles } from "./heatmap-colors";
import { useHeatmapInteraction } from "./heatmap-context";
import { getHeatmapContributionLevel } from "./heatmap-utils";

export function HeatmapLegend({
  className,
  levelStyles,
  inactiveOpacity,
}: {
  className: string;
  levelStyles: HeatmapLevelStyles;
  inactiveOpacity: number;
}) {
  const {
    hoveredLegendLevel,
    tooltipData,
    setHoveredLegendLevel,
    setHoveredCell,
    setTooltipData,
  } = useHeatmapInteraction();
  const highlighted =
    hoveredLegendLevel ??
    (tooltipData ? getHeatmapContributionLevel(tooltipData.count) : null);
  return (
    <LazyMotion features={domAnimation}>
      <div
        className={cn(
          "flex w-full items-center justify-end gap-1.5 text-chart-label text-xs",
          className,
        )}
        data-chart-legend=""
      >
        <span>Less</span>
        <div className="flex items-center" style={{ gap: 2 }}>
          {levelStyles.map(({ color }, level) => (
            <m.span
              key={level}
              aria-hidden="true"
              className="block shrink-0 cursor-pointer leading-none"
              initial={{ opacity: 1 }}
              animate={{
                opacity:
                  highlighted !== null && level !== highlighted
                    ? inactiveOpacity
                    : 1,
              }}
              transition={HOVER_TRANSITION}
              onPointerEnter={() => {
                setHoveredLegendLevel(level);
                setHoveredCell(null);
                setTooltipData(null);
              }}
              onPointerLeave={() => setHoveredLegendLevel(null)}
              style={{
                width: 11,
                height: 11,
                borderRadius: 2,
                backgroundColor: color,
                border: level === 0 ? `1px solid ${color}` : undefined,
              }}
            />
          ))}
        </div>
        <span>More</span>
      </div>
    </LazyMotion>
  );
}
