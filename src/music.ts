// Generative ambient lofi, played live with Web Audio. Never repeats exactly.
import { unlock } from './sfx';

const BPM = 75;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const LOOKAHEAD = 0.8;
const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

// Fmaj9 – Em7 – Dm9 – Cmaj9 (voicings in MIDI notes), bass roots one octave down from C3.
const CHORDS = [
  { bass: 41, notes: [57, 60, 64, 67] }, // F  : A C E G
  { bass: 40, notes: [55, 59, 62, 64] }, // Em : G B D E
  { bass: 38, notes: [53, 57, 60, 64] }, // Dm : F A C E
  { bass: 36, notes: [52, 55, 59, 62] }, // C  : E G B D
];
const PENTA = [72, 74, 76, 79, 81, 84]; // C major pentatonic, safe over all four chords

let enabled = (() => { try { return localStorage.getItem('music') === 'on'; } catch { return false; } })();
let playing = false;
let master: GainNode | null = null;
let bus: AudioNode | null = null;
let crackle: AudioBufferSourceNode | null = null;
let timer = 0;
let nextBar = 0;
let barIndex = 0;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((fn) => fn());
export const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const isMusicOn = () => enabled;
export const isPlaying = () => playing;

function noiseBuffer(ctx: AudioContext, seconds: number, crackles = false) {
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    d[i] = (Math.random() * 2 - 1) * (crackles ? 0.08 : 1);
    if (crackles && Math.random() < 0.0004) d[i] = (Math.random() * 2 - 1) * 0.9; // vinyl pop
  }
  return buf;
}

function voice(ctx: AudioContext, freq: number, t: number, dur: number, vol: number, type: OscillatorType, out: AudioNode, attack = 0.02) {
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function hit(ctx: AudioContext, t: number, kind: 'kick' | 'snare' | 'hat', out: AudioNode) {
  if (kind === 'kick') {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.18);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.3);
    return;
  }
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuffer(ctx, 0.2);
  f.type = kind === 'hat' ? 'highpass' : 'bandpass';
  f.frequency.value = kind === 'hat' ? 7000 : 1800;
  const len = kind === 'hat' ? 0.04 : 0.16;
  g.gain.setValueAtTime(kind === 'hat' ? 0.07 : 0.16, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(f).connect(g).connect(out);
  src.start(t);
  src.stop(t + len + 0.02);
}

function scheduleBar(ctx: AudioContext, t: number, out: AudioNode) {
  const chord = CHORDS[barIndex % CHORDS.length];
  const swing = BEAT * (2 / 3); // swung offbeat

  // Electric-piano chord: sine body + quiet triangle for bite, struck on 1 and on the "and" of 2.
  for (const at of [0, BEAT + swing]) {
    chord.notes.forEach((n, i) => {
      const s = t + at + i * 0.012; // slight strum
      voice(ctx, midi(n), s, BAR * 0.9, 0.05, 'sine', out);
      voice(ctx, midi(n) * 1.003, s, BAR * 0.45, 0.012, 'triangle', out);
    });
  }

  voice(ctx, midi(chord.bass), t, BEAT * 1.6, 0.12, 'triangle', out, 0.03);
  voice(ctx, midi(chord.bass + 7), t + BEAT * 2, BEAT * 1.4, 0.09, 'triangle', out, 0.03);

  for (let b = 0; b < 4; b++) {
    const beat = t + b * BEAT;
    if (b === 0 || (b === 2 && Math.random() < 0.6)) hit(ctx, beat, 'kick', out);
    if (b === 2 && Math.random() < 0.3) hit(ctx, beat + swing, 'kick', out);
    if (b === 1 || b === 3) hit(ctx, beat, 'snare', out);
    hit(ctx, beat, 'hat', out);
    if (Math.random() < 0.8) hit(ctx, beat + swing, 'hat', out);
  }

  // A few random pentatonic melody notes per bar.
  const count = Math.floor(Math.random() * 3);
  for (let i = 0; i < count; i++) {
    const slot = Math.floor(Math.random() * 8);
    const at = Math.floor(slot / 2) * BEAT + (slot % 2 ? swing : 0);
    voice(ctx, midi(PENTA[Math.floor(Math.random() * PENTA.length)]), t + at, BEAT * 1.5, 0.035, 'sine', out, 0.01);
  }
  barIndex++;
}

function start() {
  if (playing) return;
  const ctx = unlock();
  playing = true;

  master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, ctx.currentTime);
  master.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 2); // ~2 s fade-in
  master.connect(ctx.destination);

  // Warm lowpass + slow tape wobble (modulated short delay) on the music bus.
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2600;
  const wobble = ctx.createDelay(0.05);
  wobble.delayTime.value = 0.012;
  const lfo = ctx.createOscillator(), depth = ctx.createGain();
  lfo.frequency.value = 0.45;
  depth.gain.value = 0.0018;
  lfo.connect(depth).connect(wobble.delayTime);
  lfo.start();
  lp.connect(wobble).connect(master);
  bus = lp;

  crackle = ctx.createBufferSource();
  crackle.buffer = noiseBuffer(ctx, 4, true);
  crackle.loop = true;
  const hp = ctx.createBiquadFilter(), cg = ctx.createGain();
  hp.type = 'highpass';
  hp.frequency.value = 1200;
  cg.gain.value = 0.18;
  crackle.connect(hp).connect(cg).connect(master);
  crackle.start();

  nextBar = ctx.currentTime + 0.1;
  const tick = () => {
    while (bus && nextBar < ctx.currentTime + LOOKAHEAD) {
      scheduleBar(ctx, nextBar, bus);
      nextBar += BAR;
    }
  };
  tick();
  timer = window.setInterval(tick, 250);
  emit();
}

function stop(fade = 0.8) {
  if (!playing || !master) return;
  const ctx = unlock();
  const m = master, c = crackle;
  m.gain.cancelScheduledValues(ctx.currentTime);
  m.gain.setValueAtTime(Math.max(m.gain.value, 0.0001), ctx.currentTime);
  m.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + fade);
  window.clearInterval(timer);
  window.setTimeout(() => { c?.stop(); m.disconnect(); }, fade * 1000 + 100);
  master = bus = crackle = null;
  playing = false;
  emit();
}

export function setMusic(v: boolean) {
  enabled = v;
  try { localStorage.setItem('music', v ? 'on' : 'off'); } catch { /* private mode */ }
  if (v) start(); else stop();
  emit();
}

/** Called on a user gesture or when the tab becomes visible. */
export function resumeIfEnabled() { if (enabled && !document.hidden) start(); }
export function pauseForHidden() { stop(0.3); }
