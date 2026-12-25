/**
 * Sound Factory - Combines tunes with instruments to produce synthesizers.
 *
 * This is the core of the soundpack system. It takes a tune (musical definition)
 * and an instrument (synthesis parameters) and produces a SoundSynthesizer.
 *
 * Based on the FeelParams system from userinterface.wiki
 */

import type { SoundSynthesizer, PlaySoundOptions, SoundPlayback } from "../../config/engine";
import type { BaseTune } from "./tunes";
import type { InstrumentConfig } from "./instruments";
import { applyDecayToBuffer } from "./instruments";
import { reverbInput } from "./effects";

// ---------------------------------------------------------------------------
// FM Synthesis helper
// ---------------------------------------------------------------------------

/**
 * Create an FM modulator oscillator connected to a carrier's frequency.
 * Returns the modulator node (for cleanup) and the gain node.
 * The modulator is started immediately.
 */
function createFMModulator(
  ctx: AudioContext,
  carrier: OscillatorNode,
  freq: number,
  fmRatio: number,
  fmDepth: number,
  startTime: number,
  endTime: number
): { mod: OscillatorNode; modGain: GainNode } {
  const mod = ctx.createOscillator();
  mod.type = "sine";
  mod.frequency.value = freq * fmRatio;

  const modGain = ctx.createGain();
  modGain.gain.value = fmDepth;

  mod.connect(modGain);
  modGain.connect(carrier.frequency);

  mod.start(startTime);
  mod.stop(endTime + 0.02);

  return { mod, modGain };
}

// ---------------------------------------------------------------------------
// Factory Functions for Each Tune Type
// ---------------------------------------------------------------------------

/**
 * Create a click sound (short percussive transient)
 * Reference: playConcept("click") — noise with exponential decay, bandpass filter.
 * Raphael-inspired: layers instrument oscType with noise for pack-distinct character.
 */
function createClickSound(
  tune: BaseTune,
  instrument: InstrumentConfig
): SoundSynthesizer {
  return (ctx: AudioContext, opts: PlaySoundOptions): SoundPlayback => {
    const t = ctx.currentTime;
    const vol = opts.volume * (tune.volume ?? 1) * instrument.gainMult;
    const duration = Math.max(0.004, tune.duration) * instrument.decayMult;
    const meta = tune.meta as { decayConstant?: number; tonalGain?: number } | undefined;
    const decayConstant = meta?.decayConstant ?? 50;
    const nodes: AudioNode[] = [];
    const dest = reverbInput(ctx);

    // Noise layer — the transient click
    const bufLen = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const tauSeconds = (decayConstant / ctx.sampleRate) * instrument.decayMult;
    for (let i = 0; i < bufLen; i++) {
      const time = i / ctx.sampleRate;
      data[i] = (Math.random() * 2 - 1) * Math.exp(-time / tauSeconds);
    }

    const src = ctx.createBufferSource();
    let lastSource: AudioScheduledSourceNode = src;
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = (tune.filterFreq ?? 4000) * instrument.pitchMult;
    filter.Q.value = (tune.filterQ ?? 3) * instrument.q;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = vol;

    src.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(dest);
    nodes.push(src, filter, noiseGain);

    // Tonal layer — gives each pack its distinct character
    const tonalGain = meta?.tonalGain ?? 0.3;
    if (tonalGain > 0) {
      const tonalOsc = ctx.createOscillator();
      tonalOsc.type = instrument.oscType;
      tonalOsc.frequency.value = (tune.filterFreq ?? 4000) * instrument.pitchMult;

      const tonalEnv = ctx.createGain();
      tonalEnv.gain.setValueAtTime(0.001, t);
      tonalEnv.gain.linearRampToValueAtTime(vol * tonalGain, t + 0.001);
      tonalEnv.gain.exponentialRampToValueAtTime(0.001, t + duration * 1.5);

      tonalOsc.connect(tonalEnv);
      tonalEnv.connect(dest);
      tonalOsc.start(t);
      tonalOsc.stop(t + duration * 1.5 + 0.01);
      lastSource = tonalOsc;
      nodes.push(tonalOsc, tonalEnv);
    }

    lastSource.onended = () => {
      nodes.forEach(n => { try { n.disconnect(); } catch { /* ok */ } });
      opts.onEnd();
    };

    src.start(t);

    return {
      stop: () => {
        src.stop();
        if (lastSource !== src) lastSource.stop();
      }
    };
  };
}

