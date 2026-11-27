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
/* Birds: a flock crossing the sky just under the hero. They hold a    */
/* loose V, flap out of step, and scatter from the cursor or a click.  */
/* ------------------------------------------------------------------ */

const BD = { wisp: 1, far: 2, bird: 3, lead: 4, star: 5, body: 6, paper: 7 };

export const birds = {
  palettes: {
    day: [null, "#d3e2f0", "#9db3c9", "#3d5873", "#0b6fbf", "#c9d9ea", "#5b7fa3", "#f4f8fc"],
    sunset: [null, "#f1d2c4", "#c9998b", "#5a3a33", "#c9452f", "#f3d2c2", "#a2584a", "#fff3ea"],
    night: [null, "#1d2738", "#48566e", "#aab7d0", "#8fc4f2", "#6e7c96", "#5d6f94", "#0d1320"],
  },
  init(g) {
    const s = g.state;
    s.scatter = 0;
    const flocks = Math.max(2, Math.round(g.rows / 14));
    s.flocks = Array.from({ length: flocks }, (_, f) => {
      const size = 5 + Math.floor(Math.random() * 3);
      return {
        x: Math.random() * g.cols,
        y: g.rows * ((f + 0.5) / flocks),
        speed: 3 + Math.random() * 1.5,
        birds: Array.from({ length: size }, (_, i) => {
          const rank = Math.ceil(i / 2);
          const sideways = i === 0 ? 0 : i % 2 ? -1 : 1;
          return { dx: -rank * 4, dy: sideways * rank * 2, ox: 0, oy: 0, phase: Math.random() * 6.28 };
        }),
      };
    });
    s.far = Array.from({ length: Math.round(g.cols * g.rows * 0.004) }, () => ({ x: Math.random() * g.cols, y: Math.random() * g.rows, speed: 0.6 + Math.random() }));
  },
  poke(g) {
    g.state.scatter = 1;
  },
  draw(g, dt) {
    const s = g.state;
    s.scatter = Math.max(0, s.scatter - dt * 0.6);
    for (let r = 0; r < g.rows; r++) {
      const off = Math.floor(g.t * 1.4 + hash(r, 6) * 300);
      for (let c = 0; c < g.cols; c++) if (hash(c + off, r) < 0.006) g.put(c, r, "~", BD.wisp);
    }
    for (const b of s.far) {
      b.x = (b.x + b.speed * dt) % g.cols;
      g.put(b.x, b.y + Math.sin(g.t + b.x) * 0.3, Math.sin(g.t * 5 + b.y) > 0 ? "v" : "-", BD.far);
    }
    for (const flock of s.flocks) {
      flock.x += flock.speed * dt;
      flock.y += Math.sin(g.t * 0.3 + flock.speed) * dt * 0.8;
      if (flock.x - 12 > g.cols) {
        flock.x = -4;
        flock.y = 3 + Math.random() * (g.rows - 6);
      }
      for (const [i, bird] of flock.birds.entries()) {
        let x = flock.x + bird.dx + bird.ox;
        let y = flock.y + bird.dy + bird.oy + Math.sin(g.t * 1.2 + bird.phase) * 0.4;
        // Scatter from the cursor (or a click), then drift back into the V.
        const away = Math.hypot(x - g.px, y - g.py);
        const push = s.scatter + (away < 6 ? 1 : 0);
        if (push > 0) {
          const ang = Math.atan2(y - g.py, x - g.px) + bird.phase;
          bird.ox += Math.cos(ang) * push * dt * 10;
          bird.oy += Math.sin(ang) * push * dt * 10;
        }
        bird.ox *= 1 - dt * 0.9;
        bird.oy *= 1 - dt * 0.9;
        x = flock.x + bird.dx + bird.ox;
        y = flock.y + bird.dy + bird.oy;
        // Five cells wide: wingtips rise and fall around a solid body.
        const beat = Math.sin(g.t * 6 + bird.phase);
        const tip = beat > 0.3 ? -1 : beat < -0.3 ? 1 : 0;
        const body = i === 0 ? BD.lead : BD.body;
        g.put(x - 2, y + tip, tip < 0 ? "\\" : tip > 0 ? "/" : "-", BD.bird);
        g.put(x - 1, y, tip < 0 ? "\\" : "-", BD.paper, BD.bird);
        g.put(x, y, "v", BD.paper, body);
        g.put(x + 1, y, tip < 0 ? "/" : "-", BD.paper, BD.bird);
        g.put(x + 2, y + tip, tip < 0 ? "/" : tip > 0 ? "\\" : "-", BD.bird);
      }
    }
    // Stars come out at night; harmless dots by day.
    for (let i = 0; i < g.cols * g.rows * 0.006; i++) {
      const x = hash(i, 1) * g.cols;
      const y = hash(i, 2) * g.rows;
      if (Math.sin(g.t * 1.5 + i) > 0.7) g.put(x, y, ".", BD.star);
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
    day: [null, "#a7c79a", "#6f9f62", "#9cc58c", "#5aa2e8", "#f2c14e", "#a9c8f2", "#f3c84b", "#1d2a38", "#4f9be0", "#d7c65f", "#ffffff"],
    sunset: [null, "#c4bf86", "#8c9a5a", "#b4b878", "#f07a5a", "#f6b552", "#f6b26b", "#e85a4f", "#33231f", "#f28c6a", "#f3c56a", "#fff3e6"],
    night: [null, "#2d4a34", "#3f6b47", "#355d3e", "#9b8cf0", "#cfa33f", "#6fa3e8", "#f2d77a", "#0f1410", "#b8a8ff", "#f4e27a", "#e9e6ff"],
  },

  init(g) {
    const s = g.state;
    s.gust = 0;
    const ground = g.rows - 1;
    s.flowers = [];
    // Flowers of mixed heights so the whole square fills, tallest at the back.
    const tallest = Math.min(64, g.rows * 0.72);
    for (let x = 1; x < g.cols - 1; x += 2 + Math.floor(Math.random() * 2)) {
      s.flowers.push({
        x: x + Math.random(),
        h: Math.round(6 + Math.pow(Math.random(), 0.8) * tallest),
        kind: Math.floor(Math.random() * 3),
        phase: Math.random() * 6.28,
        lean: 0,
      });
    }
    s.ground = ground;
    const flutter = Math.max(3, Math.round(g.rows / 18));
    s.butterflies = Array.from({ length: flutter }, (_, i) => ({ x: Math.random() * g.cols, y: g.rows * (0.08 + (i / flutter) * 0.7), seed: Math.random() * 9, flee: 0 }));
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
        if (k === Math.round(f.h * 0.4)) g.put(x + (f.phase > 3 ? 1 : -1), s.ground - k, f.phase > 3 ? ">" : "<", GD.ink, GD.leaf);
      }
      const hx = f.x + bendAt(f.h);
      const hy = s.ground - f.h - 1;
      if (f.kind === 0) {
        // Tulip.
        g.put(hx - 1, hy, "(", GD.ink, GD.petalA);
        g.put(hx, hy, "V", GD.ink, GD.petalA);
        g.put(hx + 1, hy, ")", GD.ink, GD.petalA);
        g.put(hx - 1, hy - 1, "/", GD.ink, GD.petalA);
        g.put(hx + 1, hy - 1, "\\", GD.ink, GD.petalA);
      } else if (f.kind === 1) {
        // Daisy.
        g.put(hx, hy, "@", GD.ink, GD.centre);
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.put(hx + dx, hy + dy, "*", GD.ink, GD.white);
      } else {
        // Bellflower.
        g.put(hx, hy - 1, "^", GD.ink, GD.petalC);
        g.put(hx - 1, hy, "(", GD.ink, GD.petalC);
        g.put(hx, hy, "o", GD.ink, GD.petalC);
        g.put(hx + 1, hy, ")", GD.ink, GD.petalC);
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
      b.y = Math.min(s.ground - 4, Math.max(1, b.y));
      const open = Math.sin(g.t * 14 + b.seed) > 0;
      g.put(b.x - 1, b.y, open ? "}" : ")", GD.ink, GD.wing);
      g.put(b.x + 1, b.y, open ? "{" : "(", GD.ink, GD.wing);
      g.put(b.x, b.y, "|", GD.ink);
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
    s.horizon = Math.max(4, Math.floor(g.rows * 0.32));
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
        if (h > 0.72) g.put(cx, cy, "~", OC.foam, depth < 0.4 ? OC.shallow : OC.mid);
        else if (h > 0.2) g.put(cx, cy, "-", OC.ink, depth < 0.3 ? OC.shallow : depth < 0.65 ? OC.mid : OC.deep);
        else if (hash(cx, cy) < 0.25) g.put(cx, cy, "_", OC.mid);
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
