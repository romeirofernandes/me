import type { SoundSynthesizer } from "../config/engine";
import { createSoundFromTune } from "./core/factory";
import { SOFT_INSTRUMENT } from "./core/instruments";
import { reverbInput } from "./core/effects";
import { INTERACTION_TUNES, NAVIGATION_TUNES, NOTIFICATION_TUNES, OVERLAY_TUNES } from "./core/tunes";

const softHeroComplete: SoundSynthesizer = (ctx, opts) => {
  const dest = reverbInput(ctx);
  const t = ctx.currentTime;
  const vol = opts.volume * 0.45;
  const notes = [329.63, 261.63, 392, 523.25];
  const oscs: OscillatorNode[] = [];
  const gains: GainNode[] = [];

  notes.forEach((freq, i) => {
    const noteStart = t + i * 0.22;
    const isLast = i === notes.length - 1;
    const ringDur = isLast ? 0.8 : 0.15;
    const decay = noteStart + 0.2 + ringDur;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq * 0.8;

    // FM modulator for warmth
    const fmMod = ctx.createOscillator();
    fmMod.type = "sine";
    fmMod.frequency.value = freq * 0.8 * 0.5;
    const fmGain = ctx.createGain();
    fmGain.gain.value = 60;
    fmMod.connect(fmGain);
    fmGain.connect(osc.frequency);
    fmMod.start(noteStart);
    fmMod.stop(decay + 0.05);
    oscs.push(fmMod);
    gains.push(fmGain);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, noteStart);
    g.gain.linearRampToValueAtTime(vol, noteStart + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, decay);

    osc.connect(g);
    g.connect(dest);
    oscs.push(osc);
    gains.push(g);

    osc.start(noteStart);
    osc.stop(decay + 0.05);

    if (isLast) {
      osc.onended = () => {
        oscs.forEach(o => { try { o.disconnect(); } catch {} });
        gains.forEach(g => { try { g.disconnect(); } catch {} });
        opts.onEnd();
      };
    }
  });

  return { stop: () => oscs.forEach(o => { try { o.stop(); } catch {} }) };
};

export const softPack = {
  "interaction.tap": createSoundFromTune(INTERACTION_TUNES.tap, SOFT_INSTRUMENT),
  "interaction.subtle": createSoundFromTune(INTERACTION_TUNES.subtle, SOFT_INSTRUMENT),
  "interaction.toggle": createSoundFromTune(INTERACTION_TUNES.toggle, SOFT_INSTRUMENT),
  "navigation.forward": createSoundFromTune(NAVIGATION_TUNES.forward, SOFT_INSTRUMENT),
  "navigation.backward": createSoundFromTune(NAVIGATION_TUNES.backward, SOFT_INSTRUMENT),
  "notification.success": createSoundFromTune(NOTIFICATION_TUNES.success, SOFT_INSTRUMENT),
  "notification.error": createSoundFromTune(NOTIFICATION_TUNES.error, SOFT_INSTRUMENT),
  "overlay.open": createSoundFromTune(OVERLAY_TUNES.open, SOFT_INSTRUMENT),
  "overlay.close": createSoundFromTune(OVERLAY_TUNES.close, SOFT_INSTRUMENT),
  "overlay.expand": createSoundFromTune(OVERLAY_TUNES.expand, SOFT_INSTRUMENT),
  "overlay.collapse": createSoundFromTune(OVERLAY_TUNES.collapse, SOFT_INSTRUMENT),
  "hero.complete": softHeroComplete,
} satisfies Record<string, SoundSynthesizer>;
