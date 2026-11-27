// The gutter scenes. Each one fills a single square beside a section and has a
// palette per theme (day, sunset, night). Palette slot 0 is always "nothing".
import { hash, makeRipples, ramp, spawn, swimmer, wander } from "./engine";

/* ------------------------------------------------------------------ */
/* Koi pond: koi drift under lily pads; they shy from the cursor and   */
/* the water ripples where you move or click.                          */
/* ------------------------------------------------------------------ */

const KOI = { dash: 1, cream: 2, orange: 3, red: 4, ink: 5, fin: 6, pad: 7, padDark: 8, padInk: 9, ripple: 10, lotus: 11, eye: 12 };

function koiShape(p, av) {
  if (p < 0.24) {
    // A fanned, slightly forked tail.
    if (p < 0.06 && av < 0.025) return 0;
    return av < 0.016 + (0.24 - p) * 0.55 ? 0.28 : 0;
  }
  const w = 0.13 * Math.pow(Math.sin((Math.PI * (p - 0.2)) / 0.8), 0.6);
  if (av < w) return 0.45 + 0.55 * (1 - av / w);
  // Pectoral fins just behind the head.
  if (p > 0.6 && p < 0.74 && av < w + (0.07 * (0.74 - p)) / 0.14) return 0.28;
  return 0;
}

export const koi = {
  // Koi wear the theme: sky blues by day, coral and amber at sunset,
  // moonlit silver and gold at night.
  palettes: {
    day: [null, "#cfe0ee", "#f4f8fc", "#7cc0ef", "#1f7fd0", "#16263a", "#b9cde0", "#a9d1b8", "#8cc1a0", "#4f8a6a", "#b3d3ea", "#ffffff", "#16263a"],
    sunset: [null, "#efcfc0", "#fff3ea", "#f6a35b", "#e2554a", "#3a2420", "#e3bfae", "#c9c08a", "#b2a973", "#6c6a3b", "#e9bfae", "#ffe3ea", "#3a2420"],
    night: [null, "#1f2a3a", "#c9d3e6", "#6f8fd8", "#e9d58a", "#0d1320", "#46506a", "#24483a", "#1d3c30", "#6aa58a", "#2f4258", "#ece6ff", "#0d1320"],
  },

  init(g) {
    const s = g.state;
    s.fish = spawn(g, Math.max(3, Math.round((g.cols * g.rows) / 380)), 13, 19, 2.6);
    s.ripples = makeRipples(12);
    s.lastRipple = 0;
    // Lily pads hug the edges of the square.
    s.pads = [];
    for (let i = 0; i < Math.max(2, Math.round(g.rows / 22)); i++) {
      s.pads.push({
        x: (i % 2 ? 0.82 : 0.14) * g.cols + (hash(i, 3) - 0.5) * 4,
        y: ((i + 0.5) / Math.max(2, Math.round(g.rows / 22))) * g.rows,
        r: 3 + hash(i, 7) * 2.5,
        notch: hash(i, 11) * 6.28,
        lotus: i % 3 === 0,
      });
    }
  },
  hover(g) {
    const s = g.state;
    if (g.t - s.lastRipple > 0.5) {
      s.lastRipple = g.t;
      s.ripples.add(g, g.px, g.py);
    }
  },
  poke(g, x, y) {
    g.state.ripples.add(g, x, y);
  },
  draw(g, dt) {
    const s = g.state;
    // Loose dashes drifting across the water.
    for (let r = 0; r < g.rows; r++) {
      const off = Math.floor(g.t * 0.6 * (0.5 + hash(r, 7)) + hash(r, 3) * 300);
      for (let c = 0; c < g.cols; c++) {
        const h = hash(c + off, r);
        if (h < 0.014) g.put(c, r, h < 0.005 ? "=" : "-", KOI.dash);
      }
    }
    if (Math.random() < dt * 0.25) s.ripples.add(g, Math.random() * g.cols, Math.random() * g.rows);
    s.ripples.draw(g, KOI.ripple);
    for (const e of s.fish) {
      wander(g, e, dt);
      swimmer(g, e, koiShape, (cx, cy, p, v, tone) => {
        if (tone < 0.4) {
          g.put(cx, cy, hash(cx, cy) < 0.5 ? "'" : ":", KOI.fin);
          return;
        }
        if (p > 0.86 && Math.abs(Math.abs(v) - 0.055) < 0.02) {
          g.put(cx, cy, "o", KOI.eye, KOI.cream);
          return;
        }
        const k = Math.sin(p * 10 + e.seed) * Math.cos(v * 26 + e.seed * 1.3);
        const tile = k > 0.6 ? KOI.red : k > 0.15 ? KOI.orange : KOI.cream;
        g.put(cx, cy, ramp(tone, cx, cy), KOI.ink, tile);
      });
    }
    for (const [n, pad] of s.pads.entries()) {
      const R = pad.r + Math.sin(g.t * 0.5 + n) * 0.2;
      const bob = Math.sin(g.t * 0.3 + n * 2) * 0.5;
      for (let cy = Math.floor(pad.y - R); cy <= pad.y + R; cy++) {
        for (let cx = Math.floor(pad.x - R + bob); cx <= pad.x + R + bob; cx++) {
          const dx = cx + 0.5 - pad.x - bob;
          const dy = cy + 0.5 - pad.y;
          const d = Math.hypot(dx, dy);
          if (d > R) continue;
          const an = Math.atan2(dy, dx) - pad.notch;
          if (Math.abs(Math.atan2(Math.sin(an), Math.cos(an))) < 0.3 * (d / R) + 0.03) continue;
          if (d > R - 1) g.put(cx, cy, "-", KOI.pad);
          else g.put(cx, cy, "vVwx"[Math.floor(hash(cx, cy) * 4)], KOI.padInk, hash(cx + 2, cy) < 0.35 ? KOI.padDark : KOI.pad);
        }
      }
      if (pad.lotus) {
        g.put(pad.x + bob, pad.y, "@", KOI.red, KOI.lotus);
        g.put(pad.x + bob - 1, pad.y, "%", KOI.red, KOI.lotus);
        g.put(pad.x + bob + 1, pad.y, "%", KOI.red, KOI.lotus);
        g.put(pad.x + bob, pad.y - 1, "%", KOI.red, KOI.lotus);
      }
    }
  },
};

