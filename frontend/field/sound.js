import musicUrl from "./assets/globe-music.mp3";

export function mountMusic(button) {
  const music = new Audio(musicUrl);
  music.loop = true;
  let enabled = true;
  try { enabled = localStorage.getItem("sound") !== "off"; } catch { /* Session only. */ }

  function play() {
    if (enabled && !document.hidden && music.paused) {
      // Browsers that block autoplay get another attempt on the first gesture.
      void music.play().catch(() => {});
    }
  }
  function label() {
    button.textContent = (enabled ? "Music on" : "Music off") + " · N";
    button.setAttribute("aria-pressed", String(enabled));
  }
  button.onclick = () => {
    enabled = !enabled;
    try { localStorage.setItem("sound", enabled ? "on" : "off"); } catch { /* Session only. */ }
    if (enabled) play();
    else music.pause();
    label();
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
  play();
}
