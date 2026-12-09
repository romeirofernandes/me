import { seeded } from "./random";

// The bottom of the pond: water tint, sand, a few stones and some weeds.
// Drawn once per size/theme into a canvas that the water shader refracts.
const THEMES = {
  light: { deep: "#22442f", shallow: "#457a58", sand: [200, 226, 205], stone: ["#3c4a40", "#5a5f3a", "#2f3b34", "#6b6a44"], weed: ["#0e2614", "#173a1d", "#24502a"] },
  dark: { deep: "#06120d", shallow: "#10281d", sand: [110, 150, 120], stone: ["#1c2620", "#262a1a", "#18201b"], weed: ["#06140a", "#0b2010", "#123018"] },
};

export function drawFloor(canvas, dark) {
  const ctx = canvas.getContext("2d");
  const { width: w, height: h } = canvas;
  const c = dark ? THEMES.dark : THEMES.light;
  const rand = seeded(7);

  const base = ctx.createRadialGradient(w * 0.45, h * 0.4, 0, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.6);
  base.addColorStop(0, c.shallow);
  base.addColorStop(1, c.deep);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // patches of deeper and lighter water so the floor isn't flat
  for (let i = 0; i < 26; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = (0.08 + rand() * 0.18) * Math.max(w, h);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() > 0.5;
    g.addColorStop(0, light ? "rgba(255,255,255,0.06)" : "rgba(0,10,12,0.14)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // sand grain
  const grains = Math.round((w * h) / 90);
  for (let i = 0; i < grains; i++) {
    const [r, g, b] = c.sand;
    ctx.fillStyle = `rgba(${r},${g},${b},${0.03 + rand() * 0.07})`;
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 1.4, 1 + rand() * 1.4);
  }

  const scale = Math.min(1.1, Math.min(w, h) / 600);

  // stones, each with a soft shadow and a lit top
  // a few big smooth stones, the kind that sit on a pond floor
  for (let i = 0; i < 16; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const rx = (14 + rand() * 26) * scale;
    const ry = rx * (0.6 + rand() * 0.35);
    const rot = rand() * Math.PI;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.beginPath();
    ctx.ellipse(rx * 0.25, ry * 0.35, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2);
    ctx.filter = "blur(3px)";
    ctx.fill();
    ctx.filter = "none";
    const g = ctx.createRadialGradient(-rx * 0.35, -ry * 0.4, 0, 0, 0, rx);
    const tone = c.stone[Math.floor(rand() * c.stone.length)];
    g.addColorStop(0, "rgba(235,245,225,0.42)");
    g.addColorStop(0.3, tone);
    g.addColorStop(1, "rgba(0,0,0,0.5)");
    ctx.fillStyle = g;
    // pebbles are lumpy, not eggs: wobble the outline a little
    ctx.globalAlpha = 0.85 + rand() * 0.15;
    ctx.beginPath();
    const lumps = [rand(), rand(), rand()];
    for (let a = 0; a <= 24; a++) {
      const t = (a / 24) * Math.PI * 2;
      const k = 1 + Math.sin(t * 2 + lumps[0] * 6) * 0.07 + Math.sin(t * 3 + lumps[1] * 6) * 0.05;
      const px = Math.cos(t) * rx * k;
      const py = Math.sin(t) * ry * k;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // weeds: clumps of thin curved blades, mostly near the edges
  for (let i = 0; i < 16; i++) {
    const edge = rand() < 0.7;
    const x = edge ? (rand() < 0.5 ? rand() * w * 0.12 : w - rand() * w * 0.12) : rand() * w;
    const y = rand() * h;
    // a tuft fans out from one root, like grass growing from the bottom
    const blades = 7 + Math.floor(rand() * 8);
    const lean = rand() * Math.PI * 2;
    for (let b = 0; b < blades; b++) {
      const angle = lean + (rand() - 0.5) * 1.5;
      const len = (50 + rand() * 110) * scale;
      const bend = (rand() - 0.5) * 1.2;
      const tipX = x + Math.cos(angle) * len;
      const tipY = y + Math.sin(angle) * len;
      const midX = x + Math.cos(angle + bend) * len * 0.55;
      const midY = y + Math.sin(angle + bend) * len * 0.55;
      const width = (2 + rand() * 3) * scale;
      const nx = -Math.sin(angle) * width;
      const ny = Math.cos(angle) * width;
      ctx.fillStyle = c.weed[Math.floor(rand() * c.weed.length)];
      ctx.globalAlpha = 0.75 + rand() * 0.25;
      ctx.beginPath();
      ctx.moveTo(x + nx, y + ny);
      ctx.quadraticCurveTo(midX + nx, midY + ny, tipX, tipY);
      ctx.quadraticCurveTo(midX - nx, midY - ny, x - nx, y - ny);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
