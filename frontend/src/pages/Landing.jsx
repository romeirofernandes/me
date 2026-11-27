import { lazy, useState, useEffect, useLayoutEffect, useCallback, useRef, Suspense } from "react";
import Sidebar from "../components/Sidebar";
import GithubActivity from "../components/GithubActivity";
import ProfileCard from "../components/ProfileCard";
import Projects from "../components/Projects";
import Achievements from "../components/Achievements";
import QuoteBox from "../components/QuoteBox";
import ContactSection from "../components/ContactSection";
import TechMarquee from "../components/TechMarquee";
import Footer from "../components/Footer";
import DiagonalBackground from "../components/DiagonalBackground";
import Clock from "../components/Clock";
import ThemeToggle from "../components/ThemeToggle";
import { Avatar, AvatarImage, AvatarFallback } from "../components/ui/avatar";
import Signature from "../components/Signature";
import WorkExperience from "../components/WorkExperience";

const DissolveOverlay = lazy(() => import("../components/DissolveOverlay"));

const IMAGE_MAP = {
  morning: "/morning.webp",
  afternoon: "/afternoon.webp",
  evening: "/evening.webp",
  night: "/night.webp",
};

function getTimePeriod() {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 16) return "morning";
  if (hour >= 16 && hour < 19) return "afternoon";
  if (hour >= 19 && hour < 22) return "evening";
  return "night";
}

