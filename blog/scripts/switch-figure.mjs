// Draws the exploded key switch on the home page as isometric line art and
// writes src/components/home/switch-figure.json. Run: node scripts/switch-figure.mjs
// Units are roughly millimetres, z is up.
import fs from "node:fs";

const S = 7.2; // px per unit
const C = Math.cos(Math.PI / 6), N = Math.sin(Math.PI / 6);
const iso = ([x, y, z]) => [(x - y) * C * S, ((x + y) * N - z) * S];
const r = (n) => Math.round(n * 10) / 10;
const path = (pts, close = true) => "M" + pts.map((p) => iso(p).map(r).join(" ")).join("L") + (close ? "Z" : "");

// a box or a tapered box. Visible from this camera: top, +x side, +y side.
function frustum({ x = 0, y = 0, z, w, d, h, tw = w, td = d, dx = 0, dy = 0 }) {
  const b = (u, v) => [x + u * w / 2, y + v * d / 2, z];
  const t = (u, v) => [x + dx + u * tw / 2, y + dy + v * td / 2, z + h];
  return {
    top: path([t(-1, -1), t(1, -1), t(1, 1), t(-1, 1)]),
    right: path([b(1, -1), b(1, 1), t(1, 1), t(1, -1)]),
    left: path([b(-1, 1), b(1, 1), t(1, 1), t(-1, 1)]),
  };
}

function circle(cx, cy, z, rad, n = 48) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, z];
  });
}

// a vertical cylinder: its side silhouette and its top ellipse
function cylinder(cx, cy, z, rad, h) {
  const top = circle(cx, cy, z + h, rad), bot = circle(cx, cy, z, rad);
  const sx = top.map((p) => iso(p)[0]);
  const iL = sx.indexOf(Math.min(...sx)), iR = sx.indexOf(Math.max(...sx));
  // front half of the bottom ellipse runs from the right silhouette to the left one through +x+y
  const front = [];
  for (let i = iR; ; i = (i + 1) % bot.length) { front.push(bot[i]); if (i === iL) break; }
  const side = [top[iR], ...front, top[iL]];
  return { side: path(side), top: path(top) };
}

function helix(cx, cy, z, rad, h, turns) {
  const n = Math.round(turns * 40);
  return path(Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, z + (i / n) * h];
  }), false);
}

const parts = [];
const add = (id, label, side, anchor, shapes) => parts.push({ id, label, side, anchor: iso(anchor).map(r), shapes });

// pcb with a few traces and the neighbouring switch holes
{
  const z = 0, h = 1.6;
  const f = frustum({ z, w: 40, d: 34, h });
  const shapes = [
    { d: f.right, tone: "side" }, { d: f.left, tone: "face" }, { d: f.top, tone: "face" },
    { d: path(circle(0, 0, z + h, 2.2)), tone: "hole" },
    { d: path(circle(-3.8, 2.4, z + h, 0.9)), tone: "hole" },
    { d: path(circle(2.6, 4.6, z + h, 0.9)), tone: "hole" },
    { d: path([[-3.8, 2.4, h], [-3.8, 11, h], [6, 11, h], [6, 17, h]], false), tone: "trace" },
    { d: path([[2.6, 4.6, h], [11, 4.6, h], [11, 12, h], [20, 12, h]], false), tone: "trace" },
    { d: path([[-12, -17, h], [-12, -6, h], [-20, -6, h]], false), tone: "trace" },
    { d: path(circle(14, -9, z + h, 1.2)), tone: "pad" },
    { d: path(circle(-14, 9, z + h, 1.2)), tone: "pad" },
  ];
  add("pcb", "pcb", "left", [-20, 10, h], shapes);
}

