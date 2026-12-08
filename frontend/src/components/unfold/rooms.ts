// What each surface of a project book shows, drawn in the site's own type and colours.
//
// Canvas conventions (from the fold engine, all 0..1, y down):
//   left wall  – the room's corner is at x = 1, the floor at y = 1
//   right wall – the room's corner is at x = 0, the floor at y = 1
//   floor      – room point (a, b) ↦ (a, 1 − b), seen mirrored from the camera
//   pop-ups    – flat cut-outs, bottom edge on the floor, facing out of the room

import type { Sketch } from "./sketch";
import type { Colors } from "./palette";

export type Project = { name: string; description: string; tech: string[]; image: string; live: string; code?: string };
export type Logo = { name: string; image: HTMLImageElement | null };
export type Art = { shot: HTMLImageElement | null; logos: Logo[]; host: string };

export const FONTS = {
  display: '"Schibsted Grotesk Variable", "Geist Variable", system-ui, sans-serif',
  sans: '"Geist Variable", system-ui, sans-serif',
  mono: '"Geist Mono Variable", ui-monospace, monospace',
  signature: '"Lastoria Bold Regular", cursive',
};

const pad = (n: number) => String(n).padStart(2, "0");

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

/** The dotted grid the site uses behind its art cells. */
function dots(s: Sketch, color: string, step = 0.04, radius = 1.6, from = 0, to = 1) {
  const c = s.wash;
  c.save();
  c.fillStyle = color;
  for (let y = step / 2 + from; y < to; y += step)
    for (let x = step / 2; x < 1; x += step) {
      c.beginPath();
      c.arc(x * s.S, y * s.S, radius * s.k, 0, Math.PI * 2);
      c.fill();
    }
  c.restore();
}

/** Words wrapped to a width, in the wash (they only appear as the room colours in). */
function paragraph(s: Sketch, text: string, x: number, y: number, width: number, size: number, color: string, lineHeight = 1.4, maxLines = 4) {
  const c = s.wash;
  c.save();
  c.font = `400 ${size * s.S}px ${FONTS.sans}`;
  c.fillStyle = color;
  c.textBaseline = "top";
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (c.measureText(next).width > width * s.S && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => c.fillText(l, x * s.S, (y + i * size * lineHeight) * s.S));
  c.restore();
  return y + Math.min(lines.length, maxLines) * size * lineHeight;
}

