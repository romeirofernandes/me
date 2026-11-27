import { useState } from "react";
import { motion as Motion, useReducedMotion } from "motion/react";
import { useSound } from "@/components/sound/SoundProvider";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Fills the gutter cell beside a section (bounded by the rails and the
 * divider lines) with an ASCII piece. The piece is an alpha mask tinted with
 * theme colours, so it reads in day, sunset and night alike. It sticks while
 * you scroll through tall sections and never leaves its cell.
 */
export function ArtCell({ side, piece }) {
  const reduced = useReducedMotion();
  const play = useSound();
  const [pulse, setPulse] = useState(0);
  if (!piece) return null;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute inset-y-0 hidden w-[calc(50vw-21rem)] min-[1180px]:block",
        side === "left" ? "right-full" : "left-full",
      )}
    >
      <div className="sticky top-0 flex h-[min(100%,100vh)] max-h-full items-center justify-center p-8">
        <Motion.button
          type="button"
          tabIndex={-1}
          onClick={() => {
            play("interaction.subtle");
            setPulse((n) => n + 1);
          }}
          // Every piece gets the same box, so they read at one scale; the mask
          // is `contain`ed inside it and stays centred in the cell.
          className="ascii-piece group relative block h-full max-h-[20rem] w-full max-w-[18rem] cursor-pointer"
          style={{ "--piece": `url(${piece.src})` }}
          initial={reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(10px)", scale: 0.98 }}
          whileInView={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.9, ease: EASE_OUT }}
        >
          <span key={pulse} className={cn("ascii-ink absolute inset-0", pulse > 0 && "ascii-pulse")} />
        </Motion.button>
      </div>
    </div>
  );
}
