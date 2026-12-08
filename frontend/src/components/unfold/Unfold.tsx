import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon, ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/Button";
import { TechLogo } from "@/components/ui/TechLogo";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import Book from "./Book";
import { createBook, projectOf, roomOf, wrap } from "./fold";
import { paletteOf, readColors, type Colors } from "./palette";
import type { Project } from "./rooms";
import { buildBook, disposeBook, fontsReady, type BookTextures, type LogoSource } from "./textures";

/* ══ Unfold ═══════════════════════════════════════════════
   A star book of projects: a paper pop-up book whose covers
   are tied back to back, so its rooms go round and round like
   a carousel. Each room is one project: its screenshot pinned
   to one wall, its name and stack on the other, and its logo
   and tech standing up off the floor as the room comes round
   to the front.

   The room in front always opens to a right angle and the rest
   share the circle; each floor is a square creased on its
   diagonal, so it lies flat at 90° and rises like a tent as
   the walls close. Every surface starts as ink line art and
   washes with colour as its room comes round.

   It turns by itself while it is on screen, and holds still
   while you hover, drag or focus it. Drag sideways, use the
   arrows or the arrow keys. Hover the logo to spin it, click
   it to visit. The scene only draws while something moves. */

type Props = { projects: Project[]; logos: Map<string, LogoSource>; github: LogoSource };
type Built = { theme: string; colors: Colors; tex: BookTextures };

const AUTOPLAY_MS = 5200;
/** After the visitor turns the book, it waits this long before turning by itself again. */
const REST_MS = 9000;

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

