import { useEffect, useState } from "react";
import { AnimatePresence, motion as Motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { profile } from "@/content/profile";
import { DottedUnderline } from "@/components/ui/DottedUnderline";
import { ThemeToggle } from "./ThemeToggle";
import { SoundToggle } from "./SoundToggle";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#experience", label: "Work" },
  { href: "#projects", label: "Projects" },
  { href: "#achievements", label: "Wins" },
  { href: "#contact", label: "Contact" },
];

function useScrolled(threshold) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > threshold());
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [threshold]);
  return scrolled;
}

function useActiveSection() {
  const [active, setActive] = useState(null);
  useEffect(() => {
    const sections = LINKS.map(({ href }) => document.querySelector(href)).filter(Boolean);
    const visible = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting);
        const first = sections.find((section) => visible.get(section.id));
        setActive(first ? `#${first.id}` : null);
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, []);
  return active;
}

const pastSky = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sky-hero")) * 0.55 || 160;
const pastName = () => (document.getElementById("hero-name")?.getBoundingClientRect().bottom ?? 0) + window.scrollY - 56;

export function Header() {
  const solid = useScrolled(pastSky);
  const showName = useScrolled(pastName);
  const active = useActiveSection();

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-[background-color] duration-300 ease-out-strong",
        solid ? "bg-background" : "bg-transparent",
      )}
    >
      <div
        className={cn(
          "mx-auto flex h-[var(--header-height)] max-w-2xl items-center justify-between gap-3 px-4 after:transition-opacity after:duration-300",
          "screen-line-bottom",
          solid ? "after:opacity-100" : "after:opacity-0",
        )}
      >
        <a href="#top" className="flex min-w-0 items-center gap-2.5" data-sound="interaction.subtle" aria-label="Back to top">
          <img
            src={profile.avatar}
            alt=""
            width={28}
            height={28}
            className="size-7 rounded-md shadow-sm ring-1 ring-black/10 dark:ring-white/15"
          />
          <AnimatePresence initial={false}>
            {showName && (
              <Motion.span
                className="truncate font-display text-[15px] font-medium tracking-tight"
                initial={{ opacity: 0, y: 6, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -4, filter: "blur(6px)" }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
              >
                {profile.name}
              </Motion.span>
            )}
          </AnimatePresence>
        </a>

        <nav
          className={cn(
            "flex items-center gap-0.5 rounded-xl py-0.5 pr-0.5 transition-[background-color,box-shadow,padding] duration-300 ease-out-strong sm:pl-4",
            solid ? "bg-transparent shadow-none" : "bg-surface pl-0.5 shadow-card",
          )}
        >
          <ul className="mr-2 hidden items-center gap-4 sm:flex">
            {LINKS.map((link) => {
              const isActive = active === link.href;
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    aria-current={isActive ? "location" : undefined}
                    data-sound="navigation.forward"
                    className={cn(
                      "group relative text-sm transition-colors duration-150",
                      isActive ? "text-primary" : "text-muted-foreground hover:text-primary",
                    )}
                  >
                    {link.label}
                    <DottedUnderline
                      className={cn(
                        "text-primary/70 transition-opacity duration-200 [mask-image:linear-gradient(to_right,transparent,#000_15%,#000_85%,transparent)]",
                        isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                      )}
                    />
                  </a>
                </li>
              );
            })}
            <li>
              <a
                href="https://blog.romeiro.dev"
                target="_blank"
                rel="noopener noreferrer"
                data-sound="navigation.forward"
                className="group inline-flex items-center gap-0.5 text-sm text-muted-foreground transition-colors duration-150 hover:text-primary"
              >
                Blog
                <HugeiconsIcon
                  icon={ArrowUpRight01Icon}
                  size={14}
                  className="transition-transform duration-200 ease-out-strong group-hover:translate-x-px group-hover:-translate-y-px"
                />
              </a>
            </li>
          </ul>
          <SoundToggle />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
