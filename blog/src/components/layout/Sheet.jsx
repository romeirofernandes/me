import { STITCH } from "@/components/ui/stitch";
import { cn } from "@/lib/utils";

/**
 * The page: one rounded sheet with a stitched outline. On laptops it floats
 * on the koi pond (see Pond). With `fit`, laptops
 * get a sheet of a fixed size, centred, so swapping what's inside never
 * resizes it; its panels scroll instead.
 */
export function Sheet({ fit = false, className, children }) {
  return (
    <div className={cn("flex min-h-dvh justify-center p-2 sm:p-4 lg:p-12", fit && "lg:h-dvh lg:items-center")}>
      <div
        data-sheet
        className={cn(
          "relative flex min-h-[calc(100dvh-1rem)] w-full max-w-[76rem] flex-col rounded-[18px] bg-paper sm:min-h-[calc(100dvh-2rem)] lg:min-h-[calc(100dvh-6rem)]",
          "[[data-pond]_&]:shadow-[0_0_0_6px_color-mix(in_oklch,var(--paper)_35%,transparent),0_24px_60px_-20px_rgb(0_20_25/0.55)]",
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
