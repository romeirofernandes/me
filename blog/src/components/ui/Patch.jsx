import { cn } from "@/lib/utils";

/**
 * A piece of cloth sewn onto the page: solid surface, soft shadow and a
 * running stitch a few px in from the edge. `as` picks the element.
 */
export function Patch({ as = "div", className, stitchClassName, children, ...props }) {
  const Tag = as;
  return (
    <Tag className={cn("relative rounded-xl bg-surface shadow-card", className)} {...props}>
      <Stitch className={stitchClassName} />
      {children}
    </Tag>
  );
}

export function Stitch({ className, inset = 6 }) {
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none absolute overflow-visible text-stitch", className)}
      style={{ inset, width: `calc(100% - ${inset * 2}px)`, height: `calc(100% - ${inset * 2}px)` }}
    >
      <rect
        width="100%"
        height="100%"
        rx="7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeDasharray="5 4"
        strokeLinecap="round"
      />
    </svg>
  );
}
