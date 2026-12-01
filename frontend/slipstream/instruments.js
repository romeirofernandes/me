// Three mechanical instruments share the flight state with the chart and HUD.
export function cockpit(g, w, h, s) {
  const base = h * 0.94,
    radius = Math.min(h * 0.051, w * 0.058);
  g.lineJoin = "round";
  g.strokeStyle = "#30494b";
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(-2, h * 0.93);
  g.bezierCurveTo(w * 0.13, -h * 0.15, w * 0.87, -h * 0.15, w + 2, h * 0.93);
  g.stroke();
  g.lineWidth = 1;
  g.strokeStyle = "#c2c4ac";
  g.stroke();
  g.beginPath();
  g.moveTo(0, h);
  g.lineTo(w * 0.19, h * 0.9);
  g.lineTo(w * 0.35, h * 0.85);
  g.lineTo(w * 0.65, h * 0.85);
  g.lineTo(w * 0.81, h * 0.9);
  g.lineTo(w, h);
  g.closePath();
  g.fillStyle = "#304549";
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = "#9aada4";
  g.stroke();
  for (const [i, label, value, f] of [
    [-1, "KTS", s.speed * 1.944, s.speed / 48],
    [
      0,
      "HDG",
      ((((s.yaw * 180) / Math.PI) % 360) + 360) % 360,
      s.yaw / (2 * Math.PI),
    ],
    [1, "ALT", s.y, s.y / 150],
  ]) {
    g.save();
    g.translate(w * 0.5 + i * radius * 2.65, base);
    g.beginPath();
    g.arc(0, 0, radius, 0, 2 * Math.PI);
    g.fillStyle = "#1b3137";
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = "#a8b1a2";
    g.stroke();
    for (let j = 0; j < 13; j++) {
      const a = ((j / 12) * 1.5 + 0.75) * Math.PI;
      g.beginPath();
      g.moveTo(Math.cos(a) * radius * 0.73, Math.sin(a) * radius * 0.73);
      g.lineTo(Math.cos(a) * radius * 0.89, Math.sin(a) * radius * 0.89);
      g.stroke();
    }
    const a = (f * 1.5 + 0.75) * Math.PI;
    g.strokeStyle = "#ffb777";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * radius * 0.7, Math.sin(a) * radius * 0.7);
    g.stroke();
    g.font = Math.max(4, radius * 0.28) + "px monospace";
    g.fillStyle = "#edf0d4";
    g.textAlign = "center";
    g.fillText(label, 0, radius * 0.57);
    g.fillText(String(Math.round(value)), 0, -radius * 0.2);
    g.restore();
  }
}
