import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { seeded } from "./random";

const TONES = 5;
let seen = false; // the stones settle in once per visit, not on every page

/**
 * A ring of pebbles in place of the stitched outline, for when the sheet sits
 * in the pond. Each edge is laid out from its middle outwards and mirrored,
 * so the ring reads as placed by hand, while every stone keeps its own shape.
 */
export function PebbleRim({ radius = 18, scale: base = 1, responsive = false, className = "z-10" }) {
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

  // phones and tablets have a thinner strip of water round the page, so smaller stones
  const scale = responsive && size ? base * (size.w < 600 ? 0.7 : size.w < 960 ? 0.85 : 1) : base;
  const stones = useMemo(() => (size ? layout(size.w, size.h, radius, scale) : []), [size, radius, scale]);
  const gravel = useMemo(() => (size ? grit(size.w, size.h, scale) : ""), [size, scale]);
  const total = stones.length;

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 size-full overflow-visible will-change-transform [filter:drop-shadow(1px_2.5px_1.5px_rgb(0_12_16/0.45))] ${className}`}
    >
      <Tones id={id} />
      {/* a bed of wet gravel under the stones, so no water shows between them */}
      {size ? (
        <g className={animate ? "pebble-bed-in" : undefined}>
          <rect x="-2" y="-2" width={size.w + 4} height={size.h + 4} rx={radius + 2} fill="none" stroke="var(--pebble-bed)" strokeWidth={11 * scale} />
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
      if (at > length / 2) break;
      half.push({ at, a, b: a * (0.6 + rand() * 0.3) });
      pos = at + a - 1.1 + rand() * 0.5; // each one tucks under the next: no gaps
    }
    const mid = length / 2;
    for (const s of half) {
      for (const side of s.at === 0 ? [1] : [1, -1]) {
        const along = Math.min(length, Math.max(0, mid + s.at * side));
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
      className={`pointer-events-none overflow-visible will-change-transform [filter:drop-shadow(0.5px_1px_0.6px_rgb(0_12_16/0.4))] ${vertical ? "h-full w-px" : "h-px w-full"} ${className ?? ""}`}
    >
      <Tones id={id} />
      {vertical ? (
        <line x1="0.5" y1="0" x2="0.5" y2="100%" stroke="var(--pebble-grit)" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <line x1="0" y1="0.5" x2="100%" y2="0.5" stroke="var(--pebble-grit)" strokeWidth="2.2" strokeLinecap="round" />
      )}
      {stones.map((s, i) => (
        <path key={i} d={s.d} fill={`url(#${id}-${s.tone})`} />
      ))}
    </svg>
  );
}

// grains of gravel scattered over the bed, all in one path
function grit(w, h, scale) {
  const rand = seeded(5);
  const per = 2 * (w + h);
  let d = "";
  for (let i = 0; i < per / 3.2; i++) {
    const t = rand() * per;
    const across = (-2 + (rand() - 0.5) * 9) * scale;
    let x;
    let y;
    if (t < w) [x, y] = [t, across];
    else if (t < w + h) [x, y] = [w + across, t - w];
    else if (t < 2 * w + h) [x, y] = [t - w - h, h + across];
    else [x, y] = [across, t - 2 * w - h];
    const r = (0.8 + rand() * 1.4) * scale;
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

// Stones along one stretch of the rim, from its middle outwards, mirrored to
// both ends. They always overlap their neighbours, and the last pair runs a
// little past the ends so stretches lock into each other with no gaps.
function pack(length, seed, scale) {
  const rand = seeded(seed);
  const out = [];
  let pos = 0;
  for (let i = 0; ; i++) {
    const a = (8.5 + rand() * 7 + (rand() < 0.2 ? 4 : 0)) * scale;
    const b = a * (0.62 + rand() * 0.24);
    const at = i === 0 ? 0 : pos + a;
    if (i > 0 && at > length / 2) {
      // the last stones reach short of the end: one more, right on it, closes the gap
      if (pos < length / 2 + 2 * scale) out.push({ at: length / 2, a, b, pebble: false, pebbleSize: 0, pebbleOff: 0 });
      break;
    }
    out.push({ at, a, b, pebble: rand() < 0.3, pebbleSize: (2.4 + rand() * 2.6) * scale, pebbleOff: rand() });
    pos = at + a - 4 * scale + rand() * 1.5 * scale;
  }
  return out;
}

// The rim as stretches: four straight edges and four quarter-circle corners,
// walked clockwise from the top left. Each gives its point, heading and
// outward normal at a distance along it.
function stretches(w, h, R) {
  const straight = (x, y, dx, dy, len, seed) => ({
    len,
    seed,
    at: (s) => ({ x: x + dx * s, y: y + dy * s, angle: Math.atan2(dy, dx), out: [dy, -dx] }),
  });
  const corner = (cx, cy, start) => ({
    len: (Math.PI / 2) * R,
    seed: 3,
    at: (s) => {
      const t = start + s / Math.max(R, 1e-3);
      return { x: cx + Math.cos(t) * R, y: cy + Math.sin(t) * R, angle: t + Math.PI / 2, out: [Math.cos(t), Math.sin(t)] };
    },
  });
  return [
    straight(R, 0, 1, 0, w - 2 * R, 1),
    corner(w - R, R, -Math.PI / 2),
    straight(w, R, 0, 1, h - 2 * R, 2),
    corner(w - R, h - R, 0),
    straight(w - R, h, -1, 0, w - 2 * R, 1),
    corner(R, h - R, Math.PI / 2),
    straight(0, h - R, 0, -1, h - 2 * R, 2),
    corner(R, R, Math.PI),
  ];
}

function layout(w, h, R, scale) {
  const rand = seeded(29);
  const stones = [];
  let before = 0;
  const parts = stretches(w, h, R);
  const perimeter = parts.reduce((sum, part) => sum + part.len, 0);
  for (const part of parts) {
    if (part.len <= 0) continue;
    for (const s of pack(part.len, part.seed, scale)) {
      for (const side of s.at === 0 ? [1] : [1, -1]) {
        const along = Math.min(part.len, Math.max(0, part.len / 2 + s.at * side));
        const { x, y, angle, out } = part.at(along);
        const drift = (rand() * 2.5 - 0.5) * scale;
        const order = (before + along) / perimeter;
        stones.push({ d: pebble(rand, x + out[0] * drift, y + out[1] * drift, s.a, s.b, angle + (rand() - 0.5) * 0.35), tone: Math.floor(rand() * TONES), order });
        // now and then a small pebble washed up just outside
        if (s.pebble && part.seed !== 3) {
          const shift = (s.pebbleOff - 0.5) * s.a * 1.6;
          const off = s.b + 3 * scale + s.pebbleSize;
          const q = part.at(Math.min(part.len, Math.max(0, along + shift)));
          stones.push({ d: pebble(rand, q.x + out[0] * off, q.y + out[1] * off, s.pebbleSize * 1.25, s.pebbleSize, rand() * Math.PI), tone: Math.floor(rand() * TONES), order: order + 0.002 });
        }
      }
    }
    before += part.len;
  }
  return stones;
}
