import { useRef } from "react";
import { m } from "motion/react";
import { useTheme } from "@/lib/theme";
import { SPRING_SOFT } from "@/lib/motion";
import { Tooltip, Kbd } from "@/components/ui/Tooltip";
import { useHotkey } from "@/lib/useHotkey";

/** A half-lit disc that turns over between light and dark. */
export function ThemeToggle({ className }) {
  const [theme, toggle] = useTheme();
  const dark = theme === "dark";
  const label = dark ? "light mode" : "dark mode";
  const button = useRef(null);
  // the new theme grows out of the button, whether it was clicked or "d" was pressed
  const flip = () => {
    const box = button.current.getBoundingClientRect();
    toggle({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };
  // a page can hold two of these (the post page's header one is hidden on big
  // screens); only the one you can see answers the key, or the circle would
  // grow from the hidden one's corner
  useHotkey("d", () => button.current?.getClientRects().length && flip());
  return (
    <Tooltip label={<>{label} <Kbd>d</Kbd></>} className={className}>
      <button
        ref={button}
        type="button"
        onClick={flip}
        aria-keyshortcuts="d"
        data-icon-button
        aria-label={`switch to ${label}`}
        className="grid size-8 place-items-center rounded-full text-muted transition-[background-color,color,scale] duration-200 ease-(--ease-out) hover:bg-accent-wash hover:text-accent focus-visible:bg-accent-wash focus-visible:text-accent active:scale-[0.92]"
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
