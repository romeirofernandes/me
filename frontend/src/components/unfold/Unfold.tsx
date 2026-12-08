import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { m } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon, ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/Button";
import { TechLogo } from "@/components/ui/TechLogo";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import Book from "./Book";
import { N, createBook, logicalOf, physicalOf } from "./fold";
import { paletteOf, readColors, type Colors } from "./palette";
import { buildBook, disposeBook, fontsReady, type BookDef, type BookTextures, type LogoSource } from "./textures";

/* ══ Unfold ═══════════════════════════════════════════════
   A paper pop-up book of projects. Open the cover and four
   rooms fold out one at a time, one project each: its
   screenshot pinned to one wall, its name and stack on the
   other, and its initial and tech logos standing up off the
   floor as the room comes to the front.

   Every page hinges on one spine; the room in front always
   opens to a right angle and the rest share what is left of
   the half circle, folding flat into stacks. Each floor is a
   square creased on its diagonal and glued to the two walls,
   so it lies flat at 90° and rises like a tent as they close.
   Every surface starts as ink line art and washes with colour
   as its room comes to the front.

   Drag sideways to turn the rooms, or use the arrows, the
   thumbnails, the arrow keys, 1–4, Enter to open and Esc to
   close, M to swap books. The keys only listen while it has
   focus, and the scene only draws while something moves. */

type Props = { books: BookDef[]; logos: Map<string, LogoSource>; github: LogoSource };

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

type Built = { theme: string; colors: Colors; books: Partial<Record<string, BookTextures>> };

