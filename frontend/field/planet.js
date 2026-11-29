// Positions on the map are longitude and latitude measured in equatorial metres.
export const radius = 58,
  circuit = 2 * Math.PI * radius;
export const wrap = (x) =>
  x - circuit * Math.floor((x + circuit / 2) / circuit);
export function travel(body, east, north) {
  const length = Math.hypot(east, north);
  if (length < 1e-10) return 0;
  const lat = body.z / radius,
    course = Math.atan2(east, north),
    arc = length / (radius + Math.max(-20, body.y || 0));
  const sl = Math.sin(lat),
    cl = Math.cos(lat),
    sa = Math.sin(arc),
    ca = Math.cos(arc);
  // Rotate both position and tangent in the great-circle plane. atan2
  // retains precision at the poles, where longitude itself is undefined.
  const eastward = east / length,
    northward = north / length;
  const x = cl * ca - sl * northward * sa,
    y = eastward * sa,
    z = sl * ca + cl * northward * sa;
  const horizontal = Math.hypot(x, y),
    lon = horizontal < 1e-13 ? 0 : Math.atan2(y, x);
  body.x = wrap(body.x + radius * lon);
  body.z = radius * Math.atan2(z, horizontal);
  const tx = -cl * sa - sl * northward * ca,
    ty = eastward * ca,
    tz = -sl * sa + cl * northward * ca;
  return (
    Math.atan2(
      -tx * Math.sin(lon) + ty * Math.cos(lon),
      tz * horizontal - z * (tx * Math.cos(lon) + ty * Math.sin(lon)),
    ) - course
  );
}

// Transport the camera and the velocity in the same tangent frame as the walker.
// East and north rotate continuously near the poles even on a straight course.
export function advanceWalker(s, dt) {
  const angle = travel(s, s.vx * dt, s.vz * dt);
  transportView(s, angle);
  rotateVelocity(s, angle);
}
export function transportView(s, angle) {
  s.yaw = (s.yaw || 0) + angle;
  s.facing = (s.facing || 0) + angle;
  s.frameTurn = (s.frameTurn || 0) + angle;
}
export function rotateVelocity(s, angle) {
  const east = s.vx,
    cs = Math.cos(angle),
    sn = Math.sin(angle);
  s.vx = east * cs + s.vz * sn;
  s.vz = s.vz * cs - east * sn;
}

// Parallel transport between positions after a collision pushes a body sideways.
export function bearingChange(fromX,fromZ,toX,toZ){
  const longitude=wrap(toX-fromX)/(2*radius);
  return 2*Math.atan2(Math.sin(longitude)*Math.sin((toZ+fromZ)/(2*radius)),
    Math.cos(longitude)*Math.cos((toZ-fromZ)/(2*radius)));
}
