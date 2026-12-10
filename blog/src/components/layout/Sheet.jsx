import { STITCH } from "@/components/ui/stitch";
import { PebbleRim } from "@/components/pond/PebbleRim";
import { usePondActive } from "@/components/pond/active";
import { cn } from "@/lib/utils";

/**
 * The page: one rounded sheet with a stitched outline, or floating on the koi
 * pond in a ring of stones when the pond runs (see Pond). With `fit`, laptops
 * get a sheet of a fixed size, centred, so swapping what's inside never
 * resizes it; its panels scroll instead.
 */
export function Sheet({ fit = false, className, children }) {
  const pond = usePondActive();
  return (
    <div className={cn("flex min-h-dvh justify-center p-4 sm:p-6 md:p-9 lg:p-12", fit && "lg:h-dvh lg:items-center")}>
      <div
        data-sheet
        className={cn(
          "relative flex min-h-[calc(100dvh-2rem)] w-full max-w-[76rem] flex-col rounded-[18px] bg-paper sm:min-h-[calc(100dvh-3rem)] md:min-h-[calc(100dvh-4.5rem)] lg:min-h-[calc(100dvh-6rem)]",
          pond && "shadow-[0_24px_60px_-20px_rgb(0_20_25/0.55)]",
          fit && "lg:h-[min(100%,52rem)] lg:min-h-0",
          className,
        )}
      >
        {pond ? (
          <PebbleRim responsive />
        ) : (
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible text-stitch">
            <rect width="100%" height="100%" rx="18" fill="none" {...STITCH} />
          </svg>
        )}
        {children}
      </div>
    </div>
  );
}
