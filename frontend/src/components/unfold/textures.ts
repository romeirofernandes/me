import * as THREE from "three";
import { bake } from "./sketch";
import { N } from "./fold";
import type { Colors } from "./palette";
import { FONTS, backCover, emptyWall, floor, frontCover, infoWall, initialPopup, logoPopup, shotWall, type Art, type Project } from "./rooms";

export type BookDef = { id: string; label: string; title: string; subtitle: string; caption: string; projects: Project[] };
type RoomTextures = { left: THREE.Texture; right: THREE.Texture; floor: THREE.Texture };
/** A standing cut-out: its sheet, its size in page units and where its fold sits on the floor. */
export type Piece = { tex: THREE.Texture; w: number; h: number; v: number; at: number };
export type BookTextures = { rooms: RoomTextures[]; front: THREE.Texture; back: THREE.Texture; pieces: Piece[][] };
export type LogoSource = { name: string; light: string; dark?: string };

const WALL = 1024;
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
  const fonts = [`650 32px ${FONTS.display}`, `400 32px ${FONTS.sans}`, `500 32px ${FONTS.mono}`, `32px ${FONTS.signature}`];
  await Promise.all(fonts.map((f) => document.fonts.load(f).catch(() => [])));
}

async function artFor(p: Project, colors: Colors, logos: Map<string, LogoSource>): Promise<Art> {
  const [shot, list] = await Promise.all([
    image(p.image),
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
  return { shot, logos: list, host };
}

/**
 * Draws every surface of one book and its pop-ups in the given colours, one piece of work
 * per task, so baking never stalls an animation that is playing.
 */
export async function buildBook(def: BookDef, colors: Colors, logos: Map<string, LogoSource>, total: number, offset: number): Promise<BookTextures> {
  const paper = colors.paper;
  const rooms: RoomTextures[] = [];
  const pieces: Piece[][] = [];
  for (let i = 0; i < N; i++) {
    const p = def.projects[i];
    if (!p) {
      const blank = bake(WALL, 100 + i * 10, FONTS.sans, true, (s) => emptyWall(s, colors, "More soon"), 0, paper);
      await breathe();
      const fl = bake(WALL, 102 + i * 10, FONTS.sans, true, (s) => floor(s, colors), 0, paper);
      rooms.push({ left: blank, right: blank, floor: fl });
      pieces.push([]);
      continue;
    }
    const art = await artFor(p, colors, logos);
    const index = offset + i;
    const left = bake(WALL, 100 + i * 10, FONTS.sans, true, (s) => shotWall(s, p, art, index, total, colors), 0, paper);
    await breathe();
    const right = bake(WALL, 101 + i * 10, FONTS.sans, true, (s) => infoWall(s, p, art, index, colors), 0, paper);
    await breathe();
    const fl = bake(WALL, 102 + i * 10, FONTS.sans, true, (s) => floor(s, colors), 0, paper);
    await breathe();
    rooms.push({ left, right, floor: fl });
    const letter = bake(POP, 200 + i, FONTS.display, false, (s) => initialPopup(s, p, colors), 9, paper);
    await breathe();
    const row: Piece[] = [{ tex: letter, w: 0.44, h: 0.44, v: 1, at: 0.34 }];
    if (art.logos.some((l) => l.image)) {
      const chips = bake(POP, 300 + i, FONTS.sans, false, (s) => logoPopup(s, art, colors, 0.25), 7, paper);
      row.push({ tex: chips, w: 0.84, h: 0.21, v: 0.25, at: 0.7 });
      await breathe();
    }
    pieces.push(row);
  }
  const front = bake(WALL, 7, FONTS.display, true, (s) => frontCover(s, colors, def.title, def.subtitle, def.projects.length), 0, paper);
  await breathe();
  const back = bake(WALL, 8, FONTS.sans, true, (s) => backCover(s, colors), 0, paper);
  return { rooms, front, back, pieces };
}

export function disposeBook(t: BookTextures) {
  const seen = new Set<THREE.Texture>();
  for (const r of t.rooms) [r.left, r.right, r.floor].forEach((x) => seen.add(x));
  for (const row of t.pieces) for (const p of row) seen.add(p.tex);
  seen.add(t.front);
  seen.add(t.back);
  seen.forEach((x) => x.dispose());
}
