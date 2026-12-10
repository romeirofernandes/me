import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { seeded } from "./random";
import { canvasFor, paintGrit, paintStone, palette, run } from "./stones";

let seen = false; // the stones settle in once per visit, not on every page

// light or dark, following the class on <html>
const subscribeTheme = (cb) => {
  const watch = new MutationObserver(cb);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => watch.disconnect();
};
const useDark = () => useSyncExternalStore(subscribeTheme, () => document.documentElement.classList.contains("dark"), () => false);

function useSize(ref) {
  const [size, setSize] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const read = () => {
      const { width, height } = el.getBoundingClientRect();
      const w = Math.round(width);
      const h = Math.round(height);
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

/**
 * A ring of river stones in place of the stitched outline, for when the sheet
 * sits in the pond. The stones are painted once: the corners and the top and
 * bottom edges onto two canvases, the long sides onto a short strip that
 * repeats. So a tall page scrolls without anything being redrawn, and the
 * stones never shuffle when the page grows.
 */
export function PebbleRim({ radius = 18, scale: base = 1, responsive = false, className = "z-10" }) {
  const ref = useRef(null);
  const top = useRef(null);
  const bottom = useRef(null);
  const size = useSize(ref);
  // the stones are painted a frame after the page, so painting them never
  // holds back the words
  const [painted, setPainted] = useState(seen);
  useEffect(() => {
    if (painted) return undefined;
    const id = requestAnimationFrame(() => setPainted(true));
    return () => cancelAnimationFrame(id);
  }, [painted]);
  // the ring sits in the water, which is sunlit in both themes
  const dark = false;
  const [animate] = useState(() => !seen);

  // phones and tablets have a thinner strip of water round the page, so smaller stones
  const s = responsive && size ? base * (size.w < 600 ? 0.7 : size.w < 960 ? 0.85 : 1) : base;
  const R = radius;
  const pad = Math.ceil(30 * s); // room round the line for stones, strays and shadows
  const reach = Math.ceil(50 * s); // how far the corner pieces run down the sides

  const sides = useMemo(() => ({ left: side(101, s), right: side(202, s) }), [s]);
  const tiles = useMemo(
    () => (painted ? { left: tile(sides.left, -1, pad, s, dark), right: tile(sides.right, 1, pad, s, dark) } : null),
    [painted, sides, pad, s, dark],
  );

  useLayoutEffect(() => {
    seen = true;
  }, []);

  // the top piece only changes with the width; the bottom one with the height too
  const w = size?.w ?? 0;
  const h = size?.h ?? 0;
  useLayoutEffect(() => {
    if (w && painted) paintEnd(top.current, "top", w, h, R, s, pad, reach, sides, dark);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the top end doesn't care how tall the page is
  }, [w, R, s, pad, reach, sides, dark, painted]);
  useLayoutEffect(() => {
    if (w && painted) paintEnd(bottom.current, "bottom", w, h, R, s, pad, reach, sides, dark);
  }, [w, h, R, s, pad, reach, sides, dark, painted]);

  const settle = (delay) => (animate ? { className: "rim-in", style: { animationDelay: `${delay}ms` } } : { style: {} });
  const strip = (which, delay) => {
    const t = settle(delay);
    return (
      <div
        className={`absolute ${t.className ?? ""}`}
        style={{
          ...t.style,
          [which]: -pad,
          top: R,
          bottom: R,
          width: pad * 2,
          backgroundImage: `url(${tiles[which].url})`,
          backgroundSize: `${pad * 2}px ${tiles[which].length}px`,
          backgroundRepeat: "repeat-y",
        }}
      />
    );
  };
  const end = (canvasRef, where, delay) => {
    const t = settle(delay);
    return <canvas ref={canvasRef} className={`absolute ${t.className ?? ""}`} style={{ ...t.style, left: -pad, [where]: -pad, width: w + pad * 2, height: R + reach + pad }} />;
  };

  return (
    <div ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`}>
      {size && painted ? (
        <>
          {strip("left", 180)}
          {strip("right", 180)}
          {end(top, "top", 60)}
          {end(bottom, "bottom", 320)}
        </>
      ) : null}
    </div>
  );
}

// One long side: a seamless run of stones, sizes as on the rest of the rim.
function side(seed, s) {
  const { stones, length } = run(
    seed,
    420,
    (r) => (8.5 + r() * 7 + (r() < 0.2 ? 4 : 0)) * s,
    (r) => (4 - r() * 1.5) * s,
    (r) => (r() * 2.5 - 0.5) * s,
  );
  // now and then a small pebble washed up just outside
  const rand = seeded(seed + 7);
  const strays = [];
  for (const st of stones) {
    if (rand() > 0.3) continue;
    const b = (2.4 + rand() * 2.6) * s;
    strays.push({ at: st.at + (rand() - 0.5) * st.a * 1.6, a: b * 1.25, b, across: st.b + 3 * s + b, tilt: rand() * Math.PI, seed: Math.floor(rand() * 2 ** 31) });
  }
  return { stones: [...stones, ...strays], length, seed };
}

// A side's stone, at `y` down the sheet, on the edge at x = edge, pushed outwards by `dir`.
const onSide = (st, edge, dir, y) => ({ x: edge + dir * st.across, y, a: st.a, b: st.b, angle: Math.PI / 2 + st.tilt, seed: st.seed });

function tile(run_, dir, pad, s, dark) {
  const pal = palette(dark);
  const canvas = document.createElement("canvas");
  const { ctx, dpr } = canvasFor(canvas, pad * 2, run_.length);
  const T = run_.length;
  const line = pad + dir * 2 * s; // the bed sits just outside the sheet's edge
  ctx.fillStyle = pal.bed;
  ctx.fillRect(line - 5.5 * s, 0, 11 * s, T);
  const rand = seeded(run_.seed + 3);
  const grit = [];
  for (let i = 0; i < T / 2.2; i++) grit.push([line + (rand() - 0.5) * 9 * s, rand() * T, s]);
  paintGrit(ctx, pal, rand, grit);
  // each stone three times, so the ones crossing the ends wrap round
  for (const st of run_.stones) for (const k of [-1, 0, 1]) paintStone(ctx, onSide(st, pad, dir, st.at + k * T), pal, dpr);
  return { url: canvas.toDataURL(), length: T };
}

// The stones along one stretch, from its middle outwards and mirrored, with
// one more right on each end (if `ends`) so stretches lock together with no gaps.
function pack(len, seed, s, ends = true) {
  const rand = seeded(seed);
  const half = [];
  let reach = 0;
  for (let i = 0; ; i++) {
    const a = (8.5 + rand() * 7 + (rand() < 0.2 ? 4 : 0)) * s;
    const at = i === 0 ? 0 : reach + a;
    if (i > 0 && at > len / 2) {
      if (ends && reach < len / 2 + 2 * s) half.push({ at: len / 2, a });
      break;
    }
    half.push({ at, a });
    reach = at + a - 4 * s + rand() * 1.5 * s;
  }
  const out = [];
  for (const st of half) {
    for (const sign of st.at === 0 ? [1] : [1, -1]) {
      out.push({
        along: Math.min(len, Math.max(0, len / 2 + st.at * sign)),
        a: st.a,
        b: st.a * (0.62 + rand() * 0.24),
        drift: (rand() * 2.5 - 0.5) * s,
        tilt: (rand() - 0.5) * 0.35,
        stray: rand() < 0.3 ? (2.4 + rand() * 2.6) * s : 0,
        shift: rand() - 0.5,
        seed: Math.floor(rand() * 2 ** 31),
      });
    }
  }
  return out;
}

const straight = (x, y, dx, dy, len) => ({ len, at: (t) => ({ x: x + dx * t, y: y + dy * t, angle: Math.atan2(dy, dx), out: [dy, -dx] }) });
const arc = (cx, cy, r, start) => ({
  len: (Math.PI / 2) * r,
  at: (t) => {
    const a = start + t / Math.max(r, 1e-3);
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, angle: a + Math.PI / 2, out: [Math.cos(a), Math.sin(a)] };
  },
});

// The top or bottom of the ring: its corners and straight edge, plus the
// first stones of each side, painted exactly as the side strips paint them so
// the strips' cut-off ends are covered by whole stones.
function paintEnd(canvas, which, w, h, R, s, pad, reach, sides, dark) {
  const pal = palette(dark);
  const height = R + reach + pad;
  const { ctx, dpr } = canvasFor(canvas, w + pad * 2, height);
  const isTop = which === "top";
  // sheet coordinates: this canvas starts `pad` left of the sheet, and at its top or bottom
  const y0 = isTop ? -pad : h + pad - height;
  ctx.translate(pad, -y0);

  const parts = isTop
    ? [arc(R, R, R, Math.PI), straight(R, 0, 1, 0, w - 2 * R), arc(w - R, R, R, -Math.PI / 2)]
    : [arc(w - R, h - R, R, 0), straight(w - R, h, -1, 0, w - 2 * R), arc(R, h - R, R, Math.PI / 2)];
  const seeds = isTop ? [3, 1, 4] : [5, 11, 6];

  // the gravel bed, a little outside the sheet's edge
  const o = 2 * s;
  // the bed runs only a little way down the sides: the strips carry it on, and
  // anything further would be painted over their stones
  const tail = 14 * s;
  const far = isTop ? R + tail : h - R - tail;
  ctx.strokeStyle = pal.bed;
  ctx.lineWidth = 11 * s;
  ctx.beginPath();
  if (isTop) {
    ctx.moveTo(-o, far);
    ctx.arc(R, R, R + o, Math.PI, Math.PI * 1.5);
    ctx.arc(w - R, R, R + o, -Math.PI / 2, 0);
    ctx.lineTo(w + o, far);
  } else {
    ctx.moveTo(w + o, far);
    ctx.arc(w - R, h - R, R + o, 0, Math.PI / 2);
    ctx.arc(R, h - R, R + o, Math.PI / 2, Math.PI);
    ctx.lineTo(-o, far);
  }
  ctx.stroke();
  const rand = seeded(isTop ? 17 : 19);
  const grit = [];
  const bedParts = [...parts, straight(-o, isTop ? R : h - R, 0, isTop ? 1 : -1, tail), straight(w + o, isTop ? R : h - R, 0, isTop ? 1 : -1, tail)];
  for (const part of bedParts) {
    for (let i = 0; i < part.len / 2.2; i++) {
      const p = part.at(rand() * part.len);
      const across = (-2 + (rand() - 0.5) * 9) * s;
      grit.push([p.x + p.out[0] * across, p.y + p.out[1] * across, s]);
    }
  }
  paintGrit(ctx, pal, rand, grit);

  // the first stones of each side, where the side strips begin or end
  const join = isTop ? R : h - R;
  for (const [run_, edge, dir] of [[sides.left, 0, -1], [sides.right, w, 1]]) {
    const T = run_.length;
    // the strips start at y = R and repeat from there
    const k0 = Math.floor((join - R) / T);
    for (const st of run_.stones) {
      for (const k of [k0 - 1, k0, k0 + 1]) {
        const y = R + st.at + k * T;
        if (Math.abs(y - join) < 24 * s) paintStone(ctx, onSide(st, edge, dir, y), pal, dpr);
      }
    }
  }

  // corners and the straight edge
  parts.forEach((part, i) => {
    if (part.len <= 0) return;
    // corners lean on the stones either side of them, unless there's no straight
    // edge between them (a capsule) and they have to meet each other
    for (const st of pack(part.len, seeds[i], s, i === 1 || w - 2 * R < 1)) {
      const p = part.at(st.along);
      paintStone(ctx, { x: p.x + p.out[0] * st.drift, y: p.y + p.out[1] * st.drift, a: st.a, b: st.b, angle: p.angle + st.tilt, seed: st.seed }, pal, dpr);
      if (st.stray && i === 1) {
        const q = part.at(Math.min(part.len, Math.max(0, st.along + st.shift * st.a * 1.6)));
        const off = st.b + 3 * s + st.stray;
        paintStone(ctx, { x: q.x + p.out[0] * off, y: q.y + p.out[1] * off, a: st.stray * 1.25, b: st.stray, angle: st.seed % 3, seed: st.seed + 1 }, pal, dpr);
      }
    }
  });
}

/**
 * A row of very small pebbles, in place of a dashed divider: a short strip
 * of them that repeats, so it costs the same however long the line is.
 */
export function PebbleLine({ vertical = false, className }) {
  const dark = useDark();
  const t = useMemo(() => {
    // loose pebbles with gaps between them, resting in a groove cut into the page
    const r = run(
      vertical ? 61 : 43,
      320,
      (rand) => 1.9 + rand() * 1.8 + (rand() < 0.15 ? 1.4 : 0),
      (rand) => (rand() < 0.45 ? 0.8 - rand() * 0.4 : -(3 + rand() * 16)),
      (rand) => (rand() - 0.5) * 1.2,
    );
    const pal = palette(dark);
    const canvas = document.createElement("canvas");
    const T = r.length;
    const thick = 14;
    const [cw, ch] = vertical ? [thick, T] : [T, thick];
    const { ctx, dpr } = canvasFor(canvas, cw, ch);
    const mid = thick / 2;
    // the groove: a dark line with a lit lip on its far side, sun top left
    const [shadow, lip] = pal.groove;
    ctx.fillStyle = shadow;
    if (vertical) ctx.fillRect(mid - 0.75, 0, 1.5, T);
    else ctx.fillRect(0, mid - 0.75, T, 1.5);
    ctx.fillStyle = lip;
    if (vertical) ctx.fillRect(mid + 0.75, 0, 1, T);
    else ctx.fillRect(0, mid + 0.75, T, 1);
    for (const st of r.stones) {
      for (const k of [-1, 0, 1]) {
        const along = st.at + k * T;
        const [x, y] = vertical ? [mid + st.across, along] : [along, mid + st.across];
        paintStone(ctx, { x, y, a: st.a, b: st.b, angle: (vertical ? Math.PI / 2 : 0) + st.tilt * 1.5, seed: st.seed }, pal, dpr);
      }
    }
    return { url: canvas.toDataURL(), T, thick };
  }, [vertical, dark]);

  return (
    <div aria-hidden="true" className={`pointer-events-none ${vertical ? "h-full w-px" : "h-px w-full"} ${className ?? ""}`}>
      <div
        className="absolute"
        style={{
          ...(vertical ? { top: 0, bottom: 0, left: 0.5 - t.thick / 2, width: t.thick } : { left: 0, right: 0, top: 0.5 - t.thick / 2, height: t.thick }),
          backgroundImage: `url(${t.url})`,
          backgroundSize: vertical ? `${t.thick}px ${t.T}px` : `${t.T}px ${t.thick}px`,
          backgroundRepeat: vertical ? "repeat-y" : "repeat-x",
          backgroundPosition: "center",
          // the rows thin out before they reach the rim, so they read as
          // stones laid on the page rather than walls cutting it into boxes
          maskImage: `linear-gradient(${vertical ? "to bottom" : "to right"}, transparent, #000 56px, #000 calc(100% - 56px), transparent)`,
        }}
      />
    </div>
  );
}
