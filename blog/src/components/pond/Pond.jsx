import { useEffect, useRef } from "react";
import { createWater } from "./water";
import { drawFloor } from "./floor";
import { Koi } from "./koi";
import { seeded } from "./random";
import { setPondActive } from "./active";

const FISH = 9;
const SCALE = 1; // floor and fish are drawn at css pixel size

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
    const fishCanvas = document.createElement("canvas");
    const fishCtx = fishCanvas.getContext("2d");
    const rand = seeded(11);
    let w = 0;
    let h = 0;
    let fish = [];
    let card = null;
    let dark = document.documentElement.classList.contains("dark");

    const readCard = () => {
      const r = document.querySelector("[data-sheet]")?.getBoundingClientRect();
      card = r && r.width > 0 ? r : null;
    };

    const paintFloor = () => {
      drawFloor(floor, dark);
      water.setFloor(floor);
    };

    const resize = () => {
      w = innerWidth;
      h = innerHeight;
      // the water is soft, so it doesn't need every retina pixel; the sunlight
      // pass runs at half the css size
      const dpr = Math.min(devicePixelRatio || 1, 1.25);
      water.resize(Math.round(w * dpr), Math.round(h * dpr), Math.round(w / 3), Math.round(h / 3), Math.round(w / 2), Math.round(h / 2));
      floor.width = fishCanvas.width = Math.round(w * SCALE);
      floor.height = fishCanvas.height = Math.round(h * SCALE);
      readCard();
      if (!fish.length) {
        fish = Array.from({ length: FISH }, (_, i) => new Koi(rand, w, h, i));
        // start them in the margins, not hidden under the page
        fish.forEach(settle);
      }
      paintFloor();
      if (still && raf === 0 && tick > 0) frame(performance.now());
    };

    // A loop through the middle of the margin all round the page. Every fish
    // gets its own point on it, and the points drift slowly round, so the
    // fish are spread out but still wander the whole pond over time.
    const homeFor = (i, t) => {
      if (!card) return null;
      // only the part of the page that's on screen; long posts run off it
      const l = Math.max(45, card.left / 2);
      const r = Math.min(w - 45, (card.right + w) / 2);
      const tp = Math.max(45, Math.max(card.top, 0) / 2);
      const bt = Math.min(h - 45, (Math.min(card.bottom, h) + h) / 2);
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

    // only wipe where each fish was last frame, not the whole screen
    let dirty = [];
    const drawFish = () => {
      fishCtx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      if (dirty.length) for (const [x, y, bw, bh] of dirty) fishCtx.clearRect(x, y, bw, bh);
      else fishCtx.clearRect(0, 0, w, h);
      dirty = fish.map((f) => {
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
        return [x0 - m, y0 - m, x1 - x0 + m * 2, y1 - y0 + m * 2];
      });
      for (const f of fish) f.draw(fishCtx);
      water.setFish(fishCanvas);
    };

    const onWater = (e) => !e.target.closest?.("[data-sheet], a, button, input, textarea, nav");

    const onDown = (e) => {
      if (!onWater(e)) return;
      // a plop: the water is pushed down, then a little column springs back up
      const x = e.clientX / w;
      const y = e.clientY / h;
      water.drop(x, y, 0.028, 1.1);
      setTimeout(() => water.drop(x, y, 0.011, -0.55), 70);
      for (const f of fish) f.scare(e.clientX, e.clientY, 260);
      if (still) frame(performance.now());
    };

    let raf = 0;
    let prev = performance.now();
    let nextRain = prev + 1500;
    let tick = 0;
    let pending = 0;
    const SIM_STEP = 1 / 200; // the ripples run on their own clock, whatever the screen's refresh rate
    function frame(now) {
      // 60 frames a second is plenty for water; 120Hz screens skip every other one
      if (!still && now - prev < 15) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (++tick % 20 === 0) readCard();
      if (!still) {
        if (now > nextRain) {
          water.drop(rand(), rand(), 0.012 + rand() * 0.01, 0.08 + rand() * 0.1);
          nextRain = now + 1500 + rand() * 2500;
        }
        fish.forEach((f, i) => f.update(dt, now / 1000, w, h, card, fish, homeFor(i, now / 1000)));
      }
      pending = Math.min(pending + (still ? SIM_STEP * 2 : dt), SIM_STEP * 10);
      while (pending >= SIM_STEP) {
        water.step();
        pending -= SIM_STEP;
      }
      drawFish();
      water.render(now / 1000, dark);
      if (!still) raf = requestAnimationFrame(frame);
    }

    const onVisible = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !still) {
        prev = performance.now();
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

    resize();
    if (still) {
      fish.forEach((f, k) => {
        for (let i = 0; i < 30; i++) f.update(1 / 30, i / 30, w, h, card, fish, homeFor(k, 0));
      });
      frame(performance.now());
    } else raf = requestAnimationFrame(frame);

    addEventListener("resize", resize);
    addEventListener("pointerdown", onDown);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(raf);
      themeWatch.disconnect();
      removeEventListener("resize", resize);
      removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", onVisible);
      water.destroy();
      delete document.documentElement.dataset.pond;
      setPondActive(false);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 size-full" />;
}
