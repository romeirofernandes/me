import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion as Motion, useInView, useReducedMotion } from "motion/react";
import { useSound } from "@/components/sound/SoundProvider";
import { BONSAI, BUTTERFLY, CAT, FISH_LEFT, FISH_RIGHT, FLOWERS } from "./sprites";
import { cn } from "@/lib/utils";

const ART =
  "font-mono leading-[1.15] whitespace-pre select-none text-faint-foreground/80 transition-colors duration-500 ease-out hover:text-primary";

/** Runs `step(dt, t)` every frame while `active`. */
function useFrame(active, step) {
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    if (!active) return;
    let raf;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      stepRef.current(dt, now / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}

/** Swaps between frames on an interval while `active`. */
function useTicker(active, ms) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setTick((value) => value + 1), ms);
    return () => clearInterval(id);
  }, [active, ms]);
  return tick;
}

function useLive(ref) {
  const inView = useInView(ref, { margin: "200px 0px" });
  const reduced = useReducedMotion();
  return inView && !reduced;
}

/* ---------------------------------------------------------------- */
/* Fish: drifts back and forth; darts off when you hover, blows      */
/* bubbles when you click.                                           */
/* ---------------------------------------------------------------- */

function Fish() {
  const boxRef = useRef(null);
  const fishRef = useRef(null);
  const live = useLive(boxRef);
  const play = useSound();
  const motion = useRef({ x: 0, dir: 1, speed: 14, boost: 0 });
  const [facing, setFacing] = useState(1);
  const [bubbles, setBubbles] = useState([]);

  useFrame(live, (dt, t) => {
    const box = boxRef.current;
    const fish = fishRef.current;
    if (!box || !fish) return;
    const m = motion.current;
    const max = Math.max(0, box.clientWidth - fish.offsetWidth);
    m.boost = Math.max(0, m.boost - dt * 1.6);
    m.x += m.dir * m.speed * (1 + m.boost * 6) * dt;
    if (m.x <= 0 || m.x >= max) {
      m.x = Math.min(max, Math.max(0, m.x));
      m.dir *= -1;
      setFacing(m.dir);
    }
    fish.style.transform = `translate(${m.x}px, ${Math.sin(t * 1.4) * 4}px)`;
  });

  const dart = () => {
    const m = motion.current;
    if (m.boost > 0.3) return;
    m.boost = 1;
  };

  const blow = () => {
    play("interaction.subtle");
    const m = motion.current;
    const width = fishRef.current?.offsetWidth ?? 120;
    const mouth = m.dir > 0 ? m.x + width : m.x;
    const id = Date.now();
    setBubbles((list) => [
      ...list,
      ...[0, 1, 2, 3].map((i) => ({ id: `${id}-${i}`, x: mouth + (Math.random() - 0.5) * 14, char: "°o.O"[i], delay: i * 0.12 })),
    ]);
  };

  return (
    <div ref={boxRef} className="relative h-28 w-full">
      <AnimatePresence>
        {bubbles.map((bubble) => (
          <Motion.span
            key={bubble.id}
            className="absolute top-10 font-mono text-[11px] text-primary/70"
            style={{ left: bubble.x }}
            initial={{ opacity: 0, y: 0, scale: 0.6 }}
            animate={{ opacity: [0, 1, 0], y: -70, scale: 1, x: [0, 4, -3, 2] }}
            transition={{ duration: 1.6, delay: bubble.delay, ease: "easeOut" }}
            onAnimationComplete={() => setBubbles((list) => list.filter((b) => b.id !== bubble.id))}
          >
            {bubble.char}
          </Motion.span>
        ))}
      </AnimatePresence>
      <pre
        ref={fishRef}
        onPointerEnter={dart}
        onClick={blow}
        className={cn(ART, "pointer-events-auto absolute top-8 left-0 w-max cursor-pointer text-[10px]")}
      >
        {(facing > 0 ? FISH_RIGHT : FISH_LEFT).join("\n")}
      </pre>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* A little school of ><> that scatters when you get close.          */
/* ---------------------------------------------------------------- */

const SCHOOL = [
  { row: 0, speed: 18, offset: 0.1 },
  { row: 1, speed: 26, offset: 0.55 },
  { row: 2, speed: 14, offset: 0.3 },
  { row: 3, speed: 22, offset: 0.8 },
  { row: 4, speed: 17, offset: 0.45 },
];

function School() {
  const boxRef = useRef(null);
  const fishRefs = useRef([]);
  const live = useLive(boxRef);
  const state = useRef(SCHOOL.map((fish) => ({ x: fish.offset, dir: fish.row % 2 ? -1 : 1, boost: 0 })));

  useFrame(live, (dt) => {
    const width = boxRef.current?.clientWidth ?? 200;
    state.current.forEach((fish, i) => {
      const el = fishRefs.current[i];
      if (!el) return;
      fish.boost = Math.max(0, fish.boost - dt * 1.2);
      const max = width - el.offsetWidth;
      fish.x += (fish.dir * SCHOOL[i].speed * (1 + fish.boost * 5) * dt) / Math.max(1, max);
      if (fish.x <= 0 || fish.x >= 1) {
        fish.x = Math.min(1, Math.max(0, fish.x));
        fish.dir *= -1;
      }
      el.textContent = fish.dir > 0 ? "><>" : "<><";
      el.style.transform = `translateX(${fish.x * max}px)`;
    });
  });

  const scatter = () => {
    for (const fish of state.current) {
      fish.boost = 1;
      if (Math.random() > 0.5) fish.dir *= -1;
    }
  };

  return (
    <div ref={boxRef} onPointerEnter={scatter} className="pointer-events-auto relative flex h-32 w-full flex-col justify-center gap-2.5">
      {SCHOOL.map((fish, i) => (
        <span
          key={fish.row}
          ref={(el) => (fishRefs.current[i] = el)}
          className={cn(ART, "block w-max text-[12px]")}
          style={{ marginLeft: fish.row % 2 ? 12 : 0 }}
        >
          {"><>"}
        </span>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Sleeping cat. Hover and it stirs, click and it wakes up.          */
/* ---------------------------------------------------------------- */

const Z_FRAMES = ["z    ", "zz   ", "zzZ  ", "zzZZ ", "zzZZz", "     "];

function Cat() {
  const ref = useRef(null);
  const live = useLive(ref);
  const play = useSound();
  const [awake, setAwake] = useState(false);
  const tick = useTicker(live && !awake, 700);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const wake = () => {
    play("interaction.tap");
    setAwake(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAwake(false), 2200);
  };

  const lines = awake ? CAT.awake : CAT.sleeping;
  const prefix = awake ? "  !? " : Z_FRAMES[tick % Z_FRAMES.length];

  return (
    <pre ref={ref} onClick={wake} className={cn(ART, "pointer-events-auto w-max cursor-pointer text-[10px]")}>
      {[prefix + lines[0].slice(5), ...lines.slice(1)].join("\n")}
      {awake && <span className="mt-1 block pl-14 text-primary">mrrp.</span>}
    </pre>
  );
}

/* ---------------------------------------------------------------- */
/* Butterfly that wanders around and flutters off from the cursor.   */
/* ---------------------------------------------------------------- */

function Butterfly() {
  const boxRef = useRef(null);
  const flyRef = useRef(null);
  const live = useLive(boxRef);
  const tick = useTicker(live, 160);
  const pos = useRef({ x: 40, y: 50, vx: 10, vy: 0, flee: 0, seed: Math.random() * 100 });

  useFrame(live, (dt, t) => {
    const box = boxRef.current;
    const fly = flyRef.current;
    if (!box || !fly) return;
    const p = pos.current;
    const w = box.clientWidth - fly.offsetWidth;
    const h = box.clientHeight - fly.offsetHeight;
    p.flee = Math.max(0, p.flee - dt);
    // Wander with a lazy, slowly rotating heading.
    const heading = Math.sin(t * 0.37 + p.seed) * Math.PI + Math.sin(t * 0.9 + p.seed) * 0.6;
    const speed = 22 + p.flee * 120;
    p.vx += (Math.cos(heading) * speed - p.vx) * dt * 2;
    p.vy += (Math.sin(heading) * speed * 0.6 - p.vy) * dt * 2;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < 0 || p.x > w) p.vx *= -1;
    if (p.y < 0 || p.y > h) p.vy *= -1;
    p.x = Math.min(w, Math.max(0, p.x));
    p.y = Math.min(h, Math.max(0, p.y));
    fly.style.transform = `translate(${p.x}px, ${p.y + Math.sin(t * 6) * 2}px)`;
  });

  const flee = () => {
    const p = pos.current;
    p.flee = 1;
    p.vx = (Math.random() > 0.5 ? 1 : -1) * 90;
    p.vy = -60;
  };

  return (
    <div ref={boxRef} className="relative h-40 w-full">
      <span
        ref={flyRef}
        onPointerEnter={flee}
        className={cn(ART, "pointer-events-auto absolute top-0 left-0 block w-max cursor-default p-2 text-[15px]")}
      >
        {BUTTERFLY[tick % 2]}
      </span>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Flowers sway in the breeze; click and they bloom.                 */
/* ---------------------------------------------------------------- */

function Flowers() {
  const ref = useRef(null);
  const live = useLive(ref);
  const play = useSound();
  const [hovered, setHovered] = useState(false);
  const [bloom, setBloom] = useState(false);
  const tick = useTicker(live, hovered ? 380 : 1400);

  const frame = (tick % 2 ? FLOWERS.sway : FLOWERS.still).map((line) =>
    bloom ? line.replaceAll("@", "*").replaceAll("(_)", "(o)").replaceAll("wWw", "WwW") : line,
  );

  return (
    <pre
      ref={ref}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onClick={() => {
        play("interaction.subtle");
        setBloom((value) => !value);
      }}
      className={cn(ART, "pointer-events-auto w-max cursor-pointer text-[11px]", bloom && "text-primary/80")}
    >
      {frame.join("\n")}
    </pre>
  );
}

/* ---------------------------------------------------------------- */
/* Bonsai. Leaves rustle on hover; click and a few drift down.       */
/* ---------------------------------------------------------------- */

const LEAVES = ["&", "%", "@", "&", "&"];

function Bonsai() {
  const ref = useRef(null);
  const live = useLive(ref);
  const play = useSound();
  const [hovered, setHovered] = useState(false);
  const [falling, setFalling] = useState([]);
  const tick = useTicker(live && hovered, 140);

  const rustle = useCallback(
    (line, row) =>
      row > 6 || !hovered
        ? line
        : [...line].map((char, col) => (char === "&" && (col * 7 + row * 3 + tick) % 5 === 0 ? LEAVES[(col + tick) % LEAVES.length] : char)).join(""),
    [hovered, tick],
  );

  const drop = () => {
    play("interaction.subtle");
    const id = Date.now();
    setFalling((list) => [
      ...list,
      ...Array.from({ length: 5 }, (_, i) => ({
        id: `${id}-${i}`,
        x: 20 + Math.random() * 150,
        y: Math.random() * 60,
        drift: (Math.random() - 0.5) * 40,
        delay: i * 0.1,
      })),
    ]);
  };

  return (
    <div className="relative">
      <pre
        ref={ref}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onClick={drop}
        className={cn(ART, "pointer-events-auto w-max cursor-pointer text-[10px]")}
      >
        {BONSAI.map(rustle).join("\n")}
      </pre>
      <AnimatePresence>
        {falling.map((leaf) => (
          <Motion.span
            key={leaf.id}
            className="pointer-events-none absolute font-mono text-[10px] text-primary/70"
            style={{ left: leaf.x, top: leaf.y }}
            initial={{ opacity: 0, y: 0, rotate: 0 }}
            animate={{ opacity: [0, 1, 1, 0], y: 150, x: [0, leaf.drift, -leaf.drift / 2, leaf.drift], rotate: 180 }}
            transition={{ duration: 2.4, delay: leaf.delay, ease: "easeIn" }}
            onAnimationComplete={() => setFalling((list) => list.filter((l) => l.id !== leaf.id))}
          >
            &
          </Motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------------------------------------------------------------- */

function Gutter({ side, children }) {
  return (
    <div
      className={cn("absolute inset-y-0 w-[calc(50%-21rem)] px-6", side === "left" ? "left-0" : "right-0")}
    >
      {children}
    </div>
  );
}

function Placed({ top, align = "center", children }) {
  return (
    <div
      className={cn("absolute inset-x-6 flex", align === "center" ? "justify-center" : align === "start" ? "justify-start" : "justify-end")}
      style={{ top }}
    >
      {children}
    </div>
  );
}

/**
 * Little ASCII things living in the empty space either side of the column.
 * Only shown when there's actually room for them.
 */
export function GutterArt() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden min-[1180px]:block">
      <Gutter side="left">
        <Placed top={700}><Fish /></Placed>
        <Placed top={1650}><Cat /></Placed>
        <Placed top={2550}><Butterfly /></Placed>
        <Placed top={3500}><School /></Placed>
      </Gutter>
      <Gutter side="right">
        <Placed top={1050}><Flowers /></Placed>
        <Placed top={2050}><Bonsai /></Placed>
        <Placed top={3050}><School /></Placed>
        <Placed top={4000}><Flowers /></Placed>
      </Gutter>
    </div>
  );
}