export default function Unfold({ projects, logos, github }: Props) {
  const theme = useTheme();
  const n = projects.length;
  // the fold state lives outside React so dragging never re-renders
  const [book] = useState(createBook);
  const [built, setBuilt] = useState<Built | null>(null);
  const [current, setCurrent] = useState(0); // project index in front
  const [awake, setAwake] = useState(false); // on screen; off it, the scene stops drawing
  const [held, setHeld] = useState(false); // hovered or focused: autoplay waits
  const [reduced, setReduced] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, startX: 0, down: false });
  const touched = useRef(-Infinity);
  const currentRef = useRef(current);
  useEffect(() => {
    currentRef.current = current;
  }, [current]);

  // Draw every wall in the page's colours once the fonts are ready, the project in front
  // first. A theme change redraws them; the old book stays up until the new one is ready.
  useEffect(() => {
    let alive = true;
    let stale: BookTextures | null = null;
    let timer = 0;
    const release = () => {
      if (stale) disposeBook(stale);
      stale = null;
    };
    (async () => {
      await fontsReady();
      if (!alive) return;
      await nextFrame();
      if (!alive) return;
      const colors = readColors(theme);
      const tex = await buildBook(projects, colors, logos, currentRef.current, () => alive);
      if (!tex || !alive) return;
      setBuilt((prev) => {
        if (prev) stale = prev.tex;
        return { theme, colors, tex };
      });
      timer = window.setTimeout(release, 600);
    })();
    return () => {
      alive = false;
      clearTimeout(timer);
      release();
    };
  }, [theme, projects, logos]);

  const latest = useRef(built);
  useEffect(() => {
    latest.current = built;
  }, [built]);
  useEffect(
    () => () => {
      if (latest.current) disposeBook(latest.current.tex);
    },
    [],
  );

  // Off screen, the scene stops drawing and the carousel stops turning.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setAwake(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setAwake(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  /** Turn to a room position; the pop-ups in front fold away first, then the pages turn. */
  const turnTo = useCallback(
    (room: number) => {
      book.queued = room === book.target ? null : room;
      setCurrent(projectOf(room, n));
      book.wake?.();
    },
    [book, n],
  );

  /** One project forwards (+1) or back (−1). The next project is the room to the right. */
  const step = useCallback((dir: number) => turnTo((book.queued ?? book.target) - dir), [book, turnTo]);

  /** Straight to a project, the short way round. */
  const show = useCallback(
    (project: number) => {
      const from = book.queued ?? book.target;
      let delta = wrap(roomOf(project, n) - from, n);
      if (delta > n / 2) delta -= n;
      turnTo(from + delta);
    },
    [book, n, turnTo],
  );

  const touch = () => {
    touched.current = performance.now();
  };

  // Autoplay: a page every few seconds while it is on screen and nobody is using it.
  useEffect(() => {
    if (!awake || held || reduced || !built) return;
    const id = window.setInterval(() => {
      if (document.hidden || performance.now() - touched.current < REST_MS) return;
      step(1);
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [awake, held, reduced, built, step]);

  const onKey = (ev: ReactKeyboardEvent<HTMLElement>) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
      ev.preventDefault();
      touch();
      step(ev.key === "ArrowRight" ? 1 : -1);
    } else if (/^[1-9]$/.test(ev.key) && Number(ev.key) <= n) {
      touch();
      show(Number(ev.key) - 1);
    }
  };

  // Drag sideways to turn: the book follows your finger. Vertical swipes still scroll, and a
  // press that doesn't move stays a click, so the logo can be clicked.
  const onDown = (ev: ReactPointerEvent<HTMLDivElement>) => {
    if (ev.button !== 0) return;
    drag.current = { x: ev.clientX, startX: ev.clientX, down: true };
  };
  const onMove = (ev: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d.down) return;
    if (!book.dragging) {
      if (Math.abs(ev.clientX - d.startX) < 6) return;
      book.dragging = true;
      book.queued = null;
      d.x = ev.clientX;
      ev.currentTarget.setPointerCapture?.(ev.pointerId);
      touch();
    }
    const dx = ev.clientX - d.x;
    d.x = ev.clientX;
    book.f += dx / 170;
    book.wake?.();
  };
  const onUp = () => {
    const d = drag.current;
    if (!d.down) return;
    d.down = false;
    if (!book.dragging) return;
    book.dragging = false;
    touch();
    turnTo(Math.round(book.f));
  };

  const open = useCallback((project: number) => window.open(projects[project].live, "_blank", "noopener,noreferrer"), [projects]);
  const palette = useMemo(() => (built ? paletteOf(built.colors) : null), [built]);
  const project = projects[current];
  const pad = (v: number) => String(v).padStart(2, "0");
  const arrows = [
    { dir: -1, label: "Previous project", icon: ArrowLeft01Icon, side: "left-0 sm:-translate-x-1" },
    { dir: 1, label: "Next project", icon: ArrowRight01Icon, side: "right-0 sm:translate-x-1" },
  ];

  return (
    <div
      ref={rootRef}
      className="group/book relative"
      onKeyDown={onKey}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setHeld(false);
      }}
    >
      <div className="relative">
        {/* the cutting mat the book stands on: fine slanted lines that fade out at the edges */}
        <div aria-hidden="true" className="unfold-mat pointer-events-none absolute inset-0" />
        <div
          className="relative h-[360px] cursor-grab touch-pan-y select-none outline-none active:cursor-grabbing focus-visible:rounded-[24px] focus-visible:ring-1 focus-visible:ring-primary/40 min-[420px]:h-[420px] sm:h-[480px]"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerEnter={() => {
            book.hoverTarget = 1;
            book.wake?.();
          }}
          onPointerLeave={() => {
            book.hoverTarget = 0;
            book.wake?.();
          }}
          tabIndex={0}
          role="group"
          aria-roledescription="carousel"
          aria-label={`${project.name}, project ${current + 1} of ${n}. Arrow keys turn the book.`}
        >
          {built && palette && (
            <Canvas
              frameloop={awake ? "demand" : "never"}
              orthographic
              flat
              linear
              dpr={[1, 2]}
              camera={{ position: [0, 2, 10], zoom: 200, near: 0.1, far: 100 }}
              gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
            >
              <Book key={built.theme} book={book} tex={built.tex} palette={palette} shadow={built.colors.shadow} onOpen={open} />
              <ContactShadows
                position={[0, -0.04, 0]}
                scale={5}
                resolution={256}
                far={1.4}
                blur={2.6}
                opacity={built.colors.dark ? 0.6 : 0.26}
                color={built.colors.shadow}
                frames={Infinity}
              />
            </Canvas>
          )}
          {!built && (
            <div role="status" className="absolute inset-0 grid place-items-center">
              <div className="flex flex-col items-center gap-2.5">
                <span className="font-mono text-xs uppercase tracking-[0.08em] text-faint-foreground">Folding pages</span>
                <span className="h-1 w-28 overflow-hidden rounded-full bg-foreground/[0.06]">
                  <span className="unfold-load block h-full w-full origin-left rounded-full bg-primary/70" />
                </span>
              </div>
            </div>
          )}
        </div>

        {arrows.map(({ dir, label, icon, side }) => (
          <Button
            key={dir}
            variant="secondary"
            size="icon"
            aria-label={label}
            onClick={() => {
              touch();
              step(dir);
            }}
            className={cn(
              "absolute top-1/2 -mt-[18px] rounded-full transition-[opacity,translate,scale] duration-300 ease-out-strong hover:scale-105 sm:opacity-0 sm:group-hover/book:translate-x-0 sm:group-hover/book:opacity-100 sm:focus-visible:translate-x-0 sm:focus-visible:opacity-100",
              side,
            )}
          >
            <HugeiconsIcon icon={icon} size={16} />
          </Button>
        ))}
      </div>

      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div key={current} className="unfold-caption min-w-0">
          <p className="flex items-center gap-2 font-mono text-xs tracking-[0.08em] text-faint-foreground">
            <span className="text-foreground">{pad(current + 1)}</span>
            <span aria-hidden="true" className="relative h-px w-10 overflow-hidden bg-line">
              <span
                className={cn("unfold-progress absolute inset-0 origin-left bg-primary", (held || reduced || !awake) && "[animation-play-state:paused]")}
                style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
              />
            </span>
            <span>{pad(n)}</span>
          </p>
          <h3 className="mt-2 text-[17px] font-semibold tracking-tight">{project.name}</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{project.description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button as="a" href={project.live} target="_blank" rel="noopener noreferrer" className="group/live h-9 rounded-xl">
            Visit
            <HugeiconsIcon
              icon={ArrowUpRight01Icon}
              size={14}
              className="transition-transform duration-200 ease-out-strong group-hover/live:translate-x-px group-hover/live:-translate-y-px"
            />
          </Button>
          {project.code && (
            <Button as="a" href={project.code} target="_blank" rel="noopener noreferrer" variant="secondary" className="h-9 rounded-xl">
              <TechLogo tech={github} className="size-4" />
              Code
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
