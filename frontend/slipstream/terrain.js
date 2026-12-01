import { SIZE } from "./flight.js";
import { stations } from "./stations.js";
import { koi, paintKoi } from "../src/components/art/scenes.js";
import { paintBlossom } from "../src/components/art/blossoms.js";

const mask = SIZE - 1;
export const indexAt = (x, z) => (z & mask) * SIZE + (x & mask);
const colors = [
  "#376c7c",
  "#477f88",
  "#55939a",
  "#75aca8",
  "#a2c6af",
  "#ede4bf",
  "#d2c79b",
  "#97af85",
  "#819e77",
  "#618875",
  "#51786c",
  "#466f69",
  "#657e77",
  "#99a89d",
  "#c4c9b5",
  "#e4e3cc",
];
const waterlines = [
  -45, -28, -17, -8, -3, 0.7, 2, 5, 8, 12, 18, 26, 34, 42, 51,
];
function rgb(hex) {
  return parseInt(hex.slice(1), 16);
}
const palette = colors.map(rgb);

function stampArt(ctx) {
  const cell = 2;
  function pen(x0, z0, ink) {
    return (x, y, char, fg, bg) => {
      const left = x0 + x * cell,
        top = z0 + y * cell;
      if (bg) {
        ctx.fillStyle = ink[bg];
        ctx.fillRect(left, top, cell, cell);
      }
      ctx.font = "3px monospace";
      ctx.fillStyle = ink[fg];
      ctx.fillText(char, left, top + 2);
    };
  }
  for (let i = 0; i < 9; i++) {
    const put = pen(
      406 + (i % 3) * 27,
      375 + Math.floor(i / 3) * 20,
      koi.palettes.sunset,
    );
    paintKoi(
      { put, t: i },
      { x: 0, y: 0, len: 13 + (i % 5), a: i * 0.7, beat: 1, phase: i, seed: i },
    );
  }
  const petals = ["", "#554e43", "#fff1c9", "#efa14e", "#d97769", "#e3b54b"];
  for (let i = 0; i < 22; i++) {
    const theta = i * 2.4,
      r = Math.sqrt(i) * 3;
    paintBlossom(
      pen(470 + Math.cos(theta) * r * 1.5, 519 + Math.sin(theta) * r, petals),
      0,
      0,
      i % 3,
      { ink: 1, white: 2, centre: 3, petalA: 4, petalB: 5 },
    );
  }
}

// Bake elevation, colour and glyphs once. Both the horizon renderer and the
// overhead chart sample this same periodic relief map, including all coastlines.
export function makeTerrain() {
  const relief = new Uint8Array(SIZE * SIZE);
  const map = document.createElement("canvas");
  map.width = map.height = SIZE;
  const ctx = map.getContext("2d", { willReadFrequently: true });
  const pixels = ctx.createImageData(SIZE, SIZE);
  const data = pixels.data;
  let seed = 17;
  const rand = () =>
    ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296;
  const gradients = Float32Array.from({ length: 65536 }, rand);
  function noise(x, z, scale) {
    const a = x / scale,
      b = z / scale,
      i = Math.floor(a),
      j = Math.floor(b),
      m = SIZE / scale - 1;
    let u = a - i,
      v = b - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const n = (dx, dz) => gradients[((i + dx) & m) + (((j + dz) & m) << 8)];
    return (
      (n(0, 0) * (1 - u) + n(1, 0) * u) * (1 - v) +
      (n(0, 1) * (1 - u) + n(1, 1) * u) * v
    );
  }
  const islands = [
    ...stations.map((s, i) => [s.x + (i % 2 ? -58 : 58), s.z + 36, 114, 88]),
    [370, 655, 83, 143],
    [623, 690, 47, 129],
    [50, 580, 75, 90],
    [631, 129, 45, 59],
    [755, 420, 66, 52],
    [329, 121, 86, 85],
  ];
  const forms = new Float32Array(SIZE * SIZE).fill(-110);
  for (const [cx, cz, rx, rz] of islands) {
    for (let z = -rz * 2; z <= rz * 2; z++)
      for (let x = -rx * 2; x <= rx * 2; x++) {
        const i = indexAt(cx + x, cz + z);
        forms[i] = Math.max(forms[i], (1 - Math.hypot(x / rx, z / rz)) * 60);
      }
  }
  // Carve level airfields into the five inhabited islands. A smooth shoulder
  // blends the threshold into the surrounding hills.
  const airfields = new Float32Array(SIZE * SIZE);
  for (const station of stations) {
    for (let z = -75; z <= 75; z++)
      for (let x = -75; x <= 75; x++) {
        const d = Math.hypot(x / 60, z / 74);
        if (d < 1)
          airfields[indexAt(station.x + x, station.z + z)] = Math.min(
            1,
            (1 - d) * 3,
          );
      }
  }
  for (let z = 0; z < SIZE; z++)
    for (let x = 0; x < SIZE; x++) {
      const i = indexAt(x, z);
      const natural =
        forms[i] +
        (noise(x, z, 64) - 0.52) * 39 +
        (noise(x, z, 16) - 0.5) * 12 +
        (noise(x, z, 4) - 0.5) * 2.4;
      const h = natural * (1 - airfields[i]) + 7 * airfields[i];
      relief[i] = Math.max(0, h) * 0.9;
      let band = 0;
      while (band < waterlines.length && h > waterlines[band]) band++;
      const c = palette[band];
      let shade = (noise(x, z, 16) - 0.5) * 7 + (rand() - 0.5) * 4;
      if (h > 2)
        shade += (noise(x + 4, z + 4, 16) - noise(x - 4, z - 4, 16)) * 34;
      else if (h > -26 && Math.abs(h % 4) < 0.28) shade += 15;
      data[i * 4] = (c >> 16) + shade;
      data[i * 4 + 1] = ((c >> 8) & 255) + shade;
      data[i * 4 + 2] = (c & 255) + shade;
      data[i * 4 + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  ctx.font = "5px monospace";
  for (let i = 0; i < 46000; i++) {
    const x = rand() * SIZE,
      z = rand() * SIZE,
      h = relief[indexAt(x, z)];
    if (h > 4 && h < 32) {
      ctx.fillStyle = i % 3 ? "#395e585f" : "#d7d7a465";
      ctx.fillText(i % 3 ? "^" : "*", x, z);
    } else if (h === 0 && i % 3 === 0) {
      ctx.fillStyle = "#c6e0cb65";
      ctx.fillRect(x, z, rand() * 4 + 1, 0.85);
    }
  }
  for (const s of stations) {
    ctx.save();
    ctx.translate(s.x, s.z);
    ctx.rotate(-0.3);
    ctx.fillStyle = "#41575a";
    ctx.fillRect(-3, -17, 6, 34);
    ctx.fillStyle = "#eae6cb";
    for (let i = -15; i < 16; i += 5) ctx.fillRect(0, i, 1, 2);
    ctx.fillStyle = "#bdc0a2";
    ctx.fillRect(3, -2, 10, 3);
    ctx.fillRect(10, -11, 4, 17);
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = "#586e65";
      ctx.fillRect(15, -12 + j * 7, 6, 4);
      ctx.fillStyle = "#b68065";
      ctx.fillRect(14, -13 + j * 7, 6, 3);
      ctx.fillStyle = "#e3d6ab";
      ctx.fillRect(14, -13 + j * 7, 6, 1);
    }
    ctx.restore();
  }
  stampArt(ctx);
  const ink = new Uint32Array(ctx.getImageData(0, 0, SIZE, SIZE).data.buffer);
  return { map, relief, ink, elevation: (x, z) => relief[indexAt(x, z)] };
}
