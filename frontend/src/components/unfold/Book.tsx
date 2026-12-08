import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import type { Line2 } from "three-stdlib";
import { H, L, dirOf, floorApex, focusOf, pageAngles, projectOf, roomOpenness, smooth, spring, wrap, type BookState } from "./fold";
import { makePaperMaterial, type Palette } from "./paper";
import type { BookTextures } from "./textures";

/** Where the room in front faces: the camera looks back along this angle. */
const FRONT = Math.PI / 4;

/** Hand-wobbled closed outline in a page's local XY plane. */
function wobbleRect(seed: number): THREE.Vector3[] {
  const corners = [
    [0, 0],
    [L, 0],
    [L, H],
    [0, H],
    [0, 0],
  ];
  const out: THREE.Vector3[] = [];
  for (let s = 0; s < 4; s++) {
    const [x1, y1] = corners[s];
    const [x2, y2] = corners[s + 1];
    const nx = -(y2 - y1);
    const ny = x2 - x1;
    for (let j = 0; j < 16; j++) {
      const t = j / 16;
      const o = 0.004 * (Math.sin(seed * 3.1 + (s * 16 + j) * 0.7) * 0.6 + Math.sin(seed * 1.7 + (s * 16 + j) * 1.9) * 0.4);
      out.push(new THREE.Vector3(x1 + (x2 - x1) * t + nx * o, y1 + (y2 - y1) * t + ny * o, 0));
    }
  }
  out.push(out[0].clone());
  return out;
}

const EDGE_STEPS = 12;
/** Writes a wobbly segment a→b into arr at offset (EDGE_STEPS+1 points). */
function writeEdge(arr: Float32Array, offset: number, a: number[], b: number[], seed: number) {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dz) || 1;
  const px = -dz / len;
  const pz = dx / len;
  for (let j = 0; j <= EDGE_STEPS; j++) {
    const t = j / EDGE_STEPS;
    const o = 0.005 * (Math.sin(seed + j * 0.9) * 0.6 + Math.sin(seed * 2.3 + j * 2.1) * 0.4);
    const i = (offset + j) * 3;
    arr[i] = a[0] + (b[0] - a[0]) * t + px * o;
    arr[i + 1] = a[1] + (b[1] - a[1]) * t + 0.002;
    arr[i + 2] = a[2] + (b[2] - a[2]) * t + pz * o;
  }
}

