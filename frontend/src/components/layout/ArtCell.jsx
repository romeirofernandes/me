import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { mountScene } from "@/components/art/engine";
import * as scenes from "@/components/art/scenes";
import { useSound } from "@/components/sound/SoundProvider";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/**
 * Fills the gutter square beside a section (between the rail, the screen
 * edge and the two divider lines) with a living ASCII scene. Hover and
 * click interact with it; it only animates while on screen.
 */
export function ArtCell({ side, scene }) {
  const canvasRef = useRef(null);
  const controls = useRef(null);
  const theme = useTheme();
  const themeRef = useRef(theme);
  const reduced = useReducedMotion();
  const play = useSound();
  const playRef = useRef(play);
  useEffect(() => {
    playRef.current = play;
  }, [play]);

  const def = scenes[scene];

  // Remount when the scene itself changes (including a hot reload of its
  // code), so a running scene never keeps stale colours.
  useEffect(() => {
    if (!def || !canvasRef.current) return;
    controls.current = mountScene(canvasRef.current, def, {
      theme: themeRef.current,
      reduced,
      onPoke: () => playRef.current("interaction.subtle"),
    });
    return () => controls.current?.stop();
  }, [def, reduced]);

  useEffect(() => {
    themeRef.current = theme;
    controls.current?.setTheme(theme);
  }, [theme]);

  if (!scene) return null;

  // A still cell: fine slanted lines instead of a moving scene.
  if (scene === "slant") {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "slant-lines absolute inset-y-px hidden w-[calc(50vw-21rem-1px)] min-[1180px]:block",
          side === "left" ? "right-[calc(100%+1px)]" : "left-[calc(100%+1px)]",
        )}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        "ascii-cell absolute inset-y-px hidden w-[calc(50vw-21rem-1px)] overflow-hidden min-[1180px]:block",
        side === "left" ? "right-[calc(100%+1px)]" : "left-[calc(100%+1px)]",
      )}
    >
      <canvas ref={canvasRef} className="absolute inset-0 block" />
    </div>
  );
}
