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
  const gravel = useMemo(() => (size ? grit(size.w, size.h) : ""), [size]);
  const total = stones.length;

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible [filter:drop-shadow(1px_2.5px_1.5px_rgb(0_12_16/0.45))]"
    >
      <Tones id={id} />
      {/* a bed of wet gravel under the stones, so no water shows between them */}
      {size ? (
        <g className={animate ? "pebble-bed-in" : undefined}>
          <rect x="-2" y="-2" width={size.w + 4} height={size.h + 4} rx={RADIUS + 2} fill="none" stroke="var(--pebble-bed)" strokeWidth="11" />
          <path d={gravel} fill="var(--pebble-grit)" />
        </g>
      ) : null}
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

function Tones({ id }) {
  return (
    <defs>
      {Array.from({ length: TONES }, (_, k) => (
        <radialGradient key={k} id={`${id}-${k}`} cx="0.4" cy="0.34" r="0.78" fx="0.34" fy="0.28">
          <stop offset="0" style={{ stopColor: `color-mix(in oklch, var(--pebble-${k}), white 38%)` }} />
          <stop offset="0.45" style={{ stopColor: `var(--pebble-${k})` }} />
          <stop offset="1" style={{ stopColor: `color-mix(in oklch, var(--pebble-${k}), black 42%)` }} />
        </radialGradient>
      ))}
    </defs>
  );
}

/**
 * A row of very small pebbles, in place of a dashed divider. Laid out from
 * the middle outwards and mirrored, like the rim.
 */
export function PebbleLine({ vertical = false, className }) {
  const ref = useRef(null);
  const id = useId().replace(/:/g, "");
  const [length, setLength] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    const read = () => {
      const r = el.getBoundingClientRect();
      const next = Math.round(vertical ? r.height : r.width);
      setLength((l) => (Math.abs(l - next) < 1 ? l : next));
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [vertical]);

  const stones = useMemo(() => {
    const rand = seeded(vertical ? 61 : 43);
    const out = [];
    const half = [];
    let pos = 0;
    for (let i = 0; pos < length / 2 - 3; i++) {
      const a = 2.2 + rand() * 1.9 + (rand() < 0.12 ? 1.2 : 0);
      const at = i === 0 ? 0 : pos + a;
      if (at + a > length / 2) break;
      half.push({ at, a, b: a * (0.6 + rand() * 0.3) });
      pos = at + a + 0.4 + rand() * 1.2;
    }
    const mid = length / 2;
    for (const s of half) {
      for (const side of s.at === 0 ? [1] : [1, -1]) {
        const along = mid + s.at * side;
        const across = (rand() - 0.5) * 1.6;
        const [x, y] = vertical ? [across, along] : [along, across];
        out.push({ d: pebble(rand, x, y, s.a, s.b, (vertical ? Math.PI / 2 : 0) + (rand() - 0.5) * 0.6), tone: Math.floor(rand() * TONES) });
      }
    }
    return out;
  }, [length, vertical]);

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none overflow-visible [filter:drop-shadow(0.5px_1px_0.6px_rgb(0_12_16/0.4))] ${vertical ? "h-full w-px" : "h-px w-full"} ${className ?? ""}`}
    >
      <Tones id={id} />
      {stones.map((s, i) => (
        <path key={i} d={s.d} fill={`url(#${id}-${s.tone})`} />
      ))}
    </svg>
  );
}

// grains of gravel scattered over the bed, all in one path
function grit(w, h) {
  const rand = seeded(5);
  const per = 2 * (w + h);
  let d = "";
  for (let i = 0; i < per / 3.2; i++) {
    const t = rand() * per;
    const across = -2 + (rand() - 0.5) * 9;
    let x;
    let y;
    if (t < w) [x, y] = [t, across];
    else if (t < w + h) [x, y] = [w + across, t - w];
    else if (t < 2 * w + h) [x, y] = [t - w - h, h + across];
    else [x, y] = [across, t - 2 * w - h];
    const r = 0.8 + rand() * 1.4;
    d += `M${f(x - r)} ${f(y)}a${f(r)} ${f(r * 0.8)} 0 1 0 ${f(r * 2)} 0a${f(r)} ${f(r * 0.8)} 0 1 0 ${f(-r * 2)} 0`;
  }
  return d;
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
    pos = at + a - 4 + rand() * 1.5; // stones always overlap: no water between them
    first = false;
  }
  return out;
}

function layout(w, h) {
  const rand = seeded(29);
  const stones = [];
  const R = RADIUS;
  const add = (x, y, a, b, angle, order, out) => {
    stones.push({ d: pebble(rand, x + out[0] * (rand() * 2.5 - 0.5), y + out[1] * (rand() * 2.5 - 0.5), a, b, angle + (rand() - 0.5) * 0.35), tone: Math.floor(rand() * TONES), order });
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
