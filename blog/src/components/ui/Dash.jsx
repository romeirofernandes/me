import { STITCH } from "./stitch";
import { usePondActive } from "@/components/pond/active";
import { cn } from "@/lib/utils";

/** A dashed rule in the page's stitch, or a plain hairline over the pond. Position it with className. */
export function Dash({ vertical = false, className }) {
  const pond = usePondActive();
  if (pond) {
    // fades out at both ends, so it never runs into the stones; the tall
    // column rule fades over a quarter of its length, so it melts into the paper
    const edge = vertical ? "25%" : "40px";
    const fade = `linear-gradient(${vertical ? "to bottom" : "to right"}, transparent, #000 ${edge}, #000 calc(100% - ${edge}), transparent)`;
    return <div aria-hidden="true" className={cn("pointer-events-none bg-line", vertical ? "h-full w-px" : "h-px w-full", className)} style={{ maskImage: fade }} />;
  }
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none overflow-visible text-stitch", vertical ? "h-full w-px" : "h-px w-full", className)}
    >
      {vertical ? <line x1="0.5" y1="0" x2="0.5" y2="100%" {...STITCH} /> : <line x1="0" y1="0.5" x2="100%" y2="0.5" {...STITCH} />}
    </svg>
  );
}