/* ------------------------------------------------------------------ */
/* Sharks: long grey bodies gliding past, remoras trailing behind.     */
/* ------------------------------------------------------------------ */

const SH = { dash: 1, edge: 2, light: 3, mid: 4, dark: 5, darkest: 6, ink: 7, paper: 8 };

function sharkShape(p, av) {
  if (p < 0.15) {
    // Crescent tail: a thin stalk that splits into two lobes.
    if (av < 0.012) return 0.42;
    const lobe = (0.15 - p) * 1.0;
    return av < lobe && av > lobe * 0.45 ? 0.34 : 0;
  }
  const w = 0.09 * Math.pow(Math.sin((Math.PI * (p - 0.1)) / 0.9), 0.75);
  if (av < w) return 0.42 + 0.58 * (1 - av / w);
  // Pectoral fins swept back.
  if (p > 0.48 && p < 0.7 && av < w + (0.17 * (0.7 - p)) / 0.22 && av < w + (p - 0.46) * 2) return 0.34;
  return 0;
}

export const sharks = {
  // Slate blue by day, dusky rose at sunset, deep teal at night.
  palettes: {
    day: [null, "#c6d6e4", "#9ab3ca", "#d6e2ee", "#b3c8dc", "#8aa6c2", "#5d7c9c", "#13263a", "#f3f8fc"],
    sunset: [null, "#e9c8bf", "#c79a92", "#f0d4cf", "#dfb0aa", "#c48682", "#985b5e", "#2e1a1d", "#fff3ee"],
    night: [null, "#16252c", "#2e4b55", "#1f3a44", "#2b505c", "#3b6876", "#52838f", "#071014", "#d7eef2"],
  },

  init(g) {
    g.state.fish = spawn(g, Math.max(3, Math.round((g.cols * g.rows) / 480)), 20, 30, 3.4);
  },
  draw(g, dt) {
    for (let r = 0; r < g.rows; r++) {
      const off = Math.floor(g.t * 0.9 * (0.5 + hash(r, 5)) + hash(r, 9) * 300);
      for (let c = 0; c < g.cols; c++) if (hash(c + off, r) < 0.01) g.put(c, r, "-", SH.dash);
    }
    for (const e of g.state.fish) {
      wander(g, e, dt, 1.4);
      swimmer(g, e, sharkShape, (cx, cy, p, v, tone) => {
        const h = hash(cx, cy);
        const shade = tone + (h - 0.5) * 0.2;
        if (shade < 0.36) {
          g.put(cx, cy, h < 0.5 ? "'" : ".", SH.edge);
          return;
        }
        const tile = shade > 0.88 ? SH.darkest : shade > 0.68 ? SH.dark : shade > 0.5 ? SH.mid : SH.light;
        g.put(cx, cy, ramp(tone, cx, cy), tile >= SH.dark ? SH.paper : SH.ink, tile);
      });
      for (let k = 0; k < 3; k++) {
        const back = e.len * 0.6 + k * 1.4;
        g.put(e.x - Math.cos(e.a) * back + Math.sin(g.t * 2 + k) * 0.6, e.y - Math.sin(e.a) * back, "o", SH.edge);
      }
    }
  },
};

/* ------------------------------------------------------------------ */
/* Balloon: a striped hot-air balloon drifting through soft clouds,    */
/* with a smaller one far off. Hover to fire the burner and lift it;   */
/* click for a big burst.                                              */
/* ------------------------------------------------------------------ */

const BL = { wisp: 1, cloud: 2, cloudShade: 3, stripeA: 4, stripeB: 5, shine: 6, ink: 7, rope: 8, basket: 9, flame: 10, star: 11, far: 12 };