export default function Landing() {
  const [period, setPeriod] = useState(() => document.documentElement.dataset.period ?? getTimePeriod());
  const [overlay, setOverlay] = useState(null);
  const scrollRef = useRef(null);
  const transitionRef = useRef(null);
  const periodRef = useRef(period);
  const [manualOverride, setManualOverride] = useState(() => {
    try {
      return localStorage.getItem("timePeriodManual") === "true";
    } catch {
      return false;
    }
  });

  useLayoutEffect(() => {
    const root = scrollRef.current;
    if (!root || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const sections = root.querySelectorAll("[data-scroll-reveal]");
    const observer = new IntersectionObserver((entries) => {
      let index = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.style.setProperty("--section-reveal-delay", `${Math.min(index++, 2) * 60}ms`);
        target.dataset.scrollReveal = "visible";
        observer.unobserve(target);
      }
    }, { root, rootMargin: "0px 0px -20px 0px" });

    for (const section of sections) {
      section.dataset.scrollReveal = "pending";
      observer.observe(section);
    }

    const showFocusedSection = (event) => {
      const section = event.target.closest("[data-scroll-reveal]");
      if (!section) return;
      section.dataset.scrollReveal = "focused";
      observer.unobserve(section);
    };
    root.addEventListener("focusin", showFocusedSection);

    return () => {
      observer.disconnect();
      root.removeEventListener("focusin", showFocusedSection);
      for (const section of sections) {
        section.dataset.scrollReveal = "";
        section.style.removeProperty("--section-reveal-delay");
      }
    };
  }, []);

  useEffect(() => {
    if (!window.location.hash) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, []);

  const applyPeriod = useCallback((next) => {
    const root = document.documentElement;
    root.classList.toggle("light", next === "morning" || next === "afternoon");
    root.style.setProperty("--page-bg-image", `url(${IMAGE_MAP[next]})`);
    root.dataset.period = next;
    try {
      localStorage.setItem("timePeriod", next);
    } catch {
      // The current theme still works without persistence.
    }
    periodRef.current = next;
    setPeriod(next);
  }, []);

  const handleDissolveComplete = useCallback(() => {
    const transition = transitionRef.current;
    if (!transition) return;
    clearTimeout(transition.timeout);
    transitionRef.current = null;
    applyPeriod(transition.next);
    setOverlay(null);
  }, [applyPeriod]);

  const triggerOverlay = useCallback((next) => {
    const current = periodRef.current;
    const pending = transitionRef.current;
    if (pending?.next === next) return;
    if (pending) {
      clearTimeout(pending.timeout);
      transitionRef.current = null;
    }
    if (next === current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOverlay(null);
      applyPeriod(next);
      return;
    }

    const timeout = setTimeout(handleDissolveComplete, 4000);
    transitionRef.current = { next, timeout };
    setOverlay({ imageFrom: IMAGE_MAP[current], imageTo: IMAGE_MAP[next] });
  }, [applyPeriod, handleDissolveComplete]);

  const handlePeriodChange = useCallback((next) => {
    setManualOverride(true);
    try {
      localStorage.setItem("timePeriodManual", "true");
      localStorage.setItem("timePeriod", next);
    } catch {
      // Theme selection remains available for this session.
    }
    triggerOverlay(next);
  }, [triggerOverlay]);

  useEffect(() => () => clearTimeout(transitionRef.current?.timeout), []);

  useEffect(() => {
    const check = () => {
      if (manualOverride) return;
      const next = getTimePeriod();
      if (next !== periodRef.current) {
        triggerOverlay(next);
      }
    };
    const interval = setInterval(check, 60000);
    return () => clearInterval(interval);
  }, [triggerOverlay, manualOverride]);

  return (
    <>
      <DiagonalBackground className="portfolio-shell text-[#f5f5f7]">
        <header className="portfolio-header flex items-center justify-between gap-3">
          <Avatar className="size-8 md:size-10">
            <AvatarImage
              src="https://github.com/romeirofernandes.png"
              alt="Romeiro Fernandes"
            />
            <AvatarFallback>RF</AvatarFallback>
          </Avatar>
          <div className="flex items-center gap-1.5 md:gap-3">
            <ThemeToggle period={period} onPeriodChange={handlePeriodChange} />
            <Clock />
          </div>
        </header>
        <Sidebar scrollRef={scrollRef} />
        <main id="portfolio-content" ref={scrollRef} className="portfolio-scroll" tabIndex={0}>
          <div className="portfolio-content flex flex-col items-center">
            <div id="home" className="relative z-10 w-full max-w-[98vw] md:max-w-2xl px-2 md:px-0 mb-10 md:mb-20">
              <ProfileCard />
            </div>

            <div data-scroll-reveal="" className="relative z-10 w-full max-w-[98vw] md:max-w-2xl px-2 md:px-0 mb-10 md:mb-20">
              <section className="relative z-10 isolate w-full rounded-xl p-4 sm:p-6 md:p-7 border border-white/10 bg-[var(--glass-bg)] backdrop-blur-xl shadow-xl">
                <p className="text-white font-extralight text-sm md:text-md leading-relaxed text-left">
                  I'm a full-stack developer with MERN as my go to stack and a deep interest in AI/ML. Currently pursuing Computer Engineering at Fr. CRCE, Bandra.
                </p>
                <p className="text-white mt-6 md:mt-10 font-extralight leading-relaxed text-left text-sm md:text-md">
                  I love exploring new technologies and turning ideas into reality. Always striving to learn, grow, and collaborate with others.
                </p>
              </section>
            </div>

            <div data-scroll-reveal="" className="relative z-10 w-full max-w-[98vw] md:max-w-2xl px-2 md:px-0 mb-10 md:mb-20">
              <section id="github">
                <GithubActivity />
              </section>
            </div>

            <div data-scroll-reveal="" className="relative z-10 w-full max-w-[98vw] md:max-w-2xl px-2 md:px-0 mb-10 md:mb-20"><TechMarquee /></div>
            <div data-scroll-reveal="" className="relative z-10 w-full max-w-[98vw] md:max-w-2xl mb-10 md:mb-20"><WorkExperience /></div>
            <div data-scroll-reveal="" className="relative z-10 w-full max-w-[98vw] md:max-w-2xl px-2 md:px-0 mb-10 md:mb-20"><Projects /></div>
            <div data-scroll-reveal="" className="relative z-10 w-full max-w-[98vw] md:max-w-2xl px-2 md:px-0 mb-10 md:mb-20"><Achievements /></div>

            <div data-scroll-reveal="" className="relative z-10 w-full max-w-[98vw] md:max-w-2xl px-2 mb-10 md:mb-20">
              <ContactSection />
            </div>

            <div data-scroll-reveal="" className="relative z-10 w-full max-w-[98vw] md:max-w-2xl px-2 mb-10 md:mb-20">
              <QuoteBox>"If people call you crazy for working hard, you're doing something right."</QuoteBox>
            </div>

            <div data-scroll-reveal="" className="relative z-10 flex w-full max-w-[98vw] justify-center px-2 md:max-w-2xl mb-10 md:mb-20">
              <Signature text="Romeiro Fernandes" color="rgba(255,255,255,0.92)" duration={1.8} />
            </div>

            <div data-scroll-reveal="" className="relative z-10 w-full max-w-[98vw] md:max-w-2xl px-2 md:px-0"><Footer /></div>
          </div>
        </main>
      </DiagonalBackground>

      <Suspense fallback={null}>
        {overlay && (
          <DissolveOverlay
            key={overlay.imageTo}
            imageFrom={overlay.imageFrom}
            imageTo={overlay.imageTo}
            onComplete={handleDissolveComplete}
          />
        )}
      </Suspense>
    </>
  );
}
