import { cn } from "@/lib/utils";

/** An SVGL logo that swaps to its dark-surface variant in dark mode. */
export function TechLogo({ tech, className }) {
  if (!tech.dark) {
    return <img src={tech.light} alt="" className={cn("object-contain", className)} loading="lazy" decoding="async" />;
  }
  return (
    <>
      <img src={tech.light} alt="" className={cn("object-contain dark:hidden", className)} loading="lazy" decoding="async" />
      <img src={tech.dark} alt="" className={cn("hidden object-contain dark:block", className)} loading="lazy" decoding="async" />
    </>
  );
}
