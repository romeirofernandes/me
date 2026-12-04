// Shared chart shapes. The modules that produced these were unused at runtime,
// so only their types are kept.

export type YDomain = [number, number];

export interface ReferenceAreaConfig {
  yAxisId: string;
  y1?: number;
  y2?: number;
  axisLabelColor?: string;
}

export interface ChartSelection {
  startX: number;
  endX: number;
  startIndex: number;
  endIndex: number;
  active: boolean;
}
