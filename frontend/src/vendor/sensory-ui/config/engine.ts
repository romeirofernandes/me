import { softPack } from "../sounds/packs";

export interface PlaySoundOptions {
  volume: number;
  onEnd: () => void;
}

export interface SoundPlayback {
  stop: () => void;
}

export type SoundSynthesizer = (
  ctx: AudioContext,
  options: PlaySoundOptions
) => SoundPlayback;

let audioContext: AudioContext | null = null;
let activePlayback: SoundPlayback | null = null;

export async function playSound(role: keyof typeof softPack): Promise<void> {
  // Delegated clicks supply strings from data-sound.
  if (!Object.hasOwn(softPack, role)) return;
  if (!audioContext || audioContext.state === "closed") {
    audioContext = new AudioContext();
  }
  const ctx = audioContext;
  if (ctx.state !== "running") await ctx.resume();

  activePlayback?.stop();
  const playback = softPack[role](ctx, {
    volume: 0.32,
    onEnd: () => {
      if (activePlayback === playback) activePlayback = null;
    },
  });
  activePlayback = playback;
}

export async function closeAudioContext(): Promise<void> {
  const ctx = audioContext;
  audioContext = null;
  activePlayback = null;
  if (ctx && ctx.state !== "closed") await ctx.close();
}
