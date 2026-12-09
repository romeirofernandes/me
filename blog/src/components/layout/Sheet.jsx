import { STITCH } from "@/components/ui/stitch";
import { cn } from "@/lib/utils";

/**
 * The page: one rounded sheet with a stitched outline. With `fit`, laptops
 * get a sheet of a fixed size, centred, so swapping what's inside never
 * resizes it; its panels scroll instead.
 */
export function Sheet({ fit = false, className, children }) {
  return (
    <div className={cn("flex min-h-dvh justify-center p-2 sm:p-4", fit && "lg:h-dvh lg:items-center")}>
      <div
        className={cn(
          "relative flex min-h-[calc(100dvh-1rem)] w-full max-w-[76rem] flex-col sm:min-h-[calc(100dvh-2rem)]",
          fit && "lg:h-[min(100%,52rem)] lg:min-h-0",
          className,
        )}
      >
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible text-stitch">
          <rect width="100%" height="100%" rx="18" fill="none" {...STITCH} />
        </svg>
        {children}
      </div>
    </div>
  );
}
