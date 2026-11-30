// Tiny synthesized sound set for the intro: no audio files, no network.
// The voices take any BaseAudioContext so they can also be rendered offline.

type Ctx = BaseAudioContext;

const noiseCache = new WeakMap<Ctx, AudioBuffer>();
function noiseSource(c: Ctx): AudioBufferSourceNode {
  let buf = noiseCache.get(c);
  if (!buf) {
    buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = buf.getChannelData(0);
    let seed = 1234567;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 0x100000000) * 2 - 1;
    }
    noiseCache.set(c, buf);
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  return src;
}

export function tick(c: Ctx, out: AudioNode, t: number) {
  const src = noiseSource(c);
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 2800;
  const g = c.createGain();
  g.gain.value = 0; // a gain node starts at 1 until its first event; this stops a one-sample click
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.12, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  src.connect(hp).connect(g).connect(out);
  src.start(t);
  src.stop(t + 0.05);
}

export function typeRow(c: Ctx, out: AudioNode, t: number, chars: number) {
  const dur = 0.05 + chars * 0.004;
  const n = Math.max(2, Math.min(14, Math.round(chars / 3)));
  for (let k = 0; k < n; k++) tick(c, out, t + (k / n) * dur + ((k * 37) % 5) * 0.003);
}

export function scratch(c: Ctx, out: AudioNode, t: number, dur: number, hz = 2600) {
  const src = noiseSource(c);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(hz, t);
  bp.frequency.linearRampToValueAtTime(hz * 1.25, t + dur);
  bp.Q.value = 1.4;
  const g = c.createGain();
  g.gain.value = 0;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.4, t + Math.min(0.05, dur / 3));
  g.gain.setValueAtTime(0.4, t + dur * 0.7);
  g.gain.linearRampToValueAtTime(0, t + dur);
  src.connect(bp).connect(g).connect(out);
  src.start(t);
  src.stop(t + dur + 0.02);
}

export function whoosh(c: Ctx, out: AudioNode, t: number) {
  const src = noiseSource(c);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(500, t);
  lp.frequency.exponentialRampToValueAtTime(3200, t + 0.25);
  const g = c.createGain();
  g.gain.value = 0;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.6, t + 0.08);
  g.gain.linearRampToValueAtTime(0, t + 0.28);
  src.connect(lp).connect(g).connect(out);
  src.start(t);
  src.stop(t + 0.3);
}

export function chime(c: Ctx, out: AudioNode, t: number) {
  for (const [hz, peak] of [[523.25, 0.28], [783.99, 0.2]] as const) {
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.value = hz;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 1.4);
  }
}

// ---- live playback ----

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

export function getContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = 1;
  // Safety limiter so overlapping sounds can never clip.
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.1;
  master.connect(limiter).connect(ctx.destination);
  return ctx;
}

/** Plays once the browser has allowed audio (after the visitor's first click, tap or key); until then does nothing. */
export function play(voice: (c: AudioContext, out: AudioNode, t: number) => void) {
  const c = ctx;
  if (!c || !master || c.state !== "running") return;
  voice(c, master, c.currentTime + 0.01);
}

/** A rubber stamp landing: a short low thud plus a paper slap. */
export function stamp(c: Ctx, out: AudioNode, t: number) {
  const osc = c.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
  const og = c.createGain();
  og.gain.value = 0;
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(0.7, t + 0.005);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  osc.connect(og).connect(out);
  osc.start(t);
  osc.stop(t + 0.2);

  const src = noiseSource(c);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1800;
  const ng = c.createGain();
  ng.gain.value = 0;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.35, t + 0.003);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  src.connect(lp).connect(ng).connect(out);
  src.start(t);
  src.stop(t + 0.09);
}

/**
 * For in-app moments (flagging, the reveal, test results). Inside a click handler the browser
 * lets audio start, so this resumes the context first if needed.
 */
export function playNow(voice: (c: AudioContext, out: AudioNode, t: number) => void) {
  const c = getContext();
  if (!c) return;
  if (c.state === "running") play(voice);
  else c.resume().then(() => play(voice)).catch(() => {});
}
