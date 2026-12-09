import { AnimatePresence, m } from "motion/react";
import { useTheme } from "@/lib/theme";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }) {
  const [theme, toggle] = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "switch to light mode" : "switch to dark mode"}
      className={cn(
        "relative grid size-8 place-items-center overflow-hidden rounded-full text-muted transition-colors duration-200 hover:bg-accent-wash hover:text-accent active:scale-[0.94] [transition:transform_.15s_var(--ease-out),background-color_.2s,color_.2s]",
        className,
      )}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <m.svg
          key={theme}
          viewBox="0 0 16 16"
          className="size-4"
          initial={{ opacity: 0, rotate: -90, scale: 0.6, filter: "blur(2px)" }}
          animate={{ opacity: 1, rotate: 0, scale: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, rotate: 90, scale: 0.6, filter: "blur(2px)" }}
          transition={SPRING}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          aria-hidden="true"
        >
          {dark ? (
            <path d="M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1Z" strokeLinejoin="round" />
          ) : (
            <>
              <circle cx="8" cy="8" r="2.75" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <line key={deg} x1="8" y1="1.6" x2="8" y2="3" transform={`rotate(${deg} 8 8)`} strokeLinecap="round" />
              ))}
            </>
          )}
        </m.svg>
      </AnimatePresence>
    </button>
  );
}
