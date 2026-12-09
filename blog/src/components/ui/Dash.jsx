import { STITCH } from "./stitch";
import { PebbleLine } from "@/components/pond/PebbleRim";
import { usePondActive } from "@/components/pond/active";
import { cn } from "@/lib/utils";

/** A dashed rule in the page's stitch, or a row of pebbles over the pond. Position it with className. */
export function Dash({ vertical = false, className }) {
  const pond = usePondActive();
  if (pond) return <PebbleLine vertical={vertical} className={className} />;
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none overflow-visible text-stitch", vertical ? "h-full w-px" : "h-px w-full", className)}
    >
      {vertical ? <line x1="0.5" y1="0" x2="0.5" y2="100%" {...STITCH} /> : <line x1="0" y1="0.5" x2="100%" y2="0.5" {...STITCH} />}
    </svg>
  );
}
