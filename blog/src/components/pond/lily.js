// Lily pads: flat leaves resting on the surface. They sit above every fish,
// so the fish slide underneath them, and they throw the longest shadows.
const TAU = Math.PI * 2;

const COLORS = {
  light: { leaf: ["#4f8a3c", "#5e9846", "#467f37"], rim: "#2e5a26", vein: "rgba(225,245,200,0.28)", lit: "rgba(235,255,210,0.35)", flower: ["#f6e9ef", "#f2b8cb"] },
  dark: { leaf: ["#24452a", "#2a4f2f", "#203d25"], rim: "#122417", vein: "rgba(170,210,160,0.16)", lit: "rgba(190,230,170,0.14)", flower: ["#b9adb3", "#a7768a"] },
};

export class LilyPad {
  constructor(rand, size, flower) {
    this.r = (26 + rand() * 10) * size;
    this.length = this.r * 2.2; // for the area that gets redrawn round it
    this.x = -999;
    this.y = -999;
    this.vx = 0;
    this.vy = 0;
    this.angle = rand() * TAU;
    this.spin = (rand() - 0.5) * 0.04;
    this.notch = 0.32 + rand() * 0.12;
    this.tone = Math.floor(rand() * 3);
    this.flower = flower;
    this.phase = rand() * TAU;
    this.layer = 0;
    this.disp = [{ x: this.x, y: this.y }];
  }

  place(x, y) {
    this.x = x;
    this.y = y;
    this.disp[0] = { x, y };
  }

  scare(x, y, radius) {
    const dx = this.x - x;
    const dy = this.y - y;
    const d = Math.hypot(dx, dy);
    if (d > radius || d === 0) return;
    // the ripple nudges it away, a little turn as it goes
    const k = (1 - d / radius) * 70;
    this.vx += (dx / d) * k;
    this.vy += (dy / d) * k;
    this.spin += (Math.random() - 0.5) * 0.5 * (1 - d / radius);
  }

  update(dt, t, home, card) {
    // drift slowly towards its spot, bobbing on the breeze
    if (home) {
      const hx = home.x + Math.sin(t * 0.07 + this.phase) * 22;
      const hy = home.y + Math.cos(t * 0.05 + this.phase * 1.3) * 14;
      this.vx += (hx - this.x) * 0.06 * dt;
      this.vy += (hy - this.y) * 0.06 * dt;
    }
    // never under the page
    if (card) {
      const m = this.r + 14;
      const l = card.left - m;
      const r = card.right + m;
      const tp = card.top - m;
      const bt = card.bottom + m;
      if (this.x > l && this.x < r && this.y > tp && this.y < bt) {
        const exits = [
          [this.x - l, -1, 0],
          [r - this.x, 1, 0],
          [this.y - tp, 0, -1],
          [bt - this.y, 0, 1],
        ].sort((a, b) => a[0] - b[0]);
        this.vx += exits[0][1] * 120 * dt;
        this.vy += exits[0][2] * 120 * dt;
      }
    }
    const drag = Math.exp(-dt * 0.9);
    this.vx *= drag;
    this.vy *= drag;
    this.spin *= Math.exp(-dt * 0.5);
    this.spin += (Math.sin(t * 0.11 + this.phase) * 0.02 - this.spin) * dt * 0.2;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle += this.spin * dt;
    this.disp[0] = { x: this.x, y: this.y };
  }

  draw(ctx, dark) {
    const c = dark ? COLORS.dark : COLORS.light;
    const { r, notch } = this;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // a round leaf with a slit to the middle
    const leaf = new Path2D();
    leaf.moveTo(0, 0);
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const a = notch / 2 + (i / steps) * (TAU - notch);
      const k = 1 + Math.sin(a * 5 + this.phase) * 0.015;
      leaf.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k);
    }
    leaf.closePath();

    ctx.fillStyle = c.leaf[this.tone];
    ctx.fill(leaf);
    ctx.save();
    ctx.clip(leaf);
    // lit from the top left, a slight cup towards the middle
    const lx = Math.cos(-this.angle + Math.PI * 1.25) * r * 0.45;
    const ly = Math.sin(-this.angle + Math.PI * 1.25) * r * 0.45;
    const lit = ctx.createRadialGradient(lx, ly, 0, 0, 0, r * 1.15);
    lit.addColorStop(0, c.lit);
    lit.addColorStop(0.6, "rgba(0,0,0,0)");
    lit.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = lit;
    ctx.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
    // veins running out from the stem
    ctx.strokeStyle = c.vein;
    ctx.lineWidth = Math.max(0.6, r * 0.03);
    ctx.beginPath();
    for (let i = 1; i < 14; i++) {
      const a = notch / 2 + (i / 14) * (TAU - notch);
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.cos(a + 0.12) * r * 0.5, Math.sin(a + 0.12) * r * 0.5, Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93);
    }
    ctx.stroke();
    // the curled-up rim, darker, with a thin wet highlight
    ctx.strokeStyle = c.rim;
    ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.stroke(leaf);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.97, Math.PI * 1.05 - this.angle, Math.PI * 1.55 - this.angle);
    ctx.stroke();

    if (this.flower) {
      // a small water lily, petals in two rings
      const fx = r * 0.18;
      const fy = -r * 0.12;
      for (const [ring, n, len, col] of [[0, 9, r * 0.42, c.flower[0]], [1, 7, r * 0.3, c.flower[1]]]) {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + ring * 0.3 + this.phase;
          ctx.save();
          ctx.translate(fx, fy);
          ctx.rotate(a);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(len * 0.55, 0, len * 0.55, len * 0.2, 0, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = "rgba(120,60,80,0.18)";
          ctx.lineWidth = 0.5;
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.fillStyle = "#f2c94c";
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.09, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}
