import { AnimatePresence, motion as Motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { setTheme, useTheme } from "@/lib/theme";
import { Button } from "@/components/ui/Button";
import { EASE_OUT } from "@/lib/motion";

export function ThemeToggle() {
  const theme = useTheme();
  const dark = theme === "dark";

  const onClick = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setTheme(dark ? "light" : "dark", { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={onClick}
      sound="interaction.toggle"
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="overflow-hidden"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <Motion.span
          key={theme}
          className="flex"
          initial={{ opacity: 0, scale: 0.6, rotate: -60, filter: "blur(4px)" }}
          animate={{ opacity: 1, scale: 1, rotate: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, scale: 0.6, rotate: 60, filter: "blur(4px)" }}
          transition={{ duration: 0.3, ease: EASE_OUT }}
        >
          <HugeiconsIcon icon={dark ? Moon02Icon : Sun03Icon} size={18} />
        </Motion.span>
      </AnimatePresence>
    </Button>
  );
}