function label(c: CanvasRenderingContext2D, s: Sketch, text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "left") {
  c.save();
  c.font = `500 ${size * s.S}px ${FONTS.mono}`;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = "middle";
  if ("letterSpacing" in c) (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${size * s.S * 0.08}px`;
  c.fillText(text.toUpperCase(), x * s.S, y * s.S);
  c.restore();
}

/** Ink text: part of the line art, so it reads before the room colours in. */
function inkText(s: Sketch, text: string, x: number, y: number, size: number, weight = 600, font = FONTS.display, maxWidth?: number) {
  const c = s.ink;
  c.save();
  c.fillStyle = "#000";
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  let px = size * s.S;
  c.font = `${weight} ${px}px ${font}`;
  if (maxWidth) {
    const w = c.measureText(text).width;
    if (w > maxWidth * s.S) {
      px *= (maxWidth * s.S) / w;
      c.font = `${weight} ${px}px ${font}`;
    }
  }
  if ("letterSpacing" in c) (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${-px * 0.02}px`;
  c.fillText(text, x * s.S, y * s.S);
  const width = c.measureText(text).width / s.S;
  c.restore();
  return width;
}

/** Left wall: the project's screenshot in a browser window, pinned to the page. */
export function shotWall(s: Sketch, p: Project, art: Art, index: number, total: number, col: Colors) {
  dots(s, col.line, 0.045, 1.5);
  const c = s.wash;
  const x = 0.07, w = 0.82, bar = 0.055, h = w * 0.625 + bar, y = 0.2;
  // the window
  c.save();
  c.shadowColor = col.dark ? "rgba(0,0,0,0.55)" : "rgba(15,23,42,0.16)";
  c.shadowBlur = 26 * s.k;
  c.shadowOffsetY = 10 * s.k;
  roundRect(c, x * s.S, y * s.S, w * s.S, h * s.S, 18 * s.k);
  c.fillStyle = col.paper;
  c.fill();
  c.restore();
  c.save();
  roundRect(c, x * s.S, y * s.S, w * s.S, h * s.S, 18 * s.k);
  c.clip();
  const g = c.createLinearGradient(0, y * s.S, 0, (y + bar) * s.S);
  g.addColorStop(0, col.btnFrom);
  g.addColorStop(1, col.btnTo);
  c.fillStyle = g;
  c.fillRect(x * s.S, y * s.S, w * s.S, bar * s.S);
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.arc((x + 0.03 + i * 0.026) * s.S, (y + bar / 2) * s.S, 5.5 * s.k, 0, Math.PI * 2);
    c.fillStyle = col.lineStrong;
    c.fill();
  }
  roundRect(c, (x + w * 0.3) * s.S, (y + bar * 0.24) * s.S, w * 0.4 * s.S, bar * 0.52 * s.S, 8 * s.k);
  c.fillStyle = col.paper;
  c.fill();
  label(c, s, art.host, x + w / 2, y + bar / 2 + 0.002, 0.019, col.muted, "center");
  if (art.shot) {
    const sw = art.shot.naturalWidth, sh = art.shot.naturalHeight;
    const tw = w, th = w * 0.625;
    const scale = Math.max((tw * s.S) / sw, (th * s.S) / sh);
    const dw = sw * scale, dh = sh * scale;
    c.drawImage(art.shot, x * s.S + (tw * s.S - dw) / 2, (y + bar) * s.S, dw, dh);
  } else {
    c.fillStyle = col.line;
    c.fillRect(x * s.S, (y + bar) * s.S, w * s.S, w * 0.625 * s.S);
  }
  c.restore();
  c.save();
  roundRect(c, x * s.S, y * s.S, w * s.S, h * s.S, 18 * s.k);
  c.strokeStyle = col.lineStrong;
  c.lineWidth = 2 * s.k;
  c.stroke();
  c.restore();
  // pen outline of the window and its bar, for the line-art state
  s.stroke(s.rectPts(x, y, w, h), { closed: true, w: 2.2, alpha: 0.75 });
  s.line(x, y + bar, x + w, y + bar, { w: 1.6, alpha: 0.5 });
  // caption under the print
  label(c, s, `Project ${pad(index + 1)} / ${pad(total)}`, x, 0.11, 0.024, col.faint);
  label(c, s, "Live preview", x, y + h + 0.05, 0.022, col.faint);
  // the floor line
  s.line(0.03, 0.985, 0.97, 0.985, { w: 1.4, alpha: 0.35 });
}

