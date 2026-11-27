import { useEffect, useRef } from "react";
import { AnimatePresence, motion as Motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { VolumeHighIcon, VolumeOffIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/Button";
import { useSound, useSoundToggle } from "@/components/sound/SoundProvider";
import { EASE_OUT } from "@/lib/motion";

export function SoundToggle() {
  const { enabled, toggle } = useSoundToggle();
  const play = useSound();
  const previous = useRef(enabled);

  // Confirm with a click once sound is back on.
  useEffect(() => {
    if (enabled && !previous.current) play("interaction.toggle");
    previous.current = enabled;
  }, [enabled, play]);

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={toggle}
      sound={enabled ? "interaction.toggle" : null}
      aria-label={enabled ? "Mute sounds" : "Turn sounds on"}
      aria-pressed={!enabled}
      className="overflow-hidden"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <Motion.span
          key={String(enabled)}
          className="flex"
          initial={{ opacity: 0, scale: 0.7, filter: "blur(4px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, scale: 0.7, filter: "blur(4px)" }}
          transition={{ duration: 0.22, ease: EASE_OUT }}
        >
          <HugeiconsIcon icon={enabled ? VolumeHighIcon : VolumeOffIcon} size={18} />
        </Motion.span>
      </AnimatePresence>
    </Button>
  );
}
