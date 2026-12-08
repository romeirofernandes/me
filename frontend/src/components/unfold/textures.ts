import * as THREE from "three";
import { bake } from "./sketch";
import type { Colors } from "./palette";
import { FONTS, floor, infoWall, logoPopup, shotWall, stackPopup, type Art, type Project } from "./rooms";

type RoomTextures = { left: THREE.Texture; right: THREE.Texture };
/** A standing cut-out: its sheet, its size in page units, where its fold sits and what it is. */
export type Piece = { tex: THREE.Texture; w: number; h: number; v: number; at: number; kind: "logo" | "stack" };
/** Indexed by project, not by room. All floors share one sheet. */
export type BookTextures = { rooms: RoomTextures[]; floor: THREE.Texture; pieces: Piece[][] };
export type LogoSource = { name: string; light: string; dark?: string };

const WALL = 768;
const FLOOR = 512;
const POP = 512;

/** Give the browser a chance to paint between heavy steps, so nothing ever blocks for long. */
const breathe = () => new Promise<void>((r) => setTimeout(r, 0));

const images = new Map<string, Promise<HTMLImageElement | null>>();
function image(src: string) {
  let p = images.get(src);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    images.set(src, p);
  }
  return p;
}

/** Waits for the site's fonts, so names and labels are drawn in them rather than a fallback. */
export async function fontsReady() {
  const fonts = [`650 32px ${FONTS.display}`, `400 32px ${FONTS.sans}`, `500 32px ${FONTS.mono}`];
  await Promise.all(fonts.map((f) => document.fonts.load(f).catch(() => [])));
}

async function artFor(p: Project, colors: Colors, logos: Map<string, LogoSource>): Promise<Art> {
  const [shot, mark, list] = await Promise.all([
    image(p.image),
    p.logo ? image(p.logo) : Promise.resolve(null),
    Promise.all(
      p.tech.map(async (name) => {
        const src = logos.get(name.toLowerCase());
        const url = src ? (colors.dark && src.dark ? src.dark : src.light) : null;
        return { name, image: url ? await image(url) : null };
      }),
    ),
  ]);
  let host = p.live;
  try {
    host = new URL(p.live).host;
  } catch {
    /* keep the raw link */
  }
  return { shot, mark, logos: list, host };
}

/**
 * Draws every project's walls and pop-ups in the given colours, one piece of work per task,
 * so baking never stalls an animation that is playing. The project in front is drawn
 * first, then the ones either side of it. Returns null if `alive` turns false part way.
 */
export async function buildBook(
  projects: Project[],
  colors: Colors,
  logos: Map<string, LogoSource>,
  first: number,
  alive: () => boolean,
): Promise<BookTextures | null> {
  const paper = colors.paper;
  const n = projects.length;
  const rooms: RoomTextures[] = new Array(n);
  const pieces: Piece[][] = new Array(n);
  const built: THREE.Texture[] = [];
  const keep = <T extends THREE.Texture>(t: T) => (built.push(t), t);
  const floorTex = keep(bake(FLOOR, 102, FONTS.sans, true, (s) => floor(s, colors), 0, paper));
  const order = Array.from({ length: n }, (_, i) => (first + (i % 2 ? (i + 1) / 2 : -i / 2) + n * 2) % n);
  for (const i of order) {
    if (!alive()) {
      built.forEach((t) => t.dispose());
      return null;
    }
    const p = projects[i];
    const art = await artFor(p, colors, logos);
    const left = keep(bake(WALL, 100 + i * 10, FONTS.sans, true, (s) => shotWall(s, p, art, i, n, colors), 0, paper));
    await breathe();
    const right = keep(bake(WALL, 101 + i * 10, FONTS.sans, true, (s) => infoWall(s, p, art, i, colors), 0, paper));
    await breathe();
    rooms[i] = { left, right };
    const mark = keep(bake(POP, 200 + i, FONTS.display, false, (s) => logoPopup(s, art, p, colors), 9, paper));
    await breathe();
    const row: Piece[] = [{ tex: mark, w: 0.4, h: 0.4, v: 1, at: 0.36, kind: "logo" }];
    if (art.logos.some((l) => l.image)) {
      const chips = keep(bake(POP, 300 + i, FONTS.sans, false, (s) => stackPopup(s, art, colors, 0.25), 7, paper));
      row.push({ tex: chips, w: 0.84, h: 0.21, v: 0.25, at: 0.7, kind: "stack" });
      await breathe();
    }
    pieces[i] = row;
  }
  return { rooms, floor: floorTex, pieces };
}

export function disposeBook(t: BookTextures) {
  for (const r of t.rooms) {
    r.left.dispose();
    r.right.dispose();
  }
  for (const row of t.pieces) for (const p of row) p.tex.dispose();
  t.floor.dispose();
}
