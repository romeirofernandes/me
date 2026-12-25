import { memo, useLayoutEffect, useRef } from "react";
import { CELL_FADE_MS, HOVER_TRANSITION, waveDelay } from "./heatmap-animation";
import { useHeatmap, useHeatmapInteraction } from "./heatmap-context";
import { getHeatmapContributionLevel } from "./heatmap-utils";

const hoverTransition = `opacity ${HOVER_TRANSITION.duration}s cubic-bezier(${HOVER_TRANSITION.ease.join(",")})`;

export const HeatmapCells = memo(function HeatmapCells({
  inactiveOpacity,
}: {
  inactiveOpacity: number;
}) {
  const {
    data,
    binWidth,
    binHeight,
    gap,
    margin,
    xScale,
    yScale,
    levelStyles,
    revealing,
    animationDuration,
    reducedMotion,
  } = useHeatmap();
  const {
    hoveredCell,
    hoveredLegendLevel,
    setHoveredCell,
    setHoveredLegendLevel,
    setTooltipData,
  } = useHeatmapInteraction();
  const group = useRef<SVGGElement>(null);
  const width = binWidth - gap;
  const height = binHeight - gap;

  useLayoutEffect(() => {
    if (!revealing || !group.current || !group.current.animate) return;
    const animations = Array.from(
      group.current.querySelectorAll("rect"),
      (rect) => {
        // Leave the end keyframe implicit so hover changes during the wave still apply.
        const animation = rect.animate(
          [{ offset: 0, opacity: 0, transform: "translateY(3px) scale(0.86)" }],
          {
            delay: waveDelay(
              Number(rect.dataset.column),
              Number(rect.dataset.row),
              data.length,
              animationDuration,
            ),
            duration: CELL_FADE_MS,
            easing: "cubic-bezier(0.22,1,0.36,1)",
            fill: "backwards",
          },
        );
        animation.onfinish = () => animation.cancel();
        return animation;
      },
    );
    return () => animations.forEach((animation) => animation.cancel());
  }, [revealing, data, animationDuration]);

  return (
    <g ref={group}>
      {data.map((week, column) =>
        week.bins.map((bin, row) => {
          if (bin.hidden) return null;
          const x = xScale(column);
          const y = yScale(row) + gap;
          const level = getHeatmapContributionLevel(bin.count);
          const dimmed = hoveredCell
            ? hoveredCell.column !== column || hoveredCell.row !== row
            : hoveredLegendLevel !== null && hoveredLegendLevel !== level;
          const show = () => {
            setHoveredLegendLevel(null);
            setHoveredCell({ column, row });
            setTooltipData({
              column,
              row,
              count: bin.count,
              date: bin.date,
              x: margin.left + x + binWidth / 2,
              y: margin.top + y + binHeight / 2,
            });
          };
          return (
            <rect
              key={`${column}-${row}`}
              data-column={column}
              data-row={row}
              x={x}
              y={y}
              width={width}
              height={height}
              rx={2}
              ry={2}
              fill={levelStyles[level].color}
              style={{
                cursor: "pointer",
                opacity: dimmed ? inactiveOpacity : 1,
                transition:
                  revealing || reducedMotion ? undefined : hoverTransition,
                // Use user-space coordinates to avoid a bounding box read per animation frame.
                transformOrigin: `${x + width / 2}px ${y + height / 2}px`,
              }}
              onPointerEnter={(event) => {
                if (event.pointerType !== "touch") show();
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== "touch") {
                  setHoveredCell(null);
                  setTooltipData(null);
                }
              }}
              onPointerUp={(event) => {
                if (event.pointerType === "touch") show();
              }}
            />
          );
        }),
      )}
    </g>
  );
});
