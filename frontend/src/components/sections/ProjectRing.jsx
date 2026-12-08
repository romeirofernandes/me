import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon, ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { stackByName } from "@/content/stack";
import { Button } from "@/components/ui/Button";
import { TechLogo } from "@/components/ui/TechLogo";
import { cn } from "@/lib/utils";

/* A ring of project cards. The one in front faces you, full size; its
   neighbours stand angled behind it and the rest wait out of sight round the
   back. It turns by itself while it's on screen and holds still while you
   hover, focus or drag it. Drag sideways, use the arrows or the arrow keys. */

const AUTOPLAY_MS = 5200;
/** After the visitor turns it, the ring waits this long before turning by itself again. */
const REST_MS = 9000;
const SPRING = { type: "spring", stiffness: 170, damping: 26, mass: 1 };

const wrap = (i, n) => ((i % n) + n) % n;
/** Signed distance from the focus to card i, the short way round. */
const offsetOf = (i, pos, n) => {
  let d = wrap(i - pos, n);
  if (d > n / 2) d -= n;
  return d;
};

/** Where a card sits for a given offset from the front, in card widths and degrees. */
function place(d) {
  const a = Math.abs(d);
  const s = Math.sign(d);
  const near = Math.min(a, 1);
  const x = s * (near * 0.64 + Math.max(0, a - 1) * 0.3);
  const rot = -s * near * 34;
  const z = -(near * 170 + Math.max(0, a - 1) * 90);
  const opacity = a <= 1.4 ? 1 : Math.max(0, 1 - (a - 1.4) / 0.7);
  const dim = Math.min(a, 1.5) * 0.42;
  return { x, rot, z, opacity, dim, layer: 100 - Math.round(a * 10) };
}

