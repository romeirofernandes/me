import { useEffect, useRef } from "react";
import { createWater } from "./water";
import { drawFloor } from "./floor";
import { Koi } from "./koi";
import { seeded } from "./random";

const FISH = 9;
const SCALE = 0.75; // floor and fish are drawn a bit under screen resolution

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
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      water.resize(Math.round(w * dpr), Math.round(h * dpr), Math.round(w / 3), Math.round(h / 3));
      floor.width = fishCanvas.width = Math.round(w * SCALE);
      floor.height = fishCanvas.height = Math.round(h * SCALE);
      readCard();
      if (!fish.length) {
        fish = Array.from({ length: FISH }, (_, i) => new Koi(rand, w, h, i));
        // start them in the margins, not hidden under the page
        for (const f of fish) settle(f);
      }
      paintFloor();
      if (still && raf === 0 && tick > 0) frame(performance.now());
    };

    const settle = (f) => {
      if (!card) return;
      for (let tries = 0; tries < 40; tries++) {
        const { x, y } = f.head;
        const inside = x > card.left - 30 && x < card.right + 30 && y > card.top - 30 && y < card.bottom + 30;
        if (!inside) return;
        const dx = rand() * w - x;
        const dy = rand() * h - y;
        for (const p of f.points) {
          p.x += dx;
          p.y += dy;
        }
      }
    };

    const drawFish = () => {
      fishCtx.setTransform(1, 0, 0, 1, 0, 0);
      fishCtx.clearRect(0, 0, fishCanvas.width, fishCanvas.height);
      fishCtx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      for (const f of fish) f.draw(fishCtx);
      water.setFish(fishCanvas);
    };

    const onWater = (e) => !e.target.closest?.("[data-sheet], a, button, input, textarea, nav");

    const onDown = (e) => {
      if (!onWater(e)) return;
      water.drop(e.clientX / w, e.clientY / h, 0.035, 0.9);
      for (const f of fish) f.scare(e.clientX, e.clientY, 260);
      if (still) frame(performance.now());
    };

    let lastMove = 0;
    const onMove = (e) => {
      if (still || e.timeStamp - lastMove < 30 || !onWater(e)) return;
      lastMove = e.timeStamp;
      water.drop(e.clientX / w, e.clientY / h, 0.014, 0.06);
      for (const f of fish) f.scare(e.clientX, e.clientY, 70);
    };

    let raf = 0;
    let prev = performance.now();
    let nextRain = prev + 1500;
    let tick = 0;
    function frame(now) {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (++tick % 20 === 0) readCard();
      if (!still) {
        if (now > nextRain) {
          water.drop(rand(), rand(), 0.012 + rand() * 0.01, 0.08 + rand() * 0.1);
          nextRain = now + 1500 + rand() * 2500;
        }
        for (const f of fish) f.update(dt, now / 1000, w, h, card);
      }
      water.step();
      water.step();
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
      for (const f of fish) for (let i = 0; i < 30; i++) f.update(1 / 30, i / 30, w, h, card);
      frame(performance.now());
    } else raf = requestAnimationFrame(frame);

    addEventListener("resize", resize);
    addEventListener("pointerdown", onDown);
    addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(raf);
      themeWatch.disconnect();
      removeEventListener("resize", resize);
      removeEventListener("pointerdown", onDown);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisible);
      water.destroy();
      delete document.documentElement.dataset.pond;
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 size-full" />;
}
