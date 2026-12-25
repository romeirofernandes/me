import { memo } from "react";
import { TooltipBox } from "../tooltip/tooltip-box";
import { useDelayedTooltipData } from "../tooltip/use-delayed-tooltip-data";
import { useHeatmap, useHeatmapInteraction } from "./heatmap-context";
const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});

export interface HeatmapTooltipProps {
  formatLabel: (count: number, date: Date) => string;
  /** Custom class name */
  className?: string;
  /** Inline styles for the tooltip panel (background, blur, etc.). */
  panelStyle?: React.CSSProperties;
  damping?: number;
}

export const HeatmapTooltip = memo(function HeatmapTooltip({
  formatLabel,
  className = "",
  panelStyle,
  damping,
}: HeatmapTooltipProps) {
  const { containerRef, width, height } = useHeatmap();
  const { tooltipData } = useHeatmapInteraction();
  const displayData = useDelayedTooltipData(tooltipData);
  // Always render `TooltipBox` so it can play its exit fade; while hidden it
  // keeps the last panel mounted inside `AnimatePresence`.
  return (
    <TooltipBox
      animate={damping !== 0}
      className={className}
      containerHeight={height}
      containerRef={containerRef}
      containerWidth={width}
      panelStyle={panelStyle}
      visible={displayData !== null}
      x={displayData?.x ?? 0}
      y={displayData?.y ?? 0}
    >
      {displayData && (
        <div className="grid gap-0.5 px-3 py-2 text-left">
          <div className="text-sm font-medium tabular-nums text-chart-tooltip-foreground">
            {formatLabel(displayData.count, displayData.date)}
          </div>
          <div className="text-xs whitespace-nowrap text-chart-tooltip-muted">
            {DATE_FORMAT.format(displayData.date)}
          </div>
        </div>
      )}
    </TooltipBox>
  );
});

HeatmapTooltip.displayName = "HeatmapTooltip";
