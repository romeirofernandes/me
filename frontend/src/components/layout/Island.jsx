import { useCallback, useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon";
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon";
import SunsetIcon from "@hugeicons/core-free-icons/SunsetIcon";
import VolumeHighIcon from "@hugeicons/core-free-icons/VolumeHighIcon";
import VolumeOffIcon from "@hugeicons/core-free-icons/VolumeOffIcon";
import { TextMorph } from "torph/react";
import { AnimatePresence, m as Motion } from "motion/react";
import { DynamicIsland, DynamicIslandView } from "@/vendor/beui/dynamic-island";
import { SharedLayoutBg } from "@/vendor/beui/shared-layout-bg";
import { profile } from "@/content/profile";
import { useNotice } from "@/lib/island";
import { THEME_LABELS, nextTheme, setTheme, useTheme } from "@/lib/theme";
import { useSound, useSoundToggle } from "@/components/sound/SoundProvider";
import { cn } from "@/lib/utils";

const MORPH = { duration: 420, ease: "cubic-bezier(0.19, 1, 0.22, 1)" };

/**
 * torph positions its letters absolutely and doesn't report the new width,
 * so an invisible copy of the text holds the real size for the island to
 * measure and spring to.
 */
function Morph({ children, className }) {
  return (
    <span className={cn("inline-grid whitespace-nowrap", className)}>
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">{children}</span>
      <TextMorph as="span" {...MORPH} className="col-start-1 row-start-1">{children}</TextMorph>
    </span>
  );
}

const SECTIONS = [
  { id: "about", label: "Home" },
  { id: "github", label: "Activity" },
  { id: "stack", label: "Stack" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "achievements", label: "Hackathons" },
  { id: "contact", label: "Contact" },
];

const LINKS = [
  { href: "#top", section: "about", label: "Home" },
  { href: "#experience", label: "Work" },
  { href: "#projects", label: "Projects" },
  { href: "#achievements", label: "Wins" },
  { href: "#contact", label: "Contact" },
];

const THEME_ICONS = { day: Sun03Icon, sunset: SunsetIcon, night: Moon02Icon };

function useCurrentSection() {
  const [current, setCurrent] = useState(SECTIONS[0]);
  useEffect(() => {
    const elements = SECTIONS.map(({ id }) => document.getElementById(id)).filter(Boolean);
    const visible = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const first = SECTIONS.find(({ id }) => visible.has(id));
        if (first) setCurrent(first);
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return current;
}

const isEditable = (target) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** The site navigation, as a dynamic island pinned to the top of the page. */
export function Island() {
  const [open, setOpen] = useState(false);
  const notice = useNotice();
  const section = useCurrentSection();
  const theme = useTheme();
  const { enabled: soundOn, toggle: toggleSound } = useSoundToggle();
  const play = useSound();
  const rootRef = useRef(null);
  const closeTimer = useRef(0);

  const view = notice ? "notice" : open ? "menu" : null;
  const atHome = section.id === "about";

  // Confirm with a click once sound comes back on.
  const soundWasOn = useRef(soundOn);
  useEffect(() => {
    if (soundOn && !soundWasOn.current) play("interaction.toggle");
    soundWasOn.current = soundOn;
  }, [soundOn, play]);

  const cycleTheme = useCallback((origin) => {
    setTheme(nextTheme(), origin);
  }, []);

  // D flips through day, sunset and night.
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
      if (event.key.toLowerCase() !== "d" || event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey || isEditable(event.target)) return;
      const rect = rootRef.current?.getBoundingClientRect();
      cycleTheme(rect && { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
      play("interaction.toggle");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cycleTheme, play]);

  // Close when tapping anywhere else.
  useEffect(() => {
    if (!open) return;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  const hoverable = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const onEnter = () => {
    clearTimeout(closeTimer.current);
    if (hoverable()) setOpen(true);
  };
  const onLeave = () => {
    if (!hoverable()) return;
    closeTimer.current = setTimeout(() => setOpen(false), 180);
  };

  const onThemeClick = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    cycleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-3">
      <div ref={rootRef} className="pointer-events-auto" onMouseEnter={onEnter} onMouseLeave={onLeave}>
        {/* 20px radius = 12px inner buttons + 8px padding when open; the compact
            pill clamps it to a full pill on its own. */}
        <DynamicIsland
          view={view}
          radius={20}
          compactClassName="min-h-[38px] gap-2 py-[7px] pr-3.5 pl-[7px]"
          className="bg-(--island-bg) text-(--island-fg) shadow-(--island-shadow) ring-1 ring-(--island-ring)"
          compact={
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-label="Open navigation"
              data-sound={open ? "overlay.close" : "overlay.open"}
              className="flex cursor-pointer items-center gap-2"
            >
              {/* No avatar on Home; it slides in once you scroll into a section. */}
              <AnimatePresence initial={false}>
                {!atHome && (
                  <Motion.img
                    key="avatar"
                    src={profile.avatar}
                    alt=""
                    width={24}
                    height={24}
                    className="size-6 shrink-0 rounded-full ring-1 ring-(--island-ring)"
                    initial={{ width: 0, marginRight: -8, opacity: 0, scale: 0.6, filter: "blur(4px)" }}
                    animate={{ width: 24, marginRight: 0, opacity: 1, scale: 1, filter: "blur(0px)" }}
                    exit={{ width: 0, marginRight: -8, opacity: 0, scale: 0.6, filter: "blur(4px)" }}
                    transition={{ type: "spring", duration: 0.5, bounce: 0.15 }}
                  />
                )}
              </AnimatePresence>
              <Motion.span
                className="flex"
                initial={false}
                animate={{ marginLeft: atHome ? 7 : 0 }}
                transition={{ type: "spring", duration: 0.5, bounce: 0.15 }}
              >
                <Morph className="text-[13px] font-medium text-(--island-fg)">{section.label}</Morph>
              </Motion.span>
              <span aria-hidden="true" className="ml-1 flex gap-0.5">
                <span className="size-1 rounded-full bg-(--island-dots)" />
                <span className="size-1 rounded-full bg-(--island-dots)" />
              </span>
            </button>
          }
        >
          <DynamicIslandView id="menu" className="flex w-[19rem] flex-col items-stretch gap-1 p-2">
            <nav aria-label="Sections">
              <SharedLayoutBg inset={0} className="grid grid-cols-3 gap-0.5" pillClassName="rounded-xl bg-(--island-hover)">
                {LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={() => setOpen(false)}
                      data-sound="navigation.forward"
                      className={cn(
                        "flex h-9 items-center justify-center rounded-xl text-[13px] transition-colors",
                        section.id === (link.section ?? link.href.slice(1)) ? "text-(--island-fg)" : "text-(--island-muted) hover:text-(--island-fg)",
                      )}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href="https://blog.romeiro.dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-sound="navigation.forward"
                    className="flex h-9 items-center justify-center gap-0.5 rounded-xl text-[13px] text-(--island-muted) transition-colors hover:text-(--island-fg)"
                  >
                    Blog
                    <HugeiconsIcon icon={ArrowUpRight01Icon} size={13} />
                  </a>
                </li>
              </SharedLayoutBg>
            </nav>
            <div aria-hidden="true" className="mx-1 my-1 h-px bg-(--island-hover)" />
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={onThemeClick}
                data-sound="interaction.toggle"
                className="flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-(--island-soft) px-3 text-[13px] text-(--island-soft-fg) transition-[background-color,scale] duration-150 hover:bg-(--island-hover) active:scale-[0.97]"
              >
                <HugeiconsIcon icon={THEME_ICONS[theme]} size={16} />
                <Morph>{THEME_LABELS[theme]}</Morph>
                <kbd className="ml-auto rounded-md bg-(--island-hover) px-1.5 font-mono text-[10px] text-(--island-muted)">D</kbd>
              </button>
              <button
                type="button"
                onClick={toggleSound}
                aria-pressed={!soundOn}
                data-sound={soundOn ? "interaction.toggle" : undefined}
                className="flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-(--island-soft) px-3 text-[13px] text-(--island-soft-fg) transition-[background-color,scale] duration-150 hover:bg-(--island-hover) active:scale-[0.97]"
              >
                <HugeiconsIcon icon={soundOn ? VolumeHighIcon : VolumeOffIcon} size={16} />
                <Morph>{soundOn ? "Sound on" : "Sound off"}</Morph>
              </button>
            </div>
          </DynamicIslandView>

          <DynamicIslandView id="notice" className="flex items-center gap-2.5 px-4 py-2.5">
            {notice && (
              <>
                {notice.icon && <HugeiconsIcon icon={notice.icon} size={16} className="text-primary" />}
                <span className="text-[13px] font-medium whitespace-nowrap">{notice.text}</span>
              </>
            )}
          </DynamicIslandView>
        </DynamicIsland>
      </div>
    </div>
  );
}
