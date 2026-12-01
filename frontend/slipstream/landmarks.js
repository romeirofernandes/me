import { paintKoi } from "../src/components/art/scenes.js";
import { paintBlossom } from "../src/components/art/blossoms.js";
import { stations } from "./stations.js";

// Render a few portfolio glyphs into the existing material map once. The
// original cloud shadows, perspective and fog will then apply to them too.
export function placeStations(material, size, startX, startY, heights) {
  const mask = size - 1;
  const index = (x, y) => (y & mask) * size + (x & mask);
  function nearest(x, y, accepts) {
    for (let r = 0; r < size; r += 8) {
      for (let j = 0; j < 24; j++) {
        const angle = (j * Math.PI) / 12;
        const a = Math.round(x + r * Math.cos(angle)) & mask;
        const b = Math.round(y + r * Math.sin(angle)) & mask;
        if (accepts(material[index(a, b)])) return [a, b];
      }
    }
    return [x, y];
  }
  const tile = document.createElement("canvas");
  tile.width = tile.height = 8;
  const ctx = tile.getContext("2d", { willReadFrequently: true });
  ctx.font = "8px monospace";
  const masks = new Map();
  function glyph(char) {
    if (!masks.has(char)) {
      ctx.clearRect(0, 0, 8, 8);
      ctx.fillText(char, 1, 7);
      masks.set(char, ctx.getImageData(0, 0, 8, 8).data);
    }
    return masks.get(char);
  }
  const pen = (x0, y0, palette) => (x, y, char, fg, bg) => {
    const pixels = glyph(char);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const color = pixels[(j * 8 + i) * 4 + 3] > 85 ? fg : bg;
        if (color)
          material[index(x0 + x * 8 + i, y0 + y * 8 + j)] = palette[color];
      }
  };
  for (const [i, station] of stations.entries()) {
    const a = (i * Math.PI * 2) / stations.length;
    [station.x, station.y] = nearest(
      startX + Math.sin(a) * (i ? 690 : 110),
      startY - Math.cos(a) * (i ? 690 : 110),
      (m) => m >= 6 && m <= 8,
    );
  }
  const studio = stations[0];
  paintBlossom(pen(studio.x, studio.y, [0, 11, 15, 4, 5, 8]), 0, 0, 0, {
    ink: 1,
    white: 2,
    centre: 3,
    petalA: 4,
    petalB: 5,
  });
  const harbour = stations[1];
  const [x, y] = nearest(harbour.x, harbour.y, (m) => m < 2);
  paintKoi(
    { t: 0, put: pen(x, y, [0, 2, 15, 3, 1, 11, 16, 8, 7, 9, 3, 15, 11]) },
    { x: 0, y: 0, len: 12, a: 0.4, beat: 1, phase: 0, seed: 2 },
  );

  // Cut a level strip and a taxiway into each island. The station's lettering
  // and desk use the terrain palette so they share its light, haze and depth.
  for (const [i, station] of stations.entries()) {
    const level = Math.max(2, heights[index(station.x, station.y)]);
    for (let dy = -46; dy <= 46; dy++) {
      for (let dx = -17; dx <= 90; dx++) {
        const runway = dx <= 17;
        if (!runway && Math.abs(dy) > 11) continue;
        const o = index(station.x + dx, station.y + dy);
        const stripe = runway && (Math.abs(dx) === 15 || (Math.abs(dx) < 2 && (dy + 48) % 14 < 7));
        heights[o] = level;
        material[o] = stripe ? 15 : runway ? 13 : 4;
        if (dx >= 36 && dx <= 50 && dy >= -9 && dy <= -5) {
          heights[o] += 7;
          material[o] = [8, 14, 5, 12, 11][i];
        }
      }
    }
    for (const [j, ch] of [...station.band.toUpperCase()].entries()) {
      pen(station.x + 24, station.y + 2, [0, 13])(j * 0.625, 0, ch, 1, 0);
    }
  }
}
