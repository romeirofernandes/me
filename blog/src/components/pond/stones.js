import { seeded } from "./random";

// River stones, painted once onto canvases: each has its own lumpy outline,
// grain, the odd quartz vein, a wet sheen and a soft shadow on what's below.
// Everything about a stone comes from its seed, so the same stone painted in
// two places comes out identical.

const PALETTES = {
  light: {
    stones: ["#8a8378", "#a29a8b", "#6f706a", "#b3a994", "#5f5a52", "#94846c", "#7c827d", "#c2b9a6", "#4e504c", "#9a8f7e", "#6d6458", "#8d8f88"],
    bed: "#3d4236",
    grit: ["#6d6a5e", "#8a8577", "#555a4f", "#a19b8c"],
    shadow: "rgba(4, 16, 12, 0.55)",
    sheen: 0.22,
    bloom: 1,
    light: 1,
    groove: ["rgba(60,52,36,0.2)", "rgba(255,255,250,0.85)"],
  },
  dark: {
    stones: ["#4a4741", "#57524a", "#3e403b", "#625c52", "#36332f", "#514940", "#454944", "#6b665c", "#2f312e", "#544e46", "#3f3a33", "#4c4e4a"],
    bed: "#14180f",
    grit: ["#3a3830", "#4a463c", "#2c3029", "#55503f"],
    shadow: "rgba(0, 0, 0, 0.7)",
    sheen: 0.12,
    bloom: 0.3,
    light: 0.45,
    groove: ["rgba(0,0,0,0.55)", "rgba(255,255,255,0.05)"],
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

// Rock texture, made once and shared: a tileable cloudy mottle (mineral
// staining, the way river stones are never one flat colour) and a fine grit.
let textures = null;
function rockTextures() {
  if (textures) return textures;
  const N = 128;
  const rand = seeded(909);
  const layer = (cells) => {
    const grid = Array.from({ length: cells * cells }, () => rand());
    const at = (x, y) => grid[((y + cells) % cells) * cells + ((x + cells) % cells)];
    return (u, v) => {
      const x = u * cells;
      const y = v * cells;
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const fx = x - xi;
      const fy = y - yi;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
      const bot = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
      return top + (bot - top) * sy;
    };
  };
  const octaves = [layer(4), layer(8), layer(16), layer(32)];
  const make = (fn) => {
    const c = document.createElement("canvas");
    c.width = c.height = N;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(N, N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const [r, g, b, a] = fn(x / N, y / N, x, y);
        const i = (y * N + x) * 4;
        img.data[i] = r;
        img.data[i + 1] = g;
        img.data[i + 2] = b;
        img.data[i + 3] = a;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  };
  const fbm = (u, v) => octaves[0](u, v) * 0.5 + octaves[1](u, v) * 0.27 + octaves[2](u, v) * 0.15 + octaves[3](u, v) * 0.08;
  textures = {
    // dark stains where the mottle is low, transparent elsewhere
    stain: make((u, v) => {
      const n = fbm(u, v);
      const k = Math.max(0, Math.min(1, (0.56 - n) * 3.2));
      return [38, 32, 24, Math.round(k * 255)];
    }),
    // pale weathered patches where it's high
    bloom: make((u, v) => {
      const n = fbm(1 - v, u);
      const k = Math.max(0, Math.min(1, (n - 0.55) * 3));
      return [246, 240, 226, Math.round(k * 255)];
    }),
    // pitted grain: a speck in most pixels, dark or light
    grit: make(() => {
      const r = rand();
      if (r < 0.5) return [0, 0, 0, 0];
      return r < 0.8 ? [20, 16, 12, Math.round(40 + rand() * 90)] : [255, 252, 244, Math.round(30 + rand() * 70)];
    }),
  };
  return textures;
}

function textured(ctx, tex, alpha, scale, angle, ox, oy, R) {
  const pattern = ctx.createPattern(tex, "repeat");
  pattern.setTransform(new DOMMatrix().translate(ox, oy).rotate((angle * 180) / Math.PI).scale(scale));
  ctx.globalAlpha = alpha;
  ctx.fillStyle = pattern;
  ctx.fillRect(-R, -R, R * 2, R * 2);
  ctx.globalAlpha = 1;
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
  const tex = rockTextures();
  const R = Math.max(a, b) * 1.6;

  ctx.save();
  ctx.translate(st.x, st.y);

  // the sun is always top left, whatever way the stone is turned: its
  // shadows go down and to the right
  const dx = 1;
  const dy = 1.6;

  // a heavy stone sits down into what's under it: a wide soft shadow,
  // and a tight dark one where it actually touches
  ctx.save();
  ctx.rotate(angle);
  ctx.shadowColor = pal.shadow;
  ctx.shadowBlur = Math.max(1, 5 * s * dpr);
  ctx.shadowOffsetX = 1.4 * s * dpr;
  ctx.shadowOffsetY = 2.8 * s * dpr;
  ctx.fillStyle = "rgba(0,0,0,1)";
  ctx.fill(path);
  ctx.restore();
  ctx.save();
  ctx.translate(dx * 0.6 * s, dy * 0.6 * s);
  ctx.rotate(angle);
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = Math.max(1, 1.2 * s * dpr);
  ctx.fillStyle = "rgba(6,5,4,0.85)";
  ctx.fill(path);
  ctx.restore();

  // its body: the side you can see below the top face, in shade
  ctx.save();
  ctx.translate(dx * 0.55 * s, dy * 0.55 * s);
  ctx.rotate(angle);
  ctx.fillStyle = base;
  ctx.fill(path);
  ctx.fillStyle = "rgba(14,11,8,0.55)";
  ctx.fill(path);
  ctx.restore();

  ctx.rotate(angle);
  ctx.fillStyle = base;
  ctx.fill(path);

  ctx.save();
  ctx.clip(path);
  if (tint) {
    ctx.fillStyle = tint > 0 ? `rgba(255,250,240,${tint})` : `rgba(0,0,0,${-tint})`;
    ctx.fillRect(-R, -R, R * 2, R * 2);
  }

  // where the light comes from, turned into the stone's own frame
  const c = Math.cos(-angle);
  const sn = Math.sin(-angle);
  const lx = -0.38 * c + 0.48 * sn;
  const ly = -0.38 * sn - 0.48 * c;

  // the rock itself: mineral stains, weathered pale patches, pitted grain
  const scale = (0.22 + rand() * 0.2) * Math.max(0.6, s);
  textured(ctx, tex.stain, 0.6 + rand() * 0.35, scale * 1.5, rand() * 6.28, rand() * 128, rand() * 128, R);
  textured(ctx, tex.bloom, (0.35 + rand() * 0.3) * pal.bloom, scale * 1.9, rand() * 6.28, rand() * 128, rand() * 128, R);
  textured(ctx, tex.grit, (granite ? 0.55 : 0.28) * (0.5 + pal.bloom * 0.5), (0.2 + rand() * 0.08) * Math.max(0.5, s), rand() * 6.28, rand() * 128, rand() * 128, R);

  // grain: granite gets a salt-and-pepper fleck, smooth stones a faint one
  const area = Math.PI * a * b;
  const flecks = Math.round((area / (s * s)) * (granite ? 1.6 : 0.4) * 0.1);
  for (let i = 0; i < flecks; i++) {
    const t = rand() * Math.PI * 2;
    const d = Math.sqrt(rand());
    const x = Math.cos(t) * a * d;
    const y = Math.sin(t) * b * d;
    const r = (0.15 + rand() * 0.35) * s;
    const dark = rand() < 0.6;
    ctx.fillStyle = dark ? `rgba(25,22,18,${0.12 + rand() * 0.2})` : `rgba(250,246,236,${0.08 + rand() * 0.16})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // now and then a thin band of quartz running through
  if (vein) {
    const y0 = (rand() - 0.5) * b;
    ctx.strokeStyle = `rgba(236,232,222,${(0.3 + rand() * 0.25) * (0.4 + pal.light * 0.6)})`;
    ctx.lineWidth = (0.5 + rand() * 0.8) * s;
    ctx.beginPath();
    ctx.moveTo(-a * 1.2, y0);
    ctx.quadraticCurveTo((rand() - 0.5) * a, y0 + (rand() - 0.5) * b, a * 1.2, y0 + (rand() - 0.5) * b * 0.8);
    ctx.stroke();
  }

  // rounded and solid: a broad matte light on the top left, falling off
  // into deep shade on the far side, with a little light bounced back up
  // along the bottom edge
  const lit = ctx.createRadialGradient(lx * a * 0.75, ly * b * 0.75, 0, lx * a * 0.2, ly * b * 0.2, Math.max(a, b) * 1.25);
  lit.addColorStop(0, `rgba(255,250,238,${0.38 * pal.light})`);
  lit.addColorStop(0.65, "rgba(255,250,238,0)");
  ctx.fillStyle = lit;
  ctx.fillRect(-R, -R, R * 2, R * 2);
  const shade = ctx.createRadialGradient(lx * a * 0.35, ly * b * 0.35, Math.min(a, b) * 0.3, 0, 0, Math.max(a, b) * 1.05);
  shade.addColorStop(0, "rgba(0,0,0,0)");
  shade.addColorStop(0.7, "rgba(10,8,6,0.28)");
  shade.addColorStop(1, `rgba(8,6,4,${0.72 + (1 - pal.light) * 0.2})`);
  ctx.fillStyle = shade;
  ctx.fillRect(-R, -R, R * 2, R * 2);
  const bounce = ctx.createRadialGradient(-lx * a * 0.95, -ly * b * 0.95, 0, -lx * a * 0.95, -ly * b * 0.95, Math.min(a, b) * 0.55);
  bounce.addColorStop(0, "rgba(180,200,170,0.14)");
  bounce.addColorStop(1, "rgba(180,200,170,0)");
  ctx.fillStyle = bounce;
  ctx.fillRect(-R, -R, R * 2, R * 2);

  // damp rather than glossy: a small soft sheen where the sun catches it
  const hx = lx * a * 0.52;
  const hy = ly * b * 0.52;
  const sheen = ctx.createRadialGradient(hx, hy, 0, hx, hy, Math.min(a, b) * 0.4);
  sheen.addColorStop(0, `rgba(255,255,255,${pal.sheen})`);
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(-R, -R, R * 2, R * 2);

  // a crisp, darker edge where it meets the gravel
  ctx.strokeStyle = "rgba(10,8,6,0.28)";
  ctx.lineWidth = 1 * s;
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