export const balloon = {
  palettes: {
    // Sky-blue and white by day, coral and cream at sunset, indigo and moonlight at night.
    day: [null, "#d6e4f1", "#eef4fb", "#d8e5f2", "#3f8fd8", "#f4f8fc", "#ffffff", "#16263a", "#8aa0b6", "#a07a58", "#f2a33d", "#c3d4e6", "#9cc1e6"],
    sunset: [null, "#f2d4c5", "#fff3ea", "#f6dccd", "#e8694a", "#fff1e6", "#fff8f3", "#3a2420", "#b48d80", "#8e5a3e", "#f6b14a", "#f3d2c2", "#f2a98f"],
    night: [null, "#1c2535", "#26304a", "#212a40", "#5d6f94", "#c9d3e6", "#e6ebf5", "#0b0f16", "#5a6680", "#6b5240", "#f2b34a", "#6e7c96", "#45557a"],
  },
  init(g) {
    const s = g.state;
    s.main = { x: g.cols * 0.5, y: g.rows * 0.45, lift: 0, r: Math.min(7, Math.max(5, g.cols * 0.2)) };
    s.far = { x: g.cols * 0.18, y: g.rows * 0.22, r: 2.2 };
    s.burn = 0;
    s.clouds = Array.from({ length: 3 }, (_, i) => ({ x: Math.random() * g.cols, y: g.rows * (0.18 + i * 0.3), w: 4 + Math.random() * 4, speed: 0.4 + Math.random() * 0.5 }));
  },
  hover(g) {
    g.state.burn = Math.max(g.state.burn, 0.35);
  },
  poke(g) {
    g.state.burn = 1.2;
  },
  draw(g, dt) {
    const s = g.state;
    s.burn = Math.max(0, s.burn - dt * 0.8);
    // Burning lifts the balloon; it settles back slowly.
    s.main.lift += (s.burn > 0 ? -2.2 : 0.9) * dt;
    s.main.lift = Math.max(-g.rows * 0.18, Math.min(0, s.main.lift));
    for (let i = 0; i < g.cols * g.rows * 0.005; i++) {
      if (Math.sin(g.t * 1.4 + i * 1.9) > 0.8) g.put(hash(i, 5) * g.cols, hash(i, 6) * g.rows, ".", BL.star);
    }
    for (let r = 0; r < g.rows; r++) {
      const off = Math.floor(g.t * 1.1 + hash(r, 8) * 300);
      for (let c = 0; c < g.cols; c++) if (hash(c + off, r) < 0.005) g.put(c, r, "~", BL.wisp);
    }
    for (const cl of s.clouds) {
      cl.x += cl.speed * dt;
      if (cl.x - cl.w * 2 > g.cols) cl.x = -cl.w * 2;
      for (let cy = Math.floor(cl.y - 2); cy <= cl.y + 1; cy++) {
        for (let cx = Math.floor(cl.x - cl.w * 1.6); cx <= cl.x + cl.w * 1.6; cx++) {
          const d = Math.hypot((cx + 0.5 - cl.x) / 1.6, (cy + 0.5 - cl.y) * 1.4);
          if (d > cl.w * 0.9) continue;
          // Solid core, airy edge, so clouds stay soft in every theme.
          if (d > cl.w * 0.55) {
            g.put(cx, cy, hash(cx, cy) < 0.5 ? "." : ":", BL.cloudShade);
            continue;
          }
          const under = cy >= cl.y + 0.5;
          g.put(cx, cy, under ? "=" : ".:"[Math.floor(hash(cx, cy) * 2)], BL.cloudShade, under ? BL.cloudShade : BL.cloud);
        }
      }
    }
    // The faraway balloon.
    const f = s.far;
    const fy = f.y + Math.sin(g.t * 0.5) * 0.5;
    f.x = (f.x + dt * 0.25) % (g.cols + 4);
    for (let cy = Math.floor(fy - f.r); cy <= fy + f.r; cy++) {
      for (let cx = Math.floor(f.x - f.r); cx <= f.x + f.r; cx++) {
        if (Math.hypot(cx + 0.5 - f.x, (cy + 0.5 - fy) * 1.1) <= f.r) g.put(cx, cy, " ", 0, BL.far);
      }
    }
    g.put(f.x, fy + f.r + 1, "#", BL.rope);
    // The main balloon.
    const m = s.main;
    // Snap to the grid so the envelope stays perfectly symmetric.
    const mx = Math.round(m.x + Math.sin(g.t * 0.25) * g.cols * 0.08) + 0.5;
    const my = Math.round(m.y + m.lift + Math.sin(g.t * 0.7) * 0.6) + 0.5;
    const rx = m.r;
    const ry = m.r * 1.15;
    for (let cy = Math.floor(my - ry); cy <= my + ry; cy++) {
      for (let cx = Math.floor(mx - rx); cx <= mx + rx; cx++) {
        const nx = (cx + 0.5 - mx) / rx;
        const ny = (cy + 0.5 - my) / ry;
        // An envelope that tapers toward the bottom, like a real balloon.
        const taper = ny > 0 ? 1 - ny * 0.45 : 1;
        if (nx * nx + ny * ny > 1 || Math.abs(nx) > taper) continue;
        const band = Math.floor((Math.asin(Math.max(-1, Math.min(1, nx / taper))) / Math.PI + 0.5) * 6);
        const shine = nx < -0.2 && nx > -0.55 && ny < -0.2 && ny > -0.7;
        const glyph = ny < -0.85 ? "^" : Math.abs(nx) > taper - 0.18 ? (nx < 0 ? "(" : ")") : "|";
        g.put(cx, cy, shine ? "." : glyph, BL.ink, shine ? BL.shine : band % 2 ? BL.stripeA : BL.stripeB);
      }
    }
    // Ropes and the basket.
    const neck = my + ry * 0.95;
    const basketY = neck + 3;
    g.put(mx - 1.6, neck + 1, "\\", BL.rope);
    g.put(mx + 1.4, neck + 1, "/", BL.rope);
    g.put(mx - 1.2, neck + 2, "\\", BL.rope);
    g.put(mx + 1.0, neck + 2, "/", BL.rope);
    if (s.burn > 0) {
      g.put(mx, neck + 1, Math.sin(g.t * 30) > 0 ? "^" : "*", BL.flame);
      if (s.burn > 0.6) g.put(mx, neck, "*", BL.flame);
    }
    for (let x = -1; x <= 1; x++) {
      g.put(mx + x, basketY, "#", BL.ink, BL.basket);
      g.put(mx + x, basketY + 1, "=", BL.ink, BL.basket);
    }
  },
};

