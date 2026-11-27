import { memo } from "react";
import { cn } from "@/lib/utils";
import { play } from "@/lib/cuelume";
import GlideSelect from "./ui/glide-select/GlideSelect";

const PERIODS = [
  { value: "morning", name: "Morning" },
  { value: "afternoon", name: "Afternoon" },
  { value: "evening", name: "Evening" },
  { value: "night", name: "Night" },
].map(({ value, name }) => ({
  value,
  label: (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <img src={`/${value}-thumb.webp`} alt="" width={22} height={22} className="size-[22px] shrink-0 rounded-full object-cover ring-1 ring-white/20" />
      {name}
    </span>
  ),
}));

export default memo(function ThemeToggle({ period, onPeriodChange, className = "" }) {
  return (
    <GlideSelect
      options={PERIODS}
      value={period}
      onSelect={(next) => {
        play("release");
        onPeriodChange(next);
      }}
      ariaLabel="Time of day"
      align="right"
      size="lg"
      radius={14}
      menuWidth={184}
      surfaceColor="var(--glass-bg-30)"
      highlightColor="rgb(255 255 255 / 17%)"
      className={cn("portfolio-theme-select", className)}
    />
  );
});
