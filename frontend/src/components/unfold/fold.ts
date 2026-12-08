// Geometry of a star book: a pop-up book whose covers are tied back to back, so its
// pages fan all the way round the spine and the rooms go round like a carousel.
//
// Pages radiate from a vertical spine at the origin. Page k sits at angle phi[k]
// (measured from +x towards +z); page n is page 0 again. Room p lives between page p
// and page p+1. Its floor is a square creased along the diagonal: when the walls are
// 90° apart the floor lies flat, and as they close the crease rises like a tent.

export const L = 1; // page width (spine to outer edge)
export const H = 1; // page height
const RIGHT_ANGLE = Math.PI / 2;
const TURN = Math.PI * 2;

export const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export const dirOf = (a: number): [number, number, number] => [Math.cos(a), 0, Math.sin(a)];
/** Unit vector pointing from page at angle a into the room on its +angle side. */
export const normalOf = (a: number): [number, number, number] => [-Math.sin(a), 0, Math.cos(a)];

/** i taken round to 0..n-1. */
export const wrap = (i: number, n: number) => ((i % n) + n) % n;

/** How far room i is from the focus f, going the short way round. */
export const ringDistance = (i: number, f: number, n: number) => {
  const d = wrap(i - f, n);
  return Math.min(d, n - d);
};

/** How much room i is "the focused room" (1 = fully in front). */
export const focusOf = (i: number, f: number, n: number) => smooth(1 - ringDistance(i, f, n));

/**
 * Page angles for focus position f (continuous, any real number) in a book of n rooms.
 * The focused room always gets a right angle; the rest of the circle is shared evenly
 * between the others, so the book stands as a star with the room in front wide open.
 * The whole fan is turned so the focused room's centre sits at angle `front`.
 */
export function pageAngles(f: number, n: number, front: number): number[] {
  const b: number[] = [];
  const g: number[] = [];
  let sb = 0;
  let sg = 0;
  for (let i = 0; i < n; i++) {
    const bb = smooth(1 - ringDistance(i, f, n));
    b.push(bb);
    sb += bb;
    const gg = 1 - bb + 1e-4;
    g.push(gg);
    sg += gg;
  }
  const rest = TURN - RIGHT_ANGLE * sb;
  const phi = [0];
  for (let i = 0; i < n; i++) phi.push(phi[i] + RIGHT_ANGLE * b[i] + (rest * g[i]) / sg);
  // centre of the focus, between the rooms either side of it
  const i0 = Math.floor(f);
  const fr = f - i0;
  const centre = (i: number) => {
    const k = wrap(i, n);
    return (phi[k] + phi[k + 1]) / 2 + (i - k) / n * TURN;
  };
  const c = centre(i0) + (centre(i0 + 1) - centre(i0)) * fr;
  return phi.map((a) => a + front - c);
}

/**
 * Apex of the creased floor between walls at angles a and b.
 * Solves |P| = L√2 and |P − L·dirA| = |P − L·dirB| = L, with P in the bisector plane.
 */
export function floorApex(a: number, b: number): [number, number, number] {
  const th = Math.min(b - a, RIGHT_ANGLE);
  const u = dirOf((a + b) / 2);
  const x = L / Math.cos(th / 2);
  const y = Math.sqrt(Math.max(0, 2 * L * L - x * x));
  return [u[0] * x, y, u[2] * x];
}

/** 0 when the room's walls are shut, 1 when they're at a right angle. */
export function roomOpenness(phi: number[], p: number) {
  return Math.min(1, (phi[p + 1] - phi[p]) / RIGHT_ANGLE);
}

/**
 * Project j sits in room (n − j) mod n, so the next project is the room to the right
 * and the carousel turns the way a reader expects.
 */
export const roomOf = (project: number, n: number) => wrap(-project, n);
export const projectOf = (room: number, n: number) => wrap(-room, n);

/* ── animation state ─────────────────────────────────────── */

/**
 * Animation state shared between the DOM controls and the 3D scene, kept outside React
 * so dragging doesn't re-render every frame. f and target are room positions on an
 * endless line: room p is every p + k·n.
 */
export const createBook = () => ({
  f: 0,
  /** page-turn velocity (critically damped spring) */
  fv: 0,
  target: 0,
  /**
   * A room asked for but not turned to yet: the pop-ups in front fold flat first, then the
   * pages turn. (The floor only lies flat at a right angle, so standing pieces would clip.)
   */
  queued: null as number | null,
  dragging: false,
  /** 0..1, whether the pointer is over the book; the pop-ups sway while it is */
  hover: 0,
  hoverTarget: 0,
  /** asks the scene for frames again; it only draws while something moves */
  wake: null as null | (() => void),
});

export type BookState = ReturnType<typeof createBook>;

/** One step of a critically damped spring (no overshoot, smooth start, crisp settle). */
export function spring(x: number, v: number, to: number, w: number, dt: number): [number, number] {
  const steps = Math.max(1, Math.ceil(dt * 240));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    v += (w * w * (to - x) - 2 * w * v) * h;
    x += v * h;
  }
  if (Math.abs(to - x) < 1e-5 && Math.abs(v) < 1e-4) return [to, 0];
  return [x, v];
}
