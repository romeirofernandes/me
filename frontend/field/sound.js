import piano from "./assets/audio/first-light.mp3";
import harp from "./assets/audio/creekbed.mp3";
import strings from "./assets/audio/long-shadows.mp3";

const tracks = { "first-light": piano, creekbed: harp, "long-shadows": strings };

export function mountMusic(button, selector) {
  const music = new Audio();
  music.loop = true;
  music.preload = "none";
  let enabled = true;
  try {
    enabled = localStorage.getItem("sound") !== "off";
    const saved = localStorage.getItem("jumanji.track");
    if (Object.hasOwn(tracks, saved)) selector.value = saved;
  } catch { /* Session only. */ }

  function play() {
    if (enabled && !document.hidden && music.paused) {
      if (!music.hasAttribute("src")) music.src = tracks[selector.value];
      void music.play().catch(() => {});
    }
  }
  function label() {
    button.textContent = (enabled ? "Music on" : "Music off") + " · N";
    button.setAttribute("aria-pressed", String(enabled));
  }
  function save() {
    try {
      localStorage.setItem("sound", enabled ? "on" : "off");
      localStorage.setItem("jumanji.track", selector.value);
    } catch { /* Session only. */ }
    label();
  }
  selector.onchange = () => {
    music.src = tracks[selector.value];
    enabled = true;
    save();
    play();
  };
  button.onclick = () => {
    enabled = !enabled;
    save();
    if (enabled) play();
    else music.pause();
  };
  window.addEventListener("keydown", play, true);
  window.addEventListener("pointerup", play, true);
  window.addEventListener("pagehide", () => music.pause());
  window.addEventListener("pageshow", play);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) music.pause();
    else play();
  });
  label();
}