/* ------------------------------------------------------------------ */
/* Dandelion: a seed head that lets its seeds go on the wind; they     */
/* drift down the page. Hover to blow, click to release a puff.        */
/* ------------------------------------------------------------------ */

const DN = { grass: 1, stem: 2, head: 3, headInk: 4, seed: 5, fluff: 6, core: 7 };

export const dandelion = {
  palettes: {
    day: [null, "#a9c99c", "#7fa871", "#e8eef5", "#8ea5bb", "#5f7d99", "#c3d3e2", "#d8c06a"],
    sunset: [null, "#c7c08a", "#8f9a5c", "#fbe6da", "#c49384", "#9a5c4e", "#ecc6b6", "#e89a4c"],
    night: [null, "#2d4a34", "#3f6b47", "#2c3550", "#8e9cc0", "#dfe6f5", "#5d6b8c", "#cfb35a"],
  },
  init(g) {
    const s = g.state;
    s.ground = g.rows - 1;
    s.heads = Array.from({ length: Math.max(1, Math.round(g.cols / 12)) }, (_, i, ) => ({
      x: ((i + 0.5) / Math.max(1, Math.round(g.cols / 12))) * g.cols,
      h: Math.min(g.rows * 0.45, 10 + Math.random() * 10),
      r: 3,
    }));
    // Start with seeds already on the wind so the square never looks empty.
    s.seeds = Array.from({ length: Math.round(g.cols * g.rows * 0.02) }, () => ({ x: Math.random() * g.cols, y: Math.random() * (g.rows - 4), vx: 1.5, vy: 0.6, phase: Math.random() * 6.28 }));
    s.release = 0;
  },
  hover(g) {
    g.state.release = Math.max(g.state.release, 0.4);
  },
  poke(g) {
    g.state.release = 1.4;
  },
  draw(g, dt) {
    const s = g.state;
    const wind = Math.sin(g.t * 0.4) * 0.6 + 0.9;
    for (let c = 0; c < g.cols; c++) {
      const sway = Math.sin(g.t * 1.3 + c * 0.7);
      g.put(c, s.ground, sway > 0.3 ? "/" : sway < -0.3 ? "\\" : "|", DN.grass);
      if (hash(c, 4) < 0.4) g.put(c, s.ground - 1, sway > 0 ? "'" : ",", DN.grass);
    }
    s.release = Math.max(0, s.release - dt * 0.7);
    for (const head of s.heads) {
      const lean = Math.sin(g.t * 0.6 + head.x) * 0.8;
      for (let k = 1; k <= head.h; k++) g.put(head.x + lean * (k / head.h) ** 2, s.ground - k, "|", DN.stem);
      const hx = head.x + lean;
      const hy = s.ground - head.h - head.r;
      for (let cy = Math.floor(hy - head.r); cy <= hy + head.r; cy++) {
        for (let cx = Math.floor(hx - head.r); cx <= hx + head.r; cx++) {
          const d = Math.hypot(cx + 0.5 - hx, cy + 0.5 - hy);
          if (d > head.r + 0.2) continue;
          if (d < 1) g.put(cx, cy, "@", DN.headInk, DN.core);
          else g.put(cx, cy, d > head.r - 0.8 ? "*" : "+", DN.headInk, DN.head);
        }
      }
      // Seeds let go now and then, more when blown.
      if (Math.random() < dt * (1.6 + s.release * 10) && s.seeds.length < 160) {
        const an = Math.random() * Math.PI * 2;
        s.seeds.push({ x: hx + Math.cos(an) * head.r, y: hy + Math.sin(an) * head.r, vx: 0, vy: 0, phase: Math.random() * 6.28 });
      }
    }
    for (let i = s.seeds.length - 1; i >= 0; i--) {
      const seed = s.seeds[i];
      // Carried sideways, sinking slowly, with a lazy zigzag.
      seed.vx += (wind * 2.2 - seed.vx) * dt;
      seed.vy += (0.9 - seed.vy) * dt;
      const near = Math.hypot(seed.x - g.px, seed.y - g.py) < 5;
      if (near) seed.vy -= dt * 12;
      seed.x += (seed.vx + Math.sin(g.t * 2 + seed.phase) * 1.2) * dt;
      seed.y += (seed.vy + Math.cos(g.t * 1.7 + seed.phase) * 0.6) * dt;
      if (seed.x > g.cols + 2 || seed.y > g.rows + 2 || seed.y < -4) {
        s.seeds.splice(i, 1);
        continue;
      }
      g.put(seed.x, seed.y - 1, Math.sin(g.t * 3 + seed.phase) > 0 ? "\\|/" [Math.floor(hash(i, 1) * 3)] : "^", DN.fluff);
      g.put(seed.x, seed.y, "*", DN.seed, DN.head);
    }
  },
};

