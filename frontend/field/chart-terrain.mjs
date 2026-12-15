// Vite only. Bake the fixed relief once, keeping routes and icons live.
import { PNG } from "pngjs";
import { ground } from "./island.js";
import { winterGround } from "./places.js";
import { circuit } from "./planet.js";

function terrainImage() {
  const width = 720, height = 360;
  // Match the browser's ImageData rounding for fractional heights.
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let j = 0; j < height; j++) {
    const z = (0.5 - j / height) * circuit / 2;
    for (let i = 0; i < width; i++) {
      const x = (i / width - 0.5) * circuit;
      const y = ground(x, z);
      const color = y < 0 ? [47, 84, 95, 255]
        : winterGround(x, z) ? [208, 225, 219, 255]
        : y < 1 ? [194, 176, 130, 255]
        : [114 + y * 2, 143 + y, 105, 255];
      pixels.set(color, (i + j * width) * 4);
    }
  }
  const png = PNG.sync.write({ width, height, data: pixels });
  return "data:image/png;base64," + png.toString("base64");
}

export function chartTerrain() {
  let src;
  return {
    name: "jumanji-chart",
    transformIndexHtml(html, { filename }) {
      if (!filename.replaceAll("\\", "/").endsWith("/jumanji/index.html")) return;
      src ??= terrainImage();
      return [{ tag: "img", attrs: { id: "chart-terrain", hidden: true, alt: "", src }, injectTo: "body-prepend" }];
    },
  };
}
