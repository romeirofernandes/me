import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { closeAudioContext, playSound } from "@/vendor/sensory-ui/config/engine";

const STORAGE_KEY = "sound";
const SoundToggleContext = createContext(null);

const PlayContext = createContext(null);

/**
 * Plays a sensory-ui role for any clicked element that carries `data-sound`,
 * so plain anchors and buttons get feedback without wiring up handlers.
 */
function DelegatedSounds() {
  const play = useSound();

  useEffect(() => {
    const onClick = (event) => {
      if (!(event.target instanceof Element)) return;
      const element = event.target.closest("[data-sound]");
      const role = element?.getAttribute("data-sound");
      if (role) play(role);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [play]);

  return null;
}

export function SoundProvider({ children }) {
  const [enabled, setEnabled] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored !== null) return stored !== "off";
    } catch {
      // Fall through to the default if storage is blocked.
    }
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  const toggle = useCallback(() => setEnabled((value) => !value), []);

  // Remember the choice; blocked storage keeps it for this visit only.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
    } catch {
      /* session only */
    }
  }, [enabled]);

  useEffect(() => {
    if (import.meta.env.DEV) return () => void closeAudioContext();
  }, []);

  const play = useCallback((role) => {
    if (!enabled) return;
    playSound(role).catch((error) => {
      if (import.meta.env.DEV) console.warn("Could not play", role, error);
    });
  }, [enabled]);
  const toggleValue = useMemo(() => ({ enabled, toggle }), [enabled, toggle]);

  return (
    <SoundToggleContext.Provider value={toggleValue}>
      <PlayContext.Provider value={play}>
        <DelegatedSounds />
        {children}
      </PlayContext.Provider>
    </SoundToggleContext.Provider>
  );
}

export function useSoundToggle() {
  return useContext(SoundToggleContext);
}

/** Returns a stable `play(role)` for imperative sounds. */
export function useSound() {
  return useContext(PlayContext);
}