/* ------------------------------------------------------------------ */
/* Jellyfish: bells pulse and push upward, tentacles trailing; they    */
/* drift away from the cursor and a click makes them all pulse.        */
/* ------------------------------------------------------------------ */

const JF = { bubble: 1, bellLow: 2, bellMid: 3, bellHigh: 4, glow: 5, tentacle: 6, arm: 7, ink: 8 };

export const jellyfish = {
  // Pale sky jellies by day, pink at sunset, violet bioluminescence at night.
  palettes: {
    day: [null, "#cfe0ee", "#e1eefa", "#c4dcf3", "#9cc6ee", "#1f5f9e", "#7fb3e3", "#b7d5f1", "#163f69"],
    sunset: [null, "#f1cfc8", "#fbe0e6", "#f5c3d1", "#ec9fb8", "#8c3459", "#df8aa6", "#f1b3c6", "#6e2846"],
    night: [null, "#2a2f52", "#3a3470", "#51479a", "#7466c4", "#eae4ff", "#8e80db", "#5f54ad", "#f2eeff"],
  },

  init(g) {
    g.state.pulse = 0;
    g.state.jellies = Array.from({ length: Math.max(3, Math.round((g.cols * g.rows) / 380)) }, () => ({
      x: 3 + Math.random() * (g.cols - 6),
      y: Math.random() * g.rows,
      r: 3.2 + Math.random() * 2.6,
      phase: Math.random() * 6.28,
      speed: 1.2 + Math.random() * 0.8,
      drift: 0,
    }));
  },
  poke(g) {
    g.state.pulse = 1;
  },
  draw(g, dt) {
    const s = g.state;
    s.pulse = Math.max(0, s.pulse - dt * 0.5);
    for (let r = 0; r < g.rows; r++) {
      const off = Math.floor(-g.t * 1.2 + hash(r, 4) * 300);
      for (let c = 0; c < g.cols; c++) if (hash(c, r + off) < 0.006) g.put(c, r, hash(c, r) < 0.5 ? "o" : ".", JF.bubble);
    }
    for (const j of s.jellies) {
      const beat = g.t * (1.6 + s.pulse * 2.4) + j.phase;
      const squeeze = Math.sin(beat);
      // Thrust on each contraction, then a slow glide.
      j.y -= j.speed * (0.4 + Math.max(0, squeeze) * 0.9 + s.pulse) * dt;
      const dx = j.x - g.px;
      if (Math.abs(dx) < 6 && Math.abs(j.y - g.py) < 8) j.drift += Math.sign(dx || 1) * dt * 3;
      j.drift *= 1 - dt * 1.5;
      j.x = Math.min(g.cols - 2, Math.max(2, j.x + j.drift * dt * 4 + Math.sin(g.t * 0.4 + j.phase) * dt * 0.4));
      const tail = j.r * 3.2;
      if (j.y < -tail - j.r) {
        j.y = g.rows + j.r;
        j.x = 3 + Math.random() * (g.cols - 6);
      }
      const rx = j.r * (1 + squeeze * 0.12);
      const ry = j.r * 0.8 * (1 - squeeze * 0.1);
      // Bell.
      for (let cy = Math.floor(j.y - ry); cy <= j.y + 0.5; cy++) {
        for (let cx = Math.floor(j.x - rx - 1); cx <= j.x + rx + 1; cx++) {
          const nx = (cx + 0.5 - j.x) / rx;
          const ny = (cy + 0.5 - j.y) / ry;
          const d = nx * nx + ny * ny;
          if (d > 1) continue;
          if (d > 0.72) g.put(cx, cy, nx < -0.3 ? "(" : nx > 0.3 ? ")" : "-", JF.glow, JF.bellLow);
          else g.put(cx, cy, ramp(1 - d, cx, cy), JF.ink, d < 0.25 ? JF.bellHigh : JF.bellMid);
        }
      }
      const base = j.y + 1;
      for (let cx = Math.floor(j.x - rx); cx <= j.x + rx; cx++) g.put(cx, base, "~", JF.glow);
      // Two frilly oral arms and a fringe of fine tentacles.
      for (let a = -1; a <= 1; a += 2) {
        for (let k = 0; k < tail * 0.7; k++) {
          const sway = Math.sin(k * 0.45 - g.t * 2 + j.phase + a) * (0.4 + k * 0.08);
          g.put(j.x + a * 0.8 + sway, base + 1 + k, ramp(0.7 - k / tail, j.x, k), JF.ink, JF.arm);
        }
      }
      for (let i = 0; i < 5; i++) {
        const ox = -rx + 0.5 + (i / 4) * (rx * 2 - 1);
        for (let k = 0; k < tail; k++) {
          const sway = Math.sin(k * 0.35 - g.t * 2.2 + j.phase + i) * (0.3 + k * 0.1);
          g.put(j.x + ox + sway, base + 1 + k, k % 3 === 0 ? ":" : "|", JF.tentacle);
        }
      }
    }
  },
};

