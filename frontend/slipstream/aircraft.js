import { koi, paintKoi } from "../src/components/art/scenes.js";

// Model space is starboard, up, nose. Build both halves from the same panels
// so the wing markings roll with the metal and disappear on the underside.
const panels = [];
const face = (color, ...points) => panels.push({ color, points });
const ivory = "#eee9d6",
  shadow = "#899599",
  edge = "#445761",
  red = "#bd513a",
  amber = "#ed9659";
for (const side of [-1, 1]) {
  function panel(color, ...points) {
    face(color, ...points.map(([x, y, z]) => [side * x, y, z]));
  }
  panel(
    shadow,
    [0.6, 0, 2.4],
    [5.4, -0.35, -1.9],
    [5.25, -0.4, -2.7],
    [0.7, 0, -1.5],
  );
  panels.at(-1).underside = true;
  panel(
    ivory,
    [0.7, 0.1, 2.5],
    [5.35, -0.25, -1.9],
    [5.15, -0.25, -2.45],
    [0.7, 0.1, -1.25],
  );
  const wing = panels.at(-1);
  panel(
    red,
    [3.7, -0.11, -0.4],
    [4.45, -0.17, -1.07],
    [4.35, -0.17, -2.22],
    [3.62, -0.11, -2.05],
  );
  panel(
    edge,
    [1.2, 0.13, -1.28],
    [4.9, -0.22, -2.32],
    [4.9, -0.22, -2.18],
    [1.2, 0.13, -1.12],
  );
  wing.markings = panels.splice(panels.indexOf(wing) + 1);
  panel(
    ivory,
    [0.56, 0.2, -1.6],
    [2.55, 0.08, -3.65],
    [2.35, 0.08, -4.1],
    [0.6, 0.2, -3.6],
  );
  panel(
    red,
    [1.95, 0.12, -3.05],
    [2.55, 0.1, -3.65],
    [2.35, 0.1, -4.1],
    [1.9, 0.12, -4],
  );
  panel(
    edge,
    [0.32, 0.04, 2],
    [1.02, -0.04, 0.8],
    [0.93, -0.36, -3.08],
    [0.38, -0.36, -3.3],
  );
  panel(
    "#a6adb0",
    [0.48, 0.42, 1.5],
    [1, 0.23, 0.65],
    [0.9, 0.2, -2.85],
    [0.48, 0.46, -2.9],
  );
  panel(
    "#e8e2ca",
    [0.47, 0.44, 1.7],
    [0.92, 0.26, 0.63],
    [0.78, 0.28, -2.35],
    [0.48, 0.49, -2.4],
  );
  panel(
    red,
    [0.5, 0.39, -1.45],
    [0.64, 0.43, -3.46],
    [1.04, 1.88, -3.65],
    [1.02, 1.96, -3.19],
  );
  panel(
    amber,
    [1.02, 1.96, -3.19],
    [1.04, 1.88, -3.65],
    [0.98, 1.63, -3.63],
    [0.96, 1.7, -2.92],
  );
}
const sections = [
  [5.5, 0.02, 0.09],
  [3.6, 0.34, 0.34],
  [1.3, 0.6, 0.61],
  [-0.8, 0.7, 0.61],
  [-3.25, 0.44, 0.38],
];
for (let i = 1; i < sections.length; i++) {
  const [z, w, h] = sections[i],
    [pz, pw, ph] = sections[i - 1];
  for (let j = 0; j < 8; j++) {
    const p = (a, b, d, k) => [
      a * Math.cos((k * Math.PI) / 4),
      b * Math.sin((k * Math.PI) / 4),
      d,
    ];
    face(
      ["#d1d1c6", "#f7f2d9", "#f4e8cf", "#c5c6bf", shadow, edge, edge, shadow][
        j
      ],
      p(w, h, z, j),
      p(w, h, z, j + 1),
      p(pw, ph, pz, j + 1),
      p(pw, ph, pz, j),
    );
  }
}
for (const side of [-1, 1]) {
  const x = 0.42 * side;
  face(
    side > 0 ? "#5e8b94" : "#345862",
    [0, 0.33, 3.45],
    [x, 0.44, 2.45],
    [x, 0.55, 0.68],
    [0, 0.72, 0.35],
    [0, 0.99, 1.7],
  );
  face("#bad1c5", [0, 0.99, 1.7], [x * 0.8, 0.64, 2.55], [0, 0.42, 3.42]);
}

