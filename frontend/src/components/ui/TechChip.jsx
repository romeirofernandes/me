import { HugeiconsIcon } from "@hugeicons/react";
import { GLOSSY } from "@/lib/surfaces";
import { TechLogo } from "@/components/ui/TechLogo";
import { cn } from "@/lib/utils";

/** A tech pill styled like the hackathon icon boxes, logo on the left. */
export function TechChip({ tech, icon, label, size = "md", className }) {
  return (
    <span
      className={cn(
        "flex items-center font-medium text-foreground",
        GLOSSY,
        size === "sm" ? "h-7 gap-1.5 rounded-md pr-2.5 pl-2 text-xs" : "h-8 gap-2 rounded-lg pr-3 pl-2.5 text-[13px]",
        className,
      )}
    >
      {tech ? (
        <TechLogo tech={tech} className={cn("drop-shadow-[0_1px_1px_rgb(0_0_0/0.12)]", size === "sm" ? "size-3.5" : "size-4")} />
      ) : (
        icon && <HugeiconsIcon icon={icon} size={size === "sm" ? 14 : 16} className="text-muted-foreground" />
      )}
      {label}
    </span>
  );
}
