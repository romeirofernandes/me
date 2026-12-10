import { useEffect, useRef } from "react";
import { createWater } from "./water";
import { drawFloor } from "./floor";
import { Koi } from "./koi";
import { LilyPad } from "./lily";
import { seeded } from "./random";
import { setPondActive } from "./active";

// fewer, smaller fish on phones and tablets, where the strip of water is thin
const school = (w) => (w < 640 ? { count: 5, size: 0.72 } : w < 1024 ? { count: 7, size: 0.85 } : { count: 9, size: 1 });
const SCALE = 1; // floor and fish are drawn at css pixel size
// How deep each fish swims, 0 just under the surface to 1 down by the floor.
// Past halfway they're drawn on the deep layer, which the water blurs and fogs.
const DEPTHS = [0.12, 0.82, 0.3, 0.95, 0.05, 0.68, 0.42, 0.88, 0.2];
const DEEP = 0.55;
const WATER = { light: "#04545a", dark: "#021417" };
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
    if (!water) {
      // no WebGL2 after all: back to the plain page
      delete document.documentElement.dataset.pond;
      setPondActive(false);
      return undefined;
    }
    document.documentElement.dataset.pond = "";
    setPondActive(true);

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const floor = document.createElement("canvas");
    // two layers: fish near the surface (and the lily pads), and fish deep down
    let layers = [0, 1].map(() => {
      const canvas = document.createElement("canvas");
      return { canvas, ctx: canvas.getContext("2d"), boxes: [] };
    });
    const rand = seeded(11);
    let w = 0;
    let h = 0;
    let fish = [];
    let pads = [];
    let card = null;
    // the water looks the same in both themes: only the page goes dark
    const dark = false;
    // phones and tablets start a step down: their GPUs are smaller, their pixels denser
    // software rendering starts on the lightest setting, built-in Intel
    // graphics a step down; the frame-rate check below takes it from there
    let level = water.gpu === "soft" ? LEVELS.length - 1 : water.gpu === "weak" || matchMedia("(pointer: coarse)").matches ? 1 : 0;
    // with only a thin strip of water round the page (phones, tablets) the fish
    // can't swim around it, so they slip underneath and hug the screen's edges
    let tight = false;

    const readCard = () => {
      const r = document.querySelector("[data-sheet]")?.getBoundingClientRect();
      card = r && r.width > 0 ? r : null;
      tight = !card || Math.min(card.left, w - card.right) < 70;
      for (const f of fish) f.edge = tight ? 12 : 50;
      water.setSheet(card, w, h);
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
      floor.width = Math.round(w * SCALE);
      floor.height = Math.round(h * SCALE);
      for (const layer of layers) {
        layer.canvas.width = floor.width;
        layer.canvas.height = floor.height;
      }
      fresh = true;
      if (!fish.length) {
        const { count, size } = school(w);
        fish = Array.from({ length: count }, (_, i) => {
          const depth = DEPTHS[i % DEPTHS.length];
          // further down looks smaller and swims a touch slower
          const f = new Koi(rand, w, h, i, size * (1 - depth * 0.26));
          f.depth = depth;
          f.layer = depth > DEEP ? 1 : 0;
          return f;
        });
        // a few lily pads drift in the wider margins
        if (w >= 1024) pads = [0, 1, 2].map((i) => new LilyPad(rand, 1, i === 1));
        readCard();
        // start them in the margins, not hidden under the page
        fish.forEach(settle);
        pads.forEach((pad, i) => {
          const home = padHome(i, 0);
          if (home) pad.place(home.x, home.y);
        });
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

    // lily pads keep to their own spots on the same loop, between the fish
    const padHome = (i, t) => {
      if (!card || tight) return null;
      const spots = [0.06, 0.4, 0.71];
      const l = Math.max(45, card.left / 2);
      const r = Math.min(w - 45, (card.right + w) / 2);
      const tp = Math.max(45, Math.max(card.top, 0) / 2);
      const bt = Math.min(h - 45, (Math.min(card.bottom, h) + h) / 2);
      const loop = 2 * (r - l + bt - tp);
      let s = ((spots[i] + t * 0.0012) % 1) * loop;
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
    let fresh = true;
    let patches = false;
    let uploads = [];
    const switchToPatches = () => {
      layers = layers.map(({ canvas: old }) => {
        const canvas = document.createElement("canvas");
        canvas.width = old.width;
        canvas.height = old.height;
        return { canvas, ctx: canvas.getContext("2d", { willReadFrequently: true }), boxes: [] };
      });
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
      const tone = dark ? WATER.dark : WATER.light;
      let uploadTime = 0;
      layers.forEach((layer, k) => {
        const { canvas: lc, ctx } = layer;
        const cw = lc.width;
        const ch = lc.height;
        // fish first, then the pads on top: the fish slip underneath them
        const things = k === 0 ? [...fish.filter((f) => f.layer === 0), ...pads] : fish.filter((f) => f.layer === 1);
        ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
        if (fresh) ctx.clearRect(0, 0, w, h);
        else for (const [x0, y0, x1, y1] of layer.boxes) ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
        const next = things.map(boxOf);
        for (const f of things) {
          if (f instanceof LilyPad) f.draw(ctx, dark);
          // within a layer, the deeper ones still fade a little more
          else f.draw(ctx, k === 1 ? (f.depth - DEEP) * 0.5 : f.depth * 0.35, tone);
        }
        if (fresh || !patches) {
          const t0 = performance.now();
          water.setFish(k, lc);
          uploadTime += performance.now() - t0;
        }
        else {
          next.forEach((nb, i) => {
            const a = layer.boxes[i] || nb;
            const x0 = Math.max(0, Math.floor(Math.min(a[0], nb[0]) * SCALE));
            const y0 = Math.max(0, Math.floor(Math.min(a[1], nb[1]) * SCALE));
            const x1 = Math.min(cw, Math.ceil(Math.max(a[2], nb[2]) * SCALE));
            const y1 = Math.min(ch, Math.ceil(Math.max(a[3], nb[3]) * SCALE));
            if (x1 > x0 && y1 > y0) water.patchFish(k, x0, y0, ctx.getImageData(x0, y0, x1 - x0, y1 - y0));
          });
        }
        layer.boxes = next;
      });
      if (!patches && !fresh && uploads.length < 30) {
        uploads.push(uploadTime);
        if (uploads.length === 30 && uploads.sort((x, y) => x - y)[15] > 3) switchToPatches();
      }
      fresh = false;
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
      for (const pad of pads) pad.scare(e.clientX, e.clientY, 220);
      if (still) frame(performance.now());
    };

    // every half second, check the frame rate and step down if it's poor.
    // This goes by the clock, not by frames: on a weak GPU running at 20fps,
    // counting frames meant several seconds of stutter before each step down.
    // Really slow, and it drops two steps at once.
    const born = performance.now();
    let spent = 0;
    let counted = 0;
    const watchSpeed = (dt) => {
      // ignore the first second: the page itself is still loading
      if (still || level === LEVELS.length - 1 || performance.now() - born < 1000) return;
      spent += dt;
      counted++;
      if (spent < 0.5) return;
      const each = spent / counted;
      if (each > 0.021) {
        level = Math.min(LEVELS.length - 1, level + (each > 0.04 ? 2 : 1));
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
        pads.forEach((pad, i) => pad.update(dt, now / 1000, padHome(i, now / 1000), card));
      }
      pending = Math.min(pending + (still ? SIM_STEP * 2 : dt), SIM_STEP * 10);
      while (pending >= SIM_STEP) {
        water.step();
        pending -= SIM_STEP;
      }
      if (tick % LEVELS[level].fishEvery === 0 || still) drawFish();
      water.render(now / 1000, dark);
      // the water fades in over its own colour once it has something to show
      if (tick === 2) canvas.style.opacity = "1";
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
      removeEventListener("resize", onResize);
      removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", onVisible);
      water.destroy();
      delete document.documentElement.dataset.pond;
      setPondActive(false);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh w-full opacity-0 transition-opacity duration-700" />;
}