/**
 * Create a pop sound (brief tonal burst with pitch bend)
 */
function createPopSound(
  tune: BaseTune,
  instrument: InstrumentConfig
): SoundSynthesizer {
  return (ctx: AudioContext, opts: PlaySoundOptions): SoundPlayback => {
    const t = ctx.currentTime;
    const vol = opts.volume * (tune.volume ?? 1) * instrument.gainMult;
    const duration = tune.duration * instrument.decayMult;
    const freq = (tune.frequency ?? 800) * instrument.pitchMult;
    const endFreq = tune.endFrequency ? tune.endFrequency * instrument.pitchMult : freq * 1.2;
    const extraNodes: AudioNode[] = [];
    const dest = reverbInput(ctx);

    const osc = ctx.createOscillator();
    osc.type = instrument.oscType;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration * 0.3);

    // FM synthesis — adds metallic/bell-like richness
    if (tune.fmRatio && tune.fmDepth) {
      const fm = createFMModulator(ctx, osc, freq, tune.fmRatio, tune.fmDepth, t, t + duration);
      extraNodes.push(fm.mod, fm.modGain);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(gain);
    gain.connect(dest);

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
      extraNodes.forEach(n => { try { n.disconnect(); } catch { /* ok */ } });
      opts.onEnd();
    };

    osc.start(t);
    osc.stop(t + duration + 0.02);

    return {
      stop: () => { try { osc.stop(); } catch { /* ok */ } }
    };
  };
}

/**
 * Create a sweep sound (frequency glide).
 * Supports an optional harmonic overtone when tune.harmonics is set,
 * and an optional click transient layer when tune.meta.clickLayer is true
 * (used by overlay open/close/expand/collapse sounds for tactility).
 */
