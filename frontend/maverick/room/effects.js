// Paint into the same low-resolution depth buffer as the aircraft. The canopy
// opens above the seat after the panels separate, then carries the pilot down.
export function drawRescue(jet, project, dot, pilot) {
  const t = jet.wreck;
  const forward = 17 * (1 - Math.exp(-t * 1.6)),
    swing = Math.sin(t * 2) * Math.min(3, t * 2);
  const x = jet.x + Math.sin(jet.yaw) * forward + swing,
    y = jet.y - Math.cos(jet.yaw) * forward;
  const rise = t < 0.65 ? 34 * Math.sin(((t / 0.65) * Math.PI) / 2) : 34 - (t - 0.65) * 9;
  const p = project(x, y, jet.z + rise);
  if (!p) return;
  pilot(jet, p);
  const open = Math.min(1, Math.max(0, (t - 0.4) / 0.4));
  if (!open) return;
  const radius = Math.max(2, Math.round(16 * p.scale * open)),
    height = Math.max(2, Math.round(radius * 0.52));
  const cx = Math.round(p.x),
    bottom = Math.round(p.y - 12 * p.scale - radius * 0.74);
  for (let dx = -radius; dx <= radius; dx++) {
    const shape = Math.sqrt(Math.max(0, 1 - (dx / radius) ** 2));
    const band = Math.min(4, Math.floor((dx / radius + 1) * 2.5));
    const hem =
      bottom - Math.round(Math.abs(Math.sin((dx / radius + 1) * 2.5 * Math.PI)) * radius * 0.1);
    const top = bottom - Math.round(height * shape);
    for (let py = top; py <= hem; py++)
      dot(
        cx + dx,
        py,
        p.depth - 2,
        py === top || py === hem ? 0xff3d3546 : band % 2 ? 0xffcde6f5 : 0xff4b80dd,
      );
  }
  for (const k of [-1, -0.38, 0.38, 1]) {
    const lines = Math.max(2, Math.ceil(p.y - 6 * p.scale - bottom));
    for (let i = 0; i <= lines; i++)
      dot(Math.round(cx + k * radius * (1 - i / lines)), bottom + i, p.depth - 1, 0xffb0bfc9);
  }
}
