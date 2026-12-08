import { Component, Suspense, lazy, useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, m as Motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { FEATURED_COUNT, projects } from "@/content/projects";
import { stack, stackByName } from "@/content/stack";
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { TechLogo } from "@/components/ui/TechLogo";
import { DitherGlow } from "@/components/ui/DitherGlow";

import { EASE_IN_OUT, EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

const GITHUB = { light: "/tech/github_light.svg", dark: "/tech/github_dark.svg" };

// The pop-up book brings three.js with it, so it loads on its own after the page.
const Unfold = lazy(() => import("@/components/unfold/Unfold"));

// Four projects to a book: the first book holds the featured ones.
const BOOK_COUNT = Math.ceil(projects.length / 4);
const BOOKS = Array.from({ length: BOOK_COUNT }, (_, i) => ({
  id: `book-${i}`,
  label: i === 0 ? "Featured" : BOOK_COUNT === 2 ? "More" : `More ${i}`,
  title: i === 0 ? "Projects" : "More projects",
  subtitle: i === 0 ? "The ones I'm proudest of, folded into paper." : "Smaller builds, side quests and experiments.",
  caption: i === 0 ? "Featured projects" : "More projects",
  projects: projects.slice(i * 4, i * 4 + 4),
}));
const LOGOS = new Map(stack.map((tech) => [tech.name.toLowerCase(), tech]));

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** If the book can't run (no WebGL, a lost context), the projects fall back to cards. */
class BookBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.warn("Projects book fell back to cards", error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function BookSkeleton() {
  return (
    <div role="status" className="grid h-[392px] place-items-center min-[420px]:h-[452px] sm:h-[512px]">
      <span className="font-mono text-xs uppercase tracking-[0.08em] text-faint-foreground">Folding pages</span>
    </div>
  );
}

function ProjectCard({ project }) {
  return (
    // Radii are concentric: card 20px, 8px padding, so everything inside is 12px.
    <article className="group relative isolate flex h-full flex-col overflow-hidden rounded-[20px] bg-surface p-2 shadow-card transition-[box-shadow,translate] duration-300 ease-out-strong hover:-translate-y-0.5 hover:shadow-card-hover">
      <DitherGlow className="pointer-events-none absolute inset-0 -z-10 size-full text-primary opacity-[0.22] dark:opacity-30" />
      <a
        href={project.live}
        target="_blank"
        rel="noopener noreferrer"
        data-sound="interaction.tap"
        aria-label={`Open ${project.name}`}
        className="relative block overflow-hidden rounded-xl bg-foreground/5"
      >
        <img
          src={project.image}
          alt=""
          width={640}
          height={400}
          loading="lazy"
          decoding="async"
          className="aspect-[16/10] w-full object-cover transition-transform duration-500 ease-out-strong group-hover:scale-[1.025]"
        />
        <span className="pointer-events-none absolute inset-0 rounded-xl outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10" />
      </a>

      <div className="flex flex-1 flex-col px-2 pt-3.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[17px] font-semibold tracking-tight">{project.name}</h3>
          <ul className="flex shrink-0 items-center gap-1 pt-0.5" aria-label="Built with">
            {project.tech.map((name) => {
              const tech = stackByName.get(name.toLowerCase());
              if (!tech) return null;
              return (
                <li key={name} title={name} className="flex size-6 items-center justify-center rounded-md bg-background ring-1 ring-line">
                  <TechLogo tech={tech} className="size-3.5" />
                  <span className="sr-only">{name}</span>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{project.description}</p>

        {/* Buttons sit 8px from the card edge, so they get the same 12px radius. */}
        <div className="-mx-2 mt-auto flex items-center gap-1.5 pt-4">
          <Button as="a" href={project.live} target="_blank" rel="noopener noreferrer" className="group/live h-9 flex-1 rounded-xl">
            Visit
            <HugeiconsIcon
              icon={ArrowUpRight01Icon}
              size={14}
              className="transition-transform duration-200 ease-out-strong group-hover/live:translate-x-px group-hover/live:-translate-y-px"
            />
          </Button>
          {project.code && (
            <Button as="a" href={project.code} target="_blank" rel="noopener noreferrer" variant="secondary" className="h-9 flex-1 rounded-xl">
              <TechLogo tech={GITHUB} className="size-4" />
              Code
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

/** True once the element comes within a couple of screens of the viewport. */
function useNear(ref) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNear(true);
        io.disconnect();
      }
    }, { rootMargin: "1200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return near;
}

export function Projects() {
  const [webgl] = useState(supportsWebGL);
  const bookRef = useRef(null);
  // three.js only downloads once the visitor scrolls towards the book.
  const near = useNear(bookRef);
  const grid = <ProjectGrid />;
  return (
    <Section id="projects" label="Projects" title="Projects I have worked on">
      {webgl ? (
        <div ref={bookRef}>
          <BookBoundary fallback={grid}>
            {near ? (
              <Suspense fallback={<BookSkeleton />}>
                <Unfold books={BOOKS} logos={LOGOS} github={GITHUB} />
              </Suspense>
            ) : (
              <BookSkeleton />
            )}
          </BookBoundary>
        </div>
      ) : (
        grid
      )}
    </Section>
  );
}

function ProjectGrid() {
  const [showAll, setShowAll] = useState(false);
  const reduced = useReducedMotion();
  const sectionRef = useRef(null);
  const featured = projects.slice(0, FEATURED_COUNT);
  const rest = projects.slice(FEATURED_COUNT);

  const toggle = () => {
    if (showAll) {
      // Chrome drops a native smooth scroll as soon as the list starts
      // collapsing, so tween the scroll ourselves. The section's top doesn't
      // move while the content below it shrinks, so the target stays put.
      const target = Math.max(0, sectionRef.current.getBoundingClientRect().top + window.scrollY - 16);
      const scrollTo = (top) => window.scrollTo({ top, behavior: "instant" });
      if (reduced) scrollTo(target);
      else animate(window.scrollY, target, { duration: 0.7, ease: EASE_IN_OUT, onUpdate: scrollTo });
    }
    setShowAll((value) => !value);
  };

  return (
    <div ref={sectionRef}>
        <Reveal.Group className="grid gap-4 sm:grid-cols-2" stagger={0.08}>
          {featured.map((project) => (
            <Reveal.Item key={project.name}>
              <ProjectCard project={project} />
            </Reveal.Item>
          ))}
        </Reveal.Group>

        <AnimatePresence initial={false}>
          {showAll && (
            <Motion.div
              key="more"
              // Extra room inside the clip so card shadows aren't cut off mid-animation.
              className="-mx-3 -mb-4 overflow-hidden px-3 pb-4"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1, transition: { height: { type: "spring", duration: 0.55, bounce: 0 }, opacity: { duration: 0.2 } } }}
              exit={{ height: 0, opacity: 0, transition: { height: { duration: 0.3, ease: EASE_OUT }, opacity: { duration: 0.15 } } }}
            >
              <div className="grid gap-4 pt-4 sm:grid-cols-2">
              {rest.map((project, index) => (
                <Motion.div
                  key={project.name}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.06 * index }}
                >
                  <ProjectCard project={project} />
                </Motion.div>
              ))}
              </div>
            </Motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8 flex justify-center">
          <Button
            variant="secondary"
            onClick={toggle}
            aria-expanded={showAll}
            sound={showAll ? "overlay.collapse" : "overlay.expand"}
          >
            {showAll ? "Show less" : `Show ${rest.length} more`}
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              size={16}
              className={cn("transition-transform duration-200 ease-out-strong", showAll && "rotate-180")}
            />
          </Button>
        </div>
    </div>
  );
}