export default function Unfold({ books, logos, github }: Props) {
  const theme = useTheme();
  // this book's own fold state, outside React so dragging never re-renders
  const [book] = useState(createBook);
  const first = books[0].id;
  const [mode, setMode] = useState(first); // the selected book (tabs)
  const [shown, setShown] = useState(first); // the book on the table (swapped while shut)
  const [built, setBuilt] = useState<Built | null>(null);
  const [room, setRoom] = useState(0); // logical index
  const [open, setOpen] = useState(false);
  const [dip, setDip] = useState(false);
  const [awake, setAwake] = useState(false); // on screen; off it, the scene stops drawing
  const rootRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, startX: 0, active: false });
  const switching = useRef(0);
  const live = useRef<Built | null>(null);
  const shownRef = useRef(shown);
  useEffect(() => {
    shownRef.current = shown;
  }, [shown]);
  const pending = useRef<Partial<Record<string, Promise<BookTextures>>>>({});

  const total = books.reduce((n, b) => n + b.projects.length, 0);
  const offsetOf = useCallback((id: string) => {
    let n = 0;
    for (const b of books) {
      if (b.id === id) return n;
      n += b.projects.length;
    }
    return n;
  }, [books]);

  // Bake a book in the current theme (chunked, so nothing stalls). Shared promise per book.
  const ensure = useCallback(
    (id: string) => {
      const current = live.current;
      if (!current) return Promise.reject(new Error("not ready"));
      const ready = current.books[id];
      if (ready) return Promise.resolve(ready);
      let p = pending.current[id];
      if (!p) {
        const def = books.find((b) => b.id === id)!;
        const key = current.theme;
        p = buildBook(def, current.colors, logos, total, offsetOf(id)).then((t) => {
          delete pending.current[id];
          if (live.current?.theme !== key) {
            disposeBook(t);
            throw new Error("theme changed");
          }
          live.current = { ...live.current, books: { ...live.current.books, [id]: t } };
          setBuilt(live.current);
          return t;
        });
        pending.current[id] = p;
      }
      return p;
    },
    [books, logos, total, offsetOf],
  );

  // Draw every surface in the page's colours once the fonts are ready; the other books bake
  // while you look at the first. A theme change redraws them in the new colours.
  useEffect(() => {
    let alive = true;
    // the previous theme's textures, freed once the new book is on screen
    let stale: Built | null = null;
    let timer = 0;
    const release = () => {
      if (stale) Object.values(stale.books).forEach((t) => t && disposeBook(t));
      stale = null;
    };
    (async () => {
      await fontsReady();
      if (!alive) return;
      await nextFrame();
      if (!alive) return;
      const old = live.current;
      live.current = { theme, colors: readColors(theme), books: {} };
      pending.current = {};
      try {
        await ensure(shownRef.current);
      } catch {
        return;
      }
      if (old) {
        stale = old;
        timer = window.setTimeout(release, 500);
      }
      if (!alive) return;
      await sleep(400);
      for (const b of books) {
        if (!alive) return;
        await ensure(b.id).catch(() => {});
      }
    })();
    return () => {
      alive = false;
      clearTimeout(timer);
      release();
    };
  }, [theme, books, ensure]);

  useEffect(
    () => () => {
      const last = live.current;
      if (last) Object.values(last.books).forEach((t) => t && disposeBook(t));
    },
    [],
  );

  // Off screen, the scene stops drawing (the book keeps its place).
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setAwake(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setAwake(e.isIntersecting), { rootMargin: "160px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The caption and thumbnails answer at once; the book folds its pop-ups, then turns.
  const goTo = useCallback(
    (logical: number) => {
      const li = Math.max(0, Math.min(N - 1, logical));
      const phys = physicalOf(li);
      book.queued = phys === book.target ? null : phys;
      setRoom(li);
      book.wake?.();
    },
    [book],
  );

  const setBookOpen = useCallback(
    (v: boolean) => {
      book.openTarget = v ? 1 : 0;
      setOpen(v);
      book.wake?.();
    },
    [book],
  );

  /**
   * Swap books: the open book folds shut, the shut book is swapped behind a short blur dip,
   * then the new book unfolds to its first room. Re-triggering mid-way wins (token).
   */
  const switchMode = useCallback(
    async (next: string) => {
      if (next === mode && switching.current === 0) return;
      const token = ++switching.current;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setMode(next);
      book.openTarget = 0;
      setOpen(false);
      book.wake?.();
      // wait for the fold to close (it eases exponentially; ~450ms from fully open)
      const t0 = performance.now();
      while (book.open > 0.05 && performance.now() - t0 < 900) {
        await nextFrame();
        if (token !== switching.current) return;
      }
      try {
        await ensure(next);
      } catch {
        return;
      }
      if (token !== switching.current) return;
      if (!reduce) setDip(true);
      setShown(next);
      book.f = book.target = physicalOf(0);
      book.fv = 0;
      book.queued = null;
      setRoom(0);
      await sleep(reduce ? 0 : 150);
      if (token !== switching.current) return;
      setDip(false);
      await sleep(reduce ? 0 : 90);
      if (token !== switching.current) return;
      book.openTarget = 1;
      setOpen(true);
      book.wake?.();
      switching.current = 0;
    },
    [mode, ensure, book],
  );

  // The keys only listen while the book has focus, and leave Tab to the page.
  const onKey = (ev: ReactKeyboardEvent<HTMLElement>) => {
    const onControl = (ev.target as HTMLElement).closest("button, a") !== null;
    if (onControl && (ev.key === "Enter" || ev.key === " ")) return; // the control's own press
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === "ArrowRight") {
      ev.preventDefault();
      if (!open) setBookOpen(true);
      else goTo(room + 1);
    } else if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      if (open) {
        if (room === 0) setBookOpen(false);
        else goTo(room - 1);
      }
    } else if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      setBookOpen(!open);
    } else if (ev.key === "Escape") setBookOpen(false);
    else if (/^[1-4]$/.test(ev.key)) {
      if (!open) setBookOpen(true);
      goTo(Number(ev.key) - 1);
    } else if ((ev.key === "m" || ev.key === "M") && books.length > 1) {
      const i = books.findIndex((b) => b.id === mode);
      switchMode(books[(i + 1) % books.length].id);
    }
  };

  // Drag sideways to page through: content follows your finger. Vertical swipes still scroll.
  const onDown = (ev: ReactPointerEvent<HTMLDivElement>) => {
    if (ev.button !== 0) return;
    drag.current = { x: ev.clientX, startX: ev.clientX, active: true };
    ev.currentTarget.setPointerCapture?.(ev.pointerId);
    if (open) book.dragging = true;
    book.wake?.();
  };
  const onMove = (ev: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current.active || !open) return;
    const dx = ev.clientX - drag.current.x;
    drag.current.x = ev.clientX;
    book.f = Math.max(0, Math.min(N - 1, book.f + dx / 170));
    book.wake?.();
  };
  const onUp = (ev: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current.active) return;
    drag.current.active = false;
    const moved = Math.abs(ev.clientX - drag.current.startX);
    if (!open) {
      if (moved < 6) setBookOpen(true);
      return;
    }
    book.dragging = false;
    goTo(logicalOf(Math.round(book.f)));
  };

  const def = books.find((b) => b.id === shown)!;
  const project = def.projects[room];
  const colors = built?.colors;
  const palette = useMemo(() => (colors ? paletteOf(colors) : null), [colors]);
  const ready = built?.books[shown];

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKey}>
      {books.length > 1 && (
        <div role="tablist" aria-label="Book" className="mb-3 inline-flex rounded-xl bg-foreground/[0.04] p-1 ring-1 ring-line ring-inset">
          {books.map((b) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={mode === b.id}
              data-sound="interaction.tap"
              onClick={() => switchMode(b.id)}
              className={cn(
                "relative h-8 cursor-pointer rounded-lg px-3.5 text-[13px] font-medium transition-colors duration-200",
                mode === b.id ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {mode === b.id && (
                <m.span
                  layoutId="unfold-tab"
                  className="absolute inset-0 rounded-lg bg-linear-to-b from-(--btn-from) to-(--btn-to) shadow-sm shadow-black/10 ring-1 ring-(--btn-ring) ring-inset"
                  transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
                />
              )}
              <span className="relative">{b.label}</span>
            </button>
          ))}
        </div>
      )}

      <div className="relative">
        <div
          className={cn(
            "relative h-[340px] cursor-grab touch-pan-y select-none outline-none transition-[opacity,filter,scale] duration-150 ease-out-strong active:cursor-grabbing focus-visible:rounded-[20px] focus-visible:ring-1 focus-visible:ring-primary/40 min-[420px]:h-[400px] sm:h-[460px]",
            dip && "scale-[0.985] opacity-20 blur-[6px]",
          )}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onDoubleClick={() => setBookOpen(!open)}
          tabIndex={0}
          role="group"
          aria-roledescription="pop-up book"
          aria-label={open && project ? `${project.name}. Arrow keys turn the rooms, Escape closes the book.` : `${def.title}. Press Enter to open the book.`}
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
              {/* every built book stays mounted (and GPU-warm); swapping just changes which one is shown */}
              {books.map((b) => {
                const t = built.books[b.id];
                return t ? <Book key={`${built.theme}-${b.id}`} book={book} active={shown === b.id} tex={t} palette={palette} shadow={built.colors.shadow} /> : null;
              })}
              <ContactShadows
                position={[0, -0.04, 0]}
                scale={5}
                resolution={256}
                far={1.4}
                blur={2.4}
                opacity={built.colors.dark ? 0.6 : 0.28}
                color={built.colors.shadow}
                frames={Infinity}
              />
            </Canvas>
          )}
          {!ready && (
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

        <Button
          variant="secondary"
          size="icon"
          className={cn("absolute top-1/2 left-0 -translate-y-1/2 rounded-full transition-opacity duration-200", !open && "pointer-events-none opacity-0")}
          aria-label={room === 0 ? "Close the book" : "Previous project"}
          onClick={() => (room === 0 ? setBookOpen(false) : goTo(room - 1))}
          disabled={!open}
          sound="interaction.tap"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className={cn("absolute top-1/2 right-0 -translate-y-1/2 rounded-full transition-opacity duration-200", open && room === N - 1 && "pointer-events-none opacity-0")}
          aria-label={open ? "Next project" : "Open the book"}
          onClick={() => (open ? goTo(room + 1) : setBookOpen(true))}
          disabled={open && room === N - 1}
          sound="interaction.tap"
        >
          <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
        </Button>
      </div>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div key={open && project ? `${shown}-${room}` : `${shown}-shut`} className="unfold-caption min-h-[52px] min-w-0">
          {open && project ? (
            <>
              <h3 className="text-[17px] font-semibold tracking-tight">{project.name}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">{project.description}</p>
            </>
          ) : open ? (
            <>
              <h3 className="text-[17px] font-semibold tracking-tight">More soon</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">This page is waiting for the next build.</p>
            </>
          ) : (
            <>
              <h3 className="text-[17px] font-semibold tracking-tight">{def.caption}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">Click the book to open it, then drag or use ← → to turn the pages.</p>
            </>
          )}
        </div>
        {open && project && (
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
        )}
      </div>

      <nav aria-label="Projects in this book" className="mt-4 flex gap-2">
        {Array.from({ length: N }, (_, i) => {
          const p = def.projects[i];
          const on = open && room === i;
          return (
            <button
              key={`${shown}-${i}`}
              type="button"
              aria-label={p ? p.name : "More soon"}
              aria-current={on || undefined}
              title={`${i + 1} · ${p ? p.name : "More soon"}`}
              data-sound="interaction.tap"
              onClick={() => {
                if (!open) setBookOpen(true);
                goTo(i);
              }}
              className={cn(
                "relative aspect-[16/10] w-full max-w-28 cursor-pointer overflow-hidden rounded-xl bg-foreground/5 ring-1 ring-line transition-[box-shadow,opacity,translate] duration-200 ease-out-strong hover:-translate-y-0.5",
                on ? "ring-2 ring-primary" : "opacity-70 hover:opacity-100",
              )}
            >
              {p && <img src={p.image} alt="" width={224} height={140} loading="lazy" decoding="async" draggable={false} className="size-full object-cover" />}
              <span className="absolute bottom-1 left-1 rounded-md bg-background/85 px-1.5 font-mono text-[10px] leading-4 text-muted-foreground backdrop-blur-sm">
                {i + 1}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