/** A soft oval shadow, shared by every pop-up. */
function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,0.8)");
  grad.addColorStop(0.55, "rgba(0,0,0,0.3)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Per pop-up hover animation: a coin-flip spin and lift for the logo, a hop for the tech discs. */
type Play = { spin: number; spinV: number; spinTo: number; over: number; overV: number; overTo: number; hop: number };
type Kind = { kind: "logo" | "stack"; play: Play };

/**
 * The star book in the 3D scene: its pages fanned all the way round the spine, the creased
 * floors, the pop-up cut-outs and the camera. It reads and steps the shared fold state it
 * is given (`book`), which Unfold owns. The scene only draws while something moves.
 */
export default function Book({
  tex,
  palette,
  shadow,
  book,
  onOpen,
}: {
  tex: BookTextures;
  palette: Palette;
  shadow: string;
  book: BookState;
  onOpen: (project: number) => void;
}) {
  const { camera, size, gl, scene, invalidate, clock } = useThree();
  const n = tex.rooms.length;
  const inkHex = `#${palette.ink.getHexString()}`;

  useEffect(() => {
    book.wake = invalidate;
    invalidate();
    return () => {
      if (book.wake === invalidate) book.wake = null;
    };
  }, [book, invalidate]);

  // ---- static pieces ------------------------------------------------------
  const pageGeo = useMemo(() => {
    const front = new THREE.PlaneGeometry(L, H).translate(L / 2, H / 2, 0);
    // back face: rotated so the spine sits at u = 1 (no mirrored drawings)
    const back = new THREE.PlaneGeometry(L, H).rotateY(Math.PI).translate(L / 2, H / 2, 0);
    return { front, back };
  }, []);

  // Page k front = right wall of room k. Page k back = left wall of room k − 1.
  const pageMats = useMemo(
    () =>
      Array.from({ length: n }, (_, k) => ({
        front: makePaperMaterial(tex.rooms[projectOf(k, n)].right, palette, { seed: k * 2 }),
        back: makePaperMaterial(tex.rooms[projectOf(k - 1, n)].left, palette, { seed: k * 2 + 1 }),
      })),
    [tex, palette, n],
  );

  const floors = useMemo(
    () =>
      Array.from({ length: n }, (_, p) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(18), 3));
        geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), 2));
        const mat = makePaperMaterial(tex.floor, palette, { side: THREE.DoubleSide, seed: 40 + p });
        return { geo, mat };
      }),
    [tex, palette, n],
  );

  // Pop-ups: flat cut-outs that stand up off the floor, facing out of the room.
  const pop = useMemo(() => {
    const blob = shadowTexture();
    const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const rooms3d = Array.from({ length: n }, (_, p) =>
      tex.pieces[projectOf(p, n)].map((pc, j) => {
        // the sheet's bottom edge sits on the fold, so it hinges up from the floor
        const geo = new THREE.PlaneGeometry(pc.w, pc.h).translate(0, pc.h / 2, 0);
        const uv = geo.attributes.uv as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * pc.v);
        const mat = makePaperMaterial(pc.tex, palette, { side: THREE.DoubleSide, blankBack: true, seed: 60 + p * 4 + j });
        const shade = new THREE.MeshBasicMaterial({ map: blob, transparent: true, opacity: 0, depthWrite: false, color: shadow });
        const play: Play = { spin: 0, spinV: 0, spinTo: 0, over: 0, overV: 0, overTo: 0, hop: -10 };
        return { geo, mat, shade, at: pc.at, w: pc.w, h: pc.h, kind: pc.kind, play };
      }),
    );
    return { rooms3d, blobGeo, blob };
  }, [tex, palette, shadow, n]);
  const rise = useMemo(() => new Float32Array(n), [n]);
  const rising = useMemo(() => new Uint8Array(n), [n]);

  // Free the GPU copies when the book is rebuilt (theme change) or unmounted.
  useEffect(
    () => () => {
      pageMats.forEach((m) => (m.front.dispose(), m.back.dispose()));
      floors.forEach((f) => (f.geo.dispose(), f.mat.dispose()));
      pop.rooms3d.flat().forEach((pc) => (pc.geo.dispose(), pc.mat.dispose(), pc.shade.dispose()));
      pop.blob.dispose();
      document.body.style.cursor = "";
    },
    [pageMats, floors, pop],
  );

  // Warm the GPU: upload every texture and compile every shader up front, so a room's
  // pop-ups never hitch the first time they stand up.
  useEffect(() => {
    let cancelled = false;
    const texs: THREE.Texture[] = [tex.floor, ...tex.rooms.flatMap((r) => [r.left, r.right]), ...tex.pieces.flat().map((p) => p.tex)];
    let i = 0;
    let id = 0;
    const next = () => {
      if (cancelled) return;
      if (i < texs.length) {
        gl.initTexture(texs[i++]);
        id = window.setTimeout(next, 0);
        return;
      }
      gl.compile(scene, camera);
    };
    id = window.setTimeout(next, 0);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [tex, gl, scene, camera]);

  const outlines = useMemo(() => Array.from({ length: n }, (_, k) => wobbleRect(k + 1)), [n]);
  const floorLinePts = useMemo(() => Array.from({ length: n }, () => Array.from({ length: (EDGE_STEPS + 1) * 3 }, () => new THREE.Vector3())), [n]);
  const edgeBuf = useMemo(() => new Float32Array((EDGE_STEPS + 1) * 3 * 3), []);

  // ---- refs ---------------------------------------------------------------
  const pageRefs = useRef<(THREE.Group | null)[]>([]);
  const floorLineRefs = useRef<(Line2 | null)[]>([]);
  const roomRefs = useRef<(THREE.Group | null)[]>([]);
  const refs = useMemo(
    () => ({
      hinge: Array.from({ length: n }, () => [] as (THREE.Group | null)[]),
      spin: Array.from({ length: n }, () => [] as (THREE.Group | null)[]),
      shade: Array.from({ length: n }, () => [] as (THREE.Mesh | null)[]),
    }),
    [n],
  );
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 30);
    const now = state.clock.elapsedTime;

    // a queued page turn waits until the pop-ups in front have folded flat
    if (book.queued !== null && rise.every((r) => r < 0.02)) {
      book.target = book.queued;
      book.queued = null;
    }
    if (book.dragging) book.fv = 0;
    else [book.f, book.fv] = spring(book.f, book.fv, book.target, 9, dt);
    [book.hover] = spring(book.hover, 0, book.hoverTarget, 6, dt);
    const f = book.f;
    const phi = pageAngles(f, n, FRONT);
    const sway = smooth(book.hover);

    // pages
    for (let k = 0; k < n; k++) {
      const g = pageRefs.current[k];
      if (!g) continue;
      g.rotation.y = -phi[k];
      const m = pageMats[k];
      const rf = focusOf(k, f, n);
      const rb = focusOf(k - 1, f, n);
      m.front.uniforms.uReveal.value = rf;
      m.back.uniforms.uReveal.value = rb;
      m.front.uniforms.uInkAmt.value = 0.55 + 0.45 * rf;
      m.back.uniforms.uInkAmt.value = 0.55 + 0.45 * rb;
    }

    // while the pointer is over the book the pop-ups sway, so keep drawing
    let moving = book.dragging || book.queued !== null || book.fv !== 0 || book.hover !== book.hoverTarget || book.hoverTarget > 0;

    // floors + pop-ups
    for (let p = 0; p < n; p++) {
      const a = phi[p];
      const b = phi[p + 1];
      const A = dirOf(a).map((v) => v * L);
      const B = dirOf(b).map((v) => v * L);
      const P = floorApex(a, b);
      const O = [0, 0, 0];
      const pos = floors[p].geo.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      [O, A, P, O, P, B].forEach((v, i) => {
        arr[i * 3] = v[0];
        arr[i * 3 + 1] = v[1] + 0.0005;
        arr[i * 3 + 2] = v[2];
      });
      pos.needsUpdate = true;
      floors[p].geo.computeVertexNormals();
      floors[p].geo.computeBoundingSphere();
      const fr = focusOf(p, f, n);
      floors[p].mat.uniforms.uReveal.value = fr;
      floors[p].mat.uniforms.uInkAmt.value = 0.5 + 0.5 * fr;

      const line = floorLineRefs.current[p];
      if (line) {
        writeEdge(edgeBuf, 0, A, P, p * 3 + 1);
        writeEdge(edgeBuf, EDGE_STEPS + 1, P, B, p * 3 + 2);
        writeEdge(edgeBuf, (EDGE_STEPS + 1) * 2, O, P, p * 3 + 3);
        line.geometry.setPositions(edgeBuf);
      }

      // Pop-ups stand up once the room has settled at a right angle (the floor is only flat
      // then), back pieces first, with a little paper overshoot; they fold away faster.
      const settled =
        book.queued === null && !book.dragging && wrap(book.target, n) === p && Math.abs(book.f - book.target) < 0.02 && roomOpenness(phi, p) > 0.995;
      const want = settled ? 1 : 0;
      if (!want && rising[p]) {
        // reversing mid-rise: continue from where the piece visibly is
        const k0 = rise[p] - 1;
        rise[p] = Math.max(0, Math.min(1, 1 + 2.35 * k0 * k0 * k0 + 1.35 * k0 * k0));
      }
      rising[p] = want;
      // up: a deliberate 0.8s unfold; down: a quick 0.16s fold so the page turn isn't held up
      rise[p] = want ? Math.min(1, rise[p] + dt / 0.8) : Math.max(0, rise[p] - dt / 0.16);
      if (rise[p] !== want) moving = true;
      const pieces = pop.rooms3d[p];
      const g = roomRefs.current[p];
      if (g) {
        g.visible = rise[p] > 0.001;
        g.rotation.y = -a;
      }
      const count = pieces.length;
      const step = count > 1 ? Math.min(0.16, 0.45 / (count - 1)) : 0;
      pieces.forEach((pc, j) => {
        pc.mat.uniforms.uReveal.value = fr;
        const t = Math.max(0, Math.min(1, (rise[p] - j * step) / (1 - (count - 1) * step)));
        // up: easeOutBack (past vertical, then settle) — down: straight fold, no anticipation
        const c1 = 1.35;
        const k = t - 1;
        const eased = rising[p] ? 1 + (c1 + 1) * k * k * k + c1 * k * k : t;
        const pl = pc.play;
        [pl.spin, pl.spinV] = spring(pl.spin, pl.spinV, pl.spinTo, 5.5, dt);
        [pl.over, pl.overV] = spring(pl.over, pl.overV, pl.overTo, 12, dt);
        if (pl.spinV !== 0 || pl.overV !== 0) moving = true;
        // the discs hop when the pointer finds them, settling over most of a second
        const since = now - pl.hop;
        const hop = since < 0.9 ? Math.abs(Math.sin(since * Math.PI * 2.2)) * (1 - since / 0.9) * 0.05 : 0;
        if (since < 0.9) moving = true;
        const hg = refs.hinge[p][j];
        if (hg) {
          // lying back towards the spine when folded, upright when open; a soft sway on hover
          const lean = sway * Math.sin(now * 1.7 + j * 1.3) * 0.07;
          hg.rotation.x = -(1 - eased) * (Math.PI / 2) * 0.97 + lean;
          hg.position.y = pl.over * 0.035 + hop;
          hg.visible = t > 0.001;
        }
        const sp = refs.spin[p][j];
        if (sp) {
          sp.rotation.y = pl.spin + sway * Math.sin(now * 1.3 + j) * 0.12;
          sp.scale.setScalar(1 + pl.over * 0.06);
        }
        pc.shade.opacity = Math.pow(Math.max(0, Math.min(1, eased)), 2) * (0.22 - pl.over * 0.08);
        const sh = refs.shade[p][j];
        if (sh) sh.visible = t > 0.001;
      });
    }

    // camera: fixed, looking into the room in front; the book turns beneath it
    const pitch = THREE.MathUtils.degToRad(30);
    const dF = dirOf(FRONT);
    target.set(dF[0] * 0.38, 0.6, dF[2] * 0.38);
    camera.position.set(target.x + Math.cos(FRONT) * Math.cos(pitch) * 10, target.y + Math.sin(pitch) * 10, target.z + Math.sin(FRONT) * Math.cos(pitch) * 10);
    camera.lookAt(target);
    const viewH = 2.2;
    const viewW = size.width < 520 ? 2.3 : 2.75;
    const ortho = camera as THREE.OrthographicCamera;
    ortho.zoom = Math.min(size.height / viewH, size.width / viewW);
    ortho.updateProjectionMatrix();

    if (moving) invalidate();
  });

  // Only the room in front answers the pointer.
  const live = (p: number) => wrap(book.target, n) === p && book.queued === null && !book.dragging;
  const over = (p: number, pc: Kind) => (e: ThreeEvent<PointerEvent>) => {
    if (!live(p)) return;
    e.stopPropagation();
    if (pc.kind === "logo") {
      pc.play.overTo = 1;
      pc.play.spinTo += Math.PI * 2;
      document.body.style.cursor = "pointer";
    } else if (clock.elapsedTime - pc.play.hop > 0.9) pc.play.hop = clock.elapsedTime;
    invalidate();
  };
  const out = (pc: Kind) => () => {
    pc.play.overTo = 0;
    document.body.style.cursor = "";
    invalidate();
  };

  return (
    <group>
      {pageMats.map((m, k) => (
        <group key={k} ref={(el) => void (pageRefs.current[k] = el)}>
          <mesh geometry={pageGeo.front} material={m.front} />
          <mesh geometry={pageGeo.back} material={m.back} />
          <Line points={outlines[k]} color={inkHex} lineWidth={1.4} transparent opacity={0.85} />
        </group>
      ))}
      {floors.map((fl, p) => (
        <group key={p}>
          <mesh geometry={fl.geo} material={fl.mat} />
          <Line ref={(el) => void (floorLineRefs.current[p] = el as unknown as Line2 | null)} points={floorLinePts[p]} color={inkHex} lineWidth={1.2} />
        </group>
      ))}
      {pop.rooms3d.map((pieces, p) => (
        <group key={p} ref={(el) => void (roomRefs.current[p] = el)} visible={false}>
          {pieces.map((pc, j) => (
            // on the room's diagonal, the sheet facing out towards the camera
            <group key={j} position={[pc.at, 0, pc.at]} rotation={[0, Math.PI / 4, 0]}>
              <mesh
                ref={(el) => void (refs.shade[p][j] = el)}
                geometry={pop.blobGeo}
                material={pc.shade}
                position={[0, 0.003, -pc.h * 0.22]}
                scale={[pc.w * 1.05, 1, pc.h * 0.6]}
                renderOrder={1}
              />
              <group ref={(el) => void (refs.hinge[p][j] = el)}>
                <group ref={(el) => void (refs.spin[p][j] = el)}>
                  <mesh
                    geometry={pc.geo}
                    material={pc.mat}
                    onPointerOver={over(p, pc)}
                    onPointerOut={out(pc)}
                    onClick={(e) => {
                      if (pc.kind !== "logo" || !live(p)) return;
                      e.stopPropagation();
                      onOpen(projectOf(p, n));
                    }}
                  />
                </group>
              </group>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