function createSweepSound(
  tune: BaseTune,
  instrument: InstrumentConfig
): SoundSynthesizer {
  return (ctx: AudioContext, opts: PlaySoundOptions): SoundPlayback => {
    const t = ctx.currentTime;
    const vol = opts.volume * (tune.volume ?? 1) * instrument.gainMult;
    const duration = tune.duration * instrument.decayMult;
    const startFreq = (tune.frequency ?? 300) * instrument.pitchMult;
    const endFreq = (tune.endFrequency ?? 500) * instrument.pitchMult;

    const oscs: OscillatorNode[] = [];
    const gainNodes: GainNode[] = [];
    const extraNodes: AudioNode[] = [];
    const dest = reverbInput(ctx);

    const osc = ctx.createOscillator();
    osc.type = instrument.oscType;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);
    if (tune.fmRatio && tune.fmDepth) {
      const { mod, modGain } = createFMModulator(ctx, osc, startFreq, tune.fmRatio, tune.fmDepth, t, t + duration);
      extraNodes.push(mod, modGain);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration + 0.04);

    osc.connect(gain);
    gain.connect(dest);
    oscs.push(osc);
    gainNodes.push(gain);

    // Parse meta for overlay enhancements
    const meta = tune.meta as {
      clickLayer?: boolean; clickGain?: number;
    } | undefined;

    // Harmonic layer for richer overlay open/close/expand/collapse sounds
    if (tune.harmonics && tune.harmonicRatio) {
      const harmRatio = tune.harmonicRatio;
      const harmVol = vol * (tune.harmonicVolume ?? 0.15);
      const harmOsc = ctx.createOscillator();
      harmOsc.type = "sine";
      harmOsc.frequency.setValueAtTime(startFreq * harmRatio, t);
      harmOsc.frequency.exponentialRampToValueAtTime(endFreq * harmRatio, t + duration);
      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(harmVol, t);
      harmGain.gain.exponentialRampToValueAtTime(0.001, t + duration + 0.03);
      harmOsc.connect(harmGain);
      harmGain.connect(dest);
      oscs.push(harmOsc);
      gainNodes.push(harmGain);
    }

    // Click transient layer for overlay sounds
    if (meta?.clickLayer) {
      const clickDur = 0.005;
      const clickBufLen = Math.floor(ctx.sampleRate * clickDur);
      const clickBuffer = ctx.createBuffer(1, clickBufLen, ctx.sampleRate);
      const clickData = clickBuffer.getChannelData(0);
      for (let i = 0; i < clickBufLen; i++) {
        clickData[i] = (Math.random() * 2 - 1) * Math.exp(-i / 25);
      }
      const clickSrc = ctx.createBufferSource();
      clickSrc.buffer = clickBuffer;
      const clickFilter = ctx.createBiquadFilter();
      clickFilter.type = "bandpass";
      clickFilter.frequency.value = 3500 * instrument.pitchMult;
      clickFilter.Q.value = 2;
      const clickGainNode = ctx.createGain();
      clickGainNode.gain.value = vol * (meta.clickGain ?? 0.25);
      clickSrc.connect(clickFilter);
      clickFilter.connect(clickGainNode);
      clickGainNode.connect(dest);
      extraNodes.push(clickSrc, clickFilter, clickGainNode);
      clickSrc.start(t);
    }

    const cleanup = () => {
      oscs.forEach(o => { try { o.disconnect(); } catch { /* ok */ } });
      gainNodes.forEach(g => { try { g.disconnect(); } catch { /* ok */ } });
      extraNodes.forEach(n => { try { n.disconnect(); } catch { /* ok */ } });
      opts.onEnd();
    };
    osc.onended = cleanup;

    oscs.forEach(o => { o.start(t); o.stop(t + duration + 0.05); });

    return {
      stop: () => { oscs.forEach(o => { try { o.stop(); } catch { /* ok */ } }); }
    };
  };
}

/**
 * Create an arpeggio sound (sequence of notes).
 */
function createArpeggioSound(
  tune: BaseTune,
  instrument: InstrumentConfig
): SoundSynthesizer {
  return (ctx: AudioContext, opts: PlaySoundOptions): SoundPlayback => {
    const t = ctx.currentTime;
    const vol = opts.volume * (tune.volume ?? 1) * instrument.gainMult;
    const notes = tune.notes ?? [261.63, 329.63, 392.0];
    const noteDur = (tune.noteDuration ?? 0.15) * instrument.decayMult;
    const gap = tune.noteGap ?? 0.12;
    const meta = tune.meta as { finalRing?: number; } | undefined;
    const finalRing = meta?.finalRing ?? 0.4;

    const oscillators: OscillatorNode[] = [];
    const gains: GainNode[] = [];
    const dest = reverbInput(ctx);

    notes.forEach((noteFreq, i) => {
      const freq = noteFreq * instrument.pitchMult;
      const noteStart = t + i * gap;
      const isLast = i === notes.length - 1;
      const ringDur = isLast ? finalRing : 0.06;
      const decay = noteStart + noteDur + ringDur;

      const osc = ctx.createOscillator();
      osc.type = instrument.oscType;
      osc.frequency.value = freq;

      // FM synthesis per-note — adds bell-like richness to each note
      if (tune.fmRatio && tune.fmDepth) {
        const fm = createFMModulator(ctx, osc, freq, tune.fmRatio, tune.fmDepth, noteStart, decay);
        oscillators.push(fm.mod);
        gains.push(fm.modGain);
      }

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, noteStart);
      g.gain.linearRampToValueAtTime(vol, noteStart + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, decay);

      osc.connect(g);
      g.connect(dest);

      oscillators.push(osc);
      gains.push(g);

      osc.start(noteStart);
      osc.stop(decay + 0.05);

      if (isLast) {
        osc.onended = () => {
          oscillators.forEach(o => { try { o.disconnect(); } catch { /* ok */ } });
          gains.forEach(g => { try { g.disconnect(); } catch { /* ok */ } });
          opts.onEnd();
        };
      }
    });

    return {
      stop: () => {
        oscillators.forEach(o => { try { o.stop(); } catch { /* ok */ } });
      }
    };
  };
}

