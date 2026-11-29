export function paintBlossom(put, hx, hy, kind, GD) {
  if (kind === 0) {
    // Daisy: a round ring of petals around a yellow centre.
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const d = Math.hypot(dx, dy * 1.1);
        if (d > 2.4 || d < 0.5) continue;
        put(hx + dx, hy - 2 + dy, d > 1.6 ? "o" : "*", GD.ink, GD.white);
      }
    }
    put(hx, hy - 2, "@", GD.ink, GD.centre);
  } else if (kind === 1) {
    // Tulip: an oval cup with pointed tips.
    put(hx - 1, hy - 2, "/", GD.ink, GD.petalA);
    put(hx, hy - 2, "V", GD.ink, GD.petalA);
    put(hx + 1, hy - 2, "\\", GD.ink, GD.petalA);
    put(hx - 1, hy - 1, "(", GD.ink, GD.petalA);
    put(hx, hy - 1, "|", GD.ink, GD.petalA);
    put(hx + 1, hy - 1, ")", GD.ink, GD.petalA);
    put(hx - 1, hy, "\\", GD.ink, GD.petalA);
    put(hx, hy, "_", GD.ink, GD.petalA);
    put(hx + 1, hy, "/", GD.ink, GD.petalA);
  } else {
    // Sunflower: a ring of petals around a dark, seeded centre.
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const d = Math.hypot(dx, dy * 1.1);
        if (d > 2.5) continue;
        if (d < 1.3) put(hx + dx, hy - 2 + dy, "#", GD.white, GD.ink);
        else put(hx + dx, hy - 2 + dy, "*", GD.ink, GD.petalB);
      }
    }
  }
}