function TechRow({ tech }) {
  return (
    <ul className="flex flex-wrap items-center gap-1" aria-label="Built with">
      {tech.map((name) => {
        const entry = stackByName.get(name.toLowerCase());
        if (!entry) return null;
        return (
          <li
            key={name}
            tabIndex={0}
            aria-label={name}
            className="group/tip relative flex size-7 items-center justify-center rounded-lg bg-surface ring-1 ring-line outline-none transition-transform duration-200 ease-out-strong hover:-translate-y-0.5 focus-visible:ring-primary/50"
          >
            <TechLogo tech={entry} className="size-4" />
            <span
              role="tooltip"
              className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs font-medium text-background opacity-0 shadow-card transition-[opacity,translate] duration-150 ease-out-strong group-hover/tip:translate-y-0 group-hover/tip:opacity-100 group-focus-visible/tip:translate-y-0 group-focus-visible/tip:opacity-100"
            >
              {name}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function ProjectRing({ projects, github }) {
  const n = projects.length;
  const [current, setCurrent] = useState(0);
  const pos = useRef(0); // continuous position on an endless line; card i is every i + k·n
  const target = useRef(0);
  const anim = useRef(null);
  const cards = useRef([]);
  const stage = useRef(null);
  const root = useRef(null);
  const width = useRef(0);
  const drag = useRef({ x: 0, startX: 0, down: false, moved: false });
  const touched = useRef(-Infinity);
  const [held, setHeld] = useState(false);
  const [awake, setAwake] = useState(false);
  const [reduced, setReduced] = useState(false);

  const paint = useCallback(() => {
    const w = width.current;
    cards.current.forEach((el, i) => {
      if (!el) return;
      const d = offsetOf(i, pos.current, n);
      const p = place(d);
      el.style.transform = `translate3d(${p.x * w}px,0,${p.z}px) rotateY(${p.rot}deg)`;
      el.style.opacity = String(p.opacity);
      el.style.zIndex = String(p.layer);
      el.style.visibility = p.opacity <= 0.01 ? "hidden" : "visible";
      el.style.setProperty("--dim", String(p.dim));
      const front = Math.abs(d) < 0.5;
      el.dataset.front = front ? "true" : "false";
      el.setAttribute("aria-hidden", front ? "false" : "true");
      el.inert = !front;
    });
  }, [n]);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      width.current = el.offsetWidth;
      paint();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [paint]);

  useEffect(() => {
    const el = root.current;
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

  useEffect(() => () => anim.current?.stop(), []);

  const turnTo = useCallback(
    (to) => {
      target.current = to;
      setCurrent(wrap(Math.round(to), n));
      anim.current?.stop();
      if (reduced) {
        pos.current = to;
        paint();
        return;
      }
      anim.current = animate(pos.current, to, {
        ...SPRING,
        onUpdate: (v) => {
          pos.current = v;
          paint();
        },
      });
    },
    [n, paint, reduced],
  );

  const step = useCallback((dir) => turnTo(target.current + dir), [turnTo]);
  /** Straight to a project, the short way round. */
  const show = useCallback((i) => turnTo(target.current + offsetOf(i, target.current, n)), [n, turnTo]);
  const touch = () => {
    touched.current = performance.now();
  };

  useEffect(() => {
    if (!awake || held || reduced) return;
    const id = window.setInterval(() => {
      if (document.hidden || performance.now() - touched.current < REST_MS) return;
      step(1);
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [awake, held, reduced, step]);

  const onKey = (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
      ev.preventDefault();
      touch();
      step(ev.key === "ArrowRight" ? 1 : -1);
    }
  };

  // Drag sideways to turn; the ring follows your finger. A press that doesn't move stays a click.
  const onDown = (ev) => {
    if (ev.button !== 0) return;
    drag.current = { x: ev.clientX, startX: ev.clientX, down: true, moved: false };
  };
  const onMove = (ev) => {
    const d = drag.current;
    if (!d.down) return;
    if (!d.moved) {
      if (Math.abs(ev.clientX - d.startX) < 6) return;
      d.moved = true;
      d.x = ev.clientX;
      anim.current?.stop();
      ev.currentTarget.setPointerCapture?.(ev.pointerId);
      touch();
    }
    pos.current -= (ev.clientX - d.x) / (width.current * 0.6 || 300);
    d.x = ev.clientX;
    paint();
  };
  const onUp = () => {
    const d = drag.current;
    if (!d.down) return;
    d.down = false;
    if (!d.moved) return;
    touch();
    turnTo(Math.round(pos.current));
  };
  // a drag that ends over a card shouldn't also click it
  const swallowClick = (ev) => {
    if (drag.current.moved) {
      ev.preventDefault();
      ev.stopPropagation();
      drag.current.moved = false;
    }
  };

  // The card in front leans gently towards the pointer.
  const tilt = (ev) => {
    const el = ev.currentTarget;
    if (el.dataset.front !== "true" || reduced) return;
    const r = el.getBoundingClientRect();
    const px = (ev.clientX - r.left) / r.width - 0.5;
    const py = (ev.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--tx", `${(-py * 6).toFixed(2)}deg`);
    el.style.setProperty("--ty", `${(px * 8).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${((px + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${((py + 0.5) * 100).toFixed(1)}%`);
  };
  const untilt = (ev) => {
    const el = ev.currentTarget;
    el.style.setProperty("--tx", "0deg");
    el.style.setProperty("--ty", "0deg");
  };

  const project = projects[current];
  const arrows = [
    { dir: -1, label: "Previous project", icon: ArrowLeft01Icon, side: "left-0" },
    { dir: 1, label: "Next project", icon: ArrowRight01Icon, side: "right-0" },
  ];

  return (
    <div
      ref={root}
      className="group/ring relative"
      onKeyDown={onKey}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false);
      }}
    >
      <div
        className="relative cursor-grab touch-pan-y select-none overflow-x-clip py-6 outline-none active:cursor-grabbing focus-visible:rounded-[24px] focus-visible:ring-1 focus-visible:ring-primary/40"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onClickCapture={swallowClick}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label={`${project.name}, project ${current + 1} of ${n}. Arrow keys turn the ring.`}
      >
        {/* the ring fades out towards the edges rather than being cut off */}
        <div className="-my-10 py-10 [mask-image:linear-gradient(90deg,transparent,black_14%,black_86%,transparent)] [perspective:1400px]">
        <div ref={stage} className="relative mx-auto aspect-[16/10] w-[76%] max-w-[440px] [transform-style:preserve-3d]">
          {projects.map((p, i) => (
            <div
              key={p.name}
              ref={(el) => (cards.current[i] = el)}
              className="ring-card absolute inset-0 [transform-style:preserve-3d] will-change-transform"
              onPointerMove={tilt}
              onPointerLeave={untilt}
            >
              <a
                href={p.live}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                data-sound="interaction.tap"
                aria-label={`Open ${p.name}`}
                onClick={(ev) => {
                  if (i !== current) {
                    ev.preventDefault();
                    touch();
                    show(i);
                  }
                }}
                className="ring-card-face relative block size-full overflow-hidden rounded-[18px] bg-surface p-1.5 shadow-card"
              >
                <img
                  src={p.image}
                  alt=""
                  width={960}
                  height={600}
                  draggable={false}
                  decoding="async"
                  loading={i < 2 || i === n - 1 ? "eager" : "lazy"}
                  className="size-full rounded-xl object-cover object-top"
                />
                <span className="pointer-events-none absolute inset-1.5 rounded-xl outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10" />
                {/* soft light that follows the pointer on the card in front */}
                <span className="ring-card-sheen pointer-events-none absolute inset-0 rounded-[18px]" />
                {/* cards round the side sink into the page */}
                <span className="ring-card-dim pointer-events-none absolute inset-0 rounded-[18px] bg-background" />
              </a>
            </div>
          ))}
        </div>
        </div>

        {arrows.map(({ dir, label, icon, side }) => (
          <Button
            key={dir}
            variant="secondary"
            size="icon"
            aria-label={label}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              touch();
              step(dir);
            }}
            className={cn(
              "absolute top-1/2 z-[200] -mt-[18px] rounded-full transition-[opacity,scale] duration-300 ease-out-strong hover:scale-105 sm:opacity-0 sm:group-hover/ring:opacity-100 sm:focus-visible:opacity-100",
              side,
            )}
          >
            <HugeiconsIcon icon={icon} size={16} />
          </Button>
        ))}
      </div>

      <div className="mx-auto mt-2 max-w-[440px] sm:w-[76%]">
        <div key={current} className="ring-caption flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span className="ring-logo flex size-11 shrink-0 items-center justify-center rounded-[13px] bg-surface shadow-card ring-1 ring-line">
              <img src={project.logo} alt="" className="size-7 object-contain" />
            </span>
            <div className="min-w-0">
              <h3 className="text-[17px] font-semibold tracking-tight">{project.name}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">{project.description}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TechRow tech={project.tech} />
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
      </div>

      <div className="mt-6 flex justify-center gap-1.5" role="tablist" aria-label="Projects">
        {projects.map((p, i) => (
          <button
            key={p.name}
            type="button"
            role="tab"
            aria-selected={i === current}
            aria-label={p.name}
            onClick={() => {
              touch();
              show(i);
            }}
            className="group/dot grid h-5 place-items-center px-0.5"
          >
            <span
              className={cn(
                "block h-1.5 rounded-full transition-[width,background-color] duration-300 ease-out-strong",
                i === current ? "w-5 bg-foreground/70" : "w-1.5 bg-foreground/15 group-hover/dot:bg-foreground/35",
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
