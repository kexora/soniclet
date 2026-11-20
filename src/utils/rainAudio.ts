/**
 * Procedural Web Audio ambient monsoon soundscape (soft rain + distant thunder).
 * Kept intentionally gentle so it enhances atmosphere without overpowering songs.
 */

interface RainAudioGraph {
  ctx: AudioContext;
  source: AudioBufferSourceNode;
  lfo: OscillatorNode;
  lowpass: BiquadFilterNode;
  masterGain: GainNode;
}

let activeGraph: RainAudioGraph | null = null;
let sharedCtx: AudioContext | null = null;
let cachedRainBuffer: AudioBuffer | null = null;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

/**
 * Generates a seamless 4-second stereo warm pink-noise rain buffer.
 */
function getRainNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedRainBuffer && cachedRainBuffer.sampleRate === ctx.sampleRate) {
    return cachedRainBuffer;
  }

  const length = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;

      // Occasional subtle raindrop patters blended gently
      const patter = Math.random() > 0.9985 ? (Math.random() - 0.5) * 0.16 : 0;
      data[i] = Math.max(-1, Math.min(1, pink + patter));
    }

    // Crossfade the final 0.12s into the start for an imperceptible seamless loop
    const fadeSamples = Math.floor(ctx.sampleRate * 0.12);
    for (let i = 0; i < fadeSamples; i += 1) {
      const t = i / fadeSamples;
      const tailIdx = length - fadeSamples + i;
      data[tailIdx] = data[tailIdx] * (1 - t) + data[i] * t;
    }
  }

  cachedRainBuffer = buffer;
  return buffer;
}

export function startRainAudio(): void {
  if (activeGraph) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = getRainNoiseBuffer(ctx);
  source.loop = true;

  // Warm rain tone shaping: remove harsh highs & muddy sub-bass
  const highpass = ctx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.setValueAtTime(240, now);
  highpass.Q.setValueAtTime(0.5, now);

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(1650, now);
  lowpass.Q.setValueAtTime(0.65, now);

  // Subtle slow wind-rain swell modulation
  const swayGain = ctx.createGain();
  swayGain.gain.setValueAtTime(0.92, now);

  const lfo = ctx.createOscillator();
  const lfoDepth = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.14, now);
  lfoDepth.gain.setValueAtTime(0.08, now);
  lfo.connect(lfoDepth);
  lfoDepth.connect(swayGain.gain);

  // Gentle master volume so songs stay front-and-center
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(0.068, now + 1.15);

  source.connect(highpass);
  highpass.connect(lowpass);
  lowpass.connect(swayGain);
  swayGain.connect(masterGain);
  masterGain.connect(ctx.destination);

  source.start(now);
  lfo.start(now);

  activeGraph = { ctx, source, lfo, lowpass, masterGain };
}

/**
 * Gently warms and muffles the rain soundscape as water submerges the screen over 30 minutes,
 * keeping it soft and cozy so it never overwhelms the playing music.
 */
export function setRainSubmersionDepth(fillRatio: number): void {
  if (!activeGraph) return;
  const clamped = Math.max(0, Math.min(1, fillRatio));
  const { ctx, lowpass, masterGain } = activeGraph;
  const now = ctx.currentTime;
  const targetCutoff = 1650 - clamped * 880; // 1650Hz open air -> 770Hz gentle underwater feel
  const targetGain = 0.068 - clamped * 0.012; // slightly softer underwater
  try {
    lowpass.frequency.setTargetAtTime(targetCutoff, now, 0.35);
    masterGain.gain.setTargetAtTime(targetGain, now, 0.45);
  } catch {
    // Ignore scheduling errors on teardown
  }
}

export function stopRainAudio(): void {
  const graph = activeGraph;
  if (!graph) return;
  activeGraph = null;

  const { ctx, source, lfo, masterGain } = graph;
  const now = ctx.currentTime;

  try {
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.65);

    window.setTimeout(() => {
      try {
        source.stop();
        lfo.stop();
        source.disconnect();
        lfo.disconnect();
        masterGain.disconnect();
      } catch {
        // Already stopped
      }
    }, 720);
  } catch {
    // Ignore audio context teardown errors
  }
}

/**
 * Triggers a soft, distant low-frequency thunder rumble synced with lightning.
 */
export function triggerSoftThunder(): void {
  if (!activeGraph) return;
  const ctx = activeGraph.ctx;
  if (ctx.state !== 'running') return;

  const now = ctx.currentTime;
  const duration = 2.9;
  const sampleCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  // Smooth brown-noise rumble
  let last = 0;
  for (let i = 0; i < sampleCount; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.03 * white) / 1.03;
    data[i] = last * 3.2;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(135, now);
  lowpass.frequency.exponentialRampToValueAtTime(52, now + duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.082, now + 0.22);
  gain.gain.linearRampToValueAtTime(0.038, now + 0.68);
  gain.gain.linearRampToValueAtTime(0.068, now + 1.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(lowpass);
  lowpass.connect(gain);
  gain.connect(ctx.destination);

  src.start(now);
  src.stop(now + duration + 0.05);
}

export function isRainAudioActive(): boolean {
  return activeGraph !== null;
}
