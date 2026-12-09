// A koi is a spine of points: the head steers, every other point follows at
// a fixed distance, so the body bends and the tail swings on its own.
const TAU = Math.PI * 2;
const SEGMENTS = 14;

const VARIETIES = [
  { base: "#f3ece2", fin: "#f1e4d2", patches: ["#e04a2a", "#e85a30"] }, // kohaku
  { base: "#ee8a2e", fin: "#f0c99c", sheen: "rgba(255,225,170,0.45)", patches: ["#f6d7a6"], speck: "#fff3dc", specks: 26 }, // orange ogon, white flecks
  { base: "#f2b530", fin: "#f1d58a", sheen: "rgba(255,240,190,0.45)", patches: ["#1b1916"], speck: "#3a2c14", specks: 18 }, // ki utsuri
  { base: "#d5dfe9", fin: "#e9ebeb", patches: ["#e8752f", "#ef8a3e"], speck: "#26282c", specks: 34 }, // asagi, pale blue with freckles
  { base: "#f3ece2", fin: "#efe2d0", patches: ["#df4d2b", "#1f1f22"], speck: "#1f1f22", specks: 10 }, // sanke
  { base: "#1e1e21", fin: "#4a4a4e", patches: ["#e0592d", "#f1ece2"] }, // showa
];


