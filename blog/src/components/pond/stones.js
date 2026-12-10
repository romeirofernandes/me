import { seeded } from "./random";

// River stones, painted once onto canvases: each has its own lumpy outline,
// grain, the odd quartz vein, a wet sheen and a soft shadow on what's below.
// Everything about a stone comes from its seed, so the same stone painted in
// two places comes out identical.

const PALETTES = {
  light: {
    stones: ["#8f8a82", "#a9a297", "#77786f", "#bdb5a6", "#6b665e", "#9c8f7c", "#858a84", "#cfc8ba", "#5d5f5b", "#a39a8c"],
    bed: "#3d4236",
    grit: ["#6d6a5e", "#8a8577", "#555a4f", "#a19b8c"],
    shadow: "rgba(4, 16, 12, 0.55)",
    sheen: 0.42,
  },
  dark: {
    stones: ["#4a4741", "#57524a", "#3e403b", "#625c52", "#36332f", "#514940", "#454944", "#6b665c", "#2f312e", "#544e46"],
    bed: "#14180f",
    grit: ["#3a3830", "#4a463c", "#2c3029", "#55503f"],
    shadow: "rgba(0, 0, 0, 0.7)",
    sheen: 0.5,
  },
};

export const palette = (dark) => (dark ? PALETTES.dark : PALETTES.light);

function outline(rand, a, b) {
  const points = 14;
  const lumps = [rand() * 6, rand() * 6, rand() * 6];
  const flat = 0.06 + rand() * 0.1;
  const pts = [];
  for (let i = 0; i < points; i++) {
    const t = (i / points) * Math.PI * 2;
    const k = 1 + Math.sin(t * 2 + lumps[0]) * flat + Math.sin(t * 3 + lumps[1]) * 0.05 + Math.sin(t * 5 + lumps[2]) * 0.02;
    pts.push([Math.cos(t) * a * k, Math.sin(t) * b * k]);
  }
  const path = new Path2D();
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const start = mid(pts[points - 1], pts[0]);
  path.moveTo(start[0], start[1]);
  for (let i = 0; i < points; i++) {
    const p = pts[i];
    const q = mid(p, pts[(i + 1) % points]);
    path.quadraticCurveTo(p[0], p[1], q[0], q[1]);
  }
  path.closePath();
  return path;
}

/**
 * One stone: { x, y, a, b, angle, seed } in the context's current space,
 * which is `dpr` device pixels per unit. `s` is how big stones are overall,
 * so grain stays in proportion on tiny ones.
 */
