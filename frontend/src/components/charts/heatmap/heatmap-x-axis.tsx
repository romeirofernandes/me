import { memo, useMemo } from "react";
import { useChartPortalContainer } from "../chart-context";
import { createPortal } from "react-dom";
import { useHeatmap } from "./heatmap-context";
import { getHeatmapColumnMonthAnchor } from "./heatmap-utils";
const monthFmt = new Intl.DateTimeFormat("en-US", { month: "short" });
export const HeatmapXAxis = memo(function HeatmapXAxis() {
  const { containerRef, data, margin, width, xScale } = useHeatmap();
  const container = useChartPortalContainer(containerRef);
  const labels = useMemo(() => {
    const ticks: { label: string; x: number; key: string }[] = [];
    let lastMonthKey = "";

    for (let columnIndex = 0; columnIndex < data.length; columnIndex++) {
      const column = data[columnIndex];
      if (!column) {
        continue;
      }

      const monthAnchor = getHeatmapColumnMonthAnchor(column);
      if (!monthAnchor) {
        continue;
      }

      const monthKey = `${monthAnchor.getFullYear()}-${monthAnchor.getMonth()}`;
      if (monthKey === lastMonthKey) {
        continue;
      }

      const x = Math.min(margin.left + xScale(columnIndex), width - 28);
      if (x - (ticks.at(-1)?.x ?? -Infinity) < 28) {
        if (ticks.length !== 1) continue;
        ticks.pop();
      }

      ticks.push({
        label: monthFmt.format(monthAnchor),
        x,
        key: monthKey,
      });
      lastMonthKey = monthKey;
    }

    return ticks;
  }, [data, margin.left, width, xScale]);
  if (!container) return null;
  return createPortal(
    labels.map((tick) => (
      <div
        className="pointer-events-none absolute"
        key={tick.key}
        style={{
          top: 0,
          left: tick.x,
          width: 0,
          display: "flex",
          justifyContent: "flex-start",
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

HeatmapXAxis.displayName = "HeatmapXAxis";
