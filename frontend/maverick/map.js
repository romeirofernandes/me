// A corner chart in the manner of the globe's world map: a live minimap that follows the jet,
// and opens in place into the whole archipelago, where any airfield can be chosen as a course.
const TERRAIN = [
  [24, 58, 73], [33, 70, 85], [51, 89, 104], [82, 119, 119], [175, 169, 148],
  [155, 155, 128], [99, 133, 116], [85, 118, 103], [117, 146, 124],
  [66,116,88], [47,95,76], [33,76,69], [126,130,128], [105,115,121], [151,151,141],
  [214,222,224], [185,199,206], [230,230,210], [244,196,112], [62,75,84], [151,153,144],
  [170,190,142], [145,156,106], [154,169,129], [221,154,85], [68,82,94], [92,163,182], [159,147,126],
  [191,113,82], [159,96,74], [222,156,99], [119,148,159], [88,112,133],
];

export function mountFlightMap(scene, stations, fly) {
  const get = (id) => document.getElementById(id);
  const card = get("flight-map"),
    toggle = get("chart"),
    list = get("destinations"),
    status = get("map-status"),
    canvas = get("map-view"),
    g = canvas.getContext("2d");
  const size = scene.worldSize,
    N = 256;
  const base = document.createElement("canvas");
  base.width = base.height = N;
  const paint = base.getContext("2d"),
    img = paint.createImageData(N, N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const rgb = TERRAIN[scene.terrainAt((x * size) / N, (y * size) / N)] || [131, 148, 134];
      img.data.set([...rgb, 255], (x + y * N) * 4);
    }
  paint.putImageData(img, 0, 0);

  const delta = (d) => d - size * Math.round(d / size);
  let open = false,
    W = 1,
    H = 1,
    dpr = 1,
    view = { x: 0, y: 0, sx: size, sy: size },
    hover = null,
    note = "";
  let lastDraw = -Infinity;
  new ResizeObserver(([{ contentRect: r }]) => {
    lastDraw = -Infinity;
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width;
    H = r.height;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }).observe(canvas);

  const sx = (x) => (delta(x - view.x) / view.sx + 0.5) * W;
  const sy = (y) => (delta(y - view.y) / view.sy + 0.5) * H;

  const rows = stations.map((s, i) => {
    const row = document.createElement("button");
    row.className = "map-route";
    row.innerHTML = '<b></b><span><strong></strong><small></small></span><em></em>';
    row.querySelector("b").textContent = i + 1;
    row.querySelector("strong").textContent = s.name;
    row.querySelector("small").textContent = s.band;
    row.setAttribute("aria-keyshortcuts", String(i + 1));
    row.onclick = () => choose(s);
    row.onpointerenter = () => (hover = s);
    row.onpointerleave = () => (hover = null);
    list.append(row);
    return row;
  });

  function expand(on) {
    open = on;
    lastDraw = -Infinity;
    card.classList.toggle("expanded", on);
    list.hidden = !on;
    toggle.setAttribute("aria-expanded", String(on));
    toggle.firstElementChild.textContent = on ? "✕" : "Map";
    if (on) toggle.setAttribute("aria-label", "Close map");
    else toggle.removeAttribute("aria-label");
    hover = null;
  }
  function choose(s) {
    if (scene.mode !== "flight") {
      note = "Take off to set a course";
      return;
    }
    note = "";
    expand(false);
    fly(s);
  }
  function stationAt(e) {
    const r = canvas.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    let best = null,
      gap = 18;
    for (const s of stations) {
      const d = Math.hypot(sx(s.x) - x, sy(s.y) - y);
      if (d < gap) [best, gap] = [s, d];
    }
    return best;
  }
  toggle.onclick = () => expand(!open);
  canvas.onclick = (e) => {
    if (!open) return expand(true);
    const s = stationAt(e);
    if (s) choose(s);
  };
  canvas.onpointermove = (e) => {
    hover = open ? stationAt(e) : null;
    canvas.style.cursor = open ? (hover ? "pointer" : "default") : "zoom-in";
  };
  canvas.onpointerleave = () => (hover = null);

  function pin(s, i, destination) {
    // Off-chart airfields stay pinned to the rim, pointing the way.
    const x = open ? sx(s.x) : Math.max(9, Math.min(W - 9, sx(s.x))),
      y = open ? sy(s.y) : Math.max(9, Math.min(H - 9, sy(s.y))),
      lit = s === destination || s === hover;
    g.beginPath();
    g.arc(x, y, open ? 9 : 7, 0, Math.PI * 2);
    g.fillStyle = lit ? "#f6cc7f" : "#13232dee";
    g.fill();
    g.lineWidth = 1.25;
    g.strokeStyle = lit ? "#fff3d6" : "#d8e5dfcc";
    g.stroke();
    g.fillStyle = lit ? "#1b2a31" : "#eef4ef";
    g.font = `600 ${open ? 10 : 9}px "Geist Mono", monospace`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(i + 1, x, y + 0.5);
    if (!open || W < 250) return;
    g.font = '500 11px "Geist Variable", sans-serif';
    const w = g.measureText(s.name).width + 12,
      left = Math.max(2, Math.min(W - w - 2, x - w / 2)),
      top = y + 13 + 20 > H ? y - 33 : y + 13;
    g.fillStyle = lit ? "#f6cc7f" : "#0f1c24d9";
    g.beginPath();
    g.roundRect(left, top, w, 19, 5);
    g.fill();
    g.fillStyle = lit ? "#1b2a31" : "#e8efea";
    g.textAlign = "left";
    g.fillText(s.name, left + 6, top + 10);
  }

  return {
    collapse() {
      expand(false);
    },
    shortcut(code) {
      if (!open || !/^Digit[1-9]$/.test(code)) return false;
      const s = stations[Number(code.at(-1)) - 1];
      if (s) choose(s);
      return !!s;
    },
    update(destination, now) {
      // A collapsed phone chart has no visible pixels. The corner map and
      // the full chart only need navigation-rate updates, independent of FPS.
      if (!W || !H || now - lastDraw < (open ? 50 : 100)) return;
      lastDraw = now;
      const pos = scene.groundPosition || scene.position;
      if (open) view = { x: size / 2, y: size / 2, sx: size, sy: size };
      else {
        const span = size * 0.42;
        view = { x: pos.x, y: pos.y, sx: span, sy: (span * H) / W };
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.imageSmoothingEnabled = false;
      const left = view.x - view.sx / 2,
        top = view.y - view.sy / 2,
        tw = (size / view.sx) * W,
        th = (size / view.sy) * H;
      const x0 = Math.floor(left / size),
        y0 = Math.floor(top / size);
      for (let i = x0; i * size < left + view.sx; i++)
        for (let j = y0; j * size < top + view.sy; j++)
          g.drawImage(base, ((i * size - left) / view.sx) * W, ((j * size - top) / view.sy) * H, tw, th);
      const day = document.documentElement.dataset.theme === "day";
      g.fillStyle = day ? "#ffffff10" : "#06101c38";
      g.fillRect(0, 0, W, H);

      const px = sx(pos.x),
        py = sy(pos.y);
      if (destination) {
        g.setLineDash([4, 4]);
        g.lineWidth = 1.5;
        g.strokeStyle = "#f6cc7fcc";
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + (delta(destination.x - pos.x) / view.sx) * W, py + (delta(destination.y - pos.y) / view.sy) * H);
        g.stroke();
        g.setLineDash([]);
      }
      stations.forEach((s, i) => pin(s, i, destination));

      g.save();
      g.translate(px, py);
      g.beginPath();
      g.arc(0, 0, 8.5, 0, Math.PI * 2);
      g.fillStyle = "#0c1a22e6";
      g.fill();
      g.strokeStyle = "#ffffffd9";
      g.lineWidth = 1.2;
      g.stroke();
      g.rotate(pos.yaw);
      g.beginPath();
      g.moveTo(0, -6);
      g.lineTo(4.5, 5);
      g.lineTo(0, 2.6);
      g.lineTo(-4.5, 5);
      g.closePath();
      g.fillStyle = "#ffd27c";
      g.fill();
      g.restore();

      const flying = scene.mode === "flight";
      if (open) for (const [i, row] of rows.entries()) {
        if (row.disabled === flying) row.disabled = !flying;
        row.classList.toggle("selected", stations[i] === destination);
        const s = stations[i];
        const d = Math.hypot(delta(s.x - pos.x), delta(s.y - pos.y));
        const label = d < 40 ? "Here" : (d / 100).toFixed(1) + " km";
        const em = row.lastElementChild;
        if (em.textContent !== label) em.textContent = label;
      }
      const text = note || (destination ? "Course · " + destination.name : open ? (flying ? "Choose a place to fly there" : "Take off to set a course") : "");
      if (status.textContent !== text) status.textContent = text;
      if (note && flying) note = "";
    },
  };
}
