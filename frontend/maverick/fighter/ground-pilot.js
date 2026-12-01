import { helmetGrid } from "./pilot-model.js";
import { shellOf, createVoxelPainter } from "./voxel-sprite.js";

// Fit the sculpted helmet and visor to a standing flight suit. Boots and trouser legs are
// separate shells so each planted foot can carry the next walking stride.
export function groundPilot() {
  const helmet = shellOf(helmetGrid(), 20, 24, 8, [0, 16, 0]);
  function model(width, length, height, paint) {
    const voxels = new Uint8Array(width * length * height);
    for (let z = 0; z < height; z++)
      for (let y = 0; y < length; y++)
        for (let x = 0; x < width; x++) voxels[(z * length + y) * width + x] = paint(x, y, z);
    return shellOf(voxels, width, length, height, [0, length / 2, 0]);
  }
  // A lean flight suit: narrow waist, squared shoulders, long legs and a helmet scaled to fit.
  const body = model(9, 6, 12, (x, y, z) => {
    const radius = z >= 7 && z < 11 ? 3.7 : z < 2 ? 3.1 : 2.8;
    if ((x - 4) ** 2 / radius ** 2 + (y - 2.5) ** 2 / 6.5 > 1) return 0;
    if (z === 2) return 3;
    if (y <= 2 && (x === 2 || x === 6)) return 7;
    if (y <= 2 && x >= 5 && z === 8) return 22;
    return y === 5 && z > 3 ? 4 : 5;
  });
  const arm = model(2, 2, 11, (x, y, z) => (z < 2 ? 2 : z === 6 ? 20 : 5));
  const grid = new Uint8Array(3 * 6 * 13);
  for (let z = 0; z < 13; z++)
    for (let k = 0; k < 6; k++)
      for (let x = 0; x < 3; x++) {
        if (z > 2 && (k < 1 || k > 4)) continue;
        grid[(z * 6 + k) * 3 + x] = z < 3 ? (k === 0 ? 5 : 2) : x === 0 ? 6 : 4;
      }
  const leg = shellOf(grid, 3, 6, 13, [0, 3, 12]),
    painter = createVoxelPainter();
  return (w, center, scale, pals, outline, fb, zbuf, width, height) => {
    const { x, y, depth } = center;
    const sin = Math.sin(w.yaw),
      cos = Math.cos(w.yaw),
      s = scale * 0.43;
    const right = [cos * s, sin * s, -sin * s],
      forward = [sin * s, -cos * s, cos * s],
      up = [0, -s, -s];
    const basis = [...right, ...forward, ...up];
    const light = [0.35, -0.6, 1];
    painter.begin(x, y, 36 * s);
    const draw = (shell, rx, fwd, z, pose = basis) => {
      painter.add(
        shell,
        pose,
        x + rx * right[0] + fwd * forward[0],
        y + rx * right[1] + fwd * forward[1] - s * z,
        rx * right[2] + fwd * forward[2] - z * s,
        light,
      );
    };
    const swing = Math.sin(w.phase) * w.stride;
    draw(leg, -1.6, 2.9 * swing, 12 + Math.max(0, swing));
    draw(leg, 1.6, -2.9 * swing, 12 + Math.max(0, -swing));
    const hips = 12 + Math.abs(swing) * 0.5;
    draw(body, 0, 0, hips);
    draw(arm, -4.3, 2 * swing, hips + 1);
    draw(arm, 4.3, -2 * swing, hips + 1);
    draw(helmet, 0, 0.5, hips + 11, basis.map(n => n * 0.62));
    painter.end(fb, zbuf, width, height, depth - 2, pals, outline, 2 * s);
  };
}
