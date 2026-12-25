// Each context has a single soft reverb bus. Its tail can ring out after
// individual sources disconnect, and rapid clicks reuse the same impulse.
const inputs = new WeakMap<AudioContext, GainNode>();

export function reverbInput(ctx: AudioContext): GainNode {
  const existing = inputs.get(ctx);
  if (existing) return existing;

  const duration = 0.8, decay = 2.5, mix = 0.2;
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      data[i] = (Math.random() * 2 - 1) * Math.exp(-t * decay);
    }
  }

  const convolver = ctx.createConvolver();
  convolver.buffer = impulse;

  const dryGain = ctx.createGain();
  dryGain.gain.value = 1 - mix;

  const wetGain = ctx.createGain();
  wetGain.gain.value = mix;
  const input = ctx.createGain();
  input.connect(dryGain);
  input.connect(convolver);
  convolver.connect(wetGain);
  dryGain.connect(ctx.destination);
  wetGain.connect(ctx.destination);
  inputs.set(ctx, input);
  return input;
}