/** Right wall: the name, what it is and what it is built with. */
export function infoWall(s: Sketch, p: Project, art: Art, index: number, col: Colors) {
  dots(s, col.line, 0.045, 1.5);
  const c = s.wash;
  const x = 0.11;
  label(c, s, pad(index + 1) + " · " + art.host, x, 0.11, 0.024, col.faint);
  const nameWidth = inkText(s, p.name, x, 0.27, 0.105, 650, FONTS.display, 0.8);
  // a hand-drawn underline in the accent colour
  c.save();
  c.strokeStyle = col.primary;
  c.lineCap = "round";
  c.lineWidth = 7 * s.k;
  c.beginPath();
  const y0 = 0.305;
  c.moveTo(x * s.S, y0 * s.S);
  c.bezierCurveTo((x + nameWidth * 0.3) * s.S, (y0 + 0.012) * s.S, (x + nameWidth * 0.7) * s.S, (y0 - 0.006) * s.S, (x + Math.min(nameWidth, 0.8)) * s.S, (y0 + 0.004) * s.S);
  c.stroke();
  c.restore();
  const after = paragraph(s, p.description, x, 0.36, 0.78, 0.042, col.muted, 1.45, 3);
  // tech chips: the logo in a glossy frame, then its name
  label(c, s, "Built with", x, Math.max(after + 0.06, 0.55), 0.022, col.faint);
  let cx = x, cy = Math.max(after + 0.1, 0.59);
  const chipH = 0.07;
  c.save();
  c.font = `500 ${0.03 * s.S}px ${FONTS.sans}`;
  for (const logo of art.logos) {
    const tw = c.measureText(logo.name).width / s.S;
    const cw = chipH * 0.86 + tw + 0.045;
    if (cx + cw > 0.94) {
      cx = x;
      cy += chipH + 0.022;
      if (cy > 0.86) break;
    }
    roundRect(c, cx * s.S, cy * s.S, cw * s.S, chipH * s.S, 12 * s.k);
    const g = c.createLinearGradient(0, cy * s.S, 0, (cy + chipH) * s.S);
    g.addColorStop(0, col.btnFrom);
    g.addColorStop(1, col.btnTo);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = col.line;
    c.lineWidth = 2 * s.k;
    c.stroke();
    if (logo.image) {
      const size = chipH * 0.5;
      c.drawImage(logo.image, (cx + 0.02) * s.S, (cy + (chipH - size) / 2) * s.S, size * s.S, size * s.S);
    }
    c.fillStyle = col.ink;
    c.textBaseline = "middle";
    c.fillText(logo.name, (cx + 0.02 + chipH * 0.5 + 0.016) * s.S, (cy + chipH / 2 + 0.002) * s.S);
    cx += cw + 0.018;
  }
  c.restore();
  s.line(0.03, 0.985, 0.97, 0.985, { w: 1.4, alpha: 0.35 });
}

/** The floor: dotted paper with a soft pool of the accent colour where the pop-ups stand. */
export function floor(s: Sketch, col: Colors) {
  const c = s.wash;
  const g = c.createRadialGradient(0.5 * s.S, 0.5 * s.S, 0, 0.5 * s.S, 0.5 * s.S, 0.62 * s.S);
  g.addColorStop(0, col.primary + (col.dark ? "2e" : "1c"));
  g.addColorStop(1, col.primary + "00");
  c.fillStyle = g;
  c.fillRect(0, 0, s.S, s.S);
  dots(s, col.lineStrong, 0.05, 2);
}

/** An empty room for a book that has fewer than four projects. */
export function emptyWall(s: Sketch, col: Colors, text: string) {
  dots(s, col.line, 0.045, 1.5);
  label(s.wash, s, text, 0.5, 0.5, 0.026, col.faint, "center");
}

function halftone(s: Sketch, col: Colors, cx: number, cy: number, r: number) {
  const c = s.wash;
  c.save();
  c.fillStyle = col.primary;
  const step = 0.022;
  for (let y = cy - r; y < cy + r; y += step)
    for (let x = cx - r; x < cx + r; x += step) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d >= 1) continue;
      c.globalAlpha = 0.9 * (1 - d);
      c.beginPath();
      c.arc(x * s.S, y * s.S, (1 - d) * 4.2 * s.k + 0.6 * s.k, 0, Math.PI * 2);
      c.fill();
    }
  c.restore();
}