// The starboard livery uses the same character painter as the homepage pond.
const livery = document.createElement("canvas");
livery.width = 104;
livery.height = 44;
const ink = livery.getContext("2d");
ink.font = "4px monospace";
paintKoi(
  {
    t: 0,
    put(x, y, char, fg, bg) {
      if (bg) {
        ink.fillStyle = koi.palettes.sunset[bg];
        ink.fillRect(x * 4, y * 4, 4, 4);
      }
      ink.fillStyle = koi.palettes.sunset[fg];
      ink.fillText(char, x * 4, y * 4 + 3);
    },
  },
  { x: 13, y: 5, a: 0, len: 25, beat: 1, phase: 0, seed: 1 },
);

export function drawJet(g, x, y, scale, angle, bank, time, thrust) {
  const cb = Math.cos(bank),
    sb = Math.sin(bank),
    ca = Math.cos(angle),
    sa = Math.sin(angle);
  const project = ([u, v, z]) => {
    const a = u * cb + v * sb,
      b = v * cb - u * sb;
    return [x + a * scale, y - (b * ca + z * sa) * scale, b * sa - z * ca];
  };
  function poly(points, color, outline = false) {
    g.beginPath();
    for (const [i, p] of points.entries())
      i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    if (outline) {
      g.strokeStyle = "#45536066";
      g.lineWidth = 0.46;
      g.stroke();
    }
  }
  // Two narrow condensation ribbons grow behind the wingtips under thrust.
  if (thrust > 0.16) {
    for (const side of [-1, 1]) {
      const p = project([side * 4.8, -0.24, -2.25]);
      g.beginPath();
      g.moveTo(p[0], p[1]);
      for (let i = 1; i <= 16; i++) {
        const trail = i * scale * 0.38;
        g.lineTo(
          p[0] +
            side * scale * i * 0.025 +
            sb * i * i * 0.055 +
            Math.sin(i * 0.31 + time * 3) * i * 0.06,
          p[1] + trail,
        );
      }
      g.strokeStyle = "rgba(246,244,218," + Math.min(0.76, thrust) + ")";
      g.lineWidth = Math.max(1, scale * 0.11);
      g.stroke();
    }
  }
  for (const side of [-1, 1]) {
    const p = project([side * 0.66, 0.02, -3.1]);
    const flame = 1 + thrust * 1.7 + 0.14 * Math.sin(time * 27);
    for (const [w, len, c] of [
      [0.26, 1.9, "#eb6a38"],
      [0.18, 1.35, "#ffbb68"],
      [0.1, 0.9, "#fff8c6"],
    ]) {
      poly(
        [
          [p[0] - w * scale, p[1]],
          [p[0], p[1] + len * flame * scale],
          [p[0] + w * scale, p[1]],
        ],
        c,
      );
    }
  }
  const faces = panels
    .filter((f) => !f.underside || cb < 0)
    .map((f) => {
      const pts = f.points.map(project);
      return {
        color: f.color,
        pts,
        markings: f.markings,
        d: pts.reduce((t, p) => t + p[2], 0) / pts.length,
      };
    })
    .sort((a, b) => a.d - b.d);
  for (const f of faces) {
    poly(f.pts, f.color, true);
    for (const mark of f.markings || [])
      poly(mark.points.map(project), mark.color);
  }
  // Stencil the registration and rivets onto the wing plane.
  if (cb * sa > 0.14) {
    const a = project([-3.5, -0.08, -1.53]),
      b = project([-2.5, -0.05, -1.53]),
      c = project([-3.5, -0.08, -2.53]);
    g.save();
    g.transform(b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1], a[0], a[1]);
    g.fillStyle = edge;
    g.font = "bold .44px monospace";
    g.fillText("RF–02", 0, 0);
    g.restore();
    const origin = project([1.05, 0.12, 0.18]),
      along = project([2.05, 0.05, -0.33]),
      across = project([1.05, 0.12, -0.82]);
    g.save();
    g.transform(
      along[0] - origin[0],
      along[1] - origin[1],
      across[0] - origin[0],
      across[1] - origin[1],
      origin[0],
      origin[1],
    );
    g.drawImage(livery, 0, 0, 2.55, 1.02);
    g.restore();
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const p = project([
          side * (1.25 + i * 0.33),
          0.09 - i * 0.024,
          0.95 - i * 0.31,
        ]);
        g.fillStyle = "#727e7b";
        g.fillRect(p[0], p[1], 1, 1);
      }
  }
}
