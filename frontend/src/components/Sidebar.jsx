import { useState, useEffect, useRef } from "react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "@/lib/utils";
import {
  Home01Icon,
  BriefcaseIcon,
  Folder01Icon,
  Award01Icon,
  Mail01Icon,
} from "@hugeicons/core-free-icons";

const navLinks = [
  { href: "#home", label: "Home", icon: Home01Icon },
  { href: "#experience", label: "Experience", icon: BriefcaseIcon },
  { href: "#projects", label: "Projects", icon: Folder01Icon },
  { href: "#achievements", label: "Achievements", icon: Award01Icon },
  { href: "#contact", label: "Contact", icon: Mail01Icon }, 
];

function getActiveSection(scroller, sections) {
  if (scroller.scrollTop < 2) return "#home";
  if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 2) {
    return navLinks.at(-1).href;
  }
  const center = scroller.getBoundingClientRect().top + scroller.clientHeight / 2;
  let closest = "#home";
  let distance = Infinity;
  for (const section of sections) {
    const offset = Math.abs(section.getBoundingClientRect().top - center);
    if (offset < distance) {
      closest = `#${section.id}`;
      distance = offset;
    }
  }
  return closest;
}

export default function Sidebar({ scrollRef, className = "" }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [active, setActive] = useState("#home");
  const scrollTimeoutRef = useRef(null);

  useEffect(() => {
    const scroller = scrollRef.current;
    const sections = navLinks.map(({ href }) => document.getElementById(href.slice(1))).filter(Boolean);
    let frame;
    const onScroll = () => {
      if (frame || scrollTimeoutRef.current) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        setActive(getActiveSection(scroller, sections));
      });
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(scrollTimeoutRef.current);
    };
  }, [scrollRef]);

  const handleNavClick = (event, href) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const section = document.getElementById(href.slice(1));
    if (!section) return;

    event.preventDefault();
    clearTimeout(scrollTimeoutRef.current);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    setActive(href);
    scrollTimeoutRef.current = setTimeout(() => {
      scrollTimeoutRef.current = null;
    }, 800);

    if (href === "#home") scrollRef.current.scrollTo({ top: 0, behavior });
    else section.scrollIntoView({ behavior, block: "start" });
  };

  return (
    <>
      {/* Desktop sidebar */}
      <div className={cn("portfolio-sidebar hidden md:flex z-40 items-center justify-center", className)}>
        <Motion.aside
          className="flex flex-col items-center bg-[var(--glass-bg)] rounded-2xl py-4 px-2 shadow-xl border border-white/10 backdrop-blur-xl"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Motion.div layoutRoot className="flex flex-col items-center">
            {navLinks.map((link, idx) => {
              const isActive = active === link.href;
              return (
                <div key={link.href} className="relative my-2 flex items-center">
                  <Motion.a
                    href={link.href}
                    className="flex items-center justify-center w-10 h-10 rounded-lg relative"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={(e) => handleNavClick(e, link.href)}
                    aria-label={link.label}
                    aria-current={isActive ? "location" : undefined}
                    data-cuelume-press
                    data-cuelume-release
                  >
                    {isActive && (
                      <Motion.div
                        layoutId="sidebar-pill"
                        className="absolute inset-0 rounded-lg bg-white/15"
                        transition={{ type: "spring", stiffness: 350, damping: 30 }}
                      />
                    )}
                    <HugeiconsIcon
                      icon={link.icon}
                      size={20}
                      className="relative z-10 text-[#f5f5f7]"
                    />
                  </Motion.a>
                  <AnimatePresence>
                    {hoveredIdx === idx && (
                      <Motion.span
                        initial={{ opacity: 0, x: 0 }}
                        animate={{ opacity: 1, x: 16 }}
                        exit={{ opacity: 0, x: 0 }}
                        className="absolute left-12 px-3 py-1 rounded-lg text-sm font-medium backdrop-blur-xl border border-white/10 text-white whitespace-nowrap"
                        style={{ backgroundColor: "var(--tooltip-bg)", zIndex: 20 }}
                      >
                        {link.label}
                      </Motion.span>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </Motion.div>
        </Motion.aside>
      </div>
      {/* Mobile dock */}
      <div className="portfolio-dock md:hidden z-40 mx-auto w-[95vw] max-w-md">
        <Motion.nav
          className="flex flex-row items-center justify-between bg-[var(--glass-bg-20)] rounded-2xl py-2 px-4 shadow-xl border border-white/10 backdrop-blur-xl"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {navLinks.map((link) => {
             const isActive = active === link.href;
             return (
                <a
                  key={link.href}
                  href={link.href}
                  className="flex min-w-0 flex-1 flex-col items-center justify-center h-10 rounded-lg transition-colors aria-[current=location]:bg-white/15"
                  onClick={(e) => handleNavClick(e, link.href)}
                  aria-label={link.label}
                  aria-current={isActive ? "location" : undefined}
                  data-cuelume-press
                  data-cuelume-release
                >
                  <HugeiconsIcon
                    icon={link.icon}
                    size={20}
                    className="transition-colors text-[#f5f5f7]"
                  />
                  <span className="text-[10px] mt-1 text-[#f5f5f7]/70">
                    {link.label}
                  </span>
               </a>
             );
           })}
        </Motion.nav>
      </div>
    </>
  );
}
