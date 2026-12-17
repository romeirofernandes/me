import { paintCoast } from "./coast.js";
import { paintKoi } from "../src/components/art/scenes.js";
import { paintBlossom } from "../src/components/art/blossoms.js";
import { glyphs } from "./fighter/glyphs.js";
import { runwayHalfLength as end } from "./fighter/approach.js";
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
        if (color) material[index(x0 + x * 8 + i, y0 + y * 8 + j)] = palette[color];
      }
  };
  for (const [i, station] of stations.entries()) {
    const a = (i * Math.PI * 2) / stations.length;
    // A grass pixel at the shoreline can have open water on three sides.
    // Score the runway and apron footprint before choosing its centre.
    const aimX = startX + Math.sin(a) * (i ? 690 : 110),
      aimY = startY - Math.cos(a) * (i ? 690 : 110);
    let best = Infinity;
    for (let dy = -144; dy <= 144; dy += 16)
      for (let dx = -144; dx <= 144; dx += 16) {
        const x = Math.round(aimX + dx) & mask,
          y = Math.round(aimY + dy) & mask;
        const center = heights[index(x, y)];
        if (material[index(x, y)] < 4) continue;
        let cost = Math.hypot(dx, dy) * 0.03;
        for (const rx of [-20, 0, 20, 65])
          for (const ry of [-end, -end / 2, -36, 0, 36, end / 2, end]) {
            if (rx === 65 && Math.abs(ry) > 36) continue;
            const o = index(x + rx, y + ry);
            cost += material[o] < 4 ? 14 : Math.abs(heights[o] - center) * 0.1;
          }
        if (cost < best) {
          best = cost;
          station.x = x;
          station.y = y;
        }
      }
    if (!Number.isFinite(best))
      [station.x, station.y] = nearest(aimX, aimY, (m) => m >= 6 && m <= 8);
  }
  const harbour = stations[1];
  const [x, y] = nearest(harbour.x, harbour.y, (m) => m < 2);
  paintKoi(
    { t: 0, put: pen(x, y, [0, 2, 15, 3, 1, 11, 16, 8, 7, 9, 3, 15, 11]) },
    { x: 0, y: 0, len: 12, a: 0.4, beat: 1, phase: 0, seed: 2 },
  );

  // Feather the earthworks into the island before laying asphalt. The apron,
  // cabinet, runway lights and mown lettering all live in the same depth map.
  for (const [i, station] of stations.entries()) {
    const level = Math.max(3, heights[index(station.x, station.y)]);
    const at = (x, y) => index(station.x + x, station.y + y);
    for (let y = -end - 31; y <= end + 31; y++)
      for (let x = i === 0 ? -96 : -49; x <= 120; x++) {
        const runway = Math.hypot(Math.max(0, Math.abs(x) - 20), Math.max(0, Math.abs(y) - end - 3));
        const apron = Math.hypot(Math.max(0, Math.abs(x - 43) - 48), Math.max(0, Math.abs(y) - 25));
        // A ragged grassy shoulder tapers into the existing coast.
        const noise = 2 * Math.sin(y * 0.11 + x * 0.05) + 2 * Math.sin(x * 0.21 - y * 0.07);
        // The painted blossom occupies x=-63..-24, y=-8..31. Grade its lawn
        // into the runway shoulder so a pilot can cross it from either side.
        const lawn = i === 0
          ? Math.hypot(Math.max(0, Math.abs(x + 42) - 26), Math.max(0, Math.abs(y - 12) - 24))
          : Infinity;
        const shoulder = Math.min(runway, apron, lawn);
        const edge = shoulder + noise * Math.min(1, shoulder / 8);
        if (edge >= 24) continue;
        const o = at(x, y),
          t = Math.max(0, 1 - edge / 24);
        heights[o] = Math.round(heights[o] + (level - heights[o]) * t);
        if (edge < 2 || (t > 0.15 && material[o] < 4)) {
          const seed = Math.imul(x + 239, 6749) ^ Math.imul(y + 323, 19661);
          material[o] = (seed & 15) === 0 ? 8 : Math.floor((x + y * 0.12) / 5) & 1 ? 6 : 7;
        }
        if (Math.abs(x) <= 18 && Math.abs(y) <= end) {
          const threshold =
            Math.abs(y) > end - 18 && Math.abs(y) < end - 7 && Math.abs(x) % 6 < 3 && Math.abs(x) > 3;
          const line =
            Math.abs(x) === 17 || (Math.abs(x) < 1 && Math.abs(y) < end - 26 && (y + end) % 17 < 8);
          const rubber = Math.abs(y) > end - 62 && Math.abs(x) === 4 && (x + y) % 7;
          material[o] = line || threshold ? 17 : rubber ? 25 : 19;
        }
        if (x >= 18 && x < 45 && Math.abs(y) < 6) material[o] = Math.abs(y) === 5 ? 14 : 20;
        if (x >= 35 && x <= 55 && y >= -16 && y <= 1) material[o] = 20;
        if (x >= 18 && x <= 43 && y === 0 && x % 6 < 4) material[o] = 24;
        // Seamed apron with painted parking bays, clear of the walk to the desk.
        if (x >= 54 && x <= 86 && y >= -8 && y <= 7) {
          const bay = y >= -5 && y <= 4 && ((x - 54) % 8 === 0 || y === -5);
          material[o] = bay ? 24 : (x % 8 === 0 || y === 0) ? 14 : 20;
        }
        // Glass-sided tower, split roof, antenna and beacon.
        if (x >= 84 && x <= 94 && y >= -22 && y <= -12) {
          const rim = Math.max(Math.abs(x - 89), Math.abs(y + 17));
          heights[o] = Math.min(40, level + 16) + (rim === 5 ? 0 : 2);
          material[o] = rim === 5 ? ((x + y) % 3 ? 26 : 25) : rim === 4 ? 17 : 25;
          if (x === 89 && y === -17) {
            heights[o] += 5;
            material[o] = 18;
          }
        }
        if (x >= 39 && x <= 49 && y >= -12 && y <= -7) {
          heights[o] = level + (y === -12 ? 6 : 4);
          material[o] = x >= 41 && x <= 45 && y >= -11 && y <= -9 ? 17 : y === -8 ? 5 : 12;
        }
        // A ribbed hangar and a marker lamp stand behind the reading desk.
        if (x >= 55 && x <= 79 && y >= -24 && y <= -9) {
          const roof = Math.min(6, Math.floor((12 - Math.abs(x - 67)) * 0.6));
          heights[o] = Math.min(47, level + 8 + roof);
          material[o] = x === 55 || x === 79 ? 13 : (y + 26) % 5 === 0 ? 16 : 14;
          if (x >= 68 && x <= 73 && y >= -21 && y <= -18) material[o] = y === -21 ? 16 : 13;
          if (y === -10 && x >= 57 && x <= 77 && x % 4 !== 0) material[o] = 26;
          if (y === -9 && x >= 60 && x <= 74) {
            heights[o] = level + 7;
            material[o] = x % 4 === 0 ? 13 : 25;
          }
        }
        if (x >= 28 && x <= 30 && y >= -16 && y <= -14) {
          heights[o] = level + 3;
          material[o] = 14;
          if (x === 29 && y === -15) {
            heights[o] = level + 8;
            material[o] = 18;
          }
        }
        if (Math.abs(x) === 21 && (y + end - 6) % 18 === 0 && Math.abs(y) <= end - 6) {
          heights[o] = level + 1;
          material[o] = 18;
        }
      }
    // Stamp each letter directly into the turf with the cockpit's pixel type.
    function stencil(word, x, y, ink, direction = 1) {
      for (const [letter, char] of Array.from(word.toUpperCase()).entries()) {
        const rows = glyphs[char];
        if (!rows) continue;
        for (let row = 0; row < rows.length; row++) {
          for (let col = 0; col < 3; col++) {
            if (rows[row] & (4 >> col)) {
              material[at(x + direction * (letter * 4 + col), y + direction * row)] = ink;
            }
          }
        }
      }
    }
    stencil(station.band, 27, 10, 21);
    const identifier = String(i + 1).padStart(2, "0");
    stencil(identifier, -3, end - 26, 17);
    stencil(identifier, 3, 26 - end, 17, -1);
  }
  // Stamp the petals on the finished turf, using walkable ground materials.
  const studio = stations[0];
  paintBlossom(pen(studio.x - 47, studio.y + 24, [0, 7, 15, 4, 5, 8]), 0, 0, 0, {
    ink: 1,
    white: 2,
    centre: 3,
    petalA: 4,
    petalB: 5,
  });
  paintCoast(material, size, heights, stations);
}