export function frontCover(s: Sketch, col: Colors, title: string, subtitle: string, count: number) {
  const c = s.wash;
  halftone(s, col, 0.86, 0.14, 0.46);
  label(c, s, "Romeiro Fernandes", 0.1, 0.12, 0.026, col.faint);
  c.save();
  c.font = `650 ${0.16 * s.S}px ${FONTS.display}`;
  c.fillStyle = col.ink;
  if ("letterSpacing" in c) (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${-0.16 * s.S * 0.03}px`;
  c.textBaseline = "alphabetic";
  c.fillText(title, 0.1 * s.S, 0.56 * s.S);
  c.restore();
  paragraph(s, subtitle, 0.1, 0.61, 0.62, 0.038, col.muted, 1.4, 2);
  // the bottom line: what is inside on the left, signed on the right
  s.line(0.1, 0.8, 0.9, 0.8, { w: 1.4, alpha: 0.3 });
  label(c, s, `${pad(count)} projects · open me`, 0.1, 0.875, 0.024, col.primary);
  c.save();
  // the signature face draws far larger than its size, so fit it to a width instead
  c.font = `${0.1 * s.S}px ${FONTS.signature}`;
  const fit = (0.1 * 0.24) / (c.measureText("Romeiro").width / s.S);
  c.font = `${fit * s.S}px ${FONTS.signature}`;
  c.fillStyle = col.primary;
  c.textAlign = "right";
  c.textBaseline = "alphabetic";
  c.fillText("Romeiro", 0.9 * s.S, 0.905 * s.S);
  c.restore();
  s.stroke(s.rectPts(0.04, 0.04, 0.92, 0.92), { closed: true, w: 2, alpha: 0.35 });
}

export function backCover(s: Sketch, col: Colors) {
  halftone(s, col, 0.14, 0.86, 0.36);
  label(s.wash, s, "romeiro.dev", 0.9, 0.12, 0.024, col.faint, "right");
  s.stroke(s.rectPts(0.04, 0.04, 0.92, 0.92), { closed: true, w: 2, alpha: 0.35 });
}

/** Pop-up: the project's initial, cut from accent card with a paper margin. */
export function initialPopup(s: Sketch, p: Project, col: Colors) {
  const letter = p.name.trim()[0]?.toUpperCase() ?? "•";
  const draw = (c: CanvasRenderingContext2D, fill: string | CanvasGradient) => {
    c.save();
    c.font = `700 ${0.92 * s.S}px ${FONTS.display}`;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillStyle = fill;
    c.fillText(letter, 0.5 * s.S, 0.93 * s.S);
    c.restore();
  };
  const g = s.wash.createLinearGradient(0, 0.1 * s.S, 0, 0.95 * s.S);
  g.addColorStop(0, col.primarySoft);
  g.addColorStop(1, col.primaryStrong);
  draw(s.wash, g);
  draw(s.mask, "#fff");
  // a thin pen edge so it reads in line art too
  const c = s.ink;
  c.save();
  c.font = `700 ${0.92 * s.S}px ${FONTS.display}`;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.strokeStyle = "#000";
  c.globalAlpha = 0.55;
  c.lineWidth = 2.4 * s.k;
  c.strokeText(letter, 0.5 * s.S, 0.93 * s.S);
  c.restore();
}

/** Pop-up: the tech logos as a row of little standing discs, in the bottom quarter of the sheet. */
export function logoPopup(s: Sketch, art: Art, col: Colors, rows = 0.25) {
  const logos = art.logos.filter((l) => l.image).slice(0, 6);
  const n = Math.max(1, logos.length);
  const r = Math.min(0.07, 0.9 / n / 2 - 0.012);
  const y = 1 - rows / 2;
  logos.forEach((logo, i) => {
    const x = 0.5 + (i - (n - 1) / 2) * (r * 2 + 0.03);
    // stand: a little tab down to the fold
    const c = s.wash;
    c.save();
    c.fillStyle = col.paper;
    c.fillRect((x - 0.012) * s.S, y * s.S, 0.024 * s.S, (1 - y) * s.S);
    s.mask.fillStyle = "#fff";
    s.mask.fillRect((x - 0.012) * s.S, y * s.S, 0.024 * s.S, (1 - y) * s.S);
    const g = c.createLinearGradient(0, (y - r) * s.S, 0, (y + r) * s.S);
    g.addColorStop(0, col.btnFrom);
    g.addColorStop(1, col.btnTo);
    c.beginPath();
    c.arc(x * s.S, (y - 0.02) * s.S, r * s.S, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = col.lineStrong;
    c.lineWidth = 2.4 * s.k;
    c.stroke();
    if (logo.image) {
      const size = r * 1.1;
      c.drawImage(logo.image, (x - size / 2) * s.S, (y - 0.02 - size / 2) * s.S, size * s.S, size * s.S);
    }
    c.restore();
    s.mask.beginPath();
    s.mask.arc(x * s.S, (y - 0.02) * s.S, r * s.S, 0, Math.PI * 2);
    s.mask.fill();
    s.circle(x, y - 0.02, r, { w: 1.8, alpha: 0.5 });
  });
}
