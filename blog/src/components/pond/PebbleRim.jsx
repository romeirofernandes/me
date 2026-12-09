import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { seeded } from "./random";

const RADIUS = 18;
const TONES = 5;
let seen = false; // the stones settle in once per visit, not on every page

/**
 * A ring of pebbles in place of the stitched outline, for when the sheet sits
 * in the pond. Each edge is laid out from its middle outwards and mirrored,
 * so the ring reads as placed by hand, while every stone keeps its own shape.
 */
export function PebbleRim() {
  const ref = useRef(null);
  const id = useId().replace(/:/g, "");
  const [size, setSize] = useState(null);
  const [animate] = useState(() => !seen);

  useLayoutEffect(() => {
    seen = true;
    const sheet = ref.current.parentElement;
    const read = () => {
      const { width, height } = sheet.getBoundingClientRect();
      setSize((s) => (s && Math.abs(s.w - width) < 1 && Math.abs(s.h - height) < 1 ? s : { w: width, h: height }));
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, []);

  const stones = useMemo(() => (size ? layout(size.w, size.h) : []), [size]);
  const total = stones.length;

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible [filter:drop-shadow(1px_2.5px_1.5px_rgb(0_12_16/0.45))]"
    >
      <defs>
        {Array.from({ length: TONES }, (_, k) => (
          <radialGradient key={k} id={`${id}-${k}`} cx="0.4" cy="0.34" r="0.78" fx="0.34" fy="0.28">
            <stop offset="0" style={{ stopColor: `color-mix(in oklch, var(--pebble-${k}), white 38%)` }} />
            <stop offset="0.45" style={{ stopColor: `var(--pebble-${k})` }} />
            <stop offset="1" style={{ stopColor: `color-mix(in oklch, var(--pebble-${k}), black 42%)` }} />
          </radialGradient>
        ))}
      </defs>
      {stones.map((s, i) => (
        <path
          key={i}
          d={s.d}
          fill={`url(#${id}-${s.tone})`}
          className={animate ? "pebble-in" : undefined}
          style={animate ? { animationDelay: `${Math.round(120 + (s.order / Math.max(1, total)) * 900)}ms` } : undefined}
        />
      ))}
    </svg>
  );
}

// a lumpy closed outline around (x, y), turned to `angle`
function pebble(rand, x, y, a, b, angle) {
  const points = 12;
  const lumps = [rand() * 6, rand() * 6, rand() * 6];
  const flat = 0.08 + rand() * 0.1;
  const pts = [];
  for (let i = 0; i < points; i++) {
    const t = (i / points) * Math.PI * 2;
    const k = 1 + Math.sin(t * 2 + lumps[0]) * flat + Math.sin(t * 3 + lumps[1]) * 0.06 + Math.sin(t * 5 + lumps[2]) * 0.025;
    const px = Math.cos(t) * a * k;
    const py = Math.sin(t) * b * k;
    pts.push([x + px * Math.cos(angle) - py * Math.sin(angle), y + px * Math.sin(angle) + py * Math.cos(angle)]);
  }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let d = `M${mid(pts[points - 1], pts[0]).map(f).join(" ")}`;
  for (let i = 0; i < points; i++) {
    const p = pts[i];
    const q = mid(p, pts[(i + 1) % points]);
    d += `Q${f(p[0])} ${f(p[1])} ${f(q[0])} ${f(q[1])}`;
  }
  return `${d}Z`;
}

const f = (n) => Math.round(n * 10) / 10;

// sizes along one edge, from its middle outwards; the same for both ends
function halfEdge(length, seed) {
  const rand = seeded(seed);
  const out = [];
  let pos = 0;
  let first = true;
  while (true) {
    const a = 8.5 + rand() * 7 + (rand() < 0.2 ? 4 : 0);
    const b = a * (0.62 + rand() * 0.24);
    const at = first ? 0 : pos + a;
    if (at + a > length / 2 - 2) break;
    out.push({ at, a, b, pebble: rand() < 0.3, pebbleSize: 2.4 + rand() * 2.6, pebbleOff: rand() });
    pos = at + a - 1.5 + rand() * 2.5;
    first = false;
  }
  return out;
}

function layout(w, h) {
  const rand = seeded(29);
  const stones = [];
  const R = RADIUS;
  const add = (x, y, a, b, angle, order, out) => {
    stones.push({ d: pebble(rand, x + out[0] * (rand() * 4 - 0.5), y + out[1] * (rand() * 4 - 0.5), a, b, angle + (rand() - 0.5) * 0.35), tone: Math.floor(rand() * TONES), order });
  };
  const perimeter = 2 * (w + h);

  // straight edges: [start x, start y, direction, outward normal, length, seed]
  const edges = [
    [R, 0, [1, 0], [0, -1], w - 2 * R, 1, 0],
    [w, R, [0, 1], [1, 0], h - 2 * R, 2, w],
    [w - R, h, [-1, 0], [0, 1], w - 2 * R, 1, w + h],
    [0, h - R, [0, -1], [-1, 0], h - 2 * R, 2, 2 * w + h],
  ];
  for (const [sx, sy, dir, out, len, seed, before] of edges) {
    const angle = Math.atan2(dir[1], dir[0]);
    const cx = sx + (dir[0] * len) / 2;
    const cy = sy + (dir[1] * len) / 2;
    for (const s of halfEdge(len, seed)) {
      for (const side of s.at === 0 ? [1] : [1, -1]) {
        const x = cx + dir[0] * s.at * side;
        const y = cy + dir[1] * s.at * side;
        const order = (before + R + len / 2 + s.at * side) / perimeter;
        add(x, y, s.a, s.b, angle, order, out);
        // now and then a small pebble washed up just outside
        if (s.pebble) {
          const along = (s.pebbleOff - 0.5) * s.a * 1.6;
          const off = s.b + 3 + s.pebbleSize;
          stones.push({
            d: pebble(rand, x + dir[0] * along + out[0] * off, y + dir[1] * along + out[1] * off, s.pebbleSize * 1.25, s.pebbleSize, rand() * Math.PI),
            tone: Math.floor(rand() * TONES),
            order: order + 0.002,
          });
        }
      }
    }
  }

  // corners: the same three stones round every one, a bigger one in the middle
  const corners = [
    [R, R, Math.PI, 0],
    [w - R, R, -Math.PI / 2, w],
    [w - R, h - R, 0, w + h],
    [R, h - R, Math.PI / 2, 2 * w + h],
  ];
  for (const [cx, cy, start, before] of corners) {
    [
      [0.12, 10, 7],
      [0.5, 16, 11.5],
      [0.88, 10, 7],
    ].forEach(([t, a, b]) => {
      const ang = start + (t * Math.PI) / 2;
      const x = cx + Math.cos(ang) * R;
      const y = cy + Math.sin(ang) * R;
      add(x, y, a, b, ang + Math.PI / 2, (before + t * 20) / perimeter, [Math.cos(ang), Math.sin(ang)]);
    });
  }
  return stones;
}
