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
  const body = model(11, 7, 12, (x, y, z) => {
    if (Math.abs(x - 5) + (y === 0 || y === 6 ? 1 : 0) > (z < 3 ? 4 : 5)) return 0;
    if (z === 2) return 3;
    if (y === 0 && (x === 2 || x === 8)) return 7;
    if (y === 0 && x >= 6 && z === 8) return 22;
    return y === 6 && z > 3 ? 4 : 5;
  });
  const arm = model(3, 4, 9, (x, y, z) => (z < 3 ? 2 : z === 6 ? 20 : 5));
  const grid = new Uint8Array(5 * 8 * 11);
  for (let z = 0; z < 11; z++)
    for (let k = 0; k < 8; k++)
      for (let x = 0; x < 5; x++) {
        if (k < (z < 3 ? 0 : 2) || k > 6 || (z > 2 && (x === 0 || x === 4))) continue;
        grid[(z * 8 + k) * 5 + x] = z < 3 ? (k === 0 ? 5 : 2) : x === 1 ? 6 : 4;
      }
  const leg = shellOf(grid, 5, 8, 11, [0, 4, 10]),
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
    const draw = (shell, rx, fwd, z) => {
      painter.add(
        shell,
        basis,
        x + rx * right[0] + fwd * forward[0],
        y + rx * right[1] + fwd * forward[1] - s * z,
        rx * right[2] + fwd * forward[2] - z * s,
        light,
      );
    };
    const swing = Math.sin(w.phase) * w.stride;
    draw(leg, -2.4, 2.7 * swing, 10 + Math.max(0, swing));
    draw(leg, 2.4, -2.7 * swing, 10 + Math.max(0, -swing));
    const hips = 10 + Math.abs(swing) * 0.6;
    draw(body, 0, 0, hips);
    draw(arm, -6, 1.8 * swing, hips + 1);
    draw(arm, 6, -1.8 * swing, hips + 1);
    draw(helmet, 0, 0.7, hips + 11);
    painter.end(fb, zbuf, width, height, depth - 2, pals, outline, 2 * s);
  };
}
