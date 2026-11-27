import { useId } from "react";
import { cn } from "@/lib/utils";

export function DottedUnderline({ className, dotRadius = 1, patternWidth = 6, patternHeight = 4, height = 4 }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      aria-hidden="true"
      preserveAspectRatio="none"
      className={cn("pointer-events-none absolute -bottom-1 left-0 w-full", className)}
      style={{ height }}
    >
      <defs>
        <pattern id={id} width={patternWidth} height={patternHeight} patternUnits="userSpaceOnUse">
          <circle cx={patternWidth / 2} cy={patternHeight / 2} r={dotRadius} fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
