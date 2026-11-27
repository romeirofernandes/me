// A tiny character-cell renderer for the gutter scenes.
//
// The canvas is a grid of square cells. Each frame a scene "puts" a glyph,
// a text colour and an optional tile colour into cells; the engine then
// paints all tiles and glyphs grouped by colour. Colours are palette slots,
// so a scene can swap its whole look per theme without touching its logic.

export const CELL = 12;
const FPS = 30;
const RAMP = ".:-=+*xX#%@";

export function hash(a, b) {
  const v = Math.sin(a * 91.17 + b * 47.43) * 31871.23;
  return v - Math.floor(v);
}

/** Pick a glyph for a 0..1 tone, with a little per-cell jitter so fills look hand-set. */
export function ramp(tone, cx, cy, jitter = 1.6) {
  const k = tone * (RAMP.length - 1) + (hash(cx, cy) - 0.5) * jitter;
  return RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.round(k)))];
}

/**
 * Something seen from above that swims along its own spine.
 * `shape(p, av)` gets p (0 tail .. 1 head) and |distance from spine| in body
 * lengths and returns a tone (0 = empty); `paint` turns that into a cell.
 */
export function swimmer(g, e, shape, paint) {
  const { len } = e;
  const ca = Math.cos(e.a);
  const sa = Math.sin(e.a);
  const reach = Math.ceil(len * 0.62);
  for (let cy = Math.floor(e.y - reach); cy <= e.y + reach; cy++) {
    for (let cx = Math.floor(e.x - reach); cx <= e.x + reach; cx++) {
      const dx = cx + 0.5 - e.x;
      const dy = cy + 0.5 - e.y;
      const u = (dx * ca + dy * sa) / len;
      if (u < -0.5 || u > 0.5) continue;
      const p = u + 0.5;
      const tailward = 1 - p;
      // The body ripples harder toward the tail, like a real stroke.
      const bend = 0.09 * tailward * tailward * Math.sin(6.5 * tailward - g.t * e.beat + e.phase);
      const v = (-dx * sa + dy * ca) / len - bend;
      const tone = shape(p, Math.abs(v));
      if (tone > 0) paint(cx, cy, p, v, tone, e);
    }
  }
}

/** Lazy wandering that steers away from the pointer and wraps at the edges. */
export function wander(g, e, dt, shyness = 1) {
  e.a += Math.sin(g.t * e.turn + e.phase) * 0.3 * dt;
  const dx = e.x - g.px;
  const dy = e.y - g.py;
  if (dx * dx + dy * dy < 140 * shyness) {
    const away = Math.atan2(dy, dx);
    e.a += Math.atan2(Math.sin(away - e.a), Math.cos(away - e.a)) * 2 * dt;
    e.boost = Math.min(1, (e.boost ?? 0) + dt * 3);
  }
  e.boost = Math.max(0, (e.boost ?? 0) - dt * 0.8);
  const speed = e.speed * (1 + (e.boost ?? 0) * 1.8);
  e.x += Math.cos(e.a) * speed * dt;
  e.y += Math.sin(e.a) * speed * dt;
  const m = e.len * 0.7;
  if (e.x < -m) e.x = g.cols + m;
  else if (e.x > g.cols + m) e.x = -m;
  if (e.y < -m) e.y = g.rows + m;
  else if (e.y > g.rows + m) e.y = -m;
}

export function spawn(g, count, minLen, maxLen, speed) {
  return Array.from({ length: count }, () => ({
    x: Math.random() * g.cols,
    y: Math.random() * g.rows,
    a: Math.random() * Math.PI * 2,
    len: minLen + Math.random() * (maxLen - minLen),
    speed: speed * (0.7 + Math.random() * 0.6),
    beat: 2.2 + Math.random() * 1.6,
    phase: Math.random() * Math.PI * 2,
    turn: 0.2 + Math.random() * 0.4,
    seed: Math.random() * 40,
  }));
}

/** Expanding rings of slashes, for anything watery. */
export function makeRipples(limit = 10) {
  const list = [];
  return {
    add(g, x, y) {
      if (list.length < limit) list.push({ x, y, born: g.t });
    },
    draw(g, slot) {
      for (let i = list.length - 1; i >= 0; i--) {
        const r = list[i];
        const age = g.t - r.born;
        if (age > 2.4) {
          list.splice(i, 1);
          continue;
        }
        const rad = age * 5;
        const n = Math.max(8, Math.round(rad * 5));
        for (let k = 0; k < n; k++) {
          if (hash(k, i + 1) < age / 2.4) continue;
          const an = (k / n) * Math.PI * 2;
          const c = Math.cos(an);
          const s = Math.sin(an);
          const glyph = Math.abs(c) > 0.8 ? "|" : Math.abs(s) > 0.8 ? "-" : c * s > 0 ? "\\" : "/";
          g.put(r.x + c * rad, r.y + s * rad, glyph, slot);
        }
      }
    },
  };
}

