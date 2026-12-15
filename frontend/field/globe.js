import * as T from "three";
import { radius } from "./planet.js";
const point = new T.Vector3(),
  rotation = new T.Quaternion(),
  angles = new T.Euler(0, 0, 0, "ZXY");
function frame(x, z) {
  return rotation.setFromEuler(angles.set(z / radius, 0, -x / radius, "ZXY"));
}
// Three normally propagates the moving globe through hidden branches too.
// Only use this for detail groups whose children are dormant when hidden.
// Explicit getWorldPosition/updateWorldMatrix queries still work as usual.
export class DetailGroup extends T.Group {
  updateMatrixWorld(force) {
    if(this.visible)super.updateMatrixWorld(force);
  }
}

// Static scenery is built in the island chart, then baked onto the globe once.
export function bend(mesh) {
  mesh.updateMatrix();
  const g = mesh.geometry,
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    point.fromBufferAttribute(p, i).applyMatrix4(mesh.matrix);
    const q = frame(point.x, point.z);
    point.set(0, radius + point.y, 0).applyQuaternion(q);
    p.setXYZ(i, point.x, point.y, point.z);
  }
  mesh.position.set(0, 0, 0);
  mesh.rotation.set(0, 0, 0);
  mesh.scale.set(1, 1, 1);
  g.computeVertexNormals();
  g.computeBoundingSphere();
}
export function mobileAnchor(world, obj) {
  const anchor = new T.Group();
  world.add(anchor);
  anchor.add(obj);
  let lastX,lastZ;
  return () => {
    const { x, z } = obj.position;
    // Turning, bobbing and the globe transform leave this local frame intact.
    if(x===lastX && z===lastZ)return;
    lastX=x;lastZ=z;
    anchor.quaternion.copy(frame(x, z));
    anchor.position.set(-x, radius, -z).applyQuaternion(anchor.quaternion);
    // Keep the object's altitude in its own transform.
  };
}
export function centerGlobe(world, s) {
  world.quaternion.copy(frame(s.x, s.z)).invert();
  world.position.set(0, -radius, 0);
}
