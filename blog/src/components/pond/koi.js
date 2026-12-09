// A koi is a spine of points: the head steers, every other point follows at
// a fixed distance, so the body bends and the tail swings on its own.
const TAU = Math.PI * 2;
const SEGMENTS = 14;

const VARIETIES = [
  { base: "#f3eee4", fin: "#f6f1ea", patches: ["#df5a2c", "#e8693a"] }, // kohaku
  { base: "#f3eee4", patches: ["#df5a2c", "#1f1f22"] }, // sanke
  { base: "#1e1e21", fin: "#3a3a3e", patches: ["#e0592d", "#f1ece2"] }, // showa
  { base: "#f0b23e", patches: ["#f7cf72"] }, // yamabuki
  { base: "#ef7b2d", patches: ["#f59a4f"] }, // orange ogon
  { base: "#f2ede3", patches: ["#202023"] }, // shiro utsuri
];

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Koi {
  constructor(rand, w, h, index) {
    this.rand = rand;
    this.variety = VARIETIES[index % VARIETIES.length];
    this.length = 58 + rand() * 34;
    this.width = this.length * 0.17;
    this.gap = this.length / SEGMENTS;
    this.base = 22 + rand() * 16; // calm swimming speed, px per second
    this.speed = this.base;
    this.angle = rand() * TAU;
    this.wander = 0;
    this.phase = rand() * TAU;
    this.flee = 0;
    this.away = 0;
    const x = rand() * w;
    const y = rand() * h;
    this.points = Array.from({ length: SEGMENTS }, (_, i) => ({
      x: x - Math.cos(this.angle) * this.gap * i,
      y: y - Math.sin(this.angle) * this.gap * i,
    }));
    // patches sit at fixed spots along the body
    this.spots = Array.from({ length: 2 + Math.floor(rand() * 4) }, () => ({
      at: 0.08 + rand() * 0.62,
      side: (rand() - 0.5) * 1.1,
      size: 0.45 + rand() * 0.6,
      color: this.variety.patches[Math.floor(rand() * this.variety.patches.length)],
    }));
  }

  get head() {
    return this.points[0];
  }

  scare(x, y, radius) {
    const dx = this.head.x - x;
    const dy = this.head.y - y;
    const d = Math.hypot(dx, dy);
    if (d > radius) return false;
    this.flee = Math.max(this.flee, 1 - (d / radius) * 0.5);
    this.away = Math.atan2(dy, dx) + (this.rand() - 0.5) * 0.6;
    return true;
  }

  update(dt, t, w, h, card) {
    const { head } = this;
    // a slow random drift in heading
    this.wander += (this.rand() - 0.5) * dt * 3;
    this.wander *= 1 - dt * 0.6;
    let tx = Math.cos(this.angle + this.wander);
    let ty = Math.sin(this.angle + this.wander);

    // keep inside the screen
    const margin = 40;
    if (head.x < margin) tx += (margin - head.x) / margin;
    if (head.x > w - margin) tx -= (head.x - (w - margin)) / margin;
    if (head.y < margin) ty += (margin - head.y) / margin;
    if (head.y > h - margin) ty -= (head.y - (h - margin)) / margin;

    // swim around the card rather than under it
    if (card) {
      const pad = 36;
      const cx = Math.max(card.left, Math.min(head.x, card.right));
      const cy = Math.max(card.top, Math.min(head.y, card.bottom));
      const inside = head.x > card.left && head.x < card.right && head.y > card.top && head.y < card.bottom;
      if (inside) {
        const exits = [
          [head.x - card.left, -1, 0],
          [card.right - head.x, 1, 0],
          [head.y - card.top, 0, -1],
          [card.bottom - head.y, 0, 1],
        ].sort((a, b) => a[0] - b[0]);
        tx += exits[0][1] * 2;
        ty += exits[0][2] * 2;
      } else {
        const dx = head.x - cx;
        const dy = head.y - cy;
        const d = Math.hypot(dx, dy);
        if (d < pad && d > 0) {
          const push = (pad - d) / pad;
          tx += (dx / d) * push * 1.6;
          ty += (dy / d) * push * 1.6;
        }
      }
    }

    if (this.flee > 0.02) {
      tx += Math.cos(this.away) * this.flee * 4;
      ty += Math.sin(this.away) * this.flee * 4;
    }

    const want = Math.atan2(ty, tx);
    const turnRate = 1.6 + this.flee * 7;
    const diff = wrapAngle(want - this.angle);
    this.angle += Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));

    this.flee *= Math.exp(-dt * 1.3);
    this.speed = this.base + this.flee * 260;

    // the body sways side to side as it swims, faster when it's in a hurry
    const beat = t * (3.2 + this.flee * 9) + this.phase;
    const heading = this.angle + Math.sin(beat) * (0.22 + this.flee * 0.18);
    head.x += Math.cos(heading) * this.speed * dt;
    head.y += Math.sin(heading) * this.speed * dt;

    // each joint can only bend so far, so the body arcs instead of folding up
    let dir = heading + Math.PI;
    for (let i = 1; i < SEGMENTS; i++) {
      const a = this.points[i - 1];
      const b = this.points[i];
      let ang = Math.atan2(b.y - a.y, b.x - a.x);
      const bend = wrapAngle(ang - dir);
      const max = 0.32;
      if (bend > max) ang = dir + max;
      else if (bend < -max) ang = dir - max;
      b.x = a.x + Math.cos(ang) * this.gap;
      b.y = a.y + Math.sin(ang) * this.gap;
      dir = ang;
    }
    this.beat = beat;
  }

  // half-width of the body at a point along it (0 = nose, 1 = tail)
  widthAt(f) {
    if (f < 0.3) return this.width * (0.45 + 0.55 * Math.sin((f / 0.3) * (Math.PI / 2)));
    return this.width * (0.12 + 0.88 * Math.pow(1 - (f - 0.3) / 0.7, 1.4));
  }

  outline() {
    const left = [];
    const right = [];
    const n = this.points.length;
    for (let i = 0; i < n; i++) {
      const p = this.points[i];
      const q = this.points[Math.min(i + 1, n - 1)];
      const r = this.points[Math.max(i - 1, 0)];
      const ang = Math.atan2(r.y - q.y, r.x - q.x);
      const half = this.widthAt(i / (n - 1));
      left.push([p.x + Math.cos(ang + Math.PI / 2) * half, p.y + Math.sin(ang + Math.PI / 2) * half]);
      right.push([p.x + Math.cos(ang - Math.PI / 2) * half, p.y + Math.sin(ang - Math.PI / 2) * half]);
    }
    return { left, right };
  }

  bodyPath(ctx) {
    const { left, right } = this.outline();
    const head = this.points[0];
    const ang = Math.atan2(head.y - this.points[1].y, head.x - this.points[1].x);
    ctx.beginPath();
    ctx.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i < left.length; i++) {
      const [x, y] = left[i];
      const [px, py] = left[i - 1];
      ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
    }
    ctx.lineTo(right[right.length - 1][0], right[right.length - 1][1]);
    for (let i = right.length - 2; i >= 0; i--) {
      const [x, y] = right[i];
      const [px, py] = right[i + 1];
      ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
    }
    ctx.lineTo(right[0][0], right[0][1]);
    // rounded nose
    ctx.quadraticCurveTo(head.x + Math.cos(ang) * this.width * 0.9, head.y + Math.sin(ang) * this.width * 0.9, left[0][0], left[0][1]);
    ctx.closePath();
  }

  fins(ctx, color) {
    const p = this.points[3];
    const q = this.points[4];
    const ang = Math.atan2(p.y - q.y, p.x - q.x);
    const flap = Math.sin(this.beat * 0.9) * 0.25;
    ctx.fillStyle = color;
    for (const side of [1, -1]) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang + side * (2.2 + flap));
      ctx.beginPath();
      ctx.ellipse(this.width * 0.95, 0, this.width * 1.0, this.width * 0.45, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    // tail: two soft lobes that trail the last segment
    const n = this.points.length;
    const a = this.points[n - 1];
    const b = this.points[n - 3];
    const tailAng = Math.atan2(a.y - b.y, a.x - b.x) + Math.sin(this.beat - 1.2) * 0.35;
    const len = this.length * 0.36;
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(tailAng);
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    const sway = Math.sin(this.beat - 2) * this.width * 0.35;
    ctx.quadraticCurveTo(len * 0.45, -this.width * 0.3, len, -this.width * 1.25 + sway);
    ctx.quadraticCurveTo(len * 0.62, sway * 0.5, len, this.width * 1.25 + sway);
    ctx.quadraticCurveTo(len * 0.45, this.width * 0.3, -2, 0);
    ctx.fill();
    ctx.restore();
  }

  draw(ctx) {
    const { base } = this.variety;
    // shadow on the floor, a little offset like the sun is up and to the left
    ctx.save();
    ctx.translate(7, 10);
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = "#000";
    this.bodyPath(ctx);
    ctx.fill();
    this.fins(ctx, "#000");
    ctx.restore();

    ctx.globalAlpha = 0.42;
    this.fins(ctx, this.variety.fin ?? base);
    ctx.globalAlpha = 1;

    this.bodyPath(ctx);
    ctx.fillStyle = base;
    ctx.fill();

    ctx.save();
    this.bodyPath(ctx);
    ctx.clip();
    const n = this.points.length;
    for (const spot of this.spots) {
      const i = Math.min(n - 2, Math.floor(spot.at * (n - 1)));
      const p = this.points[i];
      const q = this.points[i + 1];
      const ang = Math.atan2(p.y - q.y, p.x - q.x);
      const off = spot.side * this.widthAt(spot.at);
      ctx.fillStyle = spot.color;
      ctx.beginPath();
      ctx.ellipse(
        p.x + Math.cos(ang + Math.PI / 2) * off,
        p.y + Math.sin(ang + Math.PI / 2) * off,
        this.width * spot.size * 1.4,
        this.width * spot.size,
        ang,
        0,
        TAU,
      );
      ctx.fill();
    }
    // a soft highlight down the back
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = this.width * 0.35;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(this.points[1].x, this.points[1].y);
    for (let i = 2; i < n - 3; i++) ctx.lineTo(this.points[i].x, this.points[i].y);
    ctx.stroke();
    ctx.restore();

    // eyes
    const h = this.points[0];
    const k = this.points[1];
    const ang = Math.atan2(h.y - k.y, h.x - k.x);
    ctx.fillStyle = "rgba(10,10,12,0.85)";
    for (const side of [1, -1]) {
      ctx.beginPath();
      ctx.arc(
        h.x + Math.cos(ang) * this.width * 0.35 + Math.cos(ang + side * Math.PI / 2) * this.width * 0.45,
        h.y + Math.sin(ang) * this.width * 0.35 + Math.sin(ang + side * Math.PI / 2) * this.width * 0.45,
        Math.max(1, this.width * 0.09),
        0,
        TAU,
      );
      ctx.fill();
    }
  }
}
