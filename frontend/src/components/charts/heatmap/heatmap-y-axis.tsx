import { memo } from "react";
import { useChartPortalContainer } from "../chart-context";
import { createPortal } from "react-dom";
import { useHeatmap } from "./heatmap-context";
import {
  formatHeatmapYAxisLabel,
  type HeatmapYAxisLabelFormat,
  HEATMAP_DAY_LABELS,
} from "./heatmap-utils";

export const HeatmapYAxis = memo(function HeatmapYAxis({
  labelFormat,
}: {
  labelFormat: HeatmapYAxisLabelFormat;
}) {
  const { containerRef, margin, binHeight, gap, yScale } = useHeatmap();
  const container = useChartPortalContainer(containerRef);
  if (!container) return null;
  const labels = [1, 3, 5].map((row) => ({
    row,
    label: formatHeatmapYAxisLabel(HEATMAP_DAY_LABELS[row], labelFormat),
    y: margin.top + yScale(row) + (binHeight - gap) / 2,
  }));
  return createPortal(
    labels.map((tick) => (
      <div
        className="pointer-events-none absolute"
        key={tick.row}
        style={{
          top: tick.y,
          left: 4,
          width: Math.max(margin.left - 12, 0),
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          transform: "translateY(-50%)",
        }}
      >
        <span className="whitespace-nowrap text-chart-label text-xs">
          {tick.label}
        </span>
      </div>
    )),
    container,
  );
});

HeatmapYAxis.displayName = "HeatmapYAxis";
