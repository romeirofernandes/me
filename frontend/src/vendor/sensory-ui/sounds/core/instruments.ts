export type OscillatorWaveform = "sine" | "square" | "sawtooth" | "triangle";

export interface InstrumentConfig {
  /** Filter cutoff frequency in Hz */
  filterFreq: number;
  /** Filter Q (resonance) value */
  q: number;
  /** Primary oscillator waveform */
  oscType: OscillatorWaveform;
  /** Decay time multiplier (affects how long sounds ring) */
  decayMult: number;
  /** Gain/volume multiplier */
  gainMult: number;
  /** Pitch multiplier (affects base frequency) */
  pitchMult: number;
}
/** Soft: Warm, rounded, gentle - like felt mallets on soft pads */
export const SOFT_INSTRUMENT: InstrumentConfig = {
  filterFreq: 2000,
  q: 1,
  oscType: "sine",
  decayMult: 1.5,
  gainMult: 0.7,
  pitchMult: 0.8,
};

/**
 * Apply exponential decay to a noise buffer
 */
export function applyDecayToBuffer(
  buffer: AudioBuffer,
  decayRate: number = 0.3
): void {
  const data = buffer.getChannelData(0);
  const length = data.length;
  for (let i = 0; i < length; i++) {
    data[i] *= Math.exp(-i / (length * decayRate));
  }
}