export function paintStone(ctx, st, pal, dpr) {
  const rand = seeded(st.seed);
  const { a, b, angle } = st;
  const s = Math.max(0.2, a / 12);
  const path = outline(rand, a, b);
  const base = pal.stones[Math.floor(rand() * pal.stones.length)];
  const granite = rand() < 0.45;
  const vein = rand() < 0.28;
  const tint = (rand() - 0.5) * 0.18;

  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.rotate(angle);

  // the stone and its shadow on whatever it sits on (offsets ignore the
  // rotation, so the sun is always top left)
  ctx.save();
  ctx.shadowColor = pal.shadow;
  ctx.shadowBlur = Math.max(1, 3 * s * dpr);
  ctx.shadowOffsetX = 0.9 * s * dpr;
  ctx.shadowOffsetY = 2 * s * dpr;
  ctx.fillStyle = base;
  ctx.fill(path);
  ctx.restore();

  ctx.save();
  ctx.clip(path);
  const R = Math.max(a, b) * 1.6;
  if (tint) {
    ctx.fillStyle = tint > 0 ? `rgba(255,250,240,${tint})` : `rgba(0,0,0,${-tint})`;
    ctx.fillRect(-R, -R, R * 2, R * 2);
  }

  // where the light comes from, turned into the stone's own frame
  const c = Math.cos(-angle);
  const sn = Math.sin(-angle);
  const lx = -0.38 * c + 0.48 * sn;
  const ly = -0.38 * sn - 0.48 * c;

  // grain: granite gets a salt-and-pepper fleck, smooth stones a faint one
  const area = Math.PI * a * b;
  const flecks = Math.round((area / (s * s)) * (granite ? 1.6 : 0.4) * 0.12);
  for (let i = 0; i < flecks; i++) {
    const t = rand() * Math.PI * 2;
    const d = Math.sqrt(rand());
    const x = Math.cos(t) * a * d;
    const y = Math.sin(t) * b * d;
    const r = (0.15 + rand() * 0.35) * s;
    const dark = rand() < 0.6;
    ctx.fillStyle = dark ? `rgba(25,22,18,${0.08 + rand() * 0.18})` : `rgba(250,246,236,${0.08 + rand() * 0.18})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // now and then a thin band of quartz running through
  if (vein) {
    const y0 = (rand() - 0.5) * b;
    ctx.strokeStyle = `rgba(242,238,228,${0.35 + rand() * 0.25})`;
    ctx.lineWidth = (0.5 + rand() * 0.8) * s;
    ctx.beginPath();
    ctx.moveTo(-a * 1.2, y0);
    ctx.quadraticCurveTo((rand() - 0.5) * a, y0 + (rand() - 0.5) * b, a * 1.2, y0 + (rand() - 0.5) * b * 0.8);
    ctx.stroke();
  }

  // rounded: lit from the top left, falling into shade underneath
  const lit = ctx.createRadialGradient(lx * a * 0.7, ly * b * 0.7, 0, lx * a * 0.2, ly * b * 0.2, Math.max(a, b) * 1.3);
  lit.addColorStop(0, "rgba(255,252,244,0.34)");
  lit.addColorStop(0.55, "rgba(255,252,244,0)");
  ctx.fillStyle = lit;
  ctx.fillRect(-R, -R, R * 2, R * 2);
  const shade = ctx.createRadialGradient(lx * a * 0.25, ly * b * 0.25, Math.min(a, b) * 0.45, 0, 0, Math.max(a, b) * 1.08);
  shade.addColorStop(0, "rgba(0,0,0,0)");
  shade.addColorStop(1, "rgba(10,8,6,0.55)");
  ctx.fillStyle = shade;
  ctx.fillRect(-R, -R, R * 2, R * 2);

  // a wet sheen where the sun catches it
  const hx = lx * a * 0.5;
  const hy = ly * b * 0.5;
  const sheen = ctx.createRadialGradient(hx, hy, 0, hx, hy, Math.min(a, b) * 0.55);
  sheen.addColorStop(0, `rgba(255,255,255,${pal.sheen})`);
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(-R, -R, R * 2, R * 2);

  // a crisp, darker edge where it meets the gravel
  ctx.strokeStyle = "rgba(12,10,8,0.3)";
  ctx.lineWidth = 1.4 * s;
  ctx.stroke(path);
  ctx.restore();
  ctx.restore();
}

/** Grains of gravel scattered over a band, as tiny dots. */
export function paintGrit(ctx, pal, rand, points) {
  for (const [x, y, s] of points) {
    ctx.fillStyle = pal.grit[Math.floor(rand() * pal.grit.length)];
    ctx.beginPath();
    ctx.ellipse(x, y, (0.6 + rand() * 1.1) * s, (0.5 + rand() * 0.8) * s, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A canvas sized for `w` x `h` css pixels at the screen's density. */
export function canvasFor(canvas, w, h) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, dpr };
}

/**
 * A run of stones laid end to end that repeats seamlessly every `length`:
 * each tucks under the next, and the last one tucks under the first of the
 * next repeat. `size(rand)` gives a stone's half-length.
 */
export function run(seed, target, size, tuck, jitter) {
  const rand = seeded(seed);
  const stones = [];
  let reach = 0;
  for (;;) {
    const a = size(rand);
    const at = stones.length ? reach + a : 0;
    if (stones.length && at > target) break;
    stones.push({ at, a, b: a * (0.62 + rand() * 0.26), across: jitter(rand), tilt: (rand() - 0.5) * 0.4, seed: Math.floor(rand() * 2 ** 31) });
    reach = at + a - tuck(rand);
  }
  // a whole even number of css pixels, so the repeat lands on device pixels
  const length = Math.round((reach + stones[0].a - tuck(rand) * 0.5) / 2) * 2;
  return { stones, length };
}
