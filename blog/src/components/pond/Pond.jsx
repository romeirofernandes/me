import { useEffect, useRef } from "react";
import { createWater } from "./water";
import { drawFloor } from "./floor";
import { Koi } from "./koi";
import { seeded } from "./random";
import { setPondActive } from "./active";

// fewer, smaller fish on phones and tablets, where the strip of water is thin
const school = (w) => (w < 640 ? { count: 5, size: 0.72 } : w < 1024 ? { count: 7, size: 0.85 } : { count: 9, size: 1 });
const SCALE = 1; // floor and fish are drawn at css pixel size
// If a machine can't keep up, the pond steps down a level rather than stutter:
// fewer water pixels first, then fish redrawn every other frame.
const LEVELS = [
  { dpr: 1.25, fishEvery: 1 },
  { dpr: 1, fishEvery: 1 },
  { dpr: 0.75, fishEvery: 2 },
  { dpr: 0.6, fishEvery: 2 },
];

/**
 * A koi pond behind the page. Click the water for a ripple; click near a
 * fish and it bolts. Everything inside the sheet keeps working as normal.
 */
export default function Pond() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const water = createWater(canvas);
    if (!water) return undefined;
    document.documentElement.dataset.pond = "";
    setPondActive(true);

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const floor = document.createElement("canvas");
    let fishCanvas = document.createElement("canvas");
    let fishCtx = fishCanvas.getContext("2d");
    const rand = seeded(11);
    let w = 0;
    let h = 0;
    let fish = [];
    let card = null;
    let dark = document.documentElement.classList.contains("dark");
    // phones and tablets start a step down: their GPUs are smaller, their pixels denser
    let level = matchMedia("(pointer: coarse)").matches ? 1 : 0;
    // with only a thin strip of water round the page (phones, tablets) the fish
    // can't swim around it, so they slip underneath and hug the screen's edges
    let tight = false;

    const readCard = () => {
      const r = document.querySelector("[data-sheet]")?.getBoundingClientRect();
      card = r && r.width > 0 ? r : null;
      tight = !card || Math.min(card.left, w - card.right) < 70;
      for (const f of fish) f.edge = tight ? 12 : 50;
    };

    const paintFloor = () => {
      drawFloor(floor, dark);
      water.setFloor(floor);
    };

    const resize = () => {
      w = innerWidth;
      // the canvas is as tall as the screen with the browser bars hidden, so
      // them sliding in and out on phones doesn't reset the water
      h = canvas.clientHeight || innerHeight;
      // the water is soft, so it doesn't need every retina pixel; the sunlight
      // pass runs at half the css size
      const dpr = Math.min(devicePixelRatio || 1, LEVELS[level].dpr);
      water.resize(Math.round(w * dpr), Math.round(h * dpr), Math.round(w / 3), Math.round(h / 3), Math.round(w / 2), Math.round(h / 2));
      floor.width = fishCanvas.width = Math.round(w * SCALE);
      floor.height = fishCanvas.height = Math.round(h * SCALE);
      fresh = true;
      if (!fish.length) {
        const { count, size } = school(w);
        fish = Array.from({ length: count }, (_, i) => new Koi(rand, w, h, i, size));
        readCard();
        // start them in the margins, not hidden under the page
        fish.forEach(settle);
      } else readCard();
      paintFloor();
      if (still && raf === 0 && tick > 0) frame(performance.now());
    };

    // A loop through the middle of the margin all round the page. Every fish
    // gets its own point on it, and the points drift slowly round, so the
    // fish are spread out but still wander the whole pond over time.
    const homeFor = (i, t) => {
      if (!card) return null;
      // only the part of the page that's on screen; long posts run off it
      const l = tight ? 20 : Math.max(45, card.left / 2);
      const r = tight ? w - 20 : Math.min(w - 45, (card.right + w) / 2);
      const tp = tight ? 20 : Math.max(45, Math.max(card.top, 0) / 2);
      const bt = tight ? h - 20 : Math.min(h - 45, (Math.min(card.bottom, h) + h) / 2);
      const loop = 2 * (r - l + bt - tp);
      let s = (((i + 0.5) / fish.length + t * 0.004) % 1) * loop;
      if (s < r - l) return { x: l + s, y: tp };
      s -= r - l;
      if (s < bt - tp) return { x: r, y: tp + s };
      s -= bt - tp;
      if (s < r - l) return { x: r - s, y: bt };
      s -= r - l;
      return { x: l, y: bt - s };
    };

    // start every fish at its spot rather than wherever the dice landed
    const settle = (f, i) => {
      const home = homeFor(i, 0);
      if (!home) return;
      const dx = home.x - f.head.x;
      const dy = home.y - f.head.y;
      for (const p of f.points) {
        p.x += dx;
        p.y += dy;
      }
    };

    // Only wipe where each fish was last frame, then redraw. Handing the whole
    // fish layer to the GPU is nearly free in Chrome but slow in Safari, so the
    // first frames are timed; if it's slow, the layer moves to main memory and
    // only the patches round each fish are sent.
    let boxes = [];
    let fresh = true;
    let patches = false;
    let uploads = [];
    const switchToPatches = () => {
      const next = document.createElement("canvas");
      next.width = fishCanvas.width;
      next.height = fishCanvas.height;
      fishCanvas = next;
      fishCtx = next.getContext("2d", { willReadFrequently: true });
      patches = true;
      fresh = true;
    };
    const boxOf = (f) => {
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (const p of f.disp) {
        x0 = Math.min(x0, p.x);
        y0 = Math.min(y0, p.y);
        x1 = Math.max(x1, p.x);
        y1 = Math.max(y1, p.y);
      }
      const m = f.length * 0.5 + 16;
      return [x0 - m, y0 - m, x1 + m, y1 + m];
    };
    const drawFish = () => {
      const cw = fishCanvas.width;
      const ch = fishCanvas.height;
      fishCtx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      if (fresh) fishCtx.clearRect(0, 0, w, h);
      else for (const [x0, y0, x1, y1] of boxes) fishCtx.clearRect(x0, y0, x1 - x0, y1 - y0);
      const next = fish.map(boxOf);
      for (const f of fish) f.draw(fishCtx);
      if (fresh || !patches) {
        const t0 = performance.now();
        water.setFish(fishCanvas);
        fresh = false;
        if (!patches && uploads.length < 30) {
          uploads.push(performance.now() - t0);
          if (uploads.length === 30 && uploads.sort((x, y) => x - y)[15] > 1.5) switchToPatches();
        }
      } else {
        next.forEach((b, i) => {
          const a = boxes[i] || b;
          const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) * SCALE));
          const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) * SCALE));
          const x1 = Math.min(cw, Math.ceil(Math.max(a[2], b[2]) * SCALE));
          const y1 = Math.min(ch, Math.ceil(Math.max(a[3], b[3]) * SCALE));
          if (x1 > x0 && y1 > y0) water.patchFish(x0, y0, fishCtx.getImageData(x0, y0, x1 - x0, y1 - y0));
        });
      }
      boxes = next;
    };

    const onWater = (e) => !e.target.closest?.("[data-sheet], a, button, input, textarea, nav");

    const onDown = (e) => {
      if (!onWater(e)) return;
      // a plop: the water is pushed down, then a little column springs back up
      const x = e.clientX / w;
      const y = e.clientY / h;
      water.drop(x, y, 0.011, 0.32);
      setTimeout(() => water.drop(x, y, 0.005, -0.15), 60);
      for (const f of fish) f.scare(e.clientX, e.clientY, 260);
      if (still) frame(performance.now());
    };

    // every couple of seconds, check the frame rate and step down if it's poor
    let spent = 0;
    let counted = 0;
    const watchSpeed = (dt) => {
      // ignore the first second and a half: the page itself is still loading
      if (still || tick < 90 || level === LEVELS.length - 1) return;
      spent += dt;
      if (++counted < 120) return;
      if (spent / counted > 0.021) {
        level++;
        resize();
      }
      spent = 0;
      counted = 0;
    };
    const resetSpeed = () => {
      spent = 0;
      counted = 0;
    };

    let raf = 0;
    let prev = performance.now();
    let nextRain = prev + 1500;
    let tick = 0;
    let pending = 0;
    const SIM_STEP = 1 / 120; // the ripples run on their own clock, whatever the screen's refresh rate; fewer steps, slower rings
    function frame(now) {
      // 60 frames a second is plenty for water; 120Hz screens skip every other one
      if (!still && now - prev < 15) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (++tick % 20 === 0) readCard();
      watchSpeed(dt);
      if (!still) {
        if (now > nextRain) {
          water.drop(rand(), rand(), 0.012 + rand() * 0.01, 0.08 + rand() * 0.1);
          nextRain = now + 1500 + rand() * 2500;
        }
        fish.forEach((f, i) => f.update(dt, now / 1000, w, h, tight ? null : card, fish, homeFor(i, now / 1000)));
      }
      pending = Math.min(pending + (still ? SIM_STEP * 2 : dt), SIM_STEP * 10);
      while (pending >= SIM_STEP) {
        water.step();
        pending -= SIM_STEP;
      }
      if (tick % LEVELS[level].fishEvery === 0 || still) drawFish();
      water.render(now / 1000, dark);
      if (!still) raf = requestAnimationFrame(frame);
    }

    const onVisible = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !still) {
        prev = performance.now();
        resetSpeed();
        raf = requestAnimationFrame(frame);
      }
    };

    const themeWatch = new MutationObserver(() => {
      const next = document.documentElement.classList.contains("dark");
      if (next === dark) return;
      dark = next;
      paintFloor();
      if (still) frame(performance.now());
    });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    // phones fire a resize whenever the address bar slides; only redo the
    // water when the screen really changed size
    const onResize = () => {
      if (innerWidth === w && (canvas.clientHeight || innerHeight) === h) readCard();
      else resize();
    };

    resize();
    if (still) {
      fish.forEach((f, k) => {
        for (let i = 0; i < 30; i++) f.update(1 / 30, i / 30, w, h, tight ? null : card, fish, homeFor(k, 0));
      });
      frame(performance.now());
    } else raf = requestAnimationFrame(frame);

    addEventListener("resize", onResize);
    addEventListener("pointerdown", onDown);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(raf);
      themeWatch.disconnect();
      removeEventListener("resize", onResize);
      removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", onVisible);
      water.destroy();
      delete document.documentElement.dataset.pond;
      setPondActive(false);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh w-full" />;
}
