import { hash8 } from "./fighter/scene/math.js";
import { runwayHalfLength } from "./fighter/approach.js";

// Stamp into the ordinary terrain once. Roofs and decks then get the same
// perspective, depth, cloud shadows and time-of-day palette as the islands.
export function paintCoast(material, size, heights, airfields = []) {
  const mask = size - 1;
  const at = (x, y) => (y & mask) * size + (x & mask);
  const distance = d => Math.abs(d - size * Math.round(d / size));
  function put(x, y, height, ink) {
    const i = at(x, y);
    material[i] = ink;
    heights[i] = height;
  }

  function cottage(x, y, turn, paths) {
    const base = heights[at(x, y)];
    for (let v = -8; v <= 8; v++) {
      for (let u = -8; u <= 8; u++) {
        const i = at(x + u, y + v), m = material[i];
        if ((m < 6 || m > 8) && m !== 22 && m !== 23) return;
        if (Math.abs(heights[i] - base) > 2) return;
      }
    }
    const tile = (u, v, h, ink) => turn
      ? put(x - v, y + u, base + h, ink)
      : put(x + u, y + v, base + h, ink);
    const slate = hash8(at(x, y)) < 78;
    paths.push(turn ? [x - 8, y] : [x, y + 8]);
    // Flagstone stoop, flower bed and clipped hedge.
    for (let u = -7; u <= 7; u++) {
      tile(u, 6, 0, 27);
      tile(u, 7, 0, Math.abs(u) < 2 ? 5 : 27);
      if (Math.abs(u) > 2) tile(u, 8, 2, u % 3 ? 9 : 22);
    }
    for (let v = -5; v <= 5; v++) {
      for (let u = -7; u <= 7; u++) {
        const edge = Math.abs(v);
        if (edge === 5) {
          const window = Math.abs(u) === 4 || Math.abs(u) === 5;
          tile(u, v, 5, window ? 26 : u === 0 ? 25 : 17);
        } else {
          const roof = slate ? (v < 0 ? 31 : 32) : (v < 0 ? 28 : 29);
          const ridge = slate ? 16 : 30;
          tile(u, v, 10 - edge, v === 0 || u === -7 || (v === -2 && u % 5 === 0) ? ridge : roof);
        }
      }
    }
    tile(4, 1, 12, 13);
    tile(5, 1, 12, 25);
  }

  // Bend narrow gravel paths between doors, leaving trees, walls and
  // shoreline pixels intact. Paint only after all lots have been selected.
  function connect([x, y], [endX, endY]) {
    const steps = Math.max(Math.abs(endX - x), Math.abs(endY - y));
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const u = Math.round(x + (endX - x) * t + 3 * Math.sin(t * Math.PI));
      const v = Math.round(y + (endY - y) * t);
      for (const j of [at(u, v), at(u + 1, v), at(u, v + 1)])
        if (material[j] >= 6 && material[j] <= 8) material[j] = hash8(j) < 40 ? 5 : 27;
    }
  }

  function cutter(x, y, turn) {
    for (let v = -13; v <= 13; v++)
      for (let u = -6; u <= 6; u++)
        if (material[turn ? at(x - v, y + u) : at(x + u, y + v)] > 2) return;
    const tile = (u, v, h, ink) => turn ? put(x - v, y + u, h, ink) : put(x + u, y + v, h, ink);
    for (let v = -11; v <= 10; v++) {
      const width = Math.min(4, Math.floor((v + 11) * .55), 13 - v);
      for (let u = -width; u <= width; u++) {
        const rail = Math.abs(u) === width || v === 10;
        tile(u, v, rail ? 3 : 2, rail ? 17 : v < -4 ? 28 : 27);
        if (Math.abs(u) <= 2 && v >= -2 && v <= 3)
          tile(u, v, 6, v === -2 || Math.abs(u) === 2 ? 26 : 15);
      }
      if (v % 3) {
        tile(-width - 1, v, 0, 3);
        tile(width + 1, v, 0, 3);
      }
    }
    tile(0, 1, 11, 18);
    tile(0, 5, 4, 25);
    tile(0, 8, 3, 24);
  }

  // Jitter the plots, keeping even the outermost buildings clear of
  // graded runway shoulders and both approaches across the map seam.
  for (let row = 0; row < size; row += 96) {
    for (let col = 0; col < size; col += 96) {
      const seed = at(col, row);
      const x = col + 24 + (hash8(seed) % 48);
      const y = row + 24 + (hash8(seed + 1) % 48);
      if (airfields.some(a => distance(x - a.x) < 160 && distance(y - a.y) < runwayHalfLength + 86)) continue;
      const water = material[at(x, y)] < 4;
      let coastal = false;
      for (let dy = -64; dy <= 64; dy += 32)
        for (let dx = -64; dx <= 64; dx += 32)
          if ((material[at(x + dx, y + dy)] < 4) !== water) coastal = true;
      if (!coastal) continue;
      const turn = hash8(seed + 2) & 1;
      if (water) {
        if (hash8(seed + 3) < 88) cutter(x, y, turn);
      } else {
        const paths = [];
        cottage(x, y, turn, paths);
        cottage(x - 23, y + 5, !turn, paths);
        cottage(x + 20, y - 8, turn, paths);
        cottage(x + 6, y + 23, !turn, paths);
        for (let i = 1; i < paths.length; i++) connect(paths[0], paths[i]);
      }
    }
  }
}
