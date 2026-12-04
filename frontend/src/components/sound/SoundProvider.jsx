import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SensoryUIProvider, useSensoryUI } from "@/vendor/sensory-ui/config/provider";

const STORAGE_KEY = "sound";
const SoundToggleContext = createContext(null);

const CONFIG = {
  theme: "soft",
  volume: 0.32,
  categories: { hero: true },
};

/**
 * Plays a sensory-ui role for any clicked element that carries `data-sound`,
 * so plain anchors and buttons get feedback without wiring up handlers.
 */
function DelegatedSounds() {
  const { playSound } = useSensoryUI();

  useEffect(() => {
    const onClick = (event) => {
      if (!(event.target instanceof Element)) return;
      const element = event.target.closest("[data-sound]");
      const role = element?.getAttribute("data-sound");
      if (role) void playSound(role);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [playSound]);

  return null;
}

export function SoundProvider({ children }) {
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== "off";
    } catch {
      return true;
    }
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

  const config = useMemo(() => ({ ...CONFIG, enabled }), [enabled]);
  const toggleValue = useMemo(() => ({ enabled, toggle }), [enabled, toggle]);

  return (
    <SoundToggleContext.Provider value={toggleValue}>
      <SensoryUIProvider config={config}>
        <DelegatedSounds />
        {children}
      </SensoryUIProvider>
    </SoundToggleContext.Provider>
  );
}

export function useSoundToggle() {
  return useContext(SoundToggleContext);
}

/** Returns a stable `play(role)` for imperative sounds. */
export function useSound() {
  const { playSound } = useSensoryUI();
  return useCallback((role) => void playSound(role), [playSound]);
}