// bottom housing, with its pins and the post the spring sits on
{
  const z = 13;
  const pins = [[-3.8, 2.4], [2.6, 4.6]].map(([x, y]) => cylinder(x, y, z - 4, 0.6, 4));
  const post = cylinder(0, 0, z - 3.5, 2, 3.5);
  const f = frustum({ z, w: 14, d: 14, h: 5.5 });
  add("bottom", "bottom housing", "left", [-7, 5, z + 3], [
    ...pins.map((p) => ({ d: p.side, tone: "side" })),
    { d: post.side, tone: "side" },
    { d: f.right, tone: "side" }, { d: f.left, tone: "face" }, { d: f.top, tone: "face" },
    { d: path(circle(0, 0, z + 5.5, 2.9)), tone: "hole" },
    { d: path([[-5.2, -5.2, z + 5.5], [-1.5, -5.2, z + 5.5], [-1.5, -3, z + 5.5], [-5.2, -3, z + 5.5]]), tone: "hole" },
  ]);
}

// the spring
{
  const z = 27;
  add("spring", "spring", "right", [2.55, -0.6, z + 6], [{ d: helix(0, 0, z, 2.55, 12, 8.5), tone: "wire" }]);
}

// the stem: a slider with the cross the keycap clips onto
{
  const z = 47;
  const body = frustum({ z, w: 7.4, d: 5.6, h: 5.4 });
  const a = frustum({ z: z + 5.4, w: 4.8, d: 1.4, h: 4.6 });
  const b = frustum({ z: z + 5.4, w: 1.4, d: 4.8, h: 4.6 });
  add("stem", "stem", "right", [3.7, 0, z + 2.6], [
    { d: body.right, tone: "side" }, { d: body.left, tone: "face" }, { d: body.top, tone: "face" },
    { d: b.right, tone: "side" }, { d: b.left, tone: "face" }, { d: b.top, tone: "face" },
    { d: a.right, tone: "side" }, { d: a.left, tone: "face" }, { d: a.top, tone: "face" },
  ]);
}

// top housing, tapered, with the window the stem rises through
{
  const z = 63;
  const f = frustum({ z, w: 15.6, d: 15.6, h: 6.2, tw: 11.6, td: 11.6 });
  const hz = z + 6.2;
  add("top", "top housing", "left", [-7.8, 7.8, z + 1], [
    { d: f.right, tone: "side" }, { d: f.left, tone: "face" }, { d: f.top, tone: "face" },
    { d: path([[-2.9, -3.6, hz], [2.9, -3.6, hz], [2.9, 3.6, hz], [-2.9, 3.6, hz]]), tone: "hole" },
    { d: path([[-5.8, 4.4, hz], [-3.6, 4.4, hz], [-3.6, 5.8, hz], [-5.8, 5.8, hz]]), tone: "light" },
  ]);
}

// keycap, sculpted, with a dish on top and the stem socket underneath
{
  const z = 84;
  const f = frustum({ z, w: 18, d: 18, h: 9, tw: 12.6, td: 12, dx: -0.4, dy: -1.2 });
  const dish = circle(-0.4, -1.2, z + 9, 4.4, 64);
  add("keycap", "keycap", "right", [9, 0, z + 3], [
    { d: f.right, tone: "side" }, { d: f.left, tone: "face" }, { d: f.top, tone: "face" },
    { d: path(dish), tone: "dish" },
  ]);
}

// fit everything to a viewBox with room for the labels either side
const all = parts.flatMap((p) => p.shapes.flatMap((s) => [...s.d.matchAll(/-?\d+(\.\d+)?\s-?\d+(\.\d+)?/g)].map((m) => m[0].split(" ").map(Number))));
const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
const box = { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
const gutter = 150, pad = 24;
const viewBox = [r(box.minX - gutter), r(box.minY - pad), r(box.maxX - box.minX + gutter * 2), r(box.maxY - box.minY + pad * 2)];
const out = { viewBox: viewBox.join(" "), labelX: { left: r(box.minX - gutter + 8), right: r(box.maxX + gutter - 8) }, parts };
fs.writeFileSync(new URL("../src/components/home/switch-figure.json", import.meta.url), JSON.stringify(out));
console.log("viewBox", out.viewBox, "parts", parts.length);