const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Koi {
  constructor(rand, w, h, index) {
    this.rand = rand;
    this.variety = VARIETIES[index % VARIETIES.length];
    this.length = 82 + rand() * 40;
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
    // freckles, fixed in place on the body
    this.specks = Array.from({ length: this.variety.specks ?? 0 }, () => ({ at: 0.06 + rand() * 0.72, side: (rand() - 0.5) * 1.7, r: 0.35 + rand() * 0.8 }));
    // patches sit at fixed spots along the body
    this.spots = Array.from({ length: 2 + Math.floor(rand() * 4) }, () => ({
      at: 0.08 + rand() * 0.62,
      side: (rand() - 0.5) * 1.1,
      size: 0.45 + rand() * 0.6,
      color: this.variety.patches[Math.floor(rand() * this.variety.patches.length)],
      blobs: Array.from({ length: 3 }, () => ({ dx: (rand() - 0.5) * 1.2, dy: (rand() - 0.5) * 0.7, r: 0.55 + rand() * 0.5, rot: (rand() - 0.5) * 0.8 })),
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

  // position, heading and sideways normal at a point along the body (0..1)
  at(f) {
    const n = this.points.length - 1;
    const x = Math.min(n - 1e-3, Math.max(0, f * n));
    const i = Math.floor(x);
    const k = x - i;
    const a = this.points[i];
    const b = this.points[i + 1];
    const ang = Math.atan2(a.y - b.y, a.x - b.x);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, ang, nx: -Math.sin(ang), ny: Math.cos(ang) };
  }

  // a soft fin: filled translucent, with a few rays drawn through it
  fin(ctx, x, y, ang, len, wide, color, rays) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, -wide * 0.25);
    ctx.bezierCurveTo(len * 0.35, -wide * 0.9, len * 0.9, -wide * 0.7, len, -wide * 0.05);
    ctx.bezierCurveTo(len * 0.95, wide * 0.45, len * 0.4, wide * 0.55, 0, wide * 0.25);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (rays) {
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 0.6;
      for (let r = 0; r < 5; r++) {
        const t = (r + 0.5) / 5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.5, (t - 0.5) * wide * 1.1, len * (0.75 + 0.2 * Math.sin(t * Math.PI)), (t - 0.62) * wide * 1.2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  fins(ctx, color, rays = false) {
    const w = this.width;
    const flap = Math.sin(this.beat * 0.9) * 0.3;
    // pectoral fins, just behind the head; the big ones that paddle
    const pec = this.at(0.24);
    for (const side of [1, -1]) {
      const ang = pec.ang + Math.PI + side * (1.15 + flap * side * 0.5 + this.flee * 0.5);
      this.fin(ctx, pec.x + pec.nx * w * 0.5 * side, pec.y + pec.ny * w * 0.5 * side, ang, w * 2.0, w * 1.1, color, rays);
    }
    // pelvic fins, smaller, further back
    const pel = this.at(0.52);
    for (const side of [1, -1]) {
      const ang = pel.ang + Math.PI + side * (0.85 - flap * 0.3);
      this.fin(ctx, pel.x + pel.nx * w * 0.35 * side, pel.y + pel.ny * w * 0.35 * side, ang, w * 1.1, w * 0.6, color, rays);
    }
    // the tail: a long flowing fan whose tips lag behind the body's swing
    const n = this.points.length;
    const a = this.points[n - 1];
    const b = this.points[n - 3];
    const tailAng = Math.atan2(a.y - b.y, a.x - b.x) + Math.sin(this.beat - 1.2) * 0.35;
    const len = this.length * 0.4;
    const sway = Math.sin(this.beat - 2) * w * 0.45;
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(tailAng);
    ctx.beginPath();
    ctx.moveTo(-3, -w * 0.12);
    ctx.bezierCurveTo(len * 0.35, -w * 0.4, len * 0.7, -w * 1.1 + sway, len * 1.02, -w * 1.4 + sway);
    ctx.bezierCurveTo(len * 0.85, -w * 0.6 + sway, len * 0.62, sway * 0.4, len * 0.7, sway * 0.3);
    ctx.bezierCurveTo(len * 0.62, sway * 0.4, len * 0.85, w * 0.6 + sway, len * 1.02, w * 1.4 + sway);
    ctx.bezierCurveTo(len * 0.7, w * 1.1 + sway, len * 0.35, w * 0.4, -3, w * 0.12);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (rays) {
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.lineWidth = 0.6;
      for (let r = -3; r <= 3; r++) {
        const t = r / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.5, t * w * 0.5 + sway * 0.3, len * (0.95 - Math.abs(t) * 0.05 - (1 - Math.abs(t)) * 0.2), t * w * 1.3 + sway);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  draw(ctx) {
    const { base } = this.variety;
    const w = this.width;
    const n = this.points.length;

    // shadow on the floor, offset like the sun is up and to the left
    ctx.save();
    ctx.translate(8, 11);
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#001014";
    this.bodyPath(ctx);
    ctx.fill();
    this.fins(ctx, "#001014");
    ctx.restore();

    // fins sit under the body and let the floor show through
    ctx.globalAlpha = 0.62;
    this.fins(ctx, this.variety.fin ?? base, true);
    ctx.globalAlpha = 1;

    // dorsal fin: a thin ribbon along the back that ripples as it swims
    const back = [];
    for (let f = 0.22; f <= 0.66; f += 0.04) back.push(this.at(f));

    this.bodyPath(ctx);
    ctx.fillStyle = base;
    ctx.fill();

    ctx.save();
    this.bodyPath(ctx);
    ctx.clip();

    // markings: each patch is a few overlapping blobs, so the edges are uneven
    for (const spot of this.spots) {
      const p = this.at(spot.at);
      const off = spot.side * this.widthAt(spot.at);
      const cx = p.x + p.nx * off;
      const cy = p.y + p.ny * off;
      ctx.fillStyle = spot.color;
      for (const blob of spot.blobs) {
        ctx.beginPath();
        ctx.ellipse(
          cx + Math.cos(p.ang) * blob.dx * w + p.nx * blob.dy * w,
          cy + Math.sin(p.ang) * blob.dx * w + p.ny * blob.dy * w,
          w * spot.size * blob.r * 1.35,
          w * spot.size * blob.r,
          p.ang + blob.rot,
          0,
          TAU,
        );
        ctx.fill();
      }
    }

    if (this.specks.length) {
      ctx.fillStyle = this.variety.speck;
      for (const k of this.specks) {
        const p = this.at(k.at);
        const off = k.side * this.widthAt(k.at);
        ctx.beginPath();
        ctx.arc(p.x + p.nx * off, p.y + p.ny * off, k.r * Math.max(0.6, w * 0.07), 0, TAU);
        ctx.fill();
      }
    }

    // scales: a fine net of little arcs over the back half of the body
    ctx.strokeStyle = "rgba(0,0,0,0.09)";
    ctx.lineWidth = 0.55;
    for (let f = 0.2; f < 0.82; f += 0.055) {
      const p = this.at(f);
      const half = this.widthAt(f);
      for (let s = -2; s <= 2; s++) {
        const o = (s / 2.6) * half + ((Math.round(f * 18) % 2) * half) / 5.2;
        const x = p.x + p.nx * o;
        const y = p.y + p.ny * o;
        ctx.beginPath();
        ctx.arc(x, y, w * 0.16, p.ang + Math.PI * 0.55, p.ang + Math.PI * 1.45);
        ctx.stroke();
      }
    }

    // round the body off: darker at the flanks, light down the spine
    ctx.lineJoin = "round";
    this.bodyPath(ctx);
    ctx.strokeStyle = "rgba(0,12,16,0.22)";
    ctx.lineWidth = w * 0.5;
    ctx.stroke();
    ctx.lineCap = "round";
    ctx.strokeStyle = this.variety.sheen ?? "rgba(255,255,255,0.2)";
    ctx.lineWidth = w * 0.32;
    ctx.beginPath();
    ctx.moveTo(this.points[1].x, this.points[1].y);
    for (let i = 2; i < n - 3; i++) ctx.lineTo(this.points[i].x, this.points[i].y);
    ctx.stroke();
    ctx.restore();

    // dorsal ribbon on top of the body
    ctx.strokeStyle = "rgba(0,10,14,0.16)";
    ctx.lineWidth = w * 0.18;
    ctx.beginPath();
    back.forEach((p, i) => {
      const wob = Math.sin(this.beat * 1.4 - i * 0.9) * w * 0.12;
      const x = p.x + p.nx * wob;
      const y = p.y + p.ny * wob;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // head: barbels, eyes with a glint
    const h = this.at(0);
    const nose = { x: h.x + Math.cos(h.ang) * w * 0.55, y: h.y + Math.sin(h.ang) * w * 0.55 };
    ctx.strokeStyle = "rgba(40,30,25,0.45)";
    ctx.lineWidth = 0.7;
    for (const side of [1, -1]) {
      ctx.beginPath();
      ctx.moveTo(nose.x + h.nx * w * 0.18 * side, nose.y + h.ny * w * 0.18 * side);
      ctx.quadraticCurveTo(
        nose.x + Math.cos(h.ang) * w * 0.25 + h.nx * w * 0.45 * side,
        nose.y + Math.sin(h.ang) * w * 0.25 + h.ny * w * 0.45 * side,
        nose.x - Math.cos(h.ang) * w * 0.05 + h.nx * w * 0.62 * side,
        nose.y - Math.sin(h.ang) * w * 0.05 + h.ny * w * 0.62 * side,
      );
      ctx.stroke();
    }
    for (const side of [1, -1]) {
      const ex = h.x + Math.cos(h.ang) * w * 0.3 + h.nx * w * 0.42 * side;
      const ey = h.y + Math.sin(h.ang) * w * 0.3 + h.ny * w * 0.42 * side;
      const r = Math.max(1, w * 0.1);
      ctx.fillStyle = "rgba(12,10,10,0.9)";
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.beginPath();
      ctx.arc(ex - r * 0.35, ey - r * 0.35, r * 0.35, 0, TAU);
      ctx.fill();
    }
  }
}