/* ------------------------------------------------------------------ */
/* Garden: flowers sway in the wind and lean away from the cursor;     */
/* butterflies flit, fireflies blink at night. Click for a gust.       */
/* ------------------------------------------------------------------ */

const GD = { grass: 1, stem: 2, leaf: 3, petalA: 4, petalB: 5, petalC: 6, centre: 7, ink: 8, wing: 9, firefly: 10, white: 11 };

export const garden = {
  // Cornflower blues by day, coral and amber at sunset, glowing lavender at night.
  palettes: {
    day: [null, "#a7c79a", "#6f9f62", "#9cc58c", "#5aa2e8", "#f2c14e", "#a9c8f2", "#f3c84b", "#1d2a38", "#4f9be0", "#d7c65f", "#e3ecf6"],
    sunset: [null, "#c4bf86", "#8c9a5a", "#b4b878", "#f07a5a", "#f6b552", "#f6b26b", "#e85a4f", "#33231f", "#f28c6a", "#f3c56a", "#fbe1d0"],
    night: [null, "#2d4a34", "#3f6b47", "#355d3e", "#9b8cf0", "#cfa33f", "#6fa3e8", "#f2d77a", "#0f1410", "#b8a8ff", "#f4e27a", "#e9e6ff"],
  },

  init(g) {
    const s = g.state;
    s.gust = 0;
    const ground = g.rows - 1;
    s.flowers = [];
    // A cosy meadow: medium stems, round heads, the odd mushroom.
    for (let x = 3; x < g.cols - 2; x += 5 + Math.floor(Math.random() * 2)) {
      const kind = Math.floor(Math.random() * 3);
      s.flowers.push({
        x: x + Math.random() * 0.6,
        h: Math.round(8 + Math.random() * Math.min(14, g.rows * 0.28)),
        kind,
        phase: Math.random() * 6.28,
        lean: 0,
      });
    }
    s.ground = ground;
    const flutter = Math.max(3, Math.round(g.rows / 18));
    s.butterflies = Array.from({ length: flutter }, (_, i) => ({ x: Math.random() * g.cols, y: g.rows * (0.3 + (i / flutter) * 0.5), seed: Math.random() * 9, flee: 0 }));
    s.bees = Array.from({ length: 2 }, () => ({ target: 0, x: Math.random() * g.cols, y: ground - 8, seed: Math.random() * 9 }));
    s.fireflies = Array.from({ length: Math.round(g.cols * g.rows * 0.012) }, () => ({ x: Math.random() * g.cols, y: Math.random() * g.rows * 0.9, seed: Math.random() * 9 }));
  },
  poke(g) {
    g.state.gust = 1;
  },
  draw(g, dt) {
    const s = g.state;
    s.gust = Math.max(0, s.gust - dt * 0.5);
    for (let c = 0; c < g.cols; c++) {
      const sway = Math.sin(g.t * 1.5 + c * 0.6);
      g.put(c, s.ground, sway > 0.3 ? "/" : sway < -0.3 ? "\\" : "|", GD.grass, GD.stem);
      if (hash(c, 2) < 0.5) g.put(c, s.ground - 1, sway > 0 ? "'" : ",", GD.grass);
    }
    for (const f of s.flowers) {
      const wind = Math.sin(g.t * 0.8 + f.x * 0.12 + f.phase * 0.2) * 0.9 + s.gust * 2.5 * Math.sin(g.t * 6 + f.x);
      const near = Math.abs(f.x - g.px) < 4 && g.py > s.ground - f.h - 2;
      f.lean += ((near ? Math.sign(f.x - g.px || 1) * 2.5 : 0) - f.lean) * dt * 4;
      const bendAt = (k) => (wind + f.lean) * Math.pow(k / f.h, 2) * 2.2;
      for (let k = 1; k <= f.h; k++) {
        const x = f.x + bendAt(k);
        const slope = bendAt(k) - bendAt(k - 1);
        g.put(x, s.ground - k, slope > 0.25 ? "/" : slope < -0.25 ? "\\" : "|", GD.stem);
      }
      const hx = Math.round(f.x + bendAt(f.h));
      const hy = s.ground - f.h - 1;
      // A leaf on each side, halfway up the stem.
      const leafY = s.ground - Math.round(f.h * 0.45);
      const leafX = Math.round(f.x + bendAt(Math.round(f.h * 0.45)));
      g.put(leafX - 1, leafY, "(", GD.ink, GD.leaf);
      g.put(leafX + 1, leafY - 1, ")", GD.ink, GD.leaf);
      if (f.kind === 0) {
        // Daisy: a round ring of petals around a yellow centre.
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const d = Math.hypot(dx, dy * 1.1);
            if (d > 2.4 || d < 0.5) continue;
            g.put(hx + dx, hy - 2 + dy, d > 1.6 ? "o" : "*", GD.ink, GD.white);
          }
        }
        g.put(hx, hy - 2, "@", GD.ink, GD.centre);
      } else if (f.kind === 1) {
        // Tulip: an oval cup with pointed tips.
        g.put(hx - 1, hy - 2, "/", GD.ink, GD.petalA);
        g.put(hx, hy - 2, "V", GD.ink, GD.petalA);
        g.put(hx + 1, hy - 2, "\\", GD.ink, GD.petalA);
        g.put(hx - 1, hy - 1, "(", GD.ink, GD.petalA);
        g.put(hx, hy - 1, "|", GD.ink, GD.petalA);
        g.put(hx + 1, hy - 1, ")", GD.ink, GD.petalA);
        g.put(hx - 1, hy, "\\", GD.ink, GD.petalA);
        g.put(hx, hy, "_", GD.ink, GD.petalA);
        g.put(hx + 1, hy, "/", GD.ink, GD.petalA);
      } else {
        // Sunflower: a ring of petals around a dark, seeded centre.
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const d = Math.hypot(dx, dy * 1.1);
            if (d > 2.5) continue;
            if (d < 1.3) g.put(hx + dx, hy - 2 + dy, "#", GD.white, GD.ink);
            else g.put(hx + dx, hy - 2 + dy, "*", GD.ink, GD.petalB);
          }
        }
      }
    }
    for (const b of s.butterflies) {
      const dx = b.x - g.px;
      const dy = b.y - g.py;
      if (dx * dx + dy * dy < 30) b.flee = 1;
      b.flee = Math.max(0, b.flee - dt * 0.8);
      b.x += (Math.sin(g.t * 0.7 + b.seed) * 2.5 + Math.sign(dx || 1) * b.flee * 8) * dt;
      b.y += (Math.cos(g.t * 0.9 + b.seed * 2) * 1.6 + Math.sign(dy || 1) * b.flee * 6) * dt;
      b.x = (b.x + g.cols) % g.cols;
      b.y = Math.min(s.ground - 10, Math.max(g.rows * 0.15, b.y));
      const open = Math.sin(g.t * 14 + b.seed) > 0;
      g.put(b.x - 1, b.y, open ? "}" : ")", GD.ink, GD.wing);
      g.put(b.x + 1, b.y, open ? "{" : "(", GD.ink, GD.wing);
      g.put(b.x, b.y, "|", GD.ink);
    }
    // Bees bumble from flower to flower.
    for (const bee of s.bees) {
      const flower = s.flowers[bee.target % s.flowers.length];
      const tx = flower.x;
      const ty = s.ground - flower.h - 3;
      bee.x += (tx - bee.x) * dt * 1.2 + Math.sin(g.t * 9 + bee.seed) * dt * 3;
      bee.y += (ty - bee.y) * dt * 1.2 + Math.cos(g.t * 7 + bee.seed) * dt * 2;
      if (Math.hypot(tx - bee.x, ty - bee.y) < 1.2 && Math.random() < dt * 0.8) bee.target = Math.floor(Math.random() * s.flowers.length);
      g.put(bee.x, bee.y - 1, Math.sin(g.t * 30 + bee.seed) > 0 ? "'" : "`", GD.ink);
      g.put(bee.x, bee.y, "8", GD.ink, GD.centre);
    }
    for (const f of s.fireflies) {
      const glow = Math.sin(g.t * 2 + f.seed * 3);
      if (glow > 0.6) g.put(f.x + Math.sin(g.t * 0.5 + f.seed) * 2, f.y + Math.cos(g.t * 0.4 + f.seed) * 1.5, glow > 0.9 ? "*" : ".", GD.firefly);
    }
  },
};

