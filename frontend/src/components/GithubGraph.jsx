import { useMemo } from "react";
import {
  HEATMAP_DEFAULT_LEVEL_STYLES,
  HeatmapCells,
  HeatmapChart,
  HeatmapInteractionBoundary,
  HeatmapInteractionProvider,
  HeatmapLegend,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis,
} from "@/components/charts/heatmap";
import { getContributionWeeks } from "@/lib/github";
import { NARROW_SCREEN, useMediaQuery } from "@/lib/useMediaQuery";

const MARGIN = { top: 24, right: 0, bottom: 0, left: 30 };
const NARROW_MARGIN = { ...MARGIN, left: 16 };
const TOTAL_FORMAT = new Intl.NumberFormat("en-US");
const TOOLTIP_STYLE = {
  minWidth: 0,
  borderColor: "var(--chart-tooltip-border)",
  boxShadow: "0 8px 24px rgb(0 0 0 / 28%)",
};

export default function GithubGraph({ data }) {
  const narrow = useMediaQuery(NARROW_SCREEN);
  const weekCount = narrow ? 26 : 39;
  const { weeks, formatLabel } = useMemo(
    () => getContributionWeeks(data.contributions, weekCount),
    [data.contributions, weekCount],
  );

  return (
    <div className="github-heatmap rounded-xl border border-white/10 p-3 shadow-xl sm:p-4">
      <HeatmapInteractionProvider>
        <HeatmapInteractionBoundary>
          <HeatmapChart
            data={weeks}
            layout="fluid"
            margin={narrow ? NARROW_MARGIN : MARGIN}
            gap={narrow ? 2 : 3}
            levelStyles={HEATMAP_DEFAULT_LEVEL_STYLES}
            animationDuration={450}
          >
            <HeatmapCells inactiveOpacity={0.72} />
            <HeatmapXAxis />
            <HeatmapYAxis labelFormat={narrow ? "initial" : "full"} />
            <HeatmapTooltip
              className="w-max"
              damping={narrow ? 0 : undefined}
              formatLabel={formatLabel}
              panelStyle={TOOLTIP_STYLE}
            />
          </HeatmapChart>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
            <p className="tabular-nums">{TOTAL_FORMAT.format(data.total)} contributions in {data.year}</p>
            <HeatmapLegend className="ml-auto w-auto" levelStyles={HEATMAP_DEFAULT_LEVEL_STYLES} inactiveOpacity={0.6} />
          </div>
        </HeatmapInteractionBoundary>
      </HeatmapInteractionProvider>
    </div>
  );
}
