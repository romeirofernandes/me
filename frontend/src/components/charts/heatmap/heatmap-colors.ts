import { CHART_SCALE_VARS } from "../chart-scale";

export const HEATMAP_DEFAULT_LEVEL_STYLES = CHART_SCALE_VARS.map((color) => ({
  color,
}));
export type HeatmapLevelStyles = typeof HEATMAP_DEFAULT_LEVEL_STYLES;
