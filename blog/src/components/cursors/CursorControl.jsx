import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { setCursorName, setCursorsEnabled, useCursorPrefs } from "@/lib/cursors";
import { SPRING } from "@/lib/motion";
import { Tooltip, Kbd } from "@/components/ui/Tooltip";
import { useHotkey } from "@/lib/useHotkey";
import { CursorTag } from "./CursorTag";
import { cn } from "@/lib/utils";

/** Header button: turn other readers' cursors on or off, and name your own. */
export function CursorControl({ align = "right" }) {
  const { enabled, name } = useCursorPrefs();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  useHotkey("c", () => root.current?.getClientRects().length && setCursorsEnabled(!enabled));

  useEffect(() => {
    if (!open) return;
    const onDown = (event) => root.current?.contains(event.target) || setOpen(false);
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative hidden [@media(pointer:fine)]:block">
      <Tooltip label={<>{enabled ? "hide cursors" : "show cursors"} <Kbd>c</Kbd></>} open={!open}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="live cursors"
          aria-keyshortcuts="c"
          data-icon-button
          className={cn(
            "grid size-8 place-items-center rounded-full transition-[background-color,color,scale] duration-200 ease-(--ease-out) hover:bg-accent-wash hover:text-accent focus-visible:bg-accent-wash focus-visible:text-accent active:scale-[0.92]",
            open ? "bg-accent-wash text-accent" : "text-muted",
          )}
        >
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
            {/* nudged so the arrow's weight, not its box, sits in the middle, level with the theme icon */}
            <path d="M3 2.5 12.5 6l-4 1.6L7 12 3 2.5Z" strokeLinejoin="round" strokeWidth="1.14" transform="translate(8 8.1) scale(1.1) translate(-7.5 -6.85)" />
            {!enabled && <path d="m2 14 12-12" strokeLinecap="round" />}
          </svg>
        </button>
      </Tooltip>
      <AnimatePresence>
        {open && (
          <m.div
            initial={{ opacity: 0, y: -4, scale: 0.97, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -2, scale: 0.98, transition: { duration: 0.12 } }}
            transition={SPRING}
            className={cn("absolute top-full z-50 mt-2 w-64 rounded-lg border border-line bg-surface p-3 text-left shadow-card", align === "left" ? "left-0 origin-top-left" : "right-0 origin-top-right")}
          >
            <div className="flex items-center justify-between">
              <p className="label text-ink">
                live cursors <Kbd>c</Kbd>
              </p>
              <Switch checked={enabled} onChange={setCursorsEnabled} label="show live cursors" />
            </div>
            <p className="mt-2 text-[0.85rem] leading-snug text-muted">
              see everyone else reading right now, and let them see you.
            </p>
            <label className="label mt-3 block text-faint" htmlFor="cursor-name">
              your name tag
            </label>
            <input
              id="cursor-name"
              value={name}
              onChange={(event) => setCursorName(event.target.value)}
              placeholder="your city, by default"
              maxLength={20}
              disabled={!enabled}
              className="mt-1.5 h-8 w-full rounded-[4px] border border-line bg-paper px-2.5 text-[0.9rem] outline-none transition-colors placeholder:text-faint focus:border-accent disabled:opacity-50"
            />
            <div className="mt-3 flex h-9 items-start pl-1">
              <CursorTag color="#3D63FF" label={name.trim() || "mumbai, india"} />
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-5 w-9 rounded-full transition-colors duration-200", checked ? "bg-accent" : "bg-line-strong")}
    >
      <m.span
        initial={false}
        animate={{ x: checked ? 16 : 0 }}
        transition={SPRING}
        className="absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm"
      />
    </button>
  );
}