/**
 * Mounts a scene on a canvas that fills its parent. Returns controls for
 * the theme, and a stop() for cleanup.
 */
export function mountScene(canvas, scene, { theme, reduced, onPoke }) {
  const ctx = canvas.getContext("2d");
  const host = canvas.parentElement;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // `palette` is the theme name, so a scene can change behaviour too (a bird sleeps at night).
  const g = { cols: 0, rows: 0, t: 0, dt: 0, px: -99, py: -99, put: null, state: {}, palette: theme };
  let glyphs, ink, tiles;
  let palette = scene.palettes[theme];
  const font = "500 10px 'Geist Mono Variable', ui-monospace, monospace";
  let visible = false;
  let raf = 0;
  let last = 0;
  let acc = 0;
  const start = performance.now();

  g.put = (x, y, glyph, fg, bg = 0) => {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= g.cols || cy >= g.rows) return;
    const i = cy * g.cols + cx;
    glyphs[i] = glyph ? glyph.charCodeAt(0) : 32;
    ink[i] = fg;
    tiles[i] = bg;
  };

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (width < 1 || height < 1) return;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const cols = Math.ceil(width / CELL);
    const rows = Math.ceil(height / CELL);
    if (cols === g.cols && rows === g.rows) return;
    g.cols = cols;
    g.rows = rows;
    glyphs = new Uint16Array(cols * rows);
    ink = new Uint8Array(cols * rows);
    tiles = new Uint8Array(cols * rows);
    g.state = {};
    try {
      scene.init(g);
    } catch (error) {
      broken = true;
      if (import.meta.env.DEV) console.warn("[ascii scene]", error);
      return;
    }
    frame(0);
  }

  function paint() {
    const n = g.cols * g.rows;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, g.cols * CELL, g.rows * CELL);
    for (let slot = 1; slot < palette.length; slot++) {
      ctx.fillStyle = palette[slot];
      for (let i = 0; i < n; i++) {
        if (tiles[i] === slot) ctx.fillRect((i % g.cols) * CELL, Math.floor(i / g.cols) * CELL, CELL - 1, CELL - 1);
      }
    }
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let slot = 1; slot < palette.length; slot++) {
      ctx.fillStyle = palette[slot];
      for (let i = 0; i < n; i++) {
        if (ink[i] === slot && glyphs[i] > 32) {
          ctx.fillText(String.fromCharCode(glyphs[i]), (i % g.cols) * CELL + CELL / 2 - 0.5, Math.floor(i / g.cols) * CELL + CELL / 2 + 0.5);
        }
      }
    }
  }

  let broken = false;

  function frame(dt) {
    if (!glyphs || broken) return;
    g.t = (performance.now() - start) / 1000;
    g.dt = dt;
    glyphs.fill(0);
    ink.fill(0);
    tiles.fill(0);
    try {
      scene.draw(g, dt);
      paint();
    } catch (error) {
      // Decoration must never take the page down: stop this scene quietly.
      broken = true;
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (import.meta.env.DEV) console.warn("[ascii scene]", error);
    }
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    // Hold still while the page cross-fades between themes.
    if (document.documentElement.dataset.themeTransition !== undefined) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    if (acc < 1 / FPS) return;
    frame(acc);
    acc = 0;
  }

  function schedule() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (reduced || !visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  const onMove = (event) => {
    if (event.pointerType !== "mouse") return;
    const rect = host.getBoundingClientRect();
    g.px = (event.clientX - rect.left) / CELL;
    g.py = (event.clientY - rect.top) / CELL;
    scene.hover?.(g);
  };
  const onLeave = () => {
    g.px = g.py = -99;
  };
  const onDown = (event) => {
    const rect = host.getBoundingClientRect();
    const x = (event.clientX - rect.left) / CELL;
    const y = (event.clientY - rect.top) / CELL;
    scene.poke?.(g, x, y);
    onPoke?.();
    if (reduced) frame(0);
  };

  const sized = new ResizeObserver(resize);
  sized.observe(host);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  seen.observe(host);
  host.addEventListener("pointermove", onMove, { passive: true });
  host.addEventListener("pointerleave", onLeave);
  host.addEventListener("pointerdown", onDown);
  document.addEventListener("visibilitychange", schedule);
  document.fonts?.ready.then(() => frame(0));
  resize();

  return {
    setTheme(next) {
      palette = scene.palettes[next] ?? palette;
      g.palette = next;
      frame(0);
    },
    stop() {
      cancelAnimationFrame(raf);
      sized.disconnect();
      seen.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", schedule);
    },
  };
}