/**
 * Create a burst sound (noise texture).
 */
function createBurstSound(
  tune: BaseTune,
  instrument: InstrumentConfig
): SoundSynthesizer {
  return (ctx: AudioContext, opts: PlaySoundOptions): SoundPlayback => {
    const t = ctx.currentTime;
    const vol = opts.volume * (tune.volume ?? 1) * instrument.gainMult;
    const duration = tune.duration * instrument.decayMult;
    const meta = tune.meta as { endFilterFreq?: number; tonalGain?: number } | undefined;
    const nodes: AudioNode[] = [];
    const dest = reverbInput(ctx);

    // Generate noise buffer
    const bufLen = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    applyDecayToBuffer(buffer, 0.4);

    const src = ctx.createBufferSource();
    let lastSource: AudioScheduledSourceNode = src;
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    const startFilterFreq = (tune.filterFreq ?? instrument.filterFreq) * instrument.pitchMult;
    filter.frequency.setValueAtTime(startFilterFreq, t);
    if (meta?.endFilterFreq) {
      filter.frequency.exponentialRampToValueAtTime(
        meta.endFilterFreq * instrument.pitchMult, t + duration
      );
    }
    filter.Q.value = (tune.filterQ ?? instrument.q);

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = vol;

    src.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(dest);
    nodes.push(src, filter, noiseGain);

    // Tonal layer — gives each pack its distinct character
    const tonalGain = meta?.tonalGain ?? 0.35;
    if (tonalGain > 0) {
      const freq = (tune.frequency ?? 300) * instrument.pitchMult;
      const endFreq = (tune.endFrequency ?? freq * 0.7) * instrument.pitchMult;

      const tonalOsc = ctx.createOscillator();
      tonalOsc.type = instrument.oscType;
      tonalOsc.frequency.setValueAtTime(freq, t);
      tonalOsc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);

      const tonalEnv = ctx.createGain();
      tonalEnv.gain.setValueAtTime(0.001, t);
      tonalEnv.gain.linearRampToValueAtTime(vol * tonalGain, t + 0.005);
      tonalEnv.gain.exponentialRampToValueAtTime(0.001, t + duration);

      tonalOsc.connect(tonalEnv);
      tonalEnv.connect(dest);
      tonalOsc.start(t);
      tonalOsc.stop(t + duration + 0.01);
      lastSource = tonalOsc;
      nodes.push(tonalOsc, tonalEnv);
    }

    lastSource.onended = () => {
      nodes.forEach(n => { try { n.disconnect(); } catch { /* ok */ } });
      opts.onEnd();
    };

    src.start(t);

    return {
      stop: () => {
        src.stop();
        if (lastSource !== src) lastSource.stop();
      }
    };
  };
}

export function createSoundFromTune(
  tune: BaseTune,
  instrument: InstrumentConfig
): SoundSynthesizer {
  switch (tune.type) {
    case "click":
      return createClickSound(tune, instrument);
    case "pop":
      return createPopSound(tune, instrument);
    case "sweep":
      return createSweepSound(tune, instrument);
    case "arpeggio":
      return createArpeggioSound(tune, instrument);
    case "burst":
      return createBurstSound(tune, instrument);
  }
}
