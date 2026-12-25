import { useId } from "react";
import { cn } from "@/lib/utils";

export function DottedUnderline({ className }) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      preserveAspectRatio="none"
      className={cn("pointer-events-none absolute -bottom-1 left-0 w-full", className)}
      height="4"
    >
      <defs>
        <pattern id={id} width="6" height="4" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="2" r="1" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
