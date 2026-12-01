import { stations } from "./stations.js";
import { cockpit } from "./instruments.js";
import { drawJet } from "./aircraft.js";
import { offset, clamp, SIZE } from "./flight.js";
import { indexAt } from "./terrain.js";

function cloudBank() {
  // The cloud silhouettes are tiled type. Bake the glyphs once and pan the
  // strip with heading, so a stationary aircraft also has a stationary sky.
  const c = document.createElement("canvas");
  c.width = 1000;
  c.height = 120;
  const g = c.getContext("2d");
  g.font = "4px monospace";
  for (let z = 0; z < 116; z += 3)
    for (let x = 0; x < 1000; x += 3) {
      const a = (x * Math.PI) / 500;
      const v =
        Math.sin(a * 3 + 0.7 * Math.sin(z / 15)) +
        Math.cos(a * 7 + z * 0.048) +
        0.5 * Math.sin(a * 14 - z * 0.18) +
        0.2 * Math.sin(a * 41 + z * 0.31);
      const h = 2.4 + Math.pow((z - 70) / 33, 2) - 1.05;
      if (v < h) continue;
      const tone = clamp((v - h) * 0.9, 0, 1);
      g.fillStyle = tone > 0.52 ? "#fff1d5" : "#ecded1";
      g.globalAlpha = 0.48 + tone * 0.5;
      g.fillRect(x, z, 3, 3);
      g.fillStyle = tone > 0.52 ? "#fff9e6" : "#b0b9bb";
      g.fillText(".:o*#"[Math.floor(tone * 4)], x, z + 3);
    }
  // Wind shears the low cloud deck into long, terraced banks of type.
  for (const [cx, cy, span] of [
    [112, 98, 58],
    [299, 86, 83],
    [536, 104, 71],
    [794, 91, 95],
    [927, 99, 33],
  ]) {
    for (let j = -21; j <= 5; j += 2)
      for (let i = -span; i <= span; i += 2) {
        const u = i / span;
        const crown =
          (1 - u * u) *
          (10 + 4 * Math.sin(u * 7 + cx) + 4 * Math.cos(u * 13 - cy));
        const floor = 2 + Math.sin(u * 8);
        if (j < -crown || j > floor) continue;
        const edge = j + crown;
        g.globalAlpha = 0.64 + Math.sin(u * 4 + cx) * 0.14;
        g.fillStyle =
          edge < 4 ? "#fff2d7" : j > floor - 3 ? "#d2cac1" : "#eae0ce";
        g.fillRect(cx + i, cy + j, 2, 2);
        if ((i + j) % 6 === 0) {
          g.fillStyle = "#fff4d9";
          g.fillText(j % 4 ? "'" : ":", cx + i, cy + j + 2);
        }
      }
  }
  return c;
}
export function renderer(canvas, terrain) {
  const g = canvas.getContext("2d", { alpha: false }),
    cloud = cloudBank();
  const layer = document.createElement("canvas"),
    ctx = layer.getContext("2d");
  let w, h, frame, pixels, horizonClip, sky;
  function resize() {
    const rect = canvas.getBoundingClientRect(),
      factor = Math.max(1.5, Math.sqrt((rect.width * rect.height) / 165000));
    w =
      canvas.width =
      layer.width =
        Math.max(1, Math.round(rect.width / factor));
    h =
      canvas.height =
      layer.height =
        Math.max(1, Math.round(rect.height / factor));
    frame = ctx.createImageData(w, h);
    pixels = new Uint32Array(frame.data.buffer);
    horizonClip = new Int32Array(w);
    sky = g.createLinearGradient(0, 0, 0, h * 0.5);
    sky.addColorStop(0, "#8eb7c5");
    sky.addColorStop(0.6, "#dbd4c5");
    sky.addColorStop(1, "#f7dbad");
  }
  function overhead(s) {
    const scale = h / (s.y * 3.5 + 160);
    g.save();
    g.translate(w / 2, h * 0.55);
    g.scale(scale, -scale);
    g.rotate(s.yaw);
    g.translate(-s.x, -s.z);
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++)
        g.drawImage(terrain.map, i * SIZE, j * SIZE);
    g.restore();
    return (p) => {
      const dx = offset(p.x - s.x),
        dz = offset(p.z - s.z);
      return [
        w / 2 + (dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) * scale,
        h * 0.55 - (dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)) * scale,
      ];
    };
  }
  function perspective(s, cockpit) {
    const sn = Math.sin(s.yaw),
      cs = Math.cos(s.yaw);
    const focal = Math.max(w * 0.62, h * 0.8),
      eye = s.y + (cockpit ? 0 : 12);
    const back = cockpit ? 0 : 22,
      cx = s.x - sn * back,
      cz = s.z - cs * back;
    const horizon = h * (cockpit ? 0.48 : 0.35) + focal * s.pitch * 0.62;
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    const sun = w * (0.74 - Math.sin(s.yaw) * 0.77);
    g.fillStyle = "#fff4cf";
    g.beginPath();
    g.arc(sun, horizon - h * 0.15, h * 0.042, 0, 2 * Math.PI);
    g.fill();
    const drift = ((s.yaw * 1000) / (2 * Math.PI) + s.time * 0.65) % 1000;
    for (let x = -drift - 1000; x < w; x += 1000)
      g.drawImage(cloud, x, horizon - 115);
    pixels.fill(0);
    horizonClip.fill(h);
    // March depth slices from near to far. Only fill the newly visible part
    // of each column. Terrain behind a nearer ridge never gets painted.
    for (let d = 8; d < 670; d += 0.85 + d * 0.013) {
      const perPixel = d / focal,
        proj = focal / d;
      const dx = cs * perPixel,
        dz = -sn * perPixel;
      let x = cx + sn * d - (dx * w) / 2,
        z = cz + cs * d - (dz * w) / 2;
      const haze = Math.min(235, Math.floor((d / 670) ** 1.3 * 244)),
        clear = 256 - haze;
      for (let col = 0; col < w; col++, x += dx, z += dz) {
        const i = indexAt(x, z),
          y = Math.max(
            0,
            Math.floor(horizon + (eye - terrain.relief[i]) * proj),
          );
        const bottom = horizonClip[col];
        if (y >= bottom) continue;
        const c = terrain.ink[i];
        const r = ((c & 255) * clear + 201 * haze) >> 8,
          green = (((c >> 8) & 255) * clear + 203 * haze) >> 8,
          b = (((c >> 16) & 255) * clear + 187 * haze) >> 8;
        const ink = (0xff000000 | (b << 16) | (green << 8) | r) >>> 0;
        for (let row = y; row < bottom; row++) pixels[row * w + col] = ink;
        horizonClip[col] = y;
      }
    }
    ctx.putImageData(frame, 0, 0);
    g.drawImage(layer, 0, 0);
    // Radio masts share the terrain projection and disappear behind the relief
    // sampled along their sightline. Their striped crowns identify an airfield.
    function project(p, height = 3) {
      const dx = offset(p.x - cx),
        dz = offset(p.z - cz),
        d = dx * sn + dz * cs;
      if (d < 8) return null;
      const x = w / 2 + ((dx * cs - dz * sn) * focal) / d;
      const y =
        horizon + ((eye - terrain.elevation(p.x, p.z) - height) * focal) / d;
      for (let t = 0.12; t < 0.98; t += 0.08) {
        if (
          terrain.elevation(cx + dx * t, cz + dz * t) >
          eye + (terrain.elevation(p.x, p.z) + height - eye) * t
        )
          return null;
      }
      return [x, y, focal / d];
    }
    for (const station of stations) {
      const base = project(station, 0),
        tip = project(station, 13);
      if (!base || !tip || tip[0] < 0 || tip[0] > w) continue;
      const [x, b, k] = base,
        top = tip[1],
        r = k * 1.2;
      g.lineWidth = Math.max(0.6, k * 0.3);
      for (let i = 0; i < 5; i++) {
        const t = i / 5,
          u = (i + 1) / 5,
          y = b + (top - b) * t,
          ny = b + (top - b) * u;
        const left = r * (1 - t),
          next = r * (1 - u);
        g.strokeStyle = i % 2 ? "#f7e8c7" : "#a55542";
        g.beginPath();
        g.moveTo(x - left, y);
        g.lineTo(x - next, ny);
        g.lineTo(x + left, y);
        g.lineTo(x + next, ny);
        g.lineTo(x - next, ny);
        g.stroke();
      }
      g.fillStyle = "#f6ae6c";
      g.fillRect(x - k * 0.45, top - k, k, k);
    }
    return (p) => project(p, 14);
  }
  function draw(s, mode, station) {
    g.imageSmoothingEnabled = false;
    let rotation = 0,
      zoom = 1;
    g.save();
    if (mode === "cockpit") {
      rotation = -s.bank * 0.65 - s.spin;
      // Fill the viewport throughout a roll, including on tall phone screens.
      zoom =
        Math.abs(Math.cos(rotation)) +
        Math.max(w / h, h / w) * Math.abs(Math.sin(rotation));
      g.translate(w / 2, h / 2);
      g.scale(zoom, zoom);
      g.rotate(rotation);
      g.translate(-w / 2, -h / 2);
    }
    const project =
      mode === "overhead" ? overhead(s) : perspective(s, mode === "cockpit");
    let p = project(station);
    g.restore();
    if (p && rotation) {
      const x = p[0] - w / 2,
        y = p[1] - h / 2;
      p = [
        w / 2 + zoom * (x * Math.cos(rotation) - y * Math.sin(rotation)),
        h / 2 + zoom * (x * Math.sin(rotation) + y * Math.cos(rotation)),
      ];
    }
    if (mode !== "cockpit") {
      const scale = Math.min(w * 0.043, h * 0.048);
      drawJet(
        g,
        w / 2,
        h * (mode === "overhead" ? 0.55 : 0.62),
        scale,
        mode === "overhead" ? 1.53 : 0.55 + s.pitch * 0.3,
        s.bank + s.spin,
        s.time,
        (s.speed - 13) / 30,
      );
    } else {
      // The combiner markings sit inside a fixed canopy. The attitude ladder
      // rotates against them as the airframe banks or rolls.
      g.save();
      g.translate(w * 0.5, h * 0.5);
      g.rotate(-s.bank - s.spin);
      g.strokeStyle = "#f8f3c8";
      g.lineWidth = 1;
      for (let i = -2; i <= 2; i++) {
        const y = i * 9 + s.pitch * 22,
          n = i === 0 ? 20 : 11;
        g.beginPath();
        g.moveTo(-n, y);
        g.lineTo(-4, y);
        g.moveTo(4, y);
        g.lineTo(n, y);
        g.stroke();
      }
      g.restore();
      cockpit(g, w, h, s);
    }
    return p && { x: p[0] / w, y: p[1] / h };
  }
  return { resize, draw };
}
