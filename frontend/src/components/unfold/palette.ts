import * as THREE from "three";
import type { Palette } from "./paper";

/** The page's colours, read from the site's own theme tokens so the book always matches. */
export type Colors = {
  theme: string;
  dark: boolean;
  paper: string;
  background: string;
  ink: string;
  muted: string;
  faint: string;
  line: string;
  lineStrong: string;
  primary: string;
  primarySoft: string;
  primaryStrong: string;
  btnFrom: string;
  btnTo: string;
  shadow: string;
};

let probe: CanvasRenderingContext2D | null = null;

/** Any CSS colour (oklch included) as #rrggbb, by letting a 1px canvas resolve it. */
function hex(css: string, fallback: string) {
  probe ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  if (!probe || !css) return fallback;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = fallback;
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
}

export function readColors(theme: string): Colors {
  const style = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => hex(style.getPropertyValue(name).trim(), fallback);
  const dark = theme === "night";
  return {
    theme,
    dark,
    paper: v("--surface", "#ffffff"),
    background: v("--background", "#fbfbfc"),
    ink: v("--foreground", "#1d2026"),
    muted: v("--muted-foreground", "#6b7280"),
    faint: v("--faint-foreground", "#94a3b8"),
    line: v("--line", "#e5e7eb"),
    lineStrong: v("--line-strong", "#d4d4d8"),
    primary: v("--primary", "#1f8ad6"),
    primarySoft: v("--primary-soft", "#5fb3ea"),
    primaryStrong: v("--primary-strong", "#1764c4"),
    btnFrom: v("--btn-from", "#ffffff"),
    btnTo: v("--btn-to", "#f1f2f4"),
    shadow: dark ? "#000000" : theme === "sunset" ? "#5a281e" : "#0f172a",
  };
}

export function paletteOf(c: Colors): Palette {
  return {
    ink: new THREE.Color(c.ink),
    paper: new THREE.Color(c.paper),
    shade: new THREE.Color(c.dark ? "#05070b" : c.ink),
  };
}
