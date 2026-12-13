// Synthesised UI sounds (Web Audio, no files). Off by default; choice kept in localStorage.
let ctx: AudioContext | null = null;
let on = (() => { try { return localStorage.getItem('sound') === 'on'; } catch { return false; } })();

export const audioContext = () => ctx;
export const isSoundOn = () => on;

export function unlock() {
  ctx ??= new AudioContext();
  void ctx.resume();
  return ctx;
}

export function setSound(v: boolean) {
  on = v;
  try { localStorage.setItem('sound', v ? 'on' : 'off'); } catch { /* private mode */ }
}

function tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.05, at = 0, endFreq?: number) {
  if (!on || !ctx) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function whoosh() {
  if (!on || !ctx) return;
  const t = ctx.currentTime, dur = 0.32;
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  src.buffer = buf;
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(400, t);
  filter.frequency.exponentialRampToValueAtTime(3200, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.06, t + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  click: () => tone(1800, 0.03, 'square', 0.04),
  key: () => tone(1200, 0.02, 'triangle', 0.03),
  tick: () => tone(900, 0.025, 'sine', 0.05),
  chime: () => { tone(880, 0.18, 'sine', 0.06); tone(1320, 0.25, 'sine', 0.06, 0.09); },
  buzz: () => tone(220, 0.25, 'sawtooth', 0.04),
  warn: () => { tone(660, 0.08, 'square', 0.035); tone(660, 0.08, 'square', 0.035, 0.12); },
  blip: () => tone(1400, 0.06, 'sine', 0.06, 0, 2100),
  pop: () => tone(500, 0.07, 'sine', 0.07, 0, 900),
  whoosh,
};

export type SfxName = keyof typeof sfx;
