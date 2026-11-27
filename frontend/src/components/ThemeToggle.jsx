import { memo, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { play } from "@/lib/cuelume";

const PERIODS = [
  { value: "morning", label: "Morning", img: "/morning-thumb.webp" },
  { value: "afternoon", label: "Afternoon", img: "/afternoon-thumb.webp" },
  { value: "evening", label: "Evening", img: "/evening-thumb.webp" },
  { value: "night", label: "Night", img: "/night-thumb.webp" },
];

export default memo(function ThemeToggle({ period, onPeriodChange, className = "" }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      if (rootRef.current?.contains(document.activeElement)) {
        event.preventDefault();
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative size-8 md:size-9", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Toggle theme"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((previous) => !previous)}
        className="theme-picker-trigger flex size-full items-center justify-center rounded-full text-white focus-visible:outline-2 focus-visible:outline-white/70"
        data-cuelume-press
        data-cuelume-release
      >
        <svg aria-hidden="true" viewBox="0 0 240 240" fill="none" className="theme-picker-icon size-full">
          <g className="theme-picker-disc">
            <path d="M120 67.5C149.25 67.5 172.5 90.75 172.5 120C172.5 149.25 149.25 172.5 120 172.5" fill="white" />
            <path d="M120 67.5C90.75 67.5 67.5 90.75 67.5 120C67.5 149.25 90.75 172.5 120 172.5" fill="black" />
          </g>
          <path
            className="theme-picker-ring"
            d="M120 3.75C55.5 3.75 3.75 55.5 3.75 120C3.75 184.5 55.5 236.25 120 236.25C184.5 236.25 236.25 184.5 236.25 120C236.25 55.5 184.5 3.75 120 3.75ZM120 214.5V172.5C90.75 172.5 67.5 149.25 67.5 120C67.5 90.75 90.75 67.5 120 67.5V25.5C172.5 25.5 214.5 67.5 214.5 120C214.5 172.5 172.5 214.5 120 214.5Z"
            fill="white"
          />
        </svg>
      </button>

      <div
        id={panelId}
        role="group"
        aria-label="Time of day"
        inert={!open}
        data-open={open || undefined}
        className="theme-picker-panel absolute right-0 top-full z-30 mt-2 w-48 rounded-xl border border-white/10 bg-[var(--glass-bg-30)] p-1.5 shadow-xl backdrop-blur-xl"
      >
        {PERIODS.map(({ value, label, img }) => (
          <button
            key={value}
            type="button"
            aria-pressed={period === value}
            onClick={() => {
              play("release");
              onPeriodChange(value);
              setOpen(false);
              triggerRef.current?.focus();
            }}
            className="theme-picker-option flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-white/75 transition-colors aria-pressed:bg-white/10 aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-white/70"
          >
            <img src={img} alt="" loading="lazy" decoding="async" width={28} height={28} className="size-7 shrink-0 rounded-full object-cover ring-1 ring-white/20" />
            <span className="flex-1">{label}</span>
            {period === value && (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="size-3.5 shrink-0 text-white/60">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            )}
          </button>
        ))}
      </div>
    </div>
  );
});
