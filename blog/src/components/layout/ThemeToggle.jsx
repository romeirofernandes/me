import { m } from "motion/react";
import { useTheme } from "@/lib/theme";
import { SPRING_SOFT } from "@/lib/motion";
import { Tooltip } from "@/components/ui/Tooltip";

/** A half-lit disc that turns over between light and dark. */
export function ThemeToggle({ className }) {
  const [theme, toggle] = useTheme();
  const dark = theme === "dark";
  const label = dark ? "light mode" : "dark mode";
  return (
    <Tooltip label={label} className={className}>
      <button
        type="button"
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          toggle({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
        }}
        aria-label={`switch to ${label}`}
        className="grid size-8 place-items-center rounded-full text-muted transition-[background-color,color,scale] duration-200 ease-(--ease-out) hover:bg-accent-wash hover:text-accent active:scale-[0.92]"
      >
        <m.svg
          viewBox="0 0 16 16"
          className="size-4"
          initial={false}
          animate={{ rotate: dark ? 180 : 0 }}
          transition={SPRING_SOFT}
          aria-hidden="true"
        >
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.25" />
          <path d="M8 2a6 6 0 0 1 0 12Z" fill="currentColor" />
        </m.svg>
      </button>
    </Tooltip>
  );
}
