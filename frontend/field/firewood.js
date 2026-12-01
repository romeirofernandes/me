import * as T from "three";

const turn = Math.PI * 2;
const up = new T.Vector3(0, 1, 0);

// Bark, end grain and split faces share one atlas so all of the timber draws together.
function woodAtlas(rand) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const g = canvas.getContext("2d");
  g.fillStyle = "#736251";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3100; i++) {
    const x = rand() * 540 - 14, y = rand() * 560 - 48;
    const length = 5 + rand() ** 2 * 72, width = 1 + rand() ** 2 * 4;
    const drift = (rand() - .5) * 10;
    g.fillStyle = ["#685a4c", "#817061", "#705f50", "#887663", "#605448"][i % 5];
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + width, y + length * .18, x + drift + width, y + length * .72, x + drift, y + length);
    g.bezierCurveTo(x + drift - 2, y + length * .68, x - 2, y + length * .26, x, y);
    g.fill();
  }

  g.fillStyle = "#c39c70";
  g.fillRect(512, 0, 512, 256);
  for (let i = 1; i < 32; i++) {
    g.beginPath();
    for (let j = 0; j <= 96; j++) {
      const a = j * turn / 96;
      const r = i * 5.6 * (1 + .055 * Math.sin(3 * a + i * .035) + .028 * Math.sin(7 * a));
      g.lineTo(648 + r * Math.cos(a), 119 + r * Math.sin(a));
    }
    g.strokeStyle = i % 4 ? "#ac865d" : "#98734f";
    g.lineWidth = 1 + rand() * 1.6;
    g.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const a = rand() * turn, inner = 35 + rand() * 58;
    g.beginPath();
    for (let r = 140; r > inner; r -= 6) {
      const angle = a + rand() * .026;
      g.lineTo(640 + r * Math.cos(angle), 128 + r * Math.sin(angle));
    }
    g.strokeStyle = "#745a43";
    g.stroke();
  }

  g.fillStyle = "#c5a277";
  g.fillRect(512, 256, 512, 256);
  for (let i = 0; i < 1100; i++) {
    const x = 512 + rand() * 512, y = 256 + rand() * 256;
    g.fillStyle = i % 3 ? "#b38e64" : "#d7b589";
    g.fillRect(x, y, 1 + rand() * 2, 3 + rand() ** 2 * 65);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function firewood() {
  let seed = 2401;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const atlas = woodAtlas(rand);
  const positions = [], uvs = [], colors = [], indices = [];

  function vertex(point, u, v, tint, shade = 1) {
    positions.push(point.x, point.y, point.z);
    uvs.push(u, v);
    colors.push(tint.r * shade, tint.g * shade, tint.b * shade);
    return positions.length / 3 - 1;
  }

  // Each billet has its own taper, crook, broken lip and angular bark ridges.
  function add(start, end, radius, { split = false, burnt = false, roll = 0 } = {}) {
    const along = end.clone().sub(start).normalize();
    const across = along.clone().cross(up).normalize();
    const crown = across.clone().cross(along);
    const phase = rand() * turn, taper = .12 + rand() * .21;
    const crook = (rand() - .5) * .88, pitch = .015 + rand() * .14;
    const splitArc = 1.85 + rand() * .63;
    const tint = new T.Color(burnt ? "#76584c" : "#f7eee2").multiplyScalar(.85 + rand() * .15);
    const offset = rand() * .21, grainAngle = rand() * turn;
    function surface(t, a, radial = 1) {
      const bow = 4 * t * (1 - t), theta = a + phase;
      const ridge = .054 * Math.sin(3 * theta + t) + .033 * Math.sin(7 * theta - 1.3 * t);
      const r = radius * radial * (1 + taper * (.5 - t) + ridge);
      const lip = radius * radial * ((1 - t) ** 4 * .14 * Math.sin(3 * theta)
        + t ** 5 * (.22 * Math.cos(theta) + .23 * Math.max(0, Math.cos(3 * theta + .7)) ** 8));
      return start.clone().lerp(end, t)
        .addScaledVector(along, lip)
        .addScaledVector(across, r * Math.sin(a) + radius * crook * bow)
        .addScaledVector(crown, r * Math.cos(a) + radius * pitch * bow);
    }

    const sides = split ? 11 : 30, stations = 9;
    const rim = Array.from({ length: sides + 1 }, (_, i) => ({
      a: roll + (split ? splitArc : turn) * i / sides, radial: 1
    }));
    if (split) rim.push({ a: roll + splitArc / 2, radial: .04 }, rim[0]);
    // Duplicate the two axe cuts at their edges for crisp face normals.
    function strip(first, last, exposed) {
      const base = positions.length / 3, width = last - first + 1;
      for (let j = 0; j <= stations; j++) {
        const t = j / stations;
        for (let k = first; k <= last; k++) {
          const { a, radial } = rim[k], point = surface(t, a, radial);
          const fraction = (k - first) / (last - first);
          const u = exposed ? .53 + fraction * .40 : .005 + offset + fraction * .27;
          const v = exposed ? .012 + t * .46 : .015 + t * .97;
          const shade = exposed ? 1 : .95 + .05 * Math.sin(a * 7 + phase + t);
          vertex(point, u, v, tint, shade);
          if (j < stations && k < last) {
            const i = base + j * width + k - first;
            indices.push(i, i + 1, i + width, i + 1, i + width + 1, i + width);
          }
        }
      }
    }
    strip(0, sides, false);
    if (split) {
      strip(sides, sides + 1, true);
      strip(sides + 1, sides + 2, true);
    }
    for (const t of [0, 1]) {
      const center = split ? rim[sides + 1] : { a: 0, radial: 0 };
      function cap({ a, radial }) {
        const angle = a + grainAngle;
        return vertex(surface(t, a, radial), .625 + .12 * radial * Math.sin(angle),
          .75 + .24 * radial * Math.cos(angle), tint);
      }
      const hub = cap(center);
      let previous = cap(rim[0]);
      for (let i = 1; i <= sides; i++) {
        const next = cap(rim[i]);
        if (t === 1) indices.push(hub, previous, next);
        else indices.push(hub, next, previous);
        previous = next;
      }
    }
    return surface;
  }

  function mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return new T.Mesh(g, new T.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: .98 }));
  }
  return { add, mesh };
}