/* ------------------------------------------------------------------ */
/* Ocean: rolling swell, a little boat bobbing, gulls overhead;        */
/* click to splash.                                                    */
/* ------------------------------------------------------------------ */

const OC = { deep: 1, mid: 2, shallow: 3, foam: 4, glint: 5, ink: 6, sail: 7, hull: 8, gull: 9, sun: 10 };

export const ocean = {
  palettes: {
    day: [null, "#8fb5cf", "#a9c8dc", "#c4dae8", "#ffffff", "#f6e3a1", "#2b3a46", "#fbf8f2", "#b5654a", "#6c7a86", "#f6d77a"],
    sunset: [null, "#c67f82", "#de9c90", "#efbca6", "#fff1e6", "#ffd27a", "#3a2422", "#fff6ee", "#7e3f35", "#8a5d58", "#f6a65c"],
    night: [null, "#14233a", "#1b2f4c", "#24405f", "#9fb4cf", "#f1e6b8", "#0b1220", "#d9dfe8", "#7a4a3a", "#8d99ab", "#e9e2c4"],
  },
  init(g) {
    const s = g.state;
    s.horizon = Math.max(6, Math.floor(g.rows * 0.42));
    s.boat = { x: g.cols * 0.4 };
    s.ripples = makeRipples(6);
    s.gulls = Array.from({ length: 3 }, (_, i) => ({ x: Math.random() * g.cols, y: 1 + i * 2 + Math.random() * 2, speed: 2 + Math.random() * 2 }));
  },
  poke(g, x, y) {
    g.state.ripples.add(g, x, Math.max(y, g.state.horizon + 1));
  },
  draw(g, dt) {
    const s = g.state;
    const sx = g.cols * 0.68;
    for (let cy = s.horizon - 4; cy < s.horizon; cy++) {
      for (let cx = Math.floor(sx - 4); cx <= sx + 4; cx++) {
        const d = Math.hypot(cx + 0.5 - sx, (cy + 0.5 - s.horizon) * 1.2);
        if (d < 3.6) g.put(cx, cy, d > 2.6 ? "o" : "O", OC.ink, OC.sun);
      }
    }
    for (let cy = s.horizon; cy < g.rows; cy++) {
      const depth = (cy - s.horizon) / Math.max(1, g.rows - s.horizon);
      for (let cx = 0; cx < g.cols; cx++) {
        // Each row gets its own phase, so crests read as horizontal swell.
        const row = hash(cy, 13) * 40;
        const h =
          Math.sin(cx * 0.28 + g.t * (0.9 + depth * 0.4) + row) * 0.65 +
          Math.sin(cx * 0.09 - g.t * 0.5 + row * 1.7) * 0.35;
        const glint = Math.abs(cx - sx) < 1.5 + depth * 3 && hash(cx, cy + Math.floor(g.t * 3)) < 0.35;
        if (glint) {
          g.put(cx, cy, "-", OC.glint);
          continue;
        }
        // Only the crests get tiles; the rest is a light scatter of strokes,
        // thinning out with depth so the sea stays quiet behind the boat.
        if (h > 0.82) g.put(cx, cy, "~", OC.foam, depth < 0.5 ? OC.shallow : OC.mid);
        else if (h > 0.45 && hash(cx, cy) > depth * 0.5) g.put(cx, cy, "-", depth < 0.5 ? OC.mid : OC.deep);
        else if (hash(cx, cy) < 0.08) g.put(cx, cy, "_", OC.shallow);
      }
    }
    s.ripples.draw(g, OC.foam);
    // The boat rides the swell.
    const bx = (s.boat.x += dt * 0.6) % (g.cols + 8) - 4;
    const by = s.horizon + 2 + Math.sin(g.t * 1.4) * 0.6;
    const tilt = Math.sin(g.t * 1.4 + 0.8);
    g.put(bx + 2, by - 3, "|", OC.ink);
    g.put(bx + 1, by - 2, "/", OC.ink, OC.sail);
    g.put(bx + 2, by - 2, "|", OC.ink, OC.sail);
    g.put(bx + 1, by - 1, tilt > 0 ? "/" : "|", OC.ink, OC.sail);
    g.put(bx + 2, by - 1, "|", OC.ink, OC.sail);
    for (let i = 0; i < 5; i++) g.put(bx + i, by, i === 0 ? "\\" : i === 4 ? "/" : "_", OC.sail, OC.hull);
    for (const gull of s.gulls) {
      gull.x = (gull.x + gull.speed * dt) % (g.cols + 4);
      g.put(gull.x, gull.y + Math.sin(g.t * 2 + gull.x) * 0.4, Math.sin(g.t * 8 + gull.x) > 0 ? "v" : "w", OC.gull);
    }
  },
};
