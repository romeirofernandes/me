// Load on the first gesture so browsers can unlock playback before a flight event.
const clips = import.meta.glob("./audio/*.{mp3,flac}", { eager: true, query: "?url", import: "default" });

export function flightAudio(button) {
  let ctx, master, muted = false;
  const buffers = new Map();
  let engineBuffer, engine, lastPower;
  try { muted = localStorage.getItem("maverick.muted") === "true"; } catch { /* optional */ }

  function update() {
    button.querySelector("span").textContent = muted ? "Sound off" : "Sound on";
    button.setAttribute("aria-pressed", String(!muted));
    if (master) master.gain.setTargetAtTime(muted || document.hidden ? 0 : 0.8, ctx.currentTime, 0.012);
  }
  function unlock() {
    if (muted || document.hidden) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    if (!ctx) {
      ctx = new Context();
      master = ctx.createGain();
      master.connect(ctx.destination);
      update();
      for (const [path, url] of Object.entries(clips)) {
        const cue = path.split("/").pop().split(".")[0];
        const decoded = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(data => ctx.decodeAudioData(data)).catch(() => null);
        if (cue === "engine") decoded.then(buffer => { engineBuffer = buffer; });
        else buffers.set(cue, decoded);
      }
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }
  button.onclick = () => {
    muted = !muted;
    try { localStorage.setItem("maverick.muted", String(muted)); } catch { /* optional */ }
    update();
    unlock();
  };
  for (const event of ["pointerdown", "keydown", "touchend"]) window.addEventListener(event, unlock, { capture: true, passive: true });
  document.addEventListener("visibilitychange", update);
  update();

  function setEngine(power) {
    if (!engineBuffer || ctx.state !== "running") return;
    if (muted || document.hidden) power = 0;
    // Quantise only the audio target. The gain and pitch glide between steps.
    power = Math.round(power * 100) / 100;
    if (power === lastPower) return;
    lastPower = power;
    const now = ctx.currentTime;
    if (!power) {
      if (engine) {
        engine.level.gain.setTargetAtTime(0, now, 0.055);
        engine.source.stop(now + 0.35);
        engine = null;
      }
      return;
    }
    if (!engine) {
      const source = ctx.createBufferSource(), level = ctx.createGain();
      source.buffer = engineBuffer;
      source.loop = true;
      level.gain.value = 0;
      source.playbackRate.value = 0.76 + 0.59 * power;
      source.connect(level).connect(master);
      source.onended = () => { source.disconnect(); level.disconnect(); };
      source.start();
      engine = { source, level };
    }
    engine.level.gain.setTargetAtTime(0.15 + 0.42 * power, now, 0.16);
    engine.source.playbackRate.setTargetAtTime(0.76 + 0.59 * power, now, 0.22);
  }

  async function play(cue, volume = 1) {
    if (muted || document.hidden || !ctx) return;
    const requested = performance.now();
    const buffer = await buffers.get(cue);
    if (!buffer || ctx.state !== "running" || muted || document.hidden || performance.now() - requested > 250) return;
    const source = ctx.createBufferSource(), level = ctx.createGain();
    source.buffer = buffer;
    level.gain.value = volume;
    source.connect(level).connect(master);
    source.onended = () => { source.disconnect(); level.disconnect(); };
    source.start();
  }
  return { play, setEngine };
}
