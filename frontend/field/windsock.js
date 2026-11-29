import * as T from "three";
import { ground, wind } from "./island.js";

export function windsock() {
  const rings = 12,
    sides = 10,
    geometry = new T.BufferGeometry(),
    positions = [],
    colors = [],
    indices = [];
  for (let j = 0; j <= rings; j++)
    for (let k = 0; k < sides; k++) {
      positions.push(0, 0, 0);
      new T.Color(Math.floor(j / 3) % 2 ? "#f4e8d0" : "#d36542").toArray(
        colors,
        colors.length,
      );
      if (j < rings) {
        const a = j * sides + k,
          b = j * sides + ((k + 1) % sides);
        indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
  const attr = new T.Float32BufferAttribute(positions, 3);
  geometry.setAttribute("position", attr);
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  mesh.position.set(-7, ground(-7, 14) + 4, 14);
  mesh.frustumCulled = false;
  let lift = 0,
    velocity = 0,
    yaw = 0;
  function update(t, dt) {
    const [east, north] = wind(mesh.position.y, t),
      speed = Math.hypot(east, north),
      pressure = speed * speed;
    const target = pressure / (pressure + 2.3);
    const steps = Math.max(1, Math.ceil(dt * 100)),
      h = dt / steps;
    for (let i = 0; i < steps; i++) {
      velocity += ((target - lift) * 30 - velocity * 7) * h;
      lift += velocity * h;
    }
    const delta = Math.atan2(east, north) - yaw;
    yaw +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) *
      (1 - Math.exp(-dt * (1 + speed)));
    mesh.rotation.y = yaw;
    let y = 0,
      z = 0;
    for (let j = 0; j <= rings; j++) {
      const u = j / rings,
        angle = (1 - lift) * u * 1.6 + 0.1 * Math.sin(t * 4 - u * 7) * u,
        r = 0.18 - 0.09 * u;
      if (j) {
        z += Math.cos(angle) * 0.125;
        y -= Math.sin(angle) * 0.125;
      }
      for (let k = 0; k < sides; k++) {
        const a = (k * 2 * Math.PI) / sides;
        attr.setXYZ(
          j * sides + k,
          r * Math.cos(a) + 0.055 * u * u * Math.sin(t * 5 - u * 8),
          y + r * Math.sin(a) * Math.cos(angle),
          z + r * Math.sin(a) * Math.sin(angle),
        );
      }
    }
    attr.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  return { mesh, update };
}
