/**
 * Base tune definitions for all sound roles.
 *
 * These define the MUSICAL CONTENT of each sound - frequencies, durations,
 * pitch contours, rhythms - independent of the INSTRUMENT that plays them.
 *
 * This separation allows the same tune to be played by different instruments
 * (sine, square, noise, sawtooth, etc.) creating distinct soundpack characters.
 *
 * Sound design inspired by @web-kits/audio by Raphael Salaja — FM synthesis,
 * layered tones, and subtle gain levels for a polished, non-harsh feel.
 */

export type TuneType =
  | "click"        // Short percussive transient
  | "pop"          // Brief tonal burst with attack
  | "sweep"        // Frequency glide (up/down)
  | "arpeggio"     // Sequence of notes
  | "burst"        // Noise-based texture

export interface BaseTune {
  type: TuneType;
  /** Base duration in seconds */
  duration: number;
  /** Primary frequency or starting frequency */
  frequency?: number;
  /** End frequency for sweeps */
  endFrequency?: number;
  /** Array of frequencies for arpeggios/chords */
  notes?: number[];
  /** Note duration for arpeggios */
  noteDuration?: number;
  /** Gap between notes */
  noteGap?: number;
  /** Filter center frequency for noise-based sounds */
  filterFreq?: number;
  /** Filter Q value */
  filterQ?: number;
  /** Volume multiplier (0-1) */
  volume?: number;
  /** Whether to add harmonics */
  harmonics?: boolean;
  /** Harmonic ratio (e.g., 2 for octave) */
  harmonicRatio?: number;
  /** Harmonic volume relative to fundamental */
  harmonicVolume?: number;
  /** FM modulation ratio (carrier:modulator frequency ratio) */
  fmRatio?: number;
  /** FM modulation depth (how much the modulator affects the carrier frequency in Hz) */
  fmDepth?: number;
  /** Custom metadata */
  meta?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Interaction Tunes (Primary UX sounds — frequent, subtle, understated)
// Volumes follow a tiered hierarchy: subtle (0.15) → standard (0.25-0.30) → noticeable (0.35) → celebratory (0.45)
// FM added to tonal sounds for richness without complexity.
// ---------------------------------------------------------------------------

export const INTERACTION_TUNES: Record<string, BaseTune> = {
  /** Tap - standard UI click. Clean, neutral, moderate presence.
   *  Bandpass-filtered noise transient — the baseline click sound. */
  tap: {
    type: "click",
    duration: 0.008,
    filterFreq: 3800,
    filterQ: 2.5,
    volume: 0.28,
    meta: { decayConstant: 35 }
  },

  /** Subtle - keyboard click. A crisp, focused mechanical tick.
   *  Higher bandpass center + tighter Q for a defined "clack" transient. */
  subtle: {
    type: "click",
    duration: 0.008,
    filterFreq: 3600,
    filterQ: 3.5,
    volume: 0.25,
    meta: { decayConstant: 25 }
  },

  /** Toggle - smooth state-change. FM sine with pitch glide for silky feel.
   *  Raphael-style: low gain, FM warmth, smooth envelope. */
  toggle: {
    type: "pop",
    duration: 0.035,
    frequency: 700,
    endFrequency: 480,
    volume: 0.28,
    fmRatio: 0.5,
    fmDepth: 60,
  },
};

// ---------------------------------------------------------------------------
// Navigation Tunes
// ---------------------------------------------------------------------------

export const NAVIGATION_TUNES: Record<string, BaseTune> = {
  /** Forward - rightward/upward motion (ascending pitch = positive direction) */
  forward: {
    type: "sweep",
    duration: 0.14,
    frequency: 280,
    endFrequency: 440,
    volume: 0.28,
    harmonics: true,
    harmonicRatio: 4,
    harmonicVolume: 0.08
  },

  /** Backward - mirror of forward (descending pitch = reverse direction) */
  backward: {
    type: "sweep",
    duration: 0.14,
    frequency: 440,
    endFrequency: 280,
    volume: 0.28,
    harmonics: true,
    harmonicRatio: 4,
    harmonicVolume: 0.08
  },
};

// ---------------------------------------------------------------------------
// Notification Tunes
// Noticeable tier (0.35–0.40) — should stand out from interaction/nav sounds.
// ---------------------------------------------------------------------------

export const NOTIFICATION_TUNES: Record<string, BaseTune> = {
  /** Success - positive, three ascending notes (like Raphael's success).
   *  C5 → E5 → G5 (major chord arpeggio = happy). */
  success: {
    type: "arpeggio",
    duration: 0.45,
    notes: [523.25, 659.25, 783.99],
    noteDuration: 0.08,
    noteGap: 0.07,
    volume: 0.35,
    fmRatio: 0.5,
    fmDepth: 60,
    meta: { finalRing: 0.3 }
  },

  error: {
    type: "burst",
    duration: 0.25,
    frequency: 200,
    endFrequency: 80,
    filterFreq: 600,
    filterQ: 1,
    volume: 0.40,
    meta: { endFilterFreq: 200, tonalGain: 0.5 }
  },
};

// ---------------------------------------------------------------------------
// Overlay Tunes (Secondary UX sounds — overlay lifecycle events)
// Upward motion = opening/openness; Downward = ending/closedness (per Material)
// ---------------------------------------------------------------------------

export const OVERLAY_TUNES: Record<string, BaseTune> = {
  /** Open - dialog/sheet/dropdown/popover opens (rise = openness)
   *  FM sine sweep with subtle click transient for tactility. */
  open: {
    type: "sweep",
    duration: 0.18,
    frequency: 350,
    endFrequency: 1000,
    volume: 0.28,
    fmRatio: 0.5,
    fmDepth: 40,
    meta: { clickLayer: true, clickGain: 0.20 }
  },

  /** Close - tonal inverse of open (drop = closedness)
   *  Descending FM sine sweep with click transient. */
  close: {
    type: "sweep",
    duration: 0.18,
    frequency: 800,
    endFrequency: 350,
    volume: 0.28,
    fmRatio: 0.5,
    fmDepth: 40,
    meta: { clickLayer: true, clickGain: 0.20 }
  },

  /** Expand - lighter than open, for accordion/collapsible content reveal.
   *  Short FM sine rise. */
  expand: {
    type: "sweep",
    duration: 0.12,
    frequency: 500,
    endFrequency: 700,
    volume: 0.25,
    fmRatio: 0.5,
    fmDepth: 30,
    meta: { clickLayer: true, clickGain: 0.15 }
  },

  /** Collapse - paired with expand (mirrors expand direction).
   *  Short FM sine drop. */
  collapse: {
    type: "sweep",
    duration: 0.12,
    frequency: 700,
    endFrequency: 500,
    volume: 0.25,
    fmRatio: 0.5,
    fmDepth: 30,
    meta: { clickLayer: true, clickGain: 0.15 }
  },
};
